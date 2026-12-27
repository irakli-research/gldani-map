// One player: runs, steps aside, bounces, kicks and throws. Which recording is shown follows from what the body does; a kick or a shot leads the body along the
// way that was recorded, so that the foot or the hand comes to the ball.
import { N } from '../crowd/motion.js';
import { clamp, smooth } from '../util.js';

export const FPS = 30, flat = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** The movements a player needs: recording and what the arms do instead */
export const MOVES = {
  wait: ['stand', { wide: 0.05 }], walk: ['boy', { wide: 0.04 }], jog: ['jog', { wide: 0.03 }], run: ['run', { wide: 0.03 }], cheer: ['run', { arms: 'high' }],
  guard: ['guard', { arms: 'wide' }], ready: ['guard', { arms: 'ready' }], sideL: ['sideL', {}], sideR: ['sideR', {}], hold: ['guard', { arms: 'hold' }], carry: ['boy', { arms: 'hold' }], give: ['guard', { arms: 'give' }], take: ['guard', { arms: 'take' }],
  bounce: ['bounce', {}], lead: ['lead', {}], jogball: ['jogball', {}], runball: ['runball', {}],
  strike: ['strike', {}], pass: ['pass', {}], push: ['push', {}], jumper: ['jumper', {}], set: ['set', {}], layup: ['layup', {}], leap: ['leap', { arms: 'high' }], reachL: ['leap', { side: -1, lean: -0.5 }], reachR: ['leap', { side: 1, lean: 0.5 }],
};
const GAIT = ['walk', 'jog', 'run', 'cheer', 'carry'], BALL = ['bounce', 'lead', 'jogball', 'runball'], FROM = 0.18, TO = 0.22; // the ball is in the hand from a little before its highest place to a little after

/** What a body can do: its movements (motion.js), and where hands and feet are in them */
export class Rig {
  constructor({ moves, F, palms, frame }) {
    this.M = moves; this.F = F; this.palms = palms; this.toe = [13, 21].map((b) => [b, frame.E[b]]); this.frame = frame; this.ankle = [12, 20].map((b) => [b, frame.J[b]]); this.mark = {};
    for (const n of GAIT) { const T = moves[n]; let b = -9; for (let f = 0; f < T.n; f++) { const d = this.spot(T.at + f, ...this.toe[1])[1] - this.spot(T.at + f, ...this.toe[0])[1]; if (d > b) { b = d; this.mark[n] = f / T.n; } } } for (const n of BALL) this.mark[n] = moves[n].top;
    this.reach = {}; for (const n of ['strike', 'pass', 'push']) { const T = moves[n], f = T.at + T.hit, a = this.spot(f, ...this.ankle[1]), b = this.spot(f, ...this.toe[1]); this.reach[n] = this.way(T, T.hit, [a[0] * 0.4 + b[0] * 0.6, a[1] * 0.4 + b[1] * 0.6 + 0.15]); }
    for (const n of ['jumper', 'set', 'layup']) { const T = moves[n]; this.reach[n] = this.way(T, T.hit, this.spot(T.at + T.hit, 17, palms[1])); }
  }
  /** Where a point of the body at rest is at a moment: right, forward, up */
  spot(f, b, q) { const k = (f * N + b) * 12, F = this.F; return [0, 4, 8].map((r) => F[k + r] * q[0] + F[k + r + 1] * q[1] + F[k + r + 2] * q[2] + F[k + r + 3]); }
  /** The same as seen from where a kick or a shot began, looking to where it goes */
  way(T, f, [x, y]) { const c = Math.cos(T.yaw[f]), s = Math.sin(T.yaw[f]); return [T.path[f * 2] + x * c - y * s, T.path[f * 2 + 1] + x * s + y * c]; }
}

export class Actor {
  constructor(rig, o) { Object.assign(this, { rig, x: 0, y: 0, a: 0, vx: 0, vy: 0, wx: 0, wy: 0, face: null, size: 1, style: '', quick: 7, name: 'wait', f: 0, rate: 1, k: 0, fade: 0.2, da: 0, old: 0, since: 0, act: null }, o); this.m0 = this.m1 = rig.M.wait.at; this.mk = 0; }
  get v() { return Math.hypot(this.vx, this.vy); }
  /** Changes to another movement, softly */
  turnTo(name, f = 0, fade = 0.2) { if (this.name === name && !this.rig.M[name].path) return; this.old = this.mk > 0.5 ? this.m1 : this.m0; this.k = 1; this.fade = fade; this.name = name; this.f = f; this.since = 0; }
  /** Goes towards a place, at most at a pace, and slows down before it */
  go(x, y, pace, near = 0.15) { const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy), v = d < near ? 0 : Math.min(pace, (d - near * 0.5) * 2.2); this.wx = d ? (dx / d) * v : 0; this.wy = d ? (dy / d) * v : 0; }
  stop() { this.wx = this.wy = 0; }
  /** A kick, a shot, a leap: aim: where it goes; on: what happens at the moment itself; from, end: seconds of the recording; dx, dy: how far the player is led besides */
  do(name, aim, { on, from = 0, end, dx = 0, dy = 0, fade = 0.16 } = {}) {
    const T = this.rig.M[name], f = from * FPS, a0 = this.a, [px, py] = this.along(T, f, aim); this.turnTo(name, f, fade); this.act = { T, aim, t: from, from, hit: T.hit / FPS, end: Math.min(end ?? 9, (T.n - 1) / FPS), x: this.x - px, y: this.y - py, dx, dy, on }; this.a = aim + this.yaw(T, f); this.da = flat(a0 - this.a); return this.act;
  }
  /** Is pushed aside, also in the middle of a jump */
  shift(dx, dy) { this.x += dx; this.y += dy; if (this.act) { this.act.x += dx; this.act.y += dy; } }
  yaw(T, f) { const i = Math.min(Math.floor(f), T.n - 2), k = f - i; return T.yaw[i] + (T.yaw[i + 1] - T.yaw[i]) * k; }
  along(T, f, aim) { const i = Math.min(Math.floor(f), T.n - 2), k = f - i, P = T.path, x = (P[i * 2] + (P[i * 2 + 2] - P[i * 2]) * k) * this.size, y = (P[i * 2 + 1] + (P[i * 2 + 3] - P[i * 2 + 1]) * k) * this.size, c = Math.cos(aim), s = Math.sin(aim); return [c * y + s * x, s * y - c * x]; }
  /** Where the ball is met in a kick or let go in a shot that would begin now */
  meets(name, aim) { const [x, y] = this.rig.reach[name], c = Math.cos(aim), s = Math.sin(aim), k = this.size; return [this.x + (c * y + s * x) * k, this.y + (s * y - c * x) * k]; }
  step(dt, lim) {
    this.k = Math.max(0, this.k - dt / this.fade); this.since += dt; const A = this.act;
    if (A) {
      const x0 = this.x, y0 = this.y; A.t += dt; const T = A.T, t = Math.min(A.t, A.end), [px, py] = this.along(T, t * FPS, A.aim), w = smooth(A.from, A.hit, t); this.x = A.x + px + A.dx * w; this.y = A.y + py + A.dy * w; this.a = A.aim + this.yaw(T, t * FPS); lim?.(this); this.vx = (this.x - x0) / dt; this.vy = (this.y - y0) / dt; this.f = t * FPS;
      if (!A.done && A.t >= A.hit) { A.done = true; this.show(); A.on?.(); } if (A.t >= A.end && this.act === A) { this.act = null; const v = this.v; if (v > 3) { this.vx *= 3 / v; this.vy *= 3 / v; } this.wx = this.vx * 0.5; this.wy = this.vy * 0.5; } if (this.act) return this.show();
    } else {
      const dx = this.wx - this.vx, dy = this.wy - this.vy, d = Math.hypot(dx, dy), m = this.quick * dt, k = d > m ? m / d : 1; this.vx += dx * k; this.vy += dy * k; this.x += this.vx * dt; this.y += this.vy * dt; lim?.(this);
    }
    const v = this.v, to = this.face ?? (v > 0.4 ? Math.atan2(this.vy, this.vx) : this.a), r = flat(to - this.a); this.a += clamp(r, -7 * dt, 7 * dt) * smooth(0, 0.12, Math.abs(r)); this.gait(v); const T = this.rig.M[this.name]; this.f = (((this.f + (dt / T.time) * T.n * this.rate) % T.n) + T.n) % T.n; this.show();
  }
  /** The movement that suits the pace, the way and what the player is at */
  gait(v) {
    const M = this.rig.M, s = this.style, rel = v > 0.2 ? flat(Math.atan2(this.vy, this.vx) - this.a) : 0, back = Math.cos(rel) < -0.35, up = (n, lo) => v > lo + (this.name === n ? -0.2 : 0.15); let n, dir = 1;
    if (s === 'ball') n = up('runball', 3.6) ? 'runball' : up('jogball', 2.2) || (this.name === 'runball' && v > 2) ? 'jogball' : up('lead', 0.55) ? 'lead' : 'bounce'; else if (s === 'give' || s === 'take') n = s; else if (s === 'hold') n = up('carry', 0.35) ? 'carry' : 'hold'; else if (s === 'cheer') n = v > 1 ? 'cheer' : 'wait';
    else { const low = s === 'guard' || s === 'keep'; if (low && Math.abs(Math.sin(rel)) > 0.6 && v > 0.45) n = rel > 0 ? 'sideL' : 'sideR'; else if (low && !up('walk', 0.4)) n = s === 'keep' ? 'ready' : 'guard'; else if (!up('walk', 0.3)) n = 'wait'; else n = up('run', 3.7) && !back ? 'run' : up('jog', 1.9) && !back ? 'jog' : 'walk'; if (back) dir = -1; }
    if (n !== this.name && (this.since > 0.2 || M[this.name].path)) { const O = M[this.name], R = this.rig.mark, f = R[this.name] != null && R[n] != null ? (((this.f / O.n - R[this.name] + R[n]) % 1) + 1) % 1 : BALL.includes(n) ? R[n] : 0; this.turnTo(n, f * M[n].n); }
    const T = M[this.name]; this.rate = T.speed > 0.5 ? dir * clamp(v / (T.speed * this.size), 0.6, 1.7) : 1; if (this.name === 'bounce') this.rate = 1;
  }
  /** Sets the two moments that are drawn and how far between them */
  show() { const T = this.rig.M[this.name], i = Math.floor(this.f), loop = !T.path; if (this.k > 0) { this.m0 = T.at + (loop ? Math.round(this.f) % T.n : Math.min(Math.round(this.f), T.n - 1)); this.m1 = this.old; this.mk = this.k * this.k * (3 - 2 * this.k); } else { this.m0 = T.at + Math.min(i, T.n - 1); this.m1 = T.at + (loop ? (i + 1) % T.n : Math.min(i + 1, T.n - 1)); this.mk = this.f - i; } }
  /** The way the body is drawn: what is left of the turn before a kick fades out */
  get turn() { return this.a + this.da * (this.act || this.k > 0 ? smooth(0, 1, this.k) : 0); }
  place([x, y, z]) { const a = this.turn, c = Math.cos(a), s = Math.sin(a), k = this.size; return [this.x + (c * y + s * x) * k, this.y + (s * y - c * x) * k, z * k]; }
  /** Palm of a hand: 0 left, 1 right */
  palm(i) { const b = i ? 17 : 9, q = this.rig.palms[i], u = this.rig.spot(this.m0, b, q), w = this.rig.spot(this.m1, b, q); return this.place(u.map((v, j) => v + (w[j] - v) * this.mk)); }
  /** Where a ball is that this player bounces, and whether the hand is on it: null when nothing is being bounced */
  bounces(r) {
    const T = this.rig.M[this.name]; if (T.top == null || !BALL.includes(this.name)) return null; const p = (((this.f / T.n - T.top + FROM) % 1) + 1) % 1, w = FROM + TO; if (p < w) { const h = this.palm(1); h[2] -= r * 0.85; return { at: h, held: true, left: (w - p) * T.time / this.rate }; }
    const s = (p - w) / (1 - w), at = (k) => { const h = this.place(this.rig.spot(T.at + (Math.round(((T.top + k) % 1) * T.n) % T.n), 17, this.rig.palms[1])); h[2] -= r * 0.85; return h; }, a = at(TO), b = at(1 - FROM), u = s < 0.5 ? s * 2 : 2 - s * 2, h = (s < 0.5 ? a : b)[2]; return { at: [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, h - (h - r) * (0.55 * u + 0.45 * u * u)], held: false, left: 0, s };
  }
}
