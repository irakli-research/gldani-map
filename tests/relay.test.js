// The relay in proxy/ against a stand-in for TTC: it asks gently, says who it is, and stops when it is refused
import test, { mock } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const ROUTES = readFileSync(new URL('../proxy/worker.js', import.meta.url), 'utf8').match(/const ROUTES = '([^']+)'/)[1].split(' ');
let n = 0; const relay = async (answer) => {
  const asked = []; let open = 0, most = 0; const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { asked.push({ url: String(url), headers: o.headers }); most = Math.max(most, ++open); await new Promise((r) => setImmediate(r)); open--; return answer(String(url), asked.length); };
  const w = (await import(`../proxy/worker.js?${n++}`)).default, get = async (path = '/vehicles') => { const r = await w.fetch(new Request(`https://relay.test${path}`), { TTC_KEY: 'test-key' }); return { status: r.status, body: await r.json() }; };
  return { asked, get, most: () => most, close: () => { globalThis.fetch = real; } };
};
const ttc = (empty = false) => (url) => Response.json(url.includes('/v2/routes') ? ROUTES.map((s) => ({ id: `1:R${s}`, shortName: s })) : empty ? {} : { '0:01': [{ vehicleId: url.match(/R(\d+)/)[1], lat: 41.8, lon: 44.82, heading: 10, nextStopId: '1:1' }, { vehicleId: 'far', lat: 41.7, lon: 44.75 }] });
const clock = (t) => { mock.timers.enable({ apis: ['Date'], now: 1.8e12 }); t.after(() => mock.timers.reset()); };

test('the relay goes round the routes in small steps, at most two requests at once, and names itself', async (t) => {
  clock(t); const r = await relay(ttc()); t.after(r.close);
  assert.equal((await r.get()).body.vehicles.length, 12); assert.equal(r.asked.length, 13); await Promise.all([r.get(), r.get(), r.get()]); assert.equal(r.asked.length, 13, 'visitors share one answer');
  let q; for (let i = 0; i < 3; i++) { mock.timers.tick(8000); q = await r.get(); } assert.equal(q.body.vehicles.length, 42); assert.equal(r.asked.length, 43); assert.ok(r.most() <= 2); assert.ok(r.asked.every((a) => a.headers['user-agent'].startsWith('gldani-buses-relay/')));
  const from = r.asked.length; for (let i = 0; i < 60; i++) { mock.timers.tick(1000); q = await r.get(); assert.equal(q.body.vehicles.length, 42); } assert.ok(r.asked.length - from <= 96, `${r.asked.length - from} in a minute`);
});
test('routes without vehicles are asked rarely, and old positions are not shown', async (t) => {
  clock(t); let empty = true, down = false; const r = await relay((url) => (down ? new Response('', { status: 500 }) : ttc(empty)(url))); t.after(r.close);
  for (let i = 0; i < 6; i++) { assert.deepEqual((await r.get()).body.vehicles, []); mock.timers.tick(8000); } assert.equal(r.asked.length, 43);
  empty = false; mock.timers.tick(120000); assert.equal((await r.get()).body.vehicles.length, 12); down = true; mock.timers.tick(61000); const q = await r.get(); assert.ok(q.status === 502 || !q.body.vehicles.length);
});
test('after a refusal the relay stops at once, says which rule it hit, rests, and then tries a single request', async (t) => {
  clock(t); let wall = true; const page = '<!DOCTYPE html><html><style>p{}</style><body>Web Page Blocked! Client IP: 10.1.2.3 <b>Attack ID:</b> 20000051</body></html>', r = await relay((url) => (wall ? new Response(page, { status: 403, headers: { 'content-type': 'text/html' } }) : ttc()(url))); t.after(r.close);
  const q = await r.get(); assert.equal(q.status, 502); assert.equal(q.body.error, 'TTC answered 403 from its firewall, rule 20000051'); for (let i = 0; i < 100; i++) { mock.timers.tick(8000); assert.equal((await r.get()).status, 502); } assert.equal(r.asked.length, 1);
  mock.timers.tick(200000); await r.get(); assert.equal(r.asked.length, 2); mock.timers.tick(16 * 60000); await r.get(); assert.equal(r.asked.length, 2, 'the second rest is longer'); wall = false; mock.timers.tick(15 * 60000); assert.equal((await r.get()).body.vehicles.length, 12);
  wall = true; mock.timers.tick(61000); const had = r.asked.length; assert.equal((await r.get()).status, 502); assert.equal(r.asked.length, had + 1);
});
