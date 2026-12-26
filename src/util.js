export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b), lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const css = (c, a = 1) => `rgb(${c.map((v) => Math.round(clamp(v) * 255)).join(' ')} / ${a})`;
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const KA = { a: 'ა', b: 'ბ', g: 'გ', d: 'დ', e: 'ე', v: 'ვ', z: 'ზ', t: 'თ', i: 'ი', k: 'კ' }, LAT = Object.fromEntries(Object.entries(KA).map(([a, b]) => [b, a]));
/** A block's number in the alphabet of the reader. The sources mix both: 7ა is 7a in English, 26b is 26ბ in Georgian */
export const plateNo = (n, ka) => { const s = String(n ?? '').replace(/\s*კორპუსი/, '').replace(/(\d)\s+(?=\p{L})/gu, '$1'); return ka ? s.replace(/[a-z]/gi, (c) => KA[c.toLowerCase()] || c) : s.toLowerCase().replace(/[ა-ჰ]/g, (c) => LAT[c] || c); };
export const hash = (n) => { let t = (n * 0x6d2b79f5 + 0x9e3779b9) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v != null && v !== false) k === 'class' ? (e.className = v) : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : k === 'html' ? (e.innerHTML = v) : k in e && typeof v !== 'string' ? (e[k] = v) : e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(Infinity).filter((k) => k != null && k !== false && k !== true)); return e;
}
