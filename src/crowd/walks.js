// Where people walk: pavements, footways, yards, steps and crossings as one network (pipeline/walks.py). Every stretch has two lines, one for each direction,
// that keep clear of walls, parked cars and trees.
import { wide } from '../rows/street.js';
import { Path } from '../traffic/net.js';
import { into } from '../sport/place.js';

export const PAVE = 0, SIDE = 1, FOOT = 2, YARD = 3, STEPS = 4, PATH = 5, CROSS = 6, HOP = 7;
const CELL = 24, key = (x, y) => Math.floor(x / CELL) * 8192 + Math.floor(y / CELL);

export class Walks {
  /** b: walks.bin.gz unpacked; meta: that of the board */
  constructor(b, { x0, y0 }) {
    const xy = (a, i) => { const x = a[i * 2] / 16 + x0; return [x, wide(x, a[i * 2 + 1] / 16 + y0)]; }; this.nodes = Array.from({ length: b.n_xy.length / 2 }, (_, i) => ({ i, p: xy(b.n_xy, i), ways: [] })); let v = 0, o = 0;
    this.ways = Array.from(b.e_k, (k, i) => {
      const P = Array.from({ length: b.e_c[i] }, () => xy(b.e_xy, v++)), n = b.e_s[i], w = Object.assign(new Path(P), { i, k, a: b.e_n[i * 2], b: b.e_n[i * 2 + 1], busy: b.e_b[i] / 100, x: b.e_x[i] === 65535 ? -1 : b.e_x[i], n, off: b.e_o.subarray(o * 2, (o + n) * 2) }); o += n; this.nodes[w.a].ways.push(w); this.nodes[w.b].ways.push(w); return w; });
    this.grid = new Map(); for (const w of this.ways) for (let s = 0; s <= w.len; s += 6) { const q = w.at(s), k = key(q.x, q.y); this.grid.has(k) || this.grid.set(k, []); const L = this.grid.get(k); L.at(-1)?.[0] === w && L.at(-1)[1] > s - 6.1 && L.at(-1)[2] === 1 ? (L.at(-1)[1] = s) : L.push([w, s, 0]); }
  }
  /** Leads the lines round fenced pitches; a stretch that would run right through one is closed. list: see src/sport/place.js */
  fenced(list) {
    for (const p of list) for (const w of this.around(p.x, p.y, Math.hypot(p.L, p.W) / 2 + 6)) {
      let through = 0; for (let i = 0; i < w.n; i++) { const q = w.at((i / (w.n - 1)) * w.len), c = Math.cos(q.a), n = Math.sin(q.a), deep = (d) => { const [u, v] = into(p, q.x + n * d, q.y - c * d); return Math.min(p.L / 2 - Math.abs(u), p.W / 2 - Math.abs(v)) > -0.4; };
        for (const k of [0, 1]) { const d = w.off[i * 2 + k] / 20; if (!deep(d)) continue; let t = 0.1; while (t < 2.4 && deep(d - t) && deep(d + t)) t += 0.1; if (t < 2.4) w.off[i * 2 + k] = Math.min(Math.max(Math.round((deep(d - t) ? d + t : d - t) * 20), -127), 127); else through += w.len / (w.n - 1) / 2; } }
      if (through > 2) this.close(w);
    } return this;
  }
  /** Ways up on footbridges in place of those that the map data leads over the street below. strip(x, y): is a spot on a bridge? routes: { line, dead }, joined to the nearest way on the ground; the far end of a dead one lies inside a building */
  high(routes, strip) {
    const under = () => { for (const w of new Set(routes.flatMap((r) => r.line.flatMap(([x, y]) => this.around(x, y, 40))))) { if (w.high || (w.k !== FOOT && w.k !== STEPS)) continue; let n = 0, m = 0; for (let s = 0; s <= w.len; s += 0.5) { const q = w.at(s); m++; if (strip(q.x, q.y)) n++; } if (n > m * 0.3) this.close(w); } }; under();
    for (const { line, dead } of routes) {
      const P = line.map((p) => [...p]), ends = [0, 1].map((e) => { const p = P.at(-e); if (e && dead) return this.corner(p); const q = this.near(...p, 22); if (!q) return null; const n = q.s < 1 ? this.nodes[q.w.a] : q.s > q.w.len - 1 ? this.nodes[q.w.b] : this.cut(q.w, q.s); e ? P.push([...n.p]) : P.unshift([...n.p]); return n; }), [a, b] = ends; if (a && b) this.add(P, { k: FOOT, a: a.i, b: b.i, busy: 0.5, x: -1, n: 2, off: Int8Array.from([10, -10, 10, -10]), high: true });
    } under(); return this;
  }
  /** One more way on the ground, joined at both ends to the nearest one; steps(x, y): where it goes over stairs */
  way({ line, busy }, steps = () => null) {
    const P = line.map((p) => [...p]), [a, b] = [0, 1].map((e) => { const p = P.at(-e), q = this.near(...p, 12); if (!q) return this.corner(p); const n = q.s < 1 ? this.nodes[q.w.a] : q.s > q.w.len - 1 ? this.nodes[q.w.b] : this.cut(q.w, q.s); e ? P.push([...n.p]) : P.unshift([...n.p]); return n; });
    const on = ([x, y]) => steps(x, y) != null; let from = 0, n = a; for (let i = 1; i < P.length; i++) { const k = on([(P[i][0] + P[i - 1][0]) / 2, (P[i][1] + P[i - 1][1]) / 2]), end = i === P.length - 1; if (!end && on([(P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2]) === k) continue; const m = end ? b : this.corner(P[i]); this.add(P.slice(from, i + 1), { k: k ? STEPS : FOOT, a: n.i, b: m.i, busy, x: -1, n: 2, off: Int8Array.from(k ? [7, -7, 7, -7] : [6, -9, 6, -9]) }); from = i; n = m; } return this;
  }
  corner(p) { const n = { i: this.nodes.length, p: [...p], ways: [] }; this.nodes.push(n); return n; }
  add(P, o) { const w = Object.assign(new Path(P), o, { i: this.ways.length }); this.ways.push(w); this.nodes[w.a].ways.push(w); this.nodes[w.b].ways.push(w); for (let s = 0; s <= w.len; s += 6) { const q = w.at(s), k = key(q.x, q.y); this.grid.has(k) || this.grid.set(k, []); this.grid.get(k).push([w, s, 0]); } return w; }
  /** A new corner s metres along a way, which becomes two */
  cut(w, s) {
    const q = w.at(s), n = this.corner([q.x, q.y]), i = w.L.findIndex((l) => l > s), off = (t) => { const f = Math.min(Math.max((t / w.len) * (w.n - 1), 0), w.n - 1.001), j = Math.floor(f); return [0, 1].map((k) => Math.round(w.off[j * 2 + k] + (w.off[j * 2 + 2 + k] - w.off[j * 2 + k]) * (f - j))); }; this.close(w);
    for (const [P, a, b, from, to] of [[[...w.P.slice(0, i), n.p], w.a, n.i, 0, s], [[n.p, ...w.P.slice(i)], n.i, w.b, s, w.len]]) { const m = Math.max(2, Math.round((to - from) / 2) + 1); this.add(P, { k: w.k, a, b, busy: w.was, x: w.x, n: m, off: Int8Array.from(Array.from({ length: m }, (_, k) => off(from + ((to - from) * k) / (m - 1))).flat()) }); } return n;
  }
  close(w) { w.was = w.busy; w.busy = 0; for (const i of [w.a, w.b]) { const n = this.nodes[i]; n.ways = n.ways.filter((q) => q !== w); } for (const [k, L] of this.grid) if (L.some((q) => q[0] === w)) this.grid.set(k, L.filter((q) => q[0] !== w)); }
  /** Place on a stretch: s metres along it, for someone going forward (dir 1) or back (-1), `lat` metres further to their right */
  spot(w, s, dir, lat = 0, o = {}) { w.at(s, o); const f = Math.min(Math.max((s / w.len) * (w.n - 1), 0), w.n - 1.001), i = Math.floor(f), k = dir > 0 ? 0 : 1, d = (w.off[i * 2 + k] + (w.off[i * 2 + 2 + k] - w.off[i * 2 + k]) * (f - i)) / 20 + lat * dir, c = Math.cos(o.a), n = Math.sin(o.a); o.x += n * d; o.y -= c * d; if (dir < 0) o.a += Math.PI; return o; }
  /** Stretches around a place */
  around(x, y, r) { const S = new Set(), m = Math.ceil(r / CELL); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (const q of this.grid.get(key(x + i * CELL, y + j * CELL)) || []) S.add(q[0]); return [...S]; }
  /** The nearest point of the network: { w, s, d } */
  near(x, y, r = 26, ok = () => true) { let best = null; for (const w of this.around(x, y, r)) { if (w.k >= CROSS || w.high || !ok(w)) continue; for (let s = 0; s <= w.len; s += 1.5) { const q = w.at(s), d = Math.hypot(q.x - x, q.y - y); if (d < (best ? best.d : r)) best = { w, s, d, x: q.x, y: q.y }; } } return best; }
}
