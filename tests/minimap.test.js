// The small map while riding: the way ahead is up, its edges melt away, and it shows the real streets, houses and water
import test from 'node:test'; import assert from 'node:assert/strict';
import { board } from './node-data.js'; import { EDGE, LOW, SHEET, SPAN, around, melt, seen, survey } from '../src/ui/minimap.js'; import { Ride } from '../src/bike/ride.js'; import { T } from '../src/i18n.js';
const d = await board(), near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, `${m}: ${a} against ${b}`);

test('it turns with the ride: what lies ahead is up, what lies to the right is right', () => {
  for (const yaw of [0, 0.7, 2.4, -1.9, 5]) {
    const r = new Ride({ gz: () => 0, blocked: () => false, calm: true }).place(30, -40, yaw); r.gears(3); for (let i = 0; i < 90; i++) r.step(1 / 30, { go: 1 }); const [a, b] = seen(r.x - 30, r.y + 40, yaw); near(a, 0, 'straight on'); assert.ok(b > 5);
    const y = r.yaw; for (let i = 0; i < 20; i++) r.step(1 / 30, { go: 1, steer: 1 }); assert.ok(r.yaw > y && seen(Math.sin(y + 0.5), Math.cos(y + 0.5), y)[0] > 0, 'a bend to the right shows on the right');
  }
});
test('the edges are gone at the rim, whole inside, and fall without a step', () => {
  assert.equal(melt(0, EDGE.clear), 0); assert.equal(melt(1, EDGE.clear), 0); assert.equal(melt(0.5, EDGE.clear), 1); assert.equal(melt(0.5 + LOW, EDGE.clear), 1); let was = 0; for (let i = 0; i <= 100; i++) { const v = melt(i / 200, EDGE.clear); assert.ok(v >= was && v - was < 0.06, `${i}`); near(v, melt(1 - i / 200, EDGE.clear), 'both sides alike'); was = v; }
});
test('the sheets under the map cover all of it, the nearest first', () => {
  for (const [x, y] of [[0, 0], [-733.4, 1204.2], [511.9, -1700]]) for (const span of SPAN) { const side = SHEET / 2, r = Math.hypot(0.5, 0.5 + LOW) * span, L = around(x, y, r, side), has = new Set(L.map(([i, j]) => `${i},${j}`)); for (let a = 0; a < 6.3; a += 0.1) for (const q of [0, 0.5, 0.999]) assert.ok(has.has(`${Math.floor((x + Math.cos(a) * r * q) / side)},${Math.floor((y + Math.sin(a) * r * q) / side)}`)); assert.equal(L[0][2], 0); assert.ok(L.length <= 16 && L.every((q, i) => !i || q[2] >= L[i - 1][2])); }
});
test('it shows the streets, paths, houses and lakes that the big map has', () => {
  const list = [{ kind: 1, yr: 1975, rings: [[[0, 0], [10, 0], [10, 5], [0, 5]]] }, { kind: 11, rings: [[[0, 0], [1, 0], [1, 1]]] }], M = survey(d, list); assert.equal(M.houses.length, 1, 'open roofs are left out'); assert.deepEqual(M.houses[0].box, [0, 0, 10, 5]);
  assert.equal(M.roads.length + M.paths.length, d.bin.r_n.length); assert.ok(M.roads.length > 1400 && M.paths.length > 400); assert.ok(M.roads.every((q, i) => q.w >= 4 && (!i || q.c <= M.roads[i - 1].c)), 'main streets lie on top'); for (const q of [...M.land, ...M.roads, ...M.paths]) assert.ok(q.box.every(Number.isFinite) && q.box[0] <= q.box[2] && q.box[1] <= q.box[3]);
  assert.ok(M.land.length > 300 && M.land.slice(-2).every((q) => q.c === 'water')); let n = 0; for (const s of d.stops) if (M.roads.some((q) => q.box[0] < s[3] + 25 && q.box[2] > s[3] - 25 && q.box[1] < s[4] + 25 && q.box[3] > s[4] - 25)) n++; assert.ok(n > d.stops.length * 0.95, `${n} stops by a street`);
});
test('north has its letter in both languages', () => { assert.equal(T.ka.bike.north, 'ჩ'); assert.equal(T.en.bike.north, 'N'); });
