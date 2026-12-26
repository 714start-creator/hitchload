// Anonymous visit counter: totals per day, step and source. Nothing about the visitor is stored.
import { z } from 'zod';
import type { Ctx } from '../ctx.js';

export const STEPS = ['visit', 'drive', 'driver_signin', 'driver_code', 'driver_signed_in', 'driver_form', 'driver_form_done', 'order_form'] as const;

export const visitSchema = z.object({
  step: z.enum(STEPS),
  source: z.string().max(60).default('direct'),
});

const BOT = /bot|crawl|spider|preview|facebookexternalhit|headless|lighthouse|uptime|monitor/i;
const cleanSource = (s: string) => s.toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30) || 'direct';

export async function recordVisit(ctx: Ctx, p: z.infer<typeof visitSchema>, userAgent: string) {
  if (!userAgent || BOT.test(userAgent)) return { ok: true };
  await ctx.db.query(
    `INSERT INTO visit_stats(day, step, source, count) VALUES (($1::timestamptz AT TIME ZONE 'America/Edmonton')::date, $2, $3, 1)
     ON CONFLICT (day, step, source) DO UPDATE SET count = visit_stats.count + 1`,
    [ctx.now().toISOString(), p.step, cleanSource(p.source)],
  );
  return { ok: true };
}

/** Last `days` days: totals per step, and visits and driver-form opens per source. */
export async function visitReport(ctx: Ctx, days: number) {
  const rows = await ctx.db.query<{ step: string; source: string; count: number }>(
    `SELECT step, source, sum(count)::int AS count FROM visit_stats
     WHERE day > ($1::timestamptz AT TIME ZONE 'America/Edmonton')::date - $2::int GROUP BY step, source ORDER BY count DESC`,
    [ctx.now().toISOString(), days],
  );
  const total = (step: string) => rows.filter((r) => r.step === step).reduce((a, r) => a + r.count, 0);
  const of = (step: string, source: string) => rows.find((r) => r.step === step && r.source === source)?.count ?? 0;
  const sources = [...new Set(rows.map((r) => r.source))].map((source) => ({ source, visits: of('visit', source), drive: of('drive', source), formDone: of('driver_form_done', source), orderForm: of('order_form', source) }));
  return { days, steps: STEPS.map((step) => ({ step, count: total(step) })), sources: sources.sort((a, b) => b.visits - a.visits).slice(0, 20) };
}
