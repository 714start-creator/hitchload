// First start with a live Stripe key: everything made while testing is removed once,
// so real customers never see demo drivers, test orders or ids from the Stripe sandbox.
import type { Ctx } from '../ctx.js';

const MARK = 'stripe_live_since';

export async function resetTestDataOnFirstLiveStart(ctx: Ctx, secretKey: string | undefined): Promise<boolean> {
  if (!secretKey?.startsWith('sk_live_') && !secretKey?.startsWith('rk_live_')) return false;
  const [done] = await ctx.db.query<{ value: string }>('SELECT value FROM app_state WHERE key = $1', [MARK]);
  if (done) return false;
  await ctx.db.tx(async (q) => {
    // test orders, trips and everything hanging off them; order numbers start again from 1
    await q.query(`TRUNCATE orders, offers, order_events, order_photos, messages, ratings, disputes, trips, trip_matches, load_matches,
      notifications, audit_log, processed_events, otp_codes RESTART IDENTITY CASCADE`);
    // demo accounts from the seed script
    await q.query(`DELETE FROM users WHERE phone LIKE '+1780555%' AND (email LIKE '%@example.com' OR email IS NULL) AND NOT is_admin`);
    // sandbox Stripe ids and test ratings
    await q.query(`UPDATE users SET stripe_customer_id = NULL, payment_method_id = NULL, card_brand = NULL, card_last4 = NULL, rating_sum = 0, rating_count = 0`);
    // a sandbox ID check proves nothing: drivers verify again with real Stripe Identity
    await q.query(`UPDATE drivers SET stripe_account_id = NULL, payouts_enabled = false, identity_status = 'none', identity_session_id = NULL`);
    await q.query('INSERT INTO app_state(key, value) VALUES ($1, $2)', [MARK, ctx.now().toISOString()]);
  });
  ctx.log('Live Stripe key: test orders, trips, demo accounts and sandbox Stripe ids were removed (one time).');
  return true;
}

const WEEKLY = 'weekly_payouts_v1';

/** Payout accounts made before weekly payouts: switch them once (new ones are set when created). */
export async function switchToWeeklyPayouts(ctx: Ctx): Promise<number> {
  const [done] = await ctx.db.query<{ value: string }>('SELECT value FROM app_state WHERE key = $1', [WEEKLY]);
  if (done) return 0;
  const rows = await ctx.db.query<{ stripe_account_id: string }>(
    `SELECT stripe_account_id FROM drivers WHERE stripe_account_id IS NOT NULL AND stripe_account_id NOT LIKE 'acct\\_fake\\_%'`,
  );
  let ok = 0;
  for (const r of rows) if (await ctx.payments.setWeeklyPayouts(r.stripe_account_id)) ok++;
  // retried on the next start if Stripe refused any of them
  if (ok === rows.length) await ctx.db.query('INSERT INTO app_state(key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [WEEKLY, ctx.now().toISOString()]);
  ctx.log(`Weekly payouts: ${ok} of ${rows.length} driver accounts switched.`);
  return ok;
}
