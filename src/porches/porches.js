// Entrances on screen: plain solids for the whole town, and near the camera solids with every rail, plate and notice, built as one
// comes near and let go again. Behind glass and open doors the stairwell is found by following the eye's ray, as in the shops.
import * as THREE from 'three';
import { material, plain, HEAD, MIRROR, geometry, once, reach, tier } from '../gfx/common.js';
import { GROW } from '../world/facadeGL.js';
import { build, S } from './form.js';
import { drawPlates, PLATES } from './sheet.js';

const VS = GROW + /* glsl */ `in vec3 position; in vec4 aN, aCol, aS; in vec2 aUv; in float aB; out vec3 vP, vN; out vec2 vUv, vL; flat out vec4 vC; flat out float vS;
void main(){ vP = position; vN = aN.xyz; vUv = aUv; vC = vec4(aCol.rgb/255., aCol.a); vS = aS.x; vL = aS.yz; float s = sink(int(aB+.5)); vP.z -= s; gl_Position = s > 1e5 ? vec4(2.,2.,2.,1.) : uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN; in vec2 vUv, vL; flat in vec4 vC; flat in float vS; out vec4 o; uniform sampler2D uPlates; uniform float uDim; ${MIRROR}
/** The stairwell: oil paint up to the shoulder and lime above it, letter boxes, the first flight. q: place in the doorway, d: ray (along the wall, inwards, up) */
vec3 hall(vec2 q, vec3 d, float s, float lit){
  const float X = 1.3, Y = 4.4, H = 2.62; vec3 p = vec3(q.x,0.,q.y), k = 1./(abs(d)+1e-4); float tx = (d.x > 0. ? X-p.x : X+p.x)*k.x, tz = (d.z > 0. ? H-p.z : p.z)*k.z, ty = Y*k.y, t = min(min(tx,tz),ty), m = t == tz ? (d.z > 0. ? 1. : 0.) : t == ty ? 2. : 3., sd = fract(s*7.) < .5 ? 1. : -1.; vec3 g = vec3(d.x,abs(d.y),d.z), n = m < .5 ? vec3(0,0,1) : m < 1.5 ? vec3(0,0,-1) : m < 2.5 ? vec3(0,-1,0) : vec3(-sign(d.x),0,0);
  for (int i = 0; i < 6; i++) { float y = 1.5+float(i)*.29, z = float(i)*.17, a = y*k.y; vec3 h = p+g*a; if (a < t && h.z > z && h.z < z+.17 && h.x*sd < .15) { t = a; m = 4.; n = vec3(0,-1,0); } if (d.z < 0.) { a = (p.z-z-.17)*k.z; h = p+g*a; if (a > 0. && a < t && h.y > y && h.y < (i == 5 ? Y : y+.29) && h.x*sd < .15) { t = a; m = 5.; n = vec3(0,0,1); } } }
  vec3 h = p+g*t, c; float e = fract(s*13.); vec3 oil = e < .35 ? vec3(.12,.21,.26) : e < .6 ? vec3(.15,.24,.17) : e < .8 ? vec3(.36,.27,.14) : vec3(.30,.33,.34);
  if (m < .5 || m > 3.5) { c = vec3(.27,.26,.24)*(.8+.35*noise(h.xy*.7).r); if (m > 4.5) c *= 1.12; else if (m > 3.5) c *= .8; } else if (m < 1.5) c = vec3(.62); else { float u = m > 2.5 ? h.y : h.x; c = mix(oil, vec3(.60,.585,.54), step(1.5,h.z))*(.86+.24*noise(vec2(u*.31,h.z*.2)+s*5.).r); c *= 1.-.5*smoothstep(.02,.008,abs(h.z-1.5));
    if (m > 2.5 && n.x*sd < 0. && h.y > .55 && h.y < 1.75 && h.z > .95 && h.z < 1.7) { vec2 b = vec2((h.y-.55)/.24,(h.z-.95)/.25), f = abs(fract(b)-.5); c = vec3(.17,.24,.28)*(1.-.55*max(step(.45,f.x),step(.45,f.y)))*(1.-.6*step(f.x,.28)*step(abs(fract(b.y)-.74),.04)); } }
  float open = exp(-h.y*.75); vec3 day = irradiance(vec3(0.,0.,1.))*(.32*open+.03)*(.7+.3*max(n.y*-1.,0.)), l = vec3(0.,1.35,H-.12)-h; float r2 = dot(l,l); vec3 lamp = vec3(1.,.84,.62)*lit*(.02+.42*max(dot(n,l)/sqrt(r2),0.)/(r2*.6+.35)); return c*(day+lamp); }
void main(){
  int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float dist = length(vP-uCam), px = dist*uPx, on = smoothstep(.25,.6,uNight), sun = sunShadow(vP,n), ao = vL.y; vec3 glow = vS < .45 ? vec3(1.,.74,.42) : vec3(1.,.93,.80), alb = srgb(vC.rgb), em = vec3(0.), c; float rough = .85, metal = 0.; float u = dot(vP.xy,vec2(-n.y,n.x)); bool flat_ = abs(n.z) > .7; vec4 a = noise((flat_ ? vP.xy : vec2(u,vP.z))*.33+vS*3.), b = noise((flat_ ? vP.xy : vec2(u,vP.z))*1.9), f = noise(vec2(u*.55+vS*7.,vP.z*.05));
  if (m >= ${S.glass} && m <= ${S.hall}) {
    vec2 T = vec2(-n.y,n.x); vec3 d = vec3(dot(v.xy,T), max(-dot(v,n),.04), v.z); float lit = mix(.10,1.,on)*step(.12,fract(vS*17.)); vec3 in_ = px < .035 ? hall(vUv,d,vS,lit) : vec3(.33,.32,.29)*(irradiance(vec3(0.,0.,1.))*.05+vec3(1.,.84,.62)*lit*.09);
    if (m == ${S.hall}) c = in_; else { float f = .06+.94*pow(1.-max(-dot(v,n),0.),5.); c = in_*(1.-f)*.88+mirror(reflect(v,n),vP)*f*ao+glint(reflect(v,n),sun); c += (vec3(.6)*irradiance(n)*.03+uSunCol*sun*max(dot(n,uSunDir),0.)*.010)*(.5+.5*noise(vUv*.35+vS*5.).g);
      if (m == ${S.grille}) { float w = max(fwidth(vUv.x),1e-4), x = abs(fract(vUv.x/.115)-.5)*.115, y = min(abs(vUv.y-1.18),abs(vUv.y-1.62)), k = max(mix(1.-smoothstep(.007-w*.5,.007+w*.5,x), .13, smoothstep(.03,.07,w)), 1.-smoothstep(.008-w*.5,.008+w*.5,y)); c = mix(c, shade(vec3(.09,.095,.10),n,vP,.5,.2,ao,sun), clamp(k,0.,1.)); } }
  } else {
    if (m == ${S.house}) { alb *= (.92+.16*b.b)*(.88+.2*a.r); if (!flat_) alb *= 1.-.13*smoothstep(.4,1.,f.g); }
    else if (m == ${S.concrete}) { alb *= (.80+.32*a.r)*(.88+.22*b.b); if (!flat_) alb *= 1.-.28*smoothstep(.35,1.,f.g); }
    else if (m == ${S.step}) { alb *= (.76+.36*a.r)*(.86+.26*b.b); alb *= 1.-.28*uWet; rough = .85-.4*uWet; } else if (m == ${S.stone}) { alb *= .84+.3*noise((flat_ ? vP.xy : vec2(u,vP.z))*2.3).b; rough = flat_ ? .62 : .4; }
    else if (m == ${S.paint}) { alb *= .90+.18*a.r; rough = .46; metal = .08; } else if (m == ${S.steel}) { rough = .4; metal = .55; } else if (m == ${S.wood}) alb *= .72+.5*noise(vP.xy*3.).g;
    else if (m == ${S.film}) { em = alb*(uSunCol*sunShadow(vP,-n)*max(-dot(n,uSunDir),0.)*.35+irradiance(-n)*.12); alb *= .8; rough = .22; }
    else if (m == ${S.sheet}) { float w = fwidth(vUv.x/.11), r = abs(fract(vUv.x/.11)-.5)*2.; alb *= mix(.72+.42*r,.93,smoothstep(.25,.8,w))*(.75+.4*a.g); alb = mix(alb, vec3(.24,.12,.06), smoothstep(.62,.85,a.r)*.6); rough = .5; metal = .3; }
    else if (m == ${S.brick}) { vec2 g = vec2(u,vP.z)/vec2(.26,.078); g.x += .5*mod(floor(g.y),2.); vec2 w = fwidth(g); float k = 1.-smoothstep(.25,.8,max(w.x,w.y)); alb *= mix(.95,(.78+.36*hash2(floor(g)))*(step(.05,fract(g.x))*step(.13,fract(g.y))*.8+.2)+.06,k); }
    else if (m == ${S.lamp}) { em = vL.x > 0. ? glow*on*5. : vec3(0.); alb = vec3(.72); rough = .3; }
    else if (m == ${S.plate}) { float k = floor(vUv.x/2.+.001); vec2 g = vec2(vUv.x-k*2.,vUv.y); float t = texture(uPlates,g).r; vec3 ink = k < .5 ? alb*.12 : k < 1.5 ? vec3(.86) : vec3(.05,.05,.06); if (k < .5) { alb *= (.92+.16*b.b)*(.88+.2*a.r); t *= .85; } else rough = .3; alb = mix(alb,ink,t); }
    else if (m == ${S.paper}) { float y = vUv.y*11., l = floor(y), w = .35+.6*hash1(l+vS*40.); alb = mix(alb*(.85+.2*a.r), vec3(.12), step(.45,fract(y))*step(abs(vUv.x-.5),w*.42)*step(1.,y)*step(y,10.)*.55*(1.-smoothstep(.002,.008,px))); rough = .9; }
    else if (m == ${S.keys}) { vec2 g = vec2(vUv.x*3.,vUv.y*5.), f = abs(fract(g)-.5); float k = step(f.x,.3)*step(f.y,.3)*step(g.y,4.); alb = mix(alb, vec3(.46,.48,.48), k*(1.-smoothstep(.004,.012,px))); em = vec3(.1,.35,.75)*step(4.15,g.y)*step(g.y,4.8)*step(.4,g.x)*step(g.x,2.6)*(.05+.4*on); rough = .35; metal = .3; }
    else if (m == ${S.boxes}) { vec2 f = abs(fract(vUv)-.5); alb *= (1.-.5*max(step(.46,f.x),step(.45,f.y)))*(1.-.6*step(f.x,.3)*step(abs(fract(vUv.y)-.74),.035)); rough = .45; }
    alb = snowy(alb,n.z,vP.xy,rough); c = shade(alb,n,vP,rough,metal,ao,sun)+em; c += alb*glow*on*vL.x*.42;
  }
  if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim); o = vec4(fog(c,vP),soft_); }`;

const SIZE = 120, FAR = reach(360, 1500), NEAR = reach(80, 170), KEEP = 16;
export class Porches {
  constructor(e, list, uniforms) {
    this.e = e; this.list = list; this.squares = []; if (!list.length) return; const by = new Map(); for (const p of list) { const k = `${Math.floor(p.x / SIZE)},${Math.floor(p.y / SIZE)}`; by.has(k) ? by.get(k).push(p) : by.set(k, [p]); }
    const c = document.createElement('canvas'), s = tier.fine ? 1 : 0.5; c.width = PLATES[0] * 256 * s; c.height = PLATES[1] * 160 * s; drawPlates(c); const t = new THREE.CanvasTexture(c); t.format = THREE.RedFormat; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = tier.fine ? 6 : 3; once(t);
    const u = { uPlates: { value: t }, uDim: uniforms.uDim, uYr: uniforms.uYr, uYear: uniforms.uYear }; this.mat = material(VS, FS, u, { side: THREE.DoubleSide }); this.dep = plain(`${HEAD}${GROW} in vec3 position; in float aB; void main(){ float s = sink(int(aB+.5)); gl_Position = s > 1e5 ? vec4(2.,2.,2.,1.) : uVP*vec4(position-vec3(0.,0.,s),1.); }`, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', e.depthUniforms({ uYr: uniforms.uYr, uYear: uniforms.uYear }), { side: THREE.DoubleSide });
    for (const q of by.values()) { let x = 0, y = 0, z = 0; for (const p of q) { x += p.x; y += p.y; z += p.z; } x /= q.length; y /= q.length; z /= q.length; const o = { q, x, y, z, R: Math.max(...q.map((p) => Math.hypot(p.x - x, p.y - y, p.z - z))) + 6, near: null }; o.far = this.mesh(o, false); this.squares.push(o); }
  }
  mesh(o, near) { const { k, s, b } = build(o.q, near); return this.e.add(geometry({ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2], aS: [new Uint8Array(s), 4, true], aB: [new Uint16Array(b), 1] }, k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i), [o.x, o.y, o.z + 1, o.R]), this.mat, { depth: this.dep, maps: [true, true, false], order: 2 }); }
  drop(o) { const m = o.near; if (!m) return; o.near = null; this.e.scene.remove(m); this.e.sh.scene.remove(m.userData.shadow); m.geometry.dispose(); }
  update(w) {
    const eye = w.eye, k = w.e.q.near; let next = null, have = 0; for (const o of this.squares) { o.D = Math.hypot(eye[0] - o.x, eye[1] - o.y, eye[2] - o.z) - o.R; if (o.near) have++; else if (o.D < NEAR * k && (!next || o.D < next.D)) next = o; }
    if (next) { if (have >= KEEP) { const old = this.squares.filter((o) => o.near).reduce((a, b) => (a.D > b.D ? a : b)); if (old.D > next.D) this.drop(old); else next = null; } if (next) { next.near = this.mesh(next, true); this.e.sh.invalidate(); this.e.dirty = true; } }
    for (const o of this.squares) { const near = !!o.near && o.D < NEAR * k; this.e.show(o.far, !this.off && !near && o.D < FAR * k); if (o.near) this.e.show(o.near, !this.off && near); }
  }
}
