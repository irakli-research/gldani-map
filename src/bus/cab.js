// The inside of the bus one rides in, as a part of the world. It is made when somebody first gets into a bus of its kind, stands where the ride says and is drawn only from within.
import * as THREE from 'three';
import { U, geometry, material, pass, plain, QUAD, HEAD, LIGHT } from '../gfx/common.js';
import { cabin } from './form.js';
import { VS, FS, GLASS_FS, SIDE_FS, SIDE_VS } from './look.js';

/** Where the walls of a cabin are open, a row for each half and side: red the opening, green whether it is a door */
export function holes(parts, W = 512) {
  const d = new Uint8Array(W * 4 * 2); parts.forEach((P, k) => [P.left, [...P.right, ...P.doors.map(([x, q]) => [x - q / 2 + 0.05, x + q / 2 - 0.05, 1])]].forEach((list, s) => { for (let i = 0; i < W; i++) { const x = P.x0 + ((P.x1 - P.x0) * (i + 0.5)) / W, w = ((P.x1 - P.x0) / W) * 0.5, h = list.find(([a, b]) => x > a - w && x < b + w), j = ((k * 2 + s) * W + i) * 2; if (h) { const c = Math.min(Math.max(Math.min(x - h[0], h[1] - x) / (2 * w) + 0.5, 0), 1); d[j] = 255 * c; d[j + 1] = h[2] ? 255 : 0; } } })); return { d, W, H: 4 };
}
/** A frame of the bus: place, heading a, nose up by p, leaning by r. Columns of a matrix without the place: ahead, left, up */
export function frame(a, p = 0, r = 0) { const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p), f = [ca * cp, sa * cp, sp], l0 = [-sa, ca, 0], u0 = [-ca * sp, -sa * sp, cp], cr = Math.cos(r), sr = Math.sin(r), l = l0.map((v, i) => v * cr + u0[i] * sr), u = u0.map((v, i) => v * cr - l0[i] * sr); return [f, l, u]; }
/** A spot of the bus in the world: q {x, y, z, a, p, r} */
export const world = (q, [x, y, z]) => { const [f, l, u] = frame(q.a, q.p, q.r); return [q.x + f[0] * x + l[0] * y + u[0] * z, q.y + f[1] * x + l[1] * y + u[1] * z, q.z + f[2] * x + l[2] * y + u[2] * z]; };

export class Cab {
  constructor(e, w) { this.e = e; this.w = w; this.made = {}; this.ride = null; }
  /** The meshes and numbers of one kind */
  make(kind) {
    if (this.made[kind]) return this.made[kind]; const C = cabin(kind), { e } = this, H = holes(C.parts), t = new THREE.DataTexture(H.d, H.W, H.H, THREE.RGFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; const n = C.parts.length, two = (f) => new Float32Array([...f(C.parts[0]), ...f(C.parts[n - 1])]);
    this.side ??= new THREE.WebGLRenderTarget(16, 4, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); const u = { uNearVP: { value: new THREE.Matrix4() }, uPart: { value: new Float32Array(32) }, uJoint: { value: new THREE.Vector2(C.parts[0].x0, C.parts[n - 1].x1) }, uSide: { value: this.side.texture }, uHoles: { value: t }, uBox: { value: two((P) => [P.W, P.sill, P.top, P.ceil]) }, uSpan: { value: two((P) => [P.x0, P.x1, P.floor, P.nose ? 1 : 0]) }, uGlow: { value: new THREE.Vector3() }, uGain: { value: 1 }, uSigns: this.w.fleet.signs, uRow: { value: -1 }, uRain: { value: new THREE.Vector2() } };
    const at = (g) => geometry({ position: [g.pos, 3], aN: [g.nor, 3], aU: [g.use, 4] }, g.idx), meshes = [e.add(at(C.solid), material(VS, FS, u, { side: THREE.DoubleSide }), { order: -8, cull: false }), e.add(at(C.glass), material(VS, GLASS_FS, u, { side: THREE.DoubleSide, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false }), { order: 95, cull: false })];
    const side = plain(HEAD + SIDE_VS, HEAD + LIGHT + SIDE_FS, null, { depthTest: false, depthWrite: false, blending: THREE.NoBlending, defines: { TIER: 0 } }); side.uniforms = { ...meshes[0].material.uniforms }; for (const m of meshes) e.show(m, false); return (this.made[kind] = { ...C, u, meshes, side });
  }
  /** Is everything ready to be shown? The graphics card may still be building the shaders */
  get ready() { const m = this.ride && this.made[this.ride.kind]; return !!m && m.meshes.every((q) => q.layers.isEnabled(0)); }
  /** r: the ride that begins, or null when it ends */
  take(r) { if (this.ride && this.ride !== r) for (const m of this.made[this.ride.kind]?.meshes || []) this.e.show(m, false); this.ride = r; if (r) r.cabin = this.make(r.kind); this.e.dirty = true; }
  update() {
    const r = this.ride; if (!r) return; const { e } = this, { u, meshes, side, parts } = r.cabin, on = r.inside; for (const m of meshes) if (m.visible !== on) e.show(m, on); if (!on) return; const c = e.cam, eye = this.w.eye, V = c.matrixWorldInverse.elements, M = u.uNearVP.value; M.copy(c.matrixWorldInverse); M.elements[12] = M.elements[13] = M.elements[14] = 0; M.premultiply(c.projectionMatrix); void V;
    r.at.forEach((q, i) => { const [f, l, t] = frame(q.a, q.p, q.r); u.uPart.value.set([...f, 0, ...l, 0, ...t, 0, q.x - eye[0], q.y - eye[1], q.z - eye[2], 1], i * 16); }); if (parts.length < 2) u.uPart.value.copyWithin(16, 0, 16);
    const night = U.uNight.value, dull = Math.min(Math.max(1 - (U.uSunCol.value.y * Math.max(U.uSunDir.value.z, 0)) * 3, 0), 1), x = 0.66 / U.uExpo.value; u.uGlow.value.set(1, 0.97, 0.9).multiplyScalar(x * (0.05 * dull + 0.68 * night)); u.uGain.value = 1 + 1.25 * (1 - night); u.uRow.value = r.row; u.uRain.value.set(this.w.wx?.rain > 0.05 ? Math.min(0.25 + this.w.wx.rain * 0.12, 1) : 0, r.v || 0);
    if (!e.lost) { const back = e.r.getRenderTarget(); pass(e.r, side, this.side); e.r.setRenderTarget(back); } e.dirty = true;
  }
}
void QUAD;
