// Tools for rows of shops: boards with names, boxes that stand out over the pavement, windows with frames, shutters.
import { S, Solo } from '../solo/tools.js';
import { FORMS, pen } from './sheet.js';

export { S, FORMS };
/** Colour of the corners of a drawing that is paint on a wall: at night the lamps of the street light it. White corners make it a sign that shines by itself */
export const PAINT = '#000000';
const dark = (c, k = 0.55) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export class Row extends Solo {
  /** page: the sheet its boards are on */
  constructor(ground, page) { super(ground); this.page = page; }
  /** Height of the ground at u, v of the axes in use; `ground` always asks in the axes of the model */
  here(u, v = 0) { const [x, y, , a] = this.o, c = Math.cos(a), t = Math.sin(a); return this.ground(x + u * c - v * t, y + u * t + v * c); }
  /**
   * A board on the plane y, d thick. o.g: its colour; o.t: lines [text, x, y, w, h, colour, options] in shares of the board from its upper left corner;
   * o.draw(pen): what is drawn before the lines; o.px: pixels to a metre; o.edge: colour of its sides; o.paint: lit by the street alone, not by itself
   */
  board(x0, z0, x1, z1, y, { g = '#e9e9e6', t = [], draw, d = 0.12, px = 56, edge, name = '', paint = false } = {}) {
    const w = x1 - x0, h = z1 - z0, key = JSON.stringify([name, g, t, w.toFixed(2), h.toFixed(2)]), uv = this.page.room(key, w * px, h * px, (c, W, H) => { c.fillStyle = g; c.fillRect(-2, -2, W + 4, H + 4); const p = pen(c, W, H); draw?.(p); for (const [s, a, b, e, f, col, q] of t) p.text(s, a, b, e, f, col, q); });
    if (d > 0.02) this.box(x0, y - d, z0, x1, y, z1, edge ?? dark(g, 0.8), S.metal, 'lr'); return this.quad([x0, y - d - 0.004, z0], [x1, y - d - 0.004, z0], [x1, y - d - 0.004, z1], [x0, y - d - 0.004, z1], paint ? PAINT : '#ffffff', S.picture, uv);
  }
  /** Board that stands out from the wall at x, seen from both sides; reach: how far, gap: clear of the wall */
  blade(x, z0, z1, reach, o = {}, gap = 0.15, y = 0) { const p = [...this.o], t = o.thick ?? 0.16, put = (u, v, a) => this.at0(p, u, v, a); put(x + t / 2, y - gap - reach, Math.PI / 2); this.board(0, z0, reach, z1, 0, { ...o, d: 0.004 }); put(x - t / 2, y - gap, -Math.PI / 2); this.board(0, z0, reach, z1, 0, { ...o, d: 0.004 }); this.o = p; const e = o.edge ?? dark(o.g ?? '#e9e9e6', 0.8); this.box(x - t / 2, y - gap - reach, z0, x + t / 2, y - gap, z1, e, S.metal, 'fb'); this.box(x - 0.02, y - gap, z1 - 0.14, x + 0.02, y, z1 - 0.1, '#2b2d2f', S.metal); return this.box(x - 0.02, y - gap, z0 + 0.1, x + 0.02, y, z0 + 0.14, '#2b2d2f', S.metal); }
  /** Axes at u, v of the axes p, turned by a more */
  at0(p, u, v, a = 0) { const c = Math.cos(p[3]), s = Math.sin(p[3]); this.o = [p[0] + u * c - v * s, p[1] + u * s + v * c, p[2], p[3] + a]; return this; }
  /** Window: opening with frames; n panes, one row or, with `sub` (share of the height), two; col: frame; pane: colour of plain dark glass without a mirrored sky; glass: tint of the glass, for a pale one looks milky */
  window(x0, z0, x1, z1, y, { n = 2, sub = 0, col = '#e8e8e6', t = 0.06, m = S.glass, deep = 0.05, sill = false, pane = '', glass = col } = {}) {
    const zs = z0 + (z1 - z0) * sub; if (pane) { this.sheet(x0, z0, x1, z1, y, pane, S.gloss); if (sub) this.box(x0, y - deep, zs - t / 2, x1, y, zs + t / 2, col, S.metal, 'l'); } else if (sub) { this.glaze(x0, z0, x1, zs, y, n, 1, glass, m); this.glaze(x0, zs, x1, z1, y, n, 1, glass, m); this.box(x0, y - deep, zs - t / 2, x1, y, zs + t / 2, col, S.metal, 'l'); } else this.glaze(x0, z0, x1, z1, y, n, 1, glass, m);
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, a = i ? (i === n ? -t : -t / 2) : 0; this.box(x + a, y - deep, z0, x + a + t, y, z1, col, S.metal, 'l'); } this.box(x0, y - deep, z0, x1, y, z0 + t, col, S.metal, 'l'); this.box(x0, y - deep, z1 - t, x1, y, z1, col, S.metal, 'l'); if (sill) this.box(x0 - 0.05, y - deep - 0.1, z0 - 0.05, x1 + 0.05, y, z0, col, S.metal, 'l'); return this;
  }
  /** Front of a shop between x0 and x1: glass from the floor to z1, n bays, a door in bay `door`; col: frame */
  shop(x0, z0, x1, z1, y, { n = 3, door = 1, col = '#1d1f21', stall = 0, sc = '#6d6a64' } = {}) {
    const w = (x1 - x0) / n, t = 0.07, top = Math.min(z0 + 2.25, z1 - 0.1); if (stall) this.box(x0, y - 0.06, z0 - 0.4, x1, y, z0 + stall, sc, S.metal, 'l'); this.glaze(x0, z0 - (stall ? -stall : 0.05), x1, z1, y, n, 1, col, S.shop);
    for (let i = 0; i <= n; i++) this.box(x0 + i * w - t / 2, y - 0.07, z0 - 0.06, x0 + i * w + t / 2, y, z1, col, S.metal, 'l'); this.box(x0, y - 0.075, z0 - 0.08, x1, y, z0 + 0.03, col, S.metal, 'l'); this.box(x0, y - 0.07, z1 - t, x1, y, z1, col, S.metal, 'l'); if (door >= 0) { const a = x0 + door * w; this.box(a, y - 0.08, top - t, a + w, y, top, col, S.metal, 'l'); for (const x of [a + t, a + w - 2 * t]) this.box(x, y - 0.1, z0, x + t, y - 0.02, top, col, S.metal, 'l'); this.tube([[a + w * 0.74, y - 0.12, z0 + 0.85], [a + w * 0.74, y - 0.12, z0 + 1.35]], 0.018, 5, '#c9cccd', S.metal); } return this;
  }
  /** Roller shutter, let down */
  shutter(x0, z0, x1, z1, y, col = '#a9a8a2') { return this.sheet(x0, z0, x1, z1, y, col, S.slat); }
  /** Air conditioner on the wall */
  cooler(x, z, y = 0, col = '#dcdcd8') { this.box(x - 0.42, y - 0.42, z, x + 0.42, y - 0.12, z + 0.58, col, S.metal); const c = x - 0.1, r = 0.22, P = Array.from({ length: 10 }, (_, i) => [c + Math.cos(i * 0.6283) * r, z + 0.29 + Math.sin(i * 0.6283) * r]); this.poly(P, y - 0.425, '#3a3d3f', S.metal); for (const s of [-0.3, 0.3]) this.box(x + s - 0.02, y - 0.4, z - 0.05, x + s + 0.02, y, z, '#8b8d8d', S.metal); return this; }
  /** Small floodlights on arms over a board */
  spots(x0, x1, z, n, y = 0, reach = 0.55) { for (let i = 0; i < n; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / n; this.tube([[x, y, z], [x, y - reach, z + 0.22]], 0.014, 4, '#2a2c2e', S.metal); this.box(x - 0.09, y - reach - 0.08, z + 0.16, x + 0.09, y - reach + 0.06, z + 0.24, '#26282a', S.metal); } return this; }
  /** Steps down to the pavement in front of a door */
  steps(x0, x1, z, y, n = 2, col = '#a5a199') { const low = Math.min(this.here(x0, y - 0.4 * n), this.here(x1, y - 0.4 * n)) - 0.4; for (let i = 0; i < n; i++) this.box(x0, y - 0.35 * (i + 1), low, x1, y - 0.35 * i, z - i * 0.15, col, S.plaster, 'ld'); return this; }
}
