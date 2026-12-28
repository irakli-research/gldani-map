// Shapes that come back in the amusement park: skins with soft light, cones, rounds, low fences of tube, booths with a blue roof, lamps with two arms, a small horse.
import { S } from './kit.js';
import { opener } from './parts.js';
import { FUN } from './sheet.js';

export const BLUE = '#2660b0', SKY = '#b6c8f0', YELLOW = '#d8b244', TEAL = '#5a9a93', RED = '#b4433f', WHITE = '#e6e4de', STONE = '#e6dcc8', GREY = '#8c9094';
export const LEVEL = 66, TURN = 2 * Math.PI;
/** Axes as on the map with the origin at X, Y; P: a spot of the map in them, g: height of the ground there, both as on the map */
export const spot = (X, Y) => (ground) => { const k = opener(FUN, LEVEL)(ground); return { k, P: (x, y) => [x - X, y - Y], g: (x, y) => k.ground(x - X, y - Y) }; };
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Skin over rows of points, bent light and all; each row runs with the outside to its right when the next row lies above it. col: a colour or (row, place) => colour; shut: the rows are rings */
export function skin(k, R, col, m = S.plain, shut = false) {
  const n = R[0].length, N = R.length, at = (j, i) => R[Math.min(Math.max(j, 0), N - 1)][shut ? (i + n - 1) % (n - 1) : Math.min(Math.max(i, 0), n - 1)], paint = typeof col === 'function' ? col : () => col, two = typeof col === 'function';
  const norm = R.map((r, j) => r.map((p, i) => { const c = cross(sub(at(j, i + 1), at(j, i - 1)), sub(at(j + 1, i), at(j - 1, i))), l = Math.hypot(...c); return l > 1e-6 ? c.map((v) => v / l) : [0, 0, j ? 1 : -1]; }));
  if (!two) { const id = R.map((r, j) => r.map((p, i) => k.vert(p, norm[j][i], col, m, i * 0.3, j * 0.3))); for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < n; i++) k.i.push(id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j][i], id[j + 1][i + 1], id[j + 1][i]); return k; }
  for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < n; i++) { const c = paint(j, i), v = [[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]].map(([a, b]) => k.vert(R[a][b], norm[a][b], c, m)); k.i.push(v[0], v[1], v[2], v[0], v[2], v[3]); } return k;
}
/** Rounds of radius r(j) at height z(j) about u, v: profile [[r, z]...] from the foot to the top */
export const turned = (k, u, v, profile, n, col, m = S.plain, from = 0) => skin(k, profile.map(([r, z]) => Array.from({ length: n + 1 }, (_, i) => [u + Math.cos(from + (i / n) * TURN) * r, v + Math.sin(from + (i / n) * TURN) * r, z])), col, m, true);
/** Ball, pressed or drawn out: half axes a, b, c, its long axis turned by t */
export const ball = (k, u, v, z, a, b, c, col, m = S.plain, t = 0, n = 8, q = 5) => { const C = Math.cos(t), D = Math.sin(t); return skin(k, Array.from({ length: q + 1 }, (_, j) => { const e = -Math.PI / 2 + 0.06 + ((Math.PI - 0.12) * j) / q, r = Math.cos(e); return Array.from({ length: n + 1 }, (_, i) => { const s = (i / n) * TURN, x = Math.cos(s) * r * a, y = Math.sin(s) * r * b; return [u + x * C - y * D, v + x * D + y * C, z + Math.sin(e) * c]; }); }), col, m, true); };
/** Everything n times round a middle: f(k, i) draws in axes whose x points outwards */
export const round = (k, u, v, n, f, from = 0) => { const o = [...k.o]; for (let i = 0; i < n; i++) { k.at0(o, u, v, from + (i / n) * TURN); f(k, i); } k.o = o; };
/** Low fence of tube along points of the map; every panel follows the ground. open: panels to leave out */
export function hoops(k, P, g, L, h, col, { n = 2, step = 2, r = 0.028, lift = 0 } = {}) {
  let rest = 0; for (let i = 0; i + 1 < L.length; i++) { const [a, b] = [L[i], L[i + 1]], d = Math.hypot(b[0] - a[0], b[1] - a[1]), c = Math.max(1, Math.round(d / step)), A = [...P(...a), g(...a) + lift], B = [...P(...b), g(...b) + lift]; for (let j = rest; j <= c; j++) { const q = A.map((v, e) => v + ((B[e] - v) * j) / c); k.pole(q[0], q[1], q[2] - 0.12, q[2] + h, r, r, 3, col, S.metal); } rest = 1; for (let j = 0; j <= n; j++) { const z = h * (1 - (j * 0.8) / Math.max(n, 1)); k.tube([[A[0], A[1], A[2] + z], [B[0], B[1], B[2] + z]], j ? r * 0.7 : r, 3, col, S.metal); } }
}
/** Street lamp on a tall pole with two bent arms that reach r metres to each side */
export function twin(k, u, v, z, h, a, r = 1.7) {
  k.pole(u, v, z - 0.2, z + h - 1.2, 0.11, 0.07, 7, '#c9cac8', S.metal); const c = Math.cos(a), s = Math.sin(a); for (const e of [-1, 1]) { const at = (d, y) => [u + c * d * e, v + s * d * e, z + y]; k.tube([at(0, h - 1.25), at(r * 0.2, h - 0.5), at(r * 0.59, h - 0.12), at(r, h - 0.04)], 0.045, 5, '#c9cac8', S.metal); const o = [...k.o]; k.at0(o, ...at(r + 0.25, 0).slice(0, 2), a); k.box(-0.36, -0.13, z + h - 0.1, 0.36, 0.13, z + h + 0.03, '#a9abab', S.metal, 'd'); k.quad([-0.3, 0.1, z + h - 0.11], [0.3, 0.1, z + h - 0.11], [0.3, -0.1, z + h - 0.11], [-0.3, -0.1, z + h - 0.11], '#f2efe6', S.lamp); k.o = o; }
}
/** Booth of who sells the rides: yellow lattice below, four posts, a sloping blue roof with a hanging edge */
export function booth(k, u, v, z, a, w = 1.7, col = YELLOW) {
  const o = [...k.o], h = w / 2; k.at0(o, u, v, a); for (const x of [-h, h - 0.07]) for (const y of [-h, h - 0.07]) k.box(x, y, z - 0.1, x + 0.07, y + 0.07, z + 2.15, col, S.metal, 'du'); for (const y of [-h, h - 0.05]) for (const e of [0.35, 0.7, 1.02]) k.box(-h, y, z + e, h, y + 0.05, z + e + 0.05, col, S.metal, 'bf'); k.box(-h - 0.05, -h, z + 1, h + 0.05, -h + 0.32, z + 1.05, WHITE, S.plain);
  const A = [-h - 0.3, -h - 0.35, z + 2.1], B = [h + 0.3, -h - 0.35, z + 2.1], C = [h + 0.3, h + 0.3, z + 2.5], D = [-h - 0.3, h + 0.3, z + 2.5], low = (p) => [p[0], p[1], p[2] - 0.22]; k.quad(A, B, C, D, BLUE, S.metal); k.quad(D, C, B, A, '#7f93ad', S.metal); for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) { k.quad(low(p), low(q), q, p, BLUE, S.metal); k.quad(low(q), low(p), p, q, BLUE, S.metal); } k.o = o;
}
/** Horse of a carousel, about 1.1 m long, on its pole; it runs along x */
export function horse(k, z, col, saddle, top, wild) {
  k.pole(0, 0, z - 0.75, top, 0.022, 0.022, 3, '#c9b27a', S.metal); const s = wild * 0.12; skin(k, [[-0.44, 0.08, 0.02], [-0.26, 0.17, 0], [0.24, 0.16, 0], [0.42, 0.1, 0.1]].map(([x, r, e]) => Array.from({ length: 6 }, (_, i) => { const t = (-i / 5) * TURN; return [x, Math.cos(t) * r, z + e + s * x + Math.sin(t) * r * 1.15]; })), col, S.plain, true);
  k.tube([[0.34, 0, z + 0.06 + s * 0.3], [0.5, 0, z + 0.3], [0.56, 0, z + 0.48]], (t) => 0.11 - 0.04 * t, 4, col, S.plain); k.tube([[0.52, 0, z + 0.5], [0.76, 0, z + 0.36]], (t) => 0.08 - 0.03 * t, 4, col, S.plain); k.box(-0.14, -0.17, z + 0.06, 0.14, 0.17, z + 0.19, saddle, S.plain, 'dbf'); k.tube([[-0.42, 0, z + 0.06], [-0.66, 0, z - 0.26]], (t) => 0.05 - 0.02 * t, 3, '#3a2f2a', S.plain);
  for (const [x, d, y] of [[0.32, 0.26, 0.08], [0.3, 0.12, -0.08], [-0.32, -0.2, 0.08], [-0.34, -0.06, -0.08]]) k.tube([[x, y, z - 0.08], [x + d * 0.7, y, z - 0.55]], 0.038, 3, col, S.plain);
}
/** Meadow, hills, trees and flowers in soft colours, made up for the walls whose paintings cannot be made out on the photograph */
export function meadow(c, W, H, seed, sky = '#a9cfd6') {
  let s = seed * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, blob = (x, y, a, b, col) => { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 6.2832); c.fillStyle = col; c.fill(); }; c.fillStyle = sky; c.fillRect(-2, -2, W + 4, H + 4);
  for (let i = 0; i < W / H + 2; i++) blob(W * r(), H * (0.12 + 0.2 * r()), H * 0.16, H * 0.05, '#dfe8e6'); for (const [y, col] of [[0.62, '#8db59a'], [0.74, '#9fbb74'], [0.88, '#7f9f58']]) { c.beginPath(); c.moveTo(-5, H + 5); for (let x = -5; x <= W + 5; x += 5) c.lineTo(x, H * (y + 0.07 * Math.sin(x / H * 2.1 + y * 20 + seed))); c.lineTo(W + 5, H + 5); c.closePath(); c.fillStyle = col; c.fill(); }
  for (let x = H * 0.3; x < W; x += H * (0.7 + 0.6 * r())) { const h = H * (0.3 + 0.2 * r()), y = H * 0.84; c.fillStyle = '#8a6a48'; c.fillRect(x - H * 0.02, y - h, H * 0.04, h); for (let i = 0; i < 5; i++) blob(x + H * 0.13 * Math.cos(i * 1.257), y - h + H * 0.1 * Math.sin(i * 1.257), H * 0.12, H * 0.11, ['#5f8f5a', '#79a35c', '#6a9a72'][i % 3]); }
  for (let i = 0; i < (W / H) * 9; i++) { const x = W * r(), y = H * (0.82 + 0.15 * r()), a = H * (0.018 + 0.02 * r()), col = ['#d9b64a', '#c86a5a', '#e6e2d6', '#b98ab8', '#d98f4a'][Math.floor(r() * 5)]; for (let j = 0; j < 5; j++) blob(x + Math.cos(j * 1.257) * a, y + Math.sin(j * 1.257) * a, a * 0.7, a * 0.7, col); blob(x, y, a * 0.6, a * 0.6, '#f0dc90'); }
}
