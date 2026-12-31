// How passers-by are drawn: many people from one body, each with colours of their own, bent by the graphics card. Three levels of detail.
import * as THREE from 'three';
import { HEAD, material, plain, geometry, ints } from '../gfx/common.js';
import { N, WIDE, Frame, bake } from './motion.js';

export const CAP = [24, 110, 420];
/** room: for those who stand in a lit room behind glass (src/inside): their bag is left out, and the first two colours of the bag say what apron they wear (alpha below 1) */
const VS = (bones, both, room) => /* glsl */ `in vec3 position; in vec4 aN, aW; in uvec4 aB; in vec2 aU; in vec2 aK; in vec4 iA, iB, iC, iD, iE, iF, iG; uniform highp sampler2D uPose; uniform vec3 uGrip[2]; out vec3 vP, vN; out vec2 vU; out float vA; flat out int vK; flat out vec4 vC; ${room ? 'out vec3 vQ; flat out vec4 vF;' : ''}
vec4 cell(int k, int r){ return texelFetch(uPose, ivec2((k%12)*${N * 3}+r, k/12), 0); }
mat4x3 at(float f){ int k = int(f); mat4x3 M = mat4x3(0.); float s = 0.; for (int i = 0; i < ${bones}; i++) { int b = int(aB[i])*3; float w = aW[i]; if (w == 0.) continue; vec4 x = cell(k,b), y = cell(k,b+1), z = cell(k,b+2); M += w*mat4x3(vec3(x.x,y.x,z.x),vec3(x.y,y.y,z.y),vec3(x.z,y.z,z.z),vec3(x.w,y.w,z.w)); s += w; } return M*(1./max(s,1e-3)); }
void main(){ int k = int(aK.x+.5), h = int(aK.y+.5); vec3 q = position*2.-vec3(1.,1.,.05); mat4x3 M = at(iB.x); ${both ? 'if (iB.z > .001) M = M*(1.-iB.z)+at(iB.y)*iB.z;' : ''}
  float big = k == 0 || k == 3 || k == 4 || k == 5 ? 0. : (iC.a-.5)*.05*smoothstep(1.55,1.35,q.z)*smoothstep(.1,.5,q.z); vec3 p; if (h > 0) { vec3 g = uGrip[h-1]; p = M*vec4(g,1.)+(q-g); vN = aN.xyz; } else { p = M*vec4(q+aN.xyz*big,1.); vN = mat3(M)*aN.xyz; } p *= iB.w;
  float c = cos(iA.w), s = sin(iA.w); vP = iA.xyz+vec3(p.x*c-p.y*s, p.x*s+p.y*c, p.z); vN = vec3(vN.x*c-vN.y*s, vN.x*s+vN.y*c, vN.z); vA = aN.w; vU = aU; vK = k; vC = k == 1 ? iC : k == 2 ? iD : k == 5 ? iE : k == 6 || k == 9 ? iF : k == 8 ? vec4(iG.rgb*.75,1.) : k == 7 ? iG : vec4(iD.a); gl_Position = uVP*vec4(vP,1.); ${room ? 'vQ = vec3(q.x,aN.y,q.z); vF = iG; if (k == 7 || k == 8) gl_Position = vec4(2.,2.,2.,1.);' : ''} }`;
const FS = (room) => /* glsl */ `in vec3 vP, vN; in vec2 vU; in float vA; flat in int vK; flat in vec4 vC; out vec4 o; uniform sampler2D uPic; ${room ? `in vec3 vQ; flat in vec4 vF; ${room}` : ''}
void main(){ vec4 t = texture(uPic,vU); if (vK == 5) { float w = fwidth(t.a); if (t.a < .45-min(w*.4,.2)) discard; } vec3 v = normalize(vP-uCam), n = normalize(vN+1e-5), alb, c; float ao = vA; if (!gl_FrontFacing) { n = -n; ao *= vK == 5 ? .8 : .45; }
  bool dye = vK == 1 || vK == 2 || vK > 5 && vK != 9; if (dye) { alb = srgb(vC.rgb)*pow(t.r*2.,1.7); vec3 dx = dFdx(vP), dy = dFdy(vP); vec2 ux = dFdx(vU), uy = dFdy(vU); float det = ux.x*uy.y-ux.y*uy.x; if (abs(det) > 1e-14) { vec3 T = normalize((dx*uy.y-dy*ux.y)*sign(det)), B = normalize((dy*ux.x-dx*uy.x)*sign(det)); vec2 k = t.gb*2.-1.; n = normalize(n+T*k.x+B*k.y); } }
  else if (vK == 5) alb = srgb(vC.rgb)*mix(.35,2.2,t.r*t.r*1.6); else alb = srgb(t.rgb)*(vK == 0 ? mix(vec3(.74,.64,.58), vec3(1.06), vC.x) : vec3(1.));
  ${room ? `if (vF.a < .9 && (vK == 1 || vK == 2) && vQ.y > -.15 && abs(vQ.x) < mix(.13,.24,smoothstep(1.25,.95,vQ.z)) && vQ.z > (vK == 1 ? .5 : .74) && vQ.z < 1.28) alb = srgb(vF.rgb)*(.75+.5*t.r);` : ''}
  float sun = sunShadow(vP+n*.012,n); ${room ? 'vec3 L; if (indoor(vP,n,ao,L)) { c = alb*(L+uSunCol*sun*max(dot(n,uSunDir),0.)); if (vK == 0) c += alb*L*vec3(.10,.02,.0); soft_ = .6; o = vec4(fog(c,vP),soft_); return; }' : ''} if (vK == 0) { c = shade(alb,n,vP,.55,0.,ao,sun); float nl = dot(n,uSunDir); c += alb*uSunCol*sun*vec3(.34,.10,.05)*max(.30-abs(nl),0.); }
  else if (vK == 4) { c = shade(alb,n,vP,.5,0.,.55,sun*.8); vec3 h = normalize(uSunDir-v); c += uSunCol*sun*pow(max(dot(n,h),0.),900.)*1.5; }
  else if (vK == 5) { c = shade(alb,n,vP,.8,0.,ao*.7+.3,sun); vec3 h = normalize(uSunDir-v); c += uSunCol*sun*pow(max(dot(n,h),0.),24.)*.035; }
  else { c = shade(alb,n,vP,vK == 3 ? .55 : .85,0.,ao*mix(.7,1.,min(t.r*2.,1.)),sun); float f = pow(1.-max(-dot(v,n),0.),4.); if (vK != 3) c += alb*irradiance(vec3(-v.xy,.4))*f*.35*ao; }
  o = vec4(fog(c,vP),soft_); }`;
const INST = { iA: [4, Float32Array], iB: [4, Float32Array], iC: [4, Uint8Array], iD: [4, Uint8Array], iE: [4, Uint8Array], iF: [4, Uint8Array], iG: [4, Uint8Array] }, LOOK = ['iC', 'iD', 'iE', 'iF', 'iG'];

export class Body {
  /** m: arrays of one body (pipeline/crowd.py), pic: its picture, moves: { name: [recording, options] }, room: { light: GLSL with indoor(), u: its uniforms, order: when it is drawn } for people behind glass, who throw no shadows */
  constructor(e, m, pic, motion, moves, room = null) {
    this.e = e; this.frame = new Frame(m.joint, m.tail); const { map, list, F } = bake(motion, this.frame, moves); this.moves = list; this.map = map; this.F = F; this.grip = Array.from(m.grip.subarray(3, 6)); this.palms = [Array.from(m.grip.subarray(0, 3)), this.grip]; const grip = (i) => new THREE.Vector3(...m.grip.subarray(i * 3, i * 3 + 3)), u = (this.u = { uPose: { value: map }, uPic: { value: pic }, uGrip: { value: [grip(0), grip(1)] }, ...room?.u });
    this.lod = [0, 1, 2].map((l) => { const at = {}, A = {}; for (const k in INST) { const [n, T] = INST[k]; at[k] = [(A[k] = new T(CAP[l] * n)), n, T === Uint8Array, true]; } const g = geometry({ position: [m.pos, 3, true], aN: [m.nor, 4, true], aU: [m.uv, 2, true], aW: [m.bw, 4, true], aK: [m.kind, 2], ...at }, m['idx' + l], null, 1); g.setAttribute('aB', ints(m.bi)); for (const k in INST) g.attributes[k].usage = THREE.DynamicDrawUsage; g.instanceCount = 0;
      const vs = VS([4, 3, 1][l], l < 2, !!room), o = { side: THREE.DoubleSide }; return { A, g, n: 0, mesh: e.add(g, material(vs, FS(room?.light), u, o), { depth: room ? undefined : plain(HEAD + vs, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...u }, o), maps: [true, l < 2, false], order: room?.order ?? 3, cull: false, live: true, street: true }) }; });
  }
  dispose() { const { scene, sh } = this.e; for (const { mesh: m } of this.lod) { const s = m.userData.shadow; scene.remove(m); if (s) { sh.scene.remove(s); s.material.dispose(); } m.material.dispose(); m.geometry.dispose(); } this.map.dispose(); this.u.uPic.value.dispose(); }
  clear() { for (const l of this.lod) l.n = 0; }
  /** look: 20 bytes of colours; a, b: two moments and how far between them */
  put(l, x, y, z, turn, a, b, mix, size, look) { const L = this.lod[l]; if (L.n >= CAP[l]) return false; const i = L.n++, k = i * 4, { iA, iB } = L.A; iA[k] = x; iA[k + 1] = y; iA[k + 2] = z; iA[k + 3] = turn; iB[k] = a; iB[k + 1] = b; iB[k + 2] = mix; iB[k + 3] = size; for (let j = 0; j < 5; j++) L.A[LOOK[j]].set(look.subarray(j * 4, j * 4 + 4), k); return true; }
  send() { for (const L of this.lod) { L.g.instanceCount = L.n; if (L.n) for (const k in INST) { const a = L.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, L.n * 4); a.needsUpdate = true; } this.e.show(L.mesh, L.n > 0); } }
}
