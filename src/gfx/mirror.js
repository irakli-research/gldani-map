// What still water mirrors: hills, blocks, trees and reeds, drawn once more from below the surface into a small picture.
// Only what stands on layer 1 is drawn, only for the lake in view, and only when one looks at it from low enough to see more than the water itself.
import * as THREE from 'three';
import { U } from './common.js';

/** Puts a drawable among the things that water mirrors */
export const mirrored = (m) => { m.layers.enable(1); return m; };

export class Mirror {
  constructor(share) {
    this.share = share; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    const c = (this.cam = new THREE.PerspectiveCamera()); c.matrixAutoUpdate = c.matrixWorldAutoUpdate = false; c.layers.set(1); this.vp = new THREE.Matrix4(); this.z = null; this.n = 0; this.last = new THREE.Matrix4();
  }
  /** z: height of the water to mirror in, null for none */
  aim(z) { if (z !== this.z) this.n = 0; this.z = z; }
  draw(e) {
    if (this.z === null) return; const still = this.last.equals(e.vp); if (this.n && !e.dirty && this.n++ % (still ? 9 : e.scale < 0.8 ? 4 : 2)) return; this.last.copy(e.vp); this.n = 1; const { cam: c, rt } = this, z = this.z, w = Math.max(Math.round(e.W * e.dpr * this.share), 2), h = Math.max(Math.round(e.H * e.dpr * this.share), 2); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    // the camera turned over at the surface; the picture is turned over sideways too, so that faces keep their fronts
    c.matrixWorldInverse.copy(e.cam.matrixWorldInverse).multiply(new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 2 * z, 0, 0, 0, 1)); c.matrixWorld.copy(c.matrixWorldInverse).invert(); c.projectionMatrix.copy(e.cam.projectionMatrix); const inv = new THREE.Matrix4().copy(c.projectionMatrix); for (const i of [0, 4, 8, 12]) inv.elements[i] *= -1; inv.multiply(c.matrixWorldInverse).invert();
    // the near plane is laid into the surface: nothing below it may stand in the way
    const P = c.projectionMatrix.elements, q = new THREE.Vector4(0, 0, 1, -(z - 0.05)).applyMatrix4(new THREE.Matrix4().copy(c.matrixWorld).transpose()), s = new THREE.Vector4((Math.sign(q.x) + P[8]) / P[0], (Math.sign(q.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); q.multiplyScalar(2 / q.dot(s)); P[2] = q.x; P[6] = q.y; P[10] = q.z + 1; P[14] = q.w; for (const i of [0, 4, 8, 12]) P[i] = -P[i]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const { r, sky } = e, keep = [U.uVP.value.clone(), U.uCam.value.clone(), sky.du.uInv.value.clone(), sky.du.uSunDisc.value.clone(), U.uPx.value]; U.uVP.value.copy(this.vp); U.uCam.value.set(keep[1].x, keep[1].y, 2 * z - keep[1].z); sky.du.uSunDisc.value.set(0, 0, 0); U.uPx.value /= this.share;
    sky.du.uInv.value.copy(inv); /* directions for the sky, without the tilted near plane */ r.setRenderTarget(rt); r.setClearColor(0, 1); r.clear(); for (const w of e.cold) { w.mask = w.m.layers.mask; w.m.layers.mask = 0; } /* what still waits for its shaders stays out of the mirror too */ r.render(e.scene, c); for (const w of e.cold) w.m.layers.mask = w.mask; U.uVP.value.copy(keep[0]); U.uCam.value.copy(keep[1]); sky.du.uInv.value.copy(keep[2]); sky.du.uSunDisc.value.copy(keep[3]); U.uPx.value = keep[4];
  }
}
