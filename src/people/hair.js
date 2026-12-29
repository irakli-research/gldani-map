// Hair, drawn hair by hair: short ones (brows, lashes, beard, cropped head) stand on the skin; long ones follow locks that swing (sway.js).
import * as THREE from 'three';
import { HEAD, material, geometry, ints } from '../gfx/common.js';
import { BEND, LIT, SHINE } from './light.js';
import { Sway, K } from './sway.js';
import { at } from './rig.js';
import { turn } from './math.js';

/** How many samples a pixel has. With none, a hair thinner than a pixel is either there or not */
export const SAMPLES = { value: 4 };
/** Light on hair: two shines along the hair, one white from its surface, one of its own colour from within, and light that wanders between the hairs. T: along the hair, n: outwards from the head */
const GLOSS = /* glsl */ `uniform float uSamples; float along(float a, float m, float w){ a = (a-m)/w; return exp(-.5*a*a)/w; }
vec3 hair(vec3 alb, vec3 T, vec3 n, vec3 p, vec3 v, float ao, float id, float shine){
  float on = smoothstep(.1,.4,uNight)*smoothstep(.05,.1,uLit), sun = sunShadow(p+n*.006,n)*mix(.35,1.,ao); vec3 L = uSunDir, V = -v; float sl = dot(T,L), sv = dot(T,V), tl = asin(clamp(sl,-1.,1.)), tv = asin(clamp(sv,-1.,1.)), th = .5*(tl+tv), cl = sqrt(max(1.-sl*sl,0.)), tilt = (id-.5)*.10;
  vec3 lp = normalize(L-T*sl+1e-5), vp = normalize(V-T*sv+1e-5); float cp = dot(lp,vp), half_ = sqrt(max(.5+.5*cp,0.)); vec3 own = pow(max(alb,vec3(.002)),vec3(.55));
  vec3 R = vec3(along(th,-.07+tilt,.13)*half_*.020), TRT = own*own*along(th,.12+tilt,.24)*pow(half_,3.)*.18, TT = own*along(th,.04+tilt,.16)*exp(-3.2*(1.+cp))*.55; float wrap = clamp((dot(n,L)+.35)/1.35,0.,1.);
  vec3 c = uSunCol*sun*((R+TRT)*shine*wrap*1.6+TT*ao*.8+alb*cl*(.25+.75*wrap)*.62), e; vec3 m = normalize(n+vec3(0.,0.,.15));
  if (uIn > .5) { e = roomLight(inHouse(p),dirHouse(m),0.,on); c += alb*e*mix(.25,1.,ao); vec3 r = normalize(V-2.*T*sv); c += around3(r,.45)*shine*ao*(.012+own*own*.10)*(1.-sv*sv); }
  else { float open; e = around(p,m,1.,open); c += alb*e*mix(vec3(.20),vec3(1.),ao)*1.05; vec3 r = normalize(n*.8+V-2.*T*sv); c += seen(vec3(r.xy,abs(r.z)),3.)*shine*ao*(.010+own*own*.07)*(1.-sv*sv)*smoothstep(-.3,.6,r.z); vec3 l = inHouse(p), h = dirHouse(m); c += alb*vec3(1.,.74,.45)*on*uHome.x*.62*smoothstep(-5.5,-.6,l.y)*step(l.y,.6)*(.35+.65*max(h.y,0.))*smoothstep(6.6,3.,abs(l.x))*ao; }
  soft_ = .7; return c; }
/** Hairs thinner than a pixel cover a share a of it. All of the same share would hide the same corners of the pixel and never close up, so some cover it whole and others less; z: a number of its own for each hair */
float share(float a, float z){ float q = .5*a/(1.-.5*a), y = fract(z*7.31+.17); return z < q ? 1. : floor(a*2.+y)*.25; }
`;
/** Without samples short hairs are laid over the skin as thin as they are; the picture's alpha is something else and stays */
const VEIL = { blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false };
const strip = (n) => { const p = [], i = []; for (let k = 0; k <= n; k++) { p.push(-1, k / n, 1, k / n); if (k < n) { const a = k * 2; i.push(a, a + 1, a + 3, a, a + 3, a + 2); } } return [new Float32Array(p), new Uint16Array(i)]; };

const SHORT_VS = BEND + /* glsl */ `in vec2 aS; in vec4 iP, iD, iB, iL, iW; in uvec4 iI; in float iV; uniform float uWide, uFar; out vec3 vP, vT, vN; out vec4 vC; out float vY;
void main(){ vec3 q = iP.xyz*2.-vec3(1.,1.,.05), n = vec3(0.); faced(int(iV+.5),q,n); q = lidded(q); mat4x3 M = bones(iI,iW); float t = aS.y, L = iL.x*.0255; vec3 d = iD.xyz, b = iB.xyz; q += L*(d*t+b*t*t); vec3 T = normalize(d+2.*b*t); vec3 p = uAt.xyz+out3(M*vec4(q,1.)); T = normalize(out3(mat3(M)*T)); vec3 v = p-uCam; float D = length(v), w = iL.w*.000255*(1.-.75*t*t)*mix(.55,1.,smoothstep(0.,.3,t))*uWide, px = D*uPx, W = max(w,px*.8); vec3 s = normalize(cross(T,v)); vP = p+s*aS.x*W*.5; vT = T; vN = normalize(out3(mat3(M)*mix(normalize(vec3(q.xy*vec2(1.,1.)-vec2(0.,.02),0.)),d,.3))); vC = vec4(iL.y, mix(iL.z,iD.w,uFar), clamp(w/W,0.,1.), fract(float(gl_InstanceID)*.6180340)); vY = t; gl_Position = uVP*vec4(vP,1.); }`;
const SHORT_FS = LIT + SHINE + GLOSS + /* glsl */ `in vec3 vP, vT, vN; in vec4 vC; in float vY; out vec4 o; uniform vec3 uDark, uLight, uGreyC; uniform float uBed;
void main(){ even_ = 1.; if (uBed > 0. && inHouse(vP).y < uBed) discard; vec3 v = normalize(vP-uCam), alb = mix(mix(uDark,uLight,vC.x),uGreyC,vC.y); vec3 c = hair(alb,normalize(vT),normalize(vN),vP,v,mix(.35,.9,vY),vC.w,.09); float a = uSamples > 0. ? share(vC.z,vC.w) : vC.z; if (a < .02) discard; o = vec4(fog(c,vP),a); }`;

export class Short {
  constructor(e, m, u, { dark, light, grey }) {
    const n = (this.n = m.hpos.length / 4), [s, i] = strip(4), bi = new Uint8Array(n * 4), bw = new Uint8Array(n * 4), v = new Float32Array(n), P = new Uint16Array(n * 3), col = (c) => ({ value: new THREE.Vector3(...c) });
    for (let k = 0; k < n; k++) { const r = m.hpos[k * 4 + 3]; v[k] = r; for (let j = 0; j < 4; j++) { bi[k * 4 + j] = m.bi[r * 4 + j]; bw[k * 4 + j] = m.bw[r * 4 + j]; if (j < 3) P[k * 3 + j] = m.hpos[k * 4 + j]; } }
    const g = geometry({ aS: [s, 2], iP: [P, 3, true, true], iD: [m.hdir, 4, true, true], iB: [m.hbend, 4, true, true], iL: [m.hlook, 4, true, true], iW: [bw, 4, true, true], iV: [v, 1, false, true] }, i, null, n); g.setAttribute('iI', Object.assign(new THREE.InstancedBufferAttribute(bi, 4), { gpuType: THREE.IntType }));
    this.wide = { value: 1 }; this.far = { value: 0 }; this.mesh = e.add(g, material(SHORT_VS, SHORT_FS, { ...u, uDark: col(dark), uLight: col(light), uGreyC: col(grey), uWide: this.wide, uFar: this.far, uSamples: SAMPLES }, { side: THREE.DoubleSide, ...(e.q?.msaa === 0 ? VEIL : { alphaToCoverage: true }) }), { order: 4, cull: false });
  }
  /** px: how large a pixel is there. Never thinner than half a pixel: rather fewer hairs, and thicker ones, whose greys draw nearer to each other */
  detail(px) { const k = Math.min(Math.max(0.0003 / px, 0.05), 1); this.far.value = Math.min(Math.max((px - 0.0003) / 0.0010, 0), 1) * 0.75; this.mesh.geometry.instanceCount = px > 0.02 ? 1 : Math.ceil(this.n * k); this.wide.value = k ** -0.85; }
}

const LONG = /* glsl */ `uniform sampler2D uLock; uniform int uLocks; uniform vec4 uAt; uniform vec3 uHub, uNape; uniform float uWide, uCut;
vec4 on(int l, int i){ return texelFetch(uLock,ivec2(clamp(i,0,${K - 1}),l),0); }
vec3 out3(vec3 p){ float c = cos(uAt.w), s = sin(uAt.w); return vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); }
/** Hair number id at u from root to tip: its place, direction, outward side and how open it lies */
void strand(int id, float u, out vec3 P, out vec3 T, out vec3 N, out float A, out vec4 r){
  int l = id%uLocks; float f = float(id); r = vec4(hash1(f*1.37+.2), hash1(f*2.11+.7), hash1(f*.73+3.1), hash1(float(l)*3.7+.5)); float r2 = hash1(float(l)*1.93+7.), loose = step(.86,r.z), whole = mix(.80,1.,r.x)-.10*loose*r.y; u *= whole;
  float x = u*${K - 1}., k = floor(min(x,${K - 2}.)), t = x-k; int i = int(k); vec4 a = on(l,i-1), b = on(l,i), c = on(l,i+1), d = on(l,i+2); if (i == 0) a = 2.*b-c; if (i == ${K - 2}) d = 2.*c-b;
  P = .5*(2.*b.xyz+(c.xyz-a.xyz)*t+(2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz)*t*t+(3.*b.xyz-a.xyz-3.*c.xyz+d.xyz)*t*t*t); vec3 V = .5*((c.xyz-a.xyz)+2.*(2.*a.xyz-5.*b.xyz+4.*c.xyz-d.xyz)*t+3.*(3.*b.xyz-a.xyz-3.*c.xyz+d.xyz)*t*t); float len = max(length(V),1e-5); T = V/len; A = mix(b.w,c.w,t); float s = pow(u,1.12)*.38; // about the way along the hair, in metres
  vec3 low = uNape, ax = uHub-low; float h = clamp(dot(P-low,ax)/dot(ax,ax),0.,1.); vec3 hub = low+ax*h; N = normalize(P-hub+vec3(0.,.0,1e-4)); vec3 E = normalize(cross(T,N)), F = cross(E,T);
  float grow = smoothstep(.015,.15,s), pitch = mix(.048,.084,r.w)*mix(1.2,.8,u), amp = mix(.0060,.0115,r2)*grow*mix(1.,1.18,u), turn = (r.w > .5 ? 1. : -1.)*6.2832*s/pitch+r2*30.; float own = (r.x-.5)*mix(.55,5.,loose)+(r.y-.5)*.6*u; turn += own+(noise(vec2(s*.32,r2*7.)).r-.5)*6.; amp *= mix(1.,.55+.9*r.y,loose);
  float an = r.y*6.2832, ra = sqrt(r.x), flat_ = 1.-smoothstep(.0,.07,s); vec2 o = vec2(cos(an),sin(an))*ra*mix(vec2(.0095,.0016),vec2(.0030,.0030)*(1.+.9*u*u),smoothstep(.0,.09,s))*mix(1.,2.1,loose*grow); float ct = cos(turn), st = sin(turn); vec3 off = E*(o.x+ct*amp)+F*(o.y+(st*.8+.35)*amp+.0010*flat_); float kk = 6.2832/pitch*(r.w > .5 ? 1. : -1.); vec3 dt = (E*-st+F*ct*.8)*amp*kk;
  off += (E*(noise(vec2(s*.42+f*.13,f*.071)).g-.5)+F*(noise(vec2(s*.37+f*.17,f*.053)).g-.5))*.007*grow*mix(.35,1.6,loose); P += off; T = normalize(T+dt); A = clamp(A*(.55+.45*(o.y+(st*.8+.35)*amp)/.006),.05,1.); }
`;
const LONG_VS = 'uniform sampler2D uNoise; vec4 noise(vec2 p){ return textureLod(uNoise,p,0.); }\n' + LONG + /* glsl */ `in vec2 aS; out vec3 vP, vT, vN; out vec4 vC; out vec2 vY;
void main(){ vec3 P, T, N; float A; vec4 r; float u = min(aS.y*uCut,1.); strand(gl_InstanceID,u,P,T,N,A,r); vec3 p = uAt.xyz+out3(P); T = out3(T); vec3 v = p-uCam; float D = length(v), w = mix(.00024,.00062,r.y)*uWide*(1.-.65*u*u)*mix(.4,1.,smoothstep(0.,.10,u)), W = max(w,D*uPx*.9); vec3 s = normalize(cross(T,v)); p += s*aS.x*W*.5; vP = p; vT = T; vN = out3(N); vC = vec4(r.x, r.y, A, clamp(w/W,0.,1.)*smoothstep(0.,.03,u)); vY = vec2(u,aS.x); gl_Position = uVP*vec4(p,1.); }`;
const LONG_FS = LIT + SHINE + GLOSS + /* glsl */ `in vec3 vP, vT, vN; in vec4 vC; in vec2 vY; out vec4 o; uniform vec3 uHair; uniform float uBed;
void main(){ even_ = 1.; vec3 v = normalize(vP-uCam), alb = uHair*(.55+.9*vC.x)*mix(vec3(.8),vec3(1.75,1.6,1.45),vY.x*vY.x*(.4+.6*vC.y)); vec3 c = hair(alb,normalize(vT),normalize(vN),vP,v,vC.z,vC.y,uSamples > 0. ? 1. : .3); float a = uSamples > 0. ? share(vC.w,fract(vC.x*13.7+vC.y*5.3)) : step(.30,vC.w); if (a < .1) discard; o = vec4(fog(c,vP),a); }`;
/** Pieces to a hair, near and far */
const PIECES = 96, EACH = 10;

export class Long {
  constructor(e, m, u, colour, depth) {
    const q = m.locks, n = q.length / 3 / K, P = new Float32Array(q.length), air = m.air; for (let i = 0; i < P.length; i++) P[i] = (q[i] / 65535) * 2 - (i % 3 === 2 ? 0.05 : 1); this.lines = P; this.data = new Float32Array(n * K * 4); for (let i = 0; i < n * K; i++) this.data[i * 4 + 3] = air[i * 4 + 3] / 127;
    const t = (this.tex = new THREE.DataTexture(this.data, K, n, THREE.RGBAFormat, THREE.FloatType)); t.minFilter = t.magFilter = THREE.NearestFilter; this.n = n * EACH; const [s, i] = strip(PIECES), g = geometry({ aS: [s, 2] }, i, null, this.n), U = { ...u, uLock: { value: t }, uLocks: { value: n }, uHub: (this.hub = { value: new THREE.Vector3() }), uNape: (this.nape = { value: new THREE.Vector3() }), uWide: (this.wide = { value: 1 }), uCut: (this.cut = { value: 1 }), uHair: { value: new THREE.Vector3(...colour) }, uSamples: SAMPLES };
    this.mesh = e.add(g, material(LONG_VS, LONG_FS, U, { side: THREE.DoubleSide, alphaToCoverage: true }), { depth: depth(LONG_VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', U), maps: [true, false, false], order: 5, cull: false, live: true });
  }
  /** The hair follows the head. rig: posed; air: wind in the axes of the house */
  move(rig, dt, t, air, bed, far) { const s = (this.sway ??= new Sway(this.lines, rig)), x = s.step(dt, t, air, bed, far), d = this.data, h = rig.P[at.neck01], b = turn(rig.Q[at.spine01], [0, 0.01, -0.30]); for (let i = 0, j = 0; j < x.length; i += 4, j += 3) { d[i] = x[j]; d[i + 1] = x[j + 1]; d[i + 2] = x[j + 2]; } this.tex.needsUpdate = true; this.hub.value.set(...s.hub); this.nape.value.set(h[0] + b[0], h[1] + b[1], h[2] + b[2]); }
  detail(px) { const k = Math.min(Math.max(0.0011 / px, 0.06), 1), c = (this.cut.value = px < 0.002 ? 1 : px < 0.004 ? 1.5 : px < 0.010 ? 3 : 6); this.mesh.geometry.instanceCount = Math.ceil(this.n * k); this.wide.value = k ** -0.95; this.mesh.geometry.setDrawRange(0, (PIECES / c) * 6); }
}
