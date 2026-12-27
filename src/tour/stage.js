// What stands over the picture during the tour: the chapter, the year, the figures, the line that is being read, and the controls.
// It is a layer of its own beside #ui, so that the rest of the interface can be put away and built again without it.
import { el } from '../util.js';
import { icon, btn } from '../ui/bits.js';
import { svg } from '../ui/icons.js';
import { runUp } from '../ui/board.js';
import { srcLine } from '../ui/cards.js';
import { CHAPTERS } from './scenes.js';
import { SOURCES } from './script.js';
import { FIGURES } from './figures.js';

export class Stage {
  constructor(T) { this.T = T; this.root = el('div', { id: 'tour', class: 'tour' }); document.body.append(this.root); this.build(); }
  build() {
    const { T } = this, { t } = T, nm = (c) => (c.md ? T.app.nm(T.md(c)) : t[c.id]); this.nm = nm; this.key = {}; T.live = T.pool = null;
    this.big = el('b', { class: 'tn' }); this.title = el('h2', {}); this.when = el('p', {}); this.chap = el('header', { class: 'tc' }, this.big, el('div', {}, this.title, this.when)); this.year = el('b', { class: 'ty', 'aria-hidden': 'true' }); this.figs = el('div', { class: 'tf' }); this.side = el('div', { class: 'ts' }, this.chap, this.year, this.figs); this.line = el('p', { class: 'tl2', role: 'status', lang: T.app.s.lang });
    const b = (label, i, on, cls = '', size = 20) => btn(label, on, { icon: i, class: `tbn ${cls}`, size }); this.playB = b(t.pause, 'pause', () => T.toggle(), 'main', 22); this.soundB = b(t.sound[+T.loud], T.loud ? 'sound' : 'mute', () => T.sound(!T.loud)); this.srcs = el('div', { class: 'tsrc', hidden: true }); this.srcB = b(t.src, 'info', () => this.sources(this.srcs.hidden));
    this.steps = CHAPTERS.map((c, i) => { const f = el('i', {}), e = el('button', { type: 'button', 'aria-label': c.md ? `${nm(c)} ${t.md}` : nm(c), title: c.md ? `${nm(c)} ${t.md}` : nm(c), onclick: () => T.go(i) }, el('span', {}, c.md ? nm(c) : icon(c.lake != null ? 'drop' : 'star', 13)), el('u', {}, f)); e.fill = f; return e; });
    this.bar = el('nav', { class: 'tbar', 'aria-label': t.name }, b(t.prev, 'skip', () => T.step(-1), 'back', 18), this.playB, b(t.next, 'skip', () => T.step(1), '', 18), el('div', { class: 'tst' }, this.steps), this.srcB, T.dumb ? null : this.soundB); this.top = el('div', { class: 'ttop' }, btn(t.lang, () => T.app.lang(T.app.ka ? 'en' : 'ka'), { class: 'tlang' }), b(t.close, 'close', () => T.close(), '', 18)); this.held = el('p', { class: 'thold', hidden: true }, t.held); this.card = el('section', { class: 'tcard', hidden: true });
    this.root.setAttribute('aria-label', t.name); this.root.replaceChildren(el('div', { class: 'tsh' }), this.side, this.line, this.held, this.srcs, this.bar, this.top, this.card);
  }
  /** The first card, before the tour starts, and the last one */
  cover(kind) {
    const { T, card } = this, { t } = T; this.root.classList.toggle('cover', !!kind); card.hidden = !kind; if (!kind) return; const go = (loud) => T.begin(loud);
    card.replaceChildren(...(kind === 'first' ? [el('h1', {}, t.name), el('p', { class: 'lead' }, t.sub), el('div', { class: 'tgo' }, btn(t.start, () => go(true), { icon: 'play', text: 1, class: 'btn main', size: 18 }), T.dumb ? null : btn(t.mute, () => go(false), { class: 'btn' })), el('p', { class: 'tnote' }, `${t.from}, ${t.min(T.minutes)}.`)] : [el('h1', {}, t.end), el('div', { class: 'tgo' }, btn(t.map, () => T.close(), { class: 'btn main' }), btn(t.again, () => T.go(0), { class: 'btn' }))])); requestAnimationFrame(() => card.querySelector('.main')?.focus({ preventScroll: true }));
  }
  /** Only what has changed is written, since this is asked at every picture */
  put(k, v, f) { if (this.key[k] === v) return; this.key[k] = v; f(v); }
  chapter(i) {
    const { T } = this, { t } = T, c = CHAPTERS[i], f = c.md && T.app.facts.microdistricts[c.md], n = c.md ? this.nm(c) : ''; this.big.textContent = n; this.big.hidden = !n; this.big.classList.toggle('ka', /[ა-ჰ]/.test(n) && n.length === 1); this.title.textContent = c.md ? t.md : t[c.id]; this.when.textContent = f ? `${f.built[0]}–${f.built[1]}` : c.id === 'end' ? '' : c.lake ? t.born : '';
    this.chap.classList.remove('in'); void this.chap.offsetWidth; this.chap.classList.add('in'); this.steps.forEach((e, k) => { e.setAttribute('aria-current', k === i ? 'step' : 'false'); e.fill.style.transform = `scaleX(${k < i ? 1 : 0})`; }); this.steps[i].scrollIntoView?.({ block: 'nearest', inline: 'center' }); if (!this.srcs.hidden) this.sources(true); this.key.figs = this.key.line = undefined; this.figs.replaceChildren(); this.line.textContent = '';
  }
  figures(name) { const { T } = this; this.put('figs', name || 'none', (k) => { T.live = T.pool = null; const L = FIGURES[k](T, T.mdAt); L.forEach((e, i) => e.style.setProperty('--i', i)); this.figs.className = `tf f-${k}`; this.figs.replaceChildren(...L); runUp(this.figs); }); }
  say(text) { this.put('line', text, () => { this.line.textContent = text; this.line.classList.remove('in'); void this.line.offsetWidth; if (text) this.line.classList.add('in'); }); }
  at(k) { const q = Math.round(k * 400) / 400; this.put('k', q, () => { this.steps[this.T.i].fill.style.transform = `scaleX(${q})`; }); }
  playing(on) { this.T.app.labels.key = ''; this.root.classList.toggle('still', !on); this.held.hidden = on || !this.card.hidden; this.playB.innerHTML = svg(on ? 'pause' : 'play', 22); this.playB.title = on ? this.T.t.pause : this.T.t.play; this.playB.setAttribute('aria-label', this.playB.title); }
  loud(on) { this.soundB.innerHTML = svg(on ? 'sound' : 'mute', 20); this.soundB.title = this.T.t.sound[+on]; this.soundB.setAttribute('aria-label', this.soundB.title); }
  sources(on) { this.srcs.hidden = !on; this.srcB.setAttribute('aria-expanded', String(on)); if (on) this.srcs.replaceChildren(srcLine(this.T.app, SOURCES[CHAPTERS[this.T.i].id])); }
  free() { this.root.remove(); }
}
