// What was repaired and built, address by address, and who is next: a test of two tools for a district administration.
// The works are real and cited (public/data/care.json, district.json). In the queue the blocks, their age, floors and people are those of the map; the condition is made up and can be changed on the card.
import { el, clamp } from '../util.js';
import { h, item, note, num, icon, seg, btn, figures, rows, range } from './bits.js';
import { srcLine } from './cards.js';
import { shaft } from '../world/liftview.js';

const KIND = { lift: ['lift', '#2f6fb0'], roof: ['roof', '#a8502c'], yard: ['tree', '#2c7a56'], park: ['drop', '#1f7f9c'], sport: ['gym', '#80519c'], road: ['road', '#5f6b70'] };
/** The view that holds all marks */
export const ALL = { x: 90, y: -40, dist: 3500, el: 60 };
export const PAID = '#2c8f5e', WAITS = '#d98a1f', NOW = 2026;
/** What counts for the order, in points out of 100. One can change them on the map */
export const RULES = { lift: { state: 40, people: 25, floors: 20, age: 15 }, roof: { state: 40, under: 25, people: 20, age: 15 } };
/** From 0 to 1: how much of the points a measure earns. A measure grows evenly until it is full */
const FULL = { lift: { people: 200, age: 60 }, roof: { people: 800, under: 30, age: 60 } }, STATE = [0, 0.4, 0.75, 1];
export function measures(q, b) {
  const i = b.info, age = NOW - (i.y0 + (i.y1 || i.y0)) / 2, F = FULL[q.kind], one = q.kind === 'lift', people = one ? i.people / (i.stairs || 1) : i.people, under = i.flats / b.floors, M = { state: [STATE[q.state], q.state], people: [people / F.people, people], age: [age / F.age, age] };
  if (one) M.floors = [(b.floors - 5) / 11, b.floors]; else M.under = [under / F.under, under]; for (const k in M) M[k][0] = clamp(M[k][0], 0, 1); return M;
}
/** The queue of a kind: points of every measure, the sum, the place, and whether the money reaches it. What works and does not leak needs nothing: it stands behind all others and gets no money */
export function queue(data, list, kind, rules = RULES[kind], money = Infinity) {
  const all = Object.values(rules).reduce((a, v) => a + v, 0) || 1, one = data.price[kind].sum / data.price[kind].n;
  return data.queue.filter((q) => q.kind === kind).map((q) => { const b = list[q.b], m = measures(q, b), part = Object.fromEntries(Object.keys(rules).map((k) => [k, (m[k][0] * rules[k] * 100) / all])); return { q, b, m, part, sum: Object.values(part).reduce((a, v) => a + v, 0) }; })
    .sort((a, b) => !a.q.state - !b.q.state || b.sum - a.sum || b.b.info.people - a.b.info.people || a.q.b - b.q.b).map((o, i) => ({ ...o, no: i + 1, paid: o.q.state > 0 && (i + 1) * one <= money }));
}
/** The works with what district.json knows of them, the newest first */
export const works = (data, facts) => data.works.map((o) => { const p = o.p && facts.projects.find((q) => q.id === o.p); return p ? { b: p.b, x: p.x, y: p.y, ka: p.ka, en: p.en, date: p.date, src: p.src, cost: p.cost_gel, area: p.area_m2, state: /^done/.test(p.status) ? 'done' : 'going', no_ka: p.note_ka, no_en: p.note_en, ...o } : o; }).sort((a, b) => b.date.localeCompare(a.date));

const st = (app) => (app.s.care ??= { tab: 0, kind: 'lift', money: { lift: 200000, roof: 60000 }, rules: structuredClone(RULES), only: null, own: {} });
const line = (app, kind = st(app).kind) => { const c = st(app); return queue(app.care, app.w.model.list, kind, c.rules[kind], c.money[kind]); };
const all = (app) => (app.careWorks ??= works(app.care, app.facts));
const where = (app, q) => `${app.t.block(app.no(q.num))}, ${app.t.md(q.md)}`;
const gel = (v) => (v >= 1e6 ? `${num(v / 1e6, 2)} M ₾` : `${num(v)} ₾`), money = (app, v) => (v >= 1e6 && app.ka ? `${num(v / 1e6, 2)} მლნ ₾` : gel(v));
const lead = (k) => el('span', { class: 'bd pj', style: `--c:${KIND[k][1]}` }, icon(KIND[k][0], 18)), when = (d) => d.slice(0, 7).split('-').reverse().join('.'), day = (d) => d.split('-').reverse().join('.');
const low = (s) => s[0].toLowerCase() + s.slice(1), high = (s) => s[0].toUpperCase() + s.slice(1), cap = (app, s) => (app.ka ? s : high(s)); // Georgian has no capitals here
const redo = (app) => { app.paint.apply(); app.need = true; };

function done(app) {
  const c = st(app), x = app.t.cr, W = all(app), T = app.facts.works_2026, K = [...new Set(W.map((w) => w.kind))], L = W.filter((w) => !c.only || w.kind === c.only);
  return [figures([[num(T.lifts), x.lifts], [num(T.roofs), x.roofs], [num(T.squares_repaired), x.squares], [num(T.road_m2), x.road]]), note(x.year(num(W.length))),
    el('div', { class: 'radios cr-only', role: 'radiogroup', 'aria-label': x.kinds }, [null, ...K].map((k) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(c.only === k), onclick: () => { c.only = k; app.need = true; app.ui.panel(); } }, k ? x.kind[k] : x.all))),
    el('div', { class: 'list' }, L.map((w) => item({ lead: lead(w.kind), title: app.nm(w), sub: `${when(w.date)}, ${x.state[w.state]}`, end: w.cost ? money(app, w.cost) : null, go: () => app.select({ kind: 'work', id: w.id }, true) }))), srcLine(app, ['commersant_2026', 'primetime_lifts', 'commersant_roofs'])];
}
function next(app) {
  const c = st(app), x = app.t.cr, k = c.kind, P = app.care.price[k], one = P.sum / P.n, box = el('div', {}), Q = el('div', { class: 'cr-q' });
  const draw = () => { const L = line(app), n = L.filter((o) => o.paid).length; box.replaceChildren(note(n >= L.filter((o) => o.q.state).length && n ? x.enough(num(n)) : n ? x.reach(num(n), num(L.length)) : x.none)); Q.replaceChildren(...L.flatMap((o) => [o.no === n + 1 && n && o.q.state ? el('div', { class: 'cr-end' }, x.end) : null, item({ lead: el('b', { class: `cr-no${o.paid ? ' paid' : ''}` }, num(o.no)), title: where(app, o.q), sub: [o.q.gate && x.gate(o.q.gate), low(x.cond[k][o.q.state])].filter(Boolean).join(', '), end: x.pts(num(o.sum)), go: () => app.select({ kind: 'ask', id: o.q.id }, true) })]).filter(Boolean)); };
  draw(); const set = () => { draw(); redo(app); };
  return [el('p', { class: 'warn' }, x.demo), seg([x.liftQ, x.roofQ], k === 'lift' ? 0 : 1, (i) => { c.kind = i ? 'roof' : 'lift'; redo(app); app.ui.panel(); }, x.tabs[1]), range(x.budget, c.money[k], 0, k === 'lift' ? 400000 : 150000, k === 'lift' ? 10000 : 5000, (v) => money(app, v), (v) => { c.money[k] = v; set(); }), box, Q, note(x.tap),
    el('details', { class: 'more', open: !!c.open, ontoggle: (e) => { c.open = e.target.open; } }, el('summary', {}, x.rules), note(x.rulesNote), Object.keys(RULES[k]).map((m) => range(x.m[k][m], c.rules[k][m], 0, 60, 5, (v) => num(v), (v) => { c.rules[k][m] = v; set(); })), btn(x.reset, () => { c.rules[k] = { ...RULES[k] }; redo(app); app.ui.panel(); }, { class: 'lk' })),
    el('details', { class: 'more' }, el('summary', {}, x.how), x.howQ(num(Math.round(one / 100) * 100), when(P.date), num(P.n), k).map(note)), srcLine(app, [P.src, 'geostat_2024d', 'osm', 'tbilisi_12_29'])];
}
export function carePanel(app) { const c = st(app), x = app.t.cr; return [seg(x.tabs, c.tab, (i) => { c.tab = i; redo(app); app.rig.to({ ...ALL, az: app.w.view.az }, 1000); app.ui.panel(true); }, app.t.modes.care), ...(c.tab ? next : done)(app)]; }

/** Two pictures of one place, one above the other; the line between them is moved by hand */
function compare(app, a, b, x) {
  const box = el('div', { class: 'cr-ba', style: '--cut:50%' }, el('img', { src: b[0], alt: `${x.after}, ${b[1]}`, draggable: 'false' }), el('img', { src: a[0], alt: `${x.before}, ${a[1]}`, class: 'cr-a', draggable: 'false' }), el('i', {}), el('span', {}, [x.before, a[1]].filter(Boolean).join(', ')), el('span', {}, [x.after, b[1]].filter(Boolean).join(', ')), el('input', { type: 'range', min: '0', max: '100', value: '50', 'aria-label': x.slide, oninput: (e) => box.style.setProperty('--cut', `${e.target.value}%`) })); return box;
}
function shots(app, w) {
  const x = app.t.cr, o = (st(app).own[w.id] ??= {}); if (w.shots) { const s = w.shots; return [compare(app, [`./photos/${s.a}`, day(s.da)], [`./photos/${s.b}`, day(s.db)], x), note(x.sat), srcLine(app, [s.src])]; }
  const pick = (k) => el('label', { class: `cr-pick${o[k] ? ' has' : ''}`, style: o[k] ? `background-image:url(${o[k]})` : null }, el('input', { type: 'file', accept: 'image/*', onchange: (e) => { const f = e.target.files[0]; if (!f || !/^image\//.test(f.type)) return; if (o[k]) URL.revokeObjectURL(o[k]); o[k] = URL.createObjectURL(f); app.ui.panel(); } }), icon('camera', 20), el('span', {}, x[k]));
  return [o.before && o.after ? compare(app, [o.before, ''], [o.after, ''], x) : el('div', { class: 'cr-two' }, pick('before'), pick('after')), o.before && o.after ? btn(x.again, () => { URL.revokeObjectURL(o.before); URL.revokeObjectURL(o.after); delete o.before; delete o.after; app.ui.panel(); }, { class: 'lk' }) : null, note(x.own)];
}
export function workCard(app, { id }, sign) {
  const w = all(app).find((q) => q.id === id), x = app.t.cr; if (!w) return null; const B = (w.b || []).map((i) => app.w.model.list[i]).filter((b) => b?.num), did = app.ka ? w.did_ka || w.no_ka : w.did_en || w.no_en;
  return [sign(...KIND[w.kind], app.nm(w), cap(app, x.state[w.state])), figures([[w.cost ? (w.cost >= 1e6 ? num(w.cost / 1e6, 2) : num(w.cost)) : null, w.cost >= 1e6 ? app.t.x.mln : w.upto ? x.upto : x.gel], [w.area ? num(w.area) : null, app.ka ? 'კვ. მ' : 'm²']]), w.kind === 'lift' ? note(x.scheme) : null, did ? note(/[.!]$/.test(did) ? did : `${did}.`) : null,
    h(x.photos), shots(app, w), rows([[w.state === 'done' ? x.told : x.news, w.date.length > 7 ? day(w.date) : when(w.date)], [x.costL, w.cost ? null : x.costNo]]), B.length ? [h(x.by), el('div', { class: 'list' }, B.map((b) => item({ lead: el('span', { class: 'np' }, app.no(b.num)), title: app.t.block(app.no(b.num)), sub: app.t.md(app.d.md[b.md - 1].ka), go: () => app.select({ kind: 'building', id: b.id }, true) })))] : null, srcLine(app, w.src)];
}
/** Why a block stands where it stands: its points, and what sets it apart from the one before it */
export function askCard(app, { id }, sign) {
  const q = app.care.queue.find((o) => o.id === id), x = app.t.cr; if (!q) return null; const L = line(app, q.kind), o = L.find((v) => v.q === q), up = L[o.no - 2], c = st(app), R = c.rules[q.kind], sum = Object.values(R).reduce((a, v) => a + v, 0) || 1, X = x.m[q.kind];
  const val = { state: () => x.cond[q.kind][q.state], people: (v) => x.pp(num(v)), floors: (v) => x.fl(num(v)), under: (v) => x.flats(num(v)), age: (v) => x.yrs(num(v)) }, gap = up && Object.keys(R).map((k) => [k, up.part[k] - o.part[k]]).filter(([, v]) => Math.abs(v) >= 0.5).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])), sg = (v) => `${v > 0 ? '+' : '−'}${num(Math.abs(v))}`;
  return [sign(KIND[q.kind][0], o.paid ? PAID : WAITS, where(app, q), cap(app, [q.gate && x.gate(q.gate), x[q.kind]].filter(Boolean).join(', '))), el('p', { class: 'warn' }, x.demo1), figures([[`${num(o.no)}`, x.placeOf(num(L.length))], [num(o.sum), x.of100]]), note(!q.state ? x.fine[q.kind] : o.paid ? x.yes : x.wait), q.kind === 'lift' ? note(x.scheme) : null,
    h(x.condH), el('div', { class: 'radios', role: 'radiogroup', 'aria-label': x.condH }, x.cond[q.kind].map((n, i) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(q.state === i), onclick: () => { q.state = i; careLift(app); redo(app); app.ui.panel(); } }, n))),
    h(x.why), el('ul', { class: 'cr-bars' }, Object.keys(R).map((k) => { const top = (R[k] * 100) / sum; return el('li', {}, el('span', {}, X[k]), el('b', {}, `${num(o.part[k])} / ${num(top)}`), el('i', {}, el('u', { style: `width:${top ? (o.part[k] / top) * 100 : 0}%` })), el('small', {}, val[k](o.m[k][1]))); })),
    up ? [h(x.above), item({ lead: el('b', { class: `cr-no${up.paid ? ' paid' : ''}` }, num(up.no)), title: where(app, up.q), sub: up.sum >= o.sum ? x.more(num(up.sum - o.sum, 1)) : x.fine[q.kind], go: () => app.select({ kind: 'ask', id: up.q.id }, true) }), rows(gap.map(([k, v]) => [X[k], sg(v)]))] : note(x.first),
    item({ lead: el('span', { class: 'np' }, app.no(q.num)), title: x.block, sub: where(app, q), go: () => app.select({ kind: 'building', id: q.b }, true) }), srcLine(app, ['geostat_2024d', 'osm'])];
}
/** On the card of a block: what was repaired there */
export const careRows = (app, id) => all(app).filter((w) => !w.p && w.b?.includes(id)).map((w) => item({ lead: lead(w.kind), title: app.nm(w), sub: `${when(w.date)}, ${app.t.cr.state[w.state]}`, end: w.cost ? money(app, w.cost) : null, go: () => app.select({ kind: 'work', id: w.id }, true) }));

const gateOf = (b, q) => b.info.gates?.find((g) => g[2] === q.gate) || [b.cx, b.cy];
/** Where to look and what ring to draw for a chosen work or a place in the queue */
export function careAt(app, { kind, id }) {
  if (kind === 'work') { const w = all(app).find((q) => q.id === id); return w && { x: w.x, y: w.y, r: clamp(Math.sqrt((w.area || 500) / Math.PI), 12, 160), c: KIND[w.kind][1], d: w.kind === 'park' ? 900 : w.kind === 'road' ? 1500 : 330, b: w.kind === 'lift' || w.kind === 'roof' ? w.b[0] : null, ...(w.kind === 'lift' ? look(app.w.model.list[w.b[0]], w) : null) }; }
  const o = app.care.queue.find((q) => q.id === id), b = o && app.w.model.list[o.b]; if (!b) return null; const [x, y] = gateOf(b, o); return { x, y, r: 12, c: '#2f8fe6', d: 330, b: b.id, ...(o.kind === 'lift' ? look(b, o) : null) };
}
/** A lift is looked at from before its entrance, a little from the side, near enough to see the floors */
const look = (b, q) => { const { n } = shaft(b, gateOf(b, q)); return { n, h: b.h, d: 72 + b.h * 1.75, el: 24, az: (Math.atan2(n[0], n[1]) * 180) / Math.PI }; };
/** The side from which most of the entrance's wall is seen: other blocks may stand before it */
export function clearest(w, q) {
  const z = w.gz(q.x, q.y), [nx, ny] = q.n, P = [-9, 0, 9].flatMap((u) => [4, q.h * 0.5, q.h - 2].map((h) => [q.x + nx * 5 - ny * u, q.y + ny * 5 + nx * u, z + h])); let best = null;
  for (const el of [q.el, 32, 40, 50, 60]) for (const a of [30, -30, 45, -45, 12, -12, 62, -62]) { const r = ((q.az + a) * Math.PI) / 180, e = (el * Math.PI) / 180, c = Math.cos(e) * q.d, eye = [q.x + Math.sin(r) * c, q.y + Math.cos(r) * c, z + Math.sin(e) * q.d], n = P.filter((p) => w.sees(...p, 3, eye)).length - (el - q.el) * 0.06; if (!best || n > best.n + 0.01) best = { n, az: q.az + a, el }; } return { az: best.az, el: best.el };
}
const CAR = ['#36c27a', '#f0b429', '#f0801f', '#e2413a'];
/** The scheme of a block with its lift, while a lift is chosen: a renewed one goes smoothly, one of the queue as its condition says */
export function careLift(app) {
  const s = app.s.sel, q = s?.kind === 'work' ? all(app).find((w) => w.id === s.id && w.kind === 'lift') : s?.kind === 'ask' ? app.care.queue.find((o) => o.id === s.id && o.kind === 'lift') : null, k = s?.kind === 'ask' ? q?.state : 0; if (!q) return void app.lift.set(null); app.lift.set(app.w.model.list[q.b[0] ?? q.b], q.gate, k, CAR[k]);
}
/** The sign over a lift that is shown as a scheme tells the floor it is on */
const riding = (app, id) => { const x = app.t.cr, l = app.lift; return l?.of && id && app.s.sel?.id === id ? (l.trip.stuck ? (l.trip.g.v ? x.stuck : x.cond.lift[3]) : x.floor(num(l.floor))) : ''; };
export function careSigns(app) {
  const c = st(app), id = app.s.sel?.id, x = app.t.cr; if (!c.tab) { const S = all(app).filter((w) => !c.only || w.kind === c.only).map((w) => ({ id: `w${w.id}`, x: w.x, y: w.y, icon: KIND[w.kind][0], color: KIND[w.kind][1], text: riding(app, w.id) || (w.cost ? money(app, w.cost) : when(w.date)), on: id === w.id, hit: { work: w.id } })); S.key = `w${c.only}${riding(app, id)}`; return S; }
  const L = line(app), S = L.map((o) => { const [X, Y] = gateOf(o.b, o.q); return { id: `k${o.q.id}`, x: X, y: Y, icon: KIND[o.q.kind][0], color: o.paid ? PAID : WAITS, text: riding(app, o.q.id) || x.nth(num(o.no)), on: id === o.q.id, hit: { ask: o.q.id } }; }); S.key = L.map((o) => o.q.id + (o.paid ? 1 : 0)).join() + riding(app, id); return S;
}
export function careColour(app) { const c = st(app); if (!c.tab) { const G = new Map(all(app).filter((w) => (w.kind === 'lift' || w.kind === 'roof') && (!c.only || w.kind === c.only)).map((w) => [w.b[0], KIND[w.kind][1]])); return (b) => G.get(b.id); } const G = new Map(line(app).map((o) => [o.b.id, o.paid ? PAID : WAITS])); return (b) => G.get(b.id); }
