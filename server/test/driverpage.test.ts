// The driver's public page (website on the Stripe payout profile) and the ID-check-unavailable message.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { StripeError } from '../src/providers/payments.js';
import { expectError, onboardDriver, startTestApp, type TestApp } from './helpers.js';

let app: TestApp;
before(async () => {
  app = await startTestApp('driverpage');
});
after(async () => {
  await app?.close();
});

test('each driver has a public page; unknown ids get 404', async () => {
  const d = await onboardDriver(app, '7805550881', { name: 'Ivan Petrenko', tier: 'basic', vehicle: 'pickup', homeCity: 'Edmonton', approve: false });
  const res = await fetch(`${app.url}/d/${d.id}`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /Ivan P\./);
  assert.match(html, /Independent delivery driver/);
  assert.match(html, /Pickup truck/);
  assert.doesNotMatch(html, /Petrenko/, 'only the initial of the last name');
  assert.equal((await fetch(`${app.url}/d/00000000-0000-0000-0000-000000000000`)).status, 404);
});

test('Stripe Identity not enabled: the driver gets a clear message, not a generic error', async () => {
  const d = await onboardDriver(app, '7805550882', { name: 'Olga Test', tier: 'basic', approve: false });
  await app.ctx.db.query(`UPDATE drivers SET identity_status = 'none' WHERE user_id = $1`, [d.id]);
  const pay = app.ctx.payments as any;
  const orig = pay.createIdentitySession;
  pay.createIdentitySession = async () => { throw new StripeError('identity', 403, { error: { code: 'identity_api_invalid_application' } }); };
  try {
    await expectError(d.api.post('/v1/driver/identity'), 503, 'identity_unavailable');
  } finally {
    pay.createIdentitySession = orig;
  }
});
