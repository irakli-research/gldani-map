// Football between two teams, as teenagers play it in the yards: no referee, no throw-ins, the fence gives the ball back, the keepers throw it out.
// On courts without goals a few stand in a ring and pass. What happens is made up as it goes on; nothing is recorded or repeats.
import { clamp } from '../util.js';
import { Actor, flat } from './actor.js';
import { Ball, Game } from './game.js';

const SLOTS = { 1: [[0.1, 0]], 2: [[-0.25, -0.35], [0.35, 0.35]], 3: [[-0.45, 0], [0.25, -0.6], [0.4, 0.55]], 4: [[-0.5, -0.35], [-0.4, 0.4], [0.35, -0.55], [0.5, 0.5]], 5: [[-0.6, -0.4], [-0.55, 0.45], [0, 0], [0.45, -0.6], [0.55, 0.55]], 6: [[-0.6, -0.5], [-0.65, 0.1], [-0.5, 0.6], [0.1, -0.2], [0.5, -0.6], [0.6, 0.5]], 7: [[-0.6, -0.6], [-0.7, 0], [-0.6, 0.6], [0, -0.35], [0.05, 0.4], [0.55, -0.5], [0.65, 0.45]] };
/** Where the line between the posts is (form.js) */
export const line = (p) => p.L / 2 - (p.L < 50 ? 1.05 : 1.6);
/** Players of a team besides the keeper, by the size of the pitch */
export const side = (p) => (p.L < 14 ? 1 : p.L < 21 ? 2 : p.L < 30 ? 3 : p.L < 46 ? 4 : p.L < 75 ? 5 : 7);

export class Football extends Game {
  /** p: a pitch (place.js); cast(team, i, keeper): body and clothes of a player */
  constructor(p, n, cast, rnd) {
    const m = p.tall ? -0.25 : 0.7, X = p.L / 2 + m, Y = p.W / 2 + m; super({ x: p.x, y: p.y, a: p.a }, [-X, -Y, X, Y], rnd); this.p = p; this.e = line(p); this.X = X + (p.tall ? 0.15 : 0.6); this.Y = Y + (p.tall ? 0.15 : 0.6); this.ball = new Ball(0.11, 0.6, 0.62); [this.w, this.top, this.dep] = p.goals; this.n = n; this.score = [0, 0]; this.dead = 0; this.passes = this.saves = this.shots = 0;
    for (const team of [0, 1]) for (let i = 0; i <= n; i++) { const keeper = !i, q = new Actor(cast.rig(team, i), { ...cast(team, i, keeper), team, i, keeper, dir: team ? -1 : 1, slot: keeper ? null : SLOTS[n][i - 1], think: 0, tackle: 0, got: -9, seed: rnd() * 99, style: keeper ? 'keep' : '' }); const [x, y] = keeper ? [-this.e * q.dir * 0.94, 0] : this.post(q, 0, 0, 0.1); q.x = x; q.y = y; q.a = team ? Math.PI : 0; this.list.push(q); }
    this.team = [0, 1].map((t) => this.list.filter((q) => q.team === t)); this.field = this.team.map((l) => l.filter((q) => !q.keeper)); const q = this.field[rnd() < 0.5 ? 0 : 1][0]; this.ball.x = q.x + q.dir * 0.6; this.ball.y = q.y; this.take(q);
  }
  /** Where a player belongs while the ball is at x, y: k moves the whole team forward */
  post(q, x, y, k) { const [u, v] = q.slot, X = this.e, Y = this.box[3], w = Math.sin(this.t * 0.31 + q.seed) * 0.09, z = Math.cos(this.t * 0.23 + q.seed * 2) * 0.12; return [clamp(q.dir * (u * 0.62 + w + k) * X + x * 0.42, -X + 1.2, X - 1.2), clamp((v * 0.72 + z) * Y + y * 0.3, -Y + 0.4, Y - 0.4)]; }
  take(q) { const b = this.ball; b.loose(); b.own = q; b.vh = Math.min(b.vh, 0); b.vx *= 0.35; b.vy *= 0.35; b.to = null; this.last = q.team; q.since = this.t; q.got = this.t; q.think = this.t + 0.25 + this.rnd() * 0.4; q.head = Math.atan2(-q.y * 0.3, (this.e * q.dir - q.x)); q.next = 0; }
  step(dt) {
    this.t += dt; const b = this.ball; if (this.dead) this.pause(dt); this.plan(dt); for (const p of this.list) p.step(dt, this.lim); this.apart(dt); const h = b.hold; if (h) { b.held('hold' + h.i + h.team, this.grip(h), dt); } else { const x0 = b.x; b.free(dt); this.walls(x0); if (!b.own && !this.dead) this.stopIt(); } b.turn(dt);
  }
  /** The goals with their nets, and the fence */
  walls(x0) {
    const b = this.ball, { e, w, top, dep } = this, s = Math.sign(b.x), x = Math.abs(b.x), y = Math.abs(b.y); if (b.net) { b.x = clamp(b.x, e * b.net + (b.net < 0 ? -dep + 0.2 : 0.15), e * b.net + (b.net > 0 ? dep - 0.2 : -0.15)); if (Math.abs(b.x) > e + dep - 0.25) b.vx *= 0.1; if (y > w / 2 - 0.15) { b.y = Math.sign(b.y) * (w / 2 - 0.15); b.vy *= -0.1; } return; }
    if (x >= e && Math.abs(x0) < e && b.h < top + 0.06 && y < w / 2 + 0.1) { if (y > w / 2 - 0.09 || b.h > top - 0.1) { b.x = s * (e - 0.02); b.vx *= -0.55; b.vy += (this.rnd() - 0.5) * 3; } else if (!this.dead) { b.net = s; b.vx *= 0.45; this.goal(s); } }
    if (x > this.X) { b.x = s * this.X; b.vx *= -0.45; b.vy *= 0.8; } if (y > this.Y) { b.y = Math.sign(b.y) * this.Y; b.vy *= -0.45; b.vx *= 0.8; }
  }
  goal(s) { const t = s > 0 ? 0 : 1; this.score[t]++; this.dead = 0.01; this.lost = this.team[1 - t][0]; this.won = t; const by = this.ball.by?.team === t ? this.ball.by : null; this.hero = by; if (this.ball.own) this.ball.loose(); this.save = null; }
  /** After a goal: joy on one side, the other keeper gets the ball out of the net */
  pause(dt) {
    this.dead += dt; const k = this.lost, b = this.ball; for (const q of this.field[this.won]) q.style = this.dead < 2.4 && (q === this.hero || (q.seed * 7) % 1 < 0.4) ? 'cheer' : ''; if (b.hold === k) { if (this.dead > this.when) { this.dead = 0; this.hero = null; k.think = 0; } return; }
    if (this.dead > 1.1 && !k.act) { k.style = ''; k.go(clamp(b.x, -this.e - this.dep + 0.6, this.e + this.dep - 0.6), clamp(b.y, -this.w / 2 + 0.3, this.w / 2 - 0.3), 2.2, 0.1); k.face = null; if (Math.hypot(k.x - b.x, k.y - b.y) < 0.85) { b.net = 0; b.loose(); b.hold = k; this.last = k.team; this.when = this.dead + 1.6; } }
  }
  /** A free ball comes to somebody's feet, or into a keeper's hands */
  stopIt() {
    const b = this.ball; for (const p of this.list) {
      if (p.act || (p === b.by && this.t - b.at < 0.55)) continue; const d = Math.hypot(p.x - b.x, p.y - b.y); if (p.keeper && d < 0.62 && b.h < 1.7 && Math.abs(p.x) > this.e - 5 && b.v < 7) { b.loose(); b.hold = p; this.last = p.team; p.think = this.t + 1 + this.rnd(); b.to = null; this.save = null; return; }
      if (d < 0.55 && b.h < 0.75 && !p.keeper) { if (b.v > 8 && p !== b.to) { if (this.rnd() < 0.35) { b.vx = b.vx * -0.2 + this.roll(-2, 2); b.vy = b.vy * 0.2 + this.roll(-2, 2); b.vh = 1.5; b.by = p; b.at = this.t; } continue; } if (b.to === p) this.passes++; this.take(p); return; } }
  }
  plan(dt) {
    const b = this.ball, own = b.own || b.hold, at = own ? own.team : this.last; if (!own && !this.dead && !(this.t < this.hunt)) { this.hunt = this.t + 0.14; this.run_ = [0, 1].map((t) => { let m = null; for (const p of this.field[t]) { if (p.act || (p === b.by && this.t - b.at < 0.5)) continue; const q = this.meet(p, 0.7); if (p === b.to) q[0] -= 0.7; else if (b.to && p.team !== b.to.team && q[0] < 0.5 + this.t - b.at) continue; if (!m || q[0] < m.t) m = { p, t: q[0], x: q[1], y: q[2] }; } return m; }); }
    for (const p of this.list) {
      if (p.act) continue; p.face = null; if (p.keeper) { this.keep(p, dt); continue; } if (p === own) { if (b.own === p) this.carry(p); continue; } if (!this.dead) p.style = ''; const r = !own && !this.dead && this.run_?.[p.team]; if (r && r.p === p) { p.go(r.x, r.y, 4.3, 0.05); if (Math.hypot(b.x - p.x, b.y - p.y) < 2.5) p.face = Math.atan2(b.y - p.y, b.x - p.x); continue; }
      if (this.dead) { if (p.style === 'cheer') { const a = this.t * 0.9 + p.seed; p.go(p === this.hero ? p.x + Math.cos(a) * 3 : this.hero?.x ?? p.x, p === this.hero ? p.y + Math.sin(a) * 3 : this.hero?.y ?? p.y, 3.4, 1.1); } else { const [x, y] = this.post(p, 0, 0, -0.1); p.go(x, y, 1.5, 0.5); } continue; }
      if (p.team === at) { const [x, y] = this.post(p, b.x, b.y, 0.16); p.go(x, y, 3.3, 0.5); if (p.v < 1.6) p.face = Math.atan2(b.y - p.y, b.x - p.x); } else this.mark(p, own);
    }
  }
  /** Without the ball: the nearest goes for it, the others stay between their man and the goal */
  mark(p, own) {
    const b = this.ball, mates = this.field[p.team], [first] = this.next(mates, b.x + -p.dir * 0.8, b.y), g = -this.e * p.dir; if (own?.keeper) { const [x, y] = this.post(p, b.x, b.y, -0.05); p.go(x, y, 2.6, 0.5); if (p.v < 1.6) p.face = Math.atan2(b.y - p.y, b.x - p.x); return; }
    if (p === first && own) { const a = Math.atan2(-b.y, g - b.x); p.go(b.x + Math.cos(a) * 0.55, b.y + Math.sin(a) * 0.55, 3.9, 0.1); const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < 2.2) { p.face = Math.atan2(b.y - p.y, b.x - p.x); if (p.v < 2.4) p.style = 'guard'; }
      if (d < 0.85 && this.t > p.tackle && !own.act) { p.tackle = this.t + 0.65; if (this.rnd() < 0.36) { b.loose(); const t = Math.atan2(b.y - p.y, b.x - p.x) + this.roll(-0.9, 0.9); b.vx = Math.cos(t) * 3.2; b.vy = Math.sin(t) * 3.2; b.by = own; b.at = this.t; b.to = null; this.hunt = 0; } } return; }
    const free = this.field[1 - p.team].filter((q) => q !== own), k = mates.filter((q) => q !== first).indexOf(p), m = free.length ? free.slice().sort((q, r) => (r.x - q.x) * p.dir * -1)[Math.max(k, 0) % free.length] : null; if (!m) { const [x, y] = this.post(p, b.x, b.y, -0.15); p.go(x, y, 3, 0.4); } else p.go(m.x + (g - m.x) * 0.2 + (b.x - m.x) * 0.1, m.y - m.y * 0.2 + (b.y - m.y) * 0.12, 3.5, 0.4); if (p.v < 2) p.face = Math.atan2(b.y - p.y, b.x - p.x);
  }
  /** With the ball: on towards the goal and past the others, a pass, a shot */
  carry(p) {
    const b = this.ball, T = this.t, foes = this.team[1 - p.team], men = this.field[1 - p.team], [, gap] = this.next(men, p.x, p.y), gx = this.e * p.dir, D = Math.hypot(gx - p.x, p.y); p.style = ''; if (Math.hypot(b.x - p.x, b.y - p.y) > 1.7) { b.loose(); b.by = null; return; }
    if (T > p.think) {
      p.think = T + 0.3 + this.rnd() * 0.25; if (p.mate && T < p.mateT) { if (this.pass(p, p.mate)) p.mate = null; return; } p.mate = null; const held = T - p.since, R = clamp(this.p.L * 0.42, 5, 17), wide = Math.abs(Math.atan2(p.y, Math.abs(gx - p.x)));
      if (D < R && wide < 1.05 && this.lane(men, p.x, p.y, gx, 0) > 0.45 && held > 0.6 && this.rnd() < 0.1 + 0.55 * (1 - D / R) ** 1.4) { if (this.shoot(p, gx, D)) return; }
      let best = null, top = -9; for (const q of this.field[p.team]) { if (q === p || q.act) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < 2.6 || d > 26) continue; const [, o] = this.next(foes, q.x, q.y), l = this.lane(foes, p.x, p.y, q.x, q.y), s = Math.min(o, 4) * 0.5 + (q.x - p.x) * p.dir * 0.07 - Math.abs(d - 8) * 0.05 + Math.min(l, 1.5) * 0.9 - (l < 0.85 ? 2.5 : 0) + this.rnd() * 0.6; if (s > top) { top = s; best = q; } }
      if (best && held > 0.45 && (gap < 1.9 ? top > 0.3 : top > 1 && this.rnd() < 0.34 + held * 0.22)) { if (!this.pass(p, best)) { p.mate = best; p.mateT = T + 1.2; } return; }
      let head = p.head, m = -99; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283, x = p.x + Math.cos(a) * 3, y = p.y + Math.sin(a) * 3, o = Math.max(Math.abs(x) - this.e + 1, 0) + Math.max(Math.abs(y) - this.Y + 0.9, 0), [, n] = this.next(men, x, y), s = Math.cos(a) * p.dir * 1.1 + Math.cos(a - Math.atan2(-p.y, gx - p.x)) * 0.8 + Math.min(n, 3.2) * 0.75 - o * 1.6 + Math.cos(a - p.head) * 0.7; if (s > m) { m = s; head = a; } } p.head = head;
    }
    const r = flat(p.head - p.a), a = p.a + clamp(r, -0.75, 0.75), v = clamp(2.6 + Math.min(gap, 3) * 0.35, 2, 3.7) * (Math.abs(r) > 1.2 ? 0.55 : 1); p.wx = Math.cos(a) * v; p.wy = Math.sin(a) * v; p.face = Math.hypot(b.x - p.x, b.y - p.y) > 0.3 && Math.abs(r) < 0.6 ? null : a;
    // the ball is touched when a foot comes forward: it rolls ahead and is caught up with at the next touch
    const M = p.rig.M[p.name], k = p.rig.mark[p.name] ?? 0, f = (((p.f / M.n - k) % 1) + 1) % 1, half = Math.floor(f * 2); if (half !== p.half || T > p.next) { p.half = half; const t = clamp((M.time / Math.max(p.rate, 0.4)) / 2, 0.2, 0.55), s = half ? -1 : 1, x = p.x + p.vx * t * 0.5 + p.wx * t * 0.5 + Math.cos(a) * (0.42 + v * 0.05) + Math.sin(a) * 0.09 * s, y = p.y + p.vy * t * 0.5 + p.wy * t * 0.5 + Math.sin(a) * (0.42 + v * 0.05) - Math.cos(a) * 0.09 * s; b.send(x, y, t); p.next = T + t * 1.4; }
  }
  /** Runs up and meets the ball: name: how, x, y: where to, then(ball): what it does then */
  kick(p, name, x, y, then) {
    const b = this.ball, aim = Math.atan2(y - p.y, x - p.x), T = p.rig.M[name]; if (Math.abs(flat(aim + T.yaw[0] - p.a)) > 1.25) { p.head = aim; p.think = this.t + 0.2; return false; }
    const A = p.do(name, aim, { end: name === 'strike' ? 1.15 : 0.92, on: () => { if (b.own !== p) return; b.loose(); b.by = p; b.at = this.t; then(aim); b.roll(1); this.hunt = 0; } }), [bx, by] = p.meets(name, aim), kx = A.x + (bx - p.x) , ky = A.y + (by - p.y); b.send(kx, ky, A.hit); return true;
  }
  pass(p, q) {
    const b = this.ball, d0 = Math.hypot(q.x - p.x, q.y - p.y), t0 = 0.4 + d0 / 8, x = clamp(q.x + q.vx * t0 * 0.8, -this.e, this.e), y = clamp(q.y + q.vy * t0 * 0.8, -this.Y + 0.5, this.Y - 0.5); return this.kick(p, this.rnd() < 0.5 ? 'pass' : 'push', x, y, () => { const dx = x - b.x + this.roll(-0.4, 0.4), dy = y - b.y + this.roll(-0.4, 0.4), d = Math.hypot(dx, dy) || 1, high = d > 13 && this.rnd() < 0.6; b.to = q; q.think = 0; if (high) b.throw(b.x + dx, b.y + dy, 0.3, d / 11); else { const v = Math.min(3.8 + b.mu * d, 14); b.vx = (dx / d) * v; b.vy = (dy / d) * v; b.vh = 0; } });
  }
  shoot(p, gx, D) {
    const b = this.ball, w = this.w / 2, bad = this.rnd() < 0.22, y = (this.rnd() < 0.5 ? -1 : 1) * (bad ? w + this.roll(0.1, 1) : this.roll(0.1, w - 0.3)), h = bad && this.rnd() < 0.5 ? this.top + this.roll(0.1, 0.9) : this.roll(0.12, this.top * 0.8); return this.kick(p, D < 5 && this.rnd() < 0.5 ? 'push' : 'strike', gx, y, () => {
      const d = Math.hypot(gx - b.x, y - b.y), v = clamp(9 + D * 0.45, 9.5, 17), t = d / v; b.throw(gx, y, h, t); this.shots++; b.to = null; const k = this.team[1 - p.team][0], tk = (Math.abs(k.x - b.x) / Math.max(Math.abs(b.vx), 1)), yk = b.y + b.vy * tk, off = Math.abs(yk - k.y); this.save = { k, t: this.t + tk, y: yk, h: Math.max(b.h + b.vh * tk - 4.9 * tk * tk, 0.1), ok: !bad && off < 0.7 + Math.max(tk - 0.16, 0) * 3.4 && this.rnd() < 0.66, go: this.rnd() < 0.85 };
    });
  }
  /** The keeper: on the line between ball and goal, to the side the shot goes, and throws the ball out */
  keep(p) {
    const b = this.ball, g = -this.e * p.dir, T = this.t; if (this.dead) { if (p !== this.lost) { p.style = ''; p.go(g + p.dir * 1.2, 0, 1.5, 0.4); return; } if (b.hold !== p) { if (this.dead < 1.1) p.stop(); return; } p.style = 'hold'; p.go(g + p.dir * 1.6, 0, 1.7, 0.3); if (p.v < 0.4) p.face = p.dir > 0 ? 0 : Math.PI; return; }
    if (b.hold === p) { p.style = 'hold'; p.go(g + p.dir * 2, clamp(p.y, -1.5, 1.5), 1.5, 0.3); let q = null, m = -9; for (const o of this.field[p.team]) { const [, f] = this.next(this.field[1 - p.team], o.x, o.y), d = Math.hypot(o.x - p.x, o.y - p.y), s = Math.min(f, 4) - Math.abs(d - 9) * 0.12; if (d > 2.5 && s > m) { m = s; q = o; } } p.face = q ? Math.atan2(q.y - p.y, q.x - p.x) : p.dir > 0 ? 0 : Math.PI; if (T > p.think && q && Math.abs(flat(p.face - p.a)) < 0.3) { p.style = 'give'; if (!p.out) p.out = T + 0.16; else if (T > p.out) { p.out = 0; b.hold = null; b.loose(); b.by = p; b.at = T; const d = Math.hypot(q.x - p.x, q.y - p.y), t = clamp(d / 8.5, 0.45, 1.5); b.throw(clamp(q.x + q.vx * t * 0.7, -this.e, this.e), clamp(q.y + q.vy * t * 0.7, -this.Y + 0.4, this.Y - 0.4), 0.4, t); b.to = q; this.last = p.team; this.hunt = 0; p.style = 'keep'; } } return; }
    p.out = 0; p.style = 'keep'; const S = this.save, near = Math.hypot(b.x - g, b.y); if (S && S.k === p) {
      const left = S.t - T, d = S.y - p.y; p.face = Math.atan2(b.y - p.y, b.x - p.x); if (S.go) p.go(p.x, S.y - Math.sign(d) * (S.ok ? 0.45 : 0.9), 3.6, 0.05); else p.stop(); if (!S.jump && left < 0.34 && (Math.abs(d) > 0.55 || S.h > 1.7) && S.go) { S.jump = 1; const right = d * Math.cos(p.a) < 0; p.do(Math.abs(d) > 0.55 ? (right ? 'reachR' : 'reachL') : 'leap', p.a, { from: 0.36, end: 1.15, dy: clamp(d, -1, 1) * 0.6 }); }
      if (left <= 0) { this.save = null; if (S.ok && Math.abs(b.y - p.y) < 1.7) { this.saves++; const s = Math.sign(b.vx); b.by = p; b.at = T; if (Math.abs(d) < 0.75 && b.h < 1.9 && this.rnd() < 0.7) { b.loose(); b.hold = p; this.last = p.team; p.think = T + 1.4; } else { b.vx = -s * this.roll(1.5, 4); b.vy = (Math.sign(b.y) || 1) * this.roll(2, 5); b.vh = this.roll(1, 3); b.roll(1); } } } return;
    }
    if (!b.own && near < 4.5 && b.v < 5 && b.h < 1.2) { const [t, x, y] = this.meet(p, 1.2, 3.6), o = this.run_?.[1 - p.team]; if (!o || t < o.t + 0.25) { p.go(x, y, 3.8, 0.05); return; } }
    const a = Math.atan2(b.y, b.x - g), r = clamp(near * 0.16, 0.5, 2.2); p.go(g + Math.cos(a) * r, clamp(Math.sin(a) * r, -this.w / 2, this.w / 2), near < 14 ? 2.6 : 1.4, 0.12); if (p.v < 1.6 || near < 12) p.face = Math.atan2(b.y - p.y, b.x - p.x); if (near > 16 && p.v < 0.3) p.style = '';
  }
}

/** A few in a ring who pass the ball about: where a court has no goals */
export class Ring extends Game {
  constructor(at, box, n, cast, rnd) { super(at, box, rnd); this.ball = new Ball(0.11, 0.6, 0.62); this.passes = 0; const R = Math.min(2 + n * 0.45, box[2] - 0.5, box[3] - 0.5); for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, p = new Actor(cast.rig(i % 2, i), { ...cast(i % 2, i, false), team: 0, i, x: Math.cos(a) * R, y: Math.sin(a) * R, a: a + Math.PI, seed: rnd() * 99, home: [Math.cos(a) * R, Math.sin(a) * R] }); this.list.push(p); } this.get(this.list[0]); this.ball.x = this.list[0].x * 0.8; this.ball.y = this.list[0].y * 0.8; }
  get(p) { const b = this.ball; b.loose(); b.own = p; b.vx *= 0.1; b.vy *= 0.1; b.vh = 0; p.think = this.t + this.roll(0.25, 1.1); }
  step(dt) {
    this.t += dt; const b = this.ball, T = this.t; for (const p of this.list) {
      if (p.act) continue; const to = Math.atan2(b.y - p.y, b.x - p.x); p.face = to; if (p === b.own) { const q = p.mate ?? (p.mate = this.list.filter((o) => o !== p)[Math.floor(this.rnd() * (this.list.length - 1))]), aim = Math.atan2(q.y - b.y, q.x - b.x); p.face = aim; const bx = b.x - Math.cos(aim) * 0.95, by = b.y - Math.sin(aim) * 0.95; p.go(bx, by, 1.6, 0.1); if (T > p.think && Math.abs(flat(aim - p.a)) < 0.5 && Math.hypot(bx - p.x, by - p.y) < 0.6) this.give(p, q); }
      else if (b.to === p && !b.own) { const [, x, y] = this.meet(p, 0.6, 3.4); p.go(x, y, 3.4, 0.1); if (Math.hypot(b.x - p.x, b.y - p.y) < 0.6 && b.h < 0.8 && T - b.at > 0.3) this.get(p); } else { const w = T * 0.4 + p.seed; p.go(p.home[0] + Math.sin(w) * 0.5, p.home[1] + Math.cos(w * 0.8) * 0.5, 1.2, 0.35); }
    }
    for (const p of this.list) p.step(dt, this.lim); this.apart(dt); b.free(dt); b.x = clamp(b.x, this.box[0], this.box[2]); b.y = clamp(b.y, this.box[1], this.box[3]); b.turn(dt); if (!b.own && T - b.at > 6) this.get(this.next(this.list, b.x, b.y)[0]);
  }
  give(p, q) { const b = this.ball, aim = Math.atan2(q.y - b.y, q.x - b.x), [mx, my] = p.meets('pass', aim); p.mate = null; p.do('pass', aim, { end: 0.9, dx: b.x - mx, dy: b.y - my, on: () => { const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1, v = 2 + b.mu * d; b.loose(); b.by = p; b.at = this.t; b.to = q; if (this.rnd() < 0.3) b.throw(b.x + dx * 0.9, b.y + dy * 0.9, 0.3, d / 6); else { b.vx = (dx / d) * v; b.vy = (dy / d) * v; } b.roll(1); this.passes++; } }); }
}
