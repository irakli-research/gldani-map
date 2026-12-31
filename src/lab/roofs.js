// Solar roofs: modules on every block that has room for them, what they give in a year, and when they have paid for themselves.
import { btn, figures, h, item, note, num, range, rows } from '../ui/bits.js';
import { el } from '../util.js';
import { days } from '../flat/measure.js';
import { Pile, lin } from './gl.js';
import { MOD, PRICE, TARIFF, TILT, gives, lay, open, suits } from './solar.js';
import { acts, at, how, inside } from './kit.js';

/** Lari for a dollar, National Bank of Georgia, valid from 1 January 2027 */
export const RATE = 2.5837;
const GROW = 2600;

export class Roofs {
  constructor(lab) { this.lab = lab; this.app = lab.app; this.use = 50; this.price = Math.round((PRICE * RATE) / 50) * 50; this.b = null; this.t = 0; }
  spot() { return { x: -320, y: -650 }; }
  /** Every roof with its modules and what it gives, the best first */
  get all() {
    if (this.L) return this.L; const { app } = this, { bearing } = app.d.meta, south = Math.PI / 2 - ((180 - bearing) * Math.PI) / 180, D = days(new Date().getFullYear()); this.L = app.w.model.list.filter(suits).map((b) => { const p = lay(b, south), n = p.at.length, share = n ? open(b, this.lab.top, D, bearing) : 0; return { b, p, n, share, ...gives(n, share) }; }).filter((o) => o.n > 11).sort((a, b) => b.kwh - a.kwh); this.sum = this.L.reduce((s, o) => ({ n: s.n + o.n, kw: s.kw + o.kw, kwh: s.kwh + o.kwh }), { n: 0, kw: 0, kwh: 0 }); return this.L;
  }
  open() { const { app } = this; this.b = null; this.build(); this.t = 0; this.lab.sun(at(new Date(Date.UTC(new Date().getFullYear(), 5, 21)), 12.5), 'clear'); app.rig.to({ x: 330, y: -640, dist: 760, el: 33, az: 205 }, 1500); }
  /** All modules in one draw: neighbours in a row make one leaning face, its back and its two ends */
  build() {
    const P = new Pile(), T = (TILT * Math.PI) / 180, dark = [...lin('#17336e'), 3], back = [...lin('#6d7378'), 0.9], up = MOD[1] * Math.sin(T); this.all.forEach(({ b, p }, i) => {
      const { u, f, dep } = p, z = b.zr + 0.18, when = i / this.L.length; for (let i0 = 0; i0 < p.at.length; ) {
        let i1 = i0; while (i1 + 1 < p.at.length && Math.hypot(p.at[i1 + 1][0] - p.at[i1][0], p.at[i1 + 1][1] - p.at[i1][1]) < MOD[0] * 1.05) i1++; const n = i1 - i0 + 1, at_ = (s, e, k) => { const q = s < 0 ? p.at[i0] : p.at[i1]; return [q[0] + u[0] * MOD[0] * 0.5 * s + f[0] * dep * e, q[1] + u[1] * MOD[0] * 0.5 * s + f[1] * dep * e, z + k * up]; };
        const nz = Math.cos(T), a = at_(-1, 0.5, 0), c = at_(1, 0.5, 0), d = at_(1, -0.5, 1), g = at_(-1, -0.5, 1); P.quad([a, c, d, g], [f[0] * Math.sin(T), f[1] * Math.sin(T), nz], dark, [[0, 0, 1, when], [n, 0, 1, when], [n, 1, 1, when], [0, 1, 1, when]]); P.quad([d, g, at_(-1, -0.5, 0), at_(1, -0.5, 0)], [-f[0], -f[1], 0], back); i0 = i1 + 1;
      } }); this.u = this.lab.paper.put('panels', P, 'solid', { shadow: true });
  }
  tick(dt, calm) { if (!this.u || this.t >= 1) return false; this.t = calm ? 1 : Math.min(this.t + dt / GROW, 1); this.u.uK.value = this.t >= 1 ? 2 : this.t; this.app.e.dirty = true; if (this.t >= 1) this.app.e.sh.invalidate(); return this.t < 1; }
  /** Lari a year that stay with the block, what it costs, and the years until it is paid */
  money(o) { const save = (o.kwh * this.use * TARIFF) / 1e4, cost = o.kw * this.price; return { save, cost, years: cost / save }; }
  panel(w, all) {
    const { app } = this, L = this.all, o = this.b, out = el('div', {}), big = (v) => num(Math.round(v / 100) * 100), draw = () => { const m = this.money(o || this.sum), n = o ? o.b.info.flats : 0; out.replaceChildren(...[figures([[big(m.save), w.save, 1], o ? [num(m.save / n), w.flat, 1] : null]), rows([[w.cost, `≈ ${m.cost > 1e6 ? `${num(m.cost / 1e6, 1)} ${app.ka ? 'მლნ' : 'M'} ₾` : w.gel(big(m.cost))}`], [w.back, m.years > 40 ? w.never : w.yrs(num(m.years, m.years < 10 ? 1 : 0))]])].filter(Boolean)); }; draw();
    const money = [range(w.use, this.use, 10, 100, 5, (v) => `${num(v)}%`, (v) => { this.use = v; draw(); }), range(w.price, this.price, 1000, 3500, 50, (v) => w.gel(num(v)), (v) => { this.price = v; draw(); }), out]; const src = how(app, all, w.howT, ['bsw_solar', 'ce_tariffs', 'nbg_rate', 'osm']);
    if (o) return [h(this.lab.where(o.b)), figures([[num(o.kw), 'kW'], [big(o.kwh), app.ka ? 'კვტ.სთ წელიწადში' : 'kWh a year', 1]]), rows([[app.ka ? w.mods : 'Panels', num(o.n)], [w.shade, `${num((1 - o.kwh / (o.kw * 1250)) * 100)}%`]]), money, acts(false, btn(w.others, () => this.pick(null), { class: 'btn' })), src];
    return [note(w.lead), figures([[num(L.length), w.roofs], [num(this.sum.kw / 1000, 1), w.mw], [num(this.sum.kwh / 1e6, 1), w.gwh, 1], [num(this.sum.n), w.mods]]), h(w.best), el('div', { class: 'list' }, L.slice(0, 6).map((q, i) => item({ lead: el('span', { class: 'lb-ic', style: '--c:#2a5d9e' }, String(i + 1)), title: this.lab.where(q.b), sub: w.kwh(big(q.kwh)), end: w.kw(num(q.kw)), go: () => this.pick(q, true) }))), money, src];
  }
  pick(o, fly) { this.b = o; const { app } = this; if (o) { const R = Math.max(...o.b.rings[0].map((p) => Math.hypot(p[0] - o.b.cx, p[1] - o.b.cy))); if (fly) app.rig.to({ x: o.b.cx, y: o.b.cy, z: o.b.zt, dist: 90 + R * 2.6, el: 38, az: 205 }, 1100); } this.lab.fresh(); app.ui.panel(true); }
  tap(h) { const o = this.all.find((q) => q.b === h.b || inside(q.b.rings[0], h.x, h.y)); this.pick(o || null); return true; }
  signs() { const S = (this.b ? [this.b] : this.all.slice(0, 12)).map((o) => ({ id: `sr${o.b.id}`, x: o.b.cx, y: o.b.cy, icon: 'bolt', color: '#2a5d9e', text: this.lab.w.solar_.kw(num(o.kw)), on: o === this.b, hit: { lab: o.b.id } })); return S; }
  hit(id) { this.pick(this.all.find((o) => o.b.id === id), true); }
}
