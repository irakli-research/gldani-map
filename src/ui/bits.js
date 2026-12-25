// Small building blocks of the interface.
import { el } from '../util.js';
import { svg, catOf } from './icons.js';
export const icon = (n, s) => { const i = el('span', { class: 'ic', html: svg(n, s) }); return i; };
export const num = (v, d = 0) => (v == null || Number.isNaN(v) ? '–' : (Math.round(v * 10 ** d) / 10 ** d + 0).toLocaleString('en-US', { maximumFractionDigits: d }).replace(/,/g, '\u202f').replace('-', '−'));
export const btn = (label, on, o = {}) => el('button', { type: 'button', class: o.class || 'btn', onclick: on, 'aria-label': o.icon && !o.text ? label : null, title: o.icon && !o.text ? label : null, 'aria-pressed': o.on == null ? null : String(!!o.on), disabled: o.disabled }, o.icon ? icon(o.icon, o.size) : null, !o.icon || o.text ? el('span', {}, label) : null);
export const seg = (items, cur, pick, label) => el('div', { class: 'seg', role: 'group', 'aria-label': label }, items.map((t, i) => el('button', { type: 'button', 'aria-pressed': String(i === cur), onclick: () => pick(i) }, t)));
export const check = (label, on, set) => el('label', { class: 'check' }, el('input', { type: 'checkbox', checked: on, onchange: (e) => set(e.target.checked) }), el('i', {}), el('span', {}, label));
export const range = (label, value, min, max, step, text, set) => { const o = el('output', {}, text(value)), i = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value), 'aria-label': label, 'aria-valuetext': text(value), oninput: (e) => { const v = +e.target.value; o.textContent = text(v); e.target.setAttribute('aria-valuetext', text(v)); fill(); set(v); } }), fill = () => i.style.setProperty('--f', `${((i.value - min) / (max - min)) * 100}%`); fill(); return el('label', { class: 'field' }, el('span', {}, el('span', {}, label), o), i); };
/** Facts as rows: [label, value, note] */
export const rows = (list) => el('dl', { class: 'rows' }, list.filter((r) => r && r[1] != null && r[1] !== '' && r[1] !== false).map(([k, v, n]) => el('div', {}, el('dt', {}, k), el('dd', {}, v, n ? el('small', {}, n) : null))));
/** The three or four numbers that matter most */
export const figures = (list) => el('div', { class: 'figs' }, list.filter((q) => q && q[0] != null).map(([v, l, approx]) => el('div', {}, el('b', {}, approx ? el('i', {}, '≈') : null, v), el('span', {}, l))));
export const h = (t, ...x) => el('h3', {}, el('span', {}, t), ...x);
/** The enamel address plate that Gldani's blocks carry */
export const plate = (big, title, sub, o = {}) => el('header', { class: `plate${o.wide ? ' wide' : ''}` }, el('div', { class: 'pt' }, el('h2', {}, title), sub ? el('p', {}, sub) : null), big ? el('b', { class: `pn${String(big).length > 3 ? ' long' : ''}` }, big) : null);
/** The amber sign over a bus windscreen */
export const led = (no, to, mini, sub) => el('header', { class: `led${mini ? ' mini' : ''}` }, el('div', { class: 'ls' }, el('b', {}, no), el('span', {}, el('i', {}, to))), sub ? el('p', {}, sub) : null);
export const flag = (title, sub) => el('header', { class: 'flag' }, icon('bus', 26), el('div', {}, el('h2', {}, title), el('p', {}, sub)));
export const shop = (cat, title, sub) => { const c = catOf(cat); const e = el('header', { class: 'shop' }, icon(c.i, 26), el('div', {}, el('h2', {}, title), el('p', {}, sub))); e.style.setProperty('--c', c.color); return e; };
/** A row that leads somewhere */
export const item = (o) => { const e = el(o.href ? 'a' : 'button', { class: `item${o.on ? ' on' : ''}`, type: o.href ? null : 'button', href: o.href, target: o.href ? '_blank' : null, rel: o.href ? 'noopener' : null, onclick: o.go }, o.lead, el('span', { class: 'im' }, el('b', {}, o.title), o.sub ? el('small', {}, o.sub) : null), o.end != null ? el('span', { class: 'ie' }, o.end) : null); return e; };
export const badge = (cat, size = 18) => { const c = catOf(cat), e = el('span', { class: 'bd' }, icon(c.i, size)); e.style.setProperty('--c', c.color); return e; };
export const tag = (text, mini) => el('span', { class: `rt${mini ? ' mini' : ''}` }, text);
export const num2 = (t) => el('span', { class: 'np' }, t);
export const note = (t) => el('p', { class: 'note' }, t);
export const kinds = { kind: 1 };
export const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
export const site = (u) => (/^https?:\/\//.test(u) ? u : /^@/.test(u) ? `https://www.facebook.com/${u.slice(1)}` : `https://${u}`);
export const host = (u) => { try { return new URL(site(u)).hostname.replace(/^www\./, ''); } catch { return u; } };
