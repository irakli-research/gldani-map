// Walking: a route becomes a row of footprints, and the body glides over them. Feet stay where they are planted, on the lawn, the steps and the stair alike.
import { axis, by, euler, flat } from './math.js';
import { clamp, smooth } from '../util.js';
import { idle, place } from './moves.js';
import { TABLE, TREE, FIRE, BED } from '../yard/place.js';
import { STAIR, FLOOR_AT, LOFT_AT } from '../world/own.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Where one stands in and around the house: [x, y] in house axes; the numbers after it say which way leads on */
export const NODES = {
  yard: [1.2, -5.0], top: [1.2, -1.75], out: [0.68, -0.8], in: [0.68, 0.72], mid: [-1.33, 0.95], gap: [-1.33, 2.65], base: [-1.62, 3.5], head: [1.46, 3.5], loft: [1.42, 4.45], foot: [0.45, 4.72], bedW: [-0.86, 5.15], bedM: [1.72, 5.05],
  k1: [1.75, 1.0], k2: [2.02, 2.7], k3: [2.12, 4.2], y1: [-1.9, -5.35], y2: [-5.6, -5.35], y3: [-2.3, -9.3], y4: [2.6, -9.5], y5: [3.0, -6.0], y6: [-5.9, -9.2],
};
const WAYS = [['yard', 'top', 'steps'], ['top', 'out'], ['out', 'in'], ['in', 'mid'], ['mid', 'gap'], ['gap', 'base'], ['base', 'head', 'stair'], ['head', 'loft'], ['loft', 'foot'], ['foot', 'bedW'], ['loft', 'bedM'], ['in', 'k1'], ['k1', 'k2'], ['k2', 'k3']];
/** What one walks round in the yard: x, y, radius */
export const ROUND = [[TABLE[0], TABLE[1], 1.45], [TREE[0], TREE[1], 0.45], [FIRE[0], FIRE[1], 0.72], [(BED.x0 + BED.x1) / 2, (BED.y0 + BED.y1) / 2, 1.0], [0.2, -7.55, 1.0], [5.2, -7.2, 0.95], [-7.2, -7.1, 1.3], [-1.2, -4.75, 0.45]];
const clear = (a, b) => ROUND.every(([x, y, r]) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1, t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / L); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) > r; });
const YARD = Object.keys(NODES).filter((n) => /^y/.test(n)), link = {}; const join = (a, b, k) => { (link[a] ??= []).push([b, k, dist(NODES[a], NODES[b])]); (link[b] ??= []).push([a, k && `-${k}`, dist(NODES[a], NODES[b])]); };
for (const [a, b, k] of WAYS) join(a, b, k); YARD.forEach((a, i) => YARD.slice(i + 1).forEach((b) => clear(NODES[a], NODES[b]) && join(a, b)));
/** Shortest way from a spot to a spot. A spot is { p: [x, y], at: the node it hangs on, or 'yard' for anywhere on the lawn, via: where one has to pass to get to it } */
export function way(from, to) {
  const A = from.via || from.p, B = to.via || to.p, ends = (M) => [...(from.via ? [[from.p]] : []), ...M, ...(to.via ? [[to.p]] : [])], free = from.at === 'yard', lawn = to.at === 'yard';
  if (free && lawn && clear(A, B)) return ends([[A], [B]]); if (from.at === to.at && !free) return ends(Math.min(dist(A, NODES[from.at]), dist(B, NODES[to.at])) > 0.25 ? [[A], [NODES[from.at]], [B]] : [[A], [B]]);
  const D = {}, P = {}, open = new Set(), done = new Set(); for (const n of free ? YARD.filter((n) => clear(A, NODES[n])) : [from.at]) { D[n] = dist(A, NODES[n]); open.add(n); } const end = (n) => ((lawn ? YARD.includes(n) && clear(NODES[n], B) : n === to.at) ? dist(NODES[n], B) : Infinity); let best = null, L = Infinity;
  while (open.size) { let n = null; for (const m of open) if (n === null || D[m] < D[n]) n = m; open.delete(n); done.add(n); if (D[n] + end(n) < L) { L = D[n] + end(n); best = n; } for (const [m, k, l] of link[n]) if (!done.has(m) && D[n] + l < (D[m] ?? Infinity)) { D[m] = D[n] + l; P[m] = [n, k]; open.add(m); } }
  const M = [[B]]; for (let n = best; n; ) { const q = P[n]; M.unshift([NODES[n], q?.[1]]); n = q?.[0]; } M.unshift([A]); return ends(M);
}
/** Footprints that are given by the treads: down or up the garden steps, and the stair to the loft */
const TREADS = { steps: [[1.2, -4.72, null], [1.2, -4.05, -0.25], [1.2, -3.45, -0.09], [1.2, -2.78, 0.21], [1.2, -2.12, FLOOR_AT]], stair: Array.from({ length: STAIR.n }, (_, i) => { const q = (i + 1) / STAIR.n; return [STAIR.x0 + q * (STAIR.x1 - STAIR.x0) - 0.125, 3.5, FLOOR_AT + q * (LOFT_AT - FLOOR_AT)]; }) };
/** Height of what one walks on: lawn, steps, floor. `up` when the spot is in the loft */
export const floorAt = (x, y, ground, up) => (up ? LOFT_AT : y > -2.4 ? FLOOR_AT : y > -3.15 && x < 4.1 ? 0.21 : y > -3.75 && x < 3.7 ? -0.09 : y > -4.35 && x < 3.3 ? Math.max(-0.25, ground(x, y)) : ground(x, y));
/** The row of footprints for a way, from facing a0 to facing a1 */
export function prints(path, a0, a1, step, ground, loft) {
  const C = [], near = (p) => C.length && dist([C.at(-1).x, C.at(-1).y], p) < 0.05; let leg = [path[0][0]], up = !!loft; const put = (x, y, z, slow) => C.push({ x, y, z: z ?? floorAt(x, y, ground, up), slow });
  const lay = () => { let L = 0; for (let i = 1; i < leg.length; i++) L += dist(leg[i - 1], leg[i]); if (!near(leg[0])) put(...leg[0]); if (L < 0.05) return; const n = Math.max(1, Math.round(L / step)); for (let k = 1; k <= n; k++) { let r = (k / n) * L, i = 1; while (i < leg.length - 1 && r > dist(leg[i - 1], leg[i])) { r -= dist(leg[i - 1], leg[i]); i++; } const d = dist(leg[i - 1], leg[i]) || 1, f = Math.min(r / d, 1); put(leg[i - 1][0] + (leg[i][0] - leg[i - 1][0]) * f, leg[i - 1][1] + (leg[i][1] - leg[i - 1][1]) * f); } };
  for (let i = 1; i < path.length; i++) {
    const [p, k] = path[i]; if (!k) { leg.push(p); continue; } const down = k[0] === '-', T = down ? [...TREADS[k.slice(1)]].reverse() : TREADS[k], stair = k.endsWith('stair'); // the way up to the first tread, the treads, and on from the last
    if (stair && !down) lay(); else { if (leg.length > 1) leg.pop(); leg.push(T[0]); lay(); } for (const [x, y, z] of stair && !down ? T : T.slice(1)) put(x, y, z ?? undefined, stair ? 0.74 : 0.86); if (stair) up = !down; leg = [stair && down ? p : T.at(-1)];
  }
  lay(); const n = C.length; for (let i = 0; i < n; i++) { const a = C[Math.max(i - 1, 0)], b = C[Math.min(i + 1, n - 1)]; C[i].a = n > 1 ? Math.atan2(-(b.x - a.x), b.y - a.y) : a0; }
  const pivot = (c, from, to) => { const d = flat(to - from), m = Math.max(Math.ceil(Math.abs(d) / 0.95) - 1, 0); return Array.from({ length: m }, (_, i) => ({ ...c, a: from + (d * (i + 1)) / (m + 1), slow: 0.95 })); }; const first = { ...C[0], a: a0 }, end = { ...C[n - 1], a: a1 }, R = [first, ...pivot(first, a0, C[0].a), ...(n > 1 ? C.slice(Math.abs(flat(C[0].a - a0)) > 0.3 ? 0 : 1, -1) : []), ...pivot(end, C[n - 1].a, a1), end, { ...end }];
  let last = R[0].a; for (const c of R) last = c.a = last + flat(c.a - last); return R;
}
/** One walk along footprints */
export class Walk {
  constructor(g, R, side = 1, pace = 1) { this.g = g; this.R = R; this.f = 0; this.side = side; this.pace = pace; this.N = R.length - 1; }
  get done() { return this.f >= this.N; }
  at(i) { return this.R[clamp(i, 0, this.N)]; }
  step(dt) { const c = this.at(Math.round(this.f)); this.f = Math.min(this.f + dt * 1.82 * this.pace * (c.slow || 1) * (0.55 + 0.45 * smooth(0, 1.3, this.f)) * (0.55 + 0.45 * smooth(0, 1.4, this.N - this.f)), this.N); }
  /** The middle of the body over the prints: a smooth curve through the middles between them */
  mid(f, k) { const n = Math.floor(f), u = f - n, a = this.at(n - 1)[k], b = this.at(n)[k], c = this.at(n + 1)[k]; return a * (1 - u) * (1 - u) * 0.5 + b * (0.5 + u * (1 - u)) + c * u * u * 0.5; }
  print(i) { const c = this.at(i), s = (((i % 2) + 2) % 2 === 1 ? 1 : -1) * this.side, w = 0.082 * this.g.k * s; return { p: [c.x + Math.cos(c.a) * w, c.y + Math.sin(c.a) * w, c.z], a: c.a - s * 0.1, s }; }
  /** Ankle of the foot that uses the prints of this parity; fore: how far the foot leads */
  leg(p, f) {
    const g = this.g, i = Math.floor((f - p) / 2) * 2 + p, u = f - i, A = this.print(i), sole = g.rig.sole, ball = 0.13 * g.k, go = (P, a, t, lift = 0) => { const c = Math.cos(t), s = Math.sin(t), h = sole * c + ball * s, fy = ball - (ball * c - sole * s); return { p: [P[0] - Math.sin(a) * fy, P[1] + Math.cos(a) * fy, P[2] + h + lift], a, tilt: t }; };
    const S = Math.min(dist(this.print(i - 1).p, A.p), dist(A.p, this.print(i + 1).p)) / 0.64, roll = clamp(S, 0.15, 1.1), off = 1.18; if (u <= off) { const heel = smooth(0.62, off, u) * 0.82 * roll, strike = (1 - smooth(0, 0.16, u)) * -0.28 * roll * (Math.abs(this.at(i).z - this.at(i - 1).z) > 0.1 ? 0 : 1); const o = strike < 0 ? { p: [A.p[0], A.p[1], A.p[2] + sole - strike * 0.03], a: A.a, tilt: strike } : go(A.p, A.a, heel); return { ...o, toe: heel, s: A.s, load: 1 - smooth(1.06, off + 0.04, u) }; }
    const B = this.print(i + 2), k = (u - off) / (2 - off), e = k * k * (3 - 2 * k) * 0.72 + k * 0.28, a0 = go(A.p, A.a, 0.82 * roll), rise = B.p[2] - A.p[2], strike = Math.abs(rise) > 0.1 ? 0 : -0.28 * roll, end = [B.p[0], B.p[1], B.p[2] + sole - strike * 0.03], a = A.a + flat(B.a - A.a) * e, up = Math.sin(Math.PI * Math.min(k * 1.05, 1)) * (0.045 + 0.05 * roll + (Math.abs(rise) > 0.1 ? 0.07 : 0)), zk = rise > 0.1 ? smooth(0, 0.62, k) : rise < -0.1 ? smooth(0.42, 1, k) : e, tilt = (0.82 * roll) * (1 - smooth(0, 0.55, k)) + strike * smooth(0.6, 1, k);
    return { p: [a0.p[0] + (end[0] - a0.p[0]) * e, a0.p[1] + (end[1] - a0.p[1]) * e, a0.p[2] + (end[2] - a0.p[2]) * zk + up], a, tilt, toe: 0.82 * roll * (1 - smooth(0, 0.25, k)), s: A.s, load: Math.max(smooth(0.35, 1, k), 0.6 - k * 3) };
  }
  pose(t) {
    const g = this.g, f = this.f, L = g.rig.len, x = this.mid(f, 'x'), y = this.mid(f, 'y'), a = this.mid(f, 'a'), z = this.mid(f, 'z'), F = [this.leg(0, f), this.leg(1, f)], v = clamp(Math.hypot(this.mid(f + 0.5, 'x') - this.mid(f - 0.5, 'x'), this.mid(f + 0.5, 'y') - this.mid(f - 0.5, 'y')) / 0.62, 0, 1.15), rise = this.mid(f + 0.4, 'z') - this.mid(f - 0.4, 'z'), ph = f * Math.PI * this.side, sw = Math.cos(ph) * v, P = idle(g, t, 0), sh = g.k, zb = z + (this.mid(f + 0.45, 'z') - z) * smooth(0.02, 0.2, -rise) + (this.mid(f - 0.42, 'z') - z) * smooth(0.02, 0.2, rise); // sw: 1 when the left foot is in front
    P.hip = [Math.sin(ph) * 0.022 * v, 0.01 + rise * 0.08, L.hip - 0.022]; P.hq = euler(0.03 * v + Math.max(rise, 0) * 0.35, Math.sin(ph) * 0.035 * v, -sw * 0.09); P.spine = [0.05 + 0.05 * v + Math.max(rise, 0) * 0.5, -Math.sin(ph) * 0.05 * v, sw * 0.19]; P.neck = [0.02 + Math.abs(rise) * 1.1 - Math.max(rise, 0) * 0.5, 0, -sw * 0.08];
    for (const [s, k] of [['L', -1], ['R', 1]]) { const q = k * sw, H = P[s], b = Math.max(q, 0); H.p = [H.p[0] + k * (-0.015 - 0.03 * b), H.p[1] + q * 0.235 * sh, H.p[2] + (q > 0 ? 0.085 : 0.03) * q * q]; H.q = by(axis([1, 0, 0], q * 0.55 + 0.12), H.q); H.pole = [k * 0.5, -1, 0]; }
    if (this.carry) this.carry(P, g, t); const Q = place(P, x, y, zb, a); for (const l of F) { const o = Q[l.s < 0 ? 'l' : 'r']; o.p = l.p; o.q = axis([0, 0, 1], l.a); o.yaw = l.a; o.tilt = l.tilt; o.toe = l.toe; const c = Math.cos(a), s = Math.sin(a), px = l.s * 0.13; o.pole = [px * c - s, px * s + c, 0.05]; }
    // the hips come down as far as the standing legs need
    const max = (L.leg + L.shin) * 0.992, hz = Q.hip[2]; let low = hz; for (const l of F) { const w = l.s * 0.1 * g.k, hx = Q.hip[0] + Math.cos(a) * w, hy = Q.hip[1] + Math.sin(a) * w, d = Math.hypot(l.p[0] - hx, l.p[1] - hy), m = l.p[2] + Math.sqrt(Math.max(max * max - d * d, 0.05)), n = hz - m; if (l.load > 0) low = Math.min(low, hz - (n + Math.sqrt(n * n + 0.0009)) * 0.5 * l.load); } Q.hip = [Q.hip[0], Q.hip[1], Math.max(low, hz - 0.34)]; Q.p = [x, y, z]; Q.L.p[2] += Q.hip[2] - hz; Q.R.p[2] += Q.hip[2] - hz; return Q;
  }
}
