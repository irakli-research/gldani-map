// Renders the board: ink lines with hidden-line removal, and light that develops while the view is at rest.
import * as THREE from 'three';
import * as S from './shaders.js';
import { clamp, halton, hex, smooth, mixc } from './util.js';

export const PALETTE = ['#f4f2ec', '#c0abe2', '#92abe6', '#7cc3ea', '#6dcbbd', '#95d295', '#f09db2', '#f4a284', '#f8c175', '#f1d567', '#ccd96e'];
export const HEIGHT_RAMP = ['#e6eff4', '#bfd9e6', '#8cbad2', '#5595b8', '#2b6d98', '#0f4468'], SUN_RAMP = ['#3a2412', '#77481a', '#b67420', '#e2a53a', '#f5d27a', '#fff4d2'];
const SAMPLES = 72, EXPO = 1.5, lin = (h) => new THREE.Vector3(...hex(h));
const M = (vs, fs, uniforms, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms, ...o });
const mesh = (g, m, order = 0) => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; q.matrixAutoUpdate = false; return q; };

export class Engine {
  constructor(canvas, data, model, { low = false } = {}) {
    this.data = data; this.model = model; this.low = low; this.cam = new THREE.Camera(); this.view = { x: 60, y: 120, z: 70, yaw: 0, pitch: 47, s: 0.4 };
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false })); r.autoClear = false; r.sortObjects = false; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.info.autoReset = false;
    const v3 = () => ({ value: new THREE.Vector3() }), f = (v) => ({ value: v }), m4 = () => ({ value: new THREE.Matrix4() }), { meta } = data;
    const nd = new THREE.DataTexture(data.bin.ndvi, meta.nx, meta.ny, THREE.RedFormat); nd.minFilter = nd.magFilter = THREE.LinearFilter; nd.unpackAlignment = 1; nd.needsUpdate = true;
    this.u = { uVP: m4(), uSunM: m4(), uSkyM: m4(), uTopVP: m4(), uInvVP: m4(), uSunDir: v3(), uSkyDir: v3(), uKey: v3(), uSky: v3(), uInk: v3(), uPaperL: v3(), uView: v3(), uR: v3(), uU: v3(), uF: v3(), uSkyMode: f(0), uRender: f(1), uNight: f(0), uPx: f(1), uSnow: f(0), uWet: f(0), uStudy: f(0), uGrow: f(1), uSunTexel: f(1), uSkyTexel: f(1), uLit: f(0.5), uSunMap: f(null), uSkyMap: f(null), uAO: f(null), uAORect: f(new THREE.Vector4(meta.x0, meta.y0, meta.x1 - meta.x0, meta.y1 - meta.y0)), uInfo: f(model.buildings.info), uTW: f(model.buildings.tw), uMd: f(PALETTE.map((h) => lin(h))), uRamp: f(HEIGHT_RAMP.map(lin)), uColorBy: f(0), uTint: f(1), uGround: f(null), uGA: f(new THREE.Vector4()), uGB: f(new THREE.Vector4()), uContour: f(1), uNudge: f(0.5), uDetail: f(1), uTree: f(1), uSeason: f(1), uNdvi: f(nd), uGreen: f(0) };
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setTimeout(() => location.reload(), 800); }); this.build(); this.targets(); this.n = 0; this.dirty = true; this.overlays = []; this.last = 0; this.fade = 1; this.sampleLimit = low ? 28 : SAMPLES; this.resize(); this.bakeAO();
  }

  build() {
    const u = this.u, d = this.model, main = (this.main = new THREE.Scene()), sh = (this.shadow = new THREE.Scene()), pl = (this.plan = new THREE.Scene()), D = { side: THREE.DoubleSide };
    const add = (s, g, m, o) => { const q = mesh(g, m, o); s.add(q); return q; }, lines = (g, m) => { const q = new THREE.LineSegments(g, m); q.frustumCulled = false; q.matrixAutoUpdate = false; main.add(q); return q; }, ink = { transparent: true, depthWrite: false };
    add(main, d.terrain.paper, M(S.terrainVS, S.paperFS, u)); add(main, d.terrain.mesh, M(S.terrainVS, S.terrainFS, u)); add(main, d.terrain.skirt, M(S.skirtVS, S.skirtFS, u, D)); this.bMesh = add(main, d.buildings.mesh, M(S.buildingVS, S.buildingFS, u, D)); this.tMesh = add(main, d.trees, M(S.treeVS, S.treeFS, u, D)); lines(d.buildings.lines, M(S.lineVS, S.lineFS, u, ink)); this.detail = lines(d.life.lines, M(S.detailVS, S.detailFS, u, ink));
    const su = { ...u, uVP: (this.shVP = { value: new THREE.Matrix4() }), uR: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() } }; this.su = su;
    add(sh, d.terrain.mesh, M(S.terrainVS, S.terrainDepthFS, su, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 })); add(sh, d.terrain.skirt, M(S.skirtVS, S.depthFS, su, D)); add(sh, d.buildings.mesh, M(S.buildingVS, S.depthFS, su, { side: THREE.BackSide, colorWrite: false })); this.tShadow = add(sh, d.trees, M(S.treeVS, S.treeDepthFS, su, D));
    // plan of the ground, painted in order
    const pu = { ...u, uInkK: (this.inkK = { value: 1 }), uVP: (this.plVP = { value: new THREE.Matrix4() }) }, P = d.plan, N = { depthTest: false, depthWrite: false, side: THREE.DoubleSide }, INK = [0.16, 0.2, 0.26];
    const rib = (g, col, a, o = {}) => add(pl, g, M(S.mapVS, S.mapFS, { ...pu, uCol: { value: new THREE.Vector4(...col, a) }, uAdd: { value: o.add || 0 }, uExtra: { value: o.px ?? 0 }, uDash: { value: new THREE.Vector2(...(o.dash || [0, 0])) } }, N));
    const mul = { ...N, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, over = { ...N, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
    add(pl, P.board, M(S.areaVS, S.areaFS, pu, N)); add(pl, P.areas, M(S.areaVS, S.areaFS, pu, N)); add(pl, P.board, M(S.areaVS, S.greenFS, pu, over)); this.tintK = { value: 1 }; this.tints = P.tints.map((g) => add(pl, g, M(S.areaVS, S.tintFS, { ...pu, uTintK: this.tintK }, mul)));
    rib(P.edges.park, INK, 0.3, { px: 0.5 }); rib(P.edges.parking, INK, 0.3, { px: 0.45 }); rib(P.streams, [0.62, 0.78, 0.87], 0.0, {}); rib(P.fences, INK, 0.4, { px: 0.4 });
    const paved = [0.945, 0.94, 0.925], road = [0.985, 0.985, 0.98]; this.foot = [6, 7, 8, 9].map((c) => rib(P.roads[c], c === 6 ? [0.93, 0.9, 0.85] : [0.95, 0.945, 0.93], 0.0, { add: -0.2 })); this.footInk = rib(P.roads[8], INK, 0.2, { add: -0.3, dash: [3.4, 1.2] });
    for (const c of [5, 4]) rib(P.roads[c], INK, 0.38, { px: 0.7 }); for (const c of [3, 2, 1, 0]) rib(P.roads[c], INK, 0.36, { add: 2.2, px: 0.7 }); for (const c of [3, 2, 1, 0]) rib(P.roads[c], paved, 0.0, { add: 2.2 }); for (const c of [5, 4]) rib(P.roads[c], [0.965, 0.965, 0.96], 0.0);
    for (const c of [3, 2, 1, 0]) rib(P.roads[c], INK, 0.72, { px: 0.85 }); for (const c of [4, 3, 2, 1, 0]) rib(P.roads[c], c === 4 ? [0.965, 0.965, 0.96] : road, 0.0); rib(P.center, INK, 0.3, { px: 0.45, dash: [13, 8] });
    rib(P.zebra, INK, 0.5); rib(P.edges.pitch, INK, 0.5, { px: 0.6 }); rib(P.edges.water, INK, 0.75, { px: 0.8 });
    this.bounds = P.bounds.map((g, i) => rib(g, hex(PALETTE[i + 1]).map((v) => v * 0.8), 0.0, { px: 1.7, dash: [26, 19] }));
    // full-screen helpers
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); this.quad = mesh(q, null); this.qs = new THREE.Scene(); this.qs.add(this.quad); const Q = { depthTest: false, depthWrite: false };
    this.mBlend = M(S.quadVS, S.copyFS, { uTex: { value: null } }, { ...Q, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendSrcAlpha: THREE.ConstantAlphaFactor, blendDstAlpha: THREE.OneMinusConstantAlphaFactor });
    this.pu = { uLive: { value: null }, uAcc: { value: null }, uDepth: { value: null }, uMix: { value: 0 }, uExposure: { value: EXPO }, uStudy: u.uStudy, uRender: u.uRender, uHours: { value: 10 }, uTime: { value: 0 }, uCloud: { value: 0 }, uBeam: { value: 0 }, uFog: { value: 0 }, uGrain: { value: 0.016 }, uNight: u.uNight, uPaper: { value: new THREE.Vector3() }, uInkC: { value: new THREE.Vector3() }, uSunDir: u.uSunDir, uWind: { value: new THREE.Vector2() }, uInvVP: u.uInvVP, uHeat: { value: SUN_RAMP.map(lin) } };
    this.mPresent = M(S.quadVS, S.presentFS, this.pu, Q); this.mAO = M(S.planVS, S.aoFS, u); this.aoScene = new THREE.Scene(); this.aoScene.add(mesh(d.terrain.mesh, this.mAO));
  }

  targets() {
    const n = this.low ? 1536 : 2560, dt = () => { const t = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); t.compareFunction = THREE.LessEqualCompare; t.minFilter = t.magFilter = THREE.LinearFilter; return t; }, mk = () => new THREE.WebGLRenderTarget(n, n, { depthTexture: dt(), generateMipmaps: false });
    this.sunRT = mk(); this.skyRT = mk(); this.shN = n; this.u.uSunMap.value = this.sunRT.depthTexture; this.u.uSkyMap.value = this.skyRT.depthTexture; this.maxTex = Math.min(this.r.capabilities.maxTextureSize, 4096);
  }

  resize() {
    const c = this.r.domElement, W = c.clientWidth || innerWidth, H = c.clientHeight || innerHeight; let dpr = Math.min(devicePixelRatio || 1, this.low ? 1.5 : 2) * [1, 0.75, 0.6][this.level || 0]; if (W * H * dpr * dpr > 6.2e6) dpr = Math.sqrt(6.2e6 / (W * H));
    if (this.W === W && this.H === H && this.dpr === dpr) return; Object.assign(this, { W, H, dpr }); this.r.setPixelRatio(dpr); this.r.setSize(W, H, false); const w = Math.round(W * dpr), h = Math.round(H * dpr), half = { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter };
    for (const k of ['live', 'one', 'acc', 'ground']) this[k]?.dispose(); this.live = new THREE.WebGLRenderTarget(w, h, { ...half, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.one = new THREE.WebGLRenderTarget(w, h, half); this.acc = new THREE.WebGLRenderTarget(w, h, { ...half, depthBuffer: false });
    this.ground = new THREE.WebGLRenderTarget(Math.min(w + 64, this.maxTex), Math.min(Math.round(h * 1.35), this.maxTex), { samples: 4, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }); this.u.uGround.value = this.ground.texture; this.pu.uLive.value = this.live.texture; this.pu.uAcc.value = this.acc.texture; this.pu.uDepth.value = this.live.depthTexture; this.touch();
  }

  /** Something that is baked into the still image changed. */
  touch() { this.dirty = true; }
  set(name, v) { if (this.u[name].value !== v) { this.u[name].value = v; this.touch(); } }
  setView(v) { Object.assign(this.view, v); this.touch(); }

  light(L, w) {
    const u = this.u, inv = (c) => c.map((q) => -Math.log(1 - Math.min(q, 0.985) ** 2.2) / EXPO); u.uSunDir.value.set(...L.dir); u.uKey.value.set(...L.key.map((v) => v * 1.32)); u.uSky.value.set(...L.sky.map((v) => v ** 1.5 * 0.92)); u.uInk.value.set(...inv(L.ink)); u.uPaperL.value.set(...inv(mixc(L.paper, [1, 1, 1], 0.55 * (1 - L.night)))); this.pu.uPaper.value.set(...L.paper); this.pu.uInkC.value.set(...L.ink); u.uNight.value = L.night; this.L = L;
    this.pu.uCloud.value = L.cloud; this.pu.uBeam.value = L.beam * L.day * smooth(0.08, 0.3, L.cloud) * smooth(1, 0.82, L.cloud); u.uSnow.value = clamp((w?.snowDepth ?? 0) * 14, 0, 0.92); u.uWet.value = clamp((w?.rain ?? 0) * 1.4); this.pu.uFog.value = w?.fog ?? 0; this.touch();
  }

  axes(v = this.view) { const a = ((v.yaw - this.data.meta.bearing) * Math.PI) / 180, p = (v.pitch * Math.PI) / 180, s = Math.sin(a), c = Math.cos(a), sp = Math.sin(p), cp = Math.cos(p); return { r: [c, -s, 0], f: [s, c, 0], u: [s * sp, c * sp, cp], v: [-s * cp, -c * cp, sp], sp, cp }; }
  camera(jx = 0, jy = 0) {
    const { x, y, z, s } = this.view, A = (this.A = this.axes()), kx = (2 * s) / this.W, ky = (2 * s) / this.H, R = 5200, dot = (q) => q[0] * x + q[1] * y + q[2] * z, m = this.u.uVP.value;
    m.set(A.r[0] * kx, A.r[1] * kx, A.r[2] * kx, -dot(A.r) * kx + (2 * jx) / (this.W * this.dpr), A.u[0] * ky, A.u[1] * ky, A.u[2] * ky, -dot(A.u) * ky + (2 * jy) / (this.H * this.dpr), -A.v[0] / R, -A.v[1] / R, -A.v[2] / R, dot(A.v) / R, 0, 0, 0, 1);
    this.u.uView.value.set(...A.v); this.u.uR.value.set(...A.r); this.u.uU.value.set(...A.u); this.u.uF.value.set(...A.v); this.u.uPx.value = 1 / (s * Math.max(1, this.dpr * 0.72)); this.u.uNudge.value = Math.max(0.35, 0.9 / s); this.u.uDetail.value = smooth(1.5, 0.45, 1 / s); if (!jx && !jy) this.u.uInvVP.value.copy(m).invert();
  }
  /** Rectangle of ground in view, in the view's own right/forward axes */
  region() {
    const { x, y, z, s } = this.view, { r, f, sp, cp } = this.A, d = this.data, up = Math.max(d.zmax - z, z - d.zmin) * (cp / sp), a = [-this.W / 2 / s, this.W / 2 / s, -this.H / 2 / s / sp - up, this.H / 2 / s / sp + up], b = [1e9, -1e9, 1e9, -1e9];
    for (const [px, py] of d.frame) { const i = (px - x) * r[0] + (py - y) * r[1], j = (px - x) * f[0] + (py - y) * f[1]; b[0] = Math.min(b[0], i); b[1] = Math.max(b[1], i); b[2] = Math.min(b[2], j); b[3] = Math.max(b[3], j); }
    const l = Math.max(a[0], b[0]) - 4, R = Math.max(Math.min(a[1], b[1]) + 4, l + 10), n = Math.max(a[2], b[2]) - 4, t = Math.max(Math.min(a[3], b[3]) + 4, n + 10), u = (l + R) / 2, w = (n + t) / 2; return { x: x + r[0] * u + f[0] * w, y: y + r[1] * u + f[1] * w, w: R - l, h: t - n };
  }
  drawPlan() {
    const g = (this.R = this.region()), { r, f } = this.A, kx = 2 / g.w, ky = 2 / g.h; this.u.uGA.value.set(g.x, g.y, g.w, g.h); this.u.uGB.value.set(r[0], r[1], f[0], f[1]); this.plVP.value.set(r[0] * kx, r[1] * kx, 0, -(r[0] * g.x + r[1] * g.y) * kx, f[0] * ky, f[1] * ky, 0, -(f[0] * g.x + f[1] * g.y) * ky, 0, 0, 1, 0, 0, 0, 0, 1);
    this.tintK.value = this.u.uTint.value * (0.42 + 0.58 * smooth(1.6, 0.4, this.view.s)); this.inkK.value = 0.28 + 0.72 * smooth(0.22, 1.1, this.view.s); for (const q of this.foot) q.visible = this.view.s > 0.45; this.footInk.visible = this.view.s > 1.1; this.r.setRenderTarget(this.ground); this.r.setClearColor(0xf3f4f0, 0); this.r.clear(); this.r.render(this.plan, this.cam); this.r.setRenderTarget(null);
  }
  /** Fits a parallel shadow map to what is in view and renders it */
  drawShadow(rt, L, mat, texel, whole) {
    const l = Math.hypot(L[0], L[1]) || 1e-6, a = l < 0.02 ? [1, 0, 0] : [-L[1] / l, L[0] / l, 0], b = [L[1] * a[2] - L[2] * a[1], L[2] * a[0] - L[0] * a[2], L[0] * a[1] - L[1] * a[0]], g = whole || this.R, { r, f } = whole ? { r: [1, 0], f: [0, 1] } : this.A, d = this.data, B = [1e9, -1e9, 1e9, -1e9];
    for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) for (const z of [this.model.terrain.base, d.zmax + 66]) { const x = g.x + r[0] * g.w * i + f[0] * g.h * j, y = g.y + r[1] * g.w * i + f[1] * g.h * j, p = x * a[0] + y * a[1] + z * a[2], q = x * b[0] + y * b[1] + z * b[2]; B[0] = Math.min(B[0], p); B[1] = Math.max(B[1], p); B[2] = Math.min(B[2], q); B[3] = Math.max(B[3], q); }
    const kx = 2 / (B[1] - B[0]), ky = 2 / (B[3] - B[2]), R = 4600, m = mat.value; m.set(a[0] * kx, a[1] * kx, a[2] * kx, -((B[0] + B[1]) / 2) * kx, b[0] * ky, b[1] * ky, b[2] * ky, -((B[2] + B[3]) / 2) * ky, -L[0] / R, -L[1] / R, -L[2] / R, 0, 0, 0, 0, 1);
    this.shVP.value.copy(m); this.su.uR.value.set(...a); this.su.uU.value.set(...b); texel.value = Math.max(B[1] - B[0], B[3] - B[2]) / this.shN; this.r.setRenderTarget(rt); this.r.clear(); this.r.render(this.shadow, this.cam);
  }
  skyDir(i) { const z = 0.06 + 0.94 * ((i + 0.5) / this.sampleLimit), q = Math.sqrt(1 - z * z), a = i * 2.399963 + 0.7; return [Math.cos(a) * q, Math.sin(a) * q, z]; }
  mix(into, tex, a) { this.mBlend.uniforms.uTex.value = tex; this.mBlend.blendAlpha = a; this.quad.material = this.mBlend; this.r.setRenderTarget(into); this.r.render(this.qs, this.cam); }

  bakeAO() { // sky visibility of the whole board, used while the view moves
    const { x0, y0, x1, y1 } = this.data.meta, w = 900, h = Math.round((w * (y1 - y0)) / (x1 - x0)), one = new THREE.WebGLRenderTarget(w, h), sum = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false }), g = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 }, n = this.low ? 24 : 48, lim = this.sampleLimit;
    this.u.uTopVP.value.set(2 / g.w, 0, 0, (-2 * g.x) / g.w, 0, 2 / g.h, 0, (-2 * g.y) / g.h, 0, 0, -1 / 3000, 0, 0, 0, 0, 1); this.camera(); this.sampleLimit = n; const order = Array.from({ length: n }, (_, i) => (i * 29) % n);
    order.forEach((i, k) => { const L = this.skyDir(i); this.u.uSkyDir.value.set(...L); this.drawShadow(this.skyRT, L, this.u.uSkyM, this.u.uSkyTexel, g); this.r.setRenderTarget(one); this.r.clear(); this.r.render(this.aoScene, this.cam); this.mix(sum, one.texture, 1 / (k + 1)); }); this.sampleLimit = lim; one.dispose(); this.u.uAO.value = sum.texture; this.r.setRenderTarget(null); this.touch();
  }
  /** One sample of the final light: a point on the sun's disc and a direction of the sky */
  sample(i) {
    const k = i + 1, st = this.study, N = this.sampleLimit, j = (i * 37) % N; let L = this.u.uSunDir.value.toArray(); const base = L.slice();
    if (st) { L = st.dirs[(i * 37) % st.dirs.length]; this.u.uKey.value.setScalar(1); } else { const a = halton(k, 2) * 6.2832, d = Math.sqrt(halton(k, 3)) * 0.012, l = Math.hypot(L[0], L[1]) || 1, t = [-L[1] / l, L[0] / l, 0], o = [-L[2] * t[1], L[2] * t[0], L[0] * t[1] - L[1] * t[0]]; L = L.map((v, q) => v + (t[q] * Math.cos(a) + o[q] * Math.sin(a)) * d); const m = Math.hypot(...L); L = L.map((v) => v / m); }
    const K = this.skyDir(j); this.u.uSkyDir.value.set(...K); this.u.uSunDir.value.set(...L); this.camera(halton(k, 2) - 0.5, halton(k, 3) - 0.5); this.drawShadow(this.sunRT, L, this.u.uSunM, this.u.uSunTexel); this.drawShadow(this.skyRT, K, this.u.uSkyM, this.u.uSkyTexel); this.u.uSkyMode.value = 1;
    this.r.setRenderTarget(this.one); this.r.setClearColor(0xffffff, 0); this.r.clear(); this.r.render(this.main, this.cam); this.u.uSkyMode.value = 0; this.mix(this.acc, this.one.texture, 1 / k); this.u.uSunDir.value.set(...base); this.camera();
  }
  drawLive() { this.camera(); this.drawPlan(); this.drawShadow(this.sunRT, this.u.uSunDir.value.toArray(), this.u.uSunM, this.u.uSunTexel); this.r.setRenderTarget(this.live); this.r.setClearColor(0xffffff, 0); this.r.clear(); this.r.render(this.main, this.cam); }

  /** Steps quality down when moving pictures come slower than about 24 a second */
  adapt(dt) { if (dt > 250 || (this.level || 0) > 1) return; this.ema = (this.ema ?? 16) * 0.92 + dt * 0.08; this.moves = (this.moves || 0) + 1; if (this.moves < 40 || this.ema < 42) return; this.level = (this.level || 0) + 1; this.moves = 0; this.ema = 16; this.sampleLimit = [72, 32, 20][this.level]; const n = this.data.meta.trees; this.tMesh.geometry.instanceCount = this.level > 1 ? Math.round(n / 2) : n; this.H = 0; this.resize(); }
  /** Called every animation frame. Returns true while the picture is still developing. */
  frame(t, hold = false) {
    const r = this.r; r.info.reset(); this.pu.uTime.value = t / 1000;
    if (this.dirty) { if (this.was) this.adapt(t - this.was); this.was = t; this.dirty = false; this.drawLive(); this.n = 0; this.still = t; if (this.study) this.stillNow = true; }
    else if ((this.was = 0) || (this.n < this.sampleLimit && !hold && t - this.still > 90)) { const k = this.low ? 1 : this.n < 8 ? 1 : 2; for (let i = 0; i < k && this.n < this.sampleLimit; i++) this.sample(this.n++); }
    this.pu.uMix.value = this.n ? smooth(0, this.study ? 6 : 14, this.n) : 0; this.quad.material = this.mPresent; r.setRenderTarget(null); r.clear(); r.render(this.qs, this.cam); for (const o of this.overlays) if (o.visible !== false) o.draw(r, this.cam, t); return this.n < this.sampleLimit;
  }
  /** Direct-sun study for a day: `dirs` are sun directions at even steps while the sun is up */
  setStudy(s) { this.study = s; this.u.uStudy.value = s ? 1 : 0; if (s) this.pu.uHours.value = s.hours; this.touch(); }

  /** Hours of direct sun under a screen position, once the study has developed */
  readSun(px, py) { if (!this.study || this.n < 8) return null; const b = new Uint16Array(4); this.r.readRenderTargetPixels(this.acc, Math.round(px * this.dpr), Math.round((this.H - py) * this.dpr), 1, 1, b); const [r, , , a] = [...b].map(THREE.DataUtils.fromHalfFloat); return a > 0.5 ? r * this.pu.uHours.value : null; }

  project(x, y, z) { const m = this.u.uVP.value.elements; return [((m[0] * x + m[4] * y + m[8] * z + m[12]) * 0.5 + 0.5) * this.W, (0.5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * 0.5) * this.H]; }
  /** Point on the horizontal plane z under a screen position */
  onPlane(px, py, z) { const { x, y, z: z0, s } = this.view, A = this.A || this.axes(), i = (px - this.W / 2) / s, j = ((this.H / 2 - py) / s - (z - z0) * A.cp) / A.sp; return [x + A.r[0] * i + A.f[0] * j, y + A.r[1] * i + A.f[1] * j]; }
}
