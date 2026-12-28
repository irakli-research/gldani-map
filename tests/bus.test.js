// A ride in a bus: the stops behind and ahead, the way it moves, the seats inside, and what the display at the window says.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board as load, json } from './node-data.js';
import { makeGeo } from '../src/data.js'; import { T as WORDS } from '../src/i18n.js'; import { Transit } from '../src/live/transit.js'; import { cabin } from '../src/bus/form.js'; import { LAYOUT, rowsOf, windowOf } from '../src/bus/draw.js'; import { CATCH, Ride, SPIN, TOP, bends, choose, drive } from '../src/bus/ride.js'; import { bend, board, digits, metres } from '../src/bus/say.js'; import { IDLE, FULL, revs } from '../src/bus/sound.js'; import { Trip, along, lineOf } from '../src/bus/trip.js';

const d = await load(), geo = makeGeo(d.meta), all = json('lines'), feed = () => new Transit(d, geo, 'http://relay'), KINDS = ['bmc12', 'man18c', 'isuzu8', 'transit', 'man12'], turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

test('every direction of every route has its whole line of stops, and those on the map lie in their order', () => {
  for (const r of feed().list) for (const q of r.dirs) {
    const L = lineOf(all, r.ref, q, geo, d.stops); assert.ok(L, `${r.ref} ${q.b}`); assert.ok(L.stops.length > 1 && L.to.ka && L.to.en); L.stops.forEach((s, i) => { assert.ok(s.ka && Number.isFinite(s.k), `${r.ref} ${i}`); if (i) assert.ok(s.k > L.stops[i - 1].k, `${r.ref} ${q.b}: ${s.ka}`); assert.ok(s.next >= 0); });
    const own = q.stops.map((i) => d.stops[i][0]).filter(Boolean), have = new Set(L.stops.map((s) => s.id)); assert.ok(own.filter((id) => have.has(id)).length >= own.length * 0.6, `${r.ref} ${q.b}`);
  }
});

test('the count follows the bus: what is passed, what comes next, what is left', () => {
  const r = feed().routes.get('351'), q = r.dirs[0], L = lineOf(all, '351', q, geo, d.stops), P = q.paths[0], t = new Trip(L), on = L.stops.filter((s) => s.on); let now = 1e6, seen = -1; assert.ok(on.length > 6);
  for (let s = 0; s < P.len; s += 6) { const p = P.at(s); t.step(along(L, P, s), p.x, p.y, false, (now += 1000)); assert.ok(t.next >= seen, 'never back'); seen = t.next; assert.ok(t.part >= 0 && t.part <= 1); assert.ok(t.far() >= 0); }
  const passed = L.stops.slice(0, t.next); assert.ok(passed.length > 3); assert.equal(t.left + t.next, L.stops.length); const timed = t.log.filter(Boolean); assert.ok(timed.length >= on.length - 2); assert.deepEqual(timed, [...timed].sort((a, b) => a - b), 'times grow'); for (let i = 0; i < t.first; i++) assert.equal(t.log[i], null, 'no time for what was passed before one got in');
});
test('a bus that stands at a stop is at it, and one past the last stop is done', () => {
  const r = feed().routes.get('351'), q = r.dirs[0], L = lineOf(all, '351', q, geo, d.stops), i = L.stops.findIndex((s) => s.on) + 2, s = L.stops[i], t = new Trip(L); t.step(s.k - 4, s.x, s.y, true, 1000); assert.equal(t.at, i); assert.equal(t.far(), 0); t.step(s.k + 60, s.x, s.y, false, 9000); assert.equal(t.at, -1); assert.equal(t.next, i + 1); assert.equal(t.over, false); t.next = t.n; assert.ok(t.over); assert.equal(t.left, 0);
});

test('it pulls away, keeps up and stops like a bus', () => {
  let v = 0, gap = 60; for (let i = 0; i < 500; i++) { const o = v; v = drive(v, gap, 8, 0.05); assert.ok(v - o <= 1.1 * 0.05 + 1e-9 && o - v <= 1.5 * 0.05 + 1e-9 && v >= 0 && v <= TOP); gap += (8 - v) * 0.05; } assert.ok(Math.abs(gap) < 12); let room = 60; v = 10; for (let i = 0; i < 900; i++) { v = drive(v, room, 0, 0.05, room); room -= v * 0.05; } assert.ok(room > -0.6 && room < 3, `${room} m`);
  const P = feed().routes.get('351').dirs[0].paths[0]; let low = TOP; for (let s = 20; s < P.len - 20; s += 5) low = Math.min(low, bends(P, s)); assert.ok(low >= 2 && low < 9, `slow in the sharpest bend: ${low}`);
});
test('a ride goes along with the reports, without jumps, also when they come late', async () => {
  const T = feed(), r = T.routes.get('351'), q = r.dirs[0], P = q.paths[0]; let now = 0; const real = [performance.now, globalThis.fetch]; performance.now = () => now; let s = 400, body = null; globalThis.fetch = async () => new Response(JSON.stringify(body));
  const say = () => { const p = P.at(s), g = unproject(p.x, p.y); body = { vehicles: [{ id: 'a', route: '351', dir: 0, lon: g[0], lat: g[1], heading: (((90 + geo.bearing - (p.a * 180) / Math.PI) % 360) + 360) % 360 }] }; };
  try {
    say(); await T.poll(); const v = T.v.get('a'); assert.ok(v?.path, 'on its line'); const ride = new Ride(T, v, { kind: 'bmc12', L: 12, line: lineOf(all, '351', v.dir, geo, d.stops), all, gz: () => 0 }); ride.jump(0); ride.phase = 'on'; ride.inside = true; ride.pose(0); let far = 0;
    for (let i = 1; i <= 3000; i++) { now += 50; s += 7 * 0.05; if (i % 180 === 0 && !(i > 900 && i < 1500)) { say(); await T.poll(); } const o = ride.at[0]; ride.step(0.05, now); const c = ride.at[0], v = Math.hypot(c.x - o.x, c.y - o.y) / 0.05; assert.ok(v < TOP + 5, `${v} m/s at ${i}`); assert.ok(Math.abs(turn(c.a - o.a)) <= SPIN * 0.05 + 1e-6); assert.equal(ride.cut, undefined); far += v * 0.05; } assert.ok(far > 700, `${far} m`); assert.ok(Math.abs(ride.s - s) < CATCH); assert.ok(ride.trip.next > 0);
    // no more reports: it waits a while, then the ride is over
    body = { vehicles: [] }; await T.poll(); for (let i = 0; i < 1100; i++) { now += 50; ride.step(0.05, now); } assert.equal(ride.phase, 'end'); assert.equal(ride.end, 'lost');
  } finally { [performance.now, globalThis.fetch] = real; }
});
/** The other way round than geo.toBoard, found step by step */
function unproject(x, y) { let lon = 44.82, lat = 41.79; for (let i = 0; i < 12; i++) { const [a, b] = geo.toBoard(lon, lat), e = 1e-4, [c, f] = geo.toBoard(lon + e, lat), [g, h] = geo.toBoard(lon, lat + e), m = (c - a) / e, n = (g - a) / e, o = (f - b) / e, p = (h - b) / e, D = m * p - n * o, u = x - a, w = y - b; lon += (u * p - w * n) / D; lat += (w * m - u * o) / D; } return [lon, lat]; }

test('the best bus to offer is near, on the move and has a way ahead of it', () => {
  const bus = (id, x, len, s, o = {}) => ({ id, x, y: 0, v: { ref: '1', path: { len }, s, ...o } }); assert.equal(choose([bus('end', 10, 2000, 1900), bus('good', 300, 3000, 200), bus('far', 2500, 3000, 0)], 0, 0).id, 'good'); assert.equal(choose([bus('a', 10, 3000, 0)], 0, 0, { not: 'a' }), null); assert.equal(choose([bus('a', 10, 3000, 0)], 0, 0, { ref: '2' }), null);
});

test('the inside of every kind is whole: seats, a way to look across, no broken points', () => {
  for (const k of KINDS) { const C = cabin(k); assert.ok(C.seats.length > 8, k); for (const i of C.view) assert.ok(C.seats[i], `${k} ${i}`); for (const g of [C.solid, C.glass]) for (const a of Object.values(g)) if (ArrayBuffer.isView(a) && a instanceof Float32Array) assert.ok(a.every(Number.isFinite), k); for (const q of C.seats) { const P = C.parts[q.part]; assert.ok(q.eye[0] > P.x0 && q.eye[0] < P.x1 && Math.abs(q.eye[1]) < P.W && q.eye[2] < P.ceil, k); assert.ok(Math.abs(q.out) === 1); } }
});

test('the display shows the stops that matter, and all of them add up', () => {
  assert.deepEqual(windowOf(5, 2, 12).list, [0, 1, 2, 3, 4]); const w = windowOf(40, 20, 12); assert.equal(w.list.length, 12); assert.ok(w.list.includes(18) && w.list.includes(20)); assert.equal(w.list.at(-1), 39); assert.equal(w.gap, 39 - w.list.at(-2) - 1); for (let n = 2; n < 70; n++) for (let i = 0; i <= n; i++) for (const L of Object.values(LAYOUT)) { const q = L.slots ? windowOf(n, Math.min(i, n - 1), L.slots) : rowsOf(n, i, L.rows); assert.ok(q.list.includes(Math.min(i, n - 1)), `${n} ${i}`); assert.equal(q.list.at(-1), n - 1); assert.ok(q.list.every((v, j) => !j || v > q.list[j - 1])); assert.ok(q.gap !== 1 || q.list[0] === i, 'a gap for one stop'); }
  for (const [k, L] of Object.entries(LAYOUT)) for (const c of ['map', 'next', 'list', 'line']) if (L[c]) assert.ok(L[c][0] + L[c][2] <= L.W && L[c][1] + L[c][3] <= L.H, `${k} ${c}`);
});
test('its words: passed, left, metres, minutes and the next bend', () => {
  const r = feed().routes.get('351'), q = r.dirs[0], L = lineOf(all, '351', q, geo, d.stops), P = q.paths[0], trip = new Trip(L); for (let s = 200; s < 900; s += 10) { const p = P.at(s); trip.step(along(L, P, s), p.x, p.y, false, 1e12 + s * 100); } const ride = { ref: '351', mini: false, phase: 'on', path: P, s: 890, news: 1, trip, seen: 0, silent: () => 0 };
  for (const ka of [true, false]) { const t = WORDS[ka ? 'ka' : 'en'].bus, b = board(ride, t, ka, 12000, ['sun', '6°']), V = b.make(); assert.equal(V.done + V.left, V.stops.length); assert.equal(V.stops.filter((s) => s.past).length + V.stops.filter((s) => s.at).length, V.done); assert.equal(V.stops.filter((s) => s.next).length, 1); assert.ok(V.stops.some((s) => /^\d\d:\d\d$/.test(s.time)) && V.stops.some((s) => /^≈ \d+/.test(s.time))); assert.equal(board(ride, t, ka, 12500, ['sun', '6°']).key, b.key, 'the same as long as nothing changes'); const n = digits(ride, t, ka, 12000, 'x'); assert.equal(n.note, t.told(10)); assert.ok(n.dist.length); }
  assert.deepEqual(metres(343, { m: 'm', km: 'km' }), ['340', 'm']); assert.deepEqual(metres(1240, { m: 'm', km: 'km' }), ['1.2', 'km']); const turns = []; for (let s = 0; s < P.len; s += 40) { const b = bend(P, s); if (b) turns.push(b); } assert.ok(turns.length); for (const b of turns) assert.ok(b.d >= 0 && Math.abs(b.a) > 0.7);
});
test('the engine turns faster at work than at rest', () => { assert.equal(revs(0, 0), IDLE); for (let v = 0; v < 20; v += 0.5) for (const a of [0, 0.5, 1.1]) { const w = revs(v, a); assert.ok(w >= IDLE && w <= FULL + 1e-9); } assert.ok(revs(7, 1) > revs(7, 0)); });

test('no part of the ride gives a field the name of one of its own methods', async () => {
  // `this.key = ...` in a picture once hid the method `key()` that the camera rig calls for every key pressed, and the keyboard was dead inside the bus
  const { readFileSync, readdirSync } = await import('node:fs'); for (const f of readdirSync(new URL('../src/bus/', import.meta.url)).filter((n) => n.endsWith('.js'))) {
    const src = readFileSync(new URL(`../src/bus/${f}`, import.meta.url), 'utf8'); for (const m of src.matchAll(/export class (\w+)[^{]*\{([\s\S]*?)\n\}/g)) { const methods = [...m[2].matchAll(/^ {2}(?:async |get )?(\w+)\(/gm)].map((q) => q[1]).filter((n) => n !== 'constructor'); for (const n of methods) assert.ok(!new RegExp(`this\\.${n}\\s*(?:\\?\\?|\\|\\||&&)?=[^=]`).test(m[2]) && !new RegExp(`=\\s*this\\.${n}\\s*=[^=]`).test(m[2]), `${f}: ${m[1]}.${n} is a method and is assigned to`); }
  }
});
