// Movements from motion capture recordings (pipeline/acts.py): rows of poses, read between the rows.
import { stand } from './rig.js';

export const FPS = 20, WIDE = 53; const K = 1 / 8192;
/** Four rows about a moment; a smooth line through them */
export function read(a, t, loop, o = new Float64Array(WIDE)) {
  const n = a.length / WIDE, x = loop ? (((t * FPS) % n) + n) % n : Math.min(Math.max(t * FPS, 0), n - 1.001), i = Math.floor(x), u = x - i, at = (k) => (loop ? ((k % n) + n) % n : Math.min(Math.max(k, 0), n - 1)) * WIDE, p = at(i - 1), q = at(i), r = at(i + 1), s = at(i + 2), u2 = u * u, u3 = u2 * u, A = -0.5 * u3 + u2 - 0.5 * u, B = 1.5 * u3 - 2.5 * u2 + 1, C = -1.5 * u3 + 2 * u2 + 0.5 * u, D = 0.5 * u3 - 0.5 * u2;
  for (let c = 0; c < WIDE; c++) o[c] = a[q + c] * B * K + a[r + c] * C * K; for (let c = 0; c < WIDE; c++) o[c] += (a[p + c] * A + a[s + c] * D) * K; return o;
}
const v3 = (o, i) => [o[i], o[i + 1], o[i + 2]], q4 = (o, i) => { const l = Math.hypot(o[i], o[i + 1], o[i + 2], o[i + 3]) || 1; return [o[i] / l, o[i + 1] / l, o[i + 2] / l, o[i + 3] / l]; };
/** The pose at a moment of a recording */
export function pose(a, t, loop = true) {
  const o = read(a, t, loop), P = stand(); P.hip = v3(o, 0); P.hq = q4(o, 3); P.spine = v3(o, 7); P.neck = v3(o, 10); for (const [s, i] of [['L', 13], ['R', 23]]) Object.assign(P[s], { p: v3(o, i), q: q4(o, i + 3), pole: v3(o, i + 7) }); for (const [s, i] of [['l', 33], ['r', 43]]) Object.assign(P[s], { p: v3(o, i), q: q4(o, i + 3), pole: v3(o, i + 7), yaw: 0, tilt: 0, toe: 0 }); return P;
}
export const length = (a) => a.length / WIDE / FPS;
