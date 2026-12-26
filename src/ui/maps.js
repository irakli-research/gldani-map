// Maps laid over the ground: city plan, land use, land cover, hazards, slope, soil, residents, and the plots of the construction panel.
// Each is drawn once on a canvas that covers the board and then lies on the terrain as a texture.
import * as THREE from 'three';
import { tier } from '../gfx/common.js';
import { clamp } from '../util.js';
import { Ribbon } from '../world/overlay.js';

export const MAPS = ['zoning', 'landuse', 'cover', 'hazard', 'slope', 'soil', 'people', 'street', 'limits'];
const RAMP = ['#f3e9cf', '#f2c48d', '#e58a6a', '#b8506f', '#6d2f6e', '#33204f'], rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), ramp = (v) => { const k = clamp(v) * (RAMP.length - 1), i = Math.min(Math.floor(k), RAMP.length - 2), a = rgb(RAMP[i]), b = rgb(RAMP[i + 1]); return a.map((q, j) => Math.round(q + (b[j] - q) * (k - i))); };
export const PLOT = { room: '#2f9e6e', reserve: '#d2603a', next: '#3b7fa3', centre: '#a4508f' };
const inRing = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const b = r[i + 1], q = r[j + 1]; if (b > y !== q > y && x < ((r[j] - r[i]) * (y - b)) / (q - b) + r[i]) c = !c; } return c; };

export class Maps {
  constructor(app) { this.app = app; this.m = app.d.meta; this.D = {}; this.k = tier.fine ? 0.5 : 0.34; this.view = 0; this.only = null; }
  /** Fetches a map the first time it is asked for */
  async load(k) { if (this.D[k]) return this.D[k]; if (k === 'people') return (this.D[k] = this.people()); const r = await fetch(`./data/layers/${k}.json`); if (!r.ok) throw new Error(`${k}: ${r.status}`); const o = await r.json(); for (const s of o.shapes || []) { const R = s[1]; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < R.length; i += 2) { a = Math.min(a, R[i]); c = Math.max(c, R[i]); b = Math.min(b, R[i + 1]); d = Math.max(d, R[i + 1]); } s.box = [a, b, c, d]; } return (this.D[k] = o); }
  people() { const g = this.app.facts.grids, q = g.people, v = q.data.flat().filter((x) => x > 0).sort((a, b) => a - b); return { people: q, rows: g.rows, cols: g.cols, step: g.step_m, hi: v[Math.floor(v.length * 0.98)], classes: [], src: q.src }; }
  /** The classes that the legend lists now */
  classes(k) { const o = this.D[k]; return !o ? [] : o.views ? o.views[this.view].classes : o.classes; }

  canvas() { const { m, k } = this, c = (this.cv ??= document.createElement('canvas')), W = Math.round((m.x1 - m.x0) * k), H = Math.round((m.y1 - m.y0) * k); c.width = W; c.height = H; const g = c.getContext('2d'); g.setTransform(k, 0, 0, -k, -m.x0 * k, m.y1 * k); return g; }
  texture() { const t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; this.tex?.dispose(); return (this.tex = t); }
  /** Diagonal stripes, in metres */
  hatch(g, col, gap = 14, wide = 4) { const k = this.k, c = document.createElement('canvas'), n = (c.width = c.height = Math.max(4, Math.round(gap * k))), h = c.getContext('2d'); h.strokeStyle = col; h.lineWidth = Math.max(1, wide * k); for (const d of [-n, 0, n]) { h.beginPath(); h.moveTo(d - 2, n + 2); h.lineTo(d + n + 2, -2); h.stroke(); } const p = g.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix([1 / k, 0, 0, 1 / k, 0, 0])); return p; }
  path(g, rings, s = 0.5) { g.beginPath(); for (const r of rings) { for (let i = 0; i < r.length; i += 2) i ? g.lineTo(r[i] * s, r[i + 1] * s) : g.moveTo(r[0] * s, r[1] * s); g.closePath(); } }

  /** Lanes and parking bays lie on the ground as ribbons, sharp from any distance; without a name they are taken away */
  trace(k) {
    const o = this.D[k]?.lines ? this.D[k] : null; if (!o && !this.rib) return; const { w, d } = this.app; this.rib ??= new Map(); for (const r of this.rib.values()) r.set(null); if (!o) return;
    o.classes.forEach((c, i) => { const r = this.rib.get(i) || this.rib.set(i, new Ribbon(w.e, d.ground)).get(i), L = o.lines.filter((l) => l[0] === i), park = c.cars != null; r.set(L.map((l) => { const p = []; for (let j = 0; j < l[2].length; j += 2) p.push([l[2][j] / 2, l[2][j + 1] / 2]); return p; }), { color: c.color, width: park ? 2.8 : L[0]?.[1], px: park ? 7 : 5.5, flow: c.code === 'bike_plan' ? 2 : 0, alpha: !this.only || this.only === c.code ? 0.95 : 0.12, step: 6 }); });
  }
  /** Paints a map; `only` keeps one class bright and the rest faint */
  draw(k) {
    const o = this.D[k], C = this.classes(k), g = this.canvas(), on = (i) => !this.only || C[i].code === this.only; if (!o || o.lines) return null;
    if (o.people) { const c = document.createElement('canvas'), { rows, cols } = o; c.width = cols; c.height = rows; const h = c.getContext('2d'), I = h.createImageData(cols, rows); for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) { const v = o.people.data[r][q] || 0, i = (r * cols + q) * 4, [a, b, d] = ramp(Math.sqrt(v / o.hi)); I.data.set([a, b, d, v > 0 ? 255 : 0], i); } h.putImageData(I, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, this.cv.width, this.cv.height); return this.texture(); }
    const grid = o.views ? { ...o.grid, rows: o.views[this.view].rows } : o.grid; if (grid) { const { m } = this, q = this.k, { o: O, u, v, rows } = grid; g.setTransform(u[0] * q, -u[1] * q, v[0] * q, -v[1] * q, (O[0] - m.x0) * q, (m.y1 - O[1]) * q); C.forEach((c, i) => { g.fillStyle = c.color; g.globalAlpha = on(i) ? 1 : 0.16; const ch = String.fromCharCode(97 + i); rows.forEach((r, y) => { for (let x = r.indexOf(ch); x >= 0; ) { let e = x + 1; while (r[e] === ch) e++; g.fillRect(x - 0.02, y - 0.02, e - x + 0.04, 1.04); x = r.indexOf(ch, e); } }); }); }
    for (const [i, ...R] of o.shapes || []) { this.path(g, R); g.globalAlpha = on(i) ? 1 : 0.14; g.fillStyle = C[i].color; g.fill('evenodd'); if (k !== 'soil') { g.lineWidth = 1.2 / this.k / 1.4; g.strokeStyle = on(i) ? 'rgb(255 255 255 / .75)' : 'rgb(255 255 255 / .3)'; g.stroke(); } } g.globalAlpha = 1;
    if (o.over) { g.fillStyle = this.hatch(g, '#7a1c22', 16, 3.4); g.strokeStyle = '#7a1c22'; g.lineWidth = 3; for (const R of o.over) { this.path(g, R); g.fill('evenodd'); g.stroke(); } } if (o.rock) { g.fillStyle = this.hatch(g, '#4d4a47', 9, 3); for (const R of o.rock) { this.path(g, R); g.fill('evenodd'); } } return this.texture();
  }
  /** The plots of the construction panel */
  plots(list) {
    const g = this.canvas(); for (const a of list) { const c = a.color || PLOT[a.kind], on = a.on; this.path(g, [a.ring.flat()], 1); if (a.kind === 'room' || a.kind === 'work') { g.globalAlpha = a.kind === 'work' ? (on ? 0.3 : 0.24) : on ? 0.55 : 0.42; g.fillStyle = c; g.fill(); } else { if (a.kind === 'centre' && !on) continue; g.globalAlpha = on ? 0.5 : 0.26; g.fillStyle = this.hatch(g, c, 26, 7); g.fill(); } g.globalAlpha = 1; g.strokeStyle = c; g.lineWidth = 3; g.lineJoin = 'round'; if (!on && (a.kind === 'room' || a.kind === 'work')) g.stroke(); } return this.texture();
  }
  /** What a map says about a spot: its class, and the measured values where there are any */
  at(k, x, y) {
    const o = this.D[k]; if (!o) return null; if (o.people) { const m = this.m, c = Math.floor(((x - m.x0) / (m.x1 - m.x0)) * o.cols), r = Math.floor(((m.y1 - y) / (m.y1 - m.y0)) * o.rows); return { people: o.people.data[r]?.[c] || 0 }; }
    if (o.lines) { let m = 9, hit = null; for (const l of o.lines) if (!this.only || this.only === o.classes[l[0]].code) for (let i = 2, p = l[2]; i < p.length; i += 2) { const ax = p[i - 2] / 2, ay = p[i - 1] / 2, ux = p[i] / 2 - ax, uy = p[i + 1] / 2 - ay, q = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)), D = Math.hypot(x - ax - ux * q, y - ay - uy * q) - (l[4] != null ? 1 : 0); if (D < m) { m = D; hit = l; } } return hit && { c: o.classes[hit[0]], place: hit[3], cars: hit[4] }; }
    if (o.grid) { const { o: O, u, v } = o.grid, rows = o.views ? o.views[this.view].rows : o.grid.rows, a = x - O[0], b = y - O[1], d = u[0] * v[1] - u[1] * v[0], c = Math.floor((a * v[1] - b * v[0]) / d), r = Math.floor((u[0] * b - u[1] * a) / d), q = rows[r]?.charCodeAt(c); return q >= 97 ? { c: this.classes(k)[q - 97] } : null; }
    const X = x * 2, Y = y * 2, i = o.shapes.findIndex((s) => { const b = s.box; return X >= b[0] && X <= b[2] && Y >= b[1] && Y <= b[3] && inRing(s[1], X, Y) && !s.slice(2).some((h) => inRing(h, X, Y)); }), over = o.over?.some((R) => inRing(R[0], X, Y) && !R.slice(1).some((h) => inRing(h, X, Y))); return i < 0 && !over ? null : { c: i < 0 ? null : o.classes[o.shapes[i][0]], v: o.values?.[i], over };
  }
}
export const rampCss = `linear-gradient(90deg, ${RAMP.join(', ')})`;
