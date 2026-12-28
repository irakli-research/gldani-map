// The wind at a flag, from the weather of the hour the map shows: mean speed, strongest gust and direction, as the forecast gives them for 10 m above the ground.
// Between the two the speed follows the gusts of world/breeze.js, the same that shake the trees and carry the leaves, so a gust reaches a flag when it reaches the trees beside it.
import { gust, veer } from '../world/breeze.js';
import { clamp } from '../util.js';

/** Mean of gust() over its loop */
export const MEAN = 0.394;
/** Share of the wind at 10 m that blows at 7.5 m, among houses (logarithmic profile, roughness 1 m) */
const LOW = 0.875;
/** Density of the air, kg/m3 */
export const AIR_KG = 1.2;

export class Wind {
  constructor() { this.v = 2; this.top = 3.6; this.x = 1; this.y = 0; this.soak = 0; this.to = { v: 2, top: 3.6, x: 1, y: 0, soak: 0 }; this.fresh = true; }
  /** wx: the weather as the app gives it; windAng: where the wind blows to, on the board */
  set(wx) {
    const o = this.to, v = Math.max(wx?.wind ?? 2, 0), a = wx?.windAng ?? 0.7; o.v = v * LOW; o.top = Math.max(wx?.gust ?? v * 1.8, v * 1.35, v + 0.4) * LOW; o.x = Math.cos(a); o.y = Math.sin(a);
    o.soak = (wx?.rain || 0) > 0.05 ? clamp(0.45 + wx.rain * 0.25) : clamp(wx?.wet || 0) * 0.5;
    if (this.fresh) { Object.assign(this, o); this.fresh = false; }
  }
  /** Follows the weather slowly: when the hour is changed, the wind turns and rises, it does not jump */
  follow(dt) { const k = 1 - Math.exp(-dt / 2.5), q = 1 - Math.exp(-dt / 8), o = this.to; this.v += (o.v - this.v) * k; this.top += (o.top - this.top) * k; this.x += (o.x - this.x) * k; this.y += (o.y - this.y) * k; const l = Math.hypot(this.x, this.y); if (l > 0.05) { this.x /= l; this.y /= l; } else { this.x = o.x; this.y = o.y; } this.soak += (o.soak - this.soak) * q; }
  /** Speed at a moment. Its mean over time is the mean of the hour, its peaks are the gusts of the hour */
  speed(t) { const low = Math.max((this.v - this.top * MEAN) / (1 - MEAN), this.v * 0.25); return low + (this.top - low) * gust(t); }
  /** How far the wind swings to the side at a moment, radians: a weak wind wanders more than a strong one */
  swing(t) { return veer(t) * (0.22 + 0.5 / (1 + this.v)); }
}
/** The time of the gusts at a spot: a front crosses the district at 6 m/s (airTime() in breeze.js) */
export const airTime = (t, x, y) => t + 800 - (x * 0.83 - y * 0.56) / 6;
