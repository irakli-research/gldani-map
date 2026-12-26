// The painted ground: as sharp as the screen wherever one looks from, so that lines and surfaces look the same at every distance.
import test from 'node:test'; import assert from 'node:assert/strict';
import { nest, under, SIDES } from '../src/world/ground.js';

const FOV = (38 * Math.PI) / 180, H = 1080, px = (2 * Math.tan(FOV / 2)) / H, N = 2048, WHOLE = 3890 / 5120;

test('where the ground first comes into view, a pixel of the sharpest map is no larger than one on the screen', () => {
  for (const dist of [10, 60, 200, 300, 600, 1200]) for (const el of [12, 35, 60, 89]) {
    const a = (el * Math.PI) / 180, high = dist * Math.sin(a), low = a + FOV / 2, D = high / Math.sin(Math.min(low, Math.PI / 2)), at = nest(high, low, px, N, WHOLE), f = at[0]; if (!f) { assert.ok(WHOLE < px * D * 1.4, `${dist} m, ${el}: no map, though the board is coarser than the screen`); continue; }
    assert.ok(f[1] / N <= Math.max(px * D * 1.06, SIDES[0] / N), `${dist} m, ${el}: ${f[1] / N} m`); const r = low < Math.PI / 2 ? high / Math.tan(low) : 0; assert.ok(f[0] - f[1] / 2 <= r + 1e-6 && f[0] + f[1] / 2 > r, 'the map lies where the view begins');
  }
});
test('every further map is larger, and none is painted that would be coarser than the board', () => {
  for (const high of [1.7, 20, 170, 500, 900, 3000]) { const m = nest(high, 0.9, px, N, WHOLE); m.forEach((f, i) => { if (f) { assert.ok(f[1] / N <= WHOLE); if (i) assert.ok(m[i - 1] && f[1] > m[i - 1][1] * 1.5); } }); } assert.deepEqual(nest(3000, 0.9, px, N, WHOLE), [null, null, null]);
});
test('a tile of a render gets maps as sharp as its own pixels, lying on the ground it shows', () => {
  const hits = [[0, 200, 260], [40, 200, 262], [-10, 290, 340], [60, 290, 343]], fine = px / 2.5, m = under(hits, fine, N, WHOLE); assert.ok(m[0][2] / N <= fine * 260 * 1.06); assert.ok(m[0][1] - m[0][2] / 2 <= 200); assert.ok(m[2][1] + m[2][2] / 2 >= 290); for (const [x, , s] of m) assert.ok(x > -20 && x < 70 && s > 0);
});
