// The network of driving lanes: the mapped streets cut into lanes, joined by curves at every junction, with the places where cars have to stop.
import { beside, wide } from '../rows/street.js';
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
  if (f & BUS) { const r = w / 2 - (f & CYC ? 1.8 : 0.35), l = -(w / 2 - 3.85), m = r - l < 4 ? 1 : r - l < 8.6 ? 2 : 3, k = (r - l) / m; return { at: Array.from({ length: m }, (_, i) => r - k * (i + 0.5)), one: false }; }
  if (c === 3) { if (f & SLIM || w < 5) return { at: [0], one: true }; const p = f & LEFT ? 1 : f & RIGHT ? -1 : 0, m = (back ? -p : p) * 0.75; return { at: [f & ONE ? m : m + (w - (p ? 1.9 : 0.4)) / 4], one: false }; }
  const r = (w - 0.6) / 2 - (f & CYC ? 1.5 : 0); if (f & ONE) { const k = n || (w > 5.8 ? 2 : 1), l = -(w - 0.6) / 2, q = (r - l) / k; return { at: Array.from({ length: k }, (_, i) => r - (i + 0.5) * q), one: false }; } const k = Math.max(1, Math.floor((n || 2) / 2)), q = r / k; return { at: Array.from({ length: k }, (_, i) => r - (i + 0.5) * q), one: false };
}
/** Metres of lane between two junctions below which they count as one, and how far before the middle of a crossing cars stop */
const ROOM = 10, LINE = 3.8;
const SPEED = [13.6, 12.6, 11.2, 7.2];

/** Where along a way a crossing lies (its middle and the heading of its street), or null if the way does not lead over it */
function over(W, x, y, a, far) { let best = far, s = null; const o = {}; for (let q = 0; ; q += 1.5) { W.at(Math.min(q, W.len), o); const D = Math.hypot(o.x - x, o.y - y); if (D < best && Math.abs(Math.cos(o.a - a)) >= 0.8) { best = D; s = Math.min(q, W.len) + (x - o.x) * Math.cos(o.a) + (y - o.y) * Math.sin(o.a); } if (q >= W.len) return s; } }

/** bin: ways.bin.gz unpacked; meta: that of the board; signals: [x, y, heading, width] */
export function network(bin, { x0, y0 }, signals = [], cross = []) {
  const xy = (a, i) => { const x = a[i * 2] / 16 + x0; return [x, wide(x, a[i * 2 + 1] / 16 + y0)]; }, nodes = Array.from({ length: bin.n_rim.length }, (_, i) => ({ i, p: xy(bin.n_xy, i), rim: !!bin.n_rim[i], out: [], in: [], inner: [], conn: [], live: [], bus: [] })), dirs = [], segs = [];
  let v = 0; const E = Array.from({ length: bin.e_c.length }, (_, i) => { const P = []; for (let k = 0; k < bin.e_c[i]; k++) P.push(xy(bin.e_xy, v++)); const [c, w, n, f] = bin.e_t.subarray(i * 4, i * 4 + 4); return { i, a: bin.e_n[i * 2], b: bin.e_n[i * 2 + 1], P, c, w: w / 10, n, f: beside(P, f), len: new Path(P).len, cut: [0, 0] }; });
  // how far from the middle of a junction the lanes end
  const at = nodes.map(() => []); for (const e of E) { const h = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), near = (P) => { let i = 1; while (i < P.length - 1 && Math.hypot(P[i][0] - P[0][0], P[i][1] - P[0][1]) < 6) i++; return h(P[0], P[i]); }; at[e.a].push({ e, k: 0, h: near(e.P) }); at[e.b].push({ e, k: 1, h: near([...e.P].reverse()) }); }
  at.forEach((L, i) => { for (const q of L) { let t = nodes[i].rim ? 0 : 0.6; for (const o of L) { if (o === q) continue; const d = Math.abs(wrap(o.h - q.h)), s = Math.sin(d); if (L.length < 3) { if (d < 2.7) t = Math.max(t, 3 + 3 * (2.7 - d)); continue; } if (d > 0.45 && d < 2.75) t = Math.max(t, (o.e.w / 2 + 0.6 + Math.max(0, Math.cos(d)) * (q.e.w / 2)) / Math.max(s, 0.42) + 1.2); else if (d <= 0.45) t = Math.max(t, Math.min((o.e.w + q.e.w) / 2 / Math.max(Math.tan(d), 0.2) * 0.8, 16)); } q.e.cut[q.k] = Math.min(t, q.e.len * 0.42); } });
  // a street with the lights right at its junction runs up to them if all others go on from there, so that nobody crosses before them
  at.forEach((L, i) => { for (const q of L) if (L.length > 2 && L.every((o) => o === q || Math.abs(wrap(o.h - q.h)) > 2.2) && signals.some(([x, y, a]) => Math.hypot(x - nodes[i].p[0], y - nodes[i].p[1]) < 2.5 && Math.abs(Math.cos(a - q.h)) > 0.8)) q.e.cut[q.k] = Math.min(q.e.cut[q.k], 4); });
  // where a street only parts into its two directions, or two of them meet again, everybody has one way on and nobody is in the way of anybody
  const part = at.map((L) => { const to = L.filter((q) => !(q.e.f & ONE && q.k === 0)).map((q) => L.filter((o) => o.e !== q.e && !(o.e.f & ONE && o.k === 1) && Math.abs(wrap(o.h - q.h - Math.PI)) < 2.2)); return to.length > 1 && L.length > 2 && to.every((o) => o.length === 1) && new Set(to.map((o) => o[0])).size === to.length; });
  // where no car fits between two junctions they are one: whoever drives in has the way free right through it, and nobody has to wait in its middle.
  // Not so where the first only sends cars off one street and the lights of that street come after it: there they wait at the lights
  const come = (i, e) => at[i].filter((q) => q.e !== e && !(q.e.f & ONE && q.k === 0)), g = nodes.map((_, i) => i), root = (i) => (g[i] === i ? i : (g[i] = root(g[i])));
  for (const e of E) { if (nodes[e.a].rim || nodes[e.b].rim || e.len - e.cut[0] - e.cut[1] >= (part[e.a] || part[e.b] ? 5 : ROOM)) continue; if (e.f & ONE && come(e.a, e).length === 1) { const W = new Path(e.P), o = W.at(e.len / 2); if (signals.some(([x, y, a]) => { let b = 9; for (let q = 5; q < e.len - 5; q++) { W.at(q, o); if (Math.abs(Math.cos(o.a - a)) > 0.8) b = Math.min(b, Math.hypot(o.x - x, o.y - y)); } return b < 2; })) { e.cut[0] = 1; continue; } } e.inner = true; g[root(e.a)] = root(e.b); } for (const e of E) if (e.len < 40 && !nodes[e.a].rim && root(e.a) === root(e.b)) e.inner = true;
  for (const e of E) for (const back of e.f & ONE ? [0] : [0, 1]) {
    const L = lanes(e.c, e.w, e.n, e.f, back), P = piece(e.P, e.cut[0], e.len - e.cut[1]); if (back) P.reverse(); const d = { i: dirs.length, e, back, p: back ? e.b : e.a, q: back ? e.a : e.b, a: root(back ? e.b : e.a), b: root(back ? e.a : e.b), inner: !!e.inner, c: e.c, one: L.one && !(e.f & ONE), v: (e.f & SLIM ? 4.6 : SPEED[e.c]) * (e.c === 0 && e.w > 12 ? 1.1 : 1), busy: 0, lanes: [], stops: [], twin: null, ways: null, main: null }; // the last three are set later; named here so that all are of one shape
    d.lanes = L.at.map((o, k) => { const s = Object.assign(new Path(Math.abs(o) < 0.02 ? P : aside(P, o)), { i: segs.length, d, k, off: o, v: d.v, cars: [], ghosts: [], next: null, links: null, out: null }); segs.push(s); return s; }); dirs.push(d); if (d.inner) nodes[d.a].inner.push(d); else { nodes[d.a].out.push(d); nodes[d.b].in.push(d); }
  }
  for (const d of dirs) { const r = dirs.find((o) => o.e === d.e && o.back !== d.back); d.twin = r || null; }
  for (const n of nodes) n.free = n.in.length < 2 || (part[n.i] && !n.inner.length);
  // crossings: a stop line in front of each, on both sides
  const box = new Map(dirs.map((d) => { const r = d.e.w * 1.15 + 2, X = d.e.P.map((p) => p[0]), Y = d.e.P.map((p) => p[1]); return [d, [Math.min(...X) - r, Math.max(...X) + r, Math.min(...Y) - r, Math.max(...Y) + r]]; }));
  const line = (list, kind) => list.forEach(([x, y, a], id) => { for (const d of dirs) { if (d.inner) continue; const b = box.get(d); if (x < b[0] || x > b[1] || y < b[2] || y > b[3]) continue; const l = d.lanes[0], q = over(l, x, y, a, d.e.w * 0.62 + 1.5); if (q === null) continue; const s = Math.min(q - LINE, l.len - 0.3);
    // whoever leaves a junction lets the people at its edge cross, but does not stop there for the lights: they are red as long as the street that car came from has green
    if (kind === 'light' ? q > Math.min(18, l.len / 2) || nodes[d.a].in.filter((o) => o !== d.twin).length < 2 : !d.stops.some((o) => Math.abs(o.s - s) < 5)) d.stops.push({ s, id, kind }); } });
  line(signals, 'light'); const light = lights(signals), net = { nodes, dirs, segs, E, light, cross, nodesAt: at, zebra: cross.map(() => []) };
  for (const n of nodes) for (const d of n.rim ? [] : n.in) {
    // of two lights of one junction the first counts; where a street has none before the junction, those behind it do, and cars wait before the junction
    const l = d.lanes[0], e = l.at(l.len), own = d.stops.filter((q) => q.s > l.len - 30).sort((p, q) => p.s - q.s); if (own.length) { d.stops = d.stops.filter((q) => q === own[0] || !own.includes(q)); continue; } if (n.free) continue; let best = 45, id = -1;
    signals.forEach(([x, y, a], i) => { const c = Math.cos(e.a), s = Math.sin(e.a), u = (x - e.x) * c + (y - e.y) * s, v = (y - e.y) * c - (x - e.x) * s; if (u > 0 && u < best && Math.abs(v - l.off) < 5 && Math.abs(Math.cos(a - e.a)) > 0.7 && !n.out.some((o) => o.stops.some((q) => q.id === i))) { best = u; id = i; } }); if (id >= 0) d.stops.push({ s: l.len - 0.3, id, kind: 'light' });
  }
  line(cross, 'walk'); for (const d of dirs) { d.stops = d.stops.filter((q) => q.s > 1).sort((a, b) => a.s - b.s); for (const q of d.stops) if (q.kind === 'walk') for (const l of d.lanes) net.zebra[q.id].push([l, q.s]); }
  for (const n of nodes) if (n.free && n.in.length > 1) { const W = n.in.flatMap((d) => ways(net, d).filter((q) => Math.abs(q.t) < 2.5).flatMap((q) => d.lanes.map((l) => connect(net, l, q.o.lanes[Math.min(l.k, q.o.lanes.length - 1)])))); n.free = !W.some((a) => W.some((b) => a.from.d !== b.from.d && meet(a, b))); }
  return net;
}

/** Seconds of green in a round of 60 s: as much as the street that crosses, more, less */
const GREEN = [25, 32, 18];
/** Here a street ends and all its cars have to turn, so it gets the longer green although the other is as wide */
const ENDS = [[333.8, 1061.9]];
/** Signals of one junction work together: while one street has green the other has red, and the wider street has green for longer. Returns for each signal its shift in seconds in the common round, plus 60 or 120 for a longer or a shorter green */
export function lights(S) {
  const g = S.map((_, i) => i), root = (i) => (g[i] === i ? i : (g[i] = root(g[i]))); S.forEach((p, i) => S.forEach((q, j) => { if (j < i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 42) g[root(i)] = root(j); })); const J = new Map();
  const same = S.map((p, i) => { const r = root(i), o = J.get(r) || J.set(r, { a: p[2], w: [0, 0] }).get(r), k = Math.abs(Math.cos(p[2] - o.a)) > 0.72 ? 0 : 1; o.w[k] = Math.max(o.w[k], ENDS.some(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 2) ? 99 : p[3] || 0); return k; });
  return S.map((_, i) => { const r = root(i), [a, b] = J.get(r).w, k = !b || Math.abs(a - b) < 3 ? 0 : a > b ? 1 : 2, first = (r * 37) % 60; return same[i] ? ((first + 55 - GREEN[k]) % 60) + 60 * ((3 - k) % 3) : first + 60 * k; });
}
/** 0 green, 1 amber, 2 red */
export const green = (shift) => GREEN[Math.floor(shift / CYCLE)], colour = (t, shift) => { const p = (((t + shift) % CYCLE) + CYCLE) % CYCLE, g = green(shift); return p < g ? 0 : p < g + 3 ? 1 : 2; };

/** The streets on which one can leave the junction at the end of a street: [{ o: street, via: the short pieces between, t: how far one turns }] */
export function ways(net, d) {
  if (d.ways) return d.ways; const n = net.nodes[d.b], via = new Map([[d.q, []]]), a = d.lanes[0].at(d.lanes[0].len).a; for (const q of via.keys()) for (const i of n.inner) if (i.p === q && !via.has(i.q)) via.set(i.q, [...via.get(q), i]);
  return (d.ways = n.out.filter((o) => o !== d.twin && via.has(o.p)).map((o) => ({ o, via: via.get(o.p), t: wrap(o.lanes[0].at(0).a - a) })));
}
/** The way from a lane into a lane of the next street, made when it is first needed */
export function connect(net, s, t) {
  const had = (s.links ??= new Map()).get(t); if (had) return had; const P = [], a0 = s.at(s.len).a; let p = s.P.at(-1), a = a0, v = 99; const on = (l) => { const q = l.P[0], b = l.at(0).a, w = Math.abs(wrap(b - a)), B = bend(p, a, q, b); if (w >= 0.25) v = Math.min(v, clamp(Math.sqrt((2.3 * new Path(B).len) / w), 2.4, 12)); P.push(...(P.length ? B.slice(1) : B)); };
  for (const i of ways(net, s.d).find((q) => q.o === t.d)?.via || []) { const l = i.lanes[Math.min(t.k, i.lanes.length - 1)]; on(l); P.push(...l.P.slice(1)); p = l.P.at(-1); a = l.at(l.len).a; } on(t);
  const W = Object.assign(new Path(P), { conn: true, i: -1, from: s, to: t, node: net.nodes[s.d.b], turn: wrap(t.at(0).a - a0), cars: [], ghosts: [], hits: new Map(), d: s.d, stops: [] }); W.v = Math.min(Math.max(s.v, t.v), v);
  // people on a crossing that lies within the junction
  net.cross.forEach(([x, y, h, w], id) => { if (Math.hypot(x - p[0], y - p[1]) > 90 || [s, t].some((l) => l.d.stops.some((q) => q.kind === 'walk' && q.id === id))) return; const q = over(W, x, y, h, w * 0.62 + 1.5); if (q !== null && q > LINE && q < W.len + LINE) { W.stops.push({ s: q - LINE, id, kind: 'walk' }); net.zebra[id].push([W, q - LINE]); } });
  s.links.set(t, W); (s.out ??= []).push(W); /* the same ways as a list, in the order they were made: a step goes through it without making anything */ W.node.conn.push(W); return W;
}
/** How far the tail of a car on the way A has to be along it until it is out of the way of B, 0 if the two never come closer than a car is wide. Ways out of the same lane do not count, nor those of lanes side by side: there the cars follow each other */
export function meet(A, B) {
  if (A === B || A.from === B.from || (A.from.d === B.from.d && A.to.d === B.to.d && (A.from.k - B.from.k) * (A.to.k - B.to.k) >= 0)) return 0; if (A.hits.has(B)) return A.hits.get(B); let u = 0, v = 0; const p = {}, q = {};
  for (let i = 0; i <= A.len; i += 1.1) { A.at(i, p); for (let j = 0; j <= B.len; j += 1.1) { B.at(j, q); if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < (Math.cos(p.a - q.a) > 0.94 ? 4 : 5.2)) { u = Math.max(u, i + 0.6); v = Math.max(v, j + 0.6); } } } if (A.to === B.to) { u = A.len; v = B.len; } A.hits.set(B, u); B.hits.set(A, v); return u;
}
