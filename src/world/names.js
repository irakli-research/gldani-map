// Names that lie on the ground: every street carries its name along its own line, the lakes on the water. Georgian and English together.
// Their size follows the zoom, so few and large names stay from afar and every lane has its own close by. The letters are cut from distances to their edge,
// which keeps them sharp at any size; what stands in front of them hides them, except for a faint trace.
import * as THREE from 'three';
import { material, geometry, U, tier } from '../gfx/common.js';
import { clamp, smooth } from '../util.js';

/** Metres between the points of a line; names on show at once; letters they may have together; share of the first line's size that the second has */
const STEP = 3, SLOTS = 44, LETTERS = 2600, SECOND = 0.64, UP = 1.02, DOWN = 0.36, FONT = (px) => `600 ${px}px "Google Sans", "Noto Sans Georgian", sans-serif`;
/** By rank of the street, main street first, then the lakes: letter height on the screen, least and most on the ground in metres, metres per pixel up to which it is named */
export const RANKS = [[21, 2.9, 52, 3.6], [18.5, 2.5, 40, 2.4], [16, 2.1, 26, 1.35], [14, 1.6, 13, 0.7], [27, 12, 90, 4.6]];

/** The lines names run along: evenly spaced points, softened at the corners. lines: [[name, width, [x, y, dx, dy, …]]] in decimetres */
export function tracks(D, ground) {
  return D.lines.map(([name, width, q]) => {
    const P = []; for (let i = 0, x = 0, y = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; P.push([x / 10, y / 10]); } const at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = at.at(-1), n = Math.max(Math.ceil(L / STEP) + 1, 3), d = L / (n - 1); let xy = [];
    for (let i = 0, k = 0; i < n; i++) { const s = Math.min(i * d, L); while (k < P.length - 2 && at[k + 1] < s) k++; const t = (s - at[k]) / (at[k + 1] - at[k] || 1); xy.push([P[k][0] + (P[k + 1][0] - P[k][0]) * t, P[k][1] + (P[k + 1][1] - P[k][1]) * t]); }
    for (let r = 0; r < 6; r++) xy = xy.map((p, i) => (i && i < n - 1 ? [0, 1].map((c) => (xy[i - 1][c] + 2 * p[c] + xy[i + 1][c]) / 4) : p));
    const dir = xy.map((_, i) => { const a = xy[Math.max(i - 1, 0)], b = xy[Math.min(i + 1, n - 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), z = new Float32Array(n * 4); xy.forEach(([x, y], i) => { const nx = -Math.sin(dir[i]) * 4, ny = Math.cos(dir[i]) * 4, h = ground(x, y); z.set([x, y, h, (ground(x + nx, y + ny) - ground(x - nx, y - ny)) / 8], i * 4); });
    return { name, rank: D.names[name][2], width: width / 10, len: d * (n - 1), step: d, n, dir, p: z, spots: spots(d * (n - 1)) };
  });
}
/** Places for a name along a line of this length: one in the middle, and the closer one looks, between those that are there already, two more for each */
export function spots(len) { const L = [{ s: len / 2, gap: len }]; for (let k = 1, gap = len / 3; gap > 55 && k < 6; k++, gap /= 3) for (let i = 0; i < 3 ** k; i++) if (i % 3 !== 1) L.push({ s: (i + 0.5) * gap, gap }); return L; }
/** How far a line turns, in radians, over the stretch from a to b metres */
export function bend(T, a, b) { const i = clamp(Math.floor(a / T.step), 0, T.n - 1), j = clamp(Math.ceil(b / T.step), 0, T.n - 1); let lo = 0, hi = 0, s = 0; for (let k = i + 1; k <= j; k++) { let q = T.dir[k] - T.dir[k - 1]; q -= Math.round(q / (2 * Math.PI)) * 2 * Math.PI; s += q; lo = Math.min(lo, s); hi = Math.max(hi, s); } return hi - lo; }
/** Position, height and direction at s metres along a line */
export function along(T, s) { const q = clamp(s / T.step, 0, T.n - 1.001), i = Math.floor(q), f = q - i, P = T.p, m = (c) => P[i * 4 + c] * (1 - f) + P[i * 4 + 4 + c] * f; return [m(0), m(1), m(2), T.dir[Math.round(q)]]; }

/** Distances to the edge of a letter, inside above and outside below 0.5; r: how many pixels away it ends */
export function edges(a, w, h, r) {
  const n = w * h, run = (g) => { const f = new Float64Array(Math.max(w, h)), v = new Int32Array(f.length), z = new Float64Array(f.length + 1), line = (o, st, len) => { for (let i = 0; i < len; i++) f[i] = g[o + i * st]; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1, k = 0; q < len; q++) { let s; do { const p = v[k]; s = (f[q] - f[p] + q * q - p * p) / (q - p) / 2; } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } for (let q = 0, k = 0; q < len; q++) { while (z[k + 1] < q) k++; const p = v[k]; g[o + q * st] = f[p] + (q - p) * (q - p); } }; for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w); return g; };
  const out = new Float64Array(n), inn = new Float64Array(n); for (let i = 0; i < n; i++) { const v = a[i] / 255; if (v === 0) { out[i] = 1e20; } else if (v === 1) inn[i] = 1e20; else { const d = 0.5 - v; out[i] = d > 0 ? d * d : 0; inn[i] = d < 0 ? d * d : 0; } } run(out); run(inn); const o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = 255 * clamp(0.5 - (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / (2 * r)); return o;
}

/** One picture with every letter that the names need, and how wide each letter and pair of letters is */
class Letters {
  constructor(texts) {
    const px = (this.px = tier.fine ? 60 : 44), R = (this.R = Math.round(px * 0.15)), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), W = 1024, set = [...new Set(texts.join(''))].filter((q) => q !== ' '), h = Math.ceil((UP + DOWN) * px) + R * 2; g.font = FONT(px); this.g = g; this.w = new Map(); this.at = new Map(); let x = 0, y = 0; for (const q of set) { const w = Math.ceil(g.measureText(q).width) + R * 2 + 2; if (x + w > W) { x = 0; y += h; } this.at.set(q, { x, y, w }); x += w; }
    const H = Math.ceil((y + h) / 4) * 4, D = new Uint8Array(W * H); c.width = 160; c.height = h; for (const [q, o] of this.at) { g.clearRect(0, 0, c.width, h); g.font = FONT(px); g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.fillText(q, R + 1, R + UP * px); const I = g.getImageData(0, 0, o.w, h).data, a = new Uint8Array(o.w * h); for (let i = 0; i < a.length; i++) a[i] = I[i * 4 + 3]; const e = edges(a, o.w, h, R); for (let j = 0; j < h; j++) D.set(e.subarray(j * o.w, (j + 1) * o.w), (o.y + j) * W + o.x); o.uv = [o.x / W, (o.y + h) / H, o.w / W, -h / H]; }
    const t = (this.tex = new THREE.DataTexture(D, W, H, THREE.RedFormat)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true; this.box = [-(DOWN + R / px), h / px];
  }
  wide(t) { let w = this.w.get(t); if (w == null) { this.g.font = FONT(this.px); this.w.set(t, (w = this.g.measureText(t).width / this.px)); } return w; }
  /** The letters of a line about its middle: [where to find it, middle, half its width], all in letter heights */
  line(t) { const out = []; let x = 0, was = ''; for (const q of t) { if (was) x += this.wide(was + q) - this.wide(was) - this.wide(q); const o = this.at.get(q), w = this.wide(q); if (o) out.push([o.uv, x + w / 2, o.w / this.px / 2]); x += w; was = q; } for (const o of out) o[1] -= x / 2; return { out, w: x }; }
}

/** A name lies on a soft dark bed (iA.z 4), made of short pieces so that it follows the bends of the street */
const VS = /* glsl */ `in vec2 position; in vec4 iA, iB; out vec2 vT; out float vA; out vec3 vP; flat out vec2 vK; out float vH; uniform vec4 uS[${SLOTS}], uL[${SLOTS}]; uniform vec2 uBox; uniform float uLift; uniform sampler2D uWay;
vec4 way(vec4 S, float s){ float q = clamp(s, 0., S.y-1.001), i = floor(q); int k = int(S.x+i); return mix(texelFetch(uWay,ivec2(k&1023,k>>10),0), texelFetch(uWay,ivec2((k+1)&1023,(k+1)>>10),0), q-i); }
void main(){ int n = int(iA.w); vec4 S = uS[n], L = uL[n]; float two = mod(iA.z,2.), turn = sign(S.w), st = abs(S.w), z = L.x*mix(1.,${SECOND.toFixed(2)},two), s = S.z+turn*iA.x*z*(1.+L.z)/st, y = (uBox.x+position.y*uBox.y)*z+L.x*mix(mix(-.25,.10,L.w), -.70, two), low = mix(-.86,-1.28,L.w), top = mix(.86,1.18,L.w);
  bool bed = iA.z > 3.5; if (bed) { z = L.x; s = S.z+turn*iA.x*z*(1.+L.z)/st; y = mix(low,top,position.y)*z; }
  vec4 p = way(S,s), a = way(S,s-.6), b = way(S,s+.6); vec2 t = normalize(b.xy-a.xy)*turn; float x = (position.x-.5)*2.*iA.y*z*(bed ? 1.+L.z : 1.); vec3 q = vec3(p.xy+t*x+vec2(-t.y,t.x)*y, p.z+p.w*y*turn+(b.z-a.z)/(1.2*st)*x*turn); float d = length(uCam-q); q.z += .22+d*uLift;
  vA = L.y*mix(1.,L.w*.86,two); vK = bed ? vec2(0.,iB.z) : vec2(step(1.5,iA.z), 0.); vT = bed ? vec2(iA.x+(position.x-.5)*2.*iA.y, (position.y-.5)*(top-low)) : iB.xy+position*iB.zw; vH = (top-low)*.5; vP = q; gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : uVP*vec4(q,1.); }`;
const FS = /* glsl */ `in vec2 vT; in float vA; in vec3 vP; flat in vec2 vK; in float vH; out vec4 o; uniform sampler2D uInk; uniform float uK, uHeatK; void main(){ if (vK.y > 0.) { vec2 q = abs(vT)-vec2(vK.y,vH)+.62; float r = length(max(q,0.))+min(max(q.x,q.y),0.), b = 1.-smoothstep(.0,.62,r); o = vec4(vec3(.010,.013,.016)*flat_(), b*b*(3.-2.*b)*mix(.62,.50,uNight)*(1.-.62*uHeatK)*vA*uK); return; }
  float d = texture(uInk,vT).r, w = clamp(fwidth(d)*.8,.02,.42), f = smoothstep(.5-w,.5+w,d), h = smoothstep(.04,.46,d)*mix(.42,.30,uNight), a = f+h*(1.-f); if (a*vA < .01) discard; vec3 c = mix(vec3(.012,.018,.022), mix(vec3(1.), vec3(.72,.90,1.), vK.x), f/max(a,1e-3))*flat_()*mix(1.35,1.05,uNight); o = vec4(fog(c,vP), a*vA*uK); }`;

export class Names {
  /** D: public/data/names.json. A lake is named along its long axis */
  constructor(w, D) {
    this.w = w; const { e, d } = w; this.names = D.names.map(([ka, en]) => ({ ka: ka.replace(/ ქ\.$/, ' ქუჩა'), en: en || ka, id: ka })); this.lines = tracks(D, (x, y) => w.gz(x, y));
    d.lakes.forEach((l, i) => { const R = l.ring, n = R.length, cx = R.reduce((a, p) => a + p[0], 0) / n, cy = R.reduce((a, p) => a + p[1], 0) / n; let xx = 0, xy = 0, yy = 0; for (const [x, y] of R) { xx += (x - cx) ** 2; xy += (x - cx) * (y - cy); yy += (y - cy) ** 2; } const a = Math.atan2(2 * xy, xx - yy) / 2, c = Math.cos(a), s = Math.sin(a), h = Math.max(...R.map((p) => Math.abs((p[0] - cx) * c + (p[1] - cy) * s))) * 0.82, z = l.level - d.datum, D1 = { names: [[0, 0, 4]], lines: [[0, 0, [cx - c * h, cy - s * h, 2 * c * h, 2 * s * h].map((v) => v * 10)]] }; this.names.push({ ka: l.ka, en: ['Big Lake', 'Small Lake'][i] || l.en, id: l.ka }); this.lines.push({ ...tracks(D1, () => z)[0], name: this.names.length - 1, spots: spots(1e-3 + 2 * h).slice(0, 1) }); });
    let n = 0; for (const T of this.lines) { T.o = n; n += T.n; } const H = Math.ceil(n / 1024), P = new Float32Array(1024 * H * 4); for (const T of this.lines) P.set(T.p, T.o * 4); const way = new THREE.DataTexture(P, 1024, H, THREE.RGBAFormat, THREE.FloatType); way.minFilter = way.magFilter = THREE.NearestFilter; way.generateMipmaps = false; way.needsUpdate = true;
    this.ink = new Letters(this.names.flatMap((q) => [q.ka, q.en])); this.text = new Map(); const v4s = () => Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 1, 0, 1)); this.u = { uS: { value: v4s() }, uL: { value: v4s() }, uWay: { value: way }, uInk: { value: this.ink.tex }, uBox: { value: new THREE.Vector2(...this.ink.box) }, uLift: { value: 0.0011 }, uHeatK: w.ground.gu.uHeatK }; for (const q of this.u.uL.value) q.set(1, 0, 0, 0);
    const g = (this.g = geometry({ position: [new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2], iA: [new Float32Array(LETTERS * 4), 4, false, true], iB: [new Float32Array(LETTERS * 4), 4, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, 1)); this.A = g.getAttribute('iA'); this.B = g.getAttribute('iB'); this.A.usage = this.B.usage = THREE.DynamicDrawUsage; g.instanceCount = 0; const o = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    this.trace = { value: 0.3 }; this.m = [e.add(g, material(VS, FS, { ...this.u, uK: { value: 1 } }, o), { order: 19, cull: false }), e.add(g, material(VS, FS, { ...this.u, uK: this.trace }, { ...o, depthFunc: THREE.GreaterDepth }), { order: 24, cull: false })];
    this.on = true; this.lang = 'ka'; this.pick = null; this.show = []; this.free = Array.from({ length: SLOTS }, (_, i) => i); this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /** Both lines of a name, set once for each language that leads */
  set(i) { const k = `${this.lang}${i}`; let s = this.text.get(k); if (s) return s; const q = this.names[i], [a, b] = this.lang === 'en' ? [q.en, q.ka] : [q.ka, q.en], A = this.ink.line(a), B = a === b ? { out: [], w: 0 } : this.ink.line(b); this.text.set(k, (s = { A, B, w: Math.max(A.w, B.w * SECOND) })); return s; }
  /** What a name measures from where the eye is: letter height in metres, height and flatness on the screen */
  measure(T, x, y, z, mpp, px) { const e = this.w.eye, d = Math.max(Math.hypot(e[0] - x, e[1] - y, e[2] - z), 1), here = px * d, [base, lo, hi] = RANKS[T.rank], grow = 1 + 0.45 * smooth(0.5, 0.1, mpp), size = clamp(base * grow * mpp * clamp(here / mpp, 0.3, 4) ** 0.5, lo, hi), tall = size / here; return { size, tall, flat: tall * clamp((e[2] - z) / d) ** 0.7, d }; }
  /** Chooses which names are on show: main streets first, none over another, the same name not twice side by side; what is there already stays if it can */
  choose(mpp, px) {
    const { w } = this, { e } = w, c = e.cam.matrixWorld.elements, rx = c[0], ry = c[1], far = this.w.view.dist * 3 + 500, L = [], was = new Map(this.show.filter((q) => q.want).map((q) => [q.key, q])), track = this.track(mpp);
    for (const [li, T] of this.lines.entries()) { const on = this.pick === this.names[T.name].id; if (!on && mpp > RANKS[T.rank][3] * 1.08) continue; const text = this.set(T.name);
      for (const [si, q] of T.spots.entries()) {
        const [x, y, z, a] = along(T, q.s), dx = x - w.eye[0], dy = y - w.eye[1]; if (Math.abs(dx) + Math.abs(dy) > far * 1.4) continue; const p = e.project(x, y, z); if (!p || p[0] < -60 || p[0] > e.W + 60 || p[1] < -30 || p[1] > e.H + 40) continue; const m = this.measure(T, x, y, z, mpp, px), W = text.w * m.size * (1 + track), old = was.get(`${li}.${si}.1`) || was.get(`${li}.${si}.-1`); if (W > Math.min(q.gap * 0.9, T.len * 0.97) * (old ? 1.06 : 1) || m.flat < (old ? 3.4 : 4.4)) continue;
        const s = clamp(q.s, W / 2, T.len - W / 2); if (bend(T, s - W / 2, s + W / 2) > (T.rank < 3 ? 0.95 : 1.25)) continue; const f = Math.cos(a) * rx + Math.sin(a) * ry, turn = old && f * old.turn > -0.2 ? old.turn : f < 0 ? -1 : 1; L.push({ key: `${li}.${si}.${turn}`, T, s: q.s, turn, W, size: m.size, x: p[0], y: p[1], text, on, name: T.name, pri: T.rank * 700 + si * 4 + Math.hypot(p[0] - e.W / 2, p[1] - e.H * 0.55) * 0.5 - (old ? 420 : 0) - (on ? 9e4 : 0) });
      } }
    L.sort((a, b) => a.pri - b.pri); const out = [], dots = []; let letters = 0; for (const q of L) { if (out.length > SLOTS - 14) break; if (out.some((o) => o.name === q.name && Math.hypot(o.x - q.x, o.y - q.y) < 430)) continue; const n = q.text.A.out.length + q.text.B.out.length; if (letters + n > LETTERS * 0.6) continue; const mid = clamp(q.s, q.W / 2, q.T.len - q.W / 2), k = Math.max(Math.ceil(q.W / (q.size * 2.2)), 2), D = []; for (let i = 0; i <= k; i++) { const p = along(q.T, mid + (i / k - 0.5) * q.W); D.push([p[0], p[1], q.size * 1.15]); } if (D.some((a) => dots.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2] + b[2]))) continue; dots.push(...D); out.push(q); letters += n; }
    let fresh = false; const keep = new Set(out.map((q) => q.key)); for (const q of this.show) q.want = keep.has(q.key) && q.lang === this.lang; for (const q of out) if (!this.show.some((o) => o.key === q.key && o.want)) { const slot = this.free.pop(); if (slot == null) break; this.show.push({ ...q, slot, a: 0, want: true, lang: this.lang }); fresh = true; } return fresh;
  }
  track(mpp) { return 0.02 + 0.1 * smooth(0.5, 2, mpp); }
  write() { const A = this.A.array, B = this.B.array; let n = 0; for (const q of this.show) { const wet = q.T.rank === 4 ? 2 : 0, h = q.text.w / 2 + 0.85, k = Math.ceil(h / 1.6); if (!wet) for (let i = 0; i < k; i++, n++) { A.set([((i + 0.5) / k * 2 - 1) * h, h / k, 4, q.slot], n * 4); B.set([0, 0, h, 0], n * 4); } for (const [k, line] of [q.text.A, q.text.B].entries()) for (const [uv, x, h] of line.out) { if (n >= LETTERS) break; A.set([x, h, k + wet, q.slot], n * 4); B.set(uv, n * 4); n++; } } this.g.instanceCount = n; for (const a of [this.A, this.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  update(w, t) {
    const { e, view: v } = w, dt = clamp(t - this.t, 0, 100); this.t = t; const px = (2 * Math.tan((e.cam.fov * Math.PI) / 360)) / e.H, mpp = px * (v.eye ? 14 : v.dist), sig = `${v.x.toFixed(1)}|${v.y.toFixed(1)}|${v.dist.toFixed(1)}|${v.az.toFixed(1)}|${(v.el ?? 0).toFixed(1)}|${w.eye[0].toFixed(1)}|${w.eye[1].toFixed(1)}|${this.lang}|${this.pick}|${this.on}|${e.W}|${e.H}`; let fresh = false;
    if (sig !== this.sig && (t - (this.ct ?? -1e9) > 110 || this.still)) { this.sig = sig; this.ct = t; if (this.on) fresh = this.choose(mpp, px); else for (const q of this.show) q.want = false; } this.live = sig !== this.sig;
    const k = this.still || this.calm ? 1 : dt / 260, gone = []; for (const q of this.show) { q.a = clamp(q.a + (q.want ? k : -k * 1.5)); if (!q.want && q.a <= 0) { gone.push(q); continue; } if (q.a < 1 || !q.want) this.live = true; }
    if (gone.length) { for (const q of gone) { this.free.push(q.slot); this.u.uL.value[q.slot].y = 0; } this.show = this.show.filter((q) => !gone.includes(q)); fresh = true; } if (fresh) this.write(); const track = this.track(mpp);
    for (const q of this.show) { const T = q.T, [x, y, z] = along(T, q.s), m = this.measure(T, x, y, z, mpp, px), W = q.text.w * m.size * (1 + track), two = smooth(12.5, 15.5, m.tall) * smooth(1.5, 0.9, mpp / (T.rank === 4 ? 2 : 1)), a = q.a * q.a * (3 - 2 * q.a); this.u.uS.value[q.slot].set(T.o, T.n, clamp(q.s, Math.min(W, T.len) / 2, T.len - Math.min(W, T.len) / 2) / T.step, q.turn * T.step); this.u.uL.value[q.slot].set(m.size, a * smooth(3.2, 6.4, m.flat) * (q.on ? 1 : smooth(RANKS[T.rank][3] * 1.1, RANKS[T.rank][3] * 0.86, mpp)), track, two); }
    this.trace.value = 0.26 + 0.42 * smooth(0.5, 2, mpp); const on = this.show.length > 0; for (const m of this.m) m.visible = on;
  }
}
void U;
