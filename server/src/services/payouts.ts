// Paying drivers: transfer to their Stripe Connect account from the order's charge.
// A delivery is paid PAYOUT_HOLD_HOURS (72 h) after delivery, so a customer can report a problem first;
// an open dispute holds it until resolved. A payout also waits (and is retried later) when the driver
// has no tax number on file (CRA platform reporting) or has not finished Stripe payout setup.
// Charges the driver owes (driver_charges) are deducted from the payout.
import type { Ctx } from '../ctx.js';
import { maybeOne } from '../db/db.js';
import { fmtCad } from '../lib/pricing.js';
import type { DriverRow, OrderRow } from './dto.js';
import { notify } from './notify.js';

export type PayoutKind = 'delivery' | 'cancel_comp';

const REASONS: Record<string, { ru: string; en: string }> = {
  tax_info_missing: { ru: 'укажите SIN или BN в профиле', en: 'add your SIN or BN in your profile' },
  payouts_not_enabled: { ru: 'завершите настройку выплат Stripe', en: 'finish Stripe payout setup' },
  transfer_failed: { ru: 'ошибка перевода, поддержка в курсе', en: 'transfer error, support has been notified' },
  dispute_open: { ru: 'по заказу открыт спор, выплата после решения', en: 'a dispute is open on this order; paid after it is resolved' },
};

export function payoutAmount(o: OrderRow, kind: PayoutKind): number {
  if (kind === 'delivery') return (o.agreed_cents ?? 0) - (o.driver_fee_cents ?? 0);
  return o.driver_comp_cents ?? 0;
}

export async function payDriver(ctx: Ctx, orderId: string, kind: PayoutKind): Promise<'paid' | 'held' | 'skipped'> {
  const o = await maybeOne<OrderRow>(ctx.db, 'SELECT * FROM orders WHERE id = $1', [orderId]);
  if (!o || !o.driver_id || o.paid_out_at) return 'skipped';
  const amount = payoutAmount(o, kind);
  if (amount <= 0 || !o.charge_id) return 'skipped';
  // review window after delivery: the worker pays it when due
  if (kind === 'delivery' && o.payout_due_at && new Date(o.payout_due_at).getTime() > ctx.now().getTime()) return 'skipped';
  const d = await maybeOne<DriverRow>(ctx.db, 'SELECT * FROM drivers WHERE user_id = $1', [o.driver_id]);
  if (!d) return 'skipped';
  const [dispute] = await ctx.db.query(`SELECT 1 FROM disputes WHERE order_id = $1 AND status = 'open'`, [orderId]);
  const hold = dispute ? 'dispute_open' : !d.tax_id_enc ? 'tax_info_missing' : !d.payouts_enabled || !d.stripe_account_id ? 'payouts_not_enabled' : null;
  const [lang] = await ctx.db.query<{ lang: string }>('SELECT lang FROM users WHERE id = $1', [o.driver_id]);
  const l = lang?.lang === 'en' ? 'en' : 'ru';
  if (hold) {
    if (o.payout_held_reason !== hold) {
      await ctx.db.query('UPDATE orders SET payout_held_reason = $2 WHERE id = $1', [orderId, hold]);
      await notify(ctx, o.driver_id, hold === 'tax_info_missing' ? 'tax_info_needed' : 'payout_held', { number: o.number, reason: REASONS[hold]![l] }, { orderId });
    }
    return 'held';
  }
  // claim the payout so two runs (delivery and the worker) cannot pay it twice
  const [claimed] = await ctx.db.query(`UPDATE orders SET paid_out_at = now() WHERE id = $1 AND paid_out_at IS NULL RETURNING id`, [orderId]);
  if (!claimed) return 'skipped';
  try {
    // fees and costs the driver owes come off this payout, oldest first
    const owed = await ctx.db.query<{ id: string; left: number }>(
      `SELECT id, amount_cents - settled_cents AS left FROM driver_charges WHERE driver_id = $1 AND cancelled_at IS NULL AND settled_cents < amount_cents ORDER BY created_at`,
      [o.driver_id],
    );
    let deducted = 0;
    const settle: { id: string; cents: number }[] = [];
    for (const c of owed) {
      const take = Math.min(c.left, amount - deducted);
      if (take <= 0) break;
      deducted += take;
      settle.push({ id: c.id, cents: take });
    }
    const net = amount - deducted;
    const t = net > 0 ? await ctx.payments.transfer({ accountId: d.stripe_account_id!, amountCents: net, chargeId: o.charge_id, orderId, idempotencyKey: `payout-${orderId}-${kind}` }) : { transferId: null };
    for (const x of settle) await ctx.db.query('UPDATE driver_charges SET settled_cents = settled_cents + $2 WHERE id = $1', [x.id, x.cents]);
    await ctx.db.query('UPDATE orders SET transfer_id = $2, payout_held_reason = NULL WHERE id = $1', [orderId, t.transferId]);
    await ctx.db.query('INSERT INTO order_events(order_id, type, data) VALUES ($1, $2, $3)', [orderId, 'paid_out', { kind, amountCents: net, deductedCents: deducted, charges: settle, transferId: t.transferId }]);
    await notify(ctx, o.driver_id, 'payout_sent', { number: o.number, amount: fmtCad(net) + (deducted ? ` (${fmtCad(deducted)} withheld for charges)` : '') }, { orderId });
    return 'paid';
  } catch (e) {
    ctx.log(`payout failed for order ${orderId}`, e);
    await ctx.db.query(`UPDATE orders SET paid_out_at = NULL, payout_held_reason = 'transfer_failed' WHERE id = $1`, [orderId]);
    return 'held';
  }
}

/** Deliveries whose review window has passed (and disputes that were resolved): pay them. Run by the worker. */
export async function payDuePayouts(ctx: Ctx): Promise<number> {
  const rows = await ctx.db.query<{ id: string }>(
    `SELECT o.id FROM orders o
      WHERE o.status = 'delivered' AND o.paid_out_at IS NULL AND o.payout_due_at <= $1::timestamptz
        AND (o.payout_held_reason IS NULL OR o.payout_held_reason = 'dispute_open')
        AND NOT EXISTS (SELECT 1 FROM disputes x WHERE x.order_id = o.id AND x.status = 'open')
      ORDER BY o.payout_due_at LIMIT 50`,
    [ctx.now().toISOString()],
  );
  let paid = 0;
  for (const r of rows) if ((await payDriver(ctx, r.id, 'delivery')) === 'paid') paid++;
  return paid;
}

/** Pay out everything that was waiting for this driver. */
export async function retryHeldPayouts(ctx: Ctx, driverId: string): Promise<number> {
  const rows = await ctx.db.query<{ id: string; status: string }>(
    `SELECT id, status FROM orders WHERE driver_id = $1 AND paid_out_at IS NULL AND payout_held_reason IS NOT NULL AND status IN ('delivered','cancelled')`,
    [driverId],
  );
  let paid = 0;
  for (const r of rows) if ((await payDriver(ctx, r.id, r.status === 'delivered' ? 'delivery' : 'cancel_comp')) === 'paid') paid++;
  return paid;
}

export async function driverEarnings(ctx: Ctx, driverId: string) {
  const rows = await ctx.db.query<{ status: string; agreed_cents: number | null; driver_fee_cents: number | null; driver_comp_cents: number | null; paid_out_at: string | null; payout_held_reason: string | null; payout_due_at: string | null; delivered_at: string | null; cancelled_at: string | null }>(
    `SELECT status, agreed_cents, driver_fee_cents, driver_comp_cents, paid_out_at, payout_held_reason, payout_due_at, delivered_at, cancelled_at
     FROM orders WHERE driver_id = $1 AND status IN ('delivered','cancelled') AND coalesce(delivered_at, cancelled_at) > date_trunc('year', now())`,
    [driverId],
  );
  const now = ctx.now();
  const startOfDay = new Date(now);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  let today = 0, week = 0, year = 0, held = 0, fees = 0, pending = 0;
  for (const r of rows) {
    const net = r.status === 'delivered' ? (r.agreed_cents ?? 0) - (r.driver_fee_cents ?? 0) : r.driver_comp_cents ?? 0;
    const at = new Date((r.delivered_at ?? r.cancelled_at)!);
    year += net;
    if (r.status === 'delivered') fees += r.driver_fee_cents ?? 0;
    if (at >= weekAgo) week += net;
    if (at >= startOfDay) today += net;
    if (!r.paid_out_at && r.payout_held_reason) held += net;
    else if (!r.paid_out_at && r.status === 'delivered') pending += net;
  }
  const [owed] = await ctx.db.query<{ cents: number }>(
    `SELECT coalesce(sum(amount_cents - settled_cents), 0)::int AS cents FROM driver_charges WHERE driver_id = $1 AND cancelled_at IS NULL`,
    [driverId],
  );
  return { todayCents: today, weekCents: week, yearCents: year, heldCents: held, pendingCents: pending, owedCents: owed?.cents ?? 0, feesYearCents: fees, jobsYear: rows.filter((r) => r.status === 'delivered').length };
}

/** Forgets payment ids created by the local stand-in, so users and drivers start over with real Stripe. */
export async function dropStandInPaymentIds(ctx: Ctx) {
  const u = await ctx.db.query(
    `UPDATE users SET stripe_customer_id = NULL, payment_method_id = NULL, card_brand = NULL, card_last4 = NULL
      WHERE stripe_customer_id LIKE 'cus\\_fake\\_%' OR payment_method_id LIKE 'pm\\_fake\\_%' RETURNING id`,
  );
  const d = await ctx.db.query(
    `UPDATE drivers SET stripe_account_id = NULL, payouts_enabled = false WHERE stripe_account_id LIKE 'acct\\_fake\\_%' RETURNING user_id`,
  );
  if (u.length || d.length) ctx.log(`Stripe: cleared test stand-in ids for ${u.length} users and ${d.length} drivers`);
}
