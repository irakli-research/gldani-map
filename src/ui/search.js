// Search over everything on the map. Georgian or Latin letters, any word order, "კორპუსი 12", "vekua 9", "აფთიაქი".
import { CAT } from './icons.js';
import { HOME, NAME } from '../dogs/place.js';
const LAT = [['tch', 'ჭ'], ['sh', 'შ'], ['ch', 'ჩ'], ['ts', 'ც'], ['dz', 'ძ'], ['gh', 'ღ'], ['kh', 'ხ'], ['zh', 'ჟ'], ['a', 'ა'], ['b', 'ბ'], ['g', 'გ'], ['d', 'დ'], ['e', 'ე'], ['v', 'ვ'], ['w', 'ვ'], ['z', 'ზ'], ['t', 'თ'], ['i', 'ი'], ['k', 'კ'], ['l', 'ლ'], ['m', 'მ'], ['n', 'ნ'], ['o', 'ო'], ['p', 'პ'], ['r', 'რ'], ['s', 'ს'], ['u', 'უ'], ['f', 'ფ'], ['q', 'ქ'], ['y', 'ყ'], ['c', 'ც'], ['j', 'ჯ'], ['h', 'ჰ'], ['x', 'ხ']];
const FOLD = { ტ: 'თ', ქ: 'კ', ყ: 'კ', ფ: 'პ', წ: 'ც', ჭ: 'ჩ' }; // letters that Latin spelling cannot tell apart
const ORD = ['პირველი', 'მეორე', 'მესამე', 'მეოთხე', 'მეხუთე', 'მეექვსე', 'მეშვიდე', 'მერვე', 'მეცხრე', 'მეათე'];
export const fold = (s) => { let t = String(s ?? '').toLowerCase().replace(/მე-?(\d+)/g, '$1').replace(/(\d)(-?ე|st|nd|rd|th)(?=\s|$)/g, '$1'); ORD.forEach((o, i) => { t = t.replace(o, i + 1); }); t = t.replace(/[„“”"'’.,()#№]/g, ' '); if (/[a-z]/.test(t)) for (const [a, b] of LAT) t = t.replaceAll(a, b); return t.replace(/[ტქყფწჭ]/g, (c) => FOLD[c]).replace(/\s+/g, ' ').trim(); };
const ROMAN = { 1: 'i', 2: 'ii', 3: 'iii', 4: 'iv', 5: 'v', 6: 'vi', 7: 'vii', 8: 'viii' };

/** "VIIIa" as people type it: "8a" */
const numeral = (n) => { const [, r, a] = /^([ivx]+)(.*)$/i.exec(n) || [0, n, '']; return (+Object.keys(ROMAN).find((k) => ROMAN[k] === r.toLowerCase()) || r) + a; };

export class Search {
  constructor({ d, model, places, T, routes }) {
    const L = (this.list = []), both = (f) => [f(T.ka), f(T.en)], add = (o, names, w = 0, also = []) => { const first = names.flat().filter(Boolean).map(fold); L.push({ ...o, k: [...first, ...also.flat().filter(Boolean).map(fold)].join(' | '), n: first.join(' | '), first, w }); }, mdn = (i) => (i ? [d.md[i - 1].ka, d.md[i - 1].en] : []);
    d.md.forEach((m, i) => add({ kind: 'md', id: i + 1, x: m.c[0], y: m.c[1] }, [T.ka.md(m.ka), T.en.md(m.ka), ...[numeral(m.en)].flatMap((n) => [`${n} მკრ`, `${n} მიკრორაიონი`, `microdistrict ${n}`])], 6));
    d.lakes.forEach((l, i) => add({ kind: 'lake', id: i, x: l.at[0], y: l.at[1] }, [l.ka, l.en, 'გლდანის ტბა', 'gldani lake'], 5)); add({ kind: 'metro', id: 0, x: d.metroAt[0], y: d.metroAt[1] }, ['მეტრო ახმეტელის თეატრი', 'ახმეტელის თეატრი', 'Akhmeteli Theatre metro'], 8);
    const seen = new Map(); for (const [ka, en, c, x, y, , len] of d.streets) { const q = seen.get(ka); if (!q || len > q.len) seen.set(ka, { ka, en, c, x, y, len }); } for (const q of seen.values()) add({ kind: 'street', id: q.ka, x: q.x, y: q.y, len: q.len }, [q.ka, q.en], 8);
    add({ kind: 'dogs', id: 0, x: HOME[0], y: HOME[1] }, [NAME, "Maiko's dogs", 'ძაღლები', 'dogs'], 5);
    for (const r of routes) add({ kind: 'route', id: r.ref }, [r.ref, ...both((t) => `${r.mini ? t.tr.miniN : t.tr.busN} ${r.ref}`)], 5, r.dirs.map((q) => q.b)); d.stops.forEach((s, i) => add({ kind: 'stop', id: i, x: s[3], y: s[4] }, [s[1], s[2], (s[0] || '').split(':')[1]], 1));
    for (const p of places) add({ kind: 'place', id: p.id, p, x: p.x, y: p.y }, [p.ka, p.en, p.brand, ...both((t) => t.cat[p.cat])], p.minor ? 0 : 3, [CAT[p.cat] && T.ka.group[CAT[p.cat].g], p.addr, p.also]);
    for (const b of model.list) if (b.num || b.name) { const [a, e] = mdn(b.md); add({ kind: 'building', id: b.id, b, x: b.cx, y: b.cy }, [b.num, b.name, ...both((t) => t.block(b.num || ''))], b.kind === 1 ? 3 : 1, [b.st, b.stEn, a && T.ka.md(a), a && T.en.md(a), a && `${a} მკრ`]); }
  }
  /** near: where the user looks, which breaks ties */
  find(text, near, n = 24) {
    const q = fold(text); if (!q) return []; const w = q.split(' ').map((s) => (/^\d$/.test(s) && ROMAN[s] ? [s] : [s])), out = []; for (const o of this.list) {
      let s = 0; for (const [t] of w) { const i = o.k.indexOf(t); if (i < 0) { s = -1; break; } const start = i === 0 || o.k[i - 1] === ' ', e = o.k[i + t.length], whole = start && (e === undefined || e === ' '); if (/\d/.test(t) && !whole && !(start && /\D/.test(e))) { let j = i, ok = false; while ((j = o.k.indexOf(t, j + 1)) >= 0) { const c = o.k[j + t.length]; if ((o.k[j - 1] === ' ') && (c === undefined || c === ' ')) { ok = true; break; } } if (!ok) { s = -1; break; } s += 12; } else s += whole ? 12 : start ? 8 : 2; } if (s < 0) continue;
      if (o.first.includes(q)) s += 14; else if (o.first.some((f) => f.startsWith(q))) s += 9; if (w.every(([t]) => o.n.includes(t))) s += 9; s += o.w; if (near && o.x != null) s -= Math.min(Math.hypot(o.x - near[0], o.y - near[1]) / 600, 5); out.push([s, o]);
    } return out.sort((a, b) => b[0] - a[0]).slice(0, n).map((o) => o[1]);
  }
}
