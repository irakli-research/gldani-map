// Thematic colours: what each building or patch of ground is painted with, and the legend that explains it.
import { hex, clamp } from '../util.js';
import { MAPS } from './maps.js';
import { ghosts, plots, YEARS, era } from './growth.js';
import { TO, home } from './reach.js';
import { outlookColour, outlookGhosts } from './outlook.js';
import { careColour } from './care.js';

const SEQ = ['#d8e6ea', '#a9cbd6', '#6fa9bf', '#3b7fa3', '#1f5583', '#122f5a'], FAR = ['#2c7a56', '#83b266', '#ecd674', '#e8964b', '#bd4530'], CATS = { 'P9-slab': '#2f6db3', 'P9-stepped': '#58a6c9', 'P9-angled': '#7f7fc4', 'P9-point': '#a56fb0', 'T16-75': '#c8542f', 'T16-96': '#e39a3b', 'T16-64': '#8c3b4a', 'Monolit-1': '#5d8a3a', 'NS-77': '#8f7a3a' }, LOCAL = { kav: '#c8542f', cze: '#2f6db3', mos: '#e0a73a', lvo: '#4f9a5b', '?': '#8d979c' };
const USE = ['#8d979c', '#4b80b8', '#c99b5a', '#9b9488', '#d6b02f', '#e2853a', '#8a5fa8', '#c3477f', '#6d7780', '#cc3b3b', '#2f8f86', '#b5b5ae', '#d8773f', '#7a848a'];
export const MD_COLORS = ['#c8542f', '#3b7fa3', '#e0a73a', '#4f9a5b', '#8a5fa8', '#d1698c', '#2f8f86', '#b5763a', '#5b6fc0', '#9aa83a'];

export class Paint {
  constructor(app) {
    this.app = app; this.tex = {}; this.only = null; // the colour of the one class of a legend that is shown alone
  }
  year(b) { const i = b.info; return i?.y0 ? (i.y0 + (i.y1 || i.y0)) / 2 : i?.year || null; }
  /** id -> {f: building -> colour or null, legend: [[colour, label, count]]} */
  scheme(k) {
    const { t, w, d } = this.app, L = w.model.list, count = (f) => L.reduce((a, b) => a + (f(b) ? 1 : 0), 0); if (k === 'floors') { const S = [[1, 2], [3, 4], [5, 8], [9, 9], [10, 15], [16, 99]], N = ['1–2', '3–4', '5–8', '9', '10–15', '16+'], i = (b) => S.findIndex(([a, c]) => b.floors >= a && b.floors <= c); return { f: (b) => SEQ[i(b)], legend: N.map((n, j) => [SEQ[j], `${n} ${t.m.fl}`, count((b) => i(b) === j)]) }; }
    if (k === 'year') { const i = (b) => { const y = this.year(b); return y ? era(y) : -1; }; return { f: (b) => YEARS[i(b)]?.[1], legend: [...YEARS.map(([y, c], j) => [c, `${y}–${(YEARS[j + 1]?.[0] ?? 2027) - 1}`, count((b) => i(b) === j)]).filter((q) => q[2]), [null, t.l.unknown, count((b) => i(b) < 0)]] }; }
    if (k === 'local') { const S = w.blocks.locals; return { f: (b) => LOCAL[b.info?.local], legend: Object.keys(LOCAL).map((s) => [LOCAL[s], S[s] ? this.app.nm(S[s]) : t.l.unnamed, count((b) => b.info?.local === s), s]) }; }
    if (k === 'series') { const S = w.blocks.series; return { f: (b) => CATS[b.info?.series], legend: Object.keys(S).map((s) => [CATS[s], this.app.nm({ ka: S[s].ka, en: S[s].name }), count((b) => b.info?.series === s)]).filter((q) => q[2]) }; } if (k === 'use') return { f: (b) => USE[b.kind], legend: USE.map((c, i) => [c, t.l.use_[i], count((b) => b.kind === i)]).filter((q) => q[2]).sort((a, b) => b[2] - a[2]) };
    if (k === 'md') return { f: (b) => MD_COLORS[b.md - 1], legend: d.md.map((m, i) => [MD_COLORS[i], t.md(m.ka), count((b) => b.md === i + 1)]) }; if (k in TO) { const D = this.app.reach.at(k).d, E = [100, 200, 300, 500], i = (b) => { const j = E.findIndex((e) => D[b.id] < e); return j < 0 ? 4 : j; }; return { f: (b) => (home(b) ? FAR[i(b)] : null), legend: ['< 100', '100–200', '200–300', '300–500', '> 500'].map((n, j) => [FAR[j], `${n} ${t.m.m}`, count((b) => home(b) && i(b) === j)]) }; } return null;
  }
  grid(k) {
    if (this.tex[k]) return this.tex[k]; const g = this.app.facts.grids, q = g[k], { rows, cols } = g, a = new Uint8Array(rows * cols), v = q.data.flat(), s = v.filter((x) => x != null).sort((x, y) => x - y), lo = k === 'heat' ? s[Math.floor(s.length * 0.03)] : 5, hi = k === 'heat' ? s[Math.floor(s.length * 0.97)] : 75; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) a[(rows - 1 - r) * cols + c] = 255 * clamp(((q.data[r][c] ?? lo) - lo) / (hi - lo)); const t = this.app.maps.kit.grid(a, cols, rows); return (this.tex[k] = { t, lo: lo * q.scale, hi: hi * q.scale });
  }
  /** Colours the buildings; while one looks at the buildings of one place (reach.js) only those */
  colour() { const { s, w, reach } = this.app; if (s.mode === 'next') { const f = outlookColour(this.app); return void w.city.paint((b) => { const c = f?.(b); return c ? [...hex(c), 0.82] : null; }, f ? 0.55 : 0); } if (s.mode === 'care') { const f = careColour(this.app); return void w.city.paint((b) => { const c = f(b); return c ? [...hex(c), 0.82] : null; }, 0); } if (s.mode === 'ideas') { const f = this.app.lab?.colour(); return void w.city.paint(f ? (b) => { const c = f(b); return c ? [...hex(c), 0.82] : null; } : null, 0); } const an = s.mode === 'layers', S = an && s.paint !== 'none' ? this.scheme(s.paint) : null, of = reach.of; w.city.paint(S ? (b) => { const c = of && !of.has(b.id) ? null : S.f(b); return c && (!this.only || this.only === c) ? [...hex(c), 0.82] : null; } : null, S || (an && MAPS.includes(s.layer)) ? 0.55 : 0); }
  apply() {
    const { app } = this, s = app.s, w = app.w, g = w.ground.gu, an = s.mode === 'layers'; this.colour(); const L = an ? s.layer : 'none', on = (t, k) => { if (!t) return; g.uHeat.value = t; g.uHeatK.value = k; g.uHeatP.value = 2; }; g.uHeatK.value = 0; if (s.mode !== 'build') app.plans([]); app.maps.trace(L); if (s.mode === 'next') app.ghost.set(outlookGhosts(app)); if (MAPS.includes(L)) on(app.maps.draw(L), 0.86); else if (s.mode === 'build') { app.ghost.set(app.past ? null : ghosts(app)); const P = app.past ? [] : plots(app); app.plans(P); { if (P.length) on(app.maps.plots(P), 0.92); } } else if (L !== 'none') { g.uHeat.value = this.grid(L === 'ndvi' ? 'green' : 'heat').t; g.uHeatK.value = 0.72; g.uHeatP.value = L === 'ndvi' ? 1 : 0; } else if (s.mode === 'sun' && s.sunOn && w.fields.hrs) { g.uHeat.value = w.fields.normal(); g.uHeatK.value = 0.8; g.uHeatP.value = 0; }
    g.uContour.value = an && s.contours ? 1 : 0; const c = s.cut, v = [c.dir === 'along' ? 1 : 0, c.dir === 'along' ? 0 : 1, c.pos, an && c.on ? 1 : 0]; g.uCut.value.set(...v); w.city.u.uCut.value.set(...v); w.ground.setTint(MD_COLORS, 0); app.need = true;
  }
}
