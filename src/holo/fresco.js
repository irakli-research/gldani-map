// The supermarket Fresco on Khizanishvili street: what it is, what it offers, and its products with prices by category (a trial of price lists on the map).
import { el } from '../util.js';
import { icon, link } from '../ui/bits.js';
import { shelves, row, photo, finder } from './shelf.js';
import { shelfIndex, seek } from './find.js';
import { dayOf, sizeText, sorted, money } from './prices.js';
export const FRESCO = 'w587716963';
export const SIGNS = { offers: 'offer', fruit: 'leaf', meat: 'meat', fish: 'fish', dairy: 'milk', bread: 'bread', dry: 'jar', drinks: 'drop', wine: 'glass', spirits: 'bottle', clean: 'spray', feast: 'tree' };
const WORDS = {
  ka: { sub: 'სუპერმარკეტი', open: 'მუშაობს 24 საათი', facts: [['pin', 'ომარ ხიზანიშვილის ქ. 57'], ['clock', 'გაიხსნა 2015 წლის დეკემბერში'], ['car', 'პარკინგი შესასვლელთან']], list: ['მიტანა Glovo-თი', 'ეტლით შესასვლელი'], goods: 'პროდუქტები', offers: 'აქციები', n: (n) => `${n} პროდუქტი`, from: (v) => `${v} ₾-დან`, till: (d) => `${d}-მდე`, at: (c) => `ფასი: ${c}`, wait: 'ფასები იტვირთება', fail: 'ფასები ვერ ჩაიტვირთა', src: ['საცდელი ვერსია. ფასები ', '-ის მდგომარეობით: '], near: '≈ ფრესკოს ეს ფასი არ გამოუქვეყნებია, ნაჩვენებია სხვა ქსელის ფასი.', hours: 'მისამართი და საათები: ', find: 'პროდუქტის ძებნა', wipe: 'გასუფთავება', found: 'ნაპოვნია', none: 'ასეთი პროდუქტი სიაში არ არის', pics: 'ფოტოები საილუსტრაციოა: ', by: 'ავტორები', credits: 'ფოტოების ავტორები', back: 'უკან' },
  en: { sub: 'Supermarket', open: 'Open 24 hours', facts: [['pin', '57 Omar Khizanishvili St'], ['clock', 'Opened in December 2015'], ['car', 'Parking at the entrance']], list: ['Delivery by Glovo', 'Wheelchair access'], goods: 'Products', offers: 'Offers', n: (n) => `${n} products`, from: (v) => `from ₾${v}`, till: (d) => `until ${d}`, at: (c) => `price at ${c}`, wait: 'Loading prices', fail: 'The prices could not be loaded', src: ['Trial version. Prices as of ', ': '], near: '≈ Fresco has not published this price; it is the one of another chain.', hours: 'Address and hours: ', find: 'Find a product', wipe: 'Clear', found: 'Found', none: 'No such product in the list', pics: 'Photos are illustrative: ', by: 'authors', credits: 'Authors of the photos', back: 'Back' },
};
const mind = { open: '' }; let list = null; /* the category that stands open, and the price list, once it is here */
const load = () => (list ??= fetch('./data/fresco.json').then((r) => { if (!r.ok) throw new Error(`fresco: ${r.status}`); return r.json(); }).catch((x) => { list = null; throw x; }));
const dm = (d) => `${d.slice(8)}.${d.slice(5, 7)}`, pic = (id) => `./photos/shop/${id}.webp`;

const line = (app, w, chains, q) => row(app.nm(q), [sizeText(q.size, app.ka), q.last ? w.till(dm(q.last)) : '', q.chain ? w.at(chains[q.chain][app.ka ? 0 : 1]) : ''].filter(Boolean).join(' · '), money(q.price), { off: q.off, was: q.was && money(q.was), lead: q.chain && '≈ ', pic: q.pic && pic(q.pic) });
/** Who made each photo and under which licence it may be shown */
const author = ([id, [title, by, licence, url]]) => el('li', { class: 'holo-item' }, photo(pic(id)), el('span', { class: 'holo-what' }, el('b', {}, link(url, title)), el('small', {}, `${by} · ${licence}`)));
export function fresco(app, p) {
  const w = WORDS[app.s.lang], shelvesEl = el('div', { class: 'holo-shelves' }, el('p', { class: 'holo-wait' }, w.wait)), src = el('p', {}), count = el('span', {}), found = el('span', {}), title = el('span', {}), hits = el('ul', { class: 'holo-items' }), other = el('div', { class: 'holo-hits', hidden: true }, el('h3', { class: 'holo-h' }, title, found), hits); let all = null, data = null, was = 0, text = '', credits = false; /* what is typed, and whether the authors are on show */
  /* the list of what was found, or of the authors, stands in place of the shelves; the box keeps its height, so that the field does not move under the hand */
  const show = () => {
    const body = other.closest('.holo-body'), on = !!data && (!!text.trim() || credits); if (body && on && other.hidden) { was = body.scrollTop; body.style.flexBasis = `${body.offsetHeight}px`; } if (body && !on) body.style.flexBasis = '';
    if (on) { const r = credits ? null : seek(all, text); title.textContent = r ? w.found : w.credits; found.replaceChildren(r ? String(r.length) : el('button', { type: 'button', class: 'holo-back', onclick: () => { credits = false; show(); } }, w.back)); hits.replaceChildren(...(r ? (r.length ? r.map((q) => line(app, w, data.chains, q)) : [el('li', { class: 'holo-wait' }, w.none)]) : Object.entries(data.photos).map(author))); }
    const back = !on && !other.hidden; other.hidden = !on; main.hidden = on; if (body && (on || back)) body.scrollTop = on ? 0 : was; app.need = true;
  };
  const field = finder(w.find, w.wipe, (t) => { text = t; credits = false; show(); });
  load().then((d) => {
    const { offers, cats } = sorted(d, dayOf(app.s.time)); data = d; all = shelfIndex(cats); count.textContent = w.n(cats.reduce((n, c) => n + c.items.length, 0)); shelvesEl.replaceChildren(...shelves([offers, ...cats].filter(Boolean).map((c) => ({ id: c.id, name: c.id === 'offers' ? w.offers : app.nm(c), note: w.from(money(c.from)), n: c.items.length, icon: SIGNS[c.id] || 'basket', hot: c.id === 'offers', rows: () => c.items.map((q) => line(app, w, d.chains, q)) })), mind));
    src.replaceChildren(w.src[0], d.day.split('-').reverse().join('.'), w.src[1], ...d.sources.flatMap(([n, u], i) => [i ? ', ' : '', link(u, n)]), '. ', w.near, ' ', w.hours, link('https://www.08.ge/organizations/view/12264601', '08.ge'), '. ', w.pics, el('button', { type: 'button', class: 'holo-back', onclick: () => { field.querySelector('input').value = ''; text = ''; credits = !credits; show(); } }, w.by), '.'); if (text) show(); app.need = true;
  }).catch((x) => { console.warn(x); shelvesEl.replaceChildren(el('p', { class: 'holo-wait' }, w.fail)); });
  const main = el('div', {}, el('div', { class: 'holo-now' }, el('i', {}), w.open), el('ul', { class: 'holo-facts' }, w.facts.map(([i, t]) => el('li', {}, icon(i, 16), t))),
    el('div', { class: 'holo-acts' }, p.phone ? el('a', { class: 'holo-act', href: `tel:${p.phone.replace(/[^+\d]/g, '')}` }, icon('call', 16), p.phone) : null, p.fb ? el('a', { class: 'holo-act', href: p.fb, target: '_blank', rel: 'noopener' }, icon('link', 16), 'Facebook') : null, w.list.map((t) => el('span', { class: 'holo-tag' }, t))),
    el('h3', { class: 'holo-h' }, w.goods, count), shelvesEl);
  return { icon: 'basket', title: app.nm(p), sub: w.sub, tool: field, foot: src, body: [main, other] };
}
