// How much of the full resolution the picture is drawn in while the view moves.
import { clamp } from '../util.js';

const LAST = 24, SLOW = 30, FLUID = 20, LOW = 0.5, TRY = 90;
/** Lowers the resolution when pictures come too slowly and raises it again when they come fast. A screen of 60 pictures a second never shows one in less than 16.7 ms, so room for more can only be found by trying: after each failed try it waits twice as long */
export class Pace {
  /** most: the longest wait before another try, in pictures */
  constructor(most = 3000) { this.most = most; this.scale = 1; this.wait = TRY; this.limit = 0; this.from = null; this.fresh(); }
  fresh() { this.L = []; this.good = 0; }
  /** Milliseconds a picture takes: the mean of the middle half of the last ones, so that a pause for loading, however long, does not count */
  get time() { const L = [...this.L].sort((a, b) => a - b), q = L.length >> 2, M = L.slice(q, L.length - q); return M.reduce((a, v) => a + v, 0) / (M.length || 1); }
  /** One more picture while the view moves, dt after the one before. Returns true when the resolution should change */
  step(dt) {
    this.L.push(dt); if (this.L.length > LAST) this.L.shift(); const t = this.time, s = this.scale; if (this.L.length < (t > SLOW * 2 ? 10 : LAST)) return false; this.age = (this.age || 0) + 1;
    if (this.from && ++this.from.n > 120) this.from = null; // by now the view is another one
    if (this.from && s < this.from.s * 0.75) { const f = this.from; this.from = null; if (t > f.t * 0.9) { this.limit = f.t * 1.3; return this.set(f.s); } } // fewer pixels did not help: something else sets the pace, such as a battery saver
    if (t > Math.max(SLOW, this.limit) && s > LOW) { if (this.tried && this.age < 400) this.wait = Math.min(this.wait * 2, this.most); this.tried = false; this.from ??= { s, t, n: 0 }; return this.set(s * (t > SLOW * 2 ? 0.7 : 0.85)); }
    if (t > FLUID) { this.good = 0; return false; } this.from = null; this.limit = 0; if (this.tried && this.age > 400) { this.tried = false; this.wait = Math.max(this.wait / 2, TRY); } if (s >= 1 || ++this.good < this.wait) return false; this.tried = true; this.age = 0; return this.set(s * (this.wait > TRY ? 1.18 : 1.4));
  }
  set(s) { this.scale = clamp(s, LOW, 1); if (this.scale > 0.97) this.scale = 1; this.fresh(); return true; }
}
