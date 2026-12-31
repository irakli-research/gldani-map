// A stylist with a portrait and a price list: a trial of how one person's services could stand on the map. The stylist, the portrait and the prices are invented; the box says so.
// The portrait is rendered from free shapes by pipeline/portrait.py and painted over by pipeline/paint.py, in two layers that move apart under the pointer.
import { el } from '../util.js';
import { shelves, row } from './shelf.js';
export const STYLIST = 'n12434438008';
/** What stands on the mark of the salon, which has no name of its own on record */
export const SIGN = { ka: 'სტილისტი', en: 'Stylist' };
/** [id, icon, ka, en, [[ka, en, minutes, price, from?]]] */
export const LIST = [
  ['cut', 'scissors', 'შეჭრა', 'Haircuts', [['ქალის შეჭრა, დაბანით', 'Women\u2019s cut with wash', 60, 40], ['მამაკაცის შეჭრა', 'Men\u2019s cut', 30, 25], ['ბავშვის შეჭრა', 'Children\u2019s cut', 30, 20], ['ჩოლკის სწორება', 'Fringe trim', 15, 10]]],
  ['colour', 'drop', 'შეღებვა', 'Colour', [['ფესვების შეღებვა', 'Root touch-up', 90, 60], ['ერთ ტონში შეღებვა', 'Single colour', 120, 90, 1], ['ტონირება', 'Toning', 60, 60], ['მელირება', 'Highlights', 150, 120, 1], ['ბალაიაჟი', 'Balayage', 210, 160, 1]]],
  ['style', 'bloom', 'ვარცხნილობა', 'Styling', [['დავარცხნა ფენით', 'Blow-dry', 45, 30], ['ტალღები', 'Waves', 50, 40], ['საღამოს ვარცხნილობა', 'Evening updo', 75, 80], ['საქორწილო ვარცხნილობა, სინჯით', 'Wedding hair with a trial', 180, 200]]],
  ['care', 'leaf', 'მოვლა', 'Care', [['აღმდგენი ნიღაბი', 'Repair mask', 30, 35], ['კერატინით გასწორება', 'Keratin smoothing', 150, 130, 1]]],
];
const WORDS = {
  ka: { name: 'ანა', sub: 'თმის სტილისტი', alt: 'სტილისტის ნახატი პორტრეტი', tags: ['მოკლე ვარცხნილობა', 'სპილენძისფერი ტონები'], goods: 'სერვისები და ფასები', n: (n) => `${n} სერვისი`, from: (v) => `${v} ₾-დან`, lead: '', tail: '-დან', h: 'სთ', m: 'წთ', foot: 'საჩვენებელი ნიმუში: სტილისტი, პორტრეტი და ფასები გამოგონილია.' },
  en: { name: 'Ana', sub: 'Hair stylist', alt: 'Painted portrait of the stylist', tags: ['Short hair', 'Copper tones'], goods: 'Services and prices', n: (n) => `${n} services`, from: (v) => `from ₾${v}`, lead: 'from ', h: 'h', m: 'min', foot: 'A sample: the stylist, the portrait and the prices are invented.' },
};
/** 90 minutes as "1 h 30 min" */
export const lasts = (m, w) => [Math.floor(m / 60) && `${Math.floor(m / 60)} ${w.h}`, m % 60 && `${m % 60} ${w.m}`].filter(Boolean).join(' ');
const mind = { open: '' };

export function stylist(app) {
  const w = WORDS[app.s.lang], layer = (f, c, alt) => el('img', { src: `./photos/${f}.webp`, class: c, alt, width: '640', height: '768', draggable: 'false' }), art = el('div', { class: 'holo-art' }, layer('stylist-wash', 'holo-wash', ''), layer('stylist', 'holo-face', w.alt), el('div', { class: 'holo-who' }, el('h2', {}, w.name), el('p', {}, w.sub)));
  art.addEventListener('pointermove', (e) => { const r = art.getBoundingClientRect(); art.style.setProperty('--holo-px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3)); art.style.setProperty('--holo-py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3)); }); art.addEventListener('pointerleave', () => { art.style.removeProperty('--holo-px'); art.style.removeProperty('--holo-py'); });
  return { icon: 'scissors', title: w.name, bare: true, color: 'var(--holo-warm)', foot: el('p', {}, w.foot), top: art, body: [el('div', { class: 'holo-acts' }, w.tags.map((t) => el('span', { class: 'holo-tag' }, t))), el('h3', { class: 'holo-h' }, w.goods, el('span', {}, w.n(LIST.reduce((n, c) => n + c[4].length, 0)))),
    el('div', { class: 'holo-shelves' }, shelves(LIST.map(([id, ic, ka, en, items]) => ({ id, name: app.ka ? ka : en, note: w.from(Math.min(...items.map((q) => q[3]))), n: items.length, icon: ic, rows: () => items.map(([k, e, min, price, from]) => row(app.ka ? k : e, lasts(min, w), String(price), { lead: from && w.lead, tail: from && w.tail })) })), mind))] };
}
