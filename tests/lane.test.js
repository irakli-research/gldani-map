// ფოშის ჩიხი after its photograph: the way in stays free, the things stand on their own ground, the old guesses are gone.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js';
import { BOARDS, BOARDS2, CARS, GATE, HALF, HEAP, NET, PLANTS, POLE, SHEETS, TRACK, YUCCA, mine, strip, tidy } from '../src/lane/place.js';
import { GROUPS, STRETCHES, form, grove, turf } from '../src/lane/form.js';
import { SHED_TOP } from '../src/lane/shed.js'; import { PLACE } from '../src/world/sign.js';
const off = (x, y) => { let m = 1e9; for (let s = 0; s <= TRACK.length; s += 0.25) { const { p } = TRACK.at(s); m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); } return m; }, fine = (k) => k.p.every(Number.isFinite) && k.n.every(Number.isFinite) && k.i.every((i) => i < k.v) && k.i.length % 3 === 0;
test('a car can drive in between the fences, trees and posts', () => {
  for (const [C, d] of [[BOARDS, HALF], [SHEETS, HALF], [BOARDS2, HALF], [NET, HALF]]) for (let s = 0; s <= C.length; s += 0.5) assert.ok(off(...C.at(s).p) > d, `fence at ${C.at(s).p}`);
  for (const [x, y, , kind] of PLANTS) assert.ok(off(x, y) > (kind === 'cane' ? 1.2 : HALF), `plant at ${x}, ${y}`); for (const p of [POLE, YUCCA, ...GATE, [PLACE.x, PLACE.y]]) assert.ok(off(...p) > HALF); assert.ok(Math.hypot(HEAP[0] - CARS[0][1], HEAP[1] - CARS[0][2]) > 3);
});
test('everything there is whole and light enough, in every quality', () => {
  const g = (x, y) => 0.4 - 0.05 * (x - 830) + 0.02 * (y - 760), r = form(g); assert.ok(fine(r.solid) && fine(r.flat)); assert.ok(r.solid.i.length / 3 < 12000); let near = 0, weak = 0, far = 0; for (let i = 0; i < GROUPS.length; i++) { const [a, b, c] = [grove(i, g, 1), grove(i, g, 0.45), grove(i, g, 1, true)]; assert.ok(fine(a) && fine(c)); near += a.i.length; weak += b.i.length; far += c.i.length; } assert.ok(weak < near * 0.65 && far < near / 4, `${near / 3} ${weak / 3} ${far / 3}`); assert.ok(near / 3 < 520000);
  for (let i = 0; i < STRETCHES; i++) { const t = turf(i, g, 0.35); assert.ok(fine(t.grass) && fine(t.stones)); } const s = strip(); assert.equal(s.P.length / 2, s.T.length / 3); assert.equal(PLANTS.filter((p) => GROUPS.some(([a, b]) => p[0] >= a && p[0] < b)).length, PLANTS.length);
});
test('shrubs that were guessed there before are taken away and nothing else', async () => {
  const st = await streets(await board()), n = st.bin.v_k.length, h = Float32Array.from(st.bin.v_h); tidy(st); assert.equal(st.bin.v_k.length, n + 3); assert.equal(st.v_xy.length, (n + 3) * 2); for (let i = 0; i < n; i++) assert.equal(st.bin.v_h[i], mine(st.v_xy[i * 2], st.v_xy[i * 2 + 1]) ? 0 : h[i]);
  assert.ok(SHED_TOP(-1, 2.5) > 3.3 && SHED_TOP(-1, 0.5) === 0);
});
