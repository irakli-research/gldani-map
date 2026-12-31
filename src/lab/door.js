// Find my door: the way to one entrance of one block, a beacon over it, a link and a QR code that bring anyone there.
import { btn, figures, h, note, num, range, rows } from '../ui/bits.js';
import { el } from '../util.js';
import { Ribbon } from '../world/overlay.js';
import { Pile, lin } from './gl.js';
import { qr } from './qr.js';
import { doorway, walks } from './way.js';
import { acts, chips, copy, how, page } from './kit.js';

const TONE = '#17a56b', FIRST = [293014949, 5];

/** The link to a door: OpenStreetMap's number of the block, the entrance, and the floor if one is chosen */
export const doorLink = (b, no, fl, lang) => `${page()}#door=${b.osm}.${no}${fl ? `.${fl}` : ''}${lang === 'en' ? '&lang=en' : ''}`;
export const readDoor = (s) => { const m = /^(\d+)\.(\d+)(?:\.(\d+))?$/.exec(s || ''); return m && { osm: +m[1], no: +m[2], fl: +m[3] || 0 }; };

export class Door {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.b = null; this.no = 1; this.fl = 0; }
  get gate() { return this.b?.info.gates?.find((g) => g[2] === this.no) || this.b?.info.gates?.[0]; }
  spot() { const b = this.find(FIRST[0]); return { x: b.cx, y: b.cy }; }
  find(osm) { return this.app.w.model.list.find((q) => +q.osm === osm); }
  open(arg) { const { app } = this, q = readDoor(arg), b = q && this.find(q.osm); this.line ??= new Ribbon(app.w.e, app.d.ground); if (b?.info?.gates?.length) { this.b = b; this.no = q.no; this.fl = Math.min(q.fl, b.floors); } else if (!this.b) { this.b = this.find(FIRST[0]); this.no = FIRST[1]; } this.linked = !!b; this.set(true); }
  close() { this.line?.set(null); this.moving = false; }
  async set(fly) {
    const { app, lab, b } = this, g = this.gate; if (!g) return; this.no = g[2]; const [x, y] = g, z = app.w.gz(x, y), R = b.rings[0]; let n = [0, 1], D = 1e9; R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(Math.max(((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / (L * L), 0), 1), d = Math.hypot(x - p[0] - (q[0] - p[0]) * t, y - p[1] - (q[1] - p[1]) * t); if (d < D) { D = d; n = [(q[1] - p[1]) / L, (p[0] - q[0]) / L]; } }); this.n = n;
    const P = new Pile(), c = lin(TONE), H = b.h + 26, px = x + n[0] * 1.6, py = y + n[1] * 1.6; for (const a of [0, 1, 2]) { const u = [Math.cos((a * Math.PI) / 3) * 0.9, Math.sin((a * Math.PI) / 3) * 0.9], k = P.v; P.quad([[px - u[0], py - u[1], z], [px + u[0], py + u[1], z], [px + u[0], py + u[1], z + H], [px - u[0], py - u[1], z + H]], [n[0], n[1], 0], [...c, 0.5]); P.c[(k + 2) * 4 + 3] = P.c[(k + 3) * 4 + 3] = 0; } lab.paper.put('beam', P, 'glow');
    const F = new Pile(); if (this.fl) { const f0 = b.zg + (b.plinth || 0) + (this.fl - 1) * b.fh, ux = -n[1], uy = n[0], q = (s, h_) => [x + n[0] * 1.3 + ux * s * 7, y + n[1] * 1.3 + uy * s * 7, f0 + h_]; F.quad([q(-1, 0.1), q(1, 0.1), q(1, b.fh - 0.1), q(-1, b.fh - 0.1)], [n[0], n[1], 0], [...lin('#ffb22e'), 0.62], [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0]]); } lab.paper.put('floor', F, 'wall'); app.ring.set([px, py], TONE, 3.2);
    this.way = null; try { const w = await walks(app.d.meta); if (lab.one !== this) return; this.way = doorway(w, [px, py]); } catch (e) { console.warn('door', e); } this.line.set(this.way ? [this.way.line] : null, { color: TONE, width: 2.2, px: 5, flow: 1 }); this.moving = !!this.way;
    if (fly) { const s = this.way?.line[0] || [px, py], far = Math.hypot(s[0] - px, s[1] - py), az = (Math.atan2(n[0], n[1]) * 180) / Math.PI; app.rig.to({ x: px + (s[0] - px) * 0.35, y: py + (s[1] - py) * 0.35, dist: Math.max(150, Math.min(far * 1.7 + 70, 420)), el: 33, az: az + 24 }, 1300); } lab.fresh(); app.ui.panel(!!fly);
  }
  /** The plate for the wall beside a door, 1200 by 1600 */
  plate(link) {
    const c = el('canvas', { class: 'lb-plate', width: '1200', height: '1600' }), g = c.getContext('2d'), w = this.lab.w, d = w.door_, M = qr(link), s = Math.floor(860 / M.length), o = (1200 - s * M.length) / 2, font = getComputedStyle(document.body).fontFamily; g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 1600); g.fillStyle = '#0d5a3c'; g.fillRect(0, 0, 1200, 400); g.fillStyle = '#fff'; g.textBaseline = 'alphabetic';
    const fit = (t, x, y, size, weight, wide) => { do { g.font = `${weight} ${size}px ${font}`; size -= 4; } while (g.measureText(t).width > wide && size > 20); g.fillText(t, x, y); }, cap = (t) => t[0].toUpperCase() + t.slice(1); g.globalAlpha = 0.8; fit([d.plate, this.b.md && this.app.t.md(this.app.d.md[this.b.md - 1].ka)].filter(Boolean).join(', '), 80, 118, 46, 500, 1040); g.globalAlpha = 1; fit(this.lab.name(this.b), 80, 232, 104, 600, 1040); fit(cap(w.gate(this.no)), 80, 334, 78, 400, 1040);
    g.fillStyle = '#101314'; M.forEach((r, i) => r.forEach((v, j) => v && g.fillRect(o + j * s, 470 + i * s, s, s))); g.fillStyle = '#4b5559'; g.textAlign = 'center'; fit(d.scan, 600, 1452, 44, 500, 1060); g.fillStyle = '#7b868b'; fit(link.replace(/^https:\/\//, ''), 600, 1522, 30, 400, 1060); return c;
  }
  panel(w, all) {
    const { app, b } = this, G = b?.info.gates || [], link = doorLink(b, this.no, this.fl, app.s.lang), c = this.plate(link), P = [b.cx, b.cy], stop = app.d.stops.map((s) => ({ s, d: Math.hypot(s[3] - this.gate[0], s[4] - this.gate[1]) })).sort((p, q) => p.d - q.d)[0]; void P;
    return [this.linked ? null : note(w.lead), h(this.lab.where(b)), G.length > 1 ? chips(G.map((g) => num(g[2])), G.findIndex((g) => g[2] === this.no), (i) => { this.no = G[i][2]; this.set(true); }, w.which) : null, figures([[this.way ? num(Math.round(this.way.len / 5) * 5) : null, w.walk, 1], [num(b.floors), w.fl]]), this.gate[3] ? note(`${w.back}.`) : null, range(w.floor, this.fl, 0, b.floors, 1, (v) => (v ? num(v) : w.noFl), (v) => { this.fl = v; clearTimeout(this.wait); this.wait = setTimeout(() => this.lab.one === this && this.set(false), 220); }), rows([[w.near, stop && w.stop(app.ka ? stop.s[1] : stop.s[2] || stop.s[1], num(Math.round(stop.d / 10) * 10))]]), c,
      acts(true, btn(w.copy, () => copy(app, link, w.copied), { class: 'btn main' }), btn(w.save, () => c.toBlob((f) => { const a = el('a', { href: URL.createObjectURL(f), download: `gldani-door-${b.num || b.osm}-${this.no}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }), { class: 'btn' })), how(app, all, w.howT, ['osm'])];
  }
  tick(dt, calm) { return this.moving && !calm; }
  tap(h) { const b = h.b; if (!b) return true; if (!b.info?.gates?.length) { this.app.ui.toast(this.lab.w.door_.none); return true; } const near = b.info.gates.map((g) => [Math.hypot(g[0] - h.x, g[1] - h.y), g[2]]).sort((p, q) => p[0] - q[0])[0]; this.b = b; this.no = near[1]; this.fl = 0; this.linked = false; this.set(true); return true; }
  signs() { return (this.b?.info.gates || []).map((g) => ({ id: `dr${g[2]}`, x: g[0], y: g[1], icon: 'house', color: TONE, text: g[2] === this.no ? `${this.app.no(this.b.num || '')}${this.b.num ? ', ' : ''}${this.lab.w.gate(num(g[2]))}` : num(g[2]), on: g[2] === this.no, hit: { lab: g[2] } })); }
  hit(no) { this.no = no; this.set(true); }
  link(q) { if (!this.b) return; q.delete('idea'); q.set('door', `${this.b.osm}.${this.no}${this.fl ? `.${this.fl}` : ''}`); }
}
