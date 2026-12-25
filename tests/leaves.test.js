import test from 'node:test'; import assert from 'node:assert/strict';
import { gust, table, read, LOOP, STEP, N } from '../src/world/breeze.js';
import { season } from '../src/world/season.js';

test('gusts stay between 0 and 1, rise and fade without a jump, and repeat without a seam', () => {
  let top = 0, calm = 0; for (let t = 0; t < LOOP * 2; t += 0.1) { const g = gust(t); assert.ok(g >= 0 && g <= 1); assert.ok(Math.abs(gust(t + 0.1) - g) < 0.12, `jump at ${t}`); top = Math.max(top, g); calm += g < 0.35; } assert.ok(top > 0.85); assert.ok(calm / (LOOP * 20) > 0.25, 'there are quiet moments'); assert.ok(Math.abs(gust(LOOP - 0.001) - gust(LOOP + 0.001)) < 0.01);
});
test('the way of a leaf read from the table is the sum of the wind on the way, also across the end of the table', () => {
  const d = table(); assert.equal(d.length, (N + 1) * 4); for (const [a, b] of [[3, 9], [100.4, 131.7], [LOOP - 4, LOOP + 7], [LOOP * 3 - 2, LOOP * 3 + 20]]) { let s = 0; for (let t = a; t < b - 1e-6; t += STEP / 5) s += (gust(t) * STEP) / 5; const w = read(d, b)[0] - read(d, a)[0]; assert.ok(Math.abs(w - s) < 0.08, `${a}-${b}: ${w} and ${s}`); }
  for (let t = 0; t < LOOP + 5; t += 0.7) { const a = read(d, t), b = read(d, t + 0.7); assert.ok(b[0] >= a[0] && b[1] >= a[1], 'nothing is blown back'); } assert.ok(Math.abs(d[N * 4 + 3] - d[3]) < 1e-3, 'the way across the wind closes');
});
test('leaves come down from October into December and at no other time', () => {
  const on = (m, d) => season(new Date(Date.UTC(2027, m - 1, d))).fall; for (const [m, d] of [[1, 10], [3, 28], [6, 1], [8, 20], [12, 25]]) assert.equal(on(m, d), 0); assert.ok(on(11, 5) > 0.95); assert.ok(on(10, 14) > 0.2);
});
