// People on foot in the amusement park and beside its fences: the map data has a few footways that run through what stands there, and leaves out most of the paths.
import { BARS, FLOOR, POOL, RIDES } from './funplace.js';

const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Pool, rides and the floor of the coaster: nobody walks there */
export const taken = (x, y) => inside(POOL, x, y) || inside(FLOOR, x, y) || RIDES.some(([[a, b], r]) => Math.hypot(x - a, y - b) < r);
/** Paths as they were built: from the gap in the west past the bees, round the round house, round the pool, over the square */
const PATHS = [
  [[-45.5, -142.5], [-38, -138.3], [-30, -136.7], [-26.6, -138], [-28.9, -143.8], [-31.4, -149.2], [-33.8, -152.6]],
  [[-28, -165.4], [-20, -164.6], [-14, -164.6], [-7, -163.8], [-2.2, -160], [-1.2, -153], [-1.6, -146.5], [-2.6, -141], [-1, -138.4], [2, -136.6]],
  [[-14, -164.6], [-16, -168], [-16.6, -173.5], [-17, -179], [-11.6, -181.2], [-5, -182.6], [2.6, -182.8], [8.3, -177.4], [9, -173], [10, -167], [11.7, -161.8], [14.4, -156], [15.8, -150.4], [14.6, -146.6], [10.6, -142.8], [5, -139.4], [2, -136.6]],
  [[3, -133], [4.4, -126], [5, -117], [10, -113], [19, -113.6], [25.4, -110.6], [27.4, -108]],
];
/** Footways of the map data that ran over lawns now fenced: [x, y] of their middles */
const SHUT = [[39, -114], [-35, -132], [-14, -131]];
/** Metres on the side of the street from the nearest fence, less than nothing inside the park; null far from every fence */
export const outside = (x, y) => { let best = null, m = 5; BARS.forEach((L, i) => { const s = i < 4 ? 1 : -1; for (let j = 0; j + 1 < L.length; j++) { const [[a, b], [c, e]] = [L[j], L[j + 1]], l = Math.hypot(c - a, e - b), t = ((x - a) * (c - a) + (y - b) * (e - b)) / l; if (t < -0.5 || t > l + 0.5) continue; const d = ((x - a) * (e - b) - (y - b) * (c - a)) / l, q = (i === 1 || i === 2 ? s : -s) * d; if (Math.abs(d) < m) { m = Math.abs(d); best = q; } } }); return best; };
/** Closes what leads through the rides, keeps the pavements outside the fences, adds the paths */
export function strolls(W) {
  for (const w of W.around(0, -130, 110)) {
    let through = 0; for (let s = 0; s < w.len; s += 0.5) if ([1, -1].some((e) => { const q = W.spot(w, s, e); return taken(q.x, q.y); })) through += 0.5;
    if (w.k > 0 && (through > 0.6 || SHUT.some(([x, y]) => { const q = w.at(w.len / 2); return Math.hypot(q.x - x, q.y - y) < 3; }))) { W.close(w); continue; }
    if (w.k < 2) for (let i = 0; i < w.n; i++) { const q = w.at((i / (w.n - 1)) * w.len), c = Math.cos(q.a), n = Math.sin(q.a), far = (d) => outside(q.x + n * d, q.y - c * d); for (const k of [0, 1]) { const d = w.off[i * 2 + k] / 20, f = far(d), want = k ? 0.4 : 0.75; if (f == null || f >= want || f < -4.5) continue; for (const s of [1, -1]) { let t = 0.05; while (t < 4.8 && (far(d + s * t) ?? -9) < want) t += 0.05; if (t < 4.8) { w.off[i * 2 + k] = Math.min(Math.max(Math.round((d + s * t) * 20), -127), 127); break; } } } }
  }
  for (const line of PATHS) W.way({ line, busy: 0.45 }); return W;
}
