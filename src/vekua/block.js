// Tools for the three buildings between Khizanishvili and Vekua streets: the walls and panes of the buildings by the mall, with letters from their own sheet.
import { Front, S as BASE } from '../mall/front.js';
import { size, tile } from './sheet.js';

/** Surfaces: those of the mall and, after them, thin-lined cladding, coloured panels, ribbed roof, glass with a truss behind it, square panels, painted panels, corrugated roof, clear glass */
export const S = { ...BASE, clad: 22, side: 23, rib: 24, truss: 25, square: 26, gloss: 27, sheet: 28, clear: 29 };
const dark = (c) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.5).toString(16).padStart(2, '0')).join('');

export class Block extends Front {
  tile(name) { return tile(name); }
  /** Upright piece across x, from y0 to y1 */
  side(y0, z0, y1, z1, x, col, m = 0) { return this.quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1], col, m, [[y0, z0], [y1, z0], [y1, z1], [y0, z1]]); }
  /** Letters or a picture from the sheet, lower left corner at x, z in the plane y; letters get some thickness */
  sign(name, x, z, y, col = '#ffffff', { k = 1, m = S.letter, thick = 0.16 } = {}) { const [w, h] = size(name).map((v) => v * k), uv = tile(name), q = (d, c) => this.quad([x, y - d, z], [x + w, y - d, z], [x + w, y - d, z + h], [x, y - d, z + h], c, m, uv); if (m === S.letter && thick) for (const t of [0, 0.35, 0.7]) q(thick * t, dark(col)); return q(m === S.letter ? thick : 0, col); }
  /** A poster in a thin frame, fitted between x0 and x1 */
  poster(name, x0, z0, x1, z1, y, frame = '#1d1e20') { this.box(x0, y - 0.09, z0, x1, y, z1, frame, S.metal); const uv = tile(name), a = 0.07; return this.quad([x0 + a, y - 0.1, z0 + a], [x1 - a, y - 0.1, z0 + a], [x1 - a, y - 0.1, z1 - a], [x0 + a, y - 0.1, z1 - a], '#ffffff', S.picture, uv); }
  /** Light steel lattice that carries letters: uprights in two rows, rails, braces */
  lattice(x0, x1, z0, z1, y, d, step, rails, col = '#8f9599', r = 0.045) {
    const n = Math.round((x1 - x0) / step), t = (P, k = r) => this.tube(P, k, 4, col, S.metal);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; t([[x, y, z0], [x, y, z1]]); t([[x, y + d, z0], [x, y + d, z1 - 0.3]]); for (let j = 0; j < rails; j++) { const a = z0 + ((z1 - z0) * j) / rails, b = z0 + ((z1 - z0) * (j + 1)) / rails; t([[x, y + (j % 2 ? d : 0), a], [x, y + (j % 2 ? 0 : d), b - (j === rails - 1 ? 0.3 : 0)]], r * 0.7); } }
    for (let j = 1; j <= rails; j++) { const z = z0 + ((z1 - z0) * j) / rails; t([[x0, y, z], [x1, y, z]], r * 0.85); if (j < rails) t([[x0, y + d, z], [x1, y + d, z]], r * 0.7); } return this;
  }
  /** Lamp of a car park, 6 m high with two arms, at a spot in the axes of the building */
  lamp(x, y) { const G = '#a9adb0', E = '#b5b9bb'; this.at(x, y, this.ground(x, y)); this.pole(0, 0, -0.3, 6, 0.085, 0.055, 8, G, S.metal); this.box(-0.16, -0.16, -0.2, 0.16, 0.16, 0.25, '#8d9093', S.metal, 'd'); for (const s of [-1, 1]) { this.tube([[0, 0, 5.9], [s * 0.35, 0, 6.15], [s * 0.8, 0, 6.28]], 0.035, 5, G, S.metal); this.box(s > 0 ? 0.7 : -1.45, -0.17, 6.24, s > 0 ? 1.45 : -0.7, 0.17, 6.36, E, S.metal, 'd'); this.quad([s * 0.8, -0.13, 6.235], [s * 0.8, 0.13, 6.235], [s * 1.4, 0.13, 6.235], [s * 1.4, -0.13, 6.235], '#ffffff', S.lamp); } return this; }
  /** Round post */
  post(x, y, z0, z1, r, col, m = S.metal, n = 8) { return this.pole(x, y, z0, z1, r, r, n, col, m); }
  /** Flag on a pole, as if a light wind held it: a few bent pieces */
  flag(name, x, y, z, w, h) { const uv = tile(name), n = 6, q = (i) => [x + (w * i) / n * 0.93, y + Math.sin(i * 1.05) * 0.09 * (i / n + 0.3), -0.05 * w * (i / n) ** 2]; for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1), s = (t) => uv[0][0] + (uv[1][0] - uv[0][0]) * t; this.quad([a[0], a[1], z + a[2]], [b[0], b[1], z + b[2]], [b[0], b[1], z + h + b[2]], [a[0], a[1], z + h + a[2]], '#ffffff', S.picture, [[s(i / n), uv[0][1]], [s((i + 1) / n), uv[0][1]], [s((i + 1) / n), uv[2][1]], [s(i / n), uv[2][1]]]); } return this; }
}
