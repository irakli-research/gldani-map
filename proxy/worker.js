// Gldani bus relay. One small service asks TTC for vehicle positions once every 15 seconds and shares the answer with every
// visitor, so the map never multiplies the load on TTC and the access key never reaches a browser.
// Runs unchanged on Cloudflare Workers, Deno Deploy or `deno serve proxy/worker.js`.
//
// Settings: TTC_KEY (required, issued by TTC), ALLOW_ORIGIN (your site, default *), TTC_BASE (optional).
// Endpoints follow the open-source client github.com/sunneydev/ttc-api; TTC publishes no specification.
const ROUTES = '292 294 297 304 308 313 323 335 339 348 351 355 365 373 379 417 426 429 439 446 453 461 467 480 486 488 492 494 496 499 500 508 509 510 511 512 517 518 531 532 543 548'.split(' ');
const BOX = [44.79, 41.775, 44.86, 41.83]; // only vehicles near Gldani are passed on
const SUFFIXES = '0:01,0:02,0:03,1:01,1:02,1:03'; // direction and variant; TTC answers only for those a route has
const FRESH = 15000, IDLE = 90000, REST = 15 * 60000, PAUSE = 20000, memory = {}; // while nothing runs, at night, TTC is asked only every 90 seconds
let refused = null; // after a refusal (403, 429) TTC is left alone for 15 minutes, or for as long as it says

const setting = (env, k) => env?.[k] ?? globalThis.Deno?.env?.get?.(k);
async function ttc(env, path) {
  const base = setting(env, 'TTC_BASE') || 'https://transit.ttc.com.ge/pis-gateway/api', key = setting(env, 'TTC_KEY'); if (!key) throw Object.assign(new Error('TTC_KEY is not set'), { status: 503 });
  if (refused && Date.now() < refused.until) throw refused.error;
  const r = await fetch(base + path, { headers: { 'X-api-key': key, accept: 'application/json' }, signal: AbortSignal.timeout(7000) }); if (r.ok) { refused = null; return r.json(); }
  const wall = /<html/i.test(await r.text().catch(() => '')), error = Object.assign(new Error(`TTC answered ${r.status}${wall ? ' from its firewall' : ''}`), { status: 502 });
  if (r.status === 403 || r.status === 429) refused = { error, until: Date.now() + Math.max((+r.headers.get('retry-after') || 0) * 1000, REST) }; throw error;
}
/** Runs `make` at most once per `ms`; callers in between share the result. A failure falls back to the last good answer for a minute, and the next try waits a little. */
async function shared(key, ms, make) {
  const m = (memory[key] ??= {}); if (m.value && Date.now() - m.t < (typeof ms === 'function' ? ms(m.value) : ms)) return m.value;
  if (m.error && Date.now() - m.failed < PAUSE) { if (m.value && Date.now() - m.t < 60000) return m.value; throw m.error; }
  m.job ??= make().then((v) => { m.value = v; m.t = Date.now(); m.error = null; return v; }, (e) => { m.error = e; m.failed = Date.now(); throw e; }).finally(() => { m.job = null; });
  try { return await m.job; } catch (e) { if (m.value && Date.now() - m.t < 60000) return m.value; throw e; }
}
const routeIds = (env) => shared('ids', 6 * 36e5, async () => Object.fromEntries((await ttc(env, '/v2/routes?modes=BUS&locale=ka')).filter((r) => ROUTES.includes(String(r.shortName))).map((r) => [String(r.shortName), r.id])));
const vehicles = (env) => shared('vehicles', (v) => (v.vehicles.length ? FRESH : IDLE), async () => {
  const ids = await routeIds(env), all = await Promise.allSettled(Object.entries(ids).map(async ([ref, id]) => { const p = await ttc(env, `/v3/routes/${encodeURIComponent(id)}/positions?patternSuffixes=${SUFFIXES}`); return Object.entries(p || {}).flatMap(([suffix, list]) => (list || []).map((v) => ({ id: v.vehicleId ?? v.id ?? null, route: ref, dir: +suffix.split(':')[0] || 0, lat: v.lat, lon: v.lon, heading: v.heading ?? null, next: v.nextStopId ?? null }))); }));
  if (all.length && all.every((r) => r.status === 'rejected')) throw all[0].reason;
  return { t: Date.now(), vehicles: all.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).filter((v) => v.lon > BOX[0] && v.lon < BOX[2] && v.lat > BOX[1] && v.lat < BOX[3]) };
});
const arrivals = (env, stop) => shared(`stop:${stop}`, 12000, async () => ({ t: Date.now(), arrivals: (await ttc(env, `/v2/stops/${encodeURIComponent(stop)}/arrival-times?locale=ka&ignoreScheduledArrivalTimes=false`)).map((a) => ({ route: String(a.shortName), headsign: a.headsign, min: a.realtime ? a.realtimeArrivalMinutes : a.scheduledArrivalMinutes, live: !!a.realtime })).sort((a, b) => a.min - b.min) }));

export default {
  async fetch(req, env) {
    const cors = { 'access-control-allow-origin': setting(env, 'ALLOW_ORIGIN') || '*', 'access-control-allow-methods': 'GET', vary: 'origin' }, json = (v, status = 200, age = 5) => new Response(JSON.stringify(v), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': status === 200 ? `public, max-age=${age}` : 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (req.method !== 'GET') return json({ error: 'GET only' }, 405); const path = new URL(req.url).pathname.replace(/\/$/, '');
    try { if (path === '/vehicles') return json(await vehicles(env)); const m = path.match(/^\/stops\/([^/]+)$/); if (m) { const id = decodeURIComponent(m[1]); if (!/^\d+:\d{1,6}$/.test(id)) return json({ error: 'Unknown stop' }, 400); return json(await arrivals(env, id), 200, 10); } return json({ service: 'Gldani bus relay', endpoints: ['/vehicles', '/stops/{id}'] }); } catch (e) { return json({ error: e.message }, e.status || 502); }
  },
};
