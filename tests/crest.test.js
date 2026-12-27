// The side street that climbs by the footbridge over Vekua street, and the way for people on foot behind the row of shops.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, streets } from './node-data.js'; import { loadWalks } from '../src/data.js'; import { FOOT, STEPS, Walks } from '../src/crowd/walks.js'; import { PARTS } from '../src/walkway/place.js';
import { CARS, DOORS, PLAIN, ROUTE, STAIRS, STALLS, TREES, market, steps } from '../src/rows/crestplace.js';

const d = await board(), st = await streets(d);
test('the street climbs from the crossing, and the footbridge comes down on it', () => {
  const z = (x) => d.ground(x, -902); assert.ok(z(10) - z(-3) > 2.8, `${z(-3)} to ${z(10)}`); for (let x = -3; x < 9; x++) assert.ok(z(x + 1) > z(x) - 0.02 && z(x + 1) - z(x) < 0.45, `even at ${x}`);
  const p = PARTS.find((q) => q.steps === 16); assert.ok(Math.abs(d.ground(p.b[0] + 0.3, p.b[1]) - p.z[1]) < 0.4, `${d.ground(p.b[0] + 0.3, p.b[1])} below ${p.z[1]}`);
  for (const q of PLAIN) assert.ok(d.cross.some((c) => c[0] === q[0] && c[1] === q[1]), 'the crossing it stands for is in the data');
});
test('both stairs begin and end on the ground', () => { for (const { x, y, z } of STAIRS) { const m = (y[0] + y[1]) / 2; for (const i of [0, 1]) { const g = d.ground(x[i] + (i ? 0.4 : -0.4), m); assert.ok(Math.abs(g - z[i]) < 0.45, `${x[i]}: ${z[i]} on ${g}`); } assert.equal(steps(x[0] - 1, m), null); assert.ok(steps((x[0] + x[1]) / 2, m) > z[0]); } });
test('one can walk behind the row from the side street down to Vekua street, clear of the goods and of the trees', async () => {
  const W = new Walks(await loadWalks(), d.meta), was = W.ways.length; W.way(ROUTE, steps); const own = W.ways.slice(was).filter((w) => w.x === -1 && w.busy === ROUTE.busy && w.P.some((p) => p[1] < -905 && p[1] > -1022 && p[0] > -6 && p[0] < 9)); assert.ok(own.some((w) => w.k === FOOT) && own.some((w) => w.k === STEPS), own.map((w) => w.k).join());
  const deg = (i) => W.ways.filter((w) => !w.gone && (w.a === i || w.b === i)).length; for (const w of own) assert.ok(deg(w.a) > 1 && deg(w.b) > 1, 'no dead end');
  for (const w of own) if (w.k === FOOT) for (let s = 0; s < w.len; s += 1) for (const e of [1, -1]) { const q = W.spot(w, s, e, 0, {}); for (const p of STALLS) assert.ok(Math.hypot(q.x - (p.x - 1.05), q.y - p.y) > 0.8, `goods at ${p.y}`); for (const t of TREES) assert.ok(Math.hypot(q.x - t[0], q.y - t[1]) > 0.5, `tree at ${t[0]}, ${t[1]}`); }
});
test('those who sell are there by day and in dry weather, each at a place of their own', () => {
  assert.deepEqual([[8, 0], [12, 0], [18, 0], [19, 0], [12, 0.6]].map((q) => market(...q)), [false, true, true, false, false]); STALLS.forEach((p, i) => STALLS.slice(i + 1).forEach((q) => assert.ok(Math.abs(p.y - q.y) > 3.4, `${p.y} and ${q.y}`)));
  for (const [x, y] of DOORS) assert.ok(x > 4 && x < 6 && y > -1019 && y < -913); assert.ok(CARS.length && st.c_a.length);
});
