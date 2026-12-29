// What the distances are measured to: the stop, food shop or playground nearest to each building, and the buildings each of these places is the nearest one for.
// A distance is told on foot, from the entrance along paths and over crossings (worked out by pipeline/reach.py), or in a straight line from the middle of the building.
// While buildings are coloured by such a distance, the places stand on the map, also those beyond its edge that some building is measured to. Pointing at a building draws
// the way to its place; pointing at a place draws the ways to its buildings, and only those keep their colour. What is chosen shows the same as long as nothing else is pointed at.
import { num } from './bits.js';

/** The kinds of places behind each distance; null means the bus stops */
export const TO = { stop: null, shopd: new Set(['grocery', 'market']), parkd: new Set(['playground']) };
/** Distances are told for homes: apartment blocks and private houses. b.home sets right what the kind of a building has wrong, see mark() */
export const home = (b) => b.home ?? (b.kind === 1 || b.kind === 2);
export const flats = (b) => home(b) && b.kind !== 2;
export function mark(list, far) { for (const i of far.lived) list[i].home = true; for (const i of far.hotel) list[i].home = false; }
/** For every building the nearest of some points, in a straight line from its middle. d: metres, i: which point */
export function nearest(list, pts) {
  const d = new Float32Array(list.length), i = new Int32Array(list.length); for (const b of list) { let m = Infinity, n = -1; for (let k = 0; k < pts.length; k++) { const q = (pts[k].x - b.cx) ** 2 + (pts[k].y - b.cy) ** 2; if (q < m) { m = q; n = k; } } d[b.id] = Math.sqrt(m); i[b.id] = n; } return { d, i };
}
/** The same on foot, as the pipeline found it. lo, hi: from the nearest and from the farthest entrance; way: x, y of the way to the place, for homes */
function walked(bin, k) {
  const m = bin[`${k}_m`], who = bin[`${k}_i`], NONE = 65535, n = bin[`${k}_n`], xy = bin[`${k}_xy`], T = { d: Float32Array.from(m, (v) => (v === NONE ? Infinity : v)), i: Int32Array.from(who, (v) => (v === NONE ? -1 : v)), lo: bin[`${k}_lo`], hi: bin[`${k}_hi`] };
  if (n) { const at = new Uint32Array(n.length + 1); for (let i = 0; i < n.length; i++) at[i + 1] = at[i] + n[i]; T.way = (id) => Float32Array.from(xy.subarray(at[id] * 2, at[id + 1] * 2), (v) => v / 4); } return T;
}
/** Stands before a distance to a place whose own position is only roughly known */
export const about = (p) => (p.pos_c && p.pos_c !== 'mall' ? '≈' : '');
/** Milliseconds in which the lines grow to their full length; metres after which a way takes up the height of the ground again; pieces of a straight line */
const GROW = 320, STEP = 12, PIECES = 16;
/** What a place beyond the edge is, since it is on no list of the app */
const BEYOND = { shopd: 'grocery', parkd: 'playground' };

export class Reach {
  constructor(app) {
    const { w, places, d } = app, L = w.model.list, { lists, beyond, bin } = app.D.far, P = new Map(places.map((p) => [p.id, p])), S = new Map(d.stops.map((s, i) => [s[0], i])); this.app = app; this.to = {};
    for (const [k, list] of Object.entries(lists)) {
      const stop = k === 'stop', pts = list.map((id) => { const q = beyond[id]; return q ? { ...q, id, cat: BEYOND[k] || k, out: true, z: w.gz(q.x, q.y) + (stop ? 0 : 2.4) } : stop ? w.props.stops[S.get(id)] : P.get(id); }), ids = pts.map((p, i) => (stop ? `h${i}` : `q${p.id}`)) /* the list has the stops in the order of the app, then those beyond the edge */, it = { pts, ids, out: pts.filter((p) => p.out) };
      this.to[k] = { foot: { ...it, ...walked(bin, k) }, air: { ...it, ...nearest(L, pts) } };
    }
    // k: the distance on show, foot: how it is measured; b, p: the building or the place whose lines are drawn; link: the mark of the building's place; of: the buildings of the place, blocks: those that carry a mark; rays: the lines, see Marks.lines(), and a: how far they have grown; sig: all of it as one word
    this.k = this.link = this.of = this.blocks = this.rays = null; this.b = this.p = -1; this.sig = ''; this.a = 0;
  }
  /** The distances of one kind as they are measured now */
  at(k) { return this.to[k]?.[this.app.s.foot ? 'foot' : 'air']; }
  /** The distance the buildings are coloured by, if the map is seen from above and as it is today */
  get mode() { const { s, past, rig } = this.app; return s.mode === 'layers' && s.paint in TO && !past && !rig.walk && !s.tour ? s.paint : null; }
  /** The kinds of places that carry marks now */
  get cats() { return this.k && TO[this.k]; }
  /** The places on show, and whether one of the app's places is among them: a honey shop is not a food shop, a playground of a kindergarten is not for everyone */
  get pts() { return this.k ? this.at(this.k).pts : null; }
  has(p) { if (this.hk !== this.k) { this.hk = this.k; this.own = new Set(this.pts); } return this.own.has(p); }

  /** Follows the pointer and the choice. Returns true while the lines are still growing */
  tick(dt, still) {
    const { s, labels } = this.app, k = this.mode, foot = !!s.foot, hov = k && labels.hover, kind = k && s.sel?.kind, id = k && s.sel?.id;
    // while a button is held down nothing is pointed at: the lines stay, so that they do not blink with a click or a turn of the map
    if (k !== this.k || foot !== this.foot || (!this.app.held && (hov !== this.hov || kind !== this.kind || id !== this.id))) { const fresh = this.k !== k || foot !== this.foot; this.k = k; this.foot = foot; this.hov = hov; this.kind = kind; this.id = id; this.turn(fresh); }
    if (!this.rays || this.a >= 1) return false; this.a = still ? 1 : Math.min(this.a + dt / GROW, 1); return this.a < 1;
  }
  /** Which building (b) or place (p) the lines belong to */
  turn(fresh) {
    const { w, paint } = this.app, T = this.k && this.at(this.k), L = w.model.list; let b = -1, p = -1;
    if (T) { p = T.ids.indexOf(this.hov); if (p < 0 && /^b\d/.test(this.hov)) b = +this.hov.slice(1); if (p < 0 && !this.counts(b)) b = -1; if (p < 0 && b < 0) { if (this.kind === 'building') b = this.counts(this.id) ? this.id : -1; else if (this.kind === (TO[this.k] ? 'place' : 'stop')) p = T.ids.indexOf(`${TO[this.k] ? 'q' : 'h'}${this.id}`); } }
    if (!fresh && b === this.b && p === this.p) return; const only = !!this.of; this.b = b; this.p = p; this.link = b >= 0 ? T.ids[T.i[b]] : null; this.of = p >= 0 ? new Set(L.filter((q) => home(q) && T.i[q.id] === p).map((q) => q.id)) : null; this.sig = this.k ? `${this.k}${this.foot ? 'f' : ''}${b}/${p}` : '';
    this.blocks = this.of && [...this.of].map((i) => L[i]).filter(flats).map((q) => this.app.labels.byId.get(q.id) || this.app.labels.nameless(q, this)).filter(Boolean);
    // where lines run together the nearest home is painted last, so that the colours of the legend follow each other outwards
    const c = this.of && paint.scheme(this.k).f; this.rays = this.of ? [...this.of].map((i) => L[i]).sort((q, o) => flats(o) - flats(q) || T.d[o.id] - T.d[q.id]).map((q) => ({ path: this.path(T, q, true), color: c(q), w: flats(q) ? 1.6 : 0.9, thin: !flats(q) })) : b >= 0 ? [{ path: this.path(T, L[b]), color: '#fff', w: 2.4, dash: true }] : null; this.a = 0;
    if (only !== !!this.of || this.of) paint.colour();
  }
  /** The line from a building to its place, or back: x, y, z of its points. On foot it lies on the ground from the entrance to the place and goes up to its mark; straight, it runs from the mark on the roof */
  path(T, b, back) {
    const { w, labels } = this.app, p = T.pts[T.i[b.id]], o = [], put = (x, y, z) => { o.push(x, y, z); };
    if (T.way) { const W = T.way(b.id); for (let i = 0; i < W.length; i += 2) { const x = W[i], y = W[i + 1], n = i ? Math.max(Math.ceil(Math.hypot(x - W[i - 2], y - W[i - 1]) / STEP), 1) : 1; for (let j = 1; j <= n; j++) { const u = i ? W[i - 2] + ((x - W[i - 2]) * j) / n : x, v = i ? W[i - 1] + ((y - W[i - 1]) * j) / n : y; put(u, v, w.gz(u, v) + 0.4); } } put(p.x, p.y, p.z); }
    else { const m = labels.byId.get(b.id) || { x: b.cx, y: b.cy, z: b.zr ?? b.top }; for (let j = 0; j <= PIECES; j++) { const f = j / PIECES; put(m.x + (p.x - m.x) * f, m.y + (p.y - m.y) * f, m.z + (p.z - m.z) * f); } }
    if (back) for (let i = 0, j = o.length - 3; i < j; i += 3, j -= 3) for (let k = 0; k < 3; k++) [o[i + k], o[j + k]] = [o[j + k], o[i + k]]; return Float32Array.from(o);
  }
  /** Whether a distance is told for a building. One house carries no mark, see labels.js */
  counts(id) { const b = id >= 0 ? this.app.w.model.list[id] : null; return !!b && home(b) && b.model?.form !== 'aframe' && this.at(this.k || 'stop').i[id] >= 0; }

  // ---- words for the marks
  metres(b, t) { const T = this.at(this.k); return `${about(T.pts[T.i[b.id]])}${num(T.d[b.id])} ${t.m.m}`; }
  name(i) { const { app } = this, q = this.at(this.k).pts[i]; if (TO[this.k]) return app.nm(q) || app.t.cat[q.cat]; if (q.out) return app.nm(q); const s = app.d.stops[i]; return app.nm({ ka: s[1], en: s[2] }); }
  /** What the mark of a building adds: how far it is, from its nearest and farthest entrance too, and to which place */
  facts(b, t) {
    if (!this.counts(b.id)) return []; const T = this.at(this.k), i = T.i[b.id], by = t.l.by[this.foot ? 0 : 1], o = [{ label: `${t.l.to[this.k]} ${by}`, value: this.metres(b, t) }]; if (T.lo && T.hi[b.id] - T.lo[b.id] >= 10) o.push({ label: t.l.doors, value: `${num(T.lo[b.id])}–${num(T.hi[b.id])} ${t.m.m}` }); o.push({ value: this.name(i) }); if (T.pts[i].out) o.push({ value: t.l.out }); return o;
  }
  /** What the mark of a place adds: how many buildings are measured from here, how near and far they are, and what is not certain about the place itself */
  sum(id, t) {
    const T = this.at(this.k), p = T.ids.indexOf(id), M = (this.sums ??= new Map()), key = `${this.k}${this.foot}${id}${this.app.s.lang}`; if (p < 0) return []; if (M.has(key)) return M.get(key); let n = 0, m = 0, lo = Infinity, hi = 0; for (const b of this.app.w.model.list) if (home(b) && T.i[b.id] === p) { flats(b) ? n++ : m++; lo = Math.min(lo, T.d[b.id]); hi = Math.max(hi, T.d[b.id]); }
    const q = T.pts[p], out = n + m ? [{ label: t.l.from, value: t.l.homes(n, m) }, { label: `${t.l.dist} ${t.l.by[this.foot ? 0 : 1]}`, value: `${about(q)}${num(lo) === num(hi) ? num(lo) : `${num(lo)}–${num(hi)}`} ${t.m.m}` }] : [{ value: t.l.noHomes }]; if (q.out) out.push({ value: t.l.out }); if (about(q)) out.push({ value: t.p.approx }); if (q.sat) out.push({ value: t.p.sat }); M.set(key, out); return out;
  }
}
