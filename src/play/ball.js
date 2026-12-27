// The balls: a football with dark patches and an orange basketball with its seams, both painted by the shader.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';

const CAP = 32, VS = /* glsl */ `in vec3 position; in vec4 iA, iB; out vec3 vP, vN, vO; flat out float vK; void main(){ vec3 p = position, t = 2.*cross(iB.xyz,p), n = p+iB.w*t+cross(iB.xyz,t); vK = sign(iA.w); vO = p; vN = n; vP = iA.xyz+n*abs(iA.w); gl_Position = uVP*vec4(vP,1.); }`;
// the twelve patches lie where the corners of an icosahedron are; the seams of a basketball are two great circles and two bows
const FS = /* glsl */ `in vec3 vP, vN, vO; flat in float vK; out vec4 o; float ln(float d, float w){ float p = max(fwidth(d),1e-4); return clamp((w-abs(d))/p+.5,0.,1.); }
void main(){ vec3 n = normalize(vN+1e-5), q = normalize(vO), alb; float rough = .5; if (vK > 0.) { vec3 a = abs(q); float g = 1.618034, d = max(max(dot(a,vec3(0.,1.,g)),dot(a,vec3(1.,g,0.))),dot(a,vec3(g,0.,1.)))/1.902113; float p = max(fwidth(d),1e-4), k = clamp((d-.925)/p+.5,0.,1.); alb = mix(vec3(.80,.81,.80), vec3(.035,.037,.045), k); }
  else { float s = max(ln(q.x,.022), max(ln(q.y,.022), ln(length(vec2(q.x*.62,abs(q.z)-1.12))-.60,.022))); alb = mix(vec3(.56,.185,.055), vec3(.03,.024,.02), s); rough = .72; }
  float sun = sunShadow(vP+n*.02,n); vec3 c = shade(alb,n,vP,rough,0.,.62+.38*clamp(n.z*.8+.6,0.,1.),sun); o = vec4(fog(c,vP),soft_); }`;

function sphere(n = 14, m = 9) { const P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * 6.283185, b = (j / m) * Math.PI; P.push(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), -Math.cos(b)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } return { P: new Float32Array(P), I: new Uint16Array(I) }; }

export class Balls {
  constructor(e) { this.e = e; const f = sphere(); this.A = new Float32Array(CAP * 4); this.B = new Float32Array(CAP * 4); this.g = geometry({ position: [f.P, 3], iA: [this.A, 4, false, true], iB: [this.B, 4, false, true] }, f.I, null, CAP); for (const k of ['iA', 'iB']) this.g.attributes[k].usage = THREE.DynamicDrawUsage; const o = { side: THREE.DoubleSide }; this.mesh = e.add(this.g, material(VS, FS, {}, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms() }, o), maps: [true, true, false], order: 3, cull: false, live: true }); this.n = 0; e.show(this.mesh, false); }
  /** x, y, z: middle; r: radius, negative for a basketball; q: how it is turned */
  put(x, y, z, r, q) { if (this.n >= CAP) return; const k = this.n++ * 4; this.A[k] = x; this.A[k + 1] = y; this.A[k + 2] = z; this.A[k + 3] = r; this.B.set(q, k); }
  send() { const n = this.n; this.n = 0; this.g.instanceCount = n; if (n) for (const k of ['iA', 'iB']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.e.show(this.mesh, n > 0); }
}
