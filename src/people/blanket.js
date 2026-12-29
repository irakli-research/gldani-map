// The bed: two pillows that give way under a head, and a blanket laid over whoever is in it. It is drawn up from the foot of the bed when they lie down.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { HOME, LOFT_AT } from '../world/own.js';
import { LIT } from './skin.js';
import { at } from './rig.js';
import { clamp, smooth } from '../util.js';

const NX = 34, NY = 30, X0 = -0.70, X1 = 1.60, L = -0.555, R = 1.455, Y0 = 5.25, TOP = LOFT_AT + 0.549, LIMBS = [['root', 'spine03', 0.18, 0.085], ['legL', 'legR', 0.15, 0.05], ['spine03', 'spine01', 0.17, 0.085], ['legL', 'shinL', 0.115, 0.01], ['legR', 'shinR', 0.115, 0.01], ['shinL', 'footL', 0.085, 0.01], ['shinR', 'footR', 0.085, 0.01], ['footL', 'toeL', 0.085, 0.03], ['footR', 'toeR', 0.085, 0.03], ['foreL', 'handL', 0.075, 0.015], ['foreR', 'handR', 0.075, 0.015], ['handL', 'f32L', 0.065, 0.02], ['handR', 'f32R', 0.065, 0.02], ['armL', 'armR', 0.09, 0.06], ['spine01', 'neck01', 0.10, 0.02], ['armL', 'foreL', 0.095, 0.02], ['armR', 'foreR', 0.095, 0.02]];
const VS = /* glsl */ `in vec3 position, aN; in vec2 aUv; uniform vec4 uHouse; out vec3 vP, vN; out vec2 vUv; void main(){ float C = cos(uHouse.w), Z = sin(uHouse.w); vP = uHouse.xyz+vec3(position.x*C-position.y*Z, position.x*Z+position.y*C, position.z); vN = vec3(aN.x*C-aN.y*Z, aN.x*Z+aN.y*C, aN.z); vUv = aUv; gl_Position = uVP*vec4(vP,1.); }`;
const FS = LIT.replace('uniform float uIn;', 'const float uIn = 1.;') + /* glsl */ `in vec3 vP, vN; in vec2 vUv; out vec4 o; void main(){ even_ = 1.; vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec2 q = vUv/.17; float w = fwidth(q.x)+fwidth(q.y), seam = min(abs(fract(q.x)-.5),abs(fract(q.y)-.5)), hem = smoothstep(.17,.165,vUv.y); vec3 alb = mix(srgb(vec3(.48,.53,.62)), srgb(vec3(.88,.86,.82)), hem); alb *= (.86+.22*noise(vUv*9.).g)*mix(1.,1.-.30*smoothstep(.05,.0,seam),(1.-hem)*smoothstep(.6,.1,w)); o = vec4(fog(lit(alb,n,vP,.95,.9,sunShadow(vP,n)),vP),1.); }`;

// pillows: middle, half their size, thickness; a net of points each
const PU = 22, PV = 16, PILLOW = [[0.05, 7.19], [0.86, 7.19]], PX = 0.36, PY = 0.25, THICK = 0.19, BASE = LOFT_AT + 0.545, IN = 1 - 2 / PV, NP = (PU + 1) * (PV + 1), square = (u) => Math.sqrt(Math.max(1 - Math.abs(u) ** 3.2, 0));
/** How far up it reaches when it is drawn up by k */
export const hem = (k) => Y0 + 0.1 + (6.86 - Y0 - 0.1) * k;

export class Blanket {
  constructor(e, house) {
    this.e = e; const ix = [], net = (o, nx, ny) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = o + j * (nx + 1) + i, b = a + nx + 1; ix.push(a, a + 1, b + 1, a, b + 1, b); } }, B = (this.B = (NX + 1) * (NY + 1)); for (let q = 0; q < PILLOW.length; q++) net(B + q * NP, PU, PV); this.soft = ix.length; net(0, NX, NY); const n = B + NP * PILLOW.length, u = { uHouse: { value: house }, uHome: HOME }, o = { side: THREE.DoubleSide }; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3); this.U = new Float32Array(n * 2); this.H = new Float32Array(n);
    const g = (this.geo = geometry({ position: [this.P, 3], aN: [this.N, 3], aUv: [this.U, 2] }, new Uint16Array(ix))); for (const k in g.attributes) g.attributes[k].usage = THREE.DynamicDrawUsage; this.mesh = e.add(g, material(VS, FS, u, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }, o), maps: [true, false, false], order: 3, cull: false, live: true }); this.plump = new Float32Array(NP * PILLOW.length); this.now = new Float32Array(NP * PILLOW.length); this.pillow(0, []); this.show(false);
  }
  show(on) { this.e.show(this.mesh, on); }
  /** The pillows, dt seconds later, under these heads: [middle, radius] */
  pillow(dt, heads) {
    const { P, N, U, plump, now } = this, first = !plump[0]; if (!first && !heads.length && this.still) return; let off = 0;
    PILLOW.forEach(([cx, cy], q) => {
      for (let j = 0; j <= PV; j++) for (let i = 0; i <= PU; i++) {
        const o = q * NP + j * (PU + 1) + i, u0 = (i / PU) * 2 - 1, v0 = (j / PV) * 2 - 1, rim = i === 0 || j === 0 || i === PU || j === PV, u = Math.sin((u0 * Math.PI) / 2) * 0.5 + u0 * 0.5, v = Math.sin((v0 * Math.PI) / 2) * 0.5 + v0 * 0.5, puff = 1 - 0.05 * (1 - Math.abs(v)) * Math.abs(u) ** 3, x = cx + u * PX * (1 - 0.06 * v * v * Math.abs(u)), y = cy + v * PY * (1 - 0.10 * u * u * Math.abs(v)) + 0.01 * (q ? u : -u);
        if (first) plump[o] = now[o] = rim ? BASE : BASE + 0.03 + (THICK - 0.03) * square(u) * square(v) * puff + 0.004 * Math.sin(x * 31 + y * 12 + q) * Math.sin(y * 27 - x * 9) - 0.006 * Math.max(0, Math.sin(Math.atan2(v, u) * 9 + q)) * (u * u + v * v) * 0.6;
        let z = now[o] + (plump[o] - now[o]) * Math.min(dt * 1.2, 1); if (!rim) for (const [c, r] of heads) { const d = Math.hypot(x - c[0], y - c[1]) / r, f = d < 0.85 ? c[2] - r * Math.sqrt(1 - d * d) : c[2] - r * (0.527 - (d - 0.85) * 1.1); if (f < z) z = Math.max(f, BASE + 0.03); } now[o] = z; off = Math.max(off, plump[o] - z);
        const k = (this.B + o) * 3; P[k] = x; P[k + 1] = y; P[k + 2] = z; U[(this.B + o) * 2] = x; U[(this.B + o) * 2 + 1] = -1 - y;
      }
      for (let j = 0; j <= PV; j++) for (let i = 0; i <= PU; i++) { const o = this.B + q * NP + j * (PU + 1) + i, a = o - (i ? 1 : 0), b = o + (i < PU ? 1 : 0), c = o - (j ? PU + 1 : 0), d = o + (j < PV ? PU + 1 : 0), e = (k) => P[b * 3 + k] - P[a * 3 + k], f = (k) => P[d * 3 + k] - P[c * 3 + k], x = e(1) * f(2) - e(2) * f(1), y = e(2) * f(0) - e(0) * f(2), z = e(0) * f(1) - e(1) * f(0), l = Math.hypot(x, y, z) || 1; N[o * 3] = x / l; N[o * 3 + 1] = y / l; N[o * 3 + 2] = z / l; }
    });
    this.still = off < 0.001; for (const n of ['position', 'aN', 'aUv']) this.geo.attributes[n].needsUpdate = true;
  }
  /** Height of the bed at a place: pillow or sheet */
  over(x, y) {
    if (y > 6.92) for (let q = 0; q < PILLOW.length; q++) { const u = (x - PILLOW[q][0]) / PX, v = (y - PILLOW[q][1]) / PY; if (Math.abs(u) > 0.97 || Math.abs(v) > 0.97) continue; const at = (w) => { let s = w; for (let k = 0; k < 2; k++) s -= (Math.sin((s * Math.PI) / 2) * 0.5 + s * 0.5 - w) / (Math.cos((s * Math.PI) / 2) * Math.PI / 4 + 0.5); return s; }, i = clamp((at(u) + 1) / 2) * PU, j = clamp((at(v) + 1) / 2) * PV, i0 = Math.min(Math.floor(i), PU - 1), j0 = Math.min(Math.floor(j), PV - 1), a = i - i0, b = j - j0, o = q * NP + j0 * (PU + 1) + i0, Z = this.now; return (Z[o] * (1 - a) + Z[o + 1] * a) * (1 - b) + (Z[o + PU + 1] * (1 - a) + Z[o + PU + 2] * a) * b + 0.006; }
    return BASE;
  }
  /** sleepers: [{ rig, k }], k: how far under the blanket (0 to 1) */
  lay(sleepers) {
    const k = Math.max(0, ...sleepers.map((s) => s.k)), { P, N, U, H } = this, W = NX + 1; this.show(true); this.geo.setDrawRange(0, k > 0 ? Infinity : this.soft); if (k <= 0) return; const C = []; for (const { rig, k: own } of sleepers) for (const [a, b, r, up] of LIMBS) { const p = rig.P[at[a]], q = rig.P[at[b]]; C.push([[p[0], p[1], p[2] + up], [q[0], q[1], q[2] + up], r, own < 1 ? hem(own) + 0.02 : 99]); }
    const y1 = hem(k), bed = (x, y) => { const e = Math.max(L - x, x - R, 0), f = Math.max(5.42 - y, 0); return TOP - e * 2.4 - f * 2.2; };
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = X0 + ((X1 - X0) * i) / NX, y = Y0 + ((y1 - Y0) * j) / NY, o = j * W + i; const flat = bed(x, y); let z = flat; for (const [p, q, r, end] of C) { if (y > end) continue; const dx = q[0] - p[0], dy = q[1] - p[1], t = clamp(((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy + 1e-6)), d = Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t), c = p[2] + (q[2] - p[2]) * t + r - (d < r ? r - Math.sqrt(r * r - d * d * 0.75) : r * 0.5 + (d - r) * 0.95), c1 = end < 9 ? flat + (c - flat) * smooth(0, 0.16, end - y) : c; if (c1 > z) z = c1; } H[o] = z + 0.006 * Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - x * 5); U[o * 2] = x; U[o * 2 + 1] = y1 - y; P[o * 3] = x; P[o * 3 + 1] = y; }
    for (let r = 0; r < 2; r++) for (let j = 1; j < NY; j++) for (let i = 1; i < NX; i++) { const o = j * W + i, m = (H[o - 1] + H[o + 1] + H[o - W] + H[o + W]) / 4; H[o] = Math.max(H[o] - 0.004, H[o] * 0.45 + m * 0.55); }
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const o = j * W + i, a = H[o + (i < NX ? 1 : 0)] - H[o - (i > 0 ? 1 : 0)], b = H[o + (j < NY ? W : 0)] - H[o - (j > 0 ? W : 0)], nx = -a / (((X1 - X0) / NX) * 2), ny = -b / (((y1 - Y0) / NY) * 2), l = Math.hypot(nx, ny, 1); N[o * 3] = nx / l; N[o * 3 + 1] = ny / l; N[o * 3 + 2] = 1 / l; P[o * 3 + 2] = H[o]; }
    for (const n of ['position', 'aN', 'aUv']) this.geo.attributes[n].needsUpdate = true;
  }
}
