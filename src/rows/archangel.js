// The church of the Holy Archangels between the fifth and the sixth microdistrict: a hall of squared tuff with blind arches on slim double columns and a small porch,
// the long house of rubble stone round two sides of its yard with the shop of the parish towards the avenue.
// After five photographs on the pages of the parish and of a church portal (looked at only; none is kept here): the place of the camera on a roof to the south was worked out, and places
// and heights were read from there. Assumed: the north side of the church, the walls of the long house that no photograph shows. The reliefs are simplified and have no faces.
import { ball } from './funbits.js';
import { S } from './kit.js';
import { letters, opener, round } from './parts.js';
import { ANGEL } from './sheet.js';
import { ashlar, drawn, masonry, rubble } from './stones.js';

export const ZERO = 79; // heights below are written in metres above the sea of the map
const TUFF = drawn('squared tuff', 66, ashlar, { W: 15, H: 15.4, joint: '#8b8570', line: 'rgba(74,68,52,.34)', tone: ['#a59d86', '#a19a87', '#aaa086', '#9c998a', '#a3967c', '#ada48d', '#97968a', '#a89474', '#a09e90', '#9f8a6a', '#918f82', '#b2a993'] });
export const YARD = drawn('yard stone', 80, rubble, { W: 9, H: 6, a: 0.42, b: 0.31, gap: 0.013, seed: 911, joint: '#a19c8c', line: 'rgba(70,66,54,.4)', tone: ['#a29c89', '#97907e', '#a9a18b', '#91917f', '#9c937e', '#ab9d80', '#8e8b7f', '#8a8f82', '#a29477', '#97968b'] });
const LACE = drawn('carved stone', 96, () => (c, w, h) => {
  c.fillStyle = '#a3a290'; c.fillRect(-2, -2, w + 4, h + 4); const n = 9, s = w / n, line = (P, col, t) => { c.beginPath(); P.forEach((p) => c.lineTo(...p)); c.strokeStyle = col; c.lineWidth = t; c.stroke(); };
  for (let j = -1; j * s < h + s; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) * s, y = (j + 0.5) * s; c.fillStyle = '#7f7f6e'; c.beginPath(); c.arc(x, y, s * 0.2, 0, 7); c.fill(); for (const [col, t, o] of [['#77776a', 2.6, 0.9], ['#c2c1ae', 1.8, 0]]) line([[x - s / 2, y + o], [x, y - s / 2 + o], [x + s / 2, y + o], [x, y + s / 2 + o], [x - s / 2, y + o]], col, t); }
}, { W: 1.36, H: 3.3 });
const PALE = '#b4b4a5', CARVED = '#b9b6a3', BASE = '#8f918c', RED = '#ab7561', EDGE = '#8f5d4c', IRON = '#1b1c1f', DARK = '#1e2022';
export const BRICK = ['#98705f', '#8b6455', '#a27a69', '#845e50'], CLAY = '#b57f6b', WOOD = '#6d4331';

/** Moulding of two slim columns that go over into a round arch between a and b, from z0 up to the spring at zs */
function arch(k, a, b, z0, zs, { r = 0.085, gap = 0.1, cap = true, y = -0.03, col = PALE } = {}) {
  for (const s of [-gap, gap]) k.tube([[a + s, y, z0], ...k.arc(a + s, b - s, zs, 14).map(([x, z]) => [x, y, z]), [b - s, y, z0]], r, 6, col, S.plain);
  if (cap) for (const x of [a, b]) { k.box(x - 0.27, y - 0.17, zs - 0.1, x + 0.27, 0, zs + 0.08, CARVED, S.plain, 'l'); k.box(x - 0.24, y - 0.13, z0, x + 0.24, 0, z0 + 0.2, CARVED, S.plain, 'l'); }
}
/** Opening with its inside, d deep, closed by a leaf */
export function recess(k, a, z0, b, z1, d, col, leaf, m = S.wood) { k.deep(1); k.quad([a, 0, z0], [a, d, z0], [a, d, z1], [a, 0, z1], col, S.plain); k.quad([b, d, z0], [b, 0, z0], [b, 0, z1], [b, d, z1], col, S.plain); k.quad([a, d, z1], [b, d, z1], [b, 0, z1], [a, 0, z1], col, S.plain); k.sheet(a, z0, b, z1, d, leaf, m); return k.deep(); }
/** Narrow window in a plain frame of pale stone */
function slit(k, x, z, w, h, f = 0.29) { k.plate([[x - w / 2 - f, z - f], [x + w / 2 + f, z - f], [x + w / 2 + f, z + h + f], [x - w / 2 - f, z + h + f]], 0, 0.07, '#c3c2b4', S.plain); k.poly([[x - w / 2, z], [x + w / 2, z], ...k.arc(x - w / 2, x + w / 2, z + h - w / 2, 8).reverse()], -0.08, DARK, S.plain); }
/** Pale band under the slopes of a gable W wide, from the eaves at e to the ridge at r */
function rake(k, W, e, r, over, d, t) { const s = (r - e) / (W / 2), low = e - over * s; k.plate([[-over, low - t], [W / 2, r - t], [W / 2, r], [-over, low]], 0, d, PALE, S.plain); k.plate([[W / 2, r - t], [W + over, low - t], [W + over, low], [W / 2, r]], 0, d, PALE, S.plain); }
/** Vine that grows out of two scrolls, x0 its middle, turned over for the other side */
function vine(k, x0, z, s) {
  const y = -0.05, t = (P, r = 0.055) => k.tube(P.map(([a, b]) => [x0 + s * a, y, z + b]), r, 5, CARVED, S.plain), curl = (a, b, r, from, turn, r1 = 0.05) => t(Array.from({ length: 9 }, (_, i) => { const q = from + (turn * i) / 8, l = r * (1 - (i / 8) * 0.72); return [a + Math.cos(q) * l, b + Math.sin(q) * l]; }), r1);
  k.plate([[x0 - 0.5, z + 0.02], [x0 + 0.5, z + 0.02], [x0 + 0.42, z + 0.5], [x0 + 0.5, z + 2.1], [x0 + 0.3, z + 2.85], [x0 - 0.3, z + 2.85], [x0 - 0.5, z + 2.1], [x0 - 0.42, z + 0.5]], 0, 0.03, '#a5a290', S.plain);
  t([[0.05, 0.3], [-0.02, 0.8], [0.1, 1.3], [-0.05, 1.8], [0.06, 2.3], [0, 2.7]], 0.075); curl(-0.28, 0.24, 0.24, 1.1, 5.2); curl(0.3, 0.24, 0.24, 2, -5.2);
  for (const [a, b, q, w] of [[0.26, 1.05, 3.6, -4.8], [-0.27, 1.25, -0.5, 4.8], [0.28, 1.68, 3.6, -4.8], [-0.26, 1.95, -0.5, 4.8], [0.24, 2.3, 3.6, -4.8], [-0.2, 2.55, -0.5, 4.8]]) { curl(a, b, 0.21, q, w, 0.042); ball(k, x0 + s * a, y - 0.03, z + b, 0.085, 0.07, 0.085, CARVED, S.plain, 0, 6, 4); }
}
/** Relief in the gable: a seated figure before a throne between two kneeling angels, without faces */
function relief(k, x, z) {
  const P = (Q, y, col = CARVED, d = 0.06) => k.plate(Q.map(([a, b]) => [x + a, z + b]), y, d, col, S.plain), disc = (a, b, r, y, col = CARVED) => P(Array.from({ length: 14 }, (_, i) => [a + Math.cos(i * 0.4488) * r, b + Math.sin(i * 0.4488) * r]), y, col);
  P([[-0.62, 0], [0.62, 0], [0.62, 0.95], [-0.62, 0.95]], 0, '#a7a593'); disc(0, 1.72, 0.3, 0, '#a7a593'); P([[-0.5, 0], [0.5, 0], [0.42, 0.5], [0.36, 0.95], [0.4, 1.2], [0.24, 1.45], [-0.24, 1.45], [-0.4, 1.2], [-0.36, 0.95], [-0.42, 0.5]], -0.06); disc(0, 1.66, 0.17, -0.06); P([[-0.34, 0.72], [0.34, 0.72], [0.28, 0.86], [-0.28, 0.86]], -0.12, '#a7a593', 0.04); for (const a of [-0.26, -0.09, 0.09, 0.26]) k.box(x + a - 0.018, -0.15, z + 0.04, x + a + 0.018, -0.11, z + 0.66, '#9c9a88', S.plain, 'l');
  for (const s of [-1, 1]) { const Q = (L) => (s > 0 ? L : L.map(([a, b]) => [-a, b]).reverse()); P(Q([[0.78, 0.02], [1.42, 0.02], [1.24, 0.34], [1.2, 0.62], [1, 0.74], [0.86, 0.6]]), 0); disc(s * 1.02, 0.86, 0.13, 0); disc(s * 1.02, 0.86, 0.2, 0.03, '#a7a593'); for (const [a, b, h] of [[1.2, 1.95, 0.62], [1.2, 1.86, 0.44], [1.24, 1.7, 0.28]]) P(Q([[a, h - 0.12], [b, h - 0.3], [b + 0.05, h - 0.18], [a, h + 0.1]]), 0, '#afad9a', 0.05 + (0.62 - h) * 0.12); }
}

const [L, W, G, E, R] = [15, 8.7, 79.15, 89.5, 93.8], PORCH = [3.8, 1.2, 7.5, 83.1, 85.3]; // length, width, floor, eaves, ridge; how far the porch stands out, from y to y, its eaves and ridge
export const archangelTop = (u, v) => (u < 0 ? PORCH[4] - Math.abs(v - W / 2) * 0.7 : R + 0.1 - Math.abs(v - W / 2) * 0.99) - ZERO;
export function archangel(ground) {
  const k = opener(ANGEL, ZERO)(ground), low = 77.8, base = 78.5, o = [...k.o], tall = (w, e, r) => ({ base, top: (x) => e + (r - e) * (1 - Math.abs(x - w / 2) / (w / 2)), knots: [w / 2] }), plinth = (n, cuts = []) => { let a = -0.12; for (const [p, q] of [...cuts, [n + 0.12, 0]]) { k.box(a, -0.13, low, p, 0, G + 0.34, BASE, S.concrete, 'ld'); a = q; } };
  const cornice = () => { k.box(-0.05, -0.12, E - 0.78, L + 0.05, 0, E - 0.56, PALE, S.plain, 'l'); k.box(-0.05, -0.22, E - 0.56, L + 0.05, 0, E - 0.38, '#a7a798', S.plain, 'l'); };
  // south: three blind arches, the middle one higher, narrow windows in two of them, doors under the first and the third
  k.wall([0, 0], [L, 0]); const doors = [[3.48, G, 4.5, G + 2.15], [12.25, G, 13.1, G + 2.05]]; masonry(k, TUFF, 0, low, L, E, 0, { base, cuts: doors }); plinth(L, doors.map((d) => [d[0], d[2]])); cornice();
  for (const [a, z, b, t] of doors) { recess(k, a, z, b, t, 0.3, '#8b8676', '#17181a', S.metal); k.box(a - 0.2, -0.6, low, b + 0.2, 0, z + 0.02, '#a5a498', S.concrete, 'ld'); k.poly([[a, t], [b, t], ...k.arc(a, b, t, 10).reverse().slice(1, -1)], -0.02, '#bcb9a6', S.plain); arch(k, a - 0.08, b + 0.08, t - 0.1, t, { r: 0.06, gap: 0.05, cap: false }); }
  for (const [a, b, s] of [[1.35, 5.85, 6.6], [6.55, 10.7, 7.15], [11.45, 14, 6.65]]) arch(k, a, b, G + 0.34, G + s); slit(k, 3.6, G + 5.55, 0.26, 1.35); slit(k, 8.62, G + 5.6, 0.26, 1.35);
  // north, assumed: the same arches without doors
  k.wall([L, W], [0, W]); masonry(k, TUFF, 0, low, L, E, 0, { base, from: 6 }); plinth(L); cornice(); for (const [a, b, s] of [[1, 3.55, 6.65], [4.3, 8.45, 7.15], [9.15, 13.65, 6.6]]) arch(k, a, b, G + 0.34, G + s); slit(k, 6.38, G + 5.6, 0.26, 1.35); slit(k, 11.4, G + 5.55, 0.26, 1.35);
  // east: three high arches, the middle one highest, round holes for air
  k.wall([L, 0], [L, W]); masonry(k, TUFF, 0, low, W, E, 0, { ...tall(W, E, R), from: 3.4 }); plinth(W); rake(k, W, E, R, 0.24, 0.24, 0.52); for (const [a, b, s] of [[0.75, 2.7, 7.9], [3.15, 5.55, 9.6], [6, 7.95, 7.9]]) arch(k, a, b, G + 0.34, G + s, { r: 0.075, gap: 0.09 }); slit(k, W / 2, G + 5.4, 0.28, 2.2, 0.36); for (const [x, z] of [[1.72, 7.4], [6.98, 7.4], [W / 2, 12.7]]) round(k, x, G + z, 0.2, 0, 0.07, { g: '#4c4b44', rim: PALE });
  // west: one wide arch over the window in its carved frame, vines on both sides, the relief above
  k.wall([0, W], [0, 0]); masonry(k, TUFF, 0, low, W, E, 0, { ...tall(W, E, R), from: 8 }); plinth(W); rake(k, W, E, R, 0.24, 0.24, 0.52); arch(k, W / 2 - 3.35, W / 2 + 3.35, G + 0.34, G + 7.5, { r: 0.1, gap: 0.12 });
  { const c = W / 2, w = 0.68, z = G + 6.25, s = G + 8.85, T = (x) => s + Math.sqrt(Math.max(w * w - (x - c) ** 2, 0)); k.box(c - w - 0.16, -0.1, z - 0.14, c + w + 0.16, 0, z, PALE, S.plain, 'l'); masonry(k, LACE, c - w, z, c + w, s, -0.05, { top: T, knots: [-0.9, -0.7, -0.4, 0, 0.4, 0.7, 0.9].map((q) => c + q * w) }); arch(k, c - w - 0.04, c + w + 0.04, z, s, { r: 0.075, gap: 0.075, cap: false });
    arch(k, c - 0.19, c + 0.19, z + 0.72, s - 0.16, { r: 0.04, gap: 0.03, cap: false, y: -0.06, col: '#c6c5b4' }); k.poly([[c - 0.15, z + 0.75], [c + 0.15, z + 0.75], ...k.arc(c - 0.15, c + 0.15, s - 0.16, 8).reverse()], -0.075, DARK, S.plain); vine(k, c - 1.95, G + 5.75, 1); vine(k, c + 1.95, G + 5.75, -1); relief(k, c, G + 11.2); }
  // roof of red sheets shaped like tiles, iron cross over the east end
  k.at0(o, 0, W / 2, -Math.PI / 2); k.gable(0, 0, L, W / 2, E + 0.02, R + 0.06, 0.34, [RED, RED], S.tile, EDGE); k.box(-0.12, -0.34, R + 0.02, 0.12, L + 0.34, R + 0.12, EDGE, S.metal, 'd'); k.cross(0, L - 0.1, R + 0.1, 1.45, '#26241f');
  // porch: iron door with two leaves under a round arch, a cross in a ring above, red roof
  const [D, y0, y1, e, r] = PORCH, w = y1 - y0; k.o = [...o]; k.wall([-D, y1], [-D, y0]); { const c = w / 2, a = c - 0.8, b = c + 0.8, s = G + 2.65; masonry(k, TUFF, 0, low, w, e, 0, { ...tall(w, e, r), from: 1.2 }); rake(k, w, e, r, 0.2, 0.2, 0.36); k.box(-0.1, -0.12, low, a - 0.24, 0, G + 0.3, BASE, S.concrete, 'ld'); k.box(b + 0.24, -0.12, low, w + 0.1, 0, G + 0.3, BASE, S.concrete, 'ld');
    k.box(a - 0.5, -1.1, low, b + 0.5, 0, G + 0.03, '#a9a89c', S.concrete, 'ld'); arch(k, a - 0.14, b + 0.14, G, s, { r: 0.1, gap: 0.11, cap: false }); k.poly([[a, G], [b, G], ...k.arc(a, b, s, 14).reverse()], -0.02, IRON, S.metal); for (let i = 1; i < 12; i++) { const x = a + (i * 1.6) / 12, t = s + Math.sqrt(0.64 - (x - c) ** 2); k.box(x - (i === 6 ? 0.03 : 0.012), -0.06, G + 0.05, x + (i === 6 ? 0.03 : 0.012), -0.02, t, i === 6 ? '#2f3135' : '#3a3c41', S.metal, 'l'); } for (const h of [0.9, 1.8, 2.65]) k.box(a, -0.065, G + h, b, -0.02, G + h + 0.05, '#34363a', S.metal, 'l');
    const z = G + 4.72; round(k, c, z, 0.4, 0, 0.05, { g: '#8b8b7c', rim: CARVED }); for (let i = 0; i < 4; i++) { const q = (i * Math.PI) / 2, p = (n, l) => [c + Math.cos(q + n) * l, z + Math.sin(q + n) * l]; k.plate([p(0, 0.03), p(-0.5, 0.34), p(0, 0.32), p(0.5, 0.34)], -0.05, 0.03, '#c4c1ae', S.plain); } }
  k.o = [...o]; k.wall([-D, y0], [0, y0]); masonry(k, TUFF, 0, low, D, e, 0, { base, from: 10 }); k.box(0, -0.12, low, D, 0, G + 0.3, BASE, S.concrete, 'ld'); k.box(0, -0.12, e - 0.5, D, 0, e - 0.27, PALE, S.plain, 'l'); k.plate([[1.5, G + 1.95], [2.55, G + 1.95], [2.55, G + 2.5], [1.5, G + 2.5]], 0, 0.04, '#c0beae', S.plain);
  k.o = [...o]; k.wall([0, y1], [-D, y1]); masonry(k, TUFF, 0, low, D, e, 0, { base, from: 4 }); k.box(0, -0.12, low, D, 0, G + 0.3, BASE, S.concrete, 'ld'); k.box(0, -0.12, e - 0.5, D, 0, e - 0.27, PALE, S.plain, 'l');
  k.at0(o, 0, W / 2, -Math.PI / 2); k.gable(0, -D, -0.36, w / 2, e + 0.02, r + 0.05, 0.3, [RED, RED], S.tile, EDGE); return { k };
}

/** Round head and jambs of brick round an opening w wide, x its middle, from z0 up to the spring at zs; flat: height of the arch in shares of a half circle; sill: bricks below */
export function bricks(k, x, z0, zs, w, { b = 0.2, y = 0, d = 0.05, flat = 1, sill = true, n = 0 } = {}) {
  const h = w / 2, N = n || Math.max(7, Math.round((Math.PI * (h + b)) / 0.13)), at = (i, r) => { const t = Math.PI * (1 - i / N); return [x + Math.cos(t) * r, zs + Math.sin(t) * (r - h + h * flat)]; }; let c = Math.round(x * 7 + z0); const col = () => BRICK[(c = (c * 5 + 3) % 97) % 4], g = 0.012, put = (Q) => k.plate(Q, y, d, col(), S.plain);
  k.poly([...Array.from({ length: N + 1 }, (_, i) => at(N - i, h + b)), ...Array.from({ length: N + 1 }, (_, i) => at(i, h - 0.005))], y - 0.02, '#a9a292', S.plain); for (const s of [-1, 1]) k.sheet(Math.min(x + s * h, x + s * (h + b)), z0, Math.max(x + s * h, x + s * (h + b)), zs, y - 0.02, '#a9a292', S.plain);
  for (let i = 0; i < N; i++) { const e = 0.07; put([at(i + 1 - e, h), at(i + 1 - e, h + b), at(i + e, h + b), at(i + e, h)]); } const m = Math.max(1, Math.round((zs - z0) / 0.14)), t = (zs - z0) / m; for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const p = x + s * h, q = x + s * (h + b * (i % 2 ? 1 : 0.72)); put([[Math.min(p, q), z0 + i * t + g], [Math.max(p, q), z0 + i * t + g], [Math.max(p, q), z0 + (i + 1) * t - g], [Math.min(p, q), z0 + (i + 1) * t - g]]); }
  if (sill) { const a = x - h - b, q = Math.round((w + 2 * b) / 0.13), u = (w + 2 * b) / q; k.sheet(a, z0 - 0.17, x + h + b, z0, y - 0.02, '#a9a292', S.plain); for (let i = 0; i < q; i++) put([[a + i * u + g, z0 - 0.17], [a + (i + 1) * u - g, z0 - 0.17], [a + (i + 1) * u - g, z0 - 0.01], [a + i * u + g, z0 - 0.01]]); }
}
/** Shape of that opening, filled with one colour */
export const pane = (k, x, z0, zs, w, y, col, m, flat = 1) => k.poly([[x - w / 2, z0], [x + w / 2, z0], ...Array.from({ length: 13 }, (_, i) => { const t = (Math.PI * i) / 12; return [x + (Math.cos(t) * w) / 2, zs + (Math.sin(t) * w * flat) / 2]; })], y, col, m);
const barred = (k, x, z0, zs, w, o) => { pane(k, x, z0, zs, w, -0.012, '#2c2724', S.plain); for (let i = 1; i < 4; i++) { const q = x - w / 2 + (i * w) / 4; k.box(q - 0.012, -0.045, z0, q + 0.012, -0.012, zs + w * (i === 2 ? 0.48 : 0.4), '#3b2f2a', S.metal, 'l'); } for (const h of [0.35, 0.75]) k.box(x - w / 2, -0.05, z0 + (zs - z0) * h, x + w / 2, -0.012, z0 + (zs - z0) * h + 0.03, '#3b2f2a', S.metal, 'l'); bricks(k, x, z0, zs, w, o); };
/** Door of upright boards in a brown frame */
export const boards = (k, x, z, w = 0.95, h = 2.1) => { k.box(x - w / 2 - 0.09, -0.06, z, x + w / 2 + 0.09, 0, z + h + 0.09, '#5b3527', S.wood, 'l'); k.sheet(x - w / 2, z, x + w / 2, z + h, -0.066, WOOD, S.wood); k.box(x + w / 2 - 0.13, -0.11, z + 1, x + w / 2 - 0.09, -0.066, z + 1.14, '#b9b5a8', S.metal, 'l'); };

const O = [150, 270], q = (x, y) => [x - O[0], y - O[1]], [e, r] = [82.8, 84.85], ROOF = '#83695f', SHOP = '#a5766a', FASCIA = '#6f4640';
/** Outline of the long house: outside from the south end round to the avenue, inside the same way, and its ridge */
const OUT = [[146.1, 268.3], [152.8, 281.6], [156.4, 285.1], [165, 288.6], [182.2, 286.8]].map((p) => q(...p)), INN = [[152.3, 265.2], [159, 278.4], [167.6, 281.9], [181.7, 280.7]].map((p) => q(...p)), TOP = [[149.2, 266.75], [155.9, 280], [159.6, 281.85], [166.3, 285.25], [181.95, 283.75]].map((p) => q(...p));
const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), unit = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
/** Line moved to its left by d, its ends pushed on by e */
function beside(P, d, e = 0) { const n = P.slice(1).map((p, i) => { const [x, y] = unit([p[0] - P[i][0], p[1] - P[i][1]]); return [-y, x]; }); return P.map((p, i) => { const a = n[i - 1] ?? n[i], b = n[i] ?? n[i - 1], c = 1 + a[0] * b[0] + a[1] * b[1], s = i ? (i === P.length - 1 ? e : 0) : -e; return [p[0] + ((a[0] + b[0]) * d) / c + b[1] * s, p[1] + ((a[1] + b[1]) * d) / c - b[0] * s]; }); }
export const parishTop = () => r - ZERO + 0.08;
export function parish(ground) {
  const k = opener(ANGEL, ZERO)(ground), low = 78, o = [...k.o], put = (A, B) => { k.o = [...o]; const n = k.wall(A, B), g = (u) => { const t = u / n; return k.ground(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t); }; return [n, g]; }, wall = (A, B, from = 0, x = {}) => { const [n, g] = put(A, B); masonry(k, YARD, 0, low, n, e, 0, { from, base: 78.4, ...x }); return [n, g]; }, pipe = (x, g) => k.tube([[x, -0.09, g - 0.1], [x, -0.09, e - 0.1], [x, -0.42, e - 0.02]], 0.05, 6, '#5a2f2b', S.metal);
  // west street: five narrow windows and one more beyond the bend
  { const [n, g] = wall(OUT[1], OUT[0], 0), z = 81; for (let i = 0; i < 5; i++) barred(k, 2.2 + i * 2.61, z, z + 0.95, 0.56); pipe(0.12, g(0)); pipe(n - 0.12, g(n)); k.sheet(0, g(n) - 0.6, n, g(n) + 0.12, -0.02, '#8f8d84', S.concrete); }
  { const [n] = wall(OUT[2], OUT[1], 3); barred(k, n - 1.7, 81.1, 82, 0.56); } { const [n] = wall(OUT[3], OUT[2], 5); for (const x of [1.8, 4.6, 7.4]) barred(k, x, 81.2, 82.05, 0.56); pipe(n - 0.12, 79.8); }
  // south gable: hatch to the loft, a barred window, the gas pipe in red
  { const [n, g] = put(OUT[0], INN[0]), T = (x) => e + (r - e) * (1 - Math.abs(x - n / 2) / (n / 2)), z = g(3) + 3.55; masonry(k, YARD, 0, low, n, e, 0, { base: 78.4, from: 2, top: T, knots: [n / 2], cuts: [[3.45, z, 4.3, z + 1.15]] }); recess(k, 3.45, z, 4.3, z + 1.15, 0.18, '#8f553c', '#a9653a'); k.box(3.38, -0.03, z, 3.45, 0, z + 1.15, '#8a4a35', S.wood, 'l'); k.box(4.3, -0.03, z, 4.37, 0, z + 1.15, '#8a4a35', S.wood, 'l'); barred(k, 3.9, g(4) + 1.95, g(4) + 2.65, 0.5);
    k.tube([[1, -0.12, g(1) + 0.15], [0.9, -0.12, g(1) + 0.35], [0.9, -0.12, g(1) + 3.12], [n + 0.1, -0.12, g(1) + 3.2]], 0.055, 6, '#a34a38', S.metal); k.tube([[1.75, -0.05, g(1) + 2.7], [1.75, -0.05, z + 0.05], [0.3, -0.05, z + 0.05]], 0.018, 4, '#33302e', S.metal); k.box(1.9, -0.45, g(2) + 2.15, 2.75, 0, g(2) + 2.5, '#cfc49a', S.metal, 'l'); }
  // yard side: brown doors, windows and a board under the eaves, a bench
  { const [n, g] = wall(INN[0], INN[1], 1); for (const x of [2.1, 4.9, 8.4, 12.6]) boards(k, x, g(x) + 0.05); for (const x of [6.7, 10.7]) { k.box(x - 0.42, -0.05, g(x) + 1, x + 0.42, 0, g(x) + 2.05, '#6b3d2c', S.wood, 'l'); k.sheet(x - 0.34, g(x) + 1.08, x + 0.34, g(x) + 1.97, -0.055, x < 8 ? '#cfcabb' : '#23272a', x < 8 ? S.plain : S.gloss); } { const x = 10.7, z = g(x); k.box(x - 0.9, -0.55, z + 0.4, x + 0.9, -0.12, z + 0.47, '#75503a', S.wood); for (const s of [-0.75, 0.7]) k.box(x + s, -0.5, z - 0.2, x + s + 0.06, -0.16, z + 0.4, '#3c3a38', S.metal, 'ud'); } k.sheet(0, g(0) - 0.5, n, g(n / 2) + 0.12, -0.02, '#8f8d84', S.concrete); }
  { const [, g] = wall(INN[1], INN[2], 6); boards(k, 6.2, g(6) + 0.05); barred(k, 2.4, 80.8, 81.7, 0.56); } { const [n, g] = wall(INN[2], INN[3], 2); for (const x of [1.8, 7, 12.2]) barred(k, x, 80.9, 81.8, 0.56); boards(k, 4.4, g(4) + 0.05); pipe(n - 0.12, g(n)); }
  // east end
  { const [n, g] = put(INN[3], OUT[4]); masonry(k, YARD, 0, low, n, e, 0, { base: 78.4, from: 4, top: (x) => e + (r - e) * (1 - Math.abs(x - n / 2) / (n / 2)), knots: [n / 2] }); barred(k, n / 2, g(3) + 1.5, g(3) + 2.3, 0.6); }
  // the avenue: the shop of the parish with a wide low arch and a smaller one, a white door between them, its name on the eaves
  { const [n, g] = wall(OUT[4], OUT[3], 3), z = g(6), f = z + 0.15, glass = (x, w, zs, flat, bars) => { pane(k, x, z + 0.95, zs, w, -0.015, '#20282e', S.gloss, flat); for (const s of bars) { const u = x + s * w, t = zs + Math.sqrt(1 - (2 * s) ** 2) * (w / 2) * flat; k.box(u - 0.045, -0.07, z + 0.95, u + 0.045, -0.015, t, '#2a2624', S.metal, 'l'); } bricks(k, x, z + 0.95, zs, w, { b: 0.24, flat }); };
    glass(2.8, 1.8, z + 1.75, 0.86, [0]); glass(11.5, 3.6, z + 1.2, 0.86, [-0.2, 0.2]); { const x = 6.85; bricks(k, x, f, f + 1.8, 1.12, { sill: false }); pane(k, x, f, f + 1.8, 1.12, -0.02, '#e6e5df', S.metal); k.box(x - 0.012, -0.05, f, x + 0.012, -0.02, f + 2.3, '#b9b8b2', S.metal, 'l'); for (const s of [-0.28, 0.28]) { k.sheet(x + s - 0.13, f + 0.75, x + s + 0.13, f + 1.85, -0.026, '#2a3036', S.gloss); k.tube([[x + s, -0.04, f + 0.78], [x + s, -0.04, f + 1.82]], 0.012, 4, '#d9d8d2', S.metal); for (const h of [1, 1.3, 1.6]) k.tube(Array.from({ length: 9 }, (_, i) => [x + s + Math.cos(i * 0.785) * 0.1, -0.04, f + h + Math.sin(i * 0.785) * 0.12]), 0.009, 4, '#d9d8d2', S.metal); } k.box(x - 0.9, -1, low, x + 0.9, 0, f, '#a19f96', S.concrete, 'ld'); }
    k.cooler(4.75, z + 1.55); pipe(14.9, g(15)); k.tube([[5.35, -0.1, e - 0.75], [5.35, -0.5, e - 0.15], [5.35, -0.55, e + 0.2]], 0.03, 5, '#33302e', S.metal);
    for (const x of [3.3, 5, 6.7]) k.box(x - 0.02, -0.6, e, x + 0.02, -0.5, e + 0.5, '#33302e', S.metal); letters(k, 'საეკლესიო მაღაზია', 3.1, e + 0.14, 7.1, e + 0.66, -0.56, '#efeeea', { thick: 0.12 }); round(k, 7.62, e + 0.42, 0.42, -0.5, 0.14, { g: '#7d2f3c', rim: '#dcd9d2', draw: (p) => { p.rect(0, 0, 1, 1, '#7d2f3c'); for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, v = (a, l) => [0.5 + Math.cos(t + a) * l, 0.5 + Math.sin(t + a) * l]; p.poly([v(0, 0.04), v(-0.42, 0.5), v(0, 0.44), v(0.42, 0.5)], '#efeeea'); } } }); }
  // roof in two tones, brown over the arm along the street and lighter over the rest, with a red-brown board below its edge
  k.o = [...o]; const a = beside(OUT, 0.45, 0.35), b = beside(INN, -0.45, 0.35), t = beside(TOP, 0, 0.35), z0 = e - 0.45 * 0.56 + 0.06, z1 = r + 0.06, len = (p, s) => Math.hypot(p[0] - s[0], p[1] - s[1]);
  const side = (P, Q, A, B, col) => { const l = len(P, Q), h = Math.hypot(len(P, A), z1 - z0); k.quad([...P, z0], [...Q, z0], [...B, z1], [...A, z1], col, S.tile, [[0, 0], [l, 0], [l, h], [0, h]]); k.quad([...Q, z0 - 0.03], [...P, z0 - 0.03], [...mid(P, A, 0.2), e + 0.05], [...mid(Q, B, 0.2), e + 0.05], '#5c4238', S.wood); k.quad([...P, z0 - 0.2], [...Q, z0 - 0.2], [...Q, z0 + 0.02], [...P, z0 + 0.02], FASCIA, S.metal); };
  a.slice(1).forEach((p, i) => side(p, a[i], t[i + 1], t[i], i ? SHOP : ROOF)); [[0, 1, 0, 1, ROOF], [1, 2, 1, 3, SHOP], [2, 3, 3, 4, SHOP]].forEach(([i, j, m, n, c]) => side(b[i], b[j], t[m], t[n], c));
  for (const [P, Q, T] of [[a[0], b[0], t[0]], [b[3], a[4], t[4]]]) for (const [A, B] of [[P, T], [T, Q]]) { const zA = A === T ? z1 : z0, zB = B === T ? z1 : z0; k.quad([...A, zA - 0.2], [...B, zB - 0.2], [...B, zB + 0.01], [...A, zA + 0.01], FASCIA, S.metal); }
  for (let i = 0; i + 1 < t.length; i++) k.tube([[...t[i], z1], [...t[i + 1], z1]], 0.07, 5, i ? '#9a6c60' : '#786056', S.metal); return { k };
}
export { O as SPOT, mid };
