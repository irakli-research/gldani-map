// The skeleton of a person: from where the hips, hands and feet are to a matrix for every bone. Metres; right, forward, up from the spot on the floor where the person stands.
import { add, sub, mul, dot, len, cross, unit, mix, axis, by, back, turn, slerp, euler, carry, about, ONE } from './math.js';

export const BONES = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head', 'jaw'], at = {};
for (const s of 'LR') BONES.push(...['eye', 'lid', 'clav', 'arm', 'fore', 'twist', 'hand'].map((n) => n + s), ...[1, 2, 3, 4, 5].flatMap((f) => [1, 2, 3].map((k) => `f${f}${k}${s}`)), ...['leg', 'shin', 'foot', 'toe'].map((n) => n + s));
BONES.push('hairB', 'hairL', 'hairR'); BONES.forEach((b, i) => (at[b] = i));
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], SIDES = [['L', -1], ['R', 1]];

/** A pose at rest: standing, arms down */
export const stand = () => ({ hip: [0, 0, 1], hq: ONE, spine: [0, 0, 0], neck: [0, 0, 0], L: { p: [-0.25, 0.02, 0.8], q: ONE, pole: [-0.35, -1, 0], grip: [0.25, 0.35, 0.4, 0.45, 0.5] }, R: { p: [0.25, 0.02, 0.8], q: ONE, pole: [0.35, -1, 0], grip: [0.25, 0.35, 0.4, 0.45, 0.5] }, l: { p: [-0.1, 0, 0.08], yaw: 0.12, tilt: 0, pole: [-0.1, 1, 0], toe: 0 }, r: { p: [0.1, 0, 0.08], yaw: -0.12, tilt: 0, pole: [0.1, 1, 0], toe: 0 }, jaw: 0, lid: 0, eye: [0, 0] });
/** Something between two poses */
export function between(a, b, k) {
  if (k <= 0) return a; if (k >= 1) return b; const o = {}; for (const n in b) { const u = a[n], v = b[n]; if (u === undefined || v === undefined) o[n] = v ?? u; else if (typeof v === 'number') o[n] = u + (v - u) * k; else if (Array.isArray(v)) o[n] = n === 'q' || n === 'hq' ? slerp(u, v, k) : mix(u, v, k); else if (typeof v === 'object' && v) o[n] = between(u, v, k); else o[n] = v; } return o;
}

export class Rig {
  constructor(joint, tail) {
    const v = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]; this.J = BONES.map((_, i) => v(joint, i)); const E = BONES.map((_, i) => v(tail, i)), J = (n) => this.J[at[n]], d = (a, b) => len(sub(J(a), J(b))); this.E = E; this.Q = BONES.map(() => ONE); this.P = this.J.map((p) => [...p]);
    this.sole = J('footL')[2]; this.mid = sub([0, J('legL')[1], J('legL')[2]], J('root')); this.len = { arm: d('armL', 'foreL'), fore: d('foreL', 'handL'), leg: d('legL', 'shinL'), shin: d('shinL', 'footL'), hip: J('legL')[2], up: J('head')[2] - J('legL')[2] };
    this.rest = {}; for (const [s] of SIDES) { const f = unit(sub(J('f31' + s), J('hand' + s))), a = sub(J('f21' + s), J('f51' + s)), n = unit(cross(f, a)); this.rest[s] = { arm: [sub(J('fore' + s), J('arm' + s)), cross(sub(J('fore' + s), J('arm' + s)), sub(J('hand' + s), J('fore' + s)))], fore: sub(J('hand' + s), J('fore' + s)), leg: [sub(J('shin' + s), J('leg' + s)), X], shin: sub(J('foot' + s), J('shin' + s)), hand: [f, s === 'R' ? mul(n, -1) : n], thumb: unit(sub(E[at['f13' + s]], J('f11' + s))) }; this.rest[s].leg[1] = cross(this.rest[s].leg[0], this.rest[s].shin); }
  }
  joint(n) { return this.J[at[n]]; }
  /** Turn of a hand whose fingers point along f and whose palm faces p */
  hand(s, f, p) { const [a, n] = this.rest[s].hand; return carry(a, n, f, p); }
  set(n, q, p) { this.Q[at[n]] = q; this.P[at[n]] = p; }
  /** Hangs a bone on another one, bent by q */
  hang(n, on, q = ONE) { const i = at[on], Q = this.Q[i]; this.set(n, by(Q, q), add(this.P[i], turn(Q, sub(this.J[at[n]], this.J[i])))); }
  /** Bends two bones so that the end reaches a spot; the joint between them points towards `pole` */
  reach(A, a, b, to, pole) { const D = sub(to, A), l = Math.min(Math.max(len(D), Math.abs(a - b) + 0.01), (a + b) * 0.9995), u = unit(D), w = unit(sub(pole, mul(u, dot(pole, u)))), x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(a * a - x * x, 0)); return [add(add(A, u, x), w, h), add(A, u, l), cross(w, u)]; }
  pose(P) {
    const { len: L } = this, J = (n) => this.J[at[n]], S = P.spine, sp = (k) => euler(S[0] * k, S[1] * k, S[2] * k); this.set('root', P.hq, sub(P.hip, turn(P.hq, this.mid))); this.hang('spine05', 'root', sp(0.36)); this.hang('spine03', 'spine05', sp(0.34)); this.hang('spine01', 'spine03', sp(0.3)); const N = P.neck; this.hang('neck01', 'spine01', euler(N[0] * 0.45, N[1] * 0.45, N[2] * 0.4)); this.hang('head', 'neck01', euler(N[0] * 0.55, N[1] * 0.55, N[2] * 0.6)); this.hang('jaw', 'head', axis(X, -P.jaw * 0.3));
    for (const [s, k] of SIDES) {
      const R = this.rest[s], H = P[s], F = P[s === 'L' ? 'l' : 'r']; this.hang('eye' + s, 'head', euler(P.eye[1], 0, P.eye[0])); this.hang('lid' + s, 'head', axis(X, -P.lid * 0.72)); { const e = J('eye' + s), i = at['lid' + s], q = this.Q[i], c = this.P[at['eye' + s]]; this.P[i] = add(c, turn(q, sub(this.J[i], e))); }
      // shoulder: lifts and comes forward with the arm
      const C = this.Q[at.spine01], S0 = add(this.P[at.spine01], turn(C, sub(J('arm' + s), J('spine01')))), t = turn(back(C), unit(sub(H.p, S0))), far = Math.max(len(sub(H.p, S0)) / (L.arm + L.fore) - 0.75, 0), lift = Math.min(Math.max((t[2] + 0.35) * 0.42, 0), 0.5) + far * 0.25 * Math.max(t[2], 0), fwd = Math.min(Math.max(t[1] * 0.3, -0.12), 0.32) + far * Math.max(t[1], 0) * 0.5; this.hang('clav' + s, 'spine01', by(axis(Z, k * fwd), axis(Y, -k * lift)));
      const A = add(this.P[at['clav' + s]], turn(this.Q[at['clav' + s]], sub(J('arm' + s), J('clav' + s)))), [e, w, h] = this.reach(A, L.arm, L.fore, H.p, H.pole); const qa = carry(R.arm[0], R.arm[1], sub(e, A), h), qf = carry(R.fore, R.arm[1], sub(w, e), h); this.set('arm' + s, qa, A); this.set('fore' + s, qf, e); const n = unit(R.fore), tw = about(by(back(qf), H.q), n); this.set('twist' + s, by(qf, axis(n, tw * 0.55)), add(e, turn(qf, sub(J('twist' + s), J('fore' + s))))); this.set('hand' + s, H.q, w);
      const [f, p] = R.hand, side = unit(cross(f, p)); for (let i = 1; i <= 5; i++) { const g = H.grip[i - 1], ax = i === 1 ? unit(cross(R.thumb, unit(add(mul(p, 0.9), side, s === 'L' ? 0.55 : -0.55)))) : side, z = i === 1 ? [0.35, 0.55, 0.7] : [1.25, 1.5, 1.0]; let on = 'hand' + s; for (let j = 1; j <= 3; j++) { const b = `f${i}${j}${s}`; this.hang(b, on, axis(ax, g.length ? g[j - 1] : g * z[j - 1])); on = b; } }
      const G = add(this.P[0], turn(P.hq, sub(J('leg' + s), J('root')))), [kn, an, hl] = this.reach(G, L.leg, L.shin, F.p, F.pole); this.set('leg' + s, carry(R.leg[0], R.leg[1], sub(kn, G), hl), G); this.set('shin' + s, carry(R.shin, R.leg[1], sub(an, kn), hl), kn); const qt = by(F.q ?? axis(Z, F.yaw), axis(X, -F.tilt)); this.set('foot' + s, qt, an); this.hang('toe' + s, 'foot' + s, axis(X, F.toe));
    }
    const a = slerp(this.Q[at.spine01], this.Q[at.head], 0.5); for (const [b, h] of [['hairB', 0], ['hairL', 1], ['hairR', 2]]) { const c = this.P[at.neck01], q = P.hair ? by(P.hair[h], a) : a; this.set(b, q, c); } return this;
  }
  /** Rows of a 3x4 matrix per bone, for the shader */
  write(o) { for (let i = 0; i < BONES.length; i++) { const [x, y, z, w] = this.Q[i], p = this.P[i], j = this.J[i], k = i * 12, a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), m = 1 - 2 * (x * x + y * y); o[k] = a; o[k + 1] = b; o[k + 2] = c; o[k + 3] = p[0] - a * j[0] - b * j[1] - c * j[2]; o[k + 4] = d; o[k + 5] = e; o[k + 6] = f; o[k + 7] = p[1] - d * j[0] - e * j[1] - f * j[2]; o[k + 8] = g; o[k + 9] = h; o[k + 10] = m; o[k + 11] = p[2] - g * j[0] - h * j[1] - m * j[2]; } return o; }
}
