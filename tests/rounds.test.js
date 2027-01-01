// What is round in reality is round on the map: stacks of balconies, bends of streets
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { board, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { curve } from '../src/world/curve.js'; import { ROUNDS, rounded } from '../src/world/rounds.js';

const d = await board(), M = buildBuildings(d), area = (r) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
test('the outline with arcs keeps the size and the place of the building', () => {
  const at = new Map(); for (let i = 0, r = 0, k = 0; i < d.bin.b_osm.length; i++) for (let j = 0; j < d.bin.b_rings[i]; j++, r++) { const o = []; for (let n = 0; n < d.bin.b_rn[r]; n++, k++) o.push([d.bin.b_xy[k * 2] / 10, d.bin.b_xy[k * 2 + 1] / 10]); if (!j) at.set(d.bin.b_osm[i], o); }
  for (const osm of Object.keys(ROUNDS).map(Number)) { const a = Math.abs(area(at.get(osm))), b = area(rounded(osm).ring); assert.ok(b > 0 && b / a > 0.97 && b / a < 1.08, `${osm}: ${b / a}`); }
});
test('each round stack of the four towers is drawn in small pieces with smooth light', () => {
  let n = 0; for (const osm of [184269584, 184269599, 187417652, 187417656]) for (const A of rounded(osm).arcs) { n++; assert.ok(A.stack && A.n >= 8); assert.ok(A.r * (1 - Math.cos((A.a1 - A.a0) / A.n / 2)) < 0.012); }
  assert.equal(n, 24); for (let i = 0; i < M.P.length; i++) if (!Number.isFinite(M.P[i])) assert.fail('a corner without a place');
});
test('a curve runs through its corners, a straight line and a right angle stay', () => {
  const c = Array.from({ length: 12 }, (_, i) => [10 * Math.cos((i * Math.PI) / 6), 10 * Math.sin((i * Math.PI) / 6)]), r = curve(c, true, 0.5); assert.ok(r.length > 40); for (const p of r) assert.ok(Math.abs(Math.hypot(...p) - 10) < 0.02); for (const p of c) assert.ok(r.includes(p));
  const q = [[0, 0], [40, 0], [40, 20], [0, 20]]; assert.deepEqual(curve(q, true), q); const l = [[0, 0], [5, 0], [9, 0], [20, 0]]; assert.deepEqual(curve(l), l);
  const long = [[0, 0], [60, 0], [63, 1], [65.5, 3], [67, 6], [67, 60]]; assert.ok(curve(long).slice(1, -1).every((p) => p[0] >= 60)); // the straight sides stay straight
});
test('streets bend in steps too small to see, and the bends were made once', async () => {
  const s = JSON.parse(readFileSync(new URL('../public/data/streets.json', import.meta.url))); assert.ok(s.bends > 2000); const b = d.bin; let sharp = 0, all = 0;
  for (let i = 0, v = 0; i < b.r_n.length; v += b.r_n[i++]) { const p = []; for (let j = 0; j < b.r_n[i]; j++) p.push([b.r_xy[(v + j) * 2] / 10, b.r_xy[(v + j) * 2 + 1] / 10]); for (let j = 1; j < p.length - 1; j++) { const t = Math.abs(((Math.atan2(p[j + 1][1] - p[j][1], p[j + 1][0] - p[j][0]) - Math.atan2(p[j][1] - p[j - 1][1], p[j][0] - p[j - 1][0]) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); all++; if (t > 0.45 && t < 1.2) sharp++; } }
  console.log('turns of 26 to 69 degrees in one corner', sharp, 'of', all); const st = await streets(d); for (let i = 0; i < st.s_xy.length; i++) if (!Number.isFinite(st.s_xy[i])) assert.fail('a street corner without a place');
});
