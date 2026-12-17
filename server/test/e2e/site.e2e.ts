// Browser test of the public website against the real server and database.
// Needs the site built (cd ../web && npm run build) and Playwright with Chromium.
// Run: scripts/with-test-db.sh node --import tsx --test test/e2e/site.e2e.ts
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { customer, onboardDriver, places, signIn, startTestApp, type TestApp } from '../helpers.js';

let app: TestApp;
let browser: Browser;
let shipperCtx: BrowserContext;
let driverCtx: BrowserContext;
let shipper: Page;
let driverPage: Page;
let mike: Awaited<ReturnType<typeof onboardDriver>>;
let orderId = '';
let pin = '';
const SHOTS = process.env.SHOTS_DIR;
const errors: string[] = [];
const PHOTO = path.join(tmpdir(), 'hl-photo.jpg');

before(async () => {
  app = await startTestApp('site', { realtime: true });
  writeFileSync(PHOTO, Buffer.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(400).fill(7), 0xff, 0xd9]));
  browser = await chromium.launch();
  shipperCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-CA' });
  driverCtx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-CA' });
  // the map CDN is not reachable from the test sandbox: fail fast so the schematic map is used
  for (const c of [shipperCtx, driverCtx]) await c.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  shipper = await shipperCtx.newPage();
  driverPage = await driverCtx.newPage();
  for (const p of [shipper, driverPage]) {
    p.on('pageerror', (e) => errors.push(String(e)));
    // files.test is the test storage host (not same-origin, so CSP blocks its images); production storage is same-origin or https
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR|files\.test/.test(m.text())) errors.push(m.text()); });
  }
});
after(async () => {
  await browser?.close();
  await app?.close();
});

const shot = async (p: Page, name: string) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }); };
const hours = (h: number) => new Date(app.ctx.now().getTime() + h * 3_600_000).toISOString();

async function signInUi(p: Page, phone: string, profile?: { name: string; email: string }) {
  await p.fill('#phone', phone);
  // SMS consent shown before the code is requested (Twilio toll-free requirement)
  const consent = await p.locator('#sms-consent').textContent();
  assert.match(consent ?? '', /STOP/);
  assert.equal(await p.locator('#sms-consent a[href$="/privacy"]').count(), 1);
  // order-update texts need their own box, never ticked in advance
  assert.equal(await p.locator('#sms-optin').isChecked(), false);
  await p.check('#sms-optin');
  await p.click('button[type=submit]');
  const hint = await p.locator('.notice', { hasText: /code/i }).textContent();
  await p.fill('#code', /\d{6}/.exec(hint!)![0]);
  await p.click('button[type=submit]');
  if (profile) {
    await p.fill('#name', profile.name);
    await p.fill('#email', profile.email);
    await p.check('#terms');
    await p.click('button[type=submit]');
  }
}

test('home page: hero, route search, live trips', async () => {
  mike = await onboardDriver(app, '7805550200', { name: 'Mike Shevchuk', tier: 'pro' });
  await mike.api.post('/v1/driver/trips', { stops: [{ city: 'Edmonton', province: 'AB' }, { city: 'Red Deer', province: 'AB' }, { city: 'Calgary', province: 'AB' }], departAt: hours(3) });
  await shipper.goto(app.url + '/');
  await shipper.getByRole('heading', { name: /already going your way/ }).waitFor();
  assert.equal(await shipper.locator('.site-head .sign').textContent(), 'HITCHLOAD');
  await shipper.fill('#search-from', 'Edmonton, AB');
  await shipper.fill('#search-to', 'Calgary, AB');
  await shot(shipper, 'site-1-home');
  // the "how it works" film: muted, with a sound button; served in byte ranges for Safari
  const video = shipper.locator('.how-video video');
  assert.equal(await video.getAttribute('src'), '/video/how-it-works-v1-en.mp4');
  assert.equal(await video.evaluate((v) => (v as unknown as { muted: boolean }).muted), true);
  await shipper.locator('#video-sound', { hasText: 'Sound on' }).waitFor();
  const part = await fetch(app.url + '/video/how-it-works-v1-en.mp4', { headers: { Range: 'bytes=0-99' } });
  assert.equal(part.status, 206);
  assert.equal(part.headers.get('content-range')?.startsWith('bytes 0-99/'), true);
  assert.equal((await part.arrayBuffer()).byteLength, 100);
  await shipper.click('button:has-text("Find drivers")');
  await shipper.waitForURL(/\/send\?from=Edmonton/);
  await shipper.getByText('1 trip on this route').waitFor();
  await shipper.locator('.trip', { hasText: 'Mike' }).waitFor();
  await shipper.locator('.map').first().waitFor();
  await shot(shipper, 'site-2-send');
});

test('a new customer signs up from the route alert and saves the alert', async () => {
  await shipper.click('#alert-save');
  await shipper.waitForURL(/\/sign-in\?next=/);
  await signInUi(shipper, '7805550123', { name: 'Anna Kovalenko', email: 'anna@example.com' });
  await shipper.waitForURL(/\/send\?from=Edmonton/);
  await shipper.click('#alert-save');
  await shipper.getByText('We will tell you about new drivers on Edmonton → Calgary').waitFor();
  const token = await shipper.evaluate<string | null>('localStorage.getItem("hl.token")');
  const alerts = (await (await fetch(app.url + '/v1/alerts', { headers: { Authorization: `Bearer ${token}` } })).json()) as unknown[];
  assert.equal(alerts.length, 1);
  assert.ok(app.emails.some((m) => m.to === 'anna@example.com'), 'confirmation email');
});

test('books the trip: order form, test card, request to the driver', async () => {
  await shipper.locator('.trip', { hasText: 'Mike' }).getByRole('button', { name: 'Send with this driver' }).click();
  await shipper.waitForURL(/\/send\/new\?.*trip=/);
  await shipper.fill('#pickup-street', '10405 82 Ave NW');
  assert.equal(await shipper.inputValue('#pickup-city'), 'Edmonton, AB');
  await shipper.fill('#dropoff-street', '1121 Kensington Rd NW');
  await shipper.fill('#description', 'Bike in a box');
  await shipper.locator('.size', { hasText: 'Up to 25 kg' }).click();
  await shipper.setInputFiles('input[type=file]', PHOTO);
  await shipper.locator('.thumb img').waitFor();
  // a wide window so the driver's pass time fits
  const local = new Date(Date.now() + 3600_000);
  const ymd = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  await shipper.fill('#load-from-date', ymd(local));
  await shipper.selectOption('#load-from-hour', '00');
  await shipper.selectOption('#load-from-minute', '00');
  // the window may span several days
  await shipper.fill('#load-to-date', ymd(new Date(local.getTime() + 2 * 86_400_000)));
  await shipper.selectOption('#load-to-hour', '23');
  await shipper.selectOption('#load-to-minute', '45');
  // labelled hour / minute pickers instead of the browser pop-up
  await shipper.locator('fieldset[data-field=loadFrom]', { hasText: 'Hours' }).waitFor();
  await shipper.locator('fieldset[data-field=loadFrom]', { hasText: 'Minutes' }).waitFor();
  // insurance note shows the actual amount
  await shipper.fill('#value', '2000');
  await shipper.check('#insured');
  await shipper.getByText('1.5% of the declared value: for $2,000.00 that is $30.00. If it comes to less than $3.00, we charge $3.00.').waitFor();
  await shipper.uncheck('#insured');
  await shipper.fill('#value', '200');
  await shipper.getByText(/Booking on Mike/).waitFor();
  await shot(shipper, 'site-3-order-form');
  // "Text me about this order" is asked on the order form and is never on in advance (hidden if texts are on for the whole account)
  if (await shipper.locator('#sms-updates').count()) {
    assert.equal(await shipper.isChecked('#sms-updates'), false);
    await shipper.check('#sms-updates');
  }
  await shipper.check('#items-ok');
  await shipper.click('#submit-order');
  await shipper.getByRole('button', { name: /save a test card/ }).click();
  await shipper.getByRole('button', { name: /Send request to Mike/ }).click();
  await shipper.waitForURL(/\/orders\/[0-9a-f-]{36}$/);
  orderId = shipper.url().split('/').pop()!;
  await shipper.getByText(/Waiting for the driver to confirm/).waitFor();
  await shot(shipper, 'site-4-order-open');
});

test('driver signs in, sees the request on the dashboard and takes it; the customer page updates live', async () => {
  await driverPage.goto(app.url + '/sign-in?next=/driver');
  await signInUi(driverPage, '7805550200');
  await driverPage.waitForURL(/\/driver$/);
  await driverPage.locator('.card', { hasText: 'Request for your trip' }).click();
  await driverPage.waitForURL(new RegExp(`/driver/jobs/${orderId}`));
  await driverPage.click('#take');
  await driverPage.locator('.pill', { hasText: 'Driver confirmed' }).waitFor();
  // customer sees the change without reloading
  await shipper.locator('.pill', { hasText: 'Driver confirmed' }).waitFor();
  // no PIN yet: it appears only after the driver sends a delivery photo
  await shipper.locator('#pin-later').waitFor();
  assert.equal(await shipper.locator('#order-pin').count(), 0);
  await shipper.locator('.toast', { hasText: 'Order confirmed' }).waitFor();
  await shot(shipper, 'site-5-order-confirmed');
});

test('chat hides contacts; pickup with a photo, delivery by PIN, rating', async () => {
  await shipper.fill('input[placeholder="Message…"]', 'Call me at 780 555 1234');
  await shipper.click('.card:has(.chat) button[type=submit]');
  await driverPage.locator('.msg', { hasText: 'Call me at [contact hidden]' }).waitFor();
  await driverPage.click('#en-route');
  await driverPage.setInputFiles('#pickup-photos', PHOTO);
  await driverPage.locator('.thumb img').first().waitFor();
  await driverPage.click('#picked-up');
  await driverPage.click('#depart');
  // at the drop-off: photo first; the PIN field appears only after it is sent
  assert.equal(await driverPage.locator('#pin').count(), 0);
  await driverPage.setInputFiles('#delivery-photos', PHOTO);
  await driverPage.click('#send-delivery-photos');
  await driverPage.locator('#pin-wait').waitFor();
  // the customer sees the photo and, below it, the PIN
  await shipper.locator('#check-delivery .thumb img').first().waitFor();
  pin = (await shipper.locator('#order-pin').textContent())!.trim();
  assert.match(pin, /^\d{4}$/);
  await shot(shipper, 'site-5b-check-delivery-photo');
  await driverPage.fill('#pin', '0000' === pin ? '1111' : '0000');
  await driverPage.click('#deliver');
  await driverPage.getByText(/Wrong PIN/).waitFor();
  await driverPage.fill('#pin', pin);
  await driverPage.click('#deliver');
  await driverPage.locator('.pill', { hasText: 'Delivered' }).waitFor();
  await shot(driverPage, 'site-6-job-delivered');
  await shipper.locator('.pill', { hasText: 'Delivered' }).waitFor();
  await shipper.locator('.stars button').nth(4).click();
  await shipper.click('button:has-text("Send rating")');
  await shipper.getByText('Thanks for the rating').waitFor();
  // opening the order again (e.g. from a notification) does not offer a second rating
  await shipper.reload();
  await shipper.getByText('Thanks for the rating').waitFor();
  assert.equal(await shipper.locator('button:has-text("Send rating")').count(), 0);
});

test('contact page: in the menu, explains disputes, the form reaches support by email', async () => {
  await shipper.click('header nav a[href="/contact"]');
  await shipper.waitForURL(/\/contact$/);
  await shipper.getByRole('heading', { name: 'A problem with an order' }).waitFor();
  assert.equal(await shipper.inputValue('#contact-email'), 'anna@example.com', 'filled from the profile');
  await shipper.selectOption('#contact-topic', 'complaint');
  await shipper.fill('#contact-order', '1');
  await shipper.fill('#contact-message', 'The driver was two hours late and did not answer in the chat.');
  await shipper.click('#contact-send');
  await shipper.getByText('Message sent. We will reply to anna@example.com.').waitFor();
  const m = app.emails.find((e) => e.to === 'support@hitchload.ca' && /Complaint/.test(e.subject));
  assert.ok(m, 'email to support');
  assert.equal(m!.replyTo, 'anna@example.com');
  assert.match(m!.text, /two hours late/);
  assert.match(m!.text, /Order: #1/);
});

test('driver posts a trip; the customer with a matching alert is notified', async () => {
  await driverPage.goto(app.url + '/driver/trips');
  await driverPage.fill('#stop-0', 'Edmonton, AB');
  await driverPage.fill('#stop-1', 'Calgary, AB');
  await driverPage.click('#add-stop');
  await driverPage.fill('#stop-1', 'Red Deer, AB');
  await driverPage.click('#publish-trip');
  await driverPage.getByText(/Trip posted. Loads on the way: 0. Shippers notified: 1/).waitFor();
  await shot(driverPage, 'site-7-trips');
  await shipper.locator('.toast', { hasText: 'New driver on your route' }).waitFor();
  await shipper.goto(app.url + '/notifications');
  await shipper.locator('.note', { hasText: 'New driver on your route' }).click();
  await shipper.waitForURL(/\/send\?from=Edmonton%2C\+AB&to=Calgary%2C\+AB&trip=/);
  await shipper.locator('.trip.hl').first().waitFor();
});

test('driver: a trip around one city, loads split into "On your way" and "All loads", any load can be taken', async () => {
  await driverPage.goto(app.url + '/driver/trips');
  await driverPage.fill('#stop-0', 'Edmonton, AB');
  await driverPage.fill('#stop-1', 'Edmonton, AB');
  await driverPage.click('#publish-trip');
  await driverPage.getByText(/Trip posted\./).waitFor();
  const far = await customer(app, '7805550888', 'Sam Far');
  const o = await far.api.post('/v1/orders', { pickup: places.lethbridge, dropoff: { ...places.lethbridge, address: '400 4 Ave S', lat: 49.6935, lng: -112.8395 }, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(1), windowEnd: hours(8), priceCents: 2500 });
  const local = await far.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(1), windowEnd: hours(8), priceCents: 3000 });
  app.advance(5 * 60_000); // past the Pro window for city orders
  await driverPage.goto(app.url + '/driver');
  await driverPage.locator('#tab-way').waitFor();
  await driverPage.locator(`a[href="/driver/jobs/${local.id}"]`).waitFor();
  await driverPage.click('#tab-all');
  await driverPage.locator(`a[href="/driver/jobs/${o.id}"]`).click();
  await driverPage.click('#take');
  await driverPage.locator('.pill', { hasText: 'Driver confirmed' }).waitFor();
  await shot(driverPage, 'site-7b-feed-take-far');
  // the public load board knows the visitor is an approved driver (page loads pre-rendered, then signs in)
  await driverPage.goto(app.url + '/loads');
  await driverPage.locator('.card a', { hasText: 'Loads for you' }).first().waitFor();
  assert.equal(await driverPage.locator('.card a', { hasText: 'Become a driver' }).count(), 0);
  // same in Russian: the pre-rendered English page is replaced, the button still knows the driver
  await driverPage.evaluate(`localStorage.setItem(${JSON.stringify('hl.lang')}, 'ru')`);
  await driverPage.goto(app.url + '/loads');
  await driverPage.locator('.card a', { hasText: 'Грузы для вас' }).first().waitFor();
  assert.equal(await driverPage.locator('.card a', { hasText: 'Станьте водителем' }).count(), 0);
  await driverPage.evaluate(`localStorage.setItem(${JSON.stringify('hl.lang')}, 'en')`);
});

test('email confirmation link from the account page', async () => {
  await shipper.goto(app.url + '/account');
  await shipper.getByText('Email not confirmed').waitFor();
  const m = [...app.emails].reverse().find((e) => e.to === 'anna@example.com' && /Confirm/.test(e.subject))!;
  const link = /(https?:\/\/\S+\/v1\/auth\/email\/verify\?\S+)/.exec(m.text)![1]!.replace(app.ctx.cfg.publicUrl, app.url);
  // the server redirects to PUBLIC_URL; in tests follow it by hand
  const res = await fetch(link, { redirect: 'manual' });
  await shipper.goto(app.url + res.headers.get('location')!.replace(app.ctx.cfg.publicUrl, ''));
  await shipper.waitForURL(/\/account\?email=verified/);
  await shipper.getByText('Email confirmed').waitFor();
  await shipper.locator('a', { hasText: 'Edmonton → Calgary' }).waitFor();
  await shot(shipper, 'site-8-account');
});

test('email link opened in a browser without a session: the sign-in page says the email is confirmed', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 } });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(app.url + '/account?email=verified');
  await p.waitForURL(/\/sign-in/);
  await p.locator('.notice', { hasText: 'Email confirmed' }).waitFor();
  await ctx.close();
});

test('a new driver completes the application on the website', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(app.url + '/drive');
  await p.getByRole('link', { name: 'Apply to drive' }).click();
  await p.waitForURL(/\/sign-in/);
  await signInUi(p, '7805550777', { name: 'Taras Melnyk', email: 'taras@example.com' });
  await p.waitForURL(/\/driver\/setup/);
  await p.click('button:has-text("Start the application")');
  // pressing "Send for review" too early points at what is missing
  await p.click('#submit-driver');
  await p.locator('.error-summary', { hasText: 'Vehicle photos: side and rear' }).waitFor();
  await p.locator('.checks li.err', { hasText: 'Personal details' }).waitFor();
  assert.ok(await p.locator('details#sec-profile.invalid').count());
  assert.ok(await p.locator('#doc-card-vehicle_side.invalid').count());
  // saving an empty profile marks the fields in red with a reason
  await p.click('#save-profile');
  await p.locator('[data-field=address].invalid', { hasText: 'Enter your street address' }).waitFor();
  await p.locator('[data-field=city].invalid', { hasText: 'Choose a city from the list' }).waitFor();
  await p.locator('.error-summary', { hasText: 'Home address' }).waitFor();
  await p.fill('#legal-name', 'Taras Melnyk');
  await p.fill('#dob', '1985-02-03');
  await p.fill('#home-address', '10220 104 Ave NW, Edmonton AB');
  await p.fill('#home-city', 'Edmonton, AB');
  await p.click('#save-profile');
  await p.locator('.checks li.done', { hasText: 'Personal details' }).waitFor();
  await p.selectOption('#vehicle-type', 'cargo_van');
  await p.fill('#make', 'Ford');
  await p.fill('#model', 'Transit');
  await p.fill('#year', '2020');
  await p.fill('#plate', 'cxz123');
  await p.fill('#gvw', '3500');
  await p.fill('#gvw', '');
  await p.click('#add-vehicle');
  await p.locator('[data-field=weight].invalid', { hasText: 'Enter the registered weight' }).waitFor();
  await p.fill('#gvw', '3500');
  await p.click('#add-vehicle');
  await p.locator('.checks li.done', { hasText: 'Vehicle' }).first().waitFor();
  await p.locator('#doc-card-vehicle_side svg[aria-label="Side view example"]').waitFor();
  await p.locator('#doc-card-vehicle_rear svg[aria-label="Rear view example with plate"]').waitFor();
  for (const k of ['license_front', 'license_back', 'registration', 'background_check', 'vehicle_side', 'vehicle_rear']) {
    await p.setInputFiles(`#doc-${k}`, PHOTO);
    await p.locator('.doc', { has: p.locator(`#doc-${k}`) }).locator('.pill', { hasText: 'Under review' }).waitFor();
    // the driver sees what was uploaded: a preview and when
    await p.locator(`#doc-preview-${k} .doc-thumb`).waitFor();
    await p.locator(`#doc-preview-${k}`, { hasText: 'Uploaded' }).waitFor();
  }
  await p.locator('.checks li.done', { hasText: 'Vehicle photos: side and rear' }).waitFor();
  // personal auto policy: accepted only with the risk acknowledgement
  await p.selectOption('#ins-kind', 'insurance_auto');
  await p.getByText('With a personal auto policy you can take items worth up to $3,000', { exact: false }).waitFor();
  await p.click('#ins-save');
  await p.locator('[data-field=riskAck].invalid', { hasText: 'Tick this box to accept liability for the goods' }).waitFor();
  await p.locator('[data-field=businessUse].invalid', { hasText: 'Confirm that the policy covers paid deliveries.' }).waitFor();
  await p.locator('[data-field=insurer].invalid').waitFor();
  await p.locator('[data-field=file].invalid', { hasText: 'Upload this photo' }).waitFor();
  await p.fill('#ins-insurer', 'Intact');
  await p.fill('#ins-policy', 'P-777');
  await p.fill('#ins-expires', '2027-12-31');
  await p.setInputFiles('#ins-file', PHOTO);
  await p.locator('#ins-file').locator('xpath=..').locator('img').waitFor().catch(() => undefined);
  await p.check('#ins-business-use');
  await p.check('#ins-risk-ack');
  await p.click('#ins-save');
  await p.locator('.checks li.done', { hasText: 'Auto policy and acceptance of liability for the goods' }).waitFor();
  // the saved policy folds the form away and the card turns green like the other documents
  // (the documents section itself folds once everything in it is done)
  await p.locator('#ins-add').waitFor({ state: 'attached' });
  assert.equal(await p.locator('#ins-insurer').count(), 0);
  assert.match((await p.locator('#ins-card').getAttribute('class')) ?? '', /\bhl\b/);
  await p.click('button:has-text("Start the check")');
  await p.waitForURL(/\/driver\/setup\?done=identity/);
  await p.locator('.checks li.done', { hasText: 'ID verified by Stripe' }).waitFor();
  await p.click('button:has-text("Set up payouts")');
  await p.waitForURL(/\/driver\/setup\?done=payouts/);
  await p.locator('details.section', { hasText: 'Payout account' }).locator('.num.done').waitFor();
  for (const fs of await p.locator('fieldset.quiz').all()) await fs.locator('input[type=radio]').first().check();
  await p.check('#agree-rules');
  await p.click('#submit-quiz');
  await p.locator('.checks li.done', { hasText: 'Rules and quiz' }).waitFor();
  await shot(p, 'site-9-driver-setup');
  await p.click('#submit-driver');
  await p.getByText('Under review (usually 1–2 business days)').first().waitFor();
  await ctx.close();
});

test('mobile layout, Russian, static pages and 404', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(app.url + '/');
  await p.getByRole('heading', { name: /already going your way/ }).waitFor();
  const overflow = await p.evaluate<boolean>('document.documentElement.scrollWidth > window.innerWidth + 1');
  assert.equal(overflow, false, 'no horizontal scroll on a phone');
  await shot(p, 'site-10-mobile-home');
  // on a phone the header shows a short language picker (current code) next to Sign in
  assert.equal(await p.locator('#lang-head').isVisible(), false);
  assert.equal(await p.locator('.lang-mini').isVisible(), true);
  assert.equal(await p.locator('#lang-mobile option').count(), 8);
  await p.selectOption('#lang-mobile', 'he');
  await p.getByRole('heading', { name: /שכבר נוסע לכיוון שלכם/ }).waitFor();
  assert.equal(await p.evaluate<string>('document.documentElement.dir'), 'rtl');
  assert.equal(await p.evaluate<boolean>('document.documentElement.scrollWidth > window.innerWidth + 1'), false, 'no horizontal scroll in RTL');
  await shot(p, 'site-10b-mobile-home-he');
  await p.selectOption('#lang-mobile', 'uk');
  await p.getByRole('heading', { name: /уже їде у ваш бік/ }).waitFor();
  assert.equal(await p.evaluate<string>('document.documentElement.dir'), 'ltr');
  for (const [code, re] of [['fr', /va déjà dans votre direction/], ['de', /ohnehin in Ihre Richtung/], ['it', /va già nella tua direzione/], ['pa', /ਤੁਹਾਡੇ ਪਾਸੇ ਜਾ ਰਿਹਾ ਹੈ/]] as const) {
    await p.selectOption('#lang-mobile', code);
    await p.getByRole('heading', { name: re }).waitFor();
  }
  await p.selectOption('#lang-mobile', 'ru');
  await p.getByRole('heading', { name: /уже едет в ту сторону/ }).waitFor();
  await p.goto(app.url + '/pricing');
  await p.getByRole('heading', { name: 'Цены и комиссии' }).waitFor();
  await shot(p, 'site-11-mobile-pricing-ru');
  for (const path of ['/terms', '/privacy', '/safety', '/faq', '/how-it-works', '/loads']) {
    await p.goto(app.url + path);
    await p.locator('h1').first().waitFor();
  }
  await p.goto(app.url + '/nope');
  await p.getByText('Страница не найдена').waitFor();
  const robots = await (await fetch(app.url + '/robots.txt')).text();
  assert.match(robots, /Sitemap: http/);
  const sitemap = await (await fetch(app.url + '/sitemap.xml')).text();
  assert.match(sitemap, /<loc>[^<]+\/send<\/loc>/);
  await ctx.close();
});

test('search engines: pre-rendered pages, French URLs, real 404, compression', async () => {
  const get = (path: string, init?: RequestInit) => fetch(app.url + path, { redirect: 'manual', ...init });
  // public pages arrive as full HTML with their own title, canonical and language versions
  let res = await get('/cities/edmonton');
  assert.equal(res.status, 200);
  let html = await res.text();
  assert.match(html, /<h1>Delivery and courier service in Edmonton, Alberta<\/h1>/);
  assert.match(html, /<title>Edmonton Delivery &amp; Courier Service \| Hitchload<\/title>/);
  assert.match(html, /<link rel="canonical" href="https:\/\/hitchload\.ca\/cities\/edmonton">/);
  assert.match(html, /hreflang="fr-CA" href="https:\/\/hitchload\.ca\/fr\/cities\/edmonton"/);
  assert.match(html, /"@type":"FAQPage"/);
  res = await get('/fr/cities/calgary');
  html = await res.text();
  assert.equal(res.status, 200);
  assert.match(html, /<html lang="fr">/);
  assert.match(html, /<h1>Livraison et messagerie à Calgary \(Alberta\)<\/h1>/);
  // Alberta only for now: no pages for other provinces' cities or routes
  for (const path of ['/cities/vancouver', '/fr/cities/montreal', '/routes/calgary-vancouver']) assert.equal((await get(path)).status, 404, path);
  for (const path of ['/', '/fr', '/drive', '/fr/drive', '/furniture-delivery', '/fr/junk-removal', '/routes/edmonton-calgary', '/cities', '/send', '/loads', '/terms']) {
    res = await get(path);
    assert.equal(res.status, 200, path);
    assert.match(await res.text(), /<h1/, path);
  }
  // the legal texts exist in English and French
  for (const path of ['/terms', '/fr/terms', '/driver-agreement', '/fr/driver-agreement', '/prohibited-items', '/fr/privacy']) assert.equal((await get(path)).status, 200, path);
  assert.match(await (await get('/fr/driver-agreement')).text(), /Entente avec les chauffeurs/);
  assert.match(await (await get('/terms')).text(), /circumvention fee/);
  // unknown pages and French versions that do not exist are real 404s; app pages are not indexed
  for (const path of ['/nope', '/fr/sign-in', '/cities/atlantis', '/fr/account', '/_pages/index.html', '/app.html']) assert.equal((await get(path)).status, 404, path);
  res = await get('/account');
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-robots-tag'), 'noindex');
  assert.equal((await get('/orders/123')).status, 200);
  res = await get('/drive/');
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('location'), '/drive');
  res = await get('/cities/edmonton', { headers: { 'Accept-Encoding': 'br, gzip' } });
  assert.equal(res.headers.get('content-encoding'), 'br');
  const sitemap = await (await get('/sitemap.xml')).text();
  assert.match(sitemap, /<loc>https:\/\/hitchload\.ca\/fr\/cities\/red-deer<\/loc>/);
  assert.doesNotMatch(sitemap, /quebec-city|vancouver|toronto/, "Alberta only for now");

  // in the browser: React takes over the HTML without re-rendering it, and the language menu moves to the French URL
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'en-CA' });
  await ctx.route(/unpkg\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(app.url + '/cities/edmonton');
  await p.getByRole('heading', { name: 'Delivery and courier service in Edmonton, Alberta' }).waitFor();
  await p.waitForFunction('document.querySelector("#root a")?.onclick !== undefined');
  await p.waitForTimeout(300);
  assert.deepEqual(await p.evaluate('window.__hydrationErrors ?? []'), []);
  await shot(p, 'site-15-city-page');
  await p.selectOption('#lang-head', 'fr');
  await p.waitForURL(/\/fr\/cities\/edmonton$/);
  await p.getByRole('heading', { name: /Livraison et messagerie à Edmonton/ }).waitFor();
  assert.equal(await p.title(), 'Livraison et messagerie à Edmonton | Hitchload');
  await p.click('a[href="/fr/cities/st-albert"]');
  await p.waitForURL(/\/fr\/cities\/st-albert$/);
  await p.selectOption('#lang-head', 'en');
  await p.waitForURL(/\/cities\/st-albert$/);
  await p.getByRole('heading', { name: /St\. Albert, Alberta/ }).waitFor();
  await ctx.close();
});

test('forms say what is missing: sign-in and the order form', async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(app.url + '/sign-in');
  await p.click('button[type=submit]');
  await p.locator('[data-field=phone].invalid', { hasText: 'Fill this in' }).waitFor();
  await p.fill('#phone', '780555');
  await p.click('button[type=submit]');
  await p.locator('[data-field=phone].invalid', { hasText: 'Enter a 10-digit mobile number' }).waitFor();
  await p.goto(app.url + '/send/new');
  await p.fill('#description', '');
  await p.click('#submit-order');
  const summary = p.locator('.error-summary');
  await summary.waitFor();
  for (const label of ['Pickup', 'Drop-off', 'What are we moving', 'Item check']) assert.match((await summary.textContent())!, new RegExp(label));
  await p.locator('[data-field=items].invalid', { hasText: 'Confirm that the item is allowed' }).waitFor();
  await p.check('#items-ok');
  await p.locator('[data-field=pickup].invalid', { hasText: 'choose a city from the list' }).waitFor();
  await p.locator('[data-field=description].invalid', { hasText: 'Say what you are sending' }).waitFor();
  // typing into a field clears its mark
  await p.fill('#description', 'Box of books');
  assert.equal(await p.locator('[data-field=description].invalid').count(), 0);
  // a delivery deadline before loading starts is marked
  const day = (n: number) => { const x = new Date(Date.now() + n * 86_400_000); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  await p.fill('#load-from-date', day(3));
  await p.fill('#load-to-date', day(4));
  await p.fill('#deliver-by-date', day(1));
  await p.check('#items-ok');
  await p.click('#submit-order');
  await p.locator('[data-field=deliverBy].invalid', { hasText: 'The deadline must be after loading starts' }).waitFor();
  await shot(p, 'site-12-order-validation');
  await ctx.close();
});

test('declined card: the customer sees why and fixes it on the order page', async () => {
  const bob = await signIn(app, '7805550444');
  await bob.api.patch('/v1/me', { name: 'Bob Declined', email: 'bobd@example.com', acceptTerms: true, lang: 'en' });
  const s = await bob.api.post('/v1/me/card/setup');
  app.payments.addCard(s.customerId, '9995');
  await bob.api.post('/v1/me/card/sync');
  const o = await bob.api.post('/v1/orders', { pickup: places.ikeaEdmonton, dropoff: places.secord, size: 'S', declaredValueCents: 0, insured: false, windowStart: hours(2), windowEnd: hours(4), priceCents: 3000 });
  const res = await fetch(`${app.url}/v1/driver/orders/${o.id}/take`, { method: 'POST', headers: { Authorization: `Bearer ${mike.token}` } });
  assert.equal(res.status, 402);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript((t: string) => { try { localStorage.setItem('hl.token', t); localStorage.setItem('hl.lang', 'en'); } catch { /* */ } }, bob.token);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${app.url}/orders/${o.id}`);
  const box = p.locator('#payment-problem');
  await box.getByText('Your bank card was declined. Payment for this order did not go through.').waitFor();
  await box.getByText('There are not enough funds on the card.').waitFor();
  await shot(p, 'site-13-payment-declined');
  await p.click('#replace-card');
  await p.getByRole('button', { name: /save a test card/ }).click();
  await p.getByText('Card saved. Your orders are open to drivers again.').waitFor();
  assert.equal((await bob.api.get(`/v1/orders/${o.id}`)).paymentError, null);
  await ctx.close();
});

test('signed-in pages fit a phone screen (no sideways scroll)', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript((t: string) => { try { localStorage.setItem('hl.token', t); localStorage.setItem('hl.lang', 'ru'); } catch { /* */ } }, mike.token);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  for (const path of ['/', '/send/new', '/driver/trips', '/driver/tax', '/account']) {
    await p.goto(app.url + path);
    await p.locator('.site-head').waitFor();
    await p.waitForTimeout(400);
    assert.equal(await p.evaluate<boolean>('document.documentElement.scrollWidth > window.innerWidth + 1'), false, `no sideways scroll on ${path}`);
  }
  await p.goto(app.url + '/driver/tax');
  await p.locator('#tax-test-hint', { hasText: '046 454 286' }).waitFor();
  await p.fill('#tax-number', '976654443');
  await p.getByRole('button', { name: 'Сохранить' }).click();
  await p.locator('[data-field=number].invalid', { hasText: 'Такого SIN не существует' }).waitFor();
  await ctx.close();
});

test('no script errors on any page', () => {
  assert.deepEqual(errors, []);
});

test('updated Terms: a signed-in user sees the notice and accepts the new version', async () => {
  const vera = await signIn(app, '7805550466');
  await vera.api.patch('/v1/me', { name: 'Vera Update', email: 'vera.u@example.com', acceptTerms: true, lang: 'en' });
  await app.ctx.db.query(`UPDATE users SET terms_version = '2025-01-01' WHERE id = $1`, [vera.user.id]);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route(/unpkg\.com|fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.addInitScript((t: string) => { try { localStorage.setItem('hl.token', t); localStorage.setItem('hl.lang', 'en'); } catch { /* */ } }, vera.token);
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(String(e)));
  await p.goto(`${app.url}/account`);
  await p.locator('#terms-update').getByText('We have updated our Terms of Service').waitFor();
  assert.equal(await p.locator('#terms-update-accept').isDisabled(), true, 'needs the box ticked');
  await p.check('#terms-update-check');
  await p.click('#terms-update-accept');
  await p.locator('#terms-update').waitFor({ state: 'detached' });
  assert.equal((await vera.api.get('/v1/me')).termsAccepted, true);
  await ctx.close();
});
