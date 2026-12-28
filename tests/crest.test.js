// The side street that climbs by the footbridge over Vekua street, and the way for people on foot behind the row of shops.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js'; import { loadWalks } from '../src/data.js'; import { FOOT, STEPS, Walks } from '../src/crowd/walks.js'; import { PARTS } from '../src/walkway/place.js';
import { CARS, DOORS, PLAIN, ROUTE, STAIRS, STALLS, TREES, market, steps } from '../src/rows/crestplace.js'; import { climb } from '../src/rows/crest.js'; import { LANDING, PLANTERS, redterrace } from '../src/rows/redterrace.js'; import { petshop } from '../src/rows/petshop.js'; import { placeShops } from '../src/shops/place.js'; import { buildBuildings } from '../src/world/buildings.js'; import { DOOR, PICTURE, PIERS, START } from '../src/rows/redfront.js'; import { SVAN } from '../src/rows/svanmural.js'; import { PAINT } from '../src/rows/kit.js'; import { WALL } from '../src/rows/vetclinic.js'; import { S } from '../src/rows/kit.js';

const d = await board(), st = await streets(d);
test('the street climbs from the crossing, and the footbridge comes down on it', () => {
  const z = (x) => d.ground(x, -902); assert.ok(z(10) - z(-3) > 2.8, `${z(-3)} to ${z(10)}`); for (let x = -3; x < 9; x++) assert.ok(z(x + 1) > z(x) - 0.02 && z(x + 1) - z(x) < 0.45, `even at ${x}`);
  const p = PARTS.find((q) => q.steps === 17); assert.ok(Math.abs(d.ground(p.b[0] + 0.3, p.b[1]) - p.z[1]) < 0.4, `${d.ground(p.b[0] + 0.3, p.b[1])} below ${p.z[1]}`);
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
test('the painted wall before the clinic stands free: ground at its foot, a level yard behind it, no parked car in front', () => {
  for (const [a, b, h] of [[...WALL.long, 1.5], [...WALL.short, 1.58]]) for (let y = b + 0.1; y < a; y += 0.5) { const f = d.ground(WALL.x - 0.4, y - 900), z = WALL.top - f; assert.ok(z > h - 0.35 && z < h + 0.3, `${z.toFixed(2)} m of wall at ${y - 900}`); const g = d.ground(WALL.x + 1.2, y - 900); assert.ok(y < b + 1 || y > a - 1 || /* the steps beside it are cut into the yard */ Math.abs(g - WALL.top) < 0.4, `yard at ${g.toFixed(2)} behind ${y - 900}`); }
  const { k } = climb((x, y) => d.ground(x, y - 900)), Q = []; for (let i = 0; i < k.v; i += 1) if ((k.c[i * 4 + 3] & 63) === S.picture && !k.c[i * 4] && Math.abs(k.p[i * 3] - WALL.x) < 0.02) Q.push(k.p[i * 3 + 1]); // paint, not a sign with a light of its own
  assert.equal(PAINT, '#000000'); for (const y of [...WALL.long, ...WALL.short]) assert.ok(Q.some((q) => Math.abs(q - y) < 0.03), `a picture ends at ${y - 900}`);
  for (let i = 0; i < st.c_a.length; i++) { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1]; assert.ok(!(x > -2 && x < WALL.x + 5 && y > -894 && y < -881), `a car at ${x.toFixed(1)}, ${y.toFixed(1)}`); }
});
test('the painting of Svaneti on the red house: its measured size, on the street front, paint and not a sign, nothing parked before it', () => {
  const [x, y] = [3.6, -870.2], { k } = redterrace((u, v) => d.ground(x + v, y - u) - 44), T = []; for (let i = 0; i < k.v; i += 4) if ((k.c[i * 4 + 3] & 63) === S.picture) { const P = [0, 1, 2, 3].map((j) => k.p.slice((i + j) * 3, (i + j) * 3 + 3)); if (Math.abs(P[0][1] + 0.006) < 1e-4) T.push({ P, lit: k.c[i * 4] }); }
  const m = T.find(({ P }) => Math.abs(P[1][0] - P[0][0] - SVAN[0] / 100) < 0.01 && Math.abs(P[2][2] - P[1][2] - SVAN[1] / 100) < 0.01); assert.ok(m, 'it is there'); assert.equal(m.lit, 0, 'no light of its own'); assert.ok(PIERS[2] < PICTURE.x[0] && PIERS[4] > PICTURE.x[1] - 0.2, 'under the piers it is under on the photograph');
  for (let u = PICTURE.x[0]; u < PICTURE.x[1]; u += 0.5) { const g = d.ground(x - 0.4, y - u); assert.ok(g > PICTURE.z[0] - 0.5 && g < PICTURE.z[0] + 0.25, `ground at ${g.toFixed(2)} below ${PICTURE.z[0]}`); }
  for (let i = 0; i < st.c_a.length; i++) { const a = st.c_xy[i * 2], b = st.c_xy[i * 2 + 1]; assert.ok(!(a > -2 && a < x && b < y - PICTURE.x[0] + 2 && b > y - PICTURE.x[1] - 2), `a car at ${a.toFixed(1)}, ${b.toFixed(1)}`); }
});
test('the entrance of the red house: a door in its northern bay, a landing before it, a stair that ends on the ground clear of the painting', () => {
  const [x, y] = [3.6, -870.2], g = (u, v) => d.ground(x + v, y - u), { a, b, out, z, foot, low, n } = LANDING; assert.ok(PIERS[0] < DOOR[0] && DOOR[1] < PIERS[1] && a < DOOR[0] && START < a, 'between the first two piers, over the landing'); assert.ok(foot < PICTURE.x[0] - 0.5, 'the stair leaves the painting free');
  for (const v of [-0.1, -out]) assert.ok(Math.abs(g(foot, v) - low) < 0.25, `ground at ${g(foot, v).toFixed(2)} under a stair that ends at ${low}`); assert.ok((z - low) / n > 0.13 && (z - low) / n < 0.18 && (foot - b) / n > 0.24, 'steps one can walk on');
  for (const [u, v] of PLANTERS) { assert.ok(u < PICTURE.x[0] - 0.3 && v < -out - 0.4, 'a planter before the painting or on the stair'); assert.ok(x + v > -2.2, 'a planter in the way of people on foot'); }
});
test('at night the name of the restaurant and the boards of the pet shop shine, and neither house gets a second front by rule', () => {
  const lit = (k, z0, z1) => { let c = 0; for (let i = 0; i < k.v; i += 4) if ((k.c[i * 4 + 3] & 63) === S.picture && Math.min(k.p[i * 3 + 2], k.p[i * 3 + 8]) > z0 - 44.05 && Math.max(k.p[i * 3 + 2], k.p[i * 3 + 8]) < z1 - 43.95) c = Math.max(c, k.c[i * 4]); return c; };
  const { k } = redterrace((u, v) => d.ground(3.6 + v, -870.2 - u) - 44), { k: q } = petshop((u, v) => d.ground(-1.75 + v, -844.5 - u) - 44); assert.ok(lit(k, 48.89, 49.57) > 200, 'the name board'); assert.ok(lit(q, 46.07, 47.61) > 20, 'the boards of the pet shop'); assert.equal(lit(q, 47.9, 50.1), 0, 'the pink boards');
  const m = buildBuildings(d, json('blocks')), P = json('places').p, ours = ['redterrace', 'petshop'], own = P.filter((p) => ours.includes(m.grid.at(p.x, p.y)?.model?.form)); assert.equal(own.length, 2); const F = placeShops(P, m, d.ground); for (const f of F) assert.ok(!own.includes(f.p) && !ours.includes(f.b?.model?.form), f.p.id);
});
