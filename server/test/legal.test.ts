// Accepted versions of the Terms and the Driver Agreement: an older acceptance asks again.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { DRIVER_AGREEMENT_VERSION, TERMS_VERSION } from '../src/legal.js';
import { customer, expectError, onboardDriver, places, startTestApp, type TestApp } from './helpers.js';

let app: TestApp;
before(async () => {
  app = await startTestApp('legal');
});
after(async () => {
  await app?.close();
});

const hours = (h: number) => new Date(app.ctx.now().getTime() + h * 3_600_000).toISOString();

test('the version in each legal text matches the version users accept', () => {
  for (const [doc, v] of [['terms', TERMS_VERSION], ['privacy', TERMS_VERSION], ['prohibited', TERMS_VERSION], ['driver-agreement', DRIVER_AGREEMENT_VERSION]] as const) {
    for (const lang of ['en', 'fr']) {
      const text = readFileSync(new URL(`../../web/src/legal/${doc}.${lang}.md`, import.meta.url), 'utf8');
      assert.match(text, new RegExp(`Version ${v}`), `${doc}.${lang}.md`);
    }
  }
});

test('a customer who accepted an older version of the Terms must accept again before ordering', async () => {
  const c = await customer(app, '4035550301', 'Vera Old');
  assert.equal((await c.api.get('/v1/me')).termsAccepted, true);
  await app.ctx.db.query(`UPDATE users SET terms_version = '2025-01-01' WHERE id = $1`, [c.user.id]);
  const me = await c.api.get('/v1/me');
  assert.equal(me.termsAccepted, false);
  const order = { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 3000 };
  await expectError(c.api.post('/v1/orders', order), 400, 'profile_incomplete');
  const again = await c.api.patch('/v1/me', { acceptTerms: true });
  assert.equal(again.termsAccepted, true);
  assert.equal(again.termsVersion, TERMS_VERSION);
  await c.api.post('/v1/orders', order);
});

test('a driver on an older Driver Agreement cannot take jobs or post trips until accepting the new one', async () => {
  const c = await customer(app, '4035550302', 'Ola Sender');
  const d = await onboardDriver(app, '5875550303', { name: 'Ivan Old', tier: 'pro' });
  const o = await c.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.whyteAve, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(30), windowEnd: hours(34), priceCents: 4000 });
  await app.ctx.db.query(`UPDATE drivers SET agreement_version = '2025-01-01' WHERE user_id = $1`, [d.id]);
  await expectError(d.api.post(`/v1/driver/orders/${o.id}/take`), 409, 'agreement_update');
  const setup = await d.api.get('/v1/driver');
  assert.equal(setup.checklist.find((x: { key: string }) => x.key === 'agreement').done, false);
  const quiz = await d.api.get('/v1/driver/quiz');
  await d.api.post('/v1/driver/agreement', { answers: Object.fromEntries(quiz.map((q: { id: string }) => [q.id, 0])), acceptAgreement: true });
  await d.api.post(`/v1/driver/orders/${o.id}/take`);
});
