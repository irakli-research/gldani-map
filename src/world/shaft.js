// Where the lift of an entrance stands. In a file of its own, because the cards of the section Works ask for it in the light map too.
import { clamp } from '../util.js';

/** The shaft behind an entrance: in the middle of a tower, else a few metres inside the wall. Also the way out, to look from there */
export function shaft(b, g) {
  const R = b.rings[0]; let best = 1e9, n = [0, 1]; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 1) continue; const k = clamp(((g[0] - p[0]) * dx + (g[1] - p[1]) * dy) / (L * L), 0, 1), D = Math.hypot(p[0] + dx * k - g[0], p[1] + dy * k - g[1]); if (D < best) { best = D; n = [dy / L, -dx / L]; } }
  if (within(R, g[0] + n[0] * 2.5, g[1] + n[1] * 2.5)) n = [-n[0], -n[1]]; const tower = (b.info.stairs || 1) === 1 && b.floors > 10 && within(R, b.cx, b.cy), t = Math.min(4.6, (b.deep || 12) * 0.38); return { x: tower ? b.cx : g[0] - n[0] * t, y: tower ? b.cy : g[1] - n[1] * t, n };
}
const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
