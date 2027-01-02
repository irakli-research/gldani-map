// The light map: the same information as the full one (src/core.js, src/ui) over a white model that a phone opens in a moment.
// What only the full map can do, walks, rides, the tour, rain, sun and the ideas to try, is asked for there.
import { START, Core } from '../core.js';
import { Transit } from '../live/transit.js';
import { Labels } from '../ui/labels.js';
import { Search } from '../ui/search.js';
import { Maps } from '../ui/maps.js';
import { Paint } from '../ui/paint.js';
import { Reach, TO } from '../ui/reach.js';
import { Interface } from '../ui/interface.js';
import { Flats } from '../flat/flat.js';
import { Holo } from '../holo/holo.js';
import { prepareGrowth, today, Y1 } from '../ui/growth.js';
import { T } from '../i18n.js';
import { loadReach, pip } from '../data.js';
import { clamp, lerp } from '../util.js';
import { swap } from '../ui/choice.js';
import { LiteRig } from './rig.js';
import { LiteNames } from './names.js';
import { Border, CardMarks, Circle, LiteFleet, LiteWorld, Strip, kit } from './world.js';

/** The panels that need nothing but information */
const MODES = [['district', 'block'], ['places', 'pin'], ['transport', 'bus'], ['weather', 'cloud'], ['build', 'crane'], ['next', 'people'], ['care', 'lift'], ['layers', 'layers']];
const $ = (s) => document.querySelector(s), NONE = { i: [], d: [], pts: [], ids: [], out: [] };
/** Stands in for the distances until they are fetched: most visitors never ask for them */
const NEAR = { to: {}, at: () => NONE, tick: () => false, counts: () => false, facts: () => [], sum: () => [], k: null, cats: null, pts: null, of: null, blocks: null, rays: null, sig: '', a: 0, off: true };
/** The view that holds the whole model on a screen that stands upright */
const TALL = { x: 130, y: 130, dist: 3300, az: 200, el: 44 };

/** Colours the buildings as the full map does; the distances are fetched when they are first chosen */
class LitePaint extends Paint { apply() { const { s } = this.app; if (this.app.reach.off && ((s.mode === 'layers' && s.paint in TO) || s.mode === 'next')) this.app.ways(); super.apply(); } scheme(k) { return k in TO && this.app.reach.off ? null : super.scheme(k); } colour() { if (this.app.reach.off && this.app.s.mode === 'next') return void this.app.w.city.paint(null, 0); super.colour(); } }

export class LiteApp extends Core {
  constructor(data) { super(data); const { s, d } = this; this.light = true; this.modes = MODES; /* a link to what only the full map has: it is offered there, and goes on as it is */ if (['tour', 'door', 'light', 'idea', 'bins'].some((k) => this.q.has(k)) || !MODES.some(([m]) => m === s.mode)) { this.meant = location.hash; s.mode = 'district'; } s.time = Date.now(); s.live = true; this.dark = false; d.datum = d.meta.z0; }
  get first() { return innerWidth < innerHeight ? TALL : START; }

  async build(scene) {
    const { d, D } = this, w = (this.w = new LiteWorld(scene, D)); this.scene = scene; this.e = w.e; this.prepare(); this.transit = new Transit(d, this.geo, D.config?.transit); this.transit.cb = () => { this.syncFleet(); this.ui?.transit(); }; this.search = new Search({ d, model: w.model, places: this.places, T, routes: this.transit.list });
    this.fleet = new LiteFleet(scene, this.transport); this.ring = new Circle(scene); this.walls = new Border(scene, d.md.map((m) => m.ring)); this.lift = { set() {}, of: null }; this.lineBus = new Strip(scene, 'bus'); this.lineBack = new Strip(scene, 'street', { color: '#d9573f', alpha: 0.5 }); this.border = new Strip(scene, 'plot'); this.planLine = Object.fromEntries(['next', 'centre', 'reserve'].map((k) => [k, new Strip(scene, `plan-${k}`)])); this.ghost = { set: (L) => scene.volumes(L) };
    this.labels = new Labels($('#text'), w); this.labels.m = new CardMarks($('#text')); this.labels.lang = this.s.lang; this.maps = new Maps(this, kit(scene)); this.reach = NEAR; this.paint = new LitePaint(this); this.s.year = today(); prepareGrowth(this); w.names = this.names = scene.names = new LiteNames(w, D.names, scene);
    this.rig = new LiteRig($('#gl'), scene, { tap: (p) => this.tap(p), hover: (p) => (this.ptr = p), move: () => (this.viewed = performance.now()), grab: (on, b) => { $('#gl').style.cursor = on ? (b ? 'move' : 'grabbing') : ''; this.held = on; }, unfollow: () => this.follow(null) });
    const v = this.q.get('v')?.split(',').map(Number); this.rig.set({ ...this.first }, true); if (v?.length === 5 && v.every(Number.isFinite)) { this.rig.set({ x: v[0], y: v[1], dist: v[2], az: v[3], el: v[4] }, true); this.given = true; }
    this.flats = new Flats(this, { set: (L) => scene.volumes(L, 'flat') }); this.ui = new Interface(this); this.holo = new Holo(this); this.applyTime(); this.ui.all(); this.mode(this.s.mode, true); scene.calm = this.labels.calm; return this;
  }

  // ---- what the full map does in its own way
  glow(id) { this.scene.sel = id; this.scene.dirty = true; }
  away() {}
  aged() {}
  /** The model keeps its light: time and weather are told, not shown */
  applyTime() { this.now = this.sky(); this.syncFleet(); this.need = true; }
  home() { this.rig.to({ ...this.first }, 1300); }
  tour() { this.swap(); }
  /** Over to the full map. A phone is asked first */
  swap() { const m = this.t.map, go = () => swap(this.meant ? null : this, 'full', this.meant); matchMedia('(pointer: coarse)').matches ? this.ui.ask(m.title, m.ask, m.yes, m.no, go) : go(); }
  open() { if (this.meant) { const m = this.t.map; this.ui.ask(m.title, `${m.only} ${m.ask}`, m.yes, m.no, () => swap(null, 'full', this.meant)); setTimeout(() => (this.meant = null), 6e4); } else super.open(); }
  /** The distances on foot (src/ui/reach.js), fetched when something first asks for them. What is on show is then told anew */
  ways() { return (this.waysP ??= loadReach().then((far) => { Object.assign(this.D.far, far); this.reach = new Reach(this); this.paint.apply(); this.ui.panel(); }).catch((x) => { console.warn('reach', x); this.waysP = null; })); }
  select(sel, fly) { super.select(sel, fly); if (this.reach.off && ['building', 'md', 'flat'].includes(sel?.kind)) this.ways(); }
  tap(p) {
    const { s, w } = this, l = s.labels ? this.labels.at(p) : null; if (l) return this.fromHit(l); let v = null, bd = 1e9; for (const q of w.fleet.drawn) { const a = this.e.project(q.x, q.y, q.z + 1.6); if (!a) continue; const D = Math.hypot(a[0] - p[0], a[1] - p[1]); if (D < 16 && D < bd) { bd = D; v = q; } } if (v) return this.select({ kind: 'vehicle', id: v.id });
    const h = w.pick(...p); if (!h?.on) return this.select(null); if (s.mode === 'layers' && this.maps.D[s.layer]) return this.probe(h); if (h.b && h.b.kind !== 11 && !(this.past && h.b.yr > s.year)) return this.select({ kind: 'building', id: h.b.id }); this.lies(h);
  }

  // ---- the loop
  start() {
    if (this.gate?.now) this.chat(); // opened by an invitation to the chat
    this.transit.start(); const wx = () => this.wx.load().then(() => { this.applyTime(); this.ui.all(); if (this.wx.error) setTimeout(wx, 45e3); }); this.early.then(() => { this.applyTime(); this.ui.time(); if (this.s.mode === 'weather') this.ui.panel(); if (this.wx.error) setTimeout(wx, 8e3); }); setInterval(() => !document.hidden && this.wx.load().then(() => this.applyTime()), 9e5); this.open(); this.names.cut(); let last = 0; const loop = (t) => { requestAnimationFrame(loop); this.tick(t, t - last); last = t; }; requestAnimationFrame(loop); addEventListener('resize', () => { this.need = true; this.ui.resize(); });
  }
  tick(t, dt) {
    const { s, rig, e, scene } = this; if (document.hidden || scene.lost) return; if (t - (this.lt || 0) > 20000) { this.lt = t; s.time = Date.now(); this.applyTime(); this.ui.time(); } if (s.yplay) { s.year = Math.min(s.year + (Math.min(dt, 100) / 1000) * 2.7, Y1); if (s.year >= today()) { s.yplay = false; s.year = today(); } this.setYear(s.year); }
    rig.tick(t); const busy = rig.busy, [l, r] = this.ui.pads(), P = e.pad, k = clamp(dt / 160); for (const [i, v] of [l, r].entries()) if (P[i] !== v) { P[i] = Math.abs(v - P[i]) < 0.002 ? v : lerp(P[i], v, k); this.need = true; }
    const cars = this.fleetMode === 'live' && !this.past && this.w.view.dist < 2600; /* seen from farther off a bus does not seem to move */ if (!(busy || this.need || scene.dirty || this.fade || s.yplay) && !(cars && t - this.drawn > (this.w.view.dist < 500 ? 50 : 120))) return; this.pace(busy, dt); this.draw(t, dt);
  }
  /** A slow phone draws the moving picture with fewer points, and the resting one with all of them */
  pace(busy, dt) { const { scene } = this; if (busy && this.was && dt < 200) { this.ms = lerp(this.ms ?? 16, dt, 0.08); this.n = (this.n || 0) + 1; if (this.n > 24 && this.ms > 27 && (this.fine ?? 2) > 1) { this.fine = Math.max((this.fine ?? 2) - 0.5, 1); this.n = 0; this.ms = 16; } } this.was = busy; const cap = busy ? this.fine ?? 2 : 2; if (cap !== scene.cap) { scene.cap = cap; scene.dirty = true; } }
  draw(t, dt = 16) {
    const { s, w, rig, scene } = this; this.drawn = t; this.need = false; this.flats.tick(); scene.resize(); scene.place(); const list = this.vehicles(performance.now()), sel = s.sel?.kind === 'vehicle' ? s.sel.id : null; this.fleet.update(list, sel); const drawn = (w.fleet.drawn = this.fleet.drawn); this.hover(t); w.e.moving = scene.e.moving = rig.busy; const N = this.names; N.on = s.labels; N.lang = s.lang; N.still = !!this.still; N.pick = s.sel?.kind === 'street' ? s.sel.id : null;
    const fan = this.reach.tick(clamp(dt, 0, 64), this.labels.calm), named = N.tick(t); scene.draw(t); if (sel && t - (this.vt || 0) > 900) { this.vt = t; this.ui.vehicle(drawn.find((v) => v.id === sel)); } if (t - (this.ct || 0) > 80) { this.ct = t; this.ui.compass(); } if (rig.moved > (this.hm || 0) && !rig.busy) { this.hm = performance.now(); this.hash(); this.ui.moved(); }
    const busy = new Set(); for (const v of list) if (v.stop != null) busy.add(v.stop); const p = s.sel?.kind === 'place' ? s.sel.p : null, d2 = this.d.stops;
    this.fade = this.labels.draw({ t: this.t, md0: this.md0, hide: !s.labels, still: !!this.still, night: false, reserve: this.ui.covers(), clear: this.ui.clear(), time: s.time, vehicles: drawn.filter((v) => !s.route || v.v.ref === s.route || v.id === sel), sel, route: s.route, transport: s.mode === 'transport' || !!s.route, line: this.routeStops, busy, stop: s.sel?.kind === 'stop' ? s.sel.id : null, stopName: (i) => ({ ka: d2[i][1], en: d2[i][2] }), places: s.mode === 'transport' && !p ? null : this.places, cats: this.reach.cats || (s.cats.size ? s.cats : null), reach: this.reach.k ? this.reach : null, found: this.found, old: s.mode === 'district' && s.page === 'heritage', place: p, holo: !!this.holo.on, selB: s.sel?.kind === 'building' ? s.sel.id : -1, md: s.md, district: s.mode === 'district', big: this.big, mark: this.mark, walk: false, year: this.past ? s.year : 0, projects: s.mode === 'build' && s.show.work && !this.past ? this.projects : null, build: s.sel?.kind === 'build' ? s.sel.id : null, signs: this.signs(), own: null, zone: this.past ? null : s.zone }, t) || fan || named;
    this.holo.draw();
  }
}
export const board = (s, G) => Object.assign(s, { ground: G.ground, inside: (x, y) => pip(s.frame, x, y) });
