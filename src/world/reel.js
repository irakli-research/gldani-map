// The day as a time-lapse. While it plays every picture gets its own moment: the sun, the shadows, the clouds, the weather and the lamps move on by the same small
// step from one picture to the next, as on a film of which no picture is missing. What is slow or comes by the hour (the light of the sky, the forecast) is known a little
// ahead and approached evenly. Nothing here is done while the clock stands still.
import { clamp, lerp, smooth } from '../util.js';
import { U } from '../gfx/common.js';
import { moonAt, sunAt } from '../sky.js';

/** How much faster the day runs than the clock: a whole day in just under a minute */
export const SPEED = 1500;
const KEY = 3e5, WIDE = 6, TURN = { windAng: Math.PI * 2, windDir: 360 };
/** From one angle to another by the shorter way, `full` being the whole circle */
export const turn = (a, b, t, full) => { const d = (((b - a) % full) + full * 1.5) % full - full / 2; return a + d * t; };
/** Between two states of the weather; what is no number stays as the nearer one has it. o: the object that takes the result */
export function between(a, b, t, o) { const near = t < 0.5 ? a : b; for (const k in near) { const p = a[k], q = b[k]; o[k] = typeof p === 'number' && typeof q === 'number' && k !== 'code' ? (TURN[k] ? turn(p, q, t, TURN[k]) : lerp(p, q, t)) : near[k]; } return o; }

/** The weather while the day plays. The forecast knows rain, dust and the kind of weather by the hour; at this speed an hour is two seconds, and every new one would be a jump. So each moment is the mean of the hour around it, the nearer the more, worked out every five minutes of the map's time */
export class Air {
  /** at(ms): the weather of a moment as the still map shows it */
  constructor(at) { this.at = at; this.k = new Map(); this.raw = new Map(); this.o = {}; }
  clear() { this.k.clear(); this.raw.clear(); for (const k in this.o) delete this.o[k]; }
  /** Out of a store that keeps the last few */
  kept(M, i, most, make) { let v = M.get(i); if (v === undefined) { if (M.size >= most) M.delete(M.keys().next().value); M.set(i, (v = make(i))); } return v; }
  key(i) { return this.kept(this.k, i, 8, () => this.mean(i)); }
  mean(i) {
    const at = (j) => this.kept(this.raw, j, 40, () => this.at(j * KEY)), mid = at(i), o = { ...mid }, L = []; for (let j = -WIDE; j <= WIDE; j++) L.push([at(i + j), WIDE + 1 - Math.abs(j)]);
    const mean = (f) => { let s = 0, n = 0; for (const [x, w] of L) { const v = f(x); if (typeof v === 'number') { s += v * w; n += w; } } return n ? s / n : undefined; };
    for (const k in mid) if (typeof mid[k] === 'number' && k !== 'code' && !TURN[k]) o[k] = mean((x) => x[k]);
    for (const k in TURN) if (k in mid) { const q = (Math.PI * 2) / TURN[k], x = mean((w) => (k in w ? Math.cos(w[k] * q) * (w.wind || 0.01) : null)), y = mean((w) => (k in w ? Math.sin(w[k] * q) * (w.wind || 0.01) : null)); o[k] = Math.atan2(y, x) / q; }
    o.soak = mean((x) => (x.rain > 0.05 ? 1 : x.wet || 0)); /* how wet the ground is: a street does not turn wet in one go */ return o;
  }
  /** The weather at a moment. The same object every time, unless another one is handed over */
  now(ms, o = this.o) { const i = Math.floor(ms / KEY); return between(this.key(i), this.key(i + 1), ms / KEY - i, o); }
}

export class Reel {
  constructor(app) { this.app = app; this.on = false; this.air = new Air((ms) => app.sky(ms)); this.later = {}; this.scale = 1; this.ahead = (ms) => { const d = new Date(ms); return [{ sun: sunAt(d), moon: moonAt(d), ms }, this.air.now(ms, this.later)]; }; }
  start(t) { const { app } = this, { s, e } = app; this.on = true; this.n = 0; this.mean = 16.7; this.all = this.said = 0; if (app.w.props) app.w.props.halts.live = false; this.air.clear(); this.from = { ...(app.now || this.air.now(s.time)), soak: U.uWet.value }; e.roll({ ahead: this.ahead, dt: 16.7, haste: 1 }); this.was = e.pace.scale; e.pace.scale = Math.min(this.was, this.scale); }
  /** One picture on. dt: ms since the one before. The step is the mean of the last half second, so a picture that comes late does not make the sun leap */
  step(t, dt) {
    const { app } = this, { s, e, w } = app; if (!this.on) this.start(t); this.n++; this.mean += (clamp(dt, 1, 100) - this.mean) / Math.min(this.n, 30); e.film.dt = clamp(dt, 1, 100); e.film.haste = clamp(w.view.dist / 150, 1, 4); s.time += this.mean * SPEED;
    const all = t - this.all > 90; if (all) this.all = t; /* what goes by the hour (shops, lamps of a stop, how many walk about) is asked ten times a second */ app.now = this.air.now(s.time); if (this.n < 45) between(this.from, app.now, smooth(0, 45, this.n), app.now); /* from the weather of the still map, which goes by the hour, into that of the day that plays */ w.setTime(new Date(s.time), app.now, all); app.fall?.set(app.now); app.dusk(); if (all) app.syncFleet(); app.need = true;
    app.ui.bar.draw(); const five = Math.floor(s.time / KEY); if (five !== this.said) { this.said = five; app.ui.time(); }
  }
  /** The day stops: the picture stays as it is, and what was still under way settles */
  stop() { const { e, ui } = this.app; this.on = false; e.roll(null); this.scale = e.pace.scale; e.pace.scale = this.was; e.dirty = true; ui.time(); }
}
