// Winter road plan: streets by how early they freeze, and gritting trucks that work through them.
import { btn, check, figures, h, item, note, num, range } from '../ui/bits.js';
import { el } from '../util.js';
import { Pile, lin } from './gl.js';
import { frost, net, plan, rank, where } from './ice.js';
import { acts, at, how, key, say } from './kit.js';

export const TONE = ['#e0392b', '#eda52a', '#8fa3ad'];
/** Minutes of work in a second of play */
const SPEED = 3.4;

export class Winter {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.n = 4; this.snow = true; this.t = -1; this.run = false; }
  spot() { return { x: 560, y: 420 }; }
  get N() {
    if (this.net) return this.net; const { app } = this, d = app.d, N = net({ bin: d.bin, ground: d.ground }), by = new Map(); for (const r of d.routes) (by.get(r.ref) || by.set(r.ref, []).get(r.ref)).push(...(Array.isArray(r.line?.[0]?.[0]) ? r.line : [r.line])); rank(N, [...by.values()], this.lab.top, d.ground, new Date(Date.UTC(new Date().getFullYear(), 0, 21, 9)), d.meta.bearing);
    for (const q of N.pieces) { let D = 45; for (const s of d.streets) { const a = (s[5] * Math.PI) / 180, dx = q.x - s[3], dy = q.y - s[4], u = Math.min(Math.max(dx * Math.cos(a) + dy * Math.sin(a), -s[6] / 2), s[6] / 2), e = Math.hypot(dx - Math.cos(a) * u, dy - Math.sin(a) * u); if (e < D) { D = e; q.st = s; } } } this.km = [0, 1, 2].map((k) => N.pieces.filter((q) => q.go === k).reduce((s, q) => s + q.len, 0) / 1000); return (this.net = N);
  }
  open() { const { app } = this; this.pick = null; this.set(); this.sky(); app.rig.to({ x: 60, y: -40, dist: 2700, el: 50, az: app.w.view.az }, 1400); }
  close() { this.run = false; this.t = -1; this.dom = null; }
  sky() { this.lab.sun(at(new Date(Date.UTC(new Date().getFullYear(), 0, 21)), 11), this.snow ? 'snow' : 'clear'); }
  set() {
    const { app, lab, N } = this; this.P = plan(N, this.n, app.d.metroAt); this.t = -1; this.run = false; const Q = new Pile(), g = (x, y) => app.w.gz(x, y); for (const q of N.pieces) {
      if (q.go > 1) continue; const c = [...lin(TONE[q.go]), 0.95], L = q.rev ? [...q.L].reverse() : q.L, half = Math.max(q.w / 2, 3), S = []; for (let i = 0; i < L.length - 1; i++) { const a = N.P[L[i]], b = N.P[L[i + 1]], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9)); for (let j = 0; j < k; j++) S.push([a[0] + ((b[0] - a[0]) * j) / k, a[1] + ((b[1] - a[1]) * j) / k]); } S.push(N.P[L.at(-1)]);
      const o = Q.v; let s = 0; S.forEach((p, i) => { const a = S[Math.max(i - 1, 0)], b = S[Math.min(i + 1, S.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; if (i) s += Math.hypot(p[0] - S[i - 1][0], p[1] - S[i - 1][1]); const when = Number.isFinite(q.done) ? q.from + ((q.done - q.from) * s) / (q.len || 1) : 1e9; for (const e of [-1, 1]) { Q.p.push(p[0], p[1], g(p[0], p[1])); Q.n.push(nx, ny, 0); Q.c.push(...c); Q.u.push(e, half, 2.1, when); } if (i) { const v = o + i * 2; Q.i.push(v - 2, v - 1, v, v - 1, v + 1, v); } });
    } this.road = lab.paper.put('road', Q, 'road'); for (let i = 0; i < 6; i++) lab.paper.drop(`truck${i}`); this.cars = this.P.trucks.map((_, i) => lab.paper.put(`truck${i}`, truck(), 'solid', { at: [0, 0, 0, 0] })); this.move();
  }
  /** Trucks to where they are at this minute; they are drawn larger from afar, so that one sees them */
  move() { const { app } = this, k = Math.max(1, (app.w.view.dist * 0.69 * 24) / innerHeight / 7); this.P.trucks.forEach((q, i) => { const u = this.cars[i], o = where(q, Math.max(this.t, 0)), a = o.a ?? this.turn?.[i] ?? 0; (this.turn ??= [])[i] = a; if (u) { u.uAt.value.set(o.x, o.y, app.w.gz(o.x, o.y) + 0.05, a); u.uBig.value = k; } }); if (this.road) this.road.uNow.value = this.t; app.e.dirty = true; }
  get end() { return Math.max(...this.P.ends); }
  tick(dt, calm) {
    if (!this.run) { if (this.dist !== this.app.w.view.dist) { this.dist = this.app.w.view.dist; this.move(); } return false; } this.t = calm && !dt ? this.end : this.t + (dt / 1000) * SPEED; if (this.t >= this.end) { this.t = this.end; this.run = false; this.app.ui.panel(); } this.move(); this.tell(); return this.run;
  }
  tell() { const D = this.dom, w = this.lab.w.ice_; if (!D?.isConnected) return; const t = Math.max(this.t, 0), [a, b] = this.P.ends; D.querySelector('b').textContent = w.clock(num(t)); D.querySelector('span').textContent = t >= b ? w.amber : t >= a ? w.red : ''; D.querySelector('i > i').style.width = `${(t / this.end) * 100}%`; }
  /** The most dangerous streets by name, each with its worst piece */
  get worst() { const by = new Map(); for (const q of [...this.N.pieces].sort((a, b) => b.sum - a.sum)) { const k = q.st?.[1] || `${Math.round(q.x / 200)},${Math.round(q.y / 200)}`; if (!by.has(k) && q.st && q.bus) by.set(k, q); } return [...by.values()].slice(0, 6); }
  panel(w, all) {
    const { app, P } = this, F = frost(app.wx.h, Date.now()), day = (t) => { const d = new Date(t + 144e5); return `${w.days[d.getUTCDay()]}, ${String(d.getUTCHours()).padStart(2, '0')}:00`; }, km = this.km, D = (this.dom = el('div', { class: 'lb-run' }, el('div', {}, el('b', {}), el('span', {})), el('i', {}, el('i', {})))); const ends = el('div', {}), tell = () => ends.replaceChildren(figures([[`${num(this.P.ends[0])} ${app.ka ? 'წთ' : 'min'}`, w.red], [`${num(this.P.ends[1])} ${app.ka ? 'წთ' : 'min'}`, w.amber]])); tell(); void P;
    const V = [say(F ? [w.frost(num(F.min.c), day(F.min.t)), F.icy ? w.icy(day(F.icy.t)) : w.dry].join(' ') : w.noWx, F?.icy ? TONE[0] : '#2f8fb8'), note(w.lead), key([...TONE.map((c, i) => [c, w.kinds[i], w.km(num(km[i], 1))]), ['#2f6fd6', w.kinds[3]]]), range(w.trucks, this.n, 1, 6, 1, (v) => num(v), (v) => { this.n = v; this.set(); tell(); this.tell(); app.need = true; }), ends, D, acts(false, btn(this.run ? w.stop : this.t > 0 ? w.again : w.go, () => this.start(), { class: 'btn main', icon: this.run ? 'pause' : 'play', text: 1, size: 17 })), check(w.snow, this.snow, (v) => { this.snow = v; this.sky(); }),
      h(w.worst), el('div', { class: 'list' }, this.worst.map((q, i) => item({ lead: el('span', { class: 'lb-ic', style: `--c:${TONE[q.go]}` }, String(i + 1)), title: q.st ? app.nm({ ka: q.st[0], en: q.st[1] }) : w.no, sub: w.piece(num(q.slope), num(q.sun, 1), q.bus), go: () => this.look(q) }))), how(app, all, w.howT, ['openmeteo', 'nasadem', 'osm'])]; this.tell(); return V;
  }
  start() { if (this.run) this.run = false; else { this.t = 0; this.run = true; } this.app.ui.panel(); this.app.need = true; }
  look(q) { this.app.ring.set([q.x, q.y], TONE[q.go], 14); this.app.rig.to({ x: q.x, y: q.y, dist: 420, el: 34, az: this.app.w.view.az }, 1100); }
  tap(h) { let b = null, D = 40; for (const q of this.N.pieces) for (const i of q.L) { const d = Math.hypot(this.N.P[i][0] - h.x, this.N.P[i][1] - h.y); if (d < D) { D = d; b = q; } } const { app } = this; this.pick = b; app.ring.set(b ? [b.x, b.y] : null, TONE[b?.go ?? 2], 14); this.lab.fresh(); return true; }
  signs() { const q = this.pick, w = this.lab.w.ice_; return q ? [{ id: 'icep', x: q.x, y: q.y, icon: 'snow', color: TONE[q.go], text: `${num(q.slope)}%, ${num(q.sun, 1)} ${this.lab.w.h}`, on: true, hit: { lab: 'p' } }] : (void w, []); }
}
/** A gritting truck seven metres long: cab, hopper with salt, plough, beacon */
function truck() { const P = new Pile(), o = [...lin('#f07a1a'), 0.9], g = [...lin('#30363a'), 0.9], s = [...lin('#e9ecee'), 0.9]; P.box(-0.2, 0, 0, 7, 2.3, 0.55, 1, g); for (const x of [-2.4, -1.1, 2.2]) for (const y of [-1, 1]) P.box(x, y, 0, 1, 0.35, 0, 1, g); P.box(2.3, 0, 0, 2, 2.4, 1, 3, o); P.box(3.31, 0, 0, 0.06, 2.1, 1.9, 2.75, [...lin('#1b2a33'), 0.9]); P.box(-1.2, 0, 0, 4.4, 2.4, 1, 2.3, o); P.box(-1.2, 0, 0, 3.8, 1.9, 2.3, 2.6, s); P.box(4.2, 0, 0.25, 0.35, 3.1, 0.12, 1.15, [...lin('#f3b51f'), 0.9]); P.box(2.3, 0, 0, 0.5, 1.2, 3, 3.25, [...lin('#ffab2e'), 5]); return P; }
