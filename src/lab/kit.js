// Pieces that the panels of the ideas share.
import { el } from '../util.js';
import { icon, link, note } from '../ui/bits.js';

export const badge = (i, c, size = 19) => el('span', { class: 'lb-ic', style: `--c:${c}` }, icon(i, size));
export const chips = (list, cur, pick, label) => el('div', { class: 'lb-chips', role: 'radiogroup', 'aria-label': label }, list.map((t, i) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(i === cur), onclick: () => pick(i) }, t)));
export const dots = (list, cur, pick, label) => el('div', { class: 'lb-dots', role: 'radiogroup', 'aria-label': label }, list.map((c, i) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(i === cur), 'aria-label': `${label} ${i + 1}`, style: `--c:${c}`, onclick: () => pick(i) })));
export const say = (t, c) => el('p', { class: 'lb-say', style: `--c:${c}` }, t);
export const key = (list) => el('ul', { class: 'lb-key' }, list.map(([c, t, v]) => el('li', {}, el('i', { style: `--c:${c}` }), t, v != null ? el('b', {}, v) : null)));
export const acts = (two, ...b) => el('div', { class: `lb-act${two ? ' lb-two' : ''}` }, b);
/** How it is worked out, and from what: keys of sources.json */
export const how = (app, w, list, src) => [el('details', { class: 'more' }, el('summary', {}, w.how), list.map(note)), el('p', { class: 'src' }, `${w.src}: `, src.map((k) => app.sources[k]).filter(Boolean).flatMap((s, i) => [i ? ', ' : '', s.url ? link(s.url, s.title.split(/[,:(]/)[0].trim()) : s.title]))];
export const copy = async (app, text, done) => { try { await navigator.clipboard.writeText(text); app.ui.toast(done); } catch { window.prompt('', text); } };
/** The address of this page without what stands behind the hash */
export const page = () => (/^https:/.test(globalThis.location?.protocol) ? `${location.origin}${location.pathname}` : 'https://irakli-research.github.io/gldani-map/');
export const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
/** Midday or another hour of a day, Tbilisi time */
export const at = (d, hour) => Math.floor((+d + 144e5) / 864e5) * 864e5 - 144e5 + hour * 36e5;
