// Cars on the board: the nearest ones as full models, the others lighter, all with the same drawing on them.
import * as THREE from 'three';
import { material, plain, HEAD, geometry } from '../gfx/common.js';
import { build } from './form.js';

const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol, iA, iB, iE; in vec2 aUv; uniform vec4 uEye; uniform float uFlip; out vec3 vP, vN, vL, vM, vC; out vec2 vUv; flat out vec4 vB, vE; flat out float vT, vK;
void main(){ float d = distance(iA.xyz,uEye.xyz); if (uFlip*(d-uEye.w) > 0.) { gl_Position = vec4(2.,2.,2.,1.); return; } float c = cos(iA.w), s = sin(iA.w), k = iE.x; vec3 p = position, n = aN.xyz; vL = p; vM = n; p = vec3(p.x-p.z*k, p.y, p.z+p.x*k); n = normalize(vec3(n.x-n.z*k, n.y, n.z+n.x*k)); vP = iA.xyz+vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); vN = vec3(n.x*c-n.y*s, n.x*s+n.y*c, n.z); vUv = aUv; vC = aCol.rgb; vT = aCol.a*255.; vB = iB; vE = iE; vK = iA.w; gl_Position = uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN, vL, vM, vC; in vec2 vUv; flat in vec4 vB, vE; flat in float vT, vK; out vec4 o; uniform sampler2D uSheet, uSigns; uniform vec4 uV[8]; uniform vec4 uBox, uTwo; uniform vec2 uEnds; uniform vec3 uSelCol;
vec4 see(int i, vec2 q){ return texture(uSheet, vec2(uV[i].x+q.x*uV[i].z, uV[i].y-q.y*uV[i].w)); }
/** What the lacquer mirrors: the ground, a row of buildings, the sky */
vec3 mirror(vec3 r, float ao){ float a = atan(r.y,r.x)*5., h = .10+.17*noise(vec2(a*.05,.31)).r+.035*hash1(floor(a*1.7)+9.); vec3 town = irradiance(vec3(r.xy,.15))*(.17+.10*noise(vec2(a*.09,.77)).g); vec3 sky = skyAt(vec3(r.xy,abs(r.z)+.02),1.); vec3 c = mix(town, sky, smoothstep(h-.035,h+.035,r.z)); return mix(uGroundCol*(.35+.35*ao), c, smoothstep(-.03,.03,r.z)); }
void main(){ int m = int(vT+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), M = normalize(vM); float dv = dot(n,v); if (m == 0) { if (!gl_FrontFacing) { o = vec4(0.,0.,0.,1.); return; } if (dv > -.02) n = normalize(n-v*(dv+.02)); } else if (dv > 0.) n = -n; float sun = sunShadow(vP,n), on = smoothstep(.25,.6,uNight), under = smoothstep(.02,.5,vL.z+n.z*.35), ao = mix(groundAO(vP.xy),1.,.3)*mix(.35,1.,under); vec3 alb = vec3(.5), em = vec3(0.); float coat = 0., rough = .55, metal = 0., glass = 0.;
  if (m == 0) { vec3 w = pow(abs(M), vec3(6.)); w /= w.x+w.y+w.z; float y = abs(vL.y); vec4 t = see(0,vL.xz)*w.y+see(1,vec2(vL.x,y))*w.z+(M.x > 0. ? see(2,vec2(y,vL.z)) : see(3,vec2(y,vL.z)))*w.x; if (uTwo.x > .5 && vL.y < 0.) t += (see(7,vL.xz)-see(0,vL.xz))*w.y;
    vec3 own = vec3(t.g*t.g), p = srgb(vC*vB.rgb); p *= t.g*2.; alb = mix(own, p, t.r); coat = t.r; rough = mix(.62,.5,t.r); glass = smoothstep(.4,.6,t.b); float red = smoothstep(.42,.12,t.a), white = smoothstep(.6,.9,t.a); alb = mix(alb, vec3(.42,.012,.01)*(.35+t.g*1.3), red); alb = mix(alb, own*vec3(.95,.97,1.), white); coat = max(coat, max(red,white)); em += red*vec3(1.,.03,.02)*t.g*(on*vE.y*1.2+vE.z*2.2)+white*vec3(1.,.94,.84)*own*on*vE.y*step(0.,M.x)*7.; 
    float dust = smoothstep(.75,.2,vL.z)*(.35+.65*noise(vL.xz*.9+vB.w*7.).g)*(1.-glass)*.42; alb = mix(alb, vec3(.17,.155,.135), dust*(1.-max(red,white)*.6)); coat *= 1.-dust*.8;
    if (glass > .01) { // a look inside: seats, and daylight through the windows across
      float c = cos(vK), s = sin(vK); vec3 e = vec3(v.x*c+v.y*s, -v.x*s+v.y*c, v.z), q = vL; vec2 i; bool end = w.x+w.z > w.y; if (end) { q += e*.9/max(abs(e.x),.25); i = abs(q.y) < uTwo.z ? see(5,vec2(abs(q.y),q.z)).gb : vec2(0.); } else { float g = .55/max(abs(e.y),.2); q += e*g; i = q.x > uEnds.x && q.x < uEnds.y ? see(4,q.xz).gb : vec2(0.); } float seat = i.y; i *= i.x;
      vec3 room = irradiance(vec3(0.,0.,1.))*(.010+.05*min(i.x,.05)*20.*.2)+uSunCol*sun*.004; vec3 through = mix(irradiance(vec3(v.xy,.1))*.16, skyAt(vec3(v.xy,abs(v.z)+.02),1.)*.42, smoothstep(-.02,.06,v.z)); vec3 inside = mix(room, through*vec3(.80,.90,.86), smoothstep(.1,.7,i.x)*uBox.x); inside += on*vE.y*uBox.y*mix(mix(vec3(.62,.67,.70),vec3(.10,.17,.30),seat)*(.14+.86*pow(smoothstep(.5,2.5,q.z),1.6)), vec3(.03), smoothstep(.1,.7,i.x))+on*vE.y*uBox.y*3.*smoothstep(.035,.015,abs(q.z-uBox.w));
      vec3 r = reflect(v,n); float f = min(.045+.955*pow(1.-max(-dot(v,n),0.),5.),.5); vec3 h = normalize(uSunDir-v), g = inside*(1.-f)+mirror(r,ao)*f+uSunCol*sun*pow(max(dot(n,h),0.),900.)*6.; vec3 c2 = shade(alb,n,vP,rough,0.,ao,sun); o = vec4(fog(mix(c2,g,glass),vP),1.); return; }
  } else if (m == 7) { alb = srgb(vC*vB.rgb); coat = 1.; rough = .5; } else if (m == 2) { alb = vC*vC*.9; rough = .92; alb = mix(alb, vec3(.12,.11,.095), .35*noise(vL.xz*2.+vB.w*9.).g); }
  else if (m == 3) { vec4 a = uV[6]; vec2 q = a.xy+vec2(vUv.x,1.-vUv.y)*a.zw; if (vB.w > uBox.z) q.x += uTwo.y; float g = texture(uSheet,q).g; alb = vec3(g*g)*vec3(.98,.99,1.); metal = smoothstep(.3,.5,g)*.55; rough = .34; ao *= mix(.4,1.,g); alb = mix(alb, vec3(.15,.13,.11), .22*noise(vUv*.7+vB.w*3.).g); }
  else if (m == 4) { vec2 q = vUv; float h = vB.w*91.; alb = mix(vec3(.74), vec3(.04), step(.16,q.x)*step(q.x,.95)*step(.24,q.y)*step(q.y,.78)*step(.24,fract((q.x-.16)*9.2))*step(.28,hash2(vec2(floor((q.x-.16)*27.)+h, floor(q.y*7.))))); alb = mix(alb, vec3(.015,.05,.28), step(q.x,.085)); alb *= step(.03,q.y)*step(q.y,.97)*step(.012,q.x)*step(q.x,.988)*.9+.1; coat = .5; rough = .4; }
  else if (m == 5) { vec3 r = reflect(v,n); o = vec4(fog(mirror(r,ao)*.8,vP),1.); return; } else if (m == 6) { alb = vC; metal = .9; rough = .25; } else if (m == 8) { vec2 q = vUv*vec2(256.,32.), c = (floor(q)+.5)/vec2(256.,32.), f = fwidth(q); float far = smoothstep(.3,.7,max(f.x,f.y)), l = length(fract(q)-.5); q = mix(c,vUv,far); q = vec2(q.x*.5+fract(vB.w), (floor(vB.w)+1.-q.y)/48.); // lamps in rows when near
    float t = mix(textureLod(uSigns,q,1.).r*smoothstep(.52,.24,l)*1.9, texture(uSigns,vec2(vUv.x*.5+fract(vB.w),(floor(vB.w)+1.-vUv.y)/48.)).r, far); alb = vec3(.012); em = vec3(1.,.50,.05)*t*(.55+uSunCol.g*.35)*step(0.,vB.w); coat = .3; } else { alb = vC*vC*1.1; rough = .6; }
  alb = snowy(alb,n.z,vP.xy,rough); coat *= 1.-uSnow*max(n.z,0.); vec3 c = shade(alb,n,vP,rough,metal,ao,sun)+em; if (coat > 0.) { vec3 r = reflect(v,n); float k = max(-dot(v,n),0.), f = min(.045+.955*pow(1.-k,5.),.34)*coat*smoothstep(0.,.12,k); vec3 h = normalize(uSunDir-v); c = c*(1.-f)+mirror(r,ao)*f+uSunCol*sun*pow(max(dot(n,h),0.),520.)*3.*coat; }
  if (vE.w < .5) c = mix(c, uSelCol*(dot(c,vec3(.33))+.25), .07); o = vec4(fog(c,vP),1.); }`;
const DEPTH = 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** Picture and materials of one model. draw(B, W, make) gives the drawing */
export class Model {
  constructor(e, B, draw, { W = B.W || 1024, see = 0.8, lamps = 0, cover = 0.45, signs } = {}) {
    this.e = e; this.B = B; this.geos = {}; const D = draw(B, e.level < 1 ? W / 2 : W, canvas), { V, W: w, H: h } = D.lay, t = (this.tex = new THREE.DataTexture(D.pixels(), w, h, THREE.RGBAFormat)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
    const q = (v) => (v ? new THREE.Vector4((v.x - v.a * v.k) / w, (v.y + v.b * v.k) / h, v.k / w, v.k / h) : new THREE.Vector4()), R = V.rimA; this.eye = { value: new THREE.Vector4(0, 0, 0, 0) };
    this.u = { uSheet: { value: t }, uSigns: signs || { value: null }, uV: { value: [q(V.side), q(V.top), q(V.front), q(V.back), q(V.in), q(V.ahead), new THREE.Vector4(R.x / w, R.y / h, R.w / w, R.h / h), q(V.right)] }, uBox: { value: new THREE.Vector4(see, lamps, cover, B.bus ? B.H - 0.62 : -1) }, uTwo: { value: new THREE.Vector4(V.right ? 1 : 0, (V.rimB.x - R.x) / w, B.half ? B.half - 0.08 : 0.75, 0) }, uEnds: { value: new THREE.Vector2(D.S.X0 + 0.1, D.S.X1 - 0.1) }, uEye: this.eye };
  }
  /** Material that draws only what is nearer (1) or farther (-1) than the limit in uEye */
  mat(flip) { return (this[`m${flip}`] ??= material(VS, FS, { ...this.u, uFlip: { value: flip } }, { side: THREE.DoubleSide })); }
  dep(flip) { return (this[`d${flip}`] ??= plain(HEAD + VS, DEPTH, { ...this.e.depthUniforms(), uEye: this.eye, uFlip: { value: flip } }, { side: THREE.DoubleSide })); }
  geo(fine) { return (this.geos[fine] ??= build(this.B, fine)); }
  /** Copies of the model; A, B, E: place and turn, colour and chance, slope and lamps */
  copies(fine, sphere, A, B, E) { const g = this.geo(fine); return geometry({ position: [g.pos, 3], aN: [g.nor, 4, true], aCol: [g.col, 4, true], aUv: [g.uv, 2], iA: [A, 4, false, true], iB: [B, 4, false, true], iE: [E, 4, false, true] }, g.idx, sphere, A.length / 4); }
}

/** Parked cars of one model: rows [x, y, z, yaw, r, g, b, chance] */
export class Parked {
  constructor(e, model, rows, { size = 160, cap = 36 } = {}) {
    this.e = e; this.M = model; this.rows = rows; this.cap = cap; this.sets = []; const by = new Map(); for (const r of rows) { const k = `${Math.floor(r[0] / size)},${Math.floor(r[1] / size)}`; by.has(k) ? by.get(k).push(r) : by.set(k, [r]); }
    for (const q of by.values()) { const A = new Float32Array(q.length * 4), B = new Float32Array(q.length * 4), E = new Float32Array(q.length * 4); let x = 0, y = 0, z = 0; q.forEach((r, i) => { A.set(r.slice(0, 4), i * 4); B.set(r.slice(4, 8), i * 4); E.set([0, 0, 0, 1], i * 4); x += r[0]; y += r[1]; z += r[2]; }); x /= q.length; y /= q.length; z /= q.length; let R = 0; for (const r of q) R = Math.max(R, Math.hypot(r[0] - x, r[1] - y, r[2] - z)); const add = (f) => e.add(model.copies(f, [x, y, z, R + 6], A, B, E), model.mat(-1), { depth: model.dep(-1), maps: [true, true, false], order: 2 }); this.sets.push({ x, y, z, R, q, mid: add(1), far: add(0) }); }
    this.A = new Float32Array(cap * 4); this.B = new Float32Array(cap * 4); this.E = new Float32Array(cap * 4).map((_, i) => (i % 4 === 3 ? 1 : 0));
  }
  /** The full model is made when somebody first comes close */
  full() { const { e, M } = this, g = (this.g = M.copies(e.level < 1 ? 2 : 3, null, this.A, this.B, this.E)); for (const a of ['iA', 'iB']) g.attributes[a].usage = THREE.DynamicDrawUsage; this.near = e.add(g, M.mat(1), { depth: M.dep(1), maps: [true, true, false], order: 2, cull: false }); }
  update(eye, k = 1) {
    const R = this.off ? 0 : [16, 26, 38][Math.min(this.e.level | 0, 2)], L = []; for (const s of this.sets) { const D = Math.hypot(eye[0] - s.x, eye[1] - s.y, eye[2] - s.z) - s.R; this.e.show(s.mid, !this.off && D < 95 * k); this.e.show(s.far, !this.off && D >= 95 * k && D < 750 * k); if (D < R) for (const r of s.q) { const d = Math.hypot(eye[0] - r[0], eye[1] - r[1], eye[2] - r[2]); if (d < R) L.push([d, r]); } }
    L.sort((a, b) => a[0] - b[0]); const n = Math.min(L.length, this.cap), lim = L.length > this.cap ? L[this.cap][0] - 1e-3 : R; this.M.eye.value.set(eye[0], eye[1], eye[2], lim); for (let i = 0; i < n; i++) { const r = L[i][1]; this.A.set(r.slice(0, 4), i * 4); this.B.set(r.slice(4, 8), i * 4); } if (!this.near) { if (!n) return; this.full(); } this.g.instanceCount = n; for (const a of ['iA', 'iB']) this.g.attributes[a].needsUpdate = true; this.e.show(this.near, n > 0);
  }
}
