// Names and pictures on the buildings by the mall: plain lettering in our own typeface and drawings made here. Nothing is cut from a photograph
// and no maker's mark is shown.

/** name: [text, width, height] in metres; what has no text is drawn below */
const WORDS = {
  cityKa: ['სითი მოლი', 8.4, 2], cityEn: ['CITY MALL', 7.2, 1.5], gldKa: ['გლდანი', 3, 0.85], gldEn: ['GLDANI', 2.6, 0.62], mc: ["McDonald's", 5.2, 0.82], waikiki: ['LC Waikiki', 5.6, 1.05], beko: ['beko', 3.3, 1.35], bekoKa: ['ბეკო', 1.9, 0.75], bekoEn: ['beko', 1.9, 0.75],
  okrosKa: ['ოქროს', 3.1, 0.95], naliKa: ['ნალი', 2.1, 0.8], okrosEn: ['OKROS NALI', 4.3, 0.62], rest: ['რესტორანი', 5.4, 1], khinkali: ['ხინკლის', 4.7, 1.45], sakhli: ['სახლი 24/24', 6.6, 1.3], khSmall: ['ხინკლის სახლი', 4, 0.6], techno: ['TECHNO', 3, 0.55], ribbon: ['ოქროს ნალი', 1.7, 0.36],
  bag: [null, 2.3, 3], art1: [null, 5.2, 2.7], art2: [null, 5.2, 2.7], banner: [null, 6.2, 11], menu: [null, 1.1, 2.6], star: [null, 0.5, 0.5],
};
const W = 2048, PX = 72;
/** Where everything lies on the sheet: [left, top, width, height] in its pixels */
export const SHEET = (() => { const o = { w: W, at: {} }; let x = 6, y = 6, row = 0; for (const [n, [, w, h]] of Object.entries(WORDS).sort((a, b) => b[1][2] - a[1][2])) { const k = n === 'banner' ? 38 : n === 'ribbon' || n === 'okrosEn' || n === 'khSmall' || n === 'gldEn' || n === 'techno' ? 90 : PX, a = Math.round(w * k), b = Math.round(h * k); if (x + a + 6 > W) { x = 6; y += row + 8; row = 0; } o.at[n] = [x, y, a, b]; x += a + 8; row = Math.max(row, b); } o.h = Math.ceil((y + row + 6) / 64) * 64; return o; })();
export const size = (n) => WORDS[n].slice(1);
/** Corners on the sheet, from the lower left round to the upper left */
export const tile = (n) => { const [l, t, w, h] = SHEET.at[n], a = l / SHEET.w, b = (l + w) / SHEET.w, c = t / SHEET.h, d = (t + h) / SHEET.h; return [[a, d], [b, d], [b, c], [a, c]]; };

const dice = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DRAW = {
  bag(g, w, h) { g.lineWidth = w * 0.09; g.strokeStyle = '#c8102e'; g.lineJoin = 'round'; g.beginPath(); g.arc(w / 2, h * 0.27, w * 0.2, Math.PI, 0); g.stroke(); g.strokeRect(w * 0.09, h * 0.3, w * 0.82, h * 0.65); const c = ['#c8102e', '#f0a31c', '#2f9e6e', '#2474b8', '#8a3f97', '#e8641f']; for (let i = 0; i < 6; i++) { g.fillStyle = c[i]; g.fillRect(w * (0.19 + 0.21 * (i % 3)), h * (0.42 + 0.23 * (i > 2)), w * 0.18, h * 0.19); } },
  art(g, w, h, r) { g.fillStyle = '#26201d'; g.fillRect(0, 0, w, h); const c = ['#d8432f', '#f1a51f', '#2f7f77', '#e9d7b5', '#7a2433', '#2b5f94', '#f0c94a', '#d9713a']; for (let i = 0; i < 34; i++) { const x = r() * w * 1.2 - w * 0.1, a = -0.9 + r() * 0.5, l = h * (0.6 + r()), t = w * (0.012 + 0.05 * r()); g.save(); g.translate(x, h * 1.05); g.rotate(a); g.fillStyle = c[Math.floor(r() * c.length)]; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, -t); g.lineTo(l, t); g.fill(); g.restore(); } for (let i = 0; i < 7; i++) { g.strokeStyle = c[Math.floor(r() * c.length)]; g.lineWidth = w * 0.012; g.beginPath(); g.arc(r() * w, r() * h, h * (0.08 + 0.2 * r()), 0, 6.3); g.stroke(); } },
  art1: (g, w, h) => DRAW.art(g, w, h, dice(5)), art2: (g, w, h) => DRAW.art(g, w, h, dice(23)),
  banner(g, w, h) { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#16283f'); q.addColorStop(0.5, '#0e1a2c'); q.addColorStop(1, '#1d3f5c'); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const y = h * (0.62 + 0.035 * i), p = g.createLinearGradient(0, 0, w, 0); p.addColorStop(0, 'rgba(150,215,235,0)'); p.addColorStop(0.6, `rgba(165,225,240,${0.5 - 0.045 * i})`); p.addColorStop(1, 'rgba(230,250,255,0.75)'); g.strokeStyle = p; g.lineWidth = h * (0.012 - 0.001 * i); g.beginPath(); g.moveTo(0, y + h * 0.1); g.bezierCurveTo(w * 0.35, y + h * 0.09, w * 0.6, y, w, y - h * 0.14); g.stroke(); } for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(150,205,230,${0.3 - 0.06 * i})`; g.lineWidth = h * 0.007; g.beginPath(); g.moveTo(0, h * (0.24 - 0.03 * i)); g.quadraticCurveTo(w * 0.4, h * (0.12 - 0.02 * i), w * (0.6 + 0.1 * i), 0); g.stroke(); } },
  menu(g, w, h) { g.fillStyle = '#1b1d1c'; g.fillRect(0, 0, w, h); const c = ['#e9b44c', '#c9552f', '#5f8d4e']; for (let i = 0; i < 3; i++) { const y = h * (0.05 + i * 0.315); g.fillStyle = '#2a3431'; g.fillRect(w * 0.08, y, w * 0.84, h * 0.28); g.fillStyle = c[i]; g.beginPath(); g.ellipse(w * 0.5, y + h * 0.13, w * 0.28, h * 0.055, 0, Math.PI, 0); g.fill(); g.fillStyle = '#7fae5a'; g.fillRect(w * 0.21, y + h * 0.135, w * 0.58, h * 0.015); g.fillStyle = '#7a4326'; g.fillRect(w * 0.23, y + h * 0.152, w * 0.54, h * 0.03); g.fillStyle = c[i]; g.fillRect(w * 0.24, y + h * 0.185, w * 0.52, h * 0.025); g.fillStyle = '#d8d8d2'; for (let j = 0; j < 2; j++) g.fillRect(w * 0.2, y + h * (0.225 + j * 0.018), w * (0.6 - 0.2 * j), h * 0.007); } },
  star(g, w, h) { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = (i % 2 ? 0.2 : 0.5) * w; g.lineTo(w / 2 + Math.cos(a) * r, h * 0.52 + Math.sin(a) * r); } g.fill(); },
};
/** Paints the sheet; canvas(w, h) makes the surface, k is the scale */
export function paint(canvas, k = 1) {
  const c = canvas(Math.round(SHEET.w * k), Math.round(SHEET.h * k)), g = c.getContext('2d'); g.scale(k, k);
  for (const [n, [t]] of Object.entries(WORDS)) {
    const [l, top, w, h] = SHEET.at[n]; g.save(); g.translate(l, top); g.beginPath(); g.rect(0, 0, w, h); g.clip(); if (!t) { DRAW[n](g, w, h); g.restore(); continue; }
    g.fillStyle = '#fff'; g.font = `800 100px "Noto Sans Georgian", sans-serif`; g.textBaseline = 'alphabetic'; const m = g.measureText(t), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, x0 = -m.actualBoundingBoxLeft, x1 = m.actualBoundingBoxRight; g.translate(3, 3); g.scale((w - 6) / (x1 - x0), (h - 6) / (a + d)); g.fillText(t, -x0, a); g.restore();
  }
  return c;
}
