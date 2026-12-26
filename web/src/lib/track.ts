// Anonymous visit counter. Each step is counted once per page load; nothing is stored in the browser and nothing identifies the visitor.
const seen = new Set<string>();
let off = false;

/** Where the visitor came from: ?utm_source=… in our links, otherwise the site that sent them. */
const source = (() => {
  try {
    const utm = new URLSearchParams(location.search).get('utm_source');
    if (utm) return utm;
    if (!document.referrer) return 'direct';
    const host = new URL(document.referrer).hostname.replace(/^www\./, '');
    if (host === location.hostname.replace(/^www\./, '')) return 'internal';
    for (const k of ['facebook', 'instagram', 'google', 'kijiji', 'bing', 'tiktok', 'indeed', 'stripe']) if (host.includes(k)) return k;
    return host;
  } catch {
    return 'direct';
  }
})();

/** Admin visits are not counted. */
export const stopTracking = () => void (off = true);

export function track(step: string) {
  // a reload or a new tab from our own page is not a new visit
  if (off || seen.has(step) || navigator.webdriver || (step === 'visit' && source === 'internal')) return;
  seen.add(step);
  void fetch('/v1/public/visit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step, source }), keepalive: true }).catch(() => undefined);
}
