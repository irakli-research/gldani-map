// Umbrellas over the heads of passers-by when it rains.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { N } from './motion.js';
import { hash } from '../util.js';

const CAP = 160, HAND = 17, CLOTH = ['#17191d', '#17191d', '#20242c', '#1d2a44', '#5b2530', '#23483f', '#7d2a2e', '#3a3d40', '#8a7a66', '#2f6fa8', '#b0352f'], RIB = 8, R = 0.52, H = 0.2, TOP = 0.78;
const VS = /* glsl */ `in vec3 position; in vec4 aN; in vec4 iA, iB; out vec3 vP, vN; flat out vec3 vC; out float vK;
void main(){ vec3 p = position, n = aN.xyz; float t = iB.w, u = cos(t), w = sin(t); p = vec3(p.x*u-p.z*w, p.y, p.x*w+p.z*u); n = vec3(n.x*u-n.z*w, n.y, n.x*w+n.z*u); float c = cos(iA.w), s = sin(iA.w); vP = iA.xyz+vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vC = iB.rgb; vK = aN.w; gl_Position = uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN; flat in vec3 vC; in float vK; out vec4 o; void main(){ vec3 n = normalize(vN+1e-5); bool rod = vK > .5, in_ = !gl_FrontFacing; if (in_ && !rod) n = -n; vec3 alb = rod ? vec3(.30) : srgb(vC)*(in_ ? .75 : 1.); float sun = sunShadow(vP+n*.02,n); vec3 c = shade(alb,n,vP,rod ? .35 : .45,rod ? .6 : 0.,in_ ? .45 : 1.,sun); if (!rod) c += alb*uSunCol*max(dot(-n,uSunDir),0.)*.22; o = vec4(fog(c,vP),soft_); }`;

function form() {
  const P = [], M = [], I = [], add = (p, n, k) => (P.push(...p), M.push(n[0] * 127, n[1] * 127, n[2] * 127, k ? 127 : 0), P.length / 3 - 1), S = 4, W = 3;
  // the cloth sags between the ribs
  for (let r = 0; r < RIB; r++) { const at = (i, j) => { const f = i / S, q = ((r + j / W) / RIB) * 6.28319, dip = 1 - 0.10 * Math.sin((j / W) * Math.PI) * f, rad = R * f * dip; return [Math.cos(q) * rad, Math.sin(q) * rad, TOP - H * f * f * (1 + 0.12 * Math.sin((j / W) * Math.PI))]; }, id = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= W; j++) { const a = at(Math.max(i, 0.2) - 0.1, j), b = at(Math.max(i, 0.2) + 0.1, j), c = at(Math.max(i, 0.2), j - 0.1), d = at(Math.max(i, 0.2), j + 0.1), u = b.map((v, k) => v - a[k]), v = d.map((q, k) => q - c[k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; id.push(add(at(i, j), n.map((q) => q / l), 0)); } for (let i = 0; i < S; i++) for (let j = 0; j < W; j++) { const a = id[i * (W + 1) + j], b = id[(i + 1) * (W + 1) + j], c = id[(i + 1) * (W + 1) + j + 1], d = id[i * (W + 1) + j + 1]; I.push(a, b, c, a, c, d); } }
  const tube = (z0, z1, r) => { const a = [0, 1, 2, 3, 4].map((i) => { const q = i * 1.2566, n = [Math.cos(q), Math.sin(q), 0]; return [add([n[0] * r, n[1] * r, z0], n, 1), add([n[0] * r, n[1] * r, z1], n, 1)]; }); for (let i = 0; i < 5; i++) { const k = (i + 1) % 5; I.push(a[i][0], a[k][0], a[k][1], a[i][0], a[k][1], a[i][1]); } }; tube(-0.09, 0.06, 0.013); tube(0.04, TOP + 0.05, 0.005); return { P: new Float32Array(P), M: new Int8Array(M), I: new Uint16Array(I) };
}

export class Umbrellas {
  constructor(e) { this.e = e; const f = form(); this.A = new Float32Array(CAP * 4); this.C = new Float32Array(CAP * 4); this.g = geometry({ position: [f.P, 3], aN: [f.M, 4, true], iA: [this.A, 4, false, true], iB: [this.C, 4, false, true] }, f.I, null, CAP); for (const k of ['iA', 'iB']) this.g.attributes[k].usage = THREE.DynamicDrawUsage; const o = { side: THREE.DoubleSide }; this.mesh = e.add(this.g, material(VS, FS, {}, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms() }, o), maps: [true, true, false], order: 3, cull: false, live: true }); e.show(this.mesh, false); }
  /** The handle is in the right hand, wherever the movement has it */
  put(i, p, z, turn, B) {
    if (i >= CAP) return; const g = B.grip, at = (f) => { const k = (f * N + HAND) * 12, F = B.F; return [0, 4, 8].map((r) => F[k + r] * g[0] + F[k + r + 1] * g[1] + F[k + r + 2] * g[2] + F[k + r + 3]); }, a = at(p.m0), b = at(p.m1), h = a.map((v, j) => (v + (b[j] - v) * p.k) * p.size), c = Math.cos(turn), s = Math.sin(turn), k = i * 4, col = (p.cloth ??= [1, 3, 5].map((q) => parseInt(CLOTH[Math.floor(hash(p.id * 2.3) * CLOTH.length)].slice(q, q + 2), 16) / 255));
    this.A[k] = p.x + h[0] * c - h[1] * s; this.A[k + 1] = p.y + h[0] * s + h[1] * c; this.A[k + 2] = z + h[2]; this.A[k + 3] = turn; this.C.set(col, k); this.C[k + 3] = 0.2 + hash(p.id) * 0.12;
  }
  send(n) { n = Math.min(n, CAP); this.g.instanceCount = n; if (n) for (const k of ['iA', 'iB']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.e.show(this.mesh, n > 0); }
}
