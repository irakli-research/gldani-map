// The six sheets. Each function returns the content of the left column for one sheet; `app` is the application (main.js).
import { el, clamp } from './util.js';
import { PALETTE, HEIGHT_RAMP, SUN_RAMP } from './engine.js';
import { PLACE, stopSign } from './labels.js';
import { DEPTHS, HAZARD } from './sim/runoff.js';
import { depth } from './sim/storm.js';
import { sunTimes } from './sky.js';
import { SPAN } from './section.js';
import { wxText, when } from './i18n.js';

export const YEARS = [2, 5, 10, 25, 50, 100, 300], HOURS = [0.5, 1, 3, 6];
export const BAL = { soaked: ['#a8742a', '#b5802f'], drained: ['#6a55b8', '#8069cc'], lakes: ['#1d9a7e', '#23a086'], streets: ['#2a5fc4', '#3f74d6'], left: ['#b8568c', '#c4659a'] };
const n0 = (v, d = 0) => (v == null || Number.isNaN(v) ? '–' : (Math.round(v * 10 ** d) / 10 ** d + 0).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d }).replace(/,/g, '\u202f').replace('-', '−'));
export const num = n0;
const dl = (rows) => el('dl', {}, rows.filter(Boolean).map(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));
const seg = (items, cur, pick, label) => el('div', { class: 'seg', role: 'group', 'aria-label': label }, items.map((t, i) => el('button', { type: 'button', 'aria-pressed': String(i === cur), onclick: () => pick(i) }, t)));
const check = (label, on, set) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: on, onchange: (e) => set(e.target.checked) }), el('span', {}, label));
const range = (label, value, min, max, step, text, set) => { const o = el('output', {}, text(value)); return el('label', { class: 'field' }, el('span', {}, el('span', {}, label), o), el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label, 'aria-valuetext': text(value), oninput: (e) => { const v = +e.target.value; o.textContent = text(v); e.target.setAttribute('aria-valuetext', text(v)); set(v); } })); };
const time = (d, lang) => when(d, lang).time;

// ---- what is selected on the map
export function selection(app) {
  const { t, s, data: d } = app, k = s.lang === 'ka', q = s.sel; if (!q) return null; const back = el('button', { class: 'note', type: 'button', onclick: () => app.select(null) }, t.close);
  if (q.type === 'b') { const b = app.model.buildings.list[q.id], nm = b.name ? (k ? b.name[0] : b.name[1] || b.name[0]) : b.num ? (b.kind === 1 ? t.block(b.num) : t.house(b.num)) : t.kind[b.kind], addr = k ? b.st : b.stEn || b.st;
    return el('section', { 'aria-live': 'polite' }, el('p', { class: 'lead' }, nm), el('p', { class: 'note' }, [b.name || b.num ? t.kind[b.kind] : null, addr || null, b.md && !(addr || '').includes('მიკრო') && !/micro/i.test(addr || '') ? t.md(d.md[b.md - 1].ka) : null].filter(Boolean).join(', ')), dl([[t.floors, n0(b.floors)], [t.height, `${b.src === 1 ? '' : '≈ '}${n0(b.h)} ${t.m}`], [t.foot, `${n0(b.area)} ${t.m}²`]]), el('p', { class: 'note' }, t.src[b.src]), el('div', { class: 'row' }, back, el('a', { class: 'note', style: 'margin-left:auto;color:inherit', target: '_blank', rel: 'noopener', href: `https://www.openstreetmap.org/${b.rel ? 'relation' : 'way'}/${b.osm}` }, t.osm))); }
  if (q.type === 'stop') { const p = d.stops[q.id], box = el('div', { class: 'arrivals', 'aria-live': 'polite' }); app.ref.arr = box; return el('section', {}, el('p', { class: 'lead' }, k ? p[1] : p[2] || p[1]), el('p', { class: 'note' }, `${t.stopNo} ${p[0].replace('1:', '')}`), where(app), box, routeChips(app, p[5]), back); }
  if (q.type === 'poi') { const p = d.poi[q.id]; return el('section', {}, el('p', { class: 'lead' }, (k ? p[3] : p[4] || p[3]) || t.cat[p[0]]), el('p', { class: 'note' }, t.cat[p[0]]), p[6] ? el('p', { class: 'num' }, p[6].replace(/;\s*/g, ', ')) : null, back); }
  if (q.type === 'veh') { const r = app.transit.routes.get(q.ref), dir = q.dir || r.dirs[0]; return el('section', {}, el('p', { class: 'lead' }, `${r.mini ? t.mini : t.bus} ${r.ref}`), dir.a ? el('p', {}, `${dir.a} → ${dir.b}`) : null, where(app), back); }
  return null;
}
const where = (app) => (app.ref.where = el('p', { class: 'where', 'aria-live': 'polite' }, whereText(app)));
/** Is the chosen vehicle at a stop, or which vehicles stand at the chosen stop. Follows TTC's latest report, never the preview. */
export function whereText(app) {
  const { t, s, data: d, transit: x } = app, q = s.sel, name = (p) => (s.lang === 'ka' ? p[1] : p[2] || p[1]), now = performance.now(); if (x.sim || !q) return '';
  if (q.type === 'stop') { const r = [...x.v.values()].filter((v) => v.stop === q.id && x.standing(v, now)).map((v) => v.ref); return r.length ? t.standHere([...new Set(r)].join(', ')) : ''; }
  const v = q.type === 'veh' && x.v.get(q.id); if (!v) return ''; if (x.standing(v, now)) return v.stop != null ? t.atStop(name(d.stops[v.stop])) : t.offStop; const n = x.at.get(v.next); return n ? t.moving(name(n)) : t.movingOn;
}
const routeChips = (app, refs) => el('div', { class: 'routes' }, refs.map((r) => { const q = app.transit.routes.get(r); return q && el('button', { type: 'button', style: `--c:var(--${q.mini ? 'mini' : 'bus'})`, 'aria-pressed': String(app.s.route === r), onclick: () => app.setRoute(app.s.route === r ? null : r) }, r); }));

export function arrivals(app, a) { const { t } = app, box = app.ref.arr; if (!box) return; box.replaceChildren(a == null ? el('p', { class: 'note' }, t.arrOff) : !a.length ? el('p', { class: 'note' }, t.noArr) : el('ul', { class: 'arr' }, a.slice(0, 7).map((x) => el('li', { style: `--c:var(--${app.transit.routes.get(String(x.route))?.mini ? 'mini' : 'bus'})` }, el('b', {}, x.route), el('span', {}, x.headsign || ''), el('span', { class: 'num' }, `${x.min} ${t.min}`, x.live ? null : el('small', {}, t.sched)))))); }

// ---- 1 District
export function district(app) {
  const { t, s, data: d } = app, k = s.lang === 'ka', list = el('ul', { class: 'found' });
  const input = el('input', { type: 'search', placeholder: t.search, 'aria-label': t.search, autocomplete: 'off', value: s.query || '', oninput: (e) => { s.query = e.target.value; const r = app.find(s.query); list.replaceChildren(...(s.query.trim() && !r.length ? [el('li', { class: 'note' }, t.none)] : r.map((x) => el('li', {}, el('button', { type: 'button', onclick: () => app.goto(x) }, x.label, x.sub ? el('small', {}, x.sub) : null))))); } });
  const m = s.md ? d.md[s.md - 1] : null, one = (v) => n0(v, 1);
  return [el('div', { class: 'search' }, input, list), selection(app),
    el('section', {}, el('h2', {}, m ? t.md(m.ka) : t.mds), el('div', { class: 'mds' }, d.md.map((q, i) => el('button', { type: 'button', style: `--c:${PALETTE[i + 1]}`, 'aria-pressed': String(s.md === i + 1), 'aria-label': t.md(q.ka), onclick: () => app.setMd(s.md === i + 1 ? 0 : i + 1) }, k ? q.ka : q.en))),
      m && dl([[t.area, `${one(m.ha)} ${t.ha}`], [t.blocks, m.blocks], [t.avg, one(m.floors)], [t.top, `${m.top} ${t.fl}`], [t.k1, `${m.cover}%`], [t.k2, n0(m.far, 2)], [t.tree, `${m.green}%`], [t.trees, `≈ ${n0(Math.round(m.trees / 50) * 50)}`], [t.elev, `${m.zmin}–${m.zmax} ${t.m}`], [t.stops, m.stops], m.school ? [t.school, m.school] : null, m.kindergarten ? [t.kindergarten, m.kindergarten] : null, m.pharmacy ? [t.pharmacy, m.pharmacy] : null, m.grocery ? [t.grocery, m.grocery] : null])),
    el('section', {}, el('h2', {}, t.layers), el('div', { class: 'checks' }, check(t.colours, s.colours, (v) => app.layer('colours', v)), check(t.green, s.green, (v) => app.layer('green', v)), check(t.heights, s.heights, (v) => app.layer('heights', v)), check(t.contours, s.contours, (v) => app.layer('contours', v))), s.heights && el('div', { class: 'legend', style: 'grid-auto-columns:1fr' }, HEIGHT_RAMP.map((c, i) => el('span', { style: `--c:${c}` }, el('i', {}), ['1', '4', '7', '10', '13', '17+'][i])))),
    el('section', {}, el('h2', {}, t.places), el('div', { class: 'chips' }, Object.keys(PLACE).filter((c) => d.poi.some((p) => p[0] === c)).map((c) => el('button', { type: 'button', style: `--c:${PLACE[c]}`, 'aria-pressed': String(s.places.has(c)), onclick: () => app.place(c) }, el('i', {}), t.cat[c])))),
    el('details', {}, el('summary', {}, t.about), el('ul', {}, t.aboutText.map((x) => el('li', {}, x))))];
}

// ---- 2 Transport
const sign = (back, ink) => { const c = el('canvas', { width: '36', height: '36', 'aria-hidden': 'true' }); stopSign(c.getContext('2d'), 18, 18, 16, back, ink, 'transparent'); return c; };
export function transport(app) {
  const { t, s, transit } = app, st = (app.ref.live = el('p', { class: 'status', role: 'status' })), L = transit.list; app.liveText();
  return [st, transit.state === 'off' && el('p', { class: 'note' }, t.offWhy), transit.state !== 'live' && el('section', {}, el('button', { type: 'button', class: 'btn ghost', 'aria-pressed': String(!!transit.sim), onclick: () => app.preview(!transit.sim) }, transit.sim ? t.pause : t.preview), transit.sim && el('p', { class: 'note' }, t.previewNote)), selection(app),
    ...[[t.bus, false, 'bus'], [t.mini, true, 'mini']].map(([h, mini, c]) => el('section', {}, el('h2', {}, h), el('div', { class: 'routes' }, L.filter((r) => r.mini === mini).map((r) => el('button', { type: 'button', style: `--c:var(--${c})`, title: `${r.dirs[0].a} → ${r.dirs[0].b}`, 'aria-pressed': String(s.route === r.ref), onclick: () => app.setRoute(s.route === r.ref ? null : r.ref) }, r.ref))))),
    el('ul', { class: 'signs' }, el('li', {}, sign('#1d2a38', '#fff'), t.signStop), el('li', {}, sign('#f0a81c', '#1d2a38'), t.signBusy)),
    s.route && el('p', { class: 'note' }, [...new Set(transit.routes.get(s.route).dirs.map((q) => `${q.a} → ${q.b}`))].join('; '))];
}

// ---- 3 Weather
export function weather(app) {
  const { t, s, wx } = app; if (!wx.h) return [el('p', {}, t.wxError), el('button', { class: 'btn', type: 'button', onclick: () => app.reloadWx() }, t.retry)];
  const box = (app.ref.wx = el('div', { style: 'display:contents' })); app.weatherText();
  return [box, check(t.windLines, s.wind, (v) => app.layer('wind', v)), el('div', { class: 'slot' })];
}
export function weatherRows(app) {
  const { t, s } = app, w = app.w; if (!w) return []; const b = w.aqi == null ? null : clamp(Math.floor(w.aqi / 20), 0, 5), st = sunTimes(new Date(s.time));
  return [el('div', { class: 'temp' }, el('b', {}, `${n0(w.temp)}°`), el('span', {}, wxText(t, w.code), el('br'), el('span', { class: 'note' }, `${t.feels} ${n0(w.feels)}°`))),
    dl([[t.wind, `${n0(w.wind, 1)} ${t.ms}, ${t.dirs[Math.round(w.windDir / 45) % 8]}`], [t.gust, `${n0(w.gust, 1)} ${t.ms}`], [t.precip, `${n0(w.precip, 1)} ${t.mmh}`], w.snowDepth > 0.004 ? [t.snowd, `${n0(w.snowDepth * 100)} ${t.cm}`] : null, [t.cloud, `${n0(w.cloud)}%`], [t.hum, `${n0(w.hum)}%`], [t.vis, `${n0(w.vis / 1000, w.vis < 9950 ? 1 : 0)} ${t.km}`], [t.sunrise, time(st.rise, s.lang)], [t.sunset, time(st.set, s.lang)]]),
    b != null && el('section', {}, el('h2', {}, t.air), el('p', { class: 'status', style: `--c:${['#3d9a6c', '#7aa63a', '#d3a11f', '#d2652d', '#b32f3f', '#6d2a63'][b]}` }, `${t.aqi[b]}, EAQI ${n0(w.aqi)}`), dl([['PM2.5', `${n0(w.pm25, 1)} µg/m³`], ['PM10', `${n0(w.pm10, 1)} µg/m³`], ['NO₂', `${n0(w.no2, 1)} µg/m³`], ['O₃', `${n0(w.o3)} µg/m³`]]))];
}

// ---- 4 Rainwater
export function water(app) {
  const { t, s } = app, r = s.rain; if (app.hydroError) return [el('p', {}, t.noGpu)]; const run = app.sim && s.running, begun = app.sim && app.sim.t > 0, done = begun && app.sim.t >= app.sim.end - 1, night = document.documentElement.classList.contains('night') ? 1 : 0;
  const mm = () => `${n0(depth(YEARS[r.T], HOURS[r.D]))} ${t.mm}`, dur = (h) => (h < 1 ? `${h * 60} ${t.mi}` : `${h} ${t.hr}`), change = (o) => { Object.assign(r, o); app.stopRain(); };
  const amount = el('b', { style: 'font-weight:260;font-stretch:70%;font-size:44px;line-height:1' }, mm());
  app.ref.bal = el('div', { style: 'display:contents' }); app.ref.probe = el('p', { class: 'note', 'aria-live': 'polite' }, t.probe);
  const out = [el('section', {}, el('div', { class: 'temp' }, amount, el('span', { class: 'note' }, dur(HOURS[r.D]))), range(t.storm, r.T, 0, YEARS.length - 1, 1, (i) => t.once(YEARS[i]), (i) => { r.T = i; amount.textContent = mm(); app.stopRain(true); }), el('div', { class: 'field' }, el('span', {}, t.dur), seg(HOURS.map(dur), r.D, (i) => change({ D: i }), t.dur)), el('div', { class: 'field' }, el('span', {}, t.soil), seg(t.soils, r.amc - 1, (i) => change({ amc: i + 1 }), t.soil)), range(t.drains, r.drain, 0, 100, 10, (v) => `${v}%`, (v) => { r.drain = v; app.stopRain(true); })),
    el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', disabled: done, onclick: () => app.rain(!run) }, run ? t.pause : begun ? t.cont : t.start), begun && el('button', { class: 'btn ghost', type: 'button', onclick: () => app.stopRain() }, t.again)),
    begun && seg(t.view, r.view, (i) => { r.view = i; app.runoff.u.uMode.value = i; app.render(); }, t.depth),
    el('section', {}, r.view === 2 ? el('div', { class: 'legend list' }, HAZARD.map(([, c], i) => el('span', { style: `--c:${c}` }, el('i', {}), t.hz[i]))) : [el('h2', {}, t.depth), el('div', { class: 'legend' }, DEPTHS.map(([v, c]) => el('span', { style: `--c:${c}` }, el('i', {}), v < 1 ? `${v * 100} ${t.cm}` : `${v} ${t.m}+`)))], app.ref.probe), app.ref.bal, el('details', {}, el('summary', {}, t.how), el('p', {}, t.howWater))]; void night; return out;
}
export function balance(app, b) {
  const { t } = app, dark = document.documentElement.classList.contains('night') ? 1 : 0, tot = Object.keys(BAL).reduce((a, k) => a + Math.max(b[k], 0), 0) || 1, sec = Math.round(app.sim.t), hm = `${Math.floor(sec / 3600)}:${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}`;
  app.ref.bal?.replaceChildren(el('section', {}, el('dl', {}, el('dt', {}, t.clock), el('dd', {}, hm)), el('h2', {}, t.where), el('div', { class: 'stack', 'aria-hidden': 'true' }, Object.keys(BAL).map((k) => el('i', { style: `--c:${BAL[k][dark]};flex-grow:${(Math.max(b[k], 0) / tot).toFixed(4)}` }))), el('ul', { class: 'balance' }, Object.keys(BAL).map((k) => el('li', { style: `--c:${BAL[k][dark]}` }, el('i', {}), el('span', {}, t.bal[k]), el('b', {}, `${n0(Math.round(b[k] / 100) * 100)} ${t.m3}`))))));
}

// ---- 5 Sun and shade
export function sun(app) {
  const { t, s } = app; app.ref.sun = el('p', { class: 'note', 'aria-live': 'polite' }, t.sunNote);
  return [el('section', {}, check(t.sunOn, s.study, (v) => app.study(v)), seg(t.dates, s.day, (i) => { s.day = i; app.study(true); }, t.sunOn)), s.study && el('section', {}, el('h2', {}, t.sunHours), el('div', { class: 'legend' }, SUN_RAMP.map((c, i) => el('span', { style: `--c:${c}` }, el('i', {}), ['0', '2.4', '4.8', '7.2', '9.6', '12+'][i]))), app.ref.sun), el('button', { class: 'btn ghost', type: 'button', onclick: () => app.playDay() }, s.playing ? t.pause : t.play), el('div', { class: 'slot' })];
}

// ---- 6 Section
export function section(app) {
  const { t, s } = app, c = s.cut, sp = SPAN[c.dir], top = app.cutData?.top; app.ref.cut = el('p', { class: 'note' });
  if (top) app.ref.cut.textContent = `${t.secMax}: ${n0(top.h)} ${t.m}, ${top.floors} ${t.fl}`;
  return [seg([t.along, t.across], c.dir === 'along' ? 0 : 1, (i) => { c.dir = i ? 'across' : 'along'; c.pos = i ? -300 : 330; app.updateCut(); app.render(); }, t.sheets[5]), range(t.secPos, c.pos, sp[2] + 20, sp[3] - 20, 5, (v) => `${n0(v - sp[2])} ${t.m}`, (v) => { c.pos = v; app.updateCut(); }), app.ref.cut, (app.ref.cutK = el('p', { class: 'note' }, app.cutMap ? t.secNote(n0(app.cutMap.k, 1)) : ''))];
}
