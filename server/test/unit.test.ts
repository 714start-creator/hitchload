import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { test } from 'node:test';
import { loadConfig } from '../src/config.js';
import { filterContacts, numberFragment } from '../src/lib/contactFilter.js';
import { decrypt, encrypt, signToken, verifyToken } from '../src/lib/crypto.js';
import { haversineKm, matchRoute, roadKm, sameCity } from '../src/lib/geo.js';
import { inQuietHours, normalizePhone } from '../src/lib/phone.js';
import { breakdown, cancelSplit, cargoLimitCents, insuranceCents, suggestPriceCents, tripPriceCents } from '../src/lib/pricing.js';
import { inlineParams } from '../src/db/psql.js';
import { createStripePayments, stripeForm, verifyStripeSignature } from '../src/providers/payments.js';
import { presignGet } from '../src/providers/storage.js';
import { checklist, maxSizeFor, validSin } from '../src/services/drivers.js';
import { sizeFits } from '../src/services/trips.js';
import { CITIES, findCity } from '../src/data/cities.js';

const rules = { ...loadConfig().rules, cargoLimits: true }; // the limits keep their tests; production has them off for now
const edm = findCity('Edmonton')!;
const rd = findCity('Red Deer')!;
const cgy = findCity('Calgary')!;

test('suggested prices follow the tariff table', () => {
  assert.equal(suggestPriceCents('L', 8, false), 7500); // city base, under 10 km
  assert.equal(suggestPriceCents('L', 20, false), 9000); // 75 + 10 km * 1.5
  assert.equal(suggestPriceCents('M', 300, true), 9500); // 30 + 300 * 0.22 = 96 -> 95
  assert.equal(suggestPriceCents('S', 1, false), 1500);
  assert.equal(suggestPriceCents('S', 1, false, 6000), 6000); // in town: never below the minimum
  assert.equal(suggestPriceCents('L', 8, false, 6000), 7500);
  assert.equal(suggestPriceCents('S', 60, true, 6000), 2500); // between cities the minimum does not apply
  assert.equal(rules.cityMinPriceCents, 6000);
  assert.equal(tripPriceCents('M', 300, rules), 7500); // 20% off 95 = 76 -> 75
});

test('client service fee is never below $3', () => {
  const small = breakdown(500, false, 0, rules); // $5 order: 5% would be 25¢
  assert.deepEqual([small.clientFeeCents, small.clientTotalCents, small.driverNetCents], [300, 800, 475]);
  assert.equal(breakdown(6000, false, 0, rules).clientFeeCents, 300); // $60: exactly 5% = $3
  assert.equal(breakdown(10000, false, 0, rules).clientFeeCents, 500); // $100: 5% wins
});

test('fees are 5% from each side and insurance is optional but always paid', () => {
  const b = breakdown(9000, false, 80000, rules);
  assert.deepEqual([b.clientFeeCents, b.driverFeeCents, b.insuranceCents, b.clientTotalCents, b.driverNetCents], [450, 450, 0, 9450, 8550]);
  assert.equal(insuranceCents(2000, rules), 300); // $20 cargo -> $3 minimum
  assert.equal(insuranceCents(250000, rules), 3750); // 1.5% of $2,500
  assert.equal(breakdown(9000, true, 2000, rules).clientTotalCents, 9750);
});

test('cancellation split by timing', () => {
  const now = new Date('2026-10-28T12:00:00Z');
  const base = { status: 'agreed', agreedCents: 15500, clientFeeCents: 775, insuranceCents: 0, chargedCents: 16275 };
  const late = cancelSplit({ ...base, windowStart: '2026-10-28T15:00:00Z' }, now, rules);
  assert.deepEqual(late, { tier: 'late', driverCents: 4650, platformCents: 1550, keptFeeCents: 775, refundCents: 9300 });
  const early = cancelSplit({ ...base, windowStart: '2026-10-31T15:00:00Z' }, now, rules);
  assert.equal(early.tier, 'early');
  assert.equal(early.driverCents, 775);
  assert.equal(early.refundCents, 16275 - 775 - 775 - 775);
  const setOff = cancelSplit({ ...base, windowStart: '2026-10-31T15:00:00Z' }, now, rules, { driverSetOff: true });
  assert.equal(setOff.tier, 'late');
  const free = cancelSplit({ ...base, status: 'open', agreedCents: null, chargedCents: null, windowStart: '2026-10-31T15:00:00Z' }, now, rules);
  assert.equal(free.tier, 'free');
  const noShow = cancelSplit({ ...base, windowStart: '2026-10-28T15:00:00Z' }, now, rules, { noShow: true });
  assert.equal(noShow.driverCents, 6200);
  // insurance premium is refunded when cancelled before pickup
  const ins = cancelSplit({ ...base, insuranceCents: 300, chargedCents: 16575, windowStart: '2026-10-31T15:00:00Z' }, now, rules);
  assert.equal(ins.refundCents, early.refundCents + 300);
});

test('cargo limits: basic $1,000, $5,000 with order insurance; Pro by policy', () => {
  assert.equal(cargoLimitCents({ tier: 'basic', cargoLimitCents: 100000 }, false, rules), 100000);
  assert.equal(cargoLimitCents({ tier: 'basic', cargoLimitCents: 100000 }, true, rules), 500000);
  assert.equal(cargoLimitCents({ tier: 'basic', cargoLimitCents: 400000 }, false, rules), 400000); // auto policy + liability accepted
  assert.equal(cargoLimitCents({ tier: 'basic', cargoLimitCents: 10_000_000 }, false, rules), 10_000_000); // cargo policy
  assert.equal(cargoLimitCents({ tier: 'pro', cargoLimitCents: 2500000 }, false, rules), Number.POSITIVE_INFINITY);
});

test('chat filter hides phones, emails, links and messengers but keeps normal text', () => {
  for (const s of ['call me 780 555 0123', 'мой номер +1 (780) 555-01-23', 'write to anna.k@gmail.com', 'see www.kijiji.ca/item', 'whatsapp me', 'пиши в телеграм', 'insta @anna_k22', '7 8 0 5 5 5 0 1 2 3', 'anna at gmail dot com']) {
    const r = filterContacts(s);
    assert.ok(r.hidden, s);
    assert.match(r.text, /\[contact hidden\]/, s);
  }
  // however the number is typed: words, mixed, letter O, keycaps, full-width, odd separators
  for (const s of [
    'call me seven eight zero five five five one two three four',
    'мой номер семь восемь ноль пять пять пять один два три четыре',
    'mon numéro sept huit zéro cinq cinq cinq un deux trois quatre',
    'номер сім вісім нуль пʼять пʼять пʼять один два три чотири',
    '780 five five five 12 34',
    '78O-555-I234'.replace('I', '1'),
    '7️⃣8️⃣0️⃣5️⃣5️⃣5️⃣1️⃣2️⃣3️⃣4️⃣',
    '７８０５５５１２３４',
    '7_8_0_5_5_5_1_2_3_4',
    '780/555/1234',
    'write me john.smith gmail',
    'есть в signal?',
  ]) {
    const r = filterContacts(s);
    assert.ok(r.hidden, s);
  }
  for (const s of ['Буду в 14:30, третий подъезд', 'The sofa is 2.1 m long, 45 kg', 'Order #1024 is ready', 'Код от домофона 245', 'Pickup 2026-12-08 between 10:00-12:00', 'One or two boxes, maybe three', 'Une table et deux chaises']) {
    const r = filterContacts(s);
    assert.equal(r.hidden, false, s);
    assert.equal(r.text, s);
  }
});

test('a number split into short messages is recognised piece by piece', () => {
  assert.equal(numberFragment('780'), '780');
  assert.equal(numberFragment('five five five'), '555');
  assert.equal(numberFragment('12-34'), '1234');
  assert.equal(numberFragment('see you at 5'), null);
  assert.equal(numberFragment('Unit 305'), null);
});

test('the criminal record check is left out of the driver checklist unless BACKGROUND_CHECK=on', () => {
  const d = { legal_name: null, background_status: 'none', identity_status: 'none' } as never;
  assert.equal(checklist(d, [], [], '2026-12-07').some((c) => c.key.startsWith('background')), false);
  assert.deepEqual(checklist(d, [], [], '2026-12-07', true).filter((c) => c.key.startsWith('background')).map((c) => c.key), ['background_check', 'background_clear']);
});

test('JWT and AES-GCM', () => {
  const t = signToken('user-1', 'secret', 60);
  assert.equal(verifyToken(t, 'secret')?.sub, 'user-1');
  assert.equal(verifyToken(t, 'other'), null);
  assert.equal(verifyToken(t.slice(0, -2) + 'xx', 'secret'), null);
  assert.equal(verifyToken(signToken('u', 'secret', -10), 'secret'), null);
  const key = Buffer.alloc(32, 3).toString('base64');
  const blob = encrypt('046454286', key);
  assert.notEqual(blob, encrypt('046454286', key));
  assert.equal(decrypt(blob, key), '046454286');
});

test('geo: distances, same city, route matching through intermediate stops', () => {
  assert.ok(Math.abs(haversineKm(edm, cgy) - 280) < 10);
  assert.ok(roadKm(edm, cgy, 1.25) > 330);
  assert.ok(sameCity({ ...edm, city: 'Edmonton' }, { lat: 53.52, lng: -113.6, city: 'Edmonton', province: 'AB' }, 40));
  assert.ok(!sameCity({ ...edm }, { ...rd }, 40));
  const stops = [edm, rd, cgy];
  const m = matchRoute(stops, { lat: 53.5, lng: -113.5 }, rd, 30, 1.25);
  assert.deepEqual([m?.pickupIndex, m?.dropoffIndex], [0, 1]);
  assert.equal(matchRoute(stops, cgy, edm, 30, 1.25), null); // wrong direction
  assert.equal(matchRoute(stops, findCity('Saskatoon')!, cgy, 30, 1.25), null);
  assert.ok(CITIES.length > 50);
});

test('vehicle sizes', () => {
  assert.equal(maxSizeFor('pickup', false), 'L');
  assert.equal(maxSizeFor('pickup', true), 'XL');
  assert.equal(maxSizeFor('car_hauler', false), 'AUTO');
  assert.ok(sizeFits('XL', 'AUTO'));
  assert.ok(!sizeFits('AUTO', 'XL'));
  assert.ok(!sizeFits('XL', 'L'));
});

test('phones, SIN, quiet hours', () => {
  assert.equal(normalizePhone('(780) 555-0123'), '+17805550123');
  assert.equal(normalizePhone('1-780-555-0123'), '+17805550123');
  assert.equal(normalizePhone('555-0123'), null);
  assert.ok(validSin('046454286'));
  assert.ok(!validSin('046454287'));
  assert.ok(inQuietHours('23:30', '22:00', '07:00'));
  assert.ok(inQuietHours('06:59', '22:00', '07:00'));
  assert.ok(!inQuietHours('12:00', '22:00', '07:00'));
  assert.ok(!inQuietHours('12:00', null, null));
});

test('Stripe form encoding and webhook signature', () => {
  assert.equal(stripeForm({ amount: 100, metadata: { order_id: 'a b' }, list: ['card'] }), 'amount=100&metadata%5Border_id%5D=a%20b&list%5B0%5D=card');
  const secret = 'whsec_test';
  const body = Buffer.from(JSON.stringify({ id: 'evt_1', type: 'account.updated', data: { object: {} } }));
  const t = 1_800_000_000;
  const sig = createHmac('sha256', secret).update(`${t}.${body.toString()}`).digest('hex');
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, 300, t + 10)?.id, 'evt_1');
  assert.equal(verifyStripeSignature(body, `t=${t},v1=${sig}`, secret, 300, t + 1000), null);
  assert.equal(verifyStripeSignature(body, `t=${t},v1=deadbeef`, secret, 300, t), null);

});

test('Stripe webhooks are accepted from either endpoint secret', () => {
  const body = Buffer.from(JSON.stringify({ id: 'evt_2', type: 'account.updated', data: { object: {} } }));
  const t = Math.floor(Date.now() / 1000);
  const sign = (secret: string) => `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${body.toString()}`).digest('hex')}`;
  const p = createStripePayments('sk_test_x', ['whsec_platform', undefined, 'whsec_connect']);
  assert.equal(p.parseWebhook(body, sign('whsec_platform'))?.id, 'evt_2');
  assert.equal(p.parseWebhook(body, sign('whsec_connect'))?.id, 'evt_2');
  assert.equal(p.parseWebhook(body, sign('whsec_other')), null);
  assert.equal(createStripePayments('sk_test_x', 'whsec_platform').parseWebhook(body, sign('whsec_platform'))?.id, 'evt_2');
});

test('S3 presigned URL matches the AWS documentation example', () => {
  // https://docs.aws.amazon.com/AmazonS3/latest/API/sigv4-query-string-auth.html
  const url = presignGet(
    { bucket: 'examplebucket', region: 'us-east-1', accessKeyId: 'AKIAIOSFODNN7EXAMPLE', secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', virtualHost: 'examplebucket.s3.amazonaws.com' },
    'test.txt',
    86400,
    new Date('2013-05-24T00:00:00Z'),
  );
  assert.match(url, /X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404$/);
});

test('psql adapter quotes parameters safely', () => {
  assert.equal(inlineParams('SELECT $1, $2, $10', ["it's", null, 1, 2, 3, 4, 5, 6, 7, 8]), "SELECT 'it''s', NULL, 8");
  assert.equal(inlineParams('SELECT $1', [['a', 'b"c']]), `SELECT '{"a","b\\"c"}'`);
});

test('a re-uploaded document replaces the old one in the review checklist', async () => {
  const { checklist } = await import('../src/services/drivers.js');
  const doc = (kind: string, status: string, created_at: string) => ({ id: created_at, driver_id: 'd', kind, file_key: 'k', status, insurer: null, policy_number: null, coverage_cents: null, expires_on: null, note: null, created_at }) as never;
  const d = { identity_status: 'verified', background_status: 'clear' } as never;
  const docs = [doc('license_front', 'approved', '2026-11-19T20:00:00Z'), doc('license_front', 'pending', '2026-11-19T19:00:00Z')];
  const ready = checklist(d, [], docs, '2026-11-19').find((c) => c.key === 'documents_approved')!;
  assert.equal(ready.done, true, 'old pending copy does not block');
  const stale = checklist(d, [], [doc('license_front', 'pending', '2026-11-19T20:00:00Z'), doc('license_front', 'approved', '2026-11-19T19:00:00Z')], '2026-11-19').find((c) => c.key === 'documents_approved')!;
  assert.equal(stale.done, false, 'the newest upload still needs review');
});

test('Plivo sender posts the message with basic auth', async () => {
  const { createPlivoSender } = await import('../src/providers/sms.js');
  const calls: { url: string; init: RequestInit }[] = [];
  const send = createPlivoSender({ authId: 'MAXXX', authToken: 'tok', fromNumber: '+17805550100' }, (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ message_uuid: ['x'] }), { status: 202 });
  }) as any);
  await send('+14035550123', 'Your item is on its way');
  assert.equal(calls[0]!.url, 'https://api.plivo.com/v1/Account/MAXXX/Message/');
  assert.equal((calls[0]!.init.headers as any).Authorization, 'Basic ' + Buffer.from('MAXXX:tok').toString('base64'));
  assert.deepEqual(JSON.parse(calls[0]!.init.body as string), { src: '+17805550100', dst: '+14035550123', text: 'Your item is on its way' });
  const failing = createPlivoSender({ authId: 'A', authToken: 'B', fromNumber: '+1' }, (async () => new Response(JSON.stringify({ error: 'bad dst' }), { status: 400 })) as any);
  await assert.rejects(failing('+1', 'x'), /Plivo 400: bad dst/);
});

test('VoIP.ms sender: 10-digit numbers, 160-character parts, errors surface', async () => {
  const { createVoipMsSender, splitSms } = await import('../src/providers/sms.js');
  const urls: URL[] = [];
  const send = createVoipMsSender({ username: 'me@x.ca', password: 'pw', did: '+17805550100' }, (async (url: string) => {
    urls.push(new URL(url));
    return new Response(JSON.stringify({ status: 'success', sms: 1 }), { status: 200 });
  }) as any);
  const long = 'word '.repeat(50).trim(); // 249 characters
  await send('+14035550123', long);
  assert.equal(urls.length, 2);
  assert.equal(urls[0]!.searchParams.get('method'), 'sendSMS');
  assert.equal(urls[0]!.searchParams.get('did'), '7805550100');
  assert.equal(urls[0]!.searchParams.get('dst'), '4035550123');
  assert.ok(urls.every((u) => u.searchParams.get('message')!.length <= 160));
  assert.equal(splitSms(long).join(' '), long);
  const failing = createVoipMsSender({ username: 'a', password: 'b', did: '7805550100' }, (async () => new Response(JSON.stringify({ status: 'invalid_ip' }), { status: 200 })) as any);
  await assert.rejects(failing('+14035550123', 'x'), /VoIP.ms: invalid_ip/);
  // Cyrillic (or any non-GSM character) makes the limit 70 characters per SMS; VoIP.ms answered sms_toolong before
  urls.length = 0;
  const ru = 'Водитель сфотографировал груз при доставке. Откройте заказ, чтобы посмотреть фото и подтвердить получение.';
  await send('+14035550123', ru);
  assert.ok(urls.length >= 2);
  assert.ok(urls.every((u) => u.searchParams.get('message')!.length <= 70));
  assert.equal(urls.map((u) => u.searchParams.get('message')).join(' '), ru);
  // curly quotes and dashes are made plain so English stays at 160
  urls.length = 0;
  await send('+14035550123', 'Your driver’s on the way — track it here…');
  assert.equal(urls[0]!.searchParams.get('message'), "Your driver's on the way - track it here...");
});

test('new payout accounts are switched to weekly payouts on the chosen day', async () => {
  const sent: { url: string; headers: Record<string, string>; body?: string }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: { headers: Record<string, string>; body?: string }) => {
    sent.push({ url: String(url), headers: init.headers, body: init.body });
    return new Response(JSON.stringify({ id: 'acct_new' }), { status: 200 });
  }) as unknown as typeof fetch;
  try {
    const p = createStripePayments('sk_test_x', 'whsec', 'friday');
    assert.equal(await p.createConnectedAccount({ userId: 'u1', email: 'a@b.c', phone: '+17805550000' }), 'acct_new');
  } finally {
    globalThis.fetch = realFetch;
  }
  const bs = sent.find((r) => r.url.endsWith('/v1/balance_settings'))!;
  assert.ok(bs, 'balance settings call');
  assert.equal(bs.headers['Stripe-Account'], 'acct_new');
  const body = decodeURIComponent(bs.body!);
  assert.match(body, /payments\[payouts\]\[schedule\]\[interval\]=weekly/);
  assert.match(body, /weekly_payout_days\]\[0\]=friday/);
});
