// Where people walk: pavements, footways, yards, steps and crossings as one network (pipeline/walks.py). Every stretch has two lines, one for each direction,
// that keep clear of walls, parked cars and trees.
import { Path } from '../traffic/net.js';

export const PAVE = 0, SIDE = 1, FOOT = 2, YARD = 3, STEPS = 4, PATH = 5, CROSS = 6, HOP = 7;
const CELL = 24, key = (x, y) => Math.floor(x / CELL) * 8192 + Math.floor(y / CELL);

export class Walks {
  /** b: walks.bin.gz unpacked; meta: that of the board */
  constructor(b, { x0, y0 }) {
    const xy = (a, i) => [a[i * 2] / 16 + x0, a[i * 2 + 1] / 16 + y0]; this.nodes = Array.from({ length: b.n_xy.length / 2 }, (_, i) => ({ i, p: xy(b.n_xy, i), ways: [] })); let v = 0, o = 0;
    this.ways = Array.from(b.e_k, (k, i) => {
      const P = Array.from({ length: b.e_c[i] }, () => xy(b.e_xy, v++)), n = b.e_s[i], w = Object.assign(new Path(P), { i, k, a: b.e_n[i * 2], b: b.e_n[i * 2 + 1], busy: b.e_b[i] / 100, x: b.e_x[i] === 65535 ? -1 : b.e_x[i], n, off: b.e_o.subarray(o * 2, (o + n) * 2) }); o += n; this.nodes[w.a].ways.push(w); this.nodes[w.b].ways.push(w); return w; });
    this.grid = new Map(); for (const w of this.ways) for (let s = 0; s <= w.len; s += 6) { const q = w.at(s), k = key(q.x, q.y); this.grid.has(k) || this.grid.set(k, []); const L = this.grid.get(k); L.at(-1)?.[0] === w && L.at(-1)[1] > s - 6.1 && L.at(-1)[2] === 1 ? (L.at(-1)[1] = s) : L.push([w, s, 0]); }
  }
  /** Place on a stretch: s metres along it, for someone going forward (dir 1) or back (-1), `lat` metres further to their right */
  spot(w, s, dir, lat = 0, o = {}) { w.at(s, o); const f = Math.min(Math.max((s / w.len) * (w.n - 1), 0), w.n - 1.001), i = Math.floor(f), k = dir > 0 ? 0 : 1, d = (w.off[i * 2 + k] + (w.off[i * 2 + 2 + k] - w.off[i * 2 + k]) * (f - i)) / 20 + lat * dir, c = Math.cos(o.a), n = Math.sin(o.a); o.x += n * d; o.y -= c * d; if (dir < 0) o.a += Math.PI; return o; }
  /** Stretches around a place */
  around(x, y, r) { const S = new Set(), m = Math.ceil(r / CELL); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (const q of this.grid.get(key(x + i * CELL, y + j * CELL)) || []) S.add(q[0]); return [...S]; }
  /** The nearest point of the network: { w, s, d } */
  near(x, y, r = 26, ok = () => true) { let best = null; for (const w of this.around(x, y, r)) { if (w.k >= CROSS || !ok(w)) continue; for (let s = 0; s <= w.len; s += 1.5) { const q = w.at(s), d = Math.hypot(q.x - x, q.y - y); if (d < (best ? best.d : r)) best = { w, s, d, x: q.x, y: q.y }; } } return best; }
}
