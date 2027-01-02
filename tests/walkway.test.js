import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { board, streets } from './node-data.js'; import { DEEP, DOORS, HOUSE, PARTS, RAIL, ROUTES, at, clear, columns, floor, inside, into, len, out, raise, run, shut, strip, top } from '../src/walkway/place.js';
import { build } from '../src/walkway/form.js'; import { DEPTH, FS, VS } from '../src/walkway/look.js'; import { Walks } from '../src/crowd/walks.js'; import { unpack } from '../src/data.js'; import { network } from '../src/traffic/net.js';

const d = await board(), st = await streets(d), whole = st.bin.v_h.reduce((a, h) => a + (h > 0 ? 1 : 0), 0), gone = clear(st), gz = (x, y) => d.ground(x, y), yard = (x, y) => x > HOUSE.west.x && x < HOUSE.east.x && y > 660 && y < 712;
const load = (n) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}.bin.gz`, import.meta.url))); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, lanes = network(load('ways'), d.meta, d.signals, d.cross).dirs.flatMap((q) => q.lanes.flatMap((l) => Array.from({ length: Math.ceil(l.len) + 1 }, (_, i) => l.at(Math.min(i, l.len))))).map((q) => [q.x, q.y]).filter(([x, y]) => x > -170 && x < 340 && y > -1080 && y < 850);
/** Does a vehicle's side come past here? */
const road = (x, y) => lanes.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1.5);
const decks = PARTS.filter((p) => p.k === 'deck'), sound = (g) => { for (const k of ['p', 'n', 'c', 'u']) assert.ok(g[k].every(Number.isFinite), k); const v = g.p.length / 3; assert.ok(v > 0 && g.i.length % 3 === 0 && g.i.every((i) => i < v)); return v; };
/** Feet of someone who walks along a line of points in steps of 20 cm */
function walk(R, z = floor(...R[0], 999, gz(...R[0]), yard)) { const o = [[...R[0], z]]; for (let i = 1; i < R.length; i++) { const [a, b] = [R[i - 1], R[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.2); for (let k = 1; k <= n; k++) { const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n; if (shut(x, y, z, gz(x, y), yard)) assert.fail(`stopped at ${x.toFixed(1)} ${y.toFixed(1)}, feet at ${z.toFixed(1)}`); z = floor(x, y, z, gz(x, y), yard); o.push([x, y, z]); } } return o; }

test('strips join without a step that nobody could take', () => {
  for (const p of PARTS) { const R = run(p); assert.ok(R.flat().every(Number.isFinite)); assert.ok(Math.abs(at(p, 0) - p.z[0]) < 0.01 && Math.abs(at(p, len(p)) - p.z[1]) < 0.01); if (p.k === 'stair') { const n = p.n, u = (len(p) - 1.3 * (Math.ceil(n / 14) - 1)) / n; assert.ok(u > 0.24 && u < 0.42, `tread ${u.toFixed(2)}`); const end = out(p, len(p) + 0.3, 0); assert.ok(Math.abs(p.z[1] - gz(...end)) < 0.45, `foot of the stair at ${end} is ${(p.z[1] - gz(...end)).toFixed(2)} m off the ground`); } }
});
test('buses and lorries pass under every deck', () => {
  let n = 0; for (const p of decks) for (let u = 0; u <= len(p); u += 1) for (const v of [-p.w / 2, 0, p.w / 2]) { const [x, y] = out(p, u, v); if (!road(x, y)) continue; n++; const room = at(p, u) - DEEP - gz(x, y); assert.ok(room > 4.3, `${room.toFixed(1)} m at ${x.toFixed(0)} ${y.toFixed(0)}`); } assert.ok(n > 100, `${n} spots`);
  for (const c of columns()) assert.ok(!road(c.x, c.y), `column in the street at ${c.x.toFixed(1)} ${c.y.toFixed(1)}`);
});
test('no tree, lamp or parked car stands in a deck, a stair or a column', () => {
  assert.ok(gone.trees < 80 && gone.trees < whole * 0.01, `${gone.trees} trees`); assert.ok(gone.posts < 30 && gone.cars < 30, JSON.stringify(gone)); const B = st.bin, hit = (x, y, m) => PARTS.some((p) => { if (p.k === 'room' || p.k === 'yard') return false; const [u, v] = into(p, x, y); return u > -m && u < len(p) + m && Math.abs(v) < p.w / 2 + m; });
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i]) assert.ok(!hit(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 1.5)); for (let i = 0; i < st.c_a.length; i++) for (const c of columns()) assert.ok(Math.hypot(c.x - st.c_xy[i * 2], c.y - st.c_xy[i * 2 + 1]) > 2);
  assert.equal(st.f_xy.length, B.f_k.length * 2); assert.equal(st.f_a.length, B.f_k.length); assert.equal(st.c_xy.length, st.c_a.length * 2);
});
test('one can walk over every bridge, and through the courtyard building from the park to the other side', () => {
  const lines = ROUTES.map((r) => (r.dead ? r.line.slice(0, -1) : r.line)); for (const R of lines) { const o = walk(R), top = Math.max(...o.map((q) => q[2] - gz(q[0], q[1]))); assert.ok(top > 4, `${top.toFixed(1)} m above the ground at ${R[0]}`); for (let i = 1; i < o.length; i++) assert.ok(Math.abs(o[i][2] - o[i - 1][2]) < 0.75, `jump at ${o[i]}`); }
  const o = walk(lines[0]); assert.ok(o.some((q) => Math.abs(q[2] - HOUSE.yard) < 0.1 && yard(q[0], q[1]))); assert.ok(Math.abs(o.at(-1)[2] - gz(...lines[0].at(-1))) < 0.05); for (const R of lines) walk([...R].reverse());
});
test('nobody falls off a deck, and those below walk on under it', () => {
  const p = PARTS[2], [x, y] = out(p, 15, 0), z = at(p, 15), side = out(p, 15, p.w / 2 + 0.6); assert.ok(shut(...side, z, gz(...side), yard)); const g = gz(x, y); assert.equal(floor(x, y, g, g, yard), g); assert.ok(!shut(x, y, g, g, yard)); assert.ok(inside(x, y, z, yard) && !inside(x, y, g, yard));
  for (const c of columns()) assert.ok(shut(c.x, c.y, gz(c.x, c.y), gz(c.x, c.y), yard)); assert.equal(floor(900, 900, 3, 7, yard), 7);
});
test('the shapes are sound, stand on the ground and are not heavy', () => {
  const { k, near, veil } = build(gz, [[232.2, 662], [261.9, 662], [261.9, 710], [232.2, 710]]), n = sound(k) + sound(near) + sound(veil); assert.ok(n < 60000, `${n} vertices`); let top = -1e9; for (let i = 2; i < k.p.length; i += 3) top = Math.max(top, k.p[i]); assert.ok(top < 106);
  for (const c of columns()) assert.ok(c.z1 - gz(c.x, c.y) > 2.2, `column at ${c.x} ${c.y}`); assert.ok(RAIL >= 1); assert.equal(DOORS.length, 1); for (const s of [VS, FS(true), FS(false), DEPTH]) assert.ok(!/undefined|NaN/.test(s));
});
test('people on foot get ways over the bridges', () => {
  const W = new Walks(load('walks'), d.meta), n = W.ways.length, was = W.ways.reduce((a, w) => a + (w.busy ? w.len : 0), 0); W.high(ROUTES, strip); const up = W.ways.slice(n).filter((w) => w.high); assert.equal(up.length, ROUTES.length);
  for (const w of up) { assert.ok(w.len > 20 && W.nodes[w.a].ways.includes(w) && W.nodes[w.b].ways.includes(w)); assert.ok(W.nodes[w.a].ways.length > 1, `nobody gets to the bridge at ${w.P[0]}`); let z = gz(...w.P[0]); for (let s = 0; s <= w.len; s += 0.3) { const q = w.at(s), h = top(q.x, q.y, yard) ?? gz(q.x, q.y); assert.ok(Math.abs(h - z) < 0.8, `jump of ${(h - z).toFixed(1)} m at ${q.x.toFixed(1)} ${q.y.toFixed(1)}`); z = h; } }
  for (const w of W.ways) { if (!W.nodes[w.a].ways.includes(w)) continue; assert.ok(w.off.length === w.n * 2 && w.P.flat().every(Number.isFinite) && w.len > 0); assert.equal(W.nodes[w.a].i, w.a); } const is = W.ways.reduce((a, w) => a + (w.busy ? w.len : 0), 0); assert.ok(is > was * 0.98 && is < was * 1.01, `${was} -> ${is}`);
  for (const w of W.ways) if (w.busy && !w.high && (w.k === 2 || w.k === 4)) { const q = w.at(w.len / 2); assert.ok(!strip(q.x, q.y) || w.len < 1.5, `someone would walk through the air under ${q.x.toFixed(0)} ${q.y.toFixed(0)}`); }
});
test('raising the two low roofs touches nothing else', () => { const b = { b_osm: [5, 1342982808, 1342982807], b_top: [10, 20, 30] }; raise(b); assert.deepEqual(b.b_top, [10, 593, 593]); });
test('the bridge over Vekua street by the third microdistrict stands on thick round columns in pairs, each pair under one heavy beam', () => {
  const C = columns().filter((c) => c.stout), P = PARTS.filter((p) => p.bent); assert.equal(C.length, 4); for (const p of P) assert.equal(p.bent.girders.length, 2); for (const c of C) assert.ok(c.r > 0.5 && c.r < 0.6 && c.z1 - gz(c.x, c.y) > 2.5);
  const { k } = build(gz, [[232.2, 662], [261.9, 662], [261.9, 710], [232.2, 710]]);
  for (const c of C) { const R = [0, 0], g = gz(c.x, c.y); let n = 0; for (let i = 0; i < k.p.length / 3; i++) { const q = Math.hypot(k.p[i * 3] - c.x, k.p[i * 3 + 1] - c.y), z = k.p[i * 3 + 2] - g; if (q > c.r * 1.3 || k.p[i * 3 + 2] > c.z1 - 0.3) continue; n++; if (z > -0.05 && z < 0.12) R[0] = Math.max(R[0], q); if (z > 1.2) R[1] = Math.max(R[1], q); assert.equal(k.u[i * 2 + 1], 0, 'a column has no light of its own'); assert.ok(k.u[i * 2] > 0.5); } assert.ok(n > 100 && R[0] > R[1] * 1.12 && R[0] < R[1] * 1.3, `foot ${R[0]}, shaft ${R[1]}`); }
});
