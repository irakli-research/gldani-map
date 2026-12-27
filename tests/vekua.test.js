import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { VEKUA, VEKUA_LAMPS } from '../src/vekua/index.js';
import { COLLEGE, MARKET, PATCH, POOL, college, covered, market, pool, terrace } from '../src/vekua/ground.js'; import { LINES, POSTS, SURFACES, clear } from '../src/vekua/place.js';

const d = await board(), before = await streets(d), was = { cars: before.c_a.length, trees: before.bin.v_k.length }, st = clear(before), model = buildBuildings(d, json('blocks')), AX = { market, college, pool }, Z = { market: MARKET.z, college: COLLEGE.z, pool: POOL.z };
const own = Object.fromEntries(Object.keys(VEKUA).map((f) => [f, model.list.find((q) => q.model?.form === f)]));
/** Whether something stands inside one of the three; cars may stick their noses under the roof edge before the shops, the outline of the college in the map data is wider than its roof */
const within = (x, y) => { const b = model.grid.at(x, y); if (b === own.market) return market.to(x, y)[1] > 2.6; if (b === own.college) { const [u, v] = college.to(x, y); return Math.abs(u) < COLLEGE.hx && Math.abs(v) < COLLEGE.hy; } return b === own.pool; };

test('shopping centre, college and swimming pool are whole shapes on their footprints', () => {
  for (const f of Object.keys(VEKUA)) {
    const { to, from } = AX[f], b = own[f], g = (u, v) => { const [x, y] = from(u, v); return d.ground(x, y) - Z[f]; }, { k } = VEKUA[f].make(g); assert.ok(b, f);
    for (const a of [k.p, k.n, k.u]) assert.ok(a.every(Number.isFinite), f); assert.ok(k.v > 1000 && k.v < 65536 && k.i.length % 3 === 0 && k.i.every((i) => i < k.v), f);
    const R = b.rings[0].map(([x, y]) => to(x, y)), U = R.map((p) => p[0]), V = R.map((p) => p[1]), [x, y] = [(Math.min(...U) + Math.max(...U)) / 2, (Math.min(...V) + Math.max(...V)) / 2]; assert.ok(VEKUA[f].top(x, y) > 5, `${f} has a roof over its middle`); for (let a = -80; a < 100; a += 7) for (let c = -60; c < 80; c += 7) assert.ok(Number.isFinite(VEKUA[f].top(a, c)));
    for (const l of VEKUA_LAMPS[f] ?? []) assert.ok(l.length === 6 && l.every(Number.isFinite));
  }
});
test('the fine ground takes the place of whole coarse cells and meets the rest at its rim', () => {
  const F = d.fine, { D, meta: { x0, y0 } } = d; assert.equal(F.z.length, F.nx * F.ny); assert.ok(F.z.every(Number.isFinite)); for (const [a, o] of [[PATCH.x0, x0], [PATCH.x1, x0], [PATCH.y0, y0], [PATCH.y1, y0]]) assert.ok(Math.abs((a - o) / D - Math.round((a - o) / D)) < 1e-6);
  let n = 0; for (let j = 0; j < 400; j++) for (let i = 0; i < 400; i++) if (covered(d, i, j)) n++; assert.equal(n, ((PATCH.x1 - PATCH.x0) / D) * ((PATCH.y1 - PATCH.y0) / D));
  for (let t = 0; t <= 1; t += 0.01) for (const [x, y] of [[PATCH.x0, PATCH.y0 + t * (PATCH.y1 - PATCH.y0)], [PATCH.x1, PATCH.y0 + t * (PATCH.y1 - PATCH.y0)], [PATCH.x0 + t * (PATCH.x1 - PATCH.x0), PATCH.y0], [PATCH.x0 + t * (PATCH.x1 - PATCH.x0), PATCH.y1]]) { const e = 0.02, inn = d.ground(Math.min(Math.max(x, PATCH.x0 + e), PATCH.x1 - e), Math.min(Math.max(y, PATCH.y0 + e), PATCH.y1 - e)), out = d.ground(x + (x === PATCH.x1 ? e : x === PATCH.x0 ? -e : 0), y + (y === PATCH.y1 ? e : y === PATCH.y0 ? -e : 0)); assert.ok(Math.abs(inn - out) < 0.05, `${x} ${y}: ${inn} ${out}`); }
});
test('level car park before the shops, level terrace under the college', () => {
  for (let u = 4; u < 78; u += 4) for (let v = -26; v < 0; v += 3) { const [x, y] = market.from(u, v); assert.ok(Math.abs(d.ground(x, y) - (MARKET.z - 0.06 + 0.018 * v)) < 0.08, `${u} ${v} ${d.ground(x, y)}`); }
  for (let u = -26; u < 27; u += 3) for (let v = -20; v < 20; v += 3) { const [x, y] = college.from(u, v); if (terrace(x, y) < -1.8) assert.ok(Math.abs(d.ground(x, y) - COLLEGE.z + 0.05) < 0.05, `${u} ${v}`); }
});
test('cars stand clear of walls, lamps and one another', () => {
  const C = Array.from(st.c_a, (a, i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1], a]).filter(([x, y]) => x > 45 && x < 260 && y > 40 && y < 215), at = ([x, y, a]) => [-1.6, 0, 1.6].map((t) => [x + Math.cos(a) * t, y + Math.sin(a) * t]); assert.ok(C.length > 90 && st.c_a.length > was.cars - 40);
  for (const c of C) for (const [x, y] of at(c)) { assert.ok(!within(x, y), `car in a building ${x} ${y}`); for (const p of POSTS) assert.ok(Math.hypot(p[0] - x, p[1] - y) > p[2] + 0.7, `car at a post ${x} ${y}`); }
  C.forEach((c, i) => C.slice(0, i).forEach((q) => assert.ok(at(c).every((a) => at(q).every((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.3)), `${c} ${q}`)));
});
test('trees and street furniture keep out of the three buildings, the lists stay whole', () => {
  const B = st.bin, n = B.v_k.length; assert.ok(n > was.trees); assert.equal(st.v_xy.length, n * 2); for (const a of [B.v_h, B.v_r]) assert.equal(a.length, n); assert.equal(st.f_xy.length, B.f_k.length * 2); for (const a of [st.f_a, B.f_h]) assert.equal(a.length, B.f_k.length);
  for (let i = 0; i < n; i++) if (B.v_h[i]) assert.ok(!within(st.v_xy[i * 2], st.v_xy[i * 2 + 1]), `tree ${i}`); for (let i = 0; i < B.f_k.length; i++) assert.ok(!within(st.f_xy[i * 2], st.f_xy[i * 2 + 1]), `post ${i}`);
  for (const [, R] of SURFACES) assert.ok(R.length > 2 && R.flat().every(Number.isFinite)); for (const P of LINES) assert.ok(P.length === 2 && P.flat().every(Number.isFinite));
});
test('signs carry no phone numbers, and each place has one mark', () => {
  assert.ok(!/\d{2}[ -]?\d{2}[ -]?\d{2}/.test([...readFileSync(new URL('../src/vekua/sheet.js', import.meta.url), 'utf8').matchAll(/'([^']*)'/g)].map((m) => m[1]).filter((t) => !/^(#|M\d)/.test(t)).join('|')));
  const P = json('places').p.filter((q) => { const [u, v] = pool.to(q.x, q.y); return u > -2 && u < POOL.W + 2 && v > -14 && v < POOL.D; }); assert.equal(P.length, 1); assert.equal(json('places').p.filter((q) => /crazy hall/i.test(`${q.ka} ${q.en}`)).length, 1);
});
