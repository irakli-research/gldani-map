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

/** Which long side of a row has the doors: the one a car can get to. -1: the side of its longest wall, 1: the one across. segs: the drives, from `drives` */
export function doorSide(b, R, segs) {
  const c = Math.cos(b.ax), s = Math.sin(b.ax), L = R.map(([x, y]) => [x * c + y * s, y * c - x * s]), A = L.map((p) => p[0]), D = L.map((p) => p[1]), a0 = Math.min(...A), a1 = Math.max(...A), d0 = Math.min(...D), d1 = Math.max(...D), near = segs.filter((q) => q[4] < b.bb[2] + 40 && q[5] > b.bb[0] - 40 && q[6] < b.bb[3] + 40 && q[7] > b.bb[1] - 40);
  const far = (d) => [0.2, 0.5, 0.8].reduce((m, t) => { const a = a0 + (a1 - a0) * t, x = a * c - d * s, y = a * s + d * c; return m + Math.min(40, ...near.map(([px, py, qx, qy]) => { const ux = qx - px, uy = qy - py, k = Math.max(0, Math.min(1, ((x - px) * ux + (y - py) * uy) / (ux * ux + uy * uy || 1))); return Math.hypot(x - px - ux * k, y - py - uy * k); })); }, 0);
  return far(d1 + 2) < far(d0 - 2) - 3 ? 1 : -1;
}
/** Drives and streets as pieces with their bounds: [x, y, x, y, x0, x1, y0, y1] */
export function drives(b) { const out = []; for (let i = 0, k = 0; i < b.r_n.length; k += b.r_n[i++]) if ((b.r_class[i] & 15) < 5) for (let j = k; j < k + b.r_n[i] - 1; j++) { const [x, y, e, f] = [0, 1, 2, 3].map((q) => b.r_xy[j * 2 + q] / 10); out.push([x, y, e, f, Math.min(x, e), Math.max(x, e), Math.min(y, f), Math.max(y, f)]); } return out; }

const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const LOW = 2.05, TALL = 0.8; // how high a garage is at its door at least, and by how much more the tallest are
/**
 * The garages of one row: [{ ring: roof [[x, y, z]], n: normal, colour, tin, sides: [[edge that shows a side, z of the neighbour's roof below it]], and for `iron.js`: h: its number from 0 to 1, door: -1, 1 or 0 for none,
 * g: ground at the door, walls: [edges on the outline of the row], first, last: whether it ends the row, key: its place in it, dir: way of the row }].
 * b: { id, ax: way of its longest wall, best: its length }, zt: top of the walls. With the ground, every garage stands at the height of the ground before its own door, so that a row on a slope goes down in steps
 */
export function roofs(b, R, zt, ground = null, side = -1) {
  const c = Math.cos(b.ax), s = Math.sin(b.ax), L = R.map(([x, y]) => [x * c + y * s, y * c - x * s]), A = L.map((p) => p[0]), D = L.map((p) => p[1]), a0 = Math.min(...A), a1 = Math.max(...A), d0 = Math.min(...D), d1 = Math.max(...D), na = Math.max(1, Math.round((a1 - a0) / WIDE)), nd = d1 - d0 > DEEP ? Math.max(2, Math.round((d1 - d0) / 6.2)) : 1, wa = (a1 - a0) / na, wd = (d1 - d0) / nd;
  const at = (a, d) => ground(a * c - d * s, a * s + d * c), doorOf = (j) => (nd === 1 ? side : j === 0 ? -1 : j === nd - 1 ? 1 : 0), known = new Map();
  const base = (i, j) => { const key = i * 64 + j; if (known.has(key)) return known.get(key); let q = [zt, zt]; if (ground) { const a = a0 + (i + 0.5) * wa, o = doorOf(j), lo = d0 + j * wd, d = o > 0 ? lo + wd : o < 0 ? lo : lo + wd / 2, g = at(a, d), top = Math.max(at(a, lo), at(a, lo + wd)); q = [Math.max(g + LOW, top + 0.8), g]; } known.set(key, q); return q; };
  const up = (i, j) => (i < 0 || j < 0 || i >= na || j >= nd ? -99 : base(i, j)[0] + 0.1 + (ground ? TALL * hash(b.id * 131 + i * 17 + j * 7919) ** 1.7 : 0.34 * hash(b.id * 131 + i * 17 + j * 7919))), out = [];
  for (let i = 0; i < na; i++) { const strip = na > 1 ? between(L, 0, a0 + i * wa, a0 + (i + 1) * wa) : L; if (strip.length < 3) continue;
    for (let j = 0; j < nd; j++) { const e0 = d0 + j * wd, e1 = e0 + wd, q = nd > 1 ? between(strip, 1, e0, e1) : strip; if (q.length < 3 || size(q) < 0.8) continue;
      const h = hash(b.id * 61 + i * 5381 + j * 977), [colour, tin] = roofOf(h), door = doorOf(j), back = door ? door > 0 : j % 2 > 0, k = (tin ? 0.05 : 0.02) * (back ? 1 : -1), ka = ground && tin ? (hash(b.id * 23 + i * 211 + j * 31) - 0.5) * 0.11 : 0, am = a0 + (i + 0.5) * wa, z = (d, a) => up(i, j) + k * (d - (back ? e0 : e1)) + ka * (a - am), l = Math.hypot(1, k, ka); // it falls away from its door, and no sheet of tin lies quite level
      const walls = [], sides = []; q.forEach((p, m) => { const r = q[(m + 1) % q.length], w = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, x = (p[0] + r[0]) / 2 + ((r[1] - p[1]) / w) * 0.12, y = (p[1] + r[1]) / 2 - ((r[0] - p[0]) / w) * 0.12; if (!inside(L, x, y)) { walls.push(m); return; } const ni = i + (Math.abs(r[0] - p[0]) < 1e-6 ? Math.sign(x - p[0]) : 0), nj = j + (Math.abs(r[0] - p[0]) < 1e-6 ? 0 : Math.sign(y - p[1])), low = up(ni, nj); if (up(i, j) > low || nj !== j) sides.push([m, low]); });
      out.push({ ring: q.map(([a, d]) => [a * c - d * s, a * s + d * c, z(d, a)]), n: [(s * k - c * ka) / l, (-c * k - s * ka) / l, 1 / l], colour, tin, sides, h, door, g: base(i, j)[1], walls, first: i === 0, last: i === na - 1, key: i * 64 + j, dir: [c, s] }); } }
  return out;
}
/** A colour in one number that a corner of the mesh can carry (15 bits, one more than the number, so that 0 is none) */
export const packed = (h) => { const v = parseInt(h.slice(1), 16), f = (o) => Math.round((((v >> o) & 255) / 255) * 31); return 1 + f(16) * 1024 + f(8) * 32 + f(0); };
/** The colour again, three parts from 0 to 1 */
export const open = (v) => [((v - 1) >> 10) / 31, (((v - 1) >> 5) & 31) / 31, ((v - 1) & 31) / 31];
