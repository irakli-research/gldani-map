// Low works, workshops and stores that stood on the map as plain boxes: the row of workshops in the lane off Khizanishvili street and the hall across it, the depot and the hall under solar panels
// in the north-east with the long row of garages beside them, three works on the road to the lake, the car service in the south, a shop on the western street, the deserted concrete floor by the
// unfinished frame, the training centre in the west (red hips, long old house, flat house, new white hall) and the white roof over the lane between the market halls.
// After satellite pictures of 2024 and 2025, looked at only: outlines, slopes, panels and colours of the roofs are read off them, heights from shadows and from how far the roofs lean.
// No street photograph was found: gates, doors, windows and the colours of the walls are assumed.
// Everything is given in the metres of the board; a house stands to the left of its line [x0, y0, x1, y1], u runs along it, v away from it. Heights above the zero of the map.
import { assemble, heights, hip, topOf } from './assembly.js';
import { deck } from './hexgarden.js';
import { S } from './kit.js';
import { cover, fronts } from './metrohall.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const FOOT = '#8d8980', RIM = '#8b8f8d', DARK = '#4d5457', PVC = '#dcdcd7', GATES = ['#6c7a80', '#7d6a58', '#5e6f66', '#80807a', '#6b5650', '#566473'];
export const line = (q) => { const [a, b, c, d] = q.at, L = Math.hypot(c - a, d - b), u = q.u ?? [0, L], v = q.v ?? [0, q.w], X = (c - a) / L, Y = (d - b) / L; return { x: a + X * u[0] - Y * v[0], y: b + Y * u[0] + X * v[0], t: Math.atan2(Y, X), L: u[1] - u[0], W: v[1] - v[0] }; };
/** Height of the roof over its eaves at u, v */
const over = ({ roof = 'lean', rise = 0, m = 0.5 }, L, W) => (roof === 'gable' ? (_, v) => rise * (v < m * W ? v / (m * W) : (W - v) / ((1 - m) * W)) : roof === 'end' ? (u) => (rise * u) / L : roof === 'hip' ? (u, v) => rise * Math.min(1, Math.max(0, Math.min(u, L - u, v, W - v) / (Math.min(L, W) / 2))) : roof === 'flat' ? () => 0 : roof === 'arch' ? (_, v) => rise * Math.sqrt(Math.max(0, 1 - ((2 * v) / W - 1) ** 2)) : (_, v) => (rise * v) / W);
/** What stands in a wall. g: gate; r: a row of gates; d: door; w: windows under the eaves; f: shop fronts; c: a wall of glass, a: awning, p: painted field, k: two rows of tiles in changing colours (heights over the zero of the house) */
const OPEN = {
  g(k, q, u, w = 3.4, h = 3, col = GATES[0]) { const g = Math.max(k.ground(u, -0.4), k.ground(u + w, -0.4)) + 0.03; h = Math.min(h, k.top - g - 0.25); k.shutter(u, g, u + w, g + h, -0.05, col); for (const x of [u - 0.12, u + w]) k.box(x, -0.09, g, x + 0.12, 0, g + h + 0.1, DARK, S.metal, 'd'); k.box(u, -0.09, g + h, u + w, 0, g + h + 0.1, DARK, S.metal); k.box(u - 0.2, -0.7, g - 0.3, u + w + 0.2, 0, g + 0.02, '#99958b', S.concrete, 'dl'); },
  r(k, q, a, b, n, w = 2.8, h = 2.5) { const s = (b - a) / n; for (let i = 0; i < n; i++) OPEN.g(k, q, a + (i + 0.5) * s - w / 2, w, h, GATES[(i * 5 + n) % 6]); },
  d(k, q, u, col = '#5d5148') { const g = Math.max(k.ground(u, -0.4), k.ground(u + 1, -0.4)) + 0.04; k.box(u, -0.07, g, u + 1, 0, g + 2.1, col, S.metal, 'dl'); k.box(u - 0.35, -0.9, g + 2.35, u + 1.35, 0, g + 2.43, RIM, S.metal); k.box(u - 0.15, -0.6, g - 0.3, u + 1.15, 0, g, '#99958b', S.concrete, 'dl'); },
  w(k, q, a, b, n, h = 1.1, w = 1.7, low = 0.45) { for (let i = 0; i < n; i++) { const u = a + ((i + 0.5) * (b - a)) / n, z = k.top - low; if (z - h < k.ground(u, -0.4) + 0.3) continue; k.glaze(u - w / 2, z - h, u + w / 2, z, -0.02, w > 2.4 ? 4 : 2, 1, ['#79858a', '#69757a', '#848f92'][i % 3], S.glass); k.box(u - w / 2 - 0.05, -0.1, z - h - 0.06, u + w / 2 + 0.05, 0, z - h, PVC, S.metal, 'ld'); } },
  c(k, q, a, b, lo, hi, n = Math.max(1, Math.round((b - a) / 1.5)), m = Math.max(1, Math.round((hi - lo) / 1.7)), tint = '#69757a') { const z = Math.max(k.sea + lo, k.ground(a, -0.3) + 0.15, k.ground(b, -0.3) + 0.15), t = Math.min(k.sea + hi, k.top - 0.12); if (t - z < 0.6) return; k.glaze(a, z, b, t, -0.03, n, m, tint, S.glass); k.box(a - 0.06, -0.12, z - 0.1, b + 0.06, 0, z, PVC, S.metal, 'd'); },
  a(k, q, a, b, d, h, col = '#c9c9c3') { k.box(a, -d, k.sea + h, b, 0, k.sea + h + 0.14, col, S.metal); },
  p(k, q, a, b, lo, hi, col) { k.sheet(a, k.sea + lo, b, Math.min(k.sea + hi, k.top - 0.02), -0.035, col, S.plaster); },
  k(k, q, a, b, lo, hi, C, w = 2) { const n = Math.max(1, Math.round((b - a) / w)), d = (b - a) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) k.sheet(a + i * d, k.sea + lo + (j * (hi - lo)) / 2, a + (i + 1) * d, k.sea + lo + ((j + 1) * (hi - lo)) / 2, -0.05, C[(i * 5 + j * 3 + ((i * i) % 3)) % C.length], S.plaster); },
  f(k, q, a, b, h = 2.7, seed = 1) { fronts(k, a, b, Math.max(k.ground(a, -0.4), k.ground(b, -0.4)) + 0.06, h, seed, 3.8); },
};
/** Solar panels on a roof: tables from u0 to u1 and v0 to v1, each of panels about a metre wide */
function panels(k, T, z, [u0, u1, v0, v1]) {
  const h = 0.16, P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => [u, v, T + z(u, v) + h]), n = (l) => Math.min(15, Math.max(1, Math.round(l / 1.13))), o = 16 * ++k.no, a = n(u1 - u0), b = n(v1 - v0); k.quad(...P, '#3b4654', S.glassDark, [[o, 0], [o + a, 0], [o + a, b], [o, b]]);
  P.forEach((p, i) => { const q = P[(i + 1) % 4]; k.quad([p[0], p[1], p[2] - h + 0.05], [q[0], q[1], q[2] - h + 0.05], q, p, '#8e9395', S.metal); });
}
/** Bare frames of steel with rails across them: n fields along the house */
function skeleton(k, L, W, top, n, col) {
  for (let i = 0; i <= n; i++) { const u = Math.min(L - 0.15, Math.max(0.15, (i * L) / n)); for (const v of [0.15, W - 0.15]) k.beam([u, v, k.ground(u, v) - 0.4], [u, v, top(u, v)], 0.28, 0.28, col, S.metal); k.beam([u, 0.15, top(u, 0.15)], [u, W - 0.15, top(u, W - 0.15)], 0.24, 0.36, col, S.metal); }
  for (let j = 0; j <= 7; j++) { const v = 0.15 + (j * (W - 0.3)) / 7; k.beam([0, v, top(0, v) + 0.18], [L, v, top(L, v) + 0.18], 0.12, 0.14, col, S.metal); } for (const v of [0.15, W - 0.15]) k.beam([0, v, top(0, v) * 0.5 + k.ground(L / 2, v) * 0.5], [L, v, top(L, v) * 0.5 + k.ground(L / 2, v) * 0.5], 0.12, 0.14, col, S.metal);
}
/** One house: walls under its roof, the roof with a small overhang, what stands in the walls (open: side 0 lies on the line, then counter-clockwise), boxes on the roof */
export function house(k, zero, [ox, oy], q) {
  const { x, y, t, L, W } = line(q), z = over(q, L, W), G = [[0, 0], [L, 0], [L, W], [0, W]]; k.from(x - ox, y - oy, -zero, t); const g = G.map((p) => k.ground(...p)), T = q.T ?? (g[0] + g[1] + g[2] + g[3]) / 4 + q.h, lo = q.up ? zero + q.up : Math.min(...g) - 0.6, m = q.m ?? 0.5, wall = q.wall ?? '#b3aea3', mat = q.mat ?? S.plaster, flat = q.roof === 'flat', arch = q.roof === 'arch'; k.sea = zero;
  G.forEach((A, i) => {
    const B = G[(i + 1) % 4], l = k.wall(A, B), P = [[0, lo], [l, lo], [l, T + z(...B)]]; if (q.roof === 'gable' && i % 2) P.push([i === 1 ? m * W : (1 - m) * W, T + q.rise]); if (arch && i % 2) for (let j = 1; j < 12; j++) { const v = (W / 2) * (1 + Math.cos((j * Math.PI) / 12)); P.push([v, T + z(0, v)]); } P.push([0, T + z(...A)]); if (!q.bare?.includes(i)) { k.poly(P, 0, q.walls?.[i] ?? wall, mat); const f = Math.max(k.ground(0.1, -0.2), k.ground(l - 0.1, -0.2)) + 0.25; if (f < T - 1.4 && !q.up) k.sheet(0, lo, l, f, -0.02, FOOT, S.concrete); if (q.rim && !(arch && i % 2)) k.box(0, -0.07, T - 0.26, l, 0, T + (flat ? 0.02 : -0.02), q.rim, S.plaster, 'l'); }
    k.top = T + Math.min(z(...A), z(...B)); for (const [kind, ...o] of q.open?.[i] ?? []) OPEN[kind](k, q, ...o); k.at();
  });
  const e = q.e ?? 0.25, col = q.col ?? '#a7a69f', two = q.two ?? col, m1 = q.mr ?? S.slat, C = (a, b, c, d, c1) => cover(k, [[a, b], [c, b], [c, d], [a, d]], (u, v) => T + 0.03 + z(Math.min(L, Math.max(0, u)), Math.min(W, Math.max(0, v))), c1, Math.PI / 2, 0.12, m1);
  if (q.up) { k.flat([...G].reverse(), lo, '#8b877d', S.concrete); for (const [a, b] of q.posts ?? []) k.box(a - 0.35, b - 0.35, k.ground(a, b) - 0.5, a + 0.35, b + 0.35, lo, '#a9a59a', S.concrete, 'ud'); }
  if (q.frame) skeleton(k, L, W, (u, v) => T + z(u, v), q.frame, col);
  else if (flat) { deck(k, G, T, col); for (const [a, b, c, d, c1] of q.spots ?? []) k.flat([[a, b], [c, b], [c, d], [a, d]], T - 0.29, c1, S.roof); } else if (arch) { let run = 0; for (let j = 0; j < 14; j++) { const [a, b] = [j, j + 1].map((i) => (W / 2) * (1 - Math.cos((i * Math.PI) / 14))), za = T + 0.03 + z(0, a), zb = T + 0.03 + z(0, b), s = Math.hypot(b - a, zb - za); k.quad([-e, a, za], [L + e, a, za], [L + e, b, zb], [-e, b, zb], j < 7 ? col : two, m1, [[0, run], [L, run], [L, run + s], [0, run + s]]); run += s; } } else if (q.roof === 'hip') hip(k, [0, 0, L, W], T, q.rise, col); else if (q.roof === 'gable') { C(-e, -e, L + e, m * W, col); C(-e, m * W, L + e, W + e, two); for (const [a, b, c, s] of q.patch ?? []) C(a, s ? m * W + 0.05 : -e, b, s ? W + e : m * W - 0.05, c); k.box(-e, m * W - 0.12, T + q.rise, L + e, m * W + 0.12, T + q.rise + 0.09, RIM, S.metal); } else C(-e, -e, L + e, W + e, col);
  for (const [a, b, w, d, h, c = '#c9c8c1'] of q.bits ?? []) { const b0 = T + z(a, b) - 0.4; k.box(a - w / 2, b - d / 2, b0, a + w / 2, b + d / 2, b0 + h + 0.4, c, S.plaster, 'd'); } for (const s of q.solar ?? []) panels(k, T, z, s); k.from(0, 0, -zero);
}
const tables = (a, n, step, gap, v0, v1, cut = {}) => Array.from({ length: n }, (_, i) => [a + i * step, a + (i + 1) * step - gap, cut[i]?.[0] ?? v0, cut[i]?.[1] ?? v1]);
const LANE = [355, -1239, 317, -1172.1], HALL = [358.1, -1218.3, 407.8, -1195.6], SUN = [796.6, 454.9, 795.9, 515.5], DEPOT = [794.5, 531.7, 792.1, 600.6], ROW = [812.4, 454.9, 813.6, 529.5], FARM = [-430.9, 1433.5, -378.4, 1466.2], BARN = [-275.6, 1451.8, -228, 1472.7], MART = [-961.2, 758.7, -963.3, 791.6], AUTO = [-892.4, -1725.4, -881.2, -1682.7], WHITE = [-792.8, 310.3, -801.8, 350.8];
const SHEETS = '#cdd0cc', TIN = '#a9b7ba';
export const YARDS = {
  lanerow: { zero: 23, o: [330, -1210], houses: [
    { at: LANE, u: [0, 29], v: [3.2, 15], T: 28.8, roof: 'flat', col: '#7d7b74', mr: S.roof, wall: '#b9b3a5', open: { 3: [['f', 0.6, 11.2, 2.7, 2]], 2: [['w', 2, 27, 7]] }, bits: [[8, 8, 1.4, 1.2, 0.5], [19, 5, 1, 1, 0.7, '#8d9092']] },
    { at: LANE, u: [0, 2.4], v: [0, 3.2], T: 27.4, rise: 0.3, col: '#b8b5aa', wall: '#a9a294', open: { 3: [['d', 1]] } }, { at: LANE, u: [2.4, 25.6], v: [0, 3.2], T: 27.7, rise: 0.9, col: SHEETS, wall: '#aaa79c', mat: S.rib, open: { 0: [['r', 0.6, 22.8, 5, 3.2, 2.7]] } }, { at: LANE, u: [25.6, 29], v: [0, 3.2], T: 27.9, rise: 0.4, col: '#8d8b84', wall: '#9f8d78', open: { 0: [['d', 1.2]] } },
    { at: LANE, u: [29, 41], w: 15, T: 30.2, rise: 0.9, col: '#d6d7d3', wall: '#c4c2b9', open: { 0: [['g', 1, 3.6, 3.2], ['g', 7.2, 3.6, 3.2, GATES[2]]], 2: [['w', 1, 11, 3]] } },
    { at: LANE, u: [41, 54], v: [3, 15], T: 30.7, rise: 0.8, col: '#93826a', wall: '#a78a6d', open: { 2: [['w', 1, 12, 4]] } }, ...[[41, 52, 28.9], [52, 63, 29.6], [63, 75, 30.6]].map(([a, b, T], i) => ({ at: LANE, u: [a, b], v: [0, 3], T, rise: 0.6, col: ['#c9c8c0', '#c3c3bd', '#cccbc4'][i], wall: '#aaa79c', mat: S.rib, open: { 0: [['r', 0.4, b - a - 0.4, 2, 3, 2.6]] } })),
    { at: LANE, u: [54, 68], v: [3, 15.4], T: 31.3, rise: 0.4, col: '#85837b', wall: '#b1aa9c', bits: [[6, 5, 1.2, 1.2, 0.5]], open: { 2: [['w', 1, 13, 4]] } }, { at: LANE, u: [68, 77], v: [3, 8.4], T: 31.6, rise: 0.4, col: '#cfcfc9', wall: '#b9b5a9', open: { 1: [['g', 1.2, 3, 2.7]] } }, { at: LANE, u: [68, 77], v: [8.4, 15], T: 31.2, rise: -0.3, col: '#6f746a', wall: '#a19b8d', open: { 1: [['d', 1]] } }] },
  lanehall: { zero: 24, o: [380, -1200], houses: [
    { at: HALL, w: 14, T: 30, roof: 'flat', col: '#82807a', wall: '#bab5a9', open: { 0: [['g', 2.2, 3.8, 3.4], ['w', 8, 52, 13, 1.2, 1.9]], 3: [['g', 3, 4, 3.6, GATES[2]], ['d', 9.4], ['w', 0.4, 2.8, 1]], 1: [['w', 1, 13, 4]], 2: [['w', 32, 42, 3]] }, bits: [[3.2, 4.6, 1.5, 1, 0.8, '#d5d6d3'], [17, 9, 1, 1, 0.5], [34, 4, 1, 1, 0.5], [46, 10, 1.4, 1.2, 0.6]] }] },
  laneshop: { zero: 25, o: [356, -1188], houses: [
    { at: [365.8, -1194.4, 356.8, -1176.2], w: 12.6, T: 30.2, roof: 'gable', rise: 1.2, m: 0.66, col: '#927e62', two: '#77705f', wall: '#a79d8b', open: { 3: [['g', 4, 3.6, 3.2]], 0: [['w', 2, 18, 4]], 2: [['w', 2, 18, 4]], 1: [['d', 5]] } }] },
  sunhall: { zero: 77, o: [780, 485], houses: [
    { at: SUN, w: 30.7, T: 85.9, roof: 'gable', rise: 1.1, m: 0.46, e: 0.15, col: '#c3cdc9', wall: '#b9c1c2', walls: { 3: '#c9cdca' }, mat: S.rib, solar: [...tables(0.9, 10, 5.95, 0.42, 0.8, 13.5, { 0: [4.6, 13.5], 5: [7.2, 13.5] }), ...tables(0.9, 10, 5.95, 0.42, 14.8, 30, { 1: [14.8, 26], 6: [14.8, 26.4] })],
      open: { 3: [['g', 4, 4.4, 4.2], ['g', 21, 4.4, 4.2], ['d', 14], ['w', 2, 29, 8, 1.3, 2.2, 1.1]], 0: [['g', 40, 4, 4], ['w', 2, 58, 14, 1.2, 2.2, 0.6]], 2: [['w', 2, 58, 14, 1.2, 2.2, 0.6]], 1: [['d', 12], ['w', 2, 29, 8, 1.2, 2.2, 1.1]] } }] },
  suncold: { zero: 78.4, o: [778, 565], houses: [
    { at: DEPOT, w: 31.5, T: 85.6, roof: 'gable', rise: 0.9, m: 0.5, e: 0.15, col: '#dcdedb', wall: '#cfd2d0', mat: S.rib, solar: [...tables(10, 10, 5.8, 0.4, 0.9, 15), ...tables(10, 10, 5.8, 0.4, 16.4, 30.6)], open: { 0: [['r', 3, 44, 7, 3, 3.1], ['r', 51, 67, 3, 3, 3.1], ['w', 2, 67, 9, 0.8, 2.6, 0.7]], 3: [['g', 5, 4, 3.8], ['d', 14], ['w', 1.5, 30, 7, 1, 2.2]], 2: [['w', 3, 66, 10, 0.9, 2.4]], 1: [['w', 2, 30, 6, 0.9, 2.2]] } },
    { at: DEPOT, u: [43.6, 50.4], v: [-3.6, 0], T: 83.6, rise: 0.3, col: '#dfe0dd', wall: '#cfd2d0', mat: S.rib, open: { 0: [['g', 0.6, 2.5, 2.8], ['g', 3.7, 2.5, 2.8]] } }] },
  longgarages: { zero: 76.5, o: [808, 490], houses: [
    { at: ROW, u: [0, 55], v: [0, 9.4], T: 80.8, rise: 0.4, col: '#7a746d', mr: S.roof, wall: '#a59c8d', open: { 0: [['r', 1, 54, 11, 3.2, 2.7]], 2: [['w', 2, 53, 9, 0.6, 1.4]] }, bits: [[24.5, 4.7, 0.7, 0.7, 0.7]] }, { at: ROW, u: [55, 74.6], v: [0, 10.7], T: 82, rise: 0.3, col: '#6f6d69', mr: S.roof, wall: '#aba597', open: { 0: [['g', 2, 4, 3.2], ['g', 9.5, 4, 3.2, GATES[4]], ['d', 16]], 1: [['w', 1, 10, 3]] } }] },
  farmlong: { zero: 120.8, o: [-405, 1455], houses: [
    { at: FARM, u: [0, 7.4], w: 12.8, T: 125, rise: 0.4, col: '#a3b0b2', wall: '#b7b2a6', open: { 3: [['g', 2, 3.4, 2.9], ['w', 7, 12, 2]], 0: [['d', 3]] } }, { at: FARM, u: [7.4, 35], w: 12.8, T: 125.4, roof: 'gable', rise: 1.5, col: '#c8cecc', two: '#8b9da2', wall: '#bcb8ab', open: { 0: [['r', 1, 26.6, 6, 3, 2.7]] } },
    { at: FARM, u: [9, 19.4], v: [12.8, 16.4], T: 125, rise: -0.6, col: '#8b8f8b', wall: '#a59f91' }, { at: FARM, u: [35, 61.8], v: [6.4, 12.8], T: 125, rise: -0.4, col: '#8d8f8b', wall: '#a8a294', open: { 0: [['r', 1, 17, 4, 2.6, 2.4], ['d', 20], ['w', 21.6, 26, 2]] } }] },
  farmhall: { zero: 114, o: [-255, 1470], houses: [
    { at: BARN, u: [0, 45], w: 13.9, T: 120, roof: 'gable', rise: 1.7, col: '#aab3b3', two: '#8c9da2', patch: [[30, 45.2, '#8f4a42', 1]], wall: '#b5b1a6', solar: [0, 1, 2].flatMap((j) => tables(1, 8, 5.4, 0.3, 0.5 + j * 2.1, 2.2 + j * 2.1)), open: { 3: [['g', 5, 4, 3.6]], 0: [['g', 6, 3.6, 3.2], ['g', 24, 3.6, 3.2, GATES[2]], ['d', 35], ['w', 11, 23, 4]], 2: [['w', 3, 42, 9]] } }, { at: BARN, u: [45, 52], w: 13.9, T: 119, rise: 0.4, col: '#b5bab6', wall: '#aaa69a', open: { 1: [['g', 5, 3.4, 3]] } }] },
  farmwhite: { zero: 114, o: [-242, 1450], houses: [
    { at: [-250.5, 1433.5, -238.5, 1447.5], w: 13.4, T: 120.6, rise: 0.7, col: '#dcdedb', wall: '#ccceca', mat: S.rib, bare: [3], open: { 0: [['w', 1, 17, 5]] } }, { at: [-238.2, 1449.4, -221.8, 1466], w: 6.6, T: 118.2, rise: 0.5, col: '#c5cac6', wall: '#b0ab9f', open: { 2: [['r', 1, 22, 5, 3, 2.6]] } }] },
  westmart: { zero: 103.6, o: [-973, 775], houses: [
    { at: MART, w: 23.4, T: 111, rise: 0.6, col: '#777a7b', wall: '#c9c6bc', open: { 2: [['f', 1.2, 31.6, 2.8, 4], ['w', 1, 32, 9, 1.4, 2.4, 0.9]], 3: [['w', 2, 22, 6, 1.4, 2.2, 0.9]], 1: [['d', 6], ['w', 2, 22, 6, 1.4, 2.2, 0.9]], 0: [['w', 2, 31, 8, 1.3, 1.8, 0.9]] } }] },
  autoworks: { zero: 26.3, o: [-895, -1702], houses: [
    { at: AUTO, u: [0, 23], w: 18, T: 31.3, rise: 0.6, col: '#cdd2cd', wall: '#c3c2ba', mat: S.rib, open: { 0: [['r', 0.6, 22, 5, 3.4, 3]], 3: [['g', 6, 4, 3.4], ['d', 13]] } }, { at: AUTO, u: [23, 33], v: [-5.8, 18], T: 32, rise: 0.5, col: '#d2d6d1', wall: '#c9c8c0', mat: S.rib, open: { 3: [['w', 0.6, 5.4, 2]] } },
    { at: AUTO, u: [33, 44], v: [-5.8, 18], T: 31.4, rise: 0.6, col: '#8fa7ae', wall: '#aeb8ba', mat: S.rib, open: { 1: [['g', 1.2, 3.4, 3.2], ['f', 6.2, 22.4, 2.7, 3]], 0: [['w', 1, 10, 3]] } }, { at: AUTO, u: [37, 43.2], v: [-5.4, 1], T: 32.6, rise: 0.3, col: '#a5b9be', wall: '#b6bfc0', mat: S.rib },
    { at: AUTO, u: [25, 30.6], v: [-14, -5.8], T: 30.4, rise: 0.8, col: '#cfd3ce', wall: '#aeaba0', bare: [0, 3] }, { at: AUTO, u: [8, 15], v: [18, 21], T: 30, rise: -0.4, col: '#a9b9ac', wall: '#a9a69a' }] },
  whitehall: { zero: 92.5, o: [-808, 330], houses: [
    { at: WHITE, w: 23.4, T: 99.2, roof: 'gable', rise: 0.8, col: '#e2e3e0', wall: '#d3d4d0', mat: S.rib, open: { 3: [['d', 5, '#6c7478'], ['g', 9.4, 4.4, 3.8, '#8d9699'], ['w', 1.5, 22, 6, 1.5, 2.4, 1]], 2: [['w', 2, 39, 8, 1.4, 2.6, 0.8]], 0: [['w', 2, 39, 8, 1, 2.4, 0.5]], 1: [['d', 4]] } }, { at: WHITE, u: [0.4, 45.4], v: [-3.8, 0], T: 96.2, rise: 0.4, col: '#b8b5a8', wall: '#cfcdc4', open: { 0: [['w', 1, 44, 9, 1.1, 1.5], ['d', 20.2]], 3: [['d', 1.4]] } },
    { at: WHITE, u: [41.5, 45.6], v: [2, 10.6], T: 96.4, roof: 'flat', col: '#a5a296', wall: '#bfbcb1' }] },
};
/** Put together by storeys, as clinics and schools are; axes along the building */
export const BLOCKS = {
  redhips: { zero: 95.4, parts: [{ ring: [[0, 0], [22.1, 0], [22, 11.4], [18, 11.3], [18.1, 26], [22.4, 26], [22.4, 36.9], [0.1, 37]], z: 96.4, n: 3, s: 3.05, up: 0.25, wall: '#dbd9d0', low: '#c3bfb4', roof: '#845049', pitch: 3.7, hips: [[0, 0, 18.05, 37], [6, 26, 22.4, 36.95, 2.4], [6, 0, 22.05, 11.35, 2.4]], sides: ['w', 'c', 'x', [['w', 3.2], ['c', 8.4], ['w', 0]], 'x', 'c', 'w', 'w'] }], porches: [{ part: 0, edge: 3, u: 7.4, w: 5, d: 2.6, doors: 2 }] },
  oldlong: { zero: 92.2, parts: [{ ring: [[0, 0], [65.5, 0], [65.5, 15.4], [0, 15.4]], z: 93.4, n: 2, s: 2.7, up: 0.2, wall: '#cbc5b6', low: '#aca595', roof: '#71675b', pitch: 3, hips: [[0, 0, 65.5, 15.4]], sides: [[['w', 20], ['s', 5], ['w', 15], ['s', 5], ['w', 0]], 'w', 'w', 'w'] }], porches: [{ part: 0, edge: 0, u: 22.5, w: 3.4, d: 1.8, doors: 1 }, { part: 0, edge: 0, u: 42.5, w: 3.4, d: 1.8, doors: 1 }] },
  flathouse: { zero: 92.2, parts: [{ ring: [[0, 0], [30, 0], [30, 14.8], [0, 14.8]], z: 93.4, n: 2, s: 3, up: 0.9, wall: '#d6d3c9', low: '#bab5a8', roof: '#6d7070', sides: [[['w', 12], ['x', 5], ['w', 0]], 'c', 'w', 'w'] }], caps: [[8, 8, 11, 12.2, 2.3], [5, 1.8, 8.2, 5, 2.3]], porches: [{ part: 0, edge: 0, u: 14.5, w: 4.4, d: 2.2, doors: 2 }] },
  southhall: { zero: 25, parts: [{ ring: [[0, 0], [12.8, 0], [12.9, 5], [12.2, 5], [12.2, 30.3], [0.1, 30.4]], z: 26, n: 1, s: 3.4, up: 0.5, wall: '#c4bfb2', low: '#c4bfb2', roof: '#73736e', sides: ['w', 'x', 'x', 'x', 'w', 'x'] }, { ring: [[12.2, 5], [32.7, 5.1], [32.8, 24.4], [12.2, 24.4]], z: 26, n: 1, s: 3.4, up: 0.6, wall: '#c9c4b8', low: '#c9c4b8', roof: '#77766f', sides: ['w', 'w', 'w', 'x'], hatches: [[17, 20]] }], porches: [{ part: 1, edge: 1, u: 9.6, w: 4, d: 1.8, doors: 2 }] },
  solarfive: { zero: 113.6, parts: [{ ring: [[0, 0], [35.9, 0], [35.8, 11.8], [28.2, 22.7], [0, 22.7]], z: 115.8, n: 2, s: 2.75, up: 0.6, wall: '#d4d3cc', low: '#c3c1b8', roof: '#b9bab6', sides: [[['w', 9], ['x', 5], ['w', 0]], 'w', 'x', 'w', 'w'] }], solar: [0.8, 6.3, 12, 17.2].flatMap((v, i) => [[0.8, 17, v, v + 4.6], [18.2, [35, 33, 30.6, 28][i], v, v + 4.6]]), gates: [[0, 9.6, 3.6]] },
};
export const yardTop = (form, Y = YARDS, B = BLOCKS) => {
  if (B[form]) return heights(B[form]); const { zero, o, houses } = Y[form], Q = houses.filter((q) => !q.up).map((q) => ({ ...line(q), q })).map((r) => ({ ...r, z: over(r.q, r.L, r.W) }));
  return (x, y) => { let h = 0.4; for (const r of Q) { const c = Math.cos(r.t), s = Math.sin(r.t), X = x + o[0] - r.x, Y = y + o[1] - r.y, u = X * c + Y * s, v = Y * c - X * s; if (u > 0 && u < r.L && v > 0 && v < r.W) h = Math.max(h, r.q.T + r.z(u, v) - zero); } return h; };
};
export const yard = (form, Y = YARDS, B = BLOCKS) => (ground) => {
  const b = B[form]; if (!b) { const { zero, o, houses } = Y[form], k = opener(TEMKA, zero)(ground); for (const q of houses) house(k, zero, o, q); return { k }; }
  const k = opener(TEMKA, b.zero)(ground); assemble(k, b); const T = topOf(b.parts[0]);
  for (const [x0, y0, x1, y1, h] of b.caps ?? []) { k.box(x0, y0, T - 0.6, x1, y1, T + h - 0.14, '#d8d6cd', S.plaster, 'du'); k.box(x0 - 0.15, y0 - 0.15, T + h - 0.14, x1 + 0.15, y1 + 0.15, T + h, '#8e9190', S.metal); } for (const q of b.solar ?? []) panels(k, T - 0.1, (_, v) => 0.05 * (v - q[2]), q);
  for (const [e, u, w] of b.gates ?? []) { const R = b.parts[0].ring; k.wall(R[e], R[(e + 1) % R.length]); k.top = T; OPEN.g(k, null, u, w, 3.2); k.at(); } return { k };
};
export const YARDFORMS = [...Object.keys(YARDS), ...Object.keys(BLOCKS)];
