// The section "Ideas": six tools to try. Each is a small part of its own with a panel, marks, colours and things in the scene; only one is open at a time.
// Fetched the first time the section is opened. What a tool did to the time, the weather and the scene is undone when it is left.
import './lab.css';
import { el } from '../util.js';
import { btn, icon, note } from '../ui/bits.js';
import { Paper } from './gl.js';
import { WORDS } from './words.js';
import { badge } from './kit.js';
import { NewBlock } from './block.js';
import { Roofs } from './roofs.js';
import { Winter } from './winter.js';
import { Door } from './door.js';
import { Lights } from './lights.js';
import { BinLayer, Bins } from './bins.js';

/** Pictogram and colour of every idea, in the order of the list */
export const IDEAS = { block: ['cube', '#c2582a', NewBlock], solar: ['bolt', '#2a5d9e', Roofs], ice: ['snow', '#2f8fb8', Winter], door: ['pin', '#2c7a56', Door], light: ['moon', '#80519c', Lights], bin: ['bin', '#8a6a2f', Bins] };
const VIEW = { x: 90, y: -40, dist: 3300, el: 56 };

export class Lab {
  constructor(app) { this.app = app; this.paper = new Paper(app.w.e); this.on = null; this.one = null; this.was = null; this.known = {}; this.n = 0; this.bins = new BinLayer(this); this.next = null; app.lab = this; }
  get w() { return WORDS[this.app.s.lang]; }
  tool(id) { return (this.known[id] ??= new IDEAS[id][2](this)); }
  /** The height of whatever stands at a spot */
  top = (x, y) => this.app.w.fields.top(x, y) ?? this.app.w.gz(x, y);
  name(b) { return b?.num ? this.w.block(this.app.no(b.num)) : this.app.nm(b?.name ? { ka: b.name[0], en: b.name[1] } : {}) || this.w.plain; }
  where(b) { return [this.name(b), b?.md ? this.app.t.md(this.app.d.md[b.md - 1].ka) : (this.app.ka ? b?.st : b?.stEn)?.replace(/=.*$/, '')].filter(Boolean).join(', '); }

  /** Opens an idea, or the list of all. arg: what a link asks for */
  open(id, arg) {
    const { app } = this, { s } = app; if (id && !IDEAS[id]) id = null; if (this.one) this.shut(); s.page = null; if (s.sel) app.select(null); s.idea = id; this.on = id; if (id) { this.was = { time: s.time, live: s.live, wx: s.wx }; this.one = this.tool(id); this.one.open(arg); } else app.rig.to({ ...VIEW, az: 200 }, 1100);
    this.fresh(); app.ui.panel(true); app.hash();
  }
  shut() { const { app } = this, { s } = app; this.one?.close?.(); this.paper.clear(); this.one = this.on = null; s.playing = false; if (this.was) { s.wx = this.was.wx; app.setTime(this.was.live ? Date.now() : this.was.time, this.was.live); app.ui.timeDone(); this.was = null; } app.ring.set(null); this.fresh(); }
  /** The section is left */
  leave() { this.shut(); this.app.s.idea = null; }
  /** Marks and colours have changed */
  fresh() { this.n++; this.app.paint.apply(); this.app.need = true; }
  sun(ms, wx) { const { s } = this.app; s.playing = false; if (wx) s.wx = wx; this.app.setTime(ms, false); this.app.ui.timeDone(); }

  panel() {
    const { app, w } = this; if (!this.one) return [note(w.intro), Object.entries(IDEAS).map(([id, [i, c]]) => el('button', { type: 'button', class: 'lb-card', onclick: () => this.open(id) }, badge(i, c, 22), el('span', {}, el('b', {}, w.menu[id][0]), el('small', {}, w.menu[id][1])), icon('chevron', 16)))];
    const [i, c] = IDEAS[this.on]; void app; return [btn(w.all, () => this.open(null), { icon: 'back', text: 1, class: 'lb-back', size: 16 }), el('div', { class: 'lb-t' }, badge(i, c), el('h2', {}, w.menu[this.on][0])), this.one.panel(w[`${this.on}_`], w)];
  }
  signs() { const S = this.one ? this.one.signs?.() || [] : Object.entries(IDEAS).map(([id, [i, c]]) => ({ id: `lab${id}`, ...this.tool(id).spot(), icon: i, color: c, text: this.w.menu[id][0], hit: { lab: id } })); S.key = `lab${this.on}${this.n}`; return S; }
  colour() { return this.one?.colour?.() || null; }
  /** A mark was pressed. true: it belonged to an idea */
  hit(id) { if (this.one) this.one.hit?.(id); else this.open(id); }
  /** The map was pressed: h is what lies under it. true: the open idea took it */
  tap(h) { return !!this.one?.tap?.(h); }
  tick(dt, calm) { this.bins.tick(); this.live = !!this.one?.tick?.(dt, calm); }
  link(q) { if (this.on) q.set('idea', this.on); this.one?.link?.(q); }
}
