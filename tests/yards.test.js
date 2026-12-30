// Yards inside the microdistricts: rows of garages that fall into single ones, and the trees that the canopy map lacks
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js'; import { buildBuildings, FACE, KIND } from '../src/world/buildings.js'; import { between, packed, roofs } from '../src/world/garages.js'; import { ROOFTOPS } from '../src/world/rooftops.js';
const d = await board(), M = buildBuildings(d, json('blocks')), area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
test('a row of garages is covered by the roofs of single garages, without a gap', () => {
  const G = M.list.filter((b) => b.kind === KIND.garage && !b.model); assert.ok(G.length > 500); let n = 0;
  for (const b of G) { const L = roofs(b, b.rings[0], b.zt); n += L.length; const sum = L.reduce((s, q) => s + area(q.ring), 0); assert.ok(Math.abs(sum - b.area) < 2 + b.area * 0.02, `${b.osm}: ${sum} of ${b.area}`); for (const q of L) { assert.ok(q.ring.every((p) => p[2] > b.zt && p[2] < b.zt + 1.6), `${b.osm}: a roof at ${q.ring.map((p) => p[2] - b.zt)}`); assert.ok(Math.abs(Math.hypot(...q.n) - 1) < 1e-6 && q.n[2] > 0.95); } }
  assert.ok(n > 5000 && n < 9000, `${n} garages`);
});
test('only garages and repaired roofs of blocks carry a colour of their own', () => {
  assert.equal(packed('#000000'), 1); assert.equal(packed('#ffffff'), 32768); const kinds = new Set(M.list.filter((b) => b.kind === KIND.garage || ROOFTOPS.get(b.osm)?.patches.length).map((b) => b.id)); let own = 0;
  for (let v = 0; v < M.CC.length / 4; v++) { const f = M.CC[v * 4 + 2]; if ((f === FACE.roof || f === FACE.pitch) && M.UV[v * 4 + 2] > 0.5) { own++; assert.ok(kinds.has(M.CC[v * 4 + 3])); } } assert.ok(own > 20000, `${own}`);
});
test('a strip of a ring keeps to its lines', () => { const r = between([[0, 0], [10, 0], [10, 4], [0, 4]], 0, 3, 6); assert.equal(area(r), 12); assert.ok(r.every((p) => p[0] >= 3 && p[0] <= 6)); assert.equal(between([[0, 0], [1, 0], [1, 1]], 0, 5, 6).length, 0); });
const RECTS = json('sport').rects, pitch = (x, y) => RECTS.some((r) => { const a = r[4] * Math.PI / 180, u = (x - r[2]) * Math.cos(a) + (y - r[3]) * Math.sin(a), v = (y - r[3]) * Math.cos(a) - (x - r[2]) * Math.sin(a); return Math.abs(u) < r[5] / 2 && Math.abs(v) < r[6] / 2; });
test('the trees added to the yards stand in no house and on no sports pitch', async () => {
  const st = await streets(d), B = st.bin, n = B.v_k.length; assert.equal(B.v_h.length, n); assert.equal(st.v_xy.length, n * 2); const { gunzipSync } = await import('node:zlib'), { readFileSync } = await import('node:fs'), { unpack } = await import('../src/data.js'), raw = gunzipSync(readFileSync(new URL('../public/data/yards.bin.gz', import.meta.url))), Y = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), { x0, y0 } = d.meta;
  assert.ok(Y.v_k.length > 500); for (let i = 0; i < Y.v_k.length; i++) { const x = Y.v_xy[i * 2] / 16 + x0, y = Y.v_xy[i * 2 + 1] / 16 + y0; assert.equal(M.grid.at(x, y), null, `a tree in a house at ${x}, ${y}`); assert.ok(!pitch(x, y), `a tree on a pitch at ${x}, ${y}`); assert.ok(Y.v_h[i] >= 15 && Y.v_h[i] < 200 && Y.v_r[i] > 4); }
});
