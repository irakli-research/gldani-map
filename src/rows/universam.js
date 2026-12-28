// The self-service store between two nine-storey blocks of microdistrict III, beside the yellow walking track of the park.
// After a photograph of autumn 2025 taken from the roof of a tower north of it (looked at only): grey sheet roof in two halves, yellow band with the word that such stores bear, black canopy,
// pictures of food on the shop windows, a painted meadow on the west wall, the broken skylight on the roof. The pictures are drawn anew, freely. South and east walls: assumed, colours of the east after a satellite picture.
// Axes: x and y as on the board from the middle of the house; heights above the zero of the map.
import { S } from './kit.js';
import { around, letters, opener } from './parts.js';
import { MARKET } from './sheet.js';

const Z = 60.4, TOP = Z + 5.35, LOW = TOP - 0.42, X = 18.2, Y = 10.9, SEAM = -3.6, OUT = 1.3, YELLOW = '#a87f24', STONE = '#5b4a40', BLACK = '#33322f', SHEET = '#666e72', PAINT = '#4d7350', EDGE = '#aeb0ac';
export const universamTop = (x, y) => (y < SEAM ? LOW : TOP) - Z;
/** Eight pictures of food side by side, only shapes and colours: [share of the width, ground, what lies on it] */
const FOOD = [[0.07, '#8f9a45', 'leaf'], [0.08, '#b8854a', 'loaf'], [0.09, '#6b7aa6', 'fish'], [0.15, '#c2622d', 'fruit'], [0.09, '#a9522c', 'fish'], [0.08, '#94303a', 'fruit'], [0.09, '#b98a35', 'loaf'], [0.12, '#b9572b', 'fruit'], [0.11, '#c0673a', 'bottle'], [0.12, '#a5a548', 'leaf']];
function pictures(p) {
  let x = 0; const { rnd } = p, r = p.h / p.w;
  for (const [w, col, what] of FOOD) {
    p.rect(x, 0, w, 1, col).fade(x, 0, w, 1, 'rgba(255,240,200,0.18)', 'rgba(60,20,10,0.2)'); const at = () => [x + 0.02 + rnd() * (w - 0.04), 0.2 + rnd() * 0.62];
    if (what === 'fruit') for (let i = 0; i < 9; i++) { const [u, v] = at(); p.disc(u, v, 0.09 + rnd() * 0.08, ['#d9a13c', '#c9482e', '#e0c25a'][i % 3]); }
    if (what === 'loaf') for (let i = 0; i < 4; i++) { const [u, v] = at(); p.pill(u - 0.012, v, 0.03, 0.16, ['#8a5526', '#d9b172'][i % 2], 0.5); }
    if (what === 'fish') { p.poly([[x, 0.95], [x + w, 0.4], [x + w, 0.75], [x, 1]], '#3e5488'); for (let i = 0; i < 3; i++) p.pill(x + 0.02, 0.2 + i * 0.16, w * 0.55, 0.08, '#d7d3c6', 0.5); }
    if (what === 'leaf') for (let i = 0; i < 7; i++) { const [u, v] = at(); p.poly([[u, v - 0.16], [u + 0.18 * r, v], [u, v + 0.16], [u - 0.18 * r, v]], ['#46632f', '#d1c768'][i % 2]); }
    if (what === 'bottle') for (let i = 0; i < 4; i++) { const u = x + 0.014 + (i * (w - 0.02)) / 4; p.pill(u, 0.35, 0.014, 0.55, '#e4ddcc', 0.1).rect(u + 0.004, 0.18, 0.006, 0.2, '#e4ddcc'); }
    p.rect(x, 0, 0.002, 1, '#3b2f28'); x += w;
  }
}
/** A meadow with a path, trees and three figures who carry their shopping home */
function meadow(p) {
  p.rect(0, 0, 1, 1, PAINT).poly([[0, 0.72], [0.35, 0.5], [1, 0.12], [1, 0.3], [0.4, 0.62], [0, 0.86]], '#a9b49a').poly([[0, 0.98], [0.5, 0.7], [1, 0.42], [1, 0.5], [0.5, 0.8], [0, 1]], '#6a8f62').rect(0, 0, 1, 0.16, '#40604a');
  for (const [x, h] of [[0.3, 0.3], [0.42, 0.26], [0.63, 0.3], [0.8, 0.28], [0.93, 0.3]]) { p.rect(x - 0.003, 0.2, 0.006, h, '#4d3b2a').disc(x, 0.2, 0.13, '#2f5238').disc(x + 0.012, 0.26, 0.1, '#3a6342'); }
  const man = (x, y, s, col, bag) => { p.disc(x, y - 0.34 * s, 0.08 * s, col).pill(x - 0.011 * s, y - 0.27 * s, 0.022 * s, 0.24 * s, col, 0.3).line([[x - 0.006 * s, y - 0.05 * s], [x - 0.012 * s, y + 0.1 * s]], col, 0.05 * s).line([[x + 0.006 * s, y - 0.05 * s], [x + 0.015 * s, y + 0.1 * s]], col, 0.05 * s).line([[x, y - 0.2 * s], [x + 0.03 * s, y - 0.08 * s]], col, 0.04 * s).rect(x + 0.022 * s, y - 0.08 * s, 0.026 * s, 0.13 * s, bag); };
  man(0.07, 0.72, 1.5, '#c2992f', '#b9bdb6'); man(0.5, 0.5, 1, '#8f2f30', '#d5cdb8'); man(0.72, 0.4, 0.9, '#33618f', '#c2992f'); p.poly([[0.1, 0.12], [0.3, 0.05], [0.305, 0.22], [0.105, 0.3]], '#d8d3c4').line([[0.12, 0.2], [0.29, 0.13]], '#8f2f30', 0.05);
}
export function universam(ground) {
  const k = opener(MARKET, Z)(ground), foot = Z - 1.2, R = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]];
  const yellow = (a, b, L = LOW) => k.sheet(a, Z + 3.5, b, L, 0, YELLOW, S.plaster);
  around(k, [...R, R[0]], (L, i) => {
    if (i === 0) { k.sheet(0, foot, L, LOW, 0, '#97907f', S.plaster); for (const x of [4, 9.6, 26, 31.4]) k.glaze(x, Z + 2.7, x + 2.6, Z + 3.7, -0.02, 3, 1, '#6d787a', S.glass); k.window(21, k.ground(22, -0.4), 23.4, Z + 2.5, -0.03, { n: 2, col: '#6f7a80' }); k.box(6.8, -3.4, foot, 12.4, 0, Z + 2.6, '#a9a79e', S.metal, 'd'); k.quad([6.6, -3.6, Z + 2.6], [12.6, -3.6, Z + 2.6], [12.6, 0, Z + 2.95], [6.6, 0, Z + 2.95], '#c3c4be', S.slat, [[0, 0], [6, 0], [6, 3.6], [0, 3.6]]); k.window(8.4, k.ground(9.4, -3.8), 10.8, Z + 2.2, -3.43, { n: 2, col: '#7d8486' }); k.pole(1, -0.12, foot + 1, LOW, 0.07, 0.07, 6, '#8d9190', S.metal); }
    if (i === 1) { k.sheet(0, foot, L, Z + 0.6, 0, STONE, S.concrete); k.sheet(0, Z + 0.6, L, Z + 3.5, 0, YELLOW, S.plaster); yellow(0, Y + SEAM); yellow(Y + SEAM, L, TOP); for (const x of [3, 8]) k.glaze(x, Z + 2.2, x + 2.4, Z + 3.2, -0.02, 3, 1, '#6d787a', S.glass); }
    if (i === 2) {
      k.sheet(0, foot, L, Z + 0.62, 0, STONE, S.brick); k.sheet(0, Z + 0.62, L, Z + 3.5, 0, '#4a4640', S.plaster); yellow(0, L, TOP); letters(k, 'უნივერსამი', 11.3, Z + 4.12, 24.7, Z + 5.12, 0, '#6a1f24', { thick: 0.14 });
      k.board(0.5, Z + 0.72, 23, Z + 3.1, 0, { g: '#6b4a34', d: 0.05, px: 42, name: 'food', draw: pictures }); for (let x = 23.3; x < 28.4; x += 1.7) k.window(x, Z + 0.7, x + 1.55, Z + 3.1, -0.03, { n: 1, col: '#3c3b39' }); k.window(28.7, Z + 0.1, 31.2, Z + 2.6, -0.03, { n: 2, col: '#55585a' });
      const arch = Array.from({ length: 9 }, (_, j) => [29.95 - Math.cos((j * Math.PI) / 8) * 1.6, Z + 2.65 + Math.sin((j * Math.PI) / 8) * 0.72]); arch.slice(1).forEach((b, j) => { const a = arch[j]; k.quad([a[0], -1.7, a[1]], [a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], -1.7, b[1]], '#7b8184', S.metal); k.quad([b[0], -1.7, b[1]], [b[0], 0, b[1]], [a[0], 0, a[1]], [a[0], -1.7, a[1]], '#5d6264', S.metal); });
      k.sheet(31.6, Z + 0.62, L - 0.35, Z + 3.5, -0.02, YELLOW, S.plaster); k.box(31.9, -0.75, Z, 32.9, -0.02, Z + 2.05, '#b9b6ae', S.metal); k.box(31.85, -0.8, Z + 1.7, 32.95, -0.02, Z + 2.2, '#a8482a', S.metal); for (const [x, col] of [[33.5, '#8e2f2b'], [34.6, '#2f5f8c']]) { k.box(x, -0.42, Z + 0.62, x + 0.85, -0.02, Z + 1.95, col, S.metal); k.glaze(x + 0.14, Z + 1.3, x + 0.7, Z + 1.75, -0.44, 1, 1, '#9fb1b8', S.glass); }
      for (const a of [0, L - 0.35]) k.box(a, -OUT, foot, a + 0.35, 0, Z + 3.5, a ? STONE : '#6d655b', S.brick, 'd'); k.box(24, -2.2, foot, L + 0.1, 0, Z + 0.1, '#6a5a4f', S.concrete, 'd');
      k.box(-0.9, -OUT - 0.15, Z + 3.5, L + 0.12, 0, Z + 3.86, BLACK, S.concrete, 'd'); k.box(-0.94, -OUT - 0.19, Z + 3.8, L + 0.16, -OUT - 0.02, Z + 3.93, '#77756e', S.metal, 'd'); for (const x of [15.4, 16]) k.box(x, -0.3, TOP + 0.02, x + 0.36, 0, TOP + 0.4, '#c9c7c2', S.metal, 'd');
    }
    if (i === 3) { k.sheet(-OUT, foot, L, Z + 0.3, 0, STONE, S.concrete); k.sheet(0, Z + 3.5, Y - SEAM, TOP, 0, YELLOW, S.plaster); k.sheet(Y - SEAM, Z + 3.5, L, LOW, 0, YELLOW, S.plaster); k.board(-OUT, Z + 0.3, L, Z + 3.5, 0, { g: PAINT, d: 0.02, px: 34, name: 'meadow', draw: meadow }); k.box(-OUT, -0.12, Z + 3.44, L, 0, Z + 3.56, '#6b6860', S.concrete); k.cooler(8.6, Z + 1.7); }
  });
  // sheet roof: the front half a step higher than the back
  const sheet = (y0, y1, z0, z1, col) => k.quad([-X - 0.2, y0, z0], [X + 0.2, y0, z0], [X + 0.2, y1, z1], [-X - 0.2, y1, z1], col, S.slat, [[0, 0], [2 * X, 0], [2 * X, y1 - y0], [0, y1 - y0]]);
  sheet(SEAM, Y + 0.2, TOP + 0.12, TOP, SHEET); sheet(-Y - 0.2, SEAM, LOW, LOW + 0.1, '#6f7a7d'); k.box(-X - 0.2, SEAM, LOW, X + 0.2, SEAM + 0.05, TOP + 0.12, '#5c6163', S.metal, 'd'); k.box(-X - 0.2, 3.4, TOP + 0.05, X + 0.2, 3.5, TOP + 0.1, '#575d60', S.metal, 'd');
  k.box(-X - 0.22, Y + 0.12, TOP - 0.1, X + 0.22, Y + 0.26, TOP + 0.05, EDGE, S.metal, 'd'); for (const x of [-X - 0.24, X + 0.1]) k.box(x, SEAM, TOP - 0.08, x + 0.14, Y + 0.2, TOP + 0.16, EDGE, S.metal, 'd');
  // skylight whose cover peels off, its vent; four pipes
  k.box(2, -9.2, LOW, 8.6, -4.1, LOW + 0.45, '#77746d', S.concrete, 'd'); let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let j = 0; j < 46; j++) { const x = 2.1 + rnd() * 5.7, y = -9 + rnd() * 4.3, a = 0.3 + rnd() * 0.5, b = 0.2 + rnd() * 0.4, z = LOW + 0.47 + rnd() * 0.05; k.quad([x, y, z], [x + a, y + 0.1 * rnd(), z], [x + a * 0.8, y + b, z + 0.04], [x - 0.1 * rnd(), y + b, z], ['#c9c8c2', '#a9a7a0', '#3d3b38'][j % 3], S.concrete); }
  k.box(1.9, -4.3, LOW + 0.3, 8.7, -3.9, LOW + 0.55, '#c4c3bd', S.concrete, 'd'); k.pole(4.6, -8.6, LOW, LOW + 1.1, 0.28, 0.28, 8, '#8f9290', S.metal); k.pole(4.6, -8.6, LOW + 1.1, LOW + 1.3, 0.5, 0.2, 8, '#a9acaa', S.metal);
  for (const [x, y, h] of [[12.6, -5.4, 1.3], [11.4, -5.8, 1.4], [10.2, -8, 1.5], [8.9, -7.4, 1.9]]) k.pole(x, y, LOW - 0.1, LOW + h, 0.12, 0.12, 7, '#7a6f66', S.metal);
  return { k };
}
/** Dark red awning on the north end of block 76 beside it */
export function redawning(ground) { const k = opener(MARKET, 60.5)(ground); k.quad([0, -1.7, 62.7], [5.2, -1.7, 62.7], [5.2, 0, 63.5], [0, 0, 63.5], '#5d1f2a', S.slat, [[0, 0], [5.2, 0], [5.2, 1.9], [0, 1.9]]); k.quad([0, 0, 63.45], [5.2, 0, 63.45], [5.2, -1.7, 62.65], [0, -1.7, 62.65], '#4a1a22', S.metal); k.box(0, -1.72, 62.45, 5.2, -1.68, 62.72, '#5d1f2a', S.metal); for (const x of [0.06, 5.1]) k.pole(x, -1.62, 60.2, 62.6, 0.04, 0.04, 5, '#46413e', S.metal); k.box(0, -0.05, 60.2, 5.2, 0, 63.4, '#7a5a40', S.plaster); k.window(0.5, 60.6, 2.4, 62.5, -0.08, { n: 2, col: '#d9d9d4' }); k.window(3, 60.45, 4.3, 62.5, -0.08, { n: 1, col: '#d9d9d4' }); return { k }; }
/** The barrel roof of blue sheets at the west end of the same park, after satellite pictures; it covers the outdoor gym that the map has in this very place. Axes: middle of the roof */
export const vaultTop = (x, y) => 2.7 + 0.95 * Math.sqrt(Math.max(0, 1 - (y / 3.1) ** 2));
export function bluevault(ground) {
  const k = opener(MARKET, 0)(ground), g = Math.max(...[[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([x, y]) => k.ground(x, y))), n = 12, P = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI - (i * Math.PI) / n; return [Math.cos(t) * 3.1, g + 2.7 + Math.sin(t) * 0.95]; });
  for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[i + 1], Q = [[-3.2, a, b], [3.2, a, b], [3.2, c, d], [-3.2, c, d]]; k.quad(...Q, i % 3 ? '#545c78' : '#6d7590', S.metal); k.quad(...[...Q].reverse().map(([x, y, z]) => [x, y, z - 0.03]), '#7d8398', S.metal); }
  for (const x of [-3.1, 0, 3.1]) { for (const s of [-1, 1]) k.box(x - 0.05, s * 3.05 - 0.05, g - 1, x + 0.05, s * 3.05 + 0.05, g + 2.72, '#2b2e31', S.metal, 'du'); for (let i = 0; i < n; i++) k.beam([x, P[i][0], P[i][1] - 0.06], [x, P[i + 1][0], P[i + 1][1] - 0.06], 0.06, 0.06, '#2b2e31', S.metal); }
  k.box(-3.1, -3, g - 1, 3.1, 3, g + 0.06, '#8f8b84', S.concrete, 'd');
  return { k };
}
