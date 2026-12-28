// Entrances on screen: plain solids for the whole town in a few meshes, and near the camera solids with every rail, plate and notice, built in small
// pieces a little before one comes near and let go again. Behind the bars over a door the stairwell is found by following the eye's ray, as in the shops.
import * as THREE from 'three';
import { material, plain, HEAD, MIRROR, geometry, once, reach, tier } from '../gfx/common.js';
import { GROW } from '../world/facadeGL.js';
import { build, steps, S } from './form.js';
import { again, job, work } from './ahead.js';
import { drawPlates, PLATES } from './sheet.js';

const VS = GROW + /* glsl */ `in vec3 position; in vec4 aN, aCol, aS; in vec2 aUv; in float aB; out vec3 vP, vN; out vec2 vUv, vL; flat out vec4 vC; flat out float vS;
void main(){ vP = position; vN = aN.xyz; vUv = aUv; vC = vec4(aCol.rgb/255., aCol.a); vS = aS.x; vL = aS.yz; float s = sink(int(aB+.5)); vP.z -= s; gl_Position = s > 1e5 ? vec4(2.,2.,2.,1.) : uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN; in vec2 vUv, vL; flat in vec4 vC; flat in float vS; out vec4 o; uniform sampler2D uPlates; uniform float uDim; ${MIRROR}
/** The stairwell: oil paint up to the shoulder and lime above it, letter boxes, the first flight. q: place in the doorway, d: ray (along the wall, inwards, up) */
vec3 hall(vec2 q, vec3 d, float s, float lit){
  const float X = 1.3, Y = 4.4, H = 2.62; vec3 p = vec3(q.x,0.,q.y), k = 1./(abs(d)+1e-4); float tx = (d.x > 0. ? X-p.x : X+p.x)*k.x, tz = (d.z > 0. ? H-p.z : p.z)*k.z, ty = Y*k.y, t = max(min(min(tx,tz),ty),0.), m = t == tz ? (d.z > 0. ? 1. : 0.) : t == ty ? 2. : 3., sd = fract(s*7.) < .5 ? 1. : -1.; vec3 g = vec3(d.x,abs(d.y),d.z), n = m < .5 ? vec3(0,0,1) : m < 1.5 ? vec3(0,0,-1) : m < 2.5 ? vec3(0,-1,0) : vec3(-sign(d.x),0,0);
  for (int i = 0; i < 6; i++) { float y = 1.5+float(i)*.29, z = float(i)*.17, a = y*k.y; vec3 h = p+g*a; if (a < t && h.z > z && h.z < z+.17 && h.x*sd < .15) { t = a; m = 4.; n = vec3(0,-1,0); } if (d.z < 0.) { a = (p.z-z-.17)*k.z; h = p+g*a; if (a > 0. && a < t && h.y > y && h.y < (i == 5 ? Y : y+.29) && h.x*sd < .15) { t = a; m = 5.; n = vec3(0,0,1); } } }
  vec3 h = p+g*t, c; float e = fract(s*13.); vec3 oil = vec3(.25,.27,.28)*(.9+.2*e); // grey paint, as on the photograph
  if (m < .5 || m > 3.5) { c = vec3(.27,.26,.24)*(.8+.35*noise(h.xy*.7).r); if (m > 4.5) c *= 1.12; else if (m > 3.5) c *= .8; } else if (m < 1.5) c = vec3(.62); else { float u = m > 2.5 ? h.y : h.x; c = mix(oil, vec3(.60,.585,.54), step(1.5,h.z))*(.86+.24*noise(vec2(u*.31,h.z*.2)+s*5.).r); c *= 1.-.5*smoothstep(.02,.008,abs(h.z-1.5));
    if (m > 2.5 && n.x*sd < 0. && h.y > .55 && h.y < 1.75 && h.z > .95 && h.z < 1.7) { vec2 b = vec2((h.y-.55)/.24,(h.z-.95)/.25), f = abs(fract(b)-.5); c = vec3(.17,.24,.28)*(1.-.55*max(step(.45,f.x),step(.45,f.y)))*(1.-.6*step(f.x,.28)*step(abs(fract(b.y)-.74),.04)); } }
  float open = exp(-h.y*.75); vec3 day = irradiance(vec3(0.,0.,1.))*(.13*open+.015)*(.7+.3*max(n.y*-1.,0.)), l = vec3(0.,1.35,H-.12)-h; float r2 = dot(l,l); vec3 lamp = vec3(1.,.84,.62)*lit*(.02+.42*max(dot(n,l)/sqrt(r2),0.)/(r2*.6+.35)); return c*(day+lamp); }
void main(){
  int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float dist = length(vP-uCam), px = dist*uPx, on = smoothstep(.25,.6,uNight), sun = sunShadow(vP,n), ao = vL.y; vec3 glow = vS < .45 ? vec3(1.,.74,.42) : vec3(1.,.93,.80), alb = srgb(vC.rgb), em = vec3(0.), c; float rough = .85, metal = 0.; float u = dot(vP.xy,vec2(-n.y,n.x)); bool flat_ = abs(n.z) > .7; vec4 a = noise((flat_ ? vP.xy : vec2(u,vP.z))*.33+vS*3.), b = noise((flat_ ? vP.xy : vec2(u,vP.z))*1.9), f = noise(vec2(u*.55+vS*7.,vP.z*.05));
  if (m == ${S.grille} || m == ${S.hall}) {
    vec2 T = vec2(-n.y,n.x); vec3 d = vec3(dot(v.xy,T), max(-dot(v,n),.04), v.z); float lit = mix(.10,1.,on)*step(.12,fract(vS*17.)); vec3 in_ = px < .035 ? hall(vUv,d,vS,lit) : vec3(.33,.32,.29)*(irradiance(vec3(0.,0.,1.))*.05+vec3(1.,.84,.62)*lit*.09);
    c = in_; if (m == ${S.grille}) { float w = max(fwidth(vUv.x),1e-4), x = abs(fract((vUv.x+.65)/.186-.5)-.5)*.186; c = mix(c, shade(alb,n,vP,.5,.1,ao,sun), mix(1.-smoothstep(.009-w*.5,.009+w*.5,x), .125, smoothstep(.03,.07,w))); }
  } else {
    if (m == ${S.house}) { alb *= (.92+.16*b.b)*(.88+.2*a.r); if (!flat_) alb *= 1.-.13*smoothstep(.4,1.,f.g); }
    else if (m == ${S.concrete}) { alb *= (.80+.32*a.r)*(.88+.22*b.b); if (!flat_) alb *= 1.-.28*smoothstep(.35,1.,f.g); }
    else if (m == ${S.step}) { alb *= (.76+.36*a.r)*(.86+.26*b.b); alb *= 1.-.28*uWet; rough = .85-.4*uWet; } else if (m == ${S.stone}) { alb *= .84+.3*noise((flat_ ? vP.xy : vec2(u,vP.z))*2.3).b; rough = flat_ ? .62 : .4; }
    else if (m == ${S.paint}) { alb *= .90+.18*a.r; rough = .46; metal = .08; } else if (m == ${S.steel}) { rough = .4; metal = .55; } else if (m == ${S.wood}) alb *= .72+.5*noise(vP.xy*3.).g;
    else if (m == ${S.film}) { em = alb*(uSunCol*sunShadow(vP,-n)*max(-dot(n,uSunDir),0.)*.35+irradiance(-n)*.12); alb *= .8; rough = .22; }
    else if (m == ${S.sheet}) { float w = fwidth(vUv.x/.11), r = abs(fract(vUv.x/.11)-.5)*2.; alb *= mix(.72+.42*r,.93,smoothstep(.25,.8,w))*(.75+.4*a.g); alb = mix(alb, vec3(.24,.12,.06), smoothstep(.62,.85,a.r)*.6); rough = .5; metal = .3; }
    else if (m == ${S.brick}) { vec2 g = vec2(u,vP.z)/vec2(.26,.078); g.x += .5*mod(floor(g.y),2.); vec2 w = fwidth(g); float k = 1.-smoothstep(.25,.8,max(w.x,w.y)); alb *= mix(.95,(.78+.36*hash2(floor(g)))*(step(.05,fract(g.x))*step(.13,fract(g.y))*.8+.2)+.06,k); }
    else if (m == ${S.lamp}) { em = vL.x > 0. ? glow*on*5. : vec3(0.); alb = vec3(.72); rough = .3; }
    else if (m == ${S.plate}) { alb = mix(alb, vec3(.012,.10,.36), texture(uPlates,vUv).r); rough = .3; }
    else if (m == ${S.paper}) { float y = vUv.y*11., l = floor(y), w = .35+.6*hash1(l+vS*40.); alb = mix(alb*(.85+.2*a.r), vec3(.12), step(.45,fract(y))*step(abs(vUv.x-.5),w*.42)*step(1.,y)*step(y,10.)*.55*(1.-smoothstep(.002,.008,px))); rough = .9; }
    else if (m == ${S.keys}) { vec2 g = vec2(vUv.x*3.,vUv.y*5.), f = abs(fract(g)-.5); float k = step(f.x,.3)*step(f.y,.3)*step(g.y,4.); alb = mix(alb, vec3(.46,.48,.48), k*(1.-smoothstep(.004,.012,px))); rough = .35; metal = .3; }
    else if (m == ${S.boxes}) { vec2 f = abs(fract(vUv)-.5); alb *= (1.-.5*max(step(.46,f.x),step(.45,f.y)))*(1.-.6*step(f.x,.3)*step(abs(fract(vUv.y)-.74),.035)); rough = .45; }
    alb = snowy(alb,n.z,vP.xy,rough); c = shade(alb,n,vP,rough,metal,ao,sun)+em; c += alb*glow*on*vL.x*.42;
  }
  if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim); o = vec4(fog(c,vP),soft_); }`;

const SIZE = 120, FAR = reach(360, 1500), NEAR = reach(80, 170), KEEP = 16, AHEAD = 40, MOST = 65535; // AHEAD: metres beyond NEAR at which the fine solids of a square are begun, so that they stand when they are needed; MOST: corners in one far mesh
/** What form.js made, as arrays for the graphics card */
const arrays = ({ k, s, b }) => [{ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2], aS: [new Uint8Array(s), 4, true], aB: [new Uint16Array(b), 1] }, k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i)];
export class Porches {
  constructor(e, list, uniforms) {
    this.e = e; this.list = list; this.squares = []; this.groups = []; if (!list.length) return; const by = new Map(); for (const p of list) { const k = `${Math.floor(p.x / SIZE)},${Math.floor(p.y / SIZE)}`; by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
    const c = document.createElement('canvas'), s = tier.fine ? 1 : 0.5; c.width = PLATES[0] * 128 * s; c.height = PLATES[1] * 144 * s; drawPlates(c); const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = tier.fine ? 6 : 3; once(t);
    const u = { uPlates: { value: t }, uDim: uniforms.uDim, uYr: uniforms.uYr, uYear: uniforms.uYear }; this.mat = material(VS, FS, u, { side: THREE.DoubleSide }); this.dep = plain(`${HEAD}${GROW} in vec3 position; in float aB; void main(){ float s = sink(int(aB+.5)); gl_Position = s > 1e5 ? vec4(2.,2.,2.,1.) : uVP*vec4(position-vec3(0.,0.,s),1.); }`, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', e.depthUniforms({ uYr: uniforms.uYr, uYear: uniforms.uYear }), { side: THREE.DoubleSide });
    for (const q of by.values()) { let x = 0, y = 0, z = 0; for (const p of q) { x += p.x; y += p.y; z += p.z; } x /= q.length; y /= q.length; z /= q.length; this.squares.push({ q, x, y, z, R: Math.max(...q.map((p) => Math.hypot(p.x - x, p.y - y, p.z - z))) + 6, near: null, job: null, far: false, fresh: false }); } this.join();
  }
  /**
   * The plain solids of all squares, joined into as few meshes as corners can be counted in 16 bits: one draw call each in the picture and in a shadow map
   * instead of one for every square. Which squares are drawn is said by the list of triangles of a mesh, which fill() writes anew when a square comes or goes
   */
  join() {
    let g = null; const shut = () => { if (!g) return; const src = new (g.v > 65535 ? Uint32Array : Uint16Array)(g.n); for (const o of g.sq) { src.set(o.ix, o.i0); o.ix = null; } const ix = new THREE.BufferAttribute(new src.constructor(g.n), 1); ix.setUsage(THREE.DynamicDrawUsage); const geo = geometry({ position: [g.P.slice(0, g.v * 3), 3], aN: [g.N.slice(0, g.v * 4), 4, true], aCol: [g.C.slice(0, g.v * 4), 4], aUv: [g.T.slice(0, g.v * 2), 2], aS: [g.S.slice(0, g.v * 4), 4, true], aB: [g.B.slice(0, g.v), 1] }, ix); geo.setDrawRange(0, 0); const m = this.e.add(geo, this.mat, { depth: this.dep, maps: [true, true, false], order: 2, cull: false }); this.e.show(m, false); this.groups.push({ m, ix, src, sq: g.sq, stale: false }); for (const o of g.sq) o.g = this.groups.at(-1); g = null; };
    for (const o of this.squares) { const { k, s, b } = build(o.q, false); if (g && g.v + k.v > g.cap) shut(); if (!g) { const cap = Math.max(MOST, k.v); g = { cap, v: 0, n: 0, sq: [], P: new Float32Array(cap * 3), N: new Int8Array(cap * 4), C: new Uint8Array(cap * 4), T: new Float32Array(cap * 2), S: new Uint8Array(cap * 4), B: new Uint16Array(cap) }; }
      g.P.set(k.p, g.v * 3); g.N.set(k.n, g.v * 4); g.C.set(k.c, g.v * 4); g.T.set(k.u, g.v * 2); g.S.set(s, g.v * 4); g.B.set(b, g.v); o.ix = Uint32Array.from(k.i, (i) => i + g.v); o.i0 = g.n; o.n = k.i.length; g.sq.push(o); g.v += k.v; g.n += o.n; } shut();
  }
  /** Writes the triangles of the squares that are to be seen at the head of a far mesh's list */
  fill(g) { g.stale = false; const a = g.ix.array; let n = 0; for (const o of g.sq) if (o.far) { a.set(g.src.subarray(o.i0, o.i0 + o.n), n); n += o.n; } g.m.geometry.setDrawRange(0, n); if (n) { g.ix.clearUpdateRanges(); g.ix.addUpdateRange(0, n); g.ix.needsUpdate = true; } this.e.show(g.m, n > 0); }
  /** The fine solids of a square as a job in pieces: every entrance is one, the arrays for the graphics card another */
  *make(o) { const r = yield* steps(o.q, true); yield; return arrays(r); }
  mesh(o, [a, ix]) { return this.e.add(geometry(a, ix, [o.x, o.y, o.z + 1, o.R]), this.mat, { depth: this.dep, maps: [true, true, false], order: 2 }); }
  drop(o) { const m = o.near; if (!m) return; o.near = null; this.e.scene.remove(m); this.e.sh.scene.remove(m.userData.shadow); m.geometry.dispose(); }
  update(w, t) {
    const eye = w.eye, e = this.e, k = e.q.near, R = NEAR * k, own = this.squares.filter((o) => o.near); for (const o of this.squares) o.D = Math.hypot(eye[0] - o.x, eye[1] - o.y, eye[2] - o.z) - o.R;
    // the fine solids: the nearest square that has none gets the time that this picture can spare, and one that is farther than all the KEEP that stand is not made
    for (;;) { let next = null; for (const o of this.squares) { if (o.near) continue; if (o.D >= R + AHEAD) o.job = null; else if (!next || o.D < next.D) next = o; } if (!next) break; let old = null; if (own.length >= KEEP) { old = own.reduce((a, b) => (a.D > b.D ? a : b)); if (old.D <= next.D || (next.D >= R && old.D < R + AHEAD)) break; } // one that is only begun ahead does not push out another that is
      next.job ??= job(this.make(next)); if (!work(next.job, e, t, next.D < R)) { if (next.D < R && !this.off) again(e); break; } if (old) { this.drop(old); own.splice(own.indexOf(old), 1); } next.near = this.mesh(next, next.job.value); next.job = null; next.fresh = true; e.show(next.near, false); own.push(next); }
    let cast = false; for (const o of this.squares) { const near = !!o.near && o.D < R, far = !this.off && !near && o.D < FAR * k; if (o.near) { e.show(o.near, !this.off && near); if (near && !this.off && o.fresh) { o.fresh = false; cast = true; } } if (far !== o.far) { o.far = far; o.g.stale = true; } }
    for (const g of this.groups) if (g.stale) this.fill(g);
    if (cast) { const c = e.sh.c; if (c?.[1]) c[0].key = c[1].key = ''; else e.sh.invalidate(); e.dirty = true; } // a square shows its fine solids for the first time: its shadows change in the two nearer maps, the third holds no entrances
  }
}
