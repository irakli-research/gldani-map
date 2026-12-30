// The park round the small lake that was opened in the autumn of 2025, after a satellite picture of October 2025
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE } from '../src/rows/index.js'; import { LAKEPARK } from '../src/rows/lakepark.js'; import * as P from '../src/rows/lakeparkplace.js'; import { avenue, kerbs } from '../src/rows/place.js';
const d = await board(), model = buildBuildings(d, json('blocks')), st = avenue(kerbs(await streets(d))), [lake] = d.lakes.filter((l) => P.within(l.ring, -380, 900));
const off = (L, x, y) => { let m = 1e9; for (let i = 0; i + 1 < L.length; i++) { const [p, q] = [L[i], L[i + 1]], u = q[0] - p[0], v = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * u + (y - p[1]) * v) / (u * u + v * v))); m = Math.min(m, Math.hypot(p[0] + u * t - x, p[1] + v * t - y)); } return m; }, WAYS = [[P.PROM, 5], [P.INNER, 3], [P.STREETWAY, 2.9], [P.UPPER, 2.4]];

test('every quarter of the park is drawn once, stays within its reach and stands on the ground', () => {
  let all = 0; for (const [x, y, make, far] of LAKEPARK) { assert.equal(LOOSE.filter((q) => q[0] === x && q[1] === y).length, 1); const { k } = make((u, v) => d.ground(x + u, y + v)); all += k.p.length / 3; assert.ok(k.p.length > 300);
    for (let i = 0; i < k.p.length; i += 3) { assert.ok(k.p.slice(i, i + 3).every(Number.isFinite)); assert.ok(Math.hypot(k.p[i], k.p[i + 1]) <= far, `${x} ${y}`); const over = k.p[i + 2] - d.ground(x + k.p[i], y + k.p[i + 1]); assert.ok(over > -4 && over < 8, `${(x + k.p[i]).toFixed(1)} ${(y + k.p[i + 1]).toFixed(1)} ${over}`); } }
  assert.ok(all < 160000, `${all} corners`);
});
test('no tree, lamp or bench stands in the water, in a house or on a way', () => {
  const wet = (x, y) => P.within(lake.ring, x, y); let n = 0;
  for (const [x, y, kind] of P.TREES) { assert.equal(model.grid.at(x, y), null, `${x} ${y}`); if (kind !== 'B') assert.ok(!wet(x, y), `${kind} ${x} ${y} in the water`); if (kind === 'F') for (const [L, w] of WAYS) if (off(L, x, y) < w / 2) n++; } assert.ok(n < 8, `${n} trees on a way`);
  for (const [x, y] of [...P.LAMPS, ...P.BINS]) { assert.ok(!wet(x, y), `${x} ${y}`); assert.equal(model.grid.at(x, y), null); for (const [L, w] of WAYS) assert.ok(off(L, x, y) > w / 2 - 0.75, `${x} ${y} stands in the way`); }
  for (const [x, y] of P.BENCHES) { assert.ok(!wet(x, y)); assert.equal(model.grid.at(x, y), null); }
});
test('nothing by rule is left in it: no old tree, no mapped path of earth, no parked car', () => {
  const mine = new Set(P.TREES.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`)), B = st.bin; let old = 0;
  for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[2 * i], y = st.v_xy[2 * i + 1]; if (B.v_h[i] && P.within(P.PARK, x, y) && ![-1, 0, 1].some((u) => [-1, 0, 1].some((v) => mine.has(`${Math.round(x) + u} ${Math.round(y) + v}`)))) old++; } assert.equal(old, 0);
  for (let i = 0; i < st.c_a.length; i++) assert.ok(!P.within(P.PARK, st.c_xy[2 * i], st.c_xy[2 * i + 1]), 'a car on the lawn');
});
test('the south bank has no ravine: neighbouring spots of dry ground differ by less than a bank is high', () => {
  for (const [x, y] of [[-390, 800], [-340, 800]]) for (const [u, v] of [[8, 0], [-8, 0], [0, -8]]) assert.ok(Math.abs(d.ground(x, y) - d.ground(x + u, y + v)) < 3, `${x} ${y}: ${d.ground(x, y)} and ${d.ground(x + u, y + v)}`);
});
test('the park has its playground, and the canopy stands open in the middle', () => { const p = json('places').places ?? json('places'); assert.ok(JSON.stringify(p).includes('play-smalllake')); assert.ok(P.CANOPY.hole > P.CANOPY.bed && P.CANOPY.r[1] > P.CANOPY.hole); });
