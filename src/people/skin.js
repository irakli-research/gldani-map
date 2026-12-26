// How a person is drawn: skin, cloth and eyes on one bending mesh; curls grown from the lines that pipeline/people.py lays over the head and shoulders.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { ROOM, HOME } from '../world/own.js';
import { hash } from '../util.js';
import { BONES, at } from './rig.js';

const N = BONES.length;
const BEND = /* glsl */ `uniform vec4 uB[${N * 3}]; uniform vec4 uAt;
mat4x3 bones(uvec4 b, vec4 w){ mat4x3 M = mat4x3(0.); for (int i = 0; i < 4; i++) { int k = int(b[i])*3; float q = w[i]; if (q == 0.) continue; M[0] += q*vec3(uB[k].x,uB[k+1].x,uB[k+2].x); M[1] += q*vec3(uB[k].y,uB[k+1].y,uB[k+2].y); M[2] += q*vec3(uB[k].z,uB[k+1].z,uB[k+2].z); M[3] += q*vec3(uB[k].w,uB[k+1].w,uB[k+2].w); } return M; }
vec3 out3(vec3 p){ float c = cos(uAt.w), s = sin(uAt.w); return vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); }
`;
const VS = BEND + /* glsl */ `in vec3 position; in vec4 aN, aW; in uvec4 aB; in vec2 aU; in vec2 aK; out vec3 vP, vN, vR; out vec2 vU; out float vA, vF; flat out int vK;
void main(){ vec3 q = position*2.-vec3(1.,1.,.05); if (aK.x < .5) q -= aN.xyz*.010*smoothstep(1.51,1.45,q.z)*smoothstep(1.,1.1,q.z)*smoothstep(.26,.20,abs(q.x)); mat4x3 M = bones(aB,aW); vec3 p = M*vec4(q,1.); vP = uAt.xyz+out3(p); vN = out3(mat3(M)*aN.xyz); vA = aN.w; vU = aU; vR = q; vK = int(aK.x+.5); vF = aK.y/255.; gl_Position = uVP*vec4(vP,1.); }`;
export const LIT = ROOM + /* glsl */ `uniform vec4 uHouse; uniform float uIn;
vec3 inHouse(vec3 p){ float c = cos(uHouse.w), s = sin(uHouse.w); p -= uHouse.xyz; return vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
vec3 dirHouse(vec3 p){ float c = cos(uHouse.w), s = sin(uHouse.w); return vec3(p.x*c+p.y*s, -p.x*s+p.y*c, p.z); }
/** Light of a surface outdoors or in the room */
vec3 lit(vec3 alb, vec3 n, vec3 p, float rough, float ao, float sun){ float on = smoothstep(.1,.4,uNight)*smoothstep(.05,.1,uLit); vec3 l = inHouse(p); if (uIn > .5) return alb*roomLight(l,dirHouse(n),sun,on)*mix(.35,1.,ao);
  vec3 c = shade(alb,n,p,rough,0.,ao*mix(groundAO(p.xy),1.,.5),sun); vec3 h = dirHouse(n); return c+alb*vec3(1.,.74,.45)*on*uHome.x*.62*smoothstep(-5.5,-.6,l.y)*step(l.y,.6)*(.35+.65*max(h.y,0.))*smoothstep(6.6,3.,abs(l.x))*ao; }
`;
const FS = LIT + /* glsl */ `in vec3 vP, vN, vR; in vec2 vU; in float vA, vF; flat in int vK; out vec4 o; uniform sampler2D uPic, uRel; uniform vec4 uTone; uniform vec3 uFur; uniform float uBed;
float h3(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
void main(){ if (uBed > 0. && inHouse(vP).y < uBed) discard; vec3 v = normalize(vP-uCam), n = normalize(vN); float ao = vA; // what lies under the blanket is not drawn
  vec4 t = texture(uPic,vU); vec3 alb = srgb(t.rgb), c;
  if (vK == 4) { // eye: white, iris, pupil and a wet surface
    vec2 q = (vU-.5)*2.; float r = length(q)*2.2, a = atan(q.y,q.x), px = fwidth(r); vec3 iris = uTone.rgb*(.55+.75*h3(vec3(floor(a*22.),floor(r*9.),3.)))*(1.+.8*smoothstep(.25,.45,r)); alb = mix(iris, vec3(.70,.66,.63), smoothstep(.50-px,.56+px,r)); alb *= 1.-.75*smoothstep(.40,.50,r)*(1.-smoothstep(.52,.60,r)); alb = mix(vec3(.004), alb, smoothstep(.17-px,.20+px,r)); alb *= mix(1.,.55,smoothstep(.7,1.6,r)); c = lit(alb,n,vP,.5,.62,sunShadow(vP,n)*.8); vec3 q3 = reflect(v,n), h = normalize(uSunDir-v); c += skyAt(vec3(q3.xy,abs(q3.z)+.05),2.)*.014*(1.-uIn*.7); c += uSunCol*sunShadow(vP,n)*pow(max(dot(n,h),0.),1200.)*2.; o = vec4(fog(c,vP),soft_); return; }
  if (vK == 6) { if (t.a < .12) discard; alb = mix(vec3(.55,.33,.23), uFur*.55, smoothstep(.10,.85,t.a)); c = lit(alb,n,vP,.9,ao,sunShadow(vP+n*.01,n)); o = vec4(fog(c,vP),soft_); return; }
  if (vK > 6) { float w = fwidth(t.a); if (t.a < .42-min(w*.4,.12)) discard; if (!gl_FrontFacing) n = -n; alb *= vK == 7 ? uTone.w : .55; float sun = sunShadow(vP+n*.01,n); c = lit(alb,n,vP,.97,vK == 7 ? ao*.6+.4 : .7,sun); if (vK == 7) { vec3 h = normalize(uSunDir-v); c += (uSunCol*sun*pow(max(dot(n,h),0.),18.)*.05+irradiance(n)*pow(max(n.z,0.),3.)*.012)*(1.-uIn*.7); } o = vec4(fog(c,vP),soft_); return; }
  if (vK == 1 || vK == 2) { if (!gl_FrontFacing) { n = -n; ao *= .35; } vec3 r = texture(uRel,vU).rgb, dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vU), uy = dFdy(vU); float det = ux.x*uy.y-ux.y*uy.x; if (abs(det) > 1e-14) { vec3 T = normalize((dx*uy.y-dy*ux.y)*sign(det)), B = normalize((dy*ux.x-dx*uy.x)*sign(det)); n = normalize(n+(T*(r.r-.5)+B*(r.g-.5))*1.5); } ao *= .45+.55*r.b; }
  else if (!gl_FrontFacing) n = -n;
  float sun = sunShadow(vP+n*.008,n); if (vK == 0) { alb = mix(alb, uFur*.62, smoothstep(.0,.8,vF)*.97); // skin: light bleeds a little past the edge of the shade, and it shines softly
    c = lit(alb,n,vP,.52,ao,sun); float nl = dot(n,uSunDir); c += alb*uSunCol*sunShadow(vP+n*.03,n)*vec3(.34,.10,.05)*max(.30-abs(nl),0.)*(1.-uIn*.6)*(1.-vF); c += alb*alb*c*.35; }
  else { c = lit(alb,n,vP,vK == 3 ? .5 : .88,ao,sun); float f = pow(1.-max(-dot(v,n),0.),4.); if (vK != 3) c += alb*irradiance(vec3(-v.xy,.4))*f*.35*ao*(1.-uIn*.75); }
  o = vec4(fog(c,vP),soft_); }`;

const HAIR_VS = BEND + /* glsl */ `in vec3 position; in vec4 aN, aT, aW, aU; in uvec4 aB; out vec3 vP, vN, vT; out vec4 vU; uniform vec4 uAir;
void main(){ mat4x3 M = bones(aB,aW); vec3 p = M*vec4(position*2.-vec3(1.,1.,.05),1.); float loose = aU.y*aU.y; p.xy += (vec2(sin(uTime*1.7+aU.z*40.+p.z*7.),cos(uTime*1.3+aU.z*70.+p.z*6.))*(.0016+.004*length(uWind)*uAir.x))*loose; vP = uAt.xyz+out3(p); vN = out3(mat3(M)*aN.xyz); vT = out3(mat3(M)*aT.xyz); vU = vec4(aU.xyz,aN.w); gl_Position = uVP*vec4(vP,1.); }`;
const HAIR_CUT = /* glsl */ `float cut(vec4 u, float px){ float e = abs(u.x*2.-1.), id = u.z*61., s = u.x*9.+id, k = floor(s), f = abs(fract(s)-.5)*2., r = hash2(vec2(k,floor(id*7.))), end = 1.-.30*r*r-.04; float a = smoothstep(1.02,.55,e)*1.3-.45*smoothstep(.45,1.,f)*smoothstep(.25,.8,u.y); a -= smoothstep(end-.10,end,u.y)*1.6; return mix(a, a+.12, smoothstep(.4,1.6,px*9.)); }`;
const HAIR_FS = LIT + HAIR_CUT + /* glsl */ `in vec3 vP, vN, vT; in vec4 vU; out vec4 o; uniform vec4 uTone;
void main(){ float px = fwidth(vU.x); if (cut(vU,px) < .5) discard; vec3 v = normalize(vP-uCam), n = normalize(vN), T = normalize(vT-n*dot(vT,n)*.15); float id = vU.z, ao = vU.w, s = vU.x*26.+id*91., st = mix(hash1(floor(s)+floor(id*999.)), .5, smoothstep(.25,.9,px*26.)), st2 = noise(vec2(vU.x*3.+id*17.,vU.y*2.3+id*5.)).g;
  vec3 alb = uTone.rgb*(.62+.62*st)*(.75+.5*st2)*mix(.85,1.45,smoothstep(.35,1.,vU.y))*(.8+.4*hash1(id*733.)); float sun = sunShadow(vP+n*.02,n)*(.25+.75*ao); vec3 L = uSunDir, V = -v; float tl = dot(T,L), tv = dot(T,V), sl = sqrt(max(1.-tl*tl,0.)), sv = sqrt(max(1.-tv*tv,0.)); vec3 c = lit(alb,n,vP,.95,ao*ao*.75+.18*ao,0.);
  c += alb*uSunCol*sun*(max(dot(n,L)*.6+.4,0.)*sl*.75)*(uIn > .5 ? .5 : 1.); float shift = (st-.5)*.22, ca = sl*sv-tl*tv; float s1 = pow(max(cos(acos(clamp(ca,-1.,1.))+shift-.09),0.),60.), s2 = pow(max(cos(acos(clamp(ca,-1.,1.))+shift+.12),0.),14.); float face = smoothstep(-.25,.4,dot(n,L)); c += uSunCol*sun*face*(s1*.055+s2*alb*.55)*(uIn > .5 ? .4 : 1.);
  if (uIn < .5) { vec3 sky = irradiance(normalize(n+vec3(0.,0.,.6))); c += sky*ao*pow(sv,6.)*(.012+alb*.10); } o = vec4(fog(c,vP),soft_); }`;

/** Curls: every lock is a ribbon wound round its line. per: ribbons to skip on weak machines, turn: pieces to a turn */
export function curl(lock, air, turn = 9, skip = 1) {
  const K = 14, n = lock.length / 3 / K, P = [], Nn = [], T = [], U = [], B = [], W = [], I = [], q = (v) => (v / 65535) * 2; let c = 0; const g = (l, i, e) => q(lock[(l * K + i) * 3 + e]) - (e === 2 ? 0.05 : 1), a = (l, i, e) => air[(l * K + i) * 4 + e] / 127, cr = (t, e, p0, p1, p2, p3) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);
  for (let l = 0; l < n; l += skip) {
    let L = 0; for (let i = 1; i < K; i++) L += Math.hypot(g(l, i, 0) - g(l, i - 1, 0), g(l, i, 1) - g(l, i - 1, 1), g(l, i, 2) - g(l, i - 1, 2)); const r1 = hash(l * 3 + 1), r2 = hash(l * 3 + 2), r3 = hash(l * 3 + 3), fine = r3 < 0.22, pitch = 0.036 + 0.022 * r1, wide = (fine ? 0.007 : 0.0125 + 0.006 * r2) * (skip > 1 ? 1.35 : 1), amp = (fine ? 0.012 : 0.0085) + 0.006 * r2, dir = r1 > 0.5 ? 1 : -1, S = Math.ceil((L / pitch) * turn), row = [];
    for (let i = 0; i <= S; i++) { const u = i / S, x = u * (K - 1), k = Math.min(Math.floor(x), K - 2), t = x - k, at4 = (e) => cr(t, e, g(l, Math.max(k - 1, 0), e), g(l, k, e), g(l, k + 1, e), g(l, Math.min(k + 2, K - 1), e)); row.push([at4(0), at4(1), at4(2), ...[0, 1, 2, 3].map((e) => a(l, k, e) * (1 - t) + a(l, k + 1, e) * t)]); }
    let fx = 0.3, fy = 0.9, fz = 0.1; const H = []; for (let i = 0; i <= S; i++) { const p = row[Math.max(i - 1, 0)], e = row[Math.min(i + 1, S)]; let x = e[0] - p[0], y = e[1] - p[1], z = e[2] - p[2], d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d; d = fx * x + fy * y + fz * z; fx -= x * d; fy -= y * d; fz -= z * d; d = Math.hypot(fx, fy, fz) || 1; fx /= d; fy /= d; fz /= d; const bx = y * fz - z * fy, by = z * fx - x * fz, bz = x * fy - y * fx, s = (i / S) * L, A = amp * Math.min(1, (s / 0.09) ** 1.4 + 0.1) * (1 - 0.35 * Math.max(i / S - 0.8, 0) * 5), f = dir * ((s / pitch) * 6.2832 * (0.9 + 0.35 * (s / L)) + r2 * 40), cc = Math.cos(f), ss = Math.sin(f), rx = fx * cc + bx * ss, ry = fy * cc + by * ss, rz = fz * cc + bz * ss; H.push([row[i][0] + rx * A, row[i][1] + ry * A, row[i][2] + rz * A, rx, ry, rz]); }
    for (let i = 0; i <= S; i++) {
      const h = H[i], p = H[Math.max(i - 1, 0)], e = H[Math.min(i + 1, S)]; let x = e[0] - p[0], y = e[1] - p[1], z = e[2] - p[2]; const d = Math.hypot(x, y, z) || 1; x /= d; y /= d; z /= d; let wx = y * h[5] - z * h[4], wy = z * h[3] - x * h[5], wz = x * h[4] - y * h[3]; const m = Math.hypot(wx, wy, wz) || 1, u = i / S, ww = (wide * (0.55 + 0.45 * Math.min(u * 8, 1)) * (1 - 0.45 * Math.max(u - 0.75, 0) * 4)) / 2 / m; wx *= ww; wy *= ww; wz *= ww; const R = row[i]; let nx = R[3] * 0.72 + h[3] * 0.42, ny = R[4] * 0.72 + h[4] * 0.42, nz = R[5] * 0.72 + h[5] * 0.42; const nl = Math.hypot(nx, ny, nz) || 1, below = Math.min(Math.max((1.53 - R[2]) / 0.14, 0), 1), sd = Math.min(Math.max((Math.abs(R[0]) - 0.03) / 0.05, 0), 1) * Math.min(Math.max((R[1] - 0.0) / 0.05, 0), 1), w1 = Math.round(255 * below * sd), w2 = Math.round(255 * below) - w1;
      for (const k of [-1, 1]) { P.push(...[h[0] + wx * k + 1, h[1] + wy * k + 1, h[2] + wz * k + 0.05].map((v) => Math.min(Math.max(Math.round((v / 2) * 65535), 0), 65535))); Nn.push((nx / nl) * 127, (ny / nl) * 127, (nz / nl) * 127, R[6] * 127); T.push(x * 127, y * 127, z * 127, 0); U.push((k + 1) * 32767, u * 65535, (l / n) * 65535, 0); B.push(at.head, at.hairB, R[0] < 0 ? at.hairL : at.hairR, 0); W.push(255 - w1 - w2, w2, w1, 0); }
      if (i < S) { const o = c + i * 2; I.push(o, o + 1, o + 3, o, o + 3, o + 2); }
    } c += (S + 1) * 2;
  }
  return { pos: new Uint16Array(P), nor: new Int8Array(Nn), tan: new Int8Array(T), uv: new Uint16Array(U), bi: new Uint8Array(B), bw: new Uint8Array(W), idx: new Uint32Array(I) };
}
const ints = (g, a) => { g.setAttribute('aB', Object.assign(new THREE.BufferAttribute(a, 4), { gpuType: THREE.IntType })); return g; };

export class Skin {
  /** m: arrays of one person; maps: { map, rel }; tone: colour of the eyes and, in w, brightness of short hair; hair: colour of the curls */
  constructor(e, m, maps, { tone, hair, turn, skip }, house) {
    this.e = e; this.B = new Float32Array(N * 12); const u = (this.u = { uB: { value: this.B }, uAt: { value: new THREE.Vector4() }, uIn: { value: 0 }, uBed: { value: 0 }, uHouse: { value: house }, uHome: HOME, uPic: { value: maps.map }, uRel: { value: maps.rel }, uTone: { value: new THREE.Vector4(...tone) }, uFur: { value: new THREE.Vector3(...(hair || [0.02, 0.015, 0.012])).multiplyScalar(0.7) }, uAir: { value: new THREE.Vector4(1, 0, 0, 0) } }), depth = (vs, fs) => plain(HEAD + vs, fs, { ...e.depthUniforms(), ...u }, { side: THREE.DoubleSide }), o = { side: THREE.DoubleSide };
    this.parts = [e.add(ints(geometry({ position: [m.pos, 3, true], aN: [m.nor, 4, true], aU: [m.uv, 2, true], aW: [m.bw, 4, true], aK: [m.kind, 2] }, m.idx), m.bi), material(VS, FS, u, o), { depth: depth(VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }'), maps: [true, true, false], order: 3, cull: false, live: true })];
    if (m.locks) { const h = curl(m.locks, m.air, turn, skip), a = { position: [h.pos, 3, true], aN: [h.nor, 4, true], aT: [h.tan, 4, true], aU: [h.uv, 4, true], aW: [h.bw, 4, true] }, U = { ...u, uTone: { value: new THREE.Vector4(...hair, 0) } }; this.parts.push(e.add(ints(geometry(a, h.idx), h.bi), material(HAIR_VS, HAIR_FS, U, o), { depth: depth(HAIR_VS, HEAD + HAIR_CUT + 'in vec4 vU; out vec4 o; void main(){ if (cut(vU,0.) < .5) discard; o = vec4(1.); }'), maps: [true, false, false], order: 4, cull: false, live: true })); this.tris = h.idx.length / 3; }
  }
  show(on) { for (const p of this.parts) this.e.show(p, on); }
}
