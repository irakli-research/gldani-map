// Khizanishvili street between the park and the church: the wall of blocks, the fences, the kiosk, the tower and the coffee house.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { KIOSK, WALL } from '../src/rows/bend.js'; import { CARS } from '../src/rows/bendplace.js'; import { SIGNS } from '../src/rows/roadsigns.js'; import { avenue, kerbs } from '../src/rows/place.js';
const d = await board(), st = avenue(kerbs(await streets(d)));
test('the wall with its fence and the kiosk with its fence stay within the reach they are drawn with and stand on the ground', () => {
  const free = LOOSE.slice(SIGNS.length, SIGNS.length + 2); assert.deepEqual(free.map((q) => [q[0], q[1]]), [WALL, KIOSK]);
  for (const [x, y, z, a, hall, far] of free) {
    const at = d.ground(x, y), { k } = hall.make((u, v) => d.ground(x + u, y + v)); assert.equal(z, 0); assert.equal(a, 0); assert.ok(k.v > 3000 && k.v < 30000, `${k.v}`); assert.ok(k.p.every(Number.isFinite));
    for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far, `${x} ${y}: ${u} ${v} ${h - at}`); assert.ok(over > -4.6 && over < 10, `${x + u} ${y + v} ${over}`); }
  }
  assert.ok(ROWS.frametower && ROWS.blueroof);
});
test('nothing that the rules plant stands on the pavement along the wall, and the cars before the tower keep apart', () => {
  const B = st.bin, bad = []; for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1], foot = -35.4 + (y + 45.4) * 0.5075; if (B.v_h[i] && y > -84 && y < 8 && x > foot + 0.6 && x < foot + 7) bad.push(`${x} ${y}`); } assert.deepEqual(bad, []);
  for (const [i, a] of CARS.entries()) for (const b of CARS.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 3);
});
