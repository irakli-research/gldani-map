// Flats that are offered on the map: a mark at the flat's own window, a box of light round it when it is chosen, its card, and the look out of its windows.
// What a card says of sun, view and ways is worked out here from the map, once for each flat. The card itself (card.js, flat.css) is fetched when the first flat is opened.
import { el } from '../util.js';
import { btn, icon, num } from '../ui/bits.js';
import { FOV } from '../ui/lens.js';
import { planWall } from '../world/facade.js';
import { FLATS, compass, gateOf, side } from './list.js';
import { days, lookOut, sunIn } from './measure.js';
import { WORDS } from './words.js';

const COLOR = '#c2410c', D = Math.PI / 180;
/** Metres round a flat in which stops and building sites count */
const ROUND = 400;
/** How a glance out of a window stands: metres before the glass, metres to the point it turns round */
const OUT = 1.5, TURN = 6;

/** One side of a flat on its block */
function wallOf(b, floor, s) { const R = b.rings[0], p = R[s.wall], e = R[(s.wall + 1) % R.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]); return side(b, floor, s, planWall(b, b.style, { L, i: s.wall, n: [(e[1] - p[1]) / L, (p[0] - e[0]) / L], long: 1, deep: b.deep, doors: [], street: false }, b.floors).nb); }
/** Everything about a flat that the map knows. top(x, y): heights of ground and buildings */
function facts(app, f, b, top) {
  const bearing = app.d.meta.bearing, D3 = days(new Date(app.s.time).getUTCFullYear()), one = (s) => { const q = wallOf(b, f.floor, s); return { ...q, to: compass(q.n, bearing), sun: D3.map((d) => sunIn(top, q.at, q.n, d, bearing)), view: lookOut(top, q.at, q.n) }; };
  const front = one(f.front), back = one(f.back), [x, y] = front.at, near = (px, py) => Math.hypot(px - x, py - y), routes = new Set(app.d.stops.filter((s) => near(s[3], s[4]) < ROUND).flatMap((s) => s[5]));
  return { b, front, back, days: D3, gate: gateOf(b, back.at), metro: near(...app.d.metroAt), routes: [...routes].sort((p, q) => p - q), sites: app.projects.filter((p) => p.x != null && p.status !== 'done' && near(p.x, p.y) < ROUND).map((p) => ({ p, d: Math.round(near(p.x, p.y) / 10) * 10 })).sort((p, q) => p.d - q.d) };
}

export class Flats {
  /** box: draws the box of light round a flat, set([{ ring, z, h, color }]) */
  constructor(app, box) {
    this.app = app; this.known = new Map(); this.box = box; this.on = this.bar = null; const { w } = app; this.top = (x, y) => w.fields.top(x, y) ?? w.gz(x, y);
    this.list = FLATS.filter((f) => { const b = this.block(f); if (!b) return false; const { at: [x, y, z], n } = wallOf(b, f.floor, f.front), p = `$${num(f.usd)}`; app.big.push({ id: f.id, x: x + Math.cos(n) * 0.9, y: y + Math.sin(n) * 0.9, z: z + 0.6, ka: WORDS.ka.pin(p), en: WORDS.en.pin(p), icon: 'house', color: COLOR, min: 1.5, hit: { flat: f.id } }); return true; });
  }
  get w() { return WORDS[this.app.s.lang]; }
  block(f) { return this.app.w.model.list.find((q) => q.osm === f.osm); }
  /** Its facts, worked out when it is first opened */
  get(f) { let q = this.known.get(f.id); if (!q) this.known.set(f.id, (q = facts(this.app, f, this.block(f), this.top))); return q; }
  of(b) { return this.list.filter((f) => f.osm === b.osm); }

  /** Opens a flat and brings the view before its window */
  async open(id) {
    const { app } = this, f = this.list.find((q) => q.id === id); if (!f) return; try { this.body ??= (await Promise.all([import('./card.js'), import('./flat.css')]))[0].body; } catch (x) { console.warn('flat', x); return app.ui.toast(app.t.loadFail); }
    this.shut(); if (app.rig.walk) app.rig.leave(); const { front } = this.get(f), [x, y, z] = front.at; app.select({ kind: 'flat', id });
    const [, b, , d] = app.ui.clear(), h = app.holo.on ? app.holo.max : 0, foot = h ? Math.min(b + h + 140, d + 24) - innerHeight / 2 : 0, dist = 84; /* with a box over it the flat stands low in the picture */ app.rig.to({ x, y, z: z - 1.5 + (foot * dist * Math.tan((FOV.map * Math.PI) / 360) * 2) / innerHeight, dist, el: 13, az: 90 - front.n / D + 24 }, 1300);
  }
  /** What stands in the box over its mark (src/holo/kinds.js), or on the panel where a box has no room (src/ui/cards.js) */
  parts(id) { const { app, w } = this, f = this.list.find((q) => q.id === id); if (!f || !this.body) return null; const q = this.get(f), { front } = q; return { id, at: front.at, mark: `L${id}`, color: '#e0662a', wide: 436, foot: w.sample, icon: 'house', title: w.title(f.rooms, f.m2), sub: [w.sub(app.no(q.b.num), f.floor, q.b.floors), q.gate && w.gate(q.gate)].filter(Boolean).join(', '), body: this.body(app, f, w, q, { look: (s) => this.look(f, s), day: (i) => this.day(q, i) }) }; }

  /** Takes the map to one of the three days, to the middle of the sun this flat gets */
  day(q, i) { const { app } = this, S = q.front.sun[i].spans.concat(q.back.sun[i].spans).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0]; app.s.playing = false; app.setTime(S ? (S[0] + S[1]) / 2 : +q.days[i], false); app.ui.timeDone(); }
  /** Out of the window of the front or of the back */
  look(f, which) {
    const { app, w } = this, q = this.get(f)[which], c = Math.cos(q.n), s = Math.sin(q.n), other = which === 'front' ? 'back' : 'front', x = q.at[0] + c * (OUT + TURN), y = q.at[1] + s * (OUT + TURN); app.select(null); app.ui.openPanel(false); this.shut(); app.rig.to({ x, y, z: q.at[2] - 0.3, dist: TURN, el: 3, az: 270 - q.n / D }, 1200);
    this.bar = el('div', { class: 'fl-look' }, icon('eyeOpen', 20), el('span', {}, w.from(f.floor, w.sides[q.to])), btn(which === 'front' ? w.other : w.first, () => this.look(f, other), { class: 'btn' }), btn(w.back2, () => this.open(f.id), { class: 'btn main' })); app.ui.root.append(this.bar); this.since = performance.now();
  }
  shut() { this.bar?.remove(); this.bar = null; }
  /** Asked before every picture: the box stands only round a chosen flat, the bar only while one looks out */
  tick() {
    const { app } = this, { s, rig } = app, id = s.sel?.kind === 'flat' ? s.sel.id : null;
    if (id !== this.on) { this.on = id; const f = id && this.list.find((q) => q.id === id), q = f && this.get(f), G = q && { ring: [...q.front.ends, ...q.back.ends], z: q.front.z - 0.1, h: q.b.fh, color: '#ff6a13' }; this.box.set(G ? [G, G, G] : null); } // three times: one alone is too pale on a sunlit wall
    if (this.bar && (s.sel || rig.walk || (!rig.fly && app.w.view.dist > 40))) this.shut();
  }
}
