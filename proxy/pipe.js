// The public end of the bus relay, on Cloudflare. TTC does not answer requests that come from Cloudflare, so the part that
// asks TTC (worker.js) runs on a computer in Tbilisi (home.mjs). That computer keeps one connection open to here; a
// visitor's question goes down that connection and the answer is shared with every other visitor for a few seconds.
// An open map keeps a connection too (/live) and is told the positions every nine seconds, all maps at once. So a visit costs one
// request and not one every nine seconds: the free plan has 100,000 a day.
// When nobody has the map open, nothing is asked.
//
// Settings: HOME_KEY (secret shared with home.mjs), ALLOW_ORIGIN (your site, default *).
import { DurableObject } from 'cloudflare:workers';
const LIFE = 5000, LIFE_STOP = 12000, WAIT = 8000, NAME = 'gldani-buses'; // ms an answer is shared; ms to wait for the computer
const TELL = 9000, MOST = 5000; // ms between two messages to the open maps; maps at once. Not exported: a Worker may export only classes and its handler
const reply = (status, body) => new Response(body, { status, headers: { 'content-type': 'application/json; charset=utf-8' } }), problem = (error, status = 503) => ({ status, body: JSON.stringify({ error }) });

/** One object for all visitors: it holds the connection to the computer in Tbilisi */
export class Pipe extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.known = new Map(); this.asked = new Map(); this.waiting = new Map(); this.n = 0; ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong')); }
  async fetch(req) {
    if (req.headers.get('upgrade') === 'websocket' && new URL(req.url).pathname === '/live') return this.visitor();
    if (req.headers.get('upgrade') === 'websocket') { for (const ws of this.ctx.getWebSockets('home')) ws.close(1012, 'Another connection took over'); const [theirs, ours] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(ours, ['home']); return new Response(null, { status: 101, webSocket: theirs, headers: { 'sec-websocket-protocol': NAME } }); }
    const a = await this.answer(new URL(req.url).pathname); return reply(a.status, a.body);
  }
  answer(path) {
    const k = this.known.get(path); if (k && Date.now() - k.t < (path === '/vehicles' ? LIFE : LIFE_STOP)) return k;
    let job = this.asked.get(path); if (!job) { job = this.ask(path).finally(() => this.asked.delete(path)); this.asked.set(path, job); } return job;
  }
  /** An open map. It hears the last positions at once and then whatever everybody hears */
  async visitor() {
    if (this.ctx.getWebSockets('map').length >= MOST) return reply(503, JSON.stringify({ error: 'Too many maps are open' }));
    const [theirs, ours] = Object.values(new WebSocketPair()); this.ctx.acceptWebSocket(ours, ['map']); const k = this.known.get('/vehicles'); if (k?.status === 200 && Date.now() - k.t < TELL * 2) ours.send(k.body);
    const next = await this.ctx.storage.getAlarm(); if (next == null || next < Date.now() - TELL) await this.ctx.storage.setAlarm(Date.now()); return new Response(null, { status: 101, webSocket: theirs });
  }
  /** Tells all open maps, and goes on only while there are any */
  async alarm() {
    const t = Date.now(); if (!this.ctx.getWebSockets('map').length) return; let a; try { a = await this.answer('/vehicles'); } catch { a = problem('No answer', 504); }
    for (const ws of this.ctx.getWebSockets('map')) try { ws.send(a.body); } catch { /* it has just left */ } await this.ctx.storage.setAlarm(Math.max(t + TELL, Date.now() + 1000));
  }
  async ask(path) {
    const ws = this.ctx.getWebSockets('home').findLast((q) => q.readyState === WebSocket.OPEN); if (!ws) return problem('The computer that reads TTC is not connected');
    const id = ++this.n; let timer; const a = await new Promise((done) => { this.waiting.set(id, done); timer = setTimeout(done, WAIT, problem('The computer that reads TTC did not answer', 504)); ws.send(JSON.stringify({ id, path })); }); clearTimeout(timer); this.waiting.delete(id);
    const now = Date.now(); for (const [p, q] of this.known) if (now - q.t > LIFE_STOP) this.known.delete(p); this.known.set(path, { ...a, t: now }); return a;
  }
  /** Only the computer in Tbilisi has something to say. A map that talks is shown out */
  webSocketMessage(ws, text) { if (!this.ctx.getTags(ws).includes('home')) return ws.close(1008, 'Listening only'); let m = null; try { m = JSON.parse(text); } catch { return; } this.waiting.get(m?.id)?.({ status: Number.isInteger(m.status) && m.status >= 200 && m.status < 600 ? m.status : 502, body: String(m.body) }); }
  webSocketClose(ws) { ws.close(); }
}

const same = async (a, b) => { const h = (s) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return !!a && !!b && crypto.subtle.timingSafeEqual(await h(a), await h(b)); };
export default {
  async fetch(req, env) {
    const cors = { 'access-control-allow-origin': env.ALLOW_ORIGIN || '*', 'access-control-allow-methods': 'GET', vary: 'origin' }, path = new URL(req.url).pathname.replace(/\/$/, ''), pipe = () => env.PIPE.get(env.PIPE.idFromName('home'), { locationHint: 'eeur' });
    const send = (r, age = 5) => { const out = new Response(r.body, r); for (const [k, v] of Object.entries(cors)) out.headers.set(k, v); out.headers.set('cache-control', r.status === 200 ? `public, max-age=${age}` : 'no-store'); return out; }, no = (error, status) => send(reply(status, JSON.stringify({ error })));
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors }); if (req.method !== 'GET') return no('GET only', 405);
    if (path === '/home') { if (req.headers.get('upgrade') !== 'websocket') return no('For the relay only', 426); const [name, key] = (req.headers.get('sec-websocket-protocol') || '').split(',').map((s) => s.trim()); return name === NAME && (await same(key, env.HOME_KEY)) ? pipe().fetch(req) : no('Wrong key', 401); }
    if (path === '/live') return req.headers.get('upgrade') !== 'websocket' ? no('A live connection only', 426) : env.ALLOW_ORIGIN && env.ALLOW_ORIGIN !== '*' && req.headers.get('origin') !== env.ALLOW_ORIGIN ? no('Not from the map', 403) : pipe().fetch(new Request('https://pipe/live', req));
    if (path === '/vehicles') return send(await pipe().fetch('https://pipe/vehicles')); const m = path.match(/^\/stops\/([^/]+)$/); if (m) { let id = ''; try { id = decodeURIComponent(m[1]); } catch { /* not an id */ } return /^\d+:\d{1,6}$/.test(id) ? send(await pipe().fetch(`https://pipe/stops/${id}`), 10) : no('Unknown stop', 400); }
    return send(reply(200, JSON.stringify({ service: 'Gldani bus relay', endpoints: ['/live', '/vehicles', '/stops/{id}'] })));
  },
};
