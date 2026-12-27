// Tools for buildings drawn one by one after street photographs: gabled roofs, arches and arcades on top of what the buildings by the mall use.
import { Block, S as BASE } from '../vekua/block.js';

export const S = BASE;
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
  /** Plain cross of iron */
  cross(x, y, z, h, col = '#1d1e20') { const t = h * 0.045; this.box(x - t, y - t, z, x + t, y + t, z + h, col, S.metal); this.box(x - h * 0.3, y - t, z + h * 0.56, x + h * 0.3, y + t, z + h * 0.56 + 2 * t, col, S.metal); return this; }
}
