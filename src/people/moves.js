// What the body does: standing, sitting, reading, chopping, planing, eating, sleeping. Every pose is written from the spot where the person is (right, forward, up) and then set into the house.
import { add, sub, mul, cross, unit, mix, dot, axis, by, turn, back, slerp, euler, ONE, carry as carry3 } from './math.js';
import { clamp, smooth, lerp } from '../util.js';
import { stand, between } from './rig.js';
import { pose as recorded, read as row, WIDE, length } from './acts.js';

const TAU = Math.PI * 2, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, wave = (t, p, a = 0) => Math.sin((t / p) * TAU + a), SIDE = { L: -1, R: 1 };
/** Value of a track [[time, value]...] at t, eased between the marks */
export function track(K, t) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const a = K[i - 1], b = K[i], k = ease((t - a[0]) / (b[0] - a[0])); return Array.isArray(a[1]) ? mix(a[1], b[1], k) : lerp(a[1], b[1], k); } return K[K.length - 1][1]; }

/** Sets a pose into the house: spot, height of the floor there, direction */
export function place(P, x, y, z, a) {
  const c = Math.cos(a), s = Math.sin(a), Z = axis([0, 0, 1], a), v = (p) => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c, z + p[2]], d = (p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]], hand = (h) => ({ ...h, p: v(h.p), q: by(Z, h.q), pole: d(h.pole) }), foot = (f) => ({ ...f, p: v(f.p), yaw: f.yaw + a, q: by(Z, f.q ?? axis([0, 0, 1], f.yaw)), pole: d(f.pole) });
  const I = P.items && Object.fromEntries(Object.entries(P.items).filter(([, i]) => i).map(([n, i]) => [n, [v(i[0]), by(Z, i[1]), i[2] ?? 1]]));
  return { ...P, hip: v(P.hip), hq: by(Z, P.hq), L: hand(P.L), R: hand(P.R), l: foot(P.l), r: foot(P.r), a, items: I };
}
/** A hand that holds a stick: point on its axis, direction towards the thumb, where the palm faces */
export function grasp(g, s, at, d, palm, pole, grip = [0.7, 0.75, 0.8, 0.8, 0.8]) { // side and free: as in rig.js
  d = unit(d); const p = unit(sub(palm, mul(d, dot(palm, d)))), f = s === 'R' ? cross(p, d) : cross(d, p); return { p: add(add(at, f, -0.092 * g.k), p, -0.034), q: g.rig.hand(s, f, p), pole, grip, side: s, free: 0, rod: { at, d } }; }
/** A hand laid somewhere: wrist, where the fingers and the palm point */
const lay = (g, s, p, f, palm, pole = [SIDE[s] * 0.6, -0.8, -0.2], grip = [0.15, 0.2, 0.22, 0.25, 0.3]) => ({ p, q: g.rig.hand(s, f, palm), pole, grip, side: s, free: 0 });
/** Something thin (a fork, a pencil) between thumb and forefinger of a hand turned by q: tip: where its end is, long: from the tip to the fingers. Gives the hand, where the fingers are and where the thing points */
function pinch(g, s, tip, q, long, pole, grip) { const [a, n] = g.rig.rest[s].hand, f = turn(q, a), p = turn(q, n), th = s === 'R' ? cross(f, p) : cross(p, f), dir = unit(add(add(mul(f, 0.62), p, 0.70), th, 0.22)), hold = add(tip, dir, -long); return [{ p: add(add(add(hold, f, -0.108 * g.k), p, -0.050), th, -0.030), q, pole, grip, side: s, free: 0 }, hold, dir]; }
/** Turns the head (and the eyes a little more) towards a spot in the person's own frame */
export function look(g, P, to, k = 1) { const up = add(P.hip, turn(P.hq, turn(euler(P.spine[0] * 0.7, P.spine[1] * 0.7, P.spine[2]), [0, 0.03, g.rig.len.up]))), chest = by(P.hq, euler(P.spine[0], P.spine[1], P.spine[2])), d = unit(turn(back(chest), sub(to, up))), yaw = clamp(Math.atan2(-d[0], d[1]), -1.25, 1.25), pitch = clamp(-Math.asin(clamp(d[2], -1, 1)), -0.8, 1.0), n = P.neck; P.neck = [lerp(n[0], pitch * 0.82, k), n[1], lerp(n[2], yaw * 0.84, k)]; P.eye = [clamp(yaw - P.neck[2], -0.45, 0.45) * Math.min(k * 1.3, 1), clamp(pitch - P.neck[0], -0.3, 0.35) * Math.min(k * 1.3, 1)]; return P; }

/** How far apart the feet stand and how far they point outwards: where a walk ends, so begins what is done there */
export const APART = 0.105, OUT = 0.14;
const foot = (g, k, y = 0, z = 0) => ({ p: [k * APART * g.k, y, g.rig.sole + z], yaw: -k * OUT, tilt: 0, pole: [k * 0.2, 1, 0], toe: 0 });
/** Mean of a recording, and how far a moment of it is from that */
const MEAN = new WeakMap(), mean = (a) => { let m = MEAN.get(a); if (!m) { m = new Float64Array(WIDE); const n = a.length / WIDE; for (let i = 0; i < a.length; i++) m[i % WIDE] += a[i] / 8192 / n; MEAN.set(a, m); } return m; };
const LEAF = new Float64Array(WIDE);
/** Small movements of someone who only stands or sits, from a recording, laid over a pose that is made here. k: how much of them */
export function alive(g, P, t, n = 'wait', k = 1) {
  const a = g.acts?.[n]; if (!a) return P; const o = row(a, t, true, LEAF), m = mean(a), d = (i) => (o[i] - m[i]) * k, q = [m[3], m[4], m[5], m[6]], l = Math.hypot(...q), h = [d(0), d(1), d(2)], r = by([o[3], o[4], o[5], o[6]], [-q[0] / l, -q[1] / l, -q[2] / l, q[3] / l]);
  P.hip = add(P.hip, h); P.hq = by(slerp(ONE, r, Math.min(k, 1)), P.hq); P.spine = [P.spine[0] + d(7), P.spine[1] + d(8), P.spine[2] + d(9)]; P.neck = [P.neck[0] + d(10), P.neck[1] + d(11), P.neck[2] + d(12)]; for (const s of 'LR') if (P[s].free) P[s].p = add(P[s].p, h); return P;
}
/** A recorded act, brought to where this person's feet stand */
export function act(g, n, t) {
  const P = recorded(g.acts[n], t), c = mul(add(P.l.p, P.r.p), 0.5), k = clamp((APART * g.k * 2) / Math.max(Math.abs(P.r.p[0] - P.l.p[0]), 0.05), 0.4, 1.3), to = [(P.hip[0] - c[0]) * k - P.hip[0], -c[1], 0]; P.hip = add(P.hip, to); for (const s of 'LR') { P[s].p = add(P[s].p, to); P[s].free = 1; P[s].grip = REST; } P.neck[1] *= 0.55; P.l = foot(g, -1); P.r = foot(g, 1); return P;
}
const REST = [0.3, 0.26, 0.34, 0.4, 0.46];
/** Standing at ease */
export function idle(g, t) { return g.acts ? act(g, 'wait', t * 0.92 + g.seed * 1.7) : stood(g, t); }
/** Standing over some work: the frame that hands, chest and hips are then set into. w: how much one shifts about */
export function stood(g, t, w = 0.4) {
  const P = stand(), L = g.rig.len, b = wave(t, 3.9, g.seed), sh = L.hip + g.rig.joint('armL')[2] - g.rig.joint('legL')[2]; P.hip = [0, 0.02, L.hip - 0.02]; P.hq = euler(0.02, 0, 0); P.spine = [0.045 + b * 0.008, 0, 0]; P.neck = [0.02, 0, 0];
  for (const s of 'LR') { const k = SIDE[s]; P[s] = { ...P[s], ...lay(g, s, [k * (0.245 + 0.02 * g.k), 0.045 + b * 0.004, sh - 0.475 * g.k], [k * 0.05, 0.22, -1], [-k, 0.1, 0], [k * 0.55, -1, 0], REST), free: 1 }; }
  P.l = foot(g, -1); P.r = foot(g, 1); return alive(g, P, t + g.seed * 1.7, 'wait', w);
}
/** Sitting: h is the height of the seat; reach: how far the feet are; back: leaning */
export function seat(g, t, h, { reach = 0.44, back: bk = 0.08, foot: f = 0, live = 1 } = {}) {
  const P = stand(), b = wave(t, 4.1, g.seed); P.hip = [0, 0, h + 0.098 * g.k]; P.hq = euler(-bk - 0.10, 0, 0); P.spine = [0.13 - bk * 0.35 + b * 0.007, 0, 0]; P.neck = [0.05 + bk * 0.5, 0, 0];
  for (const s of 'LR') { const k = SIDE[s]; P[s] = { ...P[s], ...lay(g, s, [k * 0.135, 0.25 * g.k, h + 0.225 * g.k], [-k * 0.3, 0.95, -0.24], [-k * 0.1, -0.15, -1], [k * 0.8, -0.7, 0.05], [0.25, 0.3, 0.34, 0.37, 0.4]), free: 1 }; const q = foot(g, k, reach * g.k, f); q.pole = [k * 0.22, 0.75, 1]; P[s === 'L' ? 'l' : 'r'] = q; }
  const n = g.acts && 'sit', a = n && g.acts[n]; if (a && live) { const o = row(a, t, true, LEAF), m = mean(a), d = (i) => (o[i] - m[i]) * live * 0.6; P.spine = [P.spine[0] + d(7), P.spine[1] + d(8), P.spine[2] + d(9)]; P.neck = [P.neck[0] + d(10), P.neck[1] + d(11), P.neck[2] + d(12)]; P.hq = by(P.hq, axis([0, 1, 0], d(0) * 1.5)); } return P;
}
/** Head and shoulders in the person's own frame, to bring things to the mouth */
const mouth = (g, P) => { const c = by(P.hq, euler(P.spine[0] * 0.9, P.spine[1] * 0.9, P.spine[2])), o = add(P.hip, turn(c, [0, 0.02, g.rig.len.up])), h = by(c, euler(P.neck[0], P.neck[1], P.neck[2])); return [add(o, turn(h, [0, 0.105 * g.k, -0.04 * g.k])), h]; };

// ---- reading
export function read(g, t, h, opt = {}) {
  const P = seat(g, t, h, { reach: 0.60, back: 0.36, ...opt }), sw = wave(t, 9) * 0.006, B = [sw, 0.345 * g.k, h + 0.50 * g.k + wave(t, 4.1, g.seed) * 0.004], tilt = -0.62, q = axis([1, 0, 0], tilt), out = (p) => add(B, turn(q, p)), T = t % 13, flip = ease((T - 9.6) / 1.1), go = ease((T - 8.7) / 0.9) * (1 - ease((T - 10.9) / 0.9));
  const hold = (s) => { const k = SIDE[s]; return { side: s, free: 0, p: out([k * 0.155, 0.02, -0.125]), q: g.rig.hand(s, turn(q, unit([-k * 0.62, 0.20, 0.62])), turn(q, unit([-k * 0.25, -0.95, 0.1]))), pole: [k * 0.75, -0.35, -0.75], grip: [0.55, 0.16, 0.14, 0.14, 0.18] }; }; P.L = hold('L'); const R = hold('R'), turnTo = (u) => { const a = u * Math.PI, x = Math.cos(a) * 0.125; return out([x, -0.055 - Math.sin(a) * 0.10, 0.03]); }, w = turnTo(flip); P.R = { ...R, p: mix(R.p, add(w, [0.05, -0.05, -0.10]), go), q: slerp(R.q, g.rig.hand('R', turn(q, unit([-0.62, 0.15, 0.75])), turn(q, unit([-0.55, 0.75, -0.2]))), go), grip: mix(R.grip, [0.5, 0.25, 0.4, 0.5, 0.55], go) };
  if (h < 0.38) { P.l.p = [0.07, 0.78 * g.k, 0.13]; P.r.p = [0.02, 0.76 * g.k, g.rig.sole]; P.l.tilt = -0.5; P.r.tilt = -0.42; P.l.pole = [-0.12, 0.3, 1]; P.r.pole = [0.16, 0.3, 1]; }
  look(g, P, add(B, [wave(t, 4.7) * 0.05, 0, 0.02 - ((t % 13) / 13) * 0.05])); P.lid = 0.28; const a = flip * Math.PI, open = 0.42; P.items = { book: [B, q], page: T > 9.6 && T < 10.75 ? [out([0, -0.004, 0]), by(q, axis([0, 0, 1], -lerp(open, Math.PI - open, a / Math.PI)))] : null }; return P;
}
// ---- firewood: one log every CHOP seconds
export const CHOP = 8.6;
export function chop(g, t) {
  const c = t % CHOP, n = Math.floor(t / CHOP), P = stood(g, t, 0.35), k = g.k, top = 0.46;
  const rest0 = [-0.2, 0.2, 1.0], away = [0.85, 0.45, -0.15], a = (q) => [0, Math.cos(q), Math.sin(q)], butt = track([[0, rest0], [0.95, [0.22, 0.06, 0.82]], [1.4, [0.2, 0.07, 0.84]], [2.1, [0.10, 0.10, 0.92]], [3.0, rest0], [3.6, [0.0, 0.28, 1.06]], [4.45, [0, 0.18, 1.72]], [4.75, [0, 0.21, 1.78]], [4.98, [0, 0.35, 0.80]], [5.65, [0, 0.34, 0.80]], [6.05, [0, 0.30, 0.92]], [6.8, rest0], [CHOP, rest0]], c), d = unit(track([[0, away], [0.95, [0.3, 0.75, -0.55]], [1.4, [0.35, 0.72, -0.5]], [2.1, [0.5, 0.65, -0.3]], [3.0, away], [3.6, [0.05, 0.9, 0.4]], [4.45, a(2.25)], [4.75, a(2.4)], [4.93, a(0.55)], [4.98, a(-0.31)], [5.65, a(-0.31)], [6.05, a(-0.12)], [6.8, away], [CHOP, away]], c));
  const up = smooth(3.4, 4.6, c) * (1 - smooth(4.75, 4.99, c)), low = smooth(4.8, 4.99, c) * (1 - smooth(5.5, 6.8, c)), fetch = smooth(0.05, 0.85, c) * (1 - smooth(1.5, 2.3, c)), set = smooth(1.3, 1.9, c) * (1 - smooth(2.45, 3.1, c));
  const slide = track([[0, 0.4], [0.95, 0.3], [1.5, 0.3], [3.0, 0.4], [4.4, 0.43], [4.95, 0.17], [5.6, 0.2], [6.8, 0.4], [CHOP, 0.4]], c), at = (l) => add(butt, d, l * k); P.R = grasp(g, 'R', at(slide), d, [-1, 0, 0.1], [0.8, -0.4, -0.3]); const lh = grasp(g, 'L', at(0.055), d, [1, 0, 0.1], [-0.8, -0.4, -0.3]);
  // the left hand takes a log from the heap on the left and stands it on the block
  const free = c < 3.1, logTop = track([[0, [-0.47, 0.33, 0.30]], [0.95, [-0.47, 0.33, 0.30]], [1.2, [-0.46, 0.34, 0.36]], [1.95, [0, 0.93, top + 0.19]], [2.15, [0, 0.93, top + 0.16]]], c), palm = [0.9, 0.35, 0], hold = grasp(g, 'L', add(logTop, [-0.075, -0.02, 0.08]), [0, 0, 1], palm, [-0.7, -0.6, 0], [0.5, 0.35, 0.35, 0.38, 0.4]), rest = lh, w = free ? smooth(0.25, 0.98, c) * (1 - smooth(2.2, 3.05, c)) : 0; P.L = { ...rest, two: [rest, hold, w] };
  P.hip = [P.hip[0] - 0.07 * fetch + 0.01 * up, P.hip[1] - 0.04 - 0.10 * fetch - 0.10 * low + 0.13 * set, P.hip[2] - 0.25 * fetch - 0.10 * low - 0.05 * set + 0.012 * up]; P.hq = by(euler(0.38 * fetch + 0.34 * low + 0.30 * set - 0.05 * up, -0.05 * fetch, 0.32 * fetch), P.hq); P.spine = [P.spine[0] + 0.55 * fetch + 0.44 * low + 0.44 * set - 0.16 * up, P.spine[1] - 0.12 * fetch, P.spine[2] + 0.18 * fetch]; P.l = { ...P.l, p: [-0.2 * k, 0.06, g.rig.sole], yaw: 0.25, pole: [-0.28, 1, 0] }; P.r = { ...P.r, p: [0.2 * k, -0.05, g.rig.sole], yaw: -0.3, pole: [0.3, 1, 0] };
  look(g, P, fetch > 0.4 ? [-0.5, 0.35, 0.3] : [0, 0.93, top + 0.2 - 0.1 * low]); P.jaw = 0.25 * low; const one = c < 4.95, side = n % 3, fly = c - 4.95, half = (s, j) => { const f = clamp(fly / 0.55), r = [s * (0.014 + (0.426 + 0.12 * ((n * 7 + j * 3) % 3)) * ease(f * 1.1)), 0.93 + (((n + j) % 3) - 1) * 0.16 * f, Math.max(top + 0.16 + 0.35 * f - 1.05 * f * f, 0.055)], a = Math.min(f * 1.15, 1) * 1.571; return [r, by(axis([0, 0, 1], ((n % 5) - 2) * 0.3 * f), by(axis([0, 1, 0], s * a), axis([0, 0, 1], s > 0 ? -1.571 : 1.571)))]; };
  P.items = { axe: [butt, carry3([0, 1, 0], [1, 0, 0], d, [1, 0, 0])], log: one && c > 0.9 ? [add(logTop, [0, 0, 0]), ONE] : null }; const I = P.items; for (let i = 0; i < 3; i++) { const now = i === side; if (now && !one) { I[`h${i * 2}`] = half(-1, 0); I[`h${i * 2 + 1}`] = half(1, 1); } else { const m = now ? n - 3 : n - ((side - i + 3) % 3), q = (s, j) => { const x = s * (0.44 + 0.12 * ((((m * 7 + j * 3) % 3) + 3) % 3)), y = 0.93 + ((((m + j) % 3) + 3) % 3 - 1) * 0.16; return [[x, y, 0.055], by(axis([0, 0, 1], ((((m % 5) + 5) % 5) - 2) * 0.3), by(axis([0, 1, 0], s * 1.571), axis([0, 0, 1], s > 0 ? -1.571 : 1.571)))]; }; I[`h${i * 2}`] = now && c < 0.4 ? q(-1, 0) : now ? q(-1, 0) : q(-1, 0); I[`h${i * 2 + 1}`] = q(1, 1); } } P.hit = c > 4.95 && c < 5.05 ? n : -1; return P;
}
// ---- planing a board on two horses; the board lies across, 0.46 in front
export function plane(g, t) {
  const c = t % 1.7, j = t % 23, look2 = smooth(16.5, 17.3, j) * (1 - smooth(20.6, 21.6, j)), st = c < 0.85 ? ease(c / 0.85) : 1 - ease((c - 0.85) / 0.85), u = look2 > 0 ? lerp(st, 0.5, look2) : st, x = lerp(0.33, -0.31, u), lift = c > 0.85 ? 0.004 : 0, k = g.k, B = [x, 0.47, 0.8 + lift], P = stood(g, t, 0.35); P.hip = [P.hip[0] + lerp(0.15, -0.16, u), P.hip[1], P.hip[2] - 0.075 - 0.02 * u]; P.hq = by(euler(0.26, -0.05, 0.35), P.hq); P.spine = [P.spine[0] + 0.42 + 0.05 * u, P.spine[1] + lerp(0.10, -0.12, u), P.spine[2] + 0.05]; P.l = { ...P.l, p: [-0.3 * k, 0.05, g.rig.sole], yaw: 0.75, pole: [-0.65, 0.8, 0] }; P.r = { ...P.r, p: [0.24 * k, -0.12, g.rig.sole], yaw: 0.05, pole: [0.15, 1, 0] };
  P.R = grasp(g, 'R', add(B, [0.09, 0, 0.09]), [0.25, 0, 1], [-1, 0.1, 0.2], [0.75, -0.55, 0.15]); P.L = lay(g, 'L', add(B, [-0.03, -0.085, 0.13]), [-0.55, 0.75, -0.28], [-0.1, -0.1, -1], [-0.7, -0.5, 0.25], [0.5, 0.35, 0.4, 0.45, 0.5]); P.L.rod = { at: add(B, [-0.085, 0, 0.1]), d: [0, 0, 1] }; look(g, P, add(B, [-0.1, 0, 0]));
  if (look2 > 0) { const s = 0.5 + 0.5 * Math.sin((j - 17.3) * 2.2), Q = lay(g, 'L', [lerp(-0.42, 0.02, s), 0.33, 0.865], [-0.1, 0.95, -0.15], [0, -0.05, -1], [-0.7, -0.5, 0.25], [0.12, 0.08, 0.08, 0.1, 0.12]); Q.rod = { at: add(Q.p, [-0.01, 0.09, 0]), d: [0, 0, 1] }; P.L = { ...P.L, two: [P.L, Q, look2] }; look(g, P, [Q.p[0], 0.45, 0.8], look2); P.spine[0] += 0.12 * look2; }
  P.items = { plane: [B, axis([0, 0, 1], Math.PI)] }; return P;
}
// ---- watering
export function water(g, t) {
  const P = stood(g, t, 0.8), p = smooth(1, 2.2, t % 14) * (1 - smooth(11, 12.4, t % 14)), k = g.k, sw = wave(t, 3.7) * 0.10 * p, at = [0.20 + sw * 0.5, lerp(0.20, 0.33, p), lerp(0.76, 0.90, p) * k], d = unit([-0.15 + sw, 1, 0]), q = by(axis([0, 0, 1], Math.atan2(-d[0], d[1])), axis([1, 0, 0], -0.62 * p)); { const u = ease(p), e = lerp(0, 1.2, u); P.R = grasp(g, 'R', add(at, turn(q, [0, -0.112 * u, -0.066 * u * u])), turn(q, [0, Math.cos(e), Math.sin(e)]), [-1, 0, -0.2], [0.6, -0.8, -0.3]); } P.hip[0] -= 0.02; P.hq = by(euler(0.05 + 0.07 * p, 0.02, -0.05), P.hq); P.spine = [P.spine[0] + 0.05 + 0.12 * p, P.spine[1] + 0.04, P.spine[2] - 0.12 + sw * 0.4]; look(g, P, [sw * 2, 1.0, 0.15]); const o = add(at, turn(q, [0, 0.36, -0.012])); P.items = { can: [at, q], water: p > 0.6 ? [o, by(axis([0, 0, 1], Math.atan2(-d[0], d[1])), ONE), (p - 0.6) / 0.4] : null }; return P;
}
// ---- at the table: h seat, the table top at 0.745, 0.72 between the middle of the table and the seat
export function dine(g, t, h, me) {
  const u = me === 'M' ? t : t * 1.07 + 6.4, c = u % 6.4, n = Math.floor(u / 6.4), sip = n % 4 === 2, talk = n % 4 === 3, P = seat(g, t, h, { reach: 0.40, back: 0.0 }); P.hip[1] = 0.02; const T = 0.747, plate = [0, 0.46, T + 0.02], lift = smooth(1.5, 2.5, c) * (1 - smooth(3.1, 4.1, c)); P.spine[0] += 0.12 + 0.10 * lift * (sip ? -0.6 : talk ? 0 : 1); const eat = !sip && !talk, w = eat ? 0 : smooth(0, 0.8, c) * (1 - smooth(5.6, 6.4, c)); P.neck[0] = lerp(0.20 - 0.10 * lift, 0.02, w); const [m] = mouth(g, P);
  { const tip = track([[0, add(plate, [0.02, 0, 0.012])], [1.3, add(plate, [-0.01, 0.02, 0.008])], [2.5, add(m, [0.0, 0.012, 0])], [3.1, add(m, [0.0, 0.012, 0])], [4.3, add(plate, [0.03, -0.02, 0.06])], [6.4, add(plate, [0.02, 0, 0.012])]], eat ? c : 0), turned = slerp(g.rig.hand('R', [-0.38, 0.84, -0.12], [-0.45, 0.05, -0.9]), g.rig.hand('R', [-0.62, 0.10, 0.74], [-0.35, -0.86, -0.15]), eat ? lift : 0), [hand, hold, dir] = pinch(g, 'R', tip, turned, 0.105, [0.55, -0.5, -0.8], [0.62, 0.62, 0.72, 0.82, 0.85]); P.R = hand; P.items = { ['fork' + me]: [hold, by(axis([0, 0, 1], Math.atan2(-dir[0], dir[1])), axis([1, 0, 0], Math.asin(clamp(dir[2], -1, 1))))] }; }
  const G = [-0.19, 0.56, T]; if (sip) { const g1 = track([[0, G], [0.9, G], [2.2, add(m, [-0.015, 0.04, -0.075])], [3.5, add(m, [-0.015, 0.04, -0.07])], [4.8, G], [6.4, G]], c), tip = 0.75 * smooth(1.9, 2.4, c) * (1 - smooth(3.3, 3.8, c)), q = axis([1, 0, 0], tip), near = smooth(0.1, 0.9, c) * (1 - smooth(4.9, 5.8, c)), A = lerp(0.2, 1.05, smooth(0.05, 0.38, g1[2] - T)), pad = add(g1, turn(q, [-0.036 * Math.cos(A), 0.036 * Math.sin(A), 0.06])), H = grasp(g, 'L', pad, turn(q, [0, 0, 1]), turn(q, [Math.cos(A), -Math.sin(A), 0]), [-0.6, 0.1, -1], [0.45, 0.42, 0.45, 0.5, 0.55]), rest = lay(g, 'L', [-0.17, 0.30, T + 0.04], [0.35, 0.9, -0.1], [0.2, 0, -1], [-0.85, -0.5, -0.3]); H.rod = { at: g1, d: turn(q, [0, 0, 1]), grip: pad, span: 0.3 }; P.L = { ...rest, two: [rest, H, near] }; P.items['glass' + me] = [g1, q]; P.neck[0] -= 0.22 * smooth(1.9, 2.4, c) * (1 - smooth(3.3, 3.8, c)); } else { P.items['glass' + me] = [G, ONE]; const s = wave(t, 1.6) * 0.04; P.L = lay(g, 'L', [-0.17 - 0.05 * w, 0.30 + 0.05 * w, T + 0.04 + w * (0.13 + s) * smooth(0.4, 1.2, c) * (1 - smooth(5.2, 6.2, c))], [0.35, 0.9, -0.1 + w * 0.5], [w * 0.8 + 0.2, 0, -1 + w * 0.7], [-0.85, -0.5, -0.4]); }
  if (w > 0) look(g, P, [0, 1.44, 1.16], w * (talk ? 1 : 0.6 * (1 - lift))); P.jaw = talk ? w * 0.3 * Math.abs(wave(t, 0.42)) * (0.5 + 0.5 * Math.abs(wave(t, 1.9))) : c > 3 && c < 6 && eat ? 0.18 * Math.abs(wave(t, 0.75)) : lift > 0.6 && eat ? 0.8 : 0.0; return P;
}
// ---- on the sofa
export function tv(g, t, h, me) {
  const P = seat(g, t, h, { reach: me === 'M' ? 0.52 : 0.40, back: 0.34 }), k = g.k, laugh = smooth(0.92, 0.97, Math.sin(t * 0.13 + 1)) * wave(t, 0.32) * 0.02;
  if (me === 'M') { P.spine[1] = 0.05; P.R = lay(g, 'R', [0.60, -0.06, h + 0.60], [0.75, 0.25, -0.55], [0.1, 0.65, -0.75], [0.7, -0.75, 0.35], [0.2, 0.3, 0.35, 0.4, 0.45]); const r = 1 - smooth(1.5, 3, t % 47) + smooth(44, 46, t % 47), q = by(axis([0, 0, 1], 0.12), axis([1, 0, 0], 0.15 + 0.3 * r)), at = [-0.16, 0.33 + 0.05 * r, h + 0.215 + 0.09 * r]; P.L = grasp(g, 'L', at, turn(q, [0, 1, 0]), [0.2, 0, -1], [-0.8, -0.45, -0.3], [0.45, 0.5, 0.7, 0.75, 0.8]); P.L.q = g.rig.hand('L', turn(q, [0.25, 0.96, 0]), turn(q, [0.25, 0, 1])); P.L.p = add(at, [-0.02, -0.1, -0.03]); P.items = { remote: [at, q] }; P.r.p = [0.17, 0.56 * k, g.rig.sole]; }
  else { P.hip[0] = -0.20; P.hq = euler(-0.40, -0.14, -0.10); P.spine = [0.02 + laugh, -0.22, 0]; P.neck = [0.30, -0.20, 0]; P.l.p = [-0.22, 0.44 * k, g.rig.sole]; P.r.p = [-0.10, 0.34 * k, g.rig.sole]; P.r.yaw = 0.2; P.L = lay(g, 'L', [-0.33, 0.24, h + 0.24], [0.75, 0.6, -0.1], [0.1, -0.1, -1], [-0.8, -0.4, -0.1]); P.R = lay(g, 'R', [-0.08, 0.25, h + 0.27], [-0.55, 0.8, -0.1], [-0.1, -0.1, -1], [0.8, -0.4, -0.1]); }
  const e = P.neck[1]; look(g, P, [0.0, 1.45, 0.62], 0.7); P.neck[1] = e; P.lid = 0.1; return P;
}
// ---- by the fire in the evening, on a stump: hands in the lap or held out to it, a word now and then
export function warm(g, t, h, me) {
  const T = 23, u = (t + (me === 'M' ? 0 : 7)) % T, w = smooth(6, 8.2, u) * (1 - smooth(14, 16.5, u)), P = seat(g, t, h, { reach: 0.42, back: -0.18 }), k = g.k; P.spine[0] += 0.07 + 0.05 * w;
  for (const s of 'LR') { const q = SIDE[s], rest = lay(g, s, [q * 0.055, 0.33 * k, h + 0.235 * k], [-q * 0.75, 0.62, -0.3], [-q * 0.3, -0.2, -0.93], [q * 0.9, -0.5, 0.05], [0.35, 0.5, 0.55, 0.58, 0.6]), out = lay(g, s, [q * 0.13, 0.50 * k + 0.012 * wave(t, 2.7, g.seed + q), h + 0.35 * k + 0.012 * wave(t, 3.4, g.seed - q)], [-q * 0.12, 0.85, 0.42], [0, 0.45, -0.88], [q * 0.8, -0.6, -0.25], [0.12, 0.16, 0.18, 0.2, 0.24]); if (s === 'R') { rest.p = add(rest.p, [0, 0.035, 0.03]); } P[s] = { ...between(rest, out, w), side: s, free: 1 - w }; }
  const talk = say(t, me, 23), hear = say(t, me === 'M' ? 'W' : 'M', 23), to = Math.max(talk, hear * 0.9); look(g, P, [0.12 * wave(t, 9, g.seed), 1.35, 0.42], 0.75 * (1 - to)); if (to && g.mate) look(g, P, g.mate, 0.9 * to); P.say = talk; P.smile = 0.25 * to; return P;
}
/** Whose turn it is to talk, 0 to 1, when two of them say something every T seconds */
const say = (t, me, T) => { const n = Math.floor(t / T), u = t - n * T; return (n % 2 === 0) === (me === 'M') ? smooth(16.5, 17.3, u) * (1 - smooth(21.6, 22.4, u)) : 0; };
// ---- a cup of coffee on the deck; the mug is in the hand on the side of the little table
export function coffee(g, t, me) {
  const P = stood(g, t, 0.7), u = t + (me === 'M' ? 0 : 4.3), c = u % 11, lift = smooth(4, 5.3, c) * (1 - smooth(6.7, 8, c)), k = g.k, s = me === 'M' ? 'L' : 'R', q = SIDE[s]; P.spine[0] -= 0.02 * lift; P.neck[0] += 0.03; const [m, h] = mouth(g, P), rest = [q * 0.13 + P.hip[0] * 0.9, 0.28 + P.hip[1], 1.06 * k], at = mix(rest, add(m, turn(h, [q * 0.004, 0.036, -0.092])), lift), tip = axis([1, 0, 0], 0.5 * smooth(5.1, 5.6, c) * (1 - smooth(6.4, 6.9, c))), A = lerp(0.39, 1.05, lift), a = axis([0, 0, 1], s === 'R' ? A : Math.PI - A), T = by(tip, a); // at the mouth the hand comes round before the cup
  P[s] = grasp(g, s, add(at, turn(T, [0.062, 0, 0.047])), turn(tip, [0, 0, 1]), turn(tip, [-q * Math.cos(A), -Math.sin(A), 0]), [q * 0.6, lerp(-0.5, 0.1, lift), -1], [0.5, 0.72, 0.74, 0.76, 0.8]);
  P[s].rod = { at, d: turn(tip, [0, 0, 1]), grip: add(at, turn(T, [0.062, 0, 0.047])), span: 0.25, item: 'mug' + me }; P.items = { ['mug' + me]: [at, T] }; const n = Math.floor(u / 11) % 2, to = (1 - lift) * (n ? smooth(8, 8.8, c) * (1 - smooth(10.3, 11, c)) + smooth(0, 0.6, c) * (1 - smooth(3, 3.8, c)) * 0 : smooth(0.2, 1, c) * (1 - smooth(3, 3.8, c))); look(g, P, [wave(t, 19) * 2.5, 8, 1.1], (1 - lift) * (1 - to) * 0.85); if (to && g.mate) look(g, P, g.mate, to * 0.9); P.neck[0] -= 0.10 * lift; P.say = to * (n ? 0.8 : 0); P.smile = 0.3 * to; return P;
}
// ---- the two of them talking on the lawn: one tells, the other listens, then the other way round
export function chat(g, t) {
  const L = length(g.acts.tell), n = Math.floor(t / L), u = t - n * L, mine = (n % 2 === 0) === (g.id === 'M'), of = (m) => act(g, m ? 'tell' : 'hear', m ? u : t); let P = of(mine); if (n && u < 1.6) P = between(of(!mine), P, smooth(0, 1.6, u));
  if (g.mate) { const away = smooth(0.72, 0.9, wave(t, 9.7, g.seed * 2)) * 0.6; look(g, P, g.mate, 0.8 * (1 - away)); } P.say = mine ? smooth(0.5, 1.2, u) * (1 - smooth(L - 0.9, L - 0.2, u)) : 0.35 * smooth(0.93, 0.98, wave(t, 5.3, g.seed)); P.smile = 0.25 + 0.35 * smooth(0.4, 0.9, wave(t, 13, 1)); return P;
}
// ---- at the kitchen worktop
export function cook(g, t) {
  const P = stood(g, t, 0.8), a = t * 2.4 + 0.5 * Math.sin(t * 0.7), rest = smooth(0.55, 0.8, wave(t, 17)), c = [0.06 + Math.cos(a) * 0.045 * (1 - rest), 0.40 + Math.sin(a) * 0.045 * (1 - rest), 1.06], d = unit([-0.15, 0.25, -1]), hold = add(c, d, -0.05); P.R = grasp(g, 'R', hold, mul(d, -1), [-0.8, 0.5, 0], [0.8, -0.5, -0.3]); P.L = lay(g, 'L', [-0.2, 0.34, 1.0], [0.2, 0.95, -0.1], [0, -0.05, -1], [-0.8, -0.5, 0]); P.spine[0] += 0.12; look(g, P, [0, 0.42, 0.95], 0.9 * (1 - rest)); if (rest) look(g, P, [0.4, 3, 1.4], 0.8 * rest); P.items = { spoon: [hold, by(axis([0, 0, 1], Math.atan2(-d[0], d[1])), axis([1, 0, 0], Math.asin(d[2])))] }; return P;
}
// ---- to bed: on its edge, then on the back or the side. The person faces the foot of the bed; h: top of the mattress
export function sleep(g, t, h, me) {
  const P = stand(), k = g.k, b = wave(t, me === 'M' ? 4.6 : 4.2, g.seed), z = h + 0.115 * k, hip = -0.93 * k; P.hip = [0, 0, z]; P.lid = 1; P.neck = [0.12, 0, 0]; void hip;
  if (me === 'M') { P.hq = euler(-1.545, 0, 0); P.spine = [0.03 + b * 0.012, 0, 0]; P.neck = [0.20, 0, 0.28]; P.L = lay(g, 'L', [-0.27, -0.10, z - 0.05], [-0.1, 0.95, -0.1], [0.4, 0, -1], [-1, 0.1, 0.2]); P.R = lay(g, 'R', [0.13, -0.26, z + 0.115 + b * 0.006], [-0.9, 0.3, -0.12], [0, 0, -1], [1, 0.1, 0.3]); P.l = { p: [-0.12, 0.84 * k, h + 0.075], q: by(euler(0, 0, 0.25), axis([1, 0, 0], 1.25)), yaw: 0.25, tilt: 0, pole: [-0.25, 0, 1], toe: 0 }; P.r = { p: [0.13, 0.84 * k, h + 0.075], q: by(euler(0, 0, -0.3), axis([1, 0, 0], 1.25)), yaw: -0.3, tilt: 0, pole: [0.3, 0, 1], toe: 0 }; }
  else { P.hip = [0, 0, h + 0.15 * k]; P.hq = by(axis([0, 1, 0], -1.12), euler(-1.52, 0, 0)); P.spine = [0.22 + b * 0.012, 0, 0]; P.neck = [0.12, 0.1, 0]; P.L = lay(g, 'L', [-0.36, -0.42, h + 0.07], [-0.5, -0.8, 0], [0.1, 0, -1], [-0.8, 0.5, 0]); P.R = lay(g, 'R', [-0.40, -0.24, h + 0.10], [-0.75, -0.5, -0.1], [0, 0, -1], [0.3, 0.8, 0.5]); const f = (x, y, z2) => ({ p: [x, y, z2], q: by(axis([0, 1, 0], -1.12), axis([1, 0, 0], 1.0)), yaw: 0, tilt: 0, pole: [-1, 0.1, 0.35], toe: 0 }); P.l = f(-0.02, 0.70 * k, h + 0.07); P.r = f(-0.10, 0.62 * k, h + 0.14); }
  return P;
}
