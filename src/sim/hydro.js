// Runoff over Gldani on the graphics card: 2D local-inertial shallow water equations on a 5 m grid (Bates et al. 2010,
// de Almeida et al. 2012), rain on every cell, curve-number losses, street gullies and upstream inflows.
// pipeline/solver.py is the reference implementation; tests/hydro.html compares the two.
import * as THREE from 'three';
import { chicago, scs, wetness, arf, hydrograph } from './storm.js';
export const DT = 0.4;
const VS = `precision highp float; in vec2 position; void main(){ gl_Position = vec4(position, 0., 1.); }`;
const COMMON = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D uB, uH, uF; uniform ivec2 uN; const float G = 9.81, DX = 5., DT = ${DT}; ivec2 cl(ivec2 p){ return clamp(p, ivec2(0), uN-1); } bool in_(ivec2 p){ return p.x >= 0 && p.y >= 0 && p.x < uN.x && p.y < uN.y; }`;
const FLUX = COMMON + `out vec4 o; const float CAP = ${((0.6 * 5) / DT) ** 2 / 9.81};
float lim(float hf){ float t = clamp((hf-.3)/.7, 0., 1.); return (2.5-1.3*t*t*(3.-2.*t))*hf*sqrt(G*hf); }
vec2 f(ivec2 p){ return in_(p) ? texelFetch(uF, p, 0).xy : vec2(0.); }
float face(vec3 a, vec3 b, float q, float q0, float q1, float v){ float ea = a.x+a.y, eb = b.x+b.y, hf = max(ea,eb)-max(a.x,b.x); if (hf <= 1e-5) return 0.; float qc = .8*q+.1*(q0+q1), n = .5*(a.z+b.z), r = (qc-G*min(hf,CAP)*DT*(eb-ea)/DX)/(1.+G*DT*n*n*sqrt(q*q+v*v)/pow(hf,7./3.)), m = min(lim(hf), .5*(r > 0. ? a.y : b.y)*DX/DT); return clamp(r, -m, m); }
vec3 c(ivec2 p){ vec2 b = texelFetch(uB, p, 0).xy; return vec3(b.x, texelFetch(uH, p, 0).x, b.y); }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec3 a = c(p); vec2 q = f(p), l = f(p-ivec2(1,0)), d = f(p-ivec2(0,1)), r = f(p+ivec2(1,0)), t = f(p+ivec2(0,1)); o = vec4(0.);
  if (p.x < uN.x-1) o.x = face(a, c(p+ivec2(1,0)), q.x, l.x, r.x, .25*(q.y+d.y+r.y+f(p+ivec2(1,-1)).y)); if (p.y < uN.y-1) o.y = face(a, c(p+ivec2(0,1)), q.y, d.y, t.y, .25*(q.x+l.x+t.x+f(p+ivec2(-1,1)).x)); }`;
const STEP = COMMON + `uniform float uExc[11], uQ[32], uDrain; out vec4 o;
vec2 f(ivec2 p){ return in_(p) ? texelFetch(uF, p, 0).xy : vec2(0.); }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); const float k = DT/DX; vec4 s = texelFetch(uH, p, 0), b = texelFetch(uB, p, 0);
  vec2 q = f(p), l = f(p-ivec2(1,0)), d = f(p-ivec2(0,1)), r = f(p+ivec2(1,0)), t = f(p+ivec2(0,1)), l2 = f(p-ivec2(2,0)), d2 = f(p-ivec2(0,2)), ld = f(p-ivec2(1,1)), rd = f(p+ivec2(1,-1)), lt = f(p+ivec2(-1,1));
  #define R(h, a, e, u, w) min(1., (h)/max(k*(max(a,0.)+max(-(e),0.)+max(u,0.)+max(-(w),0.)), 1e-12))
  #define H(P) (in_(P) ? texelFetch(uH, P, 0).x : 0.)
  float me = R(s.x, q.x, l.x, q.y, d.y), a = q.x*(q.x > 0. ? me : R(H(p+ivec2(1,0)), r.x, q.x, r.y, rd.y)), e = l.x*(l.x > 0. ? R(H(p-ivec2(1,0)), l.x, l2.x, l.y, ld.y) : me), u = q.y*(q.y > 0. ? me : R(H(p+ivec2(0,1)), t.x, lt.x, t.y, q.y)), w = d.y*(d.y > 0. ? R(H(p-ivec2(0,1)), d.x, ld.x, d.y, d2.y) : me);
  float v = max(s.x+k*(e-a+w-u), 0.); int cls = int(b.z+.5), aux = int(b.w+.5); v += uExc[cls]; if (aux > 1) v += uQ[(aux >> 1)-1]; if ((aux & 1) == 1) { float g = min(v, uDrain); v -= g; s.z += g; }
  if (p.x == 0 || p.y == 0 || p.x == uN.x-1 || p.y == uN.y-1) { s.z += v; v = 0.; } float sp = v > .02 ? length(vec2(.5*(a+e), .5*(u+w)))/max(v, s.x) : 0.; o = vec4(v, max(s.y, v), s.z, max(s.w, sp*v)); }`; // channels: depth, peak depth, water removed, peak depth x speed
const SUM0 = COMMON + `out vec4 o; void main(){ ivec2 b = ivec2(gl_FragCoord.xy)*4; o = vec4(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { ivec2 p = b+ivec2(i,j); if (!in_(p)) continue; vec4 s = texelFetch(uH, p, 0); float lake = abs(texelFetch(uB, p, 0).z-9.) < .5 ? 1. : 0., e = (p.x == 0 || p.y == 0 || p.x == uN.x-1 || p.y == uN.y-1) ? 1. : 0.; o += vec4(s.x*(1.-lake), s.x*lake, s.z*(1.-e), s.z*e); } }`;
const SUMN = `precision highp float; precision highp sampler2D; uniform sampler2D uH; uniform ivec2 uN; out vec4 o; void main(){ ivec2 b = ivec2(gl_FragCoord.xy)*4; o = vec4(0.); for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { ivec2 p = b+ivec2(i,j); if (p.x < uN.x && p.y < uN.y) o += texelFetch(uH, p, 0); } }`;

export class Hydro {
  static supported(r) { return !!r.getContext().getExtension('EXT_color_buffer_float'); }
  constructor(renderer, d) {
    this.r = renderer; this.d = d; const { nx, ny } = d, a = new Float32Array(nx * ny * 4); for (let i = 0; i < nx * ny; i++) { a[i * 4] = d.bed[i]; a[i * 4 + 1] = d.classes[d.cls[i]][2]; a[i * 4 + 2] = d.cls[i]; a[i * 4 + 3] = d.aux[i]; }
    this.frac = d.classes.map((_, k) => d.cls.reduce((s, c) => s + (c === k), 0) / (nx * ny)); const T = { format: THREE.RGBAFormat, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, generateMipmaps: false };
    this.bed = new THREE.DataTexture(a, nx, ny, THREE.RGBAFormat, THREE.FloatType); this.bed.needsUpdate = true; const rt = () => new THREE.WebGLRenderTarget(nx, ny, T); this.h = [rt(), rt()]; this.f = [rt(), rt()]; this.levels = []; for (let w = nx, h = ny; w > 1 || h > 1; ) { w = Math.ceil(w / 4); h = Math.ceil(h / 4); this.levels.push(new THREE.WebGLRenderTarget(w, h, T)); }
    const M = (fs, u) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, uniforms: u }), U = () => ({ uB: { value: this.bed }, uH: { value: null }, uF: { value: null }, uN: { value: new THREE.Vector2(nx, ny) } });
    for (const u of [(this.uf = U()), (this.us = { ...U(), uExc: { value: new Float32Array(11) }, uQ: { value: new Float32Array(32) }, uDrain: { value: 0 } }), (this.u0 = U()), (this.un = U())]) void u; this.mf = M(FLUX, this.uf); this.ms = M(STEP, this.us); this.m0 = M(SUM0, this.u0); this.mn = M(SUMN, this.un);
    const g = new THREE.BufferGeometry(); g.boundingSphere = new THREE.Sphere(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 3, -1, -1, 3]), 2)); this.q = new THREE.Mesh(g, this.mf); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q); this.c = new THREE.Camera(); this.area = nx * ny * d.d * d.d; this.reset({ mm: 25, hours: 1 });
  }
  /** storm: {mm, hours, tail, amc, drain (mm/h over the sewered area), rainAt?(hours) -> cumulative mm} */
  reset(storm) {
    const s = (this.storm = { tail: 1, amc: 2, drain: 10, ...storm }), d = this.d, km2 = d.inflow.reduce((a, o) => a + o.km2, 0); this.t = 0; this.P = s.rainAt || ((h) => chicago(h, s.hours, s.mm)); this.cn = d.classes.map((c) => wetness(c[1], s.amc)); const up = wetness(82, s.amc), n = Math.ceil((s.hours + s.tail) * 60) + 1, k = arf(km2, s.hours), exc = []; for (let i = 0, p = 0; i < n; i++) { const e = scs(this.P((i + 1) / 60) * k, up); exc.push(e - p); p = e; }
    this.Q = d.inflow.map((o) => hydrograph(exc, o.km2, o.tc)); this.vin = 0; this.prev = this.cn.map(() => 0); this.us.uDrain.value = (s.drain / 3.6e6) * d.lift * DT; this.end = (s.hours + s.tail) * 3600; this.bal = null; const r = this.r, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.setClearColor(0, 0); for (const t of [...this.h, ...this.f]) { r.setRenderTarget(t); r.clear(true, false, false); } r.setRenderTarget(null); r.setClearColor(c, a);
  }
  dispose() { for (const t of [this.bed, ...this.h, ...this.f, ...this.levels, this.mf, this.ms, this.m0, this.mn, this.q.geometry]) t.dispose(); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.s, this.c); }
  step(n = 1) {
    for (let i = 0; i < n && this.t < this.end; i++) {
      const h = (this.t + DT) / 3600, P = this.P(h), e = this.us.uExc.value; this.cn.forEach((c, k) => { const v = scs(P, c); e[k] = (v - this.prev[k]) / 1000; this.prev[k] = v; }); const m = Math.floor(this.t / 60); this.Q.forEach((q, k) => { const o = this.d.inflow[k], v = (q[m] || 0) * DT; this.vin += v; this.us.uQ.value[k] = v / (this.d.d ** 2 * o.n); });
      this.uf.uH.value = this.h[0].texture; this.uf.uF.value = this.f[0].texture; this.pass(this.mf, this.f[1]); this.f.reverse(); this.us.uH.value = this.h[0].texture; this.us.uF.value = this.f[0].texture; this.pass(this.ms, this.h[1]); this.h.reverse(); this.t += DT;
    } this.r.setRenderTarget(null);
  }
  /** Water balance in cubic metres. Reads one pixel back, so call it a few times a second at most. */
  balance() { const A = this.d.d ** 2, { nx, ny } = this.d; this.u0.uH.value = this.h[0].texture; this.pass(this.m0, this.levels[0]); for (let i = 1; i < this.levels.length; i++) { const p = this.levels[i - 1]; this.un.uH.value = p.texture; this.un.uN.value.set(p.width, p.height); this.pass(this.mn, this.levels[i]); } const b = new Float32Array(4); this.r.readRenderTargetPixels(this.levels.at(-1), 0, 0, 1, 1, b); this.r.setRenderTarget(null); const P = this.P(this.t / 3600), run = this.prev.reduce((s, v, k) => s + v * this.frac[k], 0); void nx; void ny; return (this.bal = { rain: (P / 1000) * this.area, soaked: ((P - run) / 1000) * this.area, upstream: this.vin, streets: b[0] * A, lakes: b[1] * A, drained: b[2] * A, left: b[3] * A }); }
  /** Depth, peak depth at a board position */
  probe(x, y) { const { x0, y0, d, nx, ny } = this.d, c = Math.floor((x - x0) / d), r = Math.floor((y - y0) / d); if (c < 0 || r < 0 || c >= nx || r >= ny) return null; const b = new Float32Array(4); this.r.readRenderTargetPixels(this.h[0], c, r, 1, 1, b); return { depth: b[0], peak: b[1], hazard: b[3], t: this.t }; }
  /** Deepest water on open ground within about 8 m of a building */
  beside(b) { const { x0, y0, d, nx, ny, cls } = this.d, m = 8, c0 = Math.max(Math.floor((b.bb[0] - m - x0) / d), 0), r0 = Math.max(Math.floor((b.bb[1] - m - y0) / d), 0), w = Math.min(Math.ceil((b.bb[2] + m - x0) / d), nx) - c0, h = Math.min(Math.ceil((b.bb[3] + m - y0) / d), ny) - r0; if (w < 1 || h < 1) return null; const a = new Float32Array(w * h * 4), o = { depth: 0, peak: 0, t: this.t }; this.r.readRenderTargetPixels(this.h[0], c0, r0, w, h, a);
    const near = (x, y) => b.rings[0].some((p, i, R) => { const q = R[(i + 1) % R.length], ux = q[0] - p[0], uy = q[1] - p[1], k = Math.min(Math.max(((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1), 0), 1); return Math.hypot(x - p[0] - ux * k, y - p[1] - uy * k) < m; });
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (cls[(r0 + j) * nx + c0 + i] !== 0 && a[(j * w + i) * 4 + 1] > o.peak * 0.999 && near(x0 + (c0 + i + 0.5) * d, y0 + (r0 + j + 0.5) * d)) { o.depth = a[(j * w + i) * 4]; o.peak = a[(j * w + i) * 4 + 1]; } return o; }
  field() { const { nx, ny } = this.d, b = new Float32Array(nx * ny * 4); this.r.readRenderTargetPixels(this.h[0], 0, 0, nx, ny, b); return b; }
}
