// Padel, two against two: the serve from below, rallies in which the ball may come back off the glass, points that end in the net or at the second bounce, and somebody who fetches the ball.
// Along x of the game lies the court (20 m), across it y (10 m), the net at x = 0; team 0 plays where x is negative. Nothing here knows about drawing.
import { clamp } from '../util.js';
import { Actor, FPS } from './actor.js';
import { Ball, Game } from './game.js';

const G = 9.81, X = 10, Y = 5, NET = 0.9, HZ = 60, LONG = 6 * HZ, HITS = ['fore', 'back', 'smash'];

/** A ball whose whole way is worked out when it is struck, with ground, net and glass, so that players know where they will meet it */
export class Felt extends Ball {
  constructor() { super(0.034, 0.74, 0.9); this.way = new Float32Array((LONG + 1) * 4); this.t = 9; this.wall = 0; this.apex = 0; this.second = 9; }
  /** From where it is, at a speed. way: x, y, height, how often it has touched the ground; wall: the highest place at which it meets the glass; second: when it touches the ground for the second time */
  launch(vx, vy, vh) {
    const { r, e, mu, way } = this, d = 1 / HZ; let { x, y, h } = this, n = 0; this.t = this.wall = this.apex = 0; this.second = 9; this.own = null; this.key = '';
    for (let i = 0; i <= LONG; i++) {
      const k = i * 4; way[k] = x; way[k + 1] = y; way[k + 2] = h; way[k + 3] = n; this.apex = Math.max(this.apex, h); const x0 = x;
      if (h > r + 1e-4 || Math.abs(vh) > 0.01) { h += vh * d - 0.5 * G * d * d; vh -= G * d; if (h < r) { h = r; vh = vh < -0.8 ? -vh * e : 0; vx *= 0.82; vy *= 0.82; if (++n === 2) this.second = (i + 1) * d; } } else { const q = Math.exp(-mu * d); vx *= q; vy *= q; }
      x += vx * d; y += vy * d; if (x0 * x < 0 && h < NET) { x = Math.sign(x0) * 0.05; vx *= -0.1; vy *= 0.4; }
      if (Math.abs(x) > X - r) { x = Math.sign(x) * (X - r); vx *= -0.72; vy *= 0.92; this.wall = Math.max(this.wall, h); } if (Math.abs(y) > Y - r) { y = Math.sign(y) * (Y - r); vy *= -0.72; vx *= 0.92; this.wall = Math.max(this.wall, h); }
    }
  }
  /** Is struck so that it touches the ground (or is at height h) at a place after t seconds */
  to(x, y, t, h = this.r) { this.launch((x - this.x) / t, (y - this.y) / t, (h - this.h) / t + 0.5 * G * t); }
  /** Sets it to where it is t seconds after it was struck */
  put(t) { const w = this.way, f = clamp(t * HZ, 0, LONG - 0.001), i = Math.floor(f) * 4, k = f % 1; this.x = w[i] + (w[i + 4] - w[i]) * k; this.y = w[i + 1] + (w[i + 5] - w[i + 1]) * k; this.h = w[i + 2] + (w[i + 6] - w[i + 2]) * k; this.vx = (w[i + 4] - w[i]) * HZ; this.vy = (w[i + 5] - w[i + 1]) * HZ; this.roll(1); }
  move(dt) { this.t += dt; this.put(this.t); }
}

export class Padel extends Game {
  /** p: a court of sites() in sport/padel.js */
  constructor(p, cast, rnd) {
    super(p, [-X, -Y, X, Y], rnd); this.z = p.z; this.roof = !!p.roof; this.ball = new Felt(); this.score = [0, 0]; this.hits = 0; this.long = []; this.front = [true, false]; this.points = 0; this.lim = (q) => { const s = q.side; q.x = s * clamp(q.x * s, 0.7, 9.6); q.y = clamp(q.y, -4.65, 4.65); };
    for (let t = 0; t < 2; t++) for (let i = 0; i < 2; i++) { const s = t ? 1 : -1; this.list.push(new Actor(cast.rig(t, i), { ...cast(t, i, false), team: t, side: s, wing: i ? 1 : -1, i: t * 2 + i, x: s * 7, y: (i ? 1 : -1) * 2.4, a: t ? Math.PI : 0, seed: rnd() * 99, style: 'racket', quick: 9, twist: 0 })); }
    this.server = this.list[Math.floor(rnd() * 4)]; this.left = 2 + Math.floor(rnd() * 5); const [x, y, h] = this.server.palm(0); Object.assign(this.ball, { x, y, h }); this.serve();
  }
  to(phase, wait = 0) { this.phase = phase; this.wait = wait; }
  /** The server goes behind the service line with the ball, the others to their places */
  serve() { const p = this.server; this.q = this.points % 2 ? 1 : -1; this.job = null; this.front = [p.team === 0, p.team === 1]; this.ball.own = p; this.to('serve', this.roll(1.3, 2.8)); }
  /** Where a player belongs while somebody else plays the ball */
  home(p) {
    const s = p.side, b = this.ball; if (this.phase === 'serve' || this.phase === 'fetch' || this.phase === 'back') { const o = this.server, y = this.q * -o.side; if (p === o) return [s * 7.5, y * -2.1]; if (p.team === o.team) return [s * 2.9, y * 2.3]; const mine = p.wing * y > 0; return mine ? [s * 8.2, y * 2.9] : [s * 6.2, -y * 2.2]; }
    return [s * (this.front[p.team] ? 2.9 : 7.3), clamp(p.wing * 2.3 + b.y * 0.24, -3.9, 3.9)];
  }
  /** Where a ball is to go: the place where it touches the ground and how high it passes the net */
  aim(p, name) {
    const o = -p.side, far = this.front[1 - p.team], wide = () => this.roll(-3.4, 3.4), slip = this.rnd() < (name === 'smash' ? 0.1 : 0.07); let x, over, y = wide(), quick = 12.5;
    if (name === 'serve') return { x: o * this.roll(4.6, 6.3), y: this.q * -p.side * this.roll(0.9, 3.6), over: this.roll(0.15, 0.45), quick: 11 };
    if (name === 'smash') { x = this.roll(5.5, 8.6); over = this.roll(0.1, 0.35); quick = 16; } else if (far && this.rnd() < 0.42) { x = this.roll(7.4, 9); over = this.roll(2.2, 3); quick = 9.5; } else if (Math.abs(p.x) < 4.6) { x = this.roll(4.8, 8.4); over = this.roll(0.12, 0.5); } else { x = this.roll(4.4, 8.6); over = this.roll(0.15, 0.75); }
    if (Math.abs(y) < 1.2 && this.rnd() < 0.5) y += Math.sign(y) * 1.6; return { x: o * x, y, over: slip ? -this.roll(0.15, 0.5) : over, quick };
  }
  /** Strikes the ball: the flattest way that passes the net as high as wanted. Ways that would leave the cage or touch the roof are thrown away */
  strike(p, { x, y, over, quick }) {
    const b = this.ball, d = Math.hypot(x - b.x, y - b.y), x0 = b.x, y0 = b.y, h0 = b.h; let need = NET + over; for (let n = 0; n < 10; n++) {
      let t = d / quick; for (; t < 2.6; t += 0.03) { const k = -x0 / (x - x0), u = t * k; if (h0 + ((b.r - h0) / t + 0.5 * G * t) * u - 0.5 * G * u * u >= need) break; } Object.assign(b, { x: x0, y: y0, h: h0 }); b.to(x, y, t); if (b.wall < 3.7 && b.apex < 5.1) break; x *= 0.95; y *= 0.85; quick *= 1.05; need = Math.min(need, NET + 0.1 + (need - NET - 0.1) * 0.75);
    }
    b.put(0); b.by = p; this.hits++; this.last = p.team; this.front[p.team] = over > 1.5 || Math.abs(x) > 6.8 || this.front[p.team]; if (over > 1.5) this.front[1 - p.team] = false; this.plan(1 - p.team);
  }
  /** Who of a team meets the ball, when and with what: the cheapest of all places on its way that somebody can reach in time */
  plan(team) {
    const b = this.ball, w = b.way; let best = null, cost = 1e9; for (const p of this.list) {
      if (p.team !== team) continue; const goal = this.aim(p, 'fore'), high = this.aim(p, 'smash');
      for (const name of HITS) {
        const R = p.rig.reach[name], H = p.rig.high[name] * p.size, lead = p.rig.M[name].hit / FPS, to = name === 'smash' ? high : goal;
        for (let i = Math.ceil((lead + 0.1) * HZ); i < LONG; i++) {
          const x = w[i * 4], y = w[i * 4 + 1], h = w[i * 4 + 2], n = w[i * 4 + 3]; if (n > 1) break; if (x * p.side < 0.5 || Math.abs(h - H) > 0.2 || (!n && Math.abs(x) > 6.4 && name !== 'smash')) continue;
          const a = Math.atan2(to.y - y, to.x - x), c = Math.cos(a), s = Math.sin(a), k = p.size, x0 = x - (c * R[1] + s * R[0]) * k, y0 = y - (s * R[1] - c * R[0]) * k; if (Math.abs(y0) > 4.6 || x0 * p.side < 0.75 || Math.abs(x0) > 9.55) continue;
          const d = Math.hypot(x0 - p.x, y0 - p.y), t = i / HZ, pace = Math.max(d - 0.35, 0) / Math.max(t - lead - 0.22, 0.05); if (pace > 4.8) continue; const q = Math.abs(h - H) * 9 + d * 0.3 + pace * 0.22 + t * 0.25 + (name === 'back' ? 0.25 : name === 'smash' ? -0.1 : 0) + (n ? 0 : 0.2); if (q < cost) { cost = q; best = { p, name, t, lead, x: x0, y: y0, a, to }; }
        }
      }
    }
    this.job = best; this.chase = best ? null : this.next(this.list.filter((p) => p.team === team), w[(LONG >> 2) * 4], w[(LONG >> 2) * 4 + 1])[0];
  }
  /** The point is over: whoever is closest gets the ball */
  over(team) { this.score[team]++; this.points++; this.long.push(this.hits); if (this.long.length > 50) this.long.shift(); this.hits = 0; this.job = this.chase = null; if (--this.left < 1) { this.left = 3 + Math.floor(this.rnd() * 4); this.server = this.list[(this.server.i + 2 + (this.server.team ? 1 : 0)) % 4]; } this.to('over', this.roll(0.9, 1.6)); }
  step(dt) {
    const b = this.ball, S = this.server; this.t += dt; this.wait -= dt; const J = this.job;
    if (b.own) b.held('p' + b.own.i, b.own.palm(0), dt); else b.move(dt);
    if (this.phase === 'play') {
      if (J && !J.on && b.t >= J.t - J.lead) { const p = J.p, dx = J.x - p.x, dy = J.y - p.y; J.on = true; if (Math.hypot(dx, dy) > 1.1) this.job = null; else p.do(J.name, J.a, { from: clamp(b.t - J.t + J.lead, 0, 0.1), dx, dy, fade: 0.2, on: () => { if (this.phase !== 'play') return; b.put(J.t); this.job = null; this.strike(p, J.to); } }); }
      if (b.t >= b.second) this.over(b.x * (this.last ? 1 : -1) > 0 ? 1 - this.last : this.last);
    } else if (this.phase === 'over') { if (this.wait < 0) { const n = LONG * 4; this.to('fetch'); this.lies = [b.way[n], b.way[n + 1]]; const near = this.list.filter((p) => p.side * this.lies[0] > 0); this.get = near.includes(S) && Math.hypot(S.x - this.lies[0], S.y - this.lies[1]) < 7 ? S : this.next(near, ...this.lies)[0]; } } else if (this.phase === 'fetch') {
      // the ball is flicked up with the racket into the left hand
      const p = this.get, [x, y, h] = p.palm(0); if (this.flick) { if (b.t >= 0.42) { this.flick = false; b.own = p; this.points && p === S ? this.serve() : this.to('back', this.roll(0.8, 1.4)); } } else if (b.v < 1.2 && b.h < 0.1 && Math.hypot(b.x - p.x, b.y - p.y) < 1.15) { b.to(x, y, 0.42, h); this.flick = true; }
    } else if (this.phase === 'back') { const p = this.get; if (b.own === p && this.wait < 0 && !p.act) this.toss(p, Math.atan2(S.y - p.y, S.x - p.x), () => { const [x, y, h] = S.palm(0), t = clamp(Math.hypot(x - b.x, y - b.y) / 9, 0.8, 1.35); b.to(x, y, t, h); this.due = t; }); else if (this.due && b.t >= this.due) { this.due = 0; b.own = S; this.serve(); } }
    else if (this.wait < 0 && !S.act && b.own === S && Math.hypot(S.x - this.home(S)[0], S.y - this.home(S)[1]) < 0.4) { const g = this.aim(S, 'serve'); this.toss(S, Math.atan2(g.y - S.y, g.x - S.x), () => { this.to('play'); this.strike(S, g); this.front[S.team] = true; }); }
    for (const p of this.list) { this.think(p); p.step(dt, this.lim); const w = p.act ? TWIST[p.name] || 0 : 0; p.twist += (w - p.twist) * Math.min(dt * 10, 1); } this.apart(dt); b.turn(dt);
  }
  /** Lets the ball fall from the left hand and strikes it from below */
  toss(p, a, on) { const b = this.ball, [x, y] = p.meets('serve', a), t = p.rig.M.serve.hit / FPS; b.to(x, y, t, p.rig.high.serve * p.size); p.do('serve', a, { fade: 0.2, on }); }
  think(p) {
    if (p.act) return; const b = this.ball, J = this.job, busy = this.phase === 'play', look = Math.atan2(b.y - p.y, b.x - p.x);
    if (busy && J?.p === p) { const d = Math.hypot(J.x - p.x, J.y - p.y), left = Math.max(J.t - J.lead - b.t, 0.05); const v = d < 0.05 ? 0 : clamp((d / left) * 1.2, 0.6, 5.2) / d; p.wx = (J.x - p.x) * v; p.wy = (J.y - p.y) * v; p.face = d > 2.2 ? null : J.a; return; }
    if (busy && this.chase === p) { const i = Math.min(Math.floor((b.t + 0.5) * HZ), LONG) * 4; p.go(b.way[i], b.way[i + 1], 4.4, 0.5); p.face = null; return; }
    if (this.phase === 'over') { p.stop(); p.face = look; return; }
    if (this.phase === 'fetch' && this.get === p) { const [x, y] = this.lies, l = Math.hypot(x - p.x, y - p.y) || 1; this.flick ? p.stop() : p.go(clamp(x - ((x - p.x) / l) * 0.6, -9.2, 9.2), clamp(y - ((y - p.y) / l) * 0.6, -4.2, 4.2), 2.3, 0.1); p.face = l < 0.9 ? look : null; return; }
    if (b.own === p && this.phase === 'back') { p.stop(); p.face = Math.atan2(this.server.y - p.y, this.server.x - p.x); return; }
    const [x, y] = this.home(p), d = Math.hypot(x - p.x, y - p.y); p.go(x, y, busy ? 3.4 : 1.7, 0.25); p.face = busy ? (d > 3.2 ? null : look) : d > 1 ? null : p.side < 0 ? 0 : Math.PI;
  }
}
/** How far the racket is turned in the hand while it strikes, so that its face meets the ball */
const TWIST = { fore: 0.9, back: -0.2, smash: -0.6, serve: -0.4 };
