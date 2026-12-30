// Movements of real people (pipeline/motion.py) set on the body of each of the passers-by, once, as a picture that the graphics card reads:
// for every moment of every movement one 3x4 matrix per bone.
import * as THREE from 'three';
import { once } from '../gfx/common.js';
import { add, sub, mul, cross, dot, unit, by, turn, axis, slerp, ONE } from '../people/math.js';
import { clamp } from '../util.js';

export const N = 22, WIDE = N * 3 * 12; // bones; twelve moments to a row of the picture
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20], B = { chest: 3, neck: 4, head: 5, L: 6, R: 14 }; // in a side: collar bone, arm, forearm, hand, thigh, shin, foot, toes
/** Shortest turn from one direction to another */
const to = (a, b) => { a = unit(a); b = unit(b); const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-6) return axis(Math.abs(a[2]) < 0.9 ? unit(cross(a, Z)) : X, Math.PI); const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };

export class Motion {
  /** b: the unpacked file: length of the heading, the heading, turns, places of the hips */
  constructor(buf) { const n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); this.clips = {}; let at = 0; for (const c of H.clips) { this.clips[c.name] = { ...c, at }; at += c.frames; } this.q = new Int16Array(buf, 4 + n, at * N * 4); this.p = new Int16Array(buf, 4 + n + at * N * 8, at * 3); }
  /** These movements with those of another file */
  with(o) { const m = Object.create(Motion.prototype), n = this.p.length / 3, join = (a, b) => { const c = new Int16Array(a.length + b.length); c.set(a); c.set(b, a.length); return c; }; m.clips = { ...this.clips }; for (const k in o.clips) m.clips[k] = { ...o.clips[k], at: o.clips[k].at + n }; m.q = join(this.q, o.q); m.p = join(this.p, o.p); return m; }
  /** Bones of a recording at a frame */
  frame(c, f) { const o = (c.at + f) * N * 4, Q = []; for (let i = 0; i < N; i++) { const k = o + i * 4; Q.push([this.q[k] / 32767, this.q[k + 1] / 32767, this.q[k + 2] / 32767, this.q[k + 3] / 32767]); } const p = (c.at + f) * 3; return { Q, p: [this.p[p] / 8192, this.p[p + 1] / 8192, this.p[p + 2] / 8192] }; }
}

/** What the arms do at play: upper arm, forearm and hand, each as [outwards, forwards, up] */
const ARMS = { hold: [[0.24, 0.16, -0.95], [-0.34, 0.92, 0.22], [-0.42, 0.90, 0.18]], give: [[-0.08, 0.93, -0.32], [-0.24, 0.96, 0.02], [-0.30, 0.94, 0.05]], take: [[0.10, 0.72, -0.68], [-0.22, 0.86, 0.46], [-0.20, 0.72, 0.66]], high: [[0.16, 0.22, 0.96], [-0.08, 0.12, 0.99], [-0.05, 0.20, 0.98]], wide: [[0.86, 0.32, -0.40], [0.52, 0.64, 0.56], [0.30, 0.55, 0.78]], ready: [[0.62, 0.30, -0.72], [0.12, 0.88, 0.46], [0.02, 0.86, 0.50]],
  // with a racket: held ready before the body, the left hand at its neck; the left arm out while the right one swings
  racket: { L: [[0.40, 0.34, -0.85], [-0.34, 0.90, 0.10], [-0.42, 0.88, 0.10]], R: [[0.50, 0.26, -0.82], [-0.10, 0.96, 0.05], [-0.20, 0.94, -0.10]] }, free: { L: [[0.62, 0.42, -0.66], [0.10, 0.86, 0.36], [0.05, 0.90, 0.30]] },
  // what the men in black and those they stop do (src/patrol); where a side is left out, that arm does what was recorded
  back: [[0.24, -0.34, -0.91], [-0.52, -0.42, -0.74], [-0.88, -0.22, -0.42]], hips: [[0.68, -0.30, -0.67], [-0.62, 0.52, -0.58], [-0.55, 0.55, -0.62]], write: { L: [[0.14, 0.42, -0.90], [-0.34, 0.90, 0.26], [-0.30, 0.92, 0.24]], R: [[0.26, 0.40, -0.88], [-0.52, 0.80, 0.30], [-0.62, 0.76, 0.05]] },
  snap: { R: [[0.10, 0.76, -0.64], [-0.30, 0.62, 0.72], [-0.12, 0.55, 0.82]] }, offer: { R: [[0.06, 0.62, -0.78], [-0.08, 0.98, 0.16], [-0.06, 0.99, 0.08]] }, out: [[0.98, 0.12, 0.02], [0.98, 0.14, 0.10], [0.98, 0.14, 0.06]], pat: [[0.20, 0.80, -0.56], [-0.10, 0.98, 0.14], [-0.05, 0.99, 0.02]], low: [[0.18, 0.66, -0.73], [-0.08, 0.80, -0.59], [-0.05, 0.74, -0.67]],
  // at a table or a counter (src/inside): hands on the dough near and far, a hand at the till, a hand that reaches for something and brings it
  dough: [[0.22, 0.10, -0.97], [-0.30, 0.90, -0.10], [-0.25, 0.92, -0.30]], doughfar: [[0.16, 0.55, -0.82], [-0.22, 0.95, -0.16], [-0.15, 0.93, -0.35]], till: [[0.20, 0.22, -0.95], [-0.16, 0.95, 0.18], [-0.12, 0.96, -0.22]], tillup: [[0.20, 0.30, -0.93], [-0.26, 0.94, 0.24], [-0.20, 0.97, -0.10]], near: [[0.20, 0.12, -0.97], [-0.36, 0.90, 0.10], [-0.40, 0.90, 0.0]], reach: [[0.10, 0.80, -0.58], [-0.04, 0.98, -0.05], [0, 0.98, -0.12]] };

/** A body at rest, as the recordings see it: arms held out, legs straight */
export class Frame {
  constructor(joint, tail) {
    const v = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]; this.J = Array.from({ length: N }, (_, i) => v(joint, i)); this.E = Array.from({ length: N }, (_, i) => v(tail, i)); const { J, E } = this; this.leg = J[10][2] - J[12][2]; this.A = Array.from({ length: N }, () => ONE);
    for (const [s, k] of [['L', -1], ['R', 1]]) { const o = B[s], out = [k * 0.99, 0, -0.14], yaw = (d) => axis(Z, Math.atan2(d[0], d[1])); this.A[o + 1] = to(sub(J[o + 2], J[o + 1]), out); this.A[o + 2] = to(sub(J[o + 3], J[o + 2]), out); this.A[o + 3] = to(sub(E[o + 3], J[o + 3]), out); this.A[o + 4] = to(sub(J[o + 5], J[o + 4]), [0, 0, -1]); this.A[o + 5] = to(sub(J[o + 6], J[o + 5]), [0, 0, -1]); this.A[o + 6] = this.A[o + 7] = yaw(sub(E[o + 7], J[o + 6])); }
    this.sole = []; for (const s of ['L', 'R']) { const o = B[s], f = J[o + 6], t = E[o + 7]; this.sole.push([o + 6, [f[0], f[1] - 0.045 * this.leg / 0.85, 0]], [o + 7, [t[0], t[1], 0]], [o + 7, [J[o + 7][0], J[o + 7][1], 0]]); }
  }
  /** opt: wide: arms held off a thick coat, stoop: bent back, text/push/up/arms: what the arms do instead, side: both arms reach out to the left (-1) or right, swing: [from, to, times, how far the left arm lags, only this arm] both arms go to and fro between two of ARMS while beat runs from 0 to 1, lean: the body tips over to the right */
  pose({ Q, p }, { wide = 0, stoop = 0, text = 0, hang = '', push = 0, up = 0, nod = 0, arms = '', side = 0, lean = 0, swing = null, beat = 0 } = {}) {
    const { J } = this, G = Q.map((q, i) => by(q, this.A[i])), h = Q[0], yaw = axis(Z, Math.atan2(-turn(h, Y)[0], turn(h, Y)[1])); if (stoop) { const r = turn(yaw, X); [0.3, 0.65, 1].forEach((k, i) => (G[1 + i] = by(axis(r, -stoop * k), G[1 + i]))); G[4] = by(axis(r, -stoop * 0.9), G[4]); }
    const aim = (i, a, d, k) => { G[i] = slerp(G[i], by(yaw, to(a, d)), k); };
    for (const [s, k] of [['L', -1], ['R', 1]]) {
      const o = B[s]; if (wide) { const f = turn(yaw, Y), d = (a) => axis(f, -k * a); G[o + 1] = by(d(wide), G[o + 1]); G[o + 2] = by(d(wide * 0.55), G[o + 2]); G[o + 3] = by(d(wide * 0.3), G[o + 3]); }
      const arm = sub(J[o + 2], J[o + 1]), fore = sub(J[o + 3], J[o + 2]), hand = sub(this.E[o + 3], J[o + 3]);
      if (hang.includes(s)) { aim(o + 1, arm, [k * 0.10, -0.02, -1], 0.7); aim(o + 2, fore, [k * 0.04, 0.10, -1], 0.75); aim(o + 3, hand, [0, 0.06, -1], 0.85); }
      if (text && (text > 1 || s === 'R')) { aim(o + 1, arm, [k * 0.20, 0.30, -0.93], 0.92); aim(o + 2, fore, [-k * 0.42, 0.74, 0.42], 0.94); aim(o + 3, hand, [-k * 0.45, 0.85, 0.25], 0.94); }
      if (push) { aim(o + 1, arm, [k * 0.12, 0.42, -0.90], 0.92); aim(o + 2, fore, [-k * 0.05, 0.97, 0.05], 0.94); aim(o + 3, hand, [-k * 0.1, 0.98, -0.12], 0.94); }
      if (up && s === 'R') { aim(o + 1, arm, [k * 0.16, 0.34, -0.90], 0.95); aim(o + 2, fore, [-k * 0.18, 0.42, 0.90], 0.96); aim(o + 3, hand, [-k * 0.6, 0.6, 0.5], 0.96); }
      if (arms && (ARMS[arms][s] || Array.isArray(ARMS[arms]))) { const A = ARMS[arms][s] || ARMS[arms], h = (d) => [d[0] * k, d[1], d[2]]; aim(o + 1, arm, h(A[0]), 0.9); aim(o + 2, fore, h(A[1]), 0.93); aim(o + 3, hand, h(A[2]), 0.93); }
      if (swing) { const [a, b, n, off = 0, only = ''] = swing, u = 0.5 - 0.5 * Math.cos(6.28319 * (n * beat + (s === 'L' ? off : 0))), q = only && only !== s ? 0 : u, h = (i) => ARMS[a][i].map((v, e) => (v + (ARMS[b][i][e] - v) * q) * (e ? 1 : k)); aim(o + 1, arm, h(0), 0.92); aim(o + 2, fore, h(1), 0.94); aim(o + 3, hand, h(2), 0.94); }
      if (side) { const d = [side * 0.72, 0.16, 0.66]; aim(o + 1, arm, d, 0.92); aim(o + 2, fore, d, 0.93); aim(o + 3, hand, d, 0.93); }
    }
    if (lean) { const r = axis(turn(yaw, Y), lean); for (let i = 0; i < N; i++) G[i] = by(r, G[i]); }
    if (nod) { const r = turn(yaw, X); G[4] = by(axis(r, nod * 0.35), G[4]); G[5] = by(axis(r, nod), G[5]); }
    if (text) { const r = turn(yaw, X); G[4] = by(axis(r, -0.22), G[4]); G[5] = by(axis(r, -0.42), G[5]); }
    const P = [add(J[0], mul(p, this.leg))]; for (let i = 1; i < N; i++) P.push(add(P[PARENT[i]], turn(G[PARENT[i]], sub(J[i], J[PARENT[i]])))); return { G, P };
  }
  /** How low the soles come */
  low({ G, P }) { let z = 9; for (const [i, s] of this.sole) z = Math.min(z, P[i][2] + turn(G[i], sub(s, this.J[i]))[2]); return z; }
  /** Rows of the matrices of one moment */
  write(o, at, { G, P }, dz) { for (let i = 0; i < N; i++) { const [x, y, z, w] = G[i], p = P[i], j = this.J[i], k = at + i * 12, a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), m = 1 - 2 * (x * x + y * y); o[k] = a; o[k + 1] = b; o[k + 2] = c; o[k + 3] = p[0] - a * j[0] - b * j[1] - c * j[2]; o[k + 4] = d; o[k + 5] = e; o[k + 6] = f; o[k + 7] = p[1] - d * j[0] - e * j[1] - f * j[2]; o[k + 8] = g; o[k + 9] = h; o[k + 10] = m; o[k + 11] = p[2] + dz - g * j[0] - h * j[1] - m * j[2]; } }
}

/** Sets the movements `list` ({ name: [clip, options] }) on a body. Returns the picture and, for each, its first moment, number of moments, length in seconds and speed in m/s */
export function bake(motion, frame, list) {
  const T = {}, n = Object.values(list).reduce((a, [c]) => a + motion.clips[c].frames, 0), F = new Float32Array(Math.ceil(n / 12) * WIDE * 4); let at = 0;
  for (const name in list) {
    const [c, opt] = list[name], C = motion.clips[c], all_ = Array.from({ length: C.frames }, (_, f) => frame.pose(motion.frame(C, f), { ...opt, text: 0, beat: f / C.frames })), nod = -0.05 - all_.reduce((a, p) => a + Math.asin(turn(p.G[5], Y)[2]), 0) / C.frames, L = Array.from({ length: C.frames }, (_, f) => frame.pose(motion.frame(C, f), { ...opt, nod, beat: f / C.frames })), low = L.map((p) => frame.low(p)), air = C.air || c === 'run' || c === 'jog', all = Math.min(...low); // walkers always have a foot on the ground, runners do not
    L.forEach((p, f) => { let z = 0, w = 0; for (let i = -2; i < 3; i++) { const k = 3 - Math.abs(i); z += low[(f + i + C.frames) % C.frames] * k; w += k; } frame.write(F, (at + f) * N * 12, p, -(air ? all : clamp(z / w, low[f] - 0.012, low[f] + 0.012))); });
    T[name] = { at, n: C.frames, time: C.time, speed: C.speed * frame.leg, ...(C.go && { go: C.go.map((v) => v * frame.leg), top: C.top }), ...(C.once && { hit: C.hit, path: Float32Array.from(C.path, (v) => v * frame.leg), yaw: Float32Array.from(C.yaw) }) }; at += C.frames;
  }
  const H = new Uint16Array(F.length); for (let i = 0; i < F.length; i++) H[i] = THREE.DataUtils.toHalfFloat(F[i]); const t = new THREE.DataTexture(H, WIDE, F.length / 4 / WIDE, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; once(t); return { map: t, list: T, F };
}
