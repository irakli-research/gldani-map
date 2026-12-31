// What the box of an offered flat holds: price, plan, sun, view, ways, building sites and the block, each a part of its own.
// The flat brings price and plan; everything else is worked out by the map (facts() in flat.js), so that a seller can neither polish nor hide it.
import { el } from '../util.js';
import { btn, figures, h, icon, link, note, num, rows, tag } from '../ui/bits.js';
import { nearest, projectLink } from '../ui/cards.js';
import { PRICES } from './list.js';

const HOUR = 36e5, FROM = 5, TO = 22, usd = (v) => `$${num(v)}`, day = (s) => s.split('-').reverse().join('.');
const S = (tag, a, ...x) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(a)) if (v != null) e.setAttribute(k, v); e.append(...x.flat().filter((q) => q != null)); return e; };
/** Hour of the day in Tbilisi */
export const hourOf = (ms) => ((ms + 4 * HOUR) % (24 * HOUR)) / HOUR;
const clock = (ms) => { const m = Math.round(hourOf(ms) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };

/** Prices of a square metre on one line, the dearest as long as the line */
function prices(f, w) {
  const L = [{ id: 'this', v: f.usd / f.m2 }, ...PRICES], top = Math.max(...L.map((q) => q.v)), a = PRICES[0], b = PRICES[1], [y, m] = a.at.split('-');
  return [h(w.priceH, el('em', {}, w.perM)), el('div', { class: 'fl-bars' }, L.map((q) => el('div', { class: q.id === 'this' ? 'fl-own' : null }, el('span', {}, w.price[q.id]), el('b', {}, usd(q.v)), el('i', { style: `width:${((q.v / top) * 100).toFixed(1)}%` })))), note(w.priceNote(w.ym(w.month[m - 1], y), b.n, day(b.at))), el('p', { class: 'src' }, `${w.src}: `, link(a.url, a.by), ', ', link(b.url, b.by))];
}
/** The plan as seen from above. Rooms on the sunny side are tinted as much as the sun of the shortest day reaches them */
function plan(f, w, q) {
  const [W, H] = f.size, k = 22, m = 6, Y = (y, d) => (H - y - d) * k, sun = [q.front.sun[0].h, q.back.sun[0].h].map((v) => Math.min(v / 9, 1) * 0.5), win = (x, y, l) => S('line', { x1: x * k, x2: (x + l) * k, y1: y, y2: y, class: 'fl-win' });
  const R = f.plan.map(([kind, x, y, a, d, m2]) => { const cx = (x + a / 2) * k, cy = Y(y, d) + (d * k) / 2, warm = kind === 'stair' || kind === 'bath' || kind === 'hall' ? 0 : y < 1 ? sun[0] : sun[1], small = a * d < 7; return S('g', { class: `fl-${kind}` }, S('rect', { x: x * k, y: Y(y, d), width: a * k, height: d * k, class: 'fl-room' }), warm > 0.02 ? S('rect', { x: x * k, y: Y(y, d), width: a * k, height: d * k, class: 'fl-warm', style: `opacity:${warm.toFixed(2)}` }) : null, kind === 'balc' ? null : S('text', { x: cx, y: cy - (small ? -3 : 2) }, w.rooms[kind]), m2 && kind !== 'balc' && !small ? S('text', { x: cx, y: cy + 12, class: 'fl-m' }, `${num(m2, 1)}`) : null); });
  const glass = f.plan.flatMap(([kind, x, y, a, d]) => (kind === 'stair' ? [] : y === 0 ? (a > 4 ? [win(x + 0.5, H * k, 1.5), win(x + a - 2.1, H * k, 1.6)] : [win(x + 0.5, H * k, a - 1)]) : y + d >= H - 0.01 ? [win(x + 0.5, 0, a - 1)] : []));
  return S('svg', { viewBox: `${-m} ${-m} ${W * k + 2 * m} ${(H + 1.1) * k + 2 * m}`, class: 'fl-plan', role: 'img', 'aria-label': w.planH }, R, glass);
}
/** Hours of sun on three days: what the front gets above the line, what the back gets below it. A click takes the map to that day */
function sun(f, w, q, act) {
  const at = (ms) => ((hourOf(ms) - FROM) / (TO - FROM)) * 100, spans = (s, c) => s.spans.map(([a, b]) => el('i', { class: c, style: `left:${at(a).toFixed(2)}%;width:${(at(b) - at(a)).toFixed(2)}%`, title: `${clock(a)}–${clock(b)}` })), hours = (v) => (v < 0.05 ? '0' : num(v, 1));
  return [h(w.sunH), el('ul', { class: 'fl-sides' }, el('li', { class: 'fl-a' }, w.front(w.sides[q.front.to])), el('li', { class: 'fl-b' }, w.back(w.sides[q.back.to]))), el('div', { class: 'fl-days' }, q.days.map((d, i) => el('button', { type: 'button', title: w.showDay(w.days[i]), onclick: () => act.day(i) }, el('span', {}, w.days[i]), el('div', { class: 'fl-track' }, [9, 13, 17].map((t) => el('u', { style: `left:${((t - FROM) / (TO - FROM)) * 100}%` })), spans(q.front.sun[i], 'fl-a'), spans(q.back.sun[i], 'fl-b')), el('b', {}, `${hours(q.front.sun[i].h)} `, el('small', {}, `${hours(q.back.sun[i].h)} ${w.h}`))))), el('p', { class: 'fl-axis' }, [9, 13, 17].map((t) => el('span', { style: `left:${((t - FROM) / (TO - FROM)) * 100}%` }, `${t}:00`))), note(w.sunNote)];
}
/** How far one sees, as a fan before the window: every ray as long as its way is free, on a scale that gives near things room */
function view(f, w, q, act) {
  const V = q.front.view, n = V.rays.length, R = 118, far = 1200, len = (r) => 10 + (R - 10) * Math.sqrt(Math.min(r, far) / far), P = V.rays.map((r, i) => { const a = ((i / (n - 1)) * 120 - 60) * (Math.PI / 180); return [130 + Math.sin(a) * len(r), 124 - Math.cos(a) * len(r)]; }), ring = (m) => { const r = len(m), x = Math.sin(Math.PI / 3) * r, y = Math.cos(Math.PI / 3) * r; return S('path', { class: 'fl-ring', d: `M${130 - x} ${124 - y}A${r} ${r} 0 0 1 ${130 + x} ${124 - y}` }); }, mark = (m) => S('text', { x: 130, y: 124 - len(m) - 3, class: 'fl-m' }, m < 1000 ? `${m} ${act.t.m.m}` : `1.2 ${act.t.w.km}`);
  return [h(w.viewH), el('div', { class: 'fl-view' }, S('svg', { viewBox: '0 -12 260 144', class: 'fl-fan', role: 'img', 'aria-label': w.viewH }, S('path', { class: 'fl-free', d: `M130 124L${[...P].reverse().map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L')}Z` }), [100, 300, 1200].map(ring), [100, 300, 1200].map(mark), S('circle', { cx: 130, cy: 124, r: 4, class: 'fl-eye' })), el('p', {}, el('b', {}, V.ahead === Infinity ? w.far : w.ahead(num(V.ahead))), el('span', {}, w.open(num(V.open * 100))))), el('div', { class: 'acts' }, btn(w.look, () => act.look('front'), { icon: 'eyeOpen', text: 1, class: 'btn main' }), btn(w.other, () => act.look('back'), { icon: 'eyeOpen', text: 1 }))];
}
export function body(app, f, w, q, act) {
  const { t } = app, { b } = q, i = b.info || {}, md = app.d.md[b.md - 1];
  return [
    el('div', { class: 'fl-sample' }, el('b', {}, w.sample), el('p', {}, w.sampleWhy)),
    el('div', { class: 'fl-price' }, el('b', {}, usd(f.usd)), el('span', {}, w.each(usd(f.usd / f.m2)))), prices(f, w),
    h(w.planH), plan(f, w, q), rows([[w.stateL, w.state[f.state]], [w.heatL, w.heat[f.heat]]]),
    sun(f, w, q, { ...act, t }), view(f, w, q, { ...act, t }),
    h(w.nearH), el('div', { class: 'list' }, nearest(app, b)), rows([[w.metro, `${num(q.metro / 1000, 1)} ${t.w.km}`, w.air]]), q.routes.length ? [el('p', { class: 'fl-cap' }, w.buses), el('div', { class: 'tags' }, q.routes.map((r) => el('button', { type: 'button', onclick: () => app.select({ kind: 'route', id: r }, true) }, tag(r, app.transit.routes.get(r)?.mini))))] : null, note(w.nearNote),
    h(w.buildH), q.sites.length ? [el('div', { class: 'list' }, q.sites.map(({ p, d }) => { const e = projectLink(app, p.id); e.querySelector('small').textContent += `, ${p.floors ? `${num(p.floors)} ${w.fl}` : w.noFl}`; e.append(el('span', { class: 'ie' }, `${num(d)} ${t.m.m}`)); return e; })), note(w.buildNote)] : note(w.none400),
    h(w.blockH), figures([[i.y0 ? `${i.y0}–${String(i.y1).slice(2)}` : null, w.built], [num(b.floors), w.floors], [i.flats && num(i.flats), w.flats, i.flats_c === 'estimated'], [i.gates && num(i.gates.filter((g) => !g[3]).length), w.stairs]]), rows([[w.green, md && `${num(md.green)}%`]]), el('div', { class: 'acts' }, btn(w.open2, () => app.select({ kind: 'building', id: b.id }), { icon: 'block', text: 1 })),
    h(w.unknownH), note(w.unknown), el('p', { class: 'fl-contact' }, icon('call', 18), w.contact),
  ];
}

