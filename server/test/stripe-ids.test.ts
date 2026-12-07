// Switching from the local payment stand-in (or sandbox) to other Stripe keys: stored ids that
// this Stripe account does not know are dropped instead of breaking "Save card" and payouts.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { StripeError } from '../src/providers/payments.js';
import { dropStandInPaymentIds } from '../src/services/payouts.js';
import { startCardSetup } from '../src/services/users.js';
import { customer, startTestApp, type TestApp } from './helpers.js';

let app: TestApp;
before(async () => {
  app = await startTestApp('stripeids');
});
after(async () => {
  await app?.close();
});

const missing = (param: string) => new StripeError(`No such ${param}`, 400, { error: { code: 'resource_missing', param, message: `No such ${param}: 'x'` } });

test('stand-in ids are cleared on start with real Stripe; a customer unknown to Stripe is recreated', async () => {
  const c = await customer(app, '7805550971', 'Carla Card');
  const [u] = await app.ctx.db.query<{ id: string; stripe_customer_id: string; card_last4: string }>(`SELECT id, stripe_customer_id, card_last4 FROM users WHERE phone = '+17805550971'`);
  assert.match(u!.stripe_customer_id, /^cus_fake_/);
  assert.equal(u!.card_last4, '4242');

  await dropStandInPaymentIds(app.ctx);
  const [cleared] = await app.ctx.db.query<{ stripe_customer_id: string | null; card_last4: string | null; payment_method_id: string | null }>('SELECT stripe_customer_id, card_last4, payment_method_id FROM users WHERE id = $1', [u!.id]);
  assert.deepEqual(cleared, { stripe_customer_id: null, card_last4: null, payment_method_id: null });
  assert.equal((await c.api.get('/v1/me')).card ?? null, null, 'the account no longer shows the test card');

  // a real-looking id from another Stripe account (sandbox → live): Stripe answers resource_missing once
  await app.ctx.db.query(`UPDATE users SET stripe_customer_id = 'cus_from_sandbox', card_last4 = '4242', card_brand = 'visa', payment_method_id = 'pm_x' WHERE id = $1`, [u!.id]);
  const pay = app.ctx.payments as any;
  const orig = pay.createCardSetup;
  pay.createCardSetup = async (customerId: string) => {
    if (customerId === 'cus_from_sandbox') throw missing('customer');
    return orig.call(pay, customerId);
  };
  try {
    const s = await startCardSetup(app.ctx, u!.id);
    assert.notEqual(s.customerId, 'cus_from_sandbox');
  } finally {
    pay.createCardSetup = orig;
  }
  const [after] = await app.ctx.db.query<{ stripe_customer_id: string; card_last4: string | null }>('SELECT stripe_customer_id, card_last4 FROM users WHERE id = $1', [u!.id]);
  assert.notEqual(after!.stripe_customer_id, 'cus_from_sandbox');
  assert.equal(after!.card_last4, null, 'the old card is forgotten');

  // other Stripe errors are not swallowed
  pay.createCardSetup = async () => {
    throw new StripeError('Your card was declined', 402, { error: { code: 'card_declined' } });
  };
  try {
    await assert.rejects(startCardSetup(app.ctx, u!.id), /declined/);
  } finally {
    pay.createCardSetup = orig;
  }
});

test('outside-service failures come back with their own code, not a bare 500', async () => {
  const c = await customer(app, '7805550972', 'Sam Service');
  const pay = app.ctx.payments as any;
  const orig = pay.createCardSetup;
  pay.createCardSetup = async () => {
    throw new StripeError('Stripe is down', 500, { error: { message: 'down' } });
  };
  try {
    await assert.rejects(c.api.post('/v1/me/card/setup'), (e: any) => e.status === 502 && e.body?.error?.code === 'payment_service_error');
  } finally {
    pay.createCardSetup = orig;
  }
  const mail = app.ctx.email as any;
  const send = mail.send;
  mail.send = async () => {
    throw new Error('Resend 401: {"message":"API key is invalid"}');
  };
  try {
    await assert.rejects(c.api.post('/v1/me/email/verify'), (e: any) => e.status === 502 && e.body?.error?.code === 'email_service_error');
  } finally {
    mail.send = send;
  }
});

test('driver payout accounts are created with Stripe Accounts v2 (JSON, v2 version header)', async () => {
  const { createStripePayments } = await import('../src/providers/payments.js');
  const calls: { url: string; method: string; headers: Record<string, string>; body: any }[] = [];
  const realFetch = globalThis.fetch;
  const schedules: string[] = []; // weekly payout schedule calls (Balance Settings), checked in unit.test.ts
  globalThis.fetch = (async (url: string, init: any) => {
    const res = (status: number, json: unknown) => new Response(JSON.stringify(json), { status, headers: { 'Content-Type': 'application/json' } });
    if (url.endsWith('/v1/balance_settings')) return schedules.push(init.headers['Stripe-Account']), res(200, {});
    calls.push({ url, method: init.method, headers: init.headers, body: init.body && init.headers['Content-Type'] === 'application/json' ? JSON.parse(init.body) : init.body });
    if (url.endsWith('/v2/core/accounts')) return res(200, { id: 'acct_v2test' });
    if (url.endsWith('/v2/core/account_links')) return res(200, { url: 'https://connect.stripe.com/setup/x' });
    if (url.includes('/v2/core/accounts/acct_v2test')) return res(200, { configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { status: 'active' } } } } } });
    return res(404, { error: { code: 'not_found', message: 'nope' } });
  }) as typeof fetch;
  try {
    const p = createStripePayments('sk_test_x', 'whsec_x');
    const id = await p.createConnectedAccount({ userId: 'u1', email: 'd@example.com', phone: '+17805550000', name: 'Dan Driver' });
    assert.equal(id, 'acct_v2test');
    const create = calls[0]!;
    assert.equal(create.headers['Stripe-Version'], '2026-11-18.endive');
    assert.equal(create.body.dashboard, 'express');
    assert.equal(create.body.contact_email, 'd@example.com');
    assert.deepEqual(create.body.defaults.responsibilities, { fees_collector: 'application', losses_collector: 'application' });
    assert.equal(create.body.configuration.recipient.capabilities.stripe_balance.stripe_transfers.requested, true);
    assert.equal(create.body.type, undefined, 'no v1 account type');
    // drivers have no website: the business description is prefilled so onboarding does not ask for one
    assert.match(create.body.defaults.profile.product_description, /delivery driver/);
    assert.equal(create.body.defaults.profile.business_url, undefined);
    assert.equal(await p.onboardingLink(id, 'https://r', 'https://f'), 'https://connect.stripe.com/setup/x');
    // older accounts get the description added before the onboarding link is made
    assert.match(calls[1]!.url, /\/v2\/core\/accounts\/acct_v2test$/);
    assert.match(calls[1]!.body.defaults.profile.product_description, /delivery driver/);
    assert.deepEqual(calls[2]!.body.use_case.account_onboarding.configurations, ['recipient']);
    assert.equal(await p.accountPayoutsEnabled(id), true);
  } finally {
    globalThis.fetch = realFetch;
  }
});
