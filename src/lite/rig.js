// The camera of the light map: one finger or the mouse drags the ground, two fingers or the wheel zoom towards the spot under them, two fingers also turn and, moved up or down
// together, tilt. It moves as the camera of the full map does (src/ui/camera.js), without the ways to walk, ride and fly.
import { clamp, lerp, smooth } from '../util.js';
import { gesture } from '../ui/lens.js';
import { WIDE } from './scene.js';

export const LIMIT = { near: 34, far: 5400, low: 12, top: 89 };
const D = Math.PI / 180, KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', 'q', 'e', '+', '=', '-'], calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180, keyOf = ({ code = '', key = '' }) => (/^Arrow/.test(key) ? key.toLowerCase() : /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : key.toLowerCase());

export class LiteRig {
  constructor(el, world, cb = {}) {
    Object.assign(this, { el, w: world, cb }); this.p = new Map(); this.v = null; this.keys = new Set(); this.walk = null; this.follow = null; this.moved = 0; const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', (e) => this.down(e, at(e))); el.addEventListener('pointermove', (e) => this.move(e, at(e))); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => this.up(e, n === 'pointercancel')); el.addEventListener('pointerleave', () => cb.hover?.(null));
    el.addEventListener('wheel', (e) => { e.preventDefault(); const d = clamp(e.deltaMode ? e.deltaY * 18 : e.deltaY, -240, 240); this.stop(); this.wheel = { k: (this.wheel?.k || 0) + d * (e.ctrlKey ? 0.0085 : 0.0019), at: at(e) }; }, { passive: false }); for (const n of ['contextmenu', 'gesturestart', 'gesturechange']) el.addEventListener(n, (e) => e.preventDefault()); // Safari has a gesture of its own for two fingers
    el.addEventListener('keydown', (e) => { const k = keyOf(e); if (e.metaKey || e.ctrlKey || e.altKey || !KEYS.includes(k)) return; this.keys.add(k); this.stop(); e.preventDefault(); }); addEventListener('keyup', (e) => this.keys.delete(keyOf(e))); addEventListener('blur', () => this.keys.clear());
  }
  get view() { return this.w.view; }
  get busy() { return !!(this.fly || this.v || this.p.size || this.wheel || this.keys.size || this.follow); }
  stop() { this.fly = null; this.v = null; }
  /** Sets the view, kept inside the board and above the ground */
  set(v, snap) {
    const w = this.w, m = w.d.meta, q = w.view; Object.assign(q, v); const E = (this.edge ??= [m.x0 - 100, m.x1 + 100, m.y0 - 100, m.y1 + 100]); q.x = clamp(q.x, E[0], E[1]); q.y = clamp(q.y, E[2], E[3]); q.dist = clamp(q.dist, LIMIT.near, LIMIT.far); q.el = clamp(q.el, LIMIT.low, LIMIT.top); q.az = ((q.az % 360) + 360) % 360; const g = w.gz(q.x, q.y) + 2; if (v.z == null) q.z = snap || !Number.isFinite(q.z) ? g : lerp(q.z, g, 0.16); this.moved = performance.now(); w.dirty = true; this.cb.move?.();
  }
  /** Where the ray of the pointer meets the level plane at height z */
  plane(px, py, z) { const d = this.w.ray(px, py), o = this.w.eye, t = d[2] < -0.004 ? (z - o[2]) / d[2] : 1e9, L = this.view.dist * 7 + 200, k = t > 0 && t < L ? t : L; return [o[0] + d[0] * k, o[1] + d[1] * k, t > 0 && t < L]; }
  grab(px, py) { const h = this.w.pick(px, py), v = this.view; return h ? { x: h.x, y: h.y, z: h.z } : { x: v.x, y: v.y, z: v.z, far: true }; }
  zoom(k, px, py, at) {
    const v = this.view, h = at || (px == null ? null : this.w.pick(px, py)), d = clamp(v.dist * k, LIMIT.near, LIMIT.far), r = d / v.dist, t = h && !h.far && !this.follow ? { x: h.x + (v.x - h.x) * r, y: h.y + (v.y - h.y) * r } : {}; this.set({ ...t, dist: d, el: r > 1 && !this.follow ? Math.max(v.el, Math.min(v.el + (r - 1) * 26, 3 + 25 * smooth(30, 420, d))) : v.el }); this.w.place();
  }
  pan(dx, dy) { const v = this.view, a = v.az * D, k = (2 * Math.tan((WIDE * D) / 2) * v.dist) / this.w.e.H, s = Math.max(Math.sin(v.el * D), 0.32), rx = -Math.cos(a), ry = Math.sin(a), fx = -Math.sin(a), fy = -Math.cos(a); this.set({ x: v.x - rx * dx * k + (fx * dy * k) / s, y: v.y - ry * dx * k + (fy * dy * k) / s }); }
  turn(da, de) { this.set({ az: this.view.az + da, el: this.view.el + de }); }

  down(e, [x, y]) {
    this.el.setPointerCapture?.(e.pointerId); this.el.focus({ preventScroll: true }); this.stop(); this.wheel = null; if (this.p.size > 1) return; /* a third finger is resting on the glass */ const b = e.button === 2 || e.button === 1 || e.ctrlKey || e.shiftKey || e.altKey ? 2 : 0; this.p.set(e.pointerId, { x, y, x0: x, y0: y, t: performance.now(), b, touch: e.pointerType === 'touch' }); this.w.place();
    if (this.p.size === 1) this.g = this.grab(x, y); else { this.pr = this.pair(); this.g = this.mode = null; this.hold = this.grab(this.pr.x, this.pr.y); this.two = true; } this.cb.grab?.(true, b);
  }
  pair() { const [a, b] = [...this.p.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; }
  move(e, [x, y]) {
    const q = this.p.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.cb.hover?.([x, y]); return; } const dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; if (!q.m && Math.hypot(x - q.x0, y - q.y0) < (q.touch ? 7 : 4)) return; q.m = true;
    if (this.p.size === 2) {
      const g = this.pair(), o = this.pr; this.pr = g; const da = wrap(((g.a - o.a) * 180) / Math.PI); this.mode ??= gesture(...this.p.values());
      if (this.mode === 'tilt') this.turn(0, (g.y - o.y) * 0.24); else if (this.mode === 'pinch') { this.zoom(o.d / Math.max(g.d, 1), 0, 0, this.follow ? null : this.hold); if (!this.follow) this.pan(g.x - o.x, g.y - o.y); this.about(-da); /* the map turns with the fingers */ } return;
    }
    if (q.b === 2) { this.turn(dx * 0.3, dy * 0.24); return; }
    if (this.follow) this.cb.unfollow?.(); const v = this.view, G = this.g, now = performance.now(), px = v.x, py = v.y; if (G && !G.far) { const n = this.plane(x, y, G.z), mx = G.x - n[0], my = G.y - n[1]; if (n[2] && Math.hypot(mx, my) < v.dist) this.set({ x: v.x + mx, y: v.y + my }); else this.pan(dx, dy); this.w.place(); } else this.pan(dx, dy);
    const dt = Math.max(now - (q.t1 || q.t), 1); q.wx = lerp(q.wx || 0, (v.x - px) / dt, 0.5); q.wy = lerp(q.wy || 0, (v.y - py) / dt, 0.5); q.t1 = now;
  }
  /** Turns the camera about the spot between the fingers, which stays where it is */
  about(da) { const v = this.view, h = this.hold; if (!da) return; if (!h || h.far || this.follow) return this.turn(da, 0); const a = -da * D, c = Math.cos(a), s = Math.sin(a), x = v.x - h.x, y = v.y - h.y; this.set({ az: v.az + da, x: h.x + x * c - y * s, y: h.y + x * s + y * c }); this.w.place(); }
  up(e, lost) {
    const q = this.p.get(e.pointerId); this.p.delete(e.pointerId); if (!q) return; if (this.p.size === 1) { const r = [...this.p.values()][0]; r.m = true; r.t1 = 0; r.wx = r.wy = 0; this.g = this.grab(r.x, r.y); return; } if (this.p.size) return; this.cb.grab?.(false); const now = performance.now(), two = this.two; this.two = false;
    if (!q.m && !lost && !two && now - q.t < 500 && q.b === 0) { const l = this.last; if (l && now - l.t < 320 && Math.hypot(l.x - q.x0, l.y - q.y0) < 26) { this.last = null; return this.near(q.x0, q.y0); } this.last = { t: now, x: q.x0, y: q.y0 }; this.cb.tap?.([q.x0, q.y0]); } else if (q.m && q.b === 0 && !calm() && now - (q.t1 || 0) < 60 && Math.hypot(q.wx || 0, q.wy || 0) * 16 > this.view.dist * 0.0008) this.v = { x: q.wx, y: q.wy };
  }
  /** A double tap comes nearer to the spot */
  near(px, py) { const h = this.w.pick(px, py); if (h) this.to({ x: h.x, y: h.y, dist: Math.max(this.view.dist * 0.42, 60) }, 650); }
  /** Glide to a view. Angles take the short way; long hops rise first, so the way there can be seen */
  to(v, ms = 1100) {
    this.stop(); const a = { ...this.view }, b = { ...a, ...v }, E = this.edge; if (E) { E[0] = Math.min(E[0], b.x - 350); E[1] = Math.max(E[1], b.x + 350); E[2] = Math.min(E[2], b.y - 350); E[3] = Math.max(E[3], b.y + 350); } b.z = v.z ?? this.w.gz(b.x, b.y) + 2; if (!ms || calm()) return this.set(b, true); const far = Math.hypot(b.x - a.x, b.y - a.y); this.fly = { a, b, da: wrap(b.az - a.az), t0: performance.now(), ms: ms * clamp(0.75 + far / 1400, 0.8, 1.9), hop: Math.max(0, far * 0.75 - Math.max(a.dist, b.dist)) };
  }
  tick(t) {
    const dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.1); this.t = t; const K = this.keys, on = (...k) => k.some((q) => K.has(q)), v = this.view;
    if (this.fly) { const { a, b, da, t0, ms, hop } = this.fly, k = clamp((t - t0) / ms), q = ease(k); this.set({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), z: lerp(a.z, b.z, q), dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), q)) + Math.sin(Math.PI * q) * hop, az: a.az + da * q, el: lerp(a.el, b.el, q) }); if (k >= 1) this.fly = null; }
    if (this.wheel) { const k = this.wheel.k * Math.min(dt * 13, 1); this.wheel.k -= k; this.zoom(Math.exp(k), ...this.wheel.at); if (Math.abs(this.wheel.k) < 0.002) this.wheel = null; }
    if (this.v && !this.p.size) { const f = Math.exp(-dt * 4.2); this.v.x *= f; this.v.y *= f; this.set({ x: v.x + this.v.x * dt * 1000, y: v.y + this.v.y * dt * 1000 }); if (Math.hypot(this.v.x, this.v.y) * 1000 < v.dist * 0.01) this.v = null; }
    if (this.follow) { const f = this.follow(); if (f) { const k = Math.min(dt * 5, 1); this.set({ x: lerp(v.x, f.x, k), y: lerp(v.y, f.y, k), z: lerp(v.z, f.z + 1.6, k) }); } else this.cb.unfollow?.(); }
    if (K.size) { const n = 620 * dt, dx = on('arrowleft', 'a') - on('arrowright', 'd'), dy = on('arrowup', 'w') - on('arrowdown', 's'); if (dx || dy) this.pan(dx * n, dy * n); if (on('q', 'e')) this.turn((on('q') - on('e')) * 70 * dt, 0); if (on('+', '=')) this.zoom(Math.exp(-1.4 * dt)); if (on('-')) this.zoom(Math.exp(1.4 * dt)); }
    const g = this.w.gz(v.x, v.y) + 2; if (!this.fly && !this.follow && Math.abs(g - v.z) > 0.02) { v.z = lerp(v.z, g, Math.min(dt * 6, 1)); this.w.dirty = true; }
  }
}
