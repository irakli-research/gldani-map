// How a cat is drawn: a bending body in its own colours, and layers of short dense hair that open up as the camera comes close.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { HOME } from '../world/own.js';
import { LIT } from '../people/skin.js';
import { BONES } from './form.js';
import { thin } from './rig.js';

const N = BONES.length, light = (c) => [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16) / 255; return v * v * (v * 0.305306 + 0.682171) + v * 0.0125229; });
/** uLife: breath, shut eyes, size, fullness. uHair: cut, layers on, puffed up, how much single hairs differ */
const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol, aW, aG; in uvec4 aB; in float aK, aS; uniform vec4 uB[${N * 3}]; uniform vec4 uAt, uLife, uHair; out vec3 vP, vN, vR, vT, vG; out vec4 vC; out vec3 vS; flat out int vK;
void main(){ vec3 q = position-.5; mat4x3 M = mat4x3(0.); for (int i = 0; i < 4; i++) { int k = int(aB[i])*3; float w = aW[i]; if (w == 0.) continue; M[0] += w*vec3(uB[k].x,uB[k+1].x,uB[k+2].x); M[1] += w*vec3(uB[k].y,uB[k+1].y,uB[k+2].y); M[2] += w*vec3(uB[k].z,uB[k+1].z,uB[k+2].z); M[3] += w*vec3(uB[k].w,uB[k+1].w,uB[k+2].w); }
  float trunk = 0., tail = 0.; for (int i = 0; i < 4; i++) { trunk += (aB[i] == 1u || aB[i] == 2u) ? aW[i] : 0.; tail += (aB[i] >= 11u && aB[i] < 18u) ? aW[i] : 0.; } int k = int(aK+.5); vec3 n0 = normalize(aN.xyz+1e-5), g0 = aG.xyz+vec3(1e-5); float full = k == 0 ? uLife.w*smoothstep(0.,.006,aCol.a*.02)+uHair.z*.0045*tail : 0.;
  vec3 p = M*vec4(q+n0*(trunk*uLife.x*smoothstep(.8,.0,abs(n0.x))+full),1.), n = normalize(mat3(M)*n0), t = normalize(mat3(M)*g0+1e-5); float len = aCol.a*.02*(1.+uHair.z*(1.1*tail+.6*trunk));
  vec3 d = normalize(n*mix(1.-.66*aS,1.,uHair.z*.7)+t*1.2*aS*(1.-.75*uHair.z)+vec3(0.,0.,-.22)*aS*min(len*50.,1.)); p += d*len*aS; p.xy += vec2(sin(uTime*2.3+p.x*19.),cos(uTime*1.9+p.y*17.))*.0005*(1.+length(uWind)*.4)*aS*aS*min(len*80.,1.);
  p *= uLife.z; float c = cos(uAt.w), s = sin(uAt.w); vP = vec3(uAt.x+p.x*c-p.y*s, uAt.y+p.x*s+p.y*c, uAt.z+p.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vT = vec3(t.x*c-t.y*s, t.x*s+t.y*c, t.z); vR = q; vG = g0; vC = aCol; vS = vec3(aS, aN.w, aG.w); vK = k; if (k == 1) { vT = g0; vR = n0; }
  if (k == 3) { float D = length(uCam-vP), r = .00033, w = uPx*D*.24; vP += vN*max(w-r,0.)*step(.5,uHair.y); if (D > 3.2 || uHair.y < .5) { gl_Position = vec4(2.,2.,2.,1.); return; } } gl_Position = uVP*vec4(vP,1.); }`;
const FS = LIT + /* glsl */ `in vec3 vP, vN, vR, vT, vG; in vec4 vC; in vec3 vS; flat in int vK; out vec4 o; uniform vec4 uLife, uHair; uniform vec3 uLid; uniform float uPupil;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
void main(){ vec3 v = normalize(vP-uCam), n = normalize(vN); float t = vS.x, ao = vS.y, sun = sunShadow(vP+n*.008,n), dim = 1.-uIn*.7; vec3 alb = srgb(vC.rgb), c;
  if (vK == 1) { // eye: a wide iris, an upright pupil that opens in the dark, a wet surface; the lids close over it
    vec3 T = normalize(vT), m = normalize(vR), X = normalize(cross(vec3(0.,0.,1.),T)), Z = cross(T,X); float a = dot(m,X), b = dot(m,Z), r = length(vec2(a,b)), up = mix(.92,-.30,uLife.y)-.42*a*a, lo = mix(-.86,-.34,uLife.y)+.30*a*a, px = fwidth(b)+1e-4, e = min(up-b,b-lo);
    if (e < 0.) { float rim = smoothstep(.13,.02,-e); alb = mix(uLid, vec3(.012,.009,.008), rim*.93); c = lit(alb,n,vP,mix(.8,.5,rim),ao*.8,sun); o = vec4(fog(c,vP),soft_); return; }
    float w = mix(.075,.56,uPupil), h = .66, s = abs(a)-w*sqrt(max(1.-b*b/(h*h),0.))*mix(1.,1.05,uPupil), hole = smoothstep(px,-px,s)*step(abs(b),h); vec2 q = vec2(a,b)/max(r,1e-3); float ray = n3(vec3(q*11.,r*3.))*.6+n3(vec3(q*27.,r*5.))*.4;
    vec3 iris = alb*(.62+.75*ray)*mix(vec3(.80,1.10,.72),vec3(1.12,1.,.80),smoothstep(.2,.7,r)); iris *= 1.+.55*smoothstep(-.3,.6,-b)*.6; iris *= 1.-.78*smoothstep(.76,.93,r); alb = mix(iris*1.12, vec3(.0025), hole); alb *= smoothstep(0.,.20,up-b)*.55+.45; // the upper lid throws a shade on the ball
    c = lit(alb,n,vP,.5,ao*.75,sun); vec3 rr = reflect(v,n), hv = normalize(uSunDir-v); float fr = .035+.5*pow(1.-max(-dot(v,n),0.),5.); c += skyAt(vec3(rr.xy,abs(rr.z)+.05),1.5)*fr*dim*(1.-.7*uIn); c += uSunCol*sun*pow(max(dot(n,hv),0.),1400.)*3.*dim; vec3 k = normalize(vec3(-v.xy*.4,.9)); c += vec3(.9,.95,1.)*smoothstep(.985,.993,dot(normalize(rr+1e-4),k))*.10*(irradiance(k).g*.4+.02); o = vec4(fog(c,vP),soft_); return; }
  if (vK >= 2) { c = lit(alb,n,vP,.35,vK == 3 ? .9 : ao,sun); o = vec4(fog(c,vP),soft_); return; }
  float len = vC.a*.02, px = length(fwidth(vR)), gloss = vS.z, fine = n3(vR*210.), clump = n3(vR*vec3(95.,120.,95.)), hair = smoothstep(.0006,.004,len); vec3 T = normalize(vT-n*dot(vT,n)*.6+1e-4);
  if (t > 0.) { if (len < .0006) discard; float dens = mix(980.,620.,smoothstep(.003,.014,len)); vec3 g = normalize(vG+1e-4), q = (vR-g*dot(vR,g)*.72)*dens; vec3 id = floor(q), f = fract(q)-.5; float h = h3(id), tall = (.42+.58*h)*(.66+.55*clump); vec2 j = vec2(h3(id+7.),h3(id+13.))-.5; float d = length(f-vec3(j*.35,0.)), w = .64*(1.-pow(t/max(tall,.05),1.7)), sm = clamp(px*dens,.06,1.); float a = smoothstep(w+sm*.35,w-sm*.35,d)*step(t,tall); a = mix(a, clamp(1.15-t*1.25,0.,1.)*.8, smoothstep(.7,1.6,px*dens)); if (a < uHair.x) discard; alb *= 1.+(h-.45)*mix(.10,.62,uHair.w)*hair; alb = mix(alb, alb*vec3(.50,.47,.45), uHair.w*.6*step(.55,h3(id+3.))*smoothstep(.35,.8,t)); }
  alb *= .90+.20*fine; alb *= mix(1., mix(mix(.74,.50,smoothstep(.004,.014,len)),1.08,pow(t,.65)), uHair.y*hair);
  float dark = 1.-smoothstep(.02,.14,dot(alb,vec3(.3,.6,.1))), wrap = .26*hair, open = ao*mix(1.,.55+.45*t,uHair.y*hair); vec3 nn = normalize(n+T*.12*t); c = lit(alb,nn,vP,mix(.80,.30,gloss),open,sun); c += alb*uSunCol*sun*max(wrap-abs(dot(n,uSunDir))*wrap,0.)*.35*ao*dim;
  vec3 h = normalize(uSunDir-v); float th = dot(T,h), sp = pow(max(1.-th*th,0.),mix(60.,130.,dark))*max(dot(n,uSunDir)*.6+.4,0.); c += uSunCol*sun*sp*(.016+.035*dark+.06*alb)*ao*(1.-gloss)*dim; float rim = pow(1.-max(-dot(v,n),0.),3.); c += (alb+.018*dark)*irradiance(vec3(-v.xy,.3))*rim*.24*ao*dim; c += irradiance(vec3(T.xy*.3,.9))*.010*dark*max(n.z,0.)*ao*dim;
  if (uWet > .3) c *= 1.-.18*uWet*(1.-gloss)*(1.-uIn); o = vec4(fog(c,vP),soft_); }`;

/** What all five share: the mesh in three finenesses */
export class Form {
  constructor(m) { this.m = m; this.buf = {}; const a = (n, S, k, norm) => (this.buf[n] = new THREE.BufferAttribute(S, k, norm)); a('position', m.pos, 3, true); a('aN', m.nor, 4, true); a('aW', m.bw, 4, true); a('aG', m.comb, 4, true); a('aK', m.kind, 1, false); this.buf.aB = Object.assign(new THREE.BufferAttribute(m.bi, 4), { gpuType: THREE.IntType }); this.whole = new THREE.BufferAttribute(m.idx, 1); this.skin = new THREE.BufferAttribute(m.idx.subarray(0, m.solid), 1); this.down = new THREE.BufferAttribute(thin(m.pos, m.idx.subarray(0, m.solid), 0.0062), 1); const body = m.idx.subarray(0, m.solid + 2 * 24 * 16 * 6); this.mid = new THREE.BufferAttribute(thin(m.pos, body, 0.0062), 1); this.far = new THREE.BufferAttribute(thin(m.pos, body, 0.0135), 1); }
  geometry(col, idx, layers) { const g = new THREE.InstancedBufferGeometry(); g.instanceCount = layers ? layers.length : 1; for (const k in this.buf) g.setAttribute(k, this.buf[k]); g.setAttribute('aCol', col); g.setAttribute('aS', new THREE.InstancedBufferAttribute(layers || new Float32Array([0]), 1)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9); return g; }
}
/** Meshes of one cat: the body with its shadow, and hair in up to `layers` layers */
export class Coat {
  constructor(e, form, cat, layers, house) {
    this.e = e; this.layers = layers; this.form = form; this.B = new Float32Array(N * 12); const u = (this.u = { uB: { value: this.B }, uAt: { value: new THREE.Vector4() }, uLife: { value: new THREE.Vector4(0, 0, cat.s, cat.fat) }, uHair: { value: new THREE.Vector4(0.5, 0, 0, cat.tick) }, uLid: { value: new THREE.Vector3(...light(cat.lid)) }, uPupil: { value: 0.3 }, uHouse: { value: house }, uHome: HOME, uIn: { value: 0 } }), col = new THREE.BufferAttribute(form.m.col[cat.id], 4, true), at = Float32Array.from({ length: layers }, (_, i) => (i + 1) / layers); const mat = material(VS, FS, u);
    this.body = e.add(form.geometry(col, form.whole), mat, { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }), maps: [true, true, false], order: 3, cull: false, live: true }); this.gh = form.geometry(col, form.skin, at); this.hair = e.add(this.gh, mat, { order: 4, cull: false });
  }
  /** D: metres to the camera; from afar a cat is only its body, and a thinner one */
  show(on, D) {
    const { e, form: F } = this, k = !on ? 0 : Math.round(this.layers * Math.min(1, Math.max(0, 1.3 - D / 13))); e.show(this.body, on); e.show(this.hair, k > 1); if (!on) return; const g = this.body.geometry, ix = D < 9 ? F.whole : D < 26 ? F.mid : F.far; if (g.index !== ix) g.setIndex(ix); { const h = D < 4.5 ? F.skin : F.down; if (this.gh.index !== h) this.gh.setIndex(h); } this.u.uHair.value.y = k > 1 ? 1 : 0.25;
    if (k > 1 && this.k !== k) { this.k = k; const S = this.gh.attributes.aS; for (let i = 0; i < k; i++) S.array[i] = (i + 1) / k; S.needsUpdate = true; this.gh.instanceCount = k; }
  }
}
