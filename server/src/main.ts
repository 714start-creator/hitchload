import { createApp, createContext } from './app.js';
import { loadConfig } from './config.js';
import { createDb } from './db/index.js';
import { migrate } from './db/migrate.js';
import { startWorkers } from './services/workers.js';
import { dropStandInPaymentIds } from './services/payouts.js';
import { resetTestDataOnFirstLiveStart, switchToWeeklyPayouts } from './services/golive.js';

const cfg = loadConfig();
const db = await createDb(cfg.databaseUrl);
await migrate(db);
const liveStripe = /^(sk|rk)_live_/.test(cfg.stripe.secretKey ?? '');
// demo data for a test server (SEED_DEMO=1); never in production or with live payments
if (process.env.SEED_DEMO === '1' && !cfg.prod && !liveStripe) await import('./db/seed.js');
const ctx = createContext(cfg, db);
// Real Stripe keys: ids made by the local stand-in (cus_fake_…, pm_fake_…, acct_fake_…) do not exist there
if (ctx.payments.kind === 'stripe') await dropStandInPaymentIds(ctx);
// first start with live keys: test data goes, once
await resetTestDataOnFirstLiveStart(ctx, cfg.stripe.secretKey);
void switchToWeeklyPayouts(ctx).catch((e) => ctx.log(`Weekly payouts: ${e instanceof Error ? e.message : e}`));
const server = createApp(ctx);
const stopWorkers = startWorkers(ctx);

server.listen(cfg.port, () => {
  ctx.log(`Hitchload API on :${cfg.port} (payments=${ctx.payments.kind}, sms=${ctx.sms.kind}, push=${ctx.push.kind}, storage=${ctx.storage.kind})`);
});

async function shutdown() {
  ctx.log('shutting down');
  stopWorkers();
  ctx.hub.close();
  server.close();
  await db.close();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
