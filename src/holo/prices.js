// What a price list says on a given day. A row of the list: [ka, en, size, price, regular?, last day of the offer?, other chain?, photo]
const UNITS = { kg: 'კგ', g: 'გ', l: 'ლ', ml: 'მლ', pc: 'ცალი', cm: 'სმ' };
/** The day in Tbilisi, as 2026-12-31 */
export const dayOf = (ms) => new Date(ms + 144e5).toISOString().slice(0, 10);
/** "750 ml" in the language of the map */
export const sizeText = (s, ka) => (!s ? '' : ka ? s.replace(/[a-z]+$/, (u) => UNITS[u] || u) : s);
/** An offer holds up to its last day; from then on the regular price stands again */
export function item([ka, en, size, price, regular, last, chain, pic], day) { const on = !!regular && (!last || day <= last); return { ka, en, size, price: on || !regular ? price : regular, was: on ? regular : 0, off: on ? Math.round((1 - price / regular) * 100) : 0, last: on ? last || '' : '', chain: chain || '', pic: pic || '' }; }
/** The categories as they are on that day, each with its lowest price; before them all offers together, in the same order */
export function sorted(data, day) {
  const cats = data.cats.map((c) => ({ id: c.id, ka: c.ka, en: c.en, also: c.also, items: c.items.map((r) => item(r, day)) })), offers = cats.flatMap((c) => c.items.filter((q) => q.was)), all = (c) => ({ ...c, from: Math.min(...c.items.map((q) => q.price)) });
  return { offers: offers.length ? all({ id: 'offers', items: offers }) : null, cats: cats.filter((c) => c.items.length).map(all) };
}
export const money = (v) => v.toFixed(2);
