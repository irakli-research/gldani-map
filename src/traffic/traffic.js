// Cars on the move: the flow of flow.js drawn with the car models, with turning wheels, brake lamps, indicators and headlights on the road.
// They are made up, to give the streets life. How many there are follows the hour. Buses and minibuses never come from here.
import * as THREE from 'three';
import { U, material, geometry, tier } from '../gfx/common.js';
import { BODY, BUS } from '../cars/form.js'; import { LORRY, drawCab, drawBox } from '../cars/lorry.js'; import { drawCar, drawVan } from '../cars/sheet.js'; import { Model } from '../cars/cars.js';
import { paint } from '../world/props.js';
import { network } from './net.js';
import { Flow, KINDS, busy } from './flow.js';
import { clamp, hash } from '../util.js';

const CAP = 640, COUNT = [260, 430, 620], SHEET = { drawCab, drawBox, drawVan }, hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), one = (L) => (h) => hex(L[Math.floor(h * L.length) % L.length]);
const PARTS = { taxi: BODY.taxi, ...BODY, van: BUS.van, ...LORRY }, EV = one(['#eef0f0', '#eef0f0', '#17181a', '#17181a', '#5b6065', '#5b6065', '#1f3f78', '#a3141c', '#c3c7ca']), CAB = one(['#e8e9e8', '#e8e9e8', '#e8e9e8', '#1f4d8c', '#a8231f', '#c9cdd0', '#2a5b46', '#d9822b']), TARP = one(['#23508f', '#8d1f22', '#d8d9d6', '#d8d9d6', '#4a4f55', '#2b6a4b', '#c98a22', '#1f2f4f']), STEEL = one(['#c9661f', '#1f5a86', '#7a7f83', '#a83a22', '#c2a02a']);
/** What a kind consists of: [model, colour by chance] */
const MADE = { sedan: [['sedan', paint]], hatch: [['hatch', paint]], suv: [['suv', paint]], ev: [['ev', EV]], evx: [['evx', EV]], pickup: [['pickup', paint]], taxi: [['taxi', () => [0.93, 0.93, 0.92]]], van: [['van', (h) => paint(h * 0.42)]], box: [['box', CAB], ['boxBody', TARP]], tip: [['tip', CAB], ['tipBody', STEEL]], rig: [['rig', CAB]] };

const GLOW_VS = /* glsl */ `in vec3 position; in vec4 iA; in vec2 iB; uniform sampler2D uAO; uniform vec4 uBoard; out vec2 vUv; flat out vec3 vK; out vec3 vP;
void main(){ float c = cos(iA.w), s = sin(iA.w), D = distance(iA.xyz,uCam), k = position.z; gl_Position = vec4(2.,2.,2.,1.); vK = vec3(k,0.,0.); vUv = position.xy; if (uNight < .2) return;
  if (k < .5) { if (D > 330. || uCam.z < iA.z-1.5) return; /* not in the mirror of a wet street, which lies above it */ vec2 p = vec2(mix(.4,25.,position.x), position.y*mix(1.3,5.2,position.x)); vec2 w = iA.xy+vec2(p.x*c-p.y*s, p.x*s+p.y*c); vP = vec3(w, texture(uAO,(w-uBoard.xy)/uBoard.zw).b+.05); vK.y = smoothstep(.25,.6,uNight)*(1.-smoothstep(220.,330.,D)); vK.z = iB.x; gl_Position = uVP*vec4(vP,1.); vec4 q = uVP*vec4(vP+normalize(uCam-vP)*.35,1.); gl_Position.z = q.z/q.w*gl_Position.w; return; }
  bool back = k > 2.5; float side = mod(k,2.) < .5 ? 1. : -1.; vec3 C = iA.xyz+vec3((back ? -iB.x : 0.)*vec2(c,s)+side*.68*vec2(-s,c), back ? iB.y : 0.); vec2 to = normalize(uCam.xy-C.xy); float f = dot(to,vec2(c,s))*(back ? -1. : 1.), face = smoothstep(.05,.75,f); if (face < .01) return; D = distance(C,uCam); float px = uPx*D, r = max(back ? .17 : .25, px*(back ? 1.3 : 1.6)); vec3 v = normalize(uCam-C), X = normalize(vec3(-v.y,v.x,0.)), Y = cross(v,X);
  vK.y = smoothstep(.25,.6,uNight)*face*(back ? .55 : 1.)*mix(.4,1.,smoothstep(60.,420.,D))*exp(-D*.00016); vP = C; gl_Position = uVP*vec4(C+(X*position.x+Y*position.y)*r+v*.25,1.); }`;
const GLOW_FS = /* glsl */ `in vec2 vUv; flat in vec3 vK; in vec3 vP; out vec4 o; void main(){ vec3 c; if (vK.x < .5) { float x = clamp(vUv.x,0.,1.), y = min(abs(vUv.y),1.), q = (x-.24)*4.2, a = smoothstep(0.,.10,x)*pow(1.-x,1.7)*(.35+1.2*exp(-q*q)), w = smoothstep(1.,.25,y)*(1.-.35*exp(-y*y*26.)*step(.05,x)); c = vec3(1.,.93,.80)*a*w*.021*(1.+uWet*.35+uSnow*2.2); /* clamped: at the edge of the sheet the coordinates of a pixel's middle run past it */ } else { float d = dot(vUv,vUv); if (d > 1.) discard; float g = exp(-d*7.)*1.5+pow(1.-d,3.)*.22; c = (vK.x > 2.5 ? vec3(1.,.05,.025)*.75 : vec3(1.,.93,.80)*1.7)*g; } o = vec4(c*vK.y*mix(1.,uGleam,.3),0.); }`;

/** Only the filled part of a list goes to the graphics card */
const NONE = [], send = (a, n) => { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; };

export class Traffic {
  constructor(e, d, ways, ground) {
    this.e = e; this.g = ground; this.m = {}; this.all = []; this.ahead = tier.lean ? null : [0, 1].flatMap((l) => [...new Set(Object.values(MADE).flat().map((q) => q[0])), 'tilt'].map((n) => [n, l])); /* the models still to be made while the view rests, the nearest last; a phone makes them when they are needed, to save memory */ this.list = []; this.pool = []; this.bike = { id: 'bicycle', x: 0.5, y: 0.5, a: 0.5, L: 2, soft: true }; this.p = { x: 0.5, y: 0.5, a: 0.5, steer: 0.5, tow: null, hook: null }; this.q = { x: 0.5, y: 0.5, a: 0.5 }; this.models = {}; this.on = true; this.hour = 12; this.near = 1e9; this.flow = new Flow(network(ways, d.meta, d.signals, d.cross)); this.full = COUNT[Math.min(e.level | 0, 2)]; this.close = [16, 30, 44][Math.min(e.level | 0, 2)]; this.fresh = true;
    const P = [], I = []; for (let i = 0; i <= 8; i++) for (const y of [-1, -0.4, 0.4, 1]) P.push(i / 8, y, 0); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; I.push(a, a + 4, a + 5, a, a + 5, a + 1); } for (const k of [1, 2, 3, 4]) { const n = P.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, y, k); I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    this.GA = new Float32Array(CAP * 4); this.GB = new Float32Array(CAP * 2); this.gg = geometry({ position: [new Float32Array(P), 3], iA: [this.GA, 4, false, true], iB: [this.GB, 2, false, true] }, new Uint16Array(I), null, CAP); for (const a of ['iA', 'iB']) this.gg.attributes[a].usage = THREE.DynamicDrawUsage; this.glow = e.add(this.gg, material(GLOW_VS, GLOW_FS, {}, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide }), { order: 25, cull: false, street: true }); e.show(this.glow, false);
  }
  /** After a jump in time the streets are filled anew for that hour */
  setTime(date) { const h = (date.getTime() / 36e5 + 4) % 24; if (Math.abs(h - this.hour) > 0.7 && Math.abs(h - this.hour) < 23.3) this.fresh = true; this.hour = h; }
  mesh(n, l) {
    const had = this.m[n]?.[l]; if (had) return had; const { e } = this, B = PARTS[n], M = (this.models[n] ??= new Model(e, B, SHEET[B.draw] || drawCar, n === 'van' ? { cover: 9, see: 0.5 } : B.draw ? { cover: 9, see: 0.25 } : {})), Q = [0, 1, 2, 3].map(() => new Float32Array(CAP * 4)), g = M.copies([e.level < 1 ? 2 : 3, 1, 0][l], null, ...Q); g.instanceCount = 0; const L = ['iA', 'iB', 'iE', 'iF']; for (const a of L) g.attributes[a].usage = THREE.DynamicDrawUsage;
    const m = { Q, g, L, n: 0, mesh: e.add(g, M.mat(0), { depth: M.dep(0), maps: [true, true, false], order: 2, cull: false, live: true, street: true }) }; (this.m[n] ??= [null, null, null])[l] = m; this.all.push(m); return m;
  }
  /** One part of one car into the lists. g0 to g3: how far the wheels have rolled, how far they are turned, the speed, the indicator */
  put(n, l, x, y, z, a, tilt, rgb, chance, brake, g0, g1, g2, g3) { const m = this.mesh(n, l); if (m.n >= CAP) return; const i = m.n++ * 4, Q = m.Q, A = Q[0], B = Q[1], E = Q[2], G = Q[3]; A[i] = x; A[i + 1] = y; A[i + 2] = z; A[i + 3] = a; B[i] = rgb[0]; B[i + 1] = rgb[1]; B[i + 2] = rgb[2]; B[i + 3] = chance; E[i] = tilt; E[i + 1] = 1; E[i + 2] = brake; E[i + 3] = 1; G[i] = g0; G[i + 1] = g1; G[i + 2] = g2; G[i + 3] = g3; }
  /** This runs in every frame for every car, so it makes nothing new: what it needs between its parts is kept */
  update(w, t) {
    const F = this.flow, on = this.on && !this.off, dt = Math.min((t - (this.t ?? t)) / 1000, 0.6); this.t = t; if (!on) { if (this.was) { for (const m of this.all) this.e.show(m.mesh, false); this.e.show(this.glow, false); this.was = false; } this.near = 1e9; return; } this.was = true;
    F.want = Math.round(this.full * busy(this.hour)); F.t = U.uTime.value - dt; if (this.fresh) { this.fresh = false; F.fill(F.want); for (let i = 0; i < 160; i++) F.step(0.125); F.t = U.uTime.value - dt; }
    const list = this.list, pool = this.pool; list.length = 0; for (const v of w.fleet?.drawn || NONE) { const o = (pool[list.length] ??= { id: 0, x: 0.5, y: 0.5, a: 0.5, L: 0.5, soft: false }); o.id = v.id; o.x = v.x; o.y = v.y; o.a = v.a; o.L = v.L; o.soft = false; list.push(o); } const b = w.bike?.ride; if (b) { const o = this.bike; o.x = b.x; o.y = b.y; o.a = Math.PI / 2 - b.yaw; list.push(o); } F.buses(list); for (let r = dt; r > 1e-4; r -= 0.1) F.step(Math.min(r, 0.1));
    for (const m of this.all) m.n = 0; const ex = w.eye[0], ey = w.eye[1], ez = w.eye[2], g = this.g, p = this.p, q = this.q, ease = Math.min(dt * 7, 1), GA = this.GA, GB = this.GB; let near = 1e9, n = 0;
    for (const c of F.cars) {
      F.pose(c, p); const K = c.K, px = p.x, py = p.y, pa = p.a, D = Math.hypot(px - ex, py - ey), H = ez - c.z, far = Math.hypot(D, H); if (far < near) near = far; c.x = px; c.y = py; c.a = pa; if (n < CAP) { F.spot(c, 0.15, q); const i = n * 4; GA[i] = q.x; GA[i + 1] = q.y; GA[i + 2] = g(q.x, q.y) + K.lamp[0]; GA[i + 3] = pa; GB[n * 2] = K.tow ? 0 : K.L - 0.3; GB[n++ * 2 + 1] = K.lamp[1] - K.lamp[0]; } if (far > 2600) continue;
      const ca = Math.cos(pa), sa = Math.sin(pa), h = K.w / 2, z1 = g(px + ca * h, py + sa * h), z2 = g(px - ca * h, py - sa * h), z = (z1 + z2) / 2 + 0.02, tilt = Math.atan2(z1 - z2, K.w) + clamp(c.acc * 0.0065, -0.028, 0.016), l = far < this.close ? 0 : far < 230 ? 1 : 2, was = c.turnBy === c.turnBy ? c.turnBy : p.steer; c.z = z; c.turnBy = was + (p.steer - was) * ease;
      const T = c.seg.conn ? c.seg.turn : c.turn, soon = c.link || (!c.seg.conn && c.next && c.seg.len - c.s < 38) || c.seg.conn, ind = soon && Math.abs(T) > 0.55 ? (T > 0 ? 2 : 3) : c.lat > 0.6 ? 2 : c.lat < -0.6 ? 3 : 1, brake = c.acc < -0.7 || c.v < 0.15 ? 1 : 0, g2 = clamp((c.v - 3) / 9), chance = hash(c.id * 1.7);
      const M = MADE[K.tow ? 'rig' : (c.look ??= c.kind === 'sedan' && hash(c.id * 3 + 1) < 0.17 ? 'taxi' : c.kind === 'suv' && hash(c.id * 3 + 1) < 0.14 ? 'pickup' : c.kind)], tone = (c.tone ??= [...M.map(([, col], j) => col(hash(c.id * 7.3 + j * 3.1))), TARP(hash(c.id * 5.1))]); // the colours of its parts, and last that of a trailer's cover
      for (let j = 0; j < M.length; j++) this.put(M[j][0], l, px, py, z, pa, tilt, tone[j], chance, brake, c.roll, c.turnBy, g2, ind);
      if (p.tow) { const o = p.tow, k = 5.5, a1 = g(o.x + Math.cos(o.a) * k, o.y + Math.sin(o.a) * k), a2 = g(o.x - Math.cos(o.a) * 2.2, o.y - Math.sin(o.a) * 2.2), s = Math.atan2(a1 - a2, 7.7); this.put('tilt', l, o.x, o.y, a2 + Math.sin(s) * 2.2 + 0.02, o.a, s, tone[M.length], chance, brake, c.roll, c.turnBy, g2, ind); }
    }
    this.near = near; for (const m of this.all) { m.g.instanceCount = m.n; if (m.n) for (const a of m.L) send(m.g.attributes[a], m.n); this.e.show(m.mesh, m.n > 0); } this.gg.instanceCount = n; send(this.gg.attributes.iA, n); send(this.gg.attributes.iB, n); this.e.show(this.glow, n > 0 && U.uNight.value > 0.2);
    // A model for a kind and a distance is made when the first such car comes that near: some milliseconds in the middle of a zoom. On a computer they are made one by one, every eighth picture, while the view rests
    if (this.ahead && this.e.quiet && !this.e.moving && (this.beat = (this.beat || 0) + 1) % 8 === 0) { const [k, l] = this.ahead.pop(); if (!this.m[k]?.[l]) this.e.show(this.mesh(k, l).mesh, false); if (!this.ahead.length) this.ahead = null; }
  }
}
export { KINDS };
