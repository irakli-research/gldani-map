// Streetball at one hoop, one against one to three against three: bounce, pass, drive to the basket, shoot, fight for the rebound, and take the ball out
// beyond the arc after it has changed hands. The ring is at 0, 0; x leads away from the board. What happens is made up as it goes on.
import { clamp } from '../util.js';
import { border } from '../sport/place.js';
import { Actor, flat } from './actor.js';
import { Ball, Game } from './game.js';

const RING = 3.05, SPOTS = [-1.3, -0.72, 0, 0.72, 1.3], G = 9.81;
/** The hoops of a court: middle of the ring and the way it looks, and the ground there is to play on (as in form.js) */
export function hoops(p) {
  const o = []; if (p.hoops === 'ends') { const e = p.L / 2 - (p.k === 'hard' ? 0.6 : border(p.W)) - 0.975 - 0.375; for (const s of [-1, 1]) o.push({ u: s * e, v: 0, a: p.a + (s > 0 ? Math.PI : 0), Y: p.W / 2 - 0.35, X: Math.min(e + p.L / 2 - 0.5, 9.6), half: e, back: p.L / 2 - e - 0.4 }); }
  else if (p.hoops === 'sides') { const e = p.W / 2 - 0.95 - 0.375; for (const s of [-1, 1]) o.push({ u: 0, v: s * e, a: p.a - (s * Math.PI) / 2, Y: Math.min(p.L / 2 - 1.5, 8.5), X: Math.min(e + p.W / 2 - 0.4, 9.6), half: e, back: 0.85 }); } else if (p.hoops === 'one') o.push({ u: 0, v: -(p.W / 2 - 0.9) + 0.375, a: p.a + Math.PI / 2, Y: p.L / 2 - 0.35, X: p.W - 0.9 - 0.375 - 0.35, half: 9, back: 0.75 });
  return o.map((h) => ({ ...h, x: p.x + h.u * p.c - h.v * p.s, y: p.y + h.u * p.s + h.v * p.c }));
}

export class Basketball extends Game {
  /** h: one of hoops(), X: how far out the game goes, n: players of a team */
  constructor(h, n, cast, rnd, X = h.X) {
    super({ x: h.x, y: h.y, a: h.a }, [-h.back, -h.Y, X, h.Y], rnd); this.n = n; this.R = clamp(Math.min(6.4, X - 1.1), 3.2, 6.4); this.ball = new Ball(0.12, 0.74, 0.5); this.score = [0, 0]; this.passes = this.shots = this.boards = 0; this.live = true;
    for (const team of [0, 1]) for (let i = 0; i < n; i++) this.list.push(new Actor(cast.rig(team, i), { ...cast(team, i, false), team, i, spot: n === 1 ? 2 : [2, 0, 4][i], seed: rnd() * 99, think: 0, quick: 8 })); this.team = [0, 1].map((t) => this.list.filter((q) => q.team === t)); this.att = rnd() < 0.5 ? 0 : 1; for (const p of this.list) { const [x, y] = this.at_(p.spot, 0.95); p.x = p.team === this.att ? x : x * 0.72; p.y = p.team === this.att ? y : y * 0.72; p.a = Math.atan2(y, x) + (p.team === this.att ? Math.PI : 0); } this.take(this.team[this.att][0]);
  }
  at_(i, k = 1) { const a = SPOTS[i] * 1.0, x = Math.cos(a) * this.R * k, y = Math.sin(a) * this.R * k; return [clamp(x, 0.6, this.box[2] - 0.3), clamp(y, this.box[1] + 0.3, this.box[3] - 0.3)]; }
  /** Somebody has the ball in both hands */
  take(p) { const b = this.ball; b.loose(); b.own = p; b.to = null; b.shot = null; b.net = 0; p.style = 'hold'; p.plan = null; p.think = this.t + this.roll(0.35, 0.9); p.since = this.t; if (p.team !== this.att || this.out) { this.att = p.team; this.live = false; this.out = false; } this.last = p.team; }
  step(dt) {
    this.t += dt; const b = this.ball; this.plan(dt); for (const q of this.list) q.step(dt, this.lim); this.apart(dt);
    if (b.own) { const q = b.own, o = q.style === 'ball' && !q.act ? q.bounces(b.r) : null; if (o) b.held(o.held ? 'hand' + q.team + q.i : 'floor' + q.team + q.i, o.at, dt); else b.held('grip' + q.team + q.i, this.grip(q), dt); if (o && !o.held) b.spin = [(-q.vy / b.r) * 0.6, (q.vx / b.r) * 0.6, 0]; } else this.fly(dt);
    b.turn(dt);
  }
  /** The ball on its way: to a team-mate, to the ring, or anybody's */
  fly(dt) {
    const b = this.ball, T = this.t; if (b.to) { b.free(dt); const q = b.to, d = Math.hypot(b.x - q.x, b.y - q.y); if (!b.seen && T > b.at + 0.1) for (const o of this.team[1 - q.team]) if (!o.act && Math.hypot(b.x - o.x, b.y - o.y) < 0.5 && d > 0.9) { b.seen = true; if (this.rnd() < 0.22) return this.take(o); } if (T > b.end - 0.04 || d < 0.5) { if (d < 1.1) { this.passes++; return this.take(q); } b.to = null; } return; }
    if (b.shot) { const S = b.shot; b.free(dt); if (T >= S.end) { b.shot = null; b.x = S.x; b.y = S.y; if (S.in) { b.h = RING - 0.05; b.vx *= 0.1; b.vy *= 0.1; b.vh = -1.6; b.net = 0.3; this.score[S.by.team]++; this.out = true; this.first = 1 - S.by.team; } else { const a = Math.atan2(S.y, S.x) + this.roll(-0.6, 0.6), v = this.roll(0.8, 2.4); b.h = RING + b.r + 0.02; b.vx = Math.cos(a) * v + 0.4; b.vy = Math.sin(a) * v; b.vh = this.roll(1.4, 2.9); this.first = null; } b.at = T; b.by = null; b.roll(0.5); } return; }
    if (b.net > 0) { b.net -= dt; b.vh = Math.max(b.vh - G * dt * 0.3, -2.6); b.h += b.vh * dt; b.x *= 1 - dt * 6; b.y *= 1 - dt * 6; } else b.free(dt); const [x0, y0, x1, y1] = this.box; if (b.x < x0 - 0.2 || b.x > x1 + 0.3) { b.x = clamp(b.x, x0 - 0.2, x1 + 0.3); b.vx *= -0.5; } if (b.y < y0 - 0.2 || b.y > y1 + 0.2) { b.y = clamp(b.y, y0 - 0.2, y1 + 0.2); b.vy *= -0.5; }
    if (b.net > 0 || T - b.at < 0.12) return; let m = null, d = 0.62; for (const q of this.list) { if ((this.first != null && q.team !== this.first) || (q.act && q.act.name !== 'up')) continue; const e = Math.hypot(b.x - q.x, b.y - q.y), top = q.act ? 2.75 : 2.05; if (e < d && b.h < top) { d = e; m = q; } } if (m) { if (this.first == null) this.boards++; if (m.act) m.act.end = Math.min(m.act.end, m.act.t + 0.35); this.first = null; this.take(m); }
  }
  plan() {
    const b = this.ball, T = this.t, own = b.own || b.to; if (!own && !b.shot && !(T < this.hunt)) { this.hunt = T + 0.12; this.go_ = [0, 1].map((t) => { let m = null; for (const p of this.team[t]) { if (p.act && p.act.name !== 'up') continue; const q = this.meet(p, 2.1, 4.2, 0.4); if (!m || q[0] < m.t) m = { p, t: q[0], x: q[1], y: q[2] }; } return m; }); }
    for (const p of this.list) {
      if (p.act) continue; if (p === b.own) { this.lead(p); continue; } p.face = Math.atan2(b.y - p.y, b.x - p.x); if (p === b.to) { p.style = 'take'; p.stop(); continue; }
      if (!own && !b.shot) { const r = this.go_?.[p.team]; if (r?.p === p && (this.first == null || this.first === p.team)) { p.style = ''; p.go(r.x, r.y, 4.2, 0.05); if (this.first == null && b.h > 1.9 && r.t < 0.5 && Math.hypot(r.x - p.x, r.y - p.y) < 0.7) p.do('leap', p.a, { from: 0.36, end: 1.05, dx: clamp(r.x - p.x, -0.5, 0.5), dy: clamp(r.y - p.y, -0.5, 0.5) }).name = 'up'; continue; } }
      if (b.shot) { const a = Math.atan2(p.y, p.x), r = clamp(Math.hypot(p.x, p.y) * 0.75, 1.3, 4); p.style = 'guard'; p.go(Math.cos(a) * r, Math.sin(a) * r, 2.8, 0.3); continue; } if (p.team === this.att) this.move(p); else this.guard(p, own);
    }
  }
  /** Without the ball: from spot to spot around the arc, now and then through the middle */
  move(p) {
    const T = this.t, b = this.ball; p.style = ''; if (T > (p.next || 0)) { p.next = T + this.roll(2.2, 4.8); const free = SPOTS.map((_, i) => i).filter((i) => !this.team[p.team].some((q) => q !== p && (q === b.own ? Math.abs(Math.atan2(q.y, q.x) - SPOTS[i]) < 0.5 : q.spot === i))); if (this.live && this.rnd() < 0.35) p.cut = T + 1.3; else if (free.length) p.spot = free[Math.floor(this.rnd() * free.length)]; }
    if (p.cut > T) { p.go(1.1, p.y * 0.2, 4, 0.4); return; } const [x, y] = this.at_(p.spot); p.go(x + Math.sin(T * 0.5 + p.seed) * 0.3, y + Math.cos(T * 0.4 + p.seed) * 0.3, 3.2, 0.35); if (p.v > 1.8) p.face = null;
  }
  /** Between the own man and the basket: close to him with the ball, further off without */
  guard(p, own) { const m = this.team[1 - p.team][p.i % this.n], d = Math.hypot(m.x, m.y) || 1, on = m === own, k = on ? clamp((this.live ? 0.95 : 1.6) / d, 0, 0.6) : 0.3, x = m.x * (1 - k), y = m.y * (1 - k), b = this.ball; p.go(x + (on ? 0 : (b.x - x) * 0.12), y + (on ? 0 : (b.y - y) * 0.12), 4, 0.15); p.style = 'guard'; p.face = on ? Math.atan2(m.y - p.y, m.x - p.x) : Math.atan2((b.y + m.y) / 2 - p.y, (b.x + m.x) / 2 - p.x); if (on && this.live && m.style === 'ball' && Math.hypot(m.x - p.x, m.y - p.y) < 0.95 && this.t > (p.steal || 0)) { p.steal = this.t + 0.8; if (this.rnd() < 0.035) { b.loose(); b.by = m; b.at = this.t; const a = this.roll(0, 6.28); b.vx = Math.cos(a) * 2; b.vy = Math.sin(a) * 2; b.vh = 1; this.hunt = 0; this.first = null; m.style = ''; } } }
  /** With the ball */
  lead(p) {
    const T = this.t, b = this.ball, men = this.team[1 - p.team], [, gap] = this.next(men, p.x, p.y), d = Math.hypot(p.x, p.y), home = Math.atan2(-p.y, -p.x), ready = p.style === 'hold' ? T - p.since > 0.3 : (p.bounces(b.r)?.left || 0) > 0.05;
    if (p.plan) { const o = p.plan; if (o.kind === 'drive') return this.drive(p, o, d, home, ready); if (o.kind === 'pass') { const q = o.q; p.face = Math.atan2(q.y - p.y, q.x - p.x); p.stop(); if (q.act || T > o.until) { p.plan = null; if (p.style === 'give') p.style = 'hold'; return; } if (p.style === 'ball') { if (ready) { p.style = 'hold'; o.at = T + 0.16; } return; } if (Math.abs(flat(p.face - p.a)) > 0.35 || T < (o.at || 0)) return; if (p.style !== 'give') { p.style = 'give'; o.at = T + 0.13; return; } return this.pass(p, q); }
      if (o.kind === 'shoot') { p.face = home; p.stop(); if (!ready && p.style === 'ball') return; if (p.style === 'ball') { p.style = 'hold'; p.since = T - 0.2; } if (Math.abs(flat(home - p.a)) > 0.7) return; p.plan = null; return this.shoot(p, home, d); } }
    if (!this.live) { const a = clamp(Math.atan2(p.y, Math.max(p.x, 0.6)), -0.9, 0.9), x = Math.min(Math.cos(a) * (this.R + 0.7), this.box[2] - 0.2), y = Math.sin(a) * (this.R + 0.5); if (T - p.since > 0.35) p.style = 'ball'; p.go(x, y, 2.9, 0.2); p.face = p.v > 1.2 ? null : home; if (d > this.R - 0.1 || p.x > this.box[2] - 0.6) { this.live = true; this.t0 = T; p.think = T + this.roll(0.5, 1.4); } else if (this.n > 1 && T > p.think + 0.8 && p.style === 'ball') { p.think = T + 1; const q = this.open(p, 1.6, true); if (q && this.rnd() < 0.5) p.plan = { kind: 'pass', q, until: T + 1.5 }; } return; }
    if (T > p.think) {
      const held = T - (this.t0 || 0), late = held > 9; p.think = T + this.roll(0.5, 1.2); if (d < 7.4 && gap > (d < 3 ? 0.7 : 1.05) && this.rnd() < (late ? 0.8 : gap > 1.7 ? 0.5 : 0.2)) { p.plan = { kind: 'shoot' }; return; } if (d > 2.6 && this.rnd() < (late ? 0.8 : this.n === 1 ? 0.45 : 0.27)) { p.style = 'ball'; p.plan = { kind: 'drive', y: this.rnd() < 0.5 ? -1 : 1, until: T + 2.6 }; return; }
      const q = this.n > 1 && this.open(p, 1.1); if (q && this.rnd() < 0.55) { p.plan = { kind: 'pass', q, until: T + 1.5 }; return; } p.style = 'ball'; p.side = this.roll(-1.4, 1.4); }
    if (p.style === 'ball') { const a = Math.atan2(p.y, p.x) + (p.side || 0) * 0.4, r = clamp(d, 3, this.R); p.go(clamp(Math.cos(a) * r, 0.5, this.box[2] - 0.3), clamp(Math.sin(a) * r, this.box[1] + 0.4, this.box[3] - 0.4), 1.5, 0.3); } else p.stop(); p.face = home;
  }
  open(p, min, out) { let m = null, top = min; for (const q of this.team[p.team]) { if (q === p || q.act) continue; const [, f] = this.next(this.team[1 - p.team], q.x, q.y), l = this.lane(this.team[1 - p.team], p.x, p.y, q.x, q.y), d = Math.hypot(q.x - p.x, q.y - p.y); if (l < 0.5 || d < 1.8 || (out && Math.hypot(q.x, q.y) < this.R - 0.8)) continue; const s = f + this.rnd() * 0.5 + (q.cut > this.t ? 1 : 0); if (s > top) { top = s; m = q; } } return m; }
  pass(p, q) { const b = this.ball, T = this.t, d = Math.hypot(q.x - p.x, q.y - p.y), t = clamp(d / 8.2, 0.22, 1), a = Math.atan2(p.y - q.y, p.x - q.x), x = q.x + q.vx * 0.12 + Math.cos(a) * 0.42, y = q.y + q.vy * 0.12 + Math.sin(a) * 0.42; b.loose(); b.throw(x, y, 1.28, t); b.by = p; b.at = T; b.to = q; b.end = T + t; b.seen = false; b.spin = [Math.sin(a) * 9, -Math.cos(a) * 9, 0]; p.plan = null; p.style = ''; p.next = 0; }
  /** To the basket past the defender; the last steps are a recorded lay-up */
  drive(p, o, d, home, ready) {
    const T = this.t, M = p.rig.M.layup, k = p.size, run = Math.hypot(M.path[M.hit * 2], M.path[M.hit * 2 + 1]) * k, side = clamp((d - 2) / 4) * 0.55 * o.y, a = home + side; p.style = 'ball'; p.face = null; p.wx = Math.cos(a) * 3.9; p.wy = Math.sin(a) * 3.9; const [m, gap] = this.next(this.team[1 - p.team], p.x + Math.cos(a) * 0.8, p.y + Math.sin(a) * 0.8);
    if (T > o.until || (d > 2.6 && gap < 0.55 && this.rnd() < 0.03)) { p.plan = d < 6.5 && this.rnd() < 0.7 ? { kind: 'shoot' } : null; p.think = T + 0.3; return; }
    if (d < run + 1.15 && ready && p.x > 0.5) { const aim = Math.atan2(-p.y, 0.1 - p.x), [mx, my] = p.meets('layup', aim), dx = -Math.cos(aim) * 0.3 - mx, dy = -Math.sin(aim) * 0.3 - my, l = Math.hypot(dx, dy); if (l > 1.5 || Math.abs(flat(aim - p.a)) > 0.8) return; p.plan = null; p.style = 'hold'; p.do('layup', aim, { dx, dy, end: 1.62, on: () => this.away(p, d, 0.74 - (gap < 0.8 ? 0.14 : 0)) }); this.jump(m, 0.75, p); } else if (d < 1.4) { p.plan = { kind: 'shoot' }; }
  }
  shoot(p, home, d) { const [m, gap] = this.next(this.team[1 - p.team], p.x, p.y), set = d > 5.2 || this.rnd() < 0.3; p.stop(); p.do(set ? 'set' : 'jumper', home, { from: set ? 0.1 : 0.32, end: set ? 1.35 : 1.7, on: () => this.away(p, d, clamp(0.74 - d * 0.045 - (gap < 1.1 ? 0.1 : 0), 0.3, 0.8)) }); if (gap < 2.4) this.jump(m, 0.45, p); }
  /** A defender goes up against a shot that is let go after t seconds */
  jump(m, t, p) { if (!m || m.act || this.rnd() < 0.25) return; const a = Math.atan2(p.y - m.y, p.x - m.x); if (Math.abs(flat(a - m.a)) < 1) m.do('leap', a, { from: Math.max(0.63 - t, 0.1), end: 1.25 }); }
  /** The ball leaves the hand for the ring */
  away(p, d, luck) {
    const b = this.ball; if (b.own !== p) return; const inside = this.rnd() < luck, a = this.roll(-1.9, 1.9), r = inside ? 0 : this.roll(0.17, 0.29), x = Math.cos(a) * r, y = Math.sin(a) * r, to = inside ? RING : RING + b.r, top = Math.max(b.h, to) + 0.32 + Math.min(d, 7) * 0.12, vh = Math.sqrt(2 * G * (top - b.h)), t = vh / G + Math.sqrt((2 * (top - to)) / G); b.loose(); b.vx = (x - b.x) / t; b.vy = (y - b.y) / t; b.vh = vh; const l = b.v || 1; b.spin = [(b.vy / l) * 13, (-b.vx / l) * 13, 0]; b.shot = { end: this.t + t, x, y, in: inside, by: p }; b.at = this.t; b.by = p; b.to = null; p.style = ''; this.shots++;
  }
}
