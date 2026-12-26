// The bicycle one rides through the streets on: its parts, the person on it, its small screen and its lamp.
import * as THREE from 'three';
import { HEAD, U, geometry, material, plain } from '../gfx/common.js';
import { HOME } from '../world/own.js';
import { BONES } from '../people/rig.js';
import { loadRider } from '../data.js';
import { lerp, smooth } from '../util.js';
import { AXIS, BB, BELL, FRONT, PARTS, PIVOT, R, REAR, build } from './form.js';
import { BIKE_DEPTH, BIKE_FS, BIKE_VS, RIDER_DEPTH, RIDER_FS, RIDER_VS } from './look.js';
import { Rider, pedal } from './pose.js';
import { Sound } from './sound.js';

const M4 = THREE.Matrix4, V3 = THREE.Vector3, at = (p) => new M4().makeTranslation(...p), about = (p, d, a) => at(p).multiply(new M4().makeRotationAxis(new V3(...d), a)).multiply(at(p.map((v) => -v)));
const rows = (o, k, m) => { const e = m.elements; for (let r = 0; r < 3; r++) o.set([e[r], e[4 + r], e[8 + r], e[12 + r]], (k * 3 + r) * 4); };

/** The picture on the small computer */
class Screen {
  constructor() { const c = (this.c = document.createElement('canvas')); c.width = 192; c.height = 288; this.g = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.NoColorSpace; this.t.anisotropy = 4; this.key = ''; }
  draw({ v, gear, trip, clock, unit }) {
    const n = String(Math.round(v)), km = (trip / 1000).toFixed(trip < 1e5 ? 2 : 1), key = [n, gear, km, clock, unit].join(); if (key === this.key) return; this.key = key; const g = this.g, f = (w, s) => `${w} ${s}px 'Noto Sans Georgian', sans-serif`; g.fillStyle = '#0b0f10'; g.fillRect(0, 0, 192, 288); g.textBaseline = 'alphabetic';
    g.fillStyle = '#9fb3b6'; g.font = f(600, 26); g.textAlign = 'left'; g.fillText(clock, 14, 36); g.fillStyle = '#f2f7f7'; g.font = f(700, 118); g.textAlign = 'right'; g.fillText(n, 178, 150); g.fillStyle = '#9fb3b6'; g.font = f(500, 24); g.fillText(unit[0], 178, 182); for (let i = 1; i <= 5; i++) { g.fillStyle = i <= gear ? '#39c1b4' : '#27383b'; g.fillRect(14 + (i - 1) * 34, 214 - i * 3, 26, 8 + i * 3); } g.fillStyle = '#f2f7f7'; g.font = f(600, 34); g.textAlign = 'left'; g.fillText(km, 14, 268); g.fillStyle = '#9fb3b6'; g.font = f(500, 24); g.textAlign = 'right'; g.fillText(unit[1], 178, 268); this.t.needsUpdate = true;
  }
}

export class Bike {
  constructor(e, w = {}) { this.e = e; this.w = w; this.on = false; this.ride = null; this.unit = ['km/h', 'km']; this.P = new Float32Array(PARTS.length * 12); this.B = new Float32Array(BONES.length * 12); this.base = new M4(); this.warm = null; }
  load() { return (this.p ??= Promise.all([loadRider(), this.picture('./data/rider.webp', true), this.picture('./data/rider-n.webp')]).then((a) => this.make(...a)).catch((x) => { console.warn('bike', x); this.p = null; throw x; })); }
  async picture(url, colour) { const b = await fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.blob(); }), k = this.e.level < 2 && colour ? 0.5 : 1, i = await createImageBitmap(b, k < 1 ? { resizeWidth: 1536, resizeHeight: 1024, resizeQuality: 'high', colorSpaceConversion: 'none' } : { colorSpaceConversion: 'none' }), t = new THREE.Texture(i); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = this.e.level ? 8 : 2; t.needsUpdate = true; return t; }
  make(m, pic, rel) {
    const { e } = this, near = { value: new M4() }, dbl = { side: THREE.DoubleSide }; this.near = near; this.screen = new Screen(); const u = (this.u = { uP: { value: this.P }, uEyeP: near, uGo: { value: new THREE.Vector4(0, 0, 0, 1) }, uScreen: { value: this.screen.t }, uHold: { value: [new THREE.Vector4(), new THREE.Vector4()] } }), q = build(e.level > 1);
    this.frame = e.add(geometry({ position: [q.pos, 3], aN: [q.nor, 4, true], aCol: [q.col, 4], aUv: [q.uv, 2], aPart: [q.part, 1] }, q.idx), material(BIKE_VS(false), BIKE_FS, u, dbl), { depth: plain(HEAD + BIKE_VS(true), BIKE_DEPTH, { ...e.depthUniforms(), ...u }, dbl), maps: [true, false, false], order: -5, cull: false, live: true });
    const r = (this.r = { uB: { value: this.B }, uEyeP: near, uPic: { value: pic }, uRel: { value: rel }, uCutZ: (this.cutZ = { value: 1.12 }), uIn: { value: 0 }, uHouse: { value: new THREE.Vector4(0, 0, -1e4, 0) }, uHome: HOME }), g = geometry({ position: [m.pos, 3, true], aN: [m.nor, 4, true], aU: [m.uv, 2, true], aW: [m.bw, 4, true], aK: [m.kind, 4] }, m.idx); g.setAttribute('aB', Object.assign(new THREE.BufferAttribute(m.bi, 4), { gpuType: THREE.IntType }));
    this.idx = m.idx; this.cut = m.cut; this.body = e.add(g, material(RIDER_VS(false), RIDER_FS, r, dbl), { depth: plain(HEAD + RIDER_VS(true), RIDER_DEPTH, { ...e.depthUniforms(), ...r }, dbl), maps: [true, false, false], order: -5, cull: false, live: true }); this.rider = new Rider(m.joint, m.tail); this.dress(this.warm ?? false); this.show(this.on);
  }
  /** Jacket or T-shirt */
  dress(warm) { if (this.warm === warm && this.has) return; this.warm = warm; if (!this.body) return; this.has = true; const [a, b] = this.cut, I = this.idx, L = warm ? [I.subarray(0, a), I.subarray(a + b)] : [I.subarray(0, a + b)], n = L.reduce((s, q) => s + q.length, 0), o = new Uint32Array(n); let k = 0; for (const q of L) { o.set(q, k); k += q.length; } this.body.geometry.setIndex(new THREE.BufferAttribute(o, 1)); }
  show(on) { this.on = on; if (!this.frame) return; this.e.show(this.frame, on); this.e.show(this.body, on); }
  /** r: the ride that begins, or null when one gets off */
  take(r) { this.ride = r; if (r) this.load().catch(() => (this.retry = performance.now() + 2e4)); else { this.lamp(null, 0); this.sound?.stop(); } this.show(!!r); this.e.dirty = true; }
  update(w, t) {
    const r = this.ride, dt = Math.min((t - (this.t ?? t)) / 1000, 0.1); this.t = t; this.sound ??= new Sound(w.dogs?.voice); this.sound.update(r, U.uWet.value); if (!r) return; if (!this.frame) { if (!this.p && t > (this.retry || 0)) this.load().catch(() => (this.retry = performance.now() + 2e4)); return; } const T = w.wx?.temp ?? 5 + 20 * U.uSummer.value; if (this.worn !== r) { this.worn = r; this.dress(T > (this.warm ? 15 : 17)); }
    const h = new Date(+w.date + 144e5), n = (v) => String(v).padStart(2, '0'); r.show = { v: r.kmh, gear: r.gear, trip: r.trip, clock: `${n(h.getUTCHours())}:${n(h.getUTCMinutes())}`, unit: this.unit }; this.cutZ.value = lerp(1.12, 1.6, w.view.deep || 0); this.pose(r, w.eye, dt); this.e.dirty = true;
  }
  /** m: what Ride works out; eye: where the camera is; dt seconds */
  pose(m, eye, dt) {
    if (!this.frame) return; const { e, P, B } = this, X = [1, 0, 0]; e.show(this.frame, this.on); e.show(this.body, this.on);
    const base = this.base.makeTranslation(m.x - eye[0], m.y - eye[1], m.z - eye[2]).multiply(new M4().makeRotationZ(-m.yaw)).multiply(new M4().makeRotationX(m.pitch)).multiply(new M4().makeRotationY(m.lean)), put = (n, q) => rows(P, PARTS.indexOf(n), base.clone().multiply(q)), st = about(AXIS.p, AXIS.d, -m.steer), roll = -(m.way / R) % 6.28319;
    put('frame', new M4()); put('steer', st); put('front', st.clone().multiply(about(FRONT, X, roll))); put('back', about(REAR, X, roll)); put('crank', about(BB, X, -m.crank)); for (const [n, s] of [['pedalL', -1], ['pedalR', 1]]) { const p = pedal(s, m.crank); put(n, at([0, p[1], p[2]]).multiply(new M4().makeRotationX(-0.07 - 0.1 * Math.sin(m.crank * s) * m.push))); }
    const press = this.rider.ease; for (const [n, s] of [['leverL', -1], ['leverR', 1]]) put(n, st.clone().multiply(at([s * PIVOT[0], PIVOT[1], PIVOT[2]])).multiply(new M4().makeRotationZ(-s * press.brake * 0.17))); put('bell', st.clone().multiply(at([BELL[0] + 0.004, BELL[1] - 0.0005, BELL[2] - 0.0105])).multiply(new M4().makeRotationZ(press.ring * 0.5))); put('shift', st.clone().multiply(at([0.162, 0.395, 1.031])).multiply(new M4().makeRotationZ(press.shift * 0.4)));
    const rig = this.rider.pose(m, dt); rig.write(B); { const b = base.elements, t = new Float64Array(12); for (let i = 0; i < BONES.length; i++) { const k = i * 12; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) t[r * 4 + c] = b[r] * B[k + c] + b[4 + r] * B[k + 4 + c] + b[8 + r] * B[k + 8 + c] + (c === 3 ? b[12 + r] : 0); B.set(t, k); } }
    // where the fingers darken the bar, in the axes of the bicycle
    for (const [i, s] of [[0, -1], [1, 1]]) this.u.uHold.value[i].set(s * 0.266, 0.376, 1.069, 0); const cam = e.cam; this.near.value.copy(cam.matrixWorldInverse); { const q = this.near.value.elements; q[12] = q[13] = q[14] = 0; } this.near.value.premultiply(cam.projectionMatrix);
    const night = U.uNight.value, G = this.u.uGo.value; G.set(smooth(3, 9, m.v), m.crank * 0.0845, lerp(0.02, 1, night), lerp(1.5, 0.35, night)); this.screen.draw(m.show); this.lamp(m, night);
  }
  /** The pool of light the lamp throws on the road */
  lamp(m, night) {
    const N = U.uNear.value[1], Y = this.w.yard, fire = Y?.on && Y.near < 60 && Y.heat.flame + Y.heat.ember > 0.05; if (night < 0.05 || fire) { if (this.lit) { this.lit = false; Y ? Y.place() : (N.w = 0); } return; } this.lit = true; // the place of a garden fire is free unless one burns close by
    const f = [Math.sin(m.yaw), Math.cos(m.yaw)], D = 3.6; N.set(m.x + f[0] * D, m.y + f[1] * D, m.z + 1.15, 7.5); U.uNearC.value[1].set(1.0, 0.94, 0.82).multiplyScalar(0.85 * night); }
}
