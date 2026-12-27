// What football and basketball have in common: players that keep apart, and a ball that flies, bounces, rolls and lies in hands.
import { by } from '../people/math.js';
import { clamp } from '../util.js';

const G = 9.81;

export class Ball {
  /** r: radius, e: how much of its speed a bounce gives back, mu: how rolling slows it */
  constructor(r, e, mu) { Object.assign(this, { r, e, mu, x: 0, y: 0, h: r, vx: 0, vy: 0, vh: 0, spin: [0, 0, 0], q: [0, 0, 0, 1], own: null, key: '', off: [0, 0, 0] }); }
  get v() { return Math.hypot(this.vx, this.vy); }
  /** Where it will be after t seconds, if nobody touches it: x, y, height */
  after(t) {
    let { x, y, h, vx, vy, vh } = this; const { r, e, mu } = this; for (let i = 0; i < 6; i++) { if (h > r + 0.01 || vh > 0) { const T = (vh + Math.sqrt(Math.max(vh * vh + 2 * G * (h - r), 0))) / G; if (t <= T) return [x + vx * t, y + vy * t, h + vh * t - 0.5 * G * t * t]; x += vx * T; y += vy * T; h = r; t -= T; vh = (G * T - vh) * e; vx *= 0.8; vy *= 0.8; if (vh < 0.7) vh = 0; } else break; }
    const k = (1 - Math.exp(-mu * t)) / mu; return [x + vx * k, y + vy * k, r];
  }
  /** Flies, bounces and rolls */
  free(dt) {
    if (this.h > this.r + 0.004 || this.vh > 0) { this.vh -= G * dt; this.h += this.vh * dt; if (this.h < this.r) { this.h = this.r; this.vh = this.vh < -0.9 ? -this.vh * this.e : 0; this.vx *= 0.8; this.vy *= 0.8; this.roll(1); } } else { const k = Math.exp(-this.mu * dt); this.vx *= k; this.vy *= k; if (this.v < 0.12) this.vx = this.vy = 0; this.roll(1); } this.x += this.vx * dt; this.y += this.vy * dt;
  }
  roll(k) { this.spin = [(-this.vy / this.r) * k, (this.vx / this.r) * k, 0]; }
  turn(dt) { const [a, b, c] = this.spin, l = Math.hypot(a, b, c); if (l < 0.01) return; const t = (l * dt) / 2, s = Math.sin(t) / l; this.q = by([a * s, b * s, c * s, Math.cos(t)], this.q); const n = Math.hypot(...this.q); this.q = this.q.map((v) => v / n); }
  /** Rolls so that it is at a place after t seconds */
  send(x, y, t) { const k = this.mu / (1 - Math.exp(-this.mu * t)); this.vx = (x - this.x) * k; this.vy = (y - this.y) * k; const v = this.v; if (v > 9) { this.vx *= 9 / v; this.vy *= 9 / v; } this.vh = 0; }
  /** Is thrown so that it is at a place and a height after t seconds */
  throw(x, y, h, t) { this.vx = (x - this.x) / t; this.vy = (y - this.y) / t; this.vh = (h - this.h) / t + 0.5 * G * t; }
  /** Lies in hands: goes there within a moment, however it came */
  held(key, [x, y, h], dt) { if (key !== this.key) { this.key = key; this.off = [this.x - x, this.y - y, this.h - h]; } const k = Math.exp(-dt / 0.055); this.off = this.off.map((v) => v * k); const X = x + this.off[0], Y = y + this.off[1]; if (dt > 0) { this.vx = (X - this.x) / dt; this.vy = (Y - this.y) / dt; } this.x = X; this.y = Y; this.h = Math.max(h + this.off[2], this.r); this.vh = 0; this.spin = this.spin.map((v) => v * Math.exp(-dt * 8)); }
  loose() { this.key = ''; this.own = null; }
}

export class Game {
  /** at: { x, y, a }: middle and direction of the game's own axes on the map; box: [x0, y0, x1, y1] where players may be */
  constructor(at, box, rnd) { this.at = at; this.c = Math.cos(at.a); this.s = Math.sin(at.a); this.box = box; this.rnd = rnd; this.list = []; this.t = 0; this.room = 0.66; this.lim = (p) => { const [a, b, c, d] = box; p.x = clamp(p.x, a, c); p.y = clamp(p.y, b, d); }; }
  world(x, y) { return [this.at.x + x * this.c - y * this.s, this.at.y + x * this.s + y * this.c]; }
  roll(a, b) { return a + (b - a) * this.rnd(); }
  /** Time goes on; long waits are cut into short steps */
  run(dt) { for (let q = Math.min(dt, 0.4); q > 1e-4; q -= 1 / 30) this.step(Math.min(q, 1 / 30)); }
  /** Nobody stands in anybody else. Whoever is in the middle of a kick or a shot keeps their place, the other gives way, also in the air */
  apart(dt) {
    const L = this.list, own = this.ball.own || this.ball.by; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const p = L[i], q = L[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 0.01, m = (p.act || q.act ? 0.84 : this.room) - d; if (m <= 0) continue;
      const k = (m * Math.min(dt * 9, 1)) / d, a = !p.act === !q.act ? (p.act && p === own ? 0 : p.act && q === own ? 1 : 0.5) : p.act ? 0 : 1; p.shift(-dx * k * a, -dy * k * a); q.shift(dx * k * (1 - a), dy * k * (1 - a)); if (!p.act) this.lim(p); if (!q.act) this.lim(q);
    }
  }
  /** The next of a list to a place, and how far it is */
  next(list, x, y, no) { let b = null, d = 1e9; for (const p of list) { if (p === no) continue; const q = Math.hypot(p.x - x, p.y - y); if (q < d) { d = q; b = p; } } return [b, d]; }
  /** How close a list comes to the line between two places */
  lane(list, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1; let m = 9; for (const p of list) { const k = ((p.x - x0) * dx + (p.y - y0) * dy) / l; if (k < 0.06 || k > 1.02) continue; m = Math.min(m, Math.hypot(p.x - x0 - dx * k, p.y - y0 - dy * k)); } return m; }
  /** When and where a player can be at the free ball: [seconds, x, y] */
  meet(p, high = 0.9, pace = 4.1, reach = 0.35) { for (let t = 0.05; t < 4; t += t < 1 ? 0.1 : 0.25) { const [x, y, h] = this.ball.after(t); if (h > high) continue; if (Math.hypot(x - p.x, y - p.y) - reach < pace * Math.max(t - 0.12, 0)) return [t, x, y]; } const [x, y] = this.ball.after(4); return [4 + Math.hypot(x - p.x, y - p.y) / pace, x, y]; }
  /** Between both hands, or on the right one when they are apart */
  grip(p) { const r = p.palm(1), l = p.palm(0), d = Math.hypot(r[0] - l[0], r[1] - l[1], r[2] - l[2]), k = clamp((0.66 - d) / 0.26), c = Math.cos(p.a), s = Math.sin(p.a), up = clamp((r[2] - 1.25) / 0.3) * 0.2 - 0.09; return [r[0] + ((l[0] - r[0]) / 2) * k + c * 0.05, r[1] + ((l[1] - r[1]) / 2) * k + s * 0.05, r[2] + ((l[2] - r[2]) / 2) * k + up * (1 - k)]; }
}
