// How the drone flies: thrust along the way one looks, momentum, banking into bends, a cushion of air over ground and roofs, and walls
// that throw it back. Metres, seconds, radians; yaw 0 is north and grows to the right, as on the bicycle.
import { clamp, lerp, smooth } from '../util.js';

/** Metres a second at full stick and with the boost; sideways, up and down as shares of it */
export const SPEED = 15, BOOST = 34, CLIMB = 8.5;
/** Most metres over the ground, how near the edge of the board one gets, and from where on the signal gets weaker */
export const RANGE = { top: 320, thin: 250, edge: 25, fade: 170 };
/** Seconds that a full battery lasts in calm flight, and how much faster hard flying empties it at most */
export const LASTS = 1800, HARD = 0.5;
/** From this charge on the battery is nearly empty */
export const LOW = 0.05;
/** How the camera is fixed: a little down, so that level flight shows the street; how far one can look up and down */
export const REST = -0.12, LOOK = [-1.45, 0.95];
/** Half the size of the drone, the reach of a balcony, height it keeps over ground and roofs */
/** How quickly it answers, each as a rate a second: the view to the mouse, the turn to a key and to its release, the lean that comes before every change of speed, and then the speed
 *  itself when it is asked for, when one lets go, when one brakes, climbs and boosts. A rate of 18 is there after an eighth of a second, 3.3 after two thirds of one. */
const QUICK = { look: 18, turn: 12, ease: 13, lean: 15, go: 3.3, drift: 1.5, brake: 4, lift: 4.6, boost: 5 };
/** What the motors can do, in metres a second squared: sideways at the lean of an easy flight (63 degrees) and of a hard one, upwards, and downwards, where nothing but its weight pulls it */
const FORCE = { easy: 19, hard: 30, up: 18, down: 9.5 };
const BODY = 0.55, LEDGE = 1.5, CUSHION = 0.55;
const G = 9.81, RING = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)]);

/** Which way the nose climbs when one looks up or down: near the resting tilt flight stays level, so that keys alone keep the height */
export const climb = (pitch) => { const p = pitch - REST; return Math.sign(p) * Math.max(Math.abs(p) - 0.09, 0); };

export class Flight {
  /** gz(x, y): the ground; roof(x, y, z): top of what lies below z there, or the ground; solid(x, y, z, ledge): is something in the way? ledge: only what sticks out of a block's wall;
   *  box: [x0, x1, y0, y1], the edges of the board */
  constructor({ gz, roof, solid, box, calm }) {
    Object.assign(this, { gz, roof: roof || gz, solid: solid || (() => false), box: box || [-1e5, 1e5, -1e5, 1e5], calm: !!calm, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: REST, roll: 0, nose: 0, toYaw: 0, toPitch: REST, turn: 0, rollV: 0, noseV: 0, thrust: 1, spin: 0, boost: 0, t: 0, trip: 0, signal: 1, bumps: 0, hit: 0, home: [0, 0], push: 0, charge: 1, down: 0, ax: 0, ay: 0 });
  }
  /** Takes off at a spot; home is what lies below it */
  place(x, y, z, yaw) { const B = this.box, e = RANGE.edge + 5; x = clamp(x, B[0] + e, B[1] - e); y = clamp(y, B[2] + e, B[3] - e); Object.assign(this, { x, y, yaw, toYaw: yaw, z: Math.max(z, this.roof(x, y, 1e4) + 2), charge: 1, down: 0 }); this.home = [x, y]; return this; }
  /** Nothing left in the battery: it goes down */
  get dead() { return this.charge <= 0; }
  /** Metres a second, over all */
  get speed() { return Math.hypot(this.vx, this.vy, this.vz); }
  /** It moves or turns: no time for work that can wait */
  get going() { return this.speed > 0.6 || Math.abs(this.toYaw - this.yaw) + Math.abs(this.toPitch - this.pitch) + Math.abs(this.turn) > 0.004; }
  get kmh() { return this.speed * 3.6; }
  /** Metres over the ground */
  get height() { return this.z - this.gz(this.x, this.y); }
  /** The way back: metres, and the angle from straight ahead */
  get back() { const dx = this.home[0] - this.x, dy = this.home[1] - this.y; return [Math.hypot(dx, dy), Math.atan2(dx, dy) - this.yaw]; }
  /** The mouse or a finger turns the head, and the drone follows it */
  steer(yaw, pitch) { this.toYaw += yaw; this.toPitch = clamp(this.toPitch + pitch, ...LOOK); }
  /** A turn of the wheel lifts or lowers it */
  lift(v) { this.push = clamp(this.push + v, -9, 9); }
  /** go: -1 back to 1 ahead; side: -1 left to 1 right; turn: the same for the nose; up: -1 down to 1 up */
  step(dt, { go = 0, side = 0, turn = 0, up = 0, boost = false } = {}) {
    this.t += dt; this.charge = Math.max(0, this.charge - (dt / LASTS) * (1 + HARD * clamp((this.thrust - 1.2) / 0.6))); if (this.dead && this.height < 0.9 + (this.roof(this.x, this.y, this.z) - this.gz(this.x, this.y)) && Math.abs(this.vz) < 1) this.down += dt; const i = { go: clamp(go, -1, 1), side: clamp(side, -1, 1), turn: clamp(turn, -1, 1), up: clamp(up, -1, 1), boost }; for (let n = clamp(Math.ceil(Math.max(dt / 0.02, (this.speed * dt) / 0.4)), 1, 12), k = 0; k < n; k++) this.move(dt / n, i); return this;
  }
  /** Without power: it tumbles down, slower than a stone because the propellers still turn in the wind */
  sink(dt) {
    const { t } = this, on = this.down > 0, k = on ? 6 : 0.7; this.boost = this.push = this.turn = 0; this.vx *= Math.max(0, 1 - dt * k); this.vy *= Math.max(0, 1 - dt * k); this.vz += on ? (-1.2 - this.vz) * Math.min(dt * 9, 1) : (-12 - this.vz) * dt * 0.95; this.toPitch += ((on ? -0.05 : -0.35) - this.toPitch) * dt * 2; this.pitch += (this.toPitch - this.pitch) * dt * 4; if (!on && !this.calm) this.toYaw += dt * 0.7; this.yaw += (this.toYaw - this.yaw) * dt * 4; this.roll += ((on ? 0.16 : 0.34 * Math.sin(t * 2.6)) - this.roll) * dt * 4; this.nose *= 1 - dt * 3; this.rollV = this.noseV = 0; this.thrust *= Math.max(0, 1 - dt * 5); this.spin *= Math.max(0, 1 - dt * 5); this.fly(dt);
  }
  move(dt, { go, side, turn, up, boost }) {
    if (this.dead) return this.sink(dt);
    this.boost += ((boost && (go || side || up) ? 1 : 0) - this.boost) * Math.min(dt * QUICK.boost, 1); this.push *= Math.max(0, 1 - dt * 2.6);
    // the nose: keys turn it at a rate, the mouse sets where it points; it follows at once, with the little give that the weight of the drone has
    this.turn += (turn - this.turn) * Math.min(dt * (turn ? QUICK.turn : QUICK.ease), 1); this.toYaw += this.turn * lerp(1.75, 1.3, smooth(4, 26, this.speed)) * dt; const was = this.yaw, k = 1 - Math.exp(-dt * QUICK.look); this.yaw += (this.toYaw - this.yaw) * k; this.pitch += (this.toPitch - this.pitch) * k; const rate = (this.yaw - was) / dt;
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), a = climb(this.pitch), S = lerp(SPEED, BOOST, this.boost), f = go * S * (go < 0 ? 0.5 : 1), q = side * S * 0.62, idle = !go && !side && !up; let tx = s * Math.cos(a) * f + c * q, ty = c * Math.cos(a) * f - s * q, tz = Math.sin(a) * f + up * CLIMB * (1 + 0.8 * this.boost) + this.push;
    // the edge of the signal: ahead of it the drone is turned back, softly at first
    const B = this.box, h = this.height, over = smooth(RANGE.top - 45, RANGE.top, h); if (tz > 0) tz *= 1 - over; if (h > RANGE.top) tz = Math.min(tz, (RANGE.top - h) * 1.5); const e = [this.x - B[0], B[1] - this.x, this.y - B[2], B[3] - this.y].map((d) => smooth(RANGE.edge, RANGE.edge + 45, d)); if (tx < 0) tx *= e[0]; else tx *= e[1]; if (ty < 0) ty *= e[2]; else ty *= e[3];
    this.signal = Math.min(1, 1 - smooth(RANGE.thin, RANGE.top, h) * 0.75, ...[this.x - B[0], B[1] - this.x, this.y - B[2], B[3] - this.y].map((d) => 0.2 + 0.8 * smooth(RANGE.edge, RANGE.fade, d)));
    // thrust: to change its speed it has to lean over first, so the push builds up within a seventh of a second; it has an end, and without it the drone drifts on
    const grip = idle ? QUICK.drift : go < 0 && this.vx * s + this.vy * c > 1 ? QUICK.brake : QUICK.go, most = lerp(FORCE.easy, FORCE.hard, this.boost), tilt = 1 - Math.exp(-dt * QUICK.lean); let ax = (tx - this.vx) * grip, ay = (ty - this.vy) * grip, az = (tz - this.vz) * QUICK.lift; const l = Math.hypot(ax, ay); if (l > most) { ax *= most / l; ay *= most / l; } ax = this.ax += (ax - this.ax) * tilt; ay = this.ay += (ay - this.ay) * tilt; az = clamp(az, -FORCE.down, FORCE.up); this.vx += ax * dt; this.vy += ay * dt; this.vz += az * dt;
    // it leans the way it pushes, and swings a little past it
    const across = ax * c - ay * s, along = ax * s + ay * c, R = clamp(Math.atan(across / G) * 0.6 + rate * 0.13, -0.85, 0.85), N = clamp(-Math.atan(along / G) * 0.3, -0.24, 0.2), spring = (v, p, to, w, z) => v + ((to - p) * w * w - 2 * z * w * v) * dt; this.rollV = spring(this.rollV, this.roll, R, 11, 0.78); this.roll += this.rollV * dt; this.noseV = spring(this.noseV, this.nose, N, 9.5, 0.78); this.nose += this.noseV * dt;
    const T = Math.hypot(ax * 0.85, ay * 0.85, Math.max(az + G, 1.5)) / G + 0.012 * this.speed; this.thrust += (T - this.thrust) * Math.min(dt * 9, 1); this.spin += (rate - this.spin) * Math.min(dt * 8, 1);
    this.fly(dt);
  }
  /** One small step, and what is in the way of it */
  fly(dt) {
    const ox = this.x, oy = this.y, oz = this.z; this.trip += this.speed * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt; const n = this.touch(this.x, this.y, this.z);
    if (n) {
      const [nx, ny, nz] = n, v = this.vx * nx + this.vy * ny + this.vz * nz; if (v < 0) { this.knock(-v); const b = 1.32 * v; this.vx -= b * nx; this.vy -= b * ny; this.vz -= b * nz; } const keep = Math.max(0, 1 - dt * 1.6); this.vx *= keep; this.vy *= keep; // it scrapes along
      this.x = ox + (this.vx + nx * 0.7) * dt; this.y = oy + (this.vy + ny * 0.7) * dt; this.z = oz + (this.vz + nz * 0.7) * dt; if (this.touch(this.x, this.y, this.z)) { this.x = ox; this.y = oy; this.z = oz; if (this.touch(ox, oy, oz)) this.z += dt * 4; } // walled in, as when a block rises around it: up and out
    }
    const B = this.box, e = RANGE.edge; this.x = clamp(this.x, B[0] + e, B[1] - e); this.y = clamp(this.y, B[2] + e, B[3] - e); const g = this.roof(this.x, this.y, this.z + 0.6) + CUSHION; if (this.z < g + 0.5 && !this.dead) this.vz += (1 - Math.max(this.z - g, 0) / 0.5) * 9 * dt; if (this.z < g) { if (this.vz < 0) { this.knock(-this.vz * 0.8); this.vz *= this.dead && this.vz > -1.5 ? 0 : -0.25; } this.z = g; }
  }
  knock(v) { if (v > 2.2 && this.t - (this.last ?? -9) > 0.22) { this.last = this.t; this.bumps++; this.hit = v; } }
  /** Which way something pushes back, or null in the open */
  touch(x, y, z) { let nx = 0, ny = 0, n = 0; for (const [a, b] of RING) if (this.solid(x + a * BODY, y + b * BODY, z) || this.solid(x + a * LEDGE, y + b * LEDGE, z, true)) { nx -= a; ny -= b; n++; } const top = this.solid(x, y, z + 0.4), l = Math.hypot(nx, ny); if (!n && !top) return null; if (l < 0.3) return [0, 0, n ? 1 : -1]; return [nx / l, ny / l, 0]; }

  /** Where the camera is and how it looks. The motors shake it by less than a millimetre, the wind by a hand's breadth */
  sight(wind = 0) { const t = this.t, w = this.calm ? 0 : (0.02 + 0.012 * Math.min(wind, 10)) * (1 - 0.6 * smooth(4, 20, this.speed)), b = this.calm ? 0 : 1; return { eye: [this.x + Math.sin(t * 1.13) * w, this.y + Math.sin(t * 0.87 + 2) * w, this.z + Math.sin(t * 1.61 + 1) * w * 0.8], yaw: this.yaw + b * Math.sin(t * 0.71) * 0.0025, pitch: this.pitch + this.nose * (this.calm ? 0.3 : 1), roll: this.roll * (this.calm ? 0.35 : 1) + b * Math.sin(t * 1.37 + 0.5) * 0.006 }; }
}
