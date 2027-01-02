// The bridge building from the south, west of the painted front: the gallery over Khizanishvili street and, between the avenues, the yard from which a wide stair leads
// through a great arch faced with stone to the landing under a terrace. After an aerial photograph of 1987 and a photograph of 2018, looked at only; heights and places were worked out from
// the first. What lies in the dark under the terrace, and how the planted corner by the tower looks today, is assumed. Axes as in form.js.
import { hash } from '../util.js';
import { S, bush } from './form.js';

const PALE = '#c9bda6', STONE = ['#d3c7ae', '#dacfb9', '#cabda2', '#e0d6c2'], SOIL = '#7a6e58', BRICK = '#b59a72', CONC = '#97907f', DIM = '#6f6a5f', RUST = '#8a4b2c', RED = '#a88371', FRAME = '#dedcd4', DARK = '#2b2c2c', STEP = '#a9a292';
/** Height of the yard at the foot of the stair, the landing, the underside of the terrace, its floor and the edge of its parapet */
export const YARD = { z: 6.75, landing: 8.6, soffit: 10.9, deck: 11.25, edge: 12.55 };
/** The terrace: from, to, its front; the stair; the place behind it where the upper floor is open too; the tower at the end */
export const PLACE = { x0: -72, x1: -42, front: -7.6, open: -62, stair: [-55.7, -44.3], foot: -12.9, loggia: -53.1, tower: -29 };
/** Retaining wall and raised floor west of Khizanishvili street */
export const BAY = { x: -121.6, z: 5.5 };

/** Flight of steps towards the back; cheeks: walls on both sides */
function flight(k, a, b, y0, y1, z0, z1, cheek) {
  const n = Math.round((z1 - z0) / 0.15); k.air(0.95); for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n, z = z0 + ((z1 - z0) * (i + 1)) / n; k.quad([a, y, z - (z1 - z0) / n - 0.02], [b, y, z - (z1 - z0) / n - 0.02], [b, y, z], [a, y, z], '#8f897b', S.concrete); k.flat(a, y, b, y1 - (i < n - 1 ? ((y1 - y0) * (n - 1 - i)) / n : 0) + 0.02, z, i % 3 ? STEP : '#b1aa9a', S.concrete); }
  for (const [x, s] of [[a, -1], [b, 1]]) { const u = x + s * cheek, lo = Math.min(x, u), hi = Math.max(x, u), P = (y) => z0 + (z1 - z0) * Math.min(Math.max((y - y0) / (y1 - y0), 0), 1) + 0.75, A = y0 - 0.5, B = y1 + 0.2; for (const w of [lo, hi]) k.quad([w, A, z0 - 1.5], [w, B, z0 - 1.5], [w, B, P(B)], [w, A, P(y0)], w === lo ? BRICK : PALE, w === lo ? S.brick : S.plaster, undefined, [w === lo ? -1 : 1, 0, 0]); k.quad([lo, A, P(y0) + 0.01], [hi, A, P(y0) + 0.01], [hi, B, P(B) + 0.01], [lo, B, P(B) + 0.01], STONE[1], S.plaster); k.quad([lo, A, z0 - 1.5], [hi, A, z0 - 1.5], [hi, A, P(y0)], [lo, A, P(y0)], STONE[0], S.plaster); }
}
/** Front of slabs of stone, each a little different in tone */
function slabs(k, x0, x1, z0, z1, y, w = 1.25) { const n = Math.max(1, Math.round((x1 - x0) / w)); for (let i = 0; i < n; i++) k.sheet(x0 + ((x1 - x0) * i) / n, z0, x0 + ((x1 - x0) * (i + 1)) / n, z1, y, STONE[Math.floor(hash(Math.round(x0) + i * 7) * 4)], S.plaster); }

/** The great arch over the stair */
export function arch(k) {
  const xc = -50, zc = 9.05, y0 = -10.1, y1 = -7.75, R = 8, r = 6.75, n = 30, P = (i, q) => { const t = (i / n) * Math.PI; return [xc - Math.cos(t) * q, zc + Math.sin(t) * q]; };
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [P(i, r), P(i + 1, r), P(i + 1, R), P(i, R)], col = STONE[(i * 5) % 4]; k.air(0.95).quad([a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y0, c[1]], [d[0], y0, d[1]], col, S.plaster, undefined, [0, -1, 0]); k.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], col, S.plaster, undefined, [0, 1, 0]);
    k.air(0.6).quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]], '#857d6e', S.concrete); k.air(1).quad([d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], STONE[(i * 3 + 1) % 4], S.plaster);
  }
  for (const s of [-1, 1]) { const a = xc + s * r, b = xc + s * R; for (let i = 0; i < 2; i++) k.air(0.85).box(Math.min(a, b), y0, zc - 1.25 * (i + 1) - (i ? 1.2 : 0), Math.max(a, b), y1, zc - 1.25 * i, STONE[(i + (s > 0 ? 2 : 0)) % 4], S.plaster, 'du'); }
}
/** What is left of an old red coat on the plaster above the arches */
function flakes(k, x0, x1, z0, z1) {
  k.air(0.97); for (let i = 0; i < 46; i++) { const h = (e) => hash(i * 13 + e * 7 + 3), x = x0 + h(1) * (x1 - x0), z = z1 - (z1 - z0) * h(2) ** 1.5, a = 0.25 + 1.1 * h(3) ** 2, b = 0.1 + 0.3 * h(4), n = 7, i0 = k.v; for (let j = 0; j < n; j++) { const t = (j / n) * 6.28319, r = 0.55 + 0.6 * hash(i * 31 + j * 5); k.vert([x + Math.cos(t) * a * r, -0.012, Math.min(z + Math.sin(t) * b * r, z1)], [0, -1, 0], h(5) < 0.3 ? '#b89c89' : RED, S.plaster, 0.97, 0); } for (let j = 1; j + 1 < n; j++) k.i.push(i0, i0 + j, i0 + j + 1); }
}
/** Terrace, stair, what is under the terrace, the open part of the upper floor, the planted corner */
export function south(k, top) {
  const { z, landing, soffit, deck, edge } = YARD, { x0, x1, front, open, stair: [sa, sb], foot, loggia, tower } = PLACE, r = 2.4, low = z - 2.2;
  // ---- the wall west of the terrace: four tall windows and a row of slits
  k.air(0.95).sheet(-94.1, 2.5, x0 + 1, 11.02, 0.02, PALE, S.plaster, 0.8, 1); for (let i = 0; i < 4; i++) k.panes(-89.4 + i * 1.22, 6.85, -88.45 + i * 1.22, 8.6, -0.02, 2, 3, '#8d9189'); for (let i = 0; i < 5; i++) k.sheet(-93.5 + i * 0.62, 8.7, -93.1 + i * 0.62, 9, -0.02, DARK, S.dark); k.panes(-81.6, 7, -79.2, 9.1, -0.02, 3, 2, FRAME); k.box(-77, -0.1, 6, -75.4, 0.02, 9, '#7b8184', S.metal);
  flakes(k, -104, loggia, 13, top - 0.1);
  // ---- terrace: its west end is round and of yellow brick, a low wall with a door stands before it, farther on it bears slabs of stone
  const A = Array.from({ length: 7 }, (_, i) => { const t = Math.PI + (i / 6) * (Math.PI / 2); return [x0 + r + Math.cos(t) * r, front + r + Math.sin(t) * r]; }), W = [[x0, 0], ...A, [open, front]]; let u = 0;
  for (let i = 0; i + 1 < W.length; i++) { const [a, b] = [W[i], W[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), N = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0], q = (z0, z1, col, m) => k.air(0.95).quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, [[0.85, 0], [0.85, 0], [1, 0], [1, 0]], N); q(low, 9.85, PALE, S.plaster); q(9.85, edge, BRICK, S.brick); u += l; }
  k.air(1).box(x0 + 0.2, front - 0.5, 9.7, open - 0.3, front, 9.86, '#b7ad99', S.concrete); k.box(-69.4, front - 0.06, z - 0.1, -68.1, front, z + 2.15, '#8f9290', S.metal); for (let x = -69.3; x < -68.1; x += 0.2) k.box(x, front - 0.1, z + 1.25, x + 0.03, front - 0.05, z + 2.1, '#4c4f50', S.metal, 'd'); k.panes(-66.6, z + 1.1, -65, z + 2.3, front - 0.02, 3, 2, '#8a8d8b');
  for (const x of [-71, -67.4, -63.8]) { k.pole(x, front - 2.2, z - 0.3, z + 2.7, 0.04, 0.04, 5, RUST, S.metal); k.box(x - 0.03, front - 2.2, z + 2.66, x + 0.03, front, z + 2.72, RUST, S.metal); } k.box(-71, front - 2.23, z + 2.66, -63.8, front - 2.17, z + 2.72, RUST, S.metal); k.air(0.95).box(-73.5, front - 2.5, z - 1, open, front, z + 0.16, '#a8a08f', S.concrete, 'd');
  slabs(k.air(1), open, x1, soffit, edge, front); k.sheet(open, deck, x1, edge, front + 0.2, PALE, S.plaster); k.flat(open, front, x1, front + 0.2, edge, STONE[3], S.plaster); k.air(0.9).flat(x0 + 0.3, front + 1.6, open, 0, deck, '#8d8778', S.concrete); k.flat(x0 + 1.9, front + 0.3, open, front + 1.6, deck, '#8d8778', S.concrete); k.flat(open, front + 0.2, x1, 0, deck, '#8d8778', S.concrete); k.side(front, soffit, 0, edge, x1, PALE, S.plaster);
  // ---- under it: a dark hall on pillars, as deep as the building
  const D = 13; k.air(0.5).flat(open, front, x1, 0, landing, '#8a8475', S.concrete, 0.75, 0.3); k.air(0.16).flat(open, 0, tower, D, landing, '#7f796c', S.concrete, 0.3, 0.1); k.air(0.16).flat(open, front, x1, 0.4, soffit, DIM, S.concrete, 0.34, 0.14); k.flat(open, 0.4, tower, D, soffit - 0.1, DIM, S.concrete, 0.14, 0.08); k.air(0.14).sheet(open, landing, tower, soffit, D, DIM, S.concrete); for (const [x, y] of [[open, front], [tower, 0.1]]) k.air(0.3).side(y, landing - 2, D, soffit, x, '#857e70', S.plaster, 0.6, 0.12);
  for (const [x, y] of [[-59, -6.6], [-41.9, -6.6], [-59, 0.3], [-50, 0.3], [-41.9, 0.3], [-54, 6], [-46, 6], [-36, 6]]) k.air(y < 0 ? 0.7 : 0.3).box(x - 0.24, y - 0.24, landing, x + 0.24, y + 0.24, soffit, y > 0 && y < 1 ? '#a0593a' : CONC, S.concrete, 'du'); k.air(0.85).sheet(open, low, sa, landing, front, BRICK, S.brick); k.sheet(sb, low, x1, landing, front, BRICK, S.brick);
  flight(k, sa, sb, foot, front, z - 0.1, landing, 0.55); arch(k);
  // ---- the upper floor opens with two pillars behind the end of the terrace; beyond it round windows and one arch, as on the painted front
  k.air(0.25).sheet(loggia, deck, x1, 14.3, 3.4, '#a79f8e', S.plaster, 0.35, 0.15); k.flat(loggia, 0, x1, 3.4, deck - 0.02, '#8a8475', S.concrete, 0.6, 0.25); k.flat(loggia, 0, x1, 3.4, 14.3, '#9b9484', S.plaster, 0.3, 0.12); for (const x of [loggia, x1]) k.side(0, deck, 3.4, 14.3, x, '#a79f8e', S.plaster, 0.7, 0.2); for (let x = loggia + 0.6; x < x1 - 2; x += 3.5) k.panes(x, deck + 0.1, x + 2.8, 13.9, 3.36, 4, 2, '#8b8f8c'); for (const x of [-47.2, -44.6]) k.air(0.8).box(x - 0.17, 0.02, deck, x + 0.17, 0.4, 14.3, PALE, S.plaster, 'du'); k.air(1).sheet(loggia, 14.3, x1, top, 0, PALE, S.plaster);
  // ---- corner between stair and tower: earth behind a slanting parapet
  { const P = [[-43.1, -13.4], [-29, -5.6]], Q = [[sb + 0.55, -13.2], [sb + 0.55, front], [x1, front], [x1, 0], [-29, 0], [-29, -5.6], [-43.1, -13.4]], g = (x, y) => z - 0.1 + 1.5 * Math.min(Math.max((y + 13.4) / 11, 0), 1), i0 = k.v; k.air(0.9); for (const p of Q) k.vert([...p, g(...p)], [0, 0, 1], SOIL, S.grass, 0.9, 0); for (const [a, b, c] of [[0, 6, 1], [1, 6, 5], [1, 5, 2], [2, 5, 3], [3, 5, 4]]) k.i.push(i0 + a, i0 + b, i0 + c);
    const [a, b] = P, za = z + 0.7, zb = 9.1, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], t = 0.3, A2 = [a[0] - n[0] * t, a[1] - n[1] * t], B2 = [b[0] - n[0] * t, b[1] - n[1] * t]; k.air(0.95).quad([...a, low], [...b, low - 1.5], [...b, zb], [...a, za], PALE, S.plaster, undefined, [...n, 0]); k.quad([...B2, low], [...A2, low], [...A2, za], [...B2, zb], PALE, S.plaster, undefined, [-n[0], -n[1], 0]); k.air(1).quad([...a, za], [...b, zb], [...B2, zb], [...A2, za], STONE[2], S.plaster, undefined, [0, 0, 1]); k.quad([...a, low], [...a, za], [...A2, za], [...A2, low], STONE[2], S.plaster);
    for (const [x, y, R, s] of [[-40.6, -9.4, 1.3, 3], [-36.4, -5.6, 1.5, 9], [-32.4, -3.4, 1.2, 15]]) bush(k, x, y, g(x, y) + 0.2, R, s, ['#4d6138', '#5a6d3e', '#435632', '#6b7744']); bush(k, -66, -3.4, deck + 0.1, 1.6, 27, ['#5a6d3e', '#4d6138', '#6b7744', '#5f6a3c']); }
}
/** West of Khizanishvili street the floor under the slab lies nearly three metres above the pavement, behind a retaining wall; steps lead up to it */
export function bay(k, x0, soffit, depth) {
  const { x, z } = BAY; k.air(0.5).flat(x0, 0, x, depth, z, '#8f897b', S.concrete, 0.8, 0.25); k.air(0.85).side(-0.4, 1, depth, z, x, '#a59d8c', S.concrete, 0.9, 0.4); k.sheet(x0, 1, x, z, -0.4, '#a59d8c', S.concrete); k.flat(x0, -0.4, x, 0, z, '#a59d8c', S.concrete);
  for (const u of [-135.8, -128.8, x - 0.3]) for (const y of [0.2, 5.2, 10]) k.air(y < 1 ? 0.8 : 0.3).box(u - 0.25, y - 0.25, z, u + 0.25, y + 0.25, soffit, y < 1 ? '#c6bfae' : DIM, S.concrete, 'du'); k.air(0.3).sheet(x0, z, x, soffit, 7.2, '#a39b8a', S.plaster, 0.4, 0.15); for (let u = x0 + 0.8; u < x - 4; u += 4.3) k.panes(u, z + 0.1, u + 3.2, z + 2.5, 7.16, 4, 2, '#9aa09d');
  flight(k, -129.9, -127.5, -5.6, -0.4, 2.9, z, 0.3);
}
