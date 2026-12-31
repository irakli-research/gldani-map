// A box of light that rises from a mark on the map and stands over it: a pane of glass on the page, tied to a point of the scene. What stands in it comes from kinds.js.
import './holo.css';
import { el } from '../util.js';
import { icon, btn } from '../ui/bits.js';
import { FOV } from '../ui/camera.js';
import { HOLO, PLATES } from './kinds.js';
import { stand, fits, lower, tallest, WIDTH, LABEL, GAP } from './aim.js';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, roomy = () => innerWidth > 900 && innerHeight > 520;

export class Holo {
  constructor(app) { this.app = app; for (const p of app.places) if (PLATES[p.id]) p.plate = PLATES[p.id]; this.on = null; this.box = null; this.h = 0; this.see = new ResizeObserver(() => { const h = this.pane?.offsetHeight || 0; if (h && h !== this.h) { this.h = h; this.was = null; app.need = true; } }); }
  /** Opens the box of what is chosen, or closes the one that is open. Gives what is on show */
  set(sel) {
    const { app } = this, k = app.rig.walk, make = sel && roomy() && !(k?.bike || k?.drone || k?.bus) && !app.guide?.on && HOLO[sel.kind], o = make ? make(app, sel) : null; if (!o) return this.shut(), null;
    const key = `${sel.kind}:${o.id}`, again = this.on?.key === key; if (again && this.on.lang === app.s.lang && this.root.isConnected) return this.on; const top = again ? this.body.scrollTop : 0; this.drop(); this.on = { ...o, key, lang: app.s.lang, fresh: !again };
    this.body = el('div', { class: 'holo-body', tabindex: '-1' }, o.body); this.pane = el('section', { class: 'holo-pane', role: 'dialog', 'aria-label': o.title }, el('i', { class: 'holo-lines' }), el('i', { class: 'holo-sweep' }), [1, 2, 3, 4].map((i) => el('i', { class: `holo-corner holo-c${i}` })),
      el('header', { class: `holo-head${o.bare ? ' holo-bare' : ''}` }, o.bare ? null : [el('span', { class: 'holo-sign' }, icon(o.icon, 24)), el('div', { class: 'holo-name' }, el('h2', {}, o.title), o.sub ? el('p', {}, o.sub) : null), o.tool || null], btn(app.t.close, () => app.back(), { icon: 'close', class: 'holo-x', size: 17 })), o.top || null, this.body, o.foot ? el('footer', { class: 'holo-foot' }, o.foot) : null);
    this.beam = el('i', { class: 'holo-beam' }); this.ring = el('i', { class: 'holo-ring' }); this.root = el('div', { class: `holo${again || calm() ? ' holo-set' : ''}` }, this.beam, this.ring, this.pane); if (o.color) this.root.style.setProperty('--holo', o.color); this.wide = o.wide || WIDTH; this.root.style.setProperty('--holo-w', `${this.wide}px`); this.size();
    app.ui.root.append(this.root); this.body.scrollTop = top; this.h = this.pane.offsetHeight; this.see.observe(this.pane); this.was = null; this.away = false; app.need = true; return this.on;
  }
  size() { const m = tallest(this.app.ui.clear(), (this.street = !!this.app.rig.walk)); if (m !== this.max || this.sized !== this.pane) { this.max = m; this.sized = this.pane; this.pane.style.maxHeight = `${m}px`; } }
  /** Takes the box away at once */
  drop() { clearTimeout(this.bye); this.see.disconnect(); this.old?.remove(); this.old = null; this.root?.remove(); this.on = this.box = null; }
  shut() { if (!this.on) return; const r = this.root; this.see.disconnect(); this.on = this.box = null; r.classList.add('holo-bye'); this.old?.remove(); this.old = r; clearTimeout(this.bye); this.bye = setTimeout(() => { r.remove(); if (this.old === r) this.old = null; }, 280); }
  /** Where the camera has to go for the box to have room. to: where the choice alone would take it, if it takes it anywhere */
  view(to) {
    const { app } = this, { rig } = app, [x, y, z] = this.on.at, room = app.ui.clear(), tall = this.max; if (!this.on.fresh) return null; if (!to && fits(app.e.project(x, y, z), tall, room)) return null;
    const v = { ...rig.view, ...to }, mid = (room[1] + room[3]) / 2, foot = Math.min(room[1] + tall + LABEL + GAP + 6, room[3] + 14), up = (z - app.w.gz(x, y)) * Math.cos((v.el * Math.PI) / 180) * (innerHeight / 2 / Math.tan((FOV.map * Math.PI) / 360) / v.dist), q = lower(v, { x, y }, foot - mid + up, FOV.map, innerHeight); return { x: q.x, y: q.y, dist: v.dist, az: v.az, el: v.el };
  }
  /** Follows the point through the picture. Touches the page only when something has moved */
  draw() {
    if (!this.on) return; const { e, ui, rig, labels, guide } = this.app, k = rig.walk; if (guide?.on || k?.bike || k?.drone || k?.bus) return this.shut();
    const p = this.on.at, W = innerWidth, H = innerHeight; if (W !== this.W || H !== this.H) { this.W = W; this.H = H; if (!roomy()) return this.app.ui.card(this.shut()); this.size(); } else if (!!k !== this.street) this.size();
    const s = stand(e.project(p[0], p[1], p[2]), labels.m.all.get(this.on.mark)?.r, this.h, ui.clear(), W, H, this.wide), was = this.was, away = !s; if (away !== this.away) { this.away = away; this.root.classList.toggle('holo-away', away); } if (away) { this.box = this.was = null; return; }
    if (was && Math.abs(was.x - s.x) + Math.abs(was.y - s.y) + Math.abs(was.px - s.px) + Math.abs(was.py - s.py) < 0.15) return; this.was = s; const l = s.px - this.wide / 2, high = s.y - s.py;
    this.pane.style.transform = `translate3d(${l.toFixed(1)}px, ${(s.py - this.h).toFixed(1)}px, 0)`; this.ring.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
    this.beam.style.transform = `matrix(1, 0, ${((s.x - s.px) / 100).toFixed(4)}, ${(Math.max(high, 0) / 100).toFixed(4)}, ${s.x.toFixed(1)}, ${s.y.toFixed(1)})`; const b = (this.box ??= [0, 0, 0, 0]); b[0] = l; b[1] = s.py - this.h; b[2] = l + this.wide; b[3] = s.py;
  }
}
