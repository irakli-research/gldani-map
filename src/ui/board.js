// Dashboards: what the parts of one look like and how they arrive. A dashboard is a set of cards that rise one after the other from below,
// in two columns on both sides of the place in focus, or one below the other in the panel where there is no room for that.
// To give something a dashboard, write a function (app, sel) => columns(left, right) and name it in boards.js.
import { el, clamp } from '../util.js';
import { num } from './bits.js';

/** A card of a dashboard. cls: a name for its own styles */
export const card = (cls, ...x) => el('section', { class: `hx ${cls}` }, x);
/** The small heading of a card, end: a short word or number at its right */
export const cap = (t, end) => el('h3', { class: 'cap' }, el('span', {}, t), end != null ? el('em', {}, end) : null);
/** A number that runs up to its value while its card arrives */
export function count(v, d = 0, o = {}) { const e = el('b', { class: 'cu' }, o.about ? el('i', {}, '≈') : null, el('span', {}, num(v, d)), o.unit ? el('small', {}, o.unit) : null); e.to = [v, d]; return e; }
/** Runs all numbers below an element, wait: milliseconds before the first */
export function runUp(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; for (const e of root.querySelectorAll('.cu')) { const [v, d] = e.to || []; if (v == null || Math.abs(v) < 3) continue; const s = e.children[e.children[0].tagName === 'I' ? 1 : 0], wait = 260 + (+e.closest('.hx')?.style.getPropertyValue('--i') || 0) * 75, t0 = performance.now() + wait; s.textContent = num(0, d); const go = (t) => { if (!e.isConnected) return; const k = clamp((t - t0) / 900), q = 1 - (1 - k) ** 4; s.textContent = num(v * q, d); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }
}
/** Two numbers side by side, each with what it counts: [count(…), text] */
export const duo = (...list) => el('div', { class: 'duo' }, list.filter(Boolean).map(([v, t]) => el('div', {}, v, el('span', {}, t))));
/** One value among others of its kind: a line with a tick for each. place: its rank in words. ticks: [{at: per cent, on, tip, go}] */
export const line = ({ label, value, place, tip }, ticks) => el('div', { class: 'among' }, el('div', { class: 'al' }, el('span', {}, label), value ? el('b', {}, value) : null, place ? el('em', { title: tip }, place) : null), el('div', { class: 'ax' }, ticks.filter(Boolean).map((q) => el('button', { type: 'button', class: q.on ? 'on' : '', style: `left:${q.at.toFixed(1)}%`, title: q.tip, 'aria-label': q.tip, onclick: q.go }))));
/** Upright bars with their numbers. list: [[name, value, on]] */
export const bars = (list, o = {}) => { const top = Math.max(...list.map((q) => q[1]), 1); return el('div', { class: `hbars${o.fine ? ' fine' : ''}` }, list.map(([n, v, tip], k) => el('div', { title: tip || null, style: `--h:${(v / top).toFixed(3)};--k:${k}` }, o.fine ? null : el('b', {}, num(v)), el('i', { class: v ? '' : 'nil' }), n != null ? el('span', {}, n) : null))); };
/** Puts the cards of both columns in the order in which they rise */
export function columns(left, right = []) { const [a, b] = [left, right].map((l) => l.filter(Boolean)); a.forEach((e, k) => e.style.setProperty('--i', k * 2)); b.forEach((e, k) => e.style.setProperty('--i', k * 2 + 1)); return { left: a, right: b }; }
