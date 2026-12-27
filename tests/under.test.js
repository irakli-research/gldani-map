import { test } from 'node:test'; import assert from 'node:assert/strict'; import { board } from './node-data.js'; import { loadWalks } from '../src/data.js'; import { S, form, railing } from '../src/under/form.js'; import { AXIS, CORNERS, END, FLOOR, FORK, HALF, HIGH, LIP, PIT, RING, STEPS, TOP, TREAD, WAYS, bars, branch, deep, descend, floorAt, foot, gone, inPit, into, level, out, ray, right, riser, stair, stops } from '../src/under/place.js';
import { Walks } from '../src/crowd/walks.js';

const d = await board(), g = d.ground, near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m ?? ''} ${a} ${b}`);
/** Walks from o to a place in small steps by the rules of the walking view; false where something stops the walker */
const go = (o, [x, y]) => { for (let i = 0; i < 4000; i++) { const dx = x - o.x, dy = y - o.y, L = Math.hypot(dx, dy); if (L < 0.3) return true; const X = o.x + (dx / L) * 0.1, Y = o.y + (dy / L) * 0.1; if (bars(o, X, Y)) return false; const z = foot(o, true) ?? g(o.x, o.y); o.x = X; o.y = Y; const n = foot(o, true) ?? g(X, Y); if (o.z != null) near(z, n, 0.12, 'a jump under the feet'); o.z = n; } return false; };

test('the opening lies on the paving, is convex, and shader and script agree on where it is', () => {
  for (let i = 0; i < 5; i++) { const [a, b, c] = [0, 1, 2].map((e) => RING[(i + e) % 5]); assert.ok((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < 0, `corner ${i}`); assert.ok(Math.abs(deep(...a)) < 1e-6); }
  const [mx, my] = PIT.match(/p-vec2\(([-\d.]+),([-\d.]+)\)/).slice(1).map(Number), sides = [...PIT.matchAll(/dot\(q,vec2\(([-\d.]+),([-\d.]+)\)\) > ([-\d.]+)/g)].map((m) => m.slice(1).map(Number)); assert.equal(sides.length, 5);
  for (let x = -8; x < 20; x += 0.7) for (let y = -1378; y < -1354; y += 0.7) assert.equal(inPit(x, y), sides.every(([a, b, c]) => (x - mx) * a + (y - my) * b > c) && Math.abs(x - mx) + Math.abs(y - my) <= 20, `${x} ${y}`); assert.ok(LIP.every(([x, y]) => !inPit(x, y) || deep(x, y) < 0.11));
});
test('26 steps lead from the pavement down to a level floor, each as high as a step is', () => {
  for (const u of [-2.9, 0, 3, 7]) { near(level(u, 0), g(...out(u, TOP)), 0.03, 'top step and pavement'); for (let k = 1; k <= STEPS; k++) { const h = level(u, k - 1) - level(u, k); assert.ok(h > 0.13 && h < 0.17); } near(level(u, STEPS), FLOOR, 1e-9); }
  assert.ok(riser(STEPS) < END); near(riser(2) - riser(1), TREAD, 1e-9); for (let t = 0; t < 9.3; t += 0.01) { assert.ok(Math.abs(level(0, gone(t, true)) - level(0, gone(t))) < 0.16); near(level(0, gone(t, true)), level(0, gone(t + 0.01, true)), 0.02); }
});
test('one can walk down, to both far doors and up again, and over no wall or railing', () => {
  const o = { x: 7, y: -1360 }, [mall, gob] = [WAYS[2], WAYS[1]].map((w) => [0, 1].map((e) => FORK[e] + w.d[e] * (w.L - 0.9)));
  for (const p of [out(AXIS, 1), out(AXIS, END + 0.3), FORK]) assert.ok(go(o, p), `${p}`); assert.ok(o.low); near(o.z, FLOOR, 1e-6); assert.ok(go(o, gob)); near(o.z, WAYS[1].z, 0.1); assert.ok(go(o, FORK) && go(o, mall) && go(o, FORK)); assert.ok(!go({ ...o }, [-10, -1360]), 'through the wall of the passage'); assert.ok(go(o, out(AXIS, END - 0.3)) && go(o, out(1, -2))); assert.ok(!o.low);
  for (const [a, b] of [[[-6, -1370], [2, -1366]], [[8, -1376], [8, -1367]], [[1, -1360], [4, -1366]], [[-6, -1360], [0, -1360]]]) assert.ok(!go({ x: a[0], y: a[1] }, b), `${a}`); assert.ok(stops(4, -1372.4)); assert.equal(foot({ x: 100, y: 100 }), null); assert.equal(bars({ x: 100, y: 100 }, 101, 100), null);
});
test('a tap below the street finds the floor, the steps or the way out', () => {
  const o = [...out(AXIS, END + 3), FLOOR + 1.68], to = (x, y, z) => { const v = [x - o[0], y - o[1], z - o[2]], l = Math.hypot(...v); return ray(o, v.map((q) => q / l), g); }, a = to(...FORK, FLOOR); near(Math.hypot(a.x - FORK[0], a.y - FORK[1]), 0, 0.5); near(a.z, FLOOR, 0.05); const b = to(...out(AXIS, 6), level(0, gone(6))); assert.ok(inPit(b.x, b.y)); assert.ok(to(...out(0, 1), 40).t > 0 || to(...out(0, 1), 40).z >= FLOOR);
});
test('shapes are whole, no wall leaves a gap at the fork, and steps cover the whole opening', () => {
  for (const k of [form(g), railing(g, true), railing(g, false)]) { assert.ok(k.p.every(Number.isFinite) && k.u.every(Number.isFinite)); assert.equal(k.p.length, k.v * 3); assert.ok(k.i.every((i) => i < k.v)); for (let i = 0; i < k.v; i++) near(Math.hypot(k.n[i * 4], k.n[i * 4 + 1], k.n[i * 4 + 2]), 127, 3); }
  const k = form(g), tri = []; for (let i = 0; i < k.i.length; i += 3) tri.push({ m: k.c[k.i[i] * 4 + 3], p: [0, 1, 2].map((e) => k.p.slice(k.i[i + e] * 3, k.i[i + e] * 3 + 3)) });
  const over = (m, x, y) => tri.filter((t) => m.includes(t.m)).flatMap(({ p: [a, b, c] }) => { const D = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(D) < 1e-9) return []; const u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / D, v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / D; return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? [a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v] : []; });
  for (let t = TOP + 0.05; t < END - 0.05; t += 0.17) for (let u = CORNERS[0][0] + 0.05; u < right(t) - 0.05; u += 0.4) { const p = out(u, t), z = over([S.tread, S.floor], ...p); assert.ok(z.length, `a hole at ${u} ${t}`); near(Math.max(...z), stair(...p), 0.17); }
  for (const w of WAYS) for (let s = 0; s < w.L - 0.5; s += 0.5) for (const o of [-1.8, 0, 1.8]) { const p = [0, 1].map((e) => FORK[e] + w.d[e] * s + [-w.d[1], w.d[0]][e] * o), f = over([S.floor], ...p), c = over([S.ceiling], ...p), z = floorAt(branch(...p)); assert.ok(f.length && c.length, `${s} ${o}`); near(f[0], z, 0.12); near(c[0], z + HIGH, 0.12); assert.ok(g(...p) - Math.max(...c) > 0.8, 'the ceiling is below the street'); } assert.ok(HALF > 1);
});
test('people on the streets go down the stairs and come out of the passage, and none walks up out of the lowest step', async () => {
  const W = descend(new Walks(await loadWalks(), d.meta)), w = W.ways.at(-1); assert.ok(w.low && w.doors.length === 1);
  const s = W.near(4.1, -1363.9, 3, (q) => q.k === 4).w, low = W.nodes[w.a]; assert.ok(inPit(...low.p)); assert.deepEqual(new Set(low.ways), new Set([s, w])); for (let q = 0; q <= w.len; q += 0.5) { const p = w.at(q); assert.ok(inPit(p.x, p.y) || branch(p.x, p.y).o < HALF - 0.6, `${q}`); }
});
