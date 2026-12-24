// Pan, zoom about the cursor, turn and tilt, with mouse, touch or keyboard.
import { clamp, lerp } from './util.js';
export const LIMIT = { min: 0.12, max: 9, tilt: 24 };
export class Controls {
  constructor(el, engine, { onMove, onTap, onHover }) {
    this.el = el; this.e = engine; this.cb = { onMove, onTap, onHover }; this.p = new Map(); this.fly = null; this.v = [0, 0]; this.keys = new Set();
    el.addEventListener('pointerdown', (e) => this.down(e)); el.addEventListener('pointermove', (e) => this.move(e)); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => this.up(e)); el.addEventListener('pointerleave', () => onHover?.(null));
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.fly = null; const d = e.deltaMode ? e.deltaY * 18 : e.deltaY; this.zoom(Math.exp(-clamp(d, -220, 220) * (e.ctrlKey ? 0.009 : 0.0017)), e.offsetX, e.offsetY); }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault()); el.addEventListener('dblclick', (e) => { const [x, y] = this.ground(e.offsetX, e.offsetY); this.to({ x, y, s: Math.min(engine.view.s * 2.2, LIMIT.max) }, 500); });
    el.addEventListener('keydown', (e) => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'q', 'e', 'Q', 'E'].includes(e.key)) { this.keys.add(e.key.toLowerCase()); e.preventDefault(); } }); el.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase())); el.addEventListener('blur', () => this.keys.clear());
  }
  ground(px, py) { const e = this.e; let z = e.view.z, p = e.onPlane(px, py, z); for (let i = 0; i < 6; i++) { z = e.data.ground(p[0], p[1]); p = e.onPlane(px, py, z); } return p; }
  set(v) { const e = this.e, d = e.data.meta; v = { ...e.view, ...v }; v.x = clamp(v.x, d.x0 - 250, d.x1 + 250); v.y = clamp(v.y, d.y0 - 250, d.y1 + 250); v.s = clamp(v.s, LIMIT.min, LIMIT.max); v.pitch = clamp(v.pitch, LIMIT.tilt, 90); v.yaw = ((v.yaw + 540) % 360) - 180; v.z = lerp(e.view.z, e.data.ground(v.x, v.y), 0.2); e.setView(v); this.cb.onMove?.(); }
  zoom(k, px, py) { const e = this.e, a = this.ground(px, py), s = clamp(e.view.s * k, LIMIT.min, LIMIT.max); this.set({ s }); e.camera(); const b = this.ground(px, py); this.set({ x: e.view.x + a[0] - b[0], y: e.view.y + a[1] - b[1] }); }
  pan(dx, dy) { const e = this.e, { r, f, sp } = e.axes(), s = e.view.s; this.set({ x: e.view.x - (r[0] * dx) / s + (f[0] * dy) / s / sp, y: e.view.y - (r[1] * dx) / s + (f[1] * dy) / s / sp }); }
  turn(da, dp) { this.set({ yaw: this.e.view.yaw + da, pitch: this.e.view.pitch + dp }); }
  down(e) { this.el.setPointerCapture(e.pointerId); this.el.focus({ preventScroll: true }); this.fly = null; this.v = [0, 0]; this.p.set(e.pointerId, { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY, t: performance.now(), b: e.button || (e.ctrlKey || e.shiftKey ? 2 : 0) }); if (this.p.size === 2) this.g = this.pair(); this.el.style.cursor = 'grabbing'; }
  pair() { const [a, b] = [...this.p.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; }
  move(e) {
    const q = this.p.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.cb.onHover?.([e.offsetX, e.offsetY]); return; }
    const dx = e.offsetX - q.x, dy = e.offsetY - q.y; q.x = e.offsetX; q.y = e.offsetY;
    if (this.p.size === 2) { const g = this.pair(), o = this.g; this.g = g; this.zoom(g.d / Math.max(o.d, 1), g.x, g.y); this.pan(g.x - o.x, g.y - o.y); let da = ((g.a - o.a) * 180) / Math.PI; if (da > 180) da -= 360; if (da < -180) da += 360; this.turn(-da, 0); }
    else if (q.b === 2) this.turn(-dx * 0.32, dy * 0.25); else if (Math.hypot(q.x - q.x0, q.y - q.y0) > 3 || q.m) { q.m = true; this.pan(dx, dy); this.v = [dx, dy]; q.t1 = performance.now(); }
  }
  up(e) { const q = this.p.get(e.pointerId); this.p.delete(e.pointerId); this.el.style.cursor = ''; if (!q || this.p.size) return; if (!q.m && q.b === 0 && performance.now() - q.t < 450) this.cb.onTap?.([e.offsetX, e.offsetY]); if (!q.m || performance.now() - q.t1 > 60 || matchMedia('(prefers-reduced-motion: reduce)').matches) this.v = [0, 0]; }
  /** Glide to a view; angles take the short way round */
  to(v, ms = 900) { const a = { ...this.e.view }, b = { ...a, ...v }; if (matchMedia('(prefers-reduced-motion: reduce)').matches || !ms) return this.set(b); let d = ((b.yaw - a.yaw + 540) % 360) - 180; this.fly = { a, b, d, t0: performance.now(), ms }; }
  tick(t) {
    if (this.fly) { const { a, b, d, t0, ms } = this.fly, k = clamp((t - t0) / ms), q = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; this.set({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), q)), yaw: a.yaw + d * q, pitch: lerp(a.pitch, b.pitch, q) }); if (k >= 1) this.fly = null; }
    else if (!this.p.size && Math.hypot(...this.v) > 0.3) { this.v = this.v.map((q) => q * 0.92); this.pan(...this.v); }
    const K = this.keys; if (K.size) { const n = 9; this.pan((K.has('arrowleft') - K.has('arrowright')) * n, (K.has('arrowup') - K.has('arrowdown')) * n); if (K.has('q') || K.has('e')) this.turn((K.has('e') - K.has('q')) * 1.4, 0); if (K.has('+') || K.has('=')) this.zoom(1.03, this.e.W / 2, this.e.H / 2); if (K.has('-')) this.zoom(0.97, this.e.W / 2, this.e.H / 2); }
  }
}
