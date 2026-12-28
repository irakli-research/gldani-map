// Fifth microdistrict: the kindergarten with the round hall and the long park.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { VPARK } from '../src/rows/vpark.js'; import { BARE, CLEAR, SURFACES } from '../src/rows/vparkplace.js'; import { avenue, kerbs } from '../src/rows/place.js';
const d = await board(), st = avenue(kerbs(await streets(d))), hit = ([x0, y0, x1, y1], x, y) => x > x0 && x < x1 && y > y0 && y < y1;
test('the kindergarten is the same three times round its hall, two storeys high, and stands in the ground on all sides', () => {
  assert.ok(ROWS.hexgarden); const X = 385.6, Y = 250, { k } = ROWS.hexgarden.make((u, v) => d.ground(X + u, Y + v) - 78.6), T = []; let low = 1e9, top = -1e9; assert.ok(k.v > 2000 && k.v < 40000, `${k.v}`); assert.ok(k.p.every(Number.isFinite));
  for (let i = 0; i < k.p.length; i += 3) { const [x, y, z] = [k.p[i], k.p[i + 1], k.p[i + 2]]; assert.ok(Math.hypot(x, y) < 35, `${x} ${y}`); low = Math.min(low, z); top = Math.max(top, z); const r = Math.hypot(x, y); if (r > 34.2) T.push(Math.round((Math.atan2(y, x) * 180) / Math.PI)); }
  const ways = new Set(T.map((a) => Math.round((((a % 120) + 180) % 120) / 4))); assert.ok(ways.size <= 4, [...ways].join()); assert.ok(top - low > 9 && top - low < 14, `${low} ${top}`);
  for (let a = 0; a < 360; a += 5) for (const r of [12, 20, 30, 34]) assert.ok(d.ground(X + r * Math.cos((a * Math.PI) / 180), Y + r * Math.sin((a * Math.PI) / 180)) > 76.4, `${a} ${r}`);
});
test('the play things of the park stand on the ground, within the reach they are drawn with, and no crown or parked car stands on its grounds', () => {
  const [x, y, z, a, hall, far] = LOOSE.find((q) => q[0] === VPARK[0] && q[1] === VPARK[1]), at = d.ground(x, y), { k } = hall.make((u, v) => d.ground(x + u, y + v)); assert.deepEqual([z, a], [0, 0]); assert.ok(k.v > 1000 && k.v < 30000, `${k.v}`);
  for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far); assert.ok(over > -0.6 && over < 4.2, `${x + u} ${y + v} ${over}`); }
  const B = st.bin, bad = []; for (let i = 0; i < B.v_k.length; i++) { const p = st.v_xy[i * 2], q = st.v_xy[i * 2 + 1]; if (B.v_h[i] && BARE.slice(0, 6).some((b) => hit(b, p, q))) bad.push(`${p} ${q}`); } assert.deepEqual(bad, []);
  for (let i = 0; i < st.c_a.length; i++) assert.ok(!CLEAR.some((b) => hit(b, st.c_xy[i * 2], st.c_xy[i * 2 + 1]))); for (const [n, P] of SURFACES) { assert.ok(typeof n === 'string' && P.length > 2); for (const q of P) assert.ok(q.every(Number.isFinite) && q[0] > 300 && q[0] < 500 && q[1] > 85 && q[1] < 292); }
});
