// Tools for rooms behind glass: solids with a surface code, the lamps and the large things that take light away, and the light that each corner of the solids gets.
// The light is worked out once, when the room is built: how much of the sky and of the street a corner sees through the panes, how much it is shut in, what the lamps give it.
import { Kit } from '../world/kit.js';

/** Surfaces, see look.js */
export const S = { plain: 0, floor: 1, tile: 2, wood: 3, slats: 4, steel: 5, lamp: 6, shade: 7, cream: 8, crust: 9, picture: 10, brick: 11, leaf: 12, ceiling: 13, screen: 14, gloss: 15, damask: 16, parquet: 17, foam: 18, studio: 19, led: 20, top: 21, cone: 22, keys: 23 };
const TAU = Math.PI * 2;
/** Even directions over a half sphere, more of them near its middle: [along, across, up] */
const DOME = Array.from({ length: 40 }, (_, i) => { const r = Math.sqrt((i + 0.5) / 40), a = i * 2.399963; return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]; });

/** What a lamp with a shade of cloth gives in a direction; up: how far it points up or down, -1 to 1 */
export const shaded = (up) => 0.42 + 0.58 * Math.min(Math.max((Math.abs(up) - 0.45) / 0.3, 0), 1);

export class Room extends Kit {
  /** o: a room of place.js, its panes, zero: height of the zero of the model */
  constructor(o, panes, zero = 0) { super(); this.r = o; this.zero = zero; this.at(0, 0, -zero); this.lit = []; this.lamps = []; this.solid = []; this.given = null; this.g = { p: [], n: [], u: [], s: [], i: [] };
    this.open = panes.map(([a, b, c, d, z0, z1]) => ({ x0: Math.min(a, c), x1: Math.max(a, c), y0: Math.min(b, d), y1: Math.max(b, d), z0, z1 })); }
  at(x = 0, y = 0, z = 0, a = 0) { return super.at(x, y, z, a); }
  /** Axes at a spot of the floor, for a piece of furniture */
  put(x, y, a = 0, make) { const o = this.o; this.o = [x, y, this.r.z0 - this.zero, a]; make(this); this.o = o; return this; }
  vert(p, n, col, m, u, v) { this.lit.push(this.given); return super.vert(p, n, col, m, u, v); }
  /** What is added in make() gets this light and is not asked for its own: [sky, street, open, lamps] */
  under(light, make) { const was = this.given; this.given = light; make(this); this.given = was; return this; }
  /** A block that keeps light away and throws shadows, in the axes in use */
  shut(x0, y0, z0, x1, y1, z1) { const [X, Y, Z, a] = this.o, c = Math.cos(a), s = Math.sin(a), P = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [X + x * c - y * s, Y + x * s + y * c]), U = P.map((p) => p[0]), V = P.map((p) => p[1]); this.solid.push([Math.min(...U), Math.min(...V), Z + z0, Math.max(...U), Math.max(...V), Z + z1]); return this; }
  /** A lamp that shines down: spot, strength, reach; all: a shaded lamp that shines up and down and a little to all sides */
  lamp(x, y, z, k = 1, r = 6, all = 0) { const [X, Y, Z, a] = this.o, c = Math.cos(a), s = Math.sin(a); this.lamps.push([X + x * c - y * s, Y + x * s + y * c, Z + z, k, r, all]); return this; }
  /** A large face cut into pieces, so that the light on it can change from place to place. a: corner, u and v: its two sides, n pieces of about `step` */
  face(a, u, v, col, m, step = 0.75) {
    const l = Math.hypot(...u), h = Math.hypot(...v), n = Math.max(1, Math.round(l / step)), k = Math.max(1, Math.round(h / step)), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map((q) => q / (l * h)), id = (i, j) => i0 + j * (n + 1) + i, i0 = this.v;
    for (let j = 0; j <= k; j++) for (let i = 0; i <= n; i++) this.vert(a.map((q, e) => q + (u[e] * i) / n + (v[e] * j) / k), N, col, m, (l * i) / n, (h * j) / k); for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) this.i.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1)); return this;
  }
  /** Upright wall from a to b (its face to the right of the way), z0 to z1 */
  wall(a, b, z0, z1, col, m, step) { return this.face([a[0], a[1], z0], [b[0] - a[0], b[1] - a[1], 0], [0, 0, z1 - z0], col, m, step); }
  /** Round body from rings [radius, height], closed on top; col may be a list, one colour for each band and one for the top */
  turned(x, y, z, R, n, col, m = S.cream) {
    const C = Array.isArray(col) ? col : R.map(() => col), ring = (r, h, nz, c) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * TAU, q = Math.sqrt(1 - nz * nz); return this.vert([x + Math.cos(a) * r, y + Math.sin(a) * r, z + h], [Math.cos(a) * q, Math.sin(a) * q, nz], c, m, (i / n) * r * TAU, h); });
    for (let j = 0; j + 1 < R.length; j++) { const [r, h] = R[j], [s, t] = R[j + 1], l = Math.hypot(s - r, t - h) || 1, nz = Math.min(Math.max((r - s) / l, -0.95), 0.95), A = ring(r, h, nz, C[j]), B = ring(s, t, nz, C[j]); for (let i = 0; i < n; i++) this.i.push(A[i], A[i + 1], B[i + 1], A[i], B[i + 1], B[i]); }
    const [r, h] = R.at(-1); if (r > 0.004) { const c = C[R.length - 1], T = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return this.vert([x + Math.cos(a) * r, y + Math.sin(a) * r, z + h], [0, 0, 1], c, m, Math.cos(a) * r, Math.sin(a) * r); }); for (let i = 1; i + 1 < n; i++) this.i.push(T[0], T[i], T[i + 1]); } return this;
  }
  /** Small ball: a berry, a bun; b: how much lower than wide */
  ball(x, y, z, r, col, m = S.cream, b = 1, l = 1, a = 0) { const c = Math.cos(a), s = Math.sin(a), i0 = this.v; for (const [u, v, w] of [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0]]) this.vert([x + (u * c * l - v * s) * r, y + (u * s * l + v * c) * r, z + r * b * 0.35], [u * c - v * s, u * s + v * c, 0.2], col, m, u, v); for (const [u, v] of [[0.62, 0.62], [-0.62, 0.62], [-0.62, -0.62], [0.62, -0.62]]) this.vert([x + (u * c * l - v * s) * r, y + (u * s * l + v * c) * r, z + r * b * 0.95], [u * 0.6, v * 0.6, 0.75], col, m, u, v); const t = this.vert([x, y, z + r * b * 1.25], [0, 0, 1], col, m); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.i.push(i0 + i, i0 + j, i0 + 4 + i, i0 + j, i0 + 4 + j, i0 + 4 + i, i0 + 4 + i, i0 + 4 + j, t); } return this; }
  /** A pane inside the room (of a glass case), drawn with the other glass; corners as seen from its outer side */
  pane(a, b, c, d) { const [X, Y, Z, w] = this.o, C = Math.cos(w), D = Math.sin(w), P = [a, b, c, d].map((p) => [X + p[0] * C - p[1] * D, Y + p[0] * D + p[1] * C, Z + p[2]]), e = P[1].map((v, i) => v - P[0][i]), f = P[3].map((v, i) => v - P[0][i]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, i0 = this.g.p.length / 3; P.forEach((p, i) => { this.g.p.push(...p); this.g.n.push(...n.map((v) => (v / l) * 127), 0); this.g.u.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }); this.g.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); return this; }

  /** What a ray from a spot meets first: [0 a solid or a wall, 1 the sky through a pane, 2 the street through a pane; how far] */
  meet(x, y, z, dx, dy, dz) {
    const r = this.r, z0 = r.z0 - this.zero, z1 = r.z1 - this.zero, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); let t = 1e9; const tx = ((dx > 0 ? r.x1 : r.x0) - x) * ix, ty = ((dy > 0 ? r.y1 : r.y0) - y) * iy, tz = ((dz > 0 ? z1 : z0) - z) * iz; t = Math.max(Math.min(tx, ty, tz), 0);
    for (const s of this.solid) { const ax = (s[0] - x) * ix, bx = (s[3] - x) * ix, ay = (s[1] - y) * iy, by = (s[4] - y) * iy, az = (s[2] - z) * iz, bz = (s[5] - z) * iz, a = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (a < b && a > 1e-4 && a < t) return this.seen(0, a, x, y, z, ix, iy, iz); }
    if (t === tz) return [0, t]; const X = x + dx * t, Y = y + dy * t, Z = z + dz * t + this.zero; for (const o of this.open) if (Z > o.z0 && Z < o.z1 && X > o.x0 - 0.5 && X < o.x1 + 0.5 && Y > o.y0 - 0.5 && Y < o.y1 + 0.5) return [dz > 0.16 * Math.hypot(dx, dy) ? 1 : 2, t]; return [0, t];
  }
  /** The nearest solid, once it is known that there is one */
  seen(kind, t, x, y, z, ix, iy, iz) { for (const s of this.solid) { const ax = (s[0] - x) * ix, bx = (s[3] - x) * ix, ay = (s[1] - y) * iy, by = (s[4] - y) * iy, az = (s[2] - z) * iz, bz = (s[5] - z) * iz, a = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (a < b && a > 1e-4 && a < t) t = a; } return [kind, t]; }
  free(x, y, z, X, Y, Z) { const dx = X - x, dy = Y - y, dz = Z - z, ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9); for (const s of this.solid) { const ax = (s[0] - x) * ix, bx = (s[3] - x) * ix, ay = (s[1] - y) * iy, by = (s[4] - y) * iy, az = (s[2] - z) * iz, bz = (s[5] - z) * iz, a = Math.max(Math.min(ax, bx), Math.min(ay, by), Math.min(az, bz)), b = Math.min(Math.max(ax, bx), Math.max(ay, by), Math.max(az, bz)); if (a < b && b > 0.02 && a < 0.97) return false; } return true; }
  /** Light at a spot whose surface looks along n */
  light(x, y, z, nx, ny, nz) {
    const up = Math.abs(nz) > 0.9 ? [1, 0, 0] : [0, 0, 1]; let ax = up[1] * nz - up[2] * ny, ay = up[2] * nx - up[0] * nz, az = up[0] * ny - up[1] * nx; const l = Math.hypot(ax, ay, az); ax /= l; ay /= l; az /= l; const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax; x += nx * 0.03; y += ny * 0.03; z += nz * 0.03; let sky = 0, street = 0, open = 0, lamps = 0;
    for (const [u, v, w] of DOME) { const [k, t] = this.meet(x, y, z, ax * u + bx * v + nx * w, ay * u + by * v + ny * w, az * u + bz * v + nz * w); if (k === 1) sky++; else if (k === 2) street++; open += k ? 1 : Math.min(t / 1.4, 1); }
    for (const [X, Y, Z, k, r, all] of this.lamps) { const dx = X - x, dy = Y - y, dz = Z - z, q = dx * dx + dy * dy + dz * dz; if (q > r * r || (dz < 0 && !all)) continue; const d = Math.sqrt(q), f = Math.max((dx * nx + dy * ny + dz * nz) / d, 0); if (f <= 0) continue; const e = k * f * (all ? shaded(dz / d) : 0.25 + 0.75 * (dz / d)) * (1 - q / (r * r)) / (q * 0.45 + 0.35); if (e > 0.01 && this.free(x, y, z, X, Y, Z)) lamps += e; }
    const n = DOME.length; return [sky / n, street / n, open / n, lamps];
  }
  /** Works the light out, a few corners at a time; corners that lie close together and look the same way share theirs */
  *bake() {
    const n = this.v, L = (this.L = new Uint8Array(n * 4)), had = new Map(), { p, n: N } = this; for (let i = 0; i < n; i++) { let q = this.lit[i]; if (!q) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = N[i * 4] / 127, b = N[i * 4 + 1] / 127, c = N[i * 4 + 2] / 127, key = `${Math.round(x * 5)},${Math.round(y * 5)},${Math.round(z * 5)},${Math.round(a * 2)},${Math.round(b * 2)},${Math.round(c * 2)}`; q = had.get(key); if (!q) { had.set(key, (q = this.light(x, y, z, a, b, c))); if (had.size % 24 === 0) yield; } } for (let e = 0; e < 4; e++) L[i * 4 + e] = Math.min(255, Math.round(q[e] * (e === 3 ? 102 : 255))); } // lamps: up to 2.5
  }
}
