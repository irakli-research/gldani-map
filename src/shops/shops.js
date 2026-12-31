// Shop fronts on screen: solids in squares near the camera, rooms and goods drawn behind the glass, signs with real names.
import * as THREE from 'three';
import { U, material, plain, HEAD, MIRROR, geometry, once, reach, tier } from '../gfx/common.js';
import { openAt } from '../ui/hours.js';
import { T as TEXT } from '../i18n.js';
import { build, measure, S } from './form.js';
import { placeShops, clear, isOpen } from './place.js';
import { drawSigns, drawGoods, lettering } from './sheet.js';

const COLS = 5, DATA = /* glsl */ `uniform sampler2D uFronts; vec4 fr(int f, int k){ return texelFetch(uFronts, ivec2(k,f), 0); }`;
const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; in float aF; out vec3 vP, vN, vL; out vec2 vUv; flat out vec4 vC; flat out int vF; ${DATA}
void main(){ vF = int(aF+.5); vec4 o = fr(vF,0); float c = cos(o.w), s = sin(o.w); vec3 d = position-o.xyz; vL = vec3(d.x*c+d.y*s, -d.x*s+d.y*c, d.z); vP = position; vN = aN.xyz; vUv = aUv; vC = vec4(aCol.rgb/255., aCol.a); gl_Position = uVP*vec4(position,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC; flat in int vF; out vec4 o; uniform sampler2D uGoods, uSigns; uniform vec4 uSignN; uniform float uTexel, uDim; ${DATA} ${MIRROR}
vec4 goods(int look, int k, vec2 p, float lod){ float u = mod(p.x/5.12,2.); u = u > 1. ? 2.-u : u; float e = exp2(lod)*.75; vec2 q = vec2(clamp(u*512.,e,512.-e), clamp((1.-p.y/2.56)*256.,e,256.-e)); int i = look*2+k; vec4 c = textureLod(uGoods, (q+vec2(float(i&3)*512.,float(i>>2)*256.))/2048., lod); vec3 s = srgb(c.rgb/max(c.a,.004)); return vec4(mix(vec3(dot(s,vec3(.3,.6,.1))),s,.76), c.a); }
/** The room behind the glass, found by following the eye's ray: things in the window half a metre in, then walls, floor and lamps */
vec3 inside(vec2 q, vec3 d, vec4 A, float open, float on, float lod, float sun){
  int look = int(A.z+.5); float W = A.x*.5-.15, top = A.y+.12, D = 2.5+2.3*fract(A.w*7.3); vec3 k = 1./(abs(d)+1e-4); float tx = (d.x > 0. ? W-q.x : W+q.x)*k.x, tz = (d.z > 0. ? top-q.y : q.y)*k.z, ty = D*k.y, t = max(min(min(tx,tz),ty),0.); vec3 h = vec3(q.x,0.,q.y)+vec3(d.x,abs(d.y),d.z)*t, c, em = vec3(0.); float off = A.w*5.;
  if (t == tz && d.z > 0.) { vec2 g = abs(fract(vec2(h.x/1.8,h.y/1.5)+.5)-.5); c = vec3(.62); em = vec3(1.,.96,.88)*smoothstep(.36,.33,g.x)*smoothstep(.10,.08,g.y)*mix(1.6,.6,on)*open; }
  else if (t == tz) { vec2 g = fract(h.xy/.6), w = fwidth(h.xy/.6)+.02; c = (look == 3 || look == 7 ? vec3(.23,.13,.07) : look == 2 ? vec3(.33,.27,.20) : vec3(.42,.41,.38))*(1.-.35*max(smoothstep(w.x,0.,min(g.x,1.-g.x)),smoothstep(w.y,0.,min(g.y,1.-g.y)))*step(w.x,.3)); em = vec3(1.,.95,.86)*open*.05*(1.-h.y/D); }
  else if (t == ty) { c = goods(look,0,vec2(h.x+off,min(h.z,2.5)),lod).rgb; if (h.z > 2.5) c *= .8; } else { c = goods(look,0,vec2(h.y+off*2.,min(h.z,2.5)),lod).rgb*.85; }
  vec3 day = irradiance(vec3(0.,0.,1.))*.19, lamp = vec3(1.,.94,.84)*(open*mix(.34,.105,on)+.008); float corner = .55+.45*smoothstep(0.,.5,min(min(W-abs(h.x),h.z+.1),top-h.z+.2)); c = c*(day*exp(-h.y*.38)+lamp*corner)+em;
  float t1 = .48*k.y; if (t1 < t) { vec3 p = vec3(q.x,0.,q.y)+vec3(d.x,abs(d.y),d.z)*t1; if (abs(p.x) < W && p.z < 2.5) { vec4 g = goods(look,1,vec2(p.x+off,p.z),lod); c = mix(c, g.rgb*(day*1.5+lamp*1.05+uSunCol*sun*.16), g.a); } }
  return c; }
void main(){
  int m = int(vC.a+.5); vec4 A = fr(vF,1), B = fr(vF,2), C = fr(vF,3), I = fr(vF,4); vec3 n = normalize(vN), v = normalize(vP-uCam); if (dot(n,v) > 0.) n = -n; float dist = length(vP-uCam), px = dist*uPx, on = smoothstep(.12,.45,uNight), open = B.x, sun = sunShadow(vP,n), ao = groundAO(vP.xy+n.xy*.9)*mix(.7,1.,smoothstep(-.1,.5,vL.z)); vec3 alb = srgb(vC.rgb), em = vec3(0.), c; float rough = .6, metal = 0.;
  if (m == ${S.glass}) {
    if (I.w > .5 && open < .5) { // roller shutter, down while the shop is shut
      float s = vL.z/.082, w = fwidth(s), r = sin(s*6.2832)*(1.-smoothstep(.3,.8,w)); alb = mix(vec3(.40,.41,.41), alb*.35, step(.75,fract(A.w*13.)))*(.86+.2*noise(vL.xz*.4+A.w*9.).r)*(1.-.12*r); n = normalize(n+vec3(0.,0.,-.35*r)); c = shade(alb,n,vP,.45,.35,ao,sun); }
    else {
      vec2 T = vec2(-n.y,n.x); vec3 d = vec3(dot(v.xy,T), max(-dot(v,n),.04), v.z); float lod = clamp(log2(max(px*uTexel,.6))-.2,0.,5.), f = .07+.93*pow(1.-max(-dot(v,n),0.),5.); c = inside(vL.xz,d,A,open,on,lod,sun)*(1.-f)*.93+mirror(reflect(v,n),vP)*f*ao; c += glint(reflect(v,n),sun);
      vec2 p = vL.xz-vec2(C.x+C.y*.5-.24,1.52), q = abs(p); if (q.x < .1 && q.y < .14 && px < .05) { float l = step(.35,fract(p.y/.04))*step(q.x,.075)*step(p.y,.07)+step(.09,p.y)*step(q.x,.06); c = shade(mix(vec3(.72),vec3(.18,.2,.24),l*.7*(1.-smoothstep(.006,.02,px))),n,vP,.6,0.,ao,sun)+vec3(.05)*open*on; }
      c += (vec3(.6)*irradiance(n)*.05+uSunCol*sun*max(dot(n,uSunDir),0.)*.012)*noise(vL.xz*.7+A.w*5.).g*smoothstep(1.4,.1,vL.z); }
  } else {
    if (m == ${S.sign}) {
      float sh = B.w, row = B.y; vec2 q = vec2(.5+vUv.x/(sh*8.), 1.-vUv.y); float t = 0., halo = 0.; if (abs(q.x-.5) < .5 && uSignN.x > 0.) { vec2 g = (vec2(mod(row,2.),floor(row*.5))+q)/vec2(2.,uSignN.x); t = texture(uSigns,g).r; halo = textureLod(uSigns,g,4.).r; } vec3 ink = srgb(I.rgb); float live = on*(open > .5 ? 1. : step(.55,fract(A.w*31.))*.35); int k = int(B.z+.5);
      if (k == 0) { em = mix(alb*.30/(1.+1.3*dot(alb,vec3(.3,.6,.1))),ink*.42*smoothstep(.01,.16,dot(ink,vec3(.3,.6,.1))),t)*live*(1.-.35*pow(abs(vUv.y*2.-1.),3.)); alb = mix(alb,ink,t); rough = .3; } else if (k == 1) { vec3 col = dot(ink,vec3(.33)) > .25 ? ink : vec3(.9); em = col*(t*.62+halo*.05)*live; alb = mix(alb,col*.8,t); alb *= 1.-.35*halo*(1.-t); rough = .4; } else { alb = mix(alb,ink,t); em = alb*vec3(1.,.9,.75)*live*(.16+.34*vUv.y*vUv.y); rough = .7; } }
    else if (m == ${S.print}) { vec4 t = texture(uGoods,vec2(vUv.x,.5+.5*vUv.y)); if (t.a < .5) discard; alb = srgb(t.rgb/t.a)*.94; em = alb*vec3(1.,.93,.82)*(open*mix(.05,.10,on)); rough = .5; }
    else if (m == ${S.frame}) { rough = .35; metal = .2; } else if (m == ${S.steel}) { rough = .35; metal = .7; }
    else if (m == ${S.clad}) { alb *= .88+.24*noise(vL.xz*.31+A.w*7.).r; rough = .55; }
    else if (m == ${S.tile}) { vec2 g = vec2(vL.x/.3,vL.z/.3), w = fwidth(g)+.02, e = min(fract(g),1.-fract(g)); alb *= (.85+.25*hash2(floor(g)))*(1.-.35*max(smoothstep(w.x,0.,e.x),smoothstep(w.y,0.,e.y))*step(w.x,.4)); rough = .4; }
    else if (m == ${S.step}) { alb *= .74+.4*noise(vP.xy*.6+vP.z).r; alb *= 1.-.25*uWet; rough = .85-.4*uWet; }
    else if (m == ${S.awning}) { float s = step(.5,fract(vUv.x/.44)); if (fract(A.w*17.) > .4) alb = mix(alb,vec3(.78,.76,.70),s); alb *= .86+.18*noise(vUv*.6).r; em = alb*uSunCol*sunShadow(vP,-n)*max(-dot(n,uSunDir),0.)*.25+alb*vec3(1.,.9,.7)*on*open*.05; rough = .9; }
    else if (m == ${S.lamp}) { em = vec3(1.,.9,.72)*on*2.4; alb = vec3(.7); }
    else if (m == ${S.cross}) { float r = max(abs(vUv.x),abs(vUv.y)), a = .35+.65*smoothstep(.12,.0,abs(fract(r-uTime*.45)-.5)-.22), g = open > .5 ? 1. : .25; em = vec3(.03,.95,.32)*a*g*mix(.9,.75,on); alb *= .25; }
    else if (m == ${S.fruit}) { vec2 g = vUv/vec2(.078,.07); g.x += .5*mod(floor(g.y),2.); vec2 e = fract(g)-.5; float q = length(e), l = 1.-smoothstep(.05,.02,px); vec2 id = floor(g); float h = hash2(id+A.w*50.); alb *= vec3(.8+.4*h,.8+.4*fract(h*7.),.85+.2*h); alb *= mix(.8, smoothstep(.62,.30,q), l); n = normalize(n+(vec3(cos(fr(vF,0).w),sin(fr(vF,0).w),0.)*e.x+vec3(-sin(fr(vF,0).w),cos(fr(vF,0).w),0.)*e.y)*1.5*l); rough = .4; }
    else if (m == ${S.board}) { vec2 q = vUv; float y = q.y*9., l = floor(y), w = .3+.5*hash1(l+A.w*40.); float t = step(.38,fract(y))*step(fract(y),.72)*step(abs(q.x-.5),w*.5)*step(.6,y)*step(y,8.2)*step(.35,noise(vec2(q.x*.9,l*.17+A.w)).g); alb = mix(alb*(.8+.5*noise(q*.7).r), l > 6.5 ? vec3(.85,.62,.25) : vec3(.72), t*.85*(1.-smoothstep(.01,.03,px))); alb = mix(alb, vec3(.21,.13,.07), step(.45,max(abs(q.x-.5),abs(q.y-.5)))); rough = .8; }
    else if (m == ${S.wood}) { alb *= .75+.5*noise(vec2(vL.x*.5+vL.y,vL.z*4.)).r; rough = .75; } else if (m == ${S.leaf}) { alb *= .75+.5*noise(vL.xy*6.+vL.z*5.).g; rough = .7; }
    if (m != ${S.sign} && m != ${S.lamp} && m != ${S.cross}) alb = snowy(alb,n.z,vP.xy,rough);
    c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (on*open > 0. && vL.y < -.04 && m != ${S.sign} && I.w < 1.5) { vec2 l = vec2(-sin(fr(vF,0).w),cos(fr(vF,0).w)); c += alb*vec3(1.,.90,.74)*on*open*.2*smoothstep(A.y+.2,A.y-.4,vL.z)*exp(vL.y*.8)*(.25+.75*max(dot(n.xy,l),0.)+.45*max(n.z,0.)); }
  }
  if (uDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, uDim); o = vec4(fog(c,vP),soft_); }`;
/** Light that falls through the glass on the pavement */
const SPILL_FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC; flat in int vF; out vec4 o; ${DATA} void main(){ vec4 A = fr(vF,1), B = fr(vF,2), I = fr(vF,4); float w = A.x*.5; float k = smoothstep(.12,.45,uNight)*B.x*smoothstep(w+1.3,w-.7,abs(vUv.x))*exp(-vUv.y*.62)*smoothstep(4.2,2.6,vUv.y); if (k < .004) discard; vec4 g = noise(vP.xy*.4); vec3 c = vec3(1.,.86,.62)*k*.046*(.8+.4*g.r); o = vec4(c*exp(-length(vP-uCam)*.0012),0.); }`;

const SIZE = 100, FAR = reach(330, 1300), NAMES = 210, KEEP = [3, 5, 8, 10];
export class Shops {
  constructor(e, d, places, model, u) {
    this.e = e; const F = (this.list = placeShops(places || [], model, d.ground)); clear(F, model.inst); this.squares = []; this.level = Math.min(e.level | 0, 3); if (!F.length) return; const data = (this.data = new Float32Array(COLS * F.length * 4)), by = new Map(); this.big = this.level > 1; const [cw, ch] = this.big ? [1024, 128] : [512, 64]; this.cell = [cw, ch]; const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    F.forEach((f, i) => { const k = `${Math.floor(f.x / SIZE)},${Math.floor(f.y / SIZE)}`, q = by.get(k) || by.set(k, []).get(k), g = measure(f); f.m = g; data.set([f.x, f.y, f.z, f.a, f.w, g.zs, f.look, f.seed, 1, q.length, g.kind, g.sh, g.dx, g.bw, g.stall, 0, ...rgb(g.ink), g.shutter ? 1 : 0], i * COLS * 4); q.push([i, f]); });
    const t = (this.fronts = new THREE.DataTexture(data, COLS, F.length, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; const c = document.createElement('canvas'), s = tier.fine ? 1 : 0.5; c.width = 2048 * s; c.height = 2048 * s; drawGoods(c); const goods = this.texture(c, THREE.RGBAFormat); goods.premultiplyAlpha = true;
    this.u = { uFronts: { value: t }, uGoods: { value: goods }, uTexel: { value: 100 * s }, uDim: u.uDim }; const dep = plain(`${HEAD} in vec3 position; void main(){ gl_Position = uVP*vec4(position,1.); }`, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', e.depthUniforms(), { side: THREE.DoubleSide }), spill = material(VS, SPILL_FS, this.u, { transparent: true, premultipliedAlpha: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true;
    for (const q of by.values()) {
      let x = 0, y = 0, z = 0; for (const [, f] of q) { x += f.x; y += f.y; z += f.z; } x /= q.length; y /= q.length; z /= q.length; const R = Math.max(...q.map(([, f]) => Math.hypot(f.x - x, f.y - y, f.z - z))) + 8, uni = { ...this.u, uSigns: { value: blank }, uSignN: { value: new THREE.Vector4(0, 0, 0, 0) } }, at = [x, y, z + 1.5, R], { k, f } = build(q), attr = (k, f) => ({ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2], aF: [new Float32Array(f), 1] });
      const g = { p: [], n: [], c: [], u: [], i: [], v: 0 }, gf = []; for (const [i, h] of q) { const cs = Math.cos(h.a), sn = Math.sin(h.a), W = h.w / 2 + 1.2, X = 4, Y = [0.02, 0.9, 1.9, 3, 4.2], o = g.v; for (const yy of Y) for (let j = 0; j <= X; j++) { const lx = -W + (2 * W * j) / X, wx = h.x + cs * lx + sn * yy, wy = h.y + sn * lx - cs * yy; g.p.push(wx, wy, d.ground(wx, wy) + 0.035); g.n.push(0, 0, 127, 0); g.c.push(0, 0, 0, 0); g.u.push(lx, yy); gf.push(i); g.v++; } for (let a = 0; a + 1 < Y.length; a++) for (let j = 0; j < X; j++) { const p = o + a * (X + 1) + j; g.i.push(p, p + X + 1, p + 1, p + 1, p + X + 1, p + X + 2); } }
      const ix = (k) => (k.v > 65535 ? new Uint32Array(k.i) : new Uint16Array(k.i)); this.squares.push({ x, y, z, R, q, u: uni, blank, tex: null, m: e.add(geometry(attr(k, f), ix(k), at), material(VS, FS, uni, { side: THREE.DoubleSide }), { depth: dep, maps: [true, true, false], order: 2, street: true }), glow: e.add(geometry(attr(g, gf), ix(g), at), spill, { order: 11 }) });
    }
  }
  texture(c, format) { const t = new THREE.CanvasTexture(c); t.format = format; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = this.level ? 6 : 3; t.onUpdate = () => { c.width = c.height = 1; }; return t; }
  /** Opens and shuts the shops: by their own hours where the map has them, else by the usual ones of the trade */
  setTime(date) { const ms = +date, k = Math.floor(ms / 3e5); if (k === this.key || !this.list.length) return; this.key = k; const h = ((ms / 36e5 + 4) % 24 + 24) % 24; let changed = false; this.list.forEach((f, i) => { const v = isOpen(f, h, openAt(f.p.hours, ms)) ? 1 : 0, j = i * COLS * 4 + 8; if (this.data[j] !== v) { this.data[j] = v; changed = true; } }); if (changed) this.fronts.needsUpdate = true; }
  /** Writes the signs of a square; done in a pause between frames */
  write(s) { const [cw, ch] = this.cell, n = Math.ceil(s.q.length / 2), c = document.createElement('canvas'); c.width = cw * 2; c.height = ch * n; const rows = s.q.map(([, f]) => { const [name, trade] = lettering(f.p, TEXT.ka.cat); return { name, trade: f.m.hall ? '' : trade, aspect: f.w / f.m.sh, cross: f.p.cat === 'pharmacy' }; }); drawSigns(c, rows, cw, ch); s.tex = this.texture(c, THREE.RedFormat); s.u.uSigns.value = s.tex; s.u.uSignN.value.x = n; }
  update(w) {
    const eye = w.eye, k = w.e.q.near, near = []; for (const s of this.squares) { const D = (s.D = Math.hypot(eye[0] - s.x, eye[1] - s.y, eye[2] - s.z) - s.R), on = !this.off && D < FAR * k; this.e.show(s.m, on); s.glow.visible = on && U.uNight.value > 0.1; if (on && D < NAMES * k) near.push(s); }
    if (this.busy || !near.length || !this.e.quiet) return; near.sort((a, b) => a.D - b.D); near.length = Math.min(near.length, KEEP[this.level]); const next = near.find((s) => !s.tex); if (!next) return; const have = this.squares.filter((s) => s.tex); if (have.length >= KEEP[this.level]) { const old = have.reduce((a, b) => (a.D > b.D ? a : b)); old.tex.dispose(); old.tex = null; old.u.uSigns.value = old.blank; old.u.uSignN.value.x = 0; }
    this.busy = true; const go = () => { this.write(next); this.busy = false; }; if (this.now) go(); else (globalThis.requestIdleCallback || ((f) => setTimeout(f, 30)))(go, { timeout: 400 });
  }
  /** Whether a front of the list is open now */
  open(f) { return this.data[this.list.indexOf(f) * COLS * 4 + 8] > 0; }
  /** The front at a point of a wall, if there is one */
  at(b, x, y, z) { return this.list.find((f) => { if (f.b !== b) return false; const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dy = y - f.y; return Math.abs(dx * c + dy * s) < f.w / 2 && Math.abs(-dx * s + dy * c) < 0.7 && z < f.top + 0.1; }) || null; }
}
