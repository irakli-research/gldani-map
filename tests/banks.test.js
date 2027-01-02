import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { BANKS, foot, form, share } from '../src/banks/place.js'; import { earth, works } from '../src/banks/form.js'; import { SPECIES } from '../src/world/trees.js';

const d = await board(), st = await streets(d), B = d.banks, { P, N, I } = earth(B);
test('the finer ground beside the avenues covers exactly the cells the terrain leaves out, and looks up', () => {
  assert.ok(P.every(Number.isFinite) && N.every(Number.isFinite)); let area = 0;
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [0, 1, 2].map((e) => [P[I[i + e] * 3], P[I[i + e] * 3 + 1]]), s = ((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; assert.ok(s > -1e-6); area += s; }
  assert.ok(Math.abs(area - B.on.reduce((a, v) => a + (v ? 100 : 0), 0)) < 1);
});
test('a wall stands at the foot of each bank, the slope rises behind it and meets the old ground', () => {
  for (const b of BANKS) {
    const y = (b.y[0] + b.y[1]) / 2 + 3.7, f = foot(b, y), at = (t, v = y) => d.ground(f + b.s * t, v), { wall, up, run } = form(b, y); if (share(b, y) < 0.95 || b.stairs.some((s) => Math.abs(s - y) < 4) || b.cut.some?.((c) => Array.isArray(c) && y > c[0] - 4 && y < c[1] + 4)) continue;
    assert.ok(at(0.5) - at(-0.5) > wall * 0.7, `${b.at} ${y}: wall ${at(0.5) - at(-0.5)}`); assert.ok(at(run) > at(1) + up * 0.5, `${b.at} ${y}: slope`);
    const other = (x) => BANKS.some((o) => o !== b && y > o.y[0] && y < o.y[1] && Math.abs(x - foot(o, y)) < 2); // the wall on the far side of the ground between the avenues
    for (let t = 1; t < 110; t += 1) assert.ok(other(f + b.s * t) || Math.abs(at(t + 1) - at(t)) < 1.3, `${b.at} ${y}: step at ${t}`);
  }
});
test('walls, stairs and rails are whole', () => { const w = works(B); for (const k of Object.values(w)) { assert.ok(k.p.every(Number.isFinite)); assert.ok(k.i.every((i) => i * 3 < k.p.length)); } assert.ok(w.k.i.length > 3000); });
test('trees of the groves stand clear of walls and stairs, every kind has a shape', () => {
  const V = st.bin; assert.equal(V.v_k.length * 2, st.v_xy.length); assert.equal(V.v_k.length, V.v_h.length); assert.ok(Math.max(...V.v_k.slice(-600)) < SPECIES.length); assert.equal(V.f_k.length * 2, st.f_xy.length);
  for (let i = 0; i < V.v_k.length; i++) { if (!V.v_h[i]) continue; const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; for (const b of BANKS) { if (y < b.y[0] || y > b.y[1] || !form(b, y).wall || share(b, y) < 0.5) continue; const t = (x - foot(b, y)) * b.s; assert.ok(t < -6 || t > 0.6 || t < -0.3, `tree in a wall ${x} ${y}`); } }
});
