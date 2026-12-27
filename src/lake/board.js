// The cards of the Big Lake's dashboard, part by part. The look and the way they rise come from ui/board.js, the words from text.js, the numbers from facts.js.
import { el, clamp } from '../util.js';
import { btn, icon, num, range, link, rows, note } from '../ui/bits.js';
import { card, count, duo, runUp, columns as order } from '../ui/board.js';
import { srcLine, photoFigure } from '../ui/cards.js';
import { svg } from '../ui/icons.js';
import { PLACES } from './places.js';
import { MONTHS } from './text.js';
import * as F from './facts.js';

const r1 = (v) => Math.round(v * 10) / 10, TABS = [['lake', 'drop'], ['why', 'sun'], ['back', 'plus'], ['water', 'glass'], ['life', 'leaf'], ['from', 'doc'], ['folk', 'people']];
/** A place in a sentence: it blinks on the map under the pointer, a press leads there */
const place = (L, key, words) => el('button', { type: 'button', class: 'pl', 'data-place': key, onclick: () => L.go(key), onpointerenter: () => L.peek(key) }, words);
/** Turns [key|words] into places */
export const parse = (s) => s.split(/(\[[a-z0-9]+\|[^\]]+\])/).filter(Boolean).map((q) => { const m = /^\[([a-z0-9]+)\|([^\]]+)\]$/.exec(q); return m ? [m[1], m[2]] : q; });
const say = (L, s) => parse(s).map((q) => (typeof q === 'string' ? q : place(L, ...q)));
const text = (L, s, cls = 'say') => el('p', { class: cls }, say(L, s));
/** Heading of a card with where its facts come from */
const cap = (L, title, how) => el('h3', { class: 'cap' }, el('span', {}, title), how ? el('i', { class: `whence h-${how}`, title: L.t.how[how][1] }, L.t.how[how][0]) : null);
/** Bars that run to the right. list: [{name, v, text, on, cls}] */
const runs = (list, top = Math.max(...list.map((q) => q.v)), mark) => el('ul', { class: 'runs', style: mark ? `--mark:${((mark / top) * 100).toFixed(2)}%` : null }, list.map((q, k) => el('li', { class: q.cls || '', style: `--w:${clamp((q.v / top) * 100, 0.6, 100).toFixed(2)}%;--k:${k}` }, el('span', {}, q.name), el('b', {}, q.text), el('i', {}))));

/** What happened, year by year. A year with a shore of its own shows it on the map. list: [[when, words, sources, year]] */
const story = (L, list) => el('ol', { class: 'tl' }, list.map(([y, s, src, yr]) => el('li', {}, yr && L.data.sat.years[yr] ? el('button', { type: 'button', class: 'yb', onclick: () => { L.stop(); L.setYear(yr); } }, y) : el('b', {}, y), text(L, s, ''), srcLine(L.app, src))));
/** The lake then and now, and who says so */
function todayCard(L) {
  const K = L.t.today, Y = L.data.sat.years, G = L.data.sat.green, last = L.year0, low = Object.entries(Y).filter((q) => +q[0] > 1990).reduce((a, b) => (b[1].ha < a[1].ha ? b : a)), top = (y) => Math.max(...G[y].slice(5, 9).filter((v) => v != null)), V = [num(low[1].ha, 1), num(Y[last].ha, 1), low[0], last, top(low[0]), top(last)], w = (q) => (typeof q === 'function' ? q(...V) : q);
  return card('today', cap(L, K.t), el('p', { class: 'out ok' }, K.s), el('ul', { class: 'then' }, K.list.map(([i, h, was, is, by]) => el('li', {}, el('div', {}, icon(i, 15), el('b', {}, h), [...by].map((k) => el('i', { class: `whence h-${k}`, title: L.t.how[k][1] }, K.by[k]))), el('dl', {}, el('dt', { title: K.was }, say(L, w(was))), icon('chevron', 12), el('dd', { title: K.is }, say(L, w(is))))))), note(K.n), srcLine(L.app, ['tpost_lake', 'palitra25_lake', 'ibsu_lake', 'gamma_lake', 'landsat_lake', 'sentinel_lake', 'lab_lake']));
}

// ---- pieces with a chart
/** The area in every clear picture and the line through the years. The pointer picks a year, the map shows its shore */
function areaChart(L) {
  const { sat } = L.data, t = L.t, W = 302, H = 148, x0 = 1967.6, x1 = 2027, x = (y) => ((y - x0) / (x1 - x0)) * W, y = (v) => 122 - (v / 46) * 112, Y = Object.entries(sat.years).map(([k, q]) => [+k, q]), at = (k) => k + 0.65, path = Y.map(([k, q], i) => `${i ? 'L' : 'M'}${r1(x(at(k)))} ${r1(y(q.ha))}`).join(''), top = Y.reduce((a, b) => (b[1].ha > a[1].ha ? b : a)), low = Y.filter((q) => q[0] > 1990).reduce((a, b) => (b[1].ha < a[1].ha ? b : a)), first = Y.reduce((a, b) => (b[1].ha < a[1].ha ? b : a));
  const say1 = (q, dy, mid = 'middle') => `<text class="val" x="${r1(x(at(q[0])))}" y="${r1(y(q[1].ha) + dy)}" text-anchor="${mid}">${num(q[1].ha, 0)}</text>`, grid = [10, 20, 30, 40].map((v) => `<line class="gl" x1="0" x2="${W}" y1="${r1(y(v))}" y2="${r1(y(v))}"/><text class="tick" x="0" y="${r1(y(v) - 3)}">${v === 40 ? `${v} ${t.u.ha}` : v}</text>`).join(''), years = [1972, 1980, 1990, 2000, 2010, 2020].map((v) => `<text class="tick" x="${r1(x(v + 0.5))}" y="140" text-anchor="${v === 1972 ? 'start' : 'middle'}">${v}</text>`).join('');
  const box = el('div', { class: 'area', tabindex: '0', role: 'slider', 'aria-label': t.area.year, 'aria-valuemin': String(Y[0][0]), 'aria-valuemax': String(Y.at(-1)[0]), html: `<svg viewBox="0 0 ${W} ${H}" class="chart" aria-hidden="true">${grid}<g class="pts">${sat.points.map(([a, v]) => `<circle cx="${r1(x(a))}" cy="${r1(y(v))}" r="1.5"/>`).join('')}</g><path class="yl" pathLength="1" d="${path}"/>${say1(top, -9)}${say1(first, 16)}${say1(low, 17)}${years}<g class="cur"><line y1="6" y2="124"/><circle r="4.6"/></g></svg>` });
  const cur = box.querySelector('.cur'), big = el('b', { class: 'cu' }), sm = el('span', { class: 'sub' }), show = (k) => { const q = sat.years[k]; cur.style.transform = `translateX(${r1(x(at(k)))}px)`; cur.lastElementChild.setAttribute('cy', r1(y(q.ha))); big.replaceChildren(num(q.ha, 1), el('small', {}, t.u.ha)); sm.textContent = `${k}, ${q.late ? t.area.late : t.area.some}`; box.setAttribute('aria-valuenow', String(k)); box.setAttribute('aria-valuetext', `${k}: ${num(q.ha, 1)} ${t.u.ha}`); };
  const pick = (e) => { const r = box.firstElementChild.getBoundingClientRect(), a = x0 + ((e.clientX - r.left) / r.width) * (x1 - x0); L.stop(); L.setYear(Y.reduce((b, q) => (Math.abs(at(q[0]) - a) < Math.abs(at(b[0]) - a) ? q : b))[0]); }; let back; box.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) { clearTimeout(back); pick(e); } }); box.addEventListener('pointerdown', pick); box.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') back = setTimeout(() => !L.timer && box.isConnected && L.setYear(L.year0), 900); });
  box.addEventListener('keydown', (e) => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); L.stop(); const i = clamp(Y.findIndex((q) => q[0] === L.year) + d, 0, Y.length - 1); L.setYear(Y[i][0]); });
  const go = btn(t.area.play, () => L.play(), { icon: 'play', class: 'pb', size: 17 }); L.onplay = (on) => { go.innerHTML = svg(on ? 'pause' : 'play', 17); go.title = on ? t.area.stop : t.area.play; go.setAttribute('aria-label', go.title); }; L.onyear = (k) => k && show(k); show(L.year ?? L.year0); return [el('div', { class: 'ar' }, el('div', {}, big, sm), go), box];
}
/** Level of the water month by month while so much flows in */
function fillCard(L) {
  const t = L.t, K = t.fill, V = L.data.levels, W = 302, H = 104, x = (m) => (m / 60) * W, y = (z) => 8 + ((550.2 - z) / 2.2) * 78, out = el('p', { class: 'out', role: 'status' }), pic = el('div', {});
  const draw = (q) => { const f = F.fill(V, q), P = f.P.filter((p) => p[1] > 547.9), up = f.reach != null; out.textContent = up ? K.yes(Math.round(f.reach)) : f.even >= V.at(-1).ha ? K.slow : q ? K.no(num(f.even)) : K.none; out.className = `out ${up ? 'ok' : f.even >= V[0].ha ? '' : 'no'}`; pic.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="chart" aria-hidden="true"><line class="gl on" x1="0" x2="${W}" y1="${r1(y(F.GOAL))}" y2="${r1(y(F.GOAL))}"/><text class="tick" x="${W}" y="${r1(y(F.GOAL) + 12)}" text-anchor="end">550.1 ${t.u.m}</text><line class="gl" x1="0" x2="${W}" y1="${r1(y(F.LOW))}" y2="${r1(y(F.LOW))}"/><text class="tick" x="${W}" y="${r1(y(F.LOW) - 4)}" text-anchor="end">548.8 ${t.u.m}</text><path class="wa" d="M0 ${r1(y(P[0][1]))}${P.map((p) => `L${r1(x(p[0]))} ${r1(y(p[1]))}`).join('')}L${r1(x(P.at(-1)[0]))} 88L0 88Z"/><path class="wl" d="M0 ${r1(y(P[0][1]))}${P.map((p) => `L${r1(x(p[0]))} ${r1(y(p[1]))}`).join('')}"/>${up ? `<circle class="wd" cx="${r1(x(f.reach))}" cy="${r1(y(F.GOAL))}" r="4"/>` : ''}<text class="tick" x="0" y="101">${K.axis[0]}</text><text class="tick" x="${W}" y="101" text-anchor="end">${K.axis[1]}</text></svg>`; };
  const set = (q) => { const i = s.querySelector('input'); i.value = q; i.dispatchEvent(new Event('input')); }, s = range(K.label, F.NEED, 0, 30, 0.5, (v) => `${num(v, 1)} ${t.u.ls}`, draw); draw(F.NEED); return card('fill', cap(L, K.t, 'o'), out, pic, s, el('div', { class: 'pre' }, btn(K.chan, () => set(F.CHANNEL)), btn(K.adv, () => set(F.NEED))), note(K.s));
}
/** The water raised by hand: the shore on the map follows */
function levelCard(L) {
  const t = L.t, K = t.level, V = L.data.levels, big = el('b', { class: 'cu' }), add = el('b', {}), sh = el('b', {}), sub = el('p', { class: 'sub' }), now = L.level ?? F.LOW, B = F.SURVEY.filter((q) => q[0] !== 549.6).map((q) => btn(K.by(r1(q[0] - F.LOW)), () => set(q[0]), { on: false }));
  const draw = (m, move = true) => { const q = F.atLevel(V, m), s = F.SURVEY.find((o) => Math.abs(o[0] - m) < 0.01); big.replaceChildren(num(q.ha, 1), el('small', {}, t.u.ha)); add.textContent = q.m3 < 1 ? '0' : `≈${num(Math.round(q.m3 / 1000) * 1000)} ${t.u.m3}`; sh.textContent = s ? `${num(s[2])} ${t.u.m}` : '–'; sub.textContent = m >= F.GOAL - 0.01 ? `${K.goal}: ${num(F.GOAL, 1)} ${t.u.m}` : `${num(m, 1)} ${t.u.m}`; B.forEach((b, i) => b.setAttribute('aria-pressed', String(Math.abs(F.SURVEY.filter((o) => o[0] !== 549.6)[i][0] - m) < 0.01))); if (move) L.setLevel(m); };
  const s = range(K.label, now, F.LOW, F.GOAL, 0.01, (v) => `${num(v, 2)} ${t.u.m}`, draw); let run; const set = (to) => { cancelAnimationFrame(run); const i = s.querySelector('input'), from = +i.value, t0 = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const go = (n) => { const k = calm ? 1 : clamp((n - t0) / 900), e = 1 - (1 - k) ** 3; i.value = from + (to - from) * e; i.dispatchEvent(new Event('input')); if (k < 1 && i.isConnected) run = requestAnimationFrame(go); else { i.value = to; i.dispatchEvent(new Event('input')); } }; go(performance.now()); }; s.addEventListener('pointerdown', () => cancelAnimationFrame(run)); draw(now, false);
  return card('level', cap(L, K.t, 'm'), el('div', { class: 'lv' }, el('div', {}, big, sub), el('dl', {}, el('div', {}, el('dt', {}, K.add), el('dd', {}, add)), el('div', {}, el('dt', {}, K.shore), el('dd', {}, sh)))), s, el('div', { class: 'pre four' }, B), note(K.s));
}
/** Months across, years down: how much of the lake was green */
function greenCard(L) { const t = L.t, K = t.green, M = MONTHS[L.app.s.lang], out = el('p', { class: 'sub' }, K.of(M[6], 2023, L.data.sat.green[2023][6])), tell = (e) => { const c = e.target.closest('[data-v]'); if (c) out.textContent = c.dataset.v; }; return card('green2', cap(L, K.t, 'o'), el('div', { class: 'greens', onpointerover: tell, onpointerdown: tell }, el('div', { class: 'hm' }, el('span', {}), M.map((m, i) => el('span', {}, i % 2 ? '' : m))), Object.entries(L.data.sat.green).map(([y, V]) => el('div', { class: 'hm' }, el('span', {}, y), V.map((v, i) => { const s = v == null ? `${M[i]} ${y}: ${K.none}` : K.of(M[i], y, v); return el('i', { class: v == null ? 'nil' : '', style: `--v:${v == null ? 0 : Math.sqrt(v / 100).toFixed(2)}`, title: s, 'data-v': s }); })))), out, note(`${K.s} ${K.n}`), srcLine(L.app, ['sentinel_lake'])); }
/** One sampling point at a time, chosen here or on the map */
function pointsCard(L) {
  const t = L.t, K = t.points, keys = ['p1', 'p2', 'p3', 'mouth', 'n1', 'n2'], box = el('div', {}), B = keys.map((k) => el('button', { type: 'button', onclick: () => L.go(k), onpointerenter: () => L.peek(k) }, K[k]));
  const show = (k) => { const q = F.SAMPLES[k]; B.forEach((b, i) => b.setAttribute('aria-pressed', String(keys[i] === k))); box.replaceChildren(el('p', { class: 'sub' }, `${K.day} ${q.day}`), el('dl', { class: 'rows' }, ['min', 'so4', 'cl', 'cod', 'coli', 'ecoli', 'cond'].filter((n) => q[n] != null).map((n) => { const lim = F.LIMIT[n], bad = lim && q[n] > lim; return el('div', { class: bad ? 'bad' : '' }, el('dt', {}, K[n]), el('dd', {}, q[n] === 0 ? K.none : `${q.lt === n ? '<' : ''}${num(q[n], n === 'cond' ? 2 : 1)}`, bad ? el('small', { title: `${K.over}: ${num(lim)}` }, `>${num(lim)}`) : null)); }))); };
  show(keys.includes(L.place) ? L.place : 'p1'); L.onplace = () => { if (keys.includes(L.place)) show(L.place); }; return card('points', cap(L, K.t, 'm'), el('div', { class: 'pts6' }, B), box, note(K.n));
}
/** Three samples side by side. The line under a row is what is left of the amount of 2023 */
function labCard(L) {
  const K = L.t.lab, V = F.LAB.v, d = (v) => (v >= 100 && v !== V.hard[0] ? 0 : v < 2 ? 2 : v < 10 ? 2 : 1), table = (keys) => el('table', { class: 'labt' }, el('thead', {}, el('tr', {}, el('th', { scope: 'col', 'aria-label': K.what }), F.LAB.days.map((q) => el('th', { scope: 'col' }, q)))), el('tbody', {}, keys.map((k, i) => { const [a, , c] = V[k], left = k === 'ph' ? null : c / a; return el('tr', { style: `--k:${i}` }, el('th', { scope: 'row' }, K.names[k][0], K.names[k][1] ? el('small', {}, K.names[k][1]) : null, left ? el('i', { style: `--w:${(left * 100).toFixed(1)}%` }) : null), V[k].map((v) => el('td', {}, num(v, v == null ? 0 : d(v)), v === c && left ? el('small', {}, `−${num((1 - left) * 100)}%`) : null))); })));
  return card('lab', cap(L, K.t, 'a'), el('p', { class: 'sub' }, K.s), table(F.LAB.main), el('details', { class: 'more' }, el('summary', {}, K.more), table(F.LAB.rest), note(K.low)), text(L, K.say), note(K.n), srcLine(L.app, ['lab_lake', 'gamma_lake']));
}
/** How often the lake is over a limit: pale then, full now */
function overCard(L) {
  const K = L.t.over, x = L.t.u.x, top = Math.max(...F.OVER.map(([k, a]) => a / F.LIMIT[k])), w = (v) => `${clamp((v / top) * 100, 0.6, 100).toFixed(2)}%`, say1 = (v) => (v > 1 ? `${num(v, 1)}${x}` : K.below);
  return card('over', cap(L, K.t, 'a'), el('ul', { class: 'keys lg' }, el('li', { class: 'k1' }, K.now), el('li', { class: 'k0' }, K.was)),
    el('ul', { class: 'runs past2', style: `--mark:${((1 / top) * 100).toFixed(2)}%` }, F.OVER.map(([k, a, b], i) => { const p = a / F.LIMIT[k], q = b / F.LIMIT[k]; return el('li', { class: q > 1 ? 'hot' : 'water', style: `--w:${w(q)};--w0:${w(p)};--k:${i}` }, el('span', {}, K[k]), el('b', {}, say1(q), el('small', {}, K.then(`${num(p, 1)}${x}`))), el('i', {}), el('u', {})); })),
    note(K.s), el('p', { class: 'sm' }, K.old), el('ul', { class: 'runs', style: `--mark:${((1 / top) * 100).toFixed(2)}%` }, F.OLDER.map(([k, v], i) => { const q = v / F.LIMIT[k]; return el('li', { class: 'far', style: `--w:${w(q)};--k:${i}` }, el('span', {}, K[k]), el('b', {}, say1(q)), el('i', {})); })), srcLine(L.app, ['lab_lake', 'gamma_lake']));
}

// ---- the parts
const PART = {
  lake(L) {
    const { t, data } = L, { u } = t, Y = data.sat.years, last = L.year0, q = Y[last], P = data.sat.points.at(-1), K = Object.entries(Y), low = K.filter((o) => +o[0] > 1990).reduce((a, b) => (b[1].ha < a[1].ha ? b : a)), top = K.reduce((a, b) => (b[1].ha > a[1].ha ? b : a)), day = new Date(Date.UTC(Math.floor(P[0]), 0, 1) + (P[0] % 1) * 365.25 * 864e5), wi = F.winters(Y), wm = Math.max(...wi.map((o) => o[1])), shots = L.app.photos.filter((f) => /დიდი ტბ|გლდანის ტბ/.test(f.ka || ''));
    return [[todayCard(L),
      card('thisyear', cap(L, t.now.t, 'o'), count(q.ha, 1, { unit: u.ha }), el('p', { class: 'sub' }, t.now.s(last, L.app.when(+day).date, num(P[1], 1))), duo([el('b', { class: 'cu up' }, `+${num(q.ha - low[1].ha, 1)}`, el('small', {}, u.ha)), t.now.up(low[0])], [el('b', { class: 'cu' }, `−${num(top[1].ha - q.ha, 1)}`, el('small', {}, u.ha)), t.now.top(top[0])])),
      card('span', cap(L, t.area.t, 'o'), areaChart(L), note(t.area.hint), el('details', { class: 'more' }, el('summary', {}, L.app.t.b.known), note(t.area.acc)), srcLine(L.app, ['landsat_lake'])),
      card('winter', cap(L, t.winter.t, 'o'), el('div', { class: 'wbars' }, wi.map(([y, v], k) => el('div', { class: y >= 2024 ? 'on' : '', title: `${t.winter.of(y, y + 1)}: +${num(v, 1)} ${u.ha}`, style: `--h:${(v / wm).toFixed(3)};--k:${k}` }, el('b', {}, num(v, 1)), el('i', {}), el('span', {}, `${String(y).slice(2)}/${String(y + 1).slice(2)}`)))), el('p', { class: 'say' }, t.winter.s), note(t.winter.n), srcLine(L.app, ['landsat_lake', 'tpost_lake'])),
    ], [
      card('story', cap(L, t.story.t), story(L, t.story.list), el('div', { class: 'pre' }, btn(t.story.more, () => L.open('folk'), { icon: 'people', text: 1, size: 16 }))),
      card('survey', cap(L, t.survey.t, 'm'), el('p', { class: 'sub' }, t.survey.day), rows([[t.survey.level, `548.8 ${u.m}`], [t.survey.area, `28.6 ${u.ha}`], [t.survey.shore, `${num(2581)} ${u.m}`], [t.survey.size, t.survey.sizeV], [t.survey.basin, L.app.ka ? '0.77 კმ²' : '0.77 km²']])),
      card('land', cap(L, t.land.t, 'd'), el('p', { class: 'sub' }, t.land.s), el('div', { class: 'stack' }, F.LAND.map(([k, v, n]) => el('i', { class: `l-${k}`, style: `flex-grow:${v}`, title: `${t.land[k]}: ${num(v / 1e4, 1)} ${u.ha}, ${n}` }))), el('ul', { class: 'keys' }, F.LAND.slice(0, 3).map(([k, v]) => el('li', { class: `l-${k}` }, el('span', {}, t.land[k]), el('b', {}, `${num((v / F.LAND.reduce((a, b) => a + b[1], 0)) * 100)}%`)))), note(t.land.bed(num(F.BED / 1e4, 1)))),
      shots.length ? card('shots', cap(L, L.app.t.d.photos), el('div', { class: 'strip' }, shots.map((f) => photoFigure(L.app, f)))) : null,
    ]];
  },
  why(L) {
    const { t } = L, { u } = t, net = F.EVAP - F.RAIN, m3 = (net / 1000) * 28.6e4, l = (m3 * 1000) / F.YEAR, S = F.SPRING, sp = (k) => { const V = S[k].map((q) => q[0]); return `${num(Math.min(...V), 2)}–${num(Math.max(...V), 2)}`; };
    return [[
      card('sky', cap(L, t.sky.t, 'd'), runs([{ name: t.sky.evap, v: F.EVAP, text: `${num(F.EVAP)} ${u.mm}`, cls: 'hot' }, { name: t.sky.rain, v: F.RAIN, text: `${num(F.RAIN)} ${u.mm}`, cls: 'water' }]), text(L, t.sky.s(num(net), num(Math.round(m3 / 500) * 500), num(l, 1)))),
      card('flow', cap(L, t.flow.t, 'm'), runs([{ name: t.flow.need, v: F.NEED, text: `${F.NEED} ${u.ls}` }, { name: t.flow.loss, v: l, text: `${num(l, 1)} ${u.ls}`, cls: 'hot' }, { name: say(L, t.flow.chan), v: F.CHANNEL, text: `≈${F.CHANNEL} ${u.ls}`, cls: 'water' }, { name: say(L, t.flow.n1), v: 0.06, text: `${sp('n1')} ${u.ls}`, cls: 'water' }, { name: say(L, t.flow.n3), v: 0.035, text: `${sp('n3')} ${u.ls}`, cls: 'water' }]), note(t.flow.s)),
      card('springs', cap(L, t.springs.t, 'm'), el('p', { class: 'sub' }, t.springs.s), ['n1', 'n3'].map((k) => el('div', { class: 'spr' }, place(L, k, k.toUpperCase()), S[k].map(([v, c], i) => el('div', { title: `${F.DAYS[i]}: ${num(v, 2)} ${u.ls}, ${c}°C`, style: `--h:${(v / 0.07).toFixed(2)};--k:${i}` }, el('b', {}, num(v, 2)), el('i', {}))))), el('div', { class: 'spr ax2' }, el('span', {}), F.DAYS.map((d) => el('span', {}, d)))),
    ], [
      card('causes', cap(L, t.causes.t, 'd'), el('ol', { class: 'why' }, t.causes.list.map(([i, h, s]) => el('li', {}, icon(i, 18), el('div', {}, el('b', {}, h), text(L, s, '')))))),
      card('pipes', cap(L, t.pipes.t, 'd'), text(L, t.pipes.s), el('div', { class: 'four4' }, [1, 2, 3, 4].map((n) => el('button', { type: 'button', class: n === 4 ? 'ok' : 'no', onclick: () => L.go(`c${n}`), onpointerenter: () => L.peek(`c${n}`) }, el('b', {}, `N${n}`), el('span', {}, n === 4 ? t.pipes.ok : t.pipes.lost))))),
      card('climate', cap(L, t.climate.t, 'd'), el('p', { class: 'sub' }, t.climate.p), ['rain', 'temp'].map((k) => [el('p', { class: 'sm' }, t.climate[k]), F.CLIMATE[k].map(([w, a, b]) => el('div', { class: 'pair' }, el('span', {}, t.climate[w]), el('b', {}, num(a, 1)), el('i', { class: k }), el('b', {}, num(b, 1)), el('em', {}, `${b > a ? '+' : '−'}${num(Math.abs(b - a), 1)}`)))])),
    ]];
  },
  back(L) {
    const { t } = L, V = { bad: 'close', part: 'plus', good: 'drop', best: 'star' };
    return [[levelCard(L), fillCard(L),
      card('advice', cap(L, t.advice.t, 'r'), el('ul', { class: 'dots' }, t.advice.list.map((s) => el('li', {}, say(L, s))))),
    ], [
      card('ways2', cap(L, t.ways.t, 'd'), t.ways.list.map(([k, h, s], i) => el('details', { class: `opt w-${k}`, name: 'opt', open: k === 'best' }, el('summary', {}, el('em', {}, String(i + 1)), el('b', {}, h), el('span', {}, icon(V[k], 13), t.ways[k])), text(L, s)))),
      card('plan', cap(L, t.plan.t, 'r'), el('ul', { class: 'ways-in' }, Object.entries(t.plan.key).map(([k, s]) => el('li', { class: `in-${k}` }, el('span', {}, say(L, s))))), el('ol', { class: 'steps' }, t.plan.list.map((s) => el('li', {}, say(L, s)))), note(t.plan.n)),
      card('done', cap(L, t.done.t, 'n'), el('ol', { class: 'tl' }, t.done.list.map(([y, s, src]) => el('li', {}, el('b', {}, y), text(L, s, ''), srcLine(L.app, src)))), el('p', { class: 'say open' }, t.done.no)),
    ]];
  },
  water(L) {
    const { t } = L, { u } = t;
    return [[
      card('salt', cap(L, t.salt.t, 'a'), count(8.42, 1, { unit: u.gl }), el('p', { class: 'sub' }, t.salt.now), runs(F.SALT.map(([k, v]) => ({ name: t.salt[k], v, text: num(v, 2), cls: k === 'lake' ? 'water on' : k === 'limit' ? 'lim' : k === 'ocean' || k === 'caspian' ? 'far' : k === 'was' ? 'water was' : 'water' }))), note(t.salt.s), srcLine(L.app, ['lab_lake', 'gamma_lake'])),
      overCard(L),
      card('coli', cap(L, t.coli.t, 'm'), runs([...F.COLI.map(([d, v]) => ({ name: d, v, text: num(v), cls: v > F.LIMIT.coli ? 'hot' : 'water' }))], 15000, F.LIMIT.coli), note(t.coli.s)),
    ], [
      labCard(L), pointsCard(L), greenCard(L),
    ]];
  },
  life(L) {
    const { t, app } = L, B = F.BIRDS, birds = app.facts.species?.list.filter((q) => q.group === 'bird') || [], both = B.seen.filter((b) => birds.some((q) => q.sci === b[2])).length;
    return [[
      card('birds', cap(L, t.birds.t, 'm'), duo([count(B.seen.length), t.birds.seen], [count(B.all), t.birds.all]), el('div', { class: 'flock', role: 'img', 'aria-label': `${B.seen.length} / ${B.all}` }, Array.from({ length: B.all }, (_, i) => el('i', { class: i < B.seen.length ? 'on' : '', style: `--k:${i}` }))), el('ul', { class: 'keys two' }, B.kinds.map(([k, v]) => el('li', {}, el('span', {}, t.birds.kinds[k]), el('b', {}, num(v)))))),
      card('seen', cap(L, t.birds.list), el('div', { class: 'chips' }, B.seen.map((b) => el('span', { title: b[2] }, b[app.ka ? 0 : 1]))), note(t.birds.s), birds.length ? note(t.birds.open(num(birds.length), both)) : null, srcLine(app, ['gamma_lake', 'gbif'])),
    ], [
      card('reeds', cap(L, t.reeds.t, 'r'), text(L, t.reeds.now), text(L, t.reeds.s), el('div', { class: 'pre' }, btn(t.reeds.go, () => L.go('reeds'), { icon: 'leaf', text: 1, size: 15 }))),
      card('fish', cap(L, t.fish.t, 'd'), el('p', { class: 'sm' }, t.fish.did), el('div', { class: 'chips new' }, t.fish.new.map((f) => el('span', {}, f))), note(t.fish.now), srcLine(app, ['palitra25_lake']), el('p', { class: 'sm' }, t.fish.have), el('div', { class: 'chips' }, t.fish.list.map((f) => el('span', {}, f))), el('p', { class: 'sm' }, t.fish.add), el('div', { class: 'chips' }, t.fish.more.map((f) => el('span', {}, f))), note(t.fish.s)),
      card('beasts', cap(L, t.beasts.t, 'd'), el('p', { class: 'sub' }, t.beasts.s), rows(t.beasts.list)),
      card('harm', cap(L, t.harm.t, 'd'), el('ul', { class: 'dots' }, t.harm.list.map((s) => el('li', {}, say(L, s))))),
    ]];
  },
  folk(L) {
    const { t, app } = L, K = t.folk, P = K.press;
    return [[
      card('group', cap(L, K.t, 'l'), text(L, K.s), note(K.n)),
      card('deeds', cap(L, K.did.t, 'n'), el('ol', { class: 'why' }, K.did.list.map(([i, h, s, src]) => el('li', {}, icon(i, 18), el('div', {}, el('b', {}, say(L, h)), text(L, s, ''), srcLine(app, src)))))),
      card('left', cap(L, K.left.t, 'n'), el('ul', { class: 'dots' }, K.left.list.map((s) => el('li', {}, say(L, s)))), srcLine(app, K.left.src)),
    ], [
      card('path', cap(L, K.path.t, 'n'), story(L, K.path.list)),
      card('press', cap(L, P.t), el('p', { class: 'sub' }, P.s(P.list.length)), el('ul', { class: 'air' }, P.list.map(([i, day, who, title, k]) => el('li', {}, el('a', { href: app.sources[k].url, target: '_blank', rel: 'noopener', title: P.kinds[i] }, icon(i, 15), el('span', {}, el('b', {}, title), el('small', {}, `${who}, ${day}`))))))),
    ]];
  },
  from(L) {
    const { t, app } = L, S = [...new Set([...t.story.list, ...t.done.list, ...t.folk.path.list, ...t.folk.did.list.map((q) => q.slice(1)), ['', '', ['rferl_lake', 'sentinel_lake']]].flatMap((q) => q[2]))].map((k) => app.sources[k]).filter((q) => q?.url);
    return [[
      card('cite', cap(L, t.cite.t), el('p', { class: 'ti' }, t.cite.title), el('p', { class: 'sub' }, t.cite.by), note(t.cite.s)),
      card('cite', cap(L, t.cite.lab.t), el('p', { class: 'ti' }, t.cite.lab.title), el('p', { class: 'sub' }, t.cite.lab.by), note(t.cite.lab.s)),
      card('method', cap(L, t.method.t, 'o'), el('ul', { class: 'dots' }, t.method.list.map((s) => el('li', {}, s)))),
      card('where', cap(L, t.where.t), el('div', { class: 'chips go' }, Object.keys(PLACES).map((k) => place(L, k, L.nm(k))))),
    ], [
      card('clash', cap(L, t.clash.t, 'o'), el('p', { class: 'sub' }, t.clash.s), el('dl', { class: 'dif' }, t.clash.list.map(([h, s]) => el('div', {}, el('dt', {}, h), el('dd', {}, say(L, s)))))),
      card('else', cap(L, t.cite.more), el('ul', { class: 'dots' }, S.map((q) => el('li', {}, link(q.url, q.title))))),
    ]];
  },
};
const hero = (L) => { const { t, app } = L, all = btn(t.all, () => { L.go('lake'); L.pulse.set(null); L.focus(); }, { icon: 'drop', text: 1, class: 'allb', size: 14 }), nav = el('div', { class: 'tabs', role: 'group', 'aria-label': t.parts }, TABS.map(([k, i]) => el('button', { type: 'button', 'data-tab': k, 'aria-pressed': String(k === L.tab), onclick: () => L.open(k) }, icon(i, 17), el('span', {}, t.tabs[k], k === 'folk' ? el('small', {}, t.folk.sub) : null)))); all.hidden = !L.place; L.onhero = () => { all.hidden = !L.place; }; return card('hero lake', el('div', { class: 'hh' }, el('span', {}), all, btn(app.t.close, () => app.select(null), { icon: 'close', class: 'rb shut', size: 17 })), el('div', { class: 'ln' }, el('h2', {}, t.name)), el('p', { class: 'sub' }, t.lead), nav); };
/** Both columns for the part that is open */
export function columns(L) { L.onplace = L.onyear = L.onplay = null; const [a, b] = PART[L.tab](L); return order([hero(L), ...a], b); }
/** Another part: the head stays where it is, the other cards make way and the new ones rise */
export function refresh(L) {
  const { ui } = L.app, two = !ui.hub.hidden && ui.hub.querySelector('.col.a .hero.lake') && ui.hub, root = two || ui.body.querySelector('.hub.one'); if (!root) return; L.onplace = L.onyear = L.onplay = null; const [a, b] = PART[L.tab](L), H = root.querySelector('.hero'); for (const q of H.querySelectorAll('[data-tab]')) q.setAttribute('aria-pressed', String(q.dataset.tab === L.tab)); order(a, b); while (H.nextSibling) H.nextSibling.remove();
  if (two) { H.parentNode.append(...a); H.parentNode.scrollTo({ top: 0 }); const c = root.querySelector('.col.b'); c.replaceChildren(...b); c.scrollTop = 0; } else { root.append(...a, ...b); const y = H.querySelector('.tabs').getBoundingClientRect().top - ui.body.getBoundingClientRect().top + ui.body.scrollTop - 12; ui.body.scrollTop = Math.min(ui.body.scrollTop, y); } runUp(root);
}
