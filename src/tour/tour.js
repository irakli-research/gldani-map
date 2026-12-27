// The guided tour: ten microdistricts from „ა“ on, then the two lakes. It leads the camera, the years and the light by one clock, the voice if it is on.
// Taking the map in hand stops the tour where it is; it goes on from the same word and brings the camera back.
import { clamp, hash, lerp } from '../util.js';
import { tier } from '../gfx/common.js';
import { today } from '../ui/growth.js';
import { load as lakeside } from '../lake/gate.js';
import { SCRIPT, VOICED, shown, spoken } from './script.js';
import { CHAPTERS, SCENES } from './scenes.js';
import { WORDS, SPOTS } from './words.js';
import { LEAD, cut, guess, yearAt, beatAt, lineAt, reach, pose, between, flight, ease } from './film.js';
import { roll, upTo } from './figures.js';
import { Voice } from './sound.js';
import { Stage } from './stage.js';
import './tour.css';

const HOUR = 36e5, calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, view = (v, o = {}) => { o.x = v.x; o.y = v.y; o.z = v.z; o.dist = v.dist; o.az = v.az; o.el = v.el; return o; };
/** The day of the tour: long light, full trees. Milliseconds at midnight in Tbilisi */
const DAY = (y) => Date.UTC(y, 6, 2) - 4 * HOUR;

/** Shops, malls and offices beside the microdistricts have no known year and stand on the map from the start. In a story that begins in a field they would tell something wrong,
 *  so here they come after the blocks, in no known order. Private houses stay */
const late = (b) => (b.yr || b.kind === 2 || Math.abs(b.cx) > 700 || b.cy < -1750 || b.cy > 1150 ? 0 : 1979 + hash(b.id * 17 + 5) * 24);

export class Tour {
  constructor(app) { this.app = app; this.on = false; this.loud = true; this.i = 0; this.time = 0; this.times = {}; this.heard = {}; this.voice = new Voice(); this.voice.onfail = () => { if (!this.on) return; this.sound(false); app.ui.toast(this.t.noSound, 4500); }; this.rolls = new Map(); this.out = {}; this.a = {}; this.b = {}; this.film = this.film.bind(this); this.key = this.key.bind(this); this.hide = () => { if (document.hidden) { if (this.play) { this.pause(); this.nap = true; } } else if (this.nap) { this.nap = false; this.resume(); } }; }
  get t() { return WORDS[this.app.s.lang]; }
  md(c) { return this.app.d.md.find((m) => m.ka === c.md); }
  /** Whether the camera only drifts: then the app may do what it keeps for quiet moments */
  get calm() { return this.on && this.play && this.drift; }

  // ---- open and close
  /** at: the chapter to begin with, by its id */
  async open(at) {
    const { app } = this, { s, rig } = app; if (!this.on) await this.words(); if (this.on) return this.go(Math.max(CHAPTERS.findIndex((c) => c.id === at), 0)); if (rig.walk) rig.leave(false); this.was = { mode: s.mode, time: s.time, live: s.live, wx: s.wx, cats: [...s.cats], open: s.open, year: s.year, paint: s.paint }; app.select(null); if (s.mode !== 'district') app.mode('district'); s.cats.clear(); s.playing = s.yplay = false; app.ui.hint(null); s.picking = false;
    this.on = true; this.play = false; this.i = Math.max(CHAPTERS.findIndex((c) => c.id === at), 0); s.tour = true; this.loud = !this.dumb; this.years(true); document.documentElement.classList.add('touring'); this.stage = new Stage(this); this.weather(); lakeside(app); addEventListener('keydown', this.key, true); document.addEventListener('visibilitychange', this.hide); this.set(this.i, -LEAD); this.stage.cover('first'); app.need = true; app.hash();
    this.grip = null; this.orbit = { ...view(app.w.view), ...this.shot({ at: [60, 40], w: 1500, h: 2300, az: app.w.view.az, el: 36, turn: 1.1 }), t: performance.now() / 1000 }; this.grab(); this.lead(); app.ptr = null;
  }
  close() {
    if (!this.on) return; const { app, was } = this, { s, rig } = app; this.on = this.play = false; this.voice.free(); this.awake(false); rig.film = null; rig.stop(); s.tour = false; s.zone = null; this.lay(null); this.wet(1); app.lake?.shore.set(null); removeEventListener('keydown', this.key, true); document.removeEventListener('visibilitychange', this.hide); document.documentElement.classList.remove('touring'); this.stage.free(); this.stage = null; s.cats.clear(); for (const c of was.cats) s.cats.add(c);
    s.wx = was.wx; this.years(false); app.setYear(today()); app.mode(was.mode); s.open = was.open; app.setTime(was.live ? Date.now() : was.time, was.live); app.ui.all(); app.lines(); app.labels.key = ''; const v = app.w.view; rig.to({ x: v.x, y: v.y, dist: Math.max(v.dist, 260), el: clamp(v.el, 28, 50) }, 700); app.need = true; app.hash();
  }
  /** The tour shows blocks in their own colours from the moment they rise; Construction tints the new ones */
  years(on) { const { city, model } = this.app.w; city.u.uFresh.value = on ? 0 : 1; if (on) { this.lent = model.list.filter(late); for (const b of this.lent) b.yr = late(b); } else { for (const b of this.lent) b.yr = 0; this.lent = null; } city.years((b) => b.yr); }
  /** When the lines are read, in the language of the map. Without the recorded voice the times are guessed */
  async words() { const l = this.app.s.lang; if (!this.times[l]) { const words = Object.fromEntries(Object.entries(SCRIPT).map(([c, B]) => [c, Object.fromEntries(Object.entries(B).map(([b, q]) => [b, q[l].map(spoken)]))])); let T = null; if (VOICED.includes(l)) try { const r = await fetch(`./data/tour-${l}.json`); if (r.ok) T = await r.json(); } catch { /* the tour goes on with text */ } this.heard[l] = !!T; this.times[l] = Object.fromEntries(Object.keys(SCRIPT).map((c) => { const g = guess(words[c]), q = T?.[c]; return [c, q && Object.keys(g).every((b) => q[b]?.length === g[b].length) ? q : g]; })); } }
  /** No recorded voice in this language: the story is only read */
  get dumb() { return !this.heard[this.app.s.lang]; }
  get minutes() { const T = this.times[this.app.s.lang]; return Math.round(Object.values(T).reduce((a, c) => a + LEAD + Object.values(c).at(-1).at(-1)[1] + 1.5, 0) / 60); }

  // ---- the player
  /** The first press: from here on the page may make a sound */
  begin(loud) { this.stage.cover(null); this.loud = loud && !this.dumb; this.stage.loud(this.loud); this.orbit = null; this.go(this.i); }
  /** To a chapter, from its flight on */
  go(i) { const { app } = this; if (!this.on) return; this.stage.cover(null); this.y0 = app.s.year; this.h0 = this.hour ?? CHAPTERS[i].hour; this.set(i, -LEAD); this.orbit = null; this.grab(); this.start(); app.hash(); }
  step(d) { const { i, time } = this; if (d < 0 && time > 5) return this.go(i); this.go(clamp(i + d, 0, CHAPTERS.length - 1)); }
  set(i, time) { const c = CHAPTERS[i], l = this.app.s.lang; this.i = i; this.c = c; this.time = time; this.F = cut(SCENES[c.id], this.times[l][c.id], today()); this.shots = []; this.k = -1; if (this.sat0) this.app.lake?.shore.set(null); this.sat0 = null; this.mdAt = c.md ? this.app.d.md.findIndex((m) => m.ka === c.md) : -1; this.stage.chapter(i); this.voice.pause(); }
  start() { if (!this.on) return; this.play = true; this.last = 0; this.stage.playing(true); if (this.time >= 0) this.hear(); this.lead(); this.awake(true); this.app.need = true; }
  resume() { if (!this.on || this.play) return; if (this.done) { this.done = false; return this.go(0); } this.grab(); this.start(); }
  pause() { if (!this.play) return; this.play = false; this.voice.pause(); this.awake(false); this.stage.playing(false); if (this.app.rig.film) { this.app.rig.film = null; this.app.rig.moved = performance.now(); } this.app.need = true; }
  toggle() { this.play ? this.pause() : this.resume(); }
  sound(on) { this.loud = on && !this.dumb; this.stage.loud(this.loud); if (!this.loud) this.voice.pause(); else if (this.play && this.time >= 0) this.hear(); }
  hear() { if (!this.loud) return; this.voice.set(`./tour/${this.app.s.lang}-${this.c.id}.mp3`, this.time); this.voice.play(); }
  /** The screen of a phone stays on while the tour runs */
  async awake(on) { try { if (on) { this.lock ??= await navigator.wakeLock?.request('screen'); if (!this.play) this.awake(false); } else { const l = this.lock; this.lock = null; await l?.release(); } } catch { this.lock = null; } }
  /** The language was changed: the same beat goes on in the other one */
  async relang() { const { F, k, play } = this, b = F?.beats[k], cover = !this.stage.card.hidden; this.pause(); await this.words(); if (!this.on) return; this.stage.build(); this.set(this.i, this.time); if (b) { const n = this.F.beats[k]; this.time = lerp(Math.max(n.from, 0), n.to, clamp((this.time - b.from) / (b.to - b.from)) * 0.98); if (k === 0 && this.time < 0.3) this.time = 0; } this.stage.loud((this.loud &&= !this.dumb)); if (cover) { this.stage.cover('first'); this.lead(); } else if (play) { this.grab(); this.start(); } else this.show(this.time); }
  key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const cover = !this.stage.card.hidden, on = e.target?.closest?.('#tour button, #tour a'), k = e.key; if (k === 'Escape') this.close(); else if ((k === ' ' || k === 'k') && !on && !cover) this.toggle(); else if (k === 'ArrowRight' && !cover) this.step(1); else if (k === 'ArrowLeft' && !cover) this.step(-1); else if (k === 'm' && !cover && !this.dumb) this.sound(!this.loud); else if (k === ' ' || k === 'Enter' || k === 'Tab' || k === 'Shift') return; else if (k.length > 1) return; e.preventDefault(); e.stopImmediatePropagation();
  }

  // ---- the camera
  /** From where the camera is now it finds its way back into the film. Milliseconds are set once the first picture knows where it has to go */
  grab() { this.grip = { v: view(this.app.w.view), t0: 0, ms: 0 }; }
  lead() { const { rig } = this.app; rig.film = null; /* or stopping it would count as someone taking the map */ rig.stop(); rig.film = this.film; }
  /** A beat's camera, once: how far away it has to be hangs on the shape of the screen */
  shot(q) { const { app } = this, r = this.free(), md = this.mdAt >= 0 ? app.d.md[this.mdAt] : null, X = md?.ring.map((p) => p[0]), Y = md?.ring.map((p) => p[1]), [x, y] = q.at || [(Math.min(...X) + Math.max(...X)) / 2, (Math.min(...Y) + Math.max(...Y)) / 2]; return { x, y, z: app.w.gz(x, y) + 2, dist: reach(q, r[0] / innerHeight, r[1] / innerHeight), az: q.az, el: q.el, turn: calm() ? 0 : q.turn || 0, near: calm() ? 0 : q.near ?? 0.0025, t: 0 }; }
  /** The free part of the picture: beside the figures, above the text */
  free() { const W = innerWidth, H = innerHeight; return W <= 900 && W < H ? [W, H * 0.52] : [W - Math.min(W * 0.28, 400), H * 0.74]; }
  pads() { const W = innerWidth, H = innerHeight; return W <= 900 && W < H ? [0, 0.04] : [Math.min(W * 0.28, 400) / W, 0.13]; }
  /** What of the picture the text leaves free, for the marks on the map: the box itself, and what must stay clear. Put together once for a size of the window */
  room() { const W = innerWidth, H = innerHeight; if (this.rw !== W || this.rh !== H) { this.rw = W; this.rh = H; const [w, h] = this.free(), tall = w === W, top = tall ? H * 0.27 : 70, low = tall ? H * 0.72 : H - 190; this.box = [tall ? 0 : W - w, top, W - 16, low]; this.cover = [[-50, -50, this.box[0], H + 50], [-50, -50, W + 50, top], [-50, low, W + 50, H + 50]]; this.shots = []; } return this; }
  clear() { return this.room().box; }
  covers() { return this.room().cover; }
  at(k) { const b = this.F.beats[k]; return (this.shots[k] ??= { ...this.shot(b.scene), t: b.from }); }
  /** Called by the camera rig for every picture. Gives the view of this moment */
  film(t) {
    const { out } = this, q = calm(); if (this.orbit) pose(this.orbit, t / 1000, out); else { this.run(t); if (!this.on || !this.play) return null; const T = this.time, k = this.k, P = this.at(k); pose(P, T, out); this.drift = true; if (k && !q) { const A = this.at(k - 1), ms = (P.ms ??= flight(A, P)), u = (T - P.t) / ms; if (u < 1) { between(pose(A, T, this.a), out, u, out); this.drift = false; } } }
    const g = this.grip; if (g && !q) { if (!g.t0) { g.t0 = t; g.ms = 1000 * (this.time < 0 && !this.orbit ? Math.max(LEAD + 0.6, flight(g.v, out)) : flight(g.v, out)); } const u = (t - g.t0) / g.ms; if (u >= 1) this.grip = null; else { between(g.v, out, u, out); this.drift = false; } } return out;
  }
  /** Moves the clock on and shows what belongs to the moment */
  run(t) {
    const dt = clamp((t - (this.last || t)) / 1000, 0, 0.1), was = this.time; this.last = t; const heard = this.loud ? this.voice.t : null; let T = was;
    if (this.loud && was >= 0 && !this.voice.over) { if (heard == null) { if (!this.voice.on) this.hear(); /* the sound is on its way: the picture waits for it, but not for ever */ if ((this.late = (this.late || 0) + dt) > 9) this.voice.fail(); } else { this.late = 0; T = was + dt; const e = heard - T; T += Math.abs(e) > 0.3 ? e : e * 0.08; } } else T = was + dt; if (was < 0 && T >= 0 && this.loud) { T = 0; this.time = 0; this.hear(); }
    this.time = T; if (T >= this.F.end) { if (this.i < CHAPTERS.length - 1) return this.next(); this.time = this.F.end; this.pause(); this.done = true; this.stage.cover('last'); this.stage.say(''); return; } this.show(T);
  }
  next() { const { app } = this; this.y0 = app.s.year; this.h0 = this.hour; const c = view(app.w.view); this.set(this.i + 1, -LEAD); this.grip = { v: c, t0: 0, ms: 0 }; this.show(this.time); app.hash(); }

  // ---- what is seen
  show(T) {
    const { app, F, stage } = this, { s } = app, k = beatAt(F.beats, T), b = F.beats[k], n = lineAt(b, T); if (k !== this.k) this.enter(k); let y = yearAt(F.years, T, this.y0), q = calm(); if (q && y < today() - 0.05) y = Math.floor(y); if (Math.abs(y - s.year) > 0.004 || (y === today() && s.year !== y)) app.setYear(y); this.count(y); this.light(T); if (this.c.id === 'small') this.wet(k ? 1 : clamp((T - (b.lines[1]?.[0] ?? 0) - 1.5) / 7));
    if (F.shore.length) this.shore(yearAt(F.shore, T, null)); const l = SCRIPT[this.c.id][b.id][s.lang][n]; stage.say(l ? shown(l) : ''); stage.at(clamp(T / F.end)); if (this.i < CHAPTERS.length - 1 && T > F.end * 0.5 && this.ahead !== this.i) { this.ahead = this.i; if (this.loud) fetch(`./tour/${s.lang}-${CHAPTERS[this.i + 1].id}.mp3`).catch(() => 0); }
  }
  /** A new beat: focus, marks, lines on the ground, figures */
  enter(k) {
    const { app } = this, { s } = app, q = this.F.beats[k].scene; this.k = k; const id = q.zone ? this.mdAt : -1; if ((s.zone?.id ?? 0) !== id + 1 || (id < 0 && s.zone)) { s.zone = id < 0 ? null : { kind: 'md', id: id + 1, ring: app.d.md[id].ring }; app.lines(); }
    s.cats.clear(); for (const c of q.cats || []) s.cats.add(c); this.spots = (q.marks || []).map((m) => this.spot(m)).filter(Boolean); this.lay(q.lay); this.stage.figures(q.fig); app.labels.key = ''; app.need = true;
  }
  spot(m) { const { app } = this, [x0, y0, icon, color, up] = SPOTS[m], g = m === 'mouth' || m === 'pipe' ? app.lake?.at(m) : null; if ((m === 'mouth' || m === 'pipe') && !g) return null; const [x, y] = g ? g.mark || g.at : [x0, y0]; return { id: `tour-${m}`, x, y, z: app.w.gz(x, y) + up, f: 1, text: this.t.marks[m], icon, color, up: 44, px: 13.5, h: 26, max: 260, gap: 6, hot: true, force: true }; }
  /** Marks that the map draws for this moment (app.draw) */
  marks() { return this.spots; }
  /** Year and the number of blocks beside the picture. Nothing is written while the year stays the same */
  count(y) {
    const { stage } = this, now = y >= today() - 0.05, Y = Math.floor(y); stage.put('year', now ? 0 : Y, () => { stage.year.textContent = now ? '' : Y; stage.year.classList.toggle('off', now); }); if (!this.live) return; const m = this.mdAt + 1; let R = this.rolls.get(m); if (!R) this.rolls.set(m, (R = roll(this.app, m))); const n = upTo(R, y); if (n === this.live.n) return; this.live.n = n; this.live.b.textContent = n; this.live.f.textContent = (n ? R.flats[n - 1] : 0).toLocaleString('en-US').replace(/,/g, '\u202f');
  }
  /** The hour of the day moves on while the camera flies to the next chapter */
  light(T) { const to = this.c.hour, h = T < 0 && this.h0 != null ? lerp(this.h0, to, ease(clamp((T + LEAD) / LEAD))) : to; if (h === this.hour) return; const t = performance.now(); if (h !== to && t - (this.lt || 0) < (tier.lean ? 700 : 90)) return; this.lt = t; this.hour = h; const { app } = this; app.s.time = DAY(new Date().getFullYear()) + h * HOUR; app.applyTime(); }
  weather() { const { s } = this.app; s.wx = 'clear'; s.live = false; this.hour = null; this.h0 = null; this.c = CHAPTERS[this.i]; this.light(0); }
  /** Lines on the ground */
  lay(k) {
    const { app } = this, P = app.planLine, L = app.lake; if (k === this.laid) return; if (k && k !== 'axis' && !L) return void lakeside(app)?.then(() => this.on && this.F.beats[this.k]?.scene.lay === k && this.lay(k)); this.laid = k; P.centre.set(null); P.next.set(null); if (L) for (const n of ['cut', 'flow', 'pipe', 'lost']) L.lines[n].set(null);
    if (k === 'axis') { P.centre.set([[[-36, -1290], [-34, -400], [-20, -160], [70, 230], [150, 600], [170, 1130]]], { color: '#ff7a3c', width: 16, px: 7, alpha: 1 }); P.next.set(app.d.md.filter((m) => m.ka !== 'IIIა').map((m) => [...m.ring, m.ring[0]]), { color: '#ffb35c', width: 4, px: 4.2, alpha: 0.9 }); }
    const water = { color: '#2f93e0', width: 3, px: 6, flow: 1, alpha: 0.95 }; if (k === 'spill') L.lines.lost.set([[[-60, 1420], [-150, 1290], [-215, 1130], [-285, 1000]]], water); if (k === 'rail') L.lines.cut.set(L.data.places.rail.lines, { color: '#ff5a3c', width: 4, px: 4.5, alpha: 0.95 }); if (k === 'flows') L.lines.flow.set(L.data.pipes.channel, water); if (k === 'flows' || k === 'pipe') L.lines.pipe.set(L.data.pipes.feed, { ...water, color: '#17a596' });
  }
  /** Water of the Small Lake, 0 to 1: it had not always been there */
  wet(k) { const l = this.app.w.water?.lakes[1]; if (!l || this.wk === k) return; this.wk = k; l.u.uZ.value = l.z - (1 - k) * 7; }
  /** The shore of the Big Lake in a year, and its size */
  shore(y) { const L = this.app.lake; if (!L) return; const S = L.data.sat.years, Y = (this.sat ??= Object.keys(S).map(Number)); let n = Y[0]; for (const q of Y) if (q <= y + 0.01) n = q; if (this.sat0 !== n) { this.sat0 = n; L.shore.set(n === Y.at(-1) ? null : `y${n}`, S[n].ring); } const w = this.pool; if (w && w.y !== n) { w.y = n; w.b.textContent = S[n].ha.toFixed(1); } }
}
