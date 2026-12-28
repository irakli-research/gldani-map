// The lot west of the long hall: a car wash where drivers wash for themselves, under two tilted white roofs hung from slanted masts, and the low white kiosk with blue panels.
// After one photograph from a tower roof (2025) and satellite pictures of 2024 and 2025, looked at only. The far ends, the back of the kiosk and what stands in the bays are assumed. No marks of firms.
// Axes: x and y as on the board from the south-west corner of each roof (pipeline/models.py); heights above the zero of the map.
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { sheet } from './bridgeyard.js';
import { TEMKA } from './sheet.js';

const WHITE = '#dfe0de', STEEL = '#8d9397', PANE = '#2c3336';
/** Roof over bays: L long, W deep, n bays; back: the masts stand on its north side, not on the south one */
function washroof(ground, zero, L, W, n, back) {
  const k = opener(TEMKA, zero)(ground), w = L / n, G = (x, y) => k.ground(x, y), Z = Math.max(G(0, 0), G(L, 0), G(0, W), G(L, W)), hi = Z + 3.75, lo = Z + 2.85, at = (y) => hi + ((lo - hi) * y) / W;
  sheet(k, [0, 0, L, W], [hi, hi, lo, lo], WHITE, 'x', 0.16); for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.05, Math.max(0.05, i * w)); k.quad([x - 0.04, 0, hi + 0.012], [x + 0.04, 0, hi + 0.012], [x + 0.04, W, lo + 0.012], [x - 0.04, W, lo + 0.012], '#54585a', S.metal); }
  for (const y of [0.1, W - 0.1]) k.beam([0, y, at(y) - 0.22], [L, y, at(y) - 0.22], 0.12, 0.14, STEEL, S.metal);
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * w, y = back ? W - 1 : 1, s = back ? -1 : 1, top = Z + 4.75, g = G(x, y), far = y + s * (W - 2.6);
    k.tube([[x, y - s * 0.55, g - 0.1], [x, y, top]], 0.09, 7, STEEL, S.metal); k.tube([[x, y, top - 0.1], [x, y + s * 2.6, g - 0.1]], 0.075, 7, STEEL, S.metal); for (const [a, b] of [[-w * 0.45, far], [w * 0.45, far]]) k.tube([[x, y, top - 0.04], [x + a, b, at(b)]], 0.012, 3, '#8b9094', S.metal);
  }
  // walls between the bays: dark panes in white frames; the third bay holds a white cabin with the machines
  for (let i = 0; i <= n; i++) {
    const x = Math.min(L - 0.3, Math.max(0.3, i * w)), y0 = back ? 0.9 : 1.2, l = W - 2.1, z = Math.max(G(x, y0), G(x, y0 + l)) + 0.12; for (const [p, q] of [[[x, y0], [x, y0 + l]], [[x, y0 + l], [x, y0]]]) { k.wall(p, q); k.sheet(0.04, z + 0.1, l - 0.04, z + 2.05, -0.03, PANE, S.gloss); } k.at(); k.box(x - 0.05, y0, z - 0.4, x + 0.05, y0 + l, z + 0.1, '#c9cac8', S.concrete);
    for (const v of [0, l / 2, l]) k.box(x - 0.045, y0 + v - 0.045, z, x + 0.045, y0 + v + 0.045, z + 2.15, WHITE, S.metal, 'd'); for (const h of [0.1, 1.05, 2.1]) k.box(x - 0.04, y0, z + h - 0.03, x + 0.04, y0 + l, z + h + 0.04, WHITE, S.metal);
    if (i < n) { const u = back ? y0 + l - 0.2 : y0 + 0.2, X = x + w * 0.5; k.box(X - 0.25, u - 0.18, z, X + 0.25, u + 0.18, z + 1.5, '#c9ced1', S.metal, 'd'); k.box(X - 0.2, u + (back ? -0.2 : 0.18), z + 0.95, X + 0.2, u + (back ? -0.18 : 0.2), z + 1.35, '#3f7fb8', S.metal); }
  }
  { const i = back ? 1 : 2, x = L - i * w - w + 0.5, y = back ? 1.4 : W - 4.2, z = G(x, y) + 0.1; k.box(x, y, z - 0.3, x + 3.1, y + 2.6, z + 2.3, WHITE, S.metal, 'd'); const f = back ? y : y + 2.6, s = back ? -1 : 1; k.box(x + 1.1, Math.min(f, f + s * 0.03), z + 1, x + 1.7, Math.max(f, f + s * 0.03), z + 1.75, '#3f7fb8', S.metal); k.box(x + 1.2, Math.min(f, f + s * 0.5), z - 0.1, x + 2.3, Math.max(f, f + s * 0.5), z + 0.75, '#5d6366', S.metal, 'd'); }
  return { k };
}
export const washsouth = (ground) => washroof(ground, 57.6, 29.8, 7.3, 6, false);
export const washnorth = (ground) => washroof(ground, 58.2, 18.4, 7.6, 4, true);
export const washSouthTop = (x, y) => (4.9 - (0.9 * Math.max(0, y)) / 7.3), washNorthTop = (x, y) => (4.9 - (0.9 * Math.max(0, y)) / 7.6);
/** The kiosk: origin (-98.8, -476.8) */
const HUT = [[4.4, -4], [4.4, -0.8], [0.4, 4.6], [-4.4, 4.4], [-4.2, -4.2]];
export const washHutTop = () => 3.6;
export function washhut(ground) {
  const k = opener(TEMKA, 56.6)(ground), f = 57, T = 59.9;
  around(k, [...HUT, HUT[0]], (L, i) => {
    k.sheet(0, 55.6, L, f, 0, '#8f8d88', S.concrete); k.sheet(0, f, L, T, 0, '#e2e2de', S.plaster); k.box(-0.2, -0.45, T - 0.1, L + 0.2, 0, T + 0.4, '#a7adb1', S.metal, ''); k.box(-0.2, -0.47, T + 0.34, L + 0.2, -0.45, T + 0.42, '#d5d8d9', S.metal);
    if (i === 0) for (const z of [58.5, 58.95]) k.box(0.5, -0.03, z, L - 0.7, 0, z + 0.22, '#a5383a', S.metal); // two lines in red, too small to read
    if (i === 1) { k.box(0.35, -0.05, f + 0.25, 2.75, 0, T - 0.3, '#5c87a0', S.panel); k.window(2.95, f, 3.75, T - 0.35, -0.03, { n: 1, sub: 0.75, col: '#e4e4e0', glass: '#3c4a50' }); k.box(3.95, -0.05, f + 0.25, 6.3, 0, T - 0.3, '#5c87a0', S.panel); }
    if (i === 2) { k.window(0.6, f + 1.1, 1.8, T - 0.5, -0.03, { n: 2, col: '#e4e4e0' }); k.window(2.6, f + 1.1, 3.8, T - 0.5, -0.03, { n: 2, col: '#e4e4e0' }); } if (i === 3) k.cooler(4, f + 1.6);
  });
  k.flat(HUT, T + 0.3, '#cfc9bb', S.roof); let n = 7; const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) { const x = -3.8 + r() * 6.6, y = -3.6 + r() * 5.6, a = 0.4 + r() * 1.6, b = 0.3 + r() * 0.9; k.flat([[x, y], [x + a, y], [x + a, y + b], [x, y + b]], T + 0.312 + i * 0.001, ['#b3aa99', '#8b7a69', '#dcd8cc', '#7c5b4b'][i % 4], S.roof); } for (const [x, y, l] of [[-2.8, 1.4, 2.6], [-1.6, 2.2, 3], [0.2, -1.4, 1.7]]) k.beam([x, y, T + 0.36], [x + l, y + 0.5, T + 0.5], 0.08, 0.06, '#8d8a83', S.wood); k.box(1.4, -2.2, T + 0.3, 2.1, -1.7, T + 0.8, '#d9d9d5', S.metal, 'd');
  return { k };
}
/** Loose things on the lot: a post with a vacuum cleaner, a bin, a rusty rack on the grass, a heap under a tarpaulin, the low wall along the grass. Origin (-80, -425) */
export function washyard(ground) {
  const k = opener(TEMKA, 0)(ground), g = (x, y) => k.ground(x, y);
  { const [x, y] = [3.2, -21.6], z = g(x, y); k.box(x - 0.9, y - 0.35, z - 0.2, x + 0.9, y + 0.35, z + 0.16, '#a5a6a2', S.concrete, 'd'); k.box(x - 0.45, y - 0.28, z + 0.16, x + 0.45, y + 0.28, z + 1.35, '#4b80b0', S.metal, 'd'); k.box(x - 0.3, y - 0.3, z + 0.7, x + 0.3, y - 0.28, z + 1.2, '#d8dadb', S.metal); for (const e of [-0.75, 0.75]) k.tube([[x + e, y, z + 0.1], [x + e, y, z + 1.75], [x + e * 0.4, y, z + 1.95]], 0.025, 5, '#7d8387', S.metal); k.tube([[x - 0.45, y + 0.1, z + 1.1], [x - 0.8, y + 0.15, z + 0.6], [x - 0.62, y + 0.2, z + 1.5]], 0.035, 5, '#2d2f31', S.plain); }
  { const [x, y] = [-1.8, -19.4], z = g(x, y); k.pole(x, y, z - 0.05, z + 0.85, 0.26, 0.33, 10, '#c4622f', S.metal); }
  { const [x, y] = [7, -50.6], z = g(x, y); for (const [a, b, h] of [[0, 0, 0.9], [2.6, 0, 1.3], [2.6, 2.4, 1.3], [0, 2.4, 0.9]]) k.beam([x + a, y + b, z - 0.1], [x + a, y + b, z + h], 0.05, 0.05, '#c2c0b8', S.metal); for (let i = 0; i <= 6; i++) k.beam([x, y + i * 0.4, z + 0.9], [x + 2.6, y + i * 0.4, z + 1.3], 0.035, 0.035, '#cfcdc4', S.metal); for (const b of [0, 2.4]) k.beam([x, y + b, z + 0.9], [x + 2.6, y + b, z + 1.3], 0.05, 0.05, '#c2c0b8', S.metal); }
  { const [x, y] = [6, -49], z = g(x - 1, y); k.hull([[x - 2.8, y - 1.6], [x - 0.6, y - 1.9], [x - 0.3, y + 1.2], [x - 2.4, y + 1.5]], z - 0.2, z + 0.75, '#3c4043', S.plain); k.flat([[x - 2.8, y - 1.6], [x - 0.6, y - 1.9], [x - 0.3, y + 1.2], [x - 2.4, y + 1.5]], z + 0.75, '#4a4e51', S.plain); k.box(x - 1.3, y + 1.6, z - 0.1, x - 0.3, y + 2.6, z + 1.2, '#c8cccd', S.metal, 'd'); }
  for (let y = -57; y < -17.5; y += 2) { const a = 10 - ((-17 - y) / 40) * 0.9, z = g(a, y + 1); k.box(a - 0.12, y, z - 0.4, a + 0.12, y + 1.98, z + 0.3, '#8d8a82', S.concrete, 'd'); }
  return { k };
}
