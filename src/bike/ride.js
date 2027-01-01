// How the bicycle rolls: pedalling, coasting, braking, hills, steering and leaning into bends. Metres, seconds, radians; yaw 0 is north and grows to the right.
import { SPEEDS } from './speeds.js';
import { clamp, lerp, smooth } from '../util.js';
import { FRONT, REAR } from './form.js';

/** What one reaches in each gear on the flat, km/h, and how much more in a sprint */
export { SPEEDS };
export const SPRINT = 1.35, TOP = 60 / 3.6;
const G = 9.81, BASE = FRONT[1] - REAR[1], LEAN = 0.42, NOSE = 0.95, TAU = Math.PI * 2, turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Ride {
  /** gz(x, y): height of the ground; blocked(x, y): is something in the way there? */
  constructor({ gz, blocked, calm }) { Object.assign(this, { gz, blocked, calm: !!calm, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, lean: 0, steer: 0, v: 0, crank: 0.35, push: 0, brake: 0, way: 0, trip: 0, gear: 3, ring: 0, shift: 0, sprint: false, low: 0, turn: 0, aim: null, halt: false, bumps: 0 }); }
  place(x, y, yaw) {
    this.x = x; this.y = y; this.yaw = yaw; this.v = 0; if (!this.free(x, y, yaw)) for (let i = 1; i < 24; i++) { const a = yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.26; if (this.free(x, y, a)) { this.yaw = a; break; } } this.level(1); return this;
  }
  /** Is there room for the front wheel? What the wheel is already inside of does not hold it back */
  free(x, y, yaw) { const s = Math.sin(yaw), c = Math.cos(yaw); return !this.blocked(x + s * NOSE, y + c * NOSE) && !this.blocked(x + s * 0.2, y + c * 0.2); }
  gears(n) { const g = clamp(Math.round(n), 1, SPEEDS.length); if (g !== this.gear) { this.gear = g; this.shift = 1; } return g; }
  bell() { this.ring = 1; this.rings = (this.rings || 0) + 1; }
  get kmh() { return Math.abs(this.v) * 3.6; }
  /** go: -1 brake to 1 pedal; steer: -1 left to 1 right */
  step(dt, { go = 0, steer = 0, sprint = false } = {}) { this.ring = Math.max(0, this.ring - dt * 4); this.shift = Math.max(0, this.shift - dt * 5); this.low += ((this.sprint ? 1 : 0) - this.low) * Math.min(dt * 2.2, 1); for (let n = Math.max(1, Math.ceil(dt / 0.02)), i = 0; i < n; i++) this.move(dt / n, clamp(go, -1, 1), clamp(steer, -1, 1), sprint); return this; }
  /** Rides to a spot by itself */
  guide(dt) {
    const a = this.aim, dx = a.x - this.x, dy = a.y - this.y, L = Math.hypot(dx, dy), off = turnTo(Math.atan2(dx, dy) - this.yaw); a.left = Math.min(a.left ?? 1e9, L); a.wait = L < a.left + 0.02 && this.v > 0.3 ? 0 : (a.wait || 0) + dt; if (L < 1.6 || a.wait > 4) { this.aim = null; this.halt = true; return { go: -1, steer: 0 }; }
    const most = Math.min(Math.sqrt(2 * 1.7 * Math.max(L - 1.2, 0.1)), Math.abs(off) > 0.5 ? Math.max(1.4, L * 0.35) : 99); return { go: this.v > most + 0.5 ? -clamp((this.v - most) * 0.4) : this.v > most ? 0 : 1, steer: clamp(off * 2.4, -1, 1) };
  }
  move(dt, go, steer, sprint) {
    if (go || steer) { this.aim = null; this.halt = false; } else if (this.aim) ({ go, steer } = this.guide(dt)); else if (this.halt) { if (this.v > 0.2) go = -0.6; else this.halt = false; } const hill = Math.sin(this.pitch), top = Math.min((SPEEDS[this.gear - 1] / 3.6) * (sprint ? SPRINT : 1) * (go > 0 ? go : 1) * (1 - clamp(hill * 3.2, -0.3, 0.62)), TOP), { v } = this; this.sprint = sprint && go > 0;
    let a = 0; if (go > 0 && v < top) a = Math.min((top - v) * 1.1 + 0.25, (sprint ? 3 : 2.1) / (1 + this.gear * 0.1)); else if (v > 0) a = -0.13 - 0.0042 * v * v - (go > 0 ? 0.35 : 0); if (v > 0.2) a -= G * hill * 0.42;
    this.brake += ((go < 0 && v > 0.15 ? -go : 0) - this.brake) * Math.min(dt * 12, 1); if (go < 0) a = v > 0.15 ? Math.min(a, 5.4 * go) : (-0.9 - v) * 4; // at a standstill one steps back
    let n = v + a * dt; if (v > 0 && n < 0 && go <= 0) n = 0; if (!go && Math.abs(n) < 0.3) n *= Math.max(0, 1 - dt * 6); this.v = clamp(n, -0.9, TOP);
    // steering: the faster, the less the bar turns; the bicycle leans as far as the bend asks for
    this.turn += (steer - this.turn) * Math.min(dt * (steer ? 4.2 : 6.5), 1); const s = this.v, most = Math.min(0.66, Math.atan((BASE * G * Math.tan(LEAN)) / (s * s + 0.4))), wob = this.calm || s < 0.4 ? 0 : Math.sin(this.way * 1.7) * Math.sin(this.way * 0.63) * 0.035 * (1 - smooth(1.5, 5, s)), bar = this.turn * most, rate = (s / BASE) * Math.tan(bar + wob * 0.3) + (s >= 0 ? this.turn * 1.25 * (1 - smooth(0.2, 1.3, s)) : 0); this.steer = bar + wob + this.turn * 0.05 * smooth(2, 7, s);
    const yaw = this.yaw + rate * dt, back = -REAR[1], sx = Math.sin(this.yaw), cx = Math.cos(this.yaw), rx = this.x - sx * back + sx * s * dt, ry = this.y - cx * back + cx * s * dt, x = rx + Math.sin(yaw) * back, y = ry + Math.cos(yaw) * back; // the back wheel only ever rolls along itself
    if (this.free(x, y, yaw) || (!this.free(this.x, this.y, this.yaw) && s <= 0 && !this.blocked(x, y))) { this.x = x; this.y = y; this.yaw = yaw; } else this.slip(dt, x, y);
    this.lean += (Math.atan((this.v * rate) / G) - this.lean) * Math.min(dt * 7, 1); const roll = this.v * dt; this.way += roll; this.trip += Math.abs(roll); this.push += ((go > 0 && this.v < top * 1.04 ? 0.35 + 0.65 * clamp(a / 1.2 + hill * 6 + 0.25) : 0) - this.push) * Math.min(dt * 5, 1);
    if (this.push > 0.12 && this.v > 0) this.crank += (TAU * roll) / (SPEEDS[this.gear - 1] / 3.6 / 1.2); else { const to = Math.round((this.crank - 0.12) / Math.PI) * Math.PI + 0.12; this.crank += (to - this.crank) * Math.min(dt * 2.6, 1); } this.level(Math.min(dt * 11, 1));
  }
  /** Something is in the way: along it if that is possible, or a stop */
  slip(dt, x, y) {
    for (const d of [0.1, -0.1, 0.22, -0.22, 0.4, -0.4, 0.65, -0.65, 0.95, -0.95]) { const a = this.yaw + d; if (!this.free(this.x, this.y, a) || this.blocked(x + Math.sin(a) * NOSE, y + Math.cos(a) * NOSE)) continue; this.yaw += clamp(d, -dt * 3.2, dt * 3.2); this.v *= Math.max(0, 1 - dt * (0.8 + Math.abs(d) * 5)); if (this.free(this.x, this.y, this.yaw)) { const s = this.v * dt, u = this.x + Math.sin(this.yaw) * s, w = this.y + Math.cos(this.yaw) * s; if (this.free(u, w, this.yaw)) { this.x = u; this.y = w; } } return; }
    if (this.v > 1.2) { this.bumps++; this.hit = this.v; } this.v = 0; this.yaw += this.turn * dt * 1.2 * (this.free(this.x, this.y, this.yaw + this.turn * dt * 1.2) || !this.free(this.x, this.y, this.yaw) ? 1 : 0);
  }
  /** Both wheels on the ground */
  level(k) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = this.gz(this.x + s * REAR[1], this.y + c * REAR[1]), b = this.gz(this.x + s * FRONT[1], this.y + c * FRONT[1]), z = lerp(a, b, -REAR[1] / BASE), p = Math.atan2(b - a, BASE); this.pitch = k >= 1 ? p : this.pitch + (p - this.pitch) * k; this.z = k >= 1 || Math.abs(z - this.z) > 0.6 ? z : this.z + (z - this.z) * Math.min(k * 2.5, 1); }
  /** From the axes of the bicycle to the map; lean counts in full for whatever sits on it */
  out([x, y, z], lean = this.lean) { const cl = Math.cos(lean), sl = Math.sin(lean), X = x * cl + z * sl, Z = -x * sl + z * cl, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), Y = y * cp - Z * sp, H = y * sp + Z * cp, s = Math.sin(this.yaw), c = Math.cos(this.yaw); return [this.x + X * c + Y * s, this.y - X * s + Y * c, this.z + H]; }
}

/** Where the eyes are, and how they look. Straight ahead they sit a little back, so that both hands are in the picture (tall: 1 on an upright screen, which is narrow); looking down or aside they are where a head is */
export const VIEW = { pitch: -16, fov: 74, ahead: [0, -0.08, 1.6], tall: [0, -0.27, 1.67], head: [0, 0.1, 1.73], low: -62, high: 55, side: 155 };
export function sight(r, look, tall = 0) {
  const k = Math.max(smooth(20, 55, Math.abs(look.yaw)), smooth(-24, -46, look.pitch)), i = Math.min(Math.abs(r.v) / 7, 1), shake = r.calm ? 0 : (Math.sin(r.way * 9.1) * 0.5 + Math.sin(r.way * 23.7 + 1) * 0.35 + Math.sin(r.way * 3.3) * 0.6) * 0.0022 * i, nod = r.calm ? 0 : Math.sin(r.crank * 2) * 0.006 * r.push * (r.sprint ? 2 : 1), sway = r.calm ? 0 : Math.cos(r.crank) * 0.008 * r.push * (r.sprint ? 2.2 : 1);
  tall *= 1 - smooth(2, 13, Math.abs(look.yaw)); // from behind the shoulders one would look into the shirt
  const e = VIEW.ahead.map((v, j) => lerp(lerp(v, VIEW.tall[j], tall), VIEW.head[j], k)); e[0] += sway; e[1] += 0.09 * r.low + 0.12 * Math.min(Math.abs(r.steer), 0.7); e[2] += nod + shake - 0.03 * r.low; // the head goes where the shoulders go
  const yaw = r.yaw + (look.yaw * Math.PI) / 180 + r.lean * 0.16, pitch = (look.pitch * Math.PI) / 180 + r.pitch * 0.6; return { eye: r.out(e, r.lean * 0.85), yaw, pitch, roll: r.lean * (r.calm ? 0.25 : 0.52) * Math.cos((look.yaw * Math.PI) / 180), near: lerp(0.14, 0.05, Math.min(k * 3, 1)), k, deep: lerp(1, smooth(0.6, 1, k), Math.min(tall * 1.6, 1)) };
}
