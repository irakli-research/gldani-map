// Opening hours in the OpenStreetMap notation, as far as Gldani's places use it. Unknown notation gives null, never a guess.
const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'], min = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };
/** -> [[from, to], …] in minutes for each weekday, Sunday first; `to` may pass midnight */
export function parseHours(s) {
  if (!s) return null; const t = s.trim().replace(/,\s*PH(?=\s)|PH,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su)\b)/g, ''); if (/^24\/7$/.test(t)) return Array.from({ length: 7 }, () => [[0, 1440]]); const week = Array.from({ length: 7 }, () => []); let any = false;
  for (let rule of t.split(/;|,\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)\b)/)) {
    rule = rule.trim(); if (!rule || /^PH\b/.test(rule)) continue; const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*-\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)*)(?:,?\s*PH)?\s*(.*)$/), days = new Set(); if (!m) return null;
    if (m[1].trim()) for (const p of m[1].split(',')) { const [a, b] = p.trim().split(/\s*-\s*/); if (!a) continue; let i = DAYS.indexOf(a), j = b ? DAYS.indexOf(b) : i; if (i < 0 || j < 0) return null; for (let k = i, n = 0; n < 7; k = (k + 1) % 7, n++) { days.add(k); if (k === j) break; } } else for (let k = 0; k < 7; k++) days.add(k);
    const v = m[2].trim(); if (/^(off|closed)$/i.test(v)) { for (const k of days) week[k] = []; any = true; continue; } if (v === '24/7') { for (const k of days) week[k] = [[0, 1440]]; any = true; continue; } const span = []; for (const q of v.split(',')) { const r = q.trim().match(/^(\d{1,2}(?::\d{2})?)\s*-\s*(\d{1,2}(?::\d{2})?)\+?$/); if (!r) return null; const a = min(r[1]); let b = min(r[2]); if (b <= a) b += 1440; span.push([a, b]); } if (!span.length) return null; for (const k of days) week[k] = span; any = true;
  } return any ? week : null;
}
const hm = (m) => { m %= 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
/** State at a moment (Tbilisi is UTC+4 all year): { open, always, until?, from? } or null when not known */
export function openAt(s, ms) {
  const w = parseHours(s); if (!w) return null; const d = new Date(+ms + 144e5), k = d.getUTCDay(), t = d.getUTCHours() * 60 + d.getUTCMinutes(); if (w.every((q) => q.length === 1 && q[0][0] === 0 && q[0][1] >= 1440)) return { open: true, always: true };
  for (const [a, b] of w[k]) if (t >= a && t < b) return { open: true, until: b === 1440 ? '24:00' : hm(b) }; for (const [a, b] of w[(k + 6) % 7]) if (t + 1440 >= a && t + 1440 < b) return { open: true, until: hm(b) };
  const next = w[k].filter(([a]) => a > t).sort((a, b) => a[0] - b[0])[0]; if (next) return { open: false, from: hm(next[0]), day: 0 }; for (let i = 1; i < 8; i++) { const q = w[(k + i) % 7]; if (q.length) return { open: false, from: hm(Math.min(...q.map((r) => r[0]))), day: i }; } return { open: false };
}
/** Readable week: groups neighbouring days with the same hours, Monday first */
export function weekText(s, lang) { const w = parseHours(s); if (!w) return null; const N = { ka: ['კვი', 'ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] }[lang], off = lang === 'ka' ? 'დასვენება' : 'closed', txt = (k) => w[k].map(([a, b]) => (a === 0 && b >= 1440 ? '00:00–24:00' : `${hm(a)}–${b === 1440 ? '24:00' : hm(b)}`)).join(', ') || off, order = [1, 2, 3, 4, 5, 6, 0], out = []; for (const k of order) { const v = txt(k), l = out.at(-1); if (l && l.v === v) l.b = k; else out.push({ a: k, b: k, v }); } return out.map((q) => [q.a === q.b ? N[q.a] : `${N[q.a]}–${N[q.b]}`, q.v]); }
