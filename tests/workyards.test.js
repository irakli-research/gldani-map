// Works, workshops, halls under solar panels, the training centre in the west, and the huts round them, after satellite pictures of 2024 and 2025
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { S } from '../src/rows/kit.js';
import { BLOCKS, YARDFORMS, YARDS } from '../src/rows/workyards.js'; import { LOTS, lot } from '../src/rows/yardbits.js'; import { CARS } from '../src/rows/workplace.js'; import { avenue, kerbs } from '../src/rows/place.js';
const d = await board(), model = buildBuildings(d, json('blocks')), of = (form) => model.list.find((b) => b.model?.form === form), st = avenue(kerbs(await streets(d))), FORMS = [...YARDFORMS, 'desertedfloor', 'lanewhite'];
const made = (form) => { const m = of(form).model, c = Math.cos(m.a), s = Math.sin(m.a); return ROWS[form].make((u, v) => d.ground(m.x + u * c - v * s, m.y + u * s + v * c) - m.z).k; };
test('every one of them is on the board, drawn by its own model, and none is a housing block', () => { for (const f of FORMS) { assert.ok(of(f), f); assert.notEqual(of(f).kind, 1, f); } assert.equal(of('whitehall').kind, 10, 'finished: no site any more'); });
test('roofs stay over the heads and near the ground', () => {
  for (const f of FORMS) { const b = of(f), [x0, y0, x1, y1] = b.bb; let n = 0; for (let x = x0; x < x1; x += 2.5) for (let y = y0; y < y1; y += 2.5) { if (model.grid.at(x, y) !== b) continue; const h = b.over(x, y) - d.ground(x, y); if (h < 1) continue; n++; assert.ok(h > 2.2 && h < 15, `${f} ${x} ${y} ${h}`); } assert.ok(n > 8, f); }
});
test('the panels lie on three roofs and nowhere else', () => {
  const sun = (k) => { let n = 0; for (let i = 0; i < k.p.length; i += 12) if (k.c[(i / 3) * 4 + 3] === S.glassDark) n++; return n; }; for (const f of YARDFORMS) { const n = sun(made(f)); if (['sunhall', 'suncold', 'farmhall', 'solarfive'].includes(f)) assert.ok(n >= 8, `${f} ${n}`); else assert.equal(n, 0, f); }
  for (const f of ['sunhall', 'suncold']) { const k = made(f), b = of(f), m = b.model; for (let i = 0; i < k.p.length; i += 3) if (k.c[(i / 3) * 4 + 3] === S.glassDark) { const over = m.z + k.p[i + 2] - b.over(m.x + k.p[i], m.y + k.p[i + 1]); assert.ok(over > 0.02 && over < 0.4, `${f} ${over}`); } }
});
test('huts and vans round the works stand on free ground', () => {
  for (const [name, { o, far, vans = [] }] of Object.entries(LOTS)) {
    assert.equal(LOOSE.filter((q) => q[0] === o[0] && q[1] === o[1]).length, 1, name); for (const [x, y] of vans) assert.equal(model.grid.at(x, y), null, `${name} ${x} ${y}`);
    const { k } = lot(name)((u, v) => d.ground(o[0] + u, o[1] + v)); let hit = 0; for (let i = 0; i < k.p.length; i += 3) { const x = o[0] + k.p[i], y = o[1] + k.p[i + 1], over = k.p[i + 2] - d.ground(x, y); assert.ok(over > -3.6 && over < 6.6, `${name} ${x} ${y} ${over}`); assert.ok(Math.hypot(k.p[i], k.p[i + 1]) < far, `${name} ${x} ${y}`); if (model.grid.at(x, y)) hit++; } assert.ok(hit < (k.p.length / 3) * 0.12, `${name}: ${hit} of ${k.p.length / 3} points inside a house`);
  }
});
test('parked cars stand clear of the houses and of each other', () => { for (const [x, y] of CARS) for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) assert.equal(model.grid.at(x + u, y + v), null, `${x} ${y}`); CARS.forEach((a, i) => CARS.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.9, `${a} and ${b}`))); });
test('nothing by rule is left in the huts', () => {
  const B = st.bin, inHut = (x, y) => Object.values(LOTS).some(({ houses = [] }) => houses.some(({ at: [a, b, c, e], u, w }) => { const L = Math.hypot(c - a, e - b), X = (c - a) / L, Y = (e - b) / L, p = (x - a) * X + (y - b) * Y, q = (y - b) * X - (x - a) * Y; return p > (u?.[0] ?? 0) && p < (u?.[1] ?? L) && q > 0 && q < w; }));
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i]) assert.ok(!inHut(st.v_xy[2 * i], st.v_xy[2 * i + 1]), `tree ${st.v_xy[2 * i]} ${st.v_xy[2 * i + 1]}`); for (let i = 0; i < B.f_k.length; i++) assert.ok(!inHut(st.f_xy[2 * i], st.f_xy[2 * i + 1]), `${st.furn[B.f_k[i]]} ${st.f_xy[2 * i]} ${st.f_xy[2 * i + 1]}`); for (let i = 0; i < st.c_a.length; i++) assert.ok(!inHut(st.c_xy[2 * i], st.c_xy[2 * i + 1]), `car ${st.c_xy[2 * i]} ${st.c_xy[2 * i + 1]}`);
});
test('the tables name every form once', () => { assert.equal(new Set(YARDFORMS).size, Object.keys(YARDS).length + Object.keys(BLOCKS).length); });
