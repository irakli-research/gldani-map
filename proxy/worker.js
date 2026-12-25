// Gldani bus relay. One small service asks TTC for vehicle positions and shares the answer with every visitor, so the map
// never multiplies the load on TTC and the access key never reaches a browser. It asks for a few routes at a time, two
// requests at once and about 90 a minute at most, gives its own name, and stops at the first refusal.
// It runs on a computer in Tbilisi (home.mjs), because TTC refuses requests from Cloudflare; pipe.js there passes its
// answers on. Where TTC does answer, it also runs by itself on Cloudflare Workers, Deno Deploy or `deno serve`.
//
// Settings: TTC_KEY (required, issued by TTC), ALLOW_ORIGIN (your site, default *), TTC_BASE (optional).
// Endpoints follow the open-source client github.com/sunneydev/ttc-api; TTC publishes no specification.
const ROUTES = '292 294 297 304 308 313 323 335 339 348 351 355 365 373 379 417 426 429 439 446 453 461 467 480 486 488 492 494 496 499 500 508 509 510 511 512 517 518 531 532 543 548'.split(' ');
const BOX = [44.79, 41.775, 44.86, 41.83]; // only vehicles near Gldani are passed on
const SUFFIXES = '0:01,0:02,0:03,1:01,1:02,1:03'; // direction and variant; TTC answers only for those a route has
const NAME = 'gldani-buses-relay/2.0'; // who is asking, said plainly: TTC can recognise this relay, let it in or turn it away
const STEP = 8000, BATCH = 12, FRESH = 25000, EMPTY = 120000, KEEP = 60000; // ms between steps; routes in one; ms until a route is asked again, with and without vehicles; ms after which a position is too old to show
const REST = 15 * 60000, REST_MAX = 6 * 36e5, PAUSE = 20000, memory = {}, seen = new Map(); // seen: route -> { t, list }
let refused = null, refusals = 0, stepped = 0, job = null; // after a refusal (403, 429) TTC is left alone for 15 minutes, or for as long as it says, and twice as long after each further one, up to 6 hours

const setting = (env, k) => env?.[k] ?? globalThis.Deno?.env?.get?.(k);
async function ttc(env, path) {
  const base = setting(env, 'TTC_BASE') || 'https://transit.ttc.com.ge/pis-gateway/api', key = setting(env, 'TTC_KEY'); if (!key) throw Object.assign(new Error('TTC_KEY is not set'), { status: 503 });
  if (refused && Date.now() < refused.until) throw refused.error;
  const r = await fetch(base + path, { headers: { 'X-api-key': key, accept: 'application/json', 'user-agent': NAME }, signal: AbortSignal.timeout(7000) }); if (r.ok) { refused = null; refusals = 0; return r.json(); }
  const error = Object.assign(new Error(`TTC answered ${r.status}${reason(await r.text().catch(() => ''))}`), { status: 502 });
  if (r.status === 403 || r.status === 429) refused = { error, until: Date.now() + Math.max((+r.headers.get('retry-after') || 0) * 1000, Math.min(REST * 2 ** refusals++, REST_MAX)) }; throw error;
}
/** What a refusal says about itself, in a few words and without addresses: its firewall numbers the rule that was hit */
function reason(body) {
  const text = body.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/\d+\.\d+\.\d+\.\d+/g, '').replace(/\s+/g, ' ').trim(), id = text.match(/attack id\D{0,20}(\d{5,})/i)?.[1];
  return /<html|<body|<!doctype|page blocked/i.test(body) ? ` from its firewall${id ? `, rule ${id}` : ''}` : text ? `: ${text.slice(0, 100)}` : '';
}
/** Runs `make` at most once per `ms`; callers in between share the result. A failure falls back to the last good answer for a minute, and the next try waits a little. */
async function shared(key, ms, make) {
  const m = (memory[key] ??= {}); if (m.value && Date.now() - m.t < ms) return m.value;
  if (m.error && Date.now() - m.failed < PAUSE) { if (m.value && Date.now() - m.t < 60000) return m.value; throw m.error; }
  m.job ??= make().then((v) => { m.value = v; m.t = Date.now(); m.error = null; return v; }, (e) => { m.error = e; m.failed = Date.now(); throw e; }).finally(() => { m.job = null; });
  try { return await m.job; } catch (e) { if (m.value && Date.now() - m.t < 60000) return m.value; throw e; }
}
const routeIds = (env) => shared('ids', 6 * 36e5, async () => Object.fromEntries((await ttc(env, '/v2/routes?modes=BUS&locale=ka')).filter((r) => ROUTES.includes(String(r.shortName))).map((r) => [String(r.shortName), r.id])));
const positions = async (env, ref, id) => { const p = await ttc(env, `/v3/routes/${encodeURIComponent(id)}/positions?patternSuffixes=${SUFFIXES}`); return Object.entries(p || {}).flatMap(([suffix, list]) => (list || []).map((v) => ({ id: v.vehicleId ?? v.id ?? null, route: ref, dir: +suffix.split(':')[0] || 0, lat: v.lat, lon: v.lon, heading: v.heading ?? null, next: v.nextStopId ?? null }))).filter((v) => v.lon > BOX[0] && v.lon < BOX[2] && v.lat > BOX[1] && v.lat < BOX[3]); };
/** One step: the routes that have waited longest. The first request goes alone, and a refusal ends the step */
async function step(env) {
  const ids = await routeIds(env), now = Date.now(), due = (ref) => { const q = seen.get(ref); return q ? q.t + (q.list.length ? FRESH : EMPTY) : 0; }, queue = Object.keys(ids).filter((ref) => due(ref) <= now).sort((a, b) => due(a) - due(b)).slice(0, BATCH); let failed = null, good = 0;
  const next = async () => { const ref = queue.shift(); try { seen.set(ref, { list: await positions(env, ref, ids[ref]), t: Date.now() }); good++; } catch (e) { failed = e; if (refused) queue.length = 0; } }, run = async () => { while (queue.length) await next(); };
  if (queue.length) await next(); await Promise.all([run(), run()]); if (failed && (refused || !good)) throw failed;
}
/** What is known now. Whoever comes when a step is due starts it and waits for it; the others get what is there. A step that hangs is given up after 20 s */
async function vehicles(env, ctx) {
  const fresh = () => { const now = Date.now(); return [...seen.values()].filter((q) => now - q.t < (q.list.length ? KEEP : EMPTY + KEEP)); }, idle = Date.now() - stepped; let mine = null, error = null;
  if (idle >= (job ? 20000 : STEP)) { stepped = Date.now(); mine = job = step(env).finally(() => { if (job === mine) job = null; }); mine.catch(() => {}); ctx?.waitUntil?.(mine.catch(() => {})); }
  if (mine || (job && !fresh().length)) { let timer; try { await Promise.race([mine || job, new Promise((r) => { timer = setTimeout(r, 9000); })]); } catch (e) { error = e; } finally { clearTimeout(timer); } }
  const on = fresh(); if (!on.length) throw error || refused?.error || new Error('No answer from TTC yet'); return { t: Math.max(...on.map((q) => q.t)), vehicles: on.flatMap((q) => q.list) };
}
const arrivals = (env, stop) => shared(`stop:${stop}`, 12000, async () => ({ t: Date.now(), arrivals: (await ttc(env, `/v2/stops/${encodeURIComponent(stop)}/arrival-times?locale=ka&ignoreScheduledArrivalTimes=false`)).map((a) => ({ route: String(a.shortName), headsign: a.headsign, min: a.realtime ? a.realtimeArrivalMinutes : a.scheduledArrivalMinutes, live: !!a.realtime })).sort((a, b) => a.min - b.min) }));

export default {
  async fetch(req, env, ctx) {
    const cors = { 'access-control-allow-origin': setting(env, 'ALLOW_ORIGIN') || '*', 'access-control-allow-methods': 'GET', vary: 'origin' }, json = (v, status = 200, age = 5) => new Response(JSON.stringify(v), { status, headers: { ...cors, 'content-type': 'application/json; charset=utf-8', 'cache-control': status === 200 ? `public, max-age=${age}` : 'no-store' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (req.method !== 'GET') return json({ error: 'GET only' }, 405); const path = new URL(req.url).pathname.replace(/\/$/, '');
    try { if (path === '/vehicles') return json(await vehicles(env, ctx)); const m = path.match(/^\/stops\/([^/]+)$/); if (m) { const id = decodeURIComponent(m[1]); if (!/^\d+:\d{1,6}$/.test(id)) return json({ error: 'Unknown stop' }, 400); return json(await arrivals(env, id), 200, 10); } return json({ service: 'Gldani bus relay', endpoints: ['/vehicles', '/stops/{id}'] }); } catch (e) { return json({ error: e.message }, e.status || 502); }
  },
};
