// The garden behind the wooden house: a table under a cherry tree, cold white bulbs on their cords, an iron bowl with a fire in the evening.
import * as THREE from 'three';
import { U, HEAD, material, plain, geometry, reach } from '../gfx/common.js';
import { smooth } from '../util.js';
import { addGrove, SWAY } from '../lane/grove.js';
import { AIR } from '../world/breeze.js';
import { BULBS, FIRE, TABLE, TOP, TREE, fire } from './place.js';
import { form } from './form.js';

const FAR = reach(280, 520), F = { uAt: { value: new THREE.Vector4() }, uGlow: { value: new THREE.Vector3() }, uFire: { value: new THREE.Vector4() } }; // uGlow: bulbs, embers, flames; uFire: the middle of the bowl
const VS = /* glsl */ `${SWAY}uniform vec4 uAt; in vec3 position; in vec4 aN, aCol; in vec2 aUv, aHang; out vec3 vP, vN, vL; out vec2 vU; flat out vec4 vC;
void main(){ float C = cos(uAt.w), S = sin(uAt.w); vec3 p = position, n = aN.xyz; vec3 w = uAt.xyz+vec3(p.x*C-p.y*S, p.x*S+p.y*C, p.z);
  if (aHang.x > 0.) { float g = blown(airTime(w.xy)).z*uAir.z*.012+length(uWind)*.006; w.xy += sway(w,aHang.x)+aHang.y*g*(vec2(.6,.35)*uAir.xy+vec2(sin(uTime*2.1+w.x*.5),cos(uTime*1.7+w.y*.5))*.8); }
  vP = w; vL = p; vN = vec3(n.x*C-n.y*S, n.x*S+n.y*C, n.z); vU = aUv; vC = vec4(aCol.rgb/255.,aCol.a); gl_Position = uVP*vec4(w,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vU; flat in vec4 vC; out vec4 o; uniform vec3 uGlow;
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb), em = vec3(0.); if (dot(n,v) > 0.) n = -n; float rough = .85, metal = 0., ao = mix(groundAO(vP.xy),1.,.5), sun = sunShadow(vP,n);
  if (m >= 1 && m <= 3) { vec3 q = m == 1 ? vL.xyz : m == 2 ? vL.yxz : vL.zxy; float g = noise(vec2(q.x*.6,(q.y+q.z)*6.)).g, f = noise(vec2(q.x*1.9,(q.y-q.z)*29.)).b; alb = mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.05,1.,.92),.45)*(.58+.66*g)*(.76+.46*f); rough = .9; }
  else if (m == 4) { float r = length(vU), a = noise(vU*.35+vC.g).g; alb *= (.70+.26*sin((r+a*.16)*44.))*(.55+.6*a)*mix(1.,.55,smoothstep(.84,.95,r)); alb *= 1.-.6*smoothstep(.05,.0,abs(vU.y*.8-vU.x*.5+a*.1-.03))*step(.2,r); }
  else if (m == 5) { float a = noise(vec2(vU.x*2.2+vC.r*9.,vL.z*.9)).g, b = noise(vec2(vU.x*8.,vL.z*1.7)).b, c = noise(vec2(vU.x*3.,vL.z*4.)).g; alb *= .35+1.1*a*b*2.; alb = mix(alb, vec3(.16,.18,.09), smoothstep(.58,.78,c)*.55); rough = .95; }
  else if (m == 6) { float a = noise(vL.xy*2.3+vL.z*1.7).g, b = noise(vL.xy*11.+vL.z*13.).b; alb = mix(vec3(.080,.050,.038), mix(vec3(.15,.068,.034),vec3(.21,.105,.050),b), smoothstep(.22,.85,a+.25*b)); rough = .8; metal = .25; }
  else if (m == 7) { float a = noise(vL.xy*5.).g; alb = mix(vec3(.10,.095,.09), vec3(.40,.385,.37), a)*(.7+.6*noise(vL.xy*23.).b); em = vec3(1.,.20,.03)*uGlow.y*smoothstep(.55,.80,noise(vL.xy*7.+uTime*.012).g)*1.6; }
  else if (m == 8) { alb *= .74+.4*noise(vL.xy*4.+vL.z*5.).g; alb = mix(alb, vec3(.42,.38,.32), smoothstep(.6,.8,noise(vL.xz*3.1+vL.y).g)*.35); }
  else if (m == 9) { vec2 q = vU/.05, w = vec2(q.x+q.y,q.x-q.y)*.5; float px = max(length(fwidth(w)),1e-4), a = .5-abs(fract(w.x)-.5), b = .5-abs(fract(w.y)-.5), r = .030; float l = clamp((r+px*.5-min(a,b))/px,0.,1.); l = mix(l, .12, smoothstep(.35,1.1,px)); if (l < .5 && (l < .06 || hash1(dot(floor(gl_FragCoord.xy),vec2(1.,57.3))) > l)) discard; metal = .5; rough = .45; }
  else if (m == 10 || m == 18) { float a = noise(vL.xy*6.+vL.z*5.).g, b = noise(vL.xy*17.+vL.z*19.).b; alb = mix(vec3(.022,.019,.017), vec3(.20,.19,.18), smoothstep(.55,.8,a)*.7); float hot = smoothstep(.40,.80, noise(vL.xy*3.7+vL.z*4.+uTime*.02).g*.7+b*.35)*(m == 10 ? 1. : .8*smoothstep(.42,.70,noise(vL.xy*9.+vL.z*11.+uTime*.03).g)*smoothstep(.46,.28,length(vL.xy-uFireAt.xy)+max(vL.z-uFireAt.z-.36,0.)*2.)); em = mix(vec3(1.,.13,.012),vec3(1.,.42,.09),hot)*hot*uGlow.y*(1.15+.4*sin(uTime*1.7+vL.x*40.)*sin(uTime*2.3+vL.y*37.)); rough = .95; }
  else if (m == 11) { em = vec3(.74,.88,1.)*uGlow.x*8.; alb = vec3(.72); rough = .25; ao = 1.; }
  else if (m == 12) { float d = abs(fract(vL.z*92.)-.5)*2., px = fwidth(vL.z*92.), s = mix(sqrt(max(1.-d*d*.92,0.)), .75, smoothstep(.3,1.,px)); alb *= .4+.7*s; em = mix(vec3(1.,.72,.40),vec3(.85,.92,1.),.45)*uGlow.x*(.05+.42*pow(s,4.)); rough = .3; ao = 1.; }
  else if (m == 13) { float a = noise(vec2(vU.x*2.+vC.r*7.,vL.z*2.7)).g; alb *= .66+.6*a; rough = .42; } else if (m == 14) { alb *= .5+.9*noise(vec2(vU.x*7.,vL.z*9.)).b; rough = .7; }
  else if (m == 15) rough = .5; else if (m == 16) { float a = noise(vL.xy*1.9+vL.z).g; alb *= .7+.5*a; alb = mix(alb, vec3(.13,.15,.08), smoothstep(.6,.8,noise(vL.xy*3.3+vL.z*2.).g)*.4); }
  else if (m == 17) alb *= .72+.5*noise(vL.xy*9.).b; else if (m == 19) { alb *= .55+.8*noise(vL.xy*2.7).g*(.6+.8*noise(vL.xy*13.).b); rough = .97; } else if (m == 20) { metal = .55; rough = .45; alb *= .8+.3*noise(vL.xz*7.).g; } else if (m == 0) rough = .45;
  if (m != 7 && m != 10 && m != 18 && m != 11 && m != 12) { alb *= 1.-.25*uWet; alb = snowy(alb,n.z,vP.xy,rough); }
  o = vec4(fog(shade(alb,n,vP,rough,metal,ao,sun)+em,vP),soft_); }`;
const LOOSE = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
/** Flames: a body of hot gas, looked through in short steps */
const FLAME_VS = /* glsl */ `uniform vec4 uFire; in vec3 position; out vec3 vP; void main(){ vP = uFire.xyz+position; gl_Position = uVP*vec4(vP,1.); }`;
const FLAME_FS = /* glsl */ `in vec3 vP; out vec4 o; uniform vec4 uFire; uniform vec3 uGlow; uniform vec3 uAir;
vec4 nz(vec2 p){ return textureGrad(uGrain,vec3(p,0.),vec2(.0127,0.),vec2(0.,.0127)); } // no grain, only lumps
float body(vec3 p){ float H = .86*(.5+.5*uFire.w), h = p.z/H; if (h <= 0. || h >= 1.) return 0.; float t = uTime, sh = sqrt(h);
  vec2 w = (nz(vec2(p.z*.16-t*.23,.17)).gr-.5)*vec2(.26,.20)*h+(nz(vec2(p.x*.40+.3*p.y,p.z*.22-t*.33)).rg-.5)*.22*sh+(nz(vec2(p.y*.8+p.x*.3+.5,p.z*.45-t*.75)).gb-.5)*.075*sh-uAir.xy*uAir.z*.05*h*h; vec2 q = p.xy+w; float r = length(q);
  float a = nz(vec2(q.x*.50+q.y*.21+.3,p.z*.12-t*.25)).g, b = nz(vec2(q.y*.56-q.x*.17+.7,p.z*.15-t*.31)).g, c = nz(vec2((q.x+q.y)*1.1,p.z*.34-t*.60)).g; // tongues, licked upwards
  float R = .235*pow(1.-h,.5)*(.60+.40*smoothstep(0.,.14,h)), k = .50*a+.28*b+.22*c-(.30+.36*h); return smoothstep(0.,.055,min(R-r, k*.30+.02))*smoothstep(-.02,.10,R-r+.05*k)*(.10+.90*smoothstep(.34,.66,.35*a+.65*c))*(1.-h*.35); }
/** The near rim of the bowl hides what burns behind it */
bool hid(vec3 p, vec3 s){ if (p.z > .13) return false; if (s.z < .14) return true; return length(mix(p,s,(.13-p.z)/(s.z-p.z)).xy) > .315; }
void main(){ vec3 d = normalize(vP-uCam), s = uCam-uFire.xyz, i = 1./(d+vec3(1e-5)), a = (vec3(-.42,-.42,0.)-s)*i, b = (vec3(.42,.42,1.05)-s)*i, lo = min(a,b), hi = max(a,b); float t0 = max(max(lo.x,lo.y),max(lo.z,0.)), t1 = min(hi.x,min(hi.y,hi.z)); if (t1 <= t0) discard; float st = (t1-t0)/26., x = t0+st*(.25+.5*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))); vec3 c = vec3(0.);
  for (int k = 0; k < 26; k++) { vec3 p = s+d*x; float f = body(p); if (f > 0. && !hid(p,s)) { float T = f*(1.-p.z*.55); c += mix(vec3(1.,.13,.010),vec3(1.,.36,.05),smoothstep(.2,1.,T))*f*st*(.35+1.2*T*T); } x += st; } o = vec4(c*1.9*uGlow.z,0.); }`;
const SPARK_VS = /* glsl */ `uniform vec4 uFire; uniform vec3 uAir; in vec3 position; in vec2 aS; out vec2 vU; out float vK; void main(){ float T = 1.3+1.4*aS.x, t = uTime/T+aS.y*7., n = floor(t), f = fract(t), a = hash1(n*3.7+aS.y*91.)*6.2832, r = .13*hash1(n*1.9+aS.x*77.); vec3 c = uFire.xyz+vec3(cos(a)*r,sin(a)*r,.12+(1.5+1.1*aS.x)*f*(1.-.25*f)); c.xy += vec2(sin(f*7.+a*3.),cos(f*6.+a*5.))*.10*f+uAir.xy*uAir.z*.10*f*f; vK = (1.-f)*smoothstep(0.,.08,f)*step(.35,hash1(n*5.3+aS.y*13.)); vec3 v = normalize(uCam-c), x = normalize(vec3(-v.y,v.x,1e-4)), y = cross(v,x); float s = .0032+.4*uPx*distance(c,uCam); vU = position.xy; gl_Position = uVP*vec4(c+(x*position.x+y*position.y*1.7)*s,1.); }`;
const SPARK_FS = /* glsl */ `in vec2 vU; in float vK; out vec4 o; uniform vec3 uGlow; void main(){ float k = max(1.-length(vU),0.)*vK*uGlow.z; if (k <= 0.) discard; o = vec4(vec3(1.,.42,.10)*k*7.,0.); }`;

export class Yard {
  /** model: the house; gz: height of the ground on the board */
  constructor(e, model, gz) { this.e = e; this.m = model; this.c = Math.cos(model.a); this.s = Math.sin(model.a); this.g = (x, y) => gz(...this.out(x, y)) - model.z; this.heat = { flame: 0, ember: 0 }; this.place(); }
  out(x, y) { return [this.m.x + x * this.c - y * this.s, this.m.y + x * this.s + y * this.c]; }
  /** Where the lights are, for everything they fall on */
  place() {
    const { m } = this, T = this.g(...TREE), n = BULBS.length, b = [0, 1, 2].map((i) => BULBS.reduce((a, p) => a + p[i], 0) / n), p = this.out(b[0], b[1]), f = this.out(...FIRE), t = this.out(...TABLE); F.uAt.value.set(m.x, m.y, m.z, m.a); F.uFire.value.set(f[0], f[1], m.z + this.g(...FIRE) + 0.27, 0);
    U.uNear.value[0].set(p[0], p[1], m.z + T + b[2], 11); U.uNear.value[1].set(f[0], f[1], m.z + this.g(...FIRE) + 0.68, 9.5); U.uTab.value.set(t[0], t[1], this.c, this.s); U.uTabH.value.set(TOP.x, TOP.y, m.z + this.g(...TABLE) + TOP.z);
  }
  load() {
    const { e } = this, r = form(this.g, e.level), o = { side: THREE.DoubleSide }, u = { ...F, uFireAt: { value: new THREE.Vector3(FIRE[0], FIRE[1], this.g(...FIRE)) }, ...AIR }, fs = FS.replace('uniform vec3 uGlow;', 'uniform vec3 uGlow, uFireAt;'), mat = material(VS, fs, u, o); const add = (k, hang, depth) => e.add(geometry({ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2], aHang: [hang, 2] }, new Uint32Array(k.i)), mat, { depth, maps: [true, true, false], order: 2, cull: false });
    const box = new THREE.BoxGeometry(0.84, 0.84, 1.05); box.translate(0, 0, 0.525); this.meshes = [add(r.solid, r.hang, plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), uCam: U.uCam, uTime: U.uTime, uWind: U.uWind, ...u }, o)), add(r.flat, new Float32Array(r.flat.v * 2), null)]; this.close = r.near.map((q) => addGrove(e, q, F.uAt.value)); this.far = addGrove(e, r.far, F.uAt.value);
    const N = 34, P = new Float32Array(N * 12), A = new Float32Array(N * 8), I = new Uint16Array(N * 6); for (let i = 0; i < N; i++) { P.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], i * 12); for (let j = 0; j < 4; j++) A.set([(i * 0.618) % 1, (i * 0.7549) % 1], i * 8 + j * 2); I.set([0, 1, 2, 0, 2, 3].map((q) => q + i * 4), i * 6); }
    this.hot = [e.add(geometry({ position: [new Float32Array(box.attributes.position.array), 3] }, new Uint16Array(box.index.array)), material(FLAME_VS, FLAME_FS, { ...F, ...AIR }, { ...LOOSE, side: THREE.FrontSide }), { order: 8, cull: false }), e.add(geometry({ position: [P, 3], aS: [A, 2] }, I), material(SPARK_VS, SPARK_FS, { ...F, ...AIR }, { ...LOOSE, side: THREE.DoubleSide }), { order: 9, cull: false })]; e.dirty = true;
  }
  /** How much its lights keep the eye from getting used to the dark, 0 to 1 */
  lightAt(x, y) { return U.uNight.value > 0.5 && this.on ? 0.9 * (1 - smooth(5, 15, Math.hypot(x - U.uNear.value[0].x, y - U.uNear.value[0].y))) : 0; }
  /** date: the moment the map shows; wx: its weather */
  setTime(date, wx) { const s = (((date.getTime() / 1000 + 14400) % 86400) + 86400) % 86400; this.heat = fire(s, wx); }
  /** The bulbs burn whenever it is dark, the fire while somebody would sit by it */
  update(w, t) {
    const v = w.eye, D = Math.hypot(v[0] - this.m.x, v[1] - this.m.y, v[2] - this.m.z), on = D < FAR && !this.off, dark = smooth(0.12, 0.42, U.uNight.value), { flame, ember } = this.heat, s = t / 1000; this.near = D; if (on && !this.meshes && this.e.quiet) this.load(); if (!this.meshes) return; const by = on && D < 85; if (on !== this.on || by !== this.by) { this.on = on; this.by = by; for (const m of this.meshes) this.e.show(m, on); for (const m of this.close) this.e.show(m, by); this.e.show(this.far, on && !by); }
    const f = flame * smooth(0.02, 0.3, U.uNight.value), fl = 0.80 + 0.11 * Math.sin(s * 9.1 + 1.7 * Math.sin(s * 2.3)) + 0.07 * Math.sin(s * 17.3 + Math.sin(s * 5.1)) + 0.06 * Math.sin(s * 3.7), k = on ? 1 : 0; for (const m of this.hot) this.e.show(m, on && f > 0.01);
    F.uGlow.value.set(dark, ember * (0.35 + 0.65 * U.uNight.value), f); F.uFire.value.w = f; U.uNearC.value[0].set(0.80, 0.92, 1.02).multiplyScalar(dark * k * 1.05); U.uNearC.value[1].set(1.0, 0.40, 0.115).multiplyScalar(k * (0.29 * f * fl + 0.10 * ember * U.uNight.value));
  }
}
