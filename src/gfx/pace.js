// How much of the full resolution the picture is drawn in while the view moves.
import { clamp } from '../util.js';

const LAST = 24, TRY = 90;
/** slow: from how many ms a picture on there are too many pixels, fluid: below how many there may be more, low: the least share of the resolution.
 *  Whoever flies the drone feels every late picture in the hands, and its tape is soft anyway: there all pictures of a 60 Hz screen are wanted, and fewer pixels are given up for it */
export const MAP = { slow: 30, fluid: 20, low: 0.5 }, FLIGHT = { slow: 18.6, fluid: 17.5, low: 0.7 };
/** While the day plays: as in flight, but what was given up is not tried again before the end, as a picture that turns sharper and softer in turns is no film */
export const REEL = { slow: 18.6, fluid: 0, low: 0.6 };
/** Lowers the resolution when pictures come too slowly and raises it again when they come fast. A screen of 60 pictures a second never shows one in less than 16.7 ms, so room for more can only be found by trying: after each failed try it waits twice as long */
export class Pace {
  /** most: the longest wait before another try, in pictures */
  constructor(most = 3000) { this.most = most; this.scale = 1; this.wait = TRY; this.limit = 0; this.from = null; this.aim = MAP; this.fresh(); }
  /** What is wanted from now on, MAP, FLIGHT or REEL */
  want(aim) { if (aim === this.aim) return; this.aim = aim; this.limit = 0; this.from = null; this.tried = false; this.wait = TRY; this.fresh(); }
  fresh() { this.L = []; this.good = 0; }
  /** Milliseconds a picture takes: the mean of the middle half of the last ones, so that a pause for loading, however long, does not count */
  get time() { const L = [...this.L].sort((a, b) => a - b), q = L.length >> 2, M = L.slice(q, L.length - q); return M.reduce((a, v) => a + v, 0) / (M.length || 1); }
  /** One more picture while the view moves, dt after the one before. Returns true when the resolution should change */
  step(dt) {
    const { slow: SLOW, fluid: FLUID, low: LOW } = this.aim;
    this.L.push(dt); if (this.L.length > LAST) this.L.shift(); const t = this.time, s = this.scale; if (this.L.length < (t > 60 ? 10 : LAST)) return false; this.age = (this.age || 0) + 1;
    if (this.from && ++this.from.n > 120) this.from = null; // by now the view is another one
    if (this.from && s < this.from.s * 0.75) { const f = this.from; this.from = null; if (t > f.t * 0.9) { this.limit = f.t * 1.3; return this.set(f.s); } } // fewer pixels did not help: something else sets the pace, such as a battery saver
    if (t > Math.max(SLOW, this.limit) && s > LOW) { if (this.tried && this.age < 400) this.wait = Math.min(this.wait * 2, this.most); this.tried = false; this.from ??= { s, t, n: 0 }; return this.set(s * (t > 60 ? 0.7 : 0.85)); }
    if (t > FLUID) { this.good = 0; return false; } this.from = null; this.limit = 0; if (this.tried && this.age > 400) { this.tried = false; this.wait = Math.max(this.wait / 2, TRY); } if (s >= 1 || ++this.good < this.wait) return false; this.tried = true; this.age = 0; return this.set(s * (this.wait > TRY ? 1.18 : 1.4));
  }
  set(s) { this.scale = clamp(s, Math.min(this.aim.low, this.scale), 1); if (this.scale > 0.97) this.scale = 1; this.fresh(); return true; }
}
