// The ground around the shopping centre, the college and the swimming pool: grass on the banks, car parks with their lines, paths, and what has to give way.
// Laid out by eye after photographs and a satellite picture; the parked cars are made up, like all parked cars here.
import { COLLEGE, MARKET, POOL, college, market, pool } from './ground.js';
import { BOOTH, GATE as BAR, LOTLAMPS, STAIR } from './market.js';
import { FLAGS, POLES } from './college.js';
import { BLACK, BLUE, BOW, GATE } from './pool.js';

const { L, D } = MARKET, { hx: X, hy: Y } = COLLEGE, { W } = POOL;
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], ring = (ax, R) => R.map(([u, v]) => ax.from(u, v));
/** Rectangle with round corners about the middle */
const round = (hx, hy, r, n = 6) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => Array.from({ length: n + 1 }, (_, i) => { const t = (q + i / n) * Math.PI / 2; return [a * (hx - r) + r * Math.cos(t), b * (hy - r) + r * Math.sin(t)]; }));
const bow = (r) => Array.from({ length: 21 }, (_, i) => BOW.at(i / 20, r));
/** What is painted, in order: grass, asphalt, light slabs, concrete */
export const SURFACES = [
  // shopping centre: asphalt up to the wall, the bank below the street, pavement and grass along the side wall
  ['grass', ring(market, box(-6.1, -27.5, -0.3, D - 1))], ['asphalt', ring(market, [[-0.2, -31], [-0.2, 3.5], [L - 0.2, 3.5], [84.2, 1], [84.2, -10], [91.5, -12], [91.5, -22], [84.2, -24], [84.2, -31]])], ['concrete', ring(market, [[L, 3.5], [84.3, 1], [84.3, -9.6], [88.2, -9.6], [88.2, D], [L, D]])], ['grass', ring(market, box(L + 0.3, 20, 85.6, 45.6))], ['grass', ring(market, box(L + 0.3, 53.6, 85.6, D - 1))],
  // college: grass all round, slabs under the raised floor, paths, car parks on both sides
  ['asphalt', ring(college, box(-24, 26.5, 36, 41.5))], ['slabs', ring(college, box(-27, -42.5, 34, -24.6))], ['slabs', ring(college, [[X, -25], [X + 12, -25], [X + 12, 27], [X, 27]])], ['grass', ring(college, round(X + 5.4, Y + 5.2, 9))], ['grass', ring(college, box(-20, -46.8, 34, -42.5))], ['slabs', ring(college, round(X - 2.6, Y - 2.6, 7))],
  ['slabs', ring(college, [[-1.5, Y - 3], [8, Y - 3], [9, 27], [-2.5, 27]])], ['slabs', ring(college, [[-12, Y + 3.6], [22, Y + 3.6], [22, Y + 5.4], [-12, Y + 5.4]])], ['slabs', ring(college, [[-26, -Y - 1.4], [26, -Y - 1.4], [26, -Y - 2.6], [-26, -Y - 2.6]])],
  // swimming pool: asphalt round the bow and along the north side, a strip of slabs at the foot of the glass, grass to the south
  ['asphalt', ring(pool, [[-9.5, -21], [-9.5, 60], [W + 3, 60], [W + 3, 57], [-0.3, 57], [-0.3, 0], [W + 1, 0], [W + 1, -7], [W + 16, -9], [W + 16, -36], [-9.5, -36]])], ['concrete', ring(pool, [[-0.6, 0], [-0.6, -3.4], ...bow(1.1), [W + 0.6, -2.7], [W + 0.6, 0]])], ['grass', ring(pool, box(W + 0.4, -6, W + 6.5, 54))],
];
/** Lines of the bays, white */
export const LINES = [
  ...Array.from({ length: 30 }, (_, i) => 2.95 + i * 2.655).flatMap((u) => [[[u, -20.4], [u, -9.9]], [[u + 0.3, -30.6], [u + 0.3, -25.8]]]).concat([[[2.95, -15.1], [79.9, -15.1]]]).map((P) => ring(market, P)),
  ...Array.from({ length: 21 }, (_, i) => -18 + i * 2.6).map((u) => ring(college, [[u, 27.2], [u, 32]])), ...Array.from({ length: 20 }, (_, i) => -22 + i * 2.7).map((u) => ring(college, [[u, -31.6], [u, -26.8]])), ...Array.from({ length: 14 }, (_, i) => 3 + i * 2.7).map((u) => ring(pool, [[u, -24.6 + Math.max(0, u - 12) * 0.28], [u, -20 + Math.max(0, u - 12) * 0.28]])),
];
const Q = Math.PI / 2;
/** Cars added: along the wall of the shops with their noses to it, at the college, before the pool. [axes, u, v, turn] */
const CARS = [...[16.6, 19.3, 24.4, 27.1, 42.6, 45.3, 47.9, 50.7, 53.3, 56, 61.2, 63.9].map((u, i) => [market, u, -0.6 - 0.12 * (i % 3), i % 4 ? Q : -Q]), ...[-13.8, -3.2, 2, 4.6, 12.3, 20.1, 25.3].map((u, i) => [college, u + 0.75, 29.6, i % 3 ? Q : -Q]), ...[3.7, 6.4, 9.1, 14.5, 17.2].map((u, i) => [college, u, -29.2, i % 2 ? Q : -Q]), [pool, 4.35, -22.2, Q], [pool, 9.75, -22.3, -Q]];
/** Cypresses on the south side of the pool and a poplar in the car park: axes, u, v, kind, height, radius in decimetres */
const TREES = [...[-14, -9.5, -5, 1, 6.5, 12, 19, 26, 34, 43].map((v, i) => [pool, W + 4 + 1.2 * Math.sin(i * 2.4), v, 3, 95 + ((i * 37) % 40), 11]), [college, -16, -44.4, 0, 48, 14], [college, 6, -44.7, 0, 52, 15], [college, 16, -44.3, 0, 45, 13], [college, 28, -44.6, 0, 50, 14], [college, -21, 24.6, 0, 40, 12], [college, 27, 24.8, 0, 42, 12]];
const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
/** Things a car must keep clear of: [x, y, radius] */
export const POSTS = [...LOTLAMPS.map((p) => [...market.from(...p), 0.3]), [...market.from(...BOOTH), 1.9], ...[0, 1, 2, 3].map((i) => [...market.from(BAR[0], BAR[1] + i * 1.2), 0.5]), ...[...BLACK, ...BLUE, GATE].map((p) => [...pool.from(...p), 0.3]), ...[...FLAGS, ...POLES].map((p) => [...college.from(...p), 0.25])];
/** Taken by the three buildings with their aprons */
const TAKEN = [ring(market, box(-0.5, 3, L + 1.6, D + 0.5)), ring(college, round(X + 1.2, Y + 1.2, 3)), ring(pool, [[0, POOL.D], [0, 0], ...bow(0.6), [W, 0], [W, POOL.D]])], LOT = ring(market, box(-2, -45, 95, 3)), LANES = [ring(market, box(80.2, -25, 93, 3)), ring(market, box(0, -9.4, 84, -3.2)), ring(college, box(-3, 14, 9.5, 27))];

/** Takes trees and cars out of the way and puts in those that belong here */
export function clear(st) {
  const B = st.bin, join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; }, on = (x, y) => TAKEN.some((R) => inside(R, x, y)), near = (x, y, r) => POSTS.some((p) => Math.hypot(p[0] - x, p[1] - y) < p[2] + r);
  for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (on(x, y) || near(x, y, 1) || LANES.some((R) => inside(R, x, y))) B.v_h[i] = 0; }
  const parked = CARS.map(([ax, u, v, a]) => [...ax.from(u, v), a + (ax === market ? MARKET.a : ax === college ? COLLEGE.a : POOL.a)]), ends = (x, y, a) => [-1.6, 0, 1.6].map((t) => [x + Math.cos(a) * t, y + Math.sin(a) * t]);
  const keep = Array.from(st.c_a.keys()).filter((i) => { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1], E = ends(x, y, st.c_a[i]); return !E.some(([a, b]) => on(a, b) || near(a, b, 1.05) || LANES.some((R) => inside(R, a, b)) || parked.some((p) => ends(...p).some((q) => Math.hypot(q[0] - a, q[1] - b) < 2))); }) // and none in another: the data has a few doubles here
  { const near = keep.filter((i) => inside(LOT, st.c_xy[i * 2], st.c_xy[i * 2 + 1])), E = (i) => ends(st.c_xy[i * 2], st.c_xy[i * 2 + 1], st.c_a[i]), left = []; for (const i of near) if (left.some((j) => E(i).some((p) => E(j).some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.7)))) keep.splice(keep.indexOf(i), 1); else left.push(i); }
  st.c_xy = Float32Array.from([...keep.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]), ...parked.flatMap((p) => [p[0], p[1]])]); st.c_a = Float32Array.from([...keep.map((i) => st.c_a[i]), ...parked.map((p) => p[2])]);
  // lamps and other furniture that would stand in a building, on a stair or in the way in
  const steps = [market.from((STAIR.u0 + STAIR.u1) / 2, STAIR.v)], gone = new Set(), P = (i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]; for (let i = 0; i < B.f_k.length; i++) { const [x, y] = P(i); if (on(x, y) || steps.some((s) => Math.hypot(s[0] - x, s[1] - y) < 2.2) || inside(ring(market, box(84.4, -23, 96, -14.8)), x, y) || inside(ring(college, box(-24, 26.5, 36, 41.5)), x, y)) gone.add(i); }
  const left = Array.from(B.f_k.keys()).filter((i) => !gone.has(i)); st.f_xy = Float32Array.from(left.flatMap(P)); st.f_a = Float32Array.from(left.map((i) => st.f_a[i])); B.f_k = B.f_k.constructor.from(left.map((i) => B.f_k[i])); B.f_h = B.f_h.constructor.from(left.map((i) => B.f_h[i]));
  const T = TREES.map(([ax, u, v, ...r]) => [...ax.from(u, v), ...r]); st.v_xy = join(st.v_xy, T.flatMap((t) => [t[0], t[1]])); B.v_k = join(B.v_k, T.map((t) => t[2])); B.v_h = join(B.v_h, T.map((t) => t[3])); B.v_r = join(B.v_r, T.map((t) => t[4]));
  return st;
}
