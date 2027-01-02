// The new squares between the blocks: what stands in them, their ground, trees, lamps, and the buildings that were torn down for one of them.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE } from '../src/rows/index.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { FURNITURE } from '../src/world/models.js';
import * as BITS from '../src/rows/squarebits.js'; import { PLACES } from '../src/rows/squares.js'; import { BARE, CLEAR, LAMPS, OWNPLAY, SQUARES, SURFACES, TREES, YOUNG } from '../src/rows/squareplace.js';
import { LAMPS as LAKE } from '../src/rows/lakeparkplace.js';
const d = await board(), list = buildBuildings(d, json('blocks')).list, st = avenue(kerbs(await streets(d))), hit = ([x0, y0, x1, y1], x, y) => x > x0 && x < x1 && y > y0 && y < y1, name = (i) => SQUARES[i][0];
test('everything in the squares stands on the ground and within the reach it is drawn with', () => {
  assert.equal(PLACES.length, SQUARES.length); let all = 0;
  PLACES.forEach(([x, y, make, far], n) => {
    const at = d.ground(x, y), { k } = make((u, v) => d.ground(x + u, y + v)); all += k.v; assert.ok(LOOSE.some((q) => q[0] === x && q[1] === y && q[5] === far), name(n)); assert.ok(k.p.every(Number.isFinite), name(n));
    for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far, `${name(n)} ${Math.hypot(u, v, h - at)}`); assert.ok(over > -2.4 && over < 5.6, `${name(n)} ${(x + u).toFixed(1)} ${(y + v).toFixed(1)} ${over.toFixed(2)}`); }
  }); assert.ok(all > 40000 && all < 190000, `${all}`);
});
test('the things are known pieces and none stands in a house or on a street', () => {
  const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
  for (const [n, , , , things] of SQUARES) for (const [piece, x, y] of things) { assert.equal(typeof BITS[piece], 'function', piece); assert.ok(!list.some((b) => inside(b.rings[0], x, y)), `${n} ${piece} ${x} ${y}`); }
});
test('no crown of the map stands on their grounds, no car either; young trees have stakes', () => {
  const B = st.bin, own = new Set(TREES.map(([x, y]) => `${Math.round(x)} ${Math.round(y)}`)), bad = []; let n = 0;
  for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (!B.v_h[i] || !BARE.some((b) => hit(b, x, y))) continue; own.has(`${Math.round(x)} ${Math.round(y)}`) ? n++ : bad.push(`${x} ${y}`); } assert.ok(bad.length < 6, bad.join(', ')); assert.ok(n > 60, `${n}`);
  for (let i = 0; i < st.c_a.length; i++) assert.ok(!CLEAR.some((b) => hit(b, st.c_xy[i * 2], st.c_xy[i * 2 + 1])), `${st.c_xy[i * 2]} ${st.c_xy[i * 2 + 1]}`); assert.ok(YOUNG.length > 60 && YOUNG.every((t) => t[3] < 4.2));
});
test('the grounds are closed shapes in the district; the lamps are of the low kind and point somewhere', () => {
  for (const [c, P] of SURFACES) { assert.match(c, /^(#[0-9a-f]{6}|slabs|lawn|concrete)$/); assert.ok(P.length > 2 && P.every((q) => q.length === 2 && q.every(Number.isFinite) && Math.abs(q[0]) < 1000 && q[1] > -1760 && q[1] < 2130), c); }
  const lamp = st.furn.indexOf('lamp'), F = []; for (let i = 0; i < st.bin.f_k.length; i++) if (st.bin.f_k[i] === lamp && st.bin.f_h[i] === 42) F.push(i); assert.equal(F.length, LAMPS.length + LAKE.length); assert.ok(LAMPS.every((l) => Math.abs(l[2]) <= Math.PI && l[3] === 42)); assert.ok(FURNITURE.lamp42().p.length > 100);
});
test('the plain slide and swing of the map give way, and what was torn down is under the ground', () => {
  for (const p of d.poi) if (p[0] === 'playground' && !hit([-322, 118, -304, 140], p[1], p[2])) assert.ok(OWNPLAY.some((b) => hit(b, p[1], p[2])), `${p[1]} ${p[2]}`);
  assert.equal(list.filter((b) => b.area < 1).length, 34); // the second half of a house and parts of a café and of a corner row on Kerchi street, twenty that no satellite picture shows any more, four here, a house in the west that is gone since 2024, one by the grove at the start of Khizanishvili street, three free lots, the second halves of a shed and of a wing (midhouses.test.js); nothing else has gone
  for (const osm of [1343882036, 1342982672, 1038892996]) { const b = list.find((q) => q.osm === osm), xs = b.rings[0].map((p) => p[0]); assert.ok(Math.max(...xs) - Math.min(...xs) < 0.4); assert.ok(b.top < d.ground(b.cx, b.cy) - 1, `${osm} ${b.top}`); }
});
