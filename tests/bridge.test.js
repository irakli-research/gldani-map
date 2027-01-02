import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { east, west, ramp, holes, OPEN, GAPS, LAMPS, WEST, TOPS } from '../src/bridge/form.js'; import { shell, SHELL_TOP } from '../src/bridge/shell.js'; import { OWL, SHEET } from '../src/bridge/mural.js'; import { Rig } from '../src/ui/camera.js';

const d = await board(), model = buildBuildings(d, json('blocks')), of = (f) => model.list.find((b) => b.model?.form === f), parts = { dkd: east().k, dkdwest: west().k, dkdramp: ramp().k, shell: shell().k };
const zs = (k) => k.p.filter((_, i) => i % 3 === 2);

test('the bridge building and the unfinished one are sound meshes on their footprints', () => {
  for (const [f, k] of Object.entries(parts)) { assert.ok(k.p.every(Number.isFinite) && k.u.every(Number.isFinite), f); assert.ok(k.i.every((i) => i < k.v) && k.i.length % 3 === 0, f); assert.ok(k.v < 65536, f); assert.ok(of(f), f); assert.ok(of(f).bb.every(Number.isFinite)); }
  for (const f of ['dkd', 'dkdwest', 'dkdramp', 'shell']) { const { bb, model: m } = of(f), k = parts[f]; let x0 = 1e9, x1 = -1e9; for (let i = 0; i < k.p.length; i += 3) { const x = m.x + k.p[i] * Math.cos(m.a) - k.p[i + 1] * Math.sin(m.a); x0 = Math.min(x0, x); x1 = Math.max(x1, x); } assert.ok(x0 > bb[0] - 9 && x1 < bb[2] + 9, `${f}: ${x0} ${x1} against ${bb}`); }
  assert.ok(Math.max(...zs(parts.shell)) < SHELL_TOP() + 2.2); assert.equal(of('shell').floors, 2); assert.ok(!of('shell').info.people);
});
test('both avenues pass under the building, nothing stands in the lanes', () => {
  const W = 5.25; for (const [f, c] of [['dkd', 0], ['dkdwest', WEST]]) { const k = parts[f], m = of(f).model, base = Math.max(...Array.from({ length: 60 }, (_, i) => d.ground(m.x + c + ((i % 3) - 1) * W, m.y + (i / 59) * 24))) - m.z; for (let i = 0; i < k.i.length; i += 3) { const t = [0, 1, 2].map((q) => k.i[i + q] * 3), at = (a) => t.map((q) => k.p[q + a]), x = at(0), z = at(2); if (Math.max(...x) < c - W || Math.min(...x) > c + W || Math.min(...z) > base + 4.1 || Math.max(...z) < base - 0.2) continue; assert.fail(`${f}: a part in the road at ${x.map((v) => v.toFixed(1))} ${z.map((v) => v.toFixed(1))}`); } }
  for (const [f, x, y] of [['dkd', -6, -372], ['dkdwest', -117, -372]]) { const b = of(f), u = b.under(x, y); assert.equal(model.grid.at(x, y), b); assert.ok(u > d.ground(x, y) + 4.4, `${f} ${u - d.ground(x, y)}`); assert.ok(b.over(x, y) > u + 6); } assert.equal(of('dkd').under(30, -372), null); assert.equal(of('dkdramp').under(90, -380), null);
  GAPS.forEach(([x0, , x1], i) => { const f = ['dkd', 'dkdwest'][i], m = of(f).model; for (const x of [x0 + 0.2, x1 - 0.2]) assert.ok(OPEN[f](x - m.x) != null, `${f} ${x}`); for (const [u, v] of LAMPS[f]) assert.ok(m.x + u > x0 && m.x + u < x1 && v > 0 && v < 25); });
});
test('on foot one can go under the bridge, not through its walls', () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const w = { d: { ...d, inside: () => true, lakes: [] }, model, view: { az: 0, el: 20, x: 0, y: 0, z: 0, dist: 50 }, eye: [0, 0, 0], e: { cam: { fov: 38 } } }, r = new Rig({ addEventListener() {} }, w); assert.equal(r.blocked(-6, -372), false); assert.equal(r.blocked(-117, -372), false); assert.equal(r.blocked(30, -372), true);
});
test('the eyes of the owl are two of the round windows', () => { const [x] = OWL, h = holes(); assert.ok(h.some((u) => Math.abs(u - x + 0.99) < 0.02) && h.some((u) => Math.abs(u - x - 0.99) < 0.02)); const { of: [x0, x1, z0, z1] } = SHEET.owl; assert.ok(x - 3 > x0 && x + 2.8 < x1 && z0 < 7 && z1 > 15.9); assert.ok(TOPS.dkd(0, 10) > TOPS.dkd(0, 0)); });

test('the yard between the avenues lies level above both streets, and the stair of the bridge building begins on it', () => {
  const g = (x, y) => d.ground(x, y); for (const x of [-85, -62, -40]) for (const y of [-388, -400, -412]) assert.ok(Math.abs(g(x, y) - 66.4) < 0.7, `${x} ${y} ${g(x, y)}`); assert.ok(g(-62, -400) - g(-10, -400) > 6 && g(-62, -400) - g(-113, -400) > 4);
  const z = of('dkdwest').model.z; assert.ok(Math.abs(z + 6.75 - g(-56, -397)) < 0.35); const k = parts.dkdwest; let top = 0; for (let i = 0; i < k.p.length; i += 3) if (Math.abs(k.p[i] + 50) < 1 && k.p[i + 1] < -8) top = Math.max(top, k.p[i + 2]); assert.ok(Math.abs(top - 17.05) < 0.1, `crest of the arch ${top}`);
});
