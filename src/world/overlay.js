// Things laid over the real scene: route lines and borders on the ground, the ring under a chosen spot, falling rain and snow.
import * as THREE from 'three';
import { material, geometry, U } from '../gfx/common.js';
import { hash, hex, clamp } from '../util.js';

const lin = (c) => hex(c).map((v) => v * v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878));

/** Lines that lie on the terrain and keep a readable width at any distance. lines: [[[x,y],…],…] */
export class Ribbon {
  constructor(e, ground) { this.e = e; this.g = ground; this.u = { uC: { value: new THREE.Vector3(1, 1, 1) }, uW: { value: new THREE.Vector2(2, 3) }, uFlow: { value: 0 }, uOff: { value: 0 }, uA: { value: 1 } }; this.mat = material(RIB_VS, RIB_FS, this.u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.m = null; }
  /** width: metres on the ground; px: least width on screen; flow: 0 plain, 1 chevrons running along, 2 dashes, 3 a fine line in a soft band, for borders;
   *  side: metres to the right of the line, at least its own width, so both directions of a route lie next to each other */
  set(lines, { color = '#0f6b4f', width = 3, px = 3, flow = 0, alpha = 0.9, step = 9, side = 0 } = {}) {
    if (this.m) { this.e.scene.remove(this.m); this.m.geometry.dispose(); this.m = null; } this.e.dirty = true; if (!lines?.length) return; const P = [], N = [], S = [], ix = []; for (const l of lines) {
      const q = []; for (let i = 0; i < l.length - 1; i++) { const [a, b] = [l[i], l[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = 0; k < n; k++) q.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); } q.push(l.at(-1)); let s = 0; const o = P.length / 3;
      q.forEach((p, i) => { const a = q[Math.max(i - 1, 0)], b = q[Math.min(i + 1, q.length - 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (i) s += Math.hypot(p[0] - q[i - 1][0], p[1] - q[i - 1][1]); const z = this.g(p[0], p[1]) + 0.3; for (const k of [-1, 1]) { P.push(p[0], p[1], z); N.push(nx, ny); S.push(s, k); } if (i) { const c = o + i * 2; ix.push(c - 2, c - 1, c, c - 1, c + 1, c); } });
    }
    this.u.uC.value.set(...lin(color)); this.u.uW.value.set(width / 2, px / 2); this.u.uFlow.value = flow; this.u.uOff.value = side; this.u.uA.value = alpha; this.m = this.e.add(geometry({ position: [new Float32Array(P), 3], aN: [new Float32Array(N), 2], aS: [new Float32Array(S), 2] }, new Uint32Array(ix)), this.mat, { order: 20, cull: false }); this.moving = flow === 1;
  }
}
const RIB_VS = `in vec3 position; in vec2 aN, aS; out vec3 vP; out vec2 vS; out float vW; uniform vec2 uW; uniform float uOff; void main(){ float d = length(uCam-position), w = max(uW.x, uW.y*uPx*d); vec3 p = position+vec3(aN*(aS.y*w-(uOff > 0. ? max(uOff,w*1.15) : 0.)), d*.0011); vP = p; vS = aS; vW = w; gl_Position = uVP*vec4(p,1.); }`;
const RIB_FS = `in vec3 vP; in vec2 vS; in float vW; out vec4 o; uniform vec3 uC; uniform float uFlow, uA; void main(){ float e = abs(vS.y), aa = fwidth(vS.y)*1.2, a = 1.-smoothstep(1.-aa,1.,e); vec3 c = uC*flat_()*(uFlow > .5 && uFlow < 1.5 ? 1.3 : 1.); if (uFlow > .5 && uFlow < 1.5) { float L = vW*7., q = fract((vS.x+abs(vS.y)*vW*.9)/L-uTime*.28), ch = smoothstep(.0,.06,q)*(1.-smoothstep(.16,.22,q))*(1.-smoothstep(.55,.72,e)); float far = smoothstep(uPx*length(uCam-vP)*1.2, uPx*length(uCam-vP)*2.6, vW*.5); c = mix(c, vec3(1.)*flat_()*1.55, max(ch*.85*far, smoothstep(.62,.72,e)*(1.-far)*.9)); } else if (uFlow > 2.5) { a = 1.-smoothstep(.13,.13+aa,e); a = max(a*.95, .34*(1.-e)*(1.-e))*mix(.16,1.,smoothstep(120.,900.,length(uCam-vP))); } else if (uFlow > 1.5) { float q = abs(fract(vS.x/(vW*9.))-.5); a *= smoothstep(.17,.19,q); } o = vec4(fog(c,vP), a*uA); }`;

/** A ring on the ground around a chosen spot */
export class Ring {
  constructor(e, ground) { this.e = e; this.g = ground; this.u = { uAt: { value: new THREE.Vector4(0, 0, 0, 1) }, uC: { value: new THREE.Vector3(1, 0.5, 0.1) } }; this.m = e.add(geometry({ position: [new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3] }, new Uint16Array([0, 1, 2, 0, 2, 3])), material(`in vec3 position; out vec2 vQ; out vec3 vP; flat out float vT; uniform vec4 uAt; void main(){ vQ = position.xy; float d = length(uCam-uAt.xyz), R = max(uAt.w,uPx*d*26.); vT = min(.05, max(.45,uPx*d*2.2)/R); vP = uAt.xyz+vec3(position.xy*R, .25+d*.0012); gl_Position = uVP*vec4(vP,1.); }`, `in vec2 vQ; in vec3 vP; flat in float vT; out vec4 o; uniform vec3 uC; void main(){ float r = length(vQ), f = fwidth(r)*1.3, p = fract(uTime*.45), a = smoothstep(f,0.,abs(r-.52)-vT)+.10*step(.049,vT)*(1.-smoothstep(.5,.52,r)), b = (1.-p)*smoothstep(f*1.5,0.,abs(r-.52-p*.46)-vT*.3); o = vec4(uC*flat_()*1.15, clamp(a+b*.7,0.,1.)); }`, this.u, { transparent: true, depthWrite: false }), { order: 21, cull: false }); this.set(null); }
  set(p, color = '#ffb22e', r = 6) { this.e.show(this.m, !!p); this.on = !!p; if (p) { this.u.uAt.value.set(p[0], p[1], p[2] ?? this.g(p[0], p[1]), r); this.u.uC.value.set(...lin(color)); } this.e.dirty = true; }
}

/** Borders as thin walls of light that rise from the ground and fade upwards, white by night and orange by day, when white would be lost on the streets. rings: [[x,y],…] for each area; one of them can stand out */
export class Walls {
  constructor(e, ground, rings, step = 11) {
    const P = [], A = [], I = []; rings.forEach((r, id) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step)); for (let k = 0; k < n; k++) { const o = P.length / 3; for (const t of [k / n, (k + 1) / n]) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = ground(x, y); for (const up of [0, 1]) { P.push(x, y, z); A.push(up, id, s + L * t); } } I.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); } s += L; } });
    this.e = e; this.u = { uOne: { value: new THREE.Vector4(-1, 0, 0, 0) }, uK: { value: 0 }, uTone: { value: new THREE.Vector3(...lin('#ff9a52')) } }; this.k = this.one = 0; this.id = -1; this.want = 0;
    this.m = e.add(geometry({ position: [new Float32Array(P), 3], aW: [new Float32Array(A), 3] }, new Uint32Array(I)), material(WALL_VS, WALL_FS, this.u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), { order: 20, cull: false }); e.show(this.m, false);
  }
  /** all: how clearly every border shows, 0 to 1; id: the area that stands out, or -1 */
  set(all, id) { this.want = all; if (id !== this.id) { if (id >= 0) { this.id = id; this.one = 0; } else this.off = true; if (id >= 0) this.off = false; } this.e.dirty = true; }
  get live() { return Math.abs(this.k - this.want) > 0.004 || (this.off ? this.one > 0 : this.id >= 0 && this.one < 1); }
  tick(dt, still) { this.k = still || !this.live ? this.want : this.k + (this.want - this.k) * (1 - Math.exp(-dt / 220)); this.one = this.off ? (still ? 0 : Math.max(this.one - dt / 420, 0)) : this.id >= 0 ? (still ? 1 : Math.min(this.one + dt / 1500, 1)) : 0; if (this.off && !this.one) this.id = -1; const q = 1 - (1 - this.one) ** 3; this.u.uK.value = this.k; this.u.uOne.value.set(this.id, q, this.one, 0); this.e.show(this.m, this.k > 0.01 || this.one > 0.01); }
}
const WALL_VS = `in vec3 position, aW; out vec3 vP; out vec2 vS; flat out float vI; uniform vec4 uOne; uniform float uK; void main(){ vI = 1.-step(.5,abs(aW.y-uOne.x)); float d = length(uCam-position), H = mix(clamp(d*.022,12.,44.), clamp(d*.045,16.,64.)*uOne.y, vI); vec3 p = position+vec3(0.,0.,.3+d*.0011+aW.x*H); vP = p; vS = vec2(aW.x*H, H); gl_Position = uVP*vec4(p,1.); }`;
const WALL_FS = `in vec3 vP; in vec2 vS; flat in float vI; out vec4 o; uniform vec4 uOne; uniform float uK; uniform vec3 uTone; void main(){ float h = vS.x, H = max(vS.y,.01), t = h/H, px = max(fwidth(h),1e-3), foot = 1.-smoothstep(px*1.1,px*2.6,h), second = (1.-smoothstep(px*.7,px*1.9,abs(h-px*6.5)))*.45, veil = pow(1.-t,2.2);
  float scan = vI*(1.-smoothstep(0.,.16,abs(t-uOne.z*1.35+.1)))*step(uOne.z,.999)*.5, one = 1.-smoothstep(px*1.8,px*3.4,h), a = mix(uK*(foot*.95+second+veil*.27), uOne.y*(one+veil*.46+scan*(1.-t)), vI); vec3 c = mix(vec3(1.), uTone, mix(.9*(1.-uNight), mix(1.,.72,uNight), vI))*flat_()*1.35; o = vec4(fog(c,vP), clamp(a,0.,.96)); }`;

/** See-through volumes for what is planned or being built. list: [{ring, z, h, color}] */
export class Ghosts {
  constructor(e) { this.e = e; this.m = []; this.mat = material(`in vec3 position; in vec4 aU; in vec3 aCol; out vec3 vP; out vec4 vU; flat out vec3 vC; void main(){ vP = position; vU = aU; vC = aCol; gl_Position = uVP*vec4(position,1.); }`, `in vec3 vP; in vec4 vU; flat in vec3 vC; out vec4 o; void main(){ float px = max(fwidth(vU.x),.001), py = max(fwidth(vU.y),.001), e, a; if (vU.w > .5) { e = 0.; a = .42; } else { float f = abs(fract(vU.y/3.+.5)-.5)*3.; e = max(1.-smoothstep(.10,.10+py*1.5,f)*1., 0.)*(1.-smoothstep(.5,1.6,py))*.55; e = max(e, 1.-smoothstep(.22,.22+px*1.5,min(vU.x,vU.z-vU.x))); a = .30; } vec3 c = vC*flat_()*1.3; o = vec4(fog(mix(c, vec3(1.)*flat_()*1.5, e*.45),vP), clamp(a+e*.6,0.,.95)); }`, {}, { transparent: true, depthWrite: false, side: THREE.DoubleSide }); }
  set(list) {
    for (const m of this.m) { this.e.scene.remove(m); m.geometry.dispose(); } this.m = []; this.e.dirty = true; for (const q of list || []) { const P = [], U4 = [], C = [], I = [], c = lin(q.color), R = q.ring, n = R.length; const v = (x, y, z, u, w, L, t) => { P.push(x, y, z); U4.push(u, w, L, t); C.push(...c); return P.length / 3 - 1; };
      for (let i = 0; i < n; i++) { const a = R[i], b = R[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = v(a[0], a[1], q.z, 0, 0, L, 0); v(b[0], b[1], q.z, L, 0, L, 0); v(b[0], b[1], q.z + q.h, L, q.h, L, 0); v(a[0], a[1], q.z + q.h, 0, q.h, L, 0); I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
      const k = P.length / 3; for (const p of R) v(p[0], p[1], q.z + q.h, 0, 0, 0, 1); for (const t of THREE.ShapeUtils.triangulateShape(R.map((p) => new THREE.Vector2(p[0], p[1])), [])) I.push(...t.map((i) => k + i)); this.m.push(this.e.add(geometry({ position: [new Float32Array(P), 3], aU: [new Float32Array(U4), 4], aCol: [new Float32Array(C), 3] }, new Uint16Array(I)), this.mat, { order: 22, cull: false })); }
  }
}

/** Rain streaks and snowflakes in a box that travels with the camera */
export class Fall {
  constructor(e, n) {
    this.e = e; const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = hash(i * 7 + 3); this.n = n; this.u = { uK: { value: new THREE.Vector4(0, 0, 0, 0) }, uDrift: { value: new THREE.Vector2() }, uBox: { value: 40 } }; this.g = geometry({ position: [new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3], iS: [s, 4, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, n);
    this.m = e.add(this.g, material(FALL_VS, FALL_FS, this.u, { transparent: true, depthWrite: false, side: THREE.DoubleSide }), { order: 30, cull: false }); e.show(this.m, false); this.off = [0, 0, 0]; this.last = 0;
  }
  set(wx) { const rain = clamp((wx?.rain || 0) / 6), snow = clamp((wx?.fall || 0) / 1.4), k = Math.max(rain ? 0.25 + 0.75 * rain ** 0.6 : 0, snow ? 0.3 + 0.7 * snow ** 0.6 : 0), s = wx?.wind || 0, a = wx?.windAng || 0; this.k = k; this.snow = snow > rain * 0.4 ? 1 : 0; this.vz = this.snow ? 1.25 : 9.5; this.u.uDrift.value.set(Math.cos(a) * s * (this.snow ? 0.7 : 0.45), Math.sin(a) * s * (this.snow ? 0.7 : 0.45)); this.u.uK.value.set(k, this.snow, this.vz, 0); this.g.instanceCount = Math.floor(this.n * k); this.e.show(this.m, k > 0); }
  update(w, t) { if (!this.k) return; const h = w.eye[2] - w.gz(w.eye[0], w.eye[1]); this.u.uBox.value = clamp(18 + h * 0.55 + w.view.dist * 0.12, 22, 420); }
}
const FALL_VS = `in vec3 position; in vec4 iS; out float vA; out vec2 vQ; uniform vec4 uK; uniform vec2 uDrift; uniform float uBox; void main(){ float B = uBox, sc = B/40.; vec3 vel = vec3(uDrift,-uK.z)*mix(1.,.55+.9*iS.w,uK.y)*mix(1.,sqrt(sc),.6); vec3 p = iS.xyz*B+vel*uTime; if (uK.y > .5) p.xy += vec2(sin(uTime*.9+iS.w*40.),cos(uTime*.7+iS.w*31.))*.35*sc; vec3 c = uCam; p = mod(p-c+B*.5, B)-B*.5+c; vec3 v = p-uCam; float d = length(v), th = uK.y > .5 ? max(.018*sc+.012,uPx*d*.9) : max(.0045*sc,uPx*d*.55); vec3 al = uK.y > .5 ? normalize(cross(v,vec3(.2,.1,1.)))*0.+vec3(0.,0.,1.) : normalize(vel), sd = normalize(cross(v,al)); float L = uK.y > .5 ? th*2. : .55*sc; vec3 q = p+sd*position.x*th+al*(position.y-.5)*L; vA = smoothstep(.6,2.5,d)*smoothstep(B*.5,B*.28,d)*(uK.y > .5 ? .9 : .30); vQ = vec2(position.x,position.y*2.-1.); gl_Position = uVP*vec4(q,1.); }`;
const FALL_FS = `in float vA; in vec2 vQ; out vec4 o; uniform vec4 uK; void main(){ float a = uK.y > .5 ? 1.-smoothstep(.35,1.,length(vQ)) : (1.-abs(vQ.x))*(1.-vQ.y*vQ.y*.8); vec3 c = irradiance(vec3(0.,0.,1.))*(uK.y > .5 ? .55 : .42)+uLampC*uNight*.05; o = vec4(c, a*vA); }`;
void U;
