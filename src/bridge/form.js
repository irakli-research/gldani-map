// The long building that crosses both avenues like a bridge (DKD-Bridge): slabs on rows of pillars with the traffic beneath,
// an open gallery behind low arches, a wall with round windows and a set-back upper floor, a spiral ramp for walkers at its end.
// Three buildings on the map share one set of axes: x to the east from the middle of Ilia Vekua street, y from the painted front
// to the back, z up from that street. Measured from photographs; what no photograph shows (the front over the other avenue) follows the rest.
import { ShapeUtils, Vector2 } from 'three';
import { Kit } from '../world/kit.js';
import { hash } from '../util.js';
import { SHEET } from './mural.js';

/** Surfaces, the last byte of the vertex colour */
export const S = { plaster: 0, concrete: 1, mural: 2, grid: 3, metal: 4, lamp: 5, neon: 6, felt: 7, grass: 8, brick: 9, cloth: 10, picture: 11, dark: 12, leaf: 13 };
export const PITCH = 1.98, HOLE0 = -20.42, ZH = 13.7, SPRING = 9.3, RISE = 1.36, HALF = 2.72, WEST = -111.3;
export const FRONT = { x0: -22.6, x1: 26, step: 12.3 }; // the painted wall and where its top steps down
const TOP = 15.9, LOW = 15.2, UP = 18.6, SLAB = 7.4, G = 8.4, W0 = -143, W1 = -78, Y2 = -6.8, NORTH = 24.6;
const PLASTER = '#cfcabd', PALE = '#dcd8cd', CONC = '#97907f', DIM = '#7d776b', OCHRE = '#c79c84', RIM = '#c9a596', RUST = '#9c5238', FRAME = '#e6e4de', EAVE = '#3a3e44', FELT = '#6f6d69', BLACK = '#17181a';
export const holes = () => Array.from({ length: 24 }, (_, i) => HOLE0 + PITCH * i).filter((x) => x < FRONT.x1 - 1.2);
const arches = (a, b) => { const o = []; for (let k = -22; k < 16; k++) { const x = HOLE0 + 3 * PITCH * k; if (x + HALF * 0.5 > a && x - HALF * 0.5 < b) o.push(x); } return o; };
const arc = (x, a, b, n = 14) => { const R = (HALF * HALF + RISE * RISE) / (2 * RISE), zc = SPRING + RISE - R, o = []; for (let i = 0; i <= n; i++) { const u = Math.min(Math.max(x + HALF * (-1 + (2 * i) / n), a), b); o.push([u, zc + Math.sqrt(Math.max(R * R - (u - x) ** 2, 0))]); } return o; };

export class Build extends Kit {
  constructor() { super(); this.w = [1, 0]; this.no = 0; }
  /** How open to the sky what is added next is, and how much of the gallery's lamps it gets */
  air(a = 1, l = 0) { this.w = [a, l]; return this; }
  quad(a, b, c, d, col, m = 0, uv, n) { const w = uv || [this.w, this.w, this.w, this.w]; return n ? super.quad(a, b, c, d, col, m, w, n) : super.quad(a, b, c, d, col, m, w); }
  /** Upright sheet from (x0, z0) to (x1, z1) at depth y; ao may run from the lower to the upper edge */
  sheet(x0, z0, x1, z1, y, col, m = 0, a0 = this.w[0], a1 = a0) { const l = this.w[1]; return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, m, [[a0, l], [a0, l], [a1, l], [a1, l]]); }
  side(y0, z0, y1, z1, x, col, m = 0, a0 = this.w[0], a1 = a0) { const l = this.w[1]; return this.quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], col, m, [[a0, l], [a1, l], [a1, l], [a0, l]]); }
  flat(x0, y0, x1, y1, z, col, m = 0, a0 = this.w[0], a1 = a0) { const l = this.w[1]; return this.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], col, m, [[a0, l], [a0, l], [a1, l], [a1, l]]); }
  /** Wall with openings: outline and holes as [x, z] */
  face(out, cut, y, col, m, uv) { const V = (r) => r.map((p) => new Vector2(p[0], p[1])), all = [out, ...cut].flat(), i0 = this.v; for (const [x, z] of all) this.vert([x, y, z], [0, -1, 0], col, m, ...(uv ? uv(x, z) : this.w)); for (const t of ShapeUtils.triangulateShape(V(out), cut.map(V))) this.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); }
  /** Band that follows a line in the plane of the front and stands out from it */
  band(P, y, d, t, col, m = 0) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], f = (p, e, h) => [p[0], y - e, p[1] + h]; this.quad(f(a, d, 0), f(b, d, 0), f(b, d, t), f(a, d, t), col, m); this.quad(f(a, d, t), f(b, d, t), f(b, 0, t), f(a, 0, t), col, m); this.quad(f(a, 0, 0), f(b, 0, 0), f(b, d, 0), f(a, d, 0), col, m); } }
  /** Window of many panes in the plane y: nx by nz, seen from the front (s 1) or from the back (s -1) */
  panes(x0, z0, x1, z1, y, nx, nz, col = FRAME, s = 1) { const o = 8 * ++this.no, uv = [[o, 0], [o + nx, 0], [o + nx, nz], [o, nz]]; s > 0 ? this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, S.grid, uv) : this.quad([x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1], col, S.grid, uv); }
}
const ring = (x, z, r, n = 22) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * r, z + Math.sin((i / n) * 6.28319) * r]);
const wave = (xs, x0, x1) => { const o = []; for (let x = x0; x <= x1 + 1e-6; x += 0.11) { const d = Math.abs((((x - xs) / PITCH) % 1 + 1.5) % 1 - 0.5) * PITCH, q = Math.min(d / 0.99, 1); o.push([x, ZH + 0.06 + 0.84 * Math.sqrt(1 - q * q * 0.975)]); } return o; };
const mural = (x, z) => [x, z];
/** Corners of a drawing on the sheet, from the lower left round to the upper left */
const tile = (n) => { const [l, t, w, h] = SHEET[n].at, a = l / SHEET.w, b = (l + w) / SHEET.w, c = t / SHEET.h, d = (t + h) / SHEET.h; return [[a, d], [b, d], [b, c], [a, c]]; };

/** Round window: reveal, rim, two leaves of glass */
function porthole(k, x, y, fine, kind = 0) {
  const r = 0.55, R = ring(x, ZH, r), d = 0.3; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], f = 1.2, A = [x + (a[0] - x) * f, ZH + (a[1] - ZH) * f], B = [x + (b[0] - x) * f, ZH + (b[1] - ZH) * f]; k.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + d, b[1]], [a[0], y + d, a[1]], RUST, S.plaster, [[0.8, 0], [0.8, 0], [0.4, 0], [0.4, 0]]); k.quad([a[0], y - 0.05, a[1]], [b[0], y - 0.05, b[1]], [B[0], y - 0.04, B[1]], [A[0], y - 0.04, A[1]], RUST, S.plaster, undefined, [0, -1, 0]); k.quad([A[0], y - 0.04, A[1]], [B[0], y - 0.04, B[1]], [B[0], y, B[1]], [A[0], y, A[1]], RUST, S.plaster); }
  const i0 = k.v, col = kind ? BLACK : FRAME, no = 8 * ++k.no; for (const [u, z] of R) k.vert([u, y + d - 0.02, z], [0, -1, 0], col, kind ? S.dark : S.grid, (u - x) / 0.55 + 1 + no, (z - ZH) / 1.16 + 0.5); for (let i = 1; i + 1 < R.length; i++) k.i.push(i0, i0 + i, i0 + i + 1);
}
export const cooler = (k, x, y, z, w = 0.8) => { k.air(1); k.box(x - w / 2, y - 0.34, z, x + w / 2, y - 0.06, z + 0.56, '#dddcd6', S.metal); k.sheet(x - w / 2 + 0.06, z + 0.05, x + w * 0.16, z + 0.51, y - 0.345, '#4a4c4d', S.metal); };

/** Front with arches below and, if asked for, round windows above. skin: [colour, code, uv] */
function arcade(k, x0, x1, y, top, skin, round, fine = true) {
  const [col, code, uv] = skin, A = arches(x0, x1), H = round ? holes2(x0, x1) : [];
  for (let i = 0; i < A.length; i++) { // one piece of wall for every arch, from middle of pier to middle of pier
    const a = i ? (A[i - 1] + A[i]) / 2 : x0, b = i + 1 < A.length ? (A[i] + A[i + 1]) / 2 : x1, P = arc(A[i], Math.max(a, x0), Math.min(b, x1)), tz = typeof top === 'function' ? top : () => top, mid = [FRONT.step].filter((q) => q > a + 0.01 && q < b - 0.01 && tz(a) !== tz(b)), out = [[a, SPRING], ...P.filter((p) => p[0] > a + 1e-3 && p[0] < b - 1e-3), [b, SPRING], [b, tz(b - 0.01)], ...mid.flatMap((q) => [[q, tz(b - 0.01)], [q, tz(a + 0.01)]]), [a, tz(a + 0.01)]];
    k.air(1).face(out, H.filter((x) => x > a && x < b).map((x) => ring(x, ZH, 0.55).reverse()), y, col, code, uv);
    for (let j = 0; j + 1 < P.length; j++) { const [p, q] = [P[j], P[j + 1]]; if (q[0] - p[0] < 1e-3) continue; k.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + 0.5, q[1]], [p[0], y + 0.5, p[1]], col === '#ffffff' ? '#9fb7a6' : col, S.plaster, [[0.7, 0.2], [0.7, 0.2], [0.25, 0.9], [0.25, 0.9]]); }
    k.band(P, y, 0.1, 0.17, code === S.mural ? RIM : col); k.air(0.4).box(b - 0.18, y + 0.02, SPRING - 0.9, b + 0.18, y + 0.5, SPRING + 0.4, col === '#ffffff' ? '#9fb7a6' : col, S.plaster);
  }
  for (const x of H) porthole(k, x, y, fine, x > FRONT.step ? [1, 1, 0, 1, 0, 1, 0][Math.round((x - FRONT.step) / PITCH) % 7] : hash(Math.round(x * 10)) < 0.08 ? 1 : 0);
}
const holes2 = (a, b) => { const o = []; for (let i = -64; i < 40; i++) { const x = HOLE0 + PITCH * i; if (x > a + 0.75 && x < b - 0.75) o.push(x); } return o; };

/** The open gallery behind the arches: floor, back wall with doors and grilles, lamps under its ceiling */
function gallery(k, x0, x1, y, col = PLASTER) {
  const yb = y + 4, zc = 11.7, L = x1 - x0; k.air(0.35, 0.9).flat(x0, y, x1, yb, G, '#8f8a80', S.concrete, 0.45, 0.16); k.air(0.2, 1).sheet(x0, G, x1, zc, yb, col, S.plaster, 0.2, 0.1); k.air(0.12, 0.8).flat(x0, y + 0.5, x1, yb, zc, col, S.plaster); k.air(0.2, 0.7).sheet(x0, SPRING + 0.1, x1, zc, y + 0.5, col, S.plaster);
  for (let i = 0, n = Math.round(L / 5.94); i < n; i++) { const x = x0 + ((i + 0.5) / n) * L, h = hash(Math.round(x * 3) + 5); k.panes(x - 1.7, G + (h < 0.4 ? 0.05 : 0.9), x + 1.7, G + 2.7, yb - 0.02, h < 0.4 ? 3 : 4, 2, h < 0.4 ? '#8b9096' : FRAME); k.air(0.2, 1).box(x - 0.16, yb - 1.9, zc - 0.13, x + 0.16, yb - 1.5, zc - 0.02, '#fff0d2', S.lamp); }
}
/** Slab with its parapet along the front */
function slab(k, x0, x1, y0, y1, z0, skin, back = true) {
  const [col, code, uv] = skin, z1 = SPRING, f = (x, z) => (uv ? uv(x, z) : [1, 0]); k.quad([x0, y0 - 0.12, z0], [x1, y0 - 0.12, z0], [x1, y0 - 0.12, z1], [x0, y0 - 0.12, z1], col, code, [f(x0, z0), f(x1, z0), f(x1, z1), f(x0, z1)]); const c = code === S.mural ? '#a9cdb8' : col;
  k.air(1).flat(x0, y0 - 0.12, x1, y0 + 0.1, z1, c, S.plaster); k.air(0.35, 0.5).sheet(x0, G, x1, z1, y0 + 0.1, c, S.plaster); for (const x of [x0, x1]) k.air(0.8).side(y0 - 0.12, z0, y1, G, x, CONC, S.concrete); k.air(0.18).flat(x0, y0 - 0.12, x1, y1, z0, DIM, S.concrete, 0.4, 0.12); if (back) k.air(0.8).sheet(x0, z0, x1, z1 + 0.1, y1, CONC, S.concrete);
}
/** Frames across an avenue: a pair of pillars and a beam, one behind the other */
function frames(k, a, b, ys, z, beam, first, base = -1.5) {
  ys.forEach((y, i) => { const o = i === 0 || i === ys.length - 1, w = o ? 0.45 : 0.3, d = o ? 0.4 : 0.3, col = i === 0 ? first : i === ys.length - 1 ? '#a39c8d' : DIM, ao = o ? 0.8 : 0.26, m = i === 0 && first !== CONC ? S.plaster : S.concrete; for (const x of [a - w, b + w]) { k.air(ao).box(x - w, y - d, base, x + w, y + d, z, col, m, 'du'); } k.air(o ? 0.75 : 0.16).box(a - 2 * w, y - d, z - beam, b + 2 * w, y + d, z + 0.02, col, m, 'u'); });
}
const pillars = (k, xs, ys, z, r = 0.27, base = -1.5, col = DIM, ao = 0.3) => { for (const x of xs) for (const y of ys) k.air(ao).box(x - r, y - r, base, x + r, y + r, z, col, S.concrete, 'du'); };
/** Front of a shop at street level: glass, a plain strip above it */
function shop(k, x0, x1, y, z0, z1, strip, s = 1, n = 4) { const o = s > 0 ? -1 : 1; k.panes(x0, z0 + 0.12, x1, z1 - 0.62, y + o * 0.04, n, 2, '#4b4e52', s); k.air(0.9).box(x0 - 0.1, Math.min(y, y + o * 0.22), z1 - 0.62, x1 + 0.1, Math.max(y, y + o * 0.22), z1, strip, S.metal); }
/** Flat roof with a low parapet and what stands on it */
function roof(k, x0, y0, x1, y1, z, seed, h = 0.45, col = PLASTER) {
  k.air(0.95).flat(x0, y0, x1, y1, z - h, FELT, S.felt); for (const [a, b, c, d] of [[x0, y0, x1, y0 + 0.3], [x0, y1 - 0.3, x1, y1], [x0, y0, x0 + 0.3, y1], [x1 - 0.3, y0, x1, y1]]) k.air(0.9).box(a, b, z - h - 0.05, c, d, z, col, S.concrete, 'd');
  for (let i = 0, n = Math.round(((x1 - x0) * (y1 - y0)) / 170); i < n; i++) { const a = hash(seed + i * 7), b = hash(seed + i * 13 + 3), x = x0 + 2 + a * (x1 - x0 - 5), y = y0 + 2 + b * (y1 - y0 - 5); k.air(0.9).box(x, y, z - h, x + 0.7 + b * 1.6, y + 0.7 + a, z - h + 0.7 + a * 0.8, a < 0.5 ? CONC : '#b3b4b2', a < 0.5 ? S.concrete : S.metal, 'd'); }
}
/** Upper floor, set back from the front: arched white windows, coolers, thin dark edge of the roof */
function upper(k, x0, x1, y0, y1, xs) {
  k.air(0.95).sheet(x0, TOP - 0.5, x1, UP, y0, OCHRE, S.plaster); k.sheet(x0, TOP - 0.5, x1, UP, y1, OCHRE, S.plaster); for (const x of [x0, x1]) k.side(y0, TOP - 0.5, y1, UP, x, OCHRE, S.plaster); k.air(1).box(x0 - 0.35, y0 - 0.5, UP, x1 + 0.35, y1 + 0.35, UP + 0.2, EAVE, S.metal);
  for (const x of xs) { const r = 0.95, z = TOP + 1.25, P = Array.from({ length: 13 }, (_, i) => [x + Math.cos((i / 12) * Math.PI) * r, z + Math.sin((i / 12) * Math.PI) * r * 0.92]), i0 = k.v, no = 8 * ++k.no, all = [[x - r, TOP + 0.15], [x + r, TOP + 0.15], ...P]; for (const [u, v] of all) k.vert([u, y0 - 0.03, v], [0, -1, 0], FRAME, S.grid, ((u - x + r) / (2 * r)) * 2 + no, (v - TOP - 0.15) / 1.1); for (let i = 1; i + 1 < all.length; i++) k.i.push(i0, i0 + i, i0 + i + 1); k.air(1).band(P.slice().reverse(), y0, 0.08, 0.12, '#e8e2d6'); cooler(k, x + 1.7, y0, TOP + 0.25); }
}
const rail = (k, a, b, y, z, col, n = Math.round((b - a) / 0.9)) => { for (const h of [0.35, 0.95]) k.air(1).box(a, y - 0.025, z + h, b, y + 0.025, z + h + 0.05, col, S.metal); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; k.box(x - 0.025, y - 0.025, z, x + 0.025, y + 0.025, z + 1, col, S.metal, 'd'); } };
export const bush = (k, x, y, z, R, seed, cols) => { for (let i = 0; i < 26; i++) { const a = i * 2.39996, q = 0.25 + 0.75 * hash(seed + i * 5), h = R * (1.75 - 0.75 * q), p = (t, w = 0) => [x + Math.cos(a + w) * R * q * t, y + Math.sin(a + w) * R * q * t, z - 0.4 + (h + 0.3) * t ** 0.8]; k.air(0.8).tube([p(0.05), p(0.4, 0.2), p(0.75, -0.1), p(1, 0.15)], (t) => 0.035 * (1.15 - t), 4, '#4a3b31', S.metal); } for (let i = 0; i < 230; i++) { const a = i * 2.39996, t = hash(seed + i), u = 1 - 1.5 * hash(seed + i * 3 + 1), q = Math.sqrt(Math.max(1 - u * u, 0)), r = R * (0.72 + 0.32 * t), c = [x + Math.cos(a) * q * r, y + Math.sin(a) * q * r, z + R * 0.75 + u * r * 0.8], s = 0.2 + 0.2 * hash(i + seed * 5), e = hash(seed + i * 11) * 6.28, X = [Math.cos(e) * s, Math.sin(e) * s, (t - 0.5) * s], Y = [-Math.sin(e) * s * 0.5, Math.cos(e) * s * 0.5, s * 0.8], p = (m, n) => c.map((v, j) => v + X[j] * m + Y[j] * n); k.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), cols[i % cols.length], S.leaf, [[0, 0], [1, 0], [1, 1], [0, 1]], [Math.cos(a) * q, Math.sin(a) * q, u]); } };

/** Over Ilia Vekua street: the painted front */
export function east() {
  const k = new Build(), M = ['#ffffff', S.mural, mural], { x0, x1, step } = FRONT, top = (x) => (x < step ? TOP : LOW), E = 61, bare = [PALE, S.plaster, null];
  // ---- pillars, slab, what is under it
  frames(k, -5.7, 6.9, [0.25, 5, 9.8, 14.6, 19.4, 23.4], SLAB, 1.05, PALE); k.quad([-6.6, -0.16, 6.2], [7.8, -0.16, 6.2], [7.8, -0.16, SLAB], [-6.6, -0.16, SLAB], '#ffffff', S.mural, [[-6.6, 6.2], [7.8, 6.2], [7.8, SLAB], [-6.6, SLAB]]);
  slab(k, x0, x1, 0, 18, SLAB, M, false); k.air(0.14).flat(x0, 18, 14.2, 23.7, SLAB, DIM, S.concrete); slab(k, x1, E, 0, 20.2, SLAB, bare, false);
  pillars(k, [-10.6], [0.3, 5, 9.8, 14.6, 19.4, 23.3], SLAB); k.air(0.3).sheet(x0, -1.5, -11.2, SLAB, 2.4, DIM, S.concrete, 0.45, 0.2); k.side(2.4, -1.5, 23.5, SLAB, -11.2, DIM, S.concrete, 0.4, 0.14); for (let x = -21; x < -13; x += 3.1) k.panes(x, 4.9, x + 2.3, 6.6, 2.36, 3, 2, '#7f8a80');
  k.air(0.25).side(0.6, -1.5, 23.4, SLAB, 12.5, '#b18f63', S.brick, 0.5, 0.18); k.air(0.7).box(12.2, 0.1, -1.5, 12.8, 0.7, SLAB, PALE, S.plaster, 'du'); k.air(0.2).sheet(7.8, 5.9, 12.2, SLAB, 23.5, DIM, S.concrete);
  // ---- gallery, arches, round windows
  gallery(k, x0, E, 0.0); arcade(k, x0, x1, 0, top, M, true); arcade(k, x1, E, 0.02, 14.6, bare, false); k.air(1).band(wave(HOLE0, x0, x1), 0, 0.13, 0.13, '#cfe0d4');
  { const c = [-1, 2, 5, 8, 9, 12, 15]; for (const i of c) cooler(k, HOLE0 + PITCH * (i + 0.5), 0, ZH + 0.42); for (const x of [-15.9, 12.1]) k.air(1).pole(x, -0.1, SPRING + 0.3, TOP - 0.1, 0.06, 0.06, 8, '#b9c2b8', S.metal); }
  k.air(1).box(x0, -0.14, TOP - 0.02, step, 0.35, TOP + 0.12, '#d7d5cc', S.plaster); k.box(step, -0.14, LOW - 0.02, x1, 0.35, LOW + 0.12, '#c4c8bf', S.plaster); k.box(x1, -0.1, 14.55, E, 0.35, 14.7, PALE, S.plaster);
  for (let x = x1 + 1.3; x < E - 2.4; x += 3.9) { k.panes(x, 12, x + 2.3, 13.6, -0.01, 3, 1); if (hash(Math.round(x * 5)) > 0.6) cooler(k, x + 2.9, 0, 12.1); }
  // ---- upper floor, railing, dark canopy and the letters on the roof
  upper(k, x0, step, 1.6, 21, arches(x0, step - 1).filter((x) => x > x0 + 1 && x < step - 2)); k.air(1); rail(k, -15, 11.4, 1.25, UP + 0.2, '#c7ae35'); k.box(-12.4, 2.6, UP + 1.1, 5.6, 9, UP + 1.4, '#2c3036', S.metal); for (const x of [-12, -7.8, -3.4, 1, 5.2]) k.box(x - 0.07, 2.9, UP + 0.2, x + 0.07, 3.04, UP + 1.1, '#2c3036', S.metal, 'du'); k.sheet(-12, UP + 0.2, 5.2, UP + 1.1, 4.4, BLACK, S.dark);
  { const y = 3, z = UP + 1.9; k.quad([-6.9, y, z], [0.1, y, z], [0.1, y, z + 1.75], [-6.9, y, z + 1.75], '#c23b3b', S.neon, tile('sign')); for (const x of [-6.4, -4.6, -2.2, -0.4]) k.box(x - 0.04, y + 0.03, UP + 1.4, x + 0.04, y + 0.1, z + 1.7, '#5b3230', S.metal, 'd'); for (const h of [0.35, 1.3]) k.box(-6.9, y + 0.04, z + h, 0.1, y + 0.08, z + h + 0.05, '#5b3230', S.metal); k.pole(-3.4, y, UP + 1.4, z + 3.1, 0.07, 0.03, 6, '#8c3a36', S.metal); }
  for (const [n, a, b, c, d] of [['georgian', -0.75, 2.25, 8.02, 9.1], ['latin', 4.4, 7.4, 7.12, 8.2]]) { const y = -0.2; k.air(1).box(a, y + 0.01, c, b, y + 0.07, d, '#b9b7b2', S.metal); k.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], '#ffffff', S.picture, tile(n)); }
  // ---- back and roofs
  back(k, x0 + 4.8, 14.2, 23.7, SLAB, 5); k.air(0.7).side(18, SLAB, 23.7, LOW, 14.2, PLASTER, S.concrete); back(k, 14.2, x1, 18, 0, 9); back(k, x1, E, 20.2, 0, 12); k.air(0.8).side(0, G, 23.7, TOP, x0 + 0.02, PLASTER, S.concrete);
  roof(k, x0, 0.3, step, 23.7, TOP, 3, 0.4); roof(k, step, 0.3, x1, 18, LOW, 11); roof(k, x1, 0.3, E, 20.2, 14.6, 17); k.air(0.9).side(0, 14.2, 18, LOW, x1, PLASTER, S.concrete); k.side(0.3, LOW - 0.4, 23.7, TOP, step, PLASTER, S.concrete);
  // ---- right of the road: a shop at street level, the terrace above it, the stair
  k.air(0.95).box(14.8, -2.8, -1.5, x1, 2.2, 3.6, PALE, S.plaster, 'd'); shop(k, 15.4, 19.2, -2.8, 0.05, 3.2, '#b3272b'); shop(k, 20, 25.4, -2.8, 0.05, 3.2, '#6d7378', 1, 5); rail(k, 15, x1 - 0.1, -2.7, 3.6, '#5e6468'); k.air(0.5, 0.4).sheet(12.5, 3.6, x1, SLAB, 4.6, PLASTER, S.plaster, 0.45, 0.2); k.air(0.4).flat(12.5, 2.2, x1, 4.6, 3.6, '#9a958b', S.concrete); for (const [a, b, c] of [[13.2, 16.4, '#8f1f2c'], [18.6, 21.4, '#c98a1c'], [22.2, 25.4, '#4b5a68']]) shop(k, a, b, 4.6, 3.6, 6.6, c);
  for (const x of [15.4, 16.4, 20.6, 25.4]) k.air(0.8).box(x - 0.2, -0.05, 3.6, x + 0.2, 0.35, SLAB, '#e4e2dc', S.plaster, 'du'); k.air(0.8).sheet(x1, -1.5, E, SLAB, 0.3, PLASTER, S.plaster, 0.9, 0.5); for (let x = x1 + 0.9, i = 0; x < E - 5; x += 5.6, i++) { shop(k, x, x + 4.6, 0.3, 0.35, 3.4, ['#2f5f46', '#7a2a2c', '#33507a', '#6b6f73', '#a8772a', '#4a4f55'][i % 6]); k.panes(x + 0.3, 4.4, x + 4.3, 6.4, 0.27, 6, 2); }
  { const n = 22, a = 11.7, b = 14.7, y0 = -13.8, y1 = -2.8; for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n, z = (3.6 * (i + 1)) / n; k.air(0.95).box(a, y, z - 0.5, b, y1, z, '#a29b8e', S.concrete, 'dbf'); } for (const x of [a, b]) { k.quad([x, y0, -0.8], [x, y1, -0.8], [x, y1, 4.4], [x, y0, 0.8], '#b3ab9c', S.concrete); k.quad([x + 0.28, y0, -0.8], [x + 0.28, y1, -0.8], [x + 0.28, y1, 4.4], [x + 0.28, y0, 0.8], '#b3ab9c', S.concrete); k.quad([x, y0, 0.8], [x + 0.28, y0, 0.8], [x + 0.28, y1, 4.4], [x, y1, 4.4], '#b3ab9c', S.concrete); k.sheet(x, -0.8, x + 0.28, 0.8, y0, '#b3ab9c', S.concrete); } k.flat(a, y1, 14.8, 2.2, 3.6, '#9a958b', S.concrete); k.box(a, y1, -1, 14.8, 2.2, 3.5, '#a29b8e', S.concrete, 'd'); }
  for (const [x, y, z] of [[21.4, -1.2, 3.6], [24.4, -1.1, 3.6], [9.9, -4.2, 0]]) { k.air(1).pole(x, y, z, z + 2.5, 0.035, 0.035, 6, '#d8d8d6', S.metal); for (let i = 0; i < 8; i++) { const p = (j) => [x + Math.cos(j * 0.7854) * 1.55, y + Math.sin(j * 0.7854) * 1.55, z + 2.05]; k.quad(p(i), p(i + 1), [x, y, z + 2.55], [x, y, z + 2.55], '#c3242b', S.cloth); k.quad(p(i), p(i + 1), [p(i + 1)[0], p(i + 1)[1], z + 1.88], [p(i)[0], p(i)[1], z + 1.88], '#c3242b', S.cloth); } }
  // ---- left of the road: grass bank behind a low wall, a dark red bush
  { const a = -22.3, b = -11.4, c = -6.8, d = 2.3, n = 6; for (let i = 0; i < n; i++) { const p = (j) => { const t = j / n; return [b + (a - b) * t, 0.95 + 4.4 * Math.sin(t * 1.5) ** 1.1]; }, [u, z] = p(i), [v, w] = p(i + 1); k.quad([v, c, w - 1.1], [u, c, z - (i ? 1.1 : 0)], [u, d, z], [v, d, w], '#6f8048', S.grass); } k.air(0.9).box(b, c - 0.1, -1.5, b + 0.3, d, 1.05, '#b4ad9d', S.concrete, 'd'); k.box(a, c - 0.35, -1.5, b + 0.3, c, 1.05, '#b4ad9d', S.concrete, 'd'); bush(k, -13.6, -3.4, 1.5, 2.2, 3, ['#4a2a30', '#5c353a', '#3d2329', '#6a4144']); bush(k, -17.4, -4.6, 3.0, 1.5, 9, ['#53703a', '#5f7d42', '#486332']); }
  return { k, g: null };
}
/** Back of the building: concrete, long windows of many panes between piers. z0: where it begins, 0 for walls down to the ground */
function back(k, x0, x1, y, z0, seed, base = -1.5) {
  const lo = z0 || base, n = Math.max(1, Math.round((x1 - x0) / 6.1)), w = (x1 - x0) / n; k.air(0.95).sheet(x0, lo, x1, 9.4, y, CONC, S.concrete, z0 ? 0.95 : 0.8, 0.95);
  k.sheet(x0, 13.1, x1, 14.7, y, CONC, S.concrete); k.sheet(x0, 9.4, x1, 10.2, y, '#a29a8a', S.concrete); k.box(x0, y - 0.1, 14.62, x1, y + 0.25, 15.0, '#8b8475', S.concrete, 'd');
  for (let i = 0; i < n; i++) { const a = x0 + i * w, h = hash(seed * 7 + i * 5), white = seed === 21; k.air(0.95).sheet(a, 10.2, a + 0.45, 13.1, y, white ? '#dfddd6' : CONC, S.concrete); k.sheet(a + w - 0.45, 10.2, a + w, 13.1, y, CONC, S.concrete); if (h < 0.12) k.sheet(a + 0.45, 10.2, a + w - 0.45, 13.1, y - 0.15, '#a4794f', S.brick); else k.panes(a + 0.45, 10.2, a + w - 0.45, 13.1, y - 0.16, 5, 3, FRAME, -1); if (h > 0.55) { k.air(1).box(a + 1 + h * 2, y + 0.02, 9.5, a + 1.8 + h * 2, y + 0.32, 10.06, '#dddcd6', S.metal); }
    if (!z0) { const g = hash(seed + i * 17); if (g < 0.55) shop(k, a + 0.6, a + w - 0.6, y, Math.max(base + 1.6, 0.4), 4.6, ['#55624a', '#6b6f73', '#7a4a33', '#3e5566'][Math.floor(g * 7)], -1); else k.panes(a + 1, 5.4, a + w - 1, 7.2, y + 0.02, 4, 2, FRAME, -1); } }
}
/** Over Omar Khizanishvili street and between the avenues. The street lies higher there, so the slab is thinner */
export function west() {
  const k = new Build(), skin = [PALE, S.plaster, null], a = WEST - 6.2, b = WEST + 6.4, Z = 8.45, B = 1.2, yN = NORTH;
  frames(k, a, b, [0.3, 5.2, 10, 14.8, 19.6, yN - 0.5], Z, 0.3, CONC, B); slab(k, W0, W1, 0, yN - 0.02, Z, skin, false); gallery(k, W0, W1, 0); arcade(k, W0, W1, 0, 14.7, skin, true); k.air(1).band(wave(HOLE0, W0, W1), 0, 0.12, 0.13, PALE); k.box(W0, -0.12, 14.68, W1, 0.35, 14.85, PLASTER, S.plaster);
  // beside the road: open bays with cars, walls beyond them
  pillars(k, [b + 6.4, a - 6.4], [0.4, 5.2, 10, 14.8, 19.6, yN - 0.5], Z, 0.3, B); k.air(0.3).side(0.4, B, yN, Z, b + 10.8, '#a89f8e', S.concrete, 0.6, 0.6); k.side(0.4, B, yN, Z, a - 7, '#8d8678', S.concrete, 0.6, 0.6); k.air(0.85).sheet(W0, B, a - 7, Z, 0.1, PLASTER, S.plaster); k.sheet(b + 10.8, B, W1, Z, 0.1, PLASTER, S.plaster); for (let x = b + 12; x < W1 - 4; x += 5.4) { shop(k, x, x + 4.3, 0.1, 2.3, 5.2, x > -90 ? '#4b5a68' : '#7a4a33'); k.panes(x + 0.3, 6, x + 4, 7.7, 0.07, 5, 2); } for (let x = W0 + 1.4; x < a - 11; x += 5.6) shop(k, x, x + 4.4, 0.1, 4.0, 6.9, '#6b6f73');
  // the block between the avenues comes forward
  { const x0 = W1, x1 = -22.2, y = Y2; k.air(0.95).sheet(x0, -1, x1, TOP, y, PALE, S.plaster, 0.85, 1); for (const x of [x0, x1]) k.side(y, -1, 0.4, TOP, x, PALE, S.plaster); for (let x = x0 + 1.2, i = 0; x < x1 - 4; x += 5.75, i++) { const pass = i === 4; if (pass) { k.air(0.3).box(x + 0.4, y + 0.02, 0, x + 3.8, y + 3, 4.2, BLACK, S.dark, 'r'); k.air(0.9).box(x + 0.1, y - 0.12, 4.1, x + 4.1, y, 4.5, '#b9b3a6', S.concrete); } else shop(k, x, x + 4.6, y, 1.35, 4.5, ['#4b4f55', '#8a2c2e', '#5d6b4a', '#6b6f73', '#3b5a78'][i % 5]); k.panes(x + 0.4, 6.2, x + 4.2, 8, y - 0.02, 5, 2); k.panes(x + 0.4, 9.7, x + 4.2, 11.6, y - 0.02, 5, 2); k.panes(x + 0.4, 12.6, x + 4.2, 14.3, y - 0.02, 5, 2); if (hash(i * 3 + 7) > 0.5) cooler(k, x + 4.9, y, 10); } k.air(1).box(x0, y - 0.14, TOP - 0.02, x1, y + 0.3, TOP + 0.12, '#d7d5cc', S.plaster); upper(k, -50, x1, y + 1.4, 12, [-46.6, -40.8, -35, -29.2, -24.6]); roof(k, x0, y + 0.3, x1, 13, TOP, 31, 0.4); roof(k, x0, 13, x1, yN, 15, 37, 0.35); k.air(0.8).sheet(x0, 14.4, x1, TOP, 13, PLASTER, S.plaster); }
  back(k, W0, a - 7, yN, 0, 27, B); back(k, a - 7, b, yN, Z, 23); back(k, b, b + 10.8, yN, Z, 21); back(k, b + 10.8, -22.6, yN, 0, 33, -1); roof(k, W0, 0.3, W1, yN, 14.85, 41, 0.35); k.air(0.8); k.side(0, B, yN, 14.7, W0, PLASTER, S.concrete); k.side(yN - 1.2, SLAB, yN, 14.7, -22.6, PLASTER, S.concrete);
  return { k, g: null };
}
/** Spiral ramp from the gallery down to the street: two lanes side by side round a wall, twice round */
export const RAMP = { x0: 83, x1: 98.2, y: 3.6, r: 1.45, w: 2.35, top: G, foot: 0.85 };
export function ramp() {
  const k = new Build(), { x0, x1, y, r, w, top, foot } = RAMP, C = '#a39a88', D = '#8a8170', P = [], push = (x, q, nx, ny) => P.push([x, q, nx, ny]);
  const lane = (s, back) => { for (let i = 0; i <= 10; i++) { const t = i / 10, x = back ? x1 + (x0 + 1.6 - x1) * t : (P.length ? x0 + 1.6 : x0) + (x1 - (P.length ? x0 + 1.6 : x0)) * t; push(x, y - r * s, 0, -s); } }, turn = (cx, dir) => { for (let i = 1; i < 10; i++) { const a = (i / 10) * Math.PI; push(cx + dir * Math.sin(a) * r, y - dir * Math.cos(a) * r, dir * Math.sin(a), -dir * Math.cos(a)); } };
  lane(1, 0); turn(x1, 1); lane(-1, 1); turn(x0 + 1.6, -1); lane(1, 0); turn(x1, 1); lane(-1, 1);
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = len.at(-1), z = (i) => top + ((foot - top) * len[i]) / L, h = w / 2, at = (i, o, e) => [P[i][0] + P[i][2] * o, P[i][1] + P[i][3] * o, z(i) + e];
  for (let i = 0; i + 1 < P.length; i++) { const j = i + 1, ao = z(i) < top - 3 ? 0.55 : 0.95, q = (o0, e0, o1, e1, col, a, m = S.concrete) => k.air(a).quad(at(i, o0, e0), at(j, o0, e0), at(j, o1, e1), at(i, o1, e1), col, m); if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 1e-4) continue; q(-h, 0, h, 0, '#8f897d', ao); q(-h, -0.32, h, -0.32, D, 0.35); q(h, -0.42, h, 1.05, C, 0.95); q(h - 0.18, 0, h - 0.18, 1.05, C, ao * 0.8); q(h, 1.05, h - 0.18, 1.05, C, 1); q(h, -0.42, h - 0.18, -0.42, D, 0.4); }
  k.air(0.8).box(x0 + 1.6, y - 0.14, -1, x1, y + 0.14, top + 0.2, C, S.concrete, 'd'); { const f = (s) => k.quad([x0 + 2, y + s * 0.15, 0.9], [x1 - 0.4, y + s * 0.15, 0.9], [x1 - 0.4, y + s * 0.15, 3.4], [x0 + 2, y + s * 0.15, 3.4], '#ffffff', S.picture, s < 0 ? tile('ramp') : tile('ramp').map((_, i, t) => t[[1, 0, 3, 2][i]])); f(-1); f(1); }
  k.air(0.6).box(x1 - 0.5, y - 0.5, -1, x1 + 0.5, y + 0.5, z(P.length - 22) - 0.3, C, S.concrete, 'du'); k.box(x1 + 0.2, y - 0.42, -1, x1 + 0.9, y + 0.42, 6.2, D, S.concrete, 'du'); for (const s of [-1, 1]) { k.air(0.7).box(x0 - 0.1, y + s * (r + h) - 0.25, -1, x0 + 0.5, y + s * (r + h) + 0.25, top - 0.4, C, S.concrete, 'du'); }
  k.air(0.9).box(x0 - 0.1, y + 0.2, top - 0.32, x0 + 1.7, y + r + h, top - 0.02, C, S.concrete); k.sheet(x0, top, x0 + 1.7, top + 1.05, y + r + h, C, S.concrete); k.side(y + 0.2, top, y + r + h, top + 1.05, x0 + 1.7, C, S.concrete); return { k, g: null };
}
const inOpen = (x, a, b) => x > a && x < b;
export const TOPS = { dkd: (x, y) => (x < FRONT.step ? (y > 1.6 && y < 21 ? UP + 0.2 : TOP) : x < FRONT.x1 ? LOW : 14.6), dkdwest: (x, y) => (x > -50 && y > Y2 + 1.4 && y < 12 ? UP + 0.2 : x > W1 && y < 13 ? TOP : 15), dkdramp: () => G + 1 };
/** Height up to which one can walk and drive through at a spot, or nothing */
export const OPEN = { dkd: (x) => (inOpen(x, -11, 12.4) ? 6.2 : null), dkdwest: (x) => (inOpen(x, WEST - 13, WEST + 17) ? 8.1 : null), dkdramp: () => null };
/** Lamps under the slabs: x, y, height, reach, strength */
export const LAMPS = { dkd: [3.5, 9.5, 16, 22.2].flatMap((y, i) => [[i % 2 ? 4.6 : -3.4, y, 5.8, 13, 0.75], [i % 2 ? 9.6 : -8.6, y, 5.4, 9, 0.35]]), dkdwest: [3, 9, 15, 21.5].flatMap((y, i) => [[WEST + (i % 2 ? 3.6 : -3.4), y, 7, 13, 0.75], [WEST + (i % 2 ? 11 : -11), y, 6.4, 10, 0.4]]) };
/** The two ways through on the map: x0, y0, x1, y1. Light comes in from both ends, though the height map knows only the roof */
export const GAPS = [[-17, -391, 6.4, -357], [-130.3, -386, -100.3, -357]];
