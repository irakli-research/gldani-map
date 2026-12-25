import test from 'node:test'; import assert from 'node:assert/strict';
import { season, dayIn, nameOf, NAMES, DAYS } from '../src/world/season.js';
const on = (m, d) => season(new Date(Date.UTC(2027, m - 1, d)));

test('plums flower before the trees are green, and leaves turn before they fall', () => {
  assert.ok(on(3, 28).bloom > 0.95 && on(3, 28).leaf < 0.35); assert.equal(on(5, 20).bloom, 0); assert.ok(on(5, 1).leaf > 0.95); assert.ok(on(11, 5).turn > 0.95 && on(11, 5).leaf > 0.4 && on(11, 5).down > 0.5);
  for (const [m, d] of [[1, 20], [12, 25], [2, 20]]) { assert.equal(on(m, d).leaf, 0); assert.equal(on(m, d).bloom, 0); } assert.equal(on(7, 15).leaf, 1); assert.equal(on(7, 15).turn, 0);
});
test('every value stays between 0 and 1 and moves by small steps from day to day', () => {
  let was = null; for (let i = 0; i <= 365; i++) { const s = season(new Date(Date.UTC(2027, 0, 1) + i * 864e5)); for (const [k, v] of Object.entries(s)) { assert.ok(v >= 0 && v <= 1, k); if (was) assert.ok(Math.abs(v - was[k]) < 0.16, `${k} jumps on day ${i}`); } was = s; }
});
test('picking a season goes to its nearest day at the same hour in Tbilisi', () => {
  const at = Date.parse('2026-12-26T00:44:00+04:00'); for (const k of NAMES) { const d = new Date(dayIn(k, at) + 4 * 36e5); assert.equal(nameOf(d), k); assert.deepEqual([d.getUTCMonth(), d.getUTCDate()], DAYS[k]); assert.equal(d.getUTCHours(), 0); assert.ok(Math.abs(+d - at) < 190 * 864e5); }
});
