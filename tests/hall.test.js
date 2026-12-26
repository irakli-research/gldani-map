import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { FLOOR, HALL, PLAN, hall, hallTop } from '../src/hall/form.js'; import { HALL_LAMPS } from '../src/hall/index.js';
import { BAYS, BERTHS, CARS, CAST_FS, EDGE, END, ISLES, LOT, SURFACES, TIP, berth, marks, onLot, settle } from '../src/hall/place.js'; import { Transit } from '../src/live/transit.js';

const d = await board(), model = buildBuildings(d, json('blocks')), b = model.list.find((q) => q.model?.form === 'hall'), G = (x, y) => d.ground(HALL[0] + x, HALL[1] + y) - FLOOR;
const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };

test('the Public Service Hall is a sound mesh on its footprint', () => {
  const { k, g } = hall(G); for (const m of [k, g]) { assert.ok(m.p.every(Number.isFinite) && m.n.every(Number.isFinite) && m.u.every(Number.isFinite)); assert.ok(m.i.length % 3 === 0 && m.i.every((i) => i < m.v)); assert.ok(m.v > 20 && m.v < 65536); }
  assert.equal(b.floors, 3); PLAN.forEach(([x, y]) => assert.ok(b.rings[0].some((p) => Math.hypot(p[0] - HALL[0] - x, p[1] - HALL[1] - y) < 0.2), `corner ${x} ${y}`)); assert.ok(Math.max(...k.p.filter((_, i) => i % 3 === 2)) < 19.6); assert.ok(hallTop(12, 10) > 16 && hallTop(8, -6) < 14.5 && hallTop(-10, -5) < 12.4);
  for (const [x, y] of CARS) assert.notEqual(model.grid.at(x, y), b, `${x} ${y}`); for (const l of HALL_LAMPS.hall) assert.ok(l.every(Number.isFinite) && l.length === 6);
});
test('bays, islands and marks fit the parking', () => {
  assert.equal(ISLES.length, BAYS.length + 1); BAYS.forEach((y, i) => assert.ok(Math.abs((ISLES[i] + ISLES[i + 1]) / 2 - y) < 0.05)); for (const { pts, w } of marks()) { assert.ok(w > 0.1 && pts.length > 1); for (const [x, y] of pts) assert.ok(inside(LOT, x, y) && x > TIP - 0.3 && x < END(y) + 0.6, `${x} ${y}`); }
  for (const { ring, kind } of SURFACES) assert.ok(ring.length > 2 && ring.every((p) => p.every(Number.isFinite)) && kind < 4); assert.ok(!/\/\//.test(CAST_FS)); for (const q of BERTHS) assert.ok(inside(LOT, q.x, q.y) && inside(LOT, q.x + 12, q.y) && !model.grid.at(q.x + 6, q.y));
});
test('street data: cars do not stand in each other, nothing stands where buses drive', async () => {
  const st = settle(await streets(d)), B = st.bin, C = Array.from(st.c_a, (a, i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1], a]).filter(([x, y]) => x > 150 && x < 330 && y > 1000 && y < 1076); assert.ok(C.length >= CARS.length); C.forEach((p, i) => C.slice(0, i).forEach((q) => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.3, `${p} ${q}`))); assert.ok(!C.some((c) => inside(LOT, c[0], c[1])));
  assert.equal(st.f_xy.length, B.f_k.length * 2); assert.equal(st.f_a.length, B.f_k.length); assert.equal(B.f_h.length, B.f_k.length); for (let i = 0; i < B.f_k.length; i++) assert.ok(!inside(LOT, st.f_xy[i * 2], st.f_xy[i * 2 + 1])); for (let i = 0; i < B.v_k.length; i++) if (inside(LOT, st.v_xy[i * 2], st.v_xy[i * 2 + 1])) assert.equal(B.v_h[i], 0);
  assert.equal(B.l_n.length, B.l_k.length); assert.equal(B.l_n.reduce((a, n) => a + n, 0) * 2, st.l_xy.length); // no kerb across the way in
  for (let i = 0, v = 0; i < B.l_k.length; v += B.l_n[i++]) if (!B.l_k[i]) for (let j = 0; j + 1 < B.l_n[i]; j++) { const p = [0, 1, 2, 3].map((q) => st.l_xy[(v + j) * 2 + q]); for (let t = 0; t <= 1; t += 0.05) { const x = p[0] + (p[2] - p[0]) * t, y = p[1] + (p[3] - p[1]) * t; assert.ok(!(y > 1043 && y < 1059 && x > 312 && x < 330), `kerb at ${x} ${y}`); } }
});
test('standing buses reported on the parking get a bay each, others stay where they are', () => {
  const line = [[330, 1000], [330, 1070], [240, 1078]], T = new Transit({ stops: [['1:1', 'a', 'a', 240, 1071.6, ['308']]], routes: [{ ref: '308', stops: [0], line: [line], b: 'x' }], inside: () => true }, { bearing: 0 }, ''), R = T.routes.get('308'), at = (id, x, y, q = {}) => T.fix(id, R, x, y, { heading: null, dir: 0, next: null, ...q }, 0);
  for (const id of ['a', 'b', 'c', 'd']) at(id, 289.4, 1051); const L = T.now(1e6, () => 0), P = L.map((v) => `${v.x} ${v.y}`); assert.equal(new Set(P).size, 4); for (const v of L) { assert.ok(v.bay && BAYS.includes(v.y) && Math.abs(v.a - Math.PI) < 1e-6 && v.stop === null); assert.ok(Math.hypot(v.x - 289.4, v.y - 1051) < 16); }
  at('e', 274.9, 1075.4); at('f', 322.7, 1039.1); for (const id of ['e', 'f']) assert.equal(T.v.get(id).bay, null); at('a', 300, 1040, { heading: 270 }); const a = T.now(1e6, () => 0).find((v) => v.id === 'a'); assert.ok(!a.bay && Math.hypot(a.x - 300, a.y - 1040) < 0.1); assert.ok(onLot(260, 1040) && !onLot(EDGE(1040), 1040) && berth(262, 1057, new Set()).y === 1057.5);
});
