// What carries a mark in the 3D view, and which marks have room: blocks and houses, stops, places, vehicles, districts, building sites.
// How a mark looks and moves is in marks.js. The nearer something is to the eye, the clearer its mark; far ones fade away.
import { clamp, plateNo } from '../util.js';
import { catOf } from './icons.js';
import { openAt } from './hours.js';
import { Marks, nearness, sizeOf } from './marks.js';
import { STAY, Ways } from './ways.js';

export const LED = '#ffb22e', TTC = '#11805c', MINI = '#2f6fb0', RED = '#d1303a';
/** Icons of what is only planned; everything else in the construction list carries a crane */
export const MARK = { planned: 'clock', permit: 'doc' };
const SITE = { building: '#b8740f', permit: '#b5401c', planned: '#b03a78', stopped: '#5f6b70', done: '#23705f' }, OPEN = '#38c172', SHUT = '#ff6257';

/** Many building sites are only known by their address: the mark's crane says the rest */
const short = (s) => s.replace(/^(მშენებარე კორპუსი|New block), (.)/, (_, a, c) => (/[a-z]/.test(c) ? c.toUpperCase() : c));
/** Whether a point lies inside an outline */
export const within = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** The point inside an outline that lies farthest from its edges */
export function heart(rings) {
  const R = rings[0], into = within, xs = R.map((p) => p[0]), ys = R.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const edge = (x, y) => { let d = 1e9; for (const r of rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], ux = b[0] - a[0], uy = b[1] - a[1], k = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)); d = Math.min(d, Math.hypot(x - a[0] - ux * k, y - a[1] - uy * k)); } return d; };
  let best = -1, at = [(x0 + x1) / 2, (y0 + y1) / 2]; const mx = at[0], my = at[1], span = Math.max(x1 - x0, y1 - y0, 1), n = 9; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = x0 + ((i + 0.5) / n) * (x1 - x0), y = y0 + ((j + 0.5) / n) * (y1 - y0); if (!into(R, x, y) || rings.slice(1).some((r) => into(r, x, y))) continue; const v = Math.min(edge(x, y), 6) - (Math.hypot(x - mx, y - my) / span) * 5; if (v > best) { best = v; at = [x, y]; } }
  return at;
}

/** A place beyond the edge of the map can be pointed at, but there is no card about it */
const OUT = { out: true }, NONE = [];
/** Where the plate of a block may stand while ways are drawn: how much of it lies left of its pole, and pixels lower */
const LEAN = [[0, 0], [1, 0], [0.5, 0], [0, -16], [1, -16], [0, 14], [1, 14], [0.5, -16], [0, -32], [1, -32], [0.5, -32]];

/** What stays of a mark that has no room while every place of its kind has to be seen */
const dot = (it, tone) => ({ ...it, kind: 'dot', text: '', icon: null, tone, gap: 0, f: 1, open: false });

export class Labels {
  constructor(canvas, world) { this.w = world; this.lang = 'ka'; this.m = new Marks(canvas); this.see = new Map(); this.fronts = new Map(); this.hover = null; this.t = 0; this.ct = -1e9; this.box = []; this.rest = matchMedia('(prefers-reduced-motion: reduce)'); this.raw = []; this.word = null; this.cars = new Map(); this.said = new Map(); this.ways = new Ways(); this.prep(); }
  /** A small screen takes fewer marks */
  get few() { return innerWidth <= 900; }
  get calm() { return this.rest.matches; }
  /** Every numbered building. One house carries no mark: whoever lives there wants none */
  prep() { this.blocks = this.w.model.list.filter((b) => b.num && b.kind !== 11 && b.model?.form !== 'aframe').map((b) => { const [x, y] = heart(b.rings); return { b, id: `b${b.id}`, x, y, z: b.zr ?? b.top, big: b.kind === 1 }; }); this.byId = new Map(this.blocks.map((q) => [q.b.id, q])); this.homes = this.w.d.md.map((_, i) => this.w.model.list.reduce((n, b) => n + (b.md === i + 1 && b.kind === 1), 0)); }
  nm(o) { return (this.lang === 'en' ? o.en || o.ka : o.ka || o.en) || ''; }

  // ---- room and sight
  free(b) { for (const o of this.box) if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false; return true; }
  /** Whether the eye sees a point. Looked up again only when the eye has moved, and only so many times in one go */
  sees(id, x, y, z, skip) { const e = this.w.eye, was = this.see.get(id), D = Math.hypot(e[0] - x, e[1] - y, e[2] - z); if (was && Math.hypot(e[0] - was[1], e[1] - was[2], e[2] - was[3]) < Math.max(0.8, D * 0.015)) return was[0]; if (this.looks-- <= 0 && !this.still) { this.late = true; return was ? was[0] : false; } const ok = this.w.sees(x, y, z, skip); if (this.see.size > 4000) this.see.clear(); this.see.set(id, [ok, ...e]); return ok; }
  /** Where a point is in the picture, or null when it lies outside: what stands there gets no mark. Asked before a mark is put together and measured, since most of what is near the eye lies outside the picture */
  spot(x, y, z) { const p = this.w.e.project(x, y, z), m = this.m; return !p || p[0] < -20 || p[0] > m.W + 20 || p[1] < -20 || p[1] > m.H + 260 ? null : p; }
  /** Gives a mark its place if there is room and the place it stands on is not under a panel. it: see choose() */
  place(it) {
    if (this.w.under?.deep) return false; // down in the underground passage nothing of the street is seen
    const { w, m } = this, e = w.e; if (it.id === this.hover && it.f >= 0.05) it.force = true; /* it has grown under the pointer: its neighbours give way */ if ((it.f < 0.05 && !it.force) || (this.zone && !it.force && !it.move && it.kind !== 'disc' && !within(this.zone, it.x, it.y))) return false; const p = this.spot(it.x, it.y, it.z); if (!p) return false; if (!it.force && this.covers.some((c) => p[0] > c[0] && p[0] < c[2] && p[1] > c[1] && p[1] < c[3])) return false; if (it.kind === 'disc') it.short = p[0] + 126 > m.W; const was = m.all.get(it.id)?.on, gap = (it.gap ?? 8) * (was ? 0.4 : 1); let b;
    if (it.kind === 'dot') b = [p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3]; else { const S = m.shape(it, sizeOf(it.f) * (it.big || 1)), up = m.rise(e, { it, p, x: it.x, y: it.y, z0: it.z, z: S.z }); if (this.ways.on && it.kind !== 'disc') { if (it.aside) return this.aside(it, S, p, up); if (it.side) return this.beside(it, S, p, up); if (!it.force && this.ways.under(p[0], p[1] - up, p[0] + S.w, p[1] - up + S.h) > (was ? 0.7 : 0)) return false; /* what has nothing to do with the ways must not stand on them */ } const more = it.open && S.mh ? S.mh + 12 : 0; b = it.kind === 'disc' ? [p[0] - 24, p[1] - up - 42, p[0] + (it.short ? 24 : 128), p[1] - up + 2] : [p[0] - gap, p[1] - up - more - gap * 0.6, p[0] + Math.max(S.w, more ? S.mw : 0) + gap, p[1] - up + S.h + gap * 0.6]; } if (b[2] < 0 || b[0] > m.W || b[3] < 0 || b[1] > m.H) return false;
    if (!it.force && !this.free(b)) return false; if (!it.force && it.hide && !this.sees(it.id, it.x, it.y, it.z + (it.eyes ?? 1.5), it.skip ?? 1.2)) return false; if (it.kind !== 'dot') this.box.push(b); this.out.push(it); return true;
  }

  // ---- room beside the ways, while the ways of a place or of a building are drawn
  /** An open mark: its plate goes to the nearest spot where it hides no way. A place keeps its icon where it stands, the plate of a building moves as a whole; a thread leads to it (marks.js) */
  aside(it, S, p, up) {
    const icon = it.icon && it.text, w = icon ? Math.max(S.w - S.tile, it.open ? S.rw : 0) : it.open ? S.mw : S.w, h = S.h + (it.open ? S.mh : 0), top = p[1] - up, x = p[0] - 0.6 + (icon ? S.h : 0), y = icon || !it.open || !S.mh ? top : top - S.mh - 12, box = icon ? [p[0] - 1, top, p[0] + S.h, top + S.h] : [p[0], p[1], p[0], p[1]], q = this.m.all.get(it.id), old = q?.on && q.it.aside ? q.it : null;
    if (icon) this.box.push([p[0] - 5, top - 4, p[0] + S.h + 4, p[1] + 5]); const at = this.ways.aside(w, h, box, [x, y], old && [x + old.ox, y + old.oy], this.clear, (b) => this.free(b), it.point && this.spot(...this.point.at), STAY[+!this.w.e.moving]); it.ox = Math.round(at[0] - x); it.oy = Math.round(at[1] - y); this.box.push([at[0] - 6, at[1] - 6, at[0] + w + 6, at[1] + h + 6]); this.out.push(it); return true;
  }
  /** The mark of a block at the end of a way: it leans to the side, or stands higher or lower on its pole, where it hides least of the ways and of its neighbours */
  beside(it, S, p, up) {
    const q = this.m.all.get(it.id), old = q?.on && q.it.side ? q.it : null, g = 3; let best = Infinity, box = null; for (const [k, dy] of LEAN) { const dx = -Math.round(S.w * k), x = p[0] + dx, y = p[1] - up + dy, c = this.ways.under(x - 2, y - 2, x + S.w + 2, y + S.h + 2) + k + Math.abs(dy) / 20 - (old && old.ox === dx && old.oy === dy ? (this.w.e.moving ? 2.5 : 0.5) : 0); if (c >= best) continue; const b = [x - g, y - g, x + S.w + g, y + S.h + g]; if (this.free(b)) { best = c; box = b; it.ox = dx; it.oy = dy; } }
    if (!box || box[2] < 0 || box[0] > this.m.W || box[3] < 0 || box[1] > this.m.H) return false; this.box.push(box); this.out.push(it); return true;
  }

  // ---- what is on show
  choose(S) {
    const { w } = this, { e, d, view: v } = w, eye = w.eye, t = S.t, walk = S.walk, mpp = (2 * Math.tan((e.cam.fov * Math.PI) / 360) * v.dist) / this.m.H, far = (x, y, z = 0) => Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z), R = walk ? 40 : v.dist, F = walk ? (D, a, b) => nearness(D, a, b) : (D, a, b, low = 100) => nearness(D, Math.max(R * a, low), Math.max(R * b, low * 3.2));
    this.out = []; this.covers = S.reserve || []; this.box = this.covers.map((b) => [...b]); this.looks = this.few ? 26 : 46; this.late = false; this.still = S.still; this.zone = S.zone?.ring; const put = (it) => this.place(it), hov = this.hover; this.clear = S.clear; const ways = (this.ways.on = !!S.reach?.rays); if (ways) this.lay(S.reach);
    // the chosen thing always has room
    const own = this.byId.get(S.selB); if (own) { const it = this.block(own, S, 1, walk); if (it) put(Object.assign(it, { hot: true, force: true, open: !this.few, f: 1, big: 1.12, up: 46, aside: ways })); } else if (S.mark && !(S.selB >= 0 && w.model.list[S.selB]?.model?.form === 'aframe')) put({ id: 'mark', x: S.mark.x, y: S.mark.y, z: S.mark.z, text: S.mark.text, f: 1, up: 44, hot: true, force: true, max: 260, px: 13.5, aside: ways });
    // so does the building under the pointer, wherever its number would otherwise be left out
    if (this.point && this.point.b.id !== S.selB) { const { b, at } = this.point, q = this.byId.get(b.id) || this.nameless(b, S.reach), it = q && this.block(q, S, 1, walk), p = it && e.project(it.x, it.y, it.z), [x0, y0, x1, y1] = S.clear; if (q) put({ ...(it || this.block(q, S, 1, false)), ...(p && p[0] > x0 && p[0] < x1 - 30 && p[1] > y0 && p[1] < y1 ? {} : { x: at[0], y: at[1], z: at[2] }), force: true, point: true, open: true, big: 1.06, aside: ways }); }
    const near = () => { this.stops(S, { far, F, mpp, walk, put, hov }); this.places(S, { far, F, mpp, walk, put, hov }); this.numbers(S, { far, F, mpp, walk, put, hov }); }; if (ways) near(); /* what the ways belong to takes its room first */
    for (const o of S.own || []) put(o);
    for (const q of S.vehicles || []) { const sel = S.sel === q.id, D = far(q.x, q.y, q.z), f = sel ? 1 : walk ? F(D, 70, 260) : S.transport ? Math.max(F(D, 1.3, 3), 0.62) : F(D, 1, 2, 300); if (!sel && D > (S.transport ? 5200 : 1900)) continue; put({ id: `v${q.id}`, x: q.x, y: q.y, z: q.z + 3.3, move: true, f, text: q.v.ref, icon: 'bus', color: q.v.mini ? MINI : TTC, px: 13, h: 23, w: 650, up: sel ? 26 : 16, tone: '#fff', hot: sel, force: sel, gap: 3, hit: { vehicle: q.id }, hide: !S.transport && !sel && D < 700 }); }
    // the ten microdistricts, from afar. None while an area is in focus: its dashboard names it
    const wide = S.district ? 0.62 : 0.95; if (!walk && !S.zone && !S.bare && !S.reach?.of && mpp > wide) for (const [i, m] of d.md.entries()) { if (S.year && S.year < S.md0?.[i]) continue; const n = this.homes[i]; put({ id: `m${i}`, kind: 'disc', x: m.c[0], y: m.c[1], z: d.ground(...m.c) + 14, f: Math.max(F(far(...m.c), 1.35, 3.2), 0.35) * (S.route ? 0.62 : 1), num: this.nm(m), text: t.hub.title, sub: `${n} ${t.blockN(n)}`, up: 52, hit: { md: i + 1 }, gap: 4 }); }
    for (const l of S.big || []) { const D = far(l.x, l.y, l.z); if (mpp > l.min || (walk && D > 420)) continue; const pl = l.hit.place; if (pl && S.place === pl) continue; put({ id: pl ? `q${l.id}` : `L${l.id}`, x: l.x, y: l.y, z: l.z, f: walk ? F(D, 90, 420) : Math.max(F(D, 1.25, 2.9, 200), l.icon ? 0 : 0.5), text: mpp < l.min * 0.8 || !l.icon ? this.nm(l) : '', icon: l.icon, color: l.color, up: 46, px: 13, max: 200, hit: l.hit, hide: walk || D < 700, eyes: 6, more: pl ? this.facts(pl, S) : null, open: hov === `q${l.id}` }); }
    if (!ways) near();
    // building sites, plots and what the satellite saw
    for (const p of [...(S.projects || [])].sort((a, b) => !!MARK[b.status] - !!MARK[a.status])) { if (p.x == null) continue; const D = far(p.x, p.y), sel = S.build === p.id, h = p.floors && p.status !== 'done' && (p.parts || p.b) ? p.floors * 3.05 + 1 : 0; put({ id: `c${p.id}`, x: p.x, y: p.y, z: w.gz(p.x, p.y) + h, f: sel ? 1 : Math.max(F(D, 1.35, 3.4), 0.45), text: sel || mpp < 3.4 ? short(this.nm(p)) : '', icon: MARK[p.status] || 'crane', color: SITE[p.status] || '#a85e14', max: 220, px: 12.5, up: 40, hot: sel, force: sel, hit: { build: p.id }, gap: 4, more: [{ label: t.g.state[p.status] || '', value: '' }, p.floors ? { label: t.b.floors, value: p.floors } : null, p.flats ? { label: t.b.flats, value: p.flats } : null].filter((q) => q && (q.label || q.value)), open: sel || hov === `c${p.id}` }); }
    for (const q of S.signs || []) { const D = far(q.x, q.y), it = { id: `g${q.id}`, x: q.x, y: q.y, z: q.z ?? d.ground(q.x, q.y) + 0.3, f: q.on ? 1 : Math.max(F(D, 1.35, 3.4), 0.4), text: q.text && mpp < 3.4 ? q.text : '', icon: q.icon, color: q.color, up: q.small ? 20 : 34, px: 12.5, h: q.small ? 19 : 25, max: 170, hot: q.on && !!q.hit, force: q.on && !!q.hit, hit: q.hit, gap: 3 }; if (!put(it) && it.text) put({ ...it, text: '' }); }
  }
  stops(S, { far, F, mpp, walk, put, hov }) {
    const { w } = this, { d } = w; const R = S.reach && !S.reach.cats ? S.reach : null, all = S.transport || S.line || R; if (S.bare || mpp > (S.transport || R ? 3 : 0.75)) return; const L = []; for (const [i, p] of (R ? R.pts : w.props.stops).entries()) { const D = far(p.x, p.y, p.z), sel = S.stop === i, on = !S.line || S.line.has(i); if ((!sel && (!on || S.reach?.cats /* the distances on show are to other places */ || D > (walk ? 240 : all ? 5000 : 1100))) || !this.spot(p.x, p.y, p.z + 0.1)) continue; L.push({ i, p, D, sel, id: `h${i}`, x: p.x, y: p.y }); }
    const link = R?.link; L.sort((a, b) => b.sel - a.sel || (b.id === hov) - (a.id === hov) || (b.id === link) - (a.id === link) || a.D - b.D); for (const q of L) { const out = q.p.out, busy = S.busy?.has(q.i), routes = (out ? q.p.routes : d.stops[q.i][5]) || [], f = q.sel || (R && (q.id === link || q.id === hov)) ? 1 : walk ? F(q.D, 50, 230) : all ? Math.max(F(q.D, 1.3, 3), 0.45) : F(q.D, 1.05, 2.1, 160), name = q.sel || hov === q.id || link === q.id, it = { id: q.id, x: q.p.x, y: q.p.y, z: q.p.z + 0.1, f, text: name ? this.nm(out ? q.p : S.stopName(q.i)) : '', icon: 'bus', color: busy ? LED : TTC, ink: busy ? '#14110b' : '#fff', px: 12.5, h: 24, max: R ? 290 : 180, linked: link === q.id && hov !== q.id && !q.sel, up: mpp < 0.35 || walk ? 34 : 14, tall: walk ? 4.6 : 0, floor: walk, hot: q.sel, force: q.sel || link === q.id, hit: out ? OUT : { stop: q.i }, gap: 5, hide: q.D < 500 && !S.line && !R, eyes: 3, aside: name && !!R?.rays, more: R ? R.sum(q.id, S.t) : routes.length ? [{ value: routes.length > 6 ? `${routes.slice(0, 5).join('  ')}  +${routes.length - 5}` : routes.join('  ') }] : null, open: q.sel || hov === q.id }; if (!put(it) && R) put(dot(it, TTC)); }
  }
  /** What a place says about itself: its kind, and whether it is open now */
  facts(p, S) {
    const t = S.t, min = Math.floor(S.time / (S.playing ? 9e5 : 6e4)), M = this.said; if (M.t !== t || M.min !== min) { M.clear(); M.t = t; M.min = min; } /* opening hours count in minutes, and reading them is slow: every place is asked once a minute, not at every choice, and every quarter of an hour while the day plays, when a minute is two pictures */ let v = M.get(p); if (v) return v;
    const o = p.hours && openAt(p.hours, S.time); M.set(p, (v = [{ label: t.cat[p.cat] || '' }, o ? { dot: o.open ? OPEN : SHUT, value: o.always ? t.p.h24 : o.open ? [t.p.open, o.until && t.p.until(o.until)].filter(Boolean).join(' ') : t.p.closed } : null].filter(Boolean))); return v;
  }
  /** The chosen kinds of places from afar, all of them close by */
  places(S, { far, F, mpp, walk, put, hov }) {
    if (!S.places) return; const R = S.reach?.cats ? S.reach : null, link = R?.link, L = [], out = R ? R.at(R.k).out : NONE, N = S.places.length; for (let i = 0; i < N + out.length; i++) { const q = i < N ? S.places[i] : out[i - N], D = far(q.x, q.y, q.z), pick = (R ? R.has(q) : S.cats?.has(q.cat)) || S.found?.has(q) || (S.old && q.cat === 'heritage'), sel = S.place === q; if ((!sel && !pick && (q.in || S.cats?.size || D > (walk ? 110 : 330) || (D > (walk ? 45 : 150) && q.minor))) || !this.spot(q.x, q.y, q.z)) continue; L.push({ q, D, pick, sel, id: `q${q.id}`, x: q.x, y: q.y }); }
    L.sort((a, b) => b.sel - a.sel || (b.id === hov) - (a.id === hov) || (b.id === link) - (a.id === link) || b.pick - a.pick || a.D - b.D); let n = 0; const most = this.few ? 12 : 22;
    for (const { q, D, pick, sel, id } of L) { if (!pick && !sel && n >= most) break; const c = catOf(q.cat); if (pick && mpp > (R ? 3 : 1.7) && !sel && !S.old) { put({ id, kind: 'dot', x: q.x, y: q.y, z: q.z, f: 1, tone: c.color, hit: q.out ? OUT : { place: q }, gap: 0 }); continue; } const f = sel || (R && (id === link || id === hov)) ? 1 : walk ? F(D, 26, 105) : pick ? Math.max(F(D, 1.15, 2.6, 160), 0.45) : F(D, 0.95, 1.9, 95), named = this.nm(q.plate || q) /* a box over it may name it (src/holo) */, text = R && pick && (link === id || hov === id || sel) ? named || S.t.cat[q.cat] : sel || hov === id || D < 210 || (pick && (mpp < 0.3 || S.old)) ? named : '', it = { id, x: q.x, y: q.y, z: q.z, f, text, icon: c.i, color: c.color, px: 12.5, h: 23, max: q.cat === 'park' ? 230 : R ? 290 : 160, linked: link === id && hov !== id && !sel, up: pick && mpp > 0.42 ? 14 : 32, tone: '#fff', hot: sel, force: sel || link === id, hit: q.out ? OUT : { place: q }, gap: 4, hide: D < 700 && !(R && pick), eyes: 0, skip: 1.5, aside: !!R?.rays && pick && (link === id || hov === id || sel), more: R && pick ? [...this.facts(q, S).slice(named ? 0 : 1), ...R.sum(id, S.t)] : this.facts(q, S), open: sel ? !S.holo /* the box over it tells more */ : hov === id }; if (put(it) || (text && !it.force && put({ ...it, text: '', open: false })) || (R && pick && put(dot(it, c.color)))) n++; }
  }
  /** A building without a number, for the pointer: its name or what it is. Houses, garages and sheds stay without a mark, but a house says how far it has to go while distances are on show (reach) */
  nameless(b, reach) { if (!b.name && [0, 2, 3, 11, 13].includes(b.kind) && !reach?.counts(b.id)) return null; return { b, id: `b${b.id}`, x: b.cx, y: b.cy, z: b.zr ?? b.top, big: b.kind === 1 || !!b.home }; }
  /** Number and facts of a building */
  block(q, S, f, walk) { const { b } = q, i = b.info || {}, t = S.t, it = { id: q.id, x: q.x, y: q.y, z: q.z, f, text: b.num ? plateNo(b.num, this.lang !== 'en') : (b.name && this.nm({ ka: b.name[0], en: b.name[1] })) || t.b.kind[b.kind], hit: { building: b.id }, px: q.big ? 14.5 : 11, h: q.big ? 26 : 19, up: q.big ? 34 : 16, gap: q.big ? 9 : 5, tone: '#fff', hide: true }; if (q.big) it.more = [b.floors ? { label: t.b.floors, value: b.floors } : null, i.flats ? { label: t.b.flats, value: i.flats } : null, i.y0 ? { label: t.b.year, value: i.y1 && i.y1 !== i.y0 ? `${i.y0}–${String(i.y1).slice(2)}` : i.y0 } : null].filter(Boolean); if (S.reach) it.more = [...S.reach.facts(b, t), ...(it.more || [])]; if (walk) { const n = this.front(b); if (!n) return null; Object.assign(it, { x: n[0], y: n[1], z: n[2], tall: q.big ? 5.2 : 3.2, floor: true, eyes: 2.5 }); } return it; }
  numbers(S, { far, F, mpp, walk, put, hov }) {
    const of = S.reach?.blocks, near = of ? [2.2, 2.8] : S.zone ? [1.7, 2.1] : [0.8, 0.95]; if (S.bare || mpp > near[1]) return; const L = [], lim = walk ? 180 : of ? 5000 : 2600, fade = nearness(mpp, ...near); for (const q of of || this.blocks) { const { b } = q, D = far(q.x, q.y, walk ? 0 : q.z); if (D > lim || (S.year && b.yr > S.year) || S.selB === b.id || this.point?.b.id === b.id || (!q.big && (mpp > 0.17 || D > (walk ? 45 : 260)))) continue; const f = (walk ? F(D - Math.sqrt(b.area) * 0.35, q.big ? 45 : 14, q.big ? 175 : 44) : q.big ? (of ? Math.max(F(D, 1.3, 3), 0.72) : F(D, 0.98, 1.85, 150)) : F(D, 0.8, 1.5, 60)) * fade * (S.transport ? 0.62 : 1); if (f > 0.05 && (walk || this.spot(q.x, q.y, q.z))) L.push({ q, D, f, id: q.id, x: q.x, y: q.y }); } // in the street a number stands at a wall (front()), not at q
    L.sort((a, b) => b.q.big - a.q.big || a.D - b.D); let n = 0; const most = this.few ? 22 : 44; for (const o of L) { if (n >= most) break; const it = this.block(o.q, S, o.f, walk); if (!it) continue; if (of) { const { b } = o.q, m = S.reach.metres(b, S.t); it.text = b.num ? `${it.text} · ${m}` : m; it.hide = false; if (S.reach.rays) { it.side = true; it.px = 12.5; it.h = 22; } } it.open = hov === o.id; if (put(it) || (it.open && put({ ...it, open: false }))) n++; }
  }

  /** Lays the ways of a place or a building out, with the marks at their ends */
  lay(R) { const { e } = this.w, W = this.ways; W.lay(e, R.rays, this.m.W, this.m.H); for (const q of R.blocks || NONE) { const p = this.spot(q.x, q.y, q.z); if (p) W.mind(p[0], p[1] - 56, p[0] + 84, p[1] - 34, 0.5); } if (R.link) { const T = R.at(R.k), o = T.pts[T.ids.indexOf(R.link)], p = o && this.spot(o.x, o.y, o.z); if (p) W.mind(p[0] - 8, p[1] - 62, p[0] + 32, p[1] + 8, 1); } W.sum(); }

  /** What the choice of marks hangs on, as one word. Its parts are looked at one by one, and the word is put together again only when one of them has changed */
  sig(S) {
    const R = this.raw, { e } = this.w, E = this.w.eye, c = e.cam.matrixWorld.elements, P = e.pad; let i = 0, old = this.word != null && E.length === 3 && P.length === 2; const is = (v) => { if (R[i] !== v) { R[i] = v; old = false; } i++; };
    is(E[0]); is(E[1]); is(E[2]); is(c[8]); is(c[9]); is(this.lang); is(S.sel); is(S.selB); is(S.stop); is(S.build); is(S.md); is(S.mark?.text); is(S.mark?.x); is(S.transport); is(S.cats?.size); is(S.found?.size); is(S.old); is(S.place?.id); is(S.year); is(S.zone?.kind); is(S.zone?.id); is(S.walk); is(S.projects?.length); is(S.signs?.length); is(S.signs?.key); is(S.night); is(this.hover); is(this.point?.b.id); is(S.route); is(S.reach?.sig); is(e.W); is(e.H); is(P[0]); is(P[1]); if (old) return this.word;
    return (this.word = [...E.map((q) => q.toFixed(1)), c[8].toFixed(3), c[9].toFixed(3), this.lang, S.sel, S.selB, S.stop, S.build, S.md, S.mark?.text, S.mark?.x, S.transport, S.cats?.size, S.found?.size, S.old, S.place?.id, S.year, S.zone?.kind, S.zone?.id, S.walk, S.projects?.length, S.signs?.length, S.signs?.key, S.night, this.hover, this.point?.b.id, S.route, S.reach?.sig, e.W, e.H, P.map((q) => q.toFixed(2))].join('|'));
  }
  /** S: what the app wants shown, t: time in milliseconds. Returns true while something still moves */
  draw(S, t) {
    const { m, w } = this, { e } = w; m.resize(e.W, e.H); if (S.hide) { m.clear(); m.all.clear(); this.see.clear(); return false; } const dt = clamp(t - this.t, 0, 64); this.t = t; const key = this.sig(S);
    if (S.still || t - this.ct > 110) { if (key !== this.key || this.late || t - this.ct > 900 || S.still) { this.key = key; this.ct = t; this.choose(S); this.show(); } }
    if (S.vehicles?.length) { let cars = null; for (const [id, q] of m.all) if (q.it.move) { if (!cars) { cars = this.cars; cars.clear(); for (const v of S.vehicles) cars.set(`v${v.id}`, v); } const v = cars.get(id); if (v) { q.x = q.it.x = v.x; q.y = q.it.y = v.y; q.z0 = q.it.z = v.z + 3.3; } } if (cars) cars.clear(); }
    return m.paint(e, { dt, t, still: !!S.still, night: S.night, moving: e.moving || !!S.walk, flat: this.calm, hover: this.hover, turn: w.view.az, top: S.clear[1], right: S.clear[2], rays: S.reach?.rays, grown: S.reach?.a }) || key !== this.key || this.late;
  }
  /** Hands the chosen marks over. New ones arrive one after the other, the nearest first */
  show() { const { m } = this, n = (this.n = (this.n || 0) + 1), fresh = this.out.filter((it) => !m.all.has(it.id)).sort((a, b) => b.f - a.f); const wait = new Map(fresh.map((it, i) => [it.id, Math.min(i * 26, 520)])); for (const it of this.out) m.want(it, n, wait.get(it.id) || 0); for (const q of m.all.values()) if (q.n !== n) q.on = false; }
  /** Lets every mark arrive again, for the first look at the map */
  again() { this.m.all.clear(); this.ct = -1e9; }

  /** The middle of the wall that faces the eye best, out metres before it, on the ground; last its direction */
  before(b, out = 0.5) { const e = this.w.eye, R = b.rings[0]; let best = 1e9, o = null; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 3) continue; const nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, ex = e[0] - x, ey = e[1] - y, D = Math.hypot(ex, ey), f = (nx * ex + ny * ey) / D; if (f < 0.12) continue; const c = D / (0.35 + f) - Math.min(L, 40) * 0.6; if (c < best) { best = c; o = [x + nx * out, y + ny * out, this.w.gz(x + nx * out, y + ny * out), Math.atan2(ny, nx)]; } } return o || [b.cx, b.cy, b.top + 1, 0]; }
  /** Where a block carries its number for someone in the street: at the foot of a wall that faces them, some twenty metres ahead.
      It stays there until it is passed, out of sight or far off. null: no wall of it is in view */
  front(b, out = 1.4) {
    const E = this.w.eye, c = this.w.e.cam.matrixWorld.elements, l = Math.hypot(c[8], c[9]) || 1, vx = -c[8] / l, vy = -c[9] / l, fits = (x, y, nx, ny) => { const ex = E[0] - x, ey = E[1] - y, D = Math.hypot(ex, ey) || 1, face = (nx * ex + ny * ey) / D, ahead = -(vx * ex + vy * ey) / D; return face < 0.1 || ahead < 0.72 || D < 6 ? 1e9 : Math.abs(D - 19) + (1 - ahead) * 30 + (1 - face) * 8; };
    const was = this.fronts.get(b.id); if (was && fits(was[0], was[1], was[3], was[4]) < 48) return was; const R = b.rings[0]; let best = 1e9, o = null;
    for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 3) continue; const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, n = Math.max(Math.round(L / 5), 1); for (let k = 0; k < n; k++) { const s = ((k + 0.5) / n) * L, x = p[0] + ux * s + uy * out, y = p[1] + uy * s - ux * out, f = fits(x, y, uy, -ux); if (f < best) { best = f; o = [x, y, this.w.gz(x, y), uy, -ux]; } } }
    if (this.fronts.size > 600) this.fronts.clear(); if (o) this.fronts.set(b.id, o); else this.fronts.delete(b.id); return o;
  }
  /** The mark under a point of the screen. The one that is open already goes first, and it counts as long as the point is on it as it is now or was before it opened, also on a plate that stands off (far) */
  hitAt([x, y]) { const on = (r) => r && x > r[0] && x < r[2] && y > r[1] && y < r[3], open = this.m.all.get(this.hover); if (open?.on && open.it.hit && (on(open.hold) || on(open.far))) return open; let best = null, d = 1e12; for (const q of this.m.all.values()) { if (!q.on || !q.it.hit || q.a < 0.4 || q.f < 0.1 || !q.p || (!on(q.r) && !on(q.far))) continue; const D = q.p[2] - (q.it.hot ? 1e6 : 0); if (D < d) { d = D; best = q; } } return best; }
  at(p) { return this.hitAt(p)?.it.hit || null; }
}
