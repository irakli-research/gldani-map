// How Gldani grew and what comes next: a year for every building, the year slider, planned and unfinished blocks.
import { el, clamp, hash } from '../util.js';
import { h, item, note, num, icon } from './bits.js';
import { timeline, srcLine } from './cards.js';
import { svg } from './icons.js';

export const Y0 = 1968, Y1 = 2032, STATE = { building: '#ffb22e', permit: '#e8963a', planned: '#e8963a', stopped: '#8f9a9f', done: '#3f9f8c' };
const real = (b) => b.kind === 1 || b.info?.y0 != null;

/** Gives every building a year to appear in. Known ranges are filled evenly; the rest of a microdistrict follows its blocks; older houses stand from the start. */
export function prepareGrowth(app) {
  const L = app.w.model.list, M = app.d.md.map((m) => app.facts.microdistricts[m.ka]?.built || null), n = { exact: 0, range: 0, area: 0 }; for (const b of L) { const f = b.info, r = hash(b.id * 31 + 7); b.known = f?.y0 != null; if (b.known) { const a = f.y0, z = f.y1 ?? a; b.yr = a + r * (z - a + 1) * 0.96; if (real(b)) z - a < 2 ? n.exact++ : n.range++; } else if (b.md && M[b.md - 1] && b.kind !== 2) { const [a, z] = M[b.md - 1]; b.yr = a + 0.8 + r * (z - a + 1.6); if (real(b)) n.area++; } else b.yr = b.model?.year || 0; }
  const H = (app.bars = Array.from({ length: Y1 - Y0 + 1 }, () => [0, 0])); for (const b of L) if (real(b) && b.yr) { const a = b.info?.y0 ?? Math.floor(b.yr), z = b.info?.y1 ?? a; for (let y = a; y <= z; y++) if (H[y - Y0]) H[y - Y0][0] += 1 / (z - a + 1); }
  for (const p of app.projects) { const y = Math.floor(parseFloat(p.finish)); if (y && H[y - Y0] && p.status !== 'done') H[y - Y0][1] += Math.max(p.buildings?.length || 1, 1); } app.growthN = n; app.w.city.years((b) => b.yr); app.md0 = M.map((q) => q?.[0] || 0);
}
export const today = () => new Date().getFullYear() + new Date().getMonth() / 12;
/** Blocks and flats that stand in a year */
export const standing = (app, y) => { let b = 0, f = 0; for (const q of app.w.model.list) if (real(q) && q.yr && q.yr <= y) { b++; f += q.info?.flats || 0; } return { b, f }; };

function bars(app, c) {
  const W = c.clientWidth, H = c.clientHeight; if (!W) return; const k = Math.min(devicePixelRatio || 1, 2); if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } const g = c.getContext('2d'), S = getComputedStyle(c), ink = S.getPropertyValue('--ink2'), y = app.s.year, B = app.bars, mx = Math.max(...B.map((q) => q[0] + q[1])), n = B.length, X = (i) => 10 + (i / (n - 1)) * (W - 20), bw = Math.max(((W - 20) / (n - 1)) * 0.72, 1.5), base = H - 16; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H);
  const blue = S.getPropertyValue('--bar') || '#1d4f91'; B.forEach(([a, p], i) => { const on = Y0 + i <= y, q = (v) => (v / mx) * (base - 8); if (a > 0) { g.globalAlpha = on ? 1 : 0.28; g.fillStyle = blue; g.fillRect(X(i) - bw / 2, base - Math.max(q(a), 1), bw, Math.max(q(a), 1)); } if (p > 0) { g.globalAlpha = 1; g.fillStyle = '#e8963a'; g.fillRect(X(i) - bw / 2, base - q(a) - Math.max(q(p), 2.5), bw, Math.max(q(p), 2.5)); } }); g.globalAlpha = 1; g.fillStyle = ink; g.font = '500 11px "Noto Sans Georgian"'; g.textAlign = 'center'; for (let t = 1970; t <= Y1; t += 10) g.fillText(t, X(t - Y0), H - 3); g.fillRect(8, base, W - 16, 1); g.fillStyle = '#c8202b'; const x = X(clamp(y, Y0, Y1) - Y0); g.fillRect(x - 0.75, 2, 1.5, base - 2);
}

export function growthPanel(app) {
  const { t, s, ref } = { t: app.t, s: app.s, ref: app.ui.ref }, g = t.g, set = (y) => { s.yplay = false; app.setYear(y); }, P = app.projects, open = P.filter((p) => p.status !== 'done'), done = P.filter((p) => p.status === 'done'); ref.gy = el('b', { class: 'gy' }); ref.gs = el('p', { class: 'gs' }); ref.gt = el('div', { class: 'gtl' }); ref.gp = el('button', { type: 'button', class: 'btn main gp', onclick: () => app.playYears() }); ref.gc = el('canvas', { class: 'gbars', 'aria-hidden': 'true' }); ref.gr = el('input', { type: 'range', min: String(Y0), max: String(Y1), step: '0.25', value: String(s.year), 'aria-label': g.slider, oninput: (e) => set(+e.target.value) }); ref.key = null;
  const row = (p) => item({ lead: el('span', { class: 'bd pj', style: `--c:${STATE[p.status]}` }, icon(p.status === 'planned' ? 'clock' : 'crane', 18)), title: app.nm(p), sub: [g.state[p.status], p.floors && `${num(p.floors)} ${t.m.fl}`, p.finish && g.till(p.finish.slice(0, 4))].filter(Boolean).join(', '), go: () => app.select({ kind: 'build', id: p.id }, true) }), n = app.growthN; requestAnimationFrame(() => growthTick(app, true));
  return [el('div', { class: 'gh2' }, ref.gy, ref.gp), ref.gs, ref.gc, ref.gr, ref.gt, open.length ? [h(g.open, el('em', {}, num(open.length))), el('div', { class: 'list' }, open.map(row))] : null, done.length ? [h(g.done, el('em', {}, num(done.length))), el('div', { class: 'list' }, done.map(row))] : null, el('details', { class: 'more' }, el('summary', {}, g.how), note(g.known(n.exact, n.range, n.area)), note(g.rest), note(g.ground)), srcLine(app, ['landsat_mss', 'sentinel2'])];
}
/** Refreshes what depends on the year, a few times a second while it plays */
export function growthTick(app, force) {
  const r = app.ui.ref, s = app.s, g = app.t.g; if (!r.gy?.isConnected) return; const Y = Math.floor(s.year); r.gy.textContent = Y; const q = standing(app, s.year), future = s.year > today() + 0.2; r.gs.textContent = future ? g.future : g.stand(num(q.b), num(q.f)); r.gr.value = s.year; r.gr.setAttribute('aria-valuetext', String(Y)); r.gr.style.setProperty('--f', `${((s.year - Y0) / (Y1 - Y0)) * 100}%`); bars(app, r.gc); const pk = s.yplay ? 'pause' : 'play'; if (r.gpk !== pk || force) { r.gpk = pk; r.gp.innerHTML = svg(pk, 18) + `<span>${s.yplay ? g.stop : g.play}</span>`; }
  const L = app.facts.timeline.filter((e) => +String(e.year).slice(0, 4) <= Y).slice(-2).reverse(), k = L.map((e) => e.year + e.en).join(); if (r.gk !== k || force) { r.gk = k; r.gt.replaceChildren(timeline(app, L)); }
}
/** The volumes for planned and unfinished blocks */
export const ghosts = (app) => app.projects.filter((p) => p.ring && p.status !== 'done').map((p) => ({ ring: p.ring, z: Math.min(...p.ring.map(([x, y]) => app.d.ground(x, y))) - 0.5, h: p.height_m || (p.floors || 9) * 3.05 + 1, color: STATE[p.status] || '#e8963a' }));
