// The application: one state object, one 3D world, and an interface that follows both.
import { World } from './world/world.js';
import { Ribbon, Ring, Fall } from './world/overlay.js';
import { U } from './gfx/common.js';
import { QUALITY } from './gfx/engine.js';
import { loadHydro, makeGeo } from './data.js';
import { Transit } from './live/transit.js';
import { Weather } from './live/weather.js';
import { Hydro, DT } from './sim/hydro.js';
import { depth } from './sim/storm.js';
import { sunAt, sunTimes } from './sky.js';
import { T, when } from './i18n.js';
import { Rig, FOV } from './ui/camera.js';
import { Labels, TTC, MINI } from './ui/labels.js';
import { Search } from './ui/search.js';
import { catOf } from './ui/icons.js';
import { prepareGrowth, growthTick, ghosts, today, Y0, Y1, STATE } from './ui/growth.js';
import { Ghosts } from './world/overlay.js';
import { Interface } from './ui/interface.js';
import { Paint } from './ui/paint.js';
import { clamp, lerp, el } from './util.js';
import * as THREE from 'three';

const HOUR = 36e5, $ = (s) => document.querySelector(s), store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };
const MINOR = new Set(['atm', 'terminal', 'parking', 'recycling', 'bicycle_parking', 'kiosk', 'toilets', 'loans', 'taxi', 'gambling']), RANK = ['mall', 'hospital', 'school', 'park', 'worship', 'kindergarten', 'clinic', 'culture', 'police', 'market', 'grocery', 'pharmacy', 'sight', 'sport', 'college', 'bank', 'restaurant', 'cafe', 'fuel', 'post'];
export const START = { x: 120, y: 40, dist: 1750, az: 205, el: 33 };

export class App {
  constructor(data) {
    this.D = data; const { d } = data, q = new URLSearchParams(location.hash.slice(1)), tz = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Tbilisi', ka = tz || navigator.languages?.some((l) => l.startsWith('ka')); this.d = d; this.geo = makeGeo(d.meta); this.q = q; const lv = store.get('gldani-quality');
    this.s = { lang: T[q.get('lang')] ? q.get('lang') : store.get('gldani-lang') || (ka ? 'ka' : 'en'), mode: q.get('mode') || 'district', page: null, sel: null, md: 0, open: innerWidth > 900, time: q.get('t') ? +new Date(q.get('t')) || Date.now() : Date.now(), live: !q.get('t'), playing: false, cats: new Set(), openNow: false, route: null, wx: 'real', labels: true, paint: 'none', layer: 'none', contours: false, storm: { T: 4, D: 1, amc: 2, drain: true, view: 0, on: false }, sunOn: true, sunDay: 3, cut: { on: false, dir: 'along', pos: 150 }, picking: false };
    this.quality = lv == null ? undefined : +lv; this.wx = new Weather(); this.early = this.wx.load(); this.places = data.places.p; this.d.metroAt = [-24.8, -1346]; this.facts = data.district; this.photos = data.photos; this.sources = data.sources; this.transport = data.transport; this.projects = data.construction.projects;
  }
  get t() { return T[this.s.lang]; }
  get ka() { return this.s.lang === 'ka'; }
  nm(o) { return (this.ka ? o?.ka || o?.en : o?.en || o?.ka) || ''; }
  when(ms) { return when(ms, this.s.lang); }

  async build(step) {
    const w = (this.w = new World($('#gl'), this.D, { quality: this.quality })), { d } = this; await w.build(step); this.e = w.e; w.fields; this.prepare(); this.transit = new Transit(d, this.geo, this.D.config?.transit); this.transit.cb = () => { this.syncFleet(); this.ui?.transit(); }; w.fleetFor(this.transit.list); this.search = new Search({ d, model: w.model, places: this.places, T, routes: this.transit.list });
    this.fall = new Fall(w.e, w.e.level ? 9000 : 3500); w.parts.push(this.fall); this.ring = new Ring(w.e, d.ground); this.lineBus = new Ribbon(w.e, d.ground); this.lineBack = new Ribbon(w.e, d.ground); this.border = new Ribbon(w.e, d.ground); this.labels = new Labels($('#text'), w); this.labels.lang = this.s.lang; this.paint = new Paint(this); this.s.year = today(); this.ghost = new Ghosts(w.e); prepareGrowth(this);
    this.rig = new Rig($('#gl'), w, { tap: (p) => this.tap(p), hover: (p) => (this.ptr = p), move: () => (this.viewed = performance.now()), grab: (on, b) => { $('#gl').style.cursor = on ? (b ? 'move' : 'grabbing') : ''; this.held = on; }, unfollow: () => this.follow(null), walk: (on) => this.walking(on) });
    const q = this.q, v = q.get('v')?.split(',').map(Number); Object.assign(w.view, START); w.view.z = d.ground(START.x, START.y); if (v?.length === 5 && v.every(Number.isFinite)) { this.rig.set({ x: v[0], y: v[1], dist: v[2], az: v[3], el: v[4] }, true); this.given = true; }
    this.ui = new Interface(this); this.applyTime(true); this.syncFleet(); this.ui.all(); this.mode(this.s.mode, true); return this;
  }
  /** Places get a height, the building they are in, and a spot on the outside of its wall */
  prepare() {
    const { w, d } = this, R = (c) => { const i = RANK.indexOf(c); return MINOR.has(c) ? 99 : i < 0 ? 40 : i; }; for (const p of this.places) {
      p.minor = MINOR.has(p.cat); const g = w.model.grid.at(p.x, p.y); let b = g && g.kind !== 11 ? g : null, best = 1e9, o = null; const near = b ? [b] : w.model.grid.near?.(p.x, p.y, 5) || []; for (const q of near) for (const r of [q.rings[0]]) for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length], ux = c[0] - a[0], uy = c[1] - a[1], L = Math.hypot(ux, uy); if (L < 0.6) continue; const k = clamp(((p.x - a[0]) * ux + (p.y - a[1]) * uy) / (L * L)), x = a[0] + ux * k, y = a[1] + uy * k, D = Math.hypot(p.x - x, p.y - y); if (D < best) { best = D; o = [x + (uy / L) * 0.9, y - (ux / L) * 0.9, q]; } }
      if (!b && o && best < 5) b = o[2]; p.b = b ? b.id : null; p.px = p.x; p.py = p.y; if (b && o && !['parking', 'playground', 'park'].includes(p.cat)) { p.x = o[0]; p.y = o[1]; } p.z = d.ground(p.x, p.y) + (b ? 3.7 + 3 * Math.max(0, (parseInt(p.level, 10) || 1) - 1) * (p.level ? 1 : 0) : 2.4);
    } this.places.sort((a, b) => R(a.cat) - R(b.cat)); this.byB = new Map(); for (const p of this.places) if (p.b != null) (this.byB.get(p.b) || this.byB.set(p.b, []).get(p.b)).push(p); this.photoB = new Map(); for (const f of this.photos) for (const b of f.b || []) (this.photoB.get(b) || this.photoB.set(b, []).get(b)).push(f);
    const L = (this.big = []), G = (x, y, u = 0) => d.ground(x, y) + u; d.lakes.forEach((l, i) => L.push({ id: `lake${i}`, x: l.at[0], y: l.at[1], z: l.level - d.datum + 1, ka: l.ka, en: ['Big Lake', 'Small Lake'][i] || l.en, water: true, min: 2.6, hit: { lake: i } })); const r = d.bertubani.ring, bx = r.reduce((a, p) => a + p[0], 0) / r.length, by = r.reduce((a, p) => a + p[1], 0) / r.length; this.bert = [bx, by]; L.push({ id: 'bert', x: bx, y: by, z: G(bx, by, 14), ka: 'ბერთუბანი', en: 'Bertubani', min: 2.4, hit: { bert: true } }); L.push({ id: 'metro', x: d.metroAt[0], y: d.metroAt[1], z: G(...d.metroAt, 9), ka: 'ახმეტელის თეატრი', en: 'Akhmeteli Theatre', icon: 'metro', metro: true, color: '#c8202b', min: 2.2, always: false, hit: { metro: true } });
    for (const p of this.places) if (['mall', 'hospital', 'park'].includes(p.cat) && (p.ka || p.en)) L.push({ id: p.id, x: p.x, y: p.y, z: p.z + (p.b != null ? w.model.list[p.b].h * 0.7 : 4), ka: p.ka, en: p.en, icon: catOf(p.cat).i, color: catOf(p.cat).color, min: 0.85, hit: { place: p } });
  }

  // ---- time and weather
  setTime(ms, live = false) { this.s.time = ms; this.s.live = live; this.applyTime(); this.ui.time(); }
  sky(ms = this.s.time) {
    const real = this.wx.at(ms), s = this.s, sim = s.mode === 'rain' && this.sim && s.storm.on; let o = real ? { ...real } : null; const kind = sim ? 'storm' : s.wx; if (kind !== 'real') { const k = { clear: { cloud: 8, rain: 0, snow: 0, snowDepth: 0, fog: 0, vis: 26000, direct: null, diffuse: null }, rain: { cloud: 96, rain: 5, snow: 0, snowDepth: 0, vis: 12000, direct: null, diffuse: null }, snow: { cloud: 92, rain: 0, snow: 1.1, snowDepth: 0.12, vis: 5200, temp: -3, direct: null, diffuse: null }, fog: { cloud: 100, rain: 0, snow: 0, snowDepth: 0, fog: 0.9, vis: 620, direct: null, diffuse: null }, storm: { cloud: 100, rain: s.storm.falling ? 9 : 0.3, wet: 1, snow: 0, snowDepth: 0, vis: 17000, direct: null, diffuse: null } }[kind]; o = { wind: 3, windDir: 320, temp: 12, ...o, ...k, made: true }; }
    if (!o) return { cloud: 18, wind: 2, windDir: 320, unknown: true }; const a = ((o.windDir + 180 - this.d.meta.bearing) * Math.PI) / 180, before = !o.made && !(o.rain > 0.05) ? Math.max(...[1, 2, 3].map((h) => (this.wx.at(ms - h * HOUR)?.rain || 0) / h)) : 0; return { ...o, fall: o.snow, snow: clamp((o.snowDepth || 0) / 0.035 + (o.snow > 0.2 ? 0.25 : 0)), wet: o.wet ?? clamp(before * 1.4), windAng: Math.atan2(Math.cos(a), Math.sin(a)) };
  }
  applyTime() {
    const { w, s } = this, x = (this.now = this.sky()); w.setTime(new Date(s.time), x); U.uWind.value.set(Math.cos(x.windAng || 0) * (x.wind || 0), Math.sin(x.windAng || 0) * (x.wind || 0)); this.fall?.set(x); const alt = sunAt(new Date(s.time)).alt, dark = alt < -3.5; if (dark !== this.dark) { this.dark = dark; document.documentElement.dataset.theme = dark ? 'night' : 'day'; $('meta[name=theme-color]')?.setAttribute('content', dark ? '#161d22' : '#f3f5f4'); } this.syncFleet(); this.need = true;
  }
  /** Live positions belong to the present; any other moment, or a silent feed, gets the labelled sample */
  syncFleet() { const t = this.transit; if (!t) return; const h = ((this.s.time / HOUR + 4) % 24 + 24) % 24, live = this.s.live && t.state === 'live', wait = this.s.live && (t.state === 'connecting' || t.state === 'quiet'), was = this.fleetMode; this.fleetMode = live ? 'live' : wait ? 'wait' : h >= 6.4 || h < 0.2 ? 'sample' : 'none'; t.preview(this.fleetMode === 'sample'); if (was !== this.fleetMode) { if (this.s.sel?.kind === 'vehicle') this.select(null); this.ui?.transit(); } this.need = true; }
  vehicles(t) { return this.fleetMode === 'none' || this.past ? [] : this.transit.now(t, this.d.ground); }

  // ---- choosing things
  tap(p) {
    if (this.s.picking) { this.s.picking = false; this.ui.hint(null); const h = this.w.pick(...p); if (h) this.walkTo(h.x, h.y); return; } const l = this.s.labels || this.rig.walk ? this.labels.at(p) : null; if (l) return this.fromHit(l);
    let v = null, bd = 1e9; for (const q of this.w.fleet.drawn) { const a = this.e.project(q.x, q.y, q.z + 1.6); if (!a) continue; const D = Math.hypot(a[0] - p[0], a[1] - p[1]), r = Math.max(13, (q.L * 0.42 * this.e.H) / (2 * Math.tan((this.e.cam.fov * Math.PI) / 360) * a[2])); if (D < r && D < bd) { bd = D; v = q; } } if (v) return this.select({ kind: 'vehicle', id: v.id }); const h = this.w.pick(...p); if (!h) return this.select(null);
    if (this.rig.walk) { if (h.b) { this.select({ kind: 'building', id: h.b.id }); } else this.rig.goto(h.x, h.y); return; } if (this.s.mode === 'rain' && this.sim?.t > 0 || this.s.mode === 'sun' && this.s.sunOn) return this.probe(h); if (h.b && !(this.past && h.b.yr > this.s.year)) return this.select({ kind: 'building', id: h.b.id }); const lk = this.d.lakes.findIndex((l) => inside(l.ring, h.x, h.y)); if (lk >= 0) return this.select({ kind: 'lake', id: lk }); this.select(null);
  }
  fromHit(h) { if (h.build) this.select({ kind: 'build', id: h.build }); else if (h.vehicle) this.select({ kind: 'vehicle', id: h.vehicle }); else if (h.stop != null) this.select({ kind: 'stop', id: h.stop }); else if (h.building != null) this.select({ kind: 'building', id: h.building }); else if (h.place) this.select({ kind: 'place', id: h.place.id }); else if (h.md) this.select({ kind: 'md', id: h.md }, true); else if (h.lake != null) this.select({ kind: 'lake', id: h.lake }); else if (h.metro) this.select({ kind: 'metro', id: 0 }); else if (h.bert) this.select({ kind: 'bert', id: 0 }); else if (h.photo) this.select({ kind: 'photo', id: h.photo.id }); }
  /** fly: also bring the thing into view */
  select(sel, fly) {
    const s = this.s, w = this.w, G = this.d.ground; if (this.rig.follow && sel?.kind !== 'vehicle') this.follow(null); s.sel = sel; this.mark = null; this.ring.set(null); this.u = null; U.uSel.value = -1; if (s.md && sel?.kind !== 'md') s.md = 0; if (sel?.kind !== 'route' && sel?.kind !== 'vehicle' && sel?.kind !== 'stop' && s.route) { s.route = null; } let to = null; const k = sel?.kind, near = (x, y, dist, o = {}) => ({ x, y, dist: Math.min(Math.max(w.view.dist, dist * 0.55), dist), el: clamp(w.view.el, 26, 55), ...o });
    if (k === 'building') { const b = w.model.list[sel.id]; if (this.past && b.yr > s.year - 1) this.setYear(b.yr + 1.2); U.uSel.value = b.id; this.mark = { x: b.cx, y: b.cy, z: b.top + 1, text: b.num ? (b.kind === 1 ? this.t.block(b.num) : this.t.house(b.num)) : (b.name && this.nm({ ka: b.name[0], en: b.name[1] })) || this.t.b.kind[b.kind] }; to = near(b.cx, b.cy, clamp(Math.sqrt(b.area) * 6 + b.h * 2.4, 90, 330)); }
    if (k === 'place') { const p = this.places.find((q) => q.id === sel.id); sel.p = p; if (p.b != null) U.uSel.value = p.b; else this.ring.set([p.x, p.y], catOf(p.cat).color, 7); to = near(p.x, p.y, p.b != null ? 130 : 190); }
    if (k === 'stop') { const p = w.props.stops[sel.id]; this.ring.set([p.x, p.y], TTC, 7); to = near(p.x, p.y, 72, { dist: 72, el: 24 }); this.arrivals(sel.id); } if (k === 'route') { s.route = sel.id; to = this.routeView(sel.id); } if (k === 'vehicle') { const v = w.fleet.drawn.find((q) => q.id === sel.id); s.route = v?.v.ref || s.route; if (v) to = near(v.x, v.y, 110); }
    if (k === 'md') { const m = this.d.md[sel.id - 1]; s.md = sel.id; to = { x: m.c[0], y: m.c[1], dist: clamp(Math.sqrt(m.ha) * 190, 620, 1150), el: 42 }; } if (k === 'lake') { const l = this.d.lakes[sel.id]; to = { x: l.at[0], y: l.at[1], dist: sel.id ? 700 : 1300, el: 24 }; } if (k === 'metro') { const [x, y] = this.d.metroAt; this.ring.set([x, y], '#c8202b', 9); to = near(x, y, 260); } if (k === 'bert') to = { x: this.bert[0], y: this.bert[1], dist: 900, el: 38 };
    if (k === 'street') { const p = this.d.streets.filter((q) => q[0] === sel.id).sort((a, b) => b[6] - a[6])[0]; sel.st = p; to = near(p[3], p[4], 420, { el: 38 }); this.lineStreet = true; } if (k === 'photo') { const f = this.photos.find((q) => q.id === sel.id); if (f?.x != null) { this.ring.set([f.x, f.y], '#ffb22e', 6); to = { x: f.x, y: f.y, dist: 170, el: 24, az: f.heading != null ? (f.heading - this.d.meta.bearing + 180 + 360) % 360 : w.view.az }; } } if (k === 'build') { const p = this.projects.find((q) => q.id === sel.id); if (p?.b?.length) U.uSel.value = p.b[0]; if (p && !p.ring && !p.b?.length) this.ring.set([p.x, p.y], STATE[p.status], 9); if (p) to = near(p.x, p.y, 260); } if (k === 'project') { const p = this.facts.projects.find((q) => q.id === sel.id); if (p?.x != null) { this.ring.set([p.x, p.y], '#ffb22e', Math.sqrt((p.area_m2 || 900) / Math.PI)); to = near(p.x, p.y, 300); } }
    if (to && fly && !this.rig.walk) { if (['building', 'place', 'stop', 'vehicle', 'metro', 'build'].includes(k)) { const b = k === 'building' ? w.model.list[sel.id] : null; Object.assign(to, w.open(to.x, to.y, b ? b.top - 2 : G(to.x, to.y) + 2.5, to.dist, k === 'place' && sel.p.b != null ? 24 : to.el, w.view.az, b ? Math.sqrt(b.area) * 0.7 : 2)); } this.rig.to(to); } else if (to && k !== 'md' && k !== 'route' && !this.rig.walk) this.nudge(to); this.lines(); this.ui.card(); this.need = true; this.hash();
  }
  /** Moves the camera only as far as needed for the chosen thing not to hide under a panel */
  nudge(to) { const p = this.e.project(to.x, to.y, this.d.ground(to.x, to.y) + 4), r = this.ui.clear(); if (!p || p[0] < r[0] + 40 || p[0] > r[2] - 40 || p[1] < r[1] + 60 || p[1] > r[3] - 40) this.rig.to({ x: to.x, y: to.y }, 700); }
  lines() {
    const s = this.s, r = s.route && this.transit.routes.get(s.route); if (r) { const main = r.dirs.flatMap((q) => q.line), c = r.mini ? MINI : TTC; this.lineBus.set(main, { color: r.mini ? '#3f86d8' : '#0c9a68', width: 1.7, px: 5.5, flow: 1, alpha: 0.9, side: 1.9 }); this.routeStops = new Set(r.dirs.flatMap((q) => q.stops || [])); if (!this.routeStops.size) this.d.stops.forEach((q, i) => q[5].includes(r.ref) && this.routeStops.add(i)); } else { this.lineBus.set(null); this.routeStops = null; }
    const st = s.sel?.kind === 'street' ? this.d.streets.filter((q) => q[0] === s.sel.id).map(([, , , x, y, a, len]) => { const c = Math.cos((a * Math.PI) / 180), n = Math.sin((a * Math.PI) / 180), h = Math.min(len, 220) / 2; void h; return [[x - c * 30, y - n * 30], [x + c * 30, y + n * 30]]; }) : null; this.lineBack.set(null); void st; const m = s.md ? [this.d.md[s.md - 1]] : s.mode === 'district' && !s.sel && !s.route ? this.d.md : []; this.border.set(m.map((q) => [...q.ring, q.ring[0]]), { color: s.md ? '#ffb22e' : '#ffffff', width: 3, px: s.md ? 18 : 10, flow: 3, alpha: s.md ? 1 : 0.55 });
  }
  routeView(ref) { const r = this.transit.routes.get(ref); if (!r) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of r.dirs) for (const l of q.line) for (const [x, y] of l) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, dist: clamp(Math.max(x1 - x0, (y1 - y0) * 0.8) * 1.35, 700, 3600), el: 48 }; }
  async arrivals(i) { this.arr = undefined; const id = this.d.stops[i][0]; try { this.arr = this.fleetMode === 'live' ? await this.transit.arrivals(id) : null; } catch { this.arr = null; } if (this.s.sel?.kind === 'stop' && this.s.sel.id === i) this.ui.arrivals(); }
  follow(id) { const was = this.following; this.following = id; if (!id) { this.rig.follow = null; if (was) this.ui.card(); return; } this.rig.stop(); this.rig.view.dist = Math.min(this.rig.view.dist, 62); this.rig.view.el = Math.min(this.rig.view.el, 17); this.rig.follow = () => this.w.fleet.drawn.find((v) => v.id === this.following); this.ui.card(); }
  probe(h) {
    if (this.s.mode === 'sun') { const v = this.w.fields.hoursAt(h.x, h.y); this.mark = { x: h.x, y: h.y, z: h.z + 0.5, text: `${(Math.round(v * 10) / 10).toLocaleString(this.ka ? 'ka-GE' : 'en')} ${this.t.s.h}` }; this.s.probe = { h: v }; } else { const f = (v) => `${Math.round(v * 100)} ${this.t.w.cm}`, r = h.b ? this.sim.beside(h.b) : this.sim.probe(h.x, h.y); if (r) { this.probeAt = h; this.mark = { x: h.x, y: h.y, z: h.z + 0.5, text: r.peak < 0.02 ? this.t.r.dry : `${f(r.depth)}, ${this.t.r.peak} ${f(r.peak)}` }; } } this.ring.set([h.x, h.y, h.b ? h.z : undefined], '#ffb22e', 3); this.need = true;
  }

  // ---- modes
  mode(m, first) {
    const s = this.s, was = s.mode; s.mode = m; s.page = null; if (!first) { s.sel = null; s.md = 0; if (m !== 'transport') s.route = null; this.select(null); s.open = true; } if (was === 'rain' && m !== 'rain') { s.storm.on = false; this.applyTime(); } if (m === 'sun') this.sunMap(); this.paint.apply(); this.lines(); s.yplay = false; this.ghost.set(m === 'build' ? ghosts(this) : null); this.setYear(m === 'build' && was === 'build' ? s.year : today()); if (m === 'rain') this.hydro(); this.ui.all(); this.need = true;
  }
  sunDate() { const y = new Date(this.s.time).getUTCFullYear(), k = this.s.sunDay; return k === 3 ? new Date(this.s.time) : new Date(Date.UTC(y, [11, 2, 5][k], [21, 20, 21][k], 9)); }
  sunMap() { if (this.s.mode !== 'sun') return; if (this.s.sunOn) { this.w.fields.sunHours(this.sunDate(), this.e.level ? 15 : 25); } this.mark = null; this.ring.set(null); this.paint.apply(); this.need = true; }
  async hydro() { if (this.sim || this.simBad) return this.sim; if (!Hydro.supported(this.e.r)) { this.simBad = true; this.ui.panel(); return null; } const d = await loadHydro(); this.sim = new Hydro(this.e.r, d); this.simD = d; const g = this.w.ground.gu; g.uWaterR.value.set(d.x0, d.y0, d.d, d.d); this.resetStorm(); this.ui.panel(); return this.sim; }
  stormMm() { const s = this.s.storm; return depth([2, 5, 10, 25, 50, 100, 300][s.T], [0.5, 1, 3, 6][s.D]); }
  resetStorm() { const s = this.s.storm; if (!this.sim) return; this.sim.reset({ mm: this.stormMm(), hours: [0.5, 1, 3, 6][s.D], amc: s.amc, drain: s.drain ? 10 : 0 }); s.on = false; s.falling = false; this.bal = null; this.mark = null; this.ring.set(null); this.showWater(); }
  showWater() { const g = this.w.ground.gu, on = this.s.mode === 'rain' && this.sim?.t > 0; g.uWaterK.value = on ? 1 : 0; g.uWaterM.value = this.s.storm.view; g.uWater.value = this.sim?.h[0].texture || null; this.need = true; }
  async rain(on) { const sim = await this.hydro(); if (!sim) return; if (on && sim.t >= sim.end) this.resetStorm(); this.s.storm.on = on; this.applyTime(); this.ui.panel(); }

  // ---- years of building
  setYear(y) { const s = this.s; s.year = clamp(y, Y0, Y1); const past = s.mode === 'build' && s.year < today() - 0.3; if (past !== !!this.past) { this.past = past; for (const q of this.w.props.parked) q.off = past; this.syncFleet(); } U.uPast.value = past ? clamp((2006 - s.year) / 26, 0, 1) : 0; this.w.city.year(past ? s.year : null); growthTick(this); this.need = true; }
  playYears() { const s = this.s; if (s.yplay) { s.yplay = false; this.setYear(s.year); return; } if (s.year > today() - 0.5) { s.year = Y0; this.rig.to({ ...START, dist: 2500, el: 40, az: this.w.view.az }, 1500); } s.yplay = true; this.need = true; }

  home() { this.rig.to({ ...START }, 1300); }

  // ---- walking
  pickWalk() { if (this.rig.walk) return this.rig.leave(); if (this.w.view.dist < 260) { const v = this.w.view; return this.walkTo(v.x, v.y); } this.s.picking = true; this.ui.hint(this.t.walk.pick); }
  walkTo(x, y) { this.s.picking = false; this.ui.hint(null); const v = this.w.view; if (!this.rig.enter(x, y, v.az + 180)) this.ui.toast(this.t.walk.pick); }
  walking(on) { document.documentElement.classList.toggle('walk', on); this.e.dirty = true; this.s.open = on ? false : innerWidth > 900; this.ui.all(); this.ui.walk(on); this.need = true; }
  streetHere() { const k = this.rig.walk; if (!k) return null; let b = null, d = 60; for (const q of this.d.streets) { const a = (q[5] * Math.PI) / 180, dx = k.x - q[3], dy = k.y - q[4], u = clamp(dx * Math.cos(a) + dy * Math.sin(a), -q[6] / 2, q[6] / 2), D = Math.hypot(dx - Math.cos(a) * u, dy - Math.sin(a) * u); if (D < d) { d = D; b = q; } } return b; }

  // ---- settings, links
  lang(l) { this.s.lang = l; this.labels.lang = l; this.labels.sp.clear(); store.set('gldani-lang', l); document.documentElement.lang = l; document.title = this.ka ? 'გლდანი: ცოცხალი 3D რუკა' : 'Gldani: a living 3D map'; const sel = this.s.sel; this.ui.build(); this.ui.all(); if (sel) this.select(sel); this.need = true; }
  setQuality(i) { store.set('gldani-quality', i); if (i !== this.e.level) { this.hash(); location.reload(); } }
  hash() { clearTimeout(this.ht); this.ht = setTimeout(() => { const v = this.w.view, s = this.s, q = new URLSearchParams(); if (!this.rig.walk) q.set('v', [v.x, v.y, v.dist, v.az, v.el].map((n) => Math.round(n)).join(',')); if (s.mode !== 'district') q.set('mode', s.mode); if (s.sel && ['building', 'place', 'stop', 'route', 'md', 'street', 'lake', 'photo'].includes(s.sel.kind)) q.set('sel', `${s.sel.kind}:${s.sel.id}`); if (!s.live) q.set('t', new Date(s.time).toISOString().slice(0, 16) + 'Z'); if (this.q.get('lang')) q.set('lang', s.lang); history.replaceState(null, '', `#${q}`); }, 400); }
  open() { const p = this.q.get('sel')?.match(/^(\w+):(.+)$/); if (p) { const id = /^(building|stop|md|lake)$/.test(p[1]) ? +p[2] : p[2]; try { this.select({ kind: p[1], id }, !this.given); } catch { this.select(null); } } }

  // ---- the loop
  start() {
    this.transit.start(); const wx = () => this.wx.load().then(() => { this.applyTime(); this.ui.all(); if (this.wx.error) setTimeout(wx, 45e3); }); this.early.then(() => { this.applyTime(); this.ui.all(); if (this.wx.error) setTimeout(wx, 8e3); }); setInterval(() => !document.hidden && this.wx.load().then(() => this.applyTime()), 9e5); this.open(); let last = 0, slow = 0; const loop = (t) => { requestAnimationFrame(loop); this.tick(t, t - last) && (slow = 0); last = t; void slow; }; requestAnimationFrame(loop); addEventListener('resize', () => { this.need = true; this.ui.resize(); });
  }
  tick(t, dt) {
    const { s, rig, w, e } = this; if (document.hidden) return false; if (s.live && t - (this.lt || 0) > 20000) { this.lt = t; s.time = Date.now(); this.applyTime(); this.ui.time(); } if (s.playing) { s.time += Math.min(dt, 100) * 1500; if (t - (this.pt || 0) > 66) { this.pt = t; this.applyTime(); this.ui.time(); } }
    if (s.yplay) { s.year = Math.min(s.year + (Math.min(dt, 100) / 1000) * 2.7, Y1); if (s.year >= today()) { s.yplay = false; s.year = today(); } this.setYear(s.year); }
    rig.tick(t); const busy = rig.busy || !!rig.walk || t - rig.moved < 350, storm = s.storm.on && s.mode === 'rain'; if (storm) this.runStorm(t); const near = w.view.dist < 1400, life = this.fleetMode !== 'none' || near || this.fall.k > 0 || this.lineBus.moving || this.ring.on, gap = busy || s.playing || s.yplay || this.fade || storm ? 0 : this.need || e.dirty ? 0 : life ? (near ? 30 : 48) : 1e9; const [l, r2] = this.ui.pads(), k = clamp(dt / 160); e.pad[0] = Math.abs(l - e.pad[0]) < 0.002 ? l : lerp(e.pad[0], l, k); e.pad[1] = Math.abs(r2 - e.pad[1]) < 0.002 ? r2 : lerp(e.pad[1], r2, k); const moving = e.pad[0] !== l || e.pad[1] !== r2; if (!moving && t - (this.drawn || 0) < gap) return false; this.draw(t, dt); if (busy && !s.playing) e.adapt(dt); return true;
  }
  draw(t, dt = 16) {
    const { s, w, e, rig } = this; this.drawn = t; this.need = false; const list = this.vehicles(performance.now()), sel = s.sel?.kind === 'vehicle' ? s.sel.id : null, drawn = w.fleet.update(list, t, sel); this.hover(); e.moving = rig.busy; w.frame(t); if (sel && t - (this.vt || 0) > 900) { this.vt = t; this.ui.vehicle(drawn.find((v) => v.id === sel)); } if (rig.walk && t - (this.wt || 0) > 500) { this.wt = t; this.ui.walkStreet(this.streetHere()); } if (t - (this.ct || 0) > 80) { this.ct = t; this.ui.compass(); } if (rig.moved > (this.hm || 0) && !rig.busy) { this.hm = performance.now(); this.hash(); this.ui.moved(); }
    const busy = new Set(); for (const v of list) if (v.stop != null) busy.add(v.stop); this.busy = busy; const p = s.sel?.kind === 'place' ? s.sel.p : null, tr = s.mode === 'transport' || !!s.route, d2 = this.d.stops;
    this.fade = this.labels.draw({ t: this.t, year: this.past ? s.year : null, md0: this.md0, hide: !s.labels && !rig.walk, still: !!this.still, reserve: this.ui.covers(), vehicles: drawn.filter((v) => !s.route || v.v.ref === s.route || v.id === sel), sel, transport: tr, line: this.routeStops, busy, stop: s.sel?.kind === 'stop' ? s.sel.id : null, stopName: (i) => ({ ka: d2[i][1], en: d2[i][2] }), places: s.mode === 'transport' && !p ? null : this.places, cats: s.cats.size ? s.cats : null, found: this.found, place: p, selB: s.sel?.kind === 'building' ? s.sel.id : -1, md: s.md, district: s.mode === 'district', big: this.big, mark: this.mark, walk: !!rig.walk, noNum: false, year: this.past ? s.year : 0, projects: s.mode === 'build' ? this.projects : null, build: s.sel?.kind === 'build' ? s.sel.id : null }, dt);
  }
  hover() { const p = this.ptr; if (!p || this.held || this.rig.busy || matchMedia('(hover: none)').matches) { if (U.uHov.value !== -1) U.uHov.value = -1; return; } if (p === this.pp && !this.need) return; this.pp = p; const l = this.labels.at(p); let id = -1; if (!l && !this.s.picking) { this.w.place(); const h = this.w.pick(...p); if (h?.b) id = h.b.id; } U.uHov.value = id === U.uSel.value ? -1 : id; $('#gl').style.cursor = l || id >= 0 ? 'pointer' : this.s.picking ? 'crosshair' : ''; }
  runStorm(t) { const s = this.s.storm, sim = this.sim, n = clamp(Math.round((Math.min(t - (this.st || t), 60) * 0.42) / DT) || 4, 4, this.e.level ? 16 : 8); this.st = t; sim.step(n); /* about seven minutes of storm a second */ const f = sim.t / 3600 < [0.5, 1, 3, 6][s.D]; if (f !== s.falling) { s.falling = f; this.applyTime(); } this.showWater(); if (t - (this.bt || 0) > 450) { this.bt = t; this.bal = sim.balance(); this.ui.balance(); if (this.probeAt && this.mark) this.probe(this.probeAt); } if (sim.t >= sim.end) { s.on = false; this.applyTime(); this.ui.panel(); } }
}
const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
void THREE; void QUALITY; void el; void sunTimes; void FOV;
