// How Gldani grew and what comes next: a year for every building, the year slider, planned and unfinished blocks.
import { el, clamp, hash } from '../util.js';
import { h, item, note, num, icon, btn, check } from './bits.js';
import { timeline, srcLine } from './cards.js';
import { svg } from './icons.js';
import { PLOT } from './maps.js';
import { MARK } from './labels.js';

export const Y0 = 1968, Y1 = 2032, STATE = { building: '#ffb22e', permit: '#d9572b', planned: '#d0558f', stopped: '#8f9a9f', done: '#3f9f8c' };
/** Colours of the buildings by the year they were built: first year and colour */
export const YEARS = [[1960, '#5a3d6e'], [1970, '#8c4a7a'], [1975, '#c0586a'], [1980, '#e08650'], [1986, '#eeb94f'], [1992, '#8fbf6a'], [2005, '#3f9f8c'], [2015, '#2a6f9e']];
export const era = (y) => { let j = 0; while (j < YEARS.length - 1 && y >= YEARS[j + 1][0]) j++; return j; };
/** Where the slider stands on the page: with the plans in Construction, up to now and in the colours of the map in Analysis */
export const yearly = (s) => !!s.tour || s.mode === 'build' || (s.mode === 'layers' && s.paint === 'year'), lastYear = (s) => (s.mode === 'build' ? Y1 : Math.ceil(today()));
const real = (b) => b.kind === 1 || b.info?.y0 != null, rising = (b) => b.info?.status === 'building'; // rising: stands on the map as a site, not yet a finished block

/** Gives every building a year to appear in. Known ranges are filled evenly; the rest of a microdistrict follows its blocks; older houses stand from the start. */
export function prepareGrowth(app) {
  const L = app.w.model.list, M = app.d.md.map((m) => app.facts.microdistricts[m.ka]?.built || null), n = { exact: 0, range: 0, area: 0, rising: 0 }; for (const b of L) { const f = b.info, r = hash(b.id * 31 + 7); b.known = f?.y0 != null; if (b.known) { const a = f.y0, z = f.y1 ?? a; b.yr = rising(b) ? z + r * 0.9 : a + r * (z - a + 1) * 0.96; if (real(b)) rising(b) ? n.rising++ : z - a < 2 ? n.exact++ : n.range++; } else if (b.md && M[b.md - 1] && b.kind !== 2) { const [a, z] = M[b.md - 1]; b.yr = a + 0.8 + r * (z - a + 1.6); if (real(b)) n.area++; } else b.yr = b.model?.year || 0; }
  const H = (app.bars = Array.from({ length: Y1 - Y0 + 1 }, () => [0, 0])); for (const b of L) if (real(b) && b.yr && !rising(b)) { const a = b.info?.y0 ?? Math.floor(b.yr), z = b.info?.y1 ?? a; for (let y = a; y <= z; y++) if (H[y - Y0]) H[y - Y0][0] += 1 / (z - a + 1); }
  for (const p of app.projects) { const y = Math.floor(parseFloat(p.finish)); if (y && H[y - Y0] && p.status !== 'done' && !p.out) H[y - Y0][1] += Math.max(p.buildings?.length || 1, 1); } app.growthN = n; app.w.city.years((b) => b.yr); app.md0 = M.map((q) => q?.[0] || 0);
}
export const today = () => new Date().getFullYear() + new Date().getMonth() / 12;
/** Blocks and flats that stand in a year */
export const standing = (app, y) => { let b = 0, f = 0; for (const q of app.w.model.list) if (real(q) && !(rising(q) && y <= today()) && q.yr && q.yr <= y) { b++; f += q.info?.flats || 0; } return { b, f }; };

function bars(app, c) {
  const W = c.clientWidth, H = c.clientHeight; if (!W) return; const k = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } const g = c.getContext('2d'), S = getComputedStyle(c), ink = S.getPropertyValue('--ink2'), y = app.s.year, tint = app.s.mode !== 'build', end = lastYear(app.s), B = tint ? app.bars.slice(0, end - Y0 + 1).map((q) => [q[0], 0]) : app.bars, mx = Math.max(...B.map((q) => q[0] + q[1])), n = B.length, X = (i) => 10 + (i / (n - 1)) * (W - 20), bw = Math.max(((W - 20) / (n - 1)) * 0.72, 1.5), base = H - 16; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const blue = S.getPropertyValue('--bar') || '#1d4f91'; B.forEach(([a, p], i) => { const on = Y0 + i <= y, q = (v) => (v / mx) * (base - 8); if (a > 0) { g.globalAlpha = on ? 1 : 0.28; g.fillStyle = tint ? YEARS[era(Y0 + i)][1] : blue; g.fillRect(X(i) - bw / 2, base - Math.max(q(a), 1), bw, Math.max(q(a), 1)); } if (p > 0) { g.globalAlpha = 1; g.fillStyle = '#f0b04a'; g.fillRect(X(i) - bw / 2, base - q(a) - Math.max(q(p), 2.5), bw, Math.max(q(p), 2.5)); } }); g.globalAlpha = 1; g.fillStyle = ink; g.font = '500 11px "Google Sans"'; g.textAlign = 'center'; for (let t = 1970; t <= end; t += 10) g.fillText(t, X(t - Y0), H - 3); g.fillRect(8, base, W - 16, 1); g.fillStyle = S.getPropertyValue('--hot'); const x = X(clamp(y, Y0, end) - Y0); g.fillRect(x - 0.75, 6, 1.5, base - 6); g.beginPath(); g.arc(x, 5, 3.5, 0, 7); g.fill();
}

/** The year, a button that plays the years since 1968, how many blocks and flats stood, the bars and the slider */
export function yearPart(app) {
  const { s } = app, g = app.t.g, { ref } = app.ui; ref.gy = el('b', { class: 'gy' }); ref.gs = el('p', { class: 'gs' }); ref.gt = null; ref.gp = el('button', { type: 'button', class: 'btn main gp', onclick: () => app.playYears() }); ref.gc = el('canvas', { class: 'gbars', 'aria-hidden': 'true' }); ref.gr = el('input', { type: 'range', min: String(Y0), max: String(lastYear(s)), step: '0.25', value: String(s.year), 'aria-label': g.slider, oninput: (e) => { s.yplay = false; app.setYear(+e.target.value); } }); requestAnimationFrame(() => growthTick(app, true));
  return [el('div', { class: 'gh2' }, ref.gy, ref.gp), ref.gs, ref.gc, ref.gr];
}

export function growthPanel(app) {
  const { t, s, ref } = { t: app.t, s: app.s, ref: app.ui.ref }, g = t.g, P = app.projects, soon = P.filter((p) => MARK[p.status]).sort((a, b) => (a.x == null) - (b.x == null) || a.status.localeCompare(b.status) || app.nm(a).localeCompare(app.nm(b), 'ka')), open = P.filter((p) => p.status !== 'done' && !MARK[p.status]), done = P.filter((p) => p.status === 'done'); const years = yearPart(app); ref.gt = el('div', { class: 'gtl' });
  const row = (p) => item({ lead: el('span', { class: 'bd pj', style: `--c:${STATE[p.status]}` }, icon(MARK[p.status] || 'crane', 18)), title: app.nm(p), sub: [g.state[p.status], p.floors && `${num(p.floors)} ${t.m.fl}`, p.finish && g.till(p.finish.slice(0, 4)), MARK[p.status] && p.apps && g.applied(p.apps[0][1].split('-').slice(0, 2).reverse().join('.')), p.x == null && g.noMark].filter(Boolean).join(', '), go: () => app.select({ kind: 'build', id: p.id }, true) }), n = app.growthN;
  const A = app.areas, room = A.filter((a) => a.kind === 'room'), plan = A.filter((a) => a.kind !== 'room'), seen = app.seen, W = app.watch, day = (d) => d.split('-').reverse().join('.'), sw = (k, c) => el('div', { class: 'sw', style: `--c:${c}` }, check(g.show[k], s.show[k], (on) => { s.show[k] = on; app.paint.apply(); }));
  const long = (k, L, row, max = 5) => { const all = s.more?.[k], cut = L.length > max + 1 && !all; return el('div', { class: 'list' }, (cut ? L.slice(0, max) : L).map(row), L.length > max + 1 ? btn(cut ? g.all(num(L.length)) : g.less, () => { (s.more ??= {})[k] = !all; app.ui.panel(); }, { class: 'lk' }) : null); };
  return [years, ref.gt, h(g.onMap), el('div', { class: 'sws' }, sw('work', STATE.building), sw('room', PLOT.room), sw('plan', PLOT.reserve), sw('seen', SEEN)),
    soon.length ? [h(g.soon, el('em', {}, num(soon.length))), long('soon', soon, row, 8), note(g.soonNote)] : null, open.length ? [h(g.open, el('em', {}, num(open.length))), long('open', open, row, 7)] : null, done.length ? [h(g.done, el('em', {}, num(done.length))), el('div', { class: 'list' }, done.map(row))] : null,
    h(g.roomH, el('em', {}, num(room.length))), el('div', { class: 'list' }, room.map((a) => areaRow(app, a))), note(g.roomNote), h(g.planH), el('div', { class: 'list' }, plan.map((a) => areaRow(app, a)), item({ lead: el('span', { class: 'bd pj', style: '--c:#5f6b70' }, icon('layers', 18)), title: g.zones, end: icon('chevron', 16), go: () => { app.s.tab = 0; app.mode('layers'); app.setLayer('zoning'); } })),
    h(g.seenH, el('em', {}, num(seen.length))), long('seen', seen, (q) => seenRow(app, q), 4), note(g.seenNote), W ? note(g.checked(day(W.updated), day(W.picture))) : null, W?.newer ? el('p', { class: 'warn' }, g.newPlan) : null,
    el('details', { class: 'more' }, el('summary', {}, g.how), note(g.known(n.exact, n.range, n.area)), note(g.rest), note(g.ground), note(app.ka ? app.D.construction.limits_ka : app.D.construction.limits_en)), srcLine(app, ['tas', 'landsat_mss', 'sentinel2', 'genplan', 'osm'])];
}
export const SEEN = '#6d5fb5';
const ha = (app, m2) => (m2 >= 10000 ? `${num(m2 / 1e4, m2 < 1e5 ? 1 : 0)} ${app.t.m.ha}` : `${num(m2)} ${app.ka ? 'მ²' : 'm²'}`);
export const areaName = (app, a) => app.nm(a) || `${app.t.g.plot}, ${ha(app, a.area_m2)}`;
const zoneText = (app, z) => { const q = app.zones[z]; return q ? `${q.mark}${q.k2 ? `, ${app.t.g.k2} ${num(q.k2, 1)}` : ''}` : app.t.g.zoneNo; };
const areaRow = (app, a) => item({ lead: el('span', { class: 'bd pj', style: `--c:${PLOT[a.kind]}` }, icon('plan', 18)), title: areaName(app, a), sub: [a.kind === 'room' ? null : ha(app, a.area_m2), a.zone && zoneText(app, a.zone)].filter(Boolean).join(', '), go: () => app.select({ kind: 'area', id: a.id }, true) });
export const seenKind = (app, q) => app.t.g.seenIt[q.osm ? 'osm' : q.first ? 'watch' : q.tall ? 'tall' : 'ground'];
const seenRow = (app, q) => item({ lead: el('span', { class: 'bd pj', style: `--c:${SEEN}` }, icon('eyeOpen', 18)), title: seenKind(app, q), sub: [q.area_m2 && ha(app, q.area_m2), q.year ? app.t.g.seenY(q.year) : null, q.zone && app.zones[q.zone]?.mark].filter(Boolean).join(', '), go: () => app.select({ kind: 'seen', id: q.id }, true) });
export { ha as areaText, zoneText };

/** The weekly check of satellite pictures and OpenStreetMap: what is not in the list yet joins the marks on the map. Without the file the panel works as before */
export async function loadWatch(app) {
  if (app.watchAsked) return; app.watchAsked = true; try {
    const r = await fetch('https://raw.githubusercontent.com/irakli-research/gldani-map/data/watch.json'); if (!r.ok) return; const w = await r.json(), far = (x, y) => ![...app.seen, ...app.projects].some((q) => Math.hypot(q.x - x, q.y - y) < 70), add = (id, at, o) => { const [x, y] = app.geo.toBoard(...at); if (app.d.inside(x, y) && far(x, y)) app.seen.push({ id, x, y, ...o }); };
    for (const f of w.finds || []) if (!f.known) add(f.id, f.at, { area_m2: f.area_m2, first: f.first_seen, picture: f.picture, zone: f.zone, blocks: f.blocks_allowed, src: ['sentinel2'] }); for (const [id, f] of Object.entries(w.osm?.items || {})) if (!f.known && (f.status === 'planned' || f.status === 'building')) { const [x, y] = app.geo.toBoard(...f.at), b = app.w.model.grid.at(x, y); add(id, f.at, { osm: id, b: b?.id, floors: f.floors, zone: f.zone, blocks: f.blocks_allowed, src: ['osm'] }); }
    app.watch = { updated: w.updated, picture: w.sources?.satellite?.picture || w.updated, newer: w.plan?.publication > w.plan?.mapped_publication }; if (app.s.mode === 'build' && !app.s.sel) { app.ui.panel(); app.need = true; }
  } catch { /* the weekly file is an extra */ }
}
/** Refreshes what depends on the year, a few times a second while it plays */
export function growthTick(app, force) {
  const r = app.ui.ref, s = app.s, g = app.t.g; if (!r.gy?.isConnected) return; const Y = Math.floor(s.year); r.gy.textContent = Y; const q = standing(app, s.year), future = s.year > today() + 0.2; r.gs.textContent = future ? g.future : g.stand(num(q.b), num(q.f)); r.gr.value = s.year; r.gr.setAttribute('aria-valuetext', String(Y)); r.gr.style.setProperty('--f', `${clamp((s.year - Y0) / (lastYear(s) - Y0)) * 100}%`); bars(app, r.gc); const pk = s.yplay ? 'pause' : 'play'; if (r.gpk !== pk || force) { r.gpk = pk; r.gp.innerHTML = svg(pk, 18) + `<span>${s.yplay ? g.stop : g.play}</span>`; }
  if (!r.gt) return; const L = app.facts.timeline.filter((e) => +String(e.year).slice(0, 4) <= Y).slice(-2).reverse(), k = L.map((e) => e.year + e.en).join(); if (r.gk !== k || force) { r.gk = k; r.gt.replaceChildren(timeline(app, L)); }
}
/** The volumes for planned and unfinished blocks: only where the outline and the number of floors are known */
export const ghosts = (app) => (app.s.show.work ? app.projects : []).filter((p) => p.status !== 'done' && p.status !== 'stopped').flatMap((p) => [...(p.parts || []), ...(p.floors ? (p.b || []).map((i) => ({ ring: app.w.model.list[i].rings[0].map((q) => [q[0], q[1]]), floors: p.floors })) : [])].filter((q) => q.floors).map((q) => ({ ring: q.ring, z: Math.min(...q.ring.map(([x, y]) => app.d.ground(x, y))) - 0.5, h: q.floors * 3.05 + 1, color: STATE[p.status] })));
/** What the panel lays on the ground */
export const plots = (app) => { const { s } = app, on = (k, id) => s.sel?.kind === k && s.sel.id === id; return [...(s.show.plan ? app.areas.filter((a) => a.kind !== 'room') : []), ...(s.show.room ? app.areas.filter((a) => a.kind === 'room') : []), ...(s.show.work ? app.projects.filter((p) => p.ring && p.status !== 'done').map((p) => ({ ...p, kind: 'work', color: STATE[p.status] })) : [])].map((a) => ({ ...a, on: on(a.kind === 'work' ? 'build' : 'area', a.id) })); };
