// The strips of tin and roofing felt along the upper edge of the old blocks, near the eye: each one nailed on for itself, a little higher, lower, farther out or bent than the next, so that the edge against the
// sky is not one ruled line. Farther away than REACH that is less than a pixel and only their colours are left, which the wall paints itself from the same words (wornGL.js), so nothing changes on the way.
// All strips in reach are one draw call; they cast no shadow of their own.
import * as THREE from 'three';
import { geometry, material, reach } from '../gfx/common.js';
import { GROW } from './facadeGL.js';
import { HANG, RIM } from './wornGL.js';

export const REACH = reach(90, 230);
/** From the lip in front of the wall over the top to the inside of the parapet: metres outwards, metres up, and how much of the bending is felt there */
const PROFILE = [[0.052, -HANG - 0.01, 1], [0.034, 0.012, 0.35], [-0.16, 0.03, 0.15], [-0.345, 0.014, 0.3], [-0.37, -0.13, 1]], ALONG = [0, 0.5, 1];

/** One strip: position = (share of the length, metres outwards, metres up), aBend, and the normal of each of its four faces in (outwards, up) */
export function strip() {
  const p = [], b = [], ix = []; for (let j = 0; j + 1 < PROFILE.length; j++) { const [o0, z0, k0] = PROFILE[j], [o1, z1, k1] = PROFILE[j + 1], l = Math.hypot(o1 - o0, z1 - z0), n = [(z1 - z0) / l, (o0 - o1) / l], i = p.length / 3; for (const s of ALONG) { p.push(s, o0, z0, s, o1, z1); b.push(k0, ...n, k1, ...n); } for (let q = 0; q + 1 < ALONG.length; q++) { const a = i + q * 2; ix.push(a, a + 2, a + 3, a, a + 3, a + 1); } }
  return { p: new Float32Array(p), b: new Float32Array(b), ix: new Uint16Array(ix) };
}

const VS = GROW + /* glsl */ `in vec3 position, aBend; in vec4 iA, iB, iC; uniform sampler2D uInfo, uPaint; out vec3 vP, vN; out vec2 vS; flat out vec4 vCol; flat out float vDim; uniform float uDim;
vec4 inf(int id, int k){ int i = id*4+k; return texelFetch(uInfo, ivec2(i&255, i>>8), 0); } ${RIM}
void main(){ // iA: start and direction of the edge, iB: length, place on the wall, length of the wall, its building, iC: how the edge turns at either end (9: another strip follows), a number of its own
  int id = int(iB.w+.5); vec4 R = rim(iB.y+iB.x*.5,iB.z,rimKey(id,iB.z),inf(id,3).x,srgb(inf(id,1).rgb)), h = fract(iC.z*vec4(7.31,31.7,73.9,151.3)); float s = sink(id), t = position.x, felt = step(R.a,.7); gl_Position = vec4(2.,2.,2.,1.); if (s > 1e5 || R.a < .1) return; // bare concrete: here the edge has no cover
  float lift = h.x*.07+(h.y > .86 ? .09*(t > .5 ? t : 0.) : 0.)+(h.z-.5)*.05*t+.02, o = position.y+(h.w-.5)*.03*(position.y > 0. ? 1. : .3), z = position.z+lift*mix(1.,.7,felt); vec2 wave = vec2(sin(t*5.3+h.x*6.28),sin(t*6.1+h.z*6.28)); o += aBend.x*(wave.x*.022+(h.y-.5)*.02); z += aBend.x*wave.y*.026; if (felt > .5) { o = o > 0. ? o*.45+.008 : o; z -= .012; }
  float x = t*iB.x; x += t < .25 ? (iC.x > 8. ? -.03*h.y : -o*iC.x) : t > .75 ? (iC.y > 8. ? .03*h.w : o*iC.y) : 0.;
  vec2 d = vec2(cos(iA.w),sin(iA.w)), m = vec2(d.y,-d.x); vP = vec3(iA.xy+d*x+m*o, iA.z+z-s); vN = normalize(vec3(m*aBend.y,aBend.z)+vec3(d*(h.z-.5)*.10+m*(h.x-.5)*.08,0.)); vS = vec2(iB.y+x,position.y);
  vec4 pt = texelFetch(uPaint, ivec2(id&255,id>>8), 0); vCol = vec4(mix(R.rgb, srgb(pt.rgb)*(.4+.6*dot(R.rgb,vec3(1.))), pt.a), R.a); vDim = uDim*(1.-pt.a); gl_Position = uVP*vec4(vP,1.); }`;
const FS = /* glsl */ `in vec3 vP, vN; in vec2 vS; flat in vec4 vCol; flat in float vDim; out vec4 o;
void main(){ vec3 n = normalize(vN), v = vP-uCam; if (dot(v,n) > 0.) n = -n; vec4 g = noise(vec2(vS.x*.33,vS.y*.9+vP.z*.05)); bool tin = vCol.a > .7; vec3 alb = vCol.rgb*(.8+.4*g.g); float rough = tin ? .55 : .9;
  alb = snowy(alb*(1.-.22*uWet),n.z,vP.xy,rough); vec3 c = shade(alb,n,vP,rough,tin ? .25 : 0.,1.,sunShadow(vP,n)); if (vDim > 0.) c = mix(c, vec3(dot(c,vec3(.3,.6,.1)))*.6, vDim); o = vec4(fog(c,vP),soft_); }`;

export class Rims {
  /** rows: [x, y, z, direction, length, place on the wall, length of the wall, turn at the start, turn at the end, number, building] */
  constructor(e, rows, u, size = 110) {
    this.e = e; this.sets = []; this.at = [1e9, 0, 0]; this.slack = 0; const by = new Map(), s = strip(); this.tris = s.ix.length / 3; for (const r of rows) { const k = `${Math.floor(r[0] / size)},${Math.floor(r[1] / size)}`; by.has(k) ? by.get(k).push(r) : by.set(k, [r]); }
    for (const q of by.values()) { const n = q.length, a = [new Float32Array(n * 4), new Float32Array(n * 4), new Float32Array(n * 4)], m = [0, 1, 2].map((k) => q.reduce((t, r) => t + r[k], 0) / n); q.forEach((r, i) => { a[0].set(r.slice(0, 4), i * 4); a[1].set([r[4], r[5], r[6], r[10]], i * 4); a[2].set([r[7], r[8], r[9], 0], i * 4); }); this.sets.push({ x: m[0], y: m[1], z: m[2], R: q.reduce((t, r) => Math.max(t, Math.hypot(r[0] - m[0], r[1] - m[1], r[2] - m[2])), 0) + 3, a, n, on: false }); }
    if (!rows.length) return; this.pool = [0, 1, 2].map(() => new Float32Array(rows.length * 4)); const g = (this.g = geometry({ position: [s.p, 3], aBend: [s.b, 3], iA: [this.pool[0], 4, false, true], iB: [this.pool[1], 4, false, true], iC: [this.pool[2], 4, false, true] }, s.ix, null, rows.length)); this.iv = [g.attributes.iA, g.attributes.iB, g.attributes.iC]; for (const v of this.iv) v.setUsage(THREE.DynamicDrawUsage); g.instanceCount = 0;
    this.m = e.add(g, material(VS, FS, u, { side: THREE.DoubleSide }), { order: 2, cull: false }); e.show(this.m, false);
  }
  /** Looks again only when the eye has come as far as the nearest border of a square */
  update(eye, k = 1) {
    if (!this.m || (k === this.k && Math.hypot(eye[0] - this.at[0], eye[1] - this.at[1], eye[2] - this.at[2]) < this.slack)) return; this.k = k; this.at = [eye[0], eye[1], eye[2]]; let slack = Infinity, stale = false;
    for (const s of this.sets) { const D = Math.hypot(eye[0] - s.x, eye[1] - s.y, eye[2] - s.z) - s.R - REACH * k; slack = Math.min(slack, Math.abs(D)); if (D < 0 !== s.on) { s.on = D < 0; stale = true; } } this.slack = slack - 1e-6; if (!stale) return;
    let n = 0; for (const s of this.sets) if (s.on) { for (let j = 0; j < 3; j++) this.pool[j].set(s.a[j], n * 4); n += s.n; } this.g.instanceCount = n; if (n) for (const v of this.iv) { v.clearUpdateRanges(); v.addUpdateRange(0, n * 4); v.needsUpdate = true; } this.e.show(this.m, n > 0);
  }
}
