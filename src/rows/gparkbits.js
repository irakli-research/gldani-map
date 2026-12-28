// What stands about in Gldani park more than once: benches with a bin between them, seats round a planter, round pavilions, wooden tables like
// stars, stakes that hold young trees. Shapes after aerial photographs, so what is under a roof or a seat is assumed.
import { PAINT, S } from './kit.js';
import { opener } from './parts.js';
import { PARK } from './sheet.js';

export const MINT = '#a3ccbf', PALE = '#b6b0a6', WOOD = '#a8794a', TIMBER = '#7d4a2f', BLACK = '#232527';
/** Axes as on the map with the origin at X, Y, heights as on the map; P: a spot of the map in them, g: height of the ground there */
export function plot(X, Y, zero = 84) { return (ground) => { const k = opener(PARK, zero)(ground), P = (x, y) => [x - X, y - Y]; return { k, P, g: (x, y) => k.ground(x - X, y - Y) }; }; }
const unit = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** Lines d metres to the right of the way along P, with even corners */
export const beside = (P, d, closed = false) => P.map((p, i) => { const n = P.length, q = closed ? P[(i + n - 1) % n] : P[Math.max(i - 1, 0)], r = closed ? P[(i + 1) % n] : P[Math.min(i + 1, n - 1)], u = q === p ? unit(p, r) : unit(q, p), v = r === p ? u : unit(p, r), m = [u[1] + v[1], -(u[0] + v[0])], s = 2 / Math.max(m[0] ** 2 + m[1] ** 2, 1.6); return [p[0] + m[0] * s * d, p[1] + m[1] * s * d]; });
/**
 * A wall along the points P, t thick, from lo(i) to hi(i). right, left: colour of the side to the right and to the left of the way, null for none; top: colour of the top;
 * art: { uv, len } a strip of the sheet that runs along the right side
 */
export function wall(k, P, t, lo, hi, { right, left, top, m = S.plaster, ends = true, closed = false, art = null } = {}) {
  const R = beside(P, t / 2, closed), L = beside(P, -t / 2, closed), n = P.length, N = closed ? n : n - 1; let run = 0; const all = P.reduce((s, p, i) => (i < N ? s + Math.hypot(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1]) : s), 0);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % n, l = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]), at = (Q, e, f) => [...Q[e], f(e)];
    if (art) { const [a, , c] = art, u = (s) => a[0] + (c[0] - a[0]) * (s / all); k.quad(at(R, i, lo), at(R, j, lo), at(R, j, hi), at(R, i, hi), PAINT, S.picture, [[u(run), a[1]], [u(run + l), a[1]], [u(run + l), c[1]], [u(run), c[1]]]); }
    else if (right) k.quad(at(R, i, lo), at(R, j, lo), at(R, j, hi), at(R, i, hi), right, m); if (left) k.quad(at(L, j, lo), at(L, i, lo), at(L, i, hi), at(L, j, hi), left, m); if (top) k.quad(at(R, i, hi), at(R, j, hi), at(L, j, hi), at(L, i, hi), top, m); run += l;
  }
  if (ends && !closed) for (const [e, a, b] of [[0, L, R], [n - 1, R, L]]) k.quad([...a[e], lo(e)], [...b[e], lo(e)], [...b[e], hi(e)], [...a[e], hi(e)], top ?? right ?? left, m); return k;
}
/** Points of an arc round x, y */
export const arc = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; });
/** Flat sheet between two lines of points with their own heights, seen from above; A runs with the sheet to its left */
export const between = (k, A, B, col, m = S.plaster) => { for (let i = 0; i + 1 < A.length; i++) k.quad(A[i], A[i + 1], B[i + 1], B[i], col, m); return k; };
/** Round disc at height z */
export const plateau = (k, x, y, r, z, col, m = S.plaster, n = 14) => { const C = arc(x, y, r, 0, 2 * Math.PI, n), Q = arc(x, y, r * 0.08, 0, 2 * Math.PI, n); for (let i = 0; i < n; i++) k.quad([...C[i], z], [...C[i + 1], z], [...Q[i + 1], z], [...Q[i], z], col, m); return k; };

/** Bench 1.9 m long: seat and back of light boards on two black frames; one who sits on it looks along a. u, v: its middle, z: ground */
export function bench(k, u, v, z, a, back = true, L = 1.9) {
  const o = [...k.o]; k.at0(o, u, v, a + Math.PI / 2); for (const x of [-L / 2 + 0.2, L / 2 - 0.26]) k.box(x, -0.22, z - 0.05, x + 0.06, 0.2, z + 0.42, BLACK, S.metal, 'du'); k.box(-L / 2, -0.26, z + 0.42, L / 2, 0.16, z + 0.47, WOOD, S.wood);
  if (back) { k.quad([-L / 2, 0.2, z + 0.5], [L / 2, 0.2, z + 0.5], [L / 2, 0.3, z + 0.86], [-L / 2, 0.3, z + 0.86], WOOD, S.wood); k.quad([L / 2, 0.24, z + 0.5], [-L / 2, 0.24, z + 0.5], [-L / 2, 0.34, z + 0.86], [L / 2, 0.34, z + 0.86], WOOD, S.wood); } k.o = o;
}
export const bin = (k, u, v, z) => k.box(u - 0.2, v - 0.2, z - 0.05, u + 0.2, v + 0.2, z + 0.85, BLACK, S.metal, 'd');
/** Two benches side by side with a bin between them */
export function pair(k, u, v, z, a) { const c = -Math.sin(a), s = Math.cos(a); for (const e of [-1, 1]) bench(k, u + c * 1.35 * e, v + s * 1.35 * e, z, a); bin(k, u, v, z); }
/** Three stakes that lean against a young tree */
export const stakes = (k, u, v, z) => { for (let i = 0; i < 3; i++) { const t = i * 2.0944 + u, c = Math.cos(t), s = Math.sin(t); k.tube([[u + c * 0.62, v + s * 0.62, z - 0.05], [u + c * 0.04, v + s * 0.04, z + 1.5]], 0.03, 3, '#a08e74', S.metal); } };
/** Table of planks with six seats round it, from above like a star */
export function star(k, u, v, z, a) {
  const o = [...k.o]; for (let i = 0; i < 6; i++) { k.at0(o, u, v, a + (i * Math.PI) / 3); k.box(-0.24, 0.1, z + 0.7, 0.24, 0.62, z + 0.75, '#94683f', S.wood, 'd'); k.box(-0.2, 0.8, z + 0.4, 0.2, 1.22, z + 0.45, '#8a5f39', S.wood, 'd'); k.box(-0.05, 0.1, z + 0.02, 0.05, 1.05, z + 0.4, '#75502f', S.wood, 'dul'); } k.o = o;
}
/** Seats bent round a planter: the ring of concrete, its earth, two arcs of boards on a low wall */
export function roundseat(k, u, v, z, r, R, turn = 0) {
  wall(k, arc(u, v, r, 0, 2 * Math.PI, 16).slice(0, -1).reverse(), 0.22, () => z - 0.1, () => z + 0.5, { right: '#a99f90', left: MINT, top: PALE, closed: true }); plateau(k, u, v, r - 0.1, z + 0.38, '#6f5a45', S.plaster, 12);
  for (const e of [0, Math.PI]) { const P = arc(u, v, R - 0.55, turn + e - 0.85, turn + e + 0.85, 8); wall(k, P, 0.34, () => z - 0.1, () => z + 0.4, { right: MINT, left: MINT, top: null }); wall(k, P, 0.46, () => z + 0.4, () => z + 0.46, { right: WOOD, left: WOOD, top: WOOD, m: S.wood }); }
}
/** Round pavilion: a painted drum of a wall with a way in, sixteen dark posts, a low roof of dark sheets in sixteen slopes */
export function pavilion(k, u, v, z, door, name, r = 3.1) {
  const n = 16, top = z + 3.05, uv = k.page.room(`pavilion ${name}`, 760, 56, (c, W, H) => mural(c, W, H, name === 'east' ? 7 : 3)), P = arc(u, v, r, door + 0.3, door + 2 * Math.PI - 0.3, 18); wall(k, P, 0.16, () => z - 0.25, () => z + 1.15, { left: '#9fb9a8', top: MINT, art: uv }); wall(k, P, 0.24, () => z + 1.15, () => z + 1.21, { right: MINT, left: MINT, top: MINT });
  { const Q = arc(u, v, r - 0.5, door + 0.5, door + 2 * Math.PI - 0.5, 12); wall(k, Q, 0.42, () => z + 0.38, () => z + 0.44, { right: null, left: WOOD, top: WOOD, m: S.wood }); }
  for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * Math.PI, b = ((i + 1.5) / n) * 2 * Math.PI, c = [Math.cos(a), Math.sin(a)], d = [Math.cos(b), Math.sin(b)], e = r + 0.32, pt = (q, s, h) => [u + q[0] * s, v + q[1] * s, h]; k.pole(u + c[0] * (r + 0.12), v + c[1] * (r + 0.12), z - 0.2, top, 0.045, 0.045, 4, BLACK, S.metal);
    k.quad(pt(c, e, top), pt(d, e, top), pt(d, 0.12, top + 0.62), pt(c, 0.12, top + 0.62), i % 2 ? '#464849' : '#4d4f50', S.metal); k.quad(pt(d, e, top - 0.02), pt(c, e, top - 0.02), pt(c, 0.12, top + 0.58), pt(d, 0.12, top + 0.58), '#5f5a52', S.plaster); k.quad(pt(c, e, top - 0.14), pt(d, e, top - 0.14), pt(d, e, top), pt(c, e, top), '#393b3d', S.metal); }
}

/** A long painting of leaves, waves and discs in the colours of the walls in the park; what the real ones show cannot be made out on the photographs */
export function mural(c, W, H, seed, ground = '#93bdb0') {
  let s = seed * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = ['#d9a441', '#c4583c', '#3f74b5', '#e2ded0', '#2f6a5c', '#8a3f3a', '#e0c35a', '#2b3d57', '#6d9a4a']; c.fillStyle = ground; c.fillRect(-2, -2, W + 4, H + 4);
  const blob = (x, y, a, b, t, col) => { c.save(); c.translate(x, y); c.rotate(t); c.scale(1, b / a); c.beginPath(); c.arc(0, 0, a, 0, 6.2832); c.restore(); c.fillStyle = col; c.fill(); };
  for (let x = 0; x < W; x += H * (0.5 + 0.7 * r())) { const col = C[Math.floor(r() * C.length)], y = H * (0.25 + 0.5 * r()), a = H * (0.2 + 0.24 * r()), k = r(); if (k < 0.4) { for (let i = 0; i < 6; i++) blob(x + Math.cos(i * 1.047) * a * 0.62, y + Math.sin(i * 1.047) * a * 0.62, a * 0.46, a * 0.26, i * 1.047, col); blob(x, y, a * 0.24, a * 0.24, 0, C[Math.floor(r() * C.length)]); } else if (k < 0.7) for (let i = 0; i < 4; i++) blob(x + i * a * 0.5, H * (0.9 - 0.18 * i), a * 0.7, a * 0.24, -0.9 + 0.3 * i, i % 2 ? '#2f6a5c' : '#6d9a4a'); else { blob(x, y, a, a * 0.8, r(), col); blob(x + a * 0.2, y - a * 0.1, a * 0.55, a * 0.42, r(), C[Math.floor(r() * C.length)]); } }
  c.strokeStyle = '#e2ded0'; c.lineWidth = H * 0.05; c.beginPath(); for (let x = -5; x < W + 5; x += 6) c.lineTo(x, H * (0.62 + 0.2 * Math.sin((x / H) * 1.3 + seed))); c.stroke();
}
