// Sun shadows found by rays, as a switch in the settings (off unless asked for, computers only).
// The pass that already makes corner shade and small shadows at half size follows, for every pixel the sun still reaches, one ray towards the sun
// through the tree of boxes of the Render button (district.js). What it meets takes the sun away, exactly as a small shadow does: post.js SHADE.
// Trees, and everything that moves, stay with the shadow maps: a crown is a soft ball here, and its real leaves draw the better shadow.
import * as THREE from 'three';
import { U, plain, QUAD, tier } from '../gfx/common.js';
import { AO } from '../gfx/post.js';
import { WIDE } from './scene.js';
import { DEEP } from './shaders.js';
import { take, give } from './district.js';

const ROW = Math.floor(WIDE / 3);
export const HEAD = /* glsl */ `uniform highp sampler2D uNodes, uShapes; uniform sampler2D uCol; uniform vec3 uAt, uRt, uUp, uFw, uSunW;
vec2 slab(vec3 lo, vec3 hi, vec3 o, vec3 i){ vec3 a = (lo-o)*i, b = (hi-o)*i, s = min(a,b), e = max(a,b); return vec2(max(max(s.x,s.y),s.z), min(min(e.x,e.y),e.z)); }
/** 0 when a wall, a roof, a balcony, the ground or a parked car stands between o and the sun, else 1 */
float sunRay(vec3 o, vec3 d){
  vec3 inv = 1./(d+vec3(equal(d,vec3(0.)))*1e-9); int stack[${DEEP}]; int top = 0, at = 0;
  for (int guard = 0; guard < 420; guard++) {
    if (at >= 0) { ivec2 c = ivec2((at*4)%${WIDE}, (at*4)/${WIDE}); vec4 a = texelFetch(uNodes,c,0), b = texelFetch(uNodes,c+ivec2(1,0),0), e = texelFetch(uNodes,c+ivec2(2,0),0), f = texelFetch(uNodes,c+ivec2(3,0),0); vec2 p = slab(a.xyz,b.xyz,o,inv), q = slab(e.xyz,f.xyz,o,inv); bool P = p.x <= p.y && p.y > 0., Q = q.x <= q.y && q.y > 0.; int l = int(a.w), r = int(e.w);
      if (P && Q) { bool s = p.x <= q.x; at = s ? l : r; if (top < ${DEEP}) stack[top++] = s ? r : l; continue; } if (P) { at = l; continue; } if (Q) { at = r; continue; } }
    else { int v = -at-1, m = v&7, s = v >> 3;
      for (int i = 0; i < m; i++) { int j = s+i; ivec2 c = ivec2((j%${ROW})*3, j/${ROW}); vec4 A = texelFetch(uShapes,c,0); int k = int(A.w); if (k > 4) continue; vec4 B = texelFetch(uShapes,c+ivec2(1,0),0), C = texelFetch(uShapes,c+ivec2(2,0),0);
        if (k < 4) { vec3 g = cross(B.xyz,C.xyz); float den = dot(d,g); if (k != 1 && den >= 0.) continue; if (abs(den) < 1e-9) continue; vec3 w = o-A.xyz; float t = -dot(w,g)/den; if (t <= 0.) continue; vec3 q = cross(d,w); float x = dot(C.xyz,q)/den, y = -dot(B.xyz,q)/den; if (x < 0. || y < 0. || x+y > 1.) continue; return 0.; }
        else { vec3 w = o-A.xyz; vec3 lo = vec3(w.x*C.x+w.y*C.y, w.y*C.x-w.x*C.y, w.z), ld = vec3(d.x*C.x+d.y*C.y, d.y*C.x-d.x*C.y, d.z), li = 1./(ld+vec3(equal(ld,vec3(0.)))*1e-9); vec2 t = slab(-B.xyz,B.xyz,lo,li); if (t.x > t.y || t.x <= 0.) continue; return 0.; } } }
    if (top == 0) break; at = stack[--top]; }
  return 1.;
}`;
/** Only where the sun still arrives: the shadow maps have taken it elsewhere already (alpha of the picture is the share of light from all sides) */
export const BODY = /* glsl */ `if (uSunV.z > -2. && cs > .01 && dot(n,uSunV) > .03) { float k = texture(uCol,vUv).a; if (k >= 0. && k < .96) { vec3 w = uAt+uRt*p.x+uUp*p.y+uFw*p.z, nw = uRt*n.x+uUp*n.y+uFw*n.z; cs = min(cs, sunRay(w+nw*(.05+.0012*p.z)+uSunW*.03, uSunW)); } }`;

/** Whether this device may have them: a computer that draws corner shade */
export const able = (e) => !!e.q.ao && !tier.lean;

export class Rays {
  /** skip: says when the map shows another state than the one the boxes were built from (a past year, with blocks not yet standing) */
  constructor(engine, skip = () => false, base = new URL('./data/', document.baseURI).href) { this.e = engine; this.skip = skip; this.base = base; this.on = false; this.mat = null; this.busy = null; }
  /** Loads the tree of boxes and builds the pass; the picture changes when both are ready */
  start() { this.on = true; return (this.busy ??= this.begin().finally(() => { this.busy = null; })); }
  async begin() {
    if (this.mat) return; const d = await take(this.base); if (!this.on) return give(); const { e } = this, r = e.r, P = e.post, v = (value) => ({ value });
    this.u = { ...P.u, uNodes: v(d.tex[0]), uShapes: v(d.tex[1]), uCol: v(null), uAt: v(new THREE.Vector3()), uRt: v(new THREE.Vector3()), uUp: v(new THREE.Vector3()), uFw: v(new THREE.Vector3()), uSunW: U.uSunDir };
    const m = plain(QUAD, AO(HEAD, BODY), this.u, { depthTest: false, depthWrite: false }), s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 2)); s.add(new THREE.Mesh(g, m));
    e.resize(); /* the targets of the post passes exist from here on, also before the first picture */ const back = r.getRenderTarget(); r.setRenderTarget(P.ao); const c = r.compileAsync(s, e.cam); r.setRenderTarget(back); await Promise.race([c, new Promise((q) => setTimeout(q, 60000))]); g.dispose(); if (!this.on) { m.dispose(); return give(); }
    this.mat = m; P.rays = this; e.dirty = true;
  }
  /** Called by the post passes for every picture: the pass to use, or nothing while the sun is down */
  use(cam) { if (!this.mat || this.u.uSunV.value.z < -2 || this.skip()) return null; const m = cam.matrixWorld.elements, u = this.u; u.uCol.value = this.e.post.col.texture; u.uAt.value.set(m[12], m[13], m[14]); u.uRt.value.set(m[0], m[1], m[2]); u.uUp.value.set(m[4], m[5], m[6]); u.uFw.value.set(-m[8], -m[9], -m[10]); return this.mat; }
  /** Turns them off and gives the memory back */
  stop() { this.on = false; if (!this.mat) return; if (this.e.post.rays === this) this.e.post.rays = null; this.mat.dispose(); this.mat = null; give(); this.e.dirty = true; }
}
