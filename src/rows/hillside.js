// Vekua street between the 4th and the 7th microdistrict, west side: the canopy of the old filling station, the bare concrete house behind it, the retaining wall
// cast in layers, the self-service car wash on the bank. Measured on 57 photographs taken from a car in June 2024 (Mapillary, user mapilarria, CC BY-SA 4.0) whose
// cameras were worked out; none is kept here. Backs, roofs and what the trees hide are assumed. Names in plain letters; marks are left out.
// Axes: x along the front, heights as on the map.
import { S } from './kit.js';
import { HILLS } from './sheet.js';
import { leaf, opener, rails } from './parts.js';
import { strokes } from './upper.js';

export const start = opener(HILLS, 90), DARK = '#2a2c2e', PVC = '#e2e2dc', CONC = '#bdb39f', TEAL = '#66958f';
/** Corrugated sheet: ribs that run upwards */
export const ribs = (k, x0, z0, x1, z1, y, col, z2 = z1, z3 = z0) => k.quad([x0, y, z0], [x1, y, z3], [x1, y, z2], [x0, y, z1], col, S.slat, [[z0, x0], [z3, x1], [z2, x1], [z1, x0]]);
/** Old concrete: streaks of rain, rust where the render has gone; n: spots */
export const worn = (n, seed = 0, rust = '#8d6a5a') => (p) => {
  for (let i = 0; i < seed; i++) p.rnd(); for (let i = 0; i < p.w / 26; i++) { const x = p.rnd(), w = (4 + 16 * p.rnd()) / p.w; p.rect(x, 0, w, 0.25 + 0.75 * p.rnd(), `rgba(112,98,82,${(0.05 + 0.12 * p.rnd()).toFixed(2)})`); }
  for (let i = 0; i < n * 5; i++) { const x = (Math.floor(i / 5) + 0.3 + 0.5 * p.rnd()) / n, y = 0.2 + 0.45 * p.rnd(), r = (0.05 + 0.08 * p.rnd()) * p.h; p.poly(Array.from({ length: 11 }, (_, e) => [x + (Math.cos(e * 0.571) * r * (0.8 + 1.4 * p.rnd())) / p.w, y + (Math.sin(e * 0.571) * r * (0.4 + 0.9 * p.rnd())) / p.h]), rust); } p.rect(0, 0, 1, 0.05, 'rgba(84,74,64,.55)');
};

/** Canopy of the filling station: a slab with a turquoise edge on turquoise columns, a wide pier of brown stone; the shop under it and the pumps are assumed */
export function fuelroof(ground) {
  const k = start(ground), L = 39.9, D = 8.6, A = 92.05, B = 93.05, g = (x, y = D / 2) => k.ground(x, y);
  k.box(0, 0, A, L, D, B, TEAL, S.metal, 'du'); k.flat([[0, 0], [L, 0], [L, D], [0, D]], B - 0.06, '#8f8e88', S.roof); k.quad([0, 0, A], [0, D, A], [L, D, A], [L, 0, A], '#7e7a72', S.metal);
  for (const z of [92.24, 92.52, 92.8]) for (const [x0, y0, x1, y1] of [[-0.03, -0.03, L + 0.03, 0], [L, 0, L + 0.03, D], [-0.03, D, L + 0.03, D + 0.03], [-0.03, 0, 0, D]]) k.box(x0, y0, z, x1, y1, z + 0.075, '#b9d6d0', S.metal);
  for (let x = 2.5; x < L; x += 5) k.box(x, 0.3, A - 0.16, x + 0.2, D - 0.3, A, '#5f5c57', S.metal, 'u'); for (const [x, y] of [[30.9, 6], [35.8, 6], [9.5, 6], [16.5, 6], [30.9, 2.4], [16.5, 2.4], [9.5, 2.4]]) { const z = g(x, y); k.box(x - 0.35, y - 0.35, z - 0.3, x + 0.35, y + 0.35, A, '#56857f', S.metal, 'du'); }
  k.box(24.9, 3.4, g(26) - 0.3, 27, 7.6, A, '#75695f', S.stone, 'du');
  { const z = g(6), t = z + 2.9; k.box(2, 4.6, z - 0.3, 12.4, 8.3, t, '#c5beb0', S.plaster, 'd'); k.shop(2.6, z + 0.05, 8.6, t - 0.45, 4.58, { n: 4, door: 2, col: '#5b6462' }); k.window(9.3, z + 1, 11.8, t - 0.5, 4.57, { n: 2, col: PVC, pane: '#59676b' }); k.box(1.9, 4.3, t - 0.05, 12.5, 8.4, t + 0.12, '#5f8f88', S.metal, 'd'); }
  for (const x of [16.5, 22, 32.8]) { const z = g(x, 4.2); k.box(x - 1.6, 3.7, z - 0.2, x + 1.6, 4.7, z + 0.16, '#a7a399', S.concrete, 'd'); for (const e of [-0.75, 0.75]) { k.box(x + e - 0.4, 3.95, z + 0.16, x + e + 0.4, 4.45, z + 1.75, '#d5d6d2', S.metal, 'd'); for (const [y, s] of [[3.94, -1], [4.46, 1]]) { k.box(x + e - 0.3, Math.min(y, y + s * 0.01), z + 1.05, x + e + 0.3, Math.max(y, y + s * 0.01), z + 1.5, '#2d3236', S.gloss); k.box(x + e - 0.4, Math.min(y, y + s * 0.01), z + 0.2, x + e + 0.4, Math.max(y, y + s * 0.01), z + 0.5, TEAL, S.metal); } } }
  { const z = g(35, 5); k.box(33.2, 6.9, z + 1.55, 38.2, 7.05, z + 2.55, '#33353a', S.metal); for (const x of [33.6, 37.8]) k.pole(x, 7, z - 0.2, z + 1.6, 0.04, 0.04, 6, '#33353a', S.metal); }
  return { k };
}
export const fuelTop = () => 3.05;

/** House of bare concrete from the time the microdistrict was built, lived in since: three blocks one after the other along the street with a glazed stair set back between the first two,
 *  a dark slit under the roof, long rows of windows that everyone has closed in another way, salmon paint on the lowest storey */
export function oldhouse(ground) {
  const k = start(ground), L = 56.2, D = 22, g = 86, WALL = '#c6bcaa', SHADE = '#b3aa9a', SALM = '#bb8172', PEB = '#97917f', ROWS = [[98.9, 100.6], [95.9, 97.4], [92.95, 94.45]], SL = [102, 102.28], BASE = 92.6; let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  /** One bay between two piers: a window, two of them, glass from pier to pier, a board, or pebble-dashed panel with a small window */
  const bay = (a, b, z0, z1, y) => {
    const v = rnd(), p = ['#5b666b', '#70797b', '#49545a', '#8b9392'][Math.floor(rnd() * 4)]; k.sheet(a, z0, b, z1, y + 0.16, PEB, S.concrete);
    if (v < 0.3) k.window(a + 0.05, z0, b - 0.05, z1, y + 0.13, { n: 3, sub: 0.62, col: '#8d8b84', pane: p }); else if (v < 0.48) k.window(a + 0.05, z0, b - 0.05, z1, y + 0.13, { n: 4, col: PVC, pane: p }); else if (v < 0.9) { const w = 1.05 + 0.5 * rnd(), x = a + 0.1 + (b - a - w - 0.2) * rnd(); k.window(x, z0 + 0.02, x + w, z1 - 0.02, y + 0.12, { n: 2, col: PVC, pane: p }); } else k.sheet(a + 0.1, z0, b - 0.1, z1, y + 0.12, ['#a9a294', '#8f897c'][Math.floor(rnd() * 2)], S.slat);
    if (rnd() < 0.16) k.cooler((a + b) / 2, z0 - 0.75, y); if (rnd() < 0.1) for (let i = 0; i < 4; i++) k.sheet(a + 0.4 + i * 0.42, z0 - 0.85 - 0.3 * rnd(), a + 0.75 + i * 0.42, z0 - 0.1, y - 0.42, ['#c9ccd0', '#566a86', '#b9a06a', '#a9b7bd'][i], S.plaster);
  };
  /** A front from a to b with piers every 2.7 m: wall, the slit, the rows; T: its top */
  const front = (a, b, T, y, low, tag, wins = true) => {
    const m = Math.max(Math.round((b - a - 1.6) / 2.7), 1), w = (b - a - 1.6) / m, at = (i) => a + 0.8 + i * w, cut = [[a + 0.5, SL[0], b - 0.45, SL[1]], ...(wins ? ROWS.map(([p, q]) => [at(0), p, at(m), q]) : [])]; k.holed(a, low, b, T - 0.06, cut, y, 0.3, WALL, S.plaster); k.sheet(a + 0.5, SL[0], b - 0.45, SL[1], y + 0.3, '#1f1e1c', S.plaster);
    if (wins) for (const [p, q] of ROWS) { for (let i = 0; i < m; i++) bay(at(i) + (i ? 0.13 : 0), at(i + 1) - (i < m - 1 ? 0.13 : 0), p, q, y); for (let i = 1; i < m; i++) k.box(at(i) - 0.13, y - 0.03, p, at(i) + 0.13, y + 0.2, q, WALL, S.concrete); }
    k.board(a + 0.02, SL[1] + 0.06, b - 0.02, T - 0.04, y, { g: '#c9bfae', d: 0.012, px: 26, name: tag, draw: worn(Math.round((b - a) / 6), tag.length * 7) }); for (let x = a + 5.4; x < b - 2; x += 5.4) k.box(x - 0.02, y - 0.016, low, x + 0.02, y, T - 0.05, '#8f8676', S.plaster);
    for (const x of [a, b - 0.32]) k.box(x, y - 0.06, low, x + 0.32, y, T, SHADE, S.concrete);
  };
  /** Lowest storey: salmon paint, windows behind it, a door */
  const salmon = (a, b, y) => { const m = Math.max(Math.round((b - a) / 3.6), 1), w = (b - a) / m, cut = [], lo = Math.max(k.ground(a, -0.5), k.ground(b, -0.5)); for (let i = 0; i < m; i++) { const x = a + (i + 0.5) * w; cut.push([x - 1.1, 90.6, x + 1.1, 92.1]); if (lo < 87.7 || i % 2) cut.push(i % 4 === 1 ? [x - 0.55, lo + 0.05, x + 0.55, lo + 2.15] : [x - 1, lo + 0.95, x + 1, lo + 2.15]); } k.holed(a, g, b, BASE, cut, y - 0.12, 0.2, SALM, S.plaster); k.box(a, y - 0.2, BASE, b, y, BASE + 0.14, '#cdbfb0', S.plaster, 'd'); cut.forEach(([p, q, r, s], i) => k.window(p, q, r, s, y + 0.04, { n: r - p > 1.5 ? 3 : 1, col: PVC, pane: ['#6b767a', '#8b9698', '#535e63'][i % 3] })); };
  const A = [0, 11, 104.3, 0], B = [21, 39.5, 104.9, 0], C = [39.5, L, 104.5, 1.2];
  for (const [[a, b, T, y], tag] of [[A, 'easta'], [B, 'eastbb'], [C, 'eastccc']]) { front(a, b, T, y, g, tag); salmon(a, b, y); }
  // The stair between the blocks, set back: glass with uprights, a slab at every floor
  { const y = 4, T = 103.6; k.sheet(11, g, 21, T, y, SHADE, S.plaster); for (const [z0, z1] of [[89.2, 91.6], [92.4, 94.8], [95.6, 98], [98.8, 101.2]]) { k.window(11.5, z0, 17.6, z1, y - 0.03, { n: 8, col: '#5d5a54', t: 0.05, pane: '#5f6a6c' }); k.box(11, y - 0.5, z1 + 0.15, 21, y, z1 + 0.4, WALL, S.concrete); } k.box(11, y - 0.6, T - 0.5, 21, y + 0.3, T, WALL, S.concrete, 'd'); k.wall([11, 0], [11, 4]); k.sheet(0, g, 4, 104.3, 0, SHADE, S.plaster); k.wall([21, 4], [21, 0]); k.board(0, 90, 4, 104.9, 0, { g: '#b8b0a2', d: 0.004, px: 24, name: 'side', draw: worn(0, 9) }); k.sheet(0, g, 4, 90, 0, SHADE, S.plaster); k.at(); k.box(13.2, y - 1.2, 88.9, 16.2, y, 89.1, '#a59c8c', S.concrete); k.window(13.8, 87.1, 15.6, 88.9, y - 0.02, { n: 2, col: '#5a4a40', pane: '#33383a' }); }
  // South end over the filling station, north end, back
  k.wall([0, D], [0, 0]); front(0, D, 104.3, 0, g, 'south'); salmon(0, D, 0); for (let i = 0; i < 5; i++) k.sheet(D - 3.4 + i * 0.46, 97.4 + 0.35 * (i % 2), D - 3 + i * 0.46, 98.85, -0.5, ['#596b88', '#c3c5c4', '#b79f63', '#7d8893', '#c8b98e'][i], S.plaster); k.tube([[D - 3.6, -0.5, 98.86], [D - 0.9, -0.5, 98.86]], 0.02, 4, '#6d6a64', S.metal);
  k.wall([L, 1.2], [L, D]); front(0, D - 1.2, 104.5, 0, g, 'north', false); k.wall([L, D], [0, D]); front(0, L, 104.4, 0, g, 'west'); k.at();
  k.flat([[0.3, 0.3], [10.7, 0.3], [10.7, 4.2], [21.3, 4.2], [21.3, 0.3], [39.2, 0.3], [39.2, 1.5], [L - 0.3, 1.5], [L - 0.3, D - 0.3], [0.3, D - 0.3]], 103.5, '#85817a', S.roof);
  const R = [[0, 0], [11, 0], [11, 4], [21, 4], [21, 0], [39.5, 0], [39.5, 1.2], [L, 1.2], [L, D], [0, D]]; R.forEach((p, i) => { const q = R[(i + 1) % R.length], T = i < 2 || i > 7 ? 104.3 : i === 2 ? 103.6 : i < 6 ? 104.9 : 104.5, l = Math.hypot(q[0] - p[0], q[1] - p[1]); k.wall(p, q); k.box(0, -0.02, T - 0.06, l, 0.32, T, '#a0998a', S.concrete, 'd'); k.sheet(l, 103.4, 0, T, 0.3, SHADE, S.plaster); }); k.at();
  k.sheet(39.5, 104.4, 39.5, 104.9, 0, SHADE, S.plaster); for (const [x, y] of [[6, 12], [15, 10], [31, 13], [46, 12]]) k.box(x, y, 103.5, x + 2.6, y + 2, 105, '#a9a192', S.plaster, 'd');
  return { k };
}
export const oldTop = () => 14.9;

/** Self-service car wash: a long vault of pale sheets on dark red frames, a white fence of corrugated sheets before it, a cream panel at its end */
export function carwash(ground) {
  const k = start(ground), L = 32.2, D = 6.7, E = 99.95, C = 101.45, RED = '#6b3f3f', N = 10, m = D / 2, arc = (y) => E + (C - E) * (1 - ((y - m) / (m + 0.35)) ** 2), Y = Array.from({ length: N + 1 }, (_, i) => -0.35 + ((D + 0.7) * i) / N), g = (x, y) => k.ground(x, y);
  Y.slice(1).forEach((b, i) => { const a = Y[i]; k.quad([0, a, arc(a)], [L, a, arc(a)], [L, b, arc(b)], [0, b, arc(b)], '#b5b2ab', S.metal); k.quad([0, b, arc(b) - 0.03], [L, b, arc(b) - 0.03], [L, a, arc(a) - 0.03], [0, a, arc(a) - 0.03], '#7f6462', S.metal); });
  for (let i = 0; i <= 7; i++) { const x = 0.1 + (i * (L - 0.2)) / 7; k.tube(Y.map((y) => [x, y, arc(y) - 0.08]), 0.06, 5, RED, S.metal); k.beam([x, -0.2, E - 0.1], [x, D + 0.2, E - 0.1], 0.08, 0.12, RED, S.metal); for (const y of [0.1, D - 0.1]) k.box(x - 0.07, y - 0.07, g(x, y) - 0.2, x + 0.07, y + 0.07, E, RED, S.metal, 'du'); for (const e of [0.3, 0.7]) k.tube([[x, m, E - 0.1], [x, D * e, arc(D * e) - 0.1]], 0.03, 4, RED, S.metal); if (i) k.board(x - 2.6, E - 0.42, x - 2, E - 0.1, -0.2, { g: '#dcdad3', d: 0.02, name: 'bay' }); }
  for (const y of [-0.2, D + 0.2]) k.beam([0, y, E - 0.1], [L, y, E - 0.1], 0.1, 0.16, RED, S.metal);
  // walls between the bays, the machines on them
  for (let i = 0; i < 7; i++) { const x = 0.1 + (i * (L - 0.2)) / 7, z = g(x, 4) - 0.2; k.box(x - 0.05, 1.6, z, x + 0.05, D - 0.3, z + 2.3, '#c3c8c8', S.metal, 'd'); k.box(x + 0.06, 4.6, z + 0.9, x + 0.36, 5.3, z + 2.1, '#5b7fa3', S.metal); } k.sheet(L, g(L, D) - 0.3, 0.1, g(L, D) + 2.1, D - 0.25, '#b7babb', S.slat); k.quad([L, D - 0.24, g(9, 6) - 0.4], [0.1, D - 0.24, g(9, 6) - 0.4], [0.1, D - 0.24, g(L, D) + 2.1], [L, D - 0.24, g(L, D) + 2.1], '#aeb2b3', S.metal);
  // cream panel at the end, frame of steel behind it
  k.box(L - 0.15, 3.9, g(L, 5) - 0.3, L + 0.05, 9.6, 99.4, '#d6d1bf', S.metal, 'd'); for (const y of [9.7, 11.2]) k.box(L - 0.1, y, g(L, y) - 0.2, L, y + 0.1, 99.7, '#8c8578', S.metal, 'd'); for (const z of [98.4, 99.6]) k.box(L - 0.1, 9.6, z, L, 11.3, z + 0.08, '#8c8578', S.metal);
  // fence: white before the vault, blue-grey round the corner, lower behind the panel
  const run = (P, h, col, n = 1) => P.slice(1).forEach((q, i) => { const p = P[i], l = k.wall(p, q), z = [0, l].map((u) => { const e = u / l; return g(p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e); }), c = Math.max(Math.round(l / 6), 1); for (let j = 0; j < c; j++) { const a = (l * j) / c, b = (l * (j + 1)) / c, za = z[0] + ((z[1] - z[0]) * j) / c, zb = z[0] + ((z[1] - z[0]) * (j + 1)) / c; ribs(k, a, za - 0.3, b, za + h, 0, col, zb + h, zb - 0.3); k.quad([b, 0.03, zb - 0.3], [a, 0.03, za - 0.3], [a, 0.03, za + h], [b, 0.03, zb + h], col, S.metal); k.box(a, -0.03, za + h - 0.02, b, 0.05, za + h + 0.03, '#c6c7c4', S.metal); } k.at(); });
  run([[-0.6, -1.5], [28.9, -1.5]], 1.62, '#d5d5d0'); run([[28.9, -1.5], [32.6, 3.8]], 1.5, '#a9b1b6'); run([[32.4, 9.8], [32.2, 19]], 1.15, '#a7aeb2');
  // red arrows on the fence, the name over it
  { const z = g(27, -1.5) + 0.45; leaf(k, 25.6, z, 28.4, z + 0.95, { g: '#d5d5d0', px: 48, name: 'arrows', draw: (p) => { for (const x of [0.1, 0.52]) p.poly([[x, 0.5], [x + 0.17, 0.05], [x + 0.38, 0.05], [x + 0.38, 0.95], [x + 0.17, 0.95]], '#b5464a'); } }, -1.5); leaf(k, 19.6, g(20, -1.5) + 0.4, 22.6, g(20, -1.5) + 1.4, { g: '#d5d5d0', px: 48, name: 'splash', draw: (p) => { for (let i = 0; i < 9; i++) p.disc(0.12 + 0.76 * p.rnd(), 0.2 + 0.6 * p.rnd(), 0.08 + 0.16 * p.rnd(), '#b5464a'); } }, -1.5); }
  k.board(24.2, 98.42, 31, 99.62, -0.4, { g: '#e6e3dc', d: 0.06, px: 60, name: 'wash', t: [['ავტოსამრეცხაო', 0.1, 0.08, 0.88, 0.42, '#a5444a'], ['SELF service', 0.16, 0.56, 0.76, 0.36, '#3a3c40', { slant: 0.15 }]] }); k.quad([31, -0.39, 98.42], [24.2, -0.39, 98.42], [24.2, -0.39, 99.62], [31, -0.39, 99.62], '#b9b7b1', S.metal); for (const x of [25, 30.2]) k.box(x, -0.38, g(x, -0.4) - 0.2, x + 0.08, -0.3, 99.5, '#8b8a85', S.metal);
  return { k };
}
export const washTop = () => 11.45;

/** Billboard on two legs before the car wash, and the bank's small sign. Axes of the map, origin 284, 860 */
export function bankboard(ground) {
  const k = start(ground), z = k.ground(0, -2.4) - 0.3; k.at(0, 0, 0, 0.35); k.board(-1.35, 95.35, 1.35, 96.6, -2.2, { g: '#d2c285', d: 0.05, px: 44, name: 'yellowboard', draw: (p) => p.rect(0, 0, 1, 0.06, '#b7a56a').print(0.1, 0.22, 0.8, 0.6, 4, '#a08f5c') }); k.quad([1.35, -2.19, 95.35], [-1.35, -2.19, 95.35], [-1.35, -2.19, 96.6], [1.35, -2.19, 96.6], '#a39a7d', S.metal); for (const x of [-1.05, 0.97]) k.box(x, -2.19, z, x + 0.08, -2.11, 96.5, '#6f6b60', S.metal, 'd');
  for (let i = 0; i < 6; i++) { const x = -3 - i * 0.6, y = 4 + i * 1.7; k.box(x, y, k.ground(x, y) - 0.2, x + 0.05, y + 0.05, k.ground(x, y) + 1.1, '#8a8478', S.metal); } return { k };
}

/** Rubble wall beside the ramp to the yard, the wall cast in layers with its fence on top. Axes of the map, origin 284, 700 */
export function layerwall(ground) {
  const k = start(ground), X = (x) => x - 284, Y = (y) => y - 700, TOP = [[725.2, 97], [738, 97.9], [748, 98], [757, 97.7], [763.2, 97.2]], top = (y) => { let i = 1; while (i < TOP.length - 1 && y > TOP[i][0]) i++; const [a, b] = [TOP[i - 1], TOP[i]]; return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]); }, x = X(284.62);
  let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647, mix = (v) => '#' + [176, 164, 142].map((c) => Math.round(c * v).toString(16).padStart(2, '0')).join('');
  k.wall([x, Y(725.2)], [x, Y(763.2)]); const L = 38, N = 9; for (let j = 0; j < 17; j++) { const z0 = 91.4 + j * 0.42, tone = 0.86 + 0.2 * rnd(); for (let i = 0; i < N; i++) { const a = (L * i) / N, b = (L * (i + 1)) / N, h = [a, b].map((u) => Math.min(z0 + 0.42, top(725.2 + u))); if (h[0] <= z0 && h[1] <= z0) continue; k.quad([a, 0, z0], [b, 0, z0], [b, 0, Math.max(h[1], z0)], [a, 0, Math.max(h[0], z0 + 1e-3)], mix(tone * (0.95 + 0.1 * rnd())), S.concrete); } if (z0 + 0.42 < 96.9) k.box(0, -0.018 - 0.02 * rnd(), z0 + 0.38, L, 0, z0 + 0.42, mix(0.7), S.concrete, 'fb'); }
  for (const u of [7.2, 13.4, 21.5, 29.6]) k.box(u, -0.006, 91.5, u + 0.035, 0, top(725.2 + u) - 0.05, '#7d7159', S.concrete); for (let i = 0; i < 5; i++) { const u = 2 + i * 7.6 + 2 * rnd(); k.board(u, 92.6, u + 2.2, 94, 0, { g: mix(0.95), d: 0.004, px: 26, name: `mark${i}`, draw: (p) => { for (let e = 0; e < 3; e++) p.line(Array.from({ length: 6 }, () => [0.08 + 0.84 * p.rnd(), 0.15 + 0.7 * p.rnd()]), ['rgba(70,78,96,.5)', 'rgba(96,72,72,.45)', 'rgba(60,60,60,.4)'][e], 0.05); } }); }
  k.at(); TOP.slice(1).forEach((b, i) => { const a = TOP[i]; k.quad([x, Y(a[0]), a[1]], [x, Y(b[0]), b[1]], [x - 0.75, Y(b[0]), b[1]], [x - 0.75, Y(a[0]), a[1]], mix(0.92), S.concrete); }); k.wall([X(279.5), Y(725.2)], [x, Y(725.2)]); k.sheet(0, 91.4, 5.12, 97, 0, mix(0.9), S.concrete); k.wall([x, Y(763.2)], [X(280.5), Y(763.2)]); k.quad([0, 0, 91.5], [4.12, 0, 91.5], [4.12, 0, 97.4], [0, 0, 97.2], mix(0.88), S.concrete); k.at();
  rails(k, TOP.map(([y, z]) => [X(283.95), Y(y + (y < 730 ? 0.6 : y > 760 ? -0.6 : 0)), z]), 1, { n: 2, step: 1.9, col: '#5e625f' });
  // Rubble beside the ramp, steps and a rail along the street
  { const P = [[276, 652, 92.6], [280, 655, 92.1], [284.25, 658.4, 90.7]]; P.slice(1).forEach((b, i) => { const a = P[i], l = k.wall([X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]); k.quad([0, 0, 89], [l, 0, 89], [l, 0, b[2]], [0, 0, a[2]], '#a5987f', S.stone); k.quad([0, 0, a[2]], [l, 0, b[2]], [l, 0.4, b[2]], [0, 0.4, a[2]], '#b0a48c', S.concrete); k.quad([l, 0.4, 89], [0, 0.4, 89], [0, 0.4, a[2]], [l, 0.4, b[2]], '#a5987f', S.stone); }); k.at(); }
  { const h = (y) => k.ground(X(283.6), Y(y)); for (let i = 0; i < 9; i++) { const y = 660 + i * 1.5; k.box(X(282.2), Y(y), h(y) - 0.5, X(283.7), Y(y) + 0.4, h(y) + 0.12, '#aaa08c', S.concrete, 'd'); } rails(k, [660, 667, 673.5].map((y) => [X(284), Y(y), h(y)]), 0.95, { n: 1, step: 1.8, col: '#6b6a64' }); }
  return { k };
}

/** Fence of cream panels round the yard of the filling station, a small sign on two legs. Axes of the map, origin 284, 545 */
export function creamfence(ground) {
  const k = start(ground), X = (x) => x - 284, Y = (y) => y - 545, g = (x, y) => k.ground(X(x), Y(y)); const run = (a, b, n, tint) => { for (let i = 0; i < n; i++) { const P = [i / n, (i + 1) / n].map((e) => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e]), z = Math.min(...P.map((p) => g(...p))) - 0.35, t = Math.max(...P.map((p) => g(...p))) + 1.85, l = k.wall([X(P[0][0]), Y(P[0][1])], [X(P[1][0]), Y(P[1][1])]); k.box(0.03, 0, z, l - 0.03, 0.09, t, tint[i % tint.length], S.concrete, 'd'); k.box(-0.06, -0.03, z, 0.06, 0.12, t + 0.04, '#7d7462', S.concrete, 'd'); if (i % 4 === 2) k.board(0.3, z + 0.7, l - 0.3, z + 1.7, 0, { g: '#cbbf9f', d: 0.004, px: 24, name: `scrawl${i % 3}`, draw: (p) => p.line(Array.from({ length: 7 }, () => [0.08 + 0.84 * p.rnd(), 0.2 + 0.6 * p.rnd()]), 'rgba(84,80,78,.5)', 0.06) }); k.at(); } };
  run([251, 529], [283.6, 529], 16, ['#cbbf9f', '#c5b998', '#cfc4a8']); run([283.6, 529], [283.6, 561], 16, ['#c5baa0', '#b9b1a0', '#cdc2a5']); { const x = X(283.6), y = Y(590), z = g(283.6, 590); k.at(x, y, 0, 0.15); k.board(-0.7, z + 1.3, 0.7, z + 2.05, 0, { g: '#e4e3de', d: 0.04, px: 60, name: 'smallsign', draw: strokes(7, '#4b4e54', 0.12, 0.76, 0.3, 0.3) }); k.quad([0.7, 0.01, z + 1.3], [-0.7, 0.01, z + 1.3], [-0.7, 0.01, z + 2.05], [0.7, 0.01, z + 2.05], '#a9a8a3', S.metal); for (const e of [-0.45, 0.41]) k.box(e, 0.01, z - 0.3, e + 0.05, 0.06, z + 1.4, '#8f8d87', S.metal, 'd'); }
  return { k };
}
