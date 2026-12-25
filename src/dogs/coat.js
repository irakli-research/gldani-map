// How a dog is drawn: a bending body, and on top of it thin layers of hair that open up as the camera comes close.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { BONES } from './form.js';

const N = BONES.length;
const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol, aW, aG; in uvec4 aB; in float aK, aS; uniform vec4 uB[${N * 3}]; uniform vec4 uAt, uLife; out vec3 vP, vN, vR, vT, vG; out vec4 vC; out vec3 vS; flat out int vK;
void main(){ vec3 q = position*2.-1.; mat4x3 M = mat4x3(0.); for (int i = 0; i < 4; i++) { int k = int(aB[i])*3; float w = aW[i]; M[0] += w*vec3(uB[k].x,uB[k+1].x,uB[k+2].x); M[1] += w*vec3(uB[k].y,uB[k+1].y,uB[k+2].y); M[2] += w*vec3(uB[k].z,uB[k+1].z,uB[k+2].z); M[3] += w*vec3(uB[k].w,uB[k+1].w,uB[k+2].w); }
  float br = 0.; for (int i = 0; i < 4; i++) br += (aB[i] == 1u || aB[i] == 2u) ? aW[i] : 0.; vec3 n0 = normalize(aN.xyz+1e-5); vec3 p = M*vec4(q+n0*br*uLife.x*smoothstep(.55,.0,abs(n0.x)),1.), n = normalize(mat3(M)*n0), t = normalize(mat3(M)*aG.xyz+1e-5);
  float len = aCol.a*.1; vec3 d = normalize(n*(1.-.62*aS)+t*1.05*aS+vec3(0.,0.,-.28)*aS*min(len*18.,1.)); p += d*len*aS; p.xy += (vec2(sin(uTime*2.3+p.x*9.),cos(uTime*1.9+p.y*8.))*.0016*(1.+length(uWind)*.4))*aS*aS*min(len*30.,1.);
  float c = cos(uAt.w), s = sin(uAt.w); vP = vec3(uAt.x+p.x*c-p.y*s, uAt.y+p.x*s+p.y*c, uAt.z+p.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vT = vec3(t.x*c-t.y*s, t.x*s+t.y*c, t.z); vR = q; vG = aG.xyz; vC = aCol; vS = vec3(aS, aN.w, aG.w); vK = int(aK+.5); if (vK == 1) vT = aG.xyz; if (vK == 1) vR = n0; gl_Position = uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN, vR, vT, vG; in vec4 vC; in vec3 vS; flat in int vK; out vec4 o; uniform vec4 uLife, uHair;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 v = normalize(vP-uCam), n = normalize(vN); float t = vS.x, ao = vS.y, sun = sunShadow(vP+n*.01,n), gao = groundAO(vP.xy); vec3 alb = srgb(vC.rgb), c; ao *= mix(.75,1.,gao);
  if (vK == 1) { // eye: iris, pupil, wet surface; the lid comes down over it
    float a = dot(normalize(vR),normalize(vT)), r = acos(clamp(a,-1.,1.)); vec3 iris = alb*(.7+.9*n3(vR*26.)); alb = mix(vec3(.16,.13,.12), iris*.75, smoothstep(1.20,1.10,r)); alb *= 1.-.85*smoothstep(.95,1.12,r)*(1.-smoothstep(1.15,1.3,r)); alb = mix(alb, vec3(.003), smoothstep(.62,.52,r)); float lid = vR.z-(1.05-uLife.y*2.2);
    if (lid > 0.) { c = shade(vec3(.018,.014,.012),n,vP,.6,0.,ao*.7,sun); } else { c = shade(alb,n,vP,.5,0.,ao*.6,sun); vec3 q = reflect(v,n); c += skyAt(vec3(q.xy,abs(q.z)+.05),1.5)*.035; vec3 h = normalize(uSunDir-v); c += uSunCol*sun*pow(max(dot(n,h),0.),900.)*3.; } o = vec4(fog(c,vP),soft_); return; }
  if (vK == 2) { o = vec4(fog(shade(alb,n,vP,.35,0.,ao,sun),vP),soft_); return; }
  float len = vC.a*.1, px = length(fwidth(vR)), gloss = vS.z, fine = n3(vR*90.), clump = n3(vR*vec3(38.,46.,38.)); vec3 T = normalize(vT-n*dot(vT,n)*.6+1e-4);
  if (t > 0.) { if (len < .0012) discard; float dens = mix(330.,205.,smoothstep(.01,.05,len)); vec3 g = normalize(vG+1e-4), q = (vR-g*dot(vR,g)*.62)*dens; vec3 id = floor(q), f = fract(q)-.5; float h = h3(id), tall = (.35+.65*h)*(.62+.6*clump); vec2 j = vec2(h3(id+7.),h3(id+13.))-.5; float d = length(f-vec3(j*.35,0.)), w = .62*(1.-pow(t/max(tall,.05),1.6)), sm = clamp(px*dens,.06,1.); float a = smoothstep(w+sm*.35,w-sm*.35,d)*step(t,tall); a = mix(a, clamp(1.15-t*1.25,0.,1.)*.8, smoothstep(.7,1.6,px*dens)); if (a < uHair.x) discard; alb *= 1.+(h-.45)*mix(.10,.42,smoothstep(.004,.02,len)); }
  alb *= .86+.28*fine; alb *= mix(1., mix(mix(.72,.42,smoothstep(.006,.025,len)),1.1,pow(t,.65)), uHair.y*smoothstep(.002,.012,len)); 
  float wrap = .28*smoothstep(.002,.02,len); vec3 nn = normalize(n+T*.12*t); c = shade(alb,nn,vP,mix(.82,.28,gloss),0.,ao*mix(1.,.55+.45*t,uHair.y*smoothstep(.002,.012,len)),sun); c += alb*uSunCol*sun*max(wrap-abs(dot(n,uSunDir))*wrap,0.)*.35*ao;
  vec3 h = normalize(uSunDir-v); float th = dot(T,h), sp = pow(max(1.-th*th,0.),70.)*max(dot(n,uSunDir)*.6+.4,0.); c += uSunCol*sun*sp*(.018+.06*alb)*ao*(1.-gloss); float rim = pow(1.-max(-dot(v,n),0.),3.); c += alb*irradiance(vec3(-v.xy,.3))*rim*.22*ao;
  if (uWet > .3) c *= 1.-.22*uWet*(1.-gloss); o = vec4(fog(c,vP),soft_); }`;

/** Meshes of one dog: the body with its shadow, and hair in up to `layers` layers */
export class Coat {
  constructor(e, m, layers) {
    this.e = e; this.layers = layers; this.B = new Float32Array(N * 12); const u = (this.u = { uB: { value: this.B }, uAt: { value: new THREE.Vector4() }, uLife: { value: new THREE.Vector4() }, uHair: { value: new THREE.Vector4(0.5, 0, 0, 0) } }), at = (S, n) => ({ position: [m.pos, 3, true], aN: [m.nor, 4, true], aCol: [m.col, 4, true], aB: [m.bi, 4], aW: [m.bw, 4, true], aG: [m.comb, 4, true], aK: [m.kind, 1], aS: [S, 1, false, true], n }); const whole = at(new Float32Array([0]), 1), hairs = at(Float32Array.from({ length: layers }, (_, i) => (i + 1) / layers), layers), pack = ({ n, ...a }, ix) => { const g = geometry(a, ix, null, n); g.setAttribute('aB', Object.assign(new THREE.BufferAttribute(m.bi, 4), { gpuType: THREE.IntType })); return g; };
    this.body = e.add(pack(whole, m.idx), material(VS, FS, u), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }), maps: [true, true, false], order: 3, cull: false, live: true }); this.gh = pack(hairs, m.idx.subarray(0, m.solid)); this.hair = e.add(this.gh, material(VS, FS, u), { order: 4, cull: false });
  }
  /** D: metres to the camera; a dog far away is only its body */
  show(on, D) { const { e } = this, k = !on ? 0 : Math.round(this.layers * Math.min(1, Math.max(0, 1.25 - D / 34))); e.show(this.body, on); e.show(this.hair, k > 1); this.u.uHair.value.set(0.5, k > 1 ? 1 : 0.25, 0, 0); if (k > 1 && this.k !== k) { this.k = k; const S = this.gh.attributes.aS; for (let i = 0; i < k; i++) S.array[i] = (i + 1) / k; S.needsUpdate = true; this.gh.instanceCount = k; } }
}
