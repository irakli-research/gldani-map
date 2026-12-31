// What the ideas draw into the scene: solid things that stand in the light and throw shadows, and flat colours laid over walls and streets.
import * as THREE from 'three';
import { HEAD, geometry, material, plain } from '../gfx/common.js';
import { hex } from '../util.js';

export const lin = (c) => hex(c).map((v) => v * v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878));

/** Faces gathered for one draw. c: colour and strength, u: four numbers for the pattern */
export class Pile {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  get v() { return this.p.length / 3; }
  quad(q, n, c, u) { const k = this.v; q.forEach((p, j) => { this.p.push(p[0], p[1], p[2]); this.n.push(...n); this.c.push(...c); this.u.push(...(u?.[j] || [0, 0, 0, 0])); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  /** A box that stands on the ground: middle, angle, length, width, from z0 to z1. on: pattern of its walls, [storey] */
  box(x, y, a, l, w, z0, z1, c, fh = 0) {
    const s = Math.sin(a), k = Math.cos(a), at = (e, f) => [x + e * k - f * s, y + e * s + f * k], R = [at(-l / 2, -w / 2), at(l / 2, -w / 2), at(l / 2, w / 2), at(-l / 2, w / 2)];
    R.forEach((p, i) => { const q = R[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, H = z1 - z0; this.quad([[...p, z0], [...q, z0], [...q, z1], [...p, z1]], [(q[1] - p[1]) / L, (p[0] - q[0]) / L, 0], c, fh ? [[0, 0, L, fh], [L, 0, L, fh], [L, H, L, fh], [0, H, L, fh]] : null); });
    this.quad(R.map((p) => [...p, z1]), [0, 0, 1], c); return R;
  }
  geometry() { return geometry({ position: [new Float32Array(this.p), 3], aN: [new Float32Array(this.n), 3], aC: [new Float32Array(this.c), 4], aU: [new Float32Array(this.u), 4] }, new (this.v > 65535 ? Uint32Array : Uint16Array)(this.i)); }
}

const VS = `in vec3 position, aN; in vec4 aC, aU; out vec3 vP, vN; out vec4 vC, vU; uniform vec4 uAt; uniform float uBig; void main(){ float c = cos(uAt.w), s = sin(uAt.w); vP = vec3(position.x*c-position.y*s, position.x*s+position.y*c, position.z)*uBig+uAt.xyz; vN = vec3(aN.x*c-aN.y*s, aN.x*s+aN.y*c, aN.z); vC = aC; vU = aU; gl_Position = uVP*vec4(vP,1.); }`;
/** aC.a: 0 to 1 plain and lit, 2 a wall with storeys and windows, 3 solar modules, above 4 a light of its own */
const SOLID = `in vec3 vP, vN; in vec4 vC, vU; out vec4 o; uniform float uK; void main(){ vec3 n = normalize(vN), c = vC.rgb, v = normalize(uCam-vP); if (dot(n,v) < 0.) n = -n; float r = .82, em = 0.;
  if (vC.a > 3.5) em = 1.;
  else if (vC.a > 2.5) { if (vU.w > uK) discard; vec2 g = abs(fract(vU.xy)-.5), w = fwidth(vU.xy)*.8; float e = max(smoothstep(.47-w.x,.47+w.x,g.x), smoothstep(.482-w.y,.482+w.y,g.y))*(1.-smoothstep(.25,.7,max(w.x,w.y))); vec2 q = abs(fract(vU.xy*vec2(6.,10.))-.5), f = fwidth(vU.xy*vec2(6.,10.)); float t = max(smoothstep(.44,.5,q.x),smoothstep(.44,.5,q.y))*(1.-smoothstep(.15,.5,max(f.x,f.y))); c = mix(c,c*2.2,t*.5); c = mix(c,vec3(.52),e); r = mix(.18,.5,e); }
  else if (vC.a > 1.5) { float h = vU.y/vU.w, b = max(1.,floor(vU.z/3.3+.5)), x = vU.x/vU.z*b, py = fwidth(h), px = fwidth(x); vec2 q = vec2(abs(fract(x)-.5), abs(fract(h)-.52)); float win = (1.-smoothstep(.29-px,.29+px,q.x))*(1.-smoothstep(.27-py,.27+py,q.y))*step(1.,b)*step(.02,h), k = 1.-smoothstep(.4,1.1,max(px,py)), lit = step(.45,hash2(floor(vec2(x,h))+vU.z))*uNight; c = mix(c, vec3(.05,.08,.11), win*k+.3*(1.-k)); r = mix(r,.22,win*k); c = mix(c, vec3(.9,.38,.08), smoothstep(.06+py,.06,min(fract(h),1.-fract(h)))*.5*k); o.a = 1.; if (win*k*lit > .3) { o = vec4(fog(vec3(1.,.72,.4)*.16*win*k, vP),1.); return; } }
  c = snowy(c, vC.a > 2.5 ? 0. : n.z, vP.xy, r); vec3 s = em > .5 ? c*flat_()*1.7 : shade(c,n,vP,r,0.,1.,sunShadow(vP,n)); o = vec4(fog(s,vP),soft_); }`;
/** Flat colours: aU.xy place on the piece in metres or shares, aU.z size, aU.w when it changes. uMode 0: patches on a wall, 1: windows that glow, 2: their halo, 3: a street */
const FLAT = `in vec3 vP, vN; in vec4 vC, vU; out vec4 o; uniform float uK, uMode, uNow; void main(){ vec3 c = vC.rgb; float a = vC.a*uK;
  if (uMode < .5) { vec2 e = min(vU.xy,1.-vU.xy), w = fwidth(vU.xy); a *= smoothstep(0.,1.,min(e.x/w.x,e.y/w.y))*(.82+.18*step(min(e.x,e.y),.05)); o = vec4(fog(c*flat_()*1.25,vP),a); }
  else if (uMode < 1.5) { float t = vU.w > 0. ? .86+.14*sin(uTime*1.7+vU.w*37.) : 1.; o = vec4(fog(c*flat_()*2.1*t,vP),a); }
  else if (uMode < 2.5) { float d = length(vU.xy-.5)*2., k = max(1.-d,0.); o = vec4(c*flat_()*k*k*.75*a,0.); }
  else { float d = abs(vU.x), aa = fwidth(vU.x)*1.3, on = step(vU.w,uNow), f = exp(-max(uNow-vU.w,0.)*1.6); a *= 1.-smoothstep(1.-aa,1.,d); c = mix(c, vec3(.03,.20,.62), on*.96); o = vec4(fog(c*flat_()*(1.15+on*(.35+f)),vP), a*mix(.86,.95,on)); } }`;
const ROAD_VS = `in vec3 position, aN; in vec4 aC, aU; out vec3 vP, vN; out vec4 vC, vU; void main(){ float d = length(uCam-position), w = max(aU.y, uPx*d*aU.z); vP = position+vec3(aN.xy*aU.x*w, .3+d*.0011); vN = vec3(0.,0.,1.); vC = aC; vU = aU; gl_Position = uVP*vec4(vP,1.); }`;

/** Gauges of the bins: aU.xyz where one stands, aU.w how many pixels large it is from afar; 0: the coat of a real container, seen from near only */
const BIN_VS = `in vec3 position, aN; in vec4 aC, aU; out vec3 vP, vN; out vec4 vC; void main(){ float d = length(uCam-aU.xyz), g = uPx*d*16./1.3, k = aU.w > 0. ? uPx*d*aU.w/1.3*smoothstep(1.7,2.6,g) : 1.-smoothstep(1.7,2.6,g); vP = aU.xyz+position*k; vN = aN; vC = aC; gl_Position = uVP*vec4(vP,1.); }`;
const BIN_FS = `in vec3 vP, vN; in vec4 vC; out vec4 o; void main(){ float l = .66+.34*max(dot(normalize(vN),vec3(.36,-.48,.8)),0.); o = vec4(fog(vC.rgb*flat_()*1.35*l,vP),vC.a); }`;

export class Paper {
  constructor(e) { this.e = e; this.m = new Map(); this.mats = {}; }
  /** Puts a pile on show under a name, in place of what had that name. kind: solid, wall, glow, halo, road; live: it moves (at: its place) */
  put(name, pile, kind, { at, shadow = true, order } = {}) {
    this.drop(name); if (!pile?.v) return null; const { e } = this, own = !!at || kind !== 'solid' || name === 'panels', k = own ? name : kind, M = (this.mats[k] ??= this.make(kind, own && !!at)); if (at) M.u.uAt.value.set(...at);
    const m = e.add(pile.geometry(), M.mat, { depth: kind === 'solid' && shadow ? M.dep : undefined, order: order ?? { solid: 2, wall: 22, glow: 23, halo: 24, road: 19, bin: 21 }[kind], cull: false, live: !!at, maps: at ? [true, true, false] : [true, true, true] }); this.m.set(name, { m, u: M.u }); if (kind === 'solid' && !at) e.sh.invalidate(); e.dirty = true; return M.u;
  }
  make(kind) {
    const u = { uAt: { value: new THREE.Vector4(0, 0, 0, 0) }, uK: { value: kind === 'solid' ? 1e9 : 1 }, uMode: { value: { wall: 0, glow: 1, halo: 2, road: 3 }[kind] || 0 }, uNow: { value: -1 }, uBig: { value: 1 } }, two = { side: THREE.DoubleSide }; if (kind === 'solid') return { u, mat: material(VS, SOLID, u, two), dep: plain(HEAD + VS, 'precision highp float; in vec4 vC, vU; uniform float uK; out vec4 o; void main(){ if (vC.a > 2.5 && vC.a < 3.5 && vU.w > uK) discard; o = vec4(1.); }', { ...this.e.depthUniforms(), ...u }, two) };
    if (kind === 'bin') return { u, mat: material(BIN_VS, BIN_FS, u, { transparent: true, depthWrite: true }) };
    return { u, mat: material(kind === 'road' ? ROAD_VS : VS, FLAT, u, { ...two, transparent: true, depthWrite: false, ...(kind === 'halo' ? { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor } : null) }) };
  }
  get(name) { return this.m.get(name); }
  drop(name) { const q = this.m.get(name); if (!q) return; const s = q.m.userData.shadow; this.e.scene.remove(q.m); if (s) { this.e.sh.scene.remove(s); if (!s.userData.live) this.e.sh.invalidate(); } q.m.geometry.dispose(); this.m.delete(name); this.e.dirty = true; }
  clear() { for (const k of [...this.m.keys()]) this.drop(k); }
}
