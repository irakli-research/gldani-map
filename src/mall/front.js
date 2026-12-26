// Tools for the buildings by the mall: walls drawn along the edges of a plan, plates that stand out, curtain walls, letters.
// All of them share one set of axes: metres east and north of ORIGIN, height above BASE.
import { ShapeUtils, Vector2 } from 'three';
import { Kit } from '../world/kit.js';
import { size, tile } from './sheet.js';

export const ORIGIN = [-40, -1500], BASE = 20;
/** A spot of the board in the axes of these models */
export const at = (x, y) => [x - ORIGIN[0], y - ORIGIN[1]];
/** Surfaces, the last byte of the vertex colour; 64 is added for every step of shade */
export const S = { plain: 0, long: 1, tall: 2, wood: 3, stone: 4, tile: 5, brick: 6, roof: 7, metal: 8, letter: 9, picture: 10, lamp: 11, pave: 12, hedge: 13, slat: 14, stripe: 15, glass: 16, glassDark: 17, shop: 18, concrete: 19, coated: 20, sand: 21 };
export const len = (a, b) => Math.hypot(...a.map((v, i) => b[i] - v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
/** Ring moved inwards by d (counter-clockwise rings) */
export const inset = (R, d) => R.map((p, i) => { const a = R[(i + R.length - 1) % R.length], c = R[(i + 1) % R.length], u = [(p[0] - a[0]) / len(a, p), (p[1] - a[1]) / len(a, p)], v = [(c[0] - p[0]) / len(p, c), (c[1] - p[1]) / len(p, c)], n = [-u[1], u[0]], m = [-v[1], v[0]], k = d / Math.max(1 + n[0] * m[0] + n[1] * m[1], 0.3); return [p[0] + (n[0] + m[0]) * k, p[1] + (n[1] + m[1]) * k]; });

export class Front extends Kit {
  /** ground(x, y): height of the ground in these axes */
  constructor(ground = () => 0) { super(); this.ground = ground; this.s = 0; this.no = 0; }
  /** How much of the sky is hidden from what comes next: 0 none, 3 most */
  deep(n = 0) { this.s = n; return this; }
  vert(p, n, col, m, u = 0, v = 0) { return super.vert(p, n, col, m + 64 * this.s, u, v); }
  quad(a, b, c, d, col, m = 0, uv, n) { const w = len(a, b), h = len(a, d), t = uv || [[0, 0], [w, 0], [w, h], [0, h]]; return n ? super.quad(a, b, c, d, col, m, t, n) : super.quad(a, b, c, d, col, m, t); }
  /** Looks at the wall from A to B from outside: x runs along it, y inwards, z up. Returns its length */
  wall(A, B) { this.at(A[0], A[1], 0, Math.atan2(B[1] - A[1], B[0] - A[0])); return len(A, B); }
  sheet(x0, z0, x1, z1, y, col, m = 0) { return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]); }
  /** Upright outline [[x, z]...] in the plane y, with openings */
  poly(out, y, col, m = 0, cut = []) { const V = (r) => r.map((p) => new Vector2(p[0], p[1])), i0 = this.v; for (const [x, z] of [out, ...cut].flat()) this.vert([x, y, z], [0, -1, 0], col, m, x, z); for (const t of ShapeUtils.triangulateShape(V(out), cut.map(V))) this.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); return this; }
  /** Outline that stands out from the plane y by d, with its edges */
  plate(out, y, d, col, m = 0) { this.poly(out, y - d, col, m); out.forEach((p, i) => { const q = out[(i + 1) % out.length]; this.quad([p[0], y - d, p[1]], [p[0], y, p[1]], [q[0], y, q[1]], [q[0], y - d, q[1]], col, S.plain); }); return this; }
  /** Level outline [[x, y]...] at height z */
  flat(out, z, col, m = 0, cut = []) { const V = (r) => r.map((p) => new Vector2(p[0], p[1])), i0 = this.v; for (const [x, y] of [out, ...cut].flat()) this.vert([x, y, z], [0, 0, 1], col, m, x, y); for (const t of ShapeUtils.triangulateShape(V(out), cut.map(V))) this.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); return this; }
  /** Upright walls round an outline */
  hull(R, z0, z1, col, m = 0) { let s = 0; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = len(a, b); this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, [[s, z0], [s + L, z0], [s + L, z1], [s, z1]]); s += L; } return this; }
  /** Solid block over an outline: walls, top and, if it hangs, its underside */
  block(R, z0, z1, col, m = 0, top = col, tm = m, under = false) { this.hull(R, z0, z1, col, m); this.flat(R, z1, top, tm); if (under) { this.s++; this.flat(R, z0, top, tm); this.s--; } return this; }
  /** Panes in the plane y: nx by nz */
  glaze(x0, z0, x1, z1, y, nx, nz, col, m = S.glass) { const o = 16 * ++this.no; return this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, m, [[o, 0], [o + nx, 0], [o + nx, nz], [o, nz]]); }
  /** Curved or straight run of panes along a line of points, n panes in each piece */
  sweep(P, z0, z1, n, nz, col, m) { let u = 16 * ++this.no; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1]; this.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, [[u, 0], [u + n, 0], [u + n, nz], [u, nz]]); u += n; } return this; }
  /** Letters or a drawing from the sheet, lower left corner at x, z; letters get some thickness */
  sign(name, x, z, y, col = '#ffffff', { k = 1, m = S.letter, thick = 0.16, dim = 0 } = {}) { const [w, h] = size(name).map((v) => v * k), uv = tile(name), q = (d, c) => this.quad([x, y - d, z], [x + w, y - d, z], [x + w, y - d, z + h], [x, y - d, z + h], c, m + 64 * dim, uv); if (m === S.letter && thick) { const dark = '#' + [1, 3, 5].map((i) => Math.round(parseInt(col.slice(i, i + 2), 16) * 0.45).toString(16).padStart(2, '0')).join(''); for (const t of [0, 0.35, 0.7]) q(thick * t, dark); } return q(thick, col); }
  tile(name) { return tile(name); }
  /** Steel frame behind letters on a roof */
  rack(x0, x1, z, h, y) { const c = '#4a4c4f', n = Math.max(2, Math.round((x1 - x0) / 1.8)); for (const t of [0.3, 0.72]) this.tube([[x0, y, z + h * t], [x1, y, z + h * t]], 0.035, 4, c, S.metal); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; this.tube([[x, y, z - 0.6], [x, y, z + h * 0.8]], 0.035, 4, c, S.metal); this.tube([[x, y, z + h * 0.55], [x, y + 0.9, z - 0.5]], 0.025, 4, c, S.metal); } return this; }
  /** Cooling unit on a roof, with its fans */
  unit(x, y, z, w, d, h, a = 0, fans = 1) { const o = [...this.o]; this.at(x, y, z, a); this.box(-w / 2, -d / 2, 0.25, w / 2, d / 2, h, '#c9c9c4', S.metal, 'd'); this.box(-w / 2 + 0.1, -d / 2 + 0.1, 0, w / 2 - 0.1, d / 2 - 0.1, 0.25, '#55575a', S.plain, 'du'); for (let i = 0; i < fans; i++) { const c = -w / 2 + ((i + 0.5) * w) / fans, r = Math.min(w / fans, d) * 0.38, P = Array.from({ length: 12 }, (_, j) => [c + Math.cos(j * 0.5236) * r, Math.sin(j * 0.5236) * r]); this.hull(P, h, h + 0.16, '#b5b5b0', S.metal); this.flat(P, h + 0.1, '#2b2d2f'); } this.sheet(-w / 2 + 0.12, 0.4, w / 2 - 0.12, h - 0.15, -d / 2 - 0.01, '#74777a', S.slat); this.o = o; return this; }
  duct(P, z, w = 0.7, h = 0.6) { for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], o = [...this.o], L = this.wall(a, b); this.box(-w / 2, -w / 2, z + 0.3, L + w / 2, w / 2, z + 0.3 + h, '#b9bab6', S.metal); for (let s = 1; s < L; s += 3) this.box(s, -w / 2 + 0.1, z, s + 0.1, w / 2 - 0.1, z + 0.3, '#5a5c5f', S.plain, 'du'); this.o = o; } return this; }
  /** Clipped hedge from a to b */
  hedge(a, b, w = 1, h = 0.9) { const o = [...this.o], z = Math.min(this.ground(...a), this.ground(...b)), L = this.wall(a, b); this.box(0, -w / 2, z - 0.2, L, w / 2, z + h, '#3f5a2a', S.hedge, 'd'); this.o = o; return this; }
  /** Dark street lamp with two flat heads */
  lamp(x, y, h = 5.2) { const z = this.ground(x, y); this.box(x - 0.09, y - 0.09, z - 0.2, x + 0.09, y + 0.09, z + h, '#33302e', S.metal, 'du'); for (const s of [-1, 1]) { this.box(x + (s > 0 ? 0.09 : -0.95), y - 0.16, z + h - 0.06, x + (s > 0 ? 0.95 : -0.09), y + 0.16, z + h + 0.05, '#2b2a2a', S.metal); this.quad([x + s * 0.25, y - 0.11, z + h - 0.07], [x + s * 0.88, y - 0.11, z + h - 0.07], [x + s * 0.88, y + 0.11, z + h - 0.07], [x + s * 0.25, y + 0.11, z + h - 0.07], '#fff1d8', S.lamp); } return this; }
}
