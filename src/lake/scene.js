// The Big Lake in focus: which part of its dashboard is open, and what the map shows with it. The cards are in board.js.
import { Ribbon } from '../world/overlay.js';
import { within } from '../ui/labels.js';
import { num } from '../ui/bits.js';
import { clamp } from '../util.js';
import { Shore, Pulse } from './shore.js';
import { PLACES, find, halo } from './places.js';
import { TEXT } from './text.js';
import { atLevel, LOW } from './facts.js';
import { columns, refresh } from './board.js';

export const TABS = ['lake', 'why', 'back', 'water', 'life', 'from', 'folk'];
/** Which places carry a mark in each part */
export const MARKS = { lake: ['mouth', 'pipe', 'small'], why: ['rail', 'bypass', 'c1', 'c2', 'c3', 'c4', 'n1', 'n3', 'portal', 'mouth'], back: ['mouth', 'pipe', 'intake', 'tunnel', 'culvert', 'tank', 'c1', 'c2', 'c3', 'dry'], water: ['mouth', 'pipe', 'p1', 'p2', 'p3', 'n1', 'n2'], life: ['reeds', 'shops'], from: [], folk: ['mouth', 'pipe', 'small'] };
/** Water that reaches the lake today: the one channel that is left, and the pipe from the tunnel. Orange dashes are pipes for rain water that the study only advised */
const CHAN = { color: '#2f93e0', width: 2.6, px: 5.5, flow: 1, alpha: 0.95 }, PIPE = { color: '#17a596', width: 2.6, px: 5.5, flow: 1, alpha: 0.95 }, PLAN = { color: '#ff8a3d', width: 2.6, px: 3.6, flow: 2, alpha: 0.95 };
/** Names on a phone, where a long one would push its neighbour out */
const SHORT = { pipe: ['მილი', 'Pipe'] };
/** Parts in which the shore of a year can be seen */
const YEARS = ['lake', 'folk'];
/** The ground each part needs in the picture besides the lake */
const WIDE = { lake: [[640, 1880], [600, 1760], [130, 2060], [-20, 2060]], folk: [[640, 1880], [600, 1760], [130, 2060], [-20, 2060]], why: [[-560, 1760], [-330, 2520], [120, 2570], [560, 2630], [1060, 2660], [960, 1900]], back: [[-230, 2500], [130, 2560], [560, 2620], [1040, 2660], [1010, 1500]], water: [[470, 2440], [330, 2540], [660, 1900]] };

/** The smallest outline without dents round a number of points */
export function hull(P) { const S = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (L) => { const H = []; for (const p of L) { while (H.length > 1 && turn(H.at(-2), H.at(-1), p) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(S), ...half(S.reverse())]; }

export class Lake {
  constructor(app, data) {
    const { w, d } = app, { e } = w, l = d.lakes[0], top = l.level - d.datum + 0.22, over = (x, y) => Math.max(w.gz(x, y), within(l.ring, x, y) ? top : -1e9); Object.assign(this, { app, data, on: false, tab: 'lake', place: null, year: null, level: null, geo: new Map(), rings: {}, year0: +Object.keys(data.sat.years).at(-1) });
    this.lines = Object.fromEntries(['cut', 'lost', 'flow', 'pipe', 'plan', 'soft', 'reed'].map((k) => [k, new Ribbon(e, over)])); this.shore = new Shore(e, l.ring, [-520, 1270, 1210, 800], over); this.pulse = new Pulse(e, over); this.brief = new Pulse(e, over);
  }
  get t() { return TEXT[this.app.s.lang]; }
  nm(key) { const p = PLACES[key]; return p ? p[this.app.ka ? 0 : 1] : ''; }
  at(key) { let g = this.geo.get(key); if (g === undefined) this.geo.set(key, (g = find(key, this.data, this.app.d))); return g; }
  /** The outline kept in focus */
  get ring() { const g = this.place && this.at(this.place), base = (this.rings[this.tab] ??= WIDE[this.tab] ? hull([...this.data.levels.at(-1).ring, ...WIDE[this.tab], ...(this.app.ui.isPhone && YEARS.includes(this.tab) ? [[980, 1700]] : [])]) : this.data.levels.at(-1).ring); return g && this.place !== 'lake' && !within(base, ...g.at) ? halo(g) : base; }
  get part() { return this.place && this.ring !== this.rings[this.tab] ? this.place : this.tab; }
  view() { return this.fit(this.ring, 46); }
  /** The view that holds an outline between the panels, as seen from where the camera stands now */
  fit(ring, el, air = 1.06) {
    const { app } = this, [w, h] = app.ui.room('lake'), K = innerHeight / 0.689, a = (app.w.view.az * Math.PI) / 180, f = [-Math.sin(a), -Math.cos(a)], r = [f[1], -f[0]], se = Math.sin((el * Math.PI) / 180), ce = Math.cos((el * Math.PI) / 180), c = [0, 1].map((i) => (Math.min(...ring.map((p) => p[i])) + Math.max(...ring.map((p) => p[i]))) / 2); let d = 1500;
    for (let n = 0; n < 12; n++) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of ring) { const X = p[0] - c[0], Y = p[1] - c[1], v = X * f[0] + Y * f[1], q = Math.max(d + v * ce, d * 0.3), x = (X * r[0] + Y * r[1]) / q, y = (v * se) / q; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const mx = ((x0 + x1) / 2) * d, my = (((y0 + y1) / 2) * d) / se; c[0] += r[0] * mx + f[0] * my; c[1] += r[1] * mx + f[1] * my; d = clamp(d * Math.max(((x1 - x0) * K) / w, ((y1 - y0) * K) / h) * air, 420, 4600); }
    return { x: c[0], y: c[1], dist: d, el };
  }

  // ---- what is open
  /** Called whenever something is chosen in the app: the scene is there while the Big Lake is */
  sync() { const { s } = this.app, on = s.sel?.kind === 'lake' && !s.sel.id; if (on !== this.on) { this.on = on; if (!on) { this.place = null; this.year = null; this.stop(); } this.paint(); } }
  /** Opens a part of the dashboard */
  open(tab) { if (tab === this.tab && !this.place) return; const was = this.tab; this.tab = TABS.includes(tab) ? tab : 'lake'; this.place = null; this.year = null; this.level = null; this.stop(); this.focus(); this.paint(); this.app.rig.to(this.view(), 1100); if (was !== this.tab) refresh(this); this.app.hash(); }
  focus() { const { s } = this.app; if (s.zone?.kind === 'lake' && !s.zone.id) s.zone = { kind: 'lake', id: 0, part: this.part, ring: this.ring }; this.app.labels.key = ''; this.app.need = true; this.onhero?.(); this.onplace?.(); }
  /** Takes the view to a place and lets it answer */
  go(key) {
    const g = this.at(key), { app } = this; if (!g) return; if (!this.on) app.select({ kind: 'lake', id: 0 }); this.place = key === 'lake' ? null : key; this.focus(); this.pulse.set(key, g, PLACES[key][3]); const { rig, w } = app, wide = g.ring || g.lines; let to;
    if (key === 'lake' || key === 'reeds') to = this.view(); else if (g.ring) to = this.fit(g.ring, 44, 1.2); else to = { x: g.at[0], y: g.at[1], dist: wide ? 820 : clamp(w.view.dist, 420, 620), el: wide ? 42 : 40 }; rig.to(to, 1200); if (app.ui.isPhone && app.ui.snap === 2) app.ui.sheet(1); this.app.need = true;
  }
  /** A short answer on the map while the pointer rests on a word */
  peek(key) { const g = this.on && this.at(key); if (g && this.place !== key && !matchMedia('(hover: none)').matches) this.brief.set(key, g, PLACES[key][3], true); }
  /** The shore of a year */
  setYear(y) { this.year = y; if (y === this.year0) this.shore.set(null); else this.shore.set(`y${y}`, this.data.sat.years[y].ring); this.app.labels.key = ''; this.app.need = true; this.onyear?.(y); }
  /** Leafs through the years, about four a second */
  play() { if (this.timer) return this.stop(); const Y = Object.keys(this.data.sat.years).map(Number); let i = this.year == null || this.year === Y.at(-1) ? 0 : Y.indexOf(this.year) + 1; const step = () => { if (i >= Y.length) return this.stop(); this.setYear(Y[i++]); this.timer = setTimeout(step, 300); }; this.timer = 1; step(); this.onplay?.(true); }
  stop() { if (this.timer) { clearTimeout(this.timer); this.timer = null; this.onplay?.(false); } }
  /** The shore at a level of the water */
  setLevel(m) { this.level = m; const L = this.data.levels, { i, k } = atLevel(L, m); this.shore.set(`l${i}`, L[i].ring, { to: [`l${i + 1}`, L[i + 1].ring], part: k }); this.app.labels.key = ''; this.app.need = true; }

  /** Lines and shore of the part that is open */
  paint() {
    const { lines: R, data, on, tab } = this, P = data.places, Q = data.pipes, off = new Set(Object.keys(R)), put = (k, l, o) => { off.delete(k); R[k].set(l, o); }; this.pulse.set(null); if (on && YEARS.includes(tab)) this.setYear(this.year ?? this.year0); else if (!on || tab !== 'back') this.shore.set(null);
    if (on && tab === 'why') { put('cut', [...P.rail.lines, ...P.bypass.lines], { color: '#ff5a3c', width: 4, px: 4.5, alpha: 0.95 }); const rail = P.rail.lines[0], i = rail.findIndex((p) => p[0] < 100); put('lost', [[[494, 2558], [470, 2380], [440, 2203], ...rail.slice(i), ...P.railtunnel.lines[0].slice(1), [-1260, 1440]], [[100, 2494], [80, 2330], [60, 2198]], [[-155, 2442], [-150, 2300], [-141, 2171]]], { color: '#ff9d57', width: 2.4, px: 5.5, flow: 1, alpha: 0.95 }); }
    if (on && tab === 'back') { this.setLevel(this.level ?? LOW); put('soft', Q.tunnel, { color: '#a5ece2', width: 2.6, px: 3.4, flow: 2, alpha: 0.9 }); put('plan', Q.storm, PLAN); }
    if (on && MARKS[tab].includes('mouth')) put('flow', Q.channel, CHAN); if (on && MARKS[tab].includes('pipe')) put('pipe', Q.feed, PIPE); if (on && tab === 'life') put('reed', this.at('reeds').lines, { color: '#8fd18f', width: 9, px: 5, alpha: 0.85 });
    for (const k of off) R[k].set(null); this.app.labels.key = ''; this.app.need = true;
  }
  /** Something on the map moves, so it has to be drawn again and again */
  get moving() { return this.on && (this.lines.flow.moving || this.lines.pipe.moving || this.lines.lost.moving || this.pulse.on || this.brief.on || this.shore.k > 0); }
  get live() { return this.shore.live || (this.pulse.on && this.pulse.t < 6000) || this.brief.on; }
  tick(dt, still) { this.shore.tick(dt, still); this.pulse.tick(dt, still); this.brief.tick(dt, still); }

  /** Marks of the part that is open. app.labels asks for them */
  marks() {
    if (!this.on || this.app.rig.walk) return null; const { w } = this.app, L = [], z = (x, y) => Math.max(w.gz(x, y), within(this.app.d.lakes[0].ring, x, y) ? this.app.d.lakes[0].level - this.app.d.datum + 0.3 : -1e9) + 0.3, seen = new Set(), { t } = this;
    const add = (key, hot) => { if (seen.has(key)) return; seen.add(key); const g = this.at(key), p = PLACES[key]; if (!g) return; const at = key === 'reeds' ? g.lines.slice().sort((a, b) => b.length - a.length)[0].at(8) : key === 'rail' ? [-20, 2190] : key === 'bypass' ? [300, 2517] : g.mark || g.at; L.push({ id: `lk-${key}`, x: at[0], y: at[1], z: z(...at), f: hot ? 1 : 0.92, text: this.app.ui.isPhone && !hot && SHORT[key] ? SHORT[key][this.app.ka ? 0 : 1] : this.nm(key), icon: p[2], color: p[3] === '#e9e6dc' ? '#50585d' : p[3], up: hot ? 48 : 30, px: 12.5, h: 24, max: 210, gap: 4, hot, force: hot, hit: { water: key }, more: this.told(key), open: hot && !!this.told(key) }); };
    if (this.place) add(this.place, true); if (YEARS.includes(this.tab) && this.year != null) { const q = this.data.sat.years[this.year], [x, y] = this.mid(); L.push({ id: 'lk-year', x, y, z: z(x, y), f: 1, text: String(this.year), px: 15, h: 28, up: this.app.ui.isPhone ? 14 : 56, hot: true, force: true, more: [{ label: t.now.t.split(' ')[0], value: `${num(q.ha, 1)} ${t.u.ha}` }], open: true, gap: 6 }); }
    if (this.tab === 'back' && !this.place) { const [x, y] = this.mid(), q = atLevel(this.data.levels, this.level ?? LOW); L.push({ id: 'lk-level', x, y, z: z(x, y), f: 1, text: `${num(this.level ?? LOW, 1)} ${t.u.m}`, px: 15, h: 28, up: this.app.ui.isPhone ? 14 : 56, hot: true, force: true, more: [{ value: `${num(q.ha, 1)} ${t.u.ha}` }], open: true, gap: 6 }); }
    for (const k of MARKS[this.tab]) add(k); return L;
  }
  /** Where the mark of the lake itself stands: on the water by the south shore, clear of the two ways in; further left on a phone, whose buttons cover the right */
  mid() { const [x, y] = this.app.d.lakes[0].at; return this.app.ui.isPhone ? [x - 95, y - 170] : [x + 130, y - 200]; }
  /** A few words that unroll below the mark of the place one has gone to */
  told(key) { const s = this.t, S = { n1: ['0.05–0.07', s.u.ls], n3: ['0.02–0.05', s.u.ls],  c1: [s.pipes.lost], c2: [s.pipes.lost], c3: [s.pipes.lost], c4: [s.pipes.ok], intake: ['15', s.u.ls] }[key]; if (key === 'mouth') return [{ label: s.pipes.only, value: `≈3 ${s.u.ls}` }]; if (key === 'pipe') return [{ value: s.pipes.since }]; return S ? [{ value: S.join(' ') }] : null; }
  columns() { return columns(this); }
}
