import test from 'node:test';
import assert from 'node:assert/strict';
import { shifted, planWall, STYLE, CELL } from '../src/world/facade.js';

// a block of two end wings and a long wall with recesses at both ends, drawn counter-clockwise
const half = [[12, 0], [0, 2], [6, 0], [0, -2], [45, 0], [0, 2], [6, 0], [0, -2], [12, 0], [0, 16]];
const ring = () => { const r = [[0, 0]]; for (const s of [1, -1]) for (const [x, y] of half) { const p = r.at(-1); r.push([p[0] + x * s, p[1] + y * s]); } r.pop(); return r; };

test('a block of shifted sections gets its front from its outline', () => {
  const R = ring(), P = shifted(R); assert.ok(P); assert.equal(P.length, R.length);
  assert.deepEqual(P[12], [1, 'u0']); assert.deepEqual(P[14], [9, 's0 b0 b0 s0 u0 s0 b0 b0 s0']); assert.equal(P[10][1], 'b0 s0 s0'); assert.equal(P[18][1], 's0 s0 b0'); assert.equal(P[9][0], 5);
  const b = { id: 7, osm: -1, kind: 1, rings: [R] }, w = planWall(b, STYLE.castle, { L: 45, i: 14, n: [0, 1], long: 1, deep: 12, doors: [], street: false }, 9);
  assert.equal(w.nb, 9); assert.equal(w.cells[(3 * 9 + 4) * 4] & 31, CELL.louvre); assert.equal(w.cells[4 * 4] & 31, CELL.blank); assert.equal(w.balc.length, 4 * 8);
  // the other side: six bays to a section, open recesses with a landing on every second floor; only a recess that the outline has gets landings that stand out
  assert.deepEqual(P[2], [1, 'G3']); assert.deepEqual(P[4], [14, 'w0 b0 w0 w0 b0 w0 G1 G2 w0 b0 w0 w0 b0 w0']);
  const y = planWall(b, STYLE.castle, { L: 6, i: 2, n: [0, -1], long: 0.1, deep: 12, doors: [], street: false }, 9); assert.equal(y.cells[3 * 4] & 31, CELL.gallery); assert.deepEqual(y.balc.map((q) => q[1]), [2, 4, 6, 8]); assert.ok(y.balc.every((q) => q[4]));
  const f = planWall(b, STYLE.castle, { L: 45, i: 4, n: [0, -1], long: 1, deep: 12, doors: [], street: false }, 9); assert.equal(f.cells[(3 * 14 + 6) * 4] & 31, CELL.gallery); assert.ok(f.balc.every((q) => !q[4]));
});

test('a plain slab keeps the front of its series', () => { assert.equal(shifted([[0, 0], [94, 0], [94, 12], [0, 12]]), null); });

test('a single house of nine storeys has balconies or stairs at a quarter and at three quarters of its front, and loggias at its ends', () => {
  const b = { id: 9, osm: -1, kind: 1, rings: [[[0, 0], [31, 0], [31, 12], [0, 12]]], info: { series: 'P9-slab' } }, wall = (L, i, doors) => planWall(b, STYLE.white, { L, i, n: [0, 1], long: L / 31, deep: 12, doors, street: false }, 9), at = (w, k) => w.cells[(4 * w.nb + k) * 4] & 31;
  const front = wall(31, 2, []), stairs = wall(31, 0, [7.8, 23.2]), end = wall(12, 1, []); assert.equal(front.nb, 10); assert.deepEqual([...new Set(front.balc.map((q) => q[0]))], [2, 7]); for (const k of [2, 7]) assert.equal(at(stairs, k), CELL.stair); assert.equal(end.nb, 4); for (let k = 0; k < 4; k++) assert.ok([CELL.loggia, CELL.glazed, CELL.infill, CELL.patch].includes(at(end, k)), `${at(end, k)}`);
});

test('a short block with one entrance has its stairs in the middle of the side where the door is, and balconies at its corners', () => {
  const b = { id: 11, osm: -1, kind: 1, rings: [[[0, 0], [26, 0], [26, 15], [0, 15]]], info: { series: 'P9-point', gates: [[13, -2]] } }, wall = (L, i) => planWall(b, STYLE.white, { L, i, n: [0, 1], long: L / 26, deep: 15, doors: [], street: false }, 9), at = (w, k, f = 4) => w.cells[(f * w.nb + k) * 4] & 31;
  const stairs = wall(26, 0), back = wall(26, 2), end = wall(15, 1); assert.equal(stairs.nb, 9); assert.equal(at(stairs, 4), CELL.lattice); assert.equal(at(stairs, 4, 0), CELL.blank); assert.notEqual(at(back, 4), CELL.lattice); for (const w of [stairs, back]) assert.deepEqual([...new Set(w.balc.map((q) => q[0]))], [1, 7]); assert.equal(end.nb, 5); assert.deepEqual([...new Set(end.balc.map((q) => q[0]))], [2]);
});
