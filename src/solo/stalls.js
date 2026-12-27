// Market stalls on the car park by Gldani Mall, packed up under tarpaulins, as street photographs of June 2024 show them from Khizanishvili street. Their number and goods are assumed.
// Axes: from the north-west corner, x along the row, y across it, height above the ground.
import { hash } from '../util.js';
import { S, Solo } from './tools.js';

const TARP = ['#2f5d9c', '#2a558f', '#3a6aa8', '#8d9396', '#2f5d9c'], HIGH = 2.25;
const row = (L, W, n) => (ground) => {
  const k = new Solo(ground), p = L / n;
  for (let i = 0; i < n; i++) {
    const c = TARP[(i * 3 + n) % 5], a = i * p + 0.12, b = (i + 1) * p - 0.12, u = 5, v = 3, h = (x, y) => ground(x, y), P = (s, t) => { const x = a + ((b - a) * s) / u, y = 0.15 + ((W - 0.3) * t) / v, r = hash(i * 71 + s * 13 + t * 5 + L); return [x, y, h(x, y) + HIGH - 0.35 * r - (s === 0 || s === u || t === 0 || t === v ? 0.14 : 0)]; };
    for (let s = 0; s < u; s++) for (let t = 0; t < v; t++) k.quad(P(s, t), P(s + 1, t), P(s + 1, t + 1), P(s, t + 1), c, S.gloss, [[0.3, 0.3], [0.9, 0.3], [0.9, 0.9], [0.3, 0.9]]);
    // the sides hang in folds and stand a little out from the frame
    const edge = [...Array.from({ length: u }, (_, s) => [[s, 0], [s + 1, 0]]), ...Array.from({ length: v }, (_, t) => [[u, t], [u, t + 1]]), ...Array.from({ length: u }, (_, s) => [[u - s, v], [u - s - 1, v]]), ...Array.from({ length: v }, (_, t) => [[0, v - t], [0, v - t - 1]])], mid = [(a + b) / 2, W / 2];
    const low = ([x, y]) => { const r = 0.05 + 0.07 * hash(Math.round(x * 7) + Math.round(y * 11) * 31), l = Math.hypot(x - mid[0], y - mid[1]); const X = x + ((x - mid[0]) / l) * r, Y = y + ((y - mid[1]) / l) * r; return [X, Y, h(X, Y) + 0.02]; };
    for (const [q, r] of edge) { const A = P(...q), B = P(...r); k.quad(low(A), low(B), B, A, c, S.gloss, [[0.3, 0.3], [0.9, 0.3], [0.9, 0.9], [0.3, 0.9]]); }
    for (let s = 1; s < 3; s++) { const y = (W * s) / 3; k.tube([[a - 0.05, 0.02, h(a, y) + 0.5 * s], [b + 0.05, 0.02, h(b, y) + 0.5 * s + 0.1]], 0.018, 3, '#c9c6b8', S.plain); }
  }
  return { k };
};
export const stalls = row(21.9, 4, 6), stall = row(5.9, 3, 2), stallTop = () => HIGH;
