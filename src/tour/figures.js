// The figures that stand beside the story: blocks and flats that rise with the years, people, floors, kinds of places, the size of the lake.
import { el } from '../util.js';
import { icon, num } from '../ui/bits.js';
import { count } from '../ui/board.js';
import { catOf } from '../ui/icons.js';
import { digest } from '../ui/hub.js';

/** Years and flats of the blocks of a microdistrict, or of all, oldest first: how many stand in a year is then only a matter of looking */
export function roll(app, md) { const L = app.w.model.list.filter((b) => b.kind === 1 && b.yr && (md ? b.md === md : b.md)).sort((a, b) => a.yr - b.yr); let f = 0; return { yr: L.map((b) => b.yr), flats: L.map((b) => (f += b.info?.flats || 0)) }; }
export const upTo = (R, y) => { let a = 0, b = R.yr.length; while (a < b) { const m = (a + b) >> 1; if (R.yr[m] <= y) a = m + 1; else b = m; } return a; };

const row = (v, text, small) => el('div', { class: 'tr' }, v, el('span', {}, text, small ? el('small', {}, small) : null)), about = { about: 1 };
/** Numbers that change with the year: tour.js writes into live.b and live.f */
const grow = (T) => { const b = el('b', {}, '0'), f = el('b', {}, '0'); T.live = { b, f, n: -1 }; return [row(b, T.t.blocks), row(f, T.t.flats)]; };
const of = (T, i) => digest(T.app, i);

export const FIGURES = {
  none: () => [], grow,
  plan: (T) => [row(count(2.5, 1), T.t.plan[0]), row(count(8), T.t.plan[1]), row(count(147000), T.t.plan[2])],
  people(T, i) { const q = of(T, i), top = Math.max(...q.floors.map((o) => o[1])); return [row(count(q.f.people, 0, about), T.t.people, T.t.est), row(count(q.blocks.length), T.t.all[1]), el('div', { class: 'tbars', role: 'img', 'aria-label': `${T.t.floors}: ${q.floors.map(([n, v]) => `${n}: ${v}`).join(', ')}` }, q.floors.map(([n, v], k) => el('div', { style: `--h:${(v / top).toFixed(3)};--k:${k}` }, el('b', {}, num(v)), el('i', {}), el('span', {}, num(n))))), el('p', { class: 'tq' }, T.t.floors)]; },
  places(T, i) { const q = of(T, i), C = new Map(); for (const p of q.places) C.set(p.cat, (C.get(p.cat) || 0) + 1); return [row(count(q.places.length), T.t.places), el('ul', { class: 'tk' }, [...C].filter(([c]) => T.app.t.cat[c]).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([c, n], k) => { const o = catOf(c); return el('li', { style: `--c:${o.color};--k:${k}` }, icon(o.i, 15), el('span', {}, T.app.t.cat[c]), el('b', {}, num(n))); }))]; },
  all(T) { const M = T.app.d.md.map((_, i) => of(T, i)), sum = (f) => M.reduce((a, q) => a + f(q), 0); return [row(count(Math.round(sum((q) => q.f.people || 0) / 1000) * 1000, 0, about), T.t.all[0], T.t.est), row(count(sum((q) => q.blocks.length)), T.t.all[1]), row(count(sum((q) => q.places.length)), T.t.all[2])]; },
  small: (T) => [row(count(T.app.d.lakes[1].ha, 1, { unit: T.t.ha }), T.t.small), row(count(2491), T.t.plants)],
  water: (T) => { const b = el('b', {}, ''), u = el('span', {}, T.t.big, el('small', {}, T.t.sat)); T.pool = { b, y: 0 }; return [el('div', { class: 'tr' }, el('b', { class: 'tw' }, b, el('small', {}, T.t.ha)), u)]; },
  end(T) { const F = (id) => T.app.facts.facts.find((f) => f.id === id)?.value; return [row(count(F('population_2024')), T.t.district, T.t.census), row(count(F('population_growth'), 1, { unit: '%' }), T.t.grew)]; },
};
