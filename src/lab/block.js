// Try a new building: a made-up block stands where one clicks, throws its shadow, and every side of a flat around it tells how much sun it loses.
import { btn, figures, h, icon, item, note, num, range, rows, seg } from '../ui/bits.js';
import { el } from '../util.js';
import { days } from '../flat/measure.js';
import { sunTimes } from '../sky.js';
import { Pile, lin } from './gl.js';
import { LEAST, dwellers, falls, path, shade, sides, sum } from './sun.js';
import { acts, at, how, key, say } from './kit.js';

export const FH = 3, MOST = 30, RED = '#e0392b', LESS = ['#f6cf4a', '#f3a52e', '#ea7a26'];
export const START = { x: -220, y: -900, a: 0, l: 46, w: 16, f: 16 };

/** A building out of a link: x, y, angle, length, width, floors, kept within what the sliders allow */
export const readBlock = (t) => { const v = String(t || '').split(',').map(Number), k = (n, a, b) => Math.min(Math.max(n, a), b); return v.length === 6 && v.every(Number.isFinite) && Math.hypot(v[0], v[1]) < 9000 ? { x: v[0], y: v[1], a: (k(v[2], 0, 175) * Math.PI) / 180, l: k(v[3], 12, 100), w: k(v[4], 10, 30), f: Math.round(k(v[5], 1, MOST)) } : null; };

export class NewBlock {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.b = { ...START }; this.day = 1; this.told = null; }
  spot() { return { x: START.x, y: START.y }; }
  open(arg) { const { app } = this, v = readBlock(arg); if (v) this.b = v; this.told = null; this.set(); this.noon(); app.rig.to({ x: this.b.x, y: this.b.y, dist: 400, el: 32, az: 245 }, 1300); }
  close() { this.S = null; this.R = null; }
  get date() { return days(new Date().getFullYear())[this.day ? 1 : 0]; }
  noon() { this.lab.sun(at(this.date, 13), 'clear'); }
  /** The building as the reckoning takes it */
  box(f = this.b.f) { const { b } = this, z = this.app.w.gz(b.x, b.y); return { ...b, z0: z - 3, z1: z + f * FH + 0.8 }; }
  reach(f) { return Math.min(f * FH * (this.day ? 4 : 5.5) + 60, 420); }
  count(f = this.b.f) { const { app, b } = this, S = sides(app.w.model.list, b.x, b.y, this.reach(f)); shade(S, this.box(f), path(this.date, app.d.meta.bearing), this.lab.top); return S; }
  /** The reckoning, the building and the coloured sides */
  set() {
    const { app, lab, b } = this, B = this.box(), z = app.w.gz(b.x, b.y); this.S = this.count(); this.R = sum(this.S); const P = new Pile(), H = B.z1 - z, wall = [...lin('#d9d2c4'), 2], roof = [...lin('#a9a59b'), 0.9]; P.box(0, 0, 0, b.l, b.w, -3, 0, [...lin('#8b8478'), 0.9]); P.box(0, 0, 0, b.l, b.w, 0, H - 0.8, wall, FH); P.box(0, 0, 0, b.l + 0.3, b.w + 0.3, H - 0.8, H, roof); P.box(b.l * 0.2, 0, 0, 7, 5, H, H + 2.6, roof); lab.paper.put('new', P, 'solid', { at: [b.x, b.y, z, b.a] });
    const Q = new Pile(); for (const q of this.S) { if (q.lost < 0.5) continue; const c = Math.cos(q.n), s = Math.sin(q.n), x = q.x + c * 0.75, y = q.y + s * 0.75, k = q.w / 2 - 0.12, fh = q.b.fh, col = [...lin(falls(q) ? RED : LESS[q.lost < 1.5 ? 0 : q.lost < 3 ? 1 : 2]), falls(q) ? 0.82 : 0.62]; Q.quad([[x + s * k, y - c * k, q.z - fh * 0.5], [x - s * k, y + c * k, q.z - fh * 0.5], [x - s * k, y + c * k, q.z + fh * 0.4], [x + s * k, y - c * k, q.z + fh * 0.4]], [c, s, 0], col, [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [0, 1, 0, 0]]); } lab.paper.put('lost', Q, 'wall');
    this.over = new Set(); for (let i = -5; i <= 5; i++) for (let j = -3; j <= 3; j++) { const u = (i / 10) * b.l, v = (j / 6) * b.w, g = app.w.model.grid.at(b.x + u * Math.cos(b.a) - v * Math.sin(b.a), b.y + u * Math.sin(b.a) + v * Math.cos(b.a)); if (g) this.over.add(g); } app.need = true; app.hash();
  }
  /** The most floors with which nobody falls below the norm on 20 March, 0 if even one is too many. A higher building never takes less sun, so half of what is left can be put aside at every step */
  best() { const day = this.day; this.day = 1; let a = 0, b = MOST + 1; while (b - a > 1) { const m = (a + b) >> 1; sum(this.count(m)).under ? (b = m) : (a = m); } this.day = day; return a; }

  panel(w, all) {
    const { app, b } = this, out = el('div', {}), more = el('div', {}); const draw = () => {
      const { R } = this, D = dwellers(b, b.f, app.outlook.rates), S = app.outlook.schools.map((s) => ({ s, d: Math.hypot(s.x - b.x, s.y - b.y) })).sort((p, q) => p.d - q.d)[0], norm = String(LEAST).replace('.', app.ka ? ',' : '.');
      out.replaceChildren(...[figures([[num(R.hit), w.sides()], [num(R.under), w.under]]), key([[LESS[1], w.key[0]], [RED, w.key[1]]]), say(this.told || (R.under ? w.bad(num(R.under), norm) : R.hit ? w.fine : w.none), R.under && !this.told ? RED : '#2c8f5e'), this.over.size ? say(w.over([...this.over].slice(0, 2).map((g) => this.lab.name(g)).join(', ')), '#d98a1f') : null].filter(Boolean));
      more.replaceChildren(...[R.blocks.length ? h(w.who) : null, R.blocks.length ? el('div', { class: 'list' }, R.blocks.slice(0, 4).map((o) => item({ lead: el('span', { class: 'lb-ic', style: `--c:${o.under ? RED : LESS[1]}` }, icon('block', 18)), title: this.lab.where(o.b), sub: [w.hit(num(o.hit), num(o.most, 1)), o.under ? w.below(num(o.under)) : null].filter(Boolean).join(', '), go: () => this.look(o.b) }))) : null, h(w.brings), figures([[num(D.flats), w.flats, 1], [num(Math.round(D.people / 10) * 10), w.people, 1]]), rows([[w.school, S && w.schoolIs(S.s.no, num(Math.round(S.d / 10) * 10))], [w.places, S && num(S.s.free[0] + S.s.free[1])], [w.first, `≈ ${num(Math.max((D.people * app.outlook.rates.first) / 100, 0.1), D.people < 500 ? 1 : 0)}`]])].filter(Boolean));
    }; draw(); let late = 0; const go = () => { this.told = null; if (late) return; late = requestAnimationFrame(() => { late = 0; if (this.lab.one !== this) return; this.set(); draw(); this.lab.fresh(); }); }; this.draw = () => { this.set(); draw(); this.lab.fresh(); };
    const f = range(w.fl, b.f, 1, MOST, 1, (v) => num(v), (v) => { b.f = v; go(); }), m = (v) => `${num(v)} ${all.m}`;
    return [note(w.lead), f, range(w.len, b.l, 12, 100, 2, m, (v) => { b.l = v; go(); }), range(w.dep, b.w, 10, 30, 1, m, (v) => { b.w = v; go(); }), range(w.turn, Math.round((b.a * 180) / Math.PI), 0, 175, 5, (v) => `${num(v)}°`, (v) => { b.a = (v * Math.PI) / 180; go(); }), seg(w.days, this.day, (i) => { this.day = i; this.told = null; this.set(); this.noon(); this.lab.fresh(); app.ui.panel(); }, w.day), out,
      acts(false, btn(w.best, () => { const n = this.best(); b.f = n || 1; this.day = 1; this.told = n ? w.bestIs(num(n)) : w.bestNo; if (!n) this.told = null; this.set(); this.noon(); this.lab.fresh(); app.ui.panel(); if (!n) app.ui.toast(w.bestNo, 5000); }, { class: 'btn main' }), btn(app.s.playing ? w.stop : w.play, () => this.play(), { class: 'btn', icon: app.s.playing ? 'pause' : 'sun', text: 1, size: 17 })), more, how(app, all, w.howT, ['en17037', 'geostat_2024d', 'osm'])];
  }
  look(b) { const { app } = this, a = (Math.atan2(this.b.x - b.cx, this.b.y - b.cy) * 180) / Math.PI; app.rig.to({ x: b.cx, y: b.cy, dist: 250, el: 24, az: a + 32 }, 1100); }
  /** The day from sunrise to sunset in half a minute */
  play() { const { app } = this, { s } = app; if (s.playing) { s.playing = false; app.ui.timeDone(); } else { const { rise } = sunTimes(this.date); this.lab.sun(+rise + 12e5, 'clear'); s.playing = true; } app.ui.panel(); app.need = true; }
  tick() { const { app } = this; if (app.s.playing && app.s.time > +sunTimes(this.date).set - 9e5) { app.s.playing = false; app.ui.panel(); app.ui.timeDone(); } return false; }
  tap(h) { Object.assign(this.b, { x: h.x, y: h.y }); this.told = null; this.set(); this.lab.fresh(); this.app.ui.panel(); return true; }
  colour() { return null; }
  link(q) { const { b } = this; q.set('new', [b.x, b.y, (b.a * 180) / Math.PI, b.l, b.w, b.f].map((v) => Math.round(v)).join(',')); }
}
