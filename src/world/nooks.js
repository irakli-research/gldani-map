/** How far (m) the building stands out in front of a wall at its two ends, as steps of WINGS: such a corner sees less of the sky. Both in one byte: 11 * start + end */
export const WINGS = [0, 0.5, 1, 1.8, 3, 5, 8, 13, 21, 34, 60];
export function nooks(r, i, d, n) {
  const N = r.length, far = (o, s) => { let w = 0; for (let k = 1; k < Math.min(N - 1, 6); k++) { const p = r[(((s > 0 ? i + 1 + k : i - k) % N) + N) % N], x = p[0] - o[0], y = p[1] - o[1], lat = (x * d[0] + y * d[1]) * s, out = x * n[0] + y * n[1]; if (lat < -0.6) break; w = Math.max(w, out - Math.max(lat, 0) * 0.8); } let q = 0; while (q < 10 && WINGS[q + 1] <= w) q++; return q; };
  return far(r[i], -1) * 11 + far(r[(i + 1) % N], 1);
}
