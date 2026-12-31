// Search in a price list: Georgian or Latin letters, any word order, the kind of goods too ("ვისკი", "fish"), and other endings of a Georgian word.
import { fold } from '../ui/search.js';
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), pad = (...s) => ` ${s.join(' ')} `;
/** What people also call these goods */
const TWINS = [['სულგუნ', 'ყველი cheese'], ['ლავაშ', 'პური bread'], ['ბრენდ', 'კონიაკი cognac'], ['თოვლის ბაბუ', 'სანტა'], ['ბაგრატიონ', 'შამპანური'], ['დუგლაძ', 'შამპანური'], ['პროსეკ', 'შამპანური']], both = (s) => (s || '').split(' ').flatMap((t) => [t, fold(t)]);
/** Everything that is for sale, ready to be looked through. cats: as sorted() gives them */
export const shelfIndex = (cats) => cats.flatMap((c) => c.items.map((q) => ({ q, name: pad(fold(q.ka), '|', fold(q.en), '|', plain(q.en), '|', ...TWINS.flatMap(([k, t]) => (q.ka.includes(k) ? both(t) : []))), kind: pad(fold(c.ka), '|', fold(c.en), '|', plain(c.en), '|', ...both(c.also)) })));
/** How well a word fits: a whole word of the name, the start of one, inside one, or only the name of the category */
const hit = (o, t) => (o.name.includes(` ${t} `) ? 4 : o.name.includes(` ${t}`) ? 3 : t.length > 2 && o.name.includes(t) ? 2 : t.length > 2 && o.kind.includes(` ${t}`) ? 1 : 0);
const pass = (all, words) => all.map((o) => ({ q: o.q, s: Math.min(...words.map((w) => Math.max(...w.map((t) => hit(o, t))))) })).filter((o) => o.s).sort((a, b) => b.s - a.s);
/** The goods that fit what is typed best. "ვაშლები" finds ვაშლი: a word that nothing fits loses its ending, down to four letters */
export function seek(all, text) {
  const words = plain(text).split(' ').filter(Boolean).map((w) => [...new Set([w, fold(w)])].filter(Boolean)); if (!words.length) return [];
  for (let cut = 0; cut < 4; cut++) { const r = pass(all, words.map((w) => w.map((t) => (cut && t.length > 4 ? t.slice(0, Math.max(4, t.length - cut)) : t)))); if (r.length) return r.filter((o) => o.s === r[0].s).map((o) => o.q); } return [];
}
