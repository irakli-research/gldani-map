// The bridge building from the yard and from above: the yellow front over Vekua street with its row of oval windows, the set-back
// floor behind a terrace, the red-brown roof with its raised middle, the two round stair towers, the long black roof to the west.
// After photographs from the roof of a tower near by (2025) and satellite pictures, looked at only. Axes as in form.js.
import { hash } from '../util.js';
import { S, bush, cooler, rail } from './form.js';

const YELLOW = '#b99a74', LEMON = '#bd9f78', PINK = '#a97f76', ROSE = '#ad978c', WHITE = '#e4e2dc', RED = '#54423f', SEAM = '#43322f', BLACK = '#3f4041', CONC = '#97907f', FRAME = '#e6e4de', TEAL = '#2f5a50', GREEN = '#5b7a68';
const PITCH = 1.98, SLAB = 7.4, TOP = 15.9, UP = 18.6, DECK = 15.05, OVAL = 12.75;
/** Where the yellow front ends, its plane, and the terrace behind its parapet */
export const YARD = { x0: -19.4, x1: 14.2, y: 23.7, wall: 22 };

/** Oval window with a thick rim, seen from the yard */
function oval(k, x, z, y, rim, a = 0.62, b = 0.5) {
  const n = 14, P = (i, r, e) => [x + Math.cos((i / n) * 6.28319) * a * r, y + e, z + Math.sin((i / n) * 6.28319) * b * r]; k.air(1);
  for (let i = 0; i < n; i++) { k.quad(P(i, 0.7, 0.1), P(i + 1, 0.7, 0.1), P(i + 1, 1.22, 0.07), P(i, 1.22, 0.07), rim, S.plaster); k.quad(P(i, 1.22, 0.07), P(i + 1, 1.22, 0.07), P(i + 1, 1.22, 0), P(i, 1.22, 0), rim, S.plaster); }
  const i0 = k.v, no = 8 * ++k.no; for (let i = 0; i < n; i++) { const p = P(i, 0.72, 0.03); k.vert(p, [0, 1, 0], '#cfd0cc', S.grid, ((p[0] - x) / a + 1) * 0.9 + no, (p[2] - z) / b * 0.45 + 0.5); } for (let i = 1; i + 1 < n; i++) k.i.push(i0, i0 + i, i0 + i + 1);
}
/** Garland that hangs from oval to oval */
const garland = (k, a, b, z, y, col) => { const w = b - a, n = 6, f = (i) => [a + (w * i) / n, z - 0.34 * Math.sin((i / n) * Math.PI)]; for (let i = 0; i < n; i++) { const [p, q] = [f(i), f(i + 1)]; k.air(1).quad([p[0], y + 0.05, p[1] - 0.09], [q[0], y + 0.05, q[1] - 0.09], [q[0], y + 0.05, q[1] + 0.09], [p[0], y + 0.05, p[1] + 0.09], col, S.plaster); } };
const back = (k, x, y, z, w = 0.8) => { k.air(1).box(x - w / 2, y + 0.05, z, x + w / 2, y + 0.34, z + 0.56, '#dddcd6', S.metal); k.sheet(x - w / 2 + 0.06, z + 0.05, x + w * 0.16, z + 0.51, y + 0.345, '#4a4c4d', S.metal); };
/** Row of ovals between two places */
function row(k, a, b, y, rim, seed) { const n = Math.floor((b - a - 0.9) / PITCH), x0 = (a + b - n * PITCH) / 2; for (let i = 0; i <= n; i++) { const x = x0 + i * PITCH; oval(k, x, OVAL, y, rim); if (i < n) garland(k, x + 0.72, x + PITCH - 0.72, OVAL - 0.05, y, rim); if (hash(seed + i * 7) < 0.45) back(k, x + 0.95, y, OVAL - 0.8); } }

/** The front over Vekua street */
export function front(k) {
  const { x0, x1, y, wall } = YARD, n = 5, w = (x1 - x0) / n; k.air(0.95, 0).sheet(x0, SLAB, x1, TOP, y, YELLOW, S.plaster, 0.85, 1); k.air(0.9).side(18, SLAB, y, TOP, x1, YELLOW, S.plaster);
  for (let i = 0; i < n; i++) { const a = x0 + i * w; k.air(0.95); if (i % 2) k.box(a + 0.1, y, SLAB + 0.75, a + w - 0.1, y + 0.05, 11.35, ROSE, S.plaster); k.box(a + 0.55, y, 8.95, a + w - 0.55, y + 0.12, 9.06, ROSE, S.plaster); k.panes(a + 0.6, 9.05, a + w - 0.6, 10.45, y + 0.07, 7, 1, FRAME, -1); if (hash(i * 5 + 2) < 0.6) back(k, a + w - 1 - 2 * hash(i), y, 8.35); }
  row(k, x0 + 0.3, x1 - 0.3, y, PINK, 3); k.air(1).box(x0, y - 0.1, TOP - 0.35, x1, y + 0.12, TOP + 0.05, PINK, S.plaster); k.air(0.7).box(x0, y - 0.05, SLAB - 0.05, x1, y + 0.16, SLAB + 0.62, PINK, S.plaster); for (const x of [-10.9, 6.9]) k.air(1).pole(x, y + 0.1, SLAB + 0.6, UP, 0.06, 0.06, 6, '#a9a49a', S.metal);
  // the floor behind the terrace: white, a door and a window to every room, low walls between the rooms
  k.air(0.8).flat(x0, wall, x1, y - 0.1, DECK, '#8f8a80', S.concrete); k.air(0.6).sheet(x0, DECK, x1, TOP, y - 0.1, LEMON, S.plaster); k.air(0.9).sheet(x0, DECK, x1, UP, wall, WHITE, S.plaster, 0.7, 0.95); const m = 7, r = (x1 - x0) / m;
  for (let i = 0; i < m; i++) { const a = x0 + i * r; k.panes(a + 1.3, DECK + 0.08, a + 2.15, DECK + 2.2, wall + 0.04, 1, 2, FRAME, -1); k.panes(a + 2.3, DECK + 0.9, a + 3.5, DECK + 2.2, wall + 0.04, 2, 1, FRAME, -1); if (i) k.air(0.9).box(a - 0.05, wall, DECK, a + 0.05, y - 0.1, DECK + 1.35, '#6b4a42', S.plaster, 'd'); if (hash(i * 3 + 1) < 0.5) back(k, a + 4.2, wall, DECK + 1.5); }
}
/** Roof of ribbed sheet: rises from the eaves to a raised middle with a dark gap below its edge */
export function red(k) {
  const x0 = YARD.x0 - 0.1, x1 = YARD.x1 + 0.35, y0 = 0.9, y1 = YARD.wall + 0.75, z = UP + 0.02, a = -12.6, b = 7.6, c = 5.6, d = 17.6, h = UP + 1.05, t = h + 0.55, r = t + 0.5, ym = (c + d) / 2, q = (...P) => k.air(1).quad(...P, RED, S.metal);
  q([x0, y0, z], [x1, y0, z], [b, c, h], [a, c, h]); q([x1, y1, z], [x0, y1, z], [a, d, h], [b, d, h]); q([x0, y1, z], [x0, y0, z], [a, c, h], [a, d, h]); q([x1, y0, z], [x1, y1, z], [b, d, h], [b, c, h]);
  const e = 0.35; q([a - e, c - e, t], [b + e, c - e, t], [b + e, ym, r], [a - e, ym, r]); q([b + e, d + e, t], [a - e, d + e, t], [a - e, ym, r], [b + e, ym, r]); k.air(0.5); for (const y of [c, d]) k.sheet(a, h, b, t, y, '#17181a', S.dark); for (const x of [a, b]) { k.side(c, h, d, t, x, '#17181a', S.dark); k.air(1).quad([x + (x === a ? -e : e), c - e, t], [x + (x === a ? -e : e), d + e, t], [x + (x === a ? -e : e), ym, r], [x + (x === a ? -e : e), ym, r - 0.001], RED, S.metal); }
  for (const [u, s, v, w] of [[y0, z, c, h], [y1, z, d, h]]) for (let x = a + 0.7; x < b; x += 1.45) k.quad([x, u, s + 0.03], [x + 0.09, u, s + 0.03], [x + 0.09, v, w + 0.03], [x, v, w + 0.03], SEAM, S.metal); for (const [u, v] of [[c - e, ym], [d + e, ym]]) for (let x = a; x < b; x += 1.45) k.quad([x, u, t + 0.03], [x + 0.09, u, t + 0.03], [x + 0.09, v, r + 0.03], [x, v, r + 0.03], SEAM, S.metal);
  for (const y of [y0, y1]) k.air(1).box(x0, y - 0.06, UP - 0.16, x1, y + 0.06, UP + 0.03, '#d8d4ca', S.metal); rail(k, -13, 10.5, y1 - 0.35, UP + 0.08, '#b79f35'); k.air(0.6).sheet(x0, UP - 0.12, x1, UP - 0.1, y1 - 0.2, WHITE, S.plaster); k.flat(x0, YARD.wall, x1, y1, UP - 0.14, '#bdb8ac', S.plaster);
  k.air(1).box(-3.5, 8.5, r - 0.1, -1.7, 9.1, r + 0.45, '#9da09e', S.metal, 'd');
  k.quad([YARD.x1 + 0.1, 0.5, 15.45], [25.9, 0.5, 15.45], [25.9, 9.2, 16.15], [YARD.x1 + 0.1, 9.2, 16.15], TEAL, S.metal); k.quad([25.9, 17.9, 15.45], [YARD.x1 + 0.1, 17.9, 15.45], [YARD.x1 + 0.1, 9.2, 16.15], [25.9, 9.2, 16.15], TEAL, S.metal); k.quad([25.9, 0.5, 15.45], [25.9, 17.9, 15.45], [25.9, 9.2, 16.15], [25.9, 9.2, 16.149], TEAL, S.metal);
}
/** Upright wall along a line of points, plastered; and the same line as the rim of a flat roof */
function drum(k, P, z0, z1, deck, col) {
  k.air(0.95); for (let i = 0; i < P.length; i++) { const [a, b] = [P[i], P[(i + 1) % P.length]], lo = (p) => (typeof z0 === 'function' ? z0(p) : z0); k.quad([...a, lo(a)], [...b, lo(b)], [...b, z1], [...a, z1], col, S.plaster, [[0.8, 0], [0.8, 0], [1, 0], [1, 0]]); }
  const c = P.reduce((s, p) => [s[0] + p[0] / P.length, s[1] + p[1] / P.length], [0, 0]), g = P.map((p) => { const l = Math.hypot(p[0] - c[0], p[1] - c[1]), f = 1 - 0.36 / l; return [c[0] + (p[0] - c[0]) * f, c[1] + (p[1] - c[1]) * f]; });
  for (let i = 0; i < P.length; i++) { const j = (i + 1) % P.length; k.air(1).quad([...P[i], z1], [...P[j], z1], [...g[j], z1], [...g[i], z1], '#a8977c', S.plaster); k.air(0.7).quad([...g[i], deck], [...g[j], deck], [...g[j], z1], [...g[i], z1], '#8d8371', S.plaster); }
  const i0 = k.v; for (const p of g) k.vert([...p, deck], [0, 0, 1], BLACK, S.felt, 0.9, 0); for (let i = 1; i + 1 < g.length; i++) k.i.push(i0, i0 + i, i0 + i + 1);
}
const arc = (x, y, r, a0, a1, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
/** Between the avenues, behind: round towers, the pink arch with its balconies, green roofs, the parapet of the corner */
export function towers(k) {
  const H = Math.PI / 2, floor = (yN) => ([, y]) => (y > yN + 0.05 ? -1 : 14.6);
  drum(k, [[-25.4, 4], [-19.5, 4], [-19.5, 24], [-25.4, 24]], 14.6, UP + 0.05, UP - 1.1, LEMON); drum(k, [[-19.6, 22], ...arc(-22.6, 24.2, 3, 0, 2 * H, 12), [-25.6, 22]], -1, UP - 1.2, UP - 1.55, LEMON);
  drum(k, [[-42.4, 18.7], [-35, 18.7], ...arc(-37.6, 27, 2.6, 0, H, 6), ...arc(-39.4, 27, 3, H, 2 * H, 6)], floor(24.6), 17.7, 16.7, LEMON);
  { const Q = [[-42.45, 24.5], ...arc(-39.4, 27, 3.06, 2 * H, H, 6), ...arc(-37.6, 27, 2.66, H, 0, 6), [-34.94, 24.5]]; let u = 0; for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]]; k.air(0.75).quad([...a, -1], [...b, -1], [...b, 3.4], [...a, 3.4], '#77756f', S.concrete, [[0.7, 0], [0.7, 0], [0.9, 0], [0.9, 0]]); k.air(0.95).quad([...a, 3.4], [...b, 3.4], [...b, 4.2], [...a, 4.2], PINK, S.plaster); u++; } bush(k, -39.6, 22.4, 16.7, 0.7, 41, ['#3f5a3a', '#4b6641', '#35502f']); }
  { const x0 = -32.6, x1 = -28.4, y = 28.2, z = 16.4; for (const x of [x0, x1]) k.air(0.9).box(x - 0.35, y - 0.4, -1, x + 0.35, y, z - 1.4, PINK, S.plaster, 'du'); const n = 10, r = (x1 - x0) / 2 - 0.35, xc = (x0 + x1) / 2, P = (i) => [xc - Math.cos((i / n) * Math.PI) * r, z - 1.9 + Math.sin((i / n) * Math.PI) * 1.05]; for (let i = 0; i < n; i++) { const [a, b] = [P(i), P(i + 1)]; for (const e of [0, -0.4]) k.air(1).quad([a[0], y + e, a[1]], [b[0], y + e, b[1]], [b[0], y + e, z], [a[0], y + e, z], PINK, S.plaster); k.air(0.6).quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y - 0.4, b[1]], [a[0], y - 0.4, a[1]], PINK, S.plaster); }
    for (const x of [x0, x1]) for (const e of [0, -0.4]) k.air(1).sheet(x - 0.35, z - 1.95, x + 0.35, z, y + e, PINK, S.plaster); for (const s of [x0 - 0.35, x1 + 0.35]) k.side(y - 0.4, z - 1.95, y, z, s, PINK, S.plaster);
    k.quad([x0 - 0.5, y + 0.15, z + 0.02], [x1 + 0.5, y + 0.15, z + 0.02], [x1 + 0.5, 24.4, z + 0.5], [x0 - 0.5, 24.4, z + 0.5], '#a3a7a6', S.metal); for (const f of [7.9, 11.7]) { k.air(0.7).box(x0, 24.5, f - 0.25, x1, y - 0.1, f, '#a89a8c', S.concrete); rail(k, x0 + 0.35, x1 - 0.35, y - 0.2, f, '#6b3a2e'); k.air(0.5); k.panes(x0 + 0.5, f + 0.1, x1 - 0.5, f + 2.5, 24.7, 4, 2, '#8a6a58', -1); } }
  for (const [x0, y0, x1, y1] of [[-31.4, 1.2, -25.6, 9.6], [-30.4, 9.8, -25.6, 20.4]]) { const m = (x0 + x1) / 2, q = (...P) => k.air(1).quad(...P, GREEN, S.metal); q([x0, y1, 15.35], [x0, y0, 15.35], [m, y0, 16.2], [m, y1, 16.2]); q([x1, y0, 15.35], [x1, y1, 15.35], [m, y1, 16.2], [m, y0, 16.2]); for (const y of [y0, y1]) k.quad([x0, y, 15.35], [x1, y, 15.35], [m, y, 16.2], [m, y, 16.199], '#8d8371', S.plaster); }
  drum(k, [[-22.4, -6.7], [-22.4, 2.6], ...arc(-26, -0.4, 3, H, 2 * H, 5), [-29, -6.7]], 15.5, 17.1, 15.95, LEMON);
}
/** Behind the shops between the avenues: a rest of the painted front near the round tower, then bare plaster with small windows */
export function plain(k, x0, x1, y) {
  const m = -60; k.air(0.95).sheet(x0, -1, m, 15.05, y, CONC, S.concrete, 0.75, 0.95); k.sheet(m, -1, x1, 15.05, y, LEMON, S.plaster, 0.75, 0.95); k.box(x0, y - 0.1, 14.62, x1, y + 0.2, 15.05, '#8b8475', S.concrete, 'd');
  row(k, m + 0.4, -42.8, y, PINK, 11); for (let x = m + 0.6; x < -45; x += 5.6) { k.air(0.95).box(x, y, 8.9, x + 4.9, y + 0.05, 11.4, PINK, S.plaster); k.panes(x + 0.3, 9.1, x + 4.6, 10.6, y + 0.07, 5, 1, FRAME, -1); }
  for (let x = x0 + 1.3, i = 0; x < m - 2; x += 3.35, i++) { const h = hash(i * 3 + 41); if (h < 0.16) continue; k.panes(x, 11.2, x + (h < 0.6 ? 1.3 : 2), 12.9, y + 0.02, h < 0.6 ? 2 : 3, 1, FRAME, -1); if (h > 0.55) back(k, x + 2.5, y, 11.1 + h); if (h > 0.4) k.panes(x, 7.6, x + 1.4, 9, y + 0.02, 2, 1, FRAME, -1); }
  for (let x = x0 + 2, i = 0; x < x1 - 6; x += 6.2, i++) if (hash(i * 11 + 5) < 0.4) { k.panes(x + 0.6, 0.4, x + 3.8, 3.4, y + 0.02, 4, 2, '#5b5f61', -1); }
}
/** The long roof to the west: one sheet of black felt from end to end, a low wall round it, worn patches, vents, a length of duct and a young tree that has taken root by the round tower */
export function felt(k, x0, m, x1, ys, yn) {
  const z = 15.02, e = 15.42, WALL = '#8f8878'; k.air(0.95).flat(x0, 0.3, m, yn, z, BLACK, S.felt); k.flat(m, ys + 0.3, x1, yn, z, BLACK, S.felt);
  for (const [a, b, c, d, h = e] of [[x0, 0, m, 0.35], [x0, yn - 0.3, -42.4, yn], [x0, 0, x0 + 0.3, yn], [m - 0.3, ys, m, 0.35, 15.9], [m, ys, x1, ys + 0.3, 15.9], [-35.4, yn - 0.3, -28.4, yn]]) k.air(0.9).box(a, b, z - 0.2, c, d, h, WALL, S.concrete, 'd');
  for (let i = 0; i < 26; i++) { const a = hash(i * 7 + 3), b = hash(i * 13 + 5), x = x0 + 4 + a * (x1 - x0 - 28), w = 3 + 9 * hash(i * 5 + 1), y = 1.2 + b * (yn - 8), d = 1.2 + 4.5 * hash(i * 3 + 2); k.air(1).flat(x, y, x + w, Math.min(y + d, yn - 0.6), z + 0.012 + i * 0.0006, ['#4a4b4c', '#363738', '#525250', '#444648'][i % 4], S.felt); }
  for (const x of [-124.5, -101, -78.2, -61]) k.air(1).box(x, 0.6, z + 0.03, x + 0.14, yn - 0.6, z + 0.05, '#2f3031', S.felt);
  for (const [x, y, h] of [[-93, 17.5, 0.9], [-88.5, 20.4, 0.7], [-86.2, 15.8, 1], [-80.4, 19.8, 0.8], [-109, 16.4, 0.7], [-70.2, 11.2, 0.5], [-119.4, 8.8, 0.7], [-134, 18.6, 0.6], [-52.6, 8.4, 0.5]]) { k.air(0.95).box(x, y, z, x + 0.55, y + 0.55, z + h, '#a5a7a5', S.metal, 'd'); k.box(x - 0.12, y - 0.12, z + h, x + 0.67, y + 0.67, z + h + 0.1, '#8f9190', S.metal); }
  k.air(0.95).box(-104, 13.6, z + 0.15, -90.5, 14, z + 0.5, '#a9aba8', S.metal, 'd'); k.box(-90.9, 14, z + 0.15, -90.5, 18, z + 0.5, '#a9aba8', S.metal, 'd'); k.box(-104, 14, z + 0.15, -103.6, 16.2, z + 0.5, '#a9aba8', S.metal, 'd');
  bush(k, -46.2, 20.6, z, 1.7, 23, ['#7d7f45', '#8c8a4c', '#6b7440', '#94854a']);
}
/** Half ring of concrete with felt on its back over the wide stair before the south side */
export function arch(k) {
  const xc = -50.7, y0 = -10.4, y1 = -8, z = 1.8, R = 7.9, r = 5.9, n = 28, C = '#a39d90', P = (i, q) => { const t = (i / n) * Math.PI; return [xc - Math.cos(t) * q, z + Math.sin(t) * q]; };
  for (let i = 0; i < n; i++) { const [a, b, c, d] = [P(i, r), P(i + 1, r), P(i + 1, R), P(i, R)]; for (const y of [y0, y1]) k.air(0.95).quad([a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]], C, S.concrete); k.air(0.6).quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], '#8b8578', S.concrete); k.air(1).quad([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], '#474645', S.felt); }
  for (const s of [-1, 1]) k.air(0.8).box(xc + s * 6.9 - 1, y0, -2, xc + s * 6.9 + 1, y1, z, C, S.concrete, 'du'); for (let i = 0; i < 5; i++) k.air(0.95).box(xc - 5.9, y0 - 1.6 + i * 0.4, -1.5, xc + 5.9, -6.8, 0.42 + 0.17 * i, '#a7a196', S.concrete, 'd');
}
