// The upper street of the seventh microdistrict by the White Lake: low houses with shops on its north side, from the red house with the bazaar to the house
// with the blue edge on its roof, and the brick house of four storeys where the street bends.
// Fronts measured on 27 photographs taken from a car in June 2024 (Mapillary, user mapilarria, CC BY-SA 4.0) whose cameras were worked out; none is kept here.
// Backs, roofs and what parked cars hide are assumed. Names in plain letters; faces, telephone numbers, prices and marks are left out.
// Axes: x along the front, heights as on the photographs.
import { S } from './kit.js';
import { UPPER } from './sheet.js';
import { hall, leaf, opener, rails, round, umbrella } from './parts.js';

const start = opener(UPPER, 100), DARK = '#2a2c2e', STEEL = '#3a3e41', TIN = '#b7b8b3', PVC = '#dfdfda', RED = '#b1454a';
export const strokes = (n, col, a = 0.1, w = 0.8, y = 0.26, h = 0.48) => (p) => { for (let i = 0; i < n; i++) if (i % 6 !== 4) p.rect(a + (i * w) / n, y, (w / n) * 0.62, h, col); };
/** Height of the ground at a spot of the axes that are in use now */
export const here = (k, u, v = 0) => { const [x, y, , a] = k.o, c = Math.cos(a), t = Math.sin(a); return k.ground(x + u * c - v * t, y + u * t + v * c); };
export const low = (k, a, b, y = 0) => Math.min(k.ground(a, y), k.ground(b, y)), high = (k, a, b, y = 0) => Math.max(k.ground(a, y), k.ground(b, y));
/** Both sides of a thin surface */
export const two = (k, Q, col, m = S.plaster) => { k.quad(...Q, col, m); k.quad(...[...Q].reverse(), col, m); };
/** Awning bent like a quarter of a barrel, with closed ends */
export function barrel(k, a, b, z0, z1, reach, col, end = col, y = 0) {
  const n = 7, P = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * (Math.PI / 2); return [y - reach * Math.sin(t), z0 + (z1 - z0) * Math.cos(t)]; });
  for (let i = 0; i < n; i++) { const [p, q] = [P[i], P[i + 1]]; two(k, [[a, q[0], q[1]], [b, q[0], q[1]], [b, p[0], p[1]], [a, p[0], p[1]]], col); for (const x of [a, b]) if (i < n - 1) two(k, [[x, p[0] - 0.01, z0], [x, q[0], z0], [x, q[0], q[1]], [x, p[0] - 0.01, p[1]]], end); }
}
/** Flat awning that slopes from the wall to a hanging edge */
export function awning(k, a, b, zw, ze, reach, col, drop = 0.28, o = null) {
  two(k, [[a, -reach, ze], [b, -reach, ze], [b, 0, zw], [a, 0, zw]], col); if (o) k.board(a, ze - drop, b, ze, -reach, { g: col, d: 0.02, ...o }); else two(k, [[a, -reach, ze - drop], [b, -reach, ze - drop], [b, -reach, ze], [a, -reach, ze]], col);
  for (const x of [a, b]) two(k, [[x, -reach, ze - 0.02], [x, 0, ze - 0.02], [x, 0, zw], [x, -reach, ze]], col);
}
/** White bulbs on a wire under the edge of a canopy */
const bulbs = (k, a, b, z, y, step = 0.42) => { for (let i = 0, n = Math.round((b - a) / step); i <= n; i++) { const x = a + ((b - a) * i) / n; k.box(x - 0.045, y - 0.045, z - 0.1, x + 0.045, y + 0.045, z, '#f1efe6', S.lamp); } };
/** A roll of garden hose */
function coil(k, x, y, z, r, col) { for (const e of [0, 0.11]) k.tube(Array.from({ length: 13 }, (_, i) => [x + Math.cos(i * 0.5236) * (r - e * 0.5), y + e, z + Math.sin(i * 0.5236) * (r - e * 0.5)]), 0.075, 5, col, S.metal); }
/** Climbing vine on wires: small leaves over an area, thicker in the middle */
function vine(k, x0, x1, y0, y1, z, n, seed = 5) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * r(), y = y0 + (y1 - y0) * r(), h = z + (r() - 0.35) * 0.75, w = 0.16 + 0.16 * r(), a = r() * 6.28, c = Math.cos(a) * w, d = Math.sin(a) * w, t = (r() - 0.5) * 0.2; two(k, [[x - c, y - d, h - t], [x + d * 0.7, y - c * 0.7, h - 0.05], [x + c, y + d, h + t], [x - d * 0.7, y + c * 0.7, h + 0.06]], ['#5d7a3c', '#6d8a45', '#4d6a33', '#7a9450'][i % 4]); }
}
/** Pictures of dishes on a dark or a white sheet */
const dishes = (g, n = 0) => ({ g, px: 40, name: `dishes${n}`, draw: (p) => { for (let i = 0; i < 6; i++) { const x = 0.27 + (i % 2) * 0.46, y = 0.2 + Math.floor(i / 2) * 0.3, r = Math.min(0.12, (0.19 * p.w) / p.h); p.disc(x, y, r, i % 3 ? '#d8b98a' : '#c98a55').disc(x, y, r * 0.6, ['#a8553c', '#d9c08a', '#8a4a35'][(i + n) % 3]); } } });

/** Two storeys: brick-red render with four windows over a row of shops, a bazaar at its east end */
export function redhouse(ground) {
  const k = start(ground), L = 16.5, D = 8.5, T = 107.62, F = 104.42, g = 98.2, RENDER = '#a8685d', WHITE = '#e3e0d8', BLOCK = '#a6a39b', f = high(k, 0, L, -0.3) + 0.05;
  k.wall([L, D], [0, D]); k.sheet(0, g, L, T, 0, BLOCK, S.plaster); k.wall([L, 0], [L, D]); k.sheet(0, g, D, T, 0, '#c2beb4', S.plaster);
  // West end: white below, bare blocks above with an open loggia and a dark doorway
  k.wall([0, D], [0, 0]); k.sheet(0, g, D, F, 0, WHITE, S.plaster); k.holed(0, F, D, T, [[1.1, F + 0.1, 2.5, 107.15], [3, 105.85, 5.9, 107.4]], 0, 0.25, BLOCK, S.plaster); k.sheet(1, F, 6, T, 0.9, '#3b3a38', S.plaster); k.pole(4.6, 0.12, 105.85, 107.4, 0.05, 0.05, 6, '#c9c6be', S.metal); k.at();
  // Upper front
  const W = [[1.75, 3.15], [6.6, 8.6], [10.85, 12.3], [13.75, 15.2]].map(([a, b]) => [a, 105.42, b, 107.12]); k.holed(0, F, L, T, W, 0, 0.16, RENDER, S.plaster);
  for (const [a, z, b, t] of W) { k.window(a, z, b, t, 0.13, { n: b - a > 1.7 ? 3 : 2, col: PVC, pane: '#59626a' }); for (const [p, q, r, s] of [[a - 0.17, z - 0.17, a, t + 0.17], [b, z - 0.17, b + 0.17, t + 0.17], [a, z - 0.17, b, z], [a, t, b, t + 0.17]]) k.box(p, -0.05, q, r, 0, s, '#bdb9b0', S.plaster); k.sheet(a + 0.1, z + 0.08, a + (b - a) * 0.42, t - 0.08, 0.1, '#c9c8c1', S.plaster); }
  k.tube([[4.85, -0.05, F], [4.85, -0.05, T]], 0.045, 6, '#d3c5bd', S.metal); k.tube([[L - 0.06, -0.07, 100.4], [L - 0.06, -0.07, T], [L + 0.5, -0.5, T + 0.12]], 0.055, 6, '#6e3a42', S.metal);
  // Low hipped roof of violet-red tin
  { const o = 0.85, z = T + 0.02, R = 109.15, A = [-o, -o], B = [L + o, -o], C = [L + o, D + o], E = [-o, D + o], p = [4.6, D / 2, R], q = [L - 4.6, D / 2, R], V = '#8a5f70', at = (e) => [e[0], e[1], z]; k.quad(at(A), at(B), q, p, V, S.slat); k.quad(at(B), at(C), q, [...q], V, S.slat); k.quad(at(C), at(E), p, q, V, S.slat); k.quad(at(E), at(A), p, [...p], V, S.slat); k.flat([A, E, C, B], z - 0.01, '#8c8276', S.plaster); for (const [a, b] of [[A, B], [B, C], [E, A]]) k.tube([at(a), at(b)], 0.075, 6, '#6e3a42', S.metal); }
  // Ground floor
  k.holed(0, g, L, F, [[0.3, f, 3.3, 103.4], [8.3, f, 9.5, 103.3], [11.4, f, 15.7, 103.3]], 0, 0.3, WHITE, S.plaster); k.sheet(0.2, f - 0.4, 3.4, 103.5, 0.34, '#33312f', S.gloss); k.window(0.3, f + 0.9, 1.7, 103.4, 0.28, { n: 2, col: DARK, pane: '#3f474a' }); k.box(0.3, -0.35, f - 0.5, 1.8, 0.2, f + 0.85, '#dedbd2', S.metal); k.window(1.9, f, 2.8, 103.2, 0.28, { n: 1, col: DARK, pane: '#2c3133' });
  barrel(k, -0.35, 3.4, 103.35, 104.35, 1.5, '#b4584b', '#e5d9c2'); k.board(0, 103.42, 3.1, 103.72, -1.46, { g: '#b4584b', d: 0.01, name: 'grill', draw: strokes(12, '#dfbf62') }); k.board(1.3, 102.85, 3.2, 103.25, -0.9, { g: '#e9e7e1', d: 0.05, name: 'white1', draw: strokes(9, '#8d8f90', 0.12, 0.76) });
  k.shutter(3.7, f, 5, 103.45, -0.02, '#8d8b86'); leaf(k, 3.75, f + 0.1, 4.95, 103.3, { g: '#5a4a42', px: 40, name: 'print', draw: (p) => { for (let i = 0; i < 9; i++) p.line([[0.1 + p.rnd() * 0.8, 0.05], [p.rnd(), 0.4], [0.2 + p.rnd() * 0.6, 0.95]], ['#c98a55', '#d8c7a4', '#8e4d3f'][i % 3], 0.03); } }, -0.03);
  k.box(5.7, -1.05, f - 0.3, 7.5, -0.15, f + 2.05, '#2f4a86', S.metal); k.board(5.78, f + 0.75, 6.85, f + 1.9, -1.06, { g: '#26304a', d: 0.01, px: 60, name: 'vending', draw: (p) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) p.rect(0.06 + j * 0.13, 0.08 + i * 0.23, 0.08, 0.15, ['#c7583f', '#d9b34a', '#5f9a5a', '#d8d5cc', '#7a4a8a'][(i * 3 + j) % 5]); } }); k.board(6.95, f + 0.9, 7.4, f + 1.8, -1.06, { g: '#41609c', d: 0.01, name: 'keys', draw: (p) => p.rect(0.2, 0.1, 0.6, 0.3, '#a9c0dc').print(0.2, 0.5, 0.6, 0.4, 4, '#c9d3e4') });
  leaf(k, 8.35, f, 9.45, 103.25, { g: '#25211f', px: 44, name: 'drinks', draw: (p) => p.rect(0.1, 0.1, 0.8, 0.34, '#bd6f38').path('M10 90 C30 40 40 30 60 10 C80 40 84 60 90 90 Z', 0.5, 0.68, 0.34, '#cf8a42').rect(0.12, 0.86, 0.76, 0.04, '#d8d5cc') }, 0.1); k.cooler(10.55, 102.9); 
  k.board(11.45, 103.36, 15.6, 104.2, -0.05, { g: '#e4e8de', d: 0.08, px: 60, name: 'bazaar', t: [['ბაზარი', 0.04, 0.14, 0.6, 0.72, '#4a9468']], draw: (p) => p.rect(0.7, 0, 0.3, 1, '#8fa652').rect(0.73, 0.14, 0.24, 0.3, '#d9c95c').print(0.73, 0.55, 0.24, 0.36, 2, '#e8eadf') }); k.shop(11.45, f, 15.65, 103.3, 0.25, { n: 4, door: 1, col: DARK });
  k.box(0, -1.25, 104.32, L, 0, 104.42, STEEL, S.metal, 'd'); bulbs(k, 3.7, L - 0.2, 104.3, -1.2);
  k.box(-0.6, -1.7, g, 3.4, -0.05, Math.max(f - 0.04, low(k, 0, 3, -1.8) + 0.25), '#d8d5cb', S.concrete, 'd');
  return { k };
}
export const redTop = () => 9.5;
/** Low white shed beside it: a shop with a violet board, a white pier, two gates */
export function gateshed(ground) {
  const k = start(ground), a = 0, b = 14.35, d = 6.4, t = 104.6, g = 98.2, h = high(k, a, b, -0.3) + 0.04; k.wall([b, d], [a, d]); k.sheet(0, g, b - a, t, 0, '#c6c3ba', S.plaster); k.wall([b, 0], [b, d]); k.sheet(0, g, d, t, 0, '#c6c3ba', S.plaster); k.wall([a, d], [a, 0]); k.sheet(0, g, d, t, 0, '#c6c3ba', S.plaster); k.at(); k.flat([[a, 0], [b, 0], [b, d], [a, d]], t, '#7f7d78', S.sheet); k.box(a, -0.25, t - 0.09, b + 0.1, 0, t + 0.03, '#47494a', S.metal, 'd'); k.sheet(a, g, b, t, 0, '#e2e0d9', S.plaster);
    k.board(a + 0.25, 103.5, a + 5.2, 104.28, -0.06, { g: '#62719c', d: 0.08, px: 56, name: 'violetshop', draw: (p) => { p.poly([[0.52, 0], [0.62, 0.5], [0.52, 1], [1, 1], [1, 0]], '#b9b3c6'); strokes(14, '#dfe2ea', 0.05, 0.44, 0.2, 0.22)(p); strokes(10, '#c5cbdc', 0.08, 0.38, 0.58, 0.2)(p); p.rect(0.66, 0.2, 0.12, 0.6, '#7f6f9a').rect(0.82, 0.3, 0.12, 0.4, '#dcd8e2'); } });
    k.window(a + 0.45, h + 0.7, a + 1.85, 103.3, -0.01, { n: 2, col: '#8d8f8e', pane: '#4b5357' }); leaf(k, a + 0.6, h + 1, a + 1.6, 102.9, { g: '#c9c5ba', px: 40, name: 'faces', draw: (p) => p.rect(0.1, 0.1, 0.35, 0.8, '#7f8a92').rect(0.55, 0.1, 0.35, 0.8, '#a58a78') }, -0.05); k.window(a + 2.1, h, a + 3.3, 103.35, -0.01, { n: 1, col: DARK, pane: '#33383a' }); leaf(k, a + 2.3, h + 1.1, a + 3.1, h + 1.8, { g: '#e6e4dd', name: 'sheet', draw: (p) => p.print(0.15, 0.15, 0.7, 0.7, 4, '#8c8f90') }, -0.05);
    for (const s of [0, 0.5]) k.beam([a + 3.7 + s, -0.5, h], [a + 3.55 + s, -0.08, h + 1.9], 0.07, 0.05, '#eceae4', S.metal); k.box(a + 5.3, -0.06, g, a + 6.6, 0, t - 0.1, '#e9e7e0', S.plaster);
    const X = [a + 6.7, a + 10.3, a + 14.1]; k.sheet(X[0], h - 0.1, X[2], t - 0.2, -0.05, '#c4c6c2', S.metal); for (const x of X) k.box(x - 0.05, -0.11, h - 0.1, x + 0.05, -0.05, t - 0.15, '#9b9d9b', S.metal); k.beam([X[1] + 0.1, -0.09, t - 0.5], [X[2] - 0.2, -0.09, h + 0.5], 0.09, 0.04, '#aaaca9', S.metal); k.tube([[X[0] + 0.9, -0.12, h + 0.3], [X[0] + 0.9, -0.12, 103.7]], 0.03, 5, '#8f918f', S.metal); k.board(X[2] - 0.95, 102.3, X[2] - 0.45, 102.75, -0.06, { g: '#5b86b8', d: 0.01, name: 'blue', draw: strokes(3, '#d8e2ec', 0.2, 0.6) });
  return { k };
}

/** Two storeys of pale render: a red strip at the corner, a balcony under a canopy of slats, dark shops with white bulbs */
export function slathouse(ground) {
  const k = start(ground), L = 10.65, D = 14.4, T = 109.1, F = 104.3, g = 98, BEIGE = '#dccdb0', SHADE = '#cdbc9e', GREY = '#8a8984', f = high(k, 0, L, -0.3) + 0.05;
  hall(k, L, D, g, T, { col: BEIGE, sill: 105.2, edge: 0.3 }); k.wall([0, D], [0, 0]); k.sheet(0, g, D, F, -0.02, GREY, S.concrete); k.box(0, -0.06, T - 0.02, D, 0.25, T + 0.06, '#55565a', S.metal); k.at();
  k.sheet(0, F, L, T, 0, SHADE, S.plaster); k.box(1.5, -0.12, 107.72, L, 0, T, BEIGE, S.plaster, 'd'); k.box(1.5, -0.16, T, L + 0.05, 0.25, T + 0.06, '#55565a', S.metal);
  k.box(-0.02, -0.16, F + 0.35, 1.5, 0, T + 0.02, '#b1655d', S.plaster, 'd'); for (let i = 1; i < 5; i++) k.box(-0.03, -0.17, F + 0.35 + i * 0.89, 1.51, 0, F + 0.38 + i * 0.89, '#8a4e49', S.plaster);
  // Canopy: frame with slats, round the east corner
  { const a = 2, b = L + 1.2, r = 1.55, z = 107.55; k.box(a, -r, z, b, -r + 0.14, z + 0.24, '#e2d5bd', S.plaster, 'd'); k.box(b - 0.14, -r, z, b, 4.5, z + 0.24, '#e2d5bd', S.plaster, 'd'); k.box(a, -r, z, a + 0.14, 0, z + 0.24, '#e2d5bd', S.plaster, 'd'); for (let x = a + 0.5; x < b - 0.2; x += 0.46) k.box(x, -r + 0.14, z + 0.03, x + 0.12, x > L ? 4.4 : 0, z + 0.2, '#d8cbb3', S.plaster, 'd'); }
  for (const [a, b] of [[2.45, 4.75], [6.9, 9.15]]) { k.window(a, F + 0.4, b, 106.98, -0.02, { n: 3, col: '#45484a', pane: '#566066' }); k.sheet(a + 0.1, F + 0.5, a + 0.62, 106.9, -0.03, '#b9bab4', S.plaster); }
  // Balcony with a thin rail; closed by a panel at its east end
  { const a = 1.95, b = L + 1.25, r = 1.35; k.box(a, -r, F - 0.1, b, 0, F + 0.33, '#4f5356', S.metal, 'd'); k.box(L, 0, F - 0.1, b, 3.4, F + 0.33, '#4f5356', S.metal, 'd'); rails(k, [[a + 0.05, 0, F + 0.33], [a + 0.05, -r + 0.05, F + 0.33], [b - 0.05, -r + 0.05, F + 0.33]], 1.12, { n: 2, col: '#8b8175', step: 1.5 }); k.wall([b, -r], [b, 3.4]); k.holed(0, F + 0.33, 4.75, F + 1.4, [[0.6, F + 0.75, 0.95, F + 1], [2, F + 0.75, 2.35, F + 1]], 0, 0.1, BEIGE, S.plaster, PVC); k.at(); bulbs(k, a + 0.2, b - 0.1, F - 0.1, -r + 0.02); }
  k.cooler(2.55, F + 0.1, -0.1);
  // Ground floor: a dark shop between orange sheets, then a white one with bars and a pier
  k.sheet(0, g, L, F, 0, GREY, S.concrete); const plates = (n) => ({ g: '#c08a45', px: 44, name: `plates${n}`, draw: (p) => { for (let i = 0; i < 4; i++) { const x = 0.28 + (i % 2) * 0.44, y = 0.16 + i * 0.22; p.disc(x, y, 0.13, i % 2 ? '#3a2f28' : '#5b4634').disc(x, y, 0.09, ['#caa36a', '#8b5a3c', '#d8c49a', '#6d3f30'][(i + n) % 4]); } } });
  leaf(k, 0.15, 101.4, 1.45, 104.1, plates(0), -0.01); leaf(k, 5.1, 101.4, 6.2, 104, plates(1), -0.01); k.board(1.5, 103.3, 5.05, 104.12, -0.02, { g: '#2b2521', d: 0.06, px: 52, name: 'orange', draw: (p) => { strokes(6, '#c8873c', 0.06, 0.4, 0.2, 0.56)(p); strokes(6, '#c8873c', 0.56, 0.36, 0.2, 0.56)(p); } }); k.window(1.5, f, 5.05, 103.28, -0.01, { n: 4, col: '#2b2521', pane: '#3a3531' });
  k.box(6.3, -0.06, 103.4, L, 0, F - 0.1, '#e4e2dc', S.plaster); k.window(6.45, f + 0.75, 10, 103.4, -0.02, { n: 4, sub: 0.65, col: '#c9cac5', pane: '#454c4e' }); k.box(6.4, -0.09, f - 0.5, 9, 0, f + 0.75, '#8b8d8b', S.metal); for (let x = 9.05; x < 10.05; x += 0.14) k.tube([[x, -0.1, f], [x, -0.1, 102.9]], 0.014, 4, '#d3d4d0', S.metal); k.box(10.05, -0.12, g, L, 0, F - 0.1, '#e9e7e1', S.plaster); k.box(1.4, -1.5, g, 6.3, 0, f, '#8f8c84', S.concrete, 'd');
  return { k };
}
export const slatTop = () => 9.2;

/** Tan wall of a garden with a grey gate and pillars, cypresses behind it */
export function gardenwall(ground) {
  const k = start(ground), TAN = '#bdab8f', CAP = '#a8987f', P = [[0, 4.15, 104.15], [8.25, 13.2, 104.1], [13.2, 19.7, 104]]; for (const [a, b, t] of P) { const z = low(k, a, b) - 0.4; k.box(a, 0, z, b, 0.24, t, TAN, S.plaster, 'd'); k.box(a - 0.03, -0.04, t, b + 0.03, 0.28, t + 0.07, CAP, S.concrete, 'd'); }
  for (const x of [4.05, 8.4, 13.2]) k.box(x - 0.14, -0.06, low(k, x, x) - 0.4, x + 0.14, 0.3, 104.12, '#b5a286', S.plaster, 'd'); const f = high(k, 4.2, 8.2); k.box(4.2, 0.06, f + 0.05, 8.25, 0.14, 103.6, '#84868a', S.metal); k.box(6.2, 0.04, f + 0.05, 6.24, 0.16, 103.6, '#6d6f73', S.metal); k.board(8.75, 102.75, 9.25, 103.05, 0, { g: '#7ea4c6', d: 0.01, name: 'number', draw: strokes(3, '#e8eef2', 0.2, 0.6) });
  return { k };
}
/** Cream wall, a garage with a double door of tin, a bare concrete wall */
export function creamwall(ground) {
  const k = start(ground), CREAM = '#dccdb4', z = low(k, 0, 17) - 0.4; k.box(0, 0, z, 8.1, 0.22, 103.42, CREAM, S.plaster, 'd'); k.box(-0.03, -0.04, 103.42, 8.1, 0.26, 103.48, '#6f675e', S.metal);
  k.box(8.1, 0, z, 14.1, 4.6, 103.65, CREAM, S.plaster, 'd'); k.flat([[8, -0.1], [14.2, -0.1], [14.2, 4.7], [8, 4.7]], 103.72, '#77746e', S.sheet); k.box(8, -0.12, 103.65, 14.2, 0, 103.74, '#5f5b55', S.metal); const f = high(k, 8.3, 11.4); k.sheet(8.3, f, 11.45, 102.95, -0.03, '#d3cab4', S.metal); for (let i = 0; i <= 8; i++) k.box(8.3 + i * 0.394 - 0.02, -0.06, f, 8.3 + i * 0.394 + 0.02, -0.03, 102.95, '#b3a98f', S.metal); k.box(8.2, -0.05, 102.95, 11.55, 0, 103.05, '#b3a98f', S.metal);
  k.box(14.1, 0, z, 16.6, 0.3, 103.95, '#b3b0a6', S.concrete, 'd'); { const x = 14.7, r = 0.55, C = Array.from({ length: 18 }, (_, i) => [x + Math.cos(i * 0.349) * r, 104.55 + Math.sin(i * 0.349) * r * 0.95]); k.plate(C, 0.1, 0.06, '#a5a5a2', S.metal); k.tube([[x, 0.15, 103.9], [x, 0.15, 104.5]], 0.03, 5, '#77797a', S.metal); }
  return { k };
}
/** Bakery: a pink house behind gates with arches, a red box with its name round the corner, a long red awning; then a tin gate and a vine over the pavement */
export function ownbakery(ground) {
  const k = start(ground), a = 4.4, b = 13.75, D = 7, T = 104.95, B = 103.48, g = 98, PINK = '#dcae97', f = high(k, a, b, -0.3) + 0.06, name = 'საფირმო საცხობი';
  // Gates in front of the pink wall
  for (const x of [0.1, 3.2, 4.25]) k.box(x - 0.2, 0.05, g, x + 0.2, 0.45, x > 4 ? 102.2 : 102.35, '#a06d5c', S.brick, 'd'); for (const [u, v] of [[0.3, 3], [3.4, 4.05]]) { const c = (u + v) / 2, r = (v - u) / 2, z = high(k, u, v) + 0.1, n = Math.round((v - u) / 0.16); for (let i = 0; i <= n; i++) { const x = u + ((v - u) * i) / n, t = 101.95 + Math.sqrt(Math.max(0, 1 - ((x - c) / r) ** 2)) * Math.min(r * 0.45, 0.55); k.tube([[x, 0.25, z], [x, 0.25, t]], 0.017, 4, '#3a3230', S.metal); } for (const t of [z + 0.15, z + 1, 101.9]) k.tube([[u, 0.25, t], [v, 0.25, t]], 0.02, 4, '#3a3230', S.metal); k.sheet(u, z, v, z + 0.95, 0.27, '#4a3c37', S.metal); }
  // House
  k.wall([b, D], [a, D]); k.sheet(0, g, b - a, B, 0, PINK, S.plaster); k.wall([b, 0], [b, D]); k.sheet(0, g, D, B, 0, PINK, S.plaster); k.wall([a, D], [a, 0]); k.sheet(0, g, D, B, 0, PINK, S.plaster); k.box(0, -0.1, B - 0.12, D, 0, B, '#e6dac4', S.plaster); k.board(D - 3.3, B + 0.02, D + 0.12, T, -0.1, { g: '#b33c43', d: 0.1, px: 62, name: 'bakeryW', t: [['საფირმო', 0.3, 0.1, 0.62, 0.38, '#f0ece6'], ['საცხობი', 0.3, 0.52, 0.62, 0.38, '#f0ece6']], draw: (p) => p.disc(0.15, 0.5, 0.3, '#d8a29c', 0.05) }); k.at(); k.flat([[a, 0], [b, 0], [b, D], [a, D]], B, '#8a8781', S.roof); k.box(a, 0.02, B, b, 0.2, T - 0.02, '#8e3238', S.metal, 'd');
  k.board(a - 0.1, B + 0.02, b, T, -0.02, { g: '#b33c43', d: 0.12, px: 56, name: 'bakeryS', t: [[name, 0.13, 0.3, 0.76, 0.42, '#f0ece6']], draw: (p) => p.disc(0.06, 0.5, 0.26, '#d8a29c', 0.05).disc(0.94, 0.5, 0.26, '#d8a29c', 0.05) }); awning(k, a - 0.3, b + 0.7, B, 103.22, 1.2, '#b33c43', 0.27, { px: 50, name: 'valance', t: [[`${name} 24/7`, 0.04, 0.14, 0.34, 0.7, '#f0ece6']], draw: (p) => { strokes(8, '#dcb0ae', 0.46, 0.14)(p); strokes(9, '#dcb0ae', 0.68, 0.2)(p); } }); bulbs(k, a - 0.1, b + 0.5, 102.92, -1.15);
  // Shop front under it
  k.sheet(a, g, b, B, 0, '#d9d6cd', S.plaster); k.sheet(a, g, b, f + 0.7, -0.03, '#9b8579', S.brick); leaf(k, a + 0.1, f + 0.75, a + 1.3, 102.85, dishes('#e3e0d8', 1)); k.window(a + 1.4, f + 0.75, a + 3.8, 102.85, -0.02, { n: 3, sub: 0.7, col: '#d8d8d3', pane: '#3b4344' }); leaf(k, a + 3.9, f + 0.75, a + 5.2, 102.85, dishes('#6e6a64', 2)); k.window(a + 5.3, f, a + 6.4, 102.85, -0.02, { n: 1, col: DARK, pane: '#1f2223' }); leaf(k, a + 6.5, f + 0.75, a + 7.8, 102.85, dishes('#4c4a47', 3)); leaf(k, a + 7.9, f + 0.75, b - 0.15, 102.85, dishes('#e3e0d8', 4));
  // Beyond it: a tin gate between posts, a pier of stone blocks, the vine
  { const u = 15.5, v = 20.3, z = high(k, u, v); k.sheet(u, z + 0.05, v, 102.3, 0.5, TIN, S.sheet); k.box(u, 0.46, z + 0.05, v, 0.54, z + 0.12, '#8d8f8c', S.metal); for (const x of [u, 17.9, v]) k.box(x - 0.05, 0.43, z - 0.3, x + 0.05, 0.57, 102.4, '#8d8f8c', S.metal); k.box(b, 0.45, g, u, 0.6, 102.3, '#c5b394', S.stone, 'd'); k.box(v + 0.1, 0.35, g, v + 2, 0.7, 102.45, '#c5ae88', S.stone, 'd'); k.board(v + 0.9, 101.95, v + 1.4, 102.25, 0.34, { g: '#7ea4c6', d: 0.01, name: 'number', draw: strokes(3, '#e8eef2', 0.2, 0.6) }); }
  for (const y of [-0.7, 0.4]) k.tube([[b, y, 102.75], [22.6, y, 103.2]], 0.02, 4, '#6d6a62', S.metal); k.tube([[14.7, 0.1, low(k, 14, 15) - 0.2], [14.9, 0, 101.5], [14.5, -0.2, 102.8]], 0.06, 6, '#5b4b3a', S.stone); vine(k, b - 0.2, 22.8, -0.95, 1.1, 103, 330);
  return { k };
}
/** Small house of stone blocks: a barred window, a white door, boards over them */
export function blockkiosk(ground) {
  const k = start(ground), L = 7.2, D = 9, T = 103.7, g = 98, ST = '#c3ab86', f = high(k, 0, L, -0.3) + 0.12; hall(k, L, D, g, T, { col: ST, m: S.stone, sill: 101.6, edge: 0.1 }); k.sheet(0, g, L, T, 0, ST, S.stone); k.box(-0.15, -0.35, T, L + 0.1, 0.2, T + 0.12, '#cbbda2', S.concrete, 'd');
  k.window(1.4, f + 1, 3.2, 102.7, -0.01, { n: 2, col: PVC, pane: '#6b7376' }); for (let x = 1.5; x < 3.2; x += 0.2) k.tube([[x, -0.08, f + 1], [x, -0.08, 102.7]], 0.012, 4, '#e4e3de', S.metal); k.window(3.6, f, 4.9, 102.7, -0.01, { n: 1, col: PVC, pane: '#d5d5cf' }); for (let x = 3.75; x < 4.9; x += 0.2) k.tube([[x, -0.08, f], [x, -0.08, 102.6]], 0.012, 4, '#eceae5', S.metal);
  k.board(3.5, 102.8, 5.7, 103.55, -0.02, { g: '#d8bc58', d: 0.06, name: 'yellowblue', draw: (p) => { p.rect(0.5, 0.08, 0.46, 0.84, '#dfe1dc').rect(0, 0.62, 0.48, 0.38, '#4b69a4'); strokes(7, '#3f4d6c', 0.05, 0.4, 0.14, 0.34)(p); strokes(6, '#7d7f80', 0.54, 0.38, 0.3, 0.3)(p); } }); k.board(5.05, f + 0.6, 6.3, 102.7, -0.04, { g: '#d9dcd9', d: 0.08, name: 'panel', draw: (p) => p.rect(0, 0, 0.3, 1, '#4b69a4').print(0.4, 0.12, 0.5, 0.6, 7, '#8f9698') });
  { const p = [...k.o]; k.at0(p, 1.6, -0.75, 0); round(k, 0, 103.05, 0.42, 0, 0.05, { g: '#3a332c', name: 'coffee', draw: (q) => { for (const [x, y] of [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) q.disc(x, y, 0.17, '#cdb98f', 0.06); } }); k.o = p; k.tube([[1.6, -0.02, 103.5], [1.6, -0.75, 103.5]], 0.02, 4, DARK, S.metal); }
  k.box(3.4, -0.9, g, 5.1, 0, f, '#a9a49a', S.concrete, 'd'); return { k };
}

/** Long white hall: a food shop under a round red awning, then a recessed glass front between white fins */
export function finhall(ground) {
  const k = start(ground), L = 17.1, D = 13.8, T = 105.12, B = 104.02, M = 8.7, g = 98, W = '#e4e4de', f = high(k, 0, L, -0.3) + 0.08; hall(k, L, D, g, T, { col: W, sill: 102.2, edge: 0.2 }); k.box(0, -0.35, B, L, 0.05, T, W, S.plaster, 'd');
  k.board(0.1, B + 0.1, 4.2, T - 0.12, -0.36, { g: '#b0434d', d: 0.06, px: 60, name: 'market', t: [['მარკეტი', 0.2, 0.18, 0.62, 0.64, '#efece6']], draw: (p) => p.disc(0.09, 0.5, 0.26, '#d8a29c', 0.06).disc(0.91, 0.5, 0.26, '#d8a29c', 0.06) }); k.board(4.3, B + 0.1, 8.4, T - 0.12, -0.36, { g: '#e2e3de', d: 0.05, name: 'pale', draw: strokes(8, '#b4b8b4', 0.14, 0.7) }); k.box(8.5, -0.37, 104.42, 12, -0.35, 104.48, '#6fa283', S.metal); k.box(14.9, -0.37, 104.42, L, -0.35, 104.48, '#6fa283', S.metal); leaf(k, 12.05, 104.12, 14.85, 104.78, { g: W, px: 70, name: 'step', t: [['ნაბიჯი', 0.2, 0.1, 0.78, 0.8, '#4d5a55']], draw: (p) => p.pill(0.02, 0.06, 0.13, 0.88, '#5d9a74', 0.3).rect(0.05, 0.28, 0.07, 0.12, W).rect(0.05, 0.58, 0.07, 0.12, W) }, -0.35);
  k.spots(8.6, L - 0.2, T + 0.02, 6, -0.3, 0.7); k.blade(L + 0.1, 104.05, 105.1, 1.05, { g: '#e6ebe4', edge: '#5fa07a', name: 'stepside', t: [['ნაბიჯი', 0.12, 0.36, 0.76, 0.28, '#4d5a55']], draw: (p) => p.line([[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94], [0.06, 0.03]], '#5fa07a', 0.1) }, 0.1, -0.35);
  // Shop under the awning: lattices, a dark door, a painted wall with an orange sun
  k.sheet(0, g, M, B, 0, '#d9d7ce', S.plaster); barrel(k, -0.1, 8.9, 102.72, 104, 1.6, RED); k.board(1.9, 102.78, 7.4, 103.2, -1.6, { g: RED, d: 0.01, px: 60, name: 'marketrow', t: [['მარკეტი  MARKET', 0.14, 0.14, 0.82, 0.72, '#efece6']], draw: (p) => p.disc(0.06, 0.5, 0.3, '#d8a29c', 0.08) }); bulbs(k, 0.1, 8.7, 102.7, -1.5);
  const lattice = (a, b) => { k.sheet(a, f, b, 102.75, -0.01, '#4a4643', S.gloss); for (let x = a; x <= b + 0.01; x += 0.17) k.tube([[x, -0.07, f], [x, -0.07, 102.75]], 0.016, 4, '#e6e4de', S.metal); for (const z of [f + 0.4, f + 1.3, 102.7]) k.tube([[a, -0.07, z], [b, -0.07, z]], 0.02, 4, '#e6e4de', S.metal); }; lattice(0.15, 2.05); k.window(2.2, f, 3.35, 102.8, -0.01, { n: 1, col: PVC, pane: '#2a2725' }); k.box(2.3, -0.45, f, 3.1, -0.05, f + 0.9, '#bb6a3c', S.metal);
  leaf(k, 3.5, f + 0.05, 6, 102.6, { g: '#dedbd1', px: 44, name: 'sun', draw: (p) => p.disc(0.34, 0.72, 0.36, '#c9763f').line([[0.1, 0.4], [0.3, 0.2], [0.7, 0.18], [0.95, 0.3]], '#8d7a68', 0.04).line([[0.55, 0.5], [0.8, 0.42], [1, 0.5]], '#8d7a68', 0.03) }, 0); lattice(6.15, 8.5); k.box(0, -1.3, g, M, 0, f, '#9d978b', S.concrete, 'd');
  // Glass front set back between fins
  { const y = 0.02, q = 2.3, F2 = high(k, M, L, -0.3) + 0.1; k.box(M, -0.35, g, L, q, F2, '#a8a49b', S.concrete, 'd'); for (const x of [M, 12.95, L - 0.24]) k.box(x, -0.35, g, x + 0.24, q, B, '#e6e6e0', S.plaster, 'd'); k.sheet(M, F2, L, B, q - 0.05, '#4d5555', S.gloss); for (const [a, b] of [[M + 0.25, 12.95], [13.2, L - 0.24]]) k.window(a, F2, b, B - 0.35, q - 0.08, { n: 4, sub: 0.72, col: '#4a5052', pane: '#5b6668' }); k.flat([[M, q], [L, q], [L, -0.35], [M, -0.35]], B - 0.01, '#d5d5cf', S.plaster); for (const x of [10.8, 15.1]) k.box(x - 0.16, 0.6, B - 0.28, x + 0.16, 0.92, B - 0.02, '#efeee8', S.lamp); k.box(M + 0.9, 0.9, F2, M + 2, 1.6, F2 + 1.75, '#c9c1ae', S.metal); leaf(k, M + 1, F2 + 0.75, M + 1.9, F2 + 1.65, dishes('#d8d2c2', 5), 0.9); }
  return { k };
}

/** Tyre shop: a hut of planks that turns its side to the street, its orange board over it, an open front under a yellow board and white ones */
export function tyrehut(ground) {
  const k = start(ground), L = 8.6, D = 7.5, T = 102.6, g = 97.8, PLANK = '#8f8172', RUST = '#6e4a3f', f = high(k, 0, L, -0.3) + 0.04;
  k.wall([L, D], [0, D]); k.sheet(0, g, L, T, 0, PLANK, S.wood); k.wall([L, 0], [L, D]); k.sheet(0, g, D, T, 0, PLANK, S.wood); k.at(); k.flat([[-0.1, -0.2], [L + 0.1, -0.2], [L + 0.1, D], [-0.1, D]], T + 0.05, '#77716a', S.sheet);
  k.wall([0, D], [0, 0]); for (let i = 0; i < 12; i++) k.box(0, i % 2 ? -0.02 : 0, 99 + i * 0.3 - 0.6, D, 0.05, 99 + i * 0.3 - 0.31, i % 3 ? PLANK : '#9b8d7d', S.wood); k.sheet(D - 3.5, f - 0.1, D - 2.35, 101.65, -0.04, '#4b4744', S.metal); k.box(D - 2.35, -0.07, f - 0.1, D - 2.2, 0, 101.75, '#c9c5bb', S.metal); k.box(0, -0.1, T - 0.12, D, 0, T + 0.02, '#5b5148', S.metal); k.board(D - 3.6, 102.85, D - 0.05, 104.05, 0, { g: '#dba75c', d: 0.06, px: 62, name: 'tyres', t: [['ვულკანიზაცია', 0.05, 0.1, 0.9, 0.3, '#a9544c']], draw: (p) => { strokes(13, '#b5665a', 0.13, 0.74, 0.5, 0.14)(p); strokes(12, '#b5665a', 0.16, 0.68, 0.75, 0.14)(p); } }); for (const x of [D - 3.5, D - 1.8, D - 0.15]) k.box(x - 0.04, 0.02, T, x + 0.04, 0.08, 104.1, RUST, S.metal); k.at();
  k.sheet(0.1, g, L, T, 2.2, '#3a3734', S.plaster); for (const x of [0, 4.3, L - 0.1]) k.box(x, -0.05, g, x + 0.12, 0.08, x ? T : 104.25, RUST, S.metal); k.box(0, -0.06, T - 0.02, L, 0.05, T + 0.1, RUST, S.metal); k.board(0.25, 102.02, 5.8, 102.5, -0.08, { g: '#d8bf42', d: 0.05, px: 50, name: 'yellowlong', draw: (p) => { strokes(22, '#5a5236', 0.06, 0.88, 0.2, 0.26)(p); strokes(12, '#5a5236', 0.24, 0.5, 0.6, 0.24)(p); } });
  k.board(0.3, 102.8, 5, 104, -0.03, { g: '#dfdfda', d: 0.05, px: 44, name: 'wheels', draw: (p) => { for (let i = 0; i < 4; i++) p.disc(0.1 + i * 0.24, 0.5, 0.42, '#9b9d9e', 0.07).disc(0.1 + i * 0.24, 0.5, 0.18, '#c5c6c5'); } }); k.board(5.2, 102.75, L - 0.1, 103.4, -0.03, { g: '#dcdcd6', d: 0.05, name: 'white2', draw: strokes(8, '#a9aca9', 0.12, 0.76) }); k.plate([[6.4, 103.45], [7.9, 103.45], [7.9, 104.6], [6.4, 104.6]], 0.7, 0.05, '#d3d6d4', S.metal);
  for (let i = 0; i < 4; i++) for (const e of [0, 0.24, 0.48]) if (i !== 2) k.tube(Array.from({ length: 11 }, (_, j) => [1 + i * 1.75 + Math.cos(j * 0.628) * 0.27, 0.7 + (i % 2) * 0.4 + Math.sin(j * 0.628) * 0.27, f + 0.12 + e]), 0.11, 5, '#2b2b2c', S.metal);
  return { k };
}
/** Shutters with a blank white board on the roof, a dark shed of tin, an open canopy; an umbrella and an easel on the pavement */
export function sheds(ground) {
  const k = start(ground), g = 97.6, RUST = '#8a5a47', a = -7.6, b = 0.6, D = 7.6, T = 102.6, f = high(k, a, b, -0.3) + 0.04; for (const [A, B, w] of [[[b, D], [a, D], b - a], [[b, 0], [b, D], D], [[a, D], [a, 0], D]]) { k.wall(A, B); k.sheet(0, g, w, T, 0, '#a79b8a', S.plaster); } k.at(); k.flat([[a, 0], [b, 0], [b, D], [a, D]], T, '#85817a', S.sheet); k.sheet(a, g, b, T, 0, '#a08d78', S.plaster);
  k.box(a, -0.3, T - 0.08, b + 0.1, 0, T + 0.05, RUST, S.metal); k.box(b, -0.3, g, b + 0.1, -0.2, T, RUST, S.metal); for (const [u, v] of [[a + 2.3, a + 4.7], [a + 5, a + 7.6]]) { k.shutter(u, f, v, 102.1, -0.03, '#a5a49e'); k.box(u, -0.25, 102.1, v, 0, 102.45, '#99978f', S.metal); } k.board(a + 0.1, 101.98, a + 2.2, 102.52, -0.1, { g: '#6fa3b8', d: 0.06, name: 'blueboard', draw: strokes(7, '#cfe0e4', 0.12, 0.7) }); k.window(a + 0.2, f, a + 2.1, 101.9, -0.02, { n: 2, col: '#8f9192', pane: '#4b5153' });
  { const u = a + 0.6, v = a + 7, y = 0.5; k.box(u, y, 102.92, v, y + 0.1, 103.92, '#dfdfd9', S.metal); for (const [p, q, r, s] of [[u, 102.88, v, 102.95], [u, 103.9, v, 103.97], [u, 102.88, u + 0.08, 103.97], [v - 0.08, 102.88, v, 103.97]]) k.box(p, y - 0.03, q, r, y, s, '#5d5f60', S.metal); for (const x of [u + 0.4, (u + v) / 2, v - 0.4]) k.tube([[x, y + 0.1, 103.6], [x, y + 1, T]], 0.03, 4, RUST, S.metal); } for (const [x, h, r] of [[a + 3.4, 106.6, 0.13], [a + 5.6, 106.4, 0.06]]) { k.pole(x, 3.4, T - 0.1, h, r, r, 10, '#a9abaa', S.metal); if (r > 0.1) k.pole(x, 3.4, h + 0.05, h + 0.22, 0.24, 0.03, 10, '#a9abaa', S.metal); }
  // Dark shed under a bent sheet of tin
  { const u = b + 0.1, v = 8.5, z = high(k, u, v) + 0.03; for (const [A, B, w] of [[[v, 6.5], [u, 6.5], v - u], [[v, 0], [v, 6.5], 6.5]]) { k.wall(A, B); k.sheet(0, g, w, 102.45, 0, '#6b645c', S.sheet); } k.at(); k.sheet(u, g, v, 102.45, 0, '#625a51', S.sheet); two(k, [[u - 0.1, -0.75, 102.5], [v + 0.5, -0.75, 102.35], [v + 0.5, 6.6, 102.75], [u - 0.1, 6.6, 102.8]], '#5c5a57', S.sheet); k.window(u + 1, z, u + 2.4, 101.9, -0.02, { n: 2, col: '#8a8478', pane: '#3d3c3a' }); k.window(u + 3, z + 0.9, u + 4.6, 101.9, -0.02, { n: 2, col: '#8a8478', pane: '#3d3c3a' }); round(k, u + 6, 101.9, 0.42, -0.4, 0.06, { g: '#7f8f4e', name: 'greenround', draw: (p) => p.print(0.1, 0.2, 0.8, 0.6, 3, '#d3d6b4') }); }
  // Open canopy of light steel
  { const u = 8.5, v = 15.4, z = high(k, u, v) + 0.02; two(k, [[u, -0.3, 102.5], [v, -0.3, 102.5], [v, 5.4, 102.25], [u, 5.4, 102.25]], '#8d8f8d', S.sheet); k.box(u, -0.34, 102.38, v, -0.28, 102.56, '#8a8c8b', S.metal); for (const [x, y] of [[u + 0.1, -0.2], [u + 3.1, -0.2], [v - 0.1, -0.2], [v - 0.1, 5.2]]) k.box(x - 0.06, y - 0.06, g, x + 0.06, y + 0.06, 102.4, '#a5a6a2', S.metal); k.wall([v, -0.2], [v, 5.3]); k.sheet(0, z, 5.5, 102.3, 0, '#a7a8a4', S.sheet); k.wall([v - 0.03, 5.3], [v - 0.03, -0.2]); k.sheet(0, z, 5.5, 102.3, 0, '#8f908c', S.sheet); k.wall([u, 5.3], [v, 5.3]); k.sheet(0, z, v - u, 102.2, 0, '#6d6c68', S.sheet); k.at(); }
  umbrella(k, -1.2, -2, high(k, -1, -1, -2), 101.9, 1.5, '#d8ab35', 8); { const x = 2.4, y = -2.6, z = k.ground(x, y); for (const s of [-1, 1]) two(k, [[x - 0.6, y + s * 0.42, z], [x + 0.6, y + s * 0.42, z], [x + 0.55, y, z + 1.55], [x - 0.55, y, z + 1.55]], '#dedcd6'); }
  return { k };
}

/** Two storeys whose fins lean forward: loggias under a deep eave with a blue edge, banners on the balcony, rolls of hose before the shop */
export function leanhouse(ground) {
  const k = start(ground), L = 20.7, D = 16, T = 109.1, R = 107.6, BEAM = 107.3, F = 103.95, g = 97, LEAN = 0.85, WALL = '#dac8a8', SHADE = '#cbb898', f = high(k, 0, L, 1) + 0.06, slope = (y) => T - 0.05 - ((T - R) * y) / D;
  // Side walls follow the slope of the roof; their front edge leans
  for (const [x, s] of [[0, 1], [L, -1]]) { const P = [[LEAN, g], [LEAN, F - 0.6], [0, BEAM], [0, slope(0)], [D, slope(D)], [D, g]]; for (let i = 1; i + 1 < P.length; i++) { const q = [P[0], P[i], P[i + 1]].map(([y, z]) => [x, y, z]); k.quad(...(s > 0 ? q.reverse() : q), q[2], WALL, S.plaster); k.quad(...[...q].reverse().map(([, y, z]) => [x + s * 0.28, y, z]), [x + s * 0.28, q[0][1], q[0][2]], WALL, S.plaster); } k.quad([x, LEAN, g], [x + s * 0.28, LEAN, g], [x + s * 0.28, LEAN, F - 0.6], [x, LEAN, F - 0.6], WALL, S.plaster); k.quad([x, LEAN, F - 0.6], [x + s * 0.28, LEAN, F - 0.6], [x + s * 0.28, 0, BEAM], [x, 0, BEAM], WALL, S.plaster); }
  { const W = []; for (let x = 1.5; x + 1.8 < L; x += 3.6) for (const z of [100.2, 104.8]) W.push([x, z, x + 1.7, z + 1.5]); k.wall([L, D], [0, D]); k.holed(0, g, L, R, W, 0, 0.16, WALL, S.plaster); for (const w of W) k.glaze(...w, 0.16, 2, 1, PVC, S.glass); k.at(); }
  // Stone strip with a window on the west wall, a small window, a patch of other render
  k.wall([0, D], [0, 0]); { const z = slope(7) - 0.15; k.box(D - 8.5, -0.07, g, D - 6.2, 0, z, '#d6cdbd', S.stone); k.window(D - 8, 105, D - 6.45, 106.8, -0.08, { n: 2, col: '#e6e6e1', pane: '#5b666b' }); k.window(D - 12.4, 105.9, D - 11.6, 106.5, -0.02, { n: 1, col: PVC, pane: '#55504a' }); k.sheet(D - 2.6, 103.9, D - 0.95, 106.3, -0.012, '#dfcfb2', S.plaster); k.pole(D - 7.1, -0.35, 102.5, 109.2, 0.05, 0.05, 6, '#c3c4c0', S.metal); } k.at();
  // Roof, beam and eave
  { const o = 0.75, e = T + 0.1; k.quad([-0.15, -o, e], [L + 0.4, -o, e], [L + 0.4, D + 0.2, R + 0.02], [-0.15, D + 0.2, R + 0.02], '#8c9299', S.sheet); k.quad([0, 0, T - 0.7], [L, 0, T - 0.7], [L + 0.4, -o, e - 0.1], [-0.1, -o, e - 0.1], '#e6e4de', S.plaster); k.box(-0.18, -o - 0.05, e - 0.1, L + 0.43, -o, e + 0.05, '#5a75a0', S.metal); two(k, [[-0.16, -o, e - 0.12], [-0.16, D + 0.2, R - 0.12], [-0.16, D + 0.2, R + 0.05], [-0.16, -o, e + 0.05]], '#5a75a0'); k.box(0.2, 0, BEAM, L - 0.2, 0.3, T - 0.6, WALL, S.plaster, 'd'); }
  // Loggias: back wall, floor, the fin between them, doors
  const Y = 2.3; k.sheet(0.2, F, L - 0.2, BEAM + 0.3, Y, SHADE, S.plaster); k.flat([[0.2, 0.2], [L - 0.2, 0.2], [L - 0.2, Y], [0.2, Y]], BEAM + 0.25, '#bdb09a', S.plaster); k.box(0.1, 0.28, F - 0.38, L - 0.1, Y, F, '#cfc1a6', S.plaster, 'd'); for (const [x, w] of [[9.05, 0.3]]) { for (const [z0, z1, y0, y1] of [[F, BEAM, 0.66, 0], [g, F - 0.38, LEAN + 0.35, LEAN]]) { for (const e of [0, w]) two(k, [[x + e, y0, z0], [x + e, Y, z0], [x + e, Y, z1], [x + e, y1, z1]], SHADE, S.plaster); k.quad([x, y0, z0], [x + w, y0, z0], [x + w, y1, z1], [x, y1, z1], WALL, S.plaster); } }
  for (const [a, b] of [[3.4, 5], [12.3, 14.4]]) k.window(a, F + 0.05, b, 106.5, Y - 0.03, { n: b - a > 1.8 ? 3 : 2, col: '#e6e6e1', pane: '#5d676b' });
  { const y = 0.42; for (const [a, b, o] of [[0.35, 2.5, { g: '#7fbdbd', name: 'b1', draw: (p) => { strokes(9, '#dcebe9', 0.15, 0.7, 0.16, 0.12)(p); p.print(0.15, 0.4, 0.7, 0.45, 4, '#cfe4e2'); } }], [2.5, 4.9, { g: '#7ba6c4', name: 'b2', draw: (p) => { strokes(8, '#e3ecf0', 0.12, 0.76, 0.18, 0.3)(p); strokes(10, '#c9dbe6', 0.12, 0.76, 0.6, 0.18)(p); } }], [4.9, 6.7, { g: '#dfe3e0', name: 'b3', draw: strokes(5, '#7f9198', 0.12, 0.76, 0.2, 0.6) }], [6.7, 8.9, { g: '#d5cd74', name: 'b4', draw: (p) => { p.rect(0.55, 0.15, 0.35, 0.7, '#e6e6d8'); strokes(4, '#7f8a58', 0.08, 0.42, 0.25, 0.5)(p); } }]]) k.board(a, F, b, F + 1.12, y, { ...o, d: 0.03, px: 48 }); k.tube([[0.3, y + 0.03, F + 1.13], [8.95, y + 0.03, F + 1.13]], 0.025, 5, '#6d5b4e', S.metal); rails(k, [[9.4, y, F], [L - 0.35, y, F]], 1.08, { n: 3, col: '#6d5b4e', step: 1.55, r: 0.03 }); }
  // Dark awning on rods, the shop behind the fins
  two(k, [[-0.3, -1.25, 103.05], [L - 4, -1.25, 103.05], [L - 4, 0.45, F - 0.4], [-0.3, 0.45, F - 0.4]], '#45484c'); two(k, [[-0.3, -1.25, 102.9], [L - 4, -1.25, 102.9], [L - 4, -1.25, 103.05], [-0.3, -1.25, 103.05]], '#3a3d40'); for (const x of [0, 5, 10, 15.5]) k.tube([[x, -1.2, 103], [x, 0.35, 103.75]], 0.02, 4, '#c5c6c2', S.metal);
  k.sheet(0.2, g, L - 0.2, F - 0.38, Y - 0.02, '#4a4540', S.plaster); k.shop(0.5, f, 8.9, 102.95, Y - 0.05, { n: 6, door: 2, col: '#5a4c40' }); k.window(9.6, f, 11.6, 102.9, Y - 0.05, { n: 2, col: '#5a4c40', pane: '#23211f' }); k.sheet(12, g, L - 0.2, F - 0.38, 1.15, WALL, S.plaster); k.wall([12, Y], [12, 1.15]); k.sheet(0, g, 1.15, F - 0.38, 0, WALL, S.plaster); k.at(); k.window(12.4, 100.9, 15.4, 102.9, 1.13, { n: 4, sub: 0.5, col: '#e4e3dd', pane: '#59605f' }); leaf(k, 13.2, 101.7, 14.6, 102.8, { g: '#d5cd74', name: 'yellowsheet', draw: (p) => p.print(0.12, 0.14, 0.76, 0.7, 4, '#8d8748') }, 1.12);
  k.box(-0.3, -1.6, g, L - 3.5, Y, Math.min(f, high(k, 0, 9, -1.8) + 0.16), '#a19b8f', S.concrete, 'd');
  for (const [x, z, c] of [[1.1, 0, '#b9524c'], [1.1, 1, '#d1b23e'], [2.4, 0, '#b9524c'], [3.6, 0, '#35363a'], [3.7, 1, '#4b4a48'], [6.4, 0, '#3f68a6'], [6.4, 1, '#d1b23e'], [7.6, 0, '#d1b23e'], [9.4, 1, '#4a86bd'], [9.5, 0, '#d1b23e'], [10.6, 1, '#4a86bd']]) coil(k, x, -2.2, k.ground(x, -2.2) + 0.48 + z * 0.86, 0.42, c); for (let i = 0; i < 5; i++) k.tube([[4.7 + i * 0.18, -1.9, f - 0.1], [4.6 + i * 0.2, -1.45, f + 1.6]], 0.022, 4, '#9a7a55', S.wood);
  return { k };
}

/** Four storeys of pale brick under a low red gable, a corner of balconies, shops with a round green awning below */
export function brickhouse(ground) {
  const k = start(ground), L = 25.9, D = 9, T = 114.55, R = 115.9, g = 99, BRICK = '#cfc0b3', FRAME = '#6b6764', f = high(k, 0, L, -0.5) + 0.08, C = 23.1;
  const W = [...[[0, 0.55], [2.6, 3.7], [5.1, 5.65], [8.7, 9.9], [12.9, 13.8], [16.3, 17.1], [19.5, 20.6], [22.4, 23]].map(([a, b]) => [a, 112.5, b, 114.05]), ...[[0.1, 0.8], [3.5, 5.4], [8.7, 10.5], [13, 13.9], [16.4, 17.2]].map(([a, b]) => [a, 109.2, b, 110.7]), [18.8, 109.3, 19.3, 110.9], ...[[0.1, 1], [4.5, 6.2], [12.4, 13.4], [14.6, 15.6], [19.3, 20.1], [21.1, 22.2]].map(([a, b]) => [a, 106, b, 107.5]), [10.5, 105, 11.2, 107.9]].map(([a, ...r]) => [Math.max(a, 0.12), ...r]);
  k.holed(0, 104.3, C, T, W, 0, 0.2, BRICK, S.brick); W.forEach(([a, z, b, t], i) => { k.window(a, z, b, t, 0.17, { n: b - a > 0.95 ? 2 : 1, col: i % 3 ? FRAME : PVC, pane: '#46505a', t: 0.05 }); if (i % 4 === 1) k.sheet(a + 0.06, z + 0.08, a + (b - a) * 0.45, t - 0.08, 0.14, '#b9bcb8', S.plaster); }); k.box(18.75, -0.2, 108.6, 19.4, 0.02, 109.4, '#8b8783', S.metal); 
  // Corner with balconies, two storeys high; brick above it
  k.sheet(C, 111.15, L, T, 0, BRICK, S.brick); k.box(C, 0.02, 111.1, L, 1.6, 111.25, '#bdb0a4', S.concrete, 'd'); k.sheet(C, 104.3, L, 111.2, 1.6, '#c2b3a6', S.brick); k.wall([C, 1.6], [C, 0]); k.sheet(0, 104.3, 1.6, 111.2, 0, '#c2b3a6', S.brick); k.at(); for (const z of [105, 108.35]) { k.box(C - 0.05, -0.25, z - 0.2, L, 1.6, z, '#cfc8be', S.concrete, 'd'); rails(k, [[C, -0.2, z], [L - 0.05, -0.2, z], [L - 0.05, 1.5, z]], 1.05, { n: 4, col: '#4a4543', step: 1.1 }); k.window(C + 1.1, z + 0.05, L - 0.4, z + 2.25, 1.56, { n: 2, col: FRAME, pane: '#3f474d' }); }
  [['#c9c6bf', 0], ['#8a4d55', 0.5], ['#d9d6cf', 0.95], ['#6f8296', 1.5]].forEach(([c, x]) => two(k, [[C + 0.3 + x, -0.27, 108.6], [C + 0.7 + x, -0.27, 108.6], [C + 0.7 + x, -0.27, 109.35], [C + 0.3 + x, -0.27, 109.35]], c)); k.cooler(C - 0.4, 106.6, 0, '#cfd0cb'); [['#7b3d44', 12.1], ['#cfcfca', 13.1], ['#5b6572', 14]].forEach(([c, x]) => two(k, [[x, -0.55, 105.1], [x + 0.7, -0.55, 105.1], [x + 0.7, -0.55, 105.8], [x, -0.55, 105.8]], c));
  // Gable end, back, the lower wing behind
  k.wall([L, 0], [L, D]); k.holed(1.6, g, D, T, [[4.9, 113.35, 5.4, 113.75], [5.3, 110.3, 5.65, 110.95]], 0, 0.2, BRICK, S.brick); k.window(4.9, 113.35, 5.4, 113.75, 0.15, { n: 1, col: FRAME, pane: '#2f3335' }); k.window(5.3, 110.3, 5.65, 110.95, 0.15, { n: 1, col: FRAME, pane: '#2f3335' }); k.holed(0, g, 1.6, T, [[0.02, 105, 1.58, 107.75], [0.02, 108.35, 1.58, 111.1]], 0, 0.02, BRICK, S.brick); k.tube([[4.95, -0.08, 108], [4.95, -0.08, 111.7]], 0.09, 6, '#7a4a42', S.metal);
  { const G = [[-0.02, T], [D / 2, R], [D + 0.02, T]], V = '#8d4650'; k.quad([G[0][0], -0.03, T], [G[2][0], -0.03, T], [D / 2, -0.03, R], [D / 2, -0.03, R - 0.01], V, S.slat); } k.at();
  { const Q = []; for (let x = 1.5; x + 1.3 < L; x += 3.3) for (const z of [105.9, 109.1, 112.4]) if (!(x < 11.5 && z < 106)) Q.push([x, z, x + 1.2, z + 1.5]); k.wall([L, D], [0, D]); k.holed(0, g, L, T, Q.map(([a, b, c, d]) => [L - c, b, L - a, d]), 0, 0.18, BRICK, S.brick); for (const [a, b, c, d] of Q) k.window(L - c, b, L - a, d, 0.15, { n: 2, col: PVC, pane: '#46505a' }); k.wall([0, D], [0, 0]); k.sheet(0, g, D, T, 0, BRICK, S.brick); { const V = '#8d4650'; k.quad([-0.02, -0.03, T], [D + 0.02, -0.03, T], [D / 2, -0.03, R], [D / 2, -0.03, R - 0.01], V, S.slat); } k.at(); }
  { const o = 0.7, V = '#7f4650', z = T - ((R - T) / (D / 2)) * o; k.quad([-0.5, -o, z], [L + 0.6, -o, z], [L + 0.6, D / 2, R + 0.05], [-0.5, D / 2, R + 0.05], V, S.sheet); k.quad([L + 0.6, D + o, z], [-0.5, D + o, z], [-0.5, D / 2, R + 0.05], [L + 0.6, D / 2, R + 0.05], V, S.sheet); for (const [y, s] of [[-o, 0], [D + o, D]]) { k.box(-0.5, Math.min(y, y + (s ? -0.08 : 0.08)), z - 0.14, L + 0.6, Math.max(y, y + (s ? -0.08 : 0.08)), z, '#5b3239', S.metal); k.flat([[-0.5, Math.max(y, s)], [L + 0.6, Math.max(y, s)], [L + 0.6, Math.min(y, s)], [-0.5, Math.min(y, s)]], z - 0.05, '#9b8f86', S.plaster); } for (const x of [-0.05, C - 0.05, L + 0.02]) k.tube([[x, -0.1, 104], [x, -0.1, T - 0.1]], 0.055, 6, '#4a4543', S.metal); }
  k.box(-0.4, D, g, 11.1, D + 5.2, 107.2, '#c5b7ab', S.brick, 'd'); k.flat([[-0.4, D], [11.1, D], [11.1, D + 5.2], [-0.4, D + 5.2]], 107.21, '#85807a', S.roof);
  // Shops
  k.sheet(0, g, L, 104.3, 0, '#b9aea4', S.brick); k.box(0, -0.12, 103.95, L, 0, 104.25, '#a39a92', S.metal); k.shop(0.6, f, 8.2, 103.4, -0.03, { n: 5, door: 2, col: '#55585a' }); barrel(k, 0.2, 8.4, 103.3, 104.35, 1.5, '#4a6a58', '#54735f'); k.window(11.9, f + 0.9, 22, 103.75, -0.02, { n: 9, sub: 0.6, col: '#5a5f62', pane: '#3a4448' }); k.board(15.8, 103.05, 18.2, 103.5, -0.08, { g: '#c9853c', d: 0.05, name: 'orangeshop', draw: strokes(8, '#5b4430') }); k.window(9, f, 10.4, 103.2, -0.02, { n: 2, col: '#55585a', pane: '#33393b' }); k.window(22.7, 103, L - 0.3, 103.8, -0.02, { n: 4, col: '#8d8f8e', pane: '#3a4448' }); k.box(22.4, -0.5, g, L - 0.3, -0.05, 102.9, '#cfc4ae', S.sheet);
  return { k };
}
export const TOPS = { redhouse: redTop, slathouse: slatTop, blockkiosk: () => 3.9, finhall: () => 5.2, tyrehut: () => 4.2, sheds: () => 5, leanhouse: (x, y) => 9.4 - 0.1 * y, brickhouse: (x, y) => (y > 9.8 ? 7.2 : 15.9 - Math.abs(y - 4.5) * 0.3) };

// South side of the street. Here heights are those of the map, not of the photographs
/** Fence of upright panels that follows the ground: from a to b, height, metres to a panel */
export function fence(k, a, b, h, step, col, m, o = {}) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)), q = [...k.o]; k.wall(a, b); const G = (u) => k.ground(a[0] + ((b[0] - a[0]) * u) / L, a[1] + ((b[1] - a[1]) * u) / L);
  for (let i = 0; i < n; i++) { const u = (i * L) / n, v = ((i + 1) * L) / n, z = Math.min(G(u), G(v)), t = Math.max(G(u), G(v)) + h; k.box(u, -(o.d ?? 0.03), z + (o.foot ?? 0) - 0.05, v, o.d ?? 0.03, t, o.cols ? o.cols[i % o.cols.length] : col, m); if (o.foot) k.box(u, -0.13, z - 0.4, v, 0.13, z + o.foot, '#a39d91', S.concrete, 'd'); } k.o = q;
}
/** Before the end of block 121: a green screen of artificial hedge round its corner, the turquoise ground floor with a porch on wooden posts, a rusty tin hut across the lane, and a fence of corrugated sheets by block 134 */
export function screens(ground) {
  const k = start(ground), HEDGE = '#3f7048', TEAL = '#79bfd3', WOOD = '#6b3d2a', x = 3.05, f = k.ground(2.6, 14) + 0.1, t = f + 2.95;
  fence(k, [0.2, 1], [0.2, 20.6], 1.75, 2.8, HEDGE, S.hedge, { d: 0.05, foot: 0.22 }); fence(k, [0.2, 20.6], [18.6, 20.6], 1.6, 2.8, '#37623f', S.hedge, { d: 0.05, foot: 0.22 });
  // turquoise paint on the wall, two barred windows, a door
  { const o = [...k.o]; k.wall([x, 18.15], [x, 2]); k.box(0, -0.06, f - 1.5, 16.15, 0.4, t, TEAL, S.plaster); k.box(0, -0.12, t, 16.15, 0, t + 0.1, '#d9d4c8', S.concrete); for (const [a, b] of [[1.6, 3], [5.2, 6.6], [9.4, 10.8], [13, 14.4]]) { k.window(a, f + 1, b, f + 2.45, -0.07, { n: 2, col: '#d9d9d4', pane: '#39424a' }); for (let i = 0; i <= 5; i++) k.beam([a + ((b - a) * i) / 5, -0.14, f + 0.95], [a + ((b - a) * (5 - i)) / 5, -0.14, f + 2.5], 0.03, 0.02, '#3b3d3f', S.metal); } leaf(k, 3.6, f + 0.1, 4.6, f + 2.2, { g: '#3f5f9a', px: 30, name: 'bluedoor', draw: (p) => p.rect(0.08, 0.05, 0.84, 0.42, '#4b6ca6').rect(0.08, 0.53, 0.84, 0.42, '#4b6ca6') }, -0.07); k.o = o; }
  for (const [u, v] of [[0.75, 12.6], [0.75, 17.6]]) k.box(u - 0.07, v - 0.07, f - 0.6, u + 0.07, v + 0.07, t - 0.35, WOOD, S.wood); two(k, [[0.4, 12.2, t - 0.38], [x, 12.2, t - 0.02], [x, 18, t - 0.02], [0.4, 18, t - 0.38]], '#7a4c36', S.sheet); k.box(0.36, 12.2, t - 0.5, 0.44, 18, t - 0.36, WOOD, S.wood);
  // the dark double doors of the tin garage at the next corner
  { const o = [...k.o], z = k.ground(28, 16); k.wall([28.06, 21.7], [28.06, 9.8]); for (const a of [0.5, 3.05, 6.3, 8.85]) k.box(a, -0.05, z + 0.05, a + 2.5, 0, z + 2.75, '#434a54', S.sheet); k.box(0, -0.08, z + 2.85, 11.9, 0, z + 3.7, '#59616a', S.metal); k.o = o; }
  // tin hut
  { const z = k.ground(-10.4, 18), a = -11.6, b = -9.4; k.box(a, 17, z - 0.2, b, 18.7, z + 2.05, '#7b4a3c', S.sheet); k.box(a - 0.06, 16.94, z + 2.05, b + 0.06, 18.76, z + 2.13, '#5f3a30', S.metal); k.box(a + 0.3, 18.7, z + 0.1, a + 1.2, 18.73, z + 1.9, '#87584a', S.metal); }
  fence(k, [-53.4, 6], [-53.4, 19.4], 2.05, 2.4, '', S.sheet, { cols: ['#a9adab', '#9da19f', '#b1b4b1'] }); fence(k, [-53.4, 19.4], [-39.2, 18.6], 2.05, 2.4, '', S.sheet, { cols: ['#b9bcb9', '#aeb2af', '#a7aba9'] });
  return { k };
}
/** Signs for the paid parking lane, and at its end the signs for the bus stop, the curve and 40 km/h */
export function lanesigns(ground) {
  const k = start(ground), POST = '#8f9294', BLUE = '#2f69b3', WHITE = '#eceeed', face = (x, y, w) => { k.at(); k.wall([x, y + w / 2], [x, y - w / 2]); };
  for (const [x, y] of [[-79.4, 0.1], [-26, 0.3], [1.6, 0.2], [30.5, -0.2], [60, -0.6]]) {
    const z = k.ground(x, y); k.at(); k.pole(x + 0.06, y, z - 0.2, z + 3.45, 0.032, 0.032, 6, POST, S.metal); face(x, y, 0.62); k.board(0, z + 2.82, 0.62, z + 3.44, 0, { g: BLUE, d: 0.02, px: 90, name: 'psign', t: [['P', 0.26, 0.12, 0.48, 0.76, WHITE]] });
    face(x, y, 0.56); ['a', 'b', 'c'].forEach((n, i) => k.board(0, z + 2.5 - i * 0.31, 0.56, z + 2.79 - i * 0.31, 0, { g: WHITE, d: 0.02, px: 60, name: `psub${n}`, draw: (p) => (i === 0 ? p.rect(0.6, 0.12, 0.3, 0.76, '#33383c') : i === 1 ? p.rect(0.18, 0.45, 0.64, 0.24, '#33383c').rect(0.32, 0.26, 0.36, 0.22, '#33383c') : strokes(9, '#565b60', 0.12, 0.76, 0.24, 0.16)(p)) }));
  }
  { const [x, y] = [145.2, -1.2], z = k.ground(x, y); k.at(); for (const d of [0.9, -0.1]) k.pole(x + 0.06, y + d, z - 0.2, z + (d > 0 ? 2.75 : 3.5), 0.035, 0.035, 6, POST, S.metal); face(x, y + 0.9, 0.55); k.board(0, z + 1.95, 0.55, z + 2.75, 0, { g: BLUE, d: 0.02, px: 60, name: 'bussign', draw: (p) => p.rect(0.16, 0.14, 0.68, 0.6, WHITE).rect(0.24, 0.24, 0.52, 0.26, BLUE) });
    face(x, y - 0.1, 0.7); round(k, 0.35, z + 2.35, 0.34, 0, 0.02, { g: '#f1f0ee', rim: '#c23a36', px: 60, name: 'forty', t: [['40', 0.12, 0.24, 0.76, 0.52, '#23272a']] }); for (const [r, c, d] of [[0.42, '#c23a36', 0], [0.3, '#f1f0ee', -0.012]]) k.plate([[0.35 - r, z + 2.78 + (0.42 - r) * 0.55], [0.35 + r, z + 2.78 + (0.42 - r) * 0.55], [0.35, z + 2.78 + r * 1.75 + (0.42 - r) * 0.55]], d, 0.012, c, S.metal); }
  return { k };
}
/** Small hut of pale brick under a slab of concrete, with a barred window, by the crossing */
export function slabhut(ground) {
  const k = start(ground), g = Math.min(k.ground(0, 0), k.ground(4, 4)) - 0.3, t = k.ground(0, 2) + 2.95; k.box(0, 0, g, 3.9, 3.6, t, '#b3a48e', S.plaster, 'd'); k.box(-0.35, -0.35, t, 4.25, 3.95, t + 0.24, '#a7a093', S.concrete, 'd');
  k.wall([0, 3.6], [0, 0]); k.window(0.5, t - 1.05, 1.15, t - 0.45, -0.01, { n: 1, col: '#5a5f62', pane: '#2b3135' }); for (let i = 1; i < 4; i++) k.box(0.5 + i * 0.16, -0.06, t - 1.05, 0.52 + i * 0.16, -0.04, t - 0.45, '#3a3e40', S.metal); k.at(); k.wall([0, 0], [3.9, 0]); k.sheet(1.2, g + 0.3, 2.3, t - 0.5, -0.02, '#6c7274', S.sheet); return { k };
}
