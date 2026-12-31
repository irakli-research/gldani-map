// Names that lie on the ground: every street carries its name along its own line, the lakes on the water, in the language of the map.
// They are small light capitals with air between them and no ground of their own, only a soft shade around each letter. Seen at a slant, letters on the ground
// look squeezed; so, as on a real road, they are drawn longer or taller by just as much, and look the same from everywhere. The zoom decides which streets
// are named. The letters are cut from distances to their edge, which keeps them sharp; what stands in front of them hides them, except for a faint trace.
import * as THREE from 'three';
import { material, geometry, U, tier } from '../gfx/common.js';
import { finish } from '../porches/ahead.js';
import { clamp, smooth } from '../util.js';

/** Metres between the points of a line; names on show at once; letters they may have together; how far a letter reaches up and down from its foot; how far its shade reaches; air between the letters, all in letter sizes */
const STEP = 3, SLOTS = 44, LETTERS = 2600, UP = 1.02, DOWN = 0.36, SHADE = 0.24, AIR = 0.13, FONT = (px, w = 550) => `${w} ${px}px "Google Sans", "Noto Sans Georgian", sans-serif`;
/** By rank of the street, main street first, then the lakes: letter size on the screen, least and most on the ground in metres, metres per pixel up to which it is named */
export const RANKS = [[14.5, 0.8, 64, 3.6], [13.5, 0.8, 46, 2.3], [12.5, 0.7, 30, 1.25], [11.5, 0.6, 16, 0.62], [13, 5, 110, 4.6]];
/** How a name is written on the map: the kind of street in short, all in capitals */
const SHORT = [[/ ქუჩა$/, ' ქ.'], [/ შესახვევი$/, ' შეს.'], [/ გასასვლელი$/, ' გას.'], [/ Street$/, ' St'], [/ Lane$/, ' Ln'], [/ Highway$/, ' Hwy']];
export const written = (name) => { const t = SHORT.reduce((q, [a, b]) => q.replace(a, b), name); return t.toUpperCase(); };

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

/** One picture with every letter that some texts need, and how wide each letter and pair of letters is. px: size of the letters in it, w: their weight. ink() draws them, one after the other */
export class Letters {
  constructor(texts, px = tier.fine ? 60 : 44, w = 550) {
    this.px = px; this.font = FONT(px, w); const R = (this.R = Math.round(px * SHADE)), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), W = 1024, set = [...new Set(texts.join(''))].filter((q) => q !== ' '), h = Math.ceil((UP + DOWN) * px) + R * 2; g.font = this.font; this.g = g; this.w = new Map(); this.at = new Map(); let x = 0, y = 0; for (const q of set) { const w = Math.ceil(g.measureText(q).width) + R * 2 + 2; if (x + w > W) { x = 0; y += h; } this.at.set(q, { x, y, w }); x += w; }
    const H = Math.ceil((y + h) / 4) * 4; this.box = [-(DOWN + R / px), h / px]; this.size = [W, H, h];
  }
  *ink() {
    const { px, R, g } = this, [W, H, h] = this.size, c = g.canvas, D = new Uint8Array(W * H); c.width = Math.max(160, ...[...this.at.values()].map((o) => o.w)); c.height = h; for (const [q, o] of this.at) { g.clearRect(0, 0, c.width, h); g.font = this.font; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.fillText(q, R + 1, R + UP * px); const I = g.getImageData(0, 0, o.w, h).data, a = new Uint8Array(o.w * h); for (let i = 0; i < a.length; i++) a[i] = I[i * 4 + 3]; const e = edges(a, o.w, h, R); for (let j = 0; j < h; j++) D.set(e.subarray(j * o.w, (j + 1) * o.w), (o.y + j) * W + o.x); o.uv = [o.x / W, (o.y + h) / H, o.w / W, -h / H]; yield; }
    const t = (this.tex = new THREE.DataTexture(D, W, H, THREE.RedFormat)); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.unpackAlignment = 1; t.needsUpdate = true; return this;
  }
  wide(t) { let w = this.w.get(t); if (w == null) { this.g.font = this.font; this.w.set(t, (w = this.g.measureText(t).width / this.px)); } return w; }
  /** The letters of a line about its middle: [where to find it, middle, half its width], all in letter heights */
  line(t) { const out = []; let x = 0, was = ''; for (const q of t) { if (was) x += this.wide(was + q) - this.wide(was) - this.wide(q); const o = this.at.get(q), w = this.wide(q); if (o) out.push([o.uv, x + w / 2, o.w / this.px / 2]); x += w; was = q; } for (const o of out) o[1] -= x / 2; return { out, w: x }; }
}

/** iA: middle and half width of a letter in letter sizes, on water or not, its name. uL: letter size, how clear, air between the letters, how much longer they are drawn */
const VS = /* glsl */ `in vec2 position; in vec4 iA, iB; out vec2 vT; out float vA; out vec3 vP; flat out float vWet; uniform vec4 uS[${SLOTS}], uL[${SLOTS}]; uniform vec2 uBox; uniform float uLift; uniform sampler2D uWay;
vec4 way(vec4 S, float s){ float q = clamp(s, 0., S.y-1.001), i = floor(q); int k = int(S.x+i); return mix(texelFetch(uWay,ivec2(k&1023,k>>10),0), texelFetch(uWay,ivec2((k+1)&1023,(k+1)>>10),0), q-i); }
void main(){ int n = int(iA.w); vec4 S = uS[n], L = uL[n]; float turn = sign(S.w), st = abs(S.w), s = S.z+turn*iA.x*L.x*L.w*(1.+L.z)/st, y = (uBox.x+position.y*uBox.y-.35)*L.x, x = (position.x-.5)*2.*iA.y*L.x*L.w;
  vec4 p = way(S,s), a = way(S,s-.6), b = way(S,s+.6); vec2 t = normalize(b.xy-a.xy)*turn; vec3 q = vec3(p.xy+t*x+vec2(-t.y,t.x)*y, p.z+p.w*y*turn+(b.z-a.z)/(1.2*st)*x*turn); float d = length(uCam-q); q.z += .22+d*uLift;
  vA = L.y; vWet = iA.z; vT = iB.xy+position*iB.zw; vP = q; gl_Position = vA < .004 ? vec4(2.,2.,2.,1.) : uVP*vec4(q,1.); }`;
const FS = /* glsl */ `in vec2 vT; in float vA; in vec3 vP; flat in float vWet; out vec4 o; uniform sampler2D uInk; uniform float uK; void main(){ float d = texture(uInk,vT).r, w = clamp(fwidth(d)*.62,.012,.4), f = smoothstep(.47-w,.47+w,d), h = smoothstep(.0,.5,d); h *= h*mix(.60,.68,uNight); float a = f+h*(1.-f); if (a*vA < .008) discard;
  vec3 c = mix(vec3(.010,.014,.018), mix(vec3(1.), vec3(.74,.91,1.), vWet), f/max(a,1e-3))*flat_()*mix(1.75,1.4,uNight); o = vec4(mix(c, fog(c,vP), .6), a*vA*uK); }`;

export class Names {
  /** D: public/data/names.json. A lake is named along its long axis */
  constructor(w, D) {
    this.w = w; const { e, d } = w; this.names = D.names.map(([ka, en]) => ({ ka, en: en || ka, id: ka })); this.lines = tracks(D, (x, y) => w.gz(x, y));
    d.lakes.forEach((l, i) => { const R = l.ring, n = R.length, cx = R.reduce((a, p) => a + p[0], 0) / n, cy = R.reduce((a, p) => a + p[1], 0) / n; let xx = 0, xy = 0, yy = 0; for (const [x, y] of R) { xx += (x - cx) ** 2; xy += (x - cx) * (y - cy); yy += (y - cy) ** 2; } const a = Math.atan2(2 * xy, xx - yy) / 2, c = Math.cos(a), s = Math.sin(a), h = Math.max(...R.map((p) => Math.abs((p[0] - cx) * c + (p[1] - cy) * s))) * 0.82, z = l.level - d.datum, D1 = { names: [[0, 0, 4]], lines: [[0, 0, [cx - c * h, cy - s * h, 2 * c * h, 2 * s * h].map((v) => v * 10)]] }; this.names.push({ ka: l.ka, en: ['Big Lake', 'Small Lake'][i] || l.en, id: l.ka }); this.lines.push({ ...tracks(D1, () => z)[0], name: this.names.length - 1, spots: spots(1e-3 + 2 * h).slice(0, 1) }); });
    let n = 0; for (const T of this.lines) { T.o = n; n += T.n; } const H = Math.ceil(n / 1024), P = new Float32Array(1024 * H * 4); for (const T of this.lines) P.set(T.p, T.o * 4); const way = new THREE.DataTexture(P, 1024, H, THREE.RGBAFormat, THREE.FloatType); way.minFilter = way.magFilter = THREE.NearestFilter; way.generateMipmaps = false; way.needsUpdate = true;
    this.ink = finish(new Letters(this.names.flatMap((q) => [written(q.ka), written(q.en)])).ink()); this.text = new Map(); this.sight = new Map(); const v4s = () => Array.from({ length: SLOTS }, () => new THREE.Vector4(0, 1, 0, 1)); this.u = { uS: { value: v4s() }, uL: { value: v4s() }, uWay: { value: way }, uInk: { value: this.ink.tex }, uBox: { value: new THREE.Vector2(...this.ink.box) }, uLift: { value: 0.0011 } }; for (const q of this.u.uL.value) q.set(1, 0, 0, 0);
    const g = (this.g = geometry({ position: [new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2], iA: [new Float32Array(LETTERS * 4), 4, false, true], iB: [new Float32Array(LETTERS * 4), 4, false, true] }, new Uint16Array([0, 1, 2, 0, 2, 3]), null, 1)); this.A = g.getAttribute('iA'); this.B = g.getAttribute('iB'); this.A.usage = this.B.usage = THREE.DynamicDrawUsage; g.instanceCount = 0; const o = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
    this.trace = { value: 0.3 }; this.m = [e.add(g, material(VS, FS, { ...this.u, uK: { value: 1 } }, o), { order: 19, cull: false }), e.add(g, material(VS, FS, { ...this.u, uK: this.trace }, { ...o, depthFunc: THREE.GreaterDepth }), { order: 24, cull: false })];
    this.on = true; this.lang = 'ka'; this.pick = null; this.show = []; this.free = Array.from({ length: SLOTS }, (_, i) => i); this.t = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
  /** The letters of a name in the language of the map */
  set(i) { const k = `${this.lang}${i}`; let s = this.text.get(k); if (!s) this.text.set(k, (s = this.ink.line(written(this.names[i][this.lang === 'en' ? 'en' : 'ka'])))); return s; }
  /** What a name along the direction a measures from where the eye is: letter size in metres, how much longer the letters are drawn, their height on the screen */
  measure(T, x, y, z, a, mpp, px) {
    const e = this.w.eye, dx = e[0] - x, dy = e[1] - y, dz = e[2] - z, d = Math.max(Math.hypot(dx, dy, dz), 1), here = px * d, [base, lo, hi] = RANKS[T.rank], along = (Math.cos(a) * dx + Math.sin(a) * dy) / d, A = Math.sqrt(Math.max(1 - along * along, 0.02)), up = clamp(dz / d, 0.12, 1);
    const want = base * (1 + 0.12 * smooth(0.4, 0.1, mpp)) * clamp(mpp / here, 0.4, 2) ** 0.4, size = clamp((want * here * A) / up, lo, hi); return { size, long: clamp(up / (A * A), 0.6, 2.8), tall: (size * up) / A / here };
  }
  /** How much of a name the eye sees past the buildings. Looked up again only when the eye has moved */
  seen(q) { const e = this.w.eye, was = this.sight.get(q.key), far = Math.hypot(e[0] - (was?.[1] ?? 1e9), e[1] - (was?.[2] ?? 1e9), e[2] - (was?.[3] ?? 1e9)); if (was && far < Math.max(1, this.w.view.dist * 0.02)) return was[0]; const n = 9, mid = clamp(q.s, q.W / 2, q.T.len - q.W / 2); let k = 0; for (let i = 0; i < n; i++) { const [x, y, z] = along(q.T, mid + ((i + 0.5) / n - 0.5) * q.W); if (this.w.sees(x, y, z + 0.5, 1)) k++; } if (this.sight.size > 2000) this.sight.clear(); this.sight.set(q.key, [k / n, ...e]); return k / n; }
  /** Chooses which names are on show: main streets first, none over another, the same name not twice side by side; what is there already stays if it can */
  choose(mpp, px) {
    const { w } = this, { e } = w, c = e.cam.matrixWorld.elements, rx = c[0], ry = c[1], far = this.w.view.dist * 3 + 500, L = [], was = new Map(this.show.filter((q) => q.want).map((q) => [q.key, q]));
    for (const [li, T] of this.lines.entries()) { const on = this.pick === this.names[T.name].id; if (!on && mpp > RANKS[T.rank][3] * 1.08) continue; const text = this.set(T.name);
      for (const [si, q] of T.spots.entries()) {
        const [x, y, z, a] = along(T, q.s), dx = x - w.eye[0], dy = y - w.eye[1]; if (Math.abs(dx) + Math.abs(dy) > far * 1.4) continue; const p = e.project(x, y, z); if (!p || p[0] < -60 || p[0] > e.W + 60 || p[1] < -30 || p[1] > e.H + 40) continue; const m = this.measure(T, x, y, z, a, mpp, px), W = text.w * m.size * m.long * (1 + AIR), old = was.get(`${li}.${si}.1`) || was.get(`${li}.${si}.-1`); if (W > Math.min(q.gap * 0.9, T.len * 0.97) * (old ? 1.06 : 1) || m.tall < (old ? 7 : 8)) continue;
        const s = clamp(q.s, W / 2, T.len - W / 2); if (bend(T, s - W / 2, s + W / 2) > (T.rank < 3 ? 0.55 : 0.75)) continue; if (!old && !on && [-1, 1].some((k) => { const b = along(T, s + (k * W) / 2), o = e.project(b[0], b[1], b[2]); return !o || o[0] < 8 || o[0] > e.W - 8 || o[1] < 8 || o[1] > e.H - 8; })) continue; /* a new name comes whole into the picture */ const f = Math.cos(a) * rx + Math.sin(a) * ry, turn = old && f * old.turn > -0.2 ? old.turn : f < 0 ? -1 : 1; L.push({ key: `${li}.${si}.${turn}`, T, s: q.s, turn, W, size: m.size, x: p[0], y: p[1], text, on, old: !!old, name: T.name, pri: T.rank * 700 + si * 4 + Math.hypot(p[0] - e.W / 2, p[1] - e.H * 0.55) * 0.5 - (old ? 420 : 0) - (on ? 9e4 : 0) });
      } }
    L.sort((a, b) => a.pri - b.pri); const out = [], dots = []; let letters = 0; for (const q of L) { if (out.length > SLOTS - 14) break; if (out.some((o) => o.name === q.name && Math.hypot(o.x - q.x, o.y - q.y) < 480)) continue; if (!q.on && this.seen(q) < (q.old ? 0.6 : mpp > 1.6 ? 0.7 : 0.85)) continue; const n = q.text.out.length; if (letters + n > LETTERS * 0.6) continue; const mid = clamp(q.s, q.W / 2, q.T.len - q.W / 2), k = Math.max(Math.ceil(q.W / (q.size * 2.2)), 2), D = []; for (let i = 0; i <= k; i++) { const p = along(q.T, mid + (i / k - 0.5) * q.W); D.push([p[0], p[1], q.size * 1.15]); } if (D.some((a) => dots.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < a[2] + b[2]))) continue; dots.push(...D); out.push(q); letters += n; }
    let fresh = false; const keep = new Set(out.map((q) => q.key)); for (const q of this.show) q.want = keep.has(q.key) && q.lang === this.lang; for (const q of out) if (!this.show.some((o) => o.key === q.key && o.want)) { const slot = this.free.pop(); if (slot == null) break; this.show.push({ ...q, slot, a: 0, want: true, lang: this.lang }); fresh = true; } return fresh;
  }
  write() { const A = this.A.array, B = this.B.array; let n = 0; for (const q of this.show) for (const [uv, x, h] of q.text.out) { if (n >= LETTERS) break; A.set([x, h, +(q.T.rank === 4), q.slot], n * 4); B.set(uv, n * 4); n++; } this.g.instanceCount = n; for (const a of [this.A, this.B]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  update(w, t) {
    const { e, view: v } = w, E = w.eye, dt = clamp(t - this.t, 0, 100), R = (this.raw ||= []); this.t = t; const px = (2 * Math.tan((e.cam.fov * Math.PI) / 360)) / e.H, mpp = px * (v.eye ? 14 : v.dist); let fresh = false, n = 0, old = this.word != null; const is = (q) => { if (R[n] !== q) { R[n] = q; old = false; } n++; };
    // what the choice hangs on, as one word; it is put together again only when one of its parts has changed
    is(v.x); is(v.y); is(v.dist); is(v.az); is(v.el); is(E[0]); is(E[1]); is(this.lang); is(this.pick); is(this.on); is(e.W); is(e.H); const sig = old ? this.word : (this.word = `${v.x.toFixed(1)}|${v.y.toFixed(1)}|${v.dist.toFixed(1)}|${v.az.toFixed(1)}|${(v.el ?? 0).toFixed(1)}|${E[0].toFixed(1)}|${E[1].toFixed(1)}|${this.lang}|${this.pick}|${this.on}|${e.W}|${e.H}`);
    if (sig !== this.sig && (t - (this.ct ?? -1e9) > 110 || this.still)) { this.sig = sig; this.ct = t; if (this.on) fresh = this.choose(mpp, px); else for (const q of this.show) q.want = false; } this.live = sig !== this.sig;
    const k = this.still || this.calm ? 1 : dt / 260, P = this.put; let gone = null, moved = fresh || !P || P[0] !== E[0] || P[1] !== E[1] || P[2] !== E[2] || P[3] !== mpp || P[4] !== px; for (const q of this.show) { const a = clamp(q.a + (q.want ? k : -k * 1.5)); if (a !== q.a) { q.a = a; moved = true; } if (!q.want && q.a <= 0) { (gone ||= []).push(q); continue; } if (q.a < 1 || !q.want) this.live = true; }
    if (gone) { for (const q of gone) { this.free.push(q.slot); this.u.uL.value[q.slot].y = 0; } this.show = this.show.filter((q) => !gone.includes(q)); fresh = moved = true; } if (fresh) this.write();
    // where every name lies and how large: worked out again only when the eye has moved or a name comes, goes or fades (put: what it was worked out for)
    if (moved) { this.put = [E[0], E[1], E[2], mpp, px]; for (const q of this.show) { const T = q.T, [x, y, z, dir] = along(T, q.s), m = this.measure(T, x, y, z, dir, mpp, px), W = q.text.w * m.size * m.long * (1 + AIR), a = q.a * q.a * (3 - 2 * q.a); this.u.uS.value[q.slot].set(T.o, T.n, clamp(q.s, Math.min(W, T.len) / 2, T.len - Math.min(W, T.len) / 2) / T.step, q.turn * T.step); this.u.uL.value[q.slot].set(m.size, a * smooth(5.5, 8.5, m.tall) * (q.on ? 1 : smooth(RANKS[T.rank][3] * 1.1, RANKS[T.rank][3] * 0.86, mpp)), AIR, m.long); } }
    this.trace.value = 0.07 + 0.2 * smooth(0.5, 2, mpp); const on = this.show.length > 0; for (const m of this.m) m.visible = on;
  }
}
void U;
