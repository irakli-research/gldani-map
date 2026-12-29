// What the distances are measured to: the stop, food shop or playground nearest to each building, and the buildings each of these places is the nearest one for.
// While buildings are coloured by such a distance, the places stand on the map. Pointing at a building draws the line to its place; pointing at a place draws
// the lines to its buildings, and only those keep their colour. What is chosen shows the same as long as nothing else is pointed at.
import { num } from './bits.js';

/** The kinds of places behind each distance; null means the bus stops */
export const TO = { stop: null, shopd: new Set(['grocery', 'market']), parkd: new Set(['playground']) };
/** Distances are told for apartment blocks and private houses */
export const home = (b) => b.kind === 1 || b.kind === 2;
/** For every building the nearest of some points, in a straight line from its middle. d: metres, i: which point */
export function nearest(list, pts) {
  const d = new Float32Array(list.length), i = new Int32Array(list.length); for (const b of list) { let m = Infinity, n = -1; for (let k = 0; k < pts.length; k++) { const q = (pts[k].x - b.cx) ** 2 + (pts[k].y - b.cy) ** 2; if (q < m) { m = q; n = k; } } d[b.id] = Math.sqrt(m); i[b.id] = n; } return { d, i };
}
/** Stands before a distance to a place whose own position is only roughly known */
export const about = (p) => (p.pos_c && p.pos_c !== 'mall' ? '≈' : '');
/** Milliseconds in which the lines grow to their full length */
const GROW = 320;

export class Reach {
  constructor(app) {
    const { w, places } = app, L = w.model.list; this.app = app; this.to = {}; for (const [k, c] of Object.entries(TO)) { const pts = c ? places.filter((p) => c.has(p.cat)) : w.props.stops; this.to[k] = { pts, ids: pts.map((p, i) => (c ? `q${p.id}` : `h${i}`)), ...nearest(L, pts) }; }
    // k: the distance on show; b, p: the building or the place whose lines are drawn; link: the mark of the building's place; of: the buildings of the place, blocks: those that carry a mark; rays: the lines, see Marks.lines(), and a: how far they have grown; sig: all of it as one word
    this.k = this.link = this.of = this.blocks = this.rays = null; this.b = this.p = -1; this.sig = ''; this.a = 0;
  }
  /** The distance the buildings are coloured by, if the map is seen from above and as it is today */
  get mode() { const { s, past, rig } = this.app; return s.mode === 'layers' && s.paint in TO && !past && !rig.walk && !s.tour ? s.paint : null; }
  /** The kinds of places that carry marks now */
  get cats() { return this.k && TO[this.k]; }

  /** Follows the pointer and the choice. Returns true while the lines are still growing */
  tick(dt, still) {
    const { s, labels } = this.app, k = this.mode, hov = k && labels.hover, kind = k && s.sel?.kind, id = k && s.sel?.id;
    // while a button is held down nothing is pointed at: the lines stay, so that they do not blink with a click or a turn of the map
    if (k !== this.k || (!this.app.held && (hov !== this.hov || kind !== this.kind || id !== this.id))) { const was = this.k; this.k = k; this.hov = hov; this.kind = kind; this.id = id; this.turn(was !== k); }
    if (!this.rays || this.a >= 1) return false; this.a = still ? 1 : Math.min(this.a + dt / GROW, 1); return this.a < 1;
  }
  /** Which building (b) or place (p) the lines belong to */
  turn(fresh) {
    const { w, paint } = this.app, T = this.to[this.k], L = w.model.list; let b = -1, p = -1;
    if (T) { p = T.ids.indexOf(this.hov); if (p < 0 && /^b\d/.test(this.hov)) b = +this.hov.slice(1); if (p < 0 && !this.counts(b)) b = -1; if (p < 0 && b < 0) { if (this.kind === 'building') b = this.counts(this.id) ? this.id : -1; else if (this.kind === (TO[this.k] ? 'place' : 'stop')) p = TO[this.k] ? T.ids.indexOf(`q${this.id}`) : this.id; } }
    if (!fresh && b === this.b && p === this.p) return; const only = !!this.of; this.b = b; this.p = p; this.link = b >= 0 ? T.ids[T.i[b]] : null; this.of = p >= 0 ? new Set(L.filter((q) => home(q) && T.i[q.id] === p).map((q) => q.id)) : null; this.sig = this.k ? `${this.k}${b}/${p}` : '';
    this.blocks = this.of && [...this.of].map((i) => L[i]).filter((q) => q.kind === 1).map((q) => this.app.labels.byId.get(q.id) || this.app.labels.nameless(q));
    // a line starts where the mark of the building stands, on its roof, and ends at the foot of the mark of the place
    const c = this.of && paint.scheme(this.k).f, foot = (q) => { const m = this.app.labels.byId.get(q.id); return m ? [m.x, m.y, m.z] : [q.cx, q.cy, q.zr ?? q.top]; }, end = (o) => [o.x, o.y, o.z];
    this.rays = this.of ? [...this.of].map((i) => L[i]).sort((q, o) => o.kind - q.kind).map((q) => ({ from: end(T.pts[p]), to: foot(q), color: c(q), w: q.kind === 1 ? 1.6 : 0.9, thin: q.kind !== 1 })) : b >= 0 ? [{ from: foot(L[b]), to: end(T.pts[T.i[b]]), color: '#fff', w: 2.2, dash: true }] : null; this.a = 0;
    if (only !== !!this.of || this.of) paint.colour();
  }
  /** Whether a distance is told for a building. One house carries no mark, see labels.js */
  counts(id) { const b = id >= 0 ? this.app.w.model.list[id] : null; return !!b && home(b) && b.model?.form !== 'aframe'; }

  // ---- words for the marks
  metres(b, t) { const T = this.to[this.k]; return `${about(T.pts[T.i[b.id]])}${num(T.d[b.id])} ${t.m.m}`; }
  name(i) { const { app } = this, q = this.to[this.k].pts[i]; if (TO[this.k]) return app.nm(q) || app.t.cat[q.cat]; const s = app.d.stops[i]; return app.nm({ ka: s[1], en: s[2] }); }
  /** What the mark of a building adds: how far it is, and to which place */
  facts(b, t) { return this.counts(b.id) ? [{ label: t.l.to[this.k], value: this.metres(b, t) }, { value: this.name(this.to[this.k].i[b.id]) }] : []; }
  /** What the mark of a place adds: how many buildings are measured from here, how near and far they are, and what is not certain about the place itself */
  sum(id, t) {
    const T = this.to[this.k], p = T.ids.indexOf(id), M = (this.sums ??= new Map()), key = `${id}${this.app.s.lang}`; if (p < 0) return []; if (M.has(key)) return M.get(key); let n = 0, m = 0, lo = Infinity, hi = 0; for (const b of this.app.w.model.list) if (home(b) && T.i[b.id] === p) { b.kind === 1 ? n++ : m++; lo = Math.min(lo, T.d[b.id]); hi = Math.max(hi, T.d[b.id]); }
    const q = T.pts[p], out = n + m ? [{ label: t.l.from, value: t.l.homes(n, m) }, { label: t.l.dist, value: `${about(q)}${num(lo) === num(hi) ? num(lo) : `${num(lo)}–${num(hi)}`} ${t.m.m}` }] : [{ value: t.l.noHomes }]; if (about(q)) out.push({ value: t.p.approx }); if (q.sat) out.push({ value: t.p.sat }); M.set(key, out); return out;
  }
}
