// How far spots are from the outline of a ring, for many spots at once: which edges can be the nearest is worked out once for each square of the ground.
import { pip } from '../data.js';

/** Returns (x, y) => metres to the nearest edge of the ring, negative outside it. C: side of the squares */
export function outline(R, C = 12) {
  const S = new Map(), H = C * 0.7072, E = R.map((a, i) => { const b = R[(i + 1) % R.length], u = b[0] - a[0], v = b[1] - a[1]; return [a[0], a[1], u, v, 1 / (u * u + v * v || 1)]; });
  const far = ([ax, ay, u, v, w], x, y) => { const px = x - ax, py = y - ay, t = Math.min(Math.max((px * u + py * v) * w, 0), 1), dx = px - u * t, dy = py - v * t; return dx * dx + dy * dy; };
  const square = (i, j) => { const x = (i + 0.5) * C, y = (j + 0.5) * C, D = E.map((e) => Math.sqrt(far(e, x, y))), d = Math.min(...D); return { near: E.filter((_, k) => D[k] <= d + 2 * H), side: d > H ? (pip(R, x, y) ? 1 : -1) : 0 }; }; // side: the whole square lies in or out
  return (x, y) => { const i = Math.floor(x / C), j = Math.floor(y / C), k = i * 65536 + j; let s = S.get(k), q = 1e12; if (!s) S.set(k, (s = square(i, j))); for (const e of s.near) { const d = far(e, x, y); if (d < q) q = d; } return Math.sqrt(q) * (s.side || (pip(R, x, y) ? 1 : -1)); };
}
