// The dashboard of a microdistrict: everything the map knows about it. Its parts and motion are in board.js.
import { el, clamp } from '../util.js';
import { icon, num, btn, tag, item, note } from './bits.js';
import { card, cap, count, duo, bars, line, columns } from './board.js';
import { catOf } from './icons.js';
import { openAt } from './hours.js';
import { within } from './labels.js';
import { timeline, projectRow, projectLink, placeItem, photoFigure, srcLine } from './cards.js';

/** The order in which the ten districts are leafed through */
export const ORDER = ['ა', 'I', 'II', 'III', 'IIIა', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** A stop belongs to a district when it stands in it or in a street at its border, within so many metres */
const EDGE = 25;
const gap = (r, x, y) => { let d = 1e9; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], ux = b[0] - a[0], uy = b[1] - a[1], k = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1)); d = Math.min(d, Math.hypot(x - a[0] - ux * k, y - a[1] - uy * k)); } return d; };
const tally = (list, key) => { const m = new Map(); for (const q of list) { const k = key(q); if (k != null) m.set(k, (m.get(k) || 0) + 1); } return m; }, mean = (L) => (L.length ? L.reduce((a, b) => a + b, 0) / L.length : null);

/** Facts of a district put together from everything that is loaded. Counted once */
export function digest(app, i) {
  const S = (app.md1 ??= []); if (S[i]) return S[i]; const { d, w } = app, m = d.md[i], f = app.facts.microdistricts[m.ka] || {}, blocks = w.model.list.filter((b) => b.md === i + 1 && b.kind === 1), stops = d.stops.map((s, k) => k).filter((k) => within(m.ring, d.stops[k][3], d.stops[k][4]) || gap(m.ring, d.stops[k][3], d.stops[k][4]) < EDGE), places = app.places.filter((p) => p.md === m.ka), D = app.paint.dist, far = (k) => mean(blocks.map((b) => D[k][b.id]).filter((v) => v != null && v < 5000));
  return (S[i] = { m, f, blocks, places, stops, routes: [...new Set(stops.flatMap((k) => d.stops[k][5]))].sort((a, b) => a - b), floors: [...tally(blocks, (b) => b.floors)].sort((a, b) => a[0] - b[0]), years: tally(blocks, (b) => (b.yr ? Math.floor(b.yr) : null)), series: [...tally(blocks, (b) => b.info?.series)].sort((a, b) => b[1] - a[1]), tall: blocks.slice().sort((a, b) => b.floors - a.floors || b.h - a.h)[0], toStop: far('stop'), toShop: far('shopd'), toPlay: far('parkd'), crowd: f.people ? f.people / m.ha : null, shade: m.trees / m.ha,
    projects: app.projects.filter((p) => p.x != null && within(m.ring, p.x, p.y)), plots: app.areas.filter((a) => within(m.ring, a.x, a.y)), city: app.facts.projects.filter((p) => p.ka.includes(`${m.ka} მიკრორაიონში`)), past: app.facts.timeline.filter((q) => q.md?.includes(m.ka)), photos: app.photos.filter((p) => p.x != null && within(m.ring, p.x, p.y)) });
}

/** Where this district stands among the ten: a line with a tick for each. A tick leads to its district */
function among(app, i, label, get, text, bare) {
  const V = app.d.md.map((_, k) => get(digest(app, k))), ok = V.filter((v) => v != null), lo = Math.min(...ok), hi = Math.max(...ok), at = (v) => ((v - lo) / (hi - lo || 1)) * 100, place = ok.filter((v) => v > V[i]).length + 1; if (V[i] == null) return null;
  return line({ label, value: bare ? null : text(V[i]), place: app.t.hub.nth(place), tip: app.t.hub.rank(place) }, V.map((v, k) => (v == null ? null : { at: at(v), on: k === i, tip: `${app.t.md(app.d.md[k].ka)}: ${text(v)}`, go: () => k !== i && app.select({ kind: 'md', id: k + 1 }, true) })));
}
/** Kinds of places shown before one asks for all, and the button that shows the rest */
const MANY = 10, all = (H, n) => el('button', { type: 'button', class: 'allk', 'aria-expanded': 'false', onclick: (e) => { const b = e.currentTarget, on = b.previousElementSibling.classList.toggle('some'); b.textContent = on ? H.all(n) : H.less; b.setAttribute('aria-expanded', String(!on)); } }, H.all(n));
/** Both columns. app.select() leads from any part of it to the thing itself */
export function district(app, { id }) {
  const { t, d, s } = app, i = id - 1, q = digest(app, i), { m, f } = q, H = t.hub, other = app.ka ? H.otherEn : H.otherKa, step = (n) => { const k = ORDER.indexOf(m.ka) + n, ka = ORDER[(k + ORDER.length) % ORDER.length]; app.select({ kind: 'md', id: d.md.findIndex((o) => o.ka === ka) + 1 }, true); }, M = t.m.m, dist = (v) => `${num(Math.round(v / 10) * 10)} ${M}`, low = (w) => w[0].toLowerCase() + w.slice(1);
  const live = app.fleetMode === 'live' ? app.w.fleet.drawn.filter((v) => within(m.ring, v.x, v.y)).length : null, known = q.places.map((p) => p.hours && openAt(p.hours, s.time)).filter(Boolean), open = known.filter((o) => o.open).length;
  const cats = [...tally(q.places, (p) => p.cat)].sort((a, b) => b[1] - a[1]), pick = (c) => { s.cats.has(c) ? s.cats.delete(c) : s.cats.add(c); app.need = true; for (const b of app.ui.root.querySelectorAll('.hc button')) b.setAttribute('aria-pressed', String(s.cats.has(b.dataset.c))); };
  const y0 = 1968, y1 = new Date().getUTCFullYear(), years = Array.from({ length: y1 - y0 + 1 }, (_, k) => [null, q.years.get(y0 + k) || 0, `${y0 + k}: ${num(q.years.get(y0 + k) || 0)}`]), schools = q.places.filter((p) => (p.cat === 'school' || p.cat === 'kindergarten' || p.cat === 'clinic' || p.cat === 'hospital') && app.nm(p));
  const left = [
    card('hero', el('div', { class: 'hh' }, btn(H.prev, () => step(-1), { icon: 'back', class: 'rb', size: 16 }), btn(H.next, () => step(1), { icon: 'back', class: 'rb next', size: 16 }), el('span', {}), btn(t.close, () => { s.cats.clear(); app.select(null); }, { icon: 'close', class: 'rb shut', size: 17 })), el('div', { class: 'hn' }, el('b', { class: /[ა-ჰ]/.test(app.nm(m)) ? 'ka' : '' }, app.nm(m)), el('div', {}, el('h2', {}, t.hub.title), el('p', {}, other))), el('p', { class: 'hb' }, [f.built ? `${t.m.built} ${f.built[0]}–${f.built[1]}` : null, `${num(m.ha, 1)} ${t.m.ha}`].filter(Boolean).join('  ·  '))),
    card('people', cap(t.m.people, H.estimate), f.people ? count(f.people, 0, { about: 1 }) : null, duo(f.flats && [count(f.flats, 0, { about: 1 }), t.m.flats], q.crowd && [count(q.crowd, 0, { about: 1 }), H.perHa]), among(app, i, H.crowdOf, (o) => o.crowd, (v) => `≈${num(v)}`, true)),
    card('homes', cap(t.m.blocks), count(q.blocks.length), el('p', { class: 'sub' }, [f.soviet_blocks ? `${num(f.soviet_blocks)} ${H.soviet}` : null, `${low(t.m.avg)} ${num(m.floors, 1)}`].filter(Boolean).join(', ')), bars(q.floors.map(([n, v]) => [num(n), v, `${num(n)} ${t.m.fl}: ${num(v)}`])), el('p', { class: 'axis' }, H.byFloors), q.tall ? item({ lead: q.tall.num ? el('span', { class: 'np' }, app.no(q.tall.num)) : el('span', { class: 'bd st' }, icon('block', 18)), title: H.tallest, sub: `${num(q.tall.floors)} ${t.m.fl}, ${num(q.tall.h)} ${M}`, end: icon('chevron', 16), go: () => app.select({ kind: 'building', id: q.tall.id }, true) }) : null),
    card('built', cap(H.byYears), bars(years, { fine: 1 }), el('p', { class: 'axis ends' }, el('span', {}, y0), el('span', {}, y1)), f.built_ka ? note(`${app.ka ? f.built_ka : f.built_en}. ${H.yearsNote}.`) : null, q.series.length ? el('ul', { class: 'shares' }, q.series.slice(0, 4).map(([k, n], j) => el('li', { style: `--w:${((n / q.blocks.length) * 100).toFixed(1)}%;--k:${j}` }, el('span', {}, app.nm({ ka: app.w.blocks.series[k].ka, en: app.w.blocks.series[k].name })), el('em', {}, num(n))))) : null),
    card('near', cap(H.near), el('dl', { class: 'rows' }, [[H.toShop, q.toShop && dist(q.toShop)], [H.toPlay, q.toPlay && dist(q.toPlay)], [t.m.k1, num(m.cover / 100, 2)], [t.m.k2, num(m.far, 2)]].filter((r) => r[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))))),
    q.past.length ? card('past', cap(t.d.history), timeline(app, q.past)) : null,
  ];
  const right = [
    card('places', cap(t.d.placesN, num(q.places.length)), el('div', { class: `hc${cats.length > MANY + 2 ? ' some' : ''}` }, cats.map(([c, n]) => { const o = catOf(c), e = el('button', { type: 'button', 'data-c': c, title: t.cat[c], 'aria-label': `${t.cat[c]}: ${n}`, 'aria-pressed': String(s.cats.has(c)), onclick: () => pick(c) }, icon(o.i, 16), el('span', {}, t.cat[c]), el('b', {}, num(n))); e.style.setProperty('--c', o.color); return e; })), cats.length > MANY + 2 ? all(H, cats.length - MANY) : null, known.length ? el('p', { class: 'sub live on' }, el('i', {}), H.open(num(open), num(known.length))) : null, schools.length ? el('div', { class: 'list' }, schools.slice(0, 4).map((p) => placeItem(app, p))) : null),
    card('ways', cap(t.modes.transport, live != null ? H.now(live) : null), duo([count(q.stops.length), t.m.stops], q.toStop != null && [count(Math.round(q.toStop / 10) * 10, 0, { unit: M }), H.toStop]), el('div', { class: 'tags' }, q.routes.map((r) => el('button', { type: 'button', onclick: () => app.select({ kind: 'route', id: r }, true) }, tag(r, app.transit.routes.get(r)?.mini))))),
    card('green', cap(t.d.nature), el('div', { class: 'gauge' }, el('div', { class: 'ring', style: `--p:${m.green}` }, el('b', {}, `${num(m.green)}%`)), el('div', {}, el('p', {}, t.m.green), el('p', { class: 'sub' }, `${num(m.trees)} ${low(t.m.trees)}`), el('p', { class: 'sub' }, `${num(m.zmin)}–${num(m.zmax)} ${M} ${low(t.m.elev)}`))), among(app, i, H.trees, (o) => o.shade, (v) => num(v)), f.summer_heat != null ? among(app, i, t.m.heat, (o) => o.f.summer_heat, (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${num(Math.abs(v), 1)}°`) : null),
    q.projects.length || q.city.length || q.plots.length ? card('plans', cap(H.plans), el('div', { class: 'list' }, q.projects.map((p) => projectLink(app, p.id)), q.city.map((p) => projectRow(app, p))), q.plots.length ? el('p', { class: 'sub' }, `${t.g.plot}: ${num(q.plots.length)}`) : null) : null,
    q.photos.length ? card('shots', cap(t.d.photos), el('div', { class: 'strip' }, q.photos.map((p) => photoFigure(app, p)))) : null,
    card('from', f.people ? el('details', { class: 'more' }, el('summary', {}, t.b.known), note(app.ka ? app.facts.people_method.ka : app.facts.people_method.en)) : null, srcLine(app, ['osm', 'landsat_mss', 'landsat_l2', 'sentinel2', f.people && 'geostat_2024d'])),
  ];
  return columns(left, right);
}
