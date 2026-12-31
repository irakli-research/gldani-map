// Which streets freeze first, and how gritting trucks get to them: slope from the height map, shade in January from the buildings, bus lines from the timetable.
import { meets } from '../flat/measure.js';
import { path } from './sun.js';

export const PIECE = 60, PACE = 25, LINK = 35; /* metres of a piece; km/h while it grits, and on the way */
/** What counts, points of 100: a slope of so many percent, no sun, so many bus lines are full marks */
export const WEIGHT = { slope: 50, shade: 25, bus: 25 }, FULL = { slope: 9, bus: 6 }, FIRST = 48, NEXT = 30;
const key = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;

/** The streets as a net of points: nodes with their neighbours, and pieces of about PIECE metres */
export function net({ bin: b, ground }) {
  const id = new Map(), P = [], to = [], node = (p) => { const k = key(p); let i = id.get(k); if (i == null) { id.set(k, (i = P.length)); P.push([p[0], p[1]]); to.push([]); } return i; }, lines = [];
  for (let i = 0, v = 0; i < b.r_n.length; v += b.r_n[i++]) { if ((b.r_class[i] & 15) > 3) continue; const L = Array.from({ length: b.r_n[i] }, (_, j) => node([b.r_xy[(v + j) * 2] / 10, b.r_xy[(v + j) * 2 + 1] / 10])).filter((q, j, a) => !j || q !== a[j - 1]); if (L.length > 1) lines.push({ L, w: b.r_w[i] / 10, c: b.r_class[i] & 15, high: b.r_class[i] >> 4 & 1 }); }
  const len = (a, c) => Math.hypot(P[a][0] - P[c][0], P[a][1] - P[c][1]); for (const { L } of lines) for (let j = 1; j < L.length; j++) { const d = len(L[j - 1], L[j]); to[L[j - 1]].push([L[j], d]); to[L[j]].push([L[j - 1], d]); }
  join(P, to, len); const pieces = []; for (const q of lines) { let cut = [q.L[0]], s = 0; const all = q.L.slice(1).reduce((a, v, j) => a + len(q.L[j], v), 0), n = Math.max(1, Math.round(all / PIECE)); for (let j = 1; j < q.L.length; j++) { s += len(q.L[j - 1], q.L[j]); cut.push(q.L[j]); if (s >= all / n - 1 || j === q.L.length - 1) { pieces.push({ L: cut, len: s, w: q.w, c: q.c }); cut = [q.L[j]]; s = 0; } } }
  for (const q of pieces) { const a = P[q.L[0]], c = P[q.L.at(-1)], m = P[q.L[q.L.length >> 1]]; q.x = q.L.length > 2 ? m[0] : (a[0] + c[0]) / 2; q.y = q.L.length > 2 ? m[1] : (a[1] + c[1]) / 2; q.slope = Math.min((Math.abs(ground(...c) - ground(...a)) / Math.max(q.len, 25)) * 100, 16); } return { P, to, pieces };
}
/** Streets that touch no other in the map data, since only small streets left out here lie between: joined to the nearest one within so many metres */
function join(P, to, len, most = 260) {
  const of = new Int32Array(P.length).fill(-1), sets = []; for (let i = 0; i < P.length; i++) { if (of[i] >= 0) continue; const S = [i]; of[i] = sets.length; for (let k = 0; k < S.length; k++) for (const [n] of to[S[k]]) if (of[n] < 0) { of[n] = sets.length; S.push(n); } sets.push(S); }
  sets.sort((a, b) => b.length - a.length); const main = sets.shift() || []; for (let left = sets; left.length; ) { let best = null; for (const S of left) for (const i of S) for (const j of main) { const D = len(i, j); if (!best || D < best.D) best = { D, i, j, S }; } if (best.D > most) break; to[best.i].push([best.j, best.D * 1.3]); to[best.j].push([best.i, best.D * 1.3]); main.push(...best.S); left = left.filter((S) => S !== best.S); }
}
/** Points for every piece. lines: for each bus line its parts [[x, y], …]; top: heights; day: a day of January */
export function rank({ pieces }, lines, top, ground, day, bearing) {
  const G = new Map(), C = 8; lines.forEach((parts, r) => parts.forEach((l) => l.forEach((p, i) => { if (!i) return; const o = l[i - 1], n = Math.max(1, Math.ceil(Math.hypot(p[0] - o[0], p[1] - o[1]) / 8)); for (let j = 0; j <= n; j++) { const k = `${Math.floor((o[0] + ((p[0] - o[0]) * j) / n) / C)},${Math.floor((o[1] + ((p[1] - o[1]) * j) / n) / C)}`; (G.get(k) || G.set(k, new Set()).get(k)).add(r); } })));
  const sun = path(day, bearing).filter((_, i) => i % 2 === 0); for (const q of pieces) {
    const z = ground(q.x, q.y) + 0.5; q.sun = (sun.filter((r) => meets(top, [q.x, q.y, z], r.a, r.s) === Infinity).length * 40) / 60; q.dark = 1 - q.sun / ((sun.length * 40) / 60); const S = new Set(), i = Math.floor(q.x / C), j = Math.floor(q.y / C); for (const e of [-1, 0, 1]) for (const f of [-1, 0, 1]) for (const r of G.get(`${i + e},${j + f}`) || []) S.add(r); q.bus = S.size;
    q.part = { slope: WEIGHT.slope * Math.min(q.slope / FULL.slope, 1), shade: WEIGHT.shade * q.dark, bus: WEIGHT.bus * Math.min(q.bus / FULL.bus, 1) }; q.sum = q.part.slope + q.part.shade + q.part.bus; q.go = q.slope < 1.2 && !q.bus ? 2 : q.sum >= FIRST ? 0 : q.sum >= NEXT ? 1 : 2;
  } return pieces;
}
/** The nearest of many aims from a node, and the way there. want(node): is it one? */
function seek({ to }, from, want) {
  const D = new Map([[from, 0]]), prev = new Map(), H = [[0, from]], push = (e) => { let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }, pull = () => { const t = H[0], l = H.pop(); if (H.length) { H[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return t; };
  while (H.length) { const [d, v] = pull(); if (d > D.get(v)) continue; if (want(v)) { const W = [v]; while (prev.has(W[0])) W.unshift(prev.get(W[0])); return { v, d, way: W }; } for (const [n, l] of to[v]) { const e = d + l; if (e < (D.get(n) ?? Infinity)) { D.set(n, e); prev.set(n, v); push([e, n]); } } } return null;
}
/** Sends trucks out: the one that is free first goes to the nearest street of the most urgent group that is left. Returns each truck's way as [x, y, minutes], and writes into every piece when it is done */
export function plan(N, trucks, start, groups = [0, 1]) {
  const at = N.P.reduce((b, p, i) => { const d = Math.hypot(p[0] - start[0], p[1] - start[1]); return d < b[0] && N.to[i].length ? [d, i] : b; }, [1e9, 0])[1], T = Array.from({ length: trucks }, () => ({ v: at, t: 0, way: [[...N.P[at], 0, 0]] })), ends = []; for (const q of N.pieces) q.done = Infinity;
  for (const g of groups) {
    const E = new Map(), left = new Set(N.pieces.filter((q) => q.go === g)), add = (n, q) => (E.get(n) || E.set(n, new Set()).get(n)).add(q); for (const q of left) { add(q.L[0], q); add(q.L.at(-1), q); }
    const idle = new Set(); while (left.size && idle.size < T.length) {
      const k = T.filter((q) => !idle.has(q)).sort((a, b) => a.t - b.t)[0], f = seek(N, k.v, (v) => E.get(v)?.size); if (!f) { idle.add(k); continue; } const q = [...E.get(f.v)][0], L = q.L[0] === f.v ? q.L : [...q.L].reverse(), go = (W, pace, on) => { for (let i = 1; i < W.length; i++) { const a = N.P[W[i - 1]], b = N.P[W[i]]; k.t += (Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000 / pace) * 60; k.way.push([...b, k.t, on]); } };
      go(f.way, LINK, 0); q.from = k.t; q.rev = L !== q.L; go(L, PACE, 1); q.done = k.t; k.v = L.at(-1); left.delete(q); E.get(q.L[0]).delete(q); E.get(q.L.at(-1)).delete(q);
    } ends.push(Math.max(0, ...N.pieces.filter((q) => q.go === g && q.done < Infinity).map((q) => q.done))); for (const k of T) k.t = Math.max(k.t, 0);
  } return { trucks: T, ends };
}
/** Where a truck is after so many minutes: x, y, heading, and whether it grits */
export function where({ way }, t) { let a = 0, b = way.length - 1; if (t >= way[b][2]) return { x: way[b][0], y: way[b][1], a: null, on: 0, end: true }; while (b - a > 1) { const m = (a + b) >> 1; way[m][2] <= t ? (a = m) : (b = m); } const p = way[a], q = way[b], k = (t - p[2]) / (q[2] - p[2] || 1); return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, a: Math.atan2(q[1] - p[1], q[0] - p[0]), on: q[3] }; }
/** The coming frost in the forecast (hours: time in seconds, temp, rain or snow): the coldest hour of the next days, and whether it freezes on wet ground */
export function frost(h, now) {
  if (!h) return null; const T = h.time.map((s, i) => ({ t: s * 1000, c: h.temperature_2m[i], p: h.precipitation[i] || 0, d: h.snow_depth?.[i] || 0 })).filter((q) => q.t > now - 43e6 && q.t < now + 4 * 864e5 && q.c != null), L = T.filter((q) => q.t >= now); if (!L.length) return null; const min = L.reduce((a, q) => (q.c < a.c ? q : a)), icy = L.find((q) => q.c <= 0.3 && (q.d > 0.005 || T.some((o) => o.t <= q.t && o.t > q.t - 43e6 && o.p > 0.1))); return { min, icy: icy || null, first: L.find((q) => q.c <= 0) || null };
}
