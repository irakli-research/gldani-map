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
/** A value with its unit set small: "27 მ" */
const unit = (v) => { const m = typeof v === 'string' && /^([\d\s\u00a0.,–-]*\d)[\s\u00a0]+(\D+)$/.exec(v); return m ? [m[1], el('small', {}, m[2])] : v; };
export const figures = (list) => el('div', { class: 'figs' }, list.filter((q) => q && q[0] != null).map(([v, l, approx]) => el('div', {}, el('b', {}, approx ? el('i', {}, '≈') : null, unit(v)), el('span', {}, l))));
export const h = (t, ...x) => el('h3', {}, el('span', {}, t), ...x);
/** The head of a card: a large thin number or an icon, what it is, and where */
const head = (lead, title, sub, cls = '') => el('header', { class: `hd ${cls}` }, lead, el('div', { class: 'ht' }, el('h2', {}, title), sub ? el('p', {}, sub) : null));
export const plate = (big, title, sub, o = {}) => head(big ? el('b', { class: `hn${String(big).length > 3 ? ' long' : ''}` }, big) : null, title, sub, o.wide ? 'wide' : '');
/** A route: its number, where it goes, and what the vehicle does now */
export const led = (no, to, mini, sub) => head(el('b', { class: `hn${String(no).length > 3 ? ' long' : ''}` }, no), to, sub, mini ? 'way mini' : 'way');
export const flag = (title, sub, i = 'bus', cls = '') => head(icon(i, 24), title, sub, `tile ${cls}`);
export const shop = (cat, title, sub) => { const c = catOf(cat), e = head(icon(c.i, 24), title, sub, 'tile'); e.style.setProperty('--c', c.color); return e; };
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
