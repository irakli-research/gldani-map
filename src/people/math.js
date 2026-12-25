// Vectors and turns (quaternions x, y, z, w) for the people's joints.
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(a[0], a[1], a[2]);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export const ONE = [0, 0, 0, 1];
export const axis = (n, t) => { const s = Math.sin(t / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(t / 2)]; };
export const by = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
export const back = (q) => [-q[0], -q[1], -q[2], q[3]];
export const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
export const slerp = (a, b, k) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1; if (d < 0) { d = -d; s = -1; } let p = 1 - k, q = k; if (d < 0.9995) { const t = Math.acos(d), n = Math.sin(t); p = Math.sin(p * t) / n; q = Math.sin(q * t) / n; } const o = [0, 1, 2, 3].map((i) => a[i] * p + b[i] * q * s), l = Math.hypot(...o); return o.map((v) => v / l); };
/** Pitch (nod, positive forward and down), roll (to the right), yaw (to the left) */
export const euler = (p = 0, r = 0, y = 0) => by(axis([0, 0, 1], y), by(axis([1, 0, 0], -p), axis([0, 1, 0], r)));
/** Turn that carries the frame (along a, hinge h) to (along b, hinge k) */
export const carry = (a, h, b, k) => { const F = (u, w) => { const x = unit(u), z = unit(sub(w, mul(x, dot(w, x)))); return [x, z, cross(x, z)]; }, A = F(a, h), B = F(b, k), m = (i, j) => A[0][j] * B[0][i] + A[1][j] * B[1][i] + A[2][j] * B[2][i]; return fromM(m(0, 0), m(0, 1), m(0, 2), m(1, 0), m(1, 1), m(1, 2), m(2, 0), m(2, 1), m(2, 2)); };
function fromM(a, b, c, d, e, f, g, h, i) { const t = a + e + i; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(h - f) / s, (c - g) / s, (d - b) / s, s / 4]; } else if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; q = [s / 4, (b + d) / s, (c + g) / s, (h - f) / s]; } else if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; q = [(b + d) / s, s / 4, (f + h) / s, (c - g) / s]; } else { const s = Math.sqrt(1 + i - a - e) * 2; q = [(c + g) / s, (f + h) / s, s / 4, (d - b) / s]; } return q; }
/** Part of a turn that goes round an axis */
export const about = (q, n) => { const d = dot(q, n), l = Math.hypot(d, q[3]) || 1; return 2 * Math.atan2(d / l, q[3] / l); };
export const flat = (a) => Math.atan2(Math.sin(a), Math.cos(a));
