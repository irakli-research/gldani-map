// The supermarket Fresco on Khizanishvili street: what it is, what it offers, and its products with prices by category (a trial of price lists on the map).
import { el } from '../util.js';
import { icon, link } from '../ui/bits.js';
import { shelves, row } from './shelf.js';
import { dayOf, sizeText, sorted, money } from './prices.js';
export const FRESCO = 'w587716963';
export const SIGNS = { offers: 'offer', fruit: 'leaf', meat: 'meat', fish: 'fish', dairy: 'milk', bread: 'bread', dry: 'jar', drinks: 'drop', wine: 'glass', spirits: 'bottle', clean: 'spray', feast: 'tree' };
const WORDS = {
  ka: { sub: 'სუპერმარკეტი', open: 'მუშაობს 24 საათი', facts: [['pin', 'ომარ ხიზანიშვილის ქ. 57'], ['clock', 'გაიხსნა 2015 წლის დეკემბერში'], ['car', 'პარკინგი შესასვლელთან']], list: ['მიტანა Glovo-თი', 'ეტლით შესასვლელი'], goods: 'პროდუქტები', offers: 'აქციები', n: (n) => `${n} პროდუქტი`, from: (v) => `${v} ₾-დან`, till: (d) => `${d}-მდე`, at: (c) => `ფასი: ${c}`, wait: 'ფასები იტვირთება', fail: 'ფასები ვერ ჩაიტვირთა', src: ['საცდელი ვერსია. ფასები ', '-ის მდგომარეობით: '], near: '≈ ფრესკოს ეს ფასი არ გამოუქვეყნებია, ნაჩვენებია სხვა ქსელის ფასი.', hours: 'მისამართი და საათები: ' },
  en: { sub: 'Supermarket', open: 'Open 24 hours', facts: [['pin', '57 Omar Khizanishvili St'], ['clock', 'Opened in December 2015'], ['car', 'Parking at the entrance']], list: ['Delivery by Glovo', 'Wheelchair access'], goods: 'Products', offers: 'Offers', n: (n) => `${n} products`, from: (v) => `from ₾${v}`, till: (d) => `until ${d}`, at: (c) => `price at ${c}`, wait: 'Loading prices', fail: 'The prices could not be loaded', src: ['Trial version. Prices as of ', ': '], near: '≈ Fresco has not published this price; it is the one of another chain.', hours: 'Address and hours: ' },
};
const mind = { open: '' }; let list = null; /* the category that stands open, and the price list, once it is here */
const load = () => (list ??= fetch('./data/fresco.json').then((r) => { if (!r.ok) throw new Error(`fresco: ${r.status}`); return r.json(); }).catch((x) => { list = null; throw x; }));
const dm = (d) => `${d.slice(8)}.${d.slice(5, 7)}`;

const line = (app, w, chains, q) => row(app.nm(q), [sizeText(q.size, app.ka), q.last ? w.till(dm(q.last)) : '', q.chain ? w.at(chains[q.chain][app.ka ? 0 : 1]) : ''].filter(Boolean).join(' · '), money(q.price), { off: q.off, was: q.was && money(q.was), lead: q.chain && '≈ ' });
export function fresco(app, p) {
  const w = WORDS[app.s.lang], shelvesEl = el('div', { class: 'holo-shelves' }, el('p', { class: 'holo-wait' }, w.wait)), src = el('p', {}), count = el('span', {});
  load().then((d) => {
    const { offers, cats } = sorted(d, dayOf(app.s.time)); count.textContent = w.n(cats.reduce((n, c) => n + c.items.length, 0)); shelvesEl.replaceChildren(...shelves([offers, ...cats].filter(Boolean).map((c) => ({ id: c.id, name: c.id === 'offers' ? w.offers : app.nm(c), note: w.from(money(c.from)), n: c.items.length, icon: SIGNS[c.id] || 'basket', hot: c.id === 'offers', rows: () => c.items.map((q) => line(app, w, d.chains, q)) })), mind));
    src.replaceChildren(w.src[0], d.day.split('-').reverse().join('.'), w.src[1], ...d.sources.flatMap(([n, u], i) => [i ? ', ' : '', link(u, n)]), '. ', w.near, ' ', w.hours, link('https://www.08.ge/organizations/view/12264601', '08.ge'), '.'); app.need = true;
  }).catch((x) => { console.warn(x); shelvesEl.replaceChildren(el('p', { class: 'holo-wait' }, w.fail)); });
  return { icon: 'basket', title: app.nm(p), sub: w.sub, foot: src, body: [
    el('div', { class: 'holo-now' }, el('i', {}), w.open), el('ul', { class: 'holo-facts' }, w.facts.map(([i, t]) => el('li', {}, icon(i, 16), t))),
    el('div', { class: 'holo-acts' }, p.phone ? el('a', { class: 'holo-act', href: `tel:${p.phone.replace(/[^+\d]/g, '')}` }, icon('call', 16), p.phone) : null, p.fb ? el('a', { class: 'holo-act', href: p.fb, target: '_blank', rel: 'noopener' }, icon('link', 16), 'Facebook') : null, w.list.map((t) => el('span', { class: 'holo-tag' }, t))),
    el('h3', { class: 'holo-h' }, w.goods, count), shelvesEl] };
}
