// What still water mirrors: hills, blocks, trees and reeds, drawn once more from below the surface into a small picture. Wet streets have a mirror of their own (gfx/wet.js),
// which also shows what stands on layer 2 (cars, lamps, shops, people) and leans as the street does.
// Only what stands on layer 1 is drawn, only for the lake in view, and only when one looks at it from low enough to see more than the water itself.
import * as THREE from 'three';
import { U } from './common.js';

/** Pieces in which the mirror of a street is drawn, the layer that marks the one in hand, and the share of its picture that the view fills */
const PARTS = 4, PIECE = 5; export const WIDE = 0.92;
const M4 = new THREE.Matrix4(), held = () => ({ vp: new THREE.Matrix4(), inv: new THREE.Matrix4(), eye: new THREE.Vector3(), disc: new THREE.Vector3() });

/** Puts a drawable among the things that water mirrors */
export const mirrored = (m) => { m.layers.enable(1); return m; };

/** Puts a drawable among the things that a wet street mirrors besides those */
export const onStreet = (m) => { m.layers.enable(2); return m; };

export class Mirror {
  /** share: size of the picture against the screen's; street: also layer 2; rest: every how many pictures the one of a lake is drawn anew while the view stands still */
  constructor(share, street = false, rest = 9) {
    this.share = share; this.rest = rest; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const c = (this.cam = new THREE.PerspectiveCamera()); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.layers.set(1); if (street) c.layers.enable(2); this.vp = new THREE.Matrix4(); this.z = null; this.lean = [0, 0, 1]; this.n = 0; this.last = new THREE.Matrix4();
    this.street = street; this.now = held(); this.was = held(); this.at = 0; this.list = []; this.cost = []; this.cut = []; this.eye = new THREE.Vector3(); this.sight = new THREE.Vector3(); this.dir = new THREE.Vector3(); this.high = 0;
  }
  /** z: height of the water to mirror in, null for none */
  aim(z) { if (z !== this.z) this.n = 0; this.z = z; }
  /** A leaning surface through a point, by its upright; null for none. It follows the view, so a new place does not by itself ask for a new picture */
  lay(p, n) { if (!p) { this.z = null; return; } if (this.z === null) this.n = this.at = 0; this.lean = n; this.z = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]; }
  draw(e, all) {
    if (this.z === null) return; if (this.street) return this.piece(e, all);
    const still = this.last.equals(e.vp); if (this.n && (!e.dirty || e.film) && this.n++ % (e.film ? 3 : still ? this.rest : e.scale < 0.8 ? 4 : 2)) return; this.last.copy(e.vp); this.n = 1; this.size(e, this.rt); this.place(e); this.paint(e, this.rt, true); this.vp.copy(this.now.vp);
  }
  size(e, rt) { const w = Math.max(Math.round(e.W * e.dpr * this.share), 2), h = Math.max(Math.round(e.H * e.dpr * this.share), 2); if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); return true; } return false; }
  /** The mirror of a street needs a third of the time of a whole picture. Drawn at once it makes every second or third picture late, and cars and people jerk; so it is drawn in PARTS pieces, one for each picture, into a second buffer, and shown when it is whole. It is drawn a little wider than the view, for what a turn brings into sight meanwhile */
  piece(e, all) {
    const c = this.cam, s = this.now, a = e.cam.position; if (!this.back) this.back = this.rt.clone(); const jump = !this.n || a.distanceTo(this.eye) > 3 + this.high * 0.25 || e.cam.getWorldDirection(this.dir).dot(this.sight) < 0.98;
    if (this.size(e, this.back) || jump || all) this.at = 0; const whole = all || jump;
    if (!this.at) { this.n = 1; this.eye.copy(a); this.high = Math.abs(this.lean[0] * a.x + this.lean[1] * a.y + this.lean[2] * a.z - this.z); this.sight.copy(e.cam.getWorldDirection(this.dir)); this.place(e, WIDE); this.sort(e, c.layers.mask); }
    for (const w of e.cold) if (w.m.layers.isEnabled(PIECE)) w.m.layers.disable(PIECE); const { list, cut } = this, from = whole ? 0 : cut[this.at], to = whole ? list.length : cut[this.at + 1], keep = c.layers.mask; for (let i = from; i < to; i++) list[i].layers.enable(PIECE); c.layers.set(PIECE);
    const last = whole || this.at === PARTS - 1; this.back.texture.generateMipmaps = last; this.paint(e, this.back, whole || !this.at); c.layers.mask = keep; for (let i = from; i < to; i++) list[i].layers.disable(PIECE);
    if (!last) { this.at++; return; } this.at = 0; list.length = 0; const b = this.back; this.back = this.rt; this.rt = b; this.vp.copy(s.vp); this.shown?.(b.texture);
  }
  /** What is mirrored, in the order in which it is drawn, cut into pieces that take about as long */
  sort(e, mask) {
    const L = this.list, C = this.cost; L.length = 0; for (const m of e.scene.children) if (m.isMesh && m.visible && m.layers.mask & mask && !e.holes.has(m) && !e.cold.some((w) => w.m === m)) L.push(m); L.sort((a, b) => a.material.transparent - b.material.transparent || a.renderOrder - b.renderOrder);
    let sum = 0; C.length = 0; for (const { geometry: g } of L) { const n = ((g.index || g.attributes.position)?.count || 0) * (g.isInstancedBufferGeometry && Number.isFinite(g.instanceCount) ? g.instanceCount : 1); C.push((sum += 1 + n / 45000)); }
    this.cut[0] = 0; for (let k = 1, i = 0; k <= PARTS; k++) { while (i < L.length && (k === PARTS || C[i] <= (sum * k) / PARTS)) i++; this.cut[k] = i; }
  }
  /** The camera turned over at the surface. wide: share of the picture that the view itself fills */
  place(e, wide = 1) {
    const { cam: c, now } = this, z = this.z, [a, b, d] = this.lean;
    // the picture is turned over sideways too, so that faces keep their fronts
    c.matrixWorldInverse.copy(e.cam.matrixWorldInverse).multiply(M4.set(1 - 2 * a * a, -2 * a * b, -2 * a * d, 2 * a * z, -2 * a * b, 1 - 2 * b * b, -2 * b * d, 2 * b * z, -2 * a * d, -2 * b * d, 1 - 2 * d * d, 2 * d * z, 0, 0, 0, 1)); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.projectionMatrix.copy(e.cam.projectionMatrix); if (wide !== 1) for (const i of [0, 1, 4, 5, 8, 9, 12, 13]) c.projectionMatrix.elements[i] *= wide; const inv = now.inv.copy(c.projectionMatrix); for (const i of [0, 4, 8, 12]) inv.elements[i] *= -1; inv.multiply(c.matrixWorldInverse).invert();
    // the near plane is laid into the surface: nothing below it may stand in the way
    const P = c.projectionMatrix.elements, q = new THREE.Vector4(a, b, d, -(z - 0.05)).applyMatrix4(M4.copy(c.matrixWorld).transpose()), s = new THREE.Vector4((Math.sign(q.x) + P[8]) / P[0], (Math.sign(q.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); q.multiplyScalar(2 / q.dot(s)); P[2] = q.x; P[6] = q.y; P[10] = q.z + 1; P[14] = q.w; for (const i of [0, 4, 8, 12]) P[i] = -P[i]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); now.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const { x, y, z: h } = e.cam.position, k = 2 * (z - x * a - y * b - h * d); now.eye.set(x + a * k, y + b * k, h + d * k);
  }
  paint(e, rt, clear) {
    const { r, sky } = e, { now, was } = this; was.vp.copy(U.uVP.value); was.eye.copy(U.uCam.value); was.inv.copy(sky.du.uInv.value); was.disc.copy(sky.du.uSunDisc.value); const px = U.uPx.value; U.uVP.value.copy(now.vp); U.uCam.value.copy(now.eye); this.begin?.(); sky.du.uSunDisc.value.set(0, 0, 0); U.uPx.value /= this.share;
    sky.du.uInv.value.copy(now.inv); /* directions for the sky, without the tilted near plane */ r.setRenderTarget(rt); if (clear) { r.setClearColor(0, 1); r.clear(); } for (const m of e.holes) { m.userData.mask = m.layers.mask; m.layers.mask = 0; } for (const w of e.cold) { w.mask = w.m.layers.mask; w.m.layers.mask = 0; } /* what still waits for its shaders stays out of the mirror too */ r.render(e.scene, this.cam); for (const w of e.cold) w.m.layers.mask = w.mask; for (const m of e.holes) m.layers.mask = m.userData.mask; U.uVP.value.copy(was.vp); U.uCam.value.copy(was.eye); sky.du.uInv.value.copy(was.inv); sky.du.uSunDisc.value.copy(was.disc); U.uPx.value = px; this.end?.();
  }
}
