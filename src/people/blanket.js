// The blanket: a cloth laid over whoever is in bed. It is drawn up from the foot of the bed when they lie down.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { HOME, LOFT_AT } from '../world/own.js';
import { LIT } from './skin.js';
import { at } from './rig.js';
import { clamp } from '../util.js';

const NX = 34, NY = 30, X0 = -0.66, X1 = 1.56, L = -0.5, R = 1.4, Y0 = 5.32, TOP = LOFT_AT + 0.535, LIMBS = [['root', 'spine03', 0.18, 0.085], ['legL', 'legR', 0.15, 0.05], ['spine03', 'spine01', 0.17, 0.05], ['legL', 'shinL', 0.115, 0.01], ['legR', 'shinR', 0.115, 0.01], ['shinL', 'footL', 0.085, 0.01], ['shinR', 'footR', 0.085, 0.01], ['footL', 'toeL', 0.085, 0.03], ['footR', 'toeR', 0.085, 0.03], ['foreL', 'handL', 0.075, 0.015], ['foreR', 'handR', 0.075, 0.015], ['handL', 'f32L', 0.065, 0.02], ['handR', 'f32R', 0.065, 0.02], ['armL', 'foreL', 0.08, 0], ['armR', 'foreR', 0.08, 0]];
const VS = /* glsl */ `in vec3 position, aN; in vec2 aUv; uniform vec4 uHouse; out vec3 vP, vN; out vec2 vUv; void main(){ float C = cos(uHouse.w), Z = sin(uHouse.w); vP = uHouse.xyz+vec3(position.x*C-position.y*Z, position.x*Z+position.y*C, position.z); vN = vec3(aN.x*C-aN.y*Z, aN.x*Z+aN.y*C, aN.z); vUv = aUv; gl_Position = uVP*vec4(vP,1.); }`;
const FS = LIT.replace('uniform float uIn;', 'const float uIn = 1.;') + /* glsl */ `in vec3 vP, vN; in vec2 vUv; out vec4 o; void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec2 q = vUv/.17; float w = fwidth(q.x)+fwidth(q.y), seam = min(abs(fract(q.x)-.5),abs(fract(q.y)-.5)), hem = smoothstep(.17,.165,vUv.y); vec3 alb = mix(srgb(vec3(.48,.53,.62)), srgb(vec3(.88,.86,.82)), hem); alb *= (.86+.22*noise(vUv*9.).g)*mix(1.,1.-.30*smoothstep(.05,.0,seam),(1.-hem)*smoothstep(.6,.1,w)); o = vec4(fog(lit(alb,n,vP,.95,.9,sunShadow(vP,n)),vP),1.); }`;

/** How far up it reaches when it is drawn up by k */
export const hem = (k) => Y0 + 0.1 + (6.86 - Y0 - 0.1) * k;

export class Blanket {
  constructor(e, house) {
    this.e = e; const ix = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } const n = (NX + 1) * (NY + 1), u = { uHouse: { value: house }, uHome: HOME }, o = { side: THREE.DoubleSide }; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.U = new Float32Array(n * 2); this.H = new Float32Array(n);
    const g = (this.geo = geometry({ position: [this.P, 3], aN: [this.N, 3], aUv: [this.U, 2] }, new Uint16Array(ix))); for (const k in g.attributes) g.attributes[k].usage = THREE.DynamicDrawUsage; this.mesh = e.add(g, material(VS, FS, u, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }, o), maps: [true, false, false], order: 3, cull: false, live: true }); this.show(false);
  }
  show(on) { this.e.show(this.mesh, on); }
  /** sleepers: [{ rig, k }], k: how far under the blanket (0 to 1) */
  lay(sleepers) {
    const k = Math.max(0, ...sleepers.map((s) => s.k)), { P, N, U, H } = this, W = NX + 1; if (k <= 0) return this.show(false); this.show(true); const C = []; for (const { rig } of sleepers) for (const [a, b, r, up] of LIMBS) { const p = rig.P[at[a]], q = rig.P[at[b]]; C.push([[p[0], p[1], p[2] + up], [q[0], q[1], q[2] + up], r]); }
    const y1 = hem(k), bed = (x, y) => { const e = Math.max(L - x, x - R, 0), f = Math.max(5.42 - y, 0); return TOP - e * 2.4 - f * 2.2; };
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = X0 + ((X1 - X0) * i) / NX, y = Y0 + ((y1 - Y0) * j) / NY, o = j * W + i; let z = bed(x, y); for (const [p, q, r] of C) { const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy + 1e-6)), d = Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t), c = p[2] + (q[2] - p[2]) * t + r - (d < r ? r - Math.sqrt(r * r - d * d * 0.75) : r * 0.5 + (d - r) * 0.95); if (c > z) z = c; } H[o] = z + 0.006 * Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - x * 5); U[o * 2] = x; U[o * 2 + 1] = y1 - y; P[o * 3] = x; P[o * 3 + 1] = y; }
    for (let r = 0; r < 2; r++) for (let j = 1; j < NY; j++) for (let i = 1; i < NX; i++) { const o = j * W + i, m = (H[o - 1] + H[o + 1] + H[o - W] + H[o + W]) / 4; H[o] = Math.max(H[o] - 0.004, H[o] * 0.45 + m * 0.55); }
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const o = j * W + i, a = H[o + (i < NX ? 1 : 0)] - H[o - (i > 0 ? 1 : 0)], b = H[o + (j < NY ? W : 0)] - H[o - (j > 0 ? W : 0)], nx = -a / (((X1 - X0) / NX) * 2), ny = -b / (((y1 - Y0) / NY) * 2), l = Math.hypot(nx, ny, 1); N[o * 3] = nx / l; N[o * 3 + 1] = ny / l; N[o * 3 + 2] = 1 / l; P[o * 3 + 2] = H[o]; }
    for (const n of ['position', 'aN', 'aUv']) this.geo.attributes[n].needsUpdate = true;
  }
}
