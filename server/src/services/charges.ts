// Fees and costs a driver owes under the Driver Agreement: the reliability fee for a late cancellation (15% of the
// agreed price or $25, whichever is greater), costs of an abandoned delivery, the circumvention fee, refunds
// charged to the driver after a dispute. An admin records them here (each one in the audit log); they are
// deducted from the driver's next payouts (payouts.ts) and shown to the driver with the reason.
import { z } from 'zod';
import type { Ctx } from '../ctx.js';
import { maybeOne, one } from '../db/db.js';
import { bad, conflict, notFound } from '../lib/errors.js';
import { fmtCad } from '../lib/pricing.js';
import { notify } from './notify.js';

export const CHARGE_KINDS = ['reliability_fee', 'abandonment_cost', 'circumvention_fee', 'refund', 'cra_penalty', 'other'] as const;

export const chargeSchema = z.object({
  kind: z.enum(CHARGE_KINDS),
  orderId: z.string().uuid().optional(),
  /** omitted for a reliability fee on an order: 15% of the agreed price or $25, whichever is greater */
  amountCents: z.number().int().min(1).max(10_000_00).optional(),
  reason: z.string().trim().min(5).max(500),
});

const LABEL: Record<(typeof CHARGE_KINDS)[number], { en: string; ru: string }> = {
  reliability_fee: { en: 'Reliability fee (late cancellation)', ru: 'Штраф за позднюю отмену' },
  abandonment_cost: { en: 'Costs of an abandoned delivery', ru: 'Расходы по брошенной доставке' },
  circumvention_fee: { en: 'Off-platform deal fee', ru: 'Штраф за сделку мимо площадки' },
  refund: { en: 'Refund to the customer after a dispute', ru: 'Возврат клиенту по спору' },
  cra_penalty: { en: 'CRA penalty for missing tax details', ru: 'Штраф CRA за отсутствие налоговых данных' },
  other: { en: 'Other', ru: 'Другое' },
};

export const reliabilityFeeCents = (agreedCents: number) => Math.max(Math.round(agreedCents * 0.15), 2500);

interface ChargeRow {
  id: string;
  driver_id: string;
  order_id: string | null;
  kind: (typeof CHARGE_KINDS)[number];
  amount_cents: number;
  settled_cents: number;
  reason: string;
  created_at: string;
  cancelled_at: string | null;
}

const dto = (c: ChargeRow & { number?: number | null }) => ({
  id: c.id, kind: c.kind, label: LABEL[c.kind].en, orderId: c.order_id, orderNumber: c.number ?? null, amountCents: c.amount_cents,
  settledCents: c.settled_cents, outstandingCents: c.cancelled_at ? 0 : c.amount_cents - c.settled_cents, reason: c.reason, createdAt: c.created_at, cancelledAt: c.cancelled_at,
});

export async function addCharge(ctx: Ctx, adminId: string, driverId: string, p: z.infer<typeof chargeSchema>) {
  const d = await maybeOne<{ user_id: string }>(ctx.db, 'SELECT user_id FROM drivers WHERE user_id = $1', [driverId]);
  if (!d) throw notFound('Driver not found');
  let amount = p.amountCents;
  let number: number | null = null;
  if (p.orderId) {
    const o = await maybeOne<{ driver_id: string | null; agreed_cents: number | null; price_cents: number | null; number: number }>(ctx.db, 'SELECT driver_id, agreed_cents, price_cents, number FROM orders WHERE id = $1', [p.orderId]);
    if (!o) throw notFound('Order not found');
    // a dropped order no longer has the driver on it; the cancellation event names them
    const [dropped] = await ctx.db.query(`SELECT 1 FROM order_events WHERE order_id = $1 AND actor_id = $2 LIMIT 1`, [p.orderId, driverId]);
    if (o.driver_id !== driverId && !dropped) throw bad('not_driver_order', 'This driver did not take that order');
    number = o.number;
    // a dropped order goes back to its posted price: the fee is on the price the driver had agreed to
    const price = o.agreed_cents ?? o.price_cents;
    if (amount === undefined && p.kind === 'reliability_fee' && price) amount = reliabilityFeeCents(price);
  }
  if (!amount) throw bad('amount_required', 'Enter the amount');
  const c = await one<ChargeRow>(
    ctx.db,
    `INSERT INTO driver_charges(driver_id, order_id, kind, amount_cents, reason, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [driverId, p.orderId ?? null, p.kind, amount, p.reason, adminId],
  );
  await ctx.db.query(`INSERT INTO audit_log(actor_id, action, target, data) VALUES ($1, 'driver_charge', $2, $3)`, [adminId, driverId, { chargeId: c.id, kind: p.kind, amountCents: amount, orderId: p.orderId ?? null, reason: p.reason }]);
  const [u] = await ctx.db.query<{ lang: string }>('SELECT lang FROM users WHERE id = $1', [driverId]);
  const l = u?.lang === 'ru' || u?.lang === 'uk' ? 'ru' : 'en';
  await notify(ctx, driverId, 'driver_charge', { amount: fmtCad(amount), what: LABEL[p.kind][l], reason: p.reason.slice(0, 140) }, p.orderId ? { orderId: p.orderId } : {});
  return dto({ ...c, number });
}

export async function cancelCharge(ctx: Ctx, adminId: string, chargeId: string, reason: string) {
  const c = await maybeOne<ChargeRow>(ctx.db, 'SELECT * FROM driver_charges WHERE id = $1', [chargeId]);
  if (!c) throw notFound('Charge not found');
  if (c.cancelled_at) throw conflict('already_cancelled');
  // what was already deducted is not paid back here: refund it to the driver by hand if needed
  const r = await one<ChargeRow>(ctx.db, `UPDATE driver_charges SET cancelled_at = now(), cancelled_by = $2 WHERE id = $1 RETURNING *`, [chargeId, adminId]);
  await ctx.db.query(`INSERT INTO audit_log(actor_id, action, target, data) VALUES ($1, 'driver_charge_cancelled', $2, $3)`, [adminId, c.driver_id, { chargeId, reason, alreadyDeductedCents: c.settled_cents }]);
  return dto(r);
}

export async function listCharges(ctx: Ctx, driverId: string) {
  const rows = await ctx.db.query<ChargeRow & { number: number | null }>(
    `SELECT c.*, o.number FROM driver_charges c LEFT JOIN orders o ON o.id = c.order_id WHERE c.driver_id = $1 ORDER BY c.created_at DESC LIMIT 100`,
    [driverId],
  );
  return rows.map(dto);
}
