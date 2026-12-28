// Red house of the restaurant at Vekua 79, beside the painted wall: its street front is in redfront.js; here are its boards, gutter and other sides, the iron landing with
// the stair of stone up to its door, the striped canopy over it, and the covered terrace that goes on north, above a red wall, as far as the pet shop (petshop.js).
// Measured on a resident's photograph by day and on street photographs of June 2024 (KartaView, CC BY-SA 4.0). Where the two differ the later one is followed: by June 2024
// the canopy had come, the door had turned black and the round sign had moved from an arm under the eave down to the ledge. The planters stand a little farther north than
// in 2024, clear of the painting, as on the photograph of December 2026. Backs, the inside of the terrace and what the strips of light do at night are assumed.
import { S } from './kit.js';
import { opener, rails } from './parts.js';
import { RED, START, redfront } from './redfront.js';
import { NORTH } from './sheet.js';
import { two } from './upper.js';

const start = opener(NORTH, 44), STEEL = '#b4b8b9', DARK = '#2b2d2f', CREAM = '#dcd6c0', GLOW = '#ffa24e', BRICK = '#8a5644', PLANK = '#a5744f';
/** Ground, ledge and roof of the house above the sea; length and depth; north end of the terrace; depth of the terrace */
const g = 43.2, F = 46.4, T = 49.6, M = 9, D = 5.8, FAR = -12.12, IN = 5.9;
/** Landing: from, to, how far it stands out, its height; the stair goes down from its south end to `foot`, `low` */
export const LANDING = { a: -3.15, b: -1.45, out: 1.2, z: 46.52, foot: 3.1, low: 43.9, n: 17 };

/** Leaves over a pot or a box: small pointed blades that bend outwards */
function leaves(k, x, y, z, a, b, h, n, cols, seed = 7) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const u = x + (r() - 0.5) * a, v = y + (r() - 0.5) * b, t = r() * 6.283, c = Math.cos(t), d = Math.sin(t), l = h * (0.6 + 0.6 * r()), w = l * 0.075; two(k, [[u - d * w, v + c * w, z], [u + d * w, v - c * w, z], [u + c * l * 0.45 + d * w, v + d * l * 0.45 - c * w, z + l * 0.8], [u + c * l * 0.75, v + d * l * 0.75, z + l * (0.55 + 0.4 * r())]], cols[i % cols.length], S.metal); }
}
const GREENS = ['#5f8a3c', '#77a048', '#4c7033', '#8fae58'];

/** Round sign on both sides of a plate that stands out from the wall: two words in cream on blue inside a pale ring */
function disc(k, x, y, z, r) {
  const o = [...k.o], P = (q) => Array.from({ length: 28 }, (_, i) => [r + Math.cos(i * 0.2244) * q, z + Math.sin(i * 0.2244) * q]), t = 0.045, B = '#2d3866';
  for (const s of [1, -1]) { s > 0 ? k.at0(o, x + t, y - 2 * r, Math.PI / 2) : k.at0(o, x - t, y, -Math.PI / 2); k.plate(P(r), 0, t, '#d5d2c6', S.metal); k.plate(P(r * 0.93), -t, 0.006, B, S.metal); k.board(r * 0.35, z - r * 0.65, r * 1.65, z + r * 0.65, -t - 0.008, { g: B, d: 0.004, px: 190, paint: true, name: 'roundsign', draw: (p) => p.disc(0.5, 0.5, 0.485, '#d5d2c6', 0.022), t: [['ცივ', 0.2, 0.17, 0.6, 0.32, '#e6dfc4'], ['ცივი', 0.16, 0.51, 0.68, 0.32, '#e6dfc4']] }); } k.o = o;
}

/** Gutter along the eave with its brackets, a box at the corner, the pipe down: bare metal to the ledge, painted red below it */
function gutter(k) {
  const x0 = START - 0.32, C = '#9b9d9c', y = -0.32, z = T + 0.06; k.tube([[x0, y, z], [M + 0.02, y, z - 0.05]], 0.075, 8, C, S.metal); for (let x = x0 + 0.5; x < M; x += 0.86) k.tube(Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (0.1 - i * 0.24); return [x, y + Math.cos(a) * 0.088, z - 0.02 + Math.sin(a) * 0.088]; }), 0.014, 4, '#6f7272', S.metal);
  k.box(M, y - 0.13, T - 0.16, M + 0.24, y + 0.14, T + 0.18, '#c4c7c6', S.metal); k.beam([M + 0.12, y, T - 0.16], [M + 0.12, y + 0.1, T - 0.42], 0.13, 0.13, '#c4c7c6', S.metal);
  k.tube([[M + 0.12, y + 0.08, T - 0.34], [M + 0.08, -0.1, T - 0.62], [M + 0.08, -0.1, F + 0.42], [M + 0.02, -0.16, F + 0.2], [M - 0.06, -0.16, F + 0.02], [M - 0.07, -0.13, F - 0.2]], 0.06, 8, '#b9bcba', S.metal); k.tube([[M - 0.07, -0.13, F - 0.16], [M - 0.07, -0.1, 44.62]], 0.063, 8, '#9c3438', S.metal);
  // A wavy string of small lights under the eave, along the street and round the corner
  const wave = (a, b, h, at, n = Math.round((b - a) * 2.2)) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return at(t, h + 0.035 * Math.sin(t * 2.3) + 0.02 * Math.sin(t * 5.1)); }); k.tube(wave(START - 0.2, M, T - 0.05, (t, h) => [t, -0.27, h]), 0.013, 4, '#d8d4c8', S.lamp); k.tube(wave(0, D, T - 0.06, (t, h) => [M + 0.13, t, h]), 0.013, 4, '#cfcbdc', S.lamp);
}

/** The iron landing on two black posts, the steps of pale stone, the rails with their two lines of light, a glass cabinet under the landing */
function stair(k) {
  const { a, b, out, z, foot, low, n } = LANDING, y = -out, X = (i) => b + ((foot - b) * i) / n, Z = (i) => z - ((z - low) * i) / n; k.box(a, y, z - 0.1, b, 0.1, z, '#4a4c4d', S.metal); k.box(a + 0.05, y + 0.05, z, b, 0.12, z + 0.012, '#8f8a7e', S.concrete, 'd'); for (const x of [-2.5, b - 0.09]) k.box(x - 0.055, y + 0.02, g, x + 0.055, y + 0.13, z - 0.08, DARK, S.metal, 'du');
  for (let i = 0; i < n; i++) { const h = Z(i + 1); k.box(X(i), y + 0.03, h - 0.02, X(i) + 0.03, -0.01, Z(i) - 0.035, '#c9b88c', S.concrete, 'udb'); k.box(X(i) - 0.02, y, h - 0.045, X(i + 1) + 0.035, 0, h, '#ddd5c0', S.concrete); }
  for (const v of [y + 0.05, -0.12]) k.beam([X(0) + 0.1, v, Z(0) - 0.24], [X(n) - 0.1, v, Z(n) - 0.2], 0.05, 0.14, DARK, S.metal); two(k, [[X(0), y + 0.08, Z(0) - 0.16], [X(n), y + 0.08, Z(n) - 0.16], [X(n), -0.02, Z(n) - 0.16], [X(0), -0.02, Z(0) - 0.16]], '#6d675c', S.concrete);
  // Rails: round the landing, down on the outer side to a post that bends to the ground, and one bar along the wall
  const h = 1.12, o = { col: STEEL, r: 0.026 }, e = y + 0.02, line = (d) => [[a + 0.03, e - 0.03, z + d], [b - 0.2, e - 0.03, z + d], [foot - 0.1, e - 0.03, low + 0.14 + d]]; rails(k, [[a + 0.03, 0, z], [a + 0.03, e, z], [b - 0.2, e, z]], h, { ...o, n: 3, step: 0.55 }); for (const d of [h, h * 0.68, h * 0.36]) k.tube(line(d).slice(1).map(([u, v, q]) => [u, v + 0.03, q]), d === h ? 0.032 : 0.019, 6, STEEL, S.metal);
  for (let i = 1; i <= 9; i++) { const t = i / 9, u = b - 0.2 + (foot - 0.1 - b + 0.2) * t, q = z + (low + 0.14 - z) * t, long = i === 4 || i === 9; k.tube([[u, e, q + (long ? -0.12 : h * 0.36)], [u, e, q + (long ? h : i % 2 ? h * 0.68 : h)]], long ? 0.03 : 0.013, 5, STEEL, S.metal); }
  k.tube([[foot - 0.1, e, low + 0.14 + h], [foot + 0.04, e, low + 0.02 + h], [foot + 0.05, e, low + h * 0.8], [foot - 0.08, e, low + h * 0.68]], 0.03, 6, STEEL, S.metal); k.tube([[-0.95, -0.09, F + 0.98], [foot, -0.09, low + 1.1], [foot + 0.12, -0.09, low + 0.9], [foot + 0.12, -0.03, low + 0.78]], 0.028, 6, STEEL, S.metal); for (const [u, q] of [[-0.55, 47.13], [1.1, 46.15], [2.7, 45.2]]) k.tube([[u, 0, q - 0.09], [u, -0.09, q - 0.02]], 0.014, 4, STEEL, S.metal);
  for (const d of [h * 0.7, h * 0.38]) k.tube(line(d).map(([u, v, q]) => [u, v - 0.012, q]), 0.012, 4, GLOW, S.lamp); for (let i = 0; i < 4; i++) k.box(a + 0.62 + i * 0.16, y + 0.2, z - 0.2 - 0.04 * (i % 2), a + 0.7 + i * 0.16, y + 0.28, z - 0.11 - 0.04 * (i % 2), '#fff6e2', S.lamp);
  // Under it: a cabinet with a glass front, turquoise head, lilac side; pots by the door
  { const p = -3.4, q = -1.66, w = -0.52, c = low - 0.05; k.box(p, w, g, q, -0.02, c + 1.98, '#b3a4c0', S.metal, 'dl'); k.sheet(p + 0.06, c + 0.35, q - 0.06, c + 1.6, w - 0.01, '#30383c', S.gloss); k.box(p, w - 0.03, c + 1.64, q, w, c + 1.98, '#3f9db0', S.metal, 'l'); for (const u of [p + 0.03, (p + q) / 2, q - 0.03]) k.box(u - 0.03, w - 0.03, c + 0.3, u + 0.03, w, c + 1.64, '#c9cccb', S.metal, 'l'); }
  for (const [u, v, r] of [[a + 0.32, y + 0.34, 0.16], [-0.98, 0.1, 0.13]]) { const q = v > 0 ? F + 0.1 : z; k.pole(u, v, q, q + 0.3, r * 0.75, r, 8, '#3d4a4c', S.metal); leaves(k, u, v, q + 0.28, r, r, 0.42, 44, ['#4f7a38', '#6c9444', '#a8a04a', '#5f8a3c'], 11 + Math.round(r * 100)); }
}

/** Striped canopy over the landing: slats along the wall, a low front edge, open ends of the same slats; a basket of flowers under its corner */
function canopy(k) {
  const a = -3.42, b = -0.56, R = 1.62, z0 = 49.5, z1 = 49.2, n = 9, y = (i) => -(R * i) / n, z = (i) => z0 - ((z0 - z1) * i) / n, P = (i) => (i % 2 ? '#8f7f5c' : CREAM); for (let i = 0; i < n; i++) two(k, [[a, y(i + 1), z(i + 1)], [b, y(i + 1), z(i + 1)], [b, y(i), z(i)], [a, y(i), z(i)]], P(i), S.metal);
  for (let j = 0; j < 3; j++) { const t = 0.066 * j; two(k, [[a, -R, z1 - t - 0.066], [b, -R, z1 - t - 0.066], [b, -R, z1 - t], [a, -R, z1 - t]], P(j), S.metal); } for (const x of [a, b]) for (let j = 0; j < 6; j++) { const h = (i) => z0 + 0.02 - (0.54 * i) / 6, l = (i) => z1 - (0.2 * i) / 6; two(k, [[x, -R, l(j + 1)], [x, 0, h(j + 1)], [x, 0, h(j)], [x, -R, l(j)]], P(j), S.metal); }
  for (const x of [a + 0.06, b - 0.06]) k.beam([x, -0.02, 48.92], [x, -R + 0.05, z1 - 0.17], 0.03, 0.03, '#8b8d8c', S.metal); { const [x, v, q] = [a + 0.62, -R + 0.2, 48.72]; k.pole(x, v, q, q + 0.2, 0.09, 0.15, 8, '#3a3436', S.metal); k.tube([[x, v, q + 0.2], [x, v, z1 - 0.1]], 0.006, 4, DARK, S.metal); leaves(k, x, v, q + 0.16, 0.26, 0.26, 0.2, 60, ['#6a3a78', '#8c5a9a', '#4f7a38', '#a83a4a', '#b78ac0'], 5); }
}

/** The terrace: a red wall towards the street, brick piers with white globes, boards with crossed laths between them, dark film up to a low dark roof; a rusty sheet over the pavement by the shop */
function terrace(k) {
  const W = 47.72, H = 48.44, roof = (x) => 49.12 + (0.28 * (START - x)) / (START - FAR), P = [FAR + 0.24, -7.9, START - 0.22], o = [...k.o]; k.sheet(FAR, g, START, W, 0, RED, S.plaster); k.box(FAR, 0, W - 0.03, START, 0.35, W, '#7c3a34', S.concrete, 'dl');
  for (const x of P) { k.box(x - 0.2, 0, W, x + 0.2, 0.36, H + 0.12, BRICK, S.brick, 'd'); k.box(x - 0.23, -0.03, H + 0.12, x + 0.23, 0.39, H + 0.17, '#6d463a', S.concrete); k.tube(Array.from({ length: 7 }, (_, i) => [x, 0.17, H + 0.17 + 0.2 * (i / 6)]), (t) => 0.1 * Math.sqrt(Math.max(0.02, 1 - (2 * t - 1) ** 2)), 8, '#f0ede2', S.lamp); }
  P.slice(1).forEach((b, i) => { const x0 = P[i] + 0.2, x1 = b - 0.2, n = 2; k.box(x0, 0.12, W, x1, 0.18, H - 0.03, PLANK, S.wood, 'dl'); k.box(x0, 0.05, H - 0.05, x1, 0.22, H + 0.03, '#c9b79c', S.wood, 'l'); k.box(x0, 0.06, W + 0.02, x1, 0.13, W + 0.09, '#7a5238', S.wood, 'l'); for (let j = 0; j < n; j++) { const p = x0 + ((x1 - x0) * j) / n, q = x0 + ((x1 - x0) * (j + 1)) / n; k.beam([p, 0.09, W + 0.08], [q, 0.09, H - 0.06], 0.05, 0.04, '#7a5238', S.wood); k.beam([q, 0.09, W + 0.08], [p, 0.09, H - 0.06], 0.05, 0.04, '#7a5238', S.wood); if (j) k.box(p - 0.03, 0.07, W + 0.05, p + 0.03, 0.12, H - 0.05, '#7a5238', S.wood, 'l'); }
    k.quad([x0 - 0.2, 0.2, H], [x1 + 0.2, 0.2, H], [x1 + 0.2, 0.2, roof(x1)], [x0 - 0.2, 0.2, roof(x0)], '#37322f', S.gloss); for (const u of [x0, (x0 + x1) / 2, x1]) k.box(u - 0.025, 0.14, H, u + 0.025, 0.2, roof(u), '#a9aaa6', S.metal, 'ud'); });
  // Roof with a bent edge, dark underneath; the sides nobody photographed
  const e = [FAR + 0.03, START - 0.05], z = [roof(e[0]), roof(e[1])], up = 0.55; two(k, [[e[0], -0.45, z[0]], [e[1], -0.45, z[1]], [e[1], IN, z[1] + up], [e[0], IN, z[0] + up]], '#4d4844', S.sheet); k.quad([e[0], -0.47, z[0] - 0.1], [e[1], -0.47, z[1] - 0.1], [e[1], -0.47, z[1] + 0.03], [e[0], -0.47, z[0] + 0.03], '#6a5f56', S.metal);
  k.wall([START, IN], [FAR, IN]); k.sheet(0, 44.5, START - FAR, H, 0, '#7f7468', S.plaster); k.quad([0, 0, H], [START - FAR, 0, H], [START - FAR, 0, z[0] + up], [0, 0, z[1] + up], '#3a3633', S.gloss); k.wall([FAR, IN], [FAR, 0]); k.sheet(0, 44.5, IN, H, 0, '#7f7468', S.plaster); k.o = o;
  // The rusty sheet on its frame, with needles of the pines on it
  { const a = FAR + 0.1, b = -6.6, q = 46.5, R = 1.55; two(k, [[a, -R, q - 0.1], [b, -R, q - 0.1], [b, 0, q], [a, 0, q]], '#7c5a40', S.rib); k.tube([[a, -R, q - 0.12], [b, -R, q - 0.12], [b, 0, q - 0.03]], 0.025, 4, '#6a5a50', S.metal); k.tube([[a, 0, q - 0.38], [b, 0, q - 0.38]], 0.018, 4, '#b98f88', S.metal); for (const u of [a + 0.05, (a + b) / 2, b - 0.05]) { k.tube([[u, -R, q - 0.12], [u, 0, q - 0.38]], 0.018, 4, '#6a5a50', S.metal); } let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const u = a + (b - a) * r(), v = -R * r(), w = 0.14 + 0.2 * r(), h = q - 0.1 + 0.1 * (1 + v / R) + 0.015; k.quad([u - w, v - w * 0.6, h], [u + w * 0.8, v - w * 0.5, h], [u + w, v + w * 0.5, h + 0.03], [u - w * 0.7, v + w * 0.6, h + 0.03], ['#8a6a48', '#a08058', '#75583c'][i % 3], S.plaster); } }
}

/** Planters of planks on the pavement: [u, y, length, turn] */
export const PLANTERS = [[1.9, -4.9, 1.1, 1.45], [0.4, -4.6, 1.1, 1.5], [3.5, -2.1, 1, 0.12]];
function planters(k) {
  const o = [...k.o]; PLANTERS.forEach(([u, y, l, a], n) => { const z = k.ground(u, y); k.at0(o, u, y, a); const w = 0.55, h = z + 0.86; k.box(-l / 2 + 0.05, -w / 2 + 0.05, z - 0.1, l / 2 - 0.05, w / 2 - 0.05, z + 0.05, '#4a3a30', S.wood, 'd'); k.box(-l / 2, -w / 2, z + 0.04, l / 2, w / 2, h, '#a65f38', S.wood, 'u'); k.flat([[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]], h - 0.03, '#4b3b2c', S.plaster); for (let i = 1; i < 6; i++) k.box(-l / 2 + (l * i) / 6 - 0.005, -w / 2 - 0.004, z + 0.05, -l / 2 + (l * i) / 6 + 0.005, w / 2 + 0.004, h - 0.01, '#6e3d24', S.wood, 'udfb'); leaves(k, 0, 0, h - 0.04, l * 0.8, w * 0.8, 0.34, 130, GREENS, 21 + n * 8); }); k.o = o;
}

export function redterrace(ground) {
  const k = start(ground); redfront(k, M, g, F, T); gutter(k); k.box(START - 0.25, -0.28, T, M + 0.12, D + 0.15, T + 0.12, '#8d8a84', S.metal);
  // Name board: its letters shine red at night; the round sign on the ledge
  k.board(1.64, 48.89, 3.96, 49.57, 0.02, { g: '#1d1c20', d: 0.14, px: 100, edge: '#1f1f22', name: 'redsign', t: [['რესტორანი', 0.09, 0.1, 0.82, 0.36, '#cf2f4e', { full: true, weight: 800 }], ['ფიჭვები', 0.13, 0.54, 0.72, 0.36, '#cf2f4e', { full: true, weight: 800 }], ['რესტორანი', 0.095, 0.12, 0.81, 0.32, '#ff9db0', { full: true, weight: 300 }], ['ფიჭვები', 0.135, 0.56, 0.71, 0.32, '#ff9db0', { full: true, weight: 300 }]] }); disc(k, 0.42, -0.04, 46.74, 0.31);
  stair(k); canopy(k); terrace(k); planters(k);
  // South wall, towards the clinic: two tall windows with pale blinds, a pier of white bricks with a pipe between them, an air conditioner below it
  k.wall([M, 0], [M, D]); { const W = [[1.28, 2.6], [3.2, 4.5]]; k.holed(0, g, D, T, W.map(([a, b]) => [a, 47.24, b, 49.08]), 0, 0.18, RED, S.plaster); for (const [a, b] of W) { k.window(a, 47.24, b, 49.08, 0.16, { n: 1, col: '#b9b6ac' }); k.sheet(a + 0.06, 47.3, b - 0.06, 49.02, 0.15, '#8a8878', S.gloss); } } k.box(2.69, -0.05, F, 3.11, 0, T - 0.05, '#c6c7c3', S.brick, 'l'); k.tube([[2.95, -0.08, F + 0.7], [2.92, -0.08, 48.2], [2.98, -0.08, 48.75]], 0.03, 5, DARK, S.metal); k.cooler(2.75, 46.62);
  k.wall([M, D], [START, D]); k.sheet(0, 45, M - START, T, 0, '#9a8a7c', S.plaster); k.box(1.4, -0.05, F, 2.5, 0.02, F + 2.2, '#4a4c4e', S.metal); k.window(3, F, 4.6, F + 2.3, -0.03, { n: 2, col: '#4a4c4e', pane: '#59646a' }); k.wall([START, D], [START, 0]); k.sheet(0, g, D, T, 0, RED, S.plaster); k.at();
  // Cord of lights wound round the pine close to the south wall; its trunk stands in vetclinic.js
  k.tube(Array.from({ length: 78 }, (_, i) => { const a = i * 0.7, z = 46.6 + i * 0.056, t = (z - 45.6) / 7.8; return [9.75 - 0.3 * t + Math.cos(a) * 0.265, 1.7 + 0.2 * t + Math.sin(a) * 0.265, z]; }), 0.012, 3, '#d8d2c2', S.lamp);
  // Behind it, over the steps' head: an arched roof of iron waves above a terrace with a rail of laths
  const x0 = M - 0.7, x1 = M + 1.2, y0 = D + 0.3, y1 = 9.4, P = Array.from({ length: 8 }, (_, i) => { const a = (i / 7) * 1.35; return [x0 + (x1 - x0) * (Math.sin(a) / Math.sin(1.35)), 49.2 + 1.8 * ((Math.cos(a) - Math.cos(1.35)) / (1 - Math.cos(1.35)))]; }); for (let i = 0; i < 7; i++) { const [a, z] = P[i], [b, e] = P[i + 1], q = [[a, y0, z], [b, y0, e], [b, y1, e], [a, y1, z]], uv = [[y0, i], [y0, i + 1], [y1, i + 1], [y1, i]]; k.quad(...q, '#b9b2ac', S.sheet, uv); k.quad(...[...q].reverse(), '#7d6a62', S.sheet, [...uv].reverse()); } for (const y of [y0 + 0.1, y1 - 0.1]) k.pole(x1 - 0.1, y, 46, 49.3, 0.04, 0.04, 6, '#5c4a42', S.metal);
  k.box(x0, y0, 45, x1 - 0.1, y1, 47.6, '#8a4a34', S.plaster, 'd'); const o = [...k.o]; for (const [p, q] of [[[x1 - 0.15, y0], [x1 - 0.15, y1]], [[x0, y0 + 0.05], [x1 - 0.1, y0 + 0.05]]]) { const l = k.wall(p, q); for (const z of [0.06, 0.94]) k.box(0, -0.03, 47.6 + z, l, 0.03, 47.67 + z, '#6a4632', S.wood); const n = Math.max(1, Math.round(l / 0.8)); for (let i = 0; i < n; i++) { const a = (l * i) / n, b = (l * (i + 1)) / n; k.beam([a, 0, 47.7], [b, 0, 48.55], 0.05, 0.03, '#7a5238', S.wood); k.beam([b, 0, 47.7], [a, 0, 48.55], 0.05, 0.03, '#7a5238', S.wood); } k.o = o; }
  return { k };
}
export const redTerraceTop = () => 5.72;
