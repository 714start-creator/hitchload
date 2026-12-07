// The driver is paid 72 hours after delivery (unless the customer opens a dispute),
// and fees or refunds charged to the driver come off the next payouts.
process.env.PAYOUT_HOLD_HOURS = '72';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { payDuePayouts } from '../src/services/payouts.js';
import { ADMIN_PHONE, client, customer, expectError, JPEG, onboardDriver, places, signIn, startTestApp, type TestApp } from './helpers.js';

let app: TestApp;
before(async () => {
  app = await startTestApp('payouthold');
});
after(async () => {
  await app?.close();
});

const hours = (h: number) => new Date(app.ctx.now().getTime() + h * 3_600_000).toISOString();
const transfers = () => app.payments.calls.filter((c) => c.op === 'transfer').map((c) => (c.args as { amountCents: number; orderId: string }));

async function upload(api: ReturnType<typeof client>, purpose: string): Promise<string> {
  return (await api.post(`/v1/uploads?purpose=${purpose}`, JPEG, { 'Content-Type': 'image/jpeg' })).key;
}

/** A $100 order taken and delivered by the driver; returns the order id. */
async function deliveredOrder(c: Awaited<ReturnType<typeof customer>>, d: Awaited<ReturnType<typeof onboardDriver>>) {
  const o = await c.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(1), windowEnd: hours(3), priceCents: 10000 });
  app.advance(5 * 60_000);
  await d.api.post(`/v1/driver/orders/${o.id}/take`);
  await d.api.post(`/v1/driver/orders/${o.id}/en-route`);
  await d.api.post(`/v1/driver/orders/${o.id}/pickup`, { photoKeys: [await upload(d.api, 'pickup')] });
  await d.api.post(`/v1/driver/orders/${o.id}/depart`);
  await d.api.post(`/v1/driver/orders/${o.id}/delivery-photos`, { photoKeys: [await upload(d.api, 'delivery')] });
  const pin = (await c.api.get(`/v1/orders/${o.id}`)).pin;
  await d.api.post(`/v1/driver/orders/${o.id}/deliver`, { pin });
  return o.id as string;
}

test('payout 72 hours after delivery; an open dispute holds it; a refund charged to the driver is deducted', async () => {
  const c = await customer(app, '7805550601', 'Cora Hold');
  const d = await onboardDriver(app, '7805550602', { name: 'Dima Hold', tier: 'pro' });
  await d.api.post('/v1/driver/tax', { type: 'sin', number: '046 454 286' });
  const before = transfers().length;
  const id = await deliveredOrder(c, d);
  // nothing right away: the customer has 72 hours to report a problem
  assert.equal(transfers().length, before);
  const job = await d.api.get(`/v1/driver/orders/${id}`);
  assert.ok(job.payoutDueAt, 'the driver sees when the payout is due');
  assert.equal((await d.api.get('/v1/driver/earnings')).pendingCents, 9500);
  app.advance(71 * 3_600_000);
  await payDuePayouts(app.ctx);
  assert.equal(transfers().length, before, 'not before 72 hours');
  // the customer reports damage: the payout waits for the decision
  await c.api.post(`/v1/orders/${id}/disputes`, { reason: 'The table top is cracked' });
  app.advance(2 * 3_600_000);
  await payDuePayouts(app.ctx);
  assert.equal(transfers().length, before, 'held while the dispute is open');
  const admin = await signIn(app, ADMIN_PHONE);
  const [dispute] = await admin.api.get('/v1/admin/disputes');
  await admin.api.post(`/v1/admin/disputes/${dispute.id}/resolve`, { resolution: 'Damage in transit, partial refund charged to the driver', action: 'refund', refundCents: 2000, chargeDriver: true });
  await payDuePayouts(app.ctx);
  const t = transfers().slice(before);
  assert.equal(t.length, 1);
  assert.equal(t[0]!.amountCents, 9500 - 2000, '$95 earned minus the $20 refund charged to the driver');
  const charges = await d.api.get('/v1/driver/charges');
  assert.equal(charges[0].kind, 'refund');
  assert.equal(charges[0].outstandingCents, 0);
});

test('admin charges a reliability fee (15% or $25); it is logged, shown to the driver and deducted from the next payout', async () => {
  const c = await customer(app, '7805550611', 'Cara Fee');
  const d = await onboardDriver(app, '7805550612', { name: 'Danylo Fee', tier: 'pro' });
  await d.api.post('/v1/driver/tax', { type: 'sin', number: '046 454 286' });
  const admin = await signIn(app, ADMIN_PHONE);
  // a $100 order the driver confirmed and then dropped late
  const o = await c.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 10000 });
  app.advance(5 * 60_000);
  await d.api.post(`/v1/driver/orders/${o.id}/take`);
  await d.api.post(`/v1/driver/orders/${o.id}/drop`, { reason: 'Truck broke down' }).catch(() => undefined);
  await expectError(admin.api.post(`/v1/admin/drivers/${d.id}/charges`, { kind: 'other', reason: 'No amount given' }), 400, 'amount_required');
  const fee = await admin.api.post(`/v1/admin/drivers/${d.id}/charges`, { kind: 'reliability_fee', orderId: o.id, reason: 'Cancelled 2 hours before loading' });
  assert.equal(fee.amountCents, 2500, '15% of $100 is $15, so the $25 minimum applies');
  const [log] = await app.ctx.db.query<{ action: string }>(`SELECT action FROM audit_log WHERE target = $1 AND action = 'driver_charge'`, [d.id]);
  assert.ok(log, 'in the audit log');
  assert.equal((await d.api.get('/v1/driver/earnings')).owedCents, 2500);
  // a wrong charge can be cancelled (also logged)
  const extra = await admin.api.post(`/v1/admin/drivers/${d.id}/charges`, { kind: 'other', amountCents: 999, reason: 'Entered by mistake' });
  await admin.api.post(`/v1/admin/charges/${extra.id}/cancel`, { reason: 'Mistake' });
  // the next delivery pays $95 minus the $25 fee
  const before = transfers().length;
  const id = await deliveredOrder(c, d);
  app.advance(73 * 3_600_000);
  await payDuePayouts(app.ctx);
  const t = transfers().slice(before);
  assert.equal(t.length, 1);
  assert.equal(t[0]!.orderId, id);
  assert.equal(t[0]!.amountCents, 9500 - 2500);
  assert.equal((await d.api.get('/v1/driver/earnings')).owedCents, 0);
});
