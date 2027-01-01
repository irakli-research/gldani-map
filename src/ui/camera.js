// The camera rig: drag the ground, zoom to the cursor, orbit and tilt, glide to places, ride with a vehicle, walk the streets, take the bicycle, or fly the drone.
import { clamp, lerp, smooth } from '../util.js';
import { Ride, SPEEDS, VIEW, sight } from '../bike/ride.js';
import { Solids } from '../bike/solid.js';
import { CYC } from '../traffic/net.js';
import * as pilot from '../drone/pilot.js';

import { FOV, LIMIT } from './lens.js';
import { drawn, glide, Hands, second, tapped, zoomAt, zoomBy, when } from './zoom.js';
export { FOV, LIMIT };
const D = Math.PI / 180, EYE = 1.68, KEYS = ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd', 'q', 'e', '+', '=', '-', 'shift'], calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;

/** A key by its place on the keyboard and not by the letter it writes: with a Georgian layout W A S D write წ ა ს დ, and they have to drive all the same */
export const keyOf = ({ code = '', key = '' }) => (/^Arrow/.test(key) ? key.toLowerCase() : /^Key[A-Z]$/.test(code) ? code[3].toLowerCase() : /^(Digit|Numpad)\d$/.test(code) ? code.at(-1) : key.toLowerCase());

export class Rig {
  constructor(el, world, cb = {}) {
    Object.assign(this, { el, w: world, cb }); this.p = new Map(); this.v = null; this.keys = new Set(); this.walk = null; this.follow = null; this.moved = 0; this.limit = LIMIT; this.deep = 1; const at = (e) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', (e) => this.down(e, at(e))); el.addEventListener('pointermove', (e) => this.move(e, at(e))); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => this.up(e, n === 'pointercancel')); el.addEventListener('pointerleave', () => cb.hover?.(null));
    el.addEventListener('wheel', (e) => { e.preventDefault(); const d = clamp(e.deltaMode ? e.deltaY * 18 : e.deltaY, -240, 240); if (this.walk?.drone) return this.walk.drone.lift(-d * 0.02); if (this.walk?.bus) return this.walk.bus.wheel(d); if (this.walk?.bike) { this.gearing = (this.gearing || 0) - d; if (Math.abs(this.gearing) > 110) { this.gear(Math.sign(this.gearing)); this.gearing = 0; } return; } if (this.walk) return this.step(-d * 0.02, 0); this.stop(); const p = at(e), w = this.wheel, same = w && Math.hypot(w.at[0] - p[0], w.at[1] - p[1]) < 3; /* one spot for the whole turn of the wheel */ this.wheel = { k: (w?.k || 0) + d * (e.ctrlKey ? 0.0085 : 0.0019), at: p, h: same ? w.h : this.grab(...p) }; }, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    // on foot and on the bicycle the keys count wherever the focus is, except in a field one writes in or a dialog; on the map only while the map has it
    const page = el.ownerDocument?.defaultView ?? el, busy = (q) => !!(q?.closest?.('input, textarea, select, dialog') || el.ownerDocument?.querySelector?.('dialog[open]')), back = () => el.focus({ preventScroll: true });
    page.addEventListener('keydown', (e) => {
      const q = e.target ?? el, k = keyOf(e), r = this.walk?.bike, own = q === el; if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || (!own && (!this.walk || busy(q)))) return;
      if (r) { if (k === 'q' || k === 'e') { if (!e.repeat) this.gear(k === 'e' ? 1 : -1); return e.preventDefault(); } if (k >= '1' && k <= String(SPEEDS.length) && k.length === 1) return this.gear(0, +k); if (k === 'b') { if (!e.repeat) r.bell(); return; } if (k === ' ' && (own || !q.closest?.('button, a, summary'))) { this.keys.add(k); return e.preventDefault(); } }
      if (this.walk?.drone) { if (!pilot.KEYS.includes(k) || (k === ' ' && !own && q.closest?.('button, a, summary'))) return; this.keys.add(k); if (k !== 'shift') { e.preventDefault(); if (!own) back(); } return; }
      if (this.walk?.bus) { if (k === ' ' && !own && q.closest?.('button, a, summary')) return; const does = e.repeat && k.length === 1 && 'c '.includes(k) ? true : this.walk.bus.key(k); if (does === 'hold') this.keys.add(k); if (does) { e.preventDefault(); if (!own) back(); } return; }
      if (KEYS.includes(k)) { this.keys.add(k); if (k !== 'shift') { this.stop(); e.preventDefault(); if (!own) back(); } }
    });
    page.addEventListener('keyup', (e) => this.keys.delete(keyOf(e))); page.addEventListener('blur', () => this.keys.clear());
    page.addEventListener('click', (e) => { const a = el.ownerDocument?.activeElement; if (this.walk && e.detail && a && a !== el && !busy(a)) back(); }); // a button pressed with the mouse gives the keys back, so that the space bar brakes and does not press it again
    // the drone can take the mouse: it then turns without a button held, until Esc lets it go
    const doc = el.ownerDocument; doc?.addEventListener?.('pointerlockchange', () => { const was = this.held; this.held = doc.pointerLockElement === el; if (was && !this.held) this.loosed = performance.now(); if (this.held && !this.walk?.drone) doc.exitPointerLock(); cb.hold?.(this.held); }); doc?.addEventListener?.('mousemove', (e) => { if (this.held && this.walk?.drone) this.walk.drone.steer(clamp(e.movementX, -160, 160) * 0.0019, -clamp(e.movementY, -160, 160) * 0.0017); });
  }
  get view() { return this.w.view; }
  get busy() { return !!(this.fly || this.film || this.v || this.p.size || this.wheel || this.keys.size || this.follow || this.vw || this.step2 || this.coast); }
  /** A film (src/tour) leads the camera until someone takes the map in hand */
  stop() { this.fly = this.v = this.vw = this.step2 = this.coast = null; if (this.film) { this.film = null; this.cb.taken?.(); } }
  /** A chosen place beyond the usual edge moves the edge out, so that one can look around there and come back */
  reach({ x, y }, room = 350) { const E = this.edge; if (!E) return; E[0] = Math.min(E[0], x < E[0] ? Math.max(x - room, -4600) : E[0]); E[1] = Math.max(E[1], x > E[1] ? Math.min(x + room, 4600) : E[1]); E[2] = Math.min(E[2], y < E[2] ? Math.max(y - room, -4600) : E[2]); E[3] = Math.max(E[3], y > E[3] ? Math.min(y + room, 4600) : E[3]); }
  /** Sets the view, kept inside the board and above the ground */
  set(v, snap) {
    const w = this.w, m = w.d.meta, q = w.view; Object.assign(q, v); const E = this.edge ??= [m.x0 - 400, m.x1 + 1100, m.y0 - 400, m.y1 + 600]; q.x = clamp(q.x, E[0], E[1]); q.y = clamp(q.y, E[2], E[3]); q.dist = clamp(q.dist, LIMIT.near, LIMIT.far); q.el = clamp(q.el, LIMIT.low, LIMIT.top); q.az = ((q.az % 360) + 360) % 360; const g = w.gz(q.x, q.y) + (this.lift ?? Math.min(2, q.dist * 0.13)); if (v.z == null) q.z = snap || !Number.isFinite(q.z) ? g : lerp(q.z, g, 0.16); this.moved = performance.now(); this.cb.move?.();
  }
  /** Where the pointer ray meets the level plane at height z; far or missing hits are pulled in */
  plane(px, py, z) { const d = this.w.e.ray(px, py), o = this.w.eye, t = d[2] < -0.004 ? (z - o[2]) / d[2] : 1e9, L = this.view.dist * 4 + 200, k = t > 0 && t < L ? t : L; return [o[0] + d[0] * k, o[1] + d[1] * k, t > 0 && t < L]; }
  grab(px, py) { const h = this.w.pick(px, py), v = this.view; return h ? { x: h.x, y: h.y, z: h.z } : { x: v.x, y: v.y, z: v.z, far: true }; }
  /** The height of the spot the view turns about */
  floor(x, y) { return this.w.gz(x, y) + (this.lift ?? Math.min(2, this.view.dist * 0.13)); }
  /** Going out from street level the view tips down, so that no wall ends up in front of it */
  rise(el, q, d) { return Math.min(el + (q - 1) * 26, 3 + 25 * smooth(30, 420, d)); }
  zoom(k, px, py, at) { zoomAt(this, k, 0, at || (px == null ? null : this.grab(px, py)), px, py); }
  pan(dx, dy) { const v = this.view, a = v.az * D, k = (2 * Math.tan((this.w.e.cam.fov * D) / 2) * v.dist) / this.w.e.H, s = Math.max(Math.sin(v.el * D), 0.32), rx = -Math.cos(a), ry = Math.sin(a), fx = -Math.sin(a), fy = -Math.cos(a); this.set({ x: v.x - rx * dx * k + (fx * dy * k) / s, y: v.y - ry * dx * k + (fy * dy * k) / s }); }
  turn(da, de) { this.set({ az: this.view.az + da, el: this.view.el + de }); }

  down(e, [x, y]) {
    this.el.setPointerCapture?.(e.pointerId); this.el.focus({ preventScroll: true }); this.stop(); this.wheel = null; const b = e.button === 2 || e.button === 1 || e.ctrlKey || e.shiftKey || e.altKey ? 2 : 0; if (this.p.size > 1) return; /* a third finger is resting on the glass */ this.p.set(e.pointerId, { x, y, x0: x, y0: y, t: when(e), b, touch: e.pointerType === 'touch' }); this.w.place();
    if (this.p.size === 1) { this.two = false; this.slide = null; if (!this.walk) { this.g = this.grab(x, y); if (e.pointerType === 'touch') second(this, x, y, when(e)); } } else if (this.p.size === 2) { this.pr = this.pair(); this.g = this.slide = null; clearTimeout(this.wait); this.two = true; this.hands = this.walk ? null : new Hands(this, this.pr, when(e)); } this.cb.grab?.(true, b);
  }
  pair() { const [a, b] = [...this.p.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; }
  move(e, [x, y]) {
    const q = this.p.get(e.pointerId); if (!q) { if (e.pointerType === 'mouse') this.cb.hover?.([x, y]); return; } const dx = x - q.x, dy = y - q.y; q.x = x; q.y = y; if (!q.m && this.p.size < 2 && Math.hypot(x - q.x0, y - q.y0) < (q.touch ? 7 : 4)) return; q.m = true;
    if (this.walk) { if (this.p.size === 1) this.look(dx * 0.17, -dy * 0.15); else if (this.walk.bus) { const g = this.pair(), o = this.pr; this.pr = g; this.walk.bus.wheel((o.d - g.d) * 3.2); } else if (!this.walk.bike && !this.walk.drone) { const g = this.pair(), o = this.pr; this.pr = g; this.step((g.d - o.d) * 0.03 - (g.y - o.y) * 0.02, 0); } return; }
    if (this.p.size === 2) { const g = this.pair(); this.hands?.move(g, ...this.p.values(), when(e)); return; }
    if (q.b === 2) { this.turn(dx * 0.3, dy * 0.24); this.v = null; q.o = true; q.vx = dx; q.vy = dy; q.t1 = performance.now(); return; }
    if (this.coast) { this.coast = null; this.g = this.grab(x, y); } if (drawn(this, y)) return; if (this.follow) this.cb.unfollow?.(); const v = this.view, G = this.g, now = when(e), px = v.x, py = v.y; if (G && !G.far) { const n = this.plane(x, y, G.z); if (n[2]) this.set({ x: v.x + G.x - n[0], y: v.y + G.y - n[1] }); else this.pan(dx, dy); this.w.place(); } else this.pan(dx, dy);
    const dt = Math.max(now - (q.t1 || q.t), 1); q.wx = lerp(q.wx || 0, (v.x - px) / dt, 0.5); q.wy = lerp(q.wy || 0, (v.y - py) / dt, 0.5); q.t1 = now;
  }
  up(e, lost) {
    const q = this.p.get(e.pointerId); this.p.delete(e.pointerId); if (!q) return; const H = this.hands; if (this.p.size === 1) { const r = [...this.p.values()][0]; if (this.walk) { r.m = true; this.g = null; return; } r.m = false; r.x0 = r.x; r.y0 = r.y; r.t1 = 0; r.wx = r.wy = 0; this.g = this.grab(r.x, r.y); if (!lost) this.coast = H?.end(when(e)) || null; return; } if (this.p.size) return; this.hands = null; this.cb.grab?.(false); const now = when(e); if (H && !lost && H.tap(when(e))) return zoomBy(this, 2, H.g0.x, H.g0.y); if (this.slide?.on) { this.slide = this.last = null; return; }
    if (!q.m && !lost && !this.two && now - q.t < 500 && q.b === 0) { if (this.walk) this.cb.tap?.([q.x0, q.y0]); else tapped(this, q, when(e)); } else if (q.m && !calm() && now - (q.t1 || 0) < 60 && !this.walk) { if (q.o) this.v = null; else if (Math.hypot(q.wx || 0, q.wy || 0) * 16 > this.view.dist * 0.0008) this.v = { x: q.wx, y: q.wy }; }
  }
  /** Glide to a view. Angles take the short way; long hops rise first, so the way there can be seen */
  to(v, ms = 1100) {
    if (this.walk) this.leave(false); this.stop(); const a = { ...this.view }, b = { ...a, ...v }; this.reach(b); b.z = v.z ?? this.w.gz(b.x, b.y) + Math.min(2, b.dist * 0.13); if (!ms || calm()) { this.lift = v.z != null ? v.z - this.w.gz(b.x, b.y) : 2; return this.set(b); } this.lift = v.z != null ? v.z - this.w.gz(b.x, b.y) : 2;
    const far = Math.hypot(b.x - a.x, b.y - a.y), hop = Math.max(0, far * 0.75 - Math.max(a.dist, b.dist)); this.fly = { a, b, da: wrap(b.az - a.az), t0: performance.now(), ms: ms * clamp(0.75 + far / 1400, 0.8, 1.9), hop };
  }
  // ---- walking
  /** Drops to street level at a spot, or as near to it as a person can stand */
  enter(x, y, yaw) {
    const p = this.stand(x, y); if (!p) return false; if (this.walk?.drone || this.walk?.bus) this.free(); const v = { ...this.view }; if (this.follow) this.cb.unfollow?.(); this.stop(); this.back = v; const w = this.w; this.walk = { x: p[0], y: p[1], z: w.gz(p[0], p[1]), yaw: yaw ?? v.az + 180, pitch: 2, bob: 0, k: calm() ? 1 : 0, from: { eye: [...w.eye], fov: w.e.cam.fov } }; this.cb.walk?.(true); return true;
  }
  leave(glide = true) { const k = this.walk; if (!k) return; if (k.drone) return pilot.leave(this, glide); this.free(); this.walk = null; this.view.low = false; this.w.e.cam.fov = FOV.map; const b = this.back || this.view; Object.assign(this.view, { x: k.x, y: k.y, az: (k.yaw + 180) % 360, el: 12, dist: 30, z: this.w.gz(k.x, k.y) + 2 }); this.cb.walk?.(false); if (glide) this.to({ x: k.x, y: k.y, dist: clamp(b.dist, 120, 420), el: clamp(b.el, 28, 50) }, 1100); }
  // ---- the bicycle
  /** Gets on, from where one stands or drops to the street first */
  mount(x, y, yaw) {
    if (this.walk?.drone && !this.land()) return false; if (!this.walk && !this.enter(x, y, yaw)) return false; const { w, walk: k } = this; if (k.bike) return true; if (w.view.low) { [k.x, k.y] = w.under.exit; k.low = w.view.low = false; } this.solids ??= new Solids(w.st, w.trees); this.near(k); const at = this.lane(k), r = new Ride({ gz: (a, b) => w.gz(a, b), blocked: (a, b) => this.blocked(a, b) || this.solids.at(a, b) || w.sport?.stops(a, b, 0.45) || w.paths?.shut(a, b, w.gz(a, b)) || w.circle?.stops(a, b, 0.45) || w.under?.shut(a, b), calm: calm() }); if (this.last) { r.gear = this.last.gear; r.trip = this.last.trip; }
    k.bike = r.place(at.x, at.y, at.yaw); k.look = { yaw: 0, pitch: VIEW.pitch, t: 0 }; k.from = { eye: [...w.eye], fov: w.e.cam.fov, dir: this.gaze() }; k.k = calm() ? 1 : 0; this.vw = null; this.keys.clear(); w.bike.take(r); this.cb.walk?.(true); return true;
  }
  /** Gets off and goes on walking */
  dismount() { const k = this.walk, r = k?.bike; if (!r) return; const s = Math.sin(r.yaw), c = Math.cos(r.yaw); this.free(); for (const [a, b] of [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0]]) { const x = r.x + a * c + b * s, y = r.y - a * s + b * c; if (!this.blocked(x, y) || (!a && !b)) { k.x = x; k.y = y; break; } } Object.assign(k, { bike: null, z: null, up: null, yaw: r.yaw / D + (k.look?.yaw || 0), pitch: 0, k: calm() ? 1 : 0, from: { eye: [...this.w.eye], fov: this.w.e.cam.fov } }); this.vw = null; this.cb.walk?.(true); }
  // ---- the drone
  /** Up into the air, from the map or from the street */
  launch() { return pilot.launch(this, calm()); }
  /** Down to the street, on foot */
  land() { return pilot.land(this, calm()); }
  /** Takes the mouse, or lets it go again */
  hold(on = true) { const d = this.el.ownerDocument; try { if (on) this.el.requestPointerLock?.()?.catch?.(() => {}); else if (d?.pointerLockElement) d.exitPointerLock(); } catch { /* the browser keeps the mouse to itself */ } }
  /** The camera is the map's again */
  free() { const v = this.view; this.walk?.bus?.out(); if (this.w.drone?.flight) { this.w.drone.take(null); this.hold(false); this.sticks = null; } v.aim = v.tip = null; if (this.w.bike?.ride) { this.last = this.w.bike.ride; this.w.bike.take(null); } v.eye = null; v.roll = 0; v.fr = null; }
  gaze() { const v = this.view, e = this.w.eye, d = [v.x - e[0], v.y - e[1], v.z - e[2]], l = Math.hypot(...d) || 1; return { yaw: Math.atan2(d[0], d[1]), pitch: Math.asin(clamp(d[2] / l, -1, 1)) }; }
  /** The nearest lane, if one is close: the red one for bicycles where there is one, or the right side of a driving lane, facing the way one looks */
  lane(k) {
    const yaw = k.yaw * D, F = this.w.traffic?.flow, o = { x: k.x, y: k.y, yaw }; let best = 9; if (F) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [s, , x, y, a] of F.grid.get((Math.floor(k.x / 12) + i) * 4096 + Math.floor(k.y / 12) + j) || []) { const w = Math.PI / 2 - a, face = Math.cos(w - yaw), red = s.d.e.f & CYC && !s.d.back && s.k === 0, r = red ? s.d.e.w / 2 - 1.05 - s.off : 0.9, px = x + Math.sin(a) * r, py = y - Math.cos(a) * r, d = Math.hypot(px - k.x, py - k.y) + (face < 0 ? 5 : 0) - face - (red ? 3 : 0); if (d < best && !this.blocked(px, py) && !this.solids.at(px, py)) { best = d; Object.assign(o, { x: px, y: py, yaw: w }); } } return o;
  }
  /** Cars and buses close to the bicycle */
  near(p) { const { traffic: T, fleet, crowd: C, play, patrol } = this.w; this.solids.drive([...(T?.on && !T.off ? T.flow.cars.map((c) => ({ x: c.x, y: c.y, a: c.a, L: c.K.L, w: c.K.w })) : []), ...(fleet?.drawn || []).map((c) => ({ x: c.x, y: c.y, a: c.a, L: c.L, w: 2.5 }))], p.x, p.y, C?.on && !C.off ? [...(C.town?.list || []), ...(play?.list || []), ...(patrol?.list || [])] : []); }
  gear(d, n) { const r = this.walk?.bike; if (r) { r.gears(n ?? r.gear + d); this.cb.gear?.(r.gear); } }
  riding(dt, t) {
    const k = this.walk, r = k.bike, L = k.look, K = this.keys, on = (...a) => a.some((q) => K.has(q)), { w, view: v } = this; let go = on('w', 'arrowup') - on('s', 'arrowdown', ' '), steer = on('d', 'arrowright') - on('a', 'arrowleft'); if (this.stick) { const [x, y] = this.stick, u = (a, q) => Math.sign(a) * clamp((Math.abs(a) - q) / (0.85 - q)); steer += u(x, 0.14); go += u(y, 0.12); }
    if (go || steer) { r.aim = null; this.vw = null; } else if (this.vw) { r.aim = { x: this.vw.x, y: this.vw.y }; this.vw = null; } this.near(r); r.step(dt, { go, steer, sprint: on('shift') || !!this.rush }); k.x = r.x; k.y = r.y; k.yaw = r.yaw / D;
    if (!this.p.size && Math.abs(r.v) > 0.8 && t - L.t > 1900) { const q = Math.exp(-dt * 1.5); L.yaw *= q; L.pitch = VIEW.pitch + (L.pitch - VIEW.pitch) * q; } k.k = Math.min(1, k.k + dt / 0.9); const q = ease(k.k), a = w.e.W / Math.max(w.e.H, 1), s = sight(r, L, 1 - smooth(0.6, 1.25, a)), o = k.from; let { eye, yaw, pitch } = s;
    if (q < 1) { eye = eye.map((a, i) => lerp(o.eye[i], a, q)); yaw = o.dir.yaw + Math.atan2(Math.sin(yaw - o.dir.yaw), Math.cos(yaw - o.dir.yaw)) * q; pitch = lerp(o.dir.pitch, pitch, q); } const c = Math.cos(pitch), n = 14, wide = a < 1 ? clamp((2 * Math.atan(0.488 / a)) / D, VIEW.fov, 88) : VIEW.fov; w.e.cam.fov = lerp(o.fov, wide + (calm() ? 0 : 5 * smooth(5, 12, r.v)), q);
    Object.assign(v, { eye, near: s.near, roll: s.roll * q, deep: s.deep, fr: 26, x: eye[0] + Math.sin(yaw) * c * n, y: eye[1] + Math.cos(yaw) * c * n, z: eye[2] + Math.sin(pitch) * n, dist: n, az: (((yaw / D + 180) % 360) + 360) % 360, el: -pitch / D }); this.moved = t; this.cb.move?.();
  }
  blocked(x, y) { const m = this.w.d.meta; if (x < m.x0 + 6 || x > m.x1 - 6 || y < m.y0 + 6 || y > m.y1 - 6 || !this.w.d.inside(x, y)) return true; for (const [i, j] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) { const b = this.w.model.grid.at(x + i, y + j); if (b && b.kind !== 11 && b.under?.(x + i, y + j) == null) return true; } return this.w.d.lakes.some((l) => inside(l.ring, x, y)); }
  stand(x, y) { for (let r = 0; r < 70; r += 1.5) for (let i = 0, n = r ? Math.ceil(r * 1.6) + 5 : 1; i < n; i++) { const a = (i / n) * 6.2832, p = [x + Math.cos(a) * r, y + Math.sin(a) * r]; if (!this.blocked(...p)) return p; } return null; }
  look(dy, dp) { const k = this.walk; if (k.drone) return k.drone.steer(dy * D, dp * D); if (k.bus) return k.bus.turnHead(dy, dp); if (k.bike) { const L = k.look; L.yaw = clamp(L.yaw + dy, -VIEW.side, VIEW.side); L.pitch = clamp(L.pitch + dp, VIEW.low, VIEW.high); L.t = this.moved = performance.now(); return; } k.yaw += dy; k.pitch = clamp(k.pitch + dp, -55, 70); this.moved = performance.now(); this.cb.move?.(); }
  step(f, s) { const k = this.walk, a = k.yaw * D, dx = Math.sin(a) * f + Math.cos(a) * s, dy = Math.cos(a) * f - Math.sin(a) * s, F = this.w.sport, in_ = F?.stops(k.x, k.y), no = (x, y) => this.wall(k, x, y) || (!in_ && F?.stops(x, y)); let go = false; if (!no(k.x + dx, k.y + dy)) { k.x += dx; k.y += dy; go = true; } else if (k.low) { for (const q of [0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) { const c = Math.cos(q), n = Math.sin(q), x = k.x + (dx * c - dy * n) * c, y = k.y + (dx * n + dy * c) * c; if (no(x, y)) continue; k.x = x; k.y = y; go = true; break; } /* along the walls of the underground passage, which run askew */ } else if (!no(k.x + dx, k.y)) { k.x += dx; go = true; } else if (!no(k.x, k.y + dy)) { k.y += dy; go = true; } if (go) k.bob += Math.hypot(f, s); this.moved = performance.now(); this.cb.move?.(); return go; }
  /** Something in the way of a walker, who may be up on a footbridge, inside the passage it leads through or down in the underground passage, where only its own walls count */
  wall(k, x, y) { const u = this.w.under?.bars(k, x, y); if (u != null) return u; const P = this.w.paths, z = k.z ??= this.w.gz(k.x, k.y); return !!P?.shut(x, y, z) || !!this.w.circle?.stops(x, y) || (!P?.inside(x, y, P.floor(x, y, z)) && this.blocked(x, y)); }
  goto(x, y) { this.vw = { x, y, t: performance.now() }; }

  tick(t) {
    const dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.1); this.t = t; const K = this.keys, on = (...k) => k.some((q) => K.has(q)), v = this.view;
    if (this.walk?.bike) return this.riding(dt, t); if (this.walk?.drone) return pilot.flying(this, dt, t); if (this.walk?.bus) return this.walk.bus.riding(this, dt, t);
    if (this.walk) {
      const k = this.walk, run = on('shift') ? 9 : 3.1; let f = (on('w', 'arrowup') - on('s', 'arrowdown')) * run, s = (on('d') - on('a')) * run * 0.8, r = (on('arrowright', 'e') - on('arrowleft', 'q')) * 85; if (this.stick) { f += this.stick[1] * 6.5; r += this.stick[0] * 80; }
      if (r) this.look(r * dt, 0); if (f || s) { this.vw = null; this.step(f * dt, s * dt); } else if (this.vw) { const g = this.vw, dx = g.x - k.x, dy = g.y - k.y, L = Math.hypot(dx, dy); if (L < 0.8 || t - g.t > 30000) this.vw = null; else { const want = Math.atan2(dx, dy) / D, da = wrap(want - k.yaw); k.yaw += da * Math.min(dt * 2.2, 1); const u = Math.min(clamp(L * 0.9, 2.5, 14) * dt, L), x = k.x + (dx / L) * u, y = k.y + (dy / L) * u; if (this.wall(k, x, y)) { if (!this.step(0, u) && !this.step(0, -u)) this.vw = null; } else { k.x = x; k.y = y; k.bob += u; } this.moved = t; this.cb.move?.(); } }
      const at = this.w.under?.foot(k, true) ?? this.w.paths?.floor(k.x, k.y, k.z ?? this.w.gz(k.x, k.y)) ?? this.w.gz(k.x, k.y); k.z = at; k.up = lerp(k.up ?? at, at, Math.min(dt * 12, 1)); k.k = Math.min(1, k.k + dt / 1.2); const q = ease(k.k), a = k.yaw * D, p = k.pitch * D, L = 14, e = [k.x, k.y, k.up + EYE + (calm() ? 0 : Math.sin(k.bob * 4.2) * 0.018)], o = k.from.eye, eye = q < 1 ? [lerp(o[0], e[0], q), lerp(o[1], e[1], q), lerp(o[2], e[2], q ** 0.8)] : e, c = Math.cos(p); this.w.e.cam.fov = lerp(k.from.fov, FOV.walk, q);
      if (q < 1) { const s0 = (1 - q) * 0.9; void s0; this.moved = t; } Object.assign(v, { low: this.w.under?.under(k), x: eye[0] + Math.sin(a) * c * L, y: eye[1] + Math.cos(a) * c * L, z: eye[2] + Math.sin(p) * L, dist: L, az: ((k.yaw + 180) % 360 + 360) % 360, el: -k.pitch }); return;
    }
    if (this.film) { const f = this.film(t); if (f) return this.set(f); }
    if (this.fly) { const { a, b, da, t0, ms, hop } = this.fly, k = clamp((t - t0) / ms), q = ease(k), up = Math.sin(Math.PI * q) * hop; Object.assign(v, { z: lerp(a.z, b.z, q) }); this.set({ x: lerp(a.x, b.x, q), y: lerp(a.y, b.y, q), z: v.z, dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), q)) + up, az: a.az + da * q, el: lerp(a.el, b.el, q) }); if (k >= 1) this.fly = null; }
    glide(this, t, dt);
    if (this.wheel) { const k = this.wheel.k * Math.min(dt * 13, 1); this.wheel.k -= k; this.zoom(Math.exp(k), ...this.wheel.at, this.wheel.h); if (Math.abs(this.wheel.k) < 0.002) this.wheel = null; }
    if (this.v && !this.p.size) { const f = Math.exp(-dt * 4.2); this.v.x *= f; this.v.y *= f; this.set({ x: v.x + this.v.x * dt * 1000, y: v.y + this.v.y * dt * 1000 }); if (Math.hypot(this.v.x, this.v.y) * 1000 < v.dist * 0.01) this.v = null; }
    if (this.follow) { const f = this.follow(); if (f) { const k = Math.min(dt * 5, 1); this.set({ x: lerp(v.x, f.x, k), y: lerp(v.y, f.y, k), z: lerp(v.z, f.z + 1.6, k), az: f.a == null || this.p.size ? v.az : v.az + wrap(90 - f.a / D + 180 + 24 - v.az) * Math.min(dt * 0.8, 1) }); } else this.cb.unfollow?.(); }
    if (K.size) { const n = 620 * dt; const dx = on('arrowleft', 'a') - on('arrowright', 'd'), dy = on('arrowup', 'w') - on('arrowdown', 's'); if (dx || dy) this.pan(dx * n, dy * n); if (on('q', 'e')) this.turn((on('q') - on('e')) * 70 * dt, 0); if (on('+', '=')) this.zoom(Math.exp(-1.4 * dt)); if (on('-')) this.zoom(Math.exp(1.4 * dt)); }
    const g = this.w.gz(v.x, v.y) + (this.lift ?? Math.min(2, v.dist * 0.13)); if (!this.fly && !this.follow && Math.abs(g - v.z) > 0.02) v.z = lerp(v.z, g, Math.min(dt * 6, 1));
  }
}
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
void smooth;
