// Lines and outlines are kept with few corners. Where several corners in a row turn the same way a little, a curve was meant: here it gets the corners that an arc through them has,
// so that kerbs, paint and the edges of streets look round from close by. What is straight, and every real corner, stays as it is.

const LOW = 0.02, HIGH = 0.62; // turns (radians) that belong to a curve
/** pts: [[x, y]...]; closed: an outline; most: how far (m) the curve may leave the straight piece, so that a long straight side between two bends stays straight */
export function curve(pts, closed = false, most = 0.16) {
  const n = pts.length; if (n < 4) return pts;
  const len = new Float64Array(n), dir = new Float64Array(n), turn = new Float64Array(n), E = closed ? n : n - 1; let any = 0;
  for (let i = 0; i < E; i++) { const p = pts[i], q = pts[(i + 1) % n], x = q[0] - p[0], y = q[1] - p[1]; len[i] = Math.hypot(x, y); dir[i] = Math.atan2(y, x); }
  for (let i = closed ? 0 : 1; i < E; i++) { let t = dir[i] - dir[(i + n - 1) % n]; if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI; const a = Math.abs(t); if (a > LOW && a < HIGH) { turn[i] = t; any++; } }
  if (any < 2) return pts;
  const bent = (i) => { if (i < 0 || i >= E) return false; const a = turn[i], b = turn[(i + 1) % n]; return a * b > 0 && len[i] > 0.25 && (len[i] * (Math.abs(a) + Math.abs(b))) / 16 <= most; }, out = [];
  for (let i = 0; i < n; i++) {
    out.push(pts[i]); if (!bent(i)) continue; const j = (i + 1) % n, h = (i + n - 1) % n, L = len[i];
    // direction of the curve at both ends: that of a circle through the corner and its neighbours, or of the straight side it ends in
    const a = turn[i] * (bent(h) ? L / (L + len[h]) : 1), b = turn[j] * (bent(j) ? L / (L + len[j]) : 1), sag = (L * (Math.abs(a) + Math.abs(b))) / 8, k = Math.min(Math.ceil(Math.sqrt(sag / 0.011)), 6); if (k < 2) continue;
    const p = pts[i], q = pts[j], x = q[0] - p[0], y = q[1] - p[1]; for (let m = 1; m < k; m++) { const s = m / k, o = s * (1 - s) * ((1 - s) * a + s * b); out.push([p[0] + x * s + y * o, p[1] + y * s - x * o]); }
  }
  return out;
}
