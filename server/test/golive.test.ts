// Switching to live Stripe keys removes test data exactly once.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { resetTestDataOnFirstLiveStart, switchToWeeklyPayouts } from '../src/services/golive.js';
import { customer, onboardDriver, places, startTestApp, type TestApp } from './helpers.js';

let app: TestApp;
before(async () => {
  app = await startTestApp('golive');
});
after(async () => {
  await app?.close();
});

test('first live start clears test orders, demo users and sandbox ids; later starts change nothing', async () => {
  const db = app.ctx.db;
  const real = await customer(app, '4035550101', 'Real Person');
  const demo = await customer(app, '7805550999', 'Demo Person');
  await db.query(`UPDATE users SET email = 'demo@example.com' WHERE phone = '+17805550999'`);
  const hours = (h: number) => new Date(app.ctx.now().getTime() + h * 3_600_000).toISOString();
  await real.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 3000 });
  await demo.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 3000 });
  await db.query(`UPDATE users SET stripe_customer_id = 'cus_sandbox', card_last4 = '4242' WHERE phone = '+14035550101'`);

  assert.equal(await resetTestDataOnFirstLiveStart(app.ctx, 'sk_test_x'), false, 'test keys change nothing');
  assert.equal((await db.query('SELECT 1 FROM orders')).length, 2);

  assert.equal(await resetTestDataOnFirstLiveStart(app.ctx, 'sk_live_x'), true);
  assert.equal((await db.query('SELECT 1 FROM orders')).length, 0);
  assert.equal((await db.query(`SELECT 1 FROM users WHERE phone = '+17805550999'`)).length, 0, 'demo user gone');
  const [u] = await db.query<{ stripe_customer_id: string | null; card_last4: string | null }>(`SELECT stripe_customer_id, card_last4 FROM users WHERE phone = '+14035550101'`);
  assert.deepEqual(u, { stripe_customer_id: null, card_last4: null }, 'real user kept, sandbox card forgotten');

  // a new real order after going live survives the next restart
  await db.query(`UPDATE users SET stripe_customer_id = 'cus_live', payment_method_id = 'pm_live', card_last4 = '4242', card_brand = 'visa' WHERE phone = '+14035550101'`);
  const o = await real.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 3000 });
  assert.equal(o.number, 1, 'order numbers start again');
  assert.equal(await resetTestDataOnFirstLiveStart(app.ctx, 'sk_live_x'), false);
  assert.equal((await db.query('SELECT 1 FROM orders')).length, 1);
});

test('existing driver payout accounts are switched to weekly payouts once', async () => {
  const d = await onboardDriver(app, '5875550142', { name: 'Weekly Driver', tier: 'basic' });
  await app.ctx.db.query(`UPDATE drivers SET stripe_account_id = 'acct_real123' WHERE user_id = $1`, [d.id]);
  const weekly = () => app.payments.calls.filter((c) => c.op === 'weeklyPayouts').map((c) => (c.args as { accountId: string }).accountId);
  assert.equal(await switchToWeeklyPayouts(app.ctx), 1);
  assert.deepEqual(weekly(), ['acct_real123']);
  assert.equal(await switchToWeeklyPayouts(app.ctx), 0, 'only once');
  assert.deepEqual(weekly(), ['acct_real123']);
});
