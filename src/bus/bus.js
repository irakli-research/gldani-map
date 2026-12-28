// Getting into a bus: which one, the walk to its door, the ride in it, and out again. Fetched the first time somebody asks for it, with the stops of all lines.
// The camera rig (src/ui/camera.js) hands over its keys, pointers and pictures while `rig.walk.bus` is this ride.
import './bus.css';
import { clamp, el, lerp } from '../util.js';
import { btn, icon } from '../ui/bits.js';
import { Cab, world } from './cab.js';
import { Panel } from './panel.js';
import { LENS, Ride, choose } from './ride.js';
import { board, digits } from './say.js';
import { Sound } from './sound.js';
import { lineOf } from './trip.js';

const D = Math.PI / 180, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2), calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** ms that one waits at the door at most for the inside to be built */
const WAIT = 7000;

export class Bus {
  constructor(app) { this.app = app; this.w = app.w; const { w } = this; w.cab = new Cab(app.e, w); w.parts.push(w.cab); this.ride = null; this.dip = 0; this.panel = new Panel(this); this.sound = new Sound(w.dogs?.voice); this.dark = el('div', { class: 'eyelid' }); document.querySelector('#ui').before(this.dark); }
  /** The stops of all lines, from the first to the last, also beyond the map */
  async lines() { return (this.all ??= await fetch('./data/lines.json').then((r) => { if (!r.ok) throw new Error(`lines: ${r.status}`); return r.json(); })); }
  /** The stops of a direction, from the first to the last. Without the list of the whole city only those on the map are known */
  line(all, ref, dir) { const { app } = this, own = app.d.stops; return lineOf(all, ref, dir, app.geo, own) || (dir.stops?.length > 1 ? lineOf({ stops: own.map((s) => [s[0], s[1], s[2], s[3], s[4], 0]), lines: [{ ref, to: [dir.b, dir.b], s: dir.stops }] }, ref, dir, { toBoard: (x, y) => [x, y] }, own) : null); }
  /** id: that bus; ref: one of that route; neither: the best one near */
  async open({ id, ref, not } = {}) {
    const { app, w } = this, { rig, transit: T } = app; if (app.fleetMode !== 'live') return app.ui.toast(app.fleetNote()[1]), false; const all = await this.lines().catch((x) => (console.warn('lines', x), null)), at = rig.walk || w.view, pick = () => (id ? w.fleet.drawn.find((q) => q.id === id) : choose(w.fleet.drawn, at.x, at.y, { ref, not }));
    const q = pick(), v = q && T.v.get(q.id); if (!v) return app.ui.toast(app.fleetMode === 'live' ? (id ? app.t.bus.gone : ref ? app.t.bus.noneOf(ref) : app.t.bus.none) : app.fleetNote()[1]), false; let line = this.line(all, v.ref, v.dir);
    // at the last stop of its way a bus is about to go back
    const dirs = T.routes.get(v.ref).dirs, back = dirs.find((o) => o !== v.dir); if (line && back && v.still) { const l = line.stops.at(-1), o = this.line(all, v.ref, back); if (o && Math.hypot(l.x - v.rx, l.y - v.ry) < 160 && Math.hypot(o.stops[0].x - v.rx, o.stops[0].y - v.ry) < 400) { line = o; v.dir = back; } }
    if (this.ride) this.out(); const kind = w.fleet.model(v.ref, v.mini), n = w.fleet.row.get(v.ref), r = new Ride(T, v, { kind, L: w.fleet.length(kind), row: n === undefined ? -1 : n + (dirs.indexOf(v.dir) > 0 ? 0.5 : 0), line, all, gz: (x, y) => w.gz(x, y), calm: calm() }); this.get(r); return true;
  }
  /** Off to the door of a bus, from the map, from the street, or from another bus */
  get(r) {
    const { app, w } = this, { rig } = app, { view: v } = rig, was = rig.walk, from = { eye: [...w.eye], fov: w.e.cam.fov, dir: rig.gaze() }; if (rig.follow) rig.cb.unfollow?.(); rig.stop(); rig.wheel = null; if (was) { if (v.low) { [was.x, was.y] = w.under.exit; v.low = false; } rig.free(); } else rig.back = { ...v }; this.ride = r; w.cab.take(r); r.take(r.cabin.view[0]); w.fleet.mine = r;
    const q = w.fleet.drawn.find((o) => o.id === r.id), far = q ? Math.hypot(from.eye[0] - q.x, from.eye[1] - q.y, from.eye[2] - q.z) : 0; rig.walk = { x: q?.x ?? v.x, y: q?.y ?? v.y, z: q?.z ?? v.z, yaw: from.dir.yaw / D, pitch: 0, bob: 0, bus: this, from, k: r.calm ? 1 : 0, ms: clamp(far / 700, 1.1, 2.1) }; rig.vw = null; rig.keys.clear(); this.t0 = performance.now(); rig.cb.walk?.(true); app.need = true;
  }
  /** The ride is over, wherever one goes from here */
  out() { this.w.cab.take(null); this.w.fleet.mine = null; this.ride = null; this.dip = 0; this.panel.off(); this.sound.stop(); this.veil(); this.key = this.told = this.said = this.to = null; this.pill = this.words = this.ended = null; }

  // ---- what the rig hands over
  /** One picture: on the way to the door, then inside */
  riding(rig, dt, t) {
    const k = rig.walk, r = this.ride, now = performance.now(), { w, view: v } = rig, K = rig.keys, on = (...a) => a.some((q) => K.has(q)), o = k.from; let eye, dir, roll = 0, near = 0.1, fov = this.lens(); k.k = Math.min(1, k.k + dt / k.ms);
    if (r.phase === 'go') {
      const q = w.fleet.drawn.find((b) => b.id === r.id), P = r.cabin.parts[0], [dx] = P.doors[0], half = r.kind === 'man18c' ? 4.6 : 0; if (q) this.door = { x: q.x + Math.cos(q.a) * half, y: q.y + Math.sin(q.a) * half, z: q.z, a: q.a }; const g = this.door || { x: v.x, y: v.y, z: v.z, a: 0 }, a = world(g, [dx + 1.2, -P.W - 3.1, 1.7]), b = world(g, [dx, -P.W, 1.35]), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), e = ease(k.k), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), pitch = Math.asin((b[2] - a[2]) / l);
      eye = [lerp(o.eye[0], a[0], e), lerp(o.eye[1], a[1], e), lerp(o.eye[2], a[2], e ** 0.8)]; const y = o.dir.yaw + turn(yaw - o.dir.yaw) * e, p = lerp(o.dir.pitch, pitch, e); dir = [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)]; near = 0.3; fov = lerp(o.fov, 64, e);
      if (k.k >= 1 && (w.cab.ready || now - this.t0 > WAIT + k.ms * 1000)) { this.dip = Math.min(this.dip + dt / 0.22, 1); if (this.dip >= 1 || r.calm) { if (!r.jump(now) && !this.stand(r)) return this.miss(); r.phase = 'on'; r.inside = true; r.pose(0); this.dip = r.calm ? 0 : 1.25; rig.cb.walk?.(true); } } if (!r.live && r.phase === 'go' && !q) return this.miss();
    } else this.dip = Math.max(this.dip - dt / 0.4, 0);
    if (r.phase !== 'go') {
      const s = 78 * dt; if (on('a', 'arrowleft')) r.turnHead(s, 0); if (on('d', 'arrowright')) r.turnHead(-s, 0); if (on('w', 'arrowup')) r.turnHead(0, s * 0.7); if (on('s', 'arrowdown')) r.turnHead(0, -s * 0.7); if (on('+', '=')) r.closer(-dt); if (on('-')) r.closer(dt);
      if (this.to) { const L = r.look, a = turn((this.to.yaw - L.yaw) * D) / D, b = this.to.pitch - L.pitch, q = r.calm ? 1 : 1 - Math.exp(-dt * 6); r.turnHead(a * q, b * q); if (Math.abs(a) + Math.abs(b) < 0.4) this.to = null; } r.step(dt, now); this.sound.update(r); if (r.cut) { r.cut = false; this.dip = r.calm ? 0 : 1; } ({ eye, dir, roll } = r.sight()); fov = this.lens(); k.x = r.x ?? k.x; k.y = r.y ?? k.y; k.z = r.at[0].z; k.yaw = 90 - r.at[0].a / D; if (r.calm) roll = 0;
    }
    // what the rest of the map goes by: a spot on the ground some way ahead in the direction one looks
    const h = Math.hypot(dir[0], dir[1]) || 1e-3, far = 18, x = eye[0] + (dir[0] / h) * far, y = eye[1] + (dir[1] / h) * far; w.e.cam.fov = fov;
    Object.assign(v, { eye, aim: eye.map((e, i) => e + dir[i] * 14), roll, near, tip: Math.max(-Math.asin(clamp(dir[2], -1, 1)), 0), fr: 46, x, y, z: Math.min(w.gz(x, y), eye[2] - 0.4), dist: far, az: (((Math.atan2(dir[0], dir[1]) / D + 180) % 360) + 360) % 360, el: -Math.asin(clamp(dir[2], -1, 1)) / D }); rig.moved = t; rig.cb.move?.(); this.veil();
  }
  /** Degrees up and down: enough to see the whole display, also on a phone held upright */
  lens() { const { e } = this.w, a = e.W / Math.max(e.H, 1), T = Math.tan((LENS * D) / 2), wide = Math.max(T, (a < 1.25 ? 0.37 : 0.68) / a); return clamp((2 * Math.atan(wide * (this.ride?.zoom ?? 1))) / D, 18, 96); }
  /** The bus left the feed on the very last step to its door: it stays where it was seen for a moment */
  stand(r) { const g = this.door; if (!g) return false; r.free = { x: g.x + Math.cos(g.a) * 6, y: g.y + Math.sin(g.a) * 6, a: g.a }; r.path = null; return true; }
  miss() { const { app } = this; this.app.rig.leave(); app.ui.toast(app.t.bus.gone); }
  turnHead(dy, dp) { this.to = null; if (this.ride?.inside) this.ride.turnHead(-dy, dp); }
  wheel(d) { this.ride?.closer(d * 0.0011); }
  key(k) { if (k === 'c' || k === ' ') { this.next(); return true; } return ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', '+', '=', '-'].includes(k) ? 'hold' : false; }
  /** To the next good seat */
  next() { const r = this.ride; if (!r?.inside) return; const V = r.cabin.view; this.move(V[(V.indexOf(r.sit) + 1) % V.length]); }
  move(i) { const r = this.ride; if (!r?.inside || i == null || i === r.sit) return; r.take(i); this.dip = r.calm ? 0 : 0.9; this.panel.place(); this.to = null; }
  /** A tap on a seat: one sits down there */
  tap([px, py]) {
    const r = this.ride; if (!r?.inside || r.phase === 'beyond') return; const { e } = this.w, T = Math.tan((e.cam.fov * D) / 2), E = e.cam.matrixWorld.elements, X = ((px / e.W) * 2 - 1) * T * (e.W / e.H), Y = (1 - (py / e.H) * 2) * T, ray = [0, 1, 2].map((i) => E[i] * X + E[4 + i] * Y - E[8 + i]), n = Math.hypot(...ray), eye = this.w.eye; let best = null, m = 9;
    r.cabin.seats.forEach((q, i) => { if (i === r.sit) return; const p = world(r.at[Math.min(q.part, r.at.length - 1)], [q.eye[0], q.eye[1], q.eye[2] - 0.42]), v = p.map((a, j) => a - eye[j]), k = (v[0] * ray[0] + v[1] * ray[1] + v[2] * ray[2]) / n, off = Math.sqrt(Math.max(v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - k * k, 0)); if (k > 0.5 && k < m && off < 0.4) { m = k; best = i; } }); if (best != null) this.move(best);
  }
  /** Out at the front door, wherever the bus is now */
  off() { const { app } = this, r = this.ride, q = r?.at[0]; if (!q) return app.rig.leave(); const P = r.cabin.parts[0], p = world(q, [P.doors[0][0], -P.W - 1.5, 0]); if (!app.rig.enter(p[0], p[1], 90 - q.a / D + 18)) app.ui.toast(app.t.bus.noWay); }
  /** Into another one, the nearest that is worth it */
  async another() { await this.app.board({ not: this.ride?.id }); }

  // ---- buttons and words
  frame(hud) {
    const { app } = this, r = this.ride, t = app.t.bus, W = app.t.walk, { voice } = this.w.dogs, coarse = matchMedia('(pointer: coarse)').matches; hud.hidden = false; this.said = null; this.pillText = null; this.ended = null; if (!r?.inside) { hud.replaceChildren(el('div', { class: 'exit' }, btn(W.exit, () => app.rig.leave(), { icon: 'back', text: 1, class: 'btn main' }))); return; }
    const mute = btn('', () => { app.sound(!voice.on); set(); }, { icon: 'sound', class: 'btn' }), set = () => { const n = app.t.drone.sound[+voice.on]; mute.replaceChildren(icon(voice.on ? 'sound' : 'mute', 20)); mute.title = n; mute.setAttribute('aria-label', n); }; set(); const B = (label, i, f, c = 'btn') => { const b = btn(label, f, { icon: i, text: 1, class: c }); b.title = label; return b; };
    this.getOff = B(t.off, 'walk', () => this.off()); this.bar = el('div', { class: 'exit' }, B(W.exit, 'back', () => app.rig.leave(), 'btn main'), this.getOff, (this.seatB = B(t.seat, 'seat', () => this.next())), B(t.other, 'bus', () => this.another()), mute); this.words = el('p', { class: 'aloud', role: 'status' }); this.pill = el('button', { type: 'button', class: 'upnext', hidden: true, onclick: () => { this.to = this.panel.aim; } }); this.card = el('div', { class: 'arrive', hidden: true });
    this.how = el('p', { class: 'how' }, coarse ? t.touch : t.keys); hud.replaceChildren(this.how, this.pill, this.card, this.words, this.bar); setTimeout(() => this.how?.classList.add('gone'), 9000); this.state();
  }
  /** What the page itself shows of the ride: the end of it, the edge of the map, the next stop while the display is out of sight */
  state() {
    const { app } = this, r = this.ride, t = app.t.bus, T = r.trip; if (!this.pill) return; const beyond = r.phase === 'beyond', away = beyond || (r.phase === 'end' && this.panel.wide > 0.5); this.getOff.hidden = this.seatB.hidden = away; document.documentElement.classList.toggle('outside', away); const end = r.phase === 'end' ? r.end : beyond ? 'beyond' : null; if (end !== this.ended) { this.ended = end; const c = this.card; c.hidden = !end; if (end) { const l = T?.line.stops.at(-1), [a, w] = t.ends[end], b = end === 'last' && l ? `${(app.ka ? l.ka : l.en) || l.ka}. ${w}` : w; c.classList.toggle('low', beyond); c.replaceChildren(el('h2', {}, a), el('p', {}, b), beyond ? '' : el('div', { class: 'acts' }, btn(t.other, () => this.another(), { icon: 'bus', text: 1, class: 'btn main' }), away ? '' : btn(t.off, () => this.off(), { icon: 'walk', text: 1 }))); this.words.textContent = `${a}. ${b}`; } }
    const cur = T && !T.over ? T.line.stops[T.at >= 0 ? T.at : T.next] : null, name = cur && (app.ka ? cur.ka : cur.en), show = !!cur && !end && !this.panel.seen, s = show ? `${T.at >= 0 ? t.at : t.next}: ${name}` : ''; if (this.pill.hidden === show) this.pill.hidden = !show; if (show && s !== this.pillText) { this.pillText = s; this.pill.replaceChildren(el('i', {}, r.ref), el('span', {}, s)); } const say = cur && !end ? `${T.at >= 0 ? t.at : t.next}: ${name}` : this.said; if (say !== this.said) { this.said = say; if (!end) this.words.textContent = say; }
  }
  /** Once a picture, after everything else has been drawn */
  draw(t) {
    const r = this.ride, now = performance.now(), dt = clamp((t - (this.td ?? t)) / 1000, 0, 0.1); this.td = t; if (!r?.inside || !r.at.length) return; const { app } = this, tick = !(now - (this.tick ?? -1e9) < 450); if (tick) { this.tick = now; this.state(); } if (!r.trip) return; let V = null, N = null;
    if (tick) { const x = app.sky(), sky = x.temp != null ? [x.fall > 0.05 ? 'snow' : x.rain > 0.05 ? 'rain' : x.vis < 1200 ? 'fog' : x.cloud > 45 ? 'cloud' : app.dark ? 'moon' : 'sun', `${Math.round(x.temp)}°`] : null, b = board(r, app.t.bus, app.ka, now, sky); if (b.key !== this.key) { this.key = b.key; V = b.make(); } const q = r.phase === 'on' && app.streetHere(), d = digits(r, app.t.bus, app.ka, now, q ? app.nm({ ka: q[0], en: q[1] }) : ''); if (d.key !== this.told) { this.told = d.key; N = d; } }
    const T = r.trip, o = r.out, q = r.at[0], M = (this.M ??= { x: 0, y: 0, a: 0 }), a = o ? o.a : q.a, k = 1 - Math.exp(-dt * 1.2); if (o && M.id === r.id) { M.x += (o.x - M.x) * k; M.y += (o.y - M.y) * k; M.a += turn(a - M.a) * k; } else { M.x = o ? o.x : q.x; M.y = o ? o.y : q.y; M.a = a; } M.id = r.id; M.next = Math.min(T.next, T.n - 1); M.at = T.over ? T.n - 1 : T.at; M.part = T.part; M.wide = !!o; this.panel.draw(V, N, M, app.dark, t, dt);
  }
  veil() { const k = clamp(this.dip); if (k === this.shade) return; this.shade = k; this.dark.style.opacity = k; }
}
