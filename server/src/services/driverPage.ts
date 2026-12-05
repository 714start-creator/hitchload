// Public page for each driver: hitchload.ca/d/<id>. Stripe asks a payout account for a website;
// drivers have none, so their Stripe profile points here (Stripe: "your platform provides it with a personal URL").
import type { Ctx } from '../ctx.js';

const VEHICLE: Record<string, string> = {
  car: 'Car', suv: 'SUV', pickup: 'Pickup truck', van: 'Van', cargo_van: 'Cargo van', box_truck: 'Box truck', tow_truck: 'Tow truck', car_hauler: 'Car hauler',
};
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function driverPageUrl(ctx: Ctx, userId: string): string {
  return `${ctx.cfg.publicUrl}/d/${userId}`;
}

export async function driverPageHtml(ctx: Ctx, userId: string): Promise<string | null> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) return null;
  const [d] = await ctx.db.query<{ name: string | null; legal_name: string | null; home_city: string | null; created_at: Date | string; rating_sum: number; rating_count: number; completed_jobs: number; status: string; vtype: string | null }>(
    `SELECT u.name, d.legal_name, d.home_city, d.created_at, u.rating_sum, u.rating_count, d.completed_jobs, d.status::text,
            (SELECT v.type::text FROM vehicles v WHERE v.driver_id = d.user_id AND v.active ORDER BY v.id LIMIT 1) AS vtype
       FROM drivers d JOIN users u ON u.id = d.user_id WHERE d.user_id = $1`,
    [userId],
  );
  if (!d || d.status === 'rejected') return null;
  const full = (d.legal_name ?? d.name ?? '').trim();
  const parts = full.split(/\s+/).filter(Boolean);
  const name = parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1]![0]}.` : parts[0] ?? 'Driver';
  const brand = esc(ctx.cfg.brand);
  const site = esc(ctx.cfg.publicUrl);
  const since = new Date(d.created_at).toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: ctx.timeZone });
  const rating = d.rating_count ? `★ ${(d.rating_sum / d.rating_count).toFixed(1)} (${d.rating_count} ratings)` : 'No ratings yet';
  const rows = [
    ['Service', 'Local and intercity delivery of customers’ items: parcels, furniture, appliances, marketplace and store pickups, small moves'],
    ['Area', d.home_city ? `${esc(d.home_city)} and surrounding area` : 'Canada'],
    ['Vehicle', d.vtype ? VEHICLE[d.vtype] ?? esc(d.vtype) : '—'],
    ['Rating', rating],
    ['Completed deliveries', String(d.completed_jobs)],
    [`On ${brand} since`, esc(since)],
  ];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(name)} · Independent delivery driver · ${brand}</title><meta name="robots" content="noindex">
<style>body{font:16px/1.5 system-ui,sans-serif;margin:0;background:#eef1ef;color:#18201c}main{max-width:640px;margin:0 auto;padding:32px 20px}
.card{background:#fff;border:1px solid #d5dcd8;border-radius:12px;padding:24px}h1{margin:0 0 4px;font-size:1.6rem}.muted{color:#5c6862}
dl{display:grid;grid-template-columns:max-content 1fr;gap:8px 16px;margin:20px 0}dt{color:#5c6862}dd{margin:0}a{color:#0b6b45}.brand{font-weight:800;letter-spacing:.06em;color:#0b6b45;text-decoration:none}</style></head>
<body><main><p><a class="brand" href="${site}">${brand.toUpperCase()}</a></p><div class="card">
<h1>${esc(name)}</h1><p class="muted">Independent delivery driver on ${brand}</p>
<p>${esc(name)} picks up and delivers customers’ items as an independent contractor. Customers book and pay through <a href="${site}">${site.replace(/^https?:\/\//, '')}</a>; the driver is paid per delivery.</p>
<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
<p class="small muted">Questions about a delivery: <a href="${site}/contact">${site.replace(/^https?:\/\//, '')}/contact</a></p></div></main></body></html>`;
}
