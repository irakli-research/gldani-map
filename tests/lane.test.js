// ფოშის ჩიხი after its photograph: the way in stays free, the things stand on their own ground, the old guesses are gone.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js';
import { ADDED, BOARDS, BOX, COBBLES, END, GATE, HALF, LAWN, MOUND, NET, PANEL, PICKETS, PLANTS, POLE, POURED, TRACK, TROUGH, TRUNK, YUCCA, field, flare, litter, mine, rise, strip, tidy } from '../src/lane/place.js';
import { GROUPS, STRETCHES, form, grove, turf } from '../src/lane/form.js';
import { SHED_TOP } from '../src/lane/shed.js'; import { PLACE } from '../src/world/sign.js';
const off = (x, y) => { let m = 1e9; for (let s = 0; s <= TRACK.length; s += 0.25) { const { p } = TRACK.at(s); m = Math.min(m, Math.hypot(p[0] - x, p[1] - y)); } return m; }, fine = (k) => k.p.every(Number.isFinite) && k.n.every(Number.isFinite) && k.i.every((i) => i < k.v) && k.i.length % 3 === 0;
test('a car can drive in between the fences, trees and posts', () => {
  for (const [C, d] of [[BOARDS, HALF], [PICKETS, HALF], [NET, HALF]]) for (let s = 0; s <= C.length; s += 0.5) assert.ok(off(...C.at(s).p) > d, `fence at ${C.at(s).p}`);
  for (const [x, y, , kind] of PLANTS) assert.ok(off(x, y) > (kind === 'cane' ? 1.2 : HALF), `plant at ${x}, ${y}`); for (const p of [POLE, YUCCA, [BOX.x, BOX.y], ...MOUND, ...PANEL, TROUGH, ...GATE, [PLACE.x, PLACE.y]]) assert.ok(off(...p) > HALF);
});
test('the far end is as the film shows it: pickets from the switch box on, stones at their foot, room to turn, a gate across', async () => {
  const d = await board(), e = TRACK.at(TRACK.length).p, [a, b] = END; assert.ok(Math.hypot(PICKETS.L[0][0] - PANEL[1][0], PICKETS.L[0][1] - PANEL[1][1]) < 0.5); assert.ok(Math.hypot(BOARDS.L.at(-1)[0] - BOX.x, BOARDS.L.at(-1)[1] - BOX.y) < 0.6); assert.ok(a[1] > e[1] && b[1] < e[1] && Math.abs((a[0] + b[0]) / 2 - e[0]) < 0.6, 'the track ends at the gate'); assert.ok(TRUNK[0][1] < b[1]);
  for (const [s, o, , r] of COBBLES) assert.ok(s < PICKETS.length && o + r < 1); const s = (POURED[0] + POURED[1]) / 2 + 1; assert.ok(HALF + flare(s) > 2.6 && LAWN < TRACK.length && POURED[1] < LAWN);
  // it lies level: no more than a gentle climb from the box to the gate, and the house stands on ground that was raised with it
  const z = [838, 844, 850, 857].map((x) => d.ground(x, TRACK.at(x - 802).p[1])); for (let i = 1; i < 4; i++) assert.ok(z[i] - z[i - 1] > -0.05 && z[i] - z[i - 1] < 0.5, `${z}`);
  // the bank: nothing on the track, whole under the boards, gone behind them
  for (let q = 0; q < TRACK.length; q += 0.5) for (const t of [-1, 0, 1]) { const { p, u } = TRACK.at(q); assert.equal(rise(p[0] - u[1] * t, p[1] + u[0] * t), 0); } assert.ok(rise(836, BOARDS.at(16.7).p[1]) > 0.35); assert.equal(rise(836, 764), 0);
  const f = field(); assert.equal(f.P.length / 2, f.T.length); assert.ok(f.I.every((i) => i < f.T.length)); const { T, F } = litter(39, 45.5); assert.ok(F.length > 200); for (const [x, y] of [...T, ...F]) if (x > 841.3 && x < 854.4) assert.ok(y < PICKETS.at((x - 841.3) * 1.018).p[1] + 0.05, `${x}, ${y}`);
});
test('everything there is whole and light enough, in every quality', () => {
  const g = (x, y) => 0.4 - 0.05 * (x - 830) + 0.02 * (y - 760), r = form(g); assert.ok(fine(r.solid) && fine(r.flat)); assert.ok(r.solid.i.length / 3 < 18000); let near = 0, weak = 0, far = 0; for (let i = 0; i < GROUPS.length; i++) { const [a, b, c] = [grove(i, g, 1), grove(i, g, 0.45), grove(i, g, 1, true)]; assert.ok(fine(a) && fine(c)); near += a.i.length; weak += b.i.length; far += c.i.length; } assert.ok(weak < near * 0.65 && far < near / 4, `${near / 3} ${weak / 3} ${far / 3}`); assert.ok(near / 3 < 860000);
  for (let i = 0; i < STRETCHES; i++) { const t = turf(i, g, 0.35); assert.ok(fine(t.grass) && fine(t.stones)); } const s = strip(); assert.equal(s.P.length / 2, s.T.length / 3); assert.equal(PLANTS.filter((p) => GROUPS.some(([a, b]) => p[0] >= a && p[0] < b)).length, PLANTS.length);
});
test('shrubs that were guessed there before are taken away and nothing else', async () => {
  const st = await streets(await board()), n = st.bin.v_k.length, h = Float32Array.from(st.bin.v_h); tidy(st); assert.equal(st.bin.v_k.length, n + ADDED.length); assert.equal(st.v_xy.length, (n + ADDED.length) * 2); for (let i = 0; i < n; i++) assert.equal(st.bin.v_h[i], mine(st.v_xy[i * 2], st.v_xy[i * 2 + 1]) ? 0 : h[i]);
  assert.ok(SHED_TOP(-1, 2.5) > 3.3 && SHED_TOP(-1, 0.5) === 0);
});
