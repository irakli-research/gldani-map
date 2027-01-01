// Zooming as people know it from other maps, for both maps (src/ui/camera.js, src/lite/rig.js). The spot under the fingers or the pointer stays under them to the pixel, whether it is the
// ground or a roof; a pinch let go in motion runs on for a moment; fingers that only pinch do not turn the map; a double tap doubles the size about the spot, a tap with two fingers
// halves it, and a second tap that is held and drawn down or up zooms with one finger.
import { clamp } from '../util.js';
import { gesture } from './lens.js';

const D = Math.PI / 180, wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** When the finger did it. A busy phone may hear of it late, and a speed must not suffer from that */
export const when = (e) => e.timeStamp || performance.now();
/** Two taps belong together: milliseconds and pixels between them */
const PAIR = 280, APART = 32;
/** Pixels along the arc of the fingers before the map turns: at once meant, and while it already zooms */
const ARC = { first: 12, later: 25 };
/** A pinch runs on: the speed falls to 1/e in `zoom` or `turn` seconds; the fastest and the slowest that counts, in doublings and in degrees a second */
const RUN = { zoom: 0.11, turn: 0.15, most: 6, least: 0.5, spin: 40 };

/** Looks at the same picture with the point it turns about put back on the ground: nothing moves on the screen */
function settle(r) {
  const v = r.view, a = v.az * D, c = Math.cos(v.el * D), n = Math.sin(v.el * D); if (n < 0.12) return;
  for (let i = 0; i < 4; i++) { const z = v.z - r.floor(v.x, v.y); if (Math.abs(z) < 0.02) break; const s = clamp(z / n, -v.dist / 2, v.dist / 2), x = v.x - Math.sin(a) * c * s, y = v.y - Math.cos(a) * c * s, d = v.dist + s / r.deep, E = r.edge; if (d < r.limit.near || d > r.limit.far || (E && (x < E[0] || x > E[1] || y < E[2] || y > E[3]))) break; r.set({ x, y, z: v.z - n * s, dist: d }); }
}
/** Brings the spot h back under the point px, py of the screen */
function pin(r, h, px, py) { const v = r.view, n = r.plane(px, py, h.z), x = h.x - n[0], y = h.y - n[1]; if (n[2] && Math.hypot(x, y) < v.dist * 2) { r.set({ x: v.x + x, y: v.y + y, z: v.z }); r.w.place(); } }

/** One step: everything k times as far, turned by da, with the spot h at px, py. Without a spot it is about the middle of the picture */
export function zoomAt(r, k, da, h, px, py) {
  const v = r.view, L = r.limit, free = h && !h.far && !r.follow; let q = clamp(v.dist * k, L.near, L.far) / v.dist; if (free && q < 1) { const e = r.w.eye, far = Math.hypot(e[0] - h.x, e[1] - h.y, e[2] - h.z); q = Math.max(q, Math.min(1, (L.near * r.deep) / far)); }
  const to = { dist: v.dist * q, az: v.az + da, el: q > 1 && !r.follow ? Math.max(v.el, r.rise(v.el, q, v.dist * q)) : v.el }; if (!free) { r.set(to); r.w.place(); return; }
  r.set({ ...to, x: h.x + (v.x - h.x) * q, y: h.y + (v.y - h.y) * q, z: h.z + (v.z - h.z) * q }); r.w.place(); settle(r); r.w.place(); pin(r, h, px, py);
}

/** A step of its own, as of a double tap or a button: eased, and added to one that still runs. k: times as far */
export function zoomBy(r, k, px = null, py = null, ms = 300) { const left = r.step2 ? r.step2.l * (1 - r.step2.q) : 0; r.stop(); const h = px == null ? null : r.grab(px, py), l = Math.log(k) + left; if (calm()) return zoomAt(r, Math.exp(l), 0, h, px, py); r.step2 = { h, px, py, l, q: 0, t0: performance.now(), ms }; }

/** Two fingers, from the moment the second one touches */
export class Hands {
  constructor(r, g, now = performance.now()) { Object.assign(this, { r, g0: g, g, t0: now, min: g.d, mode: null, turns: false, zooms: false, z: 0, a: 0, log: [[now, 0, 0]], h: r.grab(g.x, g.y) }); }
  move(g, a, b, now = performance.now()) {
    const { r, g: o, h } = this; this.g = g; this.mode ??= gesture(a, b); if (this.mode === 'tilt') return r.turn(0, (g.y - o.y) * 0.26); if (!this.mode) return; const k = Math.max(g.d, 1) / Math.max(o.d, 1), deg = (q) => wrap(((g.a - q.a) * 180) / Math.PI); this.min = Math.max(Math.min(this.min, g.d), 1); this.zooms ||= Math.abs(Math.log2(Math.max(g.d, 1) / Math.max(this.g0.d, 1))) > 0.1; this.turns ||= Math.abs(deg(this.g0)) > (ARC[this.zooms ? 'later' : 'first'] / (Math.PI * this.min)) * 360;
    const da = this.turns ? deg(o) : 0; if (!h || h.far || r.follow) { if (!r.follow) r.pan(g.x - o.x, g.y - o.y); } zoomAt(r, 1 / k, -da /* the map turns with the fingers */, h, g.x, g.y); this.z += Math.log2(k); this.a += da; this.log.push([now, this.z, this.a]); while (this.log.length > 2 && now - this.log[1][0] > 70) this.log.shift();
  }
  /** One finger leaves: how the movement runs on, or null */
  end(now = performance.now()) { const [t, z, a] = this.log[0], s = (now - t) / 1000, { most, least, spin } = RUN; if (this.mode !== 'pinch' || calm() || s < 0.012 || now - this.log.at(-1)[0] > 90) return null; const vz = clamp((this.z - z) / s, -most, most), va = clamp((this.a - a) / s, -400, 400), o = { h: this.h, px: this.g.x, py: this.g.y, z: Math.abs(vz) > least ? vz : 0, a: this.turns && Math.abs(va) > spin ? va : 0 }; return o.z || o.a ? o : null; }
  /** Both fingers only tapped */
  tap(now = performance.now()) { return !this.mode && now - this.t0 < 300; }
}

/** What goes on by itself: a step, or a pinch that runs on. dt in seconds */
export function glide(r, t, dt) {
  const s = r.step2, c = r.coast; if (s) { const k = clamp((t - s.t0) / s.ms), q = 1 - (1 - k) ** 3; zoomAt(r, Math.exp(s.l * (q - s.q)), 0, s.h, s.px, s.py); s.q = q; if (k >= 1) r.step2 = null; }
  if (c) { const a = Math.exp(-dt / RUN.zoom), b = Math.exp(-dt / RUN.turn); zoomAt(r, 2 ** (-c.z * RUN.zoom * (1 - a)), -c.a * RUN.turn * (1 - b), c.h, c.px, c.py); c.z *= a; c.a *= b; if (Math.abs(c.z) < 0.03 && Math.abs(c.a) < 2) r.coast = null; }
}

// ---- taps
/** A finger touches soon after a tap at the same spot: it may be drawn to zoom */
export function second(r, x, y, now = performance.now()) { const l = r.last; r.slide = l?.touch && now - l.t < PAIR && Math.hypot(l.x - x, l.y - y) < APART ? { x, y, y0: y, h: null, on: false } : null; if (r.slide) clearTimeout(r.wait); }
/** Draws on: down is nearer, up is farther, as in other maps. True while it does */
export function drawn(r, y) { const s = r.slide; if (!s) return false; if (!s.on && Math.abs(y - s.y0) < 7) return true; if (!s.on) { s.on = true; s.y = y; s.px = s.x; s.py = s.y0; s.h = r.grab(s.px, s.py); return true; } zoomAt(r, 2 ** (-(y - s.y) / 110), 0, s.h, s.px, s.py); s.y = y; return true; }
/** A clean tap. A finger's waits a moment in case a second one follows, so that a double tap chooses nothing */
export function tapped(r, q, now = performance.now()) {
  const l = r.last, two = r.slide || (l && q.t - l.t < PAIR && Math.hypot(l.x - q.x0, l.y - q.y0) < APART); r.slide = null; if (two) { r.last = null; clearTimeout(r.wait); return zoomBy(r, 0.5, q.x0, q.y0); } r.last = { t: now, x: q.x0, y: q.y0, touch: q.touch }; const at = [q.x0, q.y0]; if (q.touch) r.wait = setTimeout(() => r.cb.tap?.(at), PAIR); else r.cb.tap?.(at);
}
