import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { board, streets } from './node-data.js'; import { unpack } from '../src/data.js'; import { hash } from '../src/util.js';
import { network, colour, lights, lanes, Path, aside } from '../src/traffic/net.js'; import { Flow, KINDS, busy } from '../src/traffic/flow.js';
const d = await board(), bytes = gunzipSync(readFileSync(new URL('../public/data/ways.bin.gz', import.meta.url))), bin = unpack(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)), make = (n) => { let i = n * 1000; const f = new Flow(network(bin, d.meta, d.signals, d.cross), () => hash(++i)); return f; };

test('every lane joins the next, and cars drive on the right', () => {
  const f = make(1), N = f.net; assert.ok(N.dirs.length > 700); for (const s of N.segs) { assert.ok(s.len > 0.2, `lane of ${s.len} m`); assert.ok(s.off >= -0.01 || s.d.e.f & 3, 'right of the middle on two-way streets'); } for (const q of N.dirs) if (!N.nodes[q.b].rim) assert.ok(N.nodes[q.b].out.length > 0, 'a way on');
  assert.deepEqual(aside([[0, 0], [10, 0]], 2).map((p) => p[1]), [-2, -2]); assert.equal(new Path([[0, 0], [3, 4]]).len, 5); const L = lanes(3, 6.2, 0, 32).at[0], R = lanes(3, 6.2, 0, 32, 1).at[0]; assert.ok(L + R > 1.95 && L < 2.1 && R < 0.5, 'two cars meet beside the parked ones');
});
test('signals that cross each other are never green together', () => {
  const S = d.signals, L = lights(S); let n = 0; S.forEach((p, i) => S.forEach((q, j) => { if (j >= i || Math.hypot(p[0] - q[0], p[1] - q[1]) > 30 || Math.abs(Math.cos(p[2] - q[2])) > 0.5) return; n++; for (let t = 0; t < 60; t += 0.5) assert.ok(!(colour(t, L[i]) < 2 && colour(t, L[j]) < 2), `${i} ${j} at ${t}`); })); assert.ok(n > 5, `${n} pairs`);
});
test('ten minutes of rush hour: nobody drives into anybody, and the traffic keeps moving', () => {
  const f = make(2); f.fill(520); assert.ok(f.cars.length > 480); let moved = 0, stuck = 0, hits = 0, pairs = 0; const say = new Map();
  for (let i = 0; i < 6000; i++) { f.step(0.1); if (i % 50) continue; for (const c of f.cars) { if (c.v > 1) moved++; else stuck++; assert.ok(Number.isFinite(c.s) && c.v >= 0 && c.v < 20); } const P = f.cars.map((c) => ({ c, ...f.pose(c) })), cell = new Map(); for (const p of P) { const k = `${Math.floor(p.x / 10)},${Math.floor(p.y / 10)}`; cell.has(k) ? cell.get(k).push(p) : cell.set(k, [p]); }
    for (const p of P) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of cell.get(`${Math.floor(p.x / 10) + a},${Math.floor(p.y / 10) + b}`) || []) { if (q.c.id <= p.c.id || p.c.K.tow || q.c.K.tow) continue; pairs++; const dx = q.x - p.x, dy = q.y - p.y, u = Math.abs(dx * Math.cos(p.a) + dy * Math.sin(p.a)), v = Math.abs(dy * Math.cos(p.a) - dx * Math.sin(p.a)), al = Math.abs(Math.cos(p.a - q.a)); if (al > 0.9 ? u < (p.c.L + q.c.L) / 2 - 0.3 && v < 1.6 : Math.hypot(dx, dy) < 1.9) { hits++; const k = `${p.c.seg.conn ? 'junction' : 'lane'}/${q.c.seg.conn ? 'junction' : 'lane'}`; say.set(k, (say.get(k) || 0) + 1); } } }
  console.log('cars', f.cars.length, 'moving', (moved / (moved + stuck)).toFixed(2), 'near', pairs, 'hits', hits, JSON.stringify([...say]), 'longest wait', Math.max(...f.cars.map((c) => c.wait)).toFixed(0)); assert.ok(moved / (moved + stuck) > 0.55, 'traffic flows'); assert.ok(hits / pairs < 0.004, `${hits} of ${pairs}`); assert.ok(f.cars.length > 480); assert.ok(f.cars.every((c) => c.wait < 240));
  for (const s of f.net.segs) for (let i = 1; i < s.cars.length; i++) assert.ok(s.cars[i - 1].s >= s.cars[i].s, 'in order'); for (const q of f.net.dirs) assert.ok(q.busy >= 0);
});
test('cars stop behind a real bus and never inside it', () => {
  const f = make(3), s = f.net.segs.filter((q) => q.d.c < 2).sort((a, b) => b.len - a.len)[0], o = s.at(s.len * 0.6), b = { id: 'x', x: o.x, y: o.y, a: o.a, L: 12 }, c = f.put(s, s.len * 0.2, 8, 'sedan'); for (let i = 0; i < 400; i++) { f.buses([b]); f.step(0.1); } const p = f.pose(c); assert.ok(f.cars.includes(c)); assert.ok(c.seg !== s || c.s < s.len * 0.6 - 6, 'behind the bus'); assert.ok(Math.hypot(p.x - b.x, p.y - b.y) > 5);
});
test('the streets are full at rush hour and nearly empty before dawn; no kind is a bus or a minibus', () => { assert.ok(busy(18.5) > 0.95 && busy(4) < 0.12 && busy(0) === busy(24)); for (const k of Object.keys(KINDS)) assert.ok(!/bus|transit|man|isuzu|bmc/.test(k)); });
test('no lane leads through a parked car', async () => {
  const st = await streets(d), cell = new Map(), key = (x, y) => Math.floor(x / 8) * 4096 + Math.floor(y / 8); for (let i = 0; i < st.c_a.length; i++) { const p = { x: st.c_xy[i * 2], y: st.c_xy[i * 2 + 1], a: st.c_a[i] }, k = key(p.x, p.y); cell.has(k) || cell.set(k, []); cell.get(k).push(p); } assert.ok(st.c_a.length > 6500);
  let n = 0; for (const s of make(4).net.segs) for (let q = 0; q <= s.len; q += 2) { const o = s.at(q); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of cell.get(key(o.x + a * 8, o.y + b * 8)) || []) { const dx = p.x - o.x, dy = p.y - o.y, u = Math.abs(dx * Math.cos(o.a) + dy * Math.sin(o.a)), v = Math.abs(dy * Math.cos(o.a) - dx * Math.sin(o.a)), t = Math.abs(Math.sin(p.a - o.a)); if (u < 3.6 && v < 1.6 + t * 1.2) n++; } } assert.equal(n, 0);
});
