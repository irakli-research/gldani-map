// Categories in a hologram that open under their names, one at a time. Their rows are made when they are opened for the first time.
import { el } from '../util.js';
import { icon } from '../ui/bits.js';
/** L: [{ id, name, note, n, icon, hot?, rows: () => [nodes] }]; mind: { open: id }, which remembers what stands open while the box is built anew */
export function shelves(L, mind) {
  const all = L.map((c) => {
    const inner = el('ul', { class: 'holo-items' }), fold = el('div', { class: 'holo-fold' }, inner), head = el('button', { type: 'button', class: 'holo-cat', 'aria-expanded': 'false', onclick: () => pick(c.id) }, el('span', { class: 'holo-ic' }, icon(c.icon, 18)), el('b', {}, c.name), el('small', {}, c.note), el('span', { class: 'holo-n' }, String(c.n)), icon('chevron', 15));
    const box = el('div', { class: `holo-shelf${c.hot ? ' holo-hot' : ''}` }, head, fold), set = (on) => { if (on && !inner.firstChild) inner.append(...c.rows()); box.classList.toggle('holo-open', on); head.setAttribute('aria-expanded', String(on)); fold.inert = !on; }; set(mind.open === c.id); return { id: c.id, box, head, set };
  });
  const pick = (id) => { mind.open = mind.open === id ? '' : id; for (const q of all) q.set(q.id === mind.open); const i = all.findIndex((q) => q.id === mind.open); if (i >= 0) all[i].box.closest('.holo-body')?.scrollTo({ top: Math.max(0, i * all[i].head.offsetHeight + all[0].box.offsetTop - 8), behavior: 'smooth' }); };
  return all.map((q) => q.box);
}
/** A small photo of the goods; its place stays empty when the photo does not come */
export const photo = (src) => el('img', { class: 'holo-pic', src, width: '46', height: '46', alt: '', loading: 'lazy', decoding: 'async', draggable: 'false', onerror: (e) => e.target.classList.add('holo-none') });
/** One thing with its price, if there is one. o.pic: the address of its small photo */
export const row = (name, sub, price, o = {}) => el('li', { class: 'holo-item' }, o.pic ? photo(o.pic) : null, el('span', { class: 'holo-what' }, el('b', {}, name), sub ? el('small', {}, sub) : null), o.off ? el('em', { class: 'holo-off' }, `−${o.off}%`) : null, price ? el('span', { class: 'holo-price' }, o.was ? el('s', {}, o.was) : null, el('b', {}, o.lead || '', price, el('small', {}, `₾${o.tail || ''}`))) : null);
/** The field in the head that looks through the goods. set(text) is called at each change; Escape empties the field, then leaves it */
export function finder(label, wipe, set) {
  const input = el('input', { type: 'text', placeholder: label, 'aria-label': label, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search', maxlength: '60', oninput: () => tell(), onkeydown: (e) => { if (e.key !== 'Escape') return; e.stopPropagation(); if (input.value) clean(); else input.blur(); } });
  const x = el('button', { type: 'button', class: 'holo-wipe', 'aria-label': wipe, title: wipe, onclick: () => { clean(); input.focus(); } }, icon('close', 13)), tell = () => { x.hidden = !input.value; set(input.value); }, clean = () => { input.value = ''; tell(); }; x.hidden = true;
  return el('label', { class: 'holo-find' }, icon('search', 16), input, x);
}
