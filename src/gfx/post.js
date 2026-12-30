// Ambient occlusion, bloom, exposure and tone mapping.
import * as THREE from 'three';
import { pass, plain, QUAD } from './common.js';
import { ZONE } from './zone.js';
const N = { depthTest: false, depthWrite: false }, half = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
const DEPTH = `uniform highp sampler2D uDepth; uniform vec4 uP; uniform vec2 uNF; float lin(float d){ return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); } vec3 pos(vec2 u){ vec2 s = vec2(textureSize(uDepth,0)); u = (floor(u*s+.25)+.5)/s; float z = lin(textureLod(uDepth,u,0.).r); // the middle of a pixel: between two, the choice would flicker
  return vec3((u*2.-1.-uP.zw)*uP.xy*z, z); }`;

/** Shade in corners, as the finished picture has it. k: share of the light that comes from all sides; the sun's own light reaches into a corner undimmed */
const SHADE = 'vec3 shade(vec2 a, float k){ return pow(vec3(mix(1., a.r, uAOk*(.12+.88*clamp(k,0.,1.))*(1.+clamp(k,-1.,0.))*(1.-smoothstep(1200.,2400.,a.g)))), vec3(.94,1.,1.05)); }';
/** Where on the ground a pixel lies: uRt, uUp, uFw are the camera's directions */
const PLACE = 'uniform vec3 uAt, uRt, uUp, uFw; vec2 place(vec2 u){ vec3 p = pos(u); return (uAt+uRt*p.x+uUp*p.y+uFw*p.z).xy; }';

export class Post {
  constructor(renderer) {
    this.r = renderer; const u = (this.u = { uDepth: { value: null }, uP: { value: new THREE.Vector4() }, uNF: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() }, uAOk: { value: 1 } });
    this.mAO = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; ${DEPTH} uniform vec2 uSize; void main(){ vec3 p = pos(vUv); if (p.z > 2400.) { o = vec4(1.); return; } vec3 dx = dFdx(p), dy = dFdy(p); vec2 t = 1./uSize; vec3 r1 = pos(vUv+vec2(t.x,0.))-p, l1 = p-pos(vUv-vec2(t.x,0.)), u1 = pos(vUv+vec2(0.,t.y))-p, d1 = p-pos(vUv-vec2(0.,t.y)); vec3 ex = abs(r1.z) < abs(l1.z) ? r1 : l1, ey = abs(u1.z) < abs(d1.z) ? u1 : d1; vec3 n = normalize(cross(ey,ex));
      float R = clamp(p.z*.085, .8, 9.), pr = clamp(R/(p.z*uP.y)*.5*uSize.y, 4., 120.); float a = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))))*6.2832, occ = 0.;
      for (int i = 0; i < 14; i++) { float f = (float(i)+.5)/14., g = a+float(i)*2.399963; vec3 q = pos(vUv+vec2(cos(g),sin(g))*pr*pow(f,.8)*t)-p; float l = dot(q,q), c = max(0., dot(q,n)-.0006*p.z-.01)/sqrt(l+1e-4*R*R+1e-5); occ += c*smoothstep(R*R*1.8, 0., l); } o = vec4(clamp(1.-occ*3.3/14., 0., 1.)); o.g = p.z; }`, u, N);
    this.b = { uTex: { value: null }, uDir: { value: new THREE.Vector2() } }; this.mBlur = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir; void main(){ vec2 c = texture(uTex,vUv).rg; float s = c.r, w = 1.; for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture(uTex, vUv+uDir*float(i)).rg; float k = exp(-abs(q.g-c.g)*14./max(c.g*.06,.2))*(1.-abs(float(i))*.18); s += q.r*k; w += k; } o = vec4(s/w, c.g, 0., 1.); }`, this.b, N);
    this.d = { uTex: { value: null }, uT: { value: 0 }, uE: { value: 1 } }; this.mDown = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uT, uE; vec3 t(vec2 u){ vec3 c = min(texture(uTex,u).rgb*uE, 24.); if (uT > 0.) { float l = max(c.r,max(c.g,c.b)); c *= smoothstep(uT, uT*2.2, l); } return c; } void main(){ vec2 p = .75/vec2(textureSize(uTex,0)); o = vec4((t(vUv+p)+t(vUv-p)+t(vUv+vec2(p.x,-p.y))+t(vUv+vec2(-p.x,p.y)))*.25, 1.); }`, this.d, N);
    this.up = { uTex: { value: null }, uK: { value: 1 } }; this.mUp = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform float uK; void main(){ vec2 p = 1./vec2(textureSize(uTex,0)); vec3 c = texture(uTex,vUv).rgb*4.; for (int i = 0; i < 4; i++) { vec2 q = vec2(i < 2 ? 1. : 0., i < 2 ? 0. : 1.)*(i%2 == 0 ? 1. : -1.)*p; c += texture(uTex,vUv+q).rgb*2.+texture(uTex,vUv+vec2(q.x+q.y,q.x-q.y)).rgb; } o = vec4(c/16.*uK, 1.); }`, this.up, { ...N, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    this.f = { uCol: { value: null }, uAOt: { value: null }, uBloom: { value: null }, uE: { value: 1 }, uAOk: u.uAOk, uBk: { value: 0.05 }, uSat: { value: 1.12 }, uT: { value: 0 }, uTexel: { value: new THREE.Vector2() }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
    const fin = `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uCol, uAOt, uBloom; uniform float uE, uAOk, uBk, uSat, uT; uniform vec2 uTexel; uniform vec3 uTint; ${SHADE}
#ifdef FOCUS
      ${DEPTH} ${PLACE} ${ZONE} uniform sampler2D uZ1, uZ2, uZ3;
      vec4 soft(sampler2D t, vec2 u){ vec2 s = vec2(textureSize(t,0)), x = u*s-.5, f = fract(x); x -= f; vec2 f2 = f*f, f3 = f2*f, w0 = (1.-f)*(1.-f)*(1.-f)/6., w1 = (4.-6.*f2+3.*f3)/6., w3 = f3/6., w2 = 1.-w0-w1-w3, g0 = w0+w1, g1 = w2+w3, h0 = (x-.5+w1/g0)/s, h1 = (x+1.5+w3/g1)/s; return (texture(t,h0)*g0.x+texture(t,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(t,vec2(h0.x,h1.y))*g0.x+texture(t,h1)*g1.x)*g1.y; }
#endif
      vec3 agx(vec3 v){ v = mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*v; v = clamp((log2(max(v,1e-10))+12.47393)/16.5,0.,1.); vec3 x2 = v*v, x4 = x2*x2; v = 15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232; float l = dot(v,vec3(.2126,.7152,.0722)); v = pow(max(v,0.),vec3(1.22)); v = l+(v-l)*uSat; return mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*v; }
      void main(){ vec4 c4 = texture(uCol,vUv); vec3 c = c4.rgb; vec3 s = texture(uCol,vUv+vec2(uTexel.x,0.)).rgb+texture(uCol,vUv-vec2(uTexel.x,0.)).rgb+texture(uCol,vUv+vec2(0.,uTexel.y)).rgb+texture(uCol,vUv-vec2(0.,uTexel.y)).rgb; vec3 sh = clamp((c*4.-s)*.09, -c*.22, c*.22); c = max(c+sh,0.); vec2 a = texture(uAOt,vUv).rg; c *= shade(a, c4.a);
#ifdef FOCUS
        float far = zone(place(vUv)); if (far > .002) { float w = far*3.; vec4 z1 = texture(uZ1,vUv), z2 = soft(uZ2,vUv), z3 = soft(uZ3,vUv); vec3 b = mix(mix(z1.rgb/z1.a, z2.rgb/z2.a, clamp(w-1.,0.,1.)), z3.rgb/z3.a, clamp(w-2.,0.,1.)); c = mix(c, b, clamp(w,0.,1.)); c = mix(c, vec3(dot(c,vec3(.2126,.7152,.0722))), far*.42)*mix(1.,.68,far); }
#endif
        c = (c*uE+texture(uBloom,vUv).rgb*uBk)*uTint; vec2 q = vUv-.5; c *= 1.-dot(q,q)*.26; c = agx(c*1.18); c = max(c,0.); c = pow(c, vec3(1.16))*1.045; { float l = dot(c,vec3(.2126,.7152,.0722)), q = l < .5 ? .5*pow(max(l,1e-4)/.5,1.3) : 1.-.5*pow(max(1.-l,0.)/.5,1.04); c *= q/max(l,1e-4); } c = max(mix(vec3(dot(c,vec3(.2126,.7152,.0722))), c, 1.16), 0.); float g = fract(52.9829189*fract(dot(gl_FragCoord.xy+uT, vec2(.06711056,.00583715)))); o = vec4(clamp(c,0.,1.)+(g-.5)/255., 1.); }`; this.mFinal = plain(QUAD, fin, this.f, N);
    // the area in focus: a soft copy of the picture made only of what lies outside, so nothing sharp bleeds into it
    this.z = { ...u, uAt: { value: new THREE.Vector3() }, uRt: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uFw: { value: new THREE.Vector3() }, uCol: this.f.uCol, uAOt: this.f.uAOt, uE: this.f.uE, uZ1: { value: null }, uZ2: { value: null }, uZ3: { value: null } }; this.s = { uTex: { value: null }, uDir: { value: new THREE.Vector2() } }; this.fin = fin;
    this.mSoft = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir; void main(){ if (uDir.x+uDir.y > 0.) { o = vec4(0.); float n = 0.; for (int i = -5; i <= 5; i++) { float k = exp(-float(i*i)*.09); o += texture(uTex,vUv+uDir*float(i))*k; n += k; } o /= n; } else { vec2 p = .75/vec2(textureSize(uTex,0)); o = (texture(uTex,vUv+p)+texture(uTex,vUv-p)+texture(uTex,vUv+vec2(p.x,-p.y))+texture(uTex,vUv+vec2(-p.x,p.y)))*.25; } }`, this.s, N);
  }
  size(w, h, samples) {
    for (const t of [this.col, this.ao, this.ao2, ...(this.chain || [])]) t?.dispose(); this.col = new THREE.WebGLRenderTarget(w, h, { ...half, depthBuffer: true, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); const hw = w >> 1, hh = h >> 1, rg = { ...half, format: THREE.RGFormat }; this.ao = new THREE.WebGLRenderTarget(hw, hh, rg); this.ao2 = new THREE.WebGLRenderTarget(hw, hh, rg); this.chain = []; for (let i = 1; i < 6; i++) this.chain.push(new THREE.WebGLRenderTarget(Math.max(w >> i, 2), Math.max(h >> i, 2), half));
    this.u.uSize.value.set(hw, hh); this.u.uDepth.value = this.col.depthTexture; this.f.uCol.value = this.col.texture; this.f.uAOt.value = this.ao.texture; this.f.uBloom.value = this.chain[0].texture; this.f.uTexel.value.set(1 / w, 1 / h);
  }
  /** The soft copies for an area in focus: half, a quarter and an eighth of the size */
  soften(cam, zone) {
    const { r, z } = this, m = cam.matrixWorld.elements, { width: w, height: h } = this.col; if (!this.mOut) { Object.assign(z, zone.u); this.mOut = plain(QUAD, `precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uCol, uAOt; uniform float uAOk, uE; ${DEPTH} ${PLACE} ${ZONE} ${SHADE} void main(){ vec4 c = texture(uCol,vUv); float k = max(zone(place(vUv)), .004); vec3 q = c.rgb*shade(texture(uAOt,vUv).rg, c.a); if (!(dot(q,q) < 1e8)) q = vec3(0.); o = vec4(clamp(q, 0., 3./uE)*k, k); }`, z, N); this.mFocus = plain(QUAD, `#define FOCUS\n${this.fin}`, { ...this.f, ...z }, N); }
    if (!this.zt || this.zt[0].width !== w >> 1 || this.zt[0].height !== h >> 1) { this.zt?.forEach((t) => t.dispose()); this.zt = [1, 2, 3, 3].map((i) => new THREE.WebGLRenderTarget(Math.max(w >> i, 2), Math.max(h >> i, 2), half)); [z.uZ1.value, z.uZ2.value, z.uZ3.value] = this.zt.map((t) => t.texture); }
    z.uAt.value.set(m[12], m[13], m[14]); z.uRt.value.set(m[0], m[1], m[2]); z.uUp.value.set(m[4], m[5], m[6]); z.uFw.value.set(-m[8], -m[9], -m[10]); const [a, b, c, d] = this.zt; pass(r, this.mOut, a); this.soft(a, b); this.soft(b, c); this.soft(c, d, 1 / c.width, 0); this.soft(d, c, 0, 1 / c.height);
  }
  /** One picture to another: smaller, or, with a direction, blurred along it */
  soft(from, to, x = 0, y = 0) { this.s.uTex.value = from.texture; this.s.uDir.value.set(x, y); pass(this.r, this.mSoft, to); }
  /** The last finished picture once more, into a target of any size */
  again(target) { pass(this.r, this.last, target); }
  run(cam, exposure, ao, target = null, zone = null) {
    const r = this.r; this.u.uP.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5], -cam.projectionMatrix.elements[8], -cam.projectionMatrix.elements[9]); this.u.uNF.value.set(cam.near, cam.far); this.u.uAOk.value = ao ? 0.92 : 0;
    if (ao) { pass(r, this.mAO, this.ao); this.b.uTex.value = this.ao.texture; this.b.uDir.value.set(1 / this.ao.width, 0); pass(r, this.mBlur, this.ao2); this.b.uTex.value = this.ao2.texture; this.b.uDir.value.set(0, 1 / this.ao.height); pass(r, this.mBlur, this.ao); }
    this.d.uTex.value = this.col.texture; this.d.uT.value = 1.15; this.d.uE.value = exposure; for (const t of this.chain) { pass(r, this.mDown, t); this.d.uTex.value = t.texture; this.d.uT.value = 0; this.d.uE.value = 1; } r.autoClear = false; for (let i = this.chain.length - 1; i > 0; i--) { this.up.uTex.value = this.chain[i].texture; pass(r, this.mUp, this.chain[i - 1]); }
    this.f.uE.value = exposure; this.f.uT.value = (performance.now() * 0.06) % 64 | 0; if (zone) this.soften(cam, zone); pass(r, (this.last = zone ? this.mFocus : this.mFinal), target);
  }
}
