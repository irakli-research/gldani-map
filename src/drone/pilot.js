// The drone in the hands of the camera rig (src/ui/camera.js): taking off from the map, the street or the bicycle, flying by keys, mouse and sticks, and coming down again.
import { clamp, lerp, smooth } from '../util.js';
import { Solids } from '../bike/solid.js';
import { Flight } from './flight.js';
import { RUSH, WIDE, upright } from './feed.js';
import { Space } from './drone.js';

/** Keys it answers to; Ctrl is never one of them, because Ctrl and W close the page */
export const KEYS = ['w', 'a', 's', 'd', 'q', 'e', 'c', ' ', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
const D = Math.PI / 180, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

/** Up into the air: from the map over the place one looks at, from the street or the bicycle right from there */
export function launch(rig, calm) {
  const { w, view: v } = rig, was = rig.walk, from = { eye: [...w.eye], fov: w.e.cam.fov, dir: rig.gaze() }; if (was?.drone) return true; if (rig.follow) rig.cb.unfollow?.(); rig.stop(); rig.wheel = null; if (was) { if (v.low) { [was.x, was.y] = w.under.exit; v.low = false; } rig.free(); } else rig.back = { ...v };
  rig.solids ??= new Solids(w.st, w.trees); const m = w.d.meta, S = new Space(w, rig.solids), f = new Flight({ gz: (x, y) => S.gz(x, y), roof: (x, y, z) => S.roof(x, y, z), solid: (x, y, z, l) => S.solid(x, y, z, l), box: [m.x0, m.x1, m.y0, m.y1], calm });
  if (was) f.place(was.x, was.y, from.eye[2] + 2.5, was.yaw * D); else { const a = (v.az + 180) * D, h = clamp(v.dist * 0.15, 14, 80), b = h * 1.7; f.place(v.x - Math.sin(a) * b, v.y - Math.cos(a) * b, w.gz(v.x, v.y) + h, a); }
  rig.walk = { x: f.x, y: f.y, z: f.z, yaw: f.yaw / D, pitch: f.pitch / D, bob: 0, drone: f, from, k: calm ? 1 : 0, ms: was ? 0.9 : clamp(Math.hypot(from.eye[0] - f.x, from.eye[1] - f.y, from.eye[2] - f.z) / 900, 0.9, 1.7) }; rig.vw = null; rig.keys.clear(); rig.sticks = null; w.drone.take(f); rig.cb.walk?.(true); return true;
}
/** One picture of the flight */
export function flying(rig, dt, t) {
  const k = rig.walk, f = k.drone, { w, view: v, keys: K } = rig, on = (a, b) => K.has(a) || K.has(b), by = f.input ??= { go: 0, side: 0, turn: 0, up: 0, boost: false }, r = on('d', 'arrowright') - on('a', 'arrowleft'); by.go = on('w', 'arrowup') - on('s', 'arrowdown'); by.up = on(' ', 'e') - on('c', 'q'); by.boost = K.has('shift') || !!rig.rush;
  by.turn = rig.held ? r * 0.45 : r; by.side = rig.held ? r : r * 0.3; // with the mouse in hand the keys push sideways, without it they turn
  const [L, R] = rig.sticks || []; if (L) { by.turn += curve(L[0]); by.up += curve(L[1]); } if (R) { by.side += curve(R[0]); by.go += curve(R[1]); }
  if (f.height < 5) rig.near(f); f.step(dt, by); if (f.down > 2.4) return rig.cb.empty ? rig.cb.empty() : leave(rig, true); k.x = f.x; k.y = f.y; k.z = f.z; k.yaw = f.yaw / D; k.pitch = f.pitch / D; k.k = Math.min(1, k.k + dt / k.ms); w.drone.near = k.k;
  const q = ease(k.k), s = f.sight(w.wx?.wind || 0), o = k.from, a = w.e.W / Math.max(w.e.H, 1), wide = upright(WIDE + (f.calm ? 0 : RUSH * smooth(14, 32, f.speed)), a); let { eye, yaw, pitch, roll } = s; if (q < 1) { eye = eye.map((e, i) => lerp(o.eye[i], e, q)); yaw = o.dir.yaw + turn(yaw - o.dir.yaw) * q; pitch = lerp(o.dir.pitch, pitch, q); roll *= q; } w.e.cam.fov = lerp(o.fov, wide, q ** 2);
  // what the rest of the map goes by: the spot on the ground that lies ahead, as if one looked at it from there
  const c = Math.cos(pitch), h = Math.max(eye[2] - w.gz(eye[0], eye[1]), 0.5), far = Math.min(h / Math.max(Math.tan(-pitch), 0.02), clamp(h * 2.6, 16, 700)), sx = Math.sin(yaw), sy = Math.cos(yaw), x = eye[0] + sx * far, y = eye[1] + sy * far;
  Object.assign(v, { eye, aim: [eye[0] + sx * c * 14, eye[1] + sy * c * 14, eye[2] + Math.sin(pitch) * 14], roll, near: q < 1 ? 0.3 : room(w, eye), tip: Math.max(-pitch, 0), x, y, z: Math.min(w.gz(x, y), eye[2] - 0.4), dist: Math.max(Math.hypot(far, h), 14), az: (((yaw / D + 180) % 360) + 360) % 360, el: -pitch / D }); rig.moved = t; rig.cb.move?.();
}
const curve = (v) => { const a = clamp((Math.abs(v) - 0.08) / 0.86); return Math.sign(v) * a * (0.45 + 0.55 * a); };
/** The near plane: close where walls are close, farther out in the open, where it keeps far walls from flickering */
function room(w, [x, y, z]) { let r = z - w.gz(x, y); if (r > 3) for (let i = 0; i < 8 && r > 0.6; i++) for (const d of [3, 9]) { const b = w.model.grid.at(x + Math.sin(i * 0.785) * d, y + Math.cos(i * 0.785) * d); if (b && z < b.top + d * 0.5) r = Math.min(r, d); } const b = w.model.grid.at(x, y); if (b) r = Math.min(r, Math.abs(z - b.top)); return clamp(r * 0.2, 0.12, 1.4); }

/** Back to the map: the view goes on from where the drone was */
export function leave(rig, glide) {
  const f = rig.walk.drone, { view: v, w } = rig, b = rig.back || v, el = clamp(-f.pitch / D, 24, 62), h = clamp(f.height, 12, 320), d = h / Math.sin(el * D), g = Math.cos(el * D) * d, x = f.x + Math.sin(f.yaw) * g, y = f.y + Math.cos(f.yaw) * g; rig.walk = null; rig.free(); w.e.cam.fov = 38; Object.assign(v, { x, y, z: w.gz(x, y) + 2, az: (((f.yaw / D + 180) % 360) + 360) % 360, el, dist: d, low: false }); rig.cb.walk?.(false); if (glide) rig.to({ x, y, dist: clamp(b.dist, 180, 900), el: clamp(b.el, 30, 52) }, 1200);
}
/** Down to the street below, on foot. False where nobody can stand */
export function land(rig, calm) {
  const k = rig.walk, f = k.drone, { w } = rig, p = rig.stand(f.x, f.y); if (!p) return false; const from = { eye: [...w.eye], fov: w.e.cam.fov }; rig.free(); Object.assign(k, { drone: null, x: p[0], y: p[1], z: w.gz(p[0], p[1]), up: null, yaw: f.yaw / D, pitch: 0, k: calm ? 1 : 0, from }); rig.vw = null; rig.cb.walk?.(true); return true;
}
