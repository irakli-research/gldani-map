// The schools between the blocks: a main house of four storeys, a lower house and a low passage, each at its own height.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { ROWS } from '../src/rows/index.js'; import { topOf } from '../src/rows/assembly.js'; import { SCHOOLS } from '../src/rows/schoolhouses.js';
import { BARE, CLEAR, SURFACES } from '../src/rows/schoolyards.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { buildBuildings } from '../src/world/buildings.js';
const d = await board(), model = buildBuildings(d, json('blocks')), own = model.list.filter((b) => b.model?.form in SCHOOLS), KIND_SCHOOL = 4;
const off = ([a, b], [p, q], [x, y]) => { const u = p - a, v = q - b, t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v))); return Math.hypot(a + u * t - x, b + v * t - y); };
const inside = (R, x, y) => R.reduce((c, [a, b], i) => { const [p, q] = R[(i + 1) % R.length]; return b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a ? !c : c; }, false);
const frame = (b) => { const { x, y, a } = b.model, C = Math.cos(a), S = Math.sin(a); return { to: ([p, r]) => [(p - x) * C + (r - y) * S, (r - y) * C - (p - x) * S], there: (u, v) => [x + u * C - v * S, y + u * S + v * C] }; };
test('each school is on the map once, as a school, with the outline of its parts', () => {
  assert.equal(own.length, Object.keys(SCHOOLS).length); assert.equal(new Set(own.map((b) => b.model.form)).size, own.length);
  for (const b of own) { const q = SCHOOLS[b.model.form], { to } = frame(b), R = b.rings[0].map(to); assert.equal(b.kind, KIND_SCHOOL, b.model.form); assert.equal(b.model.z, q.zero, b.model.form);
    for (const p of q.parts) for (const c of p.ring) assert.ok(inside(R, ...c) || R.some((r, i) => off(r, R[(i + 1) % R.length], c) < 1.2), `${b.model.form} reaches out of its outline at ${c}`); }
});
test('the main house has four storeys, three on the photograph of 2018, and stands above the lower house and the passage', () => {
  for (const [form, q] of Object.entries(SCHOOLS)) { const most = form === 'school8m' ? 3 : 4, main = q.parts.filter((p) => p.n === most), low = q.parts.filter((p) => p.n < most); assert.ok(main.length, form); for (const p of low) assert.ok(Math.min(...main.map(topOf)) > topOf(p) + 2.4, `${form} ${topOf(p)}`); }
});
test('floors lie on the slope: no wall floats, no floor is buried', () => {
  for (const b of own) { const q = SCHOOLS[b.model.form], { there } = frame(b);
    for (const p of q.parts) p.ring.forEach((c, i) => { const e = p.ring[(i + 1) % p.ring.length]; for (let t = 0; t < 1; t += 0.1) { const g = d.ground(...there(c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t)); assert.ok(g < p.z + 1.05, `${b.model.form}: the ground covers the windows at ${c}, ${g} over ${p.z}`); assert.ok(g > q.zero - 0.8, `${b.model.form} floats at ${c}: ${g} under ${q.zero}`); } });}
});
test('entrances lie within their wall and no car stands on the steps', async () => {
  for (const [form, q] of Object.entries(SCHOOLS)) for (const o of q.porches ?? []) { const R = q.parts[o.part].ring, a = R[o.edge], e = R[(o.edge + 1) % R.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]); assert.ok(o.u - o.w / 2 > 0 && o.u + o.w / 2 < L, `${form} ${o.edge} ${L}`); }
  const st = avenue(kerbs(await streets(d))); for (let i = 0; i < st.c_a.length; i++) { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1]; assert.ok(!CLEAR.some(([a, b, c, e]) => x > a && x < c && y > b && y < e), `${x} ${y}`);
    for (const b of own) { const q = SCHOOLS[b.model.form], p = frame(b).to([x, y]); for (const o of q.porches ?? []) { const R = q.parts[o.part].ring, a = R[o.edge], e = R[(o.edge + 1) % R.length], L = Math.hypot(e[0] - a[0], e[1] - a[1]), c = [a[0] + ((e[0] - a[0]) * o.u) / L, a[1] + ((e[1] - a[1]) * o.u) / L]; assert.ok(Math.hypot(p[0] - c[0], p[1] - c[1]) > (o.d ?? 3) + 1.5, `a car at the door of ${b.model.form}: ${x} ${y}`); } } }
});
test('the yards are closed shapes near a school', () => { for (const [n, P] of SURFACES) { assert.ok(typeof n === 'string' && P.length > 2); for (const [x, y] of P) assert.ok(own.some((b) => Math.hypot(b.model.x - x, b.model.y - y) < 80), `${n} ${x} ${y}`); } assert.ok(BARE.every(([a, b, c, e]) => a < c && b < e)); });
