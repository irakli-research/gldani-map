// Three nested sun shadow maps around the place the camera looks at. A map is redrawn only when it is no longer valid,
// so a still or slowly moving view costs next to nothing. What moves by itself (cars, buses, animals, people) is drawn every frame on a copy of the two nearer maps.
import * as THREE from 'three';
import { U } from './common.js';

export class Shadows {
  constructor(size) {
    this.size = size; this.cam = new THREE.Camera(); this.vp = { value: new THREE.Matrix4() }; this.right = { value: new THREE.Vector3() }; this.upv = { value: new THREE.Vector3() }; this.index = { value: 0 }; this.scene = new THREE.Scene(); this.c = [0, 1, 2].map((i) => {
      const make = () => { const t = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(size, size, { depthTexture: t, generateMipmaps: false, format: THREE.RedFormat }); }, rt = make(); U[`uSh${i}`].value = rt.depthTexture; return { rt, still: i < 2 ? make() : rt, key: '', x: 1e9, y: 0, r: 0, i, had: false };
    }); this.culler = new THREE.Frustum(); this.drawn = 0;
  }
  invalidate() { for (const c of this.c) c.key = ''; }
  /** Copies the depth of what stands still */
  copy(r, a, b) { const g = r.getContext(), S = r.state, F = (t) => r.properties.get(t).__webglFramebuffer; r.setRenderTarget(b); S.bindFramebuffer(g.READ_FRAMEBUFFER, F(a)); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, F(b)); g.blitFramebuffer(0, 0, this.size, this.size, 0, 0, this.size, this.size, g.DEPTH_BUFFER_BIT, g.NEAREST); S.bindFramebuffer(g.READ_FRAMEBUFFER, null); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, null); r.setRenderTarget(null); }
  /** focus: [x, y, z] looked at, r: radius that matters for the nearest map, moving: the view is on the move */
  update(renderer, focus, r, moving, whole) {
    const S = U.uSunDir.value, sun = U.uSunCol.value.y > 1e-4; if (!sun && this.drawn) return; const L = [S.x, S.y, S.z], h = Math.hypot(L[0], L[1]) || 1e-6, a = h < 0.02 ? [1, 0, 0] : [-L[1] / h, L[0] / h, 0], b = [L[1] * a[2] - L[2] * a[1], L[2] * a[0] - L[0] * a[2], L[0] * a[1] - L[1] * a[0]], sk = L.map((v) => v.toFixed(3)).join();
    const step = (v) => 1.3 ** Math.ceil(Math.log(v) / Math.log(1.3)), R = [step(r), step(Math.min(Math.max(r * 4, 240), whole.r)), whole.r];
    for (const c of this.c) {
      const cen = c.i === 2 ? whole : { x: focus[0], y: focus[1], z: focus[2] }, rad = R[c.i], key = `${sk}|${rad.toFixed(1)}`, off = Math.hypot(cen.x - c.x, cen.y - c.y, (cen.z - c.z) * 0.5); if (c.i === 1 && rad >= whole.r * 0.95 && c.key === key + 'w') continue;
      const old = key !== c.key || off >= rad * (moving ? 0.07 : 0.14), live = c.i < 2 ? this.scene.children.filter((o) => o.userData.live && o.userData.on !== false && o.userData.maps[c.i]) : []; if (!old && !live.length && !c.had) continue; if (old) { c.x = cen.x; c.y = cen.y; c.z = cen.z; } c.key = key; c.had = live.length > 0; const w = rad * (c.i === 2 ? 1 : 1.16), texel = (2 * w) / this.size, D = rad + (c.i === 2 ? 900 : 620);
      const p = Math.round((c.x * a[0] + c.y * a[1]) / texel) * texel, q = Math.round((c.x * b[0] + c.y * b[1] + c.z * b[2]) / texel) * texel, d = c.x * L[0] + c.y * L[1] + c.z * L[2], m = U.uShM.value[c.i];
      m.set(a[0] / w, a[1] / w, a[2] / w, -p / w, b[0] / w, b[1] / w, b[2] / w, -q / w, -L[0] / D, -L[1] / D, -L[2] / D, d / D, 0, 0, 0, 1); U.uShT.value.setComponent(c.i, texel * 0.9);
      this.vp.value.copy(m); this.right.value.set(...a); this.upv.value.set(...b); this.index.value = c.i; this.cam.projectionMatrix.copy(m); this.cam.projectionMatrixInverse.copy(m).invert(); if (old) { renderer.setRenderTarget(c.still); renderer.clear(); for (const o of this.scene.children) if (o.userData.maps) o.visible = o.userData.on !== false && !o.userData.live && o.userData.maps[c.i]; renderer.render(this.scene, this.cam); this.drawn++; }
      if (c.i < 2) { this.copy(renderer, c.still, c.rt); if (live.length) { renderer.setRenderTarget(c.rt); for (const o of this.scene.children) o.visible = false; for (const o of live) o.visible = true; renderer.render(this.scene, this.cam); } }
    } renderer.setRenderTarget(null);
  }
}
