// The shore that moves and the place that blinks: both are thin sheets laid over the ground which read the distance to a line from a small picture.
import * as THREE from 'three';
import { material, geometry, once, tier } from '../gfx/common.js';
import { outline } from '../world/outline.js';
import { clamp, hex, smooth } from '../util.js';

const half = THREE.DataUtils.toHalfFloat, V4 = (...a) => ({ value: new THREE.Vector4(...a) }), lin = (c) => new THREE.Vector3(...hex(c).map((v) => v * v * (v * (v * 0.305306011 + 0.682171111) + 0.012522878)));
const picture = (D, n, m) => { const t = new THREE.DataTexture(D, n, m, THREE.RedFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return once(t); };
/** A sheet over a frame [x, y, width, height] with a point every step metres, z(x, y) high. Its corners carry where they are in the frame, 0 to 1 */
function sheet([x0, y0, w, h], step, z) { const n = Math.ceil(w / step) + 1, m = Math.ceil(h / step) + 1, P = new Float32Array(n * m * 3), T = new Float32Array(n * m * 2), I = new Uint32Array((n - 1) * (m - 1) * 6); let k = 0; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, u = i / (n - 1), v = j / (m - 1), x = x0 + u * w, y = y0 + v * h; P.set([x, y, z(x, y)], a * 3); T.set([u, v], a * 2); if (i < n - 1 && j < m - 1) { I.set([a, a + 1, a + n, a + 1, a + n + 1, a + n], k); k += 6; } } return geometry({ position: [P, 3], aT: [T, 2] }, I); }
const VS = `in vec3 position; in vec2 aT; out vec3 vP; out vec2 vT; uniform vec4 uKind; void main(){ float d = length(uCam-position); vec3 p = position+vec3(0.,0.,uKind.w+d*.0012); vP = p; vT = aT; gl_Position = uVP*vec4(p,1.); }`;

/** Where the water would end: blue on land it would cover, a pale bed where it has gone, a bright line along the shore. It glides from one shore to the next */
export class Shore {
  /** base: the outline of the lake on the map, frame: the ground the sheet covers, z: its height */
  constructor(e, base, frame, z) {
    this.e = e; this.f = frame; this.n = tier.lean ? 144 : 240; this.m = Math.round((this.n * frame[3]) / frame[2]); this.seen = new Map(); const b = this.map('base', base); this.u = { uA: { value: b }, uB: { value: b }, uBase: { value: b }, uKind: V4(0, 0, 0, 0.3) }; this.k = this.want = 0; this.mix = 1; this.id = 'base';
    this.mesh = e.add(sheet(frame, tier.lean ? 9 : 6, z), material(VS, SHORE_FS, this.u, { transparent: true, depthWrite: false }), { order: 12, cull: false }); e.show(this.mesh, false);
  }
  /** Distances to a shore in metres, above zero in the water. Kept, as one leafs through the same ones */
  map(id, ring) { let t = this.seen.get(id); if (t) return t; const { n, m, f } = this, D = new Uint16Array(n * m), far = outline(ring); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) D[k] = half(clamp(far(f[0] + ((i + 0.5) / n) * f[2], f[1] + ((j + 0.5) / m) * f[3]), -200, 200)); this.seen.set(id, (t = picture(D, n, m))); return t; }
  /** Shows a shore, or none. part: with a second one, how far between the two it lies; quick: at once */
  set(id, ring, { to, part = 0, quick } = {}) {
    if (id == null) { this.want = 0; this.e.dirty = true; return; } const key = to ? `${id}>${to[0]}` : id, b = this.map(id, ring); this.want = 1;
    if (to) { this.id = key; this.u.uA.value = b; this.u.uB.value = this.map(...to); this.mix = part; this.hold = true; } else if (key !== this.id || this.hold) { const from = this.hold || this.mix > 0.5 ? this.u.uB.value : this.u.uA.value; this.hold = false; this.id = key; this.u.uA.value = this.k > 0.02 ? from : this.u.uBase.value; this.u.uB.value = b; this.mix = quick ? 1 : 0; } this.e.dirty = true;
  }
  get live() { return this.k !== this.want || (!this.hold && this.mix < 1); }
  tick(dt, still) { this.k = still ? this.want : clamp(this.k + (this.want > this.k ? dt / 700 : -dt / 380), Math.min(this.k, this.want), Math.max(this.k, this.want)); if (!this.hold) this.mix = still ? 1 : Math.min(this.mix + dt / 620, 1); this.u.uKind.value.set(smooth(0, 1, this.k), this.hold ? this.mix : smooth(0, 1, this.mix), 0, 0.3); this.e.show(this.mesh, this.k > 0.002); }
}
const SHORE_FS = `in vec3 vP; in vec2 vT; out vec4 o; uniform sampler2D uA, uB, uBase; uniform vec4 uKind; void main(){
  float s = mix(texture(uA,vT).r, texture(uB,vT).r, uKind.y), b = texture(uBase,vT).r, px = max(fwidth(s),.05), pb = max(fwidth(b),.05), wet = smoothstep(-px,px,s), was = smoothstep(-pb,pb,b); vec4 n = noise(vP.xy*.021), q = noise(vP.xy*.0045+3.);
  vec2 e = min(vT,1.-vT); float rim = smoothstep(0.,.04,min(e.x,e.y));
  vec3 bed = shade(mix(vec3(.47,.43,.35), vec3(.74,.72,.67), clamp(smoothstep(.35,.7,q.r*.6+n.r*.4)+exp(s/14.)*.35,0.,1.)), normalize(vec3((n.rg-.5)*.16,1.)), vP, .92, 0., 1., sunShadow(vP,vec3(0.,0.,1.)));
  float wave = .5+.5*sin(s*.55+uTime*1.1+q.g*9.), fl = wet*(1.-was); vec3 sea = mix(vec3(.05,.27,.52), vec3(.16,.52,.86), .35+.4*wave*exp(-abs(s)/26.))*flat_()*1.25;
  float w = max(.9,px*1.1), line = 1.-smoothstep(w,w+px*1.4,abs(s)), glow = exp(-abs(s)/max(6.,px*4.)), old = (1.-smoothstep(pb*.5,pb*1.6,abs(b)))*.38*step(4.,abs(s));
  vec4 c = vec4(0.); c = mix(c, vec4(bed,1.), (1.-wet)*was*.93); c = mix(c, vec4(sea,1.), fl*.62); c.rgb = mix(c.rgb, vec3(1.)*flat_()*1.4, max(old,0.)); c.a = max(c.a, old); vec3 hi = vec3(.42,.80,1.)*flat_()*1.55; float a = max(line, glow*.42); c.rgb = mix(c.a > 0. ? c.rgb : hi, hi, a); c.a = max(c.a, a); o = vec4(fog(c.rgb,vP), c.a*uKind.x*rim); }`;

/** Distance to a place: a point with its size, an outline (below zero inside) or lines */
export function reachTo(g) {
  if (g.ring) { const f = outline(g.ring); return (x, y) => -f(x, y); } if (g.lines) { const S = g.lines.flatMap((l) => l.slice(1).map((b, i) => [...l[i], ...b])); return (x, y) => { let d = 1e9; for (const [ax, ay, bx, by] of S) { const ux = bx - ax, uy = by - ay, k = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)); d = Math.min(d, (x - ax - ux * k) ** 2 + (y - ay - uy * k) ** 2); } return Math.sqrt(d); }; }
  const P = g.pts || [g.at], r = (g.r || 24) * 0.5; return (x, y) => Math.min(...P.map((p) => Math.hypot(x - p[0], y - p[1]))) - r;
}
/** The ground round a place, at most 700 metres either way from its middle */
export function frameOf(g, edge = 150) { const P = g.ring || g.lines?.flat() || g.pts || [g.at], r = g.r || 0, lo = (i) => Math.max(Math.min(...P.map((p) => p[i])) - r - edge, g.at[i] - 700), hi = (i) => Math.min(Math.max(...P.map((p) => p[i])) + r + edge, g.at[i] + 700); return [lo(0), lo(1), hi(0) - lo(0), hi(1) - lo(1)]; }

/** A place that answers: waves run outward from it, first strong, then calm for as long as it stays chosen */
export class Pulse {
  constructor(e, z) { this.e = e; this.z = z; this.t = this.k = this.want = 0; this.u = { uD: { value: null }, uC: { value: new THREE.Vector3(1, 1, 1) }, uKind: V4(0, 0, 0, 0.6), uR: { value: 1 } }; this.mat = material(VS, PULSE_FS, this.u, { transparent: true, depthWrite: false }); }
  /** g: see reachTo; calm: a short answer to the pointer, without staying */
  set(id, g, color = '#ff9a52', brief = false) {
    if (id == null) { this.want = 0; this.e.dirty = true; return; } if (id !== this.id || !this.mesh) { this.drop(); const f = frameOf(g), span = Math.max(f[2], f[3]), N = tier.lean ? 112 : 176, n = Math.max(Math.round((N * f[2]) / span), 8), m = Math.max(Math.round((N * f[3]) / span), 8), far = reachTo(g), D = new Uint16Array(n * m); for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) D[k] = half(clamp(far(f[0] + ((i + 0.5) / n) * f[2], f[1] + ((j + 0.5) / m) * f[3]), -400, 400)); this.u.uD.value = picture(D, n, m); this.mesh = this.e.add(sheet(f, clamp(span / 90, 5, 16), this.z), this.mat, { order: 21, cull: false }); this.k = 0; this.id = id; }
    this.u.uC.value.copy(lin(color)); this.u.uR.value = g.lines ? 0.4 : g.ring ? 0.6 : 1; this.t = 0; this.want = 1; this.brief = brief; this.e.dirty = true;
  }
  drop() { if (!this.mesh) return; this.e.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.u.uD.value?.dispose(); this.mesh = null; }
  get on() { return !!this.mesh && (this.k > 0 || this.want > 0); }
  tick(dt, still) { if (!this.mesh) return; this.t += dt; if (this.brief && this.t > 1700) this.want = 0; this.k = still ? this.want : clamp(this.k + (this.want ? dt / 260 : -dt / 420)); this.u.uKind.value.set(this.k, still ? 1.35 : this.t / 1000, Math.exp(-Math.max(this.t - 1500, 0) / 1600), 0.6); if (!this.k && !this.want) { this.drop(); this.id = null; this.e.dirty = true; } }
}
const PULSE_FS = `in vec3 vP; in vec2 vT; out vec4 o; uniform sampler2D uD; uniform vec3 uC; uniform vec4 uKind; uniform float uR; void main(){
  float d = texture(uD,vT).r, px = max(fwidth(d),.05), t = uKind.y, hot = uKind.z, w = max(1.3,px*1.5), out_ = max(d,0.); vec2 e = min(vT,1.-vT); float rim = smoothstep(0.,.07,min(e.x,e.y));
  float line = 1.-smoothstep(w,w+px*1.4,abs(d)), body = d < 0. ? .16+.20*hot*(.5+.5*sin(t*6.5)) : 0., L = 62.*uR, q = fract(t*.62-out_/L), wave = d > 0. ? pow(q,7.)*smoothstep(1.,.96,q)*exp(-out_/((34.+48.*hot)*uR))*(.42+.58*hot)*(1.-smoothstep(2.,4.5,out_/L)) : 0., glow = exp(-abs(d)/max(5.,px*5.))*.4;
  float a = max(max(line*(.8+.2*hot),wave),max(body,glow)); o = vec4(fog(mix(uC,vec3(1.),line*.35)*flat_()*1.5,vP), a*uKind.x*rim); }`;
