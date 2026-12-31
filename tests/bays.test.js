import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { settle } from '../src/hall/place.js'; import { tidy } from '../src/lane/place.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { SPOTS, bays } from '../src/world/bays.js'; import { loadWalks } from '../src/data.js'; import { Walks } from '../src/crowd/walks.js';

const d = await board(), st = bays(avenue(kerbs(settle(tidy(await streets(d)))))), B = st.bin, recess = SPOTS.filter((s) => s[4] === 'bay'), K = st.lines.indexOf('kerb');
const within = (r, x, y) => { let c = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > y) !== (r[b][1] > y) && x < ((r[b][0] - r[a][0]) * (y - r[a][1])) / (r[b][1] - r[a][1]) + r[a][0]) c = !c; return c; };
test('every recess of the table is cut into a kerb and holds its containers', () => {
  assert.equal(st.bays.length, recess.length); st.bays.forEach((r, i) => assert.equal(st.skips.filter((c) => within(r, c[0], c[1])).length, recess[i][3].length, String(recess[i])));
  assert.equal(B.l_n.reduce((a, n) => a + n, 0) * 2, st.l_xy.length); assert.equal(B.f_k.length * 2, st.f_xy.length); assert.equal(B.f_k.length, st.f_a.length);
});
test('no kerb runs through a recess, and one closes it at the back', () => {
  st.bays.forEach((r, i) => { const [a, b, c, e] = r, at = (u, w) => [0, 1].map((q) => a[q] + (b[q] - a[q]) * u + (e[q] - a[q]) * w); let back = 0; for (let l = 0, v = 0; l < B.l_n.length; v += B.l_n[l++]) if (B.l_k[l] === K) for (let j = 0; j + 1 < B.l_n[l]; j++) { const p = [0, 1, 2, 3].map((q) => st.l_xy[(v + j) * 2 + q]); for (let t = 0; t <= 1; t += 0.02) { const x = p[0] + (p[2] - p[0]) * t, y = p[1] + (p[3] - p[1]) * t, m = at(0.5, 0.5); assert.ok(!within(r, m[0] + (x - m[0]) * 1.12, m[1] + (y - m[1]) * 1.12) || Math.hypot(x - m[0], y - m[1]) > 1e3, `${recess[i]} ${x} ${y}`); if (Math.hypot(x - (c[0] + e[0]) / 2, y - (c[1] + e[1]) / 2) < 0.2) back++; } } assert.ok(back || recess[i][3].length > 3, String(recess[i])); });
});
test('containers do not stand in each other, in lamps or in parked cars', () => {
  const S = st.skips, lamp = st.furn.indexOf('lamp'); S.forEach((c, i) => { for (let j = 0; j < i; j++) assert.ok(Math.hypot(c[0] - S[j][0], c[1] - S[j][1]) > 1.05, `${c} ${S[j]}`); for (let j = 0; j < B.f_k.length; j++) if (B.f_k[j] === lamp) assert.ok(Math.hypot(c[0] - st.f_xy[j * 2], c[1] - st.f_xy[j * 2 + 1]) > 0.75, `lamp ${c}`); for (let j = 0; j < st.c_a.length; j++) assert.ok(Math.hypot(c[0] - st.c_xy[j * 2], c[1] - st.c_xy[j * 2 + 1]) > 1.5, `car ${c}`); });
});
test('people on foot pass behind the containers', async () => {
  const W = new Walks(await loadWalks(), d.meta).fenced(st.racks), S = new Set(st.skips.flatMap((c) => W.around(c[0], c[1], 8))); assert.ok(S.size > 100);
  for (const w of S) for (let s = 0; s <= w.len; s += 0.25) for (const dir of [1, -1]) { const q = W.spot(w, s, dir); for (const c of st.skips) { const X = q.x - c[0], Y = q.y - c[1], C = Math.cos(c[2]), N = Math.sin(c[2]); assert.ok(Math.abs(X * C + Y * N) > 0.4 || Math.abs(Y * C - X * N) > 0.6, `${c} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`); } }
});
