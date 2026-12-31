// What is coming to Gldani: how many people the unfinished blocks bring and what that means for schools, kindergartens and buses; where one more square, and one more school, would be near the most families.
// Everything is worked out by pipeline/forecast.py; here it is only told and shown.
import { el } from '../util.js';
import { h, item, note, num, icon, seg, btn, figures, rows } from './bits.js';
import { srcLine } from './cards.js';
import { STATE, ghosts } from './growth.js';
import { home } from './reach.js';
import { within } from './labels.js';

export const LOAD = { none: '#bd3b30', late: '#d98a1f', tight: '#d98a1f', room: '#2c7a56' }, LACK = '#e8964b', NEAR = '#7fae72', GAIN = '#2f8fe6';
const SQUARE = '#2c7a56', AREA = '#80519c';
/** Can a school take the children that come? They are counted for one year, against the first-grade places that were left this year. late: only in the second shift; tight: with less than a quarter to spare */
export function load(s) { const n = s.more[1], [a, b] = s.free; return n > a + b ? 'none' : n > a ? 'late' : n > a * 0.75 ? 'tight' : 'room'; }
/** People and flats to the nearest hundred, so that no figure looks more exact than it is */
export const about = (v, k = v < 1000 ? 10 : 100) => Math.round(v / k) * k;
export const total = (f, k, i) => f.sites.reduce((a, s) => a + (s[k]?.[i] || 0), 0);
/** Schools that get children from the sites, the ones in trouble first */
export const pressed = (f) => { const R = ['none', 'late', 'tight', 'room']; return f.schools.filter((s) => s.more[1] >= 0.5).sort((a, b) => R.indexOf(load(a)) - R.indexOf(load(b)) || b.more[1] - a.more[1]); };
const span = (t, a, b, f = (v) => num(about(v))) => (f(a) === f(b) ? f(a) : t.range(f(a), f(b)));

/** What a mark of this mode stands for: q0 a spot for a square, a0 a neighbourhood for a school, s136 a school */
export function find(app, id) { const f = app.outlook, k = id[0], n = +id.slice(1); return k === 'q' ? f.squares[n] : k === 'a' ? f.areas[n] : f.schools.find((s) => s.no === n); }
/** The microdistrict of a spot and the numbered block that stands nearest */
function place(app, q) {
  const { t, d, w } = app, m = d.md.find((o) => within(o.ring, q.x, q.y)); let b = null, D = m ? 130 : 260; if (!m && Math.hypot(q.x - d.metroAt[0], q.y - d.metroAt[1]) < 350) return t.nx.metro; for (const o of w.model.list) if (o.num && o.kind === 1) { const v = Math.hypot(o.cx - q.x, o.cy - q.y); if (v < D) { D = v; b = o; } }
  return [m ? t.md(m.ka) : b?.md && t.md(d.md[b.md - 1].ka), b && t.nx.by(t.block(app.no(b.num)))].filter(Boolean).join(', ') || t.nx.out;
}
const at = (app, k, i) => { const f = app.outlook, q = f[k === 'q' ? 'squares' : 'areas'][i]; return (q.at ??= {})[app.s.lang] ??= place(app, q); };
const lead = (ic, c) => el('span', { class: 'bd pj', style: `--c:${c}` }, icon(ic, 18));
const goSpot = (app, id) => () => app.select({ kind: 'spot', id }, true);
const long = (app, k, L, row, max) => { const all = app.s.more?.[k], cut = L.length > max + 1 && !all, g = app.t.g; return el('div', { class: 'list' }, (cut ? L.slice(0, max) : L).map(row), L.length > max + 1 ? btn(cut ? g.all(num(L.length)) : g.less, () => { (app.s.more ??= {})[k] = !all; app.ui.panel(); }, { class: 'lk' }) : null); };
const places = (x, s) => (s.free[1] && !s.free[0] ? x.second(num(s.free[1])) : s.free[1] ? x.free2(num(s.free[0]), num(s.free[1])) : s.free[0] ? x.free(num(s.free[0])) : x.free0);
const schoolRow = (app, s) => { const x = app.t.nx; return item({ lead: lead('cap', LOAD[load(s)]), title: x.school(s.no), sub: `${x.more(num(Math.max(1, s.more[1])))}, ${places(x, s)}`, go: goSpot(app, `s${s.no}`) }); };

function growth(app) {
  const f = app.outlook, x = app.t.nx, P = [0, 1, 2].map((i) => total(f, 'people', i)), S = [...f.sites].filter((s) => app.projects.some((p) => p.id === s.id)).sort((a, b) => (b.people?.[1] || 0) - (a.people?.[1] || 0)), n = f.sites.filter((s) => s.people).length, L = pressed(f), bad = L.filter((s) => load(s) !== 'room'), good = L.filter((s) => load(s) === 'room'), kids = f.kids[1];
  const row = (s) => { const p = app.projects.find((q) => q.id === s.id); return item({ lead: lead('crane', STATE.building), title: app.nm(p), sub: s.people ? [x.people(num(about(s.people[1]))), s.end && app.t.g.till(s.end.slice(0, 4))].filter(Boolean).join(', ') : x.unknown, go: () => app.select({ kind: 'build', id: s.id }, true) }); };
  return [figures([[num(about(P[1])), x.peopleN, 1], [num(about(P[1] * f.rates.pupils / 100)), x.pupilsN, 1], [num(about(kids)), x.kidsN, 1]]), note(x.head(num(about(P[0])), num(about(P[2])), n, f.sites.length)),
    h(x.schoolsH, el('em', {}, num(bad.length))), el('div', { class: 'list' }, bad.map((s) => schoolRow(app, s))), note(x.schoolsNote), good.length ? el('details', { class: 'more' }, el('summary', {}, x.goodH(num(good.length))), el('div', { class: 'list' }, good.map((s) => schoolRow(app, s)))) : null,
    h(x.kidsH), note(x.kidsNote(num(about(kids)), num(kids / f.ground, 1))), h(x.busH), note(x.busNote(num(f.rides[1]), num(Math.round(f.rides[1] / f.bus)))),
    h(x.sitesH, el('em', {}, num(S.length))), long(app, 'nx', S, row, 8),
    el('details', { class: 'more' }, el('summary', {}, x.how), x.howGrowth(f).map(note), rows(f.test.map((q) => [app.nm(app.projects.find((p) => p.id === q.id)) || q.id, `${num(q.found)} / ${num(q.told)}`])), note(x.testNote)), srcLine(app, ['geostat_done', 'geostat_2024', 'schools_places', 'bm_kinder', 'aiib_metro', 'myc_tbilisi', 'geoln', 'osm'])];
}
const key = (c, t) => el('li', {}, el('i', { style: `background:${c}` }), el('span', {}, t));
function squares(app) {
  const f = app.outlook, x = app.t.nx; return [figures([[num(f.far), x.farN], [num(f.together), x.togetherN]]), note(x.squareNote(num(f.families), f.near)), h(x.squareH, el('em', {}, num(f.squares.length))),
    el('div', { class: 'list' }, f.squares.map((q, i) => item({ lead: lead('slide', SQUARE), title: x.families(num(q.new)), sub: at(app, 'q', i), go: goSpot(app, `q${i}`) }))), el('ul', { class: 'legend' }, key(LACK, x.lack(f.near)), key(NEAR, x.has(f.near))), note(x.overlap),
    el('details', { class: 'more' }, el('summary', {}, x.how), x.howSquare(f).map(note)), srcLine(app, ['osm', 'esri'])];
}
function schools(app) {
  const f = app.outlook, x = app.t.nx; return [figures([[num(f.lack), x.lackN], [num(f.areas[0].new), x.firstN]]), note(x.areaNote(f.school_far)), h(x.areaH, el('em', {}, num(f.areas.length))),
    el('div', { class: 'list' }, f.areas.map((q, i) => item({ lead: lead('cap', AREA), title: x.families(num(q.new)), sub: at(app, 'a', i), go: goSpot(app, `a${i}`) }))), el('ul', { class: 'legend' }, key(LACK, x.lack(f.school_far)), key(NEAR, x.has(f.school_far))), note(x.plot(num(f.plot))),
    el('details', { class: 'more' }, el('summary', {}, x.how), x.howSchool(f).map(note)), srcLine(app, ['osm', 'schools_places', 'esri'])];
}
export function outlookPanel(app) {
  const { s } = app, x = app.t.nx, tab = s.next || 0; return [seg(x.tabs, tab, (i) => { s.next = i; app.paint.apply(); app.need = true; app.ui.panel(true); }, app.t.modes.next), ...[growth, squares, schools][tab](app)];
}

/** The card of a spot, a neighbourhood or a school */
export function spotCard(app, { id }, sign) {
  const q = find(app, id), f = app.outlook, { t } = app, x = t.nx, m = t.m.m; if (!q) return null;
  if (id[0] === 's') { const k = load(q), names = q.of.map((o) => f.sites.find((s) => s.id === o)); return [sign('cap', LOAD[k], x.school(q.no), x.load[k]), figures([[num(q.pupils), x.now], [num(about(q.all[1], 10)), x.plus, 1]]), rows([[x.firstYear, span(x, q.more[0], q.more[2], (v) => num(v))], [x.free1, num(q.free[0])], [x.freeS, q.seats[1] ? num(q.free[1]) : null], [x.limit, num(q.seats[0] + q.seats[1])]]), note(x.schoolCard), h(x.from), el('div', { class: 'list' }, names.map((s) => { const p = app.projects.find((o) => o.id === s.id); return item({ lead: lead('crane', STATE.building), title: app.nm(p), sub: x.people(num(about(s.people[1]))), end: `${num(s.school[0][1])} ${m}`, go: () => app.select({ kind: 'build', id: s.id }, true) }); })), srcLine(app, ['schools_places', 'osm'])]; }
  if (id[0] === 'q') return [sign('slide', SQUARE, x.squareT, at(app, 'q', +id.slice(1))), figures([[num(q.new), x.newN], [`${num(q.far)} ${m}`, x.wayNow], [`${num(q.room * 2)} ${m}`, x.wide]]), note(x.squareCard(num(q.all), f.near)), note(x.owner), srcLine(app, ['osm', 'esri'])];
  return [sign('cap', AREA, x.areaT, at(app, 'a', +id.slice(1))), figures([[num(q.new), x.newN], q.coming ? [num(q.coming), x.comingN] : [null]]), note(x.areaCard(f.school_far, q.near)), note(x.open(num(q.open), num(f.plot))), note(x.owner), srcLine(app, ['osm', 'schools_places'])];
}
/** What a building site brings, on its card in Construction as well */
export function siteRows(app, p) {
  const f = app.outlook, s = f?.sites.find((q) => q.id === p.id); if (!s) return null; const x = app.t.nx, m = app.t.m.m; if (!s.people) return [h(x.siteH), note(x.siteNo)]; const [a, b, c] = s.people;
  return [h(x.siteH), figures([[num(about(b)), x.peopleN, 1], [num(about(b * f.rates.pupils / 100, 10)), x.pupilsN, 1], [num(about(b * f.rates.kinder / 100, 10)), x.kidsN, 1]]), rows([[x.rangeL, span(x, a, c)], s.how === 'told' ? null : [x.flatsL, span(x, s.flats[0], s.flats[2]), x.guess[s.how]], [x.nearSchool, `№${s.school[0][0]}, ${num(s.school[0][1])} ${m}`], [x.nearStop, s.stop && `${num(s.stop)} ${m}`]]), s.guess ? note(x.two) : null];
}

/** The marks of the mode */
export function outlookSigns(app) {
  const f = app.outlook, { s } = app, x = app.t.nx, tab = s.next || 0, id = s.sel?.id, L = []; if (tab === 0) {
    for (const o of f.sites) { const p = app.projects.find((q) => q.id === o.id); if (p?.x != null) L.push({ id: `n${o.id}`, x: p.x, y: p.y, icon: 'crane', color: STATE.building, text: o.people ? `+${num(about(o.people[1]))}` : null, on: id === o.id, hit: { build: o.id } }); }
    for (const q of pressed(f)) L.push({ id: `s${q.no}`, x: q.x, y: q.y, icon: 'cap', color: LOAD[load(q)], text: `№${q.no}`, on: id === `s${q.no}`, hit: { spot: `s${q.no}` } });
  } else {
    const k = tab === 1 ? 'q' : 'a'; (tab === 1 ? f.squares : f.areas).forEach((q, i) => L.push({ id: `${k}${i}`, x: q.x, y: q.y, icon: tab === 1 ? 'slide' : 'cap', color: tab === 1 ? SQUARE : AREA, text: x.families(num(q.new)), on: id === `${k}${i}`, hit: { spot: `${k}${i}` } }));
    if (tab === 2) for (const q of f.schools) L.push({ id: `s${q.no}`, x: q.x, y: q.y, icon: 'cap', color: '#6d7780', text: `№${q.no}`, small: true }); else for (const p of app.places) if (p.cat === 'playground' && !p.yard) L.push({ id: `p${p.id}`, x: p.x, y: p.y, icon: 'slide', color: '#6d7780', small: true });
  } return L;
}
/** The colour of a building: homes that have to go far and those that have not; of a chosen spot only the homes that would gain by it */
export function outlookColour(app) {
  const f = app.outlook, tab = app.s.next || 0, sel = app.s.sel; if (!tab) return null; if (sel?.kind === 'spot' && sel.id[0] !== 's') { const G = new Set(find(app, sel.id).homes); return (b) => (G.has(b.id) ? GAIN : null); }
  if (tab === 1) { const D = app.reach.to.parkd.foot.d; return (b) => (home(b) ? (D[b.id] > f.near ? LACK : NEAR) : null); } const S = new Set(f.lacking); return (b) => (home(b) ? (S.has(b.id) ? LACK : NEAR) : null);
}
export const outlookGhosts = (app) => ((app.s.next || 0) === 0 ? ghosts(app).filter((g) => g.color === STATE.building) : null);
