// A day at the wooden house. The clock says who does what, the two of them walk from one thing to the next, sit down, take up a tool and put it back.
import { add, sub, mul, dot, len, cross, unit, axis, by, back, turn, mix, slerp, euler, flat, ONE } from './math.js';
import { clamp, smooth, lerp } from '../util.js';
import { between } from './rig.js';
import * as M from './moves.js';
import { way, prints, floorAt, Walk } from './walk.js';
import { read as row } from './acts.js';
import { Mien } from './mien.js';
import { hands } from './wrist.js';
import { FLOOR_AT, LOFT_AT } from '../world/own.js';
import { TABLE, FIRE, STUMPS, outside } from '../yard/place.js';

const PI = Math.PI, SEAT = { chair: 0.46, stump: STUMPS[0][2], lounge: 0.36, sofa: 0.405, bed: 0.53 }, AT = [TABLE[0], TABLE[1] + 0.2], LOUNGE = [0.2, -7.4], IN = 0.72, OUT = 1.12, SOFA = 1.88;
/** Spots: where one stands before and after, facing where; seat: middle of the seat */
const dine = (k) => ({ p: [AT[0] + k * 0.72, AT[1]], a: k * PI / 2, at: 'yard', via: [AT[0] + k * 0.72, -5.5], seat: [AT[0] + k * OUT, AT[1]] }), fire = (i) => { const [x, y] = STUMPS[i], d = [FIRE[0] - x, FIRE[1] - y], l = Math.hypot(...d); return { p: [x + (d[0] / l) * 0.37, y + (d[1] / l) * 0.37], a: Math.atan2(-d[0], d[1]), at: 'yard', seat: [x, y] }; }, sofa = (x) => ({ p: [x, SOFA - 0.5], a: PI, at: 'mid', via: [x, 1.12], seat: [x, SOFA] });
export const SPOT = {
  chop: { p: [5.2, -6.2], a: PI, at: 'yard' }, plane: { p: [-7.2, -6.6], a: PI, at: 'yard', via: [-6.9, -5.7] }, read: { p: [LOUNGE[0], LOUNGE[1] - 0.52], a: PI, at: 'yard', via: [1.4, -8.0], seat: LOUNGE }, water: { p: [-1.42, -5.8], a: 0, at: 'yard' }, dineM: dine(-1), dineW: dine(1),
  fireM: fire(0), fireW: fire(1), chatM: { p: [0.35, -10.05], a: -1.36, at: 'yard' }, chatW: { p: [1.42, -10.2], a: 1.12, at: 'yard', via: [1.9, -9.55] }, cook: { p: [2.9, 4.98], a: 0, at: 'k3' }, coffeeM: { p: [-2.7, -1.05], a: PI + 0.3, at: 'out', via: [-2.2, -0.42] }, coffeeW: { p: [-1.75, -1.15], a: PI - 0.35, at: 'out' }, sofaM: sofa(-2.25), sofaW: sofa(-3.05), bedM: { p: [1.76, 6.2], a: -PI / 2, at: 'bedM', seat: [1.24, 6.2], up: 1 }, bedW: { p: [-0.90, 6.2], a: PI / 2, at: 'bedW', seat: [-0.38, 6.2], up: 1 },
};
const both = (n, id) => SPOT[n + id] || SPOT[n];
/** What there is to do. every, calm: when it can be left; tool: what is taken up for it, and by which hand; sit: height of the seat; take: seconds to begin */
const DO = {
  chop: { pose: (g, t) => M.chop(g, t + 5.56), every: M.CHOP, tool: ['axe', 'R'], take: 1.7 }, plane: { pose: (g, t) => M.plane(g, t), every: 1.7, calm: (t) => t % 23 < 15, tool: ['plane', 'R'], take: 1.7 }, read: { pose: (g, t) => M.read(g, t, SEAT.lounge), calm: (t) => t % 13 < 7, tool: ['book', 'R'], sit: SEAT.lounge, take: 2.4 }, water: { pose: (g, t) => M.water(g, t), every: 14, tool: ['can', 'R'], take: 2.2 },
  dine: { pose: (g, t) => M.dine(g, t, SEAT.chair, g.id), every: 6.4, sit: SEAT.chair, slide: OUT - IN, tool: ['fork', 'R'], take: 1.6 }, chat: { pose: (g, t) => M.chat(g, t), take: 1.0 }, cook: { pose: (g, t) => M.cook(g, t), tool: ['spoon', 'R'], take: 2.0 }, coffee: { pose: (g, t) => M.coffee(g, t, g.id), calm: (t) => t % 11 < 2, tool: ['mug', { M: 'L', W: 'R' }], take: 2.2 },
  fire: { pose: (g, t) => M.warm(g, t, SEAT.stump, g.id), sit: SEAT.stump, calm: (t) => t % 23 < 5, take: 1.2 },
  tv: { pose: (g, t) => M.tv(g, t, SEAT.sofa, g.id), sit: SEAT.sofa, spot: 'sofa', tool: ['remote', 'L'], take: 2.0 }, sofa: { pose: (g, t) => M.read(g, t, SEAT.sofa, { reach: 0.5, back: 0.3 }), sit: SEAT.sofa, spot: 'sofa', calm: (t) => t % 13 < 7, tool: ['book', 'R'], take: 2.4 }, sleep: { pose: (g, t) => M.sleep(g, t, SEAT.bed, g.id), sit: SEAT.bed, spot: 'bed', bed: true },
};
const tool = (n, id) => { const T = DO[n].tool; return T && [T[0] + (/fork|mug/.test(T[0]) ? id : ''), T[1][id] || T[1]]; };
/** The day, Tbilisi hours. Pairs: he, she. A list goes round, one thing after another */
const OUTSIDE = [['chop', 'read'], ['plane', 'water'], ['chat', 'chat'], ['chop', 'read'], ['plane', 'water'], ['cook', 'read'], ['coffee', 'coffee'], ['plane', 'cook']], INSIDE = [['sofa', 'cook'], ['tv', 'tv'], ['cook', 'sofa'], ['tv', 'tv']], TURN = 150;
/** What the clock asks for. sec: seconds of the day in Tbilisi; indoors: too cold, wet or dark for the yard; fire: one burns in the yard */
export function plan(sec, indoors, id, fire = false) {
  const h = sec / 3600, i = id === 'M' ? 0 : 1; if (h < 7.5 || h >= 23) return 'sleep'; if (h < 8.25) return indoors ? ['cook', 'tv'][i] : 'coffee'; if (h >= 13.75 && h < 14.75) return indoors ? 'tv' : 'dine'; if (h >= 19.5) return fire ? 'fire' : 'tv'; const L = indoors ? INSIDE : OUTSIDE, k = Math.floor((sec + (i ? -7 : 0)) / TURN); return L[((k % L.length) + L.length) % L.length][i];
}
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
/** Feet that have to stand somewhere else go there one after the other and do not slide. k: 0 to 1; the weight is on the other foot meanwhile */
function steps(A, B, P, k, seated) {
  const move = (n) => Math.hypot(A[n].p[0] - B[n].p[0], A[n].p[1] - B[n].p[1], A[n].p[2] - B[n].p[2]) + 2 * Math.acos(Math.min(Math.abs(A[n].q[0] * B[n].q[0] + A[n].q[1] * B[n].q[1] + A[n].q[2] * B[n].q[2] + A[n].q[3] * B[n].q[3]), 1)) * 0.1, far = { l: move('l'), r: move('r') }; if (far.l < 0.01 && far.r < 0.01) return P;
  const first = far.l > far.r ? 'l' : 'r';
  for (const n of ['l', 'r']) { const w = smooth(0.01, 0.07, far[n]), u = n === first ? clamp((k - 0.04) / 0.46) : clamp((k - 0.5) / 0.46), e = ease(u), b = Math.sin(PI * u) * w; P[n] = { ...between(A[n], B[n], e), toe: b * 0.25 }; P[n].p = add(P[n].p, [0, 0, b * (0.03 + 0.12 * Math.min(far[n], 0.5))]); P[n].tilt = lerp(A[n].tilt, B[n].tilt, e) + b * 0.3; if (!seated && b) { const o = n === 'l' ? B.r.p : B.l.p, q = n === 'l' ? A.r.p : A.l.p, at = mix(q, o, 0.5); P.hip = [lerp(P.hip[0], at[0], b * 0.4), lerp(P.hip[1], at[1], b * 0.4), P.hip[2] - b * 0.012]; } }
  return P;
}
/** Sitting down and standing up as recorded: how the hips go back and down, how far hips, chest and head nod on the way */
function settle(g, A, B, k, up) {
  const a = g.acts?.[up ? 'up' : 'down']; if (!a) return between(A, B, ease(k)); const n = a.length / 5, x = clamp(k) * (n - 1), i = Math.min(Math.floor(x), n - 2), u = x - i, c = (j) => (a[i * 5 + j] * (1 - u) + a[i * 5 + 5 + j] * u) / 8192, m = clamp(c(1)), P = between(A, B, ease(k)); P.hip = [lerp(A.hip[0], B.hip[0], c(0)), lerp(A.hip[1], B.hip[1], c(0)), lerp(A.hip[2], B.hip[2], c(1))]; P.hq = by(slerp(A.hq, B.hq, m), axis([1, 0, 0], -c(2) * 0.85)); P.spine = mix(A.spine, B.spine, m); P.spine[0] += c(3); P.neck = mix(A.neck, B.neck, m); P.neck[0] += c(4) * 0.8; const h = ease(k * 1.25 - 0.1); for (const s of 'LR') P[s] = between(A[s], B[s], h); return P;
}
/** Somebody who reaches for a thing with one hand: leans, and bends the knees when it lies low. at, q: where the wrist has to be */
function toward(g, B, s, at, q, grip, seated) {
  const L = g.rig.len, most = (L.arm + L.fore) * 0.93, k = s === 'R' ? 1 : -1, J = g.rig.J, sh = [k * Math.abs(g.rig.joint('arm' + s)[0]), g.rig.joint('arm' + s)[1] - J[0][1] + g.rig.mid[1], g.rig.joint('arm' + s)[2] - g.rig.joint('legL')[2]], d = turn(back(B.hq), sub(at, B.hip)), side = clamp(Math.atan2(d[0], Math.max(d[1], 0.05)), -1.1, 1.1);
  const lean = (e) => { const P = { ...B, hq: by(B.hq, euler((seated ? 0.35 : 0.62) * e, 0, -side * 0.30 * e)), spine: [B.spine[0] + 0.72 * e, B.spine[1] + side * 0.12 * e, B.spine[2] - side * 0.4 * e] }; P.hip = seated ? B.hip : add(add(B.hip, turn(B.hq, [0, -0.13 * e, 0])), [0, 0, -0.17 * e]); return P; }, far = (P) => len(sub(at, add(P.hip, turn(by(P.hq, euler(P.spine[0] * 0.8, P.spine[1] * 0.8, P.spine[2])), sh)))); let a = 0, b = 1.15; if (far(B) < most) b = 0; else for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (far(lean(m)) > most) a = m; else b = m; }
  const P = lean(b), eyes = add(P.hip, turn(by(P.hq, euler(P.spine[0], P.spine[1], P.spine[2])), [0, 0.03, L.up])), v = turn(back(by(P.hq, euler(P.spine[0], P.spine[1], P.spine[2]))), unit(sub(at, eyes))); P.neck = [clamp(-Math.asin(clamp(v[2], -1, 1)) * 0.75, -0.6, 0.8), 0, clamp(Math.atan2(-v[0], v[1]) * 0.7, -1, 1)]; P[s] = { ...B[s], p: at, q, grip, free: 0 }; if (!seated && b > 0.05) { const o = s === 'R' ? 'L' : 'R'; P[o] = { ...B[o], p: add(add(B[o].p, turn(B.hq, [0, 0.04 * b, 0])), [0, 0, -0.10 * b]) }; } return P;
}

/** One of the two: does what is asked, by way of standing up, walking there and settling down */
export class One {
  constructor(g, ground) { this.g = g; this.ground = ground; this.q = []; this.t = 0; this.act = null; this.last = null; this.things = {}; this.mien = new Mien(g.rest || {}, g.seed); }
  spot(n) { return both(DO[n].spot || n, this.g.id); }
  z(S) { return S.up ? LOFT_AT : floorAt(S.p[0], S.p[1], this.ground); }
  /** Where the seat is. x: how far a chair is still pushed back */
  at(n, x) { const S = this.spot(n), s = S.seat || S.p, u = DO[n].slide ? 1 - x : 0; return [lerp(s[0], S.p[0], u), lerp(s[1], S.p[1], u), this.z(S), S.a]; }
  /** Pose of a doing, set into the house */
  set(n, t, x = 0) {
    const D = DO[n], g = this.g, w = D.bed ? [g.id === 'M' ? 0.88 : 0.08, g.id === 'M' ? 6.42 : 6.38, LOFT_AT, PI] : this.at(n, x), o = this.other?.eyes; g.mate = null; if (o) { const c = Math.cos(w[3]), s = Math.sin(w[3]), dx = o[0] - w[0], dy = o[1] - w[1]; g.mate = Math.hypot(dx, dy) < 4 ? [dx * c + dy * s, -dx * s + dy * c, o[2] - w[2]] : null; } return M.place(hands(g, D.pose(g, t)), ...w);
  }
  stand(n, t) { const S = this.spot(n); return M.place(M.idle(this.g, t), S.p[0], S.p[1], this.z(S), S.a); }
  seat(n, t, x = 1) { const D = DO[n], S = this.spot(n); return M.place(M.seat(this.g, t, D.sit, { reach: Math.hypot(S.seat[0] - S.p[0], S.seat[1] - S.p[1]) / this.g.k, back: 0 }), ...this.at(n, D.slide ? x : 0)); }
  /** At once, as when the clock is turned */
  jump(n, t0) { this.act = n; this.q = []; this.from = null; this.t = t0; this.mien.neck = null; }
  /** Lines up all that lies between what is being done and what is asked for. Each part: d seconds, f(clock) the pose it ends in */
  go(n) {
    const a = this.act, A = DO[a], B = DO[n], Sa = this.spot(a), Sb = this.spot(n), same = Sa === Sb, q = [], rest = (n, x) => (s) => (DO[n].sit ? this.seat(n, s, x) : this.stand(n, s));
    if (A.bed) q.push({ d: 3.2, f: rest(a), lift: 0.22, rise: 1 }); else q.push({ d: A.take || 1, f: rest(a, 0), leave: a }); if (A.slide) q.push({ d: 1.3, f: rest(a, 1), slide: [0, 1] }); if (A.sit && !same) q.push({ d: 1.65, f: (s) => this.stand(a, s), settle: 'up' });
    if (!same) q.push({ walk: new Walk(this.g, prints(way(Sa, Sb), Sa.a, Sb.a, (this.g.id === 'M' ? 0.67 : 0.61) * this.g.k, this.ground, Sa.up), this.g.id === 'M' ? 1 : -1, this.g.id === 'M' ? 1 : 0.93) });
    if (B.sit && !same) q.push({ d: 1.9, f: rest(n, 1), settle: 'down' }); if (B.bed) q.push({ d: 3.6, f: (s) => this.set(n, s), lift: 0.26, act: n }); else { if (B.slide) q.push({ d: 1.5, f: rest(n, 0), slide: [1, 0] }); q.push({ d: B.take || 1, f: () => this.set(n, 0), act: n, base: rest(n, 0) }); }
    this.q = q; this.next = n; this.begin();
  }
  begin() { this.from = this.last; this.s = 0; }
  /** Takes a thing up or puts it back. A: hands empty, B: at work, k: 0 to 1 between them. The hand goes to the thing first, and only then does the thing go with the hand */
  take(n, A, B, k) {
    const [i, s] = tool(n, this.g.id) || [], R = i && REST[i](this, n), H = B.items?.[i], T = this.things, seated = !!DO[n].sit; for (const j in B.items || {}) if (B.items[j]) T[j] = B.items[j]; if (!R || !H) { const P = between(strip(A), strip(B), ease(k)); return steps(A, B, P, k, seated); }
    if (i === 'book') KEEP.book = n; const h = B[s], Q = back(H[1]), p = turn(Q, sub(h.p, H[0])), q = by(Q, h.q), near = strip(toward(this.g, A, s, add(R[0], turn(R[1], p)), by(R[1], q), h.grip, seated)), open = (g) => (Array.isArray(g) ? g.map((v) => v * 0.45) : g); near.free = 0;
    const m = 0.52; let P; if (k < m) { const u = ease(k / m); T[i] = R; P = between(strip(A), near, u); P[s].grip = mix(mix(A[s].grip, open(h.grip), ease(u * 1.6)), h.grip, smooth(0.86, 1, k / m)); P[s].p = add(P[s].p, [0, 0, Math.sin(PI * u) * 0.05]); } else { const u = ease((k - m) / (1 - m)), at = [add(mix(R[0], H[0], u), [0, 0, Math.sin(PI * u) * Math.min(len(sub(H[0], R[0])) * 0.18, 0.07)]), slerp(R[1], H[1], u), H[2] ?? 1]; T[i] = at; P = between(near, strip(B), u); P[s] = { ...P[s], p: add(at[0], turn(at[1], p)), q: by(at[1], q), grip: h.grip }; }
    return steps(A, B, P, k, seated);
  }
  /** Moves on by dt and gives the pose in the house; clock: time that never stops, for breathing and looking about */
  step(dt, clock, want) {
    let e = this.q[0]; const D = DO[this.act]; this.t += e ? 0 : dt; if (!e && want !== this.act && this.last && (!D.every || this.t % D.every < Math.max(dt, 0.04) * 1.5) && (!D.calm || D.calm(this.t)) && this.t > 3) { this.go(want); e = this.q[0]; }
    this.things = {}; let P; if (!e) { P = this.set(this.act, this.t); if (D.tool?.[0] === 'book') KEEP.book = this.act; Object.assign(this.things, P.items); this.slid = 0; } else {
      this.s += dt; const k = e.walk ? 0 : clamp(this.s / e.d);
      if (e.walk) { e.walk.step(dt); P = e.walk.pose(clock); if (this.s < 0.5 && this.from) P = { ...between(strip(this.from), strip(P), smooth(0, 0.5, this.s)), l: P.l, r: P.r, p: P.p, a: P.a }; }
      else if (e.leave) P = this.take(e.leave, e.f(clock), this.from, 1 - k); else if (e.base) P = this.take(e.act, mixed(this.from, e.base(clock), k * 3), e.f(clock), k);
      else { const T = e.f(clock), u = ease(k), F = this.from; if (e.settle) P = settle(this.g, strip(F), strip(T), k, e.settle === 'up'); else { P = between(strip(F), strip(T), u); if (e.lift) { const b = Math.sin(PI * k) * e.lift; P.l.p = add(P.l.p, [0, 0, b]); P.r.p = add(P.r.p, [0, 0, b * 0.9]); } else steps(F, T, P, k, true); } if (e.slide) this.slid = lerp(...e.slide, u); }
      P = { ...P }; if (e.walk ? e.walk.done : k >= 1) { this.q.shift(); this.last = P; this.begin(); if (!this.q.length) this.arrive(); }
    }
    this.last = P; const head = by(P.hq, euler(P.spine[0], P.spine[1], P.spine[2])); this.eyes = add(add(P.hip, turn(head, [0, 0.03, this.g.rig.len.up])), turn(by(head, euler(P.neck[0], P.neck[1], P.neck[2])), [0, 0.09, 0.06])); const O = { ...P }; if (this.act !== 'sleep' || this.q.length) this.mien.gaze(O, dt, clock); O.face = this.mien.step(O, dt, clock); return O;
  }
  arrive() { this.act = this.next; this.t = 0; this.from = null; }
  /** How far under the blanket */
  get under() { const e = this.q[0]; return !e ? (this.act === 'sleep' ? 1 : 0) : e.act === 'sleep' ? smooth(0.52, 1, this.s / e.d) : this.act === 'sleep' && this.q.length > 2 && !e.walk && e.lift ? 1 - smooth(0, 0.35, this.s / e.d) : 0; }
  /** Whether awake and downstairs, awake and upstairs, watching */
  get where() { const p = this.last?.hip || [0, 0, 0], up = p[2] > LOFT_AT + 0.2, inside = p[1] > 0.1; return { up, inside, asleep: this.act === 'sleep' && !this.q.length, tv: this.act === 'tv' && !this.q.length }; }
}
/** A pose that turns into another one within the first moments */
const mixed = (A, B, k) => (k >= 1 ? B : { ...between(strip(A), strip(B), ease(k)), a: B.a });
const strip = (P) => { const { items, p, a, ...r } = P; void items; void p; void a; return r; };
/** Where tools lie when nobody has them in hand */
const flatly = (a) => by(axis([0, 0, 1], a), axis([1, 0, 0], PI / 2)), cup = (id) => [[TABLET[0] + (id === 'M' ? -0.03 : 0.05), TABLET[1] + (id === 'M' ? 0.09 : -0.06), FLOOR_AT + 0.7], axis([0, 0, 1], id === 'M' ? 0.5 : 2.6)];
const TABLET = [-2.22, -1.46], CRATE = [-1.0, -5.5], REST = { axe: (o) => fixed('chop', o, 0, 'axe'), plane: (o) => fixed('plane', o, 0, 'plane'), book: (o, n) => ((n || KEEP.book) === 'sofa' ? [[SPOT.sofaM.seat[0] - (o.g.id === 'M' ? 0.33 : 0.31) - (o.g.id === 'M' ? 0 : 0.8), SOFA - 0.12, FLOOR_AT + 0.45], flatly(PI + 0.3)] : [[LOUNGE[0] - 0.36, LOUNGE[1] - 0.06, o.ground(...LOUNGE) + 0.61], flatly(PI - 0.25)]), can: (o) => [[CRATE[0], CRATE[1], o.ground(...CRATE) + 0.42 + 0.33], axis([0, 0, 1], -0.5)], spoon: () => [[2.98, 5.42, FLOOR_AT + 0.945], axis([0, 0, 1], 0.7)], remote: () => [[SPOT.sofaM.seat[0] + 0.30, SOFA - 0.18, FLOOR_AT + 0.44], axis([0, 0, 1], PI - 0.2)], mugM: () => cup('M'), mugW: () => cup('W'), forkM: () => laid('M'), forkW: () => laid('W') }, KEEP = {};
/** The fork beside the plate */
let lawn = () => 0; const laid = (id) => { const k = id === 'M' ? -1 : 1; return [[AT[0] + k * 0.28, AT[1] + k * 0.17, lawn(...TABLE) + 0.758], axis([0, 0, 1], k * PI / 2)]; };
const fixed = (n, o, t, i) => (KEEP[n] ??= o.g.id === 'M' ? (() => { const S = SPOT[n]; return M.place(DO[n].pose(o.g, t), S.p[0], S.p[1], floorAt(S.p[0], S.p[1], o.ground), S.a).items[i]; })() : null);

/** Both of them and all that belongs to them */
export class Life {
  constructor(list, ground) { this.ground = lawn = ground; this.g = list; this.both = list.map((g) => new One(g, ground)); this.both.forEach((o, i) => (o.other = this.both[1 - i])); this.sec = null; this.door = 0; this.home = [1, 0, 0, 0]; this.off = 0; const he = this.both.find((o) => o.g.id === 'M'); fixed('chop', he, 0, 'axe'); fixed('plane', he, 0, 'plane'); }
  /** dt: seconds since the last picture; t: seconds that never stop; sec: the clock of the map, seconds of the day; indoors: stay in */
  step(dt, t, sec, indoors, dark, wx) {
    const lit = outside(sec, wx), want = this.asked || this.both.map((o) => plan(sec, indoors, o.g.id, lit)), jumped = this.sec === null || Math.abs(sec - this.sec) > 45 || this.indoors !== indoors; if (jumped) { if (this.sec !== null && t - (this.snap ?? -9) < 1.2 && !(this.force && this.sec === null)) { this.held = true; } else { this.snap = t; this.held = false; this.sec = sec; this.indoors = indoors; this.both.forEach((o, i) => o.jump(want[i], 6 + ((sec * 0.37 + i * 41) % 60))); } } else if (!this.held) this.sec = sec;
    const T = {}, out = this.both.map((o, i) => { const other = this.both[1 - i], near = other?.last && o.last && Math.hypot(other.last.hip[0] - o.last.hip[0], other.last.hip[1] - o.last.hip[1]) < 1.5; const P = o.step(dt, t + i * 3.7, this.held || (near && other.q.length) ? o.act : want[i]); /* one after the other, not both through one spot */ Object.assign(T, o.things); return P; }); const W = this.both.map((o) => o.where); this.things(T, sec, indoors);
    const near = Math.min(...out.map((P) => Math.hypot(P.hip[0] - 0.68, P.hip[1] - 0.12))), open = Math.max(1 - smooth(0.9, 1.7, near), this.guest || 0); /* guest: something small wants through */ this.door += clamp(open - this.door, -dt * 1.6, dt * 2.2); const down = W.some((w) => !w.asleep && !w.up), up = W.some((w) => !w.asleep && w.up), tv = W.some((w) => w.tv), k = Math.min(dt * 2.5, 1), aim = [down ? (tv && dark && !W.some((w) => !w.tv && !w.asleep) ? 0.55 : 1) : 0, up ? 1 : dark && W.some((w) => w.asleep) ? 0.2 : 0, tv ? 1 : 0]; aim.forEach((v, i) => (this.home[i] = jumped ? v : lerp(this.home[i], v, k))); this.home[3] = 0.5 + 0.5 * Math.sin(t * 5.1) * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1); this.items = T; return out;
  }
  things(T, sec, indoors) {
    const g = this.ground, h = sec / 3600, at = (x, y) => [x, y, g(x, y)], he = this.both.find((o) => o.g.id === 'M'), she = this.both.find((o) => o.g.id === 'W'), wood = he.act === 'chop' && !he.q.length ? null : fixedAll(he); T.stack = [[7.45, 0.74, g(7.45, 0.74) + 0.02], ONE]; T.lounge = [at(...LOUNGE), axis([0, 0, 1], PI)]; T.table = [at(...TABLE), ONE]; T.block = [at(5.2, -7.13), ONE]; T.pile = [at(5.95, -6.45), ONE]; T.horses = [at(-7.2, -7.07), ONE]; T.chairX = [at(TABLE[0] + 0.76, TABLE[1] - 0.56), axis([0, 0, 1], PI / 2 + 0.16)];
    for (const [n, k, o] of [['chairM', -1, he], ['chairW', 1, she]]) { const s = (o.act === 'dine' || o.next === 'dine') && o.slid != null && (o.act === 'dine' || o.q.length < 3) ? o.slid : 1, x = AT[0] + k * lerp(IN, OUT, s); T[n] = [[x + k * 0.02, AT[1], g(...TABLE)], axis([0, 0, 1], k * PI / 2)]; }
    if (!indoors && h > 13.6 && h < 15) { const z = g(...TABLE) + 0.746; T.meal = [[AT[0], AT[1], z], ONE]; for (const [n, k] of [['M', -1], ['W', 1]]) { T['fork' + n] ??= laid(n); T['glass' + n] ??= [[AT[0] + k * 0.16, AT[1] - k * 0.19, z], ONE]; } }
    for (const n in REST) if (!/fork/.test(n)) T[n] ??= REST[n](he); T.tablet = [[...TABLET, FLOOR_AT], ONE]; T.crate = [[...CRATE, g(...CRATE)], axis([0, 0, 1], 0.3)]; for (const n in wood || {}) if (/^h\d|^log/.test(n)) T[n] ??= wood[n]; if (this.door > 0 || true) T.door = [[1.31, 0.12, FLOOR_AT], axis([0, 0, 1], -this.door * 1.45)]; void h;
  }
}
/** Split wood as he left it */
const fixedAll = (o) => (KEEP.all ??= (() => { const S = SPOT.chop; return M.place(DO.chop.pose(o.g, 0), S.p[0], S.p[1], floorAt(S.p[0], S.p[1], o.ground), S.a).items; })());
