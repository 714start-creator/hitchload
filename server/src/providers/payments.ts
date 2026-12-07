// Payments: Stripe (customers + saved cards, PaymentIntents, Connect Express
// payouts, Identity) behind one interface, plus an in-memory fake for dev/tests.
import { createHmac, randomUUID } from 'node:crypto';
import { safeEqual } from '../lib/crypto.js';

export interface CardInfo {
  paymentMethodId: string;
  brand: string;
  last4: string;
}

export type ChargeResult =
  | { ok: true; paymentIntentId: string; chargeId: string }
  | { ok: false; error: string; paymentIntentId?: string };

export interface StripeEvent {
  id: string;
  type: string;
  data: { object: Record<string, any> };
}

export interface Payments {
  readonly kind: 'stripe' | 'fake';
  ensureCustomer(u: { id: string; phone: string; name: string | null; email: string | null; stripeCustomerId: string | null }): Promise<string>;
  /** Everything the mobile PaymentSheet needs to save a card (setup mode). */
  createCardSetup(customerId: string): Promise<{ setupIntentClientSecret: string; ephemeralKeySecret: string; customerId: string }>;
  /** Most recent saved card; also makes it the customer's default. */
  latestCard(customerId: string): Promise<CardInfo | null>;
  charge(a: { customerId: string; paymentMethodId: string; amountCents: number; orderId: string; orderNumber: number; idempotencyKey: string }): Promise<ChargeResult>;
  refund(a: { paymentIntentId: string; amountCents: number; idempotencyKey: string }): Promise<{ refundId: string }>;
  transfer(a: { accountId: string; amountCents: number; chargeId: string; orderId: string; idempotencyKey: string }): Promise<{ transferId: string }>;
  createConnectedAccount(a: { userId: string; email: string | null; phone: string; name?: string | null; profileUrl?: string }): Promise<string>;
  onboardingLink(accountId: string, returnUrl: string, refreshUrl: string, profileUrl?: string): Promise<string>;
  accountPayoutsEnabled(accountId: string): Promise<boolean>;
  /** Weekly payout schedule on the driver's account. False when Stripe refused it. */
  setWeeklyPayouts(accountId: string): Promise<boolean>;
  createIdentitySession(a: { userId: string; returnUrl: string }): Promise<{ id: string; url: string; clientSecret: string }>;
  parseWebhook(raw: Buffer, signature: string | undefined): StripeEvent | null;
}

// ---------------------------------------------------------------- Stripe (REST)

const API_ROOT = 'https://api.stripe.com';
const API = API_ROOT + '/v1';
const VERSION = '2024-06-20';
/** API version for the v2 (Accounts v2) endpoints. */
/**
 * Drivers have no website. Stripe onboarding asks for a website OR a description of the business;
 * prefilling the description means the website question is not asked.
 */
// profile url: the driver's public page on the platform (Stripe asks for a website; drivers have none)
const driverProfile = (url?: string) => ({
  ...(url ? { business_url: url } : {}),
  product_description: 'Independent delivery driver. Picks up and delivers customers\' items (parcels, furniture, appliances) as a contractor through the Hitchload marketplace (hitchload.ca), which collects payment from customers and pays the driver per delivery.',
});

const VERSION_V2 = '2026-11-18.endive';

function form(obj: Record<string, unknown>, prefix = '', out: string[] = []): string[] {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (typeof x === 'object' ? form(x as Record<string, unknown>, `${key}[${i}]`, out) : out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(x))}`)));
    else if (typeof v === 'object') form(v as Record<string, unknown>, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out;
}
export const stripeForm = (obj: Record<string, unknown>) => form(obj).join('&');

export class StripeError extends Error {
  constructor(message: string, readonly status: number, readonly body: any) {
    super(message);
  }
}

/** True when Stripe says the customer / account we stored does not exist in this Stripe account
 *  (ids from the local stand-in, or from sandbox after switching to live keys). */
export function isMissingStripeObject(e: unknown, param?: string): boolean {
  if (!(e instanceof StripeError)) return false;
  const err = e.body?.error;
  if (err?.code !== 'resource_missing' && err?.code !== 'not_found' && !(e.status === 403 && /does not have access to account|not connected to your platform/i.test(err?.message ?? ''))) return false;
  return !param || !err?.param || err.param === param || String(err.message ?? '').includes(param);
}

/** webhookSecrets: one per Stripe endpoint (platform events, connected-account events); a signature valid for any of them is accepted. */
export function createStripePayments(secretKey: string, webhookSecrets: string | (string | undefined)[] | undefined, payoutDay = 'friday'): Payments {
  const secrets = (Array.isArray(webhookSecrets) ? webhookSecrets : [webhookSecrets]).filter((x): x is string => !!x);
  async function call<T = any>(method: 'GET' | 'POST' | 'DELETE', path: string, params?: Record<string, unknown>, opts: { idempotencyKey?: string; version?: string; account?: string } = {}): Promise<T> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${secretKey}`,
      'Stripe-Version': opts.version ?? VERSION,
    };
    let url = API + path;
    let body: string | undefined;
    if (params && method === 'GET') url += '?' + stripeForm(params);
    else if (params) {
      body = stripeForm(params);
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }
    if (opts.idempotencyKey) headers['Idempotency-Key'] = opts.idempotencyKey;
    if (opts.account) headers['Stripe-Account'] = opts.account;
    const res = await fetch(url, { method, headers, body });
    const json = (await res.json()) as any;
    if (!res.ok) throw new StripeError(json?.error?.message ?? `Stripe ${res.status}`, res.status, json);
    return json as T;
  }

  /**
   * Drivers are paid out once a week (one payout fee per week instead of one per delivery).
   * Balance Settings is the payout-settings API for Accounts v2. Best effort: a failure must not block onboarding.
   */
  async function weeklyPayouts(accountId: string): Promise<boolean> {
    try {
      await call('POST', '/balance_settings', { payments: { payouts: { schedule: { interval: 'weekly', weekly_payout_days: [payoutDay] } } } }, { account: accountId, version: VERSION_V2 });
      return true;
    } catch (e) {
      console.warn(`payout schedule for ${accountId}: ${e instanceof Error ? e.message : e}`);
      return false;
    }
  }

  /** Stripe API v2: JSON bodies and its own version header. */
  async function callV2<T = any>(method: 'GET' | 'POST', path: string, body?: Record<string, unknown>, idempotencyKey?: string): Promise<T> {
    const headers: Record<string, string> = { Authorization: `Bearer ${secretKey}`, 'Stripe-Version': VERSION_V2 };
    if (body) headers['Content-Type'] = 'application/json';
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
    const res = await fetch(API_ROOT + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) throw new StripeError(json?.error?.message ?? `Stripe ${res.status}`, res.status, json);
    return json as T;
  }

  return {
    kind: 'stripe',
    async ensureCustomer(u) {
      if (u.stripeCustomerId) return u.stripeCustomerId;
      const c = await call('POST', '/customers', { phone: u.phone, name: u.name ?? undefined, email: u.email ?? undefined, metadata: { user_id: u.id } }, { idempotencyKey: `customer-${u.id}` });
      return c.id as string;
    },
    async createCardSetup(customerId) {
      const ek = await call('POST', '/ephemeral_keys', { customer: customerId });
      const si = await call('POST', '/setup_intents', { customer: customerId, usage: 'off_session', payment_method_types: ['card'] });
      return { setupIntentClientSecret: si.client_secret, ephemeralKeySecret: ek.secret, customerId };
    },
    async latestCard(customerId) {
      const list = await call('GET', '/payment_methods', { customer: customerId, type: 'card', limit: 1 });
      const pm = list.data?.[0];
      if (!pm) return null;
      await call('POST', `/customers/${customerId}`, { invoice_settings: { default_payment_method: pm.id } });
      return { paymentMethodId: pm.id, brand: pm.card?.brand ?? 'card', last4: pm.card?.last4 ?? '????' };
    },
    async charge(a) {
      try {
        const pi = await call(
          'POST',
          '/payment_intents',
          {
            amount: a.amountCents,
            currency: 'cad',
            customer: a.customerId,
            payment_method: a.paymentMethodId,
            off_session: true,
            confirm: true,
            transfer_group: `order_${a.orderId}`,
            description: `Hitchload order #${a.orderNumber}`,
            metadata: { order_id: a.orderId },
          },
          { idempotencyKey: a.idempotencyKey },
        );
        if (pi.status === 'requires_action') return { ok: false, error: 'authentication_required', paymentIntentId: pi.id };
        if (pi.status !== 'succeeded') return { ok: false, error: `payment_${pi.status}`, paymentIntentId: pi.id };
        return { ok: true, paymentIntentId: pi.id, chargeId: pi.latest_charge as string };
      } catch (e) {
        if (e instanceof StripeError) {
          return { ok: false, error: e.body?.error?.decline_code ?? e.body?.error?.code ?? 'card_error', paymentIntentId: e.body?.error?.payment_intent?.id };
        }
        throw e;
      }
    },
    async refund(a) {
      const r = await call('POST', '/refunds', { payment_intent: a.paymentIntentId, amount: a.amountCents }, { idempotencyKey: a.idempotencyKey });
      return { refundId: r.id };
    },
    async transfer(a) {
      const t = await call(
        'POST',
        '/transfers',
        { amount: a.amountCents, currency: 'cad', destination: a.accountId, source_transaction: a.chargeId, transfer_group: `order_${a.orderId}`, metadata: { order_id: a.orderId } },
        { idempotencyKey: a.idempotencyKey },
      );
      return { transferId: t.id };
    },
    // Drivers' payout accounts: Accounts v2 (Stripe refuses v1 "type: express" accounts for new platforms).
    // Marketplace recipient: Express Dashboard, the platform pays Stripe fees and carries negative balances.
    async createConnectedAccount(a) {
      const acct = await callV2(
        'POST',
        '/v2/core/accounts',
        {
          contact_email: a.email ?? undefined,
          display_name: a.name ?? undefined,
          dashboard: 'express',
          identity: { country: 'ca' },
          defaults: { responsibilities: { fees_collector: 'application', losses_collector: 'application' }, profile: driverProfile(a.profileUrl) },
          configuration: { recipient: { capabilities: { stripe_balance: { stripe_transfers: { requested: true } } } } },
          metadata: { user_id: a.userId },
        },
        `account-v2-${a.userId}`,
      );
      await weeklyPayouts(acct.id);
      return acct.id as string;
    },
    async onboardingLink(accountId, returnUrl, refreshUrl, profileUrl) {
      // accounts made before weekly payouts: switch them when the driver opens onboarding again
      await weeklyPayouts(accountId);
      try {
        // accounts made before the description was prefilled: add it, so onboarding does not ask for a website
        await callV2('POST', `/v2/core/accounts/${accountId}`, { defaults: { profile: driverProfile(profileUrl) } }).catch((e) => {
          if (isMissingStripeObject(e)) throw e;
        });
        const link = await callV2('POST', '/v2/core/account_links', {
          account: accountId,
          use_case: { type: 'account_onboarding', account_onboarding: { configurations: ['recipient'], return_url: returnUrl, refresh_url: refreshUrl } },
        });
        return link.url as string;
      } catch (e) {
        if (isMissingStripeObject(e)) throw e;
        // an account made with the v1 API: v1 onboarding link
        await call('POST', `/accounts/${accountId}`, { business_profile: { product_description: driverProfile().product_description, ...(profileUrl ? { url: profileUrl } : {}) } }).catch(() => undefined);
        const link = await call('POST', '/account_links', { account: accountId, return_url: returnUrl, refresh_url: refreshUrl, type: 'account_onboarding' });
        return link.url as string;
      }
    },
    setWeeklyPayouts: (accountId) => weeklyPayouts(accountId),
    async accountPayoutsEnabled(accountId) {
      try {
        const acct = await callV2('GET', `/v2/core/accounts/${accountId}?include=configuration.recipient`);
        return acct.configuration?.recipient?.capabilities?.stripe_balance?.stripe_transfers?.status === 'active';
      } catch (e) {
        if (isMissingStripeObject(e)) throw e;
        const acct = await call('GET', `/accounts/${accountId}`);
        return Boolean(acct.payouts_enabled);
      }
    },
    async createIdentitySession(a) {
      const s = await call('POST', '/identity/verification_sessions', {
        type: 'document',
        options: { document: { require_matching_selfie: true, allowed_types: ['driving_license'] } },
        metadata: { user_id: a.userId },
        return_url: a.returnUrl,
      });
      return { id: s.id, url: s.url, clientSecret: s.client_secret };
    },
    parseWebhook(raw, signature) {
      if (!signature) return null;
      for (const secret of secrets) {
        const ev = verifyStripeSignature(raw, signature, secret);
        if (ev) return ev;
      }
      return null;
    },
  };
}

/** Stripe-Signature: t=timestamp,v1=hex(hmac_sha256(secret, `${t}.${payload}`)) */
export function verifyStripeSignature(raw: Buffer, header: string, secret: string, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)): StripeEvent | null {
  const parts = Object.create(null) as Record<string, string[]>;
  for (const kv of header.split(',')) {
    const i = kv.indexOf('=');
    if (i < 0) continue;
    const k = kv.slice(0, i).trim();
    (parts[k] ??= []).push(kv.slice(i + 1).trim());
  }
  const t = Number(parts.t?.[0]);
  if (!Number.isFinite(t) || Math.abs(nowSec - t) > toleranceSec) return null;
  const expected = createHmac('sha256', secret).update(`${t}.`).update(raw).digest('hex');
  if (!(parts.v1 ?? []).some((sig) => safeEqual(sig, expected))) return null;
  try {
    return JSON.parse(raw.toString('utf8')) as StripeEvent;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- Fake

export interface FakePayments extends Payments {
  calls: { op: string; args: unknown }[];
  /** cards per customer; a card whose last4 is '0002' always declines */
  cards: Map<string, CardInfo>;
  addCard(customerId: string, last4?: string): CardInfo;
  accountsReady: Set<string>;
  identity: Map<string, string>; // sessionId -> userId
}

export function createFakePayments(): FakePayments {
  const calls: { op: string; args: unknown }[] = [];
  const cards = new Map<string, CardInfo>();
  const accountsReady = new Set<string>();
  const identity = new Map<string, string>();
  const rec = (op: string, args: unknown) => calls.push({ op, args });
  const fake: FakePayments = {
    kind: 'fake',
    calls,
    cards,
    accountsReady,
    identity,
    addCard(customerId, last4 = '4242') {
      const c = { paymentMethodId: `pm_fake_${randomUUID().slice(0, 8)}`, brand: 'visa', last4 };
      cards.set(customerId, c);
      return c;
    },
    async ensureCustomer(u) {
      rec('ensureCustomer', u.id);
      return u.stripeCustomerId ?? `cus_fake_${u.id.slice(0, 8)}`;
    },
    async createCardSetup(customerId) {
      rec('createCardSetup', customerId);
      return { setupIntentClientSecret: `seti_fake_${customerId}_secret`, ephemeralKeySecret: 'ek_fake', customerId };
    },
    async latestCard(customerId) {
      return cards.get(customerId) ?? null;
    },
    async charge(a) {
      rec('charge', a);
      const card = [...cards.values()].find((c) => c.paymentMethodId === a.paymentMethodId);
      // test cards live in memory; after a server restart a saved test card (pm_fake_…) is still valid
      const known = card ?? (a.paymentMethodId.startsWith('pm_fake_') ? { last4: '4242' } : null);
      if (!known) return { ok: false, error: 'card_missing', paymentIntentId: `pi_fake_${a.idempotencyKey}` };
      if (known.last4 === '0002') return { ok: false, error: 'card_declined', paymentIntentId: `pi_fake_${a.idempotencyKey}` };
      if (known.last4 === '9995') return { ok: false, error: 'insufficient_funds', paymentIntentId: `pi_fake_${a.idempotencyKey}` };
      return { ok: true, paymentIntentId: `pi_fake_${a.orderId.slice(0, 8)}_${calls.length}`, chargeId: `ch_fake_${calls.length}` };
    },
    async refund(a) {
      rec('refund', a);
      return { refundId: `re_fake_${calls.length}` };
    },
    async transfer(a) {
      rec('transfer', a);
      return { transferId: `tr_fake_${calls.length}` };
    },
    async createConnectedAccount(a) {
      rec('createConnectedAccount', a.userId);
      return `acct_fake_${a.userId.slice(0, 8)}`;
    },
    async onboardingLink(accountId) {
      accountsReady.add(accountId); // dev: onboarding completes instantly
      return `https://connect.stripe.test/onboarding/${accountId}`;
    },
    async setWeeklyPayouts(accountId) {
      rec('weeklyPayouts', { accountId });
      return true;
    },
    async accountPayoutsEnabled(accountId) {
      return accountsReady.has(accountId);
    },
    async createIdentitySession(a) {
      const id = `vs_fake_${a.userId.slice(0, 8)}`;
      identity.set(id, a.userId);
      return { id, url: `https://verify.stripe.test/${id}`, clientSecret: `${id}_secret` };
    },
    parseWebhook(raw) {
      try {
        return JSON.parse(raw.toString('utf8')) as StripeEvent;
      } catch {
        return null;
      }
    },
  };
  return fake;
}
