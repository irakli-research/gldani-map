// The application: one state object, one 3D world, and an interface that follows both.
import { World } from './world/world.js';
import { Reel } from './world/reel.js';
import { Ribbon, Ring, Fall, Walls } from './world/overlay.js';
import { U, tier } from './gfx/common.js';
import { FLIGHT, MAP, REEL } from './gfx/pace.js';
import { loadHydro } from './data.js';
import { Transit } from './live/transit.js';
import { Hydro, DT } from './sim/hydro.js';
import { depth } from './sim/storm.js';
import { sunAt } from './sky.js';
import { T } from './i18n.js';
import { Rig } from './ui/camera.js';
import { Labels, within } from './ui/labels.js';
import { Search } from './ui/search.js';
import { prepareGrowth, today, Y1 } from './ui/growth.js';
import { LiftView } from './world/liftview.js';
import { Maps } from './ui/maps.js';
import { kit } from './ui/mapkit.js';
import { Ghosts } from './world/overlay.js';
import { Interface } from './ui/interface.js';
import { Tip } from './ui/tip.js';
import { Speech } from './patrol/speech.js';
import { Paint } from './ui/paint.js';
import { Reach } from './ui/reach.js';
import { Perf } from './ui/perf.js';
import { Flats } from './flat/flat.js';
import { load as lakeside } from './lake/gate.js';
import { Holo } from './holo/holo.js';
import { clamp, lerp } from './util.js';
import { swap } from './ui/choice.js';
import { $, Core, START, store } from './core.js';

export { START };

export class App extends Core {
  async build(step) {
    const w = (this.w = new World($('#gl'), this.D, { quality: this.quality })), { d } = this; w.e.fell = () => this.fell?.(w.e); document.documentElement.classList.toggle('flat', !w.e.level); this.D.guard?.run(w.e.level); await w.build(step); this.e = w.e; w.fields; this.prepare(); this.transit = new Transit(d, this.geo, this.D.config?.transit); this.transit.cb = () => { this.syncFleet(); this.ui?.transit(); }; w.fleetFor(this.transit.list); w.props.halts.ask = (id) => this.transit.arrivals(id); this.search = new Search({ d, model: w.model, places: this.places, T, routes: this.transit.list });
    this.fall = new Fall(w.e, w.e.level ? 9000 : 3500); w.parts.push(this.fall); this.ring = new Ring(w.e, d.ground); this.lift = new LiftView(w.e); this.lineBus = new Ribbon(w.e, d.ground); this.lineBack = new Ribbon(w.e, d.ground); this.border = new Ribbon(w.e, d.ground); this.walls = new Walls(w.e, d.ground, d.md.map((m) => m.ring)); this.planLine = { next: new Ribbon(w.e, d.ground), centre: new Ribbon(w.e, d.ground), reserve: new Ribbon(w.e, d.ground) }; this.labels = new Labels($('#text'), w); this.labels.lang = this.s.lang; this.maps = new Maps(this, kit); this.reach = new Reach(this); this.paint = new Paint(this); this.s.year = today(); this.ghost = new Ghosts(w.e); prepareGrowth(this);
    this.rig = new Rig($('#gl'), w, { tap: (p) => this.tap(p), hover: (p) => (this.ptr = p), move: () => (this.viewed = performance.now()), grab: (on, b) => { $('#gl').style.cursor = on ? (b ? 'move' : 'grabbing') : ''; this.held = on; }, unfollow: () => this.follow(null), walk: (on) => this.walking(on), taken: () => this.guide?.pause(), empty: () => this.fallen(), hold: (on) => document.documentElement.classList.toggle('held', on) });
    const q = this.q, v = q.get('v')?.split(',').map(Number); Object.assign(w.view, START); w.view.z = d.ground(START.x, START.y); if (v?.length === 5 && v.every(Number.isFinite)) { this.rig.set({ x: v[0], y: v[1], dist: v[2], az: v[3], el: v[4] }, true); this.given = true; }
    this.flats = new Flats(this, new Ghosts(w.e));
    w.dogs.voice.on = store.get('gldani-sound') !== '0'; w.traffic.on = store.get('gldani-traffic') !== '0'; w.crowd.on = store.get('gldani-people') !== '0'; this.ui = new Interface(this); this.holo = new Holo(this); w.cats.voice.on = w.dogs.voice.on; this.tip = new Tip($('#ui')); this.speech = new Speech($('#ui')); this.applyTime(true); this.syncFleet(); this.ui.all(); this.mode(this.s.mode, true); if (this.q.get('bins')) this.bins(true); this.rayWant = store.get('gldani-rays') === '1'; if (this.rayWant) this.rays(true); return this;
  }

  sound(on) { this.w.dogs.voice.on = this.w.cats.voice.on = on; store.set('gldani-sound', on ? '1' : '0'); }
  traffic(on) { this.w.traffic.on = on; store.set('gldani-traffic', on ? '1' : '0'); this.need = true; }
  /** Sun shadows found by rays (src/path/rays.js): a switch that is off unless asked for; fetched only then, never on phones or where no corner shade is drawn */
  async rays(on) { this.rayWant = on; store.set('gldani-rays', on ? '1' : '0'); if (!on) { this.sunRays?.stop(); this.need = true; return; } if (tier.lean || !this.e.q.ao) return; try { const { Rays } = await import('./path/rays.js'); if (!this.rayWant) return; await (this.sunRays ??= new Rays(this.e, () => this.w.city.u.uYear.value < 9999)).start(); this.need = true; } catch (x) { console.warn('rays', x); } }
  /** A still view rendered by path tracing (src/path): fetched the first time it is asked for, never on phones */
  async render() { if (tier.lean) return; try { const { Studio } = await import('./path/studio.js'); (this.studio ??= new Studio(this)).open(); } catch (x) { console.warn('render', x); this.ui.toast(this.t.shot.fail); } }
  /** The guided tour (src/tour): fetched the first time it is asked for. at: the chapter to begin with */
  async tour(at) { try { const { Tour } = await import('./tour/tour.js'); await (this.guide ??= new Tour(this)).open(at); } catch (x) { console.warn('tour', x); this.ui.toast(this.t.loadFail); } }
  /** Into a real bus and along with it (src/bus): fetched the first time it is asked for. o: { id } that bus, { ref } one of that route, or the best one near */
  async board(o) { try { this.bus ??= new (await import('./bus/bus.js')).Bus(this); return await this.bus.open(o); } catch (x) { console.warn('bus', x); this.ui.toast(this.t.loadFail); return false; } }
  passers(on) { this.w.crowd.on = on; store.set('gldani-people', on ? '1' : '0'); this.need = true; }

  // ---- time and weather
  applyTime() {
    if (this.studio?.busy) { this.studio.late = true; return; } if (this.s.playing && this.reel?.on) return void this.reel.air.clear(); /* the next picture of the time-lapse takes it up */
    const { w, s } = this, x = (this.now = this.sky()); w.setTime(new Date(s.time), x); if (w.props) w.props.halts.live = s.live; this.fall?.set(x); this.dusk(); this.syncFleet(); this.need = true;
  }
  /** The colours of the panels follow the sun */
  dusk() { const dark = sunAt(new Date(this.s.time)).alt < -3.5; if (dark === this.dark) return; this.dark = dark; document.documentElement.dataset.theme = dark ? 'night' : 'day'; $('meta[name=theme-color]')?.setAttribute('content', dark ? '#15181b' : '#f6f5f1'); }

  // ---- choosing things
  tap(p) {
    const { s } = this; if (s.tour) return; if (this.rig.walk?.bus) return void this.bus.tap(p); if (this.rig.walk?.drone) { if (matchMedia('(hover: hover) and (pointer: fine)').matches) this.rig.hold(); return; } /* a click gives the drone the mouse */ if (s.picking) { const bike = this.s.picking === 'bike', h = this.w.pick(...p); this.s.picking = false; this.ui.hint(null); if (h) this.walkTo(h.x, h.y, bike); return; } const l = this.s.labels || this.rig.walk ? this.labels.at(p) : null; if (l && !(s.idea && l.lab == null && l.bin == null)) return this.fromHit(l); /* an open idea takes what lies under the other marks */
    const cat = this.w.cats.at(p, matchMedia('(hover: none)').matches); if (cat) { this.w.cats.greet(cat); return this.name(cat, 6000); } const dog = this.w.dogs?.at(p); if (dog) return this.w.dogs.greet(dog); let v = null, bd = 1e9; for (const q of this.w.fleet.drawn) { const a = this.e.project(q.x, q.y, q.z + 1.6); if (!a) continue; const D = Math.hypot(a[0] - p[0], a[1] - p[1]), r = Math.max(13, (q.L * 0.42 * this.e.H) / (2 * Math.tan((this.e.cam.fov * Math.PI) / 360) * a[2])); if (D < r && D < bd) { bd = D; v = q; } } if (v) return this.rig.walk ? void this.board({ id: v.id }) : this.select({ kind: 'vehicle', id: v.id }); /* on the street a tap on a bus is a step into it */ const h = this.w.pick(...p); if (!h) return this.select(null); if (s.idea && !this.rig.walk && this.lab?.tap(h)) return;
    if (this.rig.walk) { if (h.b) { this.select({ kind: 'building', id: h.b.id }); } else this.rig.goto(h.x, h.y); return; } if (this.s.mode === 'rain' && this.sim?.t > 0 || this.s.mode === 'sun' && this.s.sunOn || this.s.mode === 'layers' && this.maps.D[this.s.layer]) return this.probe(h); if (h.b && !(this.past && h.b.yr > this.s.year)) { const f = !this.past && this.w.shops.at(h.b, h.x, h.y, h.z); return this.select(f ? { kind: 'place', id: f.p.id } : { kind: 'building', id: h.b.id }); } this.lies(h);
  }

  // ---- modes
  /** The section of ideas to try (src/lab): fetched the first time it is opened. q: the link the page was opened with */
  async ideas(q) { try { const { Lab } = await import('./lab/lab.js'); if (this.s.mode !== 'ideas') return; const L = (this.lab ??= new Lab(this)), n = L.next; L.next = null; if (n != null) return L.open('bin', n); const id = q?.has('door') ? 'door' : q?.has('light') ? 'light' : q?.get('idea') || null; if (q && !id) { L.fresh(); this.ui.panel(true); } else L.open(id, q?.get('door') || q?.get('light') || q?.get('new')); } catch (x) { console.warn('ideas', x); this.ui.toast(this.t.loadFail); } }
  sunDate() { const y = new Date(this.s.time).getUTCFullYear(), k = this.s.sunDay; return k === 3 ? new Date(this.s.time) : new Date(Date.UTC(y, [11, 2, 5][k], [21, 20, 21][k], 9)); }
  sunMap() { if (this.s.mode !== 'sun') return; if (this.s.sunOn) { this.w.fields.sunHours(this.sunDate(), this.e.level ? 15 : 25); } this.mark = null; this.ring.set(null); this.paint.apply(); this.need = true; }
  /** The model of the rain water; fetched once, and let go when one leaves the rain */
  hydro() {
    if (this.sim || this.simBad) return this.sim; if (!Hydro.supported(this.e.r)) { this.simBad = true; this.ui.panel(); return null; }
    return (this.simP ??= loadHydro().then((d) => { if (this.s.mode !== 'rain') return null; this.sim = new Hydro(this.e.r, d); this.simD = d; const g = this.w.ground.gu; g.uWaterR.value.set(d.x0, d.y0, d.d, d.d); this.resetStorm(); this.ui.panel(); return this.sim; }).catch((x) => { console.warn('rain', x); this.ui.toast(this.t.loadFail); return null; }).finally(() => { this.simP = null; }));
  }
  dry() { if (!this.sim) return; this.w.ground.gu.uWater.value = null; this.sim.dispose(); this.sim = this.simD = this.bal = null; }
  stormMm() { const s = this.s.storm; return depth([2, 5, 10, 25, 50, 100, 300][s.T], [0.5, 1, 3, 6][s.D]); }
  resetStorm() { const s = this.s.storm; if (!this.sim) return; this.sim.reset({ mm: this.stormMm(), hours: [0.5, 1, 3, 6][s.D], amc: s.amc, drain: s.drain ? 10 : 0 }); s.on = false; s.falling = false; this.bal = null; this.mark = null; this.ring.set(null); this.showWater(); }
  showWater() { const g = this.w.ground.gu, on = this.s.mode === 'rain' && this.sim?.t > 0; g.uWaterK.value = on ? 1 : 0; g.uWaterM.value = this.s.storm.view; g.uWater.value = this.sim?.h[0].texture || null; this.need = true; }
  async rain(on) { const sim = await this.hydro(); if (!sim || sim !== this.sim) return; if (on && sim.t >= sim.end) this.resetStorm(); this.s.storm.on = on; this.applyTime(); this.ui.panel(); }

  /** Over to the light map (src/lite) */
  swap() { swap(this, 'light'); }

  // ---- years of building
  /** In a year of the past nothing of today is about */
  away(past) { for (const q of this.w.props.parked) q.off = past; this.w.shops.off = this.w.sign.off = this.w.lane.off = this.w.cats.off = this.w.traffic.off = this.w.crowd.off = this.w.flags.off = this.w.inside.off = past; if (this.w.yard) this.w.yard.off = past; }
  aged(k) { U.uPast.value = k; }
  glow(id) { U.uSel.value = id; }


  // ---- walking
  /** To the street, on foot or with the bicycle */
  pickWalk(bike = false) { const k = this.rig.walk; if (k?.drone) return this.land(bike); if (k) return bike === !!k.bike ? this.rig.leave() : bike ? this.rig.mount() : this.rig.dismount(); if (this.w.view.dist < 260) { const v = this.w.view; return this.walkTo(v.x, v.y, bike); } this.s.picking = bike ? 'bike' : 'walk'; this.ui.hint(this.t.walk.pick, this.s.picking); }
  /** Up with the drone, from the map, the street or the bicycle; from the drone back to the map */
  fly() { const { s, rig } = this; if (rig.walk?.drone) return rig.leave(); s.picking = false; this.ui.hint(null); if (s.sel) this.select(null); this.labels.point = this.labels.hover = null; const D = this.w.drone; D.info ??= (f) => this.under(f); rig.launch(); }
  /** Down from the drone, on foot or straight onto the bicycle */
  land(bike) { if (!(bike ? this.rig.mount() : this.rig.land())) this.ui.toast(this.t.drone.land); }
  /** The battery is empty and the drone lies on the ground: on from there on foot, or from the map where nobody can stand */
  fallen() { if (!this.rig.land()) this.rig.leave(); this.ui.toast(this.t.drone.fresh, 6000); }
  /** What the drone writes into its picture: the street below, the microdistrict, the block in the middle */
  under(f) { const { t, d, w } = this, q = this.streetHere(), m = d.md.find((m) => within(m.ring, f.x, f.y)), h = f.pitch < 0.5 ? w.pick(w.e.W / 2, w.e.H / 2) : null, b = h?.b && Math.hypot(h.x - f.x, h.y - f.y) < 260 ? h.b : null; return [q ? this.nm({ ka: q[0], en: q[1] }) : '', m ? `${this.nm(m)} ${this.ka ? t.hub.title : t.hub.title.toLowerCase()}` : '', b?.num ? t.block(this.no(b.num)) : '']; }
  walkTo(x, y, bike) { this.s.picking = false; this.ui.hint(null); const v = this.w.view; if (!this.rig[bike ? 'mount' : 'enter'](x, y, v.az + 180)) this.ui.toast(this.t.walk.pick); }
  walking(on) { document.documentElement.classList.toggle('walk', on); document.documentElement.classList.toggle('bike', on && !!this.rig.walk.bike); document.documentElement.classList.toggle('drone', on && !!this.rig.walk.drone); document.documentElement.classList.toggle('aboard', on && !!this.rig.walk.bus); Object.assign(this.w.drone, { words: this.t.drone, touch: matchMedia('(pointer: coarse)').matches || innerWidth <= 900, asked: null }); this.w.bike.unit = this.t.bike.unit; this.lines(); this.e.dirty = true; this.s.open = on ? false : innerWidth > 900; this.ui.all(); this.ui.walk(on); this.need = true; }
  streetHere() { const k = this.rig.walk; if (!k) return null; let b = null, d = 60; for (const q of this.d.streets) { const a = (q[5] * Math.PI) / 180, dx = k.x - q[3], dy = k.y - q[4], u = clamp(dx * Math.cos(a) + dy * Math.sin(a), -q[6] / 2, q[6] / 2), D = Math.hypot(dx - Math.cos(a) * u, dy - Math.sin(a) * u); if (D < d) { d = D; b = q; } } return b; }

  // ---- settings, links
  setQuality(i) { store.set('gldani-quality', i); if (i !== this.e.level) { this.hash(); location.reload(); } }
  /** Bins that need emptying, over whatever section is open: a switch of its own */
  async bins(on) { try { const { Lab } = await import('./lab/lab.js'); (this.lab ??= new Lab(this)).bins.show(on); if (this.s.idea === 'bin') this.ui.panel(); } catch (x) { console.warn('bins', x); this.ui.toast(this.t.loadFail); } }
  binCard(id) { const L = this.lab; if (this.rig.walk) this.ui.toast(L.bins.signs.find((q) => q.hit.bin === id)?.text || ''); else if (this.s.idea === 'bin') L.hit(id); else if (this.s.mode === 'ideas') L.open('bin', id); else { L.next = id; this.mode('ideas'); } }

  // ---- the loop
  start() {
    if (this.gate?.now) this.chat(); // opened by an invitation to the chat
    this.transit.start(); const wx = () => this.wx.load().then(() => { this.applyTime(); this.ui.all(); if (this.wx.error) setTimeout(wx, 45e3); }); this.early.then(() => { this.applyTime(); this.ui.all(); if (this.wx.error) setTimeout(wx, 8e3); }); setInterval(() => !document.hidden && this.wx.load().then(() => this.applyTime()), 9e5); this.open(); if (!tier.lean) setTimeout(() => lakeside(this), 9000); let last = 0, slow = 0; const loop = (t) => { requestAnimationFrame(loop); this.tick(t, t - last) && (slow = 0); last = t; void slow; }; requestAnimationFrame(loop); addEventListener('resize', () => { this.need = true; this.ui.resize(); });
  }
  tick(t, dt) {
    const { s, rig, w, e } = this, P = (this.perf ??= new Perf(this)), t0 = P.on ? performance.now() : 0; if (P.on) P.raf(t); if (!s.playing && this.reel?.on) this.reel.stop(); if (document.hidden || this.studio?.busy) return false; if (s.live && t - (this.lt || 0) > 20000) { this.lt = t; s.time = Date.now(); this.applyTime(); this.ui.time(); } if (s.playing) (this.reel ??= new Reel(this)).step(t, dt);
    if (s.yplay) { s.year = Math.min(s.year + (Math.min(dt, 100) / 1000) * 2.7, Y1); if (s.year >= today()) { s.yplay = false; s.year = today(); } this.setYear(s.year); }
    rig.tick(t); const busy = rig.busy || !!rig.walk || t - rig.moved < 350, storm = s.storm.on && s.mode === 'rain'; if (storm) this.runStorm(t); const rest = !busy && !s.playing && !s.yplay && !storm; e.settle(rest, !this.held); const near = w.view.dist < 1400, cars = w.traffic.on && !w.traffic.off, life = this.fleetMode === 'live' || near || (cars && w.view.dist < 6000) || this.fall.k > 0 || this.lineBus.moving || this.ring.on || this.lake?.moving, close = (w.dogs?.on && w.dogs.near < 90) || (w.cats.on && w.cats.near < 75) || (w.people?.on && w.people.near < 75) || (w.leaves?.on && w.leaves.near < 120) || (cars && w.traffic.near < 170) || w.flags.near < 60 || (w.crowd.on && (w.crowd.near < 60 || w.inside.near < 60 || w.play.near < 90 || w.patrol.near < 160)), gap = busy || s.playing || s.yplay || this.fade || storm ? 0 : this.need || e.dirty || e.sh.pending /* a shadow map waits for its turn */ ? 0 : life ? (rest && !tier.lean && e.pace.scale < 0.6 ? 80 /* a slow computer draws a resting view sharp, so less often */ : close || (near && !tier.lean) ? 14 : near || !tier.lean ? 30 : t - rig.moved > 4000 ? 90 : 48) : 1e9; e.quiet = !!rig.walk || (!tier.lean && !!this.guide?.calm) || (!this.held && !rig.busy && t - rig.moved > 450); const [l, r2] = this.guide?.on ? this.guide.pads() : this.ui.pads(), k = clamp(dt / 160); e.pad[0] = Math.abs(l - e.pad[0]) < 0.002 ? l : lerp(e.pad[0], l, k); e.pad[1] = Math.abs(r2 - e.pad[1]) < 0.002 ? r2 : lerp(e.pad[1], r2, k); const moving = e.pad[0] !== l || e.pad[1] !== r2; if (!moving && t - (this.drawn || 0) < gap) return false; this.draw(t, dt); if (P.on) P.drawn(t, performance.now() - t0); if ((busy || close || s.playing) && e.scale === e.pace.scale && e.pace.step(dt)) document.documentElement.classList.toggle('flat', !e.level || e.pace.scale <= 0.5); /* frosted glass costs a slow computer too much */ return true;
  }
  draw(t, dt = 16) {
    this.flats.tick();
    const { s, w, e, rig } = this; this.drawn = t; this.need = false; const list = this.vehicles(performance.now()), sel = s.sel?.kind === 'vehicle' ? s.sel.id : null, drawn = w.fleet.update(list, t, sel, w.eye); this.hover(t); e.moving = rig.busy || !!rig.walk?.drone?.going; e.pace.want(rig.walk?.drone ? FLIGHT : s.playing ? REEL : MAP); const air = !!(rig.walk?.drone || rig.walk?.bus); { const n = w.names; n.on = s.labels && !air && !this.studio?.state; /* a render shows the street as it is */ n.lang = s.lang; n.still = !!this.still; n.pick = s.sel?.kind === 'street' ? s.sel.id : null; const c = w.compass; c.on = n.on && !rig.walk; c.lang = n.lang; c.still = n.still; } const zone = !rig.walk && !this.studio?.state && (!this.past || s.tour) ? s.zone : null, step = clamp(t - (this.zt ?? t), 0, 64); this.zt = t; e.zone.set(zone && `${zone.kind}${zone.id}${zone.part || ''}`, zone?.ring); e.zone.tick(step, !!this.still || this.labels.calm); const calm = !!this.still || this.labels.calm, fan = this.reach.tick(step, calm); this.walls.tick(step, calm); this.lift.tick(step, calm); this.lab?.tick(step, calm); this.lake?.tick(step, !!this.still); w.frame(t); { const g = this.tip.g; this.tip.draw(performance.now(), g && w.cats.tip(g), e.W, e.H); } this.speech.draw(w.patrol.trio, w, this.ka ? 0 : 1, !w.patrol.shown || air || (!s.labels && !rig.walk) || !!this.studio?.state); if (sel && t - (this.vt || 0) > 900) { this.vt = t; this.ui.vehicle(drawn.find((v) => v.id === sel)); } this.ui.ride(rig.walk?.bike); if (rig.walk && t - (this.wt || 0) > 500) { this.wt = t; this.ui.walkStreet(this.streetHere()); } if (t - (this.ct || 0) > 80) { this.ct = t; this.ui.compass(); } if (rig.moved > (this.hm || 0) && !rig.busy) { this.hm = performance.now(); this.hash(); this.ui.moved(); }
    const busy = new Set(); for (const v of list) if (v.stop != null) busy.add(v.stop); this.busy = busy; const p = s.sel?.kind === 'place' ? s.sel.p : null, tr = s.mode === 'transport' || !!s.route, d2 = this.d.stops;
    this.fade = this.labels.draw({ t: this.t, md0: this.md0, hide: air || (w.dogs.named = s.labels, !s.labels && !rig.walk), still: !!this.still, night: this.dark, bare: !!this.guide?.play, reserve: this.guide?.on ? this.guide.covers() : this.ui.covers(), clear: this.guide?.on ? this.guide.clear() : this.ui.clear(), time: s.time, playing: s.playing, vehicles: drawn.filter((v) => !s.route || v.v.ref === s.route || v.id === sel), sel, route: s.route, transport: tr, line: this.routeStops, busy, stop: s.sel?.kind === 'stop' ? s.sel.id : null, stopName: (i) => ({ ka: d2[i][1], en: d2[i][2] }), places: (s.mode === 'transport' || s.idea) && !p ? null : s.tour && !s.cats.size ? null : this.places, cats: this.reach.cats || (s.cats.size ? s.cats : null), reach: this.reach.k ? this.reach : null, found: this.found, old: s.mode === 'district' && s.page === 'heritage', place: p, holo: !!this.holo.on, selB: s.sel?.kind === 'building' ? s.sel.id : -1, md: s.md, district: s.mode === 'district', big: s.tour ? null : this.big, mark: this.mark, walk: !!rig.walk, year: this.past ? s.year : 0, projects: s.mode === 'build' && s.show.work && !this.past ? this.projects : null, build: s.sel?.kind === 'build' ? s.sel.id : null, signs: this.signs(), own: s.tour ? this.guide.marks() : this.past ? null : this.lake?.marks(), zone }, t) || fan || w.names.live || w.compass.live || e.zone.live || this.walls.live || this.lift.live || !!this.lab?.live || !!this.lake?.live; this.holo.draw();
    if (!this.studio?.state) e.glass.draw(this.labels.m.panes, this.dark, this.labels.m.turn); else this.studio.over(); if (rig.walk?.bus && !this.studio?.state) this.bus.draw(t);
  }
  /** Shows a cat's name over it for so many milliseconds */
  name(g, ms) { this.tip.over(g, this.ka ? g.c.name : g.c.en, performance.now() + ms); this.need = true; }
  runStorm(t) { const s = this.s.storm, sim = this.sim, n = clamp(Math.round((Math.min(t - (this.st || t), 60) * 0.42) / DT) || 4, 4, this.e.level ? 16 : 8); this.st = t; sim.step(n); /* about seven minutes of storm a second */ const f = sim.t / 3600 < [0.5, 1, 3, 6][s.D]; if (f !== s.falling) { s.falling = f; this.applyTime(); } this.showWater(); if (t - (this.bt || 0) > 450) { this.bt = t; this.bal = sim.balance(); this.ui.balance(); if (this.probeAt && this.mark) this.probe(this.probeAt); } if (sim.t >= sim.end) { s.on = false; this.applyTime(); this.ui.panel(); } }
}
