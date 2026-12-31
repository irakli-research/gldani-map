// Bins that need emptying: how full every group of waste containers is by the hour of the map, worked out in fill.js. The layer is a switch of its own and stays over every section; the tool in "Ideas" explains it and lets one change what is assumed.
import { btn, check, figures, h, item, note, num, range, rows, seg } from '../ui/bits.js';
import { el } from '../util.js';
import { HOLDS, PERSON, fullAt, level, places, state, visit } from './fill.js';
import { Paper, Pile, lin } from './gl.js';
import { acts, how, key, say } from './kit.js';

export const TONE = ['#2c9a5f', '#f0a020', '#dd2f27'];
const LIN = TONE.map(lin), GLASS = [0.75, 0.8, 0.82], EDGE = lin('#20282c'), STEEL = [...lin('#8d9593'), 0.9], LID = [...lin('#6d7573'), 0.9], WHEEL = [...lin('#2a2d2e'), 0.9];
/** The map is worked out anew when its clock has moved on by so much */
const LATER = 6e5;

export class BinLayer {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.paper = new Paper(lab.app.w.e); this.on = false; this.o = { every: 1, rate: PERSON }; this.pick = null; this.n = 0; this.signs = []; this.at = null; }
  get all() { if (this.P) return this.P; const { app } = this, g = app.w.model.grid; return (this.P = places(app.d, app.w.model.list, app.w.st.skips || [], app.places, (x, y) => !!g.at(x, y))); }
  show(on) { const { app } = this; if (on === this.on) return; this.on = on; app.s.bins = on; if (on) { this.stand(); this.fill(); } else { this.paper.clear(); this.signs = []; this.pick = null; app.ring.set(null); } app.ui.binsOn(); app.hash(); app.need = true; }
  /** Containers where none stand on the map, since their place is assumed */
  stand() { const Q = new Pile(), { app } = this; for (const p of this.all) if (p.made) for (const [x, y, a] of p.bins) { const z = app.w.gz(x, y), c = Math.cos(a), s = Math.sin(a); for (const e of [-0.3, 0.3]) for (const f of [-0.46, 0.46]) Q.box(x + e * c - f * s, y + e * s + f * c, a, 0.16, 0.06, z, z + 0.18, WHEEL); Q.box(x, y, a, 0.94, 1.34, z + 0.18, z + 1.1, STEEL); Q.box(x, y, a, 1.02, 1.44, z + 1.1, z + 1.2, LID); } this.paper.put('cans', Q, 'solid'); }
  /** Levels at the hour of the map, the gauges and the marks */
  fill() {
    const { app, o } = this, t = (this.at = app.s.time), A = [], B = []; this.count = [0, 0, 0]; this.kg = 0; for (const p of this.all) { p.v = level(p, o, t); p.k = state(p.v); this.count[p.k]++; if (p.k) this.kg += p.v * p.n * HOLDS; }
    for (const p of this.all) { const z = app.w.gz(p.x, p.y); gauge(A, B, [p.x, p.y, z], [0, 0, p.a], p, p.k === 2 ? 19 : p.k ? 16 : 11); p.bins.forEach(([x, y, a]) => gauge(A, B, [x, y, app.w.gz(x, y)], [0, 0, a], p, 0)); }
    const Q = new Pile(); for (const f of [...A, ...B]) f(Q); this.paper.put('fill', Q, 'bin'); this.order = [...this.all].sort((a, b) => b.v - a.v); this.sign(); app.need = true;
  }
  sign() { this.signs = this.order.filter((p) => p.k || p === this.pick).map((p) => ({ id: `bin${p.id}`, x: p.x, y: p.y, z: this.app.w.gz(p.x, p.y) + 1.5, icon: 'bin', color: TONE[p.k], text: `${num(p.v * 100)}%`, small: p.k < 2 && p !== this.pick, on: p === this.pick, hit: { bin: p.id } })); this.n++; }
  choose(p) { this.pick = p; this.app.ring.set(p ? [p.x, p.y] : null, TONE[p?.k ?? 0], 5); this.sign(); this.app.need = true; }
  emptied(list) { for (const p of list) p.hand = this.app.s.time; this.fill(); }
  tick() { if (this.on && Math.abs(this.app.s.time - this.at) >= (this.app.s.playing ? LATER * 2 : LATER)) { this.fill(); return true; } return false; }
}
/** One container of glass with what is in it, or the coat round a real one (px 0): drawn px pixels large from afar */
function gauge(A, B, at, [x, y, a], p, px) {
  const c = LIN[p.k], v = Math.min(p.v, 1), H = 1.14, z0 = 0.16, u = [[...at, px], [...at, px], [...at, px], [...at, px]], w = px ? [0.98, 1.4] : [1.12, 1.53], top = z0 + Math.max(v, 0.03) * H;
  A.push((Q) => { box(Q, x, y, a, w[0], w[1], z0 - 0.02, top, [...c, 0.96], u); if (p.k === 2) for (let i = 0, n = Math.min(3 + Math.round((p.v - 1) * 4), 7); i < n; i++) { const e = (i * 2.4) % 1.2 - 0.6, f = (i * 1.7) % 0.6 - 0.3, r = 0.3 - (i % 3) * 0.04; ball(Q, x + (f * Math.cos(a) - e * Math.sin(a)) * 0.9, y + (f * Math.sin(a) + e * Math.cos(a)) * 0.9, top + 0.08 + (i > 3 ? 0.24 : 0), r, [...c.map((q) => q * (i % 2 ? 0.62 : 0.85)), 0.98], u[0]); } });
  if (p.v < 0.97) B.push((Q) => box(Q, x, y, a, w[0], w[1], top, z0 + H, [...GLASS, 0.34], u)); if (px) A.push((Q) => box(Q, x, y, a, w[0] + 0.14, w[1] + 0.14, 0, z0 - 0.02, [...EDGE, 0.9], u));
}
function box(Q, x, y, a, l, w, z0, z1, c, u) { const k = Q.v; Q.box(x, y, a, l, w, z0, z1, c); for (let i = k; i < Q.v; i++) for (let j = 0; j < 4; j++) Q.u[i * 4 + j] = u[0][j]; }
function ball(Q, x, y, z, r, c, u) { const P = (i, j) => { const t = (i / 6) * 6.2832, f = (j / 4) * Math.PI - Math.PI / 2; return [Math.cos(t) * Math.cos(f), Math.sin(t) * Math.cos(f), Math.sin(f)]; }; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], m = P(i + 0.5, j + 0.5); Q.quad(q.map((o) => [x + o[0] * r, y + o[1] * r, z + o[2] * r * 0.85]), m, c, [u, u, u, u]); } }

const DAY = 864e5;
export class Bins {
  constructor(lab) { this.lab = lab; this.app = lab.app; }
  get L() { return this.lab.bins; }
  spot() { return { x: -260, y: -560 }; }
  open(arg) { const { app, L } = this; this.until = 0; L.show(true); const p = arg != null && arg !== '' && L.all[+arg]; if (p) { L.choose(p); this.look(p); } else app.rig.to({ x: 90, y: -40, dist: 2900, el: 58, az: app.w.view.az }, 1300); }
  close() { this.L.choose(null); this.out = null; }
  name(p) { const H = [...p.homes].sort((q, r) => r[1] - q[1]).map((q) => q[0]), b = H.find((q) => q.num) || H[0]; return b ? this.lab.where(b) : this.lab.w.bin_.shops; }
  look(p, ms = 1200) { const { w, rig } = this.app, z = w.gz(p.x, p.y) + 1; rig.to({ x: p.x, y: p.y, dist: 62, ...w.open(p.x, p.y, z, 62, 30, w.view.az, 2) }, ms); }
  hit(id) { const p = this.L.all[id]; if (!p) return; this.L.choose(p); this.app.ui.panel(true); }
  tap(h) { const L = this.L; if (!L.on) return true; const far = Math.max(12, this.app.w.view.dist * 0.018); let b = null, D = far; for (const p of L.all) { const d = Math.hypot(p.x - h.x, p.y - h.y); if (d < D) { D = d; b = p; } } if (b !== L.pick) { L.choose(b); this.app.ui.panel(true); } return true; }
  /** The clock of the map has moved */
  tick() { const { s } = this.app; if (s.playing && this.until && s.time >= this.until) { s.playing = false; this.until = 0; this.app.ui.timeDone(); this.app.ui.panel(); } this.draw?.(); }
  play() { const { app } = this, { s } = app; if (s.playing) { s.playing = false; app.ui.timeDone(); } else { app.setTime(s.time, false); this.until = s.time + DAY; s.playing = true; } app.ui.panel(); app.need = true; }
  when(t) { const w = this.lab.w.bin_, now = this.app.s.time, d = Math.floor((t + 144e5) / DAY) - Math.floor((now + 144e5) / DAY), q = new Date(t + 144e5), c = `${String(q.getUTCHours()).padStart(2, '0')}:${String(q.getUTCMinutes()).padStart(2, '0')}`; return d === 0 ? w.today(c) : d === -1 ? w.yesterday(c) : d === 1 ? w.tomorrow(c) : w.days(num(Math.abs(d)), c, d < 0); }
  card(p, w) {
    const { L } = this, o = L.o, c = TONE[p.k], t = this.app.s.time, f = p.v < 1 ? fullAt(p, o, t) : null, last = Math.max(visit(p, o.every, t), p.hand <= t ? p.hand : 0);
    return el('div', { class: 'lb-bin', style: `--c:${c}` }, el('div', {}, el('b', {}, `${num(p.v * 100)}%`), el('span', {}, w.state[p.k])), el('i', {}, el('i', { style: `width:${Math.min(p.v, 1) * 100}%` })), el('strong', {}, this.name(p)),
      rows([[w.n, num(p.n)], [w.people, `≈ ${num(p.people)}`], [w.day, `≈ ${num(p.people * o.rate + p.shops)} ${w.kg}`], [w.last, this.when(last)], [w.fullAt, p.v >= 1 ? null : f ? this.when(f) : w.notFull], [w.place, p.made ? w.made : w.real]]), acts(true, btn(w.done, () => { L.emptied([p]); L.choose(p); this.draw(true); }, { class: 'btn main' }), btn(w.show, () => this.look(p), { class: 'btn' })));
  }
  panel(w, all) {
    const { app, L } = this, { s } = app, out = (this.out = el('div', {})); let key0 = ''; this.draw = (force) => {
      if (!out.isConnected && key0) return; const k = `${L.at},${L.n},${L.on}`; if (k === key0 && !force) return; key0 = k; if (!L.on) return out.replaceChildren(); const [ok, full, over] = L.count, urgent = L.order.filter((p) => p.k); void ok;
      out.replaceChildren(figures([[num(over), w.over], [num(full), w.full], [`${num(L.kg / 1000, 1)} ${w.t}`, w.load]]), key([[TONE[2], w.state[2]], [TONE[1], w.state[1]], [TONE[0], w.state[0]]]), ...(L.pick ? [this.card(L.pick, w)] : []), h(w.first), el('div', { class: 'list' }, urgent.slice(0, 6).map((p) => item({ lead: el('span', { class: 'lb-ic', style: `--c:${TONE[p.k]}` }, String(num(p.v * 100))), title: this.name(p), sub: w.row(num(p.n), num(p.v * p.n * HOLDS)), on: p === L.pick, go: () => { L.choose(p); this.look(p); this.draw(true); } }))), urgent.length ? acts(false, btn(w.doneAll(num(urgent.length)), () => { L.emptied(urgent); this.draw(true); }, { class: 'btn' })) : note(w.none));
    }; this.draw(true); const redo = () => { L.fill(); this.draw(true); };
    return [say(w.lead, '#8a6a2f'), check(w.on, L.on, (on) => { L.show(on); app.ui.panel(); }), L.on ? acts(false, btn(s.playing ? w.stop : w.play, () => this.play(), { class: 'btn', icon: s.playing ? 'pause' : 'play', text: 1, size: 17 })) : null, out, L.on ? [h(w.assume), seg(w.every, L.o.every - 1, (i) => { L.o.every = i + 1; redo(); app.ui.panel(); }, w.comes), range(w.rate, Math.round(L.o.rate * 100) / 100, 0.4, 1.2, 0.05, (v) => `${num(v, 2)} ${w.kg}`, (v) => { L.o.rate = v; redo(); })] : null, how(app, all, w.howT, ['waste_tbilisi', 'osm'])];
  }
}
