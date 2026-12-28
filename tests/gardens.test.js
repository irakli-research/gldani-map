// Kindergartens no. 101 and no. 35 with their yards, and the fifteen of the common design with two houses and two low passages.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { PLAY } from '../src/rows/garden101.js'; import { SPOT35 } from '../src/rows/garden35.js'; import { BARE, CLEAR, OWNPLAY, SURFACES } from '../src/rows/gardensplace.js'; import { KINDERS } from '../src/rows/kinders.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { buildBuildings } from '../src/world/buildings.js';
const d = await board(), st = avenue(kerbs(await streets(d))), model = buildBuildings(d, json('blocks')), hit = ([x0, y0, x1, y1], x, y) => x > x0 && x < x1 && y > y0 && y < y1;
test('what stands in the two yards stands on the ground and within the reach it is drawn with', () => {
  for (const [spot, tall] of [[PLAY, 6], [SPOT35, 5.5]]) {
    const [x, y, z, a, hall, far] = LOOSE.find((q) => q[0] === spot[0] && q[1] === spot[1]), at = d.ground(x, y), { k } = hall.make((u, v) => d.ground(x + u, y + v)); assert.deepEqual([z, a], [0, 0]); assert.ok(k.v > 1000 && k.v < 40000, `${k.v}`);
    for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far, `${x + u} ${y + v} ${Math.hypot(u, v, h - at)}`); assert.ok(over > -2.5 && over < tall, `${x + u} ${y + v} ${over}`); }
  }
});
test('no tree of the map, no parked car and no second playground stands in them', () => {
  const B = st.bin, bad = []; for (let i = 0; i < st.c_a.length; i++) if (CLEAR.some((b) => hit(b, st.c_xy[i * 2], st.c_xy[i * 2 + 1]))) bad.push(i); assert.deepEqual(bad, []); assert.ok(BARE.length && B.v_k.length);
  assert.ok(OWNPLAY.some((b) => hit(b, ...PLAY))); for (const [n, P] of SURFACES) { assert.ok(typeof n === 'string' && P.length > 2); for (const q of P) assert.ok(q.every(Number.isFinite) && CLEAR.some(([a, b, c, e]) => hit([a - 6, b - 6, c + 6, e + 6], ...q)), `${n} ${q}`); }
});
test('the fifteen of one design have the outline of their model, with the court left open, and stand in the ground on all sides', () => {
  const own = model.list.filter((b) => b.model?.form in KINDERS); assert.equal(own.length, 15); assert.equal(Object.keys(KINDERS).length, 15);
  for (const b of own) {
    const q = KINDERS[b.model.form], { x, y, a, z } = b.model, c = q.c ?? 15.5, C = Math.cos(a), S = Math.sin(a), to = ([p, r]) => [(p - x) * C + (r - y) * S, (r - y) * C - (p - x) * S], there = (u, v) => [x + u * C - v * S, y + u * S + v * C]; assert.ok(Math.abs(z - q.zero) < 0.11, b.model.form); assert.equal(b.rings.length, 2, b.model.form);
    for (const p of b.rings[0].map(to)) assert.ok(Math.abs(Math.abs(p[0]) - 26.3) < 0.2 ? [c - 6.4, c + 6.4].some((v) => Math.abs(Math.abs(p[1]) - v) < 0.2) : q.pass.some((m) => Math.abs(Math.abs(p[0] - m) - 1.55) < 0.2), `${b.model.form} ${p}`);
    assert.ok(q.pass[0] < -7 && q.pass[1] > 7); assert.equal(ROWS[b.model.form].top(0, 0) < ROWS[b.model.form].top(0, c) - 2.4, true, 'the passages are one storey lower');
    for (let u = -26; u <= 26; u += 6.5) for (const s of [-1, 1]) for (const v of [c - 6.4, c + 6.4]) { const g = d.ground(...there(u, s * v)), f = q.z[s > 0 ? 1 : 0]; assert.ok(g > q.zero - 0.6, `${b.model.form} floats at ${u} ${s * v}`); assert.ok(g < f + 1.6 && g > f - 2.6, `${b.model.form} ${u} ${s * v}: ground ${g}, floor ${f}`); }
    for (const [i, side, p, r, deep] of q.sheds ?? []) assert.ok(i in [0, 1] && Math.abs(side) === 1 && r > p && p >= -26.3 && r <= 26.3 && deep < 5); for (const [i, p, w] of q.doors) assert.ok(i in [0, 1] && Math.abs(p) + w / 2 < 26.3);
  }
});
