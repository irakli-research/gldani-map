// The clinic for animals beside the footbridge over Vekua street, its yard, and the painted wall before it: a long picture of a vet, a goose, a mouse, a dog and
// a cat, steps, a short picture of a bored fish, a balustrade of turned balusters over both. Places and sizes after three photographs by a resident (December
// 2026) and street photographs of June 2024 (KartaView, CC BY-SA 4.0), good to about a hand along the wall and half a metre at the clinic. No photograph shows
// the back, the sides and the depth of the clinic: they are assumed. Signs in plain letters; the telephone number, a person's name and trade marks are left out.
// Axes of the wall and the yard: x as on the board, y from -900. Axes of the clinic: along its front from the left end, seen from the street. Heights above the sea of the map.
import { PAINT, S } from './kit.js';
import { hall, opener } from './parts.js';
import { CREST } from './sheet.js';
import { two } from './upper.js';
import { LONG, RISE, SHORT, animals, boredFish } from './vetmural.js';

const start = opener(CREST, 44), CONC = '#a49c8c', OLD = '#8f8774', PALE = '#c9c4b7', DARK = '#26282a', PVC = '#dfe0dc';
/** Front of the wall, top of the wall, pixels to a metre of the pictures */
export const WALL = { x: 3.5, top: 45.3, long: [17.6, 9.15], short: [8.08, 6.13] };
const PX = 150;

/** One turned baluster: a square foot, a round belly, a slender neck, a ring under the rail */
const TURNED = [[0, 0.055], [0.045, 0.055], [0.05, 0.036], [0.09, 0.05], [0.15, 0.067], [0.21, 0.055], [0.3, 0.032], [0.36, 0.036], [0.37, 0.05], [0.42, 0.052]];
/** Balustrade along the wall in the plane y: posts at these places, n balusters between two of them; ends: does the rail go on past the first and the last post */
function balustrade(k, z, posts, n, from, to, y = 0.13) {
  k.box(from, y - 0.09, z + 0.42, to, y + 0.09, z + 0.455, PALE, S.concrete); k.box(from, y - 0.115, z + 0.455, to, y + 0.115, z + 0.5, '#d2cdc1', S.concrete);
  const turned = (x) => k.tube(TURNED.map(([e]) => [x, y, z + e]), (t) => TURNED[Math.round(t * (TURNED.length - 1))][1], 7, PALE, S.concrete), all = [...posts, ...(to > posts.at(-1) + 0.3 ? [to] : [])];
  for (let i = 0; i + 1 < all.length; i++) { const a = all[i] + 0.1, b = all[i + 1] - (i + 1 < posts.length ? 0.1 : 0), m = i + 1 < posts.length ? n : Math.round((b - a) / 0.222); for (let j = 0; j < m; j++) turned(a + ((j + 0.5) * (b - a)) / m); }
  for (const x of posts) { k.box(x - 0.105, y - 0.12, z, x + 0.105, y + 0.12, z + 0.57, '#d2cdc1', S.concrete, 'd'); k.box(x - 0.13, y - 0.145, z + 0.55, x + 0.13, y + 0.145, z + 0.59, PALE, S.concrete); const r = 0.07; k.tube([0, 0.15, 0.5, 0.85, 1].map((t) => [x, y, z + 0.6 + 2 * r * t]), (t) => r * [0.45, 0.72, 1, 0.7, 0.12][Math.round(t * 4)], 9, PALE, S.concrete); }
}
/** Steps of concrete that go up from the front of the wall between x0 and x1 */
function flight(k, x0, x1, z0, z1, n, run, col) { for (let j = 0; j < n; j++) k.box(x0, run * j, z0 - 0.7, x1, j === n - 1 ? 2.84 : run * (j + 1), z0 + ((z1 - z0) * (j + 1)) / n, j % 3 === 1 ? '#99917f' : col, S.concrete, 'dl'); }
/** Leaves of laurel about a spot: large, stiff and shiny */
function laurel(k, x, y, z, r, h, seed, n = 60) {
  let q = seed * 7919 + 13; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3; i++) k.tube([[x, y, z - 0.1], [x + (rnd() - 0.5) * r, y + (rnd() - 0.5) * r, z + h * 0.7]], 0.018, 4, '#4f4234', S.metal); k.tube([0, 0.2, 0.55, 0.85, 1].map((t) => [x, y, z + h * (0.18 + 0.68 * t)]), (t) => r * [0.25, 0.62, 0.7, 0.45, 0.05][Math.round(t * 4)], 7, '#2f3f29', S.hedge);
  for (let i = 0; i < n; i++) { const a = i * 2.39996, t = rnd(), e = Math.sqrt(1 - (2 * t - 1) ** 2), c = [x + Math.cos(a) * r * e * 0.86, y + Math.sin(a) * r * e * 0.86, z + h * (0.2 + 0.74 * t)], b = a + (rnd() - 0.5) * 1.6, l = 0.13 + 0.09 * rnd(), w = 0.036, d = 0.25 - 0.9 * rnd(), u = [Math.cos(b) * l, Math.sin(b) * l, d * l], v = [-Math.sin(b) * w, Math.cos(b) * w, 0], P = (s, m) => c.map((o, j) => o + u[j] * s + v[j] * m); two(k, [P(-0.2, -0.5), P(0.5, -1), P(1.2, 0), P(0.5, 1)], ['#4d6a38', '#3f5a31', '#5d7a43', '#46632f'][i % 4], S.gloss); }
}
/** Thick trunk of an old pine; its crown is that of a tree of the map */
function trunk(k, x, y, z, h, r, lean, peel) {
  const n = 9, m = 13, P = (i, j) => { const t = i / n, a = (j * 2 * Math.PI) / m, R = r * (i ? 1.05 - 0.12 * t : 1.2) * (1 + 0.045 * Math.sin((j % m) * 2.4 + i * 0.9 + x)); return [x + lean[0] * t + 0.04 * Math.sin(i * 1.7 + x * 3) + Math.cos(a) * R, y + lean[1] * t + 0.04 * Math.sin(i * 2.3 + y) + Math.sin(a) * R, z - 0.3 + (h + 0.3) * t]; };
  // the grain of the bark runs up the trunk
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const e = (h / n) * i, f = (h / n) * (i + 1), c = 0.19; k.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), j % 3 ? '#8a7163' : '#7d6557', S.wood, [[e, j * c], [e, (j + 1) * c], [f, (j + 1) * c], [f, j * c]]); }
  if (peel) { // a long pale strip where the bark has come off, with a ragged edge
    const at = (i, u) => { const f = u - Math.floor(u), A = P(i, Math.floor(u)), B = P(i, Math.ceil(u)), p = A.map((v, e) => v + (B[e] - v) * f), a = x + (lean[0] * i) / n, b = y + (lean[1] * i) / n; return [a + (p[0] - a) * 1.03, b + (p[1] - b) * 1.03, p[2]]; }, E = [[1.6, 6.86, 7.1], [2.1, 6.5, 7.34], [2.6, 6.62, 7.62], [3.2, 6.3, 7.5], [3.7, 6.52, 7.72], [4.3, 6.4, 7.42], [4.9, 6.7, 7.5], [5.5, 6.88, 7.12]];
    const lay = (t, u) => { const i = Math.floor(t), f = t - i, A = at(i, u), B = at(i + 1, u); return A.map((v, e) => v + (B[e] - v) * f); };
    for (let q = 0; q + 1 < E.length; q++) { const [[s, a, b], [t, c, d]] = [E[q], E[q + 1]]; for (const [g, h, m, o] of [[a, 7, 7, c], [7, b, d, 7]]) k.quad(lay(s, g), lay(s, h), lay(t, m), lay(t, o), '#a78c74', S.wood, [[s, g * 0.19], [s, h * 0.19], [t, m * 0.19], [t, o * 0.19]]); }
  }
}

/** The painted wall with its balustrade, the steps at both ends and what stands in the yard; k: a kit whose y counts from -900 */
export function vetwall(k) {
  const { x, top, long, short } = WALL, low = 43; let L = k.wall([x, long[0]], [x, long[1]]);
  // The long picture; the ground rises to the left, so that the wall is lower there
  k.box(0, 0, low, L, 0.34, top, CONC, S.concrete, 'd'); { const [A, B, C, D] = k.page.room('vetmural', (LONG[0] / 100) * PX, (LONG[1] / 100) * PX, animals), h = LONG[1] / 100, e = RISE / 100, v = D[1] + ((A[1] - D[1]) * (h - e)) / h; k.quad([0, -0.006, top - h + e], [L, -0.006, top - h], [L, -0.006, top], [0, -0.006, top], PAINT, S.picture, [[A[0], v], B, C, D]); }
  balustrade(k, top, [0.3, 2.94, 5.55, 8.22], 11, 0.2, 8.32);
  k.board(8.145, top + 0.17, 8.295, top + 0.4, 0.008, { g: '#e4e1d6', d: 0.004, px: 160, name: 'warning', draw: (p) => p.poly([[0.5, 0.08], [0.94, 0.62], [0.06, 0.62]], '#26282a').poly([[0.5, 0.17], [0.83, 0.58], [0.17, 0.58]], '#d9b83a').line([[0.54, 0.27], [0.44, 0.42], [0.55, 0.42], [0.47, 0.54]], '#26282a', 0.035).print(0.14, 0.7, 0.72, 0.22, 3, '#8a8c8c') });
  // Steps to the right of it, of cast concrete between plain cheeks, and the ground they are cut into
  const s0 = L, s1 = long[0] - short[0]; flight(k, s0, s1, 43.72, top, 9, 0.28, '#a29a8b'); k.box(L - 0.85, 0.34, low, s0, 2.84, top, CONC, S.concrete, 'dr'); k.box(s1, 0.34, low, s1 + 0.6, 2.84, top, CONC, S.concrete, 'dr');
  // The short picture
  L = k.wall([x, short[0]], [x, short[1]]); k.box(0, 0, low, L, 0.34, top, CONC, S.concrete, 'd'); { const h = SHORT[1] / 100; k.quad([0, -0.006, top - h], [L, -0.006, top - h], [L, -0.006, top], [0, -0.006, top], PAINT, S.picture, k.page.room('vetfish', (SHORT[0] / 100) * PX, h * PX, boredFish)); } balustrade(k, top, [0.14], 7, 0.04, L);
  // Older steps to the left, rough and worn, and the block of earth that the red house stands on: red with the number of the house, ochre at its end
  k.wall([x, 19.62], [x, long[0]]); flight(k, 0, 2.02, 43.95, top, 9, 0.28, OLD); k.box(2.02, 0.02, low, 2.14, 2.84, top, OLD, S.concrete, 'd');
  k.box(-0.1, 0, low, 0, 5.1, 46.4, '#9a8464', S.plaster, 'd'); k.box(-1.22, 0, low, -0.1, 5.1, 46.42, '#a04542', S.plaster, 'dl'); k.board(-0.64, 45.55, -0.15, 45.84, 0, { g: '#3d7fc2', d: 0.03, px: 110, paint: true, name: 'no79', t: [['79', 0.56, 0.14, 0.32, 0.5, '#e6eaec']], draw: (p) => p.print(0.08, 0.2, 0.36, 0.42, 3, '#c9d8e6').rect(0.05, 0.74, 0.9, 0.03, '#c9d8e6').print(0.08, 0.82, 0.3, 0.1, 1, '#c9d8e6') }); k.at();

  // The yard: paving before the clinic, a kennel of boards with a low roof, a bench behind the fish, laurels and pots
  { const [X0, X1, Y0, Y1, z, e, r] = [4.25, 5.2, 11.35, 12.5, 45.3, 46.14, 46.38], c = (Y0 + Y1) / 2, W = '#8f6850'; for (let i = 0; i < 6; i++) k.box(X0, Y0, z + 0.06 + i * 0.13, X1, Y1, z + 0.185 + i * 0.13, i % 2 ? W : '#835d47', S.wood, 'ud'); k.box(X0 + 0.05, Y0 + 0.05, z, X1 - 0.05, Y1 - 0.05, z + 0.06, '#5a4030', S.wood, 'ud'); k.quad([X0 + 0.01, Y1, e - 0.02], [X0 + 0.01, Y0, e - 0.02], [X0 + 0.01, c - 0.02, r - 0.03], [X0 + 0.01, c + 0.02, r - 0.03], W, S.wood);
    for (const s of [-1, 1]) { const b = c + s * (0.5 * (Y1 - Y0) + 0.09), Q = [[X0 - 0.1, b, e - 0.035], [X1 + 0.1, b, e - 0.035], [X1 + 0.1, c, r], [X0 - 0.1, c, r]]; two(k, Q, '#4f3a31', S.roof); k.beam([X0 - 0.11, b, e - 0.04], [X0 - 0.11, c, r], 0.03, 0.04, '#6a4a38', S.wood); } }
  for (const [a, h] of [[0, 0.44], [0.13, 0.44], [0.26, 0.44]]) k.box(4.05 + a, 6.25, 45.35 + h, 4.16 + a, 7.55, 45.39 + h, '#a88a5c', S.wood); for (const h of [0.62, 0.76]) k.box(4.42, 6.25, 45.35 + h, 4.45, 7.55, 45.44 + h, '#a88a5c', S.wood); for (const b of [6.4, 7.35]) k.box(4.06, b, 45.2, 4.45, b + 0.05, 45.8, '#5f6163', S.metal);
  for (const [a, b, r, h, z] of [[4.95, 7.35, 0.62, 1.85, 45.35], [6.7, 16.6, 0.42, 1.35, 45.3], [6.75, 15.35, 0.46, 1.55, 45.3], [6.4, 12.9, 0.3, 1.05, 45.3], [5.2, 9.75, 0.42, 1.25, 45.4], [5.9, 9.35, 0.34, 1.0, 45.4]]) laurel(k, a, b, z, r, h, Math.round(a * 31 + b * 7), h > 1.5 ? 90 : 55);
  for (const [a, b] of [[5.2, 9.75], [5.9, 9.35], [6.4, 12.9]]) k.pole(a, b, 45.28, 45.58, 0.15, 0.21, 10, '#8a5a44', S.plaster);
  for (const [a, b, r, h, lean, peel] of [[5.4, 15.8, 0.33, 6.5, [0.05, 0]], [5.32, 13.65, 0.33, 6.5, [0.03, 0]], [5.52, 11.6, 0.33, 6.5, [0.03, 0]], [5, 9.3, 0.34, 8.4, [0.1, 0.35], 1], [8.85, 20.1, 0.29, 6.2, [0.05, 0]], [5.3, 20.05, 0.2, 7.5, [0.2, 0.3]]]) trunk(k, a, b, b > 20 ? 45.9 : 45.3, h, r, lean, peel);
}

/** Bars before a window */
const grid = (k, a, z0, b, z1, y) => { const n = Math.round((b - a) / 0.12), m = Math.round((z1 - z0) / 0.12); for (let i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; k.box(x - 0.006, y - 0.012, z0, x + 0.006, y, z1, '#d9dad6', S.metal, 'lud'); } for (let i = 1; i < m; i++) { const z = z0 + ((z1 - z0) * i) / m; k.box(a, y - 0.016, z - 0.006, b, y, z + 0.006, '#d9dad6', S.metal, 'lfb'); } };
/** A dog that sits, drawn in one line, and a heart */
const DOG = 'M30 88 Q14 78 10 64 Q8 52 18 50 Q26 50 30 60 Q34 48 44 50 Q50 54 48 64 M52 88 Q50 62 58 46 Q50 44 50 32 Q50 14 66 12 Q78 10 82 24 L92 32 Q92 42 80 42 Q76 56 84 72 Q90 80 90 88 M60 16 Q50 20 54 36 M4 94 Q50 86 96 94', BOWL = 'M22 14 H78 Q74 36 54 38 V72 H68 V80 H32 V72 H46 V38 Q26 36 22 14 Z', SNAKE = 'M34 90 Q24 74 50 66 Q76 58 62 48 Q44 42 38 30 Q36 20 48 22', PAW = 'M50 48 Q72 60 70 78 Q66 90 50 84 Q34 90 30 78 Q28 60 50 48 Z M20 38 a9 12 0 1 0 0.1 0 Z M40 18 a9 12 0 1 0 0.1 0 Z M62 18 a9 12 0 1 0 0.1 0 Z M82 38 a9 12 0 1 0 0.1 0 Z', HEART = 'M50 94 Q8 60 6 34 Q6 10 28 9 Q42 9 50 24 Q58 9 72 9 Q94 10 94 34 Q92 60 50 94 Z', CROSS = 'M42 20 H58 V42 H80 V58 H58 V80 H42 V58 H20 V42 H42 Z';
/** Pictures of bags and tins on a yellow sheet, without names */
const goods = (cols, rows) => (p) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = (i + 0.14) / cols, y = (j + 0.12) / rows, a = 0.72 / cols, b = 0.72 / rows, c = ['#d9d6cc', '#4d5258', '#cfa53a', '#b9bcb9', '#7a4a38'][(i * 2 + j * 3) % 5]; p.rect(x, y, a, b, c).rect(x, y, a, b * 0.14, 'rgba(60,56,48,.35)').rect(x + a * 0.16, y + b * 0.28, a * 0.68, b * 0.26, 'rgba(236,233,224,.8)').rect(x + a * 0.24, y + b * 0.64, a * 0.5, b * 0.2, 'rgba(120,70,54,.5)'); } };

export function vetclinic(ground) {
  const k = start(ground), L = 10.8, D = 4.5, F = 45.56, low = 44.4, T = 48.55, y = -0.012, BLUE = '#2d55a0', YEL = '#d3b433';
  hall(k, L, D, low, T, { col: '#a3937f', edge: 0.03, sill: 46.8 });
  // Walls of the front: rough render below, smooth above, a brown pier at the left end
  k.sheet(0, low, L, 46.75, 0, '#c9b9a2', S.hedge); k.sheet(0, 46.75, L, T, 0, '#9b8a78', S.plaster); k.box(-0.02, -0.05, low, 0.31, 0, T, '#86594b', S.plaster, 'l'); k.box(0, -0.75, low, L, 0, F - 0.03, '#a39d91', S.concrete, 'dl');
  k.shutter(0.31, F, 2.06, 48.02, -0.03, '#8b8a86'); k.box(0.31, -0.3, 48, 2.06, 0, 48.42, '#77777a', S.metal, 'l'); for (const x of [0.31, 2]) k.box(x, -0.08, F, x + 0.06, 0, 48, '#6d6e70', S.metal, 'l');
  // Slab of the roof, worn along its edge, a board of black under the signs that stand on it
  k.box(-0.15, -0.42, T, 11, D + 0.18, 48.72, '#8f8776', S.concrete); k.box(0.2, -0.36, 48.72, 10.5, -0.3, 48.78, '#3a3a3c', S.metal);
  k.board(0.24, 48.76, 1.86, 49.24, -0.3, { g: YEL, d: 0.09, px: 76, name: 'zoo', t: [['ZOO', 0.14, 0.12, 0.66, 0.52, '#2f7a45', { full: true }], ['ზოო', 0.2, 0.72, 0.54, 0.17, '#a5333a']] });
  k.board(1.91, 48.76, 10.45, 49.24, -0.3, { g: YEL, d: 0.09, px: 76, name: 'zooshop', t: [['ზოო მაღაზია & ვეტერინარული კლინიკა', 0.105, 0.17, 0.87, 0.64, '#a5272f']], draw: (p) => p.path(HEART, 0.047, 0.52, 0.8, '#b02c33').path(CROSS, 0.052, 0.47, 0.42, '#f0e9d2') });
  k.board(2.06, 47.96, 10.87, 48.5, y, { g: '#4a3080', d: 0.1, px: 76, name: 'vetexpress', t: [['ვეტ-ექსპრესი', 0.028, 0.2, 0.385, 0.62, '#efeef2'], ['Vet-EXPRESS', 0.555, 0.2, 0.42, 0.6, '#f1f1f5']], draw: (p) => { p.fade(0, 0, 1, 1, '#5a2c7c', '#3b358c', false); p.path(DOG, 0.475, 0.5, 0.84, '#efeef2', 4.5).path(PAW, 0.612, 0.13, 0.22, '#f1f1f5'); } });
  // Sheets of yellow round the first window, the windows behind their bars, a white sheet with a cat and a dog
  k.board(2.08, 45.85, 2.81, 47.96, y, { g: '#d5b52e', d: 0.012, px: 60, name: 'bags', draw: goods(2, 5) }); k.board(4.1, 45.85, 4.94, 47.96, y, { g: '#d5b52e', d: 0.012, px: 60, name: 'tins', draw: goods(2, 5) });
  for (const [a, b] of [[2.81, 4.1], [5.01, 6.1], [7.34, 8.41]]) { k.window(a, 46.81, b, 47.96, -0.02, { n: 2, col: PVC }); k.sheet(a + 0.07, 46.9, b - 0.07, 47.9, -0.025, '#55605f', S.gloss); grid(k, a, 46.81, b, 47.96, -0.1); k.box(a - 0.03, -0.12, 46.76, b + 0.03, 0, 46.81, '#c9c8c2', S.metal, 'l'); }
  k.board(2.86, 45.78, 4.1, 46.7, y, { g: '#dcdad3', d: 0.012, px: 80, name: 'catdog', draw: (p) => { p.rect(0, 0, 1, 0.2, '#c9b35a').rect(0, 0.82, 1, 0.18, '#a6403c').disc(0.3, 0.52, 0.13, '#6f5f52').poly([[0.2, 0.46], [0.21, 0.26], [0.29, 0.4]], '#6f5f52').poly([[0.31, 0.4], [0.39, 0.26], [0.4, 0.46]], '#6f5f52').pill(0.2, 0.6, 0.2, 0.22, '#6f5f52', 0.6).disc(0.7, 0.5, 0.15, '#b08a5c').pill(0.58, 0.42, 0.06, 0.24, '#8a6844').pill(0.78, 0.42, 0.06, 0.24, '#8a6844').pill(0.6, 0.6, 0.2, 0.22, '#b08a5c', 0.6); for (const x of [0.272, 0.328, 0.67, 0.73]) p.disc(x, 0.5, 0.02, '#222426'); p.disc(0.3, 0.57, 0.015, '#c98a88').disc(0.7, 0.58, 0.028, '#222426'); } });
  // What the clinic does; its telephone number and a name at the head of the board are left out
  k.board(6.28, 46.55, 7.05, 47.94, y, { g: BLUE, d: 0.02, px: 110, name: 'services', t: ['კონსულტაცია', 'ვაქცინაცია', 'ექოსკოპია', 'ლაბორატორიული კვლევა', 'ქირურგია', 'თერაპია', 'გინეკოლოგია', 'დერმატოლოგია'].map((t, i) => [`· ${t}`, 0.07, 0.18 + i * 0.098, 0.86, 0.056, '#e3e8f2', { a: 'l', weight: 500 }]), draw: (p) => p.rect(0.07, 0.11, 0.86, 0.008, '#d5dcea') });
  k.board(8.45, 47.24, 9.32, 47.92, y, { g: BLUE, d: 0.02, px: 110, name: 'clinicboard', t: [['ვეტერინარული', 0.06, 0.09, 0.88, 0.19, '#eef1f6'], ['კლინიკა', 0.24, 0.33, 0.52, 0.17, '#eef1f6']], draw: (p) => p.path(BOWL, 0.5, 0.76, 0.42, '#eef1f6').path(SNAKE, 0.5, 0.76, 0.42, '#eef1f6', 7) }); k.board(8.57, 46.84, 9.17, 47.19, y, { g: BLUE, d: 0.02, px: 110, name: 'hours', t: [['სამუშაო საათები', 0.08, 0.14, 0.84, 0.24, '#eef1f6']], draw: (p) => p.print(0.2, 0.52, 0.6, 0.34, 2, '#cfd8ea') });
  // Door of cream metal with a pane, a white lamp over the sign, wires along the wall, an air conditioner
  k.box(9.38, -0.05, F, 10.28, 0, 47.92, '#d9d3c2', S.metal, 'l'); k.sheet(9.5, 46.55, 10.16, 47.7, -0.055, '#6f7c7c', S.gloss); k.box(9.44, -0.075, 46.5, 9.47, -0.05, 46.72, '#55585a', S.metal); k.board(9.62, 47.2, 9.9, 47.52, -0.058, { g: '#d9bb3c', d: 0.004, px: 80, name: 'doorsheet', draw: (p) => p.print(0.14, 0.16, 0.72, 0.7, 4, '#5a5238') }); k.box(9.2, -1.35, F - 0.03, 10.45, -0.02, F + 0.02, '#8d8a80', S.concrete, 'd');
  k.box(9.02, -0.3, 48.5, 9.34, -0.12, 48.56, '#55585a', S.metal); k.box(9, -0.36, 48.28, 9.36, -0.14, 48.5, '#f3f4f0', S.lamp); k.tube([[2.06, -0.05, 47.9], [2.02, -0.06, 48.45], [2.02, -0.3, 48.53]], 0.014, 4, DARK, S.metal); k.tube([[10.6, -0.03, 45.6], [10.6, -0.03, 47.95]], 0.03, 6, '#c9c6bd', S.metal);
  return { k };
}
export const vetTop = (x, y) => (y < 0.3 ? 5.24 : 4.72);
