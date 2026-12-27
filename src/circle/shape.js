// The monument on the traffic circle as one solid form: two hands on joined wrists that hold a pomegranate, given by distances, and its surface.
// Shaped by eye after a photograph. x to the right and y away for somebody who faces it from the west, z up from the pedestal, in metres.
const { min, max, hypot, sqrt, cos, sin, abs, exp, atan2, PI } = Math, mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(max(v, a), b);
/** Union of two forms that flow into one another over k metres */
const melt = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
/** Rod from a to b with the radii r0 and r1 */
const rod = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)); return hypot(px - dx * t, py - dy * t, pz - dz * t) - mix(r0, r1, t); };
/** A finger: its joints from the knuckle to the tip */
const finger = (x, y, z, P, r) => { let d = 9; for (let i = 0; i + 1 < P.length; i++) d = melt(d, rod(x, y, z, P[i], P[i + 1], r[i], r[i + 1]), 0.045); return d; };

/** The hand in front on the left, seen from its back: index, middle, ring and little finger, then the thumb; and the one on the right, seen from its edge */
const A = { arm: [[-0.25, -0.02, -0.12], [-0.21, -0.05, 1.14]], r: [0.37, 0.285], fingers: [[[-0.75, -0.17, 1.60], [-0.86, -0.13, 1.86], [-0.88, -0.09, 2.06], [-0.84, -0.05, 2.24]], [[-0.66, -0.25, 1.66], [-0.73, -0.24, 1.96], [-0.73, -0.20, 2.18], [-0.67, -0.14, 2.38]], [[-0.55, -0.32, 1.68], [-0.59, -0.34, 1.99], [-0.58, -0.32, 2.22], [-0.51, -0.26, 2.42]], [[-0.42, -0.37, 1.64], [-0.43, -0.43, 1.92], [-0.41, -0.43, 2.12], [-0.36, -0.40, 2.31]]], thumb: [[-0.60, -0.10, 1.32], [-0.82, -0.03, 1.44], [-0.94, 0.02, 1.53], [-1.03, 0.05, 1.61]], heel: [-0.31, -0.12, 1.22] };
const B = { arm: [[0.3, 0.04, -0.12], [0.22, 0.05, 1.14]], r: [0.345, 0.265], fingers: [[[0.58, 0.29, 1.56], [0.72, 0.33, 1.84], [0.73, 0.33, 2.05], [0.65, 0.29, 2.24]], [[0.61, 0.12, 1.6], [0.76, 0.14, 1.91], [0.77, 0.14, 2.14], [0.68, 0.12, 2.36]], [[0.6, -0.06, 1.6], [0.75, -0.07, 1.91], [0.75, -0.07, 2.13], [0.66, -0.07, 2.35]], [[0.55, -0.23, 1.56], [0.69, -0.27, 1.83], [0.7, -0.27, 2.02], [0.62, -0.25, 2.2]]], thumb: [[0.4, 0.22, 1.32], [0.36, 0.44, 1.48], [0.31, 0.54, 1.62], [0.25, 0.57, 1.76]], heel: [0.34, 0.04, 1.22] };
const thick = [0.096, 0.09, 0.083, 0.068];
function hand(x, y, z, H) {
  let palm = 9; H.fingers.forEach((P, i) => { palm = melt(palm, rod(x, y, z, H.heel, P[0], 0.15, 0.098), 0.1); }); palm = melt(palm, rod(x, y, z, H.heel, H.thumb[0], 0.15, 0.12), 0.1);
  let d = 9; H.fingers.forEach((P, i) => { const s = [0.97, 1.02, 1, 0.9][i]; d = min(d, finger(x, y, z, P, thick.map((r) => r * s))); }); d = melt(d, finger(x, y, z, H.thumb, [0.105, 0.095, 0.082, 0.062]), 0.05); d = melt(palm, d, 0.07);
  return melt(d, rod(x, y, z, H.arm[0], H.arm[1], H.r[0], H.r[1]), 0.16);
}
const FRUIT = [0.09, 0.01, 1.86], R = 0.47;
/** The fruit: a round body with soft ribs and a deep seam in front, and an open crown whose lobes lean outward */
function fruit(x, y, z) {
  const dx = x - FRUIT[0], dy = y - FRUIT[1], dz = (z - FRUIT[2]) / 1.1, r = hypot(dx, dy, dz), a = atan2(dy, dx), flat = hypot(dx, dy) / max(r, 1e-6); let d = r - R * (1 + 0.022 * cos(a * 6 + 0.9) * flat * flat + 0.05 * exp(-((dz - 0.36) ** 2) / 0.02) * flat); const s = (a + PI / 2 + 0.12) / 0.09; const s2 = (a + PI / 2 - 0.42) / 0.11; d += (0.045 * exp(-s * s) + 0.022 * exp(-s2 * s2)) * flat;
  const u = z - 2.22, cx = x - mix(FRUIT[0] - 0.03, -0.03, clamp(u / 0.65)), cy = y - 0.01, q = hypot(cx, cy), w = atan2(cy, cx), lobe = 0.5 + 0.5 * cos(w * 5 + 0.5), high = 0.5 + 0.15 * sqrt(lobe), wide = 0.235 + 0.055 * clamp(u / 0.65) ** 1.6 + 0.022 * lobe, shell = max(abs(q - wide + 0.035) - mix(0.07, 0.042, clamp(u / 0.65)), u - high, -u - 0.1), root = max(q - 0.24, abs(u - 0.06) - 0.18);
  return melt(melt(d, root, 0.14), shell, 0.06);
}
/** Traces of the trowel */
const rough = (x, y, z) => 0.006 * (sin(x * 17 + 3 * sin(z * 5)) * sin(y * 19 + 2 * sin(x * 7)) + 0.7 * sin(z * 13 + 2.5 * sin(y * 9 + x * 6)));
/** [distance, what is nearest: 0 the hands, 1 the fruit] */
export function form(x, y, z) { const h = melt(hand(x, y, z, A), hand(x, y, z, B), 0.03), f = fruit(x, y, z), t = rough(x, y, z); return f < h ? [f + t * 1.5, 1] : [h + t, 0]; }
export const BOX = [[-1.2, -0.7, -0.03], [1.0, 0.8, 3.0]];

/** The surface as a net of squares with cells of the given size: { p, n, m, o, i } (places, normals, what it is, how open to the sky, triangles) */
export function net(cell, at = form, box = BOX) {
  const [lo, hi] = box, N = lo.map((v, k) => Math.ceil((hi[k] - v) / cell) + 1), id = (i, j, k) => i + N[0] * (j + N[1] * k), D = new Float32Array(N[0] * N[1] * N[2]); for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) D[id(i, j, k)] = at(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell)[0];
  const p = [], n = [], m = [], o = [], t = [], V = new Int32Array(D.length).fill(-1), C = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k + 1 < N[2]; k++) for (let j = 0; j + 1 < N[1]; j++) for (let i = 0; i + 1 < N[0]; i++) {
    const d = C.map(([a, b, c]) => D[id(i + a, j + b, k + c)]); let s = [0, 0, 0], q = 0; for (const [a, b] of E) if (d[a] < 0 !== d[b] < 0) { const u = d[a] / (d[a] - d[b]); for (let e = 0; e < 3; e++) s[e] += mix(C[a][e], C[b][e], u); q++; } if (!q) continue;
    let v = s.map((w, e) => lo[e] + ([i, j, k][e] + w / q) * cell); const e = cell * 0.35, G = (x, y, z) => { const g = [at(x + e, y, z)[0] - at(x - e, y, z)[0], at(x, y + e, z)[0] - at(x, y - e, z)[0], at(x, y, z + e)[0] - at(x, y, z - e)[0]], l = hypot(...g) || 1; return g.map((w) => w / l); }, g = G(...v), f = at(...v); v = v.map((w, e) => w - g[e] * clamp(f[0], -cell * 0.6, cell * 0.6)); const h = G(...v);
    let open = 1; for (const r of [0.05, 0.12, 0.26, 0.5]) open -= (max(r - at(v[0] + h[0] * r, v[1] + h[1] * r, v[2] + h[2] * r + r * 0.3)[0] , 0) / r) * 0.24; V[id(i, j, k)] = p.length / 3; p.push(...v); n.push(...h); m.push(f[1]); o.push(clamp(open, 0.12, 1));
  }
  const quad = (a, b, c, d, out) => { if (min(a, b, c, d) < 0) return; out ? t.push(a, b, c, a, c, d) : t.push(a, c, b, a, d, c); };
  for (let k = 0; k + 1 < N[2]; k++) for (let j = 0; j + 1 < N[1]; j++) for (let i = 0; i + 1 < N[0]; i++) { const s = D[id(i, j, k)] < 0; if (j && k && s !== D[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], s); if (i && k && s !== D[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], s); if (i && j && s !== D[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], s); }
  return { p, n, m, o, i: t };
}
