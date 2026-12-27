// The network of driving lanes: the mapped streets cut into lanes, joined by curves at every junction, with the places where cars have to stop.
import { wide } from '../rows/street.js';
import { clamp } from '../util.js';

export const ONE = 1, BUS = 2, CYC = 4, SLIM = 8, BRIDGE = 16, LEFT = 32, RIGHT = 64, CYCLE = 60;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/** A way to drive along: points and the distance to each. at(s) gives place and heading, also a little beyond both ends */
export class Path {
  constructor(P) { this.P = P; const n = P.length, L = (this.L = new Float32Array(n)); for (let i = 1; i < n; i++) L[i] = L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); this.len = L[n - 1]; }
  at(s, o = {}) { const { P, L } = this, n = P.length; let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? (a = m) : (b = m); } const p = P[a], q = P[a + 1], l = L[a + 1] - L[a] || 1e-6, t = (s - L[a]) / l; o.x = p[0] + (q[0] - p[0]) * t; o.y = p[1] + (q[1] - p[1]) * t; o.a = Math.atan2(q[1] - p[1], q[0] - p[0]); return o; }
}
/** Part of a line between two distances from its start */
function piece(P, a, b) { const W = new Path(P), o = [W.at(a)].map((q) => [q.x, q.y]); for (let i = 1; i < P.length - 1; i++) if (W.L[i] > a + 0.05 && W.L[i] < b - 0.05) o.push(P[i]); const e = W.at(b); o.push([e.x, e.y]); return o; }
/** The line moved to its right by d metres */
export function aside(P, d) { const n = P.length; return P.map((p, i) => { const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, n - 1)], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1; let x = (i ? u[0] / lu : 0) + (i < n - 1 ? v[0] / lv : 0), y = (i ? u[1] / lu : 0) + (i < n - 1 ? v[1] / lv : 0); const l = Math.hypot(x, y) || 1; x /= l; y /= l; const c = i && i < n - 1 ? Math.max((u[0] * x + u[1] * y) / lu, 0.5) : 1; return [p[0] + (y * d) / c, p[1] - (x * d) / c]; }); }
/** Curve from one place and heading to another */
export function bend(p, a, q, b) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), turn = Math.abs(wrap(b - a)), k = d * (turn > 2.4 ? 0.75 : 0.36), A = [p[0] + Math.cos(a) * k, p[1] + Math.sin(a) * k], B = [q[0] - Math.cos(b) * k, q[1] - Math.sin(b) * k], n = Math.max(3, Math.ceil(d / 1.6)), o = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([0, 1].map((e) => u * u * u * p[e] + 3 * u * u * t * A[e] + 3 * u * t * t * B[e] + t * t * t * q[e])); } return o; }

/** Where the lanes of one direction lie, metres to the right of the middle line, the outer lane first. one: only one car fits, so nobody may come the other way. In lanes with houses cars are parked on one side, and the driving lanes keep to the other */
export function lanes(c, w, n, f, back = 0) {
  if (f & BUS) { const r = w / 2 - (f & CYC ? 1.8 : 0.35), l = -(w / 2 - 3.85), k = (r - l) / 2; return { at: [r - k / 2, r - k * 1.5], one: false }; }
  if (c === 3) { if (f & SLIM || w < 5) return { at: [0], one: true }; const p = f & LEFT ? 1 : f & RIGHT ? -1 : 0, m = (back ? -p : p) * 0.75; return { at: [f & ONE ? m : m + (w - (p ? 1.9 : 0.4)) / 4], one: false }; }
  const r = (w - 0.6) / 2 - (f & CYC ? 1.5 : 0); if (f & ONE) { const k = n || (w > 5.8 ? 2 : 1), l = -(w - 0.6) / 2, q = (r - l) / k; return { at: Array.from({ length: k }, (_, i) => r - (i + 0.5) * q), one: false }; } const k = Math.max(1, Math.floor((n || 2) / 2)), q = r / k; return { at: Array.from({ length: k }, (_, i) => r - (i + 0.5) * q), one: false };
}
const SPEED = [13.6, 12.6, 11.2, 7.2];

/** bin: ways.bin.gz unpacked; meta: that of the board; signals: [x, y, heading, width] */
export function network(bin, { x0, y0 }, signals = [], cross = []) {
  const xy = (a, i) => { const x = a[i * 2] / 16 + x0; return [x, wide(x, a[i * 2 + 1] / 16 + y0)]; }, nodes = Array.from({ length: bin.n_rim.length }, (_, i) => ({ i, p: xy(bin.n_xy, i), rim: !!bin.n_rim[i], out: [], in: [], conn: [], live: [] })), dirs = [], segs = [];
  let v = 0; const E = Array.from({ length: bin.e_c.length }, (_, i) => { const P = []; for (let k = 0; k < bin.e_c[i]; k++) P.push(xy(bin.e_xy, v++)); const [c, w, n, f] = bin.e_t.subarray(i * 4, i * 4 + 4); return { i, a: bin.e_n[i * 2], b: bin.e_n[i * 2 + 1], P, c, w: w / 10, n, f, len: new Path(P).len, cut: [0, 0] }; });
  // how far from the middle of a junction the lanes end
  const at = nodes.map(() => []); for (const e of E) { const h = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), near = (P) => { let i = 1; while (i < P.length - 1 && Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]) < 6) i++; return h(P[0], P[i]); }; at[e.a].push({ e, k: 0, h: near(e.P) }); at[e.b].push({ e, k: 1, h: near([...e.P].reverse()) }); }
  at.forEach((L, i) => { for (const q of L) { let t = nodes[i].rim ? 0 : 0.6; for (const o of L) { if (o === q) continue; const d = Math.abs(wrap(o.h - q.h)), s = Math.sin(d); if (L.length < 3) { if (d < 2.7) t = Math.max(t, 3 + 3 * (2.7 - d)); continue; } if (d > 0.45 && d < 2.75) t = Math.max(t, (o.e.w / 2 + 0.6 + Math.max(0, Math.cos(d)) * (q.e.w / 2)) / Math.max(s, 0.42) + 1.2); else if (d <= 0.45) t = Math.max(t, Math.min((o.e.w + q.e.w) / 2 / Math.max(Math.tan(d), 0.2) * 0.8, 16)); } q.e.cut[q.k] = Math.min(t, q.e.len * 0.42); } });
  for (const e of E) for (const back of e.f & ONE ? [0] : [0, 1]) {
    const L = lanes(e.c, e.w, e.n, e.f, back), P = piece(e.P, e.cut[0], e.len - e.cut[1]); if (back) P.reverse(); const d = { i: dirs.length, e, back, a: back ? e.b : e.a, b: back ? e.a : e.b, c: e.c, one: L.one && !(e.f & ONE), v: (e.f & SLIM ? 4.6 : SPEED[e.c]) * (e.c === 0 && e.w > 12 ? 1.1 : 1), busy: 0, lanes: [], stops: [] };
    d.lanes = L.at.map((o, k) => { const s = Object.assign(new Path(Math.abs(o) < 0.02 ? P : aside(P, o)), { i: segs.length, d, k, off: o, v: d.v, cars: [], ghosts: [], next: null }); segs.push(s); return s; }); dirs.push(d); nodes[d.a].out.push(d); nodes[d.b].in.push(d);
  }
  for (const d of dirs) { const r = dirs.find((o) => o.e === d.e && o.back !== d.back); d.twin = r || null; }
  // crossings: a stop line in front of each, on both sides
  const box = new Map(dirs.map((d) => { const r = d.e.w * 1.15 + 2, X = d.e.P.map((p) => p[0]), Y = d.e.P.map((p) => p[1]); return [d, [Math.min(...X) - r, Math.max(...X) + r, Math.min(...Y) - r, Math.max(...Y) + r]]; }));
  const line = (list, kind) => list.forEach(([x, y, a], id) => { for (const d of dirs) { const b = box.get(d); if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) continue; const s = d.lanes[0]; let best = 1e9, bs = 0; for (let q = 0; q <= s.len; q += 1.5) { const o = s.at(q), D = Math.hypot(o.x - x, o.y - y); if (D < best) { best = D; bs = q; } } if (best > d.e.w * 0.62 + 1.5) continue; const o = s.at(bs), al = Math.abs(Math.cos(o.a - a)); if (al < 0.8) continue; if (kind === 'light') d.stops.push({ s: bs - 3.8, id, kind }); else if (!d.stops.some((q) => Math.abs(q.s - (bs - 3.8)) < 5)) d.stops.push({ s: bs - 3.8, id, kind }); } }); line(signals, 'light'); line(cross, 'walk'); for (const d of dirs) d.stops = d.stops.filter((q) => q.s > 1).sort((a, b) => a.s - b.s);
  return { nodes, dirs, segs, E, light: lights(signals), nodesAt: at };
}

/** Signals of one junction work together: while one street has green the other has red. Returns the shift in seconds of each signal in the common round of 60 s */
export function lights(S) {
  const g = S.map((_, i) => i), root = (i) => (g[i] === i ? i : (g[i] = root(g[i]))); S.forEach((p, i) => S.forEach((q, j) => { if (j < i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 42) g[root(i)] = root(j); })); const first = new Map(); return S.map((p, i) => { const r = root(i); if (!first.has(r)) first.set(r, p[2]); const same = Math.abs(Math.cos(p[2] - first.get(r))) > 0.72; return (((r * 37) % 60) + (same ? 0 : 30)) % 60; });
}
/** 0 green, 1 amber, 2 red */
export const colour = (t, shift) => { const p = (((t + shift) % CYCLE) + CYCLE) % CYCLE; return p < 25 ? 0 : p < 28 ? 1 : p < 58 ? 2 : 2; };

/** The curve from a lane into a lane of the next street, made when it is first needed */
export function connect(net, s, t) {
  const n = net.nodes[s.d.b]; s.links ??= new Map(); if (s.links.has(t)) return s.links.get(t); const p = s.P.at(-1), a = s.at(s.len).a, q = t.P[0], b = t.at(0).a, turn = wrap(b - a), W = Object.assign(new Path(bend(p, a, q, b)), { conn: true, i: -1, from: s, to: t, node: n, turn, cars: [], ghosts: [], hits: new Map(), d: s.d }); W.v = Math.min(Math.max(s.v, t.v), Math.abs(turn) < 0.25 ? 99 : clamp(Math.sqrt((2.3 * W.len) / Math.abs(turn)), 2.4, 12)); s.links.set(t, W); n.conn.push(W); return W;
}
/** Do two curves of one junction come closer than a car is wide? Curves out of the same lane do not count: there the cars follow each other */
export function meet(A, B) { if (A === B || A.from === B.from) return false; if (A.hits.has(B)) return A.hits.get(B); let r = A.to === B.to; for (let i = 0; !r && i <= A.len; i += 1.1) { const p = A.at(i); for (let j = 0; j <= B.len; j += 1.1) { const q = B.at(j); if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < 5.2) { r = true; break; } } } A.hits.set(B, r); B.hits.set(A, r); return r; }
