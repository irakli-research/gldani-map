// Rows of garages in the yards. The map has a row as one outline; here it falls into single garages, about three metres wide, each with a roof of its own:
// a height, a slope and a sheet of tin, rusty, painted or grey, or a slab of concrete. Which garage has which roof is by rule; the shares of the colours were
// noted by eye from satellite pictures of 2022 and 2024.
import { hash } from '../util.js';

export const WIDE = 3, DEEP = 9; // a row deeper than that is two rows back to back, with doors on both sides
const TIN = [['#8f918f', 17], ['#a6a8a5', 16], ['#bdbeb9', 14], ['#797c7d', 8], ['#735447', 10], ['#836556', 7], ['#744a43', 5], ['#8a9a9e', 5], ['#a0a9aa', 5], ['#6e7b72', 2], ['#6a7484', 2]], SLAB = [['#8b867a', 6], ['#999285', 5]], ALL = TIN.reduce((s, q) => s + q[1], 0) + SLAB.reduce((s, q) => s + q[1], 0);
const roofOf = (h) => { let t = h * ALL; for (const [L, tin] of [[TIN, true], [SLAB, false]]) for (const [c, n] of L) if ((t -= n) < 0) return [c, tin]; return [TIN[0][0], true]; };
/** What of a ring lies between two lines across one axis */
export function between(ring, k, lo, hi) {
  for (const [at, s] of [[lo, 1], [hi, -1]]) { const out = []; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], a = (p[k] - at) * s, b = (q[k] - at) * s; if (a >= 0) out.push(p); if (a > 0 !== b > 0 && Math.abs(a - b) > 1e-9) { const t = a / (a - b), e = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; e[k] = at; out.push(e); } } ring = out; }
  return ring.filter((p, i, r) => { const q = r[(i + 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.02; });
}
const size = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);

/** The roofs of one row: [{ ring: [[x, y, z]], n: normal, colour, tin, sides: [index of an edge that shows a side] }]. b: { id, ax: way of its longest wall, best: its length }, zt: top of the walls */
export function roofs(b, R, zt) {
  const c = Math.cos(b.ax), s = Math.sin(b.ax), L = R.map(([x, y]) => [x * c + y * s, y * c - x * s]), A = L.map((p) => p[0]), D = L.map((p) => p[1]), a0 = Math.min(...A), a1 = Math.max(...A), d0 = Math.min(...D), d1 = Math.max(...D), na = Math.max(1, Math.round((a1 - a0) / WIDE)), nd = d1 - d0 > DEEP ? Math.max(2, Math.round((d1 - d0) / 6.2)) : 1, wa = (a1 - a0) / na, wd = (d1 - d0) / nd;
  const up = (i, j) => (i < 0 || j < 0 || i >= na || j >= nd ? -9 : 0.1 + 0.34 * hash(b.id * 131 + i * 17 + j * 7919)), out = [];
  for (let i = 0; i < na; i++) { const strip = na > 1 ? between(L, 0, a0 + i * wa, a0 + (i + 1) * wa) : L; if (strip.length < 3) continue;
    for (let j = 0; j < nd; j++) { const e0 = d0 + j * wd, e1 = e0 + wd, q = nd > 1 ? between(strip, 1, e0, e1) : strip; if (q.length < 3 || size(q) < 0.8) continue;
      const h = hash(b.id * 61 + i * 5381 + j * 977), [colour, tin] = roofOf(h), k = (tin ? 0.05 : 0.02) * (j % 2 ? 1 : -1), z = (d) => zt + up(i, j) + k * (d - (j % 2 ? e0 : e1)), l = Math.hypot(1, k); // it falls away from its door
      const cut = (p, r) => (Math.abs(p[0] - r[0]) < 1e-6 ? (Math.abs(p[0] - a0 - i * wa) < 1e-6 ? up(i - 1, j) : Math.abs(p[0] - a0 - (i + 1) * wa) < 1e-6 ? up(i + 1, j) : -9) : -9); // how high the neighbour stands behind this edge
      out.push({ ring: q.map(([a, d]) => [a * c - d * s, a * s + d * c, z(d)]), n: [(s * k) / l, (-c * k) / l, 1 / l], colour, tin, sides: q.map((_, m) => m).filter((m) => up(i, j) > cut(q[m], q[(m + 1) % q.length])) }); } }
  return out;
}
/** A colour in one number that a corner of the mesh can carry (15 bits, one more than the number, so that 0 is none) */
export const packed = (h) => { const v = parseInt(h.slice(1), 16), f = (o) => Math.round((((v >> o) & 255) / 255) * 31); return 1 + f(16) * 1024 + f(8) * 32 + f(0); };
/** The colour again, three parts from 0 to 1 */
export const open = (v) => [((v - 1) >> 10) / 31, (((v - 1) >> 5) & 31) / 31, ((v - 1) & 31) / 31];
