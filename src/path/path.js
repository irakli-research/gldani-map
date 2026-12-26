// Path tracing: while the view rests, light is followed from every pixel off walls, ground, trees and cars to the sky, the sun and the lamps,
// again and again, and the picture settles from the mean of all passes. As soon as anything moves, the map draws as always.
// Nothing here is loaded, and nothing is held on the graphics card, until the switch in the settings is turned on; phones have no switch.
import * as THREE from 'three';
import { U, pass, plain, tier } from '../gfx/common.js';
import { VEIL } from '../gfx/sky.js';
import { WIDE } from './scene.js';
import { relight, TRACE, FULL, MEAN2, MEAN, CALM, EYE, BLEND } from './shaders.js';
import { season } from '../world/season.js';

/** Passes after which a picture is done and the graphics card rests */
export const DONE = 256;
const FLAT = { depthTest: false, depthWrite: false, blending: THREE.NoBlending }, FLOAT = { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, HALF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
/** Evenly spread numbers: sample i in base b */
const spread = (i, b) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
export const able = (r) => !tier.lean && !!r.getContext().getExtension('EXT_color_buffer_float');

export class Path {
  constructor(world, base = new URL('./data/', document.baseURI).href) { this.w = world; this.e = world.e; this.base = base; this.n = 0; this.on = false; this.strips = 4; this.mats = new Map(); this.u = null; this.max = DONE; }
  /** Loads the shapes the first time; resolves when tracing can begin */
  async start() {
    this.on = true; if (this.u) return; this.ready ??= new Promise((ok, no) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onerror = (e) => { w.terminate(); no(new Error(e.message || 'worker')); }; w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data); }; w.postMessage({ base: this.base }); });
    let s; try { s = await this.ready; } catch (e) { this.ready = null; this.on = false; throw e; } this.ready = null; if (!this.on || this.u) return; this.make(s); await this.compile();
  }
  /** Turns it off and gives all its memory back */
  stop() { this.on = false; this.n = 0; if (!this.u) return; for (const t of this.tex) t.dispose(); for (const m of this.mats.values()) m?.dispose(); this.mats.clear(); for (const m of Object.values(this.m)) m.dispose(); this.free(); if (this.fence) this.e.r.getContext().deleteSync(this.fence); this.fence = null; this.u = null; this.e.sh.invalidate(); this.e.dirty = true; }
  free() { for (const t of this.targets || []) t.dispose(); this.depth?.dispose(); this.targets = null; this.size = ''; }
  make(s) {
    const T = (a) => { const t = new THREE.DataTexture(a, WIDE, a.length / 4 / WIDE, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; return t; }, v = (value) => ({ value }), w = this.w; this.tex = [T(s.nodes), T(s.shapes), T(s.walls)]; this.shapes = s.n;
    this.u = { ...U, uNodes: v(this.tex[0]), uShapes: v(this.tex[1]), uWalls: v(this.tex[2]), uCells: w.city.u.uCells, uMapG: v(w.ground.lv[3].rt.texture), uG: v(null), uD: v(null), uSeen: v(null), uInv: v(new THREE.Matrix4()), uView: v(new THREE.Matrix4()), uPass: v(0), uBounces: v(3), uLeaf: v(new THREE.Vector4()), uLeafC: v(new THREE.Vector3()), uVeil: v(new THREE.Vector3()) };
    this.pt = { uPtMode: v(0), uPtE: v(null), uPtR: v(null) }; const q = (fs, u) => plain(FULL, fs, u, FLAT);
    this.m = { trace: q(TRACE, this.u), mean2: q(MEAN2, { uA: v(null), uB: v(null), uA0: v(null), uB0: v(null), uK: v(1) }), mean: q(MEAN, { uA: v(null), uA0: v(null), uK: v(1) }), calm: q(CALM, { uA: v(null), uG: this.u.uG, uD: this.u.uD, uInv: this.u.uInv, uStep: v(1), uSharp: v(1) }), eye: q(EYE, { uA: v(null), uB: v(null), uD: this.u.uD }), blend: q(BLEND, { uA: v(null), uB: v(null), uX: v(null), uK: v(0) }) };
  }
  /** The app's material as it draws with traced light; null for what is see-through or has no light of its own to change */
  twin(m) {
    if (this.mats.has(m)) return this.mats.get(m); let t = null; if (m.isRawShaderMaterial && !m.transparent) { const fs = relight(m.fragmentShader); if (fs) { t = new THREE.RawShaderMaterial({ defines: m.defines, glslVersion: m.glslVersion, vertexShader: m.vertexShader, fragmentShader: fs, side: m.side, depthTest: m.depthTest, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits }); t.uniforms = { ...m.uniforms, ...this.pt }; } } this.mats.set(m, t); return t;
  }
  fit() {
    const { e } = this; e.resize(); const w = e.post.col.width, h = e.post.col.height, key = `${w}x${h}`; if (key === this.size) return; this.free(); this.size = key; const rt = (o) => new THREE.WebGLRenderTarget(w, h, o); this.depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    this.g = rt({ ...HALF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: this.depth }); this.f = rt({ ...HALF, depthBuffer: true, depthTexture: this.depth }); this.ray = rt({ ...HALF, count: 2, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.a = rt({ ...FLOAT, count: 2 }); this.b = rt({ ...FLOAT, count: 2 }); this.c1 = rt({ ...HALF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.c2 = rt({ ...HALF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.s1 = rt({ ...FLOAT }); this.s2 = rt({ ...FLOAT }); this.out = rt(HALF); this.x = new THREE.WebGLRenderTarget(1, 1, { ...HALF, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.targets = [this.g, this.f, this.ray, this.a, this.b, this.c1, this.c2, this.s1, this.s2, this.out, this.x]; this.u.uG.value = this.g.texture; this.u.uD.value = this.depth; this.n = 0;
  }
  /** Compiles side by side, so that the page does not stop */
  async compile() { const { e } = this, r = e.r; this.fit(); const back = this.swap(true); r.setRenderTarget(this.g); const a = r.compileAsync(e.scene, e.cam); back(); const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 2)); for (const m of Object.values(this.m)) s.add(new THREE.Mesh(g, m)); r.setRenderTarget(this.ray); const b = r.compileAsync(s, e.cam); r.setRenderTarget(null); await Promise.race([Promise.all([a, b]), new Promise((q) => setTimeout(q, 90000))]); g.dispose(); }
  /** Puts the twins in place; returns what brings the old materials back. only: hides everything that has no twin */
  swap(only) { const L = []; for (const o of this.e.scene.children) { if (!o.isMesh) continue; const m = o.material, t = this.twin(m); if (t) { L.push([o, m, o.visible]); o.material = t; } else if (only) { L.push([o, m, o.visible]); o.visible = false; } } return () => { for (const [o, m, v] of L) { o.material = m; o.visible = v; } }; }
  /** Begins a new picture; the view, the clock and everything that moves stay as they are from here on */
  begin() { this.fit(); this.n = 0; this.sun = U.uSunDir.value.clone(); { const c = U.uSunCol.value, k = (VEIL / (1 - VEIL)) * (this.sun.z * 0.9 + 0.13), l = 0.3 * c.x + 0.59 * c.y + 0.11 * c.z; this.u.uVeil.value.set(c.x * 0.55 + l * 0.45, c.y * 0.55 + l * 0.45, c.z * 0.55 + l * 0.5).multiplyScalar(k); } const y = season(this.w.date), leaf = Math.max(y.leaf, 0); this.u.uLeaf.value.set(0.07, 0.85, leaf, 0); this.u.uLeafC.value.set(0.082, 0.112, 0.052).lerp(new THREE.Vector3(0.3, 0.17, 0.045), y.turn * 0.8).lerp(new THREE.Vector3(0.11, 0.16, 0.05), y.young); this.strip = -1; this.slow = false; this.easy = true; }
  /** One share of the work. Returns false when the picture is done. A pass is cut into shares (what lies in the pixels, the tracing strip by strip, the
   *  gathering), and the next one is sent only when the graphics card has done the last, so that the page stays quick to the touch on slower cards too */
  step(t) {
    if (this.n >= this.max) return false; const { e, u } = this, r = e.r, g = r.getContext(), c = e.cam;
    if (this.fence) { this.waits++; if (g.clientWaitSync(this.fence, 0, 0) === g.TIMEOUT_EXPIRED) return true; g.deleteSync(this.fence); this.fence = null; const ms = t - this.sent; if (this.sentStrip) { if (ms > 50 && this.waits > 2) this.slow = true; else if (ms > 20 && this.waits > 1) this.easy = false; } }
    if (this.strip < 0) { if (this.slow && this.strips < 32) this.strips *= 2; else if (this.easy && !this.slow && this.strips > 1 && this.n) this.strips /= 2; this.slow = false; this.easy = true; }
    const P = c.projectionMatrix, keep = [P.clone(), c.projectionMatrixInverse.clone(), U.uVP.value.clone(), e.sky.du.uInv.value.clone()], i = this.n, whole = this.strips === 1;
    { const { width: w, height: h } = this.g, x = i ? spread(i, 2) - 0.5 : 0, y = i ? spread(i, 3) - 0.5 : 0; P.elements[8] += (2 * x) / w; P.elements[9] += (2 * y) / h; c.projectionMatrixInverse.copy(P).invert(); U.uVP.value.multiplyMatrices(P, c.matrixWorldInverse); e.sky.du.uInv.value.copy(U.uVP.value).invert(); u.uView.value.copy(U.uVP.value); u.uInv.value.copy(e.sky.du.uInv.value); this.turnSun(i); }
    let done = false; this.sentStrip = this.strip >= 0 && this.strip < this.strips;
    if (this.strip < 0) { // what lies in every pixel
      e.sh.invalidate(); e.sh.update(r, e.focus, e.fr, false, e.whole); this.pt.uPtMode.value = 0; const back = this.swap(true); r.setRenderTarget(this.g); r.setClearColor(0, 1); r.clear(); this.clear4(); r.render(e.scene, c); back(); u.uSeen.value = i ? this.s1.texture : e.post.col.texture; u.uPass.value = i; this.strip = 0; this.sentStrip = whole;
      if (whole) { pass(r, this.m.trace, this.ray); this.gather(i, r, c); done = true; }
    } else if (this.strip < this.strips) { const h = Math.ceil(this.ray.height / this.strips), S = this.ray; S.scissorTest = true; S.scissor.set(0, this.strip++ * h, S.width, h); pass(r, this.m.trace, S); S.scissorTest = false; }
    else { this.gather(i, r, c); done = true; }
    r.setRenderTarget(null); P.copy(keep[0]); c.projectionMatrixInverse.copy(keep[1]); U.uVP.value.copy(keep[2]); e.sky.du.uInv.value.copy(keep[3]); U.uSunDir.value.copy(this.sun); if (done) { this.n++; this.strip = -1; this.present(); }
    this.fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); this.sent = t; this.waits = 0; return true;
  }
  /** The sun is a disc of half a degree: each pass takes another point of it, and the shadows grow soft with distance by themselves */
  turnSun(i) { const s = U.uSunDir.value.copy(this.sun), a = spread(i + 1, 2) * 6.28318, q = Math.sqrt(spread(i + 1, 3)) * 0.00465, x = new THREE.Vector3(-s.y, s.x, 0).normalize(), y = new THREE.Vector3().crossVectors(s, x); s.addScaledVector(x, Math.cos(a) * q).addScaledVector(y, Math.sin(a) * q).normalize(); }
  /** 9 marks a pixel in which nothing solid lies */
  clear4() { const g = this.e.r.getContext(); g.clearBufferfv(g.COLOR, 0, [9, 9, 9, 9]); }
  gather(i, r, c) {
    const { m, e } = this; { const q = m.mean2.uniforms; q.uA.value = this.ray.textures[0]; q.uB.value = this.ray.textures[1]; q.uA0.value = this.a.textures[0]; q.uB0.value = this.a.textures[1]; q.uK.value = 1 / (i + 1); pass(r, m.mean2, this.b); [this.a, this.b] = [this.b, this.a]; }
    let from = this.a.textures[0]; const rounds = i < 2 ? 5 : i < 8 ? 4 : i < 24 ? 3 : i < 72 ? 2 : i < 160 ? 1 : 0; for (let k = 0, to = this.c1; k < rounds; k++, to = to === this.c1 ? this.c2 : this.c1) { const q = m.calm.uniforms; q.uA.value = from; q.uStep.value = 1 << k; q.uSharp.value = Math.min(0.25 + i * 0.06, 3); pass(r, m.calm, to); from = to.texture; }
    this.pt.uPtMode.value = 1; this.pt.uPtE.value = from; this.pt.uPtR.value = this.a.textures[1]; const back = this.swap(false); r.setRenderTarget(this.f); r.setClearColor(0, 1); r.clear(true, false, false); r.render(e.scene, c); back();
    { const q = m.mean.uniforms; q.uA.value = this.f.texture; q.uA0.value = this.s1.texture; q.uK.value = 2 / (i + 2); /* later passes are calmer and count for more */ pass(r, m.mean, this.s2); [this.s1, this.s2] = [this.s2, this.s1]; }
  }
  /** Shows the picture so far, faded in over the ordinary one while it is still rough */
  present() { const { e, m } = this, p = e.post, k = Math.min(Math.max((this.n - 3) / 21, 0), 1), q = m.blend.uniforms, col = p.col; if (!k && !this.force) return; const x = m.eye.uniforms; x.uA.value = this.s1.texture; x.uB.value = col.texture; pass(e.r, m.eye, this.x); q.uX.value = this.x.texture; q.uA.value = this.s1.texture; q.uB.value = col.texture; q.uK.value = this.force ? 1 : k * k * (3 - 2 * k); pass(e.r, m.blend, this.out); p.col = this.out; p.f.uCol.value = this.out.texture; p.run(e.cam, e.sky.exposure, false); p.col = col; p.f.uCol.value = col.texture; e.r.setRenderTarget(null); }
  get share() { return Math.min(this.n / this.max, 1); }
}
