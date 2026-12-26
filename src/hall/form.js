// The Public Service Hall: three wings behind a cage of steel and expanded metal. Every measure of the street front was read from two photographs
// whose cameras were worked out first; heights were checked on the length of its shadow in a satellite picture. The sides that no photograph
// shows (south and west) are assumed. Axes: metres east and north of HALL, height above its floor.
import { ShapeUtils, Vector2 } from 'three';
import { Front, S as M, len } from '../mall/front.js';
import { size, tile } from './sheet.js';

/** Where the east wing meets the middle one, on the board, and its floor above the datum */
export const HALL = [198.8, 1057.9], FLOOR = 100.28;
/** Surfaces: those of the mall and a few of its own */
export const S = { ...M, plaster: 22, inner: 23, spot: 24, flood: 25, gold: 26, slab: 27 };
/** Surfaces one can see through */
export const G = { glass: 0, mesh: 1, rail: 2 };
const R = Math.PI / 180, E1 = 17, PHI = 40 * R, A1 = 1.5 * R, e = [Math.cos(PHI), Math.sin(PHI)], w = [0.726, -0.688], u = [-Math.cos(A1), -Math.sin(A1)];
/** Corners on the ground plan: the high east corner, the foot of its slanted wall, its back, south, south-west, north-west */
export const EAST = [E1 * e[0], E1 * e[1]], FOOT = [EAST[0] + w[0] * 6.2, EAST[1] + w[1] * 6.2], BACK = [EAST[0] + w[0] * 12, EAST[1] + w[1] * 12], SOUTH = [6.6, -15.7], SW = [-38.6, -17.1], NW = [u[0] * 38.7, u[1] * 38.7];
/** Outline for the map, in the order of the footprint it replaces */
export const PLAN = [SOUTH, BACK, EAST, [0, 0], NW, SW];
const HE = 19.3, HS = 13.9, HB = 7.3, X1 = 17.7, X2 = 18.6, ROOF = 13.6, STEEL = '#46494d', DARK = '#33363a', PLAS = '#b7aea3', RUST = '#4e3230', WHITE = '#e9e9e4', WARM = '#ffe2b4';
/** Roof over the middle and the west wing at a place x metres west of HALL: it falls to the west */
const roofAt = (x) => 12.3 - 0.066 * (x - 3), east = (x, y) => (SOUTH[0] * y - SOUTH[1] * x) > 0;
export const hallTop = (x, y) => { const s = x * e[0] + y * e[1], d = Math.abs(x * e[1] - y * e[0]); return s > 0 && s < E1 + 0.3 && d < 1 ? HS + ((HE - HS) * s) / E1 : east(x, y) ? ROOF + 0.5 : roofAt(-x); };

/** Clips a line p + t d to a convex outline; null when it misses */
function clip(P, p, d) { let a = -1e9, b = 1e9; for (let i = 0; i < P.length; i++) { const q = P[i], r = P[(i + 1) % P.length], n = [-(r[1] - q[1]), r[0] - q[0]], k = n[0] * d[0] + n[1] * d[1], h = n[0] * (q[0] - p[0]) + n[1] * (q[1] - p[1]); if (Math.abs(k) < 1e-9) { if (h > 0) return null; } else if (k > 0) a = Math.max(a, h / k); else b = Math.min(b, h / k); } return b - a < 0.12 ? null : [a, b].map((t) => [p[0] + d[0] * t, p[1] + d[1] * t]); }
/** Straight member of a flat frame, b wide and d deep, its face at y */
function bar(k, p, q, y, b, d, col, m = S.metal) { const L = len(p, q) || 1, n = [(-(q[1] - p[1]) / L) * (b / 2), ((q[0] - p[0]) / L) * (b / 2)], c = [[p[0] + n[0], p[1] + n[1]], [p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]]], P = (i, z) => [c[i][0], z, c[i][1]]; k.quad(P(0, y), P(1, y), P(2, y), P(3, y), col, m, undefined, [0, -1, 0]); k.quad(P(1, y + d), P(0, y + d), P(3, y + d), P(2, y + d), col, m, undefined, [0, 1, 0]); for (const [i, j] of [[1, 2], [3, 0]]) k.quad(P(i, y), P(i, y + d), P(j, y + d), P(j, y), col, m); }
/** Beam between two places in space */
function beam(k, a, b, r, col) { k.tube([a, b], r, 4, col, S.metal); }
/** The frame of a wing: posts, and two families of slanting members that meet on them. x0: a post, p: their distance, z0: a crossing on that post,
    fall: how far one family sinks from post to post, D: from crossing to crossing on a post */
function lattice(k, P, y, { x0, p, z0, fall, D, post = 0.15, thin = 0.085, col = STEEL }) {
  const xs = P.map((q) => q[0]), zs = P.map((q) => q[1]), n0 = Math.ceil((Math.min(...xs) - x0) / p), n1 = Math.floor((Math.max(...xs) - x0) / p), span = Math.max(...zs) - Math.min(...zs) + (n1 - n0 + 2) * (fall + D);
  for (let i = n0; i <= n1; i++) { const c = clip(P, [x0 + i * p, 0], [0, 1]); if (c) bar(k, c[0], c[1], y, post, 0.2, col); }
  for (let j = -Math.ceil(span / D); j <= Math.ceil(span / D); j++) for (const [d, g] of [[-fall, 0.03], [D - fall, 0.075]]) { const L = Math.hypot(p, d), c = clip(P, [x0, z0 + j * D], [p / L, d / L]); if (c) bar(k, c[0], c[1], y + g, thin, 0.07, col); }
}
/** Level or tilted sheet over an outline; z is a height or a function of the place */
function cover(k, R, z, col, m, down = false) { const f = typeof z === 'function' ? z : () => z, i0 = k.v; for (const [x, y] of R) k.vert([x, y, f(x, y)], [0, 0, down ? -1 : 1], col, m, x, y); for (const t of ShapeUtils.triangulateShape(R.map((p) => new Vector2(...p)), [])) k.i.push(...t.map((i) => i0 + i)); }
/** Wall with windows set back in it. W: [middle, foot, width, height] */
function windows(k, x0, x1, z0, z1, y, W, col, ref = 0.22, P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) {
  k.poly(P, y, col, S.plaster, W.map(([c, z, b, h]) => [[c - b / 2, z], [c + b / 2, z], [c + b / 2, z + h], [c - b / 2, z + h]])); for (const [c, z, b, h] of W) { const a = c - b / 2, q = c + b / 2; k.deep(1); k.quad([a, y, z], [a, y + ref, z], [a, y + ref, z + h], [a, y, z + h], DARK, S.metal); k.quad([q, y + ref, z], [q, y, z], [q, y, z + h], [q, y + ref, z + h], DARK, S.metal); k.quad([a, y + ref, z + h], [q, y + ref, z + h], [q, y, z + h], [a, y, z + h], DARK, S.metal); k.quad([a, y, z], [q, y, z], [q, y + ref, z], [a, y + ref, z], DARK, S.metal); k.deep(0); k.glaze(a, z, q, z + h, y + ref - 0.02, b > 1.4 ? 2 : 1, 1, '#6d7a80', S.glassDark); }
}
const lampRow = (k, L, y, r = 0.09, col = WARM) => { for (const [x, z] of L) { k.box(x - r, y - r, z, x + r, y + r, z + 0.07, DARK, S.metal, 'd'); k.quad([x - r, y + r, z], [x + r, y + r, z], [x + r, y - r, z], [x - r, y - r, z], col, S.spot); } };
/** A rounded shrub: r wide, h high */
function shrub(k, x, y, r, h, col) { const n = 9, m = 5, i0 = k.v; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + j * 0.35, b = (j / m) * 3.1416, q = 1 + 0.16 * Math.sin(i * 2.7 + j * 4.1), c = [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.sin(b), -Math.cos(b)]; k.vert([x + c[0] * r * q, y + c[1] * r * q, h / 2 + (c[2] * h * q) / 2], c, col, S.hedge, a * r, c[2] * h); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i0 + j * n + i, b = i0 + j * n + ((i + 1) % n); k.i.push(a, b, b + n, a, b + n, a + n); } }
/** Name or drawing from the sheet of this building */
function sign(k, name, x, z, y, { k: s = 1, thick = 0.14, col = '#ffffff', dim = 0, m = S.letter } = {}) { const [a, b] = size(name).map((v) => v * s), uv = tile(name), q = (d, c) => k.quad([x, y - d, z], [x + a, y - d, z], [x + a, y - d, z + b], [x, y - d, z + b], c, m + 64 * dim, uv); if (thick) for (const t of [0, 0.35, 0.7]) q(thick * t, '#8f9296'); q(thick, col); }

/** Lamps that throw light: feet of the slanted wall and the gallery of the east wing (metres in the axes of the model), orange */
const foot = (t) => [FOOT[0] * t - 0.13, FOOT[1] * t + 0.33], galleryAt = (s) => [e[0] * s + e[1] * 1.45, e[1] * s - e[0] * 1.45];
export const FLOODS = [...[0.2, 0.43, 0.65, 0.87].map((t) => [...foot(t), 0]), ...[12.4, 9.6, 6.8, 4.0, 1.35].map((s) => [...galleryAt(s), 8.68])];

export function hall(ground = () => 0) {
  const k = new Front(ground), g = new Front(ground), wall = (A, B) => { g.wall(A, B); return k.wall(A, B); }, home = () => { k.at(); g.at(); };
  // ================ east wing: x runs from its high corner to the middle wing
  wall(EAST, [0, 0]);
  { const T = (x) => HE + ((HS - HE) * x) / X2, foot_ = (x) => HB * (1 - x / X1), P = [[0, HB], [X1, 0], [X2, HS], [0, HE]];
    lattice(k, P, 0, { x0: 17 - 11.95, p: 1.15, z0: 16.55, fall: 0.58, D: 2.45 }); for (const [a, b, c] of [[P[3], P[2], 0.2], [P[0], P[1], 0.14], [P[1], P[2], 0.16]]) bar(k, a, b, -0.02, c, 0.24, STEEL); g.poly(P, -0.05, '#55595d', G.mesh);
    // the wall behind, its two rows of windows, the gallery between them and the roof over it
    const up = [13.8, 11.05, 8.2, 5.35, 2.7, 0.05].map((s) => [17 - s, 9.3, s === 11.05 ? 1.65 : 1.1, 2.2]), low = [10.95, 8.1, 5.25, 2.55, -0.05].map((s) => [17 - s, 4.93, 1.15, 2.2]);
    windows(k, 1.2, 18.4, -1, ROOF, 1.8, [...up, ...low], PLAS, 0.22, [[1.2, 4.72], [12.5, 0.02], [12.5, -1], [18.4, -1], [18.4, ROOF], [1.2, ROOF]]); // it ends where the slanted wall below meets it k.box(0.35, 0.35, 7.95, 18.3, 1.8, 8.6, '#a7a29a', S.slab, 'b'); k.box(0.3, 0.28, 12.9, 18.5, 1.8, ROOF + 0.35, '#8a8b8a', S.slab, 'b'); g.quad([15.9, 0.42, 8.6], [18.25, 0.42, 8.6], [18.25, 0.42, 9.6], [15.9, 0.42, 9.6], '#ffffff', G.rail); for (const z of [9.0, 9.45]) bar(k, [0.4, z], [15.9, z], 0.42, 0.03, 0.03, DARK);
    lampRow(k, [9.7, 6, 2.8, -0.4].map((s) => [17 - s, 12.83]), 0.95); // spots under the roof
    for (const s of [13.3, 7.2, 1.9, -1.45]) { const x = 17 - s; beam(k, [x, 0.12, T(x) - 0.75], [x + 0.35, 2.6, ROOF + 0.1], 0.13, RUST); beam(k, [x, 0.12, T(x) - 0.15], [x + 0.35, 3.4, ROOF + 0.1], 0.07, RUST); }
    for (let x = 2.4; x < 18; x += 3.45) for (const z of [4.4, 8.3]) if (z > foot_(x) + 0.4) beam(k, [x, 0.1, z], [x, 1.8, z], 0.05, STEEL); }
  home();
  { // the slanted wall under the cage: it leans out from its foot to the edge above; the sheet-metal end wall is cut along the same line
    const O = [e[0] * -0.7, e[1] * -0.7], q = 1.3 / HB, low = FOOT.map((v, i) => v - (EAST[i] - v) * q), o2 = O.map((v, i) => v - (EAST[i] * 0.02)); k.quad([...low, -1.3], [...o2, -1.3], [...O, 0.02], [...EAST, HB], '#a19c93', S.plaster, [[0, -1.3], [18, -1.3], [18, 0], [0, 9]]);
    const D = [w[0], w[1]], L = 12, at = (r, z) => [EAST[0] + D[0] * r, EAST[1] + D[1] * r, z], outer = [0.688, 0.726], V = [[0, HB], [6.2, 0], [6.2 + 1.1, -1.3], [L, -1.3], [L, ROOF + 0.4], [0, HE]];
    const face = (o, n, m, col) => { const i0 = k.v; for (const [r, z] of V) { const p = at(r, z); k.vert([p[0] + outer[0] * o, p[1] + outer[1] * o, z], n, col, m, r, z); } for (const t of ShapeUtils.triangulateShape(V.map((p) => new Vector2(...p)), [])) k.i.push(...t.map((i) => i0 + i)); }; face(0.18, [...outer, 0], S.long, '#c6cbcd'); face(-0.18, [-outer[0], -outer[1], 0], S.metal, '#777c80');
    V.forEach((p, i) => { const r = V[(i + 1) % V.length], a = at(...p), b = at(...r), s = (c, o) => [c[0] + outer[0] * o, c[1] + outer[1] * o, c[2]]; k.quad(s(a, -0.18), s(a, 0.18), s(b, 0.18), s(b, -0.18), '#8d9396', S.metal); });
    for (let r = 1.6; r < 11; r += 2.1) { const t = HE + ((ROOF + 0.4 - HE) * r) / L, a = at(r, ROOF), b = at(r, t - 0.1); if (t - ROOF > 0.8) beam(k, [a[0] - outer[0] * 0.3, a[1] - outer[1] * 0.3, ROOF], [b[0] - outer[0] * 0.3, b[1] - outer[1] * 0.3, b[2]], 0.07, STEEL); } }
  // back walls of the east wing
  wall(SOUTH, BACK); { const L = len(SOUTH, BACK), W = []; for (let i = 0; i < 6; i++) for (const z of [1.1, 5.2, 9.6]) if (!(z < 2 && i === 3)) W.push([2.4 + i * 3.7, z, 1.15, 2]); windows(k, 0, L, -1.5, ROOF + 0.5, 0, W, PLAS); k.box(12.7, -0.05, -0.4, 14.3, 0.02, 2.4, DARK, S.metal); k.box(12.4, -1.1, 2.6, 14.6, 0, 2.75, STEEL, S.metal); lampRow(k, [[13.5, 2.52]], -0.5); }
  // light stone at the joint of the two wings, leaning with them
  home(); { const a = [e[0] * -0.75, e[1] * -0.75], b = [e[0] * -1.75, e[1] * -1.75], c = [-0.62, -1.72], d = [-2.95, -1.78]; k.quad([a[0], a[1], -1], [c[0], c[1], -1], [d[0], d[1], 13.9], [b[0], b[1], 13.9], '#c2b8ab', S.plaster, [[0, -1], [1.6, -1], [1.6, 13.9], [0, 13.9]]); k.quad([b[0], b[1], 13.9], [d[0], d[1], 13.9], [0, -4, 13.9], [1.2, -1.6, 13.9], '#9b978f', S.concrete); k.quad([c[0], c[1], -1], [2, -6, -1], [2, -6, 13.9], [d[0], d[1], 13.9], '#b8afa4', S.plaster); }

  // ================ middle wing: a tall hall behind glass, the screen a step in front of it. x runs to the west
  wall([0, 0], NW);
  { const P = [[0.9, 0], [18.4, 0], [23.1, 12.05], [4.0, 13.35]], edge = (z) => 0.9 + 3.1 * (z / 13.35), Q = [[edge(2.95), 2.95], [5.95, 2.95], [5.95, 0], [18.4, 0], [23.1, 12.05], [4.0, 13.35]], Y = 1.6, top = (x) => 13.35 - 0.068 * (x - 4);
    lattice(k, [[edge(2.95), 2.95], [18.4 + 2.95 * 0.39, 2.95], [23.1, 12.05], [4, 13.35]], 0, { x0: 3.99, p: 1.17, z0: 12.62, fall: 0.078, D: 2.1 }); lattice(k, [[5.95, 0], [18.4, 0], [18.4 + 2.95 * 0.39, 2.95], [5.95, 2.95]], 0, { x0: 3.99, p: 1.17, z0: 12.62, fall: 0.078, D: 2.1 });
    for (const [a, b, c] of [[P[3], P[2], 0.18], [P[0], P[3], 0.16], [P[1], P[2], 0.16], [[5.95, 0.05], [18.4, 0.05], 0.1], [[5.95, 0], [5.95, 2.95], 0.12], [Q[0], [5.95, 2.95], 0.16]]) bar(k, a, b, -0.02, c, 0.22, STEEL); g.no = 1;
    // glass wall with its frame
    const lo = (z) => 0.62 + 2.3 * (z / 13.9), hi = (z) => 19.3 + 4.85 * (z / 12), gl = [[lo(0), 0], [hi(0), 0], [hi(10.4), 10.45], [lo(11.7), 11.75]]; g.poly(gl, Y, '#ffffff', G.glass); for (let x = 5.95; x < 24; x += 2.34) { const c = clip(gl, [x, 0], [0, 1]); if (c) bar(k, c[0], c[1], Y - 0.05, 0.07, 0.17, DARK); } for (const z of [1.45, 2.95, 4.3, 5.7, 7.1, 8.6, 10]) { const c = clip(gl, [6, z], [1, 0]); if (c) bar(k, z < 2.9 ? [5.95, z] : c[0], c[1], Y - 0.03, z === 2.95 || z === 4.3 ? 0.14 : 0.06, 0.12, DARK); }
    { const z = (x) => roofAt(x), a = 2.6, b = 24.2; for (const [y0, y1] of [[1.15, 1.6]]) { k.quad([a, y0, z(a) - 0.6], [b, y0, z(b) - 0.6], [b, y0, z(b)], [a, y0, z(a)], '#3a3d41', S.metal); k.quad([a, y1, z(a) - 0.6], [b, y1, z(b) - 0.6], [b, y0, z(b) - 0.6], [a, y0, z(a) - 0.6], '#4b4e52', S.metal); } for (const x of [6.4, 8.8, 11.7, 13.8, 16.2, 18.6, 20.7]) lampRow(k, [[x, z(x) - 0.69]], 1.36, 0.08); }
    for (const x of [4.8, 8.3, 11.8, 14.4, 17.5, 20.7]) { k.box(x - 0.16, 0.1, top(x) - 0.3, x + 0.16, 0.34, top(x) - 0.14, DARK, S.metal, 'd'); k.quad([x - 0.14, 0.32, top(x) - 0.31], [x + 0.14, 0.32, top(x) - 0.31], [x + 0.14, 0.12, top(x) - 0.31], [x - 0.14, 0.12, top(x) - 0.31], WARM, S.spot); }
    for (let x = 6.33; x < 22; x += 2.34) for (const z of [2.95, 7.1, 11]) if (x > edge(z) + 0.3 && x < 18.3 + z * 0.39) beam(k, [x, 0.15, z], [x, Y, z], 0.045, STEEL);
    // the name and the flower in front of the screen
    sign(k, 'flower', 8.4 - 1.32, 7.4 - 1.32, -0.1, { col: '#fdfdf6' }); sign(k, 'small', 10.62, 7.82, -0.1, { col: '#fdfdf6' }); sign(k, 'big', 10.62, 6.6, -0.1, { col: '#fdfdf6' });
    // entrance: black portal with a revolving door between white jambs
    { const a = 0.98, b = 5.4, h = 2.72; k.quad([0.55, 0.95, -0.4], [a, 0.95, -0.4], [a + 0.62, 0.95, 2.95], [1.17, 0.95, 2.95], WHITE, S.plain); k.quad([a, 0.95, -0.4], [a, 1.6, -0.4], [a + 0.62, 1.6, 2.95], [a + 0.62, 0.95, 2.95], WHITE, S.plain); k.box(b, 0.7, -0.4, 5.95, 1.7, 2.95, WHITE, S.plain, 'd'); k.box(a - 0.02, 0.85, h, b, 1.7, 2.95, '#17181a', S.metal); k.quad([a, 0.85, 2.71], [b, 0.85, 2.71], [b, 1.7, 2.71], [a, 1.7, 2.71], '#1f2022', S.metal);
      for (const x of [a + 0.05, 1.95, 4.65, b - 0.05]) bar(k, [x, 0], [x, h], 1.3, 0.09, 0.12, '#141517'); for (const [x0, x1] of [[a, 1.95], [4.65, b]]) { g.quad([x0, 1.36, 0.05], [x1, 1.36, 0.05], [x1, 1.36, h], [x0, 1.36, h], '#ffffff', G.glass); bar(k, [x0, 0.06], [x1, 0.06], 1.3, 0.1, 0.1, '#141517'); bar(k, [x0 + 0.6, 1.05], [x1 - 0.08, 1.05], 1.24, 0.04, 0.04, '#b9bcbe'); }
      const c = [3.3, 1.75], r = 1.28, ring = (z, r0 = r) => Array.from({ length: 25 }, (_, i) => [c[0] + Math.cos(i * 0.2618) * r0, c[1] + Math.sin(i * 0.2618) * r0, z]); k.tube(ring(2.42), 0.09, 4, '#141517', S.metal); k.tube(ring(0.04), 0.04, 4, '#3a3b3d', S.metal); cover(k, ring(2.5).slice(0, 24).map((p) => [p[0], p[1]]), 2.5, '#1a1b1d', S.metal); for (const t of [0.45, 1.5]) for (const s of [0, Math.PI]) { const p = [c[0] + Math.cos(t + s) * r, c[1] + Math.sin(t + s) * r]; k.box(p[0] - 0.05, p[1] - 0.05, 0, p[0] + 0.05, p[1] + 0.05, 2.4, '#141517', S.metal, 'du'); }
      for (let i = 0; i < 4; i++) { const t = 0.32 + i * 1.5708, p = [c[0] + Math.cos(t) * 1.18, c[1] + Math.sin(t) * 1.18]; beam(k, [p[0], p[1], 0.05], [p[0], p[1], 2.36], 0.03, '#141517'); g.quad([c[0], c[1], 0.1], [p[0], p[1], 0.1], [p[0], p[1], 2.34], [c[0], c[1], 2.34], '#ffffff', G.glass); beam(k, [c[0], c[1], 1.0], [p[0], p[1], 1.0], 0.025, '#b9bcbe'); } beam(k, [...c, 0], [...c, 2.4], 0.045, '#141517'); }
    // the hall inside: floor, gallery on columns, counters, round lamps
    { const a = 0.7, b = 21, y0 = Y + 0.02, y1 = 13.2, i = S.inner; k.quad([a, y0 - 0.7, 0.015], [b, y0 - 0.7, 0.015], [b, y1, 0.015], [a, y1, 0.015], '#938e86', i, [[0, 0], [20, 0], [20, 12], [0, 12]]); k.quad([a, y1, 0], [b + 1, y1, 0], [b + 1, y1, 10.4], [a, y1, 11.6], '#a9a49c', i); k.quad([a, y0, 0], [a, y1, 0], [a + 2.2, y1, 11.7], [a + 2.2, y0, 11.7], '#b3aea5', i); k.quad([19.6, y1, 0], [19.6, y0, 0], [23.6, y0, 10.3], [23.6, y1, 10.3], '#b3aea5', i); k.quad([a, y1, 11.62], [b + 3, y1, 10.18], [b + 3, y0 + 0.2, 10.18], [a, y0 + 0.2, 11.62], '#9a9792', i);
      k.quad([a, 6.4, 4.35], [b, 6.4, 4.35], [b, y1, 4.35], [a, y1, 4.35], '#b9b4aa', i); k.quad([a, y1, 4.0], [b, y1, 4.0], [b, 6.4, 4.0], [a, 6.4, 4.0], '#c4c0b8', i); k.quad([a, 6.4, 4.0], [b, 6.4, 4.0], [b, 6.4, 4.35], [a, 6.4, 4.35], '#f0eee8', i); k.quad([a, 9.6, 8.5], [b + 1, 9.6, 8.5], [b + 1, 9.6, 8.85], [a, 9.6, 8.85], '#f0eee8', i); k.quad([a, y1, 8.5], [b + 1, y1, 8.5], [b + 1, 9.6, 8.5], [a, 9.6, 8.5], '#c4c0b8', i); k.quad([a, 9.6, 8.85], [b + 1, 9.6, 8.85], [b + 1, y1, 8.85], [a, y1, 8.85], '#b9b4aa', i); for (const [y, z] of [[6.45, 5.35], [9.65, 9.85]]) { beam(k, [1.4, y, z], [b, y, z], 0.03, DARK); for (let x = 1.6; x < b; x += 1.6) beam(k, [x, y, z - 1], [x, y, z], 0.018, DARK); }
      for (const x of [6.2, 11.6, 17]) for (const y of [6.7, 11]) k.box(x - 0.22, y - 0.22, 0, x + 0.22, y + 0.22, 10.6, '#bdb9b1', i, 'du');
      for (const [p, q] of [[9.2, 11.15], [11.65, 14.0], [14.5, 15.9], [16.4, 18.1]]) { k.box(p, 3.2, 0, q, 3.32, 1.22, '#f4f4f0', i); k.box(p, 3.32, 0.68, q, 4.0, 0.74, '#dfe0dc', i); k.box(p + 0.5, 3.5, 0.8, p + 1.05, 3.54, 1.14, '#22262b', i); k.box(p + 0.45, 4.35, 0.42, p + 0.95, 4.85, 0.5, '#2c3a52', i); k.box(p + 0.45, 4.8, 0.5, p + 0.95, 4.87, 1.02, '#2c3a52', i); }
      for (const [p, q] of [[7.5, 9.3], [10.2, 12], [13, 14.8], [15.8, 17.6]]) { k.box(p, 8.6, 0, q, 8.72, 1.15, '#f4f4f0', i); k.quad([p + 0.1, 13.15, 2.3], [q - 0.1, 13.15, 2.3], [q - 0.1, 13.15, 3.3], [p + 0.1, 13.15, 3.3], '#5a94b8', S.spot + 64 * 2); } k.box(6.35, 2.6, 2.05, 6.95, 2.66, 2.35, '#2fae62', S.spot + 64 * 2);
      const round = (x, y, z, r = 0.26) => { const c = Array.from({ length: 10 }, (_, j) => [x + Math.cos(j * 0.6283) * r, y + Math.sin(j * 0.6283) * r]); cover(k, c, z, WARM, S.spot, true); }; for (let x = 2.6; x < 20; x += 2.35) { for (const y of [7.6, 10.2, 12.2]) round(x, y, 3.985); round(x + 1.1, 11.4, 8.485); round(x + 1.2, 4.2, roofAt(x + 1.2) - 0.92, 0.2); round(x + 0.5, 7.4, roofAt(x + 0.5) - 0.94, 0.2); }
    for (const [y, z0, z1] of [[9.4, 4.36, 7.6], [12.2, 8.86, 10.2]]) { for (let x = 2.8; x < 20.5; x += 3.3) { k.box(x, y, z0, x + 0.12, y + 0.1, z1, '#3c4043', i); k.box(x + 0.35, y, z0 + 0.02, x + 1.25, y + 0.06, Math.min(z0 + 2.2, z1), '#5a4a3c', i); } k.box(2.8, y, z1 - 0.12, 20.8, y + 0.1, z1, '#3c4043', i); k.quad([2.8, y + 0.12, z0], [20.8, y + 0.12, z0], [20.8, y + 0.12, z1], [2.8, y + 0.12, z1], '#77787a', i); }
      for (const x of [3.4, 5.1, 19]) k.box(x, 13.05, 0, x + 1, 13.12, 2.2, '#4d4238', i); k.box(6.8, 13.0, 0, 18.4, 13.1, 1.0, '#7c7466', i); for (const [x, y] of [[8.1, 5.6], [10.6, 5.6], [13.4, 5.6], [16.2, 5.6]]) for (let e = 0; e < 3; e++) { k.box(x + e * 0.56, y, 0.4, x + e * 0.56 + 0.5, y + 0.48, 0.46, '#2f3a47', i); k.box(x + e * 0.56, y + 0.42, 0.46, x + e * 0.56 + 0.5, y + 0.48, 0.9, '#2f3a47', i); }
    }
    g.poly(Q, -0.05, '#55595d', G.mesh); }
  // the dark joint to the west wing, some of its panes yellow
  { const a = (z) => 18.95 + 4.45 * (z / 12), b = (z) => 20.6 + 4.6 * (z / 12); for (let i = 0; i < 8; i++) { const z0 = i * 1.4, z1 = z0 + 1.4, col = ['#22262a', '#2a2e31', '#c98a1e', '#dba52a', '#caa53a', '#3a3f43', '#c9b45a', '#2a2e31'][i]; k.quad([a(z0), 1.45, z0], [b(z0), 1.45, z0], [b(z1), 1.45, z1], [a(z1), 1.45, z1], col, S.gold); bar(k, [a(z0), z0], [b(z0), z0], 1.36, 0.07, 0.1, DARK); } bar(k, [a(0) + 0.8, 0], [a(11.3) + 0.85, 11.3], 1.36, 0.06, 0.1, DARK); }

  // ================ west wing: the same cage, closed, around two rows of windows
  { const P = [[19.4, -0.6], [38.7, -0.6], [41.7, 10.5], [24.35, 12.2]], Y = 0.5, z = (x) => 12.2 - 0.098 * (x - 24.35); lattice(k, P, Y, { x0: 20.4, p: 1.17, z0: 11.4, fall: 0.115, D: 2.1 }); for (const [a, b, c, col] of [[P[3], P[2], 0.24, '#7d8386'], [P[0], P[3], 0.3, '#8b9194'], [P[1], P[2], 0.2, STEEL]]) bar(k, a, b, Y - 0.03, c, 0.3, col);
    const W = [23.7, 27.2, 30.8, 34.3, 37.7].flatMap((x) => [[x, 1.0, 1.1, 2.2], [x + 0.4, 5.55, 1.1, 2.2]]); windows(k, 20.3, 39.4, -1, 8.7, 2.4, W, PLAS); k.box(20.6, Y + 0.35, 4.0, 40, 2.4, 4.35, '#a7a29a', S.slab, 'b'); k.quad([23.2, 1.7, 8.7], [41, 1.7, 8.7], [41.2, 1.7, z(41.2) - 0.25], [24.2, 1.7, z(24.2) - 0.25], '#5b6064', S.long); k.quad([20.6, 2.4, 8.7], [41, 2.4, 8.7], [41, 1.7, 8.7], [20.6, 1.7, 8.7], '#8f8c86', S.slab); for (const x of [22, 25.5, 29, 32.6, 36.1, 38.6]) lampRow(k, [[x + 1, 8.6], [x, 3.9]], 1.95, 0.08);
    // its west end, leaning out over the lawn
    const q = [[38.7, Y], [41.7, Y], [41.5, 17.4], [38.5, 17.4]], V = (x, y, h) => [x, y, h]; k.quad(V(...q[3], -1.2), V(...q[0], -1.2), V(...q[1], 10.5), V(...q[2], 10.1), '#575c60', S.tall, [[0, -1], [17, -1], [17, 10.5], [0, 10.5]]); for (let i = 0; i <= 14; i++) { const t = i / 14, y = Y + 16.9 * t; beam(k, [38.72 - 0.2 * t + 0.12, y, -0.6], [41.72 - 0.2 * t + 0.12, y, 10.45 - 0.4 * t], 0.055, STEEL); }
    g.poly(P, Y - 0.05, '#5d6266', G.mesh); }
  // south wall
  wall(SW, SOUTH); { const L = len(SW, SOUTH), W = [], z = (x) => roofAt(38.6 - x); for (let i = 0; i < 12; i++) for (const h of [1.1, 5.4]) if (!(h < 2 && (i === 3 || i === 8))) W.push([2.2 + i * 3.7, h, 1.15, 2]); windows(k, 0, L, -1.5, 9.2, 0, W, PLAS); k.quad([0, 0, 9.2], [L, 0, 9.2], [L, 0, z(L) + 0.3], [0, 0, z(0) + 0.3], '#6c7074', S.long); for (const i of [3, 8]) { const x = 2.2 + i * 3.7; k.box(x - 0.8, -0.05, -0.6, x + 0.8, 0.02, 2.3, DARK, S.metal); k.box(x - 1.1, -1.1, 2.55, x + 1.1, 0, 2.7, STEEL, S.metal); lampRow(k, [[x, 2.47]], -0.5); } }

  // ================ roofs and what stands on them
  home(); { const z = (x) => roofAt(-x), P = [[SOUTH[0], SOUTH[1]], [0.4, -1.9], [-2.6, -1.45], [-24, -2.0], [-40.9, -3.2], [-41.2, -17.2]]; cover(k, P, (x) => z(x) - 0.02, '#8d8f8c', S.roof);
    cover(k, [[SOUTH[0], SOUTH[1]], BACK, [EAST[0] + w[0] * 1.8, EAST[1] + w[1] * 1.8], [1.6, -1.1], [-1.2, -1.9]], ROOF, '#93948f', S.roof); { const a = [0.2, -1.9], b = SOUTH; k.quad([a[0], a[1], 11.5], [b[0], b[1], 11.5], [b[0], b[1], ROOF + 0.4], [a[0], a[1], ROOF + 0.4], '#9a978f', S.plaster); }
    k.at(-13.3, -10.9, z(-13.3) - 0.1, 0.0); k.box(-5, -1, 0, 5, 1, 0.75, '#a9acac', S.metal, 'd'); for (let i = 0; i < 8; i++) k.quad([-4.8 + i * 1.21, -0.85, 0.77], [-3.7 + i * 1.21, -0.85, 0.77], [-3.7 + i * 1.21, 0.85, 0.77], [-4.8 + i * 1.21, 0.85, 0.77], '#5b6a72', S.coated, [[i, 0], [i + 1, 0], [i + 1, 1], [i, 1]]); for (const [x, y, l] of [[-20.6, -6.4, 4.2], [-23.2, -10.4, 3.8]]) { k.at(x, y, z(x) - 0.1, -1.05); k.box(-l / 2, -0.55, 0, l / 2, 0.55, 0.6, '#8f9292', S.metal, 'd'); k.quad([-l / 2 + 0.1, -0.45, 0.62], [l / 2 - 0.1, -0.45, 0.62], [l / 2 - 0.1, 0.45, 0.62], [-l / 2 + 0.1, 0.45, 0.62], '#4b5860', S.coated, [[0, 0], [3, 0], [3, 1], [0, 1]]); }
    k.at(); for (const [x, y, a, b, h, f] of [[9.5, 0.2, 3.6, 1.8, 1.9, 2], [12.8, 3.6, 3.4, 1.7, 1.8, 2], [11.2, -4.4, 2.6, 1.6, 1.6, 1], [15.4, -1.4, 2.2, 1.5, 1.5, 1], [8.2, -8.4, 2.8, 1.6, 1.7, 2]]) k.unit(x, y, ROOF, a, b, h, 40 * R, f); k.duct([[7.4, -2.2], [10.6, 0.9], [14.2, -3.2]], ROOF, 0.7, 0.6); k.duct([[9.2, -10.2], [12.9, -5.8]], ROOF, 0.6, 0.5); for (const [x, y] of [[4.2, -5.8], [6.4, -11.5]]) { k.at(x, y, ROOF); k.pole(0, 0, 0, 1.1, 0.16, 0.16, 8, '#a5a8a6', S.metal); k.at(); }
    for (const [x, y] of [[-8, -6], [-16.4, -14], [-30, -7.4], [-34, -13.2]]) k.unit(x, y, z(x) - 0.05, 1.5, 0.9, 1, 0, 1); }

  // ================ what stands before the building
  home(); const G0 = (x, y) => ground(x, y);
  { // white board with the name on a black foot, at the pavement
    const [x, y] = [-0.1, 13.2], h = G0(x, y); k.at(x, y, h, Math.PI); k.box(-0.52, -0.11, -0.3, 0.52, 0.11, 2.0, '#17191b', S.metal, 'd'); k.box(-0.54, -0.12, 2.0, 0.54, 0.12, 3.7, '#f2f3f1', S.plain); for (const f of [0, 1]) { k.at(x, y, h, f ? 0 : Math.PI); sign(k, 'board', -0.5, 2.08, -0.125, { thick: 0, m: S.picture }); } }
  { // the name in white letters on the lawn
    const s = 10.6, o = 0.75, p = [e[0] * s - 0.643 * o, e[1] * s + 0.766 * o]; k.at(p[0], p[1], G0(...p), PHI + Math.PI); const d = -0.05; k.box(-0.05, d, 0.0, 3.55, 0.06, 0.09, '#d5d8d8', S.metal); sign(k, 'flower', 0, 0.08, d, { k: 0.42, thick: 0.07 }); sign(k, 'small', 1.28, 0.72, d, { k: 0.5, thick: 0.07 }); sign(k, 'big', 1.28, 0.1, d, { k: 0.5, thick: 0.07 }); }
  for (const t of [0.2, 0.43, 0.65, 0.87]) { const p = foot(t), z = G0(...p); k.at(p[0], p[1], z, Math.atan2(FOOT[1], FOOT[0])); k.box(-0.2, -0.12, 0, 0.2, 0.12, 0.13, '#232426', S.metal, 'd'); k.quad([-0.18, -0.1, 0.135], [0.18, -0.1, 0.135], [0.18, 0.1, 0.15], [-0.18, 0.1, 0.15], '#ff6a2c', S.flood); }
  for (const s of [12.4, 9.6, 6.8, 4.0, 1.35]) { const p = galleryAt(s); k.at(p[0], p[1], 8.6, PHI); k.box(-0.18, -0.08, 0, 0.18, 0.08, 0.1, '#232426', S.metal, 'd'); k.quad([-0.16, -0.07, 0.105], [0.16, -0.07, 0.105], [0.16, 0.07, 0.105], [-0.16, 0.07, 0.105], '#ff6a2c', S.flood); }
  for (const [x, y, a] of BOLLARDS) { const z = G0(x, y); k.at(x, y, z, a); k.quad([-0.07, -0.05, -0.1], [0.07, -0.05, -0.1], [0.07, -0.32, 0.85], [-0.07, -0.32, 0.85], '#2a2c2e', S.metal); k.quad([0.07, 0.03, -0.1], [-0.07, 0.03, -0.1], [-0.07, -0.24, 0.85], [0.07, -0.24, 0.85], '#2a2c2e', S.metal); for (const s of [-0.07, 0.07]) k.quad([s, -0.05, -0.1], [s, 0.03, -0.1], [s, -0.24, 0.85], [s, -0.32, 0.85], '#2a2c2e', S.metal); k.quad([-0.07, -0.32, 0.85], [0.07, -0.32, 0.85], [0.07, -0.24, 0.85], [-0.07, -0.24, 0.85], '#2a2c2e', S.metal); k.quad([-0.045, 0.035, 0.12], [0.045, 0.035, 0.12], [0.045, -0.15, 0.78], [-0.045, -0.15, 0.78], WARM, S.spot + 64); }
  for (const [x, y] of [[-14.9, 3.8], [-14.5, 10.7]]) { const z = G0(x, y); k.at(x, y, z, 0.1); k.box(-0.42, -0.42, -0.1, 0.42, 0.42, 0.62, '#6b4a38', S.wood, 'd'); k.box(-0.36, -0.36, 0.6, 0.36, 0.36, 0.63, '#3a2d22'); k.at(x, y, z + 0.6); shrub(k, 0, 0, 0.3, 0.62, '#4c6431'); for (let i = 0; i < 4; i++) shrub(k, Math.cos(i * 1.57 + 0.6) * 0.2, Math.sin(i * 1.57 + 0.6) * 0.2, 0.2, 0.34 + 0.07 * (i % 3), i % 2 ? '#5a7236' : '#435a2c'); }
  home(); return { k, g };
}
/** Low leaning lamps along the kerbs of the forecourt: x, y, turn */
export const BOLLARDS = [[-1.0, 2.3, 1.5], [-1.15, 6.0, 1.5], [-1.0, 9.8, 1.5], [-15.9, 1.6, -1.6], [-16, 5.4, -1.6], [-15.8, 9.2, -1.6], [-15.6, 13, -1.6]];
