// The public end of the bus relay (proxy/pipe.js): one connection for each open map, all told together, and nobody but the computer in Tbilisi is listened to
import test, { mock } from 'node:test'; import assert from 'node:assert/strict'; import { registerHooks } from 'node:module'; import { board as load } from './node-data.js'; import { Transit } from '../src/live/transit.js';
registerHooks({ resolve: (s, c, next) => (s === 'cloudflare:workers' ? { url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }', shortCircuit: true } : next(s, c)) });
const d = await load(), worker = await import('../proxy/pipe.js'), { Pipe } = worker, TELL = 9000, tick = () => new Promise((r) => setImmediate(r));
class Sock { constructor(tag) { this.tag = tag; this.got = []; this.readyState = 1; } send(m) { this.got.push(m); } close(code) { this.code = code; this.readyState = 3; } }
function rig(t) {
  const list = [], S = { alarm: null }, ctx = { getWebSockets: (tag) => list.filter((w) => w.readyState === 1 && (!tag || w.tag === tag)), getTags: (w) => [w.tag], setWebSocketAutoResponse() {}, acceptWebSocket: (w, [tag]) => { w.tag = tag; list.push(w); }, storage: { getAlarm: async () => S.alarm, setAlarm: async (at) => { S.alarm = at; } } };
  const had = { P: globalThis.WebSocketPair, Q: globalThis.WebSocketRequestResponsePair, R: globalThis.Response }; globalThis.WebSocketRequestResponsePair = class {}; globalThis.WebSocketPair = class { constructor() { this[0] = new Sock(); this[1] = new Sock(); } };
  globalThis.Response = class extends had.R { constructor(b, o) { super(b, o?.status === 101 ? {} : o); if (o?.status === 101) this.up = true; } }; t.after(() => { globalThis.WebSocketPair = had.P; globalThis.WebSocketRequestResponsePair = had.Q; globalThis.Response = had.R; });
  const p = new Pipe(ctx, {}), come = async (path) => { await p.fetch({ url: `https://pipe${path}`, headers: new Headers({ upgrade: 'websocket' }) }); return list.at(-1); }; return { p, S, come };
}
const ring = async ({ p, S }) => { S.alarm = null; await p.alarm(); };
test('the Worker exports only what Cloudflare accepts', () => { for (const [k, v] of Object.entries(worker)) assert.ok(typeof v === 'function' || k === 'default', k); });
test('a hundred open maps cost TTC one question, all hear the same, and it ends when the last one goes', async (t) => {
  mock.timers.enable({ apis: ['Date'], now: 1.8e12 }); t.after(() => mock.timers.reset()); const r = rig(t), home = await r.come('/home'); home.send = (m) => { home.got.push(m); const q = JSON.parse(m); setImmediate(() => r.p.webSocketMessage(home, JSON.stringify({ id: q.id, status: 200, body: '{"t":1,"vehicles":[]}' }))); };
  const maps = []; for (let i = 0; i < 100; i++) maps.push(await r.come('/live')); assert.equal(home.readyState, 1, 'a map does not push the computer out'); assert.equal(r.S.alarm, Date.now()); await ring(r);
  assert.equal(home.got.length, 1); assert.ok(maps.every((m) => m.got.length === 1 && m.got[0] === '{"t":1,"vehicles":[]}')); assert.equal(r.S.alarm, Date.now() + TELL); const late = await r.come('/live'); assert.equal(late.got.length, 1, 'who comes later sees the last positions at once'); assert.equal(r.S.alarm, Date.now() + TELL);
  mock.timers.tick(TELL); await ring(r); assert.equal(home.got.length, 2); for (const m of [...maps, late]) m.close(); mock.timers.tick(TELL); await ring(r); assert.equal(home.got.length, 2, 'nobody looks, nothing is asked'); assert.equal(r.S.alarm, null);
});
test('a map cannot answer in place of the computer, and without the computer the maps are told so', async (t) => {
  const r = rig(t), home = await r.come('/home'), bad = await r.come('/live'), good = await r.come('/live'), going = ring(r); await tick(); r.p.webSocketMessage(bad, JSON.stringify({ id: 1, status: 200, body: '{"vehicles":["false"]}' })); assert.equal(bad.code, 1008); assert.equal(good.got.length, 0);
  r.p.webSocketMessage(home, JSON.stringify({ id: 1, status: 200, body: '{"vehicles":[]}' })); await going; assert.deepEqual(good.got, ['{"vehicles":[]}']); home.close(); r.p.known.clear(); await ring(r); assert.match(good.got[1], /not connected/);
});
test('the map listens, asks by itself where it is refused, and says so when nothing comes', async (t) => {
  mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 1.8e12 }); const real = globalThis.fetch; t.after(() => { mock.timers.reset(); globalThis.fetch = real; globalThis.document = doc; }); const doc = globalThis.document; globalThis.document = { hidden: false }; let asked = 0; globalThis.fetch = async () => { asked++; return new Response('{"vehicles":[]}'); };
  const made = [], W = class extends Sock { constructor(url) { super(); this.url = url; made.push(this); } close() { this.readyState = 3; } }, m = new Transit(d, { toBoard: (x, y) => [x, y], bearing: 0 }, 'https://relay.test');
  m.listen(W); assert.equal(made[0].url, 'wss://relay.test/live'); made[0].onmessage({ data: '{"vehicles":[]}' }); assert.equal(m.state, 'quiet'); assert.equal(asked, 0); m.updated = Date.now() - 61e3; made[0].onmessage({ data: '{"error":"x"}' }); assert.equal(m.state, 'error');
  made[0].onclose(); mock.timers.tick(8000); assert.equal(made.length, 2, 'it comes back'); mock.timers.tick(26000); await tick(); await tick(); assert.equal(asked, 1, 'silence: it asks by itself'); assert.ok(m.alone > Date.now()); m.hush();
});
