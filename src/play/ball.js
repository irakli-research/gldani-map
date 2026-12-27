// The balls: a football with dark patches, an orange basketball with its seams and a small yellow one for padel, and the rackets for it, all painted by the shader. One mesh holds ball and
// racket; every copy shows only one of the two.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';

// iA.w: radius of a football, minus that of a basketball, less than 0.05 for the padel ball; from 2 on a racket and its colours. aS: 1 on the racket's points
const CAP = 48, VS = /* glsl */ `in vec3 position; in float aS; in vec4 iA, iB; out vec3 vP, vN, vO; flat out float vK; void main(){ vK = iA.w > 1. ? iA.w : iA.w > .05 ? 1. : iA.w > 0. ? 0. : -1.; if ((aS > .5) != (vK > 1.5)) { gl_Position = vec4(2.,2.,2.,1.); return; } vec3 p = position, t = 2.*cross(iB.xyz,p), n = p+iB.w*t+cross(iB.xyz,t); vO = p; vN = n; vP = iA.xyz+n*(aS > .5 ? 1. : abs(iA.w)); gl_Position = uVP*vec4(vP,1.); }`;
// the twelve patches lie where the corners of an icosahedron are; the seams of a basketball are two great circles and two bows
const FS = /* glsl */ `in vec3 vP, vN, vO; flat in float vK; out vec4 o; float ln(float d, float w){ float p = max(fwidth(d),1e-4); return clamp((w-abs(d))/p+.5,0.,1.); }
void main(){ vec3 n = normalize(vN+1e-5), q = normalize(vO), alb; float rough = .5;
  if (vK > 1.5) { n = normalize(cross(dFdx(vP),dFdy(vP))); if (dot(n,uCam-vP) < 0.) n = -n; vec2 c = vO.xy-vec2(0.,.25); float e = length(c/vec2(.13,.145)), p = max(fwidth(vO.x)+fwidth(vO.y),1e-4), k = mod(vK,4.), face = step(.0165,abs(vO.z))*step(.09,vO.y);
    if (face > .5 && vO.y < .135 && vO.y > .098 && abs(vO.x) < (vO.y-.09)*.75) discard; // the opening above the handle
    vec3 a = k < .5 ? vec3(.62,.08,.07) : k < 1.5 ? vec3(.05,.17,.48) : k < 2.5 ? vec3(.60,.62,.62) : vec3(.62,.42,.04), b = k == 2. ? vec3(.05,.06,.07) : vec3(.02,.021,.024); vec2 g = (fract(c/.021+.5)-.5)*.021; float hole = clamp((.0055-length(g))/p+.5,0.,1.)*step(e,.80);
    alb = mix(b, a, face*clamp((.90-e)/max(fwidth(e),1e-4)+.5,0.,1.)); alb = mix(alb, vec3(.012), max(hole, .10*step(e,.80)*step(.012,p))*face); if (vO.y < .075) alb = k > 1.5 ? vec3(.62) : vec3(.03); rough = mix(.38,.8,step(vO.y,.075)); }
  else if (vK == 0.) { alb = mix(vec3(.60,.72,.06), vec3(.80,.82,.74), ln(length(vec2(q.x*.62,abs(q.z)-1.12))-.60,.05)); rough = .95; }
  else if (vK > 0.) { vec3 a = abs(q); float g = 1.618034, d = max(max(dot(a,vec3(0.,1.,g)),dot(a,vec3(1.,g,0.))),dot(a,vec3(g,0.,1.)))/1.902113; float p = max(fwidth(d),1e-4), k = clamp((d-.925)/p+.5,0.,1.); alb = mix(vec3(.80,.81,.80), vec3(.035,.037,.045), k); }
  else { float s = max(ln(q.x,.022), max(ln(q.y,.022), ln(length(vec2(q.x*.62,abs(q.z)-1.12))-.60,.022))); alb = mix(vec3(.56,.185,.055), vec3(.03,.024,.02), s); rough = .72; }
  float sun = sunShadow(vP+n*.02,n); vec3 c = shade(alb,n,vP,rough,0.,.62+.38*clamp(n.z*.8+.6,0.,1.),sun); o = vec4(fog(c,vP),soft_); }`;

function sphere(n = 14, m = 9) { const P = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = (i / n) * 6.283185, b = (j / m) * Math.PI; P.push(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), -Math.cos(b)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b + 1, a, b + 1, b); } return { P: new Float32Array(P), I: new Uint16Array(I) }; }

/** A padel racket: x across, y along the handle from the middle of the hand, z out of its face, in metres */
function racket(n = 20) {
  const P = [], I = [], z = 0.018, ring = Array.from({ length: n - 1 }, (_, i) => { const a = -1.22 + (i / (n - 2)) * 5.58; return [Math.cos(a) * 0.13, 0.25 + Math.sin(a) * 0.145]; }); ring.push([-0.017, 0.07], [0.017, 0.07]); const m = ring.length;
  for (const s of [z, -z]) { for (const [x, y] of ring) P.push(x, y, s); P.push(0, 0.25, s); } for (let i = 0; i < m; i++) { const j = (i + 1) % m, b = m + 1; I.push(m, i, j, b + m, b + j, b + i, i, b + i, b + j, i, b + j, j); }
  const o = P.length / 3; for (const y of [-0.075, 0.075]) for (const [x, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x * 0.016, y, w * 0.017); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(o + i, o + j, o + 4 + j, o + i, o + 4 + j, o + 4 + i); } I.push(o, o + 2, o + 1, o, o + 3, o + 2, o + 4, o + 5, o + 6, o + 4, o + 6, o + 7); return { P, I };
}

export class Balls {
  constructor(e) { this.e = e; const f = sphere(), r = racket(), n = f.P.length / 3, P = new Float32Array([...f.P, ...r.P]), S = new Float32Array(P.length / 3).fill(1, n), I = new Uint16Array([...f.I, ...r.I.map((i) => i + n)]); this.A = new Float32Array(CAP * 4); this.B = new Float32Array(CAP * 4); this.g = geometry({ position: [P, 3], aS: [S, 1], iA: [this.A, 4, false, true], iB: [this.B, 4, false, true] }, I, null, CAP); for (const k of ['iA', 'iB']) this.g.attributes[k].usage = THREE.DynamicDrawUsage; const o = { side: THREE.DoubleSide }; this.mesh = e.add(this.g, material(VS, FS, {}, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms() }, o), maps: [true, true, false], order: 3, cull: false, live: true }); this.n = 0; e.show(this.mesh, false); }
  /** x, y, z: middle; r: radius, negative for a basketball, or 4 and more for a racket (its colours); q: how it is turned */
  put(x, y, z, r, q) { if (this.n >= CAP) return; const k = this.n++ * 4; this.A[k] = x; this.A[k + 1] = y; this.A[k + 2] = z; this.A[k + 3] = r; this.B.set(q, k); }
  send() { const n = this.n; this.n = 0; this.g.instanceCount = n; if (n) for (const k of ['iA', 'iB']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } this.e.show(this.mesh, n > 0); }
}
