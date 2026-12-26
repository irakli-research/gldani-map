// What belongs to the cats: the climbing tree on the deck, bowls, a ball of wool, and what they leave in the garden and cover up.
import * as THREE from 'three';
import { HEAD, material, plain, geometry } from '../gfx/common.js';
import { Kit } from '../world/kit.js';
import { LIT } from '../people/skin.js';
import { FLOOR_AT as F, HOME } from '../world/own.js';
import { hash } from '../util.js';
import { TREEHOUSE as T, BOWLS } from './place.js';

/** Surfaces: plush, sisal cord, steel, glazed clay, food, water, wool, earth, wet */
const S = { plush: 0, sisal: 1, steel: 2, glaze: 3, food: 4, water: 5, wool: 6, earth: 7, wet: 8 }, KEEP = 8, LIFE = 170;
/** A round thing: profile [radius, height] from the bottom up, turned about an upright axis */
function turned(k, x, y, z, P, n, col, m, wob = 0) {
  const row = P.map(([r, h], j) => { const a = P[Math.max(j - 1, 0)], b = P[Math.min(j + 1, P.length - 1)], dr = b[0] - a[0], dh = b[1] - a[1], l = Math.hypot(dr, dh) || 1; return Array.from({ length: n + 1 }, (_, i) => { const q = (i / n) * 6.28319, c = Math.cos(q), s = Math.sin(q), w = 1 + wob * (hash((i % n) * 7 + j * 31) - 0.5); return k.vert([x + c * r * w, y + s * r * w, z + h * (1 + wob * (hash((i % n) * 3 + j) - 0.5))], [(c * dh) / l, (s * dh) / l, -dr / l], col, m, (i / n) * 6.28319 * Math.max(r, 0.02), h); }); });
  for (let j = 0; j + 1 < P.length; j++) for (let i = 0; i < n; i++) k.i.push(row[j][i], row[j][i + 1], row[j + 1][i + 1], row[j][i], row[j + 1][i + 1], row[j + 1][i]);
}
/** Tree, bowls and food, in house axes */
export function furniture() {
  const k = new Kit(), G = '#a9adb1', D = '#94999e', C = '#b79f7c', z = F, [bx, by, bh] = T.basket, [tx, ty, th] = T.top; const soft = (x0, y0, x1, y1, h, r = 0.02) => { k.box(x0, y0, z + 0.002, x1, y1, z + h - r, G, S.plush, 'd'); k.box(x0 + r, y0 + r, z + h - r, x1 - r, y1 - r, z + h, G, S.plush, 'd'); for (const [a, b, c, d, n] of [[[x0, y0], [x1, y0], [x1 - r, y0 + r], [x0 + r, y0 + r], [0, -0.7, 0.7]], [[x1, y0], [x1, y1], [x1 - r, y1 - r], [x1 - r, y0 + r], [0.7, 0, 0.7]], [[x1, y1], [x0, y1], [x0 + r, y1 - r], [x1 - r, y1 - r], [0, 0.7, 0.7]], [[x0, y1], [x0, y0], [x0 + r, y0 + r], [x0 + r, y1 - r], [-0.7, 0, 0.7]]]) k.quad([...a, z + h - r], [...b, z + h - r], [...c, z + h], [...d, z + h], G, S.plush, undefined, n); };
  soft(T.x - 0.27, T.y - 0.36, T.x + 0.27, T.y + 0.36, 0.05); const dish = (x, y, h, r) => turned(k, x, y, z + h, [[0.001, -0.022], [r - 0.05, -0.022], [r - 0.012, -0.008], [r + 0.012, 0.03], [r + 0.016, 0.062], [r + 0.006, 0.078], [r - 0.012, 0.07], [r - 0.024, 0.036], [r - 0.05, 0.008], [r - 0.09, 0.0], [0.001, 0.0]], 40, G, S.plush); dish(bx, by, bh, 0.215); dish(tx, ty, th, 0.2);
  for (const [x, y, h] of [[bx, by, bh - 0.02], [tx, ty, th - 0.02]]) { turned(k, x, y, z + 0.05, [[0.047, 0], [0.047, h - 0.09]], 20, C, S.sisal); turned(k, x, y, z + h - 0.05, [[0.052, 0], [0.056, 0.02], [0.05, 0.04]], 20, D, S.plush); } { const x = tx + 0.12, y = ty - 0.15, z0 = z + th - 0.02; k.tube([[x, y, z0], [x + 0.005, y - 0.004, z0 - 0.12], [x, y, z0 - 0.22]], 0.0016, 5, '#d8d2c4', S.sisal); turned(k, x, y, z0 - 0.27, [[0.001, 0], [0.018, 0.006], [0.026, 0.025], [0.018, 0.045], [0.001, 0.051]], 14, '#c9b48e', S.plush); }
  for (const [i, [x, y, kind]] of BOWLS.entries()) { const w = kind === 'water', col = w ? '#c9ccce' : i ? '#4d7a86' : '#b7653f', R = 0.078; turned(k, x, y, z, [[R + 0.006, 0.001], [R + 0.004, 0.006], [R - 0.006, 0.028], [R, 0.043], [R - 0.004, 0.0455], [R - 0.009, 0.042], [R - 0.016, 0.022], [R - 0.03, 0.012], [0.001, 0.011]], 32, col, w ? S.steel : S.glaze); if (w) k.quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * 0.047, y + b * 0.047, z + 0.032]), '#9fb0b4', S.water, undefined, [0, 0, 1]); else for (let j = 0; j < 90; j++) { const a = hash(j * 3 + i) * 6.283, r = 0.052 * Math.sqrt(hash(j * 7 + 1)), h = 0.014 + 0.013 * (1 - (r / 0.052) ** 2) * hash(j * 5 + 2) + 0.004; turned(k, x + Math.cos(a) * r, y + Math.sin(a) * r, z + h, [[0.001, 0], [0.0052, 0.002], [0.0052, 0.005], [0.001, 0.007]], 6, ['#8a5a35', '#7a4c2c', '#9a6a3f'][j % 3], S.food); } }
  return k;
}
const VS = /* glsl */ `in vec3 position; in vec4 aN, aCol; in vec2 aUv; out vec3 vP, vN, vL; out vec2 vU; flat out vec4 vC; uniform vec4 uHouse; void main(){ float c = cos(uHouse.w), s = sin(uHouse.w); vP = uHouse.xyz+vec3(position.x*c-position.y*s, position.x*s+position.y*c, position.z); vN = vec3(aN.x*c-aN.y*s, aN.x*s+aN.y*c, aN.z); vL = position; vU = aUv; vC = aCol; gl_Position = uVP*vec4(vP,1.); }`;
/** Single things: place and size; the ball turns about the axis it rolls on */
const ONE = /* glsl */ `in vec3 position; in vec4 aN, aCol, iA; in vec2 aUv; out vec3 vP, vN, vL; out vec2 vU; flat out vec4 vC; uniform vec4 uRoll; void main(){ vec3 p = position*iA.w, n = aN.xyz; if (uRoll.w > .5) { vec3 a = vec3(-sin(uRoll.x),cos(uRoll.x),0.); float c = cos(uRoll.y), s = sin(uRoll.y); p = p*c+cross(a,p)*s+a*dot(a,p)*(1.-c); n = n*c+cross(a,n)*s+a*dot(a,n)*(1.-c); } vP = iA.xyz+p; vN = n; vL = position; vU = aUv; vC = aCol; gl_Position = uVP*vec4(vP,1.); }`;
const FS = LIT + /* glsl */ `in vec3 vP, vN, vL; in vec2 vU; flat in vec4 vC; out vec4 o;
void main(){ int m = int(vC.a+.5); vec3 v = normalize(vP-uCam), n = normalize(vN+1e-5), alb = srgb(vC.rgb/255.), c; if (dot(n,v) > .2) n = -n; float d = length(uCam-vP), near = 1.-smoothstep(4.,14.,d), rough = .92, sun = sunShadow(vP+n*.006,n), ao = mix(.62,1.,smoothstep(0.,.12,vL.z-${F.toFixed(2)})); if (m > ${S.water}) ao = 1.;
  if (m == ${S.plush}) { float a = noise(vP.xy*3.+vP.z*2.).g, b = noise(vP.xy*21.+vP.z*17.).b, f = noise(vP.xy*47.+vP.z*31.).b; alb *= (.80+.34*a)*mix(1.,.70+.55*b*.6+.35*f,near); c = lit(alb,n,vP,.96,ao,sun); float r = pow(1.-max(-dot(v,n),0.),3.); c += alb*irradiance(vec3(-v.xy,.4))*r*.35*ao*(1.-uIn*.7); }
  else if (m == ${S.sisal}) { float t = vU.y*165.+vU.x*3.2, w = fwidth(t), g = mix(.5+.5*cos(t*6.283),.5,clamp(w*1.4,0.,1.)); alb *= (.60+.55*g)*(.82+.36*noise(vec2(vU.x*9.,vU.y*31.)).b); c = lit(alb,normalize(n+vec3(0.,0.,(g-.5)*.5*near)),vP,.95,ao*(.6+.4*g),sun); }
  else if (m == ${S.water}) { vec3 q = vec3(vL.xy,0.); vec2 e = fract(vL.xy)-.5; vec3 r = reflect(v,normalize(vec3(.012*sin(uTime*2.+vP.x*70.),.012*cos(uTime*1.7+vP.y*80.),1.))); c = alb*.35*irradiance(n)+skyAt(vec3(r.xy,abs(r.z)+.02),1.)*(.04+.7*pow(1.-max(-dot(v,n),0.),4.)); }
  else if (m == ${S.steel}) { vec3 r = reflect(v,n); c = lit(alb*.45,n,vP,.3,ao,sun)+skyAt(vec3(r.xy,abs(r.z)+.05),2.)*.35*alb*ao; }
  else if (m == ${S.wool}) { float a = atan(vL.y,vL.x), z = vL.z*30., k = noise(vL.xy*9.+vL.z*5.).g; vec3 w = normalize(vec3(sin(floor(k*5.)*2.1),cos(floor(k*5.)*1.3),.6)); float t = dot(vL,w)*520.+a, g = mix(.5+.5*cos(t),.5,clamp(fwidth(t)*.5,0.,1.)); alb *= .55+.7*g; c = lit(alb,n,vP,.95,.7+.3*g,sun); }
  else { rough = m == ${S.glaze} ? .28 : m == ${S.wet} ? .35 : m == ${S.food} ? .7 : .97; if (m == ${S.earth}) alb *= .7+.6*noise(vP.xy*19.).b; c = lit(alb,n,vP,rough,ao,sun); }
  o = vec4(fog(c,vP),soft_); }`;

export class Things {
  constructor(e, house, gz) {
    this.e = e; this.gz = gz; this.marks = []; const u = { uHouse: { value: house }, uHome: HOME, uIn: { value: 0 } }, k = furniture(), attr = (q) => ({ position: [new Float32Array(q.p), 3], aN: [new Int8Array(q.n), 4, true], aCol: [new Uint8Array(q.c), 4], aUv: [new Float32Array(q.u), 2] }), depth = (vs, w) => plain(HEAD + vs, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', { ...e.depthUniforms(), ...w });
    this.tree = e.add(geometry(attr(k), new Uint32Array(k.i)), material(VS, FS, u, { side: THREE.DoubleSide }), { depth: depth(VS, u), maps: [true, true, false], order: 3, cull: false });
    const one = (make, n, live, roll) => { const q = new Kit(); make(q); const at = new Float32Array(n * 4), w = { ...u, uRoll: { value: new THREE.Vector4(0, 0, 0, roll ? 1 : 0) } }, g = geometry({ ...attr(q), iA: [at, 4, false, true] }, new Uint32Array(q.i), null, n), m = e.add(g, material(ONE, FS, w, { side: THREE.DoubleSide }), { depth: depth(ONE, w), maps: [true, false, false], order: 3, cull: false, live }); return { m, at, g, u: w }; };
    this.ball = one((q) => { turned(q, 0, 0, 0, Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [Math.max(Math.sin(a) * 0.034, 0.0005), -Math.cos(a) * 0.034]; }), 28, '#b3332b', S.wool); }, 1, true, true);
    this.poo = one((q) => { const L = [[-0.024, 0.004, 0.009, 0.0092], [-0.008, -0.003, 0.0095, 0.0105], [0.01, 0.003, 0.0095, 0.0098], [0.026, -0.002, 0.008, 0.0066]]; for (const [x, y, z, r] of L) turned(q, x, y, z, [[0.001, -r], [r * 0.75, -r * 0.7], [r * 1.15, 0], [r * 0.8, r * 0.68], [0.001, r]], 12, '#4a3322', S.wet, 0.12); }, KEEP);
    this.wet = one((q) => turned(q, 0, 0, 0.004, [[0.062, 0], [0.045, 0.002], [0.001, 0.003]], 18, '#4c4132', S.wet, 0.35), KEEP); this.earth = one((q) => { turned(q, 0, 0, -0.004, [[0.115, 0], [0.09, 0.012], [0.055, 0.026], [0.02, 0.033], [0.001, 0.034]], 16, '#6f6048', S.earth, 0.3); for (let i = 0; i < 26; i++) { const a = hash(i * 5) * 6.28, r = 0.03 + 0.12 * hash(i * 3 + 1); turned(q, Math.cos(a) * r, Math.sin(a) * r, 0.004 + 0.02 * Math.max(1 - r / 0.11, 0), [[0.001, -0.003], [0.006, 0], [0.001, 0.006]], 5, '#7a6a51', S.earth, 0.5); } }, KEEP); this.lay(0);
  }
  /** Something left behind; earth covers what lies there */
  mark([x, y], kind) { this.marks.push({ x, y, z: this.gz(x, y), kind: kind === 'pee' ? 'wet' : kind, t: 0 }); if (this.marks.length > KEEP * 2) this.marks.shift(); }
  lay(dt) { for (const m of this.marks) m.t += dt; this.marks = this.marks.filter((m) => m.t < LIFE); for (const kind of ['poo', 'wet', 'earth']) { const o = this[kind], L = this.marks.filter((m) => m.kind === kind).slice(-KEEP); o.at.fill(0); L.forEach((m, i) => o.at.set([m.x, m.y, m.z, Math.min(m.t * 2.5, 1, (LIFE - m.t) / 6)], i * 4)); o.g.attributes.iA.needsUpdate = true; this.e.show(o.m, this.on && L.length > 0); } }
  show(on) { this.on = on; for (const m of [this.tree, this.ball.m]) this.e.show(m, on); if (!on) for (const k of ['poo', 'wet', 'earth']) this.e.show(this[k].m, false); }
  roll(b) { this.ball.at.set([b.x, b.y, this.gz(b.x, b.y) + 0.034, 1]); this.ball.g.attributes.iA.needsUpdate = true; this.ball.u.uRoll.value.set(b.w || 0, b.spin % 6.28319, 0, 1); }
}
