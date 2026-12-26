// How long waves cross a lake: they run slower in the shallows, so their crests turn towards the shore and wrap round every point of land.
// `phases` finds the way that the crests have come (metres in deep water) for three directions near that of the wind; the shader draws waves along it.

export const SPREAD = [-0.42, 0.06, 0.5], SHOAL = 75, SLOW = 0.42;
/** Speed of a wave d metres from the shore, 1 over deep water. Land (d < 0) counts as shallows and, further in, as open water, so that waves reach the lake evenly */
export const speed = (d) => { const t = Math.min(Math.max(d, -d - 25, 0) / SHOAL, 1); return SLOW + (1 - SLOW) * t * t * (3 - 2 * t); };

/** Distance from the shore for every spot of an n by m grid with cells of s metres from x0, y0; negative on land */
export function shoreline(ring, x0, y0, s, n, m) {
  const D = new Float32Array(n * m), E = ring.map((a, i) => { const b = ring[(i + 1) % ring.length], u = b[0] - a[0], v = b[1] - a[1]; return [a[0], a[1], u, v, 1 / (u * u + v * v || 1)]; });
  for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { const x = x0 + i * s, y = y0 + j * s; let best = 1e12, c = false; for (const [ax, ay, u, v, w] of E) { const px = x - ax, py = y - ay, t = Math.min(Math.max((px * u + py * v) * w, 0), 1), dx = px - u * t, dy = py - v * t, d = dx * dx + dy * dy; if (d < best) best = d; if (ay > y !== ay + v > y && x < ax + (u * (y - ay)) / v) c = !c; } D[k] = c ? Math.sqrt(best) : -Math.sqrt(best); }
  return D;
}

/** What a wave towards angle a has behind it at every spot, less what it would have over deep water */
export function phases(D, s, n, m, a) {
  const cx = Math.cos(a), cy = Math.sin(a), T = new Float32Array(n * m).fill(1e9), q = (i, j) => (i * cx + j * cy) * s, slow = Float32Array.from(D, (d) => s / speed(d));
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if ((i === 0 && cx > 0) || (i === n - 1 && cx < 0) || (j === 0 && cy > 0) || (j === m - 1 && cy < 0)) T[j * n + i] = q(i, j);
  for (let r = 0; r < 8; r++) { const rx = r & 1, ry = r & 2; for (let b = 0; b < m; b++) { const j = ry ? m - 1 - b : b; for (let c = 0; c < n; c++) { const i = rx ? n - 1 - c : c, k = j * n + i, u = Math.min(i ? T[k - 1] : 1e9, i < n - 1 ? T[k + 1] : 1e9), v = Math.min(j ? T[k - n] : 1e9, j < m - 1 ? T[k + n] : 1e9), f = slow[k], g = u - v, t = Math.abs(g) >= f ? Math.min(u, v) + f : (u + v + Math.sqrt(2 * f * f - g * g)) / 2; if (t < T[k]) T[k] = t; } } }
  for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) T[k] -= q(i, j);
  // crests from both sides of a point of land meet in a sharp fold; soften it
  const B = new Float32Array(T.length); for (let r = 0; r < 2; r++) { for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) B[k] = (T[k] * 2 + T[i ? k - 1 : k] + T[i < n - 1 ? k + 1 : k] + T[j ? k - n : k] + T[j < m - 1 ? k + n : k]) / 6; T.set(B); }
  return T;
}
