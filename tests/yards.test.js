// Yards inside the microdistricts: rows of garages that fall into single ones, and the trees that the canopy map lacks
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js'; import { buildBuildings, FACE, KIND } from '../src/world/buildings.js'; import { between, doorSide, drives, LOW, packed, roofs } from '../src/world/garages.js'; import { isIron } from '../src/world/buildings.js'; import { PIECE } from '../src/world/iron.js'; import { placeShops } from '../src/shops/place.js'; import { ROOFTOPS } from '../src/world/rooftops.js';
import { LOOKS } from '../src/world/looks.js';
import { rounded } from '../src/world/rounds.js';
const d = await board(), M = buildBuildings(d, json('blocks')), area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
test('a row of garages is covered by the roofs of single garages, without a gap', () => {
  const G = M.list.filter((b) => b.kind === KIND.garage && !b.model); assert.ok(G.length > 500); let n = 0;
  for (const b of G) { const L = roofs(b, b.rings[0], b.zt); n += L.length; const sum = L.reduce((s, q) => s + area(q.ring), 0); assert.ok(Math.abs(sum - b.area) < 2 + b.area * 0.02, `${b.osm}: ${sum} of ${b.area}`); for (const q of L) { assert.ok(q.ring.every((p) => p[2] > b.zt && p[2] < b.zt + 1.6), `${b.osm}: a roof at ${q.ring.map((p) => p[2] - b.zt)}`); assert.ok(Math.abs(Math.hypot(...q.n) - 1) < 1e-6 && q.n[2] > 0.95); } }
  assert.ok(n > 5000 && n < 9000, `${n} garages`);
});
const IRON = M.list.filter((b) => isIron(b)), WAYS = drives(d.bin);
test('metal garages stand on the ground before their own doors, under one roof without a gap', () => {
  assert.ok(IRON.length > 540, `${IRON.length}`); let doors = 0;
  for (const b of IRON) { const L = roofs(b, b.rings[0], b.zt, d.ground, doorSide(b, b.rings[0], WAYS)), sum = L.reduce((s, q) => s + area(q.ring), 0); assert.ok(Math.abs(sum - b.area) < 2 + b.area * 0.02, `${b.osm}: ${sum} of ${b.area}`);
    for (const q of L) { if (q.door) doors++; assert.ok(Math.abs(Math.hypot(...q.n) - 1) < 1e-6 && q.n[2] > 0.95); const lo = Math.min(...q.ring.map((p) => p[2])) - q.g; assert.ok(lo > LOW - 0.15, `${b.osm}: ${lo} m high`); for (const p of q.ring) assert.ok(p[2] > d.ground(p[0], p[1]) + 0.2, `${b.osm}: a roof in the ground`); const t = q.ring.map((p) => q.n[0] * p[0] + q.n[1] * p[1] + q.n[2] * p[2]); assert.ok(Math.max(...t) - Math.min(...t) < 1e-6, 'a bent roof'); } }
  assert.ok(doors > 5000, `${doors} doors`);
});
test('the pieces of metal garages face outwards, keep near their row and are of every kind', () => {
  const kinds = {}, by = new Map(IRON.map((b) => [b.id, b])), P = (v) => [M.P[v * 3], M.P[v * 3 + 1], M.P[v * 3 + 2]]; let n = 0;
  for (let i = 0; i < M.IX.length; i += 3) { const v = M.IX[i]; if (M.CC[v * 4 + 2] !== FACE.iron) continue; const [a, c, e] = [P(v), P(M.IX[i + 1]), P(M.IX[i + 2])], u = c.map((q, k) => q - a[k]), w = e.map((q, k) => q - a[k]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], b = by.get(M.CC[v * 4 + 3]); assert.ok(b, 'a piece of no garage'); n++; kinds[M.CC[v * 4] % 8] = 1 + (kinds[M.CC[v * 4] % 8] || 0);
    const l = Math.hypot(...N); if (l > 0.02) assert.ok((N[0] * M.NR[v * 4] + N[1] * M.NR[v * 4 + 1] + N[2] * M.NR[v * 4 + 2]) / 127 / l > (M.CC[v * 4] % 8 === PIECE.under ? 0.3 : 0.8), `${b.osm}: a piece of kind ${M.CC[v * 4] % 8} turned round`); assert.ok(a[0] > b.bb[0] - 0.7 && a[0] < b.bb[2] + 0.7 && a[1] > b.bb[1] - 0.7 && a[1] < b.bb[3] + 0.7, `${b.osm}: a piece in the road`); assert.ok(M.CC[v * 4 + 1] >= 1 && M.CC[v * 4 + 1] <= 32768); }
  for (const k of Object.values(PIECE)) if (k >= 0) assert.ok(kinds[k] > 500, `kind ${k}: ${kinds[k]}`); assert.ok(n < 420000, `${n} triangles`);
});
test('no metal front stands behind a shop, and what photographs show is left alone', () => {
  for (const f of placeShops(json('places').p, M, d.ground)) assert.ok(!isIron(f.b), `${f.b.osm}: add it to TRADING in src/world/iron.js`); for (const b of IRON) assert.ok(!b.model);
});
test('only garages, repaired roofs of blocks the heads of round balconies and the small windows over the stairs of a castle carry a colour of their own', () => {
  assert.equal(packed('#000000'), 1); assert.equal(packed('#ffffff'), 32768); const kinds = new Set(M.list.filter((b) => b.kind === KIND.garage || rounded(b.osm)?.arcs.length || LOOKS[b.osm]?.s === 'castle' || ROOFTOPS.get(b.osm)?.patches.length).map((b) => b.id)); let own = 0;
  for (let v = 0; v < M.CC.length / 4; v++) { const f = M.CC[v * 4 + 2]; if ((f === FACE.roof || f === FACE.pitch) && M.UV[v * 4 + 2] > 0.5) { own++; assert.ok(kinds.has(M.CC[v * 4 + 3])); } } assert.ok(own > 20000, `${own}`);
});
test('a strip of a ring keeps to its lines', () => { const r = between([[0, 0], [10, 0], [10, 4], [0, 4]], 0, 3, 6); assert.equal(area(r), 12); assert.ok(r.every((p) => p[0] >= 3 && p[0] <= 6)); assert.equal(between([[0, 0], [1, 0], [1, 1]], 0, 5, 6).length, 0); });
const RECTS = json('sport').rects, pitch = (x, y) => RECTS.some((r) => { const a = r[4] * Math.PI / 180, u = (x - r[2]) * Math.cos(a) + (y - r[3]) * Math.sin(a), v = (y - r[3]) * Math.cos(a) - (x - r[2]) * Math.sin(a); return Math.abs(u) < r[5] / 2 && Math.abs(v) < r[6] / 2; });
test('the trees added to the yards stand in no house and on no sports pitch', async () => {
  const st = await streets(d), B = st.bin, n = B.v_k.length; assert.equal(B.v_h.length, n); assert.equal(st.v_xy.length, n * 2); const { gunzipSync } = await import('node:zlib'), { readFileSync } = await import('node:fs'), { unpack } = await import('../src/data.js'), raw = gunzipSync(readFileSync(new URL('../public/data/yards.bin.gz', import.meta.url))), Y = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), { x0, y0 } = d.meta;
  assert.ok(Y.v_k.length > 500); for (let i = 0; i < Y.v_k.length; i++) { const x = Y.v_xy[i * 2] / 16 + x0, y = Y.v_xy[i * 2 + 1] / 16 + y0; assert.equal(M.grid.at(x, y), null, `a tree in a house at ${x}, ${y}`); assert.ok(!pitch(x, y), `a tree on a pitch at ${x}, ${y}`); assert.ok(Y.v_h[i] >= 15 && Y.v_h[i] < 200 && Y.v_r[i] > 4); }
});
