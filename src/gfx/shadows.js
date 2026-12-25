// Three nested sun shadow maps around the place the camera looks at. A map is redrawn only when it is no longer valid,
// so a still or slowly moving view costs next to nothing; the nearest one follows moving vehicles every frame.
import * as THREE from 'three';
import { U } from './common.js';

export class Shadows {
  constructor(size) {
    this.size = size; this.cam = new THREE.Camera(); this.vp = { value: new THREE.Matrix4() }; this.right = { value: new THREE.Vector3() }; this.upv = { value: new THREE.Vector3() }; this.index = { value: 0 }; this.scene = new THREE.Scene(); this.c = [0, 1, 2].map((i) => {
      const t = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; const rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: t, generateMipmaps: false, format: THREE.RedFormat }); U[`uSh${i}`].value = t; return { rt, key: '', x: 1e9, y: 0, r: 0, i };
    }); this.culler = new THREE.Frustum(); this.drawn = 0;
  }
  invalidate() { for (const c of this.c) c.key = ''; }
  /** focus: [x, y, z] looked at, r: radius that matters for the nearest map, moving: vehicles are near */
  update(renderer, focus, r, moving, whole) {
    const S = U.uSunDir.value, sun = U.uSunCol.value.y > 1e-4; if (!sun && this.drawn) return; const L = [S.x, S.y, S.z], h = Math.hypot(L[0], L[1]) || 1e-6, a = h < 0.02 ? [1, 0, 0] : [-L[1] / h, L[0] / h, 0], b = [L[1] * a[2] - L[2] * a[1], L[2] * a[0] - L[0] * a[2], L[0] * a[1] - L[1] * a[0]], sk = L.map((v) => v.toFixed(3)).join();
    const step = (v) => 1.3 ** Math.ceil(Math.log(v) / Math.log(1.3)), R = [step(r), step(Math.min(r * 4, whole.r)), whole.r];
    for (const c of this.c) {
      const cen = c.i === 2 ? whole : { x: focus[0], y: focus[1], z: focus[2] }, rad = R[c.i], key = `${sk}|${rad.toFixed(1)}`, off = Math.hypot(cen.x - c.x, cen.y - c.y, (cen.z - c.z) * 0.5); if (c.i === 1 && rad >= whole.r * 0.95 && c.key === key + 'w') continue;
      if (key === c.key && off < rad * 0.14 && !(c.i === 0 && moving)) continue; if (key !== c.key || off >= rad * 0.14) { c.x = cen.x; c.y = cen.y; c.z = cen.z; } c.key = key; const w = rad * (c.i === 2 ? 1 : 1.16), texel = (2 * w) / this.size, D = rad + (c.i === 2 ? 900 : 620);
      const p = Math.round((c.x * a[0] + c.y * a[1]) / texel) * texel, q = Math.round((c.x * b[0] + c.y * b[1] + c.z * b[2]) / texel) * texel, d = c.x * L[0] + c.y * L[1] + c.z * L[2], m = U.uShM.value[c.i];
      m.set(a[0] / w, a[1] / w, a[2] / w, -p / w, b[0] / w, b[1] / w, b[2] / w, -q / w, -L[0] / D, -L[1] / D, -L[2] / D, d / D, 0, 0, 0, 1); U.uShT.value.setComponent(c.i, texel * 0.9);
      this.vp.value.copy(m); this.right.value.set(...a); this.upv.value.set(...b); this.index.value = c.i; this.cam.projectionMatrix.copy(m); this.cam.projectionMatrixInverse.copy(m).invert(); renderer.setRenderTarget(c.rt); renderer.clear(); for (const o of this.scene.children) if (o.userData.maps) o.visible = o.userData.on !== false && o.userData.maps[c.i]; renderer.render(this.scene, this.cam); this.drawn++;
    } renderer.setRenderTarget(null);
  }
}
