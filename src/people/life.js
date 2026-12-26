// A day at the wooden house. The clock says who does what, the two of them walk from one thing to the next, sit down, take up a tool and put it back.
import { add, axis, by, mix, slerp, euler, ONE } from './math.js';
import { clamp, smooth, lerp } from '../util.js';
import { between } from './rig.js';
import * as M from './moves.js';
import { way, prints, floorAt, Walk } from './walk.js';
import { FLOOR_AT, LOFT_AT } from '../world/own.js';
import { TABLE, FIRE, STUMPS, outside } from '../yard/place.js';

const PI = Math.PI, SEAT = { chair: 0.46, stump: STUMPS[0][2], lounge: 0.36, sofa: 0.43, bed: 0.53 }, AT = [TABLE[0], TABLE[1] + 0.2], LOUNGE = [0.2, -7.4], IN = 0.72, OUT = 1.12, SOFA = 1.93;
/** Spots: where one stands before and after, facing where; seat: middle of the seat */
const dine = (k) => ({ p: [AT[0] + k * 0.72, AT[1]], a: k * PI / 2, at: 'yard', via: [AT[0] + k * 0.72, -5.5], seat: [AT[0] + k * OUT, AT[1]] }), fire = (i) => { const [x, y] = STUMPS[i], d = [FIRE[0] - x, FIRE[1] - y], l = Math.hypot(...d); return { p: [x + (d[0] / l) * 0.37, y + (d[1] / l) * 0.37], a: Math.atan2(-d[0], d[1]), at: 'yard', seat: [x, y] }; }, sofa = (x) => ({ p: [x, SOFA - 0.5], a: PI, at: 'mid', via: [x, 1.12], seat: [x, SOFA] });
export const SPOT = {
  chop: { p: [5.2, -6.2], a: PI, at: 'yard' }, plane: { p: [-7.2, -6.6], a: PI, at: 'yard', via: [-6.9, -5.7] }, read: { p: [LOUNGE[0], LOUNGE[1] - 0.52], a: PI, at: 'yard', via: [1.4, -8.0], seat: LOUNGE }, water: { p: [-1.42, -5.8], a: 0, at: 'yard' }, dineM: dine(-1), dineW: dine(1),
  fireM: fire(0), fireW: fire(1), chatM: { p: [0.35, -10.05], a: -0.55, at: 'yard' }, chatW: { p: [1.3, -10.3], a: 0.35, at: 'yard', via: [1.9, -9.55] }, cook: { p: [2.9, 4.98], a: 0, at: 'k3' }, coffeeM: { p: [-2.7, -1.05], a: PI + 0.3, at: 'out', via: [-2.2, -0.42] }, coffeeW: { p: [-1.75, -1.15], a: PI - 0.35, at: 'out' }, sofaM: sofa(-2.25), sofaW: sofa(-3.05), bedM: { p: [1.76, 6.2], a: -PI / 2, at: 'bedM', seat: [1.24, 6.2], up: 1 }, bedW: { p: [-0.90, 6.2], a: PI / 2, at: 'bedW', seat: [-0.38, 6.2], up: 1 },
};
const both = (n, id) => SPOT[n + id] || SPOT[n];
/** What there is to do. start: moment of the movement at which it can be taken up and left; tool: things that lie ready when nobody uses them */
const DO = {
  chop: { pose: (g, t) => M.chop(g, t + 5.56), every: M.CHOP, tools: ['axe'], take: 1.3 }, plane: { pose: (g, t) => M.plane(g, t), every: 1.7, calm: (t) => t % 23 < 15, tools: ['plane'], take: 1.2 }, read: { pose: (g, t) => M.read(g, t, SEAT.lounge), calm: (t) => t % 13 < 7, tools: ['book'], sit: SEAT.lounge, take: 1.4 }, water: { pose: (g, t) => M.water(g, t), every: 14, tools: ['can'], take: 1.3 },
  dine: { pose: (g, t) => M.dine(g, t, SEAT.chair, g.id), every: 6.4, sit: SEAT.chair, slide: OUT - IN, take: 1.1 }, chat: { pose: (g, t) => M.chat(g, t) }, cook: { pose: (g, t) => M.cook(g, t), tools: ['spoon'], take: 0.8 }, coffee: { pose: (g, t) => M.coffee(g, t, g.id), calm: (t) => t % 11 < 2, carry: 'mug' },
  fire: { pose: (g, t) => M.warm(g, t, SEAT.stump, g.id), sit: SEAT.stump, calm: (t) => t % 21 > 16 },
  tv: { pose: (g, t) => M.tv(g, t, SEAT.sofa, g.id), sit: SEAT.sofa, spot: 'sofa' }, sofa: { pose: (g, t) => M.read(g, t, SEAT.sofa, { reach: 0.5, back: 0.3 }), sit: SEAT.sofa, spot: 'sofa', calm: (t) => t % 13 < 7, tools: ['book'], take: 1.4 }, sleep: { pose: (g, t) => M.sleep(g, t, SEAT.bed, g.id), sit: SEAT.bed, spot: 'bed', bed: true },
};
/** The day, Tbilisi hours. Pairs: he, she. A list goes round, one thing after another */
const OUTSIDE = [['chop', 'read'], ['plane', 'water'], ['chat', 'chat'], ['chop', 'read'], ['plane', 'water'], ['cook', 'read'], ['coffee', 'coffee'], ['plane', 'cook']], INSIDE = [['sofa', 'cook'], ['tv', 'tv'], ['cook', 'sofa'], ['tv', 'tv']], TURN = 150;
/** What the clock asks for. sec: seconds of the day in Tbilisi; indoors: too cold, wet or dark for the yard; fire: one burns in the yard */
export function plan(sec, indoors, id, fire = false) {
  const h = sec / 3600, i = id === 'M' ? 0 : 1; if (h < 7.5 || h >= 23) return 'sleep'; if (h < 8.25) return indoors ? ['cook', 'tv'][i] : 'coffee'; if (h >= 13.75 && h < 14.75) return indoors ? 'tv' : 'dine'; if (h >= 19.5) return fire ? 'fire' : 'tv'; const L = indoors ? INSIDE : OUTSIDE, k = Math.floor((sec + (i ? -7 : 0)) / TURN); return L[((k % L.length) + L.length) % L.length][i];
}
const lean = (P, k, s = 1) => { const b = Math.sin(PI * clamp(k)) * s; P.spine = [P.spine[0] + 0.42 * b, P.spine[1], P.spine[2]]; P.neck = [P.neck[0] - 0.25 * b, P.neck[1], P.neck[2]]; return P; };

/** One of the two: does what is asked, by way of standing up, walking there and settling down */
export class One {
  constructor(g, ground) { this.g = g; this.ground = ground; this.q = []; this.t = 0; this.act = null; this.last = null; this.things = {}; }
  spot(n) { return both(DO[n].spot || n, this.g.id); }
  z(S) { return S.up ? LOFT_AT : floorAt(S.p[0], S.p[1], this.ground); }
  /** Pose of a doing, set into the house. x: how far a chair is still pushed back */
  set(n, t, x = 0) { const D = DO[n], S = this.spot(n), g = this.g, P = D.pose(g, t); if (D.bed) return M.place(P, g.id === 'M' ? 0.88 : 0.08, g.id === 'M' ? 6.42 : 6.38, LOFT_AT, PI); const s = S.seat || S.p, u = D.slide ? 1 - x : 0; return M.place(P, lerp(s[0], S.p[0], u), lerp(s[1], S.p[1], u), this.z(S), S.a); }
  stand(n, t) { const S = this.spot(n); return M.place(M.idle(this.g, t), S.p[0], S.p[1], this.z(S), S.a); }
  seat(n, t) { const D = DO[n], S = this.spot(n), P = M.seat(this.g, t, D.sit, { reach: Math.hypot(S.seat[0] - S.p[0], S.seat[1] - S.p[1]) / this.g.k, back: 0 }); return M.place(P, S.seat[0], S.seat[1], this.z(S), S.a); }
  /** At once, as when the clock is turned */
  jump(n, t0) { this.act = n; this.q = []; this.from = null; this.t = t0; this.k = 1; }
  blend(d, f, o = {}) { return { d, f, ...o }; }
  /** Lines up all that lies between what is being done and what is asked for */
  go(n) {
    const a = this.act, A = DO[a], B = DO[n], Sa = this.spot(a), Sb = this.spot(n), q = [], same = Sa === Sb; const t = this.t;
    if (A.bed) q.push(this.blend(2.6, (s) => this.seat(a, s), { lift: 0.22 })); else if (A.slide) q.push(this.blend(1.1, (s) => this.set(a, 0, 1), { slide: [0, 1], leave: a })); if (A.sit && !same) q.push(this.blend(1.2, (s) => this.stand(a, s), { lean: 1, leave: A.slide || A.bed ? null : a })); else if (!A.sit) q.push(this.blend(A.take || 0.6, (s) => this.stand(a, s), { leave: a })); void t;
    if (!same) { const c = B.carry || A.carry, R = prints(way(Sa, Sb), Sa.a, Sb.a, 0.64 * this.g.k, this.ground, Sa.up); q.push({ walk: new Walk(this.g, R, this.g.id === 'M' ? 1 : -1, this.g.id === 'M' ? 1 : 1.04), carry: c }); }
    if (B.sit && !same) q.push(this.blend(1.3, (s) => this.seat(n, s), { lean: 1 })); if (B.bed) q.push(this.blend(3.0, (s) => this.set(n, s), { lift: 0.26, act: n })); else if (B.slide) q.push(this.blend(1.2, () => this.set(n, 0, 0), { slide: [1, 0], act: n })); else q.push(this.blend(B.take || 0.8, () => this.set(n, 0), { act: n, take: true }));
    this.q = q; this.next = n; this.begin();
  }
  begin() { this.from = this.last; this.s = 0; }
  /** Moves on by dt and gives the pose in the house; clock: time that never stops, for breathing and looking about */
  step(dt, clock, want) {
    this.clock = clock; let e = this.q[0]; const D = DO[this.act];
    if (!e) { this.t += dt; if (want !== this.act && this.last && (!D.every || this.t % D.every < Math.max(dt, 0.04) * 1.5) && (!D.calm || D.calm(this.t)) && this.t > 3) { this.go(want); e = this.q[0]; } }
    this.things = {}; let P; if (!e) { P = this.set(this.act, this.t); this.k = 1; this.hold(this.act, P, 1); this.slid = 0; } else if (e.walk) { const w = e.walk; w.step(dt); w.carry = e.carry && M.carry; P = w.pose(clock); this.s += dt; if (e.carry && P.p[1] > -2.4) this.things[e.carry + this.g.id] = P.items[0]; if (this.s < 0.4 && this.from) P = { ...between(strip(this.from), strip(P), smooth(0, 0.4, this.s)), l: P.l, r: P.r }; if (w.done) { this.q.shift(); this.last = P; this.begin(); if (!this.q.length) this.arrive(); } }
    else {
      this.s += dt; const k = clamp(this.s / e.d), u = k * k * (3 - 2 * k), T = e.f(e.act ? 0 : clock); P = between(strip(this.from), strip(T), u); if (e.lean) lean(P, k); if (e.lift) { const b = Math.sin(PI * k) * e.lift; P.l.p = add(P.l.p, [0, 0, b]); P.r.p = add(P.r.p, [0, 0, b * 0.9]); } this.slid = e.slide ? lerp(...e.slide, u) : e.act && DO[e.act].slide ? 1 - u : this.slid; const n = e.act || e.leave; if (n) { this.k = e.act ? u : 1 - u; this.hold(n, n === e.act ? T : this.set(n, this.t, DO[n].slide ? 0 : 0), this.k); } if (k >= 1) { this.q.shift(); this.last = P; this.begin(); if (!this.q.length) this.arrive(); }
    }
    this.last = P; return P;
  }
  arrive() { this.act = this.next; this.t = 0; this.from = null; }
  /** What is held: between where it lies ready (k = 0) and the hands (k = 1) */
  hold(n, P, k) { const tools = DO[n].tools || []; for (const i in P.items || {}) { const L = P.items[i]; if (!L) continue; const r = tools.includes(i) ? REST[i] : /^fork/.test(i) && laid, c = r && r !== laid ? k : smooth(0.6, 1, k); this.things[i] = r && k < 1 ? [mix(r(this)[0], L[0], c), slerp(r(this)[1], L[1], c), L[2] ?? 1] : L; } }
  /** How far under the blanket */
  get under() { const e = this.q[0]; return !e ? (this.act === 'sleep' ? 1 : 0) : e.act === 'sleep' ? smooth(0.62, 1, this.s / e.d) : this.act === 'sleep' && this.q.length > 2 && !e.walk && e.lift ? 1 - smooth(0, 0.35, this.s / e.d) : 0; }
  /** Whether awake and downstairs, awake and upstairs, watching */
  get where() { const p = this.last?.hip || [0, 0, 0], up = p[2] > LOFT_AT + 0.2, inside = p[1] > 0.1; return { up, inside, asleep: this.act === 'sleep' && !this.q.length, tv: this.act === 'tv' && !this.q.length }; }
}
const strip = (P) => { const { items, p, a, ...r } = P; void items; void p; void a; return r; };
/** Where tools lie when nobody has them in hand */
const REST = { axe: (o) => fixed('chop', o, 0, 'axe'), plane: (o) => fixed('plane', o, 0, 'plane'), book: () => [[LOUNGE[0] + 0.36, LOUNGE[1] - 0.05, -0.39 + 0.64], by(axis([0, 0, 1], 0.4), axis([1, 0, 0], PI / 2))], can: (o) => [[-0.45, -5.5, o.ground(-0.45, -5.5) + 0.33], axis([0, 0, 1], 2.4)], spoon: () => [[2.75, 5.62, FLOOR_AT + 0.95], axis([0, 0, 1], 1.2)] }, KEEP = {};
/** The fork beside the plate */
const laid = (o) => { const k = o.g.id === 'M' ? -1 : 1; return [[AT[0] + k * 0.28, AT[1] + k * 0.17, o.ground(...TABLE) + 0.758], axis([0, 0, 1], k * PI / 2)]; };
const fixed = (n, o, t, i) => (KEEP[n] ??= o.g.id === 'M' ? (() => { const S = SPOT[n]; return M.place(DO[n].pose(o.g, t), S.p[0], S.p[1], floorAt(S.p[0], S.p[1], o.ground), S.a).items[i]; })() : null);

/** Both of them and all that belongs to them */
export class Life {
  constructor(list, ground) { this.ground = ground; this.g = list; this.both = list.map((g) => new One(g, ground)); this.sec = null; this.door = 0; this.home = [1, 0, 0, 0]; this.off = 0; const he = this.both.find((o) => o.g.id === 'M'); fixed('chop', he, 0, 'axe'); fixed('plane', he, 0, 'plane'); }
  /** dt: seconds since the last picture; t: seconds that never stop; sec: the clock of the map, seconds of the day; indoors: stay in */
  step(dt, t, sec, indoors, dark, wx) {
    const lit = outside(sec, wx), want = this.asked || this.both.map((o) => plan(sec, indoors, o.g.id, lit)), jumped = this.sec === null || Math.abs(sec - this.sec) > 45 || this.indoors !== indoors; if (jumped) { if (this.sec !== null && t - (this.snap ?? -9) < 1.2 && !(this.force && this.sec === null)) { this.held = true; } else { this.snap = t; this.held = false; this.sec = sec; this.indoors = indoors; this.both.forEach((o, i) => o.jump(want[i], 6 + ((sec * 0.37 + i * 41) % 60))); } } else if (!this.held) this.sec = sec;
    const T = {}, out = this.both.map((o, i) => { const other = this.both[1 - i], near = other?.last && o.last && Math.hypot(other.last.hip[0] - o.last.hip[0], other.last.hip[1] - o.last.hip[1]) < 1.5; const P = o.step(dt, t + i * 3.7, this.held || (near && other.q.length) ? o.act : want[i]); /* one after the other, not both through one spot */ Object.assign(T, o.things); return P; }); const W = this.both.map((o) => o.where); this.things(T, sec, indoors);
    const near = Math.min(...out.map((P) => Math.hypot(P.hip[0] - 0.68, P.hip[1] - 0.12))), open = Math.max(1 - smooth(0.9, 1.7, near), this.guest || 0); /* guest: something small wants through */ this.door += clamp(open - this.door, -dt * 1.6, dt * 2.2); const down = W.some((w) => !w.asleep && !w.up), up = W.some((w) => !w.asleep && w.up), tv = W.some((w) => w.tv), k = Math.min(dt * 2.5, 1), aim = [down ? (tv && dark && !W.some((w) => !w.tv && !w.asleep) ? 0.55 : 1) : 0, up ? 1 : dark && W.some((w) => w.asleep) ? 0.2 : 0, tv ? 1 : 0]; aim.forEach((v, i) => (this.home[i] = jumped ? v : lerp(this.home[i], v, k))); this.home[3] = 0.5 + 0.5 * Math.sin(t * 5.1) * Math.sin(t * 2.3) * Math.sin(t * 0.9 + 1); this.items = T; return out;
  }
  things(T, sec, indoors) {
    const g = this.ground, h = sec / 3600, at = (x, y) => [x, y, g(x, y)], he = this.both.find((o) => o.g.id === 'M'), she = this.both.find((o) => o.g.id === 'W'), wood = he.act === 'chop' && !he.q.length ? null : fixedAll(he); T.stack = [[7.45, 0.74, g(7.45, 0.74) + 0.02], ONE]; T.lounge = [at(...LOUNGE), axis([0, 0, 1], PI)]; T.table = [at(...TABLE), ONE]; T.block = [at(5.2, -7.13), ONE]; T.pile = [at(5.95, -6.45), ONE]; T.horses = [at(-7.2, -7.07), ONE]; T.chairX = [at(TABLE[0] + 0.76, TABLE[1] - 0.56), axis([0, 0, 1], PI / 2 + 0.16)];
    for (const [n, k, o] of [['chairM', -1, he], ['chairW', 1, she]]) { const s = (o.act === 'dine' || o.next === 'dine') && o.slid != null && (o.act === 'dine' || o.q.length < 2) ? o.slid : 1, x = AT[0] + k * lerp(IN, OUT, s); T[n] = [[x + k * 0.02, AT[1], g(...TABLE)], axis([0, 0, 1], k * PI / 2)]; }
    if (!indoors && h > 13.6 && h < 15) { const z = g(...TABLE) + 0.746; T.meal = [[AT[0], AT[1], z], ONE]; for (const [n, k] of [['M', -1], ['W', 1]]) { T['fork' + n] ??= laid(n === 'M' ? he : she); T['glass' + n] ??= [[AT[0] + k * 0.16, AT[1] - k * 0.19, z], ONE]; } }
    for (const n in REST) T[n] ??= REST[n](he); for (const n in wood || {}) if (/^h\d|^log/.test(n)) T[n] ??= wood[n]; if (!T.remote) T.remote = [[-1.9 - 0.2, 0.55, FLOOR_AT + 0.18], axis([0, 0, 1], 1.2)]; if (this.door > 0 || true) T.door = [[1.31, 0.12, FLOOR_AT], axis([0, 0, 1], -this.door * 1.45)]; void h; void euler;
  }
}
/** Split wood as he left it */
const fixedAll = (o) => (KEEP.all ??= (() => { const S = SPOT.chop; return M.place(DO.chop.pose(o.g, 0), S.p[0], S.p[1], floorAt(S.p[0], S.p[1], o.ground), S.a).items; })());
