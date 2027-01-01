// The district as light meets it: walls, roofs, balconies, ground, plot walls, parked cars and the crowns of trees, each as one simple shape.
// A shape is 12 numbers (three texels): a triangle, a box turned about z, or a crown that lets a part of the light through.
import { buildBuildings, FACE } from '../world/buildings.js';
import { FORM } from '../world/own.js';
import { open as rgb } from '../world/garages.js';
import { PIECE } from '../world/iron.js';
import { SPECIES, crownOf } from './crowns.js';
import { form, railing } from '../under/form.js';
import { covered } from '../vekua/ground.js';
import { earth, works } from '../banks/form.js';
import { build } from './bvh.js';
import { boxes } from '../porches/form.js';
import { hash, hex } from '../util.js';

/** Of the metal garages only walls and roofs count: gates lie on the wall, posts, rails and pieces less than a metre wide keep hardly any light away */
const SLIGHT = new Set([PIECE.flat, PIECE.bars, PIECE.cage, PIECE.steel, PIECE.under]);
/** Kinds of shapes. one: seen from the front only; two: from both sides */
export const K = { one: 0, two: 1, wall: 2, ground: 3, box: 4, crown: 5 };
/** Width of the textures that hold shapes, nodes and walls */
export const WIDE = 4096;
const pack = (r, g, b) => { const q = (v) => Math.min(255, Math.max(0, Math.round(v * 255))); return q(r) * 65536 + q(g) * 256 + q(b); }, mix = (c, d, t) => c.map((v, i) => v + ((d[i] ?? d) - v) * t);

/** How thin a triangle is: its height over its longest side */
const thin = (a, b, c) => { const d = (p, q) => [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e = d(a, b), f = d(a, c), g = d(b, c); return Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(...g), 1e-9); };

class Shapes {
  constructor(n) { this.a = new Float32Array(n * 12); this.lo = new Float32Array(n * 3); this.hi = new Float32Array(n * 3); this.n = 0; }
  add(v, lo, hi) { if (this.n * 12 >= this.a.length) for (const k of ['a', 'lo', 'hi']) { const b = new Float32Array(this[k].length * 2); b.set(this[k]); this[k] = b; } this.a.set(v, this.n * 12); this.lo.set(lo, this.n * 3); this.hi.set(hi, this.n * 3); this.n++; }
  tri(a, b, c, kind, col, ref = 0) { if (![a, b, c].flat().every(Number.isFinite)) return; const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], x = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]); if (x < 1e-5) return; this.add([...a, kind, ...e, col, ...f, ref], [0, 1, 2].map((i) => Math.min(a[i], b[i], c[i]) - 1e-3), [0, 1, 2].map((i) => Math.max(a[i], b[i], c[i]) + 1e-3)); }
  /** Middle, half sizes, turn about z */
  box(x, y, z, hx, hy, hz, a, col) { const c = Math.cos(a), s = Math.sin(a), X = Math.abs(c) * hx + Math.abs(s) * hy, Y = Math.abs(s) * hx + Math.abs(c) * hy; this.add([x, y, z, K.box, hx, hy, hz, col, c, s, 0, 0], [x - X, y - Y, z - hz], [x + X, y + Y, z + hz]); }
  crown(x, y, z, r, h, kind, i) { this.add([x, y, z, K.crown, r, h, 0, 0, hash(i * 5 + 1), 0, 0, kind], [x - r, y - r, z - h], [x + r, y + r, z + h]); }
}

/** d: board, st: streets, blocks: what is known of each block. Returns textures ready to be handed to the graphics card */
export function makeScene(d, st, blocks) {
  const M = buildBuildings(d, blocks, d.streetDist || (() => 99), true), S = new Shapes(8e5), { P, UV, CC, IX, info } = M, walls = [], seen = new Map(), at = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
  // ---- walls and roofs
  for (let i = 0; i < IX.length; i += 3) {
    const [p, q, r] = [IX[i], IX[i + 1], IX[i + 2]], face = CC[p * 4 + 2], id = CC[p * 4 + 3]; if (face === FACE.iron && (SLIGHT.has(CC[p * 4] % 8) || UV[p * 4 + 2] < 1)) continue; const k = id * 16, wc = [info[k + 4], info[k + 5], info[k + 6]], own = (face === FACE.roof || face === FACE.pitch) && UV[p * 4 + 2] > 0.5 ? UV[p * 4 + 2] - 1 : -1, rc = own < 0 ? [info[k + 8], info[k + 9], info[k + 10]] : [(own >> 10) / 31, ((own >> 5) & 31) / 31, (own & 31) / 31]; let kind = K.one, col, ref = 0;
    if (face === FACE.wall) { kind = K.wall; col = pack(...wc.map((v) => v * 0.95)); const key = Math.min(p, q, r); ref = seen.get(key); if (ref == null) { const e = key + 1, L = UV[key * 4 + 2], u = UV[key * 4], l = UV[e * 4] - u, dx = (P[e * 3] - P[key * 3]) / l, dy = (P[e * 3 + 1] - P[key * 3 + 1]) / l; /* a piece of a wall may begin farther on */ ref = walls.length / 12; seen.set(key, ref); walls.push(P[key * 3] - dx * u, P[key * 3 + 1] - dy * u, dx, dy, L, Math.max(UV[key * 4 + 3], 1), CC[key * 4], CC[key * 4 + 1], info[k] + info[k + 2], info[k + 1], info[k + 3], info[k + 7]); } }
    else col = face === FACE.roof ? pack(...rc.map((v) => v * 0.98)) : face === FACE.pitch ? pack(...rc.map((v) => v * 0.95)) : face === FACE.coping ? pack(...mix(wc, 0.72, 0.35)) : face === FACE.iron ? pack(...rgb(CC[p * 4 + 1]).map((v) => v * 0.8)) : face === FACE.boxTop ? pack(0.48, 0.48, 0.485) : face === FACE.box ? pack(...wc.map((v) => v * 0.93)) : pack(0.58, 0.55, 0.48);
    S.tri(at(p), at(q), at(r), kind, col, ref);
  }
  // ---- balconies, as deep and as high as they are drawn; what hangs on the walls
  const bc = { 1: [0.8, 0.79, 0.77], 2: [0.77, 0.75, 0.69], 3: [0.66, 0.61, 0.54], 4: [0.7, 0.67, 0.63] };
  for (const [x, y, z, a, w, dep, h, v, c, style, top] of M.inst.balc) { const open = style > 5.5 ? v < 0.8 : style > 1.5 && style < 2.5 ? v < 0.62 : v < 0.5, bars = style > 5.5 ? v < 0.55 : !(style > 1.5 && style < 2.5) && v >= 0.4 && v < 0.5, n = [Math.sin(a), -Math.cos(a)], col = pack(...mix(bc[Math.round(style)] || [0.78, 0.76, 0.71], c > 0.72 ? 0.5 : 0.8, 0.3)), put = (z0, z1, k) => S.box(x + (n[0] * dep) / 2, y + (n[1] * dep) / 2, z + (z0 + z1) / 2, w / 2, dep / 2, (z1 - z0) / 2, a, k); if (bars) put(-0.15, 0, col); else if (open) put(-0.15, 1.02, col); else put(-0.15, h - 0.03, pack(0.6, 0.61, 0.62)); if (top && open) put(h - 0.15, h - 0.03, pack(0.63, 0.62, 0.6)); }
  for (const p of M.inst.porch) { const c = Math.cos(p.a), s = Math.sin(p.a); for (const [x0, y0, z0, x1, y1, z1, h] of boxes(p)) { const u = (x0 + x1) / 2, v = (y0 + y1) / 2; S.box(p.x + u * c - v * s, p.y + u * s + v * c, p.z + (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2, p.a, pack(...hex(h))); } }
  // ---- buildings with a model of their own, without the bars, wires and joints thinner than 2.4 cm: they fill the memory and hardly keep any light away
  for (const b of M.list) if (b.model && FORM[b.model.form]) { const { form, x, y, z, a } = b.model, c = Math.cos(a), s = Math.sin(a), { k } = FORM[form]((u, v) => d.ground(x + u * c - v * s, y + u * s + v * c) - z), put = (i) => { const [u, v, w] = [k.p[i * 3], k.p[i * 3 + 1], k.p[i * 3 + 2]]; return [x + u * c - v * s, y + u * s + v * c, z + w]; }; for (let i = 0; i < k.i.length; i += 3) { const A = put(k.i[i]), B = put(k.i[i + 1]), C = put(k.i[i + 2]); if (thin(A, B, C) > 0.024) S.tri(A, B, C, K.two, pack(...[0, 1, 2].map((e) => k.c[k.i[i] * 4 + e] / 255))); } }
  // ---- the stairs to the underground passage. The ground above them is hit from above only, so light still falls in on them
  for (const k of [form(d.ground), railing(d.ground)]) for (let i = 0; i < k.i.length; i += 3) S.tri(...[0, 1, 2].map((e) => [0, 1, 2].map((q) => k.p[k.i[i + e] * 3 + q])), K.two, pack(...[0, 1, 2].map((e) => k.c[k.i[i] * 4 + e] / 255)));
  // ---- the ground, on the grid of the terrain
  { const { nx, ny, x0, y0 } = d.meta, D = d.D, v = (i, j) => [x0 + i * D, y0 + j * D, d.z[j * nx + i]]; const lay = (v, i, j) => { const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), e = v(i, j + 1); S.tri(a, b, c, K.ground, 0); S.tri(a, c, e, K.ground, 0); }; for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) if (!covered(d, i, j) && !d.banks.on[j * nx + i]) lay(v, i, j);
    const f = d.fine; for (let j = 0; j + 1 < f.ny; j++) for (let i = 0; i + 1 < f.nx; i++) lay((i, j) => [f.x0 + i * f.D, f.y0 + j * f.D, f.z[j * f.nx + i]], i, j); }
  // ---- the banks beside the avenues: the finer ground, walls and stairs
  { const { P, I } = earth(d.banks), { k } = works(d.banks), p = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]]; for (let i = 0; i < I.length; i += 3) S.tri(p(P, I[i]), p(P, I[i + 1]), p(P, I[i + 2]), K.ground, 0); for (let i = 0; i < k.i.length; i += 3) S.tri(p(k.p, k.i[i]), p(k.p, k.i[i + 1]), p(k.p, k.i[i + 2]), K.two, pack(...[0, 1, 2].map((e) => k.c[k.i[i] * 4 + e] / 255))); }
  // ---- plot walls and fences, in the measures of props.js
  { const B = st.bin, W = pack(0.66, 0.65, 0.62), R = pack(0.55, 0.56, 0.55); let o = 0; for (let i = 0; i < B.w_k.length; i++) { const n = B.w_n[i], k = B.w_k[i], H = k === 3 ? 1.6 : k === 4 ? 0.42 : 1.75 + hash(i * 5) * 0.55; for (let j = 0; k !== 3 && j + 1 < n; j++) { const [ax, ay, bx, by] = [0, 1, 2, 3].map((q) => st.w_xy[(o + j) * 2 + q]), L = Math.hypot(bx - ax, by - ay), m = Math.max(1, Math.round(L / 9)); if (L < 0.2) continue; for (let q = 0; q < m; q++) { const f = (q + 0.5) / m, x = ax + (bx - ax) * f, y = ay + (by - ay) * f; S.box(x, y, d.ground(x, y) + (H - 0.3) / 2, L / m / 2 + 0.02, 0.1, (H + 0.3) / 2, Math.atan2(by - ay, bx - ax), k === 2 ? R : W); } } o += n; } }
  // ---- parked cars: a body off the ground and a cabin
  for (let i = 0; i < st.c_a.length; i++) { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1], z = d.ground(x, y), a = st.c_a[i], h = hash(i * 11), t = 0.25 + 0.5 * hash(i * 17), van = h >= 0.93, tall = h >= 0.72; S.box(x, y, z + (van ? 1.15 : 0.56), van ? 2.7 : 2.15, van ? 0.97 : 0.86, van ? 0.9 : 0.33, a, pack(t, t, t)); if (!van) S.box(x, y, z + (tall ? 1.24 : 1.13), 1.15, 0.7, tall ? 0.38 : 0.27, a, pack(0.2, 0.21, 0.22)); }
  // ---- crowns of trees
  for (let i = 0; i < st.bin.v_k.length; i++) { const t = crownOf(st, i); if (t) S.crown(t.x, t.y, d.ground(t.x, t.y) + t.z, t.r, t.h, t.k, i); }
  // ---- the tree of boxes; shapes are laid down in its order
  const n = S.n, T = build(S.lo, S.hi, n), tex = (len) => new Float32Array(WIDE * Math.ceil(len / 4 / WIDE) * 4), nodes = tex(T.nodes.length), w = tex(walls.length || 4); nodes.set(T.nodes); w.set(walls);
  /* a row holds 1365 shapes, so that none is cut in two at its end */ const row = Math.floor(WIDE / 3), rows = Math.ceil(n / row), out = new Float32Array(WIDE * rows * 4); for (let i = 0; i < n; i++) { const s = T.order[i] * 12, o = (Math.floor(i / row) * WIDE + (i % row) * 3) * 4; for (let q = 0; q < 12; q++) out[o + q] = S.a[s + q]; }
  return { shapes: out, nodes, walls: w, n, depth: T.depth, count: T.count, crowns: SPECIES.length };
}
