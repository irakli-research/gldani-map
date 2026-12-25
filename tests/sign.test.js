// The wooden name post at the mouth of ფოშის ჩიხი.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { form, LETTERS, PLACE } from '../src/world/sign.js'; import { pip } from '../src/data.js';
test('the name post is a sound mesh with nine letters inside its board', () => {
  const k = form(); assert.ok(k.p.every(Number.isFinite) && k.u.every(Number.isFinite) && k.n.every((v) => Math.abs(v) <= 127.5)); assert.ok(k.v < 65536 && k.i.every((i) => i < k.v)); assert.ok(k.i.length / 3 < 24000, `${k.i.length / 3} triangles`);
  assert.equal(LETTERS.length, 9); for (const l of LETTERS) for (const r of l) for (const [x, y] of r) assert.ok(x > 8 && x < 210 && y > 8 && y < 153); for (const [o, ...holes] of LETTERS) for (const h of holes) assert.ok(h.every((p) => pip(o, p[0], p[1])), 'holes lie inside their letter');
});
test('it stands at the mouth of the lane, clear of the track and of the walls', async () => {
  const d = await board(), st = await streets(d), B = st.bin, { x, y } = PLACE; let q = 0, v = 0, near = 1e9; for (let i = 0; i < B.s_c.length; i++) for (let j = 0; j < B.s_r[i]; j++, q++) { const n = B.s_rn[q], R = Array.from({ length: n }, (_, k) => [st.s_xy[(v + k) * 2], st.s_xy[(v + k) * 2 + 1]]); v += n; if (j || !['dirt', 'road', 'service'].includes(st.surf[B.s_c[i]])) continue; assert.ok(!pip(R, x, y)); }
  v = 0; for (let i = 0; i < B.w_n.length; i++) { for (let j = 0; j + 1 < B.w_n[i]; j++) { const [a, b, c, e] = [0, 1, 2, 3].map((k) => st.w_xy[(v + j) * 2 + k]), t = Math.min(Math.max(((x - a) * (c - a) + (y - b) * (e - b)) / ((c - a) ** 2 + (e - b) ** 2), 0), 1); near = Math.min(near, Math.hypot(x - a - (c - a) * t, y - b - (e - b) * t)); } v += B.w_n[i]; } assert.ok(near > 0.5 && near < 1.6, `wall ${near.toFixed(2)} m away`); const s = d.streets.find((s) => s[0] === 'ფოშის ჩიხი'); assert.ok(Math.hypot(s[3] - x, s[4] - y) < 30);
});
