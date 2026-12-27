// Frame graph of the 3D view: shadows, scene, post. Holds the camera and everything drawable.
import * as THREE from 'three';
import { U, flatten, makeNoise, tier } from './common.js';
import { Shadows } from './shadows.js';
import { Sky } from './sky.js';
import { Post } from './post.js';
import { Zone } from './zone.js';
import { Glass } from './glass.js';
import { Pace } from './pace.js';

/** What each quality step costs: pixels, shadow size, multisampling, ground map size, draw distances */
export const QUALITY = [
  { name: 'low', px: 1.0e6, dpr: 1, shadow: 1024, msaa: 0, map: 1024, ao: false, near: 0.55, trees: 0.45 },
  { name: 'medium', px: 1.9e6, dpr: 1.35, shadow: 2048, msaa: 2, map: 1536, ao: true, near: 0.8, trees: 0.75 },
  { name: 'high', px: 4.2e6, dpr: 2, shadow: 2048, msaa: 4, map: 2048, ao: true, near: 1, trees: 1 },
  { name: 'ultra', px: 7.5e6, dpr: 2, shadow: 4096, msaa: 4, map: 3072, ao: true, near: 1.5, trees: 1 },
];
/** Most that a phone or a tablet is given of each: there the browser closes a page that takes too much memory, however fast the chip is */
export const LEAN = { px: 1.5e6, shadow: 1024, msaa: 2, map: 1024, near: 0.7, trees: 0.65 };
export function guessQuality(gl) {
  const d = gl.getExtension('WEBGL_debug_renderer_info'), name = d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : '', phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  if (/swiftshader|llvmpipe|software|basic render/i.test(name)) return 0; if (phone) return /apple gpu|adreno \(tm\) [78]|mali-g7[1-9]|mali-g[89]/i.test(name) ? 1 : 0; if (/apple m\d|rtx|radeon rx|geforce gtx 1[06]|arc/i.test(name)) return 2; return /apple/i.test(name) ? 2 : 1;
}

/** Longest that a thing waits unseen for its shaders, in ms; after that it is shown, whatever that costs */
const WAIT = 45000;
export class Engine {
  constructor(canvas, { quality } = {}) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false })); r.autoClear = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false; r.sortObjects = true;
    this.level = tier.level = quality ?? guessQuality(r.getContext()); this.q = { ...QUALITY[this.level] }; if (tier.lean) { for (const k in LEAN) this.q[k] = Math.min(this.q[k], LEAN[k]); if (this.level) this.q.dpr = 1.6; } this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; this.cam = new THREE.PerspectiveCamera(38, 1, 1, 30000); this.cam.up.set(0, 0, 1); this.sh = new Shadows(this.q.shadow, tier.lean); this.sky = new Sky(r); this.sky.changed = () => { flatten(); this.dirty = true; }; this.post = new Post(r); this.zone = new Zone(); this.glass = new Glass(this); U.uNoise.value = makeNoise(); this.scene.add(this.sky.dome); this.sky.dome.layers.enable(1); this.sh.scene.matrixWorldAutoUpdate = false;
    this.inv = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.scale = 1; this.pace = new Pace(tier.lean ? 600 : 3000); this.dirty = true; this.before = []; this.focus = [0, 0, 0]; this.fr = 100; this.whole = { x: 145, y: 185, z: 40, r: 2700 }; this.moving = false; this.late = false; this.cold = []; this.quiet = true; /* the view rests, so there is time to fetch and build things */ this.wx = null; this.pad = [0, 0]; // pad: shift of the picture's centre in half screens, for panels that cover a side
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; this.fell?.(); });
  }
  /** Adds a drawable; `depth` is its material for the shadow maps, `maps` which of the three it is drawn in, live: it moves by itself */
  add(geo, mat, { depth, maps = [true, true, true], order = 0, cull = true, live = false } = {}) {
    const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; m.renderOrder = order; m.frustumCulled = cull; this.scene.add(m); if (depth) { const s = new THREE.Mesh(geo, depth); s.matrixAutoUpdate = false; s.frustumCulled = cull; s.userData.maps = maps; s.userData.live = live; this.sh.put(s, live); m.userData.shadow = s; } if (this.late) this.warm(m); return m;
  }
  show(m, on) { m.visible = on; if (m.userData.shadow) m.userData.shadow.userData.on = on; }
  /** Takes a drawable and its twin in the shadow maps out again; its geometry and materials stay the caller's */
  remove(m) { this.scene.remove(m); m.userData.shadow?.removeFromParent(); }
  /** A drawable that comes after the start: its shaders are sent to the graphics card at once, and where the browser can build them aside, it stays unseen until they are built.
   *  Else its first picture would hold up the whole page for as long as the building takes, up to a second and more. A shader that some other drawable already uses is ready at once */
  warm(m) {
    const { r } = this, s = m.userData.shadow, ready = (o) => { const p = r.properties.get(o.material).currentProgram; return !p || p.isReady(); }, back = r.getRenderTarget();
    try { r.setRenderTarget(this.post.col); r.compile(m, this.cam); if (s) { r.setRenderTarget(this.sh.c[0].rt); r.compile(s, this.cam); } } catch { r.setRenderTarget(back); return; } r.setRenderTarget(back); if (ready(m) && (!s || ready(s))) return;
    m.layers.disable(0); s?.layers.disable(0); this.cold.push({ m, s, ready, t: performance.now() }); this.poll ??= setInterval(() => this.thaw(), 50);
  }
  /** After the first picture: what it did not need and whose shaders are still being built waits unseen until they are, as in warm(). On the first visit after shaders
   *  have changed a graphics card on Windows builds for a minute and more (ten seconds for the largest shader alone), and each one that is used before it is done stops the page for the rest of its time */
  chill() {
    const { r } = this, ready = (o) => { const p = r.properties.get(o.material).currentProgram; return !p || p.isReady(); }, t = performance.now(), wait = (m, s) => { m.layers.disable(0); s?.layers.disable(0); this.cold.push({ m, s, ready, t }); };
    for (const m of this.scene.children) { if (!m.isMesh || !m.material || !m.layers.isEnabled(0)) continue; const s = m.userData.shadow; if (!ready(m)) wait(m, s); else if (s && s.layers.isEnabled(0) && !ready(s)) wait(s, null); /* seen already, only its shadow waits */ }
    if (this.cold.length) this.poll ??= setInterval(() => this.thaw(), 50);
  }
  /** Lets those in that waited for their shaders */
  thaw() {
    const c = this.cold, t = performance.now(); for (let i = c.length - 1; i >= 0; i--) { const { m, s, ready } = c[i]; if (t - c[i].t < WAIT && !(ready(m) && (!s || ready(s)))) continue; m.layers.enable(0); const twin = s || (m.userData.maps ? m : null); if (twin) { twin.layers.enable(0); if (!twin.userData.live) this.sh.invalidate(); } c.splice(i, 1); this.dirty = true; }
    if (!c.length && this.poll) { clearInterval(this.poll); this.poll = null; }
  }
  /** Uniforms for a depth material: the shadow map's matrix in place of the camera's */
  depthUniforms(extra) { return { ...U, ...extra, uVP: this.sh.vp, uR: this.sh.right, uU: this.sh.upv, uMap: this.sh.index }; }
  resize() {
    const c = this.r.domElement, W = c.clientWidth || innerWidth, H = c.clientHeight || innerHeight; const dpr = Math.min(devicePixelRatio || 1, this.q.dpr, Math.sqrt(this.q.px / (W * H))) * this.scale;
    if (this.W === W && this.H === H && Math.abs((this.dpr || 0) - dpr) < 0.01) return; Object.assign(this, { W, H, dpr }); this.r.setPixelRatio(dpr); this.r.setSize(W, H, false); const w = Math.floor(W * dpr), h = Math.floor(H * dpr); this.post.size(w, h, this.q.msaa); this.cam.aspect = W / H; this.dirty = true;
  }
  /** eye and target in board coordinates */
  look(eye, target, near, roll = 0) { const c = this.cam; c.position.set(...eye); c.lookAt(target[0], target[1], target[2]); if (roll) c.rotateZ(-roll); c.near = near; c.far = 42000; c.updateProjectionMatrix(); if (this.pad[0] || this.pad[1]) { const m = c.projectionMatrix.elements; m[8] = -this.pad[0]; m[9] = -this.pad[1]; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); } c.updateMatrixWorld(true); this.vp.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.inv.copy(this.vp).invert(); U.uVP.value.copy(this.vp); U.uCam.value.copy(c.position); U.uPx.value = (2 * Math.tan((c.fov * Math.PI) / 360)) / (this.H * this.dpr); this.sky.du.uInv.value.copy(this.inv); }
  light(L, w, bearing) { this.sky.update(L, w, bearing); flatten(); this.L = L; this.wx = w; this.dirty = true; }
  /** Compiles every shader up front, side by side where the browser can, so nothing hitches when it first comes into view */
  async compile() { const { r } = this; this.resize(); r.setRenderTarget(this.post.col); const a = r.compileAsync(this.scene, this.cam); r.setRenderTarget(this.sh.c[0].rt); const b = r.compileAsync(this.sh.scene, this.cam), c = r.compileAsync(this.sh.live, this.cam); r.setRenderTarget(null); this.late = true; /* what is added from now on looks after its own shaders, see warm() */ await Promise.race([Promise.all([a, b, c]), new Promise((q) => setTimeout(q, 6000))]); }
  /** all: every shadow map that is out of date is redrawn in this frame, for a picture that must be final at once; else one of them per frame, and `sh.pending` says that one still waits, so the loop draws on */
  render(t, all) { const r = this.r; r.info.reset(); U.uTime.value = t / 1000; for (const f of this.before) f(t); flatten(); if (this.cold.length) this.thaw(); this.sh.update(r, this.focus, this.fr, this.moving, this.whole, all ? 3 : 1); this.mirror?.draw(this); r.setRenderTarget(this.post.col); r.setClearColor(0, 1); r.clear(); r.render(this.scene, this.cam); r.setRenderTarget(null); this.post.run(this.cam, this.sky.exposure, this.q.ao, null, this.zone.on || this.zone.warm ? this.zone : null); this.zone.warm = false; this.dirty = false; }

  /** Direction from the eye through a screen position */
  ray(px, py) { const v = new THREE.Vector3((px / this.W) * 2 - 1, 1 - (py / this.H) * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(); return [v.x, v.y, v.z]; }
  /** Screen position and distance of a point; null behind the eye */
  project(x, y, z) { const e = this.vp.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < 0.1) return null; return [((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * 0.5 + 0.5) * this.W, (0.5 - ((e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * 0.5) * this.H, w]; }
  /** Takes the resolution that suits the moment: all of it when the view rests on a computer, else what `pace` found. A phone changes it only while no finger is on the map (`still`), as every buffer has to be made anew. Returns true when it changed */
  settle(rest, still = true) { const s = rest && !tier.lean ? 1 : this.pace.scale; if (s === this.scale || (tier.lean && !still)) return false; this.scale = s; return (this.dirty = true); }
}
