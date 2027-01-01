// Three nested sun shadow maps around the place the camera looks at. A map is redrawn only when it is no longer valid,
// so a still or slowly moving view costs next to nothing. What moves by itself (cars, buses, animals, people) is drawn every frame on a copy of the two nearer maps.
// A frame of the moving view redraws one map at most: a map that has to wait keeps its old picture with its old matrix, which is as right as it was a frame ago.
import * as THREE from 'three';
import { U } from './common.js';

export class Shadows {
  constructor(size, lean) {
    this.size = size; this.cam = new THREE.Camera(); this.vp = { value: new THREE.Matrix4() }; this.right = { value: new THREE.Vector3() }; this.upv = { value: new THREE.Vector3() }; this.index = { value: 0 }; this.scene = new THREE.Scene(); this.c = [0, 1, 2].map((i) => {
      const make = () => { const t = new THREE.DepthTexture(size, size, lean ? THREE.UnsignedShortType : THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; return new THREE.WebGLRenderTarget(size, size, { depthTexture: t, generateMipmaps: false, format: THREE.RedFormat }); }, rt = make(); U[`uSh${i}`].value = rt.depthTexture; return { rt, still: i < 2 ? make() : rt, key: '', x: 1e9, y: 0, r: 0, i, had: false, wait: 0, due: false, now: false, m: new THREE.Matrix4() };
    }); this.culler = new THREE.Frustum(); this.drawn = 0; this.sk = ''; this.pending = false; /* a map still waits for its redraw */ this.slack = 0.22; /* how far the view may move on, as a share of a map's reach, before that map is redrawn: one redraw costs about as much as the picture itself */
    // What moves by itself stands in a scene of its own: it is drawn into two maps in every frame, and must not make the renderer walk past thousands of things that stand still
    this.live = new THREE.Scene(); this.live.matrixWorldAutoUpdate = false; const rm = this.scene.remove.bind(this.scene); this.scene.remove = (...o) => { this.live.remove(...o); return rm(...o); }; // so `sh.scene.remove(twin)` finds a twin wherever it stands
  }
  /** Takes a drawable's twin for the shadow maps; live: it moves by itself */
  put(s, live) { (live ? this.live : this.scene).add(s); }
  invalidate() { for (const c of this.c) c.key = ''; }
  /** Copies the depth of what stands still */
  copy(r, a, b) { const g = r.getContext(), S = r.state, F = (t) => r.properties.get(t).__webglFramebuffer; r.setRenderTarget(b); S.bindFramebuffer(g.READ_FRAMEBUFFER, F(a)); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, F(b)); g.blitFramebuffer(0, 0, this.size, this.size, 0, 0, this.size, this.size, g.DEPTH_BUFFER_BIT, g.NEAREST); S.bindFramebuffer(g.READ_FRAMEBUFFER, null); S.bindFramebuffer(g.DRAW_FRAMEBUFFER, null); r.setRenderTarget(null); }
  /** focus: [x, y, z] looked at, r: radius that matters for the nearest map, moving: the view is on the move, most: how many maps may be redrawn in this call (all of them when the sun has moved or nothing is drawn yet) */
  update(renderer, focus, r, moving, whole, most = 3) {
    const S = U.uSunDir.value, sun = U.uSunCol.value.y > 1e-4; if (!sun && this.drawn) { this.pending = false; return; } const L = [S.x, S.y, S.z], h = Math.hypot(L[0], L[1]) || 1e-6, a = h < 0.02 ? [1, 0, 0] : [-L[1] / h, L[0] / h, 0], b = [L[1] * a[2] - L[2] * a[1], L[2] * a[0] - L[0] * a[2], L[0] * a[1] - L[1] * a[0]], sk = L.map((v) => v.toFixed(3)).join();
    const step = (v) => 1.3 ** Math.ceil(Math.log(v) / Math.log(1.3)), R = [step(r), Math.min(step(Math.max(r * 4, 240)), whole.r), whole.r]; let left = !this.drawn || sk !== this.sk || Math.hypot(focus[0] - this.c[0].x, focus[1] - this.c[0].y) >= this.c[0].r ? 3 : most; /* after a jump of the view nothing old is of use */ this.sk = sk; this.pending = false;
    // which maps are out of date, and which of them are drawn now: the one that has waited longest, the nearest among equals
    for (const c of this.c) { const cen = c.i === 2 ? whole : { x: focus[0], y: focus[1], z: focus[2] }, rad = R[c.i], key = `${sk}|${rad.toFixed(1)}`; c.due = key !== c.key || Math.hypot(cen.x - c.x, cen.y - c.y, (cen.z - c.z) * 0.5) >= rad * (moving ? this.slack : 0.14); c.now = false; if (!c.due) c.wait = 0; }
    for (; left > 0; left--) { let pick = null; for (const c of this.c) if (c.due && !c.now && (!pick || c.wait > pick.wait)) pick = c; if (!pick) break; pick.now = true; }
    for (const c of this.c) {
      const old = c.now; let live = 0; if (c.i < 2) for (const o of this.live.children) { const on = o.userData.on !== false && o.userData.maps[c.i]; o.visible = on; if (on) live++; } if (c.due && !old) { c.wait++; this.pending = true; }
      if (!old && !live && !c.had) continue; if (old) { const cen = c.i === 2 ? whole : { x: focus[0], y: focus[1], z: focus[2] }; c.x = cen.x; c.y = cen.y; c.z = cen.z; c.r = R[c.i]; c.key = `${sk}|${c.r.toFixed(1)}`; c.wait = 0; } c.had = live > 0; const rad = c.r, w = rad * (c.i === 2 ? 1 : 1.16), texel = (2 * w) / this.size, D = rad + (c.i === 2 ? 900 : 620);
      const p = Math.round((c.x * a[0] + c.y * a[1]) / texel) * texel, q = Math.round((c.x * b[0] + c.y * b[1] + c.z * b[2]) / texel) * texel, d = c.x * L[0] + c.y * L[1] + c.z * L[2], m = c.m;
      m.set(a[0] / w, a[1] / w, a[2] / w, -p / w, b[0] / w, b[1] / w, b[2] / w, -q / w, -L[0] / D, -L[1] / D, -L[2] / D, d / D, 0, 0, 0, 1); m.toArray(U.uShM.value, c.i * 16); U.uShT.value.setComponent(c.i, texel * 0.9);
      this.vp.value.copy(m); this.right.value.set(...a); this.upv.value.set(...b); this.index.value = c.i; this.cam.projectionMatrix.copy(m); this.cam.projectionMatrixInverse.copy(m).invert(); if (old) { renderer.setRenderTarget(c.still); renderer.clear(); for (const o of this.scene.children) if (o.userData.maps) o.visible = o.userData.on !== false && o.userData.maps[c.i]; renderer.render(this.scene, this.cam); this.drawn++; }
      if (c.i < 2) { this.copy(renderer, c.still, c.rt); if (live) { renderer.setRenderTarget(c.rt); renderer.render(this.live, this.cam); } }
    } renderer.setRenderTarget(null);
  }
}
