// Khizanishvili street, west side at the south end: two towers with curved balconies that stand on one terrace of stone, their rounded shop windows and shops.
// Measured on eleven street photographs of June 2024 (KartaView, CC BY-SA 4.0) whose cameras were worked out; none is kept here. Sizes along the street are good
// to about half a metre, heights to about 1 m. The walls to the yard, the roofs and the insides are assumed. Names in plain letters; marks are left out.
// Axes: x along the front to the north, y into the house, heights as on the map.
import { S } from './kit.js';
import { leaf, opener, rails } from './parts.js';
import { SOUTH } from './sheet.js';
import { strokes } from './upper.js';

const start = opener(SOUTH, 25), GREY = '#aaa6a2', DARK = '#767879', ROUGH = '#c6c2b9', STONE = '#b9b4a9', IRON = '#8b8279', PVC = '#e4e4df', STEEL = '#a9adae', GLASS = '#86827a', FIRST = 36.7, STOREY = 3.17;
const floor = (i) => FIRST + i * STOREY;
/** Points of a shallow bow from a to b that stands out by s */
export const bow = (a, b, s, n = 8) => { const c = (b - a) / 2, r = (c * c + s * s) / (2 * s), t = s < c ? Math.asin(c / r) : Math.PI - Math.asin(c / r); return Array.from({ length: n + 1 }, (_, i) => { const q = -t + (2 * t * i) / n; return [(a + b) / 2 + Math.sin(q) * r, r - s - Math.cos(q) * r]; }); };
/** Wall that follows a line of points */
export const strip = (k, P, z0, z1, col, m = S.plaster) => { let u = 0; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], v = u + Math.hypot(b[0] - a[0], b[1] - a[1]); k.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, [[u, z0], [v, z0], [v, z1], [u, z1]]); u = v; } };
/** Plain window in a wall: a frame round panes; n of them */
export const pane = (k, x, z, w, h, y = 0, n = 2, col = PVC, glass = GLASS) => { k.sheet(x - w / 2 - 0.07, z - 0.07, x + w / 2 + 0.07, z + h + 0.07, y - 0.015, col, S.metal); k.glaze(x - w / 2, z, x + w / 2, z + h, y - 0.03, n, 1, glass); };
/** Rounded shop window of the first floor: bands of rough render and glass between them, hanging free over the shops */
function bay(k, a, b, s, z0, z1, w0, w1, n, blind, back = 1) {
  const P = bow(a, b, s, n), Q = bow(a + 0.12, b - 0.12, s - 0.12, n); strip(k, P, z0, w0, ROUGH); strip(k, P, w1, z1, ROUGH); strip(k, Q, w0, w1, PVC, S.metal);
  for (let i = 0; i < n; i++) { const [p, q] = [Q[i], Q[i + 1]], on = (t, d) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t - d], A = on(0.07, 0.02), B = on(0.93, 0.02), W = [[...A, w0 + 0.1], [...B, w0 + 0.1], [...B, w1 - 0.1], [...A, w1 - 0.1]]; if (i % 5 === 3) k.quad(...W, '#a3a297', S.glass, [[16 * i, 0], [16 * i + 1, 0], [16 * i + 1, 1], [16 * i, 1]]); else k.quad(...W, blind ?? ['#a9b1b1', '#c3c7c2', '#97a3a6', '#b7bcb8'][i % 4], S.gloss); }
  for (const [z, d] of [[w0, 1], [w1, 2]]) k.deep(d).flat([...P, ...[...Q].reverse()], z, PVC, S.metal);
  k.deep(2).flat([[b, back], [a, back], ...P], z0, '#96928b', S.plaster).deep().flat([[b, 0.02], [a, 0.02], ...P], z1, '#8b8983', S.roof);
}
/** Curved balcony on the floor z: a slab, a white parapet or rusty bars, things that hang over it */
function curved(k, a, b, s, z, kind, i) {
  const P = bow(a, b, s, 7), R = [[b, 0.02], [a, 0.02], ...P]; strip(k, P, z - 0.26, z, '#bab6ae'); k.deep(2).flat(R, z - 0.26, '#a19d96', S.plaster).deep(1).flat(R, z, '#8f8b85', S.plaster).deep();
  if (kind === 'solid') { strip(k, P, z, z + 1.05, '#d9d6cf'); strip(k, [...bow(a + 0.1, b - 0.1, s - 0.1, 7)].reverse(), z, z + 1.05, '#c2bfb8'); return; }
  if (kind === 'shut') { strip(k, P, z, z + 0.95, '#cfccc4'); k.sweep(P, z + 0.95, z + 2.75, 1, 1, GLASS, S.glass); strip(k, P, z + 2.75, z + 2.91, '#c9c6be'); return; }
  k.tube(P.map(([x, y]) => [x, y, z + 1.02]), 0.028, 4, IRON, S.metal); k.tube(P.map(([x, y]) => [x, y, z + 0.12]), 0.02, 4, IRON, S.metal); for (let j = 0; j < 7; j++) for (const t of [0, 0.25, 0.5, 0.75]) { const x = P[j][0] + (P[j + 1][0] - P[j][0]) * t, y = P[j][1] + (P[j + 1][1] - P[j][1]) * t; k.sheet(x - 0.014, z + 0.1, x + 0.014, z + 1.02, y, IRON, S.metal); }
  { const j = 1 + ((i * 3) % 5), [p, q] = [P[j], P[j + 1]]; k.quad([p[0], p[1] - 0.04, z + 0.3], [q[0], q[1] - 0.04, z + 0.3], [q[0], q[1] - 0.04, z + 1.08], [p[0], p[1] - 0.04, z + 1.08], ['#b9674e', '#cfcac0', '#7f95a6', '#c4a06a'][i % 4], S.plaster); }
}
/** Wall to the yard and wall at the side, assumed: windows and balconies in even rows. cols: [x, kind] */
function yard(k, L, cols, n, col, top) {
  k.sheet(0, 25, L, top, 0, col, S.plaster); for (let i = -1; i < n; i++) for (const [x, kind] of cols) { const z = i < 0 ? 33 : floor(i); if (kind === 's') pane(k, x, z + 1.1, 0.8, 1.2, 0, 1); else if (kind === 'w') pane(k, x, z + 0.9, 1.7, 1.5); else { pane(k, x, z + 0.1, 2, 2.25, 0, 3); if (i < 0) continue; k.box(x - 1.5, -1.2, z - 0.15, x + 1.5, 0, z, '#bab6ae', S.plaster); if ((i * 5 + Math.round(x)) % 3) k.box(x - 1.5, -1.2, z, x + 1.5, -1.12, z + 1.02, '#d2cfc7', S.plaster, 'd'); else k.glaze(x - 1.5, z, x + 1.5, z + 2.6, -1.18, 4, 1, GLASS); for (const e of [-1.5, 1.5]) k.side(-1.2, z, 0, z + 1.02, x + e, '#c6c3bb', S.plaster); } }
}
/** Terrace of stone slabs before a tower: its front wall with a coping, steps cut into it, rails. cut: [x0, x1] of the steps */
function terrace(k, a, b, y, z, back, [c, d]) {
  const g = Math.min(k.ground(a, y), k.ground(b, y)) - 0.6, wall = (p, q) => { k.box(p, y, g, q, back, z - 0.08, STONE, S.panel, 'd'); k.box(p - 0.03, y - 0.05, z - 0.08, q + 0.03, back, z, '#c9c5bb', S.pave); }; wall(a, c); wall(d, b); k.box(c, y + 1.6, g, d, back, z, '#c3bfb4', S.pave, 'd');
  const low = Math.min(k.ground(c, y - 0.6), k.ground(d, y - 0.6)), n = Math.max(3, Math.min(9, Math.round((z - low) / 0.165))); for (let i = 1; i < n; i++) k.box(c, y + 1.6 - 0.32 * i, g, d, y + 1.6 - 0.32 * (i - 1), z - ((z - low) * i) / n, '#b5b1a6', S.concrete, 'ld');
  for (const [p, q] of [[a + 0.1, c - 0.1], [d + 0.1, b - 0.1]]) rails(k, [[p, y + 0.12, z], [q, y + 0.12, z]], 1, { n: 3, step: 1.7, r: 0.02, col: STEEL });
}
/** Shop front between piers: glass, a board over it */
const front = (k, a, b, F, y, o, { n = 3, door = 1, col = '#4a4d50', z = 32.45, h = 0.75 } = {}) => { k.shop(a, F, b, z - h - 0.03, y, { n, door, col }); k.board(a - 0.1, z - h, b + 0.1, z, y, { d: 0.12, px: 48, ...o }); };

/** The tower to the north: twelve storeys, curved balconies over the southern shop window, small square ones that end in a shaft further north */
export function bowtower(ground) {
  const k = start(ground), L = 32.4, D = 19.5, T = 69, F = 29.15, Y = 1;
  // Ground floor, set back under the rounded windows; piers of rough render come down between them
  k.sheet(0, 25, L, 32.75, Y, GREY, S.plaster); front(k, 4.7, 8.1, F, Y - 0.03, { g: '#d9b13f', name: 'yellowclean', t: [['სუფთა სახლი', 0.05, 0.2, 0.9, 0.6, '#3d3a2c']] }, { n: 3, door: 0 }); front(k, 8.4, 12, F, Y - 0.03, { g: '#3f9a62', name: 'greenshop', t: [['სამი ძმა', 0.26, 0.2, 0.48, 0.58, '#e8efe6']] }, { n: 3, door: 1 });
  front(k, 20, 24.9, F, Y - 0.03, { g: '#3b62a4', name: 'bluefront', draw: strokes(13, '#e2e8ef', 0.1, 0.8, 0.28, 0.42) }, { n: 4, door: 2, col: '#3f5f97' }); front(k, 25.4, 31.4, F, Y - 0.03, { g: '#6b5589', name: 'violetsalon', t: [['სილამაზის სალონი', 0.08, 0.18, 0.84, 0.64, '#e9e2ee']] }, { n: 5, door: 2, col: '#5f4b7c' }); for (const x of [26.1, 29.6]) leaf(k, x - 0.45, F + 0.3, x + 0.45, F + 2.1, { g: '#8d74a6', px: 40, name: `violet${x}`, draw: (p) => p.disc(0.5, 0.36, 0.17, '#d9c7dd').rect(0.2, 0.62, 0.6, 0.06, '#efe8f2').rect(0.26, 0.74, 0.48, 0.05, '#efe8f2') }, Y - 0.1);
  k.board(20.4, 32.5, 25.2, 32.95, -0.95, { g: '#4a9a63', d: 0.05, px: 44, name: 'greenline', draw: strokes(16, '#e6efe6', 0.05, 0.9, 0.24, 0.5) });
  // Rounded windows, a flat roof on the northern one
  bay(k, 19.7, 31.4, 2.1, 32.7, 37, 33.6, 36, 6); bay(k, 4.1, 12.1, 2.35, 32.75, 37.1, 33.4, 35.9, 5); k.board(5.7, 36.15, 9.2, 37.25, -2.36, { g: '#e4e6e8', d: 0.05, px: 46, name: 'autoschool', t: [['ავტოსკოლა', 0.08, 0.14, 0.84, 0.34, '#a8454a']], draw: strokes(9, '#4b6d9c', 0.2, 0.6, 0.62, 0.2) });
  // Link in the south with its door, pier with two columns of windows
  k.sheet(0, 32.75, 4.2, T - 1.2, 0.5, GREY, S.plaster); k.shop(0.6, F, 3.6, 31.6, Y - 0.03, { n: 3, door: 1, col: '#2f3133' }); k.board(0.4, 31.65, 3.8, 32.4, Y - 0.03, { g: '#2d2e30', px: 44, name: 'blackyellow', draw: strokes(10, '#d5b04a', 0.08, 0.84, 0.28, 0.44) }); for (let i = -1; i < 10; i++) pane(k, 2.1, (i < 0 ? 33 : floor(i)) + 0.9, 1.3, 1.5, 0.5);
  k.box(12.1, -0.14, 25, 19.7, Y, 32.8, ROUGH, S.plaster, 'd'); k.box(12.1, -0.14, 32.8, 19.7, 0.1, T, ROUGH, S.plaster, 'd'); for (const [x, w] of [[13.5, 1.05], [17.4, 1.5]]) { pane(k, x, F + 0.1, w, 2.9, -0.14, 1); pane(k, x, 33.3, w, 2.8, -0.14, 1); for (let i = 0; i < 10; i++) pane(k, x, floor(i) + 0.85, w - 0.15, 1.55, -0.14, w > 1.2 ? 2 : 1); } k.cooler(18.7, 31.6, -0.14); k.cooler(15.4, 35.8, -0.14); k.cooler(15.2, 45.1, -0.14); k.cooler(15.3, 57.9, -0.14); k.tube([[19.5, -0.22, 26], [19.5, -0.22, T]], 0.06, 6, '#b9b7b1', S.metal);
  // Curved balconies: bars below, white parapets above, a cap
  k.sheet(4.2, 32.75, 12.1, T, 0, GREY, S.plaster); for (let i = 1; i < 10; i++) { pane(k, 6.2, floor(i) + 0.08, 1.7, 2.3, 0, 2); pane(k, 9.9, floor(i) + 0.85, 1.6, 1.5); curved(k, 4.3, 12, 2.3, floor(i), i > 6 ? 'solid' : i === 3 || i === 5 ? 'shut' : 'bars', i); } { const P = bow(4.2, 12.1, 2.35); strip(k, P, 67.55, 68.4, '#d9d6cf'); k.deep(2).flat([[12.1, 0], [4.2, 0], ...P], 67.55, '#a19d96', S.plaster).deep().flat([[12.1, 0], [4.2, 0], ...P], 68.4, '#8b8983', S.roof); }
  // Flat front with small windows; square balconies with a rounded corner, above them a shaft
  k.sheet(19.7, 32.75, L, T, 0, GREY, S.plaster); for (let i = 0; i < 10; i++) { for (const x of [28.4, 30.6]) pane(k, x, floor(i) + 1.05, 0.85, 1.25, 0, 1); const z = floor(i), P = [[22.1, 0], [22.1, -1.1], [22.35, -1.42], [22.8, -1.6], [26, -1.6], [26, 0]]; if (i > 0 && i < 6) { pane(k, 24.2, z + 0.08, 1.7, 2.3); strip(k, P, z - 0.26, z + 1.02, '#cdc9c1'); k.deep(2).flat(P, z - 0.26, '#a19d96', S.plaster).deep(1).flat(P, z, '#8f8b85', S.plaster).deep(); } }
  { const P = [[22.1, 0], [22.1, -1.1], [22.35, -1.42], [22.8, -1.6], [26, -1.6], [26, 0]]; strip(k, P, floor(6) - 0.26, 66, '#b3afa9'); k.deep(2).flat(P, floor(6) - 0.26, '#96928b', S.plaster).deep().flat(P, 66, '#8b8983', S.roof); for (let i = 6; i < 9; i++) pane(k, 24.4, floor(i) + 1, 1.5, 1.3, -1.6); }
  // North: blank dark render and a downpipe. Yard and south: assumed
  k.wall([L, 0], [L, D]); k.sheet(0, 25, D, T, 0, DARK, S.plaster); k.tube([[0.5, -0.09, 26], [0.5, -0.09, T]], 0.07, 6, '#c4c3be', S.metal); k.wall([L, D], [0, D]); yard(k, L, [[2.6, 'w'], [6.6, 'b'], [10.8, 'w'], [14.2, 's'], [16.4, 's'], [20, 'w'], [24, 'b'], [28.4, 'w']], 10, GREY, T); k.wall([0, D], [0, 0]); k.sheet(0, 25, D, T, 0, DARK, S.plaster); k.at();
  // Roof
  k.flat([[0, 0], [L, 0], [L, D], [0, D]], T - 0.5, '#827f79', S.roof); for (const [a, b, c, d] of [[-0.05, -0.2, L + 0.05, 0.2], [-0.05, D - 0.2, L + 0.05, D + 0.05], [-0.05, 0.2, 0.2, D - 0.2], [L - 0.2, 0.2, L + 0.05, D - 0.2]]) k.box(a, b, T - 0.55, c, d, T + 0.02, '#8f8d88', S.plaster, 'd'); k.box(13.4, 7.5, T - 0.5, 19.6, 13.5, T + 2.2, '#9b9893', S.plaster, 'd'); k.box(13.2, 7.3, T + 2.2, 19.8, 13.7, T + 2.35, '#6b6863', S.roof);
  terrace(k, 0, 31.8, -2.35, F, Y, [11.2, 24.5]); { const z = k.ground(31.8, -1.6); k.box(31.8, -2.35, z - 0.5, 33.1, 0.4, F - 0.35, '#a5a197', S.plaster, 'd'); }
  return { k };
}
export const bowTowerTop = (x, y) => (x > 13.2 && x < 19.8 && y > 7.3 && y < 13.7 ? 46.35 : 44);

/** The tower to the south: fifteen storeys, curved balconies at its south corner, a blank dark wall over the low rounded window with a railing on its roof */
export function bowtower2(ground) {
  const k = start(ground), L = 38.8, D = 19.3, T = 81.4, F = 28.6, Y = 1, W = 10.4, N = 14;
  k.sheet(W, 25, L, 32.75, Y, GREY, S.plaster);
  // Under the curved balconies: two shops with white and blue boards; the rounded window with pale yellow blinds
  front(k, 14.5, 18, F, Y - 0.03, { g: '#dfe3e6', name: 'whiteblue', draw: (p) => { p.disc(0.1, 0.5, 0.3, '#3f63a5'); strokes(9, '#3f63a5', 0.2, 0.44, 0.28, 0.42)(p); } }, { n: 3, door: 2, col: '#d9dbda' }); front(k, 10.7, 14.2, F, Y - 0.03, { g: '#3f78b5', name: 'blueboard', draw: strokes(9, '#e4ebf1', 0.3, 0.6, 0.24, 0.48) }, { n: 3, door: 1, col: '#d9dbda' });
  bay(k, 10.5, 18, 1.7, 32.5, 37, 33.3, 36.1, 7, '#cfcdaa');
  k.sheet(W, 32.75, 18, T, 0, GREY, S.plaster); for (let i = 1; i < N - 1; i++) { pane(k, 12.6, floor(i) + 0.08, 1.7, 2.3); pane(k, 16, floor(i) + 0.85, 1.6, 1.5); curved(k, 10.45, 17.9, 1.75, floor(i), i > 9 ? 'solid' : i % 4 === 1 ? 'shut' : 'bars', i + 1); } { const P = bow(W, 18, 1.8), z = floor(N - 1); strip(k, P, z - 0.26, z + 1.5, '#cbc8c0'); k.deep(2).flat([[18, 0], [W, 0], ...P], z - 0.26, '#a19d96', S.plaster).deep().flat([[18, 0], [W, 0], ...P], z + 1.5, '#8b8983', S.roof); }
  // Pier with two columns of windows
  k.box(18, -0.14, 25, 26, Y, 32.8, ROUGH, S.plaster, 'd'); k.box(18, -0.14, 32.8, 26, 0.1, T + 1.5, ROUGH, S.plaster, 'd'); for (const x of [19.9, 24]) { pane(k, x, F + 0.1, 1.5, 2.9, -0.14, 1); pane(k, x, 33.3, 1.5, 2.8, -0.14, 1); for (let i = 0; i < N; i++) pane(k, x, floor(i) + 0.85, 1.35, 1.55, -0.14); } k.cooler(22, 31.7, -0.14); k.cooler(21.9, 39.1, -0.14); k.cooler(21.8, 51.8, -0.14); k.cooler(22, 64.5, -0.14); k.tube([[25.8, -0.22, 26], [25.8, -0.22, T]], 0.06, 6, '#b9b7b1', S.metal);
  // Small rounded window with a dark plate, the wider one beside it, a railing on its roof; behind them the wall is blank and dark
  bay(k, 26.2, 30, 0.9, 32.7, 36.7, 33.6, 35.9, 3); bay(k, 30.3, 37.3, 1.1, 32.7, 36.8, 33.6, 35.9, 6); rails(k, [[26.4, -0.2, 36.8], [31, -0.8, 36.8], [33.8, -1.05, 36.8], [37.1, -0.2, 36.8]], 1.1, { n: 1, step: 2.4, r: 0.02, col: '#5d5f60' }); k.blade(26.6, 31.5, 32.4, 1.5, { g: '#2b2d30', name: 'kodi', px: 60, t: [['კოდი', 0.1, 0.1, 0.8, 0.44, '#e3e4e2'], ['KODI', 0.24, 0.62, 0.52, 0.24, '#c3c5c4']] }, 0.1, 0);
  k.sheet(26, 32.75, 37.4, 78, 0, DARK, S.plaster); k.sheet(26, 78, 37.4, T, 0, GREY, S.plaster); k.sheet(37.4, 32.75, L, T, 0, GREY, S.plaster); for (let i = 0; i < N; i++) pane(k, 38.1, floor(i) + 1.05, 0.8, 1.25, 0, 1);
  front(k, 26.5, 30, F, Y - 0.03, { g: '#2e3033', name: 'american', draw: strokes(12, '#d9d9d5', 0.08, 0.84, 0.28, 0.44) }, { n: 3, door: 1 }); front(k, 30.5, 34.2, F, Y - 0.03, { g: '#d6a93d', name: 'yellowblack', draw: strokes(10, '#2f2d28', 0.08, 0.84, 0.26, 0.48) }, { n: 3, door: 2 }); front(k, 34.6, 38.4, F, Y - 0.03, { g: '#34363a', name: 'number1', t: [['№1', 0.62, 0.14, 0.24, 0.72, '#d0474a']], draw: strokes(6, '#d5d6d3', 0.08, 0.46, 0.3, 0.4) }, { n: 3, door: 0 });
  // The low shop at the south end, in front of the part that stands back
  k.box(-0.8, 1.3, 25, 7, 2.5, 32.8, '#d9dbdb', S.metal, 'd'); k.board(0.2, F + 0.1, 3.6, 32, 1.3, { g: '#4a86c0', d: 0.05, px: 44, name: 'carloan', t: [['ავტოსესხი', 0.08, 0.06, 0.84, 0.16, '#eef2f5']], draw: (p) => p.poly([[0.14, 0.62], [0.24, 0.6], [0.36, 0.44], [0.66, 0.44], [0.78, 0.6], [0.88, 0.64], [0.88, 0.76], [0.14, 0.76]], '#b8494b').disc(0.29, 0.77, 0.055, '#26282a').disc(0.73, 0.77, 0.055, '#26282a').poly([[0.38, 0.48], [0.5, 0.48], [0.5, 0.58], [0.31, 0.58]], '#cfdde6').poly([[0.53, 0.48], [0.64, 0.48], [0.72, 0.58], [0.53, 0.58]], '#cfdde6') }); k.shop(4, F, 6.8, 31.9, 1.27, { n: 2, door: 0, col: '#d9dbda' }); k.board(3.9, 32, 6.9, 32.7, 1.3, { g: '#3f78b5', d: 0.06, px: 44, name: 'whitelines', draw: strokes(9, '#e4ebf1', 0.1, 0.8, 0.26, 0.46) }); rails(k, [[-0.7, 2.4, 32.8], [-0.7, 1.4, 32.8], [6.9, 1.4, 32.8]], 1, { n: 2, step: 1.9, col: STEEL });
  // Where it stands back, the south wall, the yard: assumed
  k.sheet(0, 25, W, T, 2.5, GREY, S.plaster); for (let i = 0; i < N; i++) for (const x of [2.8, 7.4]) pane(k, x, floor(i) + 0.9, 1.6, 1.5, 2.5); k.wall([W, 0], [W, 2.5]); k.sheet(0, 25, 2.5, T, 0, GREY, S.plaster); k.wall([0, D], [0, 2.5]); yard(k, D - 2.5, [[3, 'w'], [8.4, 'b'], [13.6, 'w']], N, GREY, T); k.wall([L, 2.5], [L, D]); k.sheet(-2.5, 60, D - 2.5, T, 0, GREY, S.plaster); for (let i = 9; i < N; i++) for (const x of [3, 12]) pane(k, x, floor(i) + 0.9, 1.6, 1.5); k.wall([L, D], [0, D]); yard(k, L, [[2.6, 'w'], [6.8, 'b'], [11, 'w'], [14.4, 's'], [17, 's'], [20.4, 's'], [24, 'w'], [28.4, 'b'], [32.6, 'w'], [36.4, 's']], N, GREY, T); k.at();
  k.flat([[0, 2.5], [W, 2.5], [W, 0], [L, 0], [L, D], [0, D]], T - 0.5, '#827f79', S.roof); for (const [a, b, c, d] of [[W, -0.05, L + 0.05, 0.2], [-0.05, 2.45, W, 2.7], [-0.05, D - 0.2, L + 0.05, D + 0.05], [-0.05, 2.7, 0.2, D - 0.2], [L - 0.2, 0.2, L + 0.05, D - 0.2]]) k.box(a, b, T - 0.55, c, d, T + 0.02, '#8f8d88', S.plaster, 'd'); k.box(17, 7.5, T - 0.5, 23.4, 13.5, T + 2.2, '#9b9893', S.plaster, 'd'); k.box(16.8, 7.3, T + 2.2, 23.6, 13.7, T + 2.35, '#6b6863', S.roof);
  terrace(k, 3.2, L, -2.7, F, Y, [16.1, 30.2]); return { k };
}
export const bowTower2Top = (x, y) => (x > 16.8 && x < 23.6 && y > 7.3 && y < 13.7 ? 58.75 : 56.4);
