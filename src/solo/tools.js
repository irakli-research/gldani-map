// Tools for buildings drawn one by one after street photographs: gabled roofs, arches and arcades on top of what the buildings by the mall use.
import { Block, S as BASE } from '../vekua/block.js';
import { size, tile } from './sheet.js';

/** Surfaces: those of the other buildings and, after them, courses of travertine, square panels and render without joints */
export const S = { ...BASE, course: 30, panel: 31, plaster: 32 };
const minus = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export class Solo extends Block {
  /** Axes for everything that follows: a spot, a height and a turn within the axes of the building */
  from(x = 0, y = 0, z = 0, a = 0) { this.base = [x, y, z, a]; return this.at(); }
  at(x = 0, y = 0, z = 0, a = 0) { const [X, Y, Z, A] = this.base ?? [0, 0, 0, 0], c = Math.cos(A), s = Math.sin(A); return super.at(X + x * c - y * s, Y + x * s + y * c, Z + z, A + a); }
  /** Outline of a wall w wide from z0 to z1 with an arched opening from a to b that springs at zs; the opening stands on z0 */
  portal(w, z0, z1, a, b, zs, y, col, m) { return this.poly([[0, z0], [a, z0], ...this.arc(a, b, zs), [b, z0], [w, z0], [w, z1], [0, z1]], y, col, m); }
  /** Points of a round arch from a to b, left to right */
  arc(a, b, zs, n = 8, r = 0) { const c = (a + b) / 2, R = (b - a) / 2 + r; return Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * (1 - i / n); return [c + Math.cos(t) * R, zs + Math.sin(t) * R]; }); }
  /** The inside of such an opening, d deep */
  reveal(a, b, z0, zs, y, d, col, m) { const P = [[a, z0], ...this.arc(a, b, zs), [b, z0]]; this.deep(1); for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]]; this.quad([p[0], y, p[1]], [q[0], y, q[1]], [q[0], y + d, q[1]], [p[0], y + d, p[1]], col, m); } return this.deep(); }
  /** Narrow arched window with a raised frame on a wall: middle x, sill, width, height of the straight part */
  slit(x, z, w, h, col, m, pane = '#14161a') { const a = x - w / 2, b = x + w / 2, f = 0.22, O = [[a - f, z - f], [b + f, z - f], ...this.arc(a, b, z + h, 8, f).reverse()], I = [[a, z], [b, z], ...this.arc(a, b, z + h).reverse()]; this.plate(O, 0, 0.07, col, m); this.poly(I, -0.078, pane, S.metal); return this; }
  /** Two slopes of a gabled roof over a hall from y0 to y1 with half width w, eaves and ridge, how far it stands over; col: left and right */
  gable(x, y0, y1, w, ze, zr, over, col, m = S.tile, edge = '#8d7a63') { const k = (zr - ze) / w, W = w + over, z = ze - over * k, L = Math.hypot(W, zr - z); [-1, 1].forEach((s, i) => { this.quad([x + s * W, y0 - over, z], [x + s * W, y1 + over, z], [x, y1 + over, zr], [x, y0 - over, zr], col[i], m, [[y0, 0], [y1, 0], [y1, L], [y0, L]]); this.deep(1); this.quad([x + s * W, y0 - over, z - 0.14], [x + s * W, y1 + over, z - 0.14], [x, y1 + over, zr - 0.14], [x, y0 - over, zr - 0.14], edge); this.deep(); this.quad([x + s * W, y0 - over, z - 0.14], [x + s * W, y1 + over, z - 0.14], [x + s * W, y1 + over, z], [x + s * W, y0 - over, z], edge); for (const y of [y0 - over, y1 + over]) this.quad([x + s * W, y, z - 0.14], [x, y, zr - 0.14], [x, y, zr], [x + s * W, y, z], edge); }); return this; }
  tile(name) { return tile(name); }
  size(name) { return size(name); }
  /** A picture or a word from the sheet, lower left corner at x, z, d before the plane y; letters get some thickness */
  sign(name, x, z, y, col = '#ffffff', { k = 1, m = S.letter, thick = 0.16, d = 0.02 } = {}) { const [w, h] = size(name).map((v) => v * k); return this.picture(name, x, z, x + w, z + h, y, col, { m, thick, d }); }
  picture(name, x0, z0, x1, z1, y, col = '#ffffff', { m = S.picture, thick = 0, d = 0.02 } = {}) { const uv = tile(name), q = (e, c) => this.quad([x0, y - e, z0], [x1, y - e, z0], [x1, y - e, z1], [x0, y - e, z1], c, m, uv), low = '#' + [1, 3, 5].map((i) => Math.round(parseInt(col.slice(i, i + 2), 16) * 0.5).toString(16).padStart(2, '0')).join(''); if (m === S.letter && thick) for (const t of [0, 0.35, 0.7]) q(d + thick * t, low); return q(d + (m === S.letter ? thick : 0), col); }
  /** Beam with a square section from a to b: w wide along the wall, d deep; its ends are cut level when it is steep */
  beam(a, b, w, d, col, m = 0) { const t = unit(minus(b, a)), side = [1, 0, 0].map((v, i) => v - t[0] * t[i]), u = unit(side), v = cross(t, u), P = (p, i) => { const s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i]; return p.map((q, e) => q + (u[e] * s[0] * w) / 2 + (v[e] * s[1] * d) / 2); }, L = Math.hypot(...minus(b, a)); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, l = i % 2 ? d : w, A = P(a, i), B = P(a, j), C = P(b, j), D = P(b, i), n = unit(cross(minus(B, A), minus(D, A))), mid = A.map((q, e) => (q + C[e]) / 2 - (a[e] + b[e]) / 2), out = n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] > 0; const uv = [[0, 0], [l, 0], [l, L], [0, L]]; out ? this.quad(A, B, C, D, col, m, uv) : this.quad(B, A, D, C, col, m, uv); } return this; }
  /** Wall from x0 to x1 and z0 to z1 with rectangular openings [x0, z0, x1, z1]; each opening gets its reveal, d deep */
  holed(x0, z0, x1, z1, cut, y, d, col, m, inner = col) { this.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, col, m, cut.map(([a, b, c, e]) => [[a, b], [a, e], [c, e], [c, b]])); this.deep(1); for (const [a, b, c, e] of cut) { this.quad([a, y, b], [a, y + d, b], [a, y + d, e], [a, y, e], inner, m); this.quad([c, y + d, b], [c, y, b], [c, y, e], [c, y + d, e], inner, m); this.quad([a, y, b], [c, y, b], [c, y + d, b], [a, y + d, b], inner, m); this.quad([a, y + d, e], [c, y + d, e], [c, y, e], [a, y, e], inner, m); } return this.deep(); }
  /** Plain cross of iron */
  cross(x, y, z, h, col = '#1d1e20') { const t = h * 0.045; this.box(x - t, y - t, z, x + t, y + t, z + h, col, S.metal); this.box(x - h * 0.3, y - t, z + h * 0.56, x + h * 0.3, y + t, z + h * 0.56 + 2 * t, col, S.metal); return this; }
}
