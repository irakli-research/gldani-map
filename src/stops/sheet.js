// What is printed and lit at a stop: the sign on the pole, the route map, the arrivals board and the posters.
// Everything written here is true of the stop. Posters carry no maker's name.
import { SHEET, LED } from './form.js';

const F = '"Noto Sans Georgian", "FiraGO", system-ui, sans-serif', INK = '#17241f', TTC = '#0b7a52', MINI = '#2c6cb4';
/** Line colours of the route map, told apart on white */
const LINES = ['#d3342e', '#0f7f56', '#2464b8', '#e08a12', '#8a3fa0', '#0d93a5', '#b5476f', '#6b7a1f', '#7a4a2a', '#3f51a8', '#c25a1c', '#4b8f3a'];
const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** Font size at which a text fits a width, at most `px` */
const fit = (g, s, w, px, min, weight = 600) => { for (;;) { g.font = `${weight} ${px}px ${F}`; if (px <= min || g.measureText(s).width <= w) return px; px -= 1; } };
/** Breaks a text into at most n lines */
export function wrap(s, wide, w, n) { const out = ['']; for (const q of String(s).split(' ')) { const t = out.at(-1) ? `${out.at(-1)} ${q}` : q; if (!out.at(-1) || wide(t) <= w) out[out.length - 1] = t; else if (out.length < n) out.push(q); else out[n - 1] = t; } return out; }
/** Where a route goes from this stop: the direction that passes it, by nearness and by the way traffic runs on its side */
export function bound(r, p) { let best = null; for (const d of r.dirs) for (const q of d.paths) { const n = q.nearest(p.x, p.y, null, p.a); if (!best || n.c < best.c) best = { c: n.c, d }; } return best?.d.b || r.dirs[0]?.b || ''; }

const bus = (g, x, y, s, col) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; round(g, 0, 0, 100, 74, 12); g.fill(); g.fillRect(12, 70, 17, 15); g.fillRect(71, 70, 17, 15); g.globalCompositeOperation = 'destination-out'; round(g, 9, 14, 82, 34, 5); g.fill(); round(g, 30, 4.5, 40, 5.5, 2.5); g.fill(); g.beginPath(); g.arc(17, 60, 5, 0, 7); g.arc(83, 60, 5, 0, 7); g.fill(); g.restore(); };
/** The pole's sign: the blue road sign of a bus stop above the stop's name, number and routes */
function sign(g, w, h, o) {
  g.fillStyle = '#eef1ec'; g.fillRect(0, 0, w, h); g.fillStyle = '#1757a8'; g.fillRect(0, 0, w, h * 0.5); const q = document.createElement('canvas'); q.width = 230; q.height = 200; const b = q.getContext('2d'); bus(b, 0, 0, 2.2, '#101416'); g.fillStyle = '#f4f7f5'; round(g, w * 0.17, h * 0.055, w * 0.66, h * 0.39, 12); g.fill(); g.drawImage(q, w * 0.5 - 110, h * 0.09);
  g.fillStyle = TTC; g.fillRect(0, h * 0.5, w, h * 0.29); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `640 38px ${F}`; let px = 38, L; for (; px > 21; px--) { g.font = `640 ${px}px ${F}`; L = wrap(o.name, (s) => g.measureText(s).width, w - 34, 2); if (L.every((s) => g.measureText(s).width <= w - 34)) break; }
  const no = o.no ? 1 : 0, top = h * 0.5 + (no ? 46 : 74) - (L.length > 1 ? px * 0.6 : 0); L.forEach((s, i) => g.fillText(s, 17, top + i * px * 1.18)); if (no) { g.font = `500 25px ${F}`; g.globalAlpha = 0.86; g.fillText(`გაჩერება ${o.no}`, 17, h * 0.79 - 24); g.globalAlpha = 1; }
  tags(g, o.routes, 14, h * 0.79 + 12, w - 28, h * 0.21 - 20);
}
/** Route numbers in as many rows as fit */
function tags(g, routes, x, y, w, h) {
  const n = routes.length; if (!n) return; let rows = 1, bw, bh; for (; rows < 4; rows++) { const c = Math.ceil(n / rows); bh = (h - (rows - 1) * 6) / rows; bw = Math.min((w - (c - 1) * 6) / c, bh * 1.75); if (bw >= bh * 1.28 || rows === 3) break; } const c = Math.ceil(n / rows);
  routes.forEach((r, i) => { const X = x + (i % c) * (bw + 6), Y = y + Math.floor(i / c) * (bh + 6); g.fillStyle = r.mini ? MINI : TTC; round(g, X, Y, bw, bh, 5); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, r.ref, bw - 8, bh * 0.68, 9, 680); g.fillText(r.ref, X + bw / 2, Y + bh * 0.54); }); g.textAlign = 'left';
}

/** Streets and water of the board, drawn once and shared by all route maps */
let base;
export function town(d) {
  if (base) return base; const c = document.createElement('canvas'), g = c.getContext('2d'), x0 = -1320, x1 = 1700, y0 = -1800, y1 = 2280, k = 0.3, X = (x) => (x - x0) * k, Y = (y) => (y1 - y) * k, W = (c.width = X(x1)), H = (c.height = Y(y0)); g.fillStyle = '#e9ede4'; g.fillRect(0, 0, W, H);
  const B = d.bin; g.lineCap = g.lineJoin = 'round'; for (const pass of [0, 1]) { let v = 0; for (let i = 0; i < B.r_n.length; i++) { const cl = B.r_class[i] & 15, n = B.r_n[i]; if (cl < 5) { g.beginPath(); for (let j = 0; j < n; j++) g[j ? 'lineTo' : 'moveTo'](X(B.r_xy[(v + j) * 2] / 10), Y(B.r_xy[(v + j) * 2 + 1] / 10)); g.strokeStyle = pass ? '#ffffff' : '#bfc7ba'; g.lineWidth = (cl < 3 ? 6 : 2.8) + (pass ? 0 : 1.8); g.stroke(); } v += n; } }
  g.fillStyle = '#a9cfe0'; for (const l of d.lakes) { g.beginPath(); l.ring.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); g.fill(); } return (base = { c, X, Y, W, H });
}
/** Route map behind glass: the lines that serve the stop, where they go, and where the reader stands */
function map(g, w, h, o, d) {
  g.fillStyle = '#fbfcf9'; g.fillRect(0, 0, w, h); g.fillStyle = TTC; g.fillRect(0, 0, w, 92); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; const right = o.no ? 104 : 0; fit(g, o.name, w - 48 - right, 40, 20, 640); g.fillText(o.name, 24, 48); if (o.no) { g.font = `600 32px ${F}`; g.textAlign = 'right'; g.fillText(o.no, w - 24, 48); g.textAlign = 'left'; }
  const T = town(d), my = 92, mh = 470, sx = Math.min(Math.max(T.X(o.x) - w / 2, 0), T.W - w), sy = Math.min(Math.max(T.Y(o.y) - mh / 2, 0), T.H - mh); g.save(); g.beginPath(); g.rect(0, my, w, mh); g.clip(); g.translate(-sx, my - sy); g.drawImage(T.c, 0, 0); g.lineJoin = g.lineCap = 'round';
  const n = Math.min(o.routes.length, 16), col = (i) => LINES[i % LINES.length]; o.routes.slice(0, n).forEach((r, i) => { const off = (i - (n - 1) / 2) * 1.5; g.strokeStyle = col(i); g.lineWidth = 3.4; for (const q of r.dirs) for (const l of q.line) { g.beginPath(); l.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](T.X(p[0]) + off, T.Y(p[1]) + off)); g.stroke(); } });
  const x = T.X(o.x), y = T.Y(o.y); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.fillStyle = '#d3222a'; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); const s = 'თქვენ აქ ხართ'; g.font = `640 21px ${F}`; const tw = g.measureText(s).width + 20, L = x + 18 + tw > sx + w - 8 ? x - 18 - tw : x + 18; g.fillStyle = '#d3222a'; round(g, L, y - 17, tw, 34, 6); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(s, L + 10, y + 1); g.restore();
  const ty = my + mh + 14, cols = n > 6 ? 2 : 1, per = Math.ceil(n / cols), rh = Math.min((h - ty - 12) / Math.max(per, 1), 46), cw = (w - 36) / cols; o.routes.slice(0, n).forEach((r, i) => { const X = 18 + Math.floor(i / per) * cw, Y = ty + (i % per) * rh; g.fillStyle = col(i); round(g, X, Y + 3, 62, rh - 8, 5); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; fit(g, r.ref, 56, Math.min(rh * 0.6, 26), 10, 680); g.fillText(r.ref, X + 31, Y + rh / 2); g.fillStyle = INK; g.textAlign = 'left'; const m = cw - 82, px = fit(g, r.to, m, Math.min(rh * 0.52, 23), 16, 500), wide = (s) => g.measureText(s).width; if (wide(r.to) <= m) return g.fillText(r.to, X + 72, Y + rh / 2); fit(g, '', m, Math.min(px, rh * 0.4), 9, 500); const L = wrap(r.to, wide, m, 2); L.forEach((s, j) => g.fillText(s, X + 72, Y + rh * (L.length > 1 ? 0.29 + j * 0.43 : 0.5), m)); });
}
/** Draws one stop's sheet. o: { name, no, x, y, routes: [{ ref, mini, to, dirs }] } */
export function drawStop(c, o, d) {
  const g = c.getContext('2d'), k = c.width / 1024; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#dfe2dc'; g.fillRect(0, 0, 1024, 1024); for (const [f, [x, y, w, h]] of [[map, SHEET.map], [sign, SHEET.flag]]) { g.save(); g.beginPath(); g.rect(x * 1024, y * 1024, w * 1024, h * 1024); g.clip(); g.translate(x * 1024, y * 1024); f(g, w * 1024, h * 1024, o, d); g.restore(); }
}

/** What the board says. known: { t, list } from the feed. Minutes appear only while they are fresh; otherwise the routes that call here, without a time */
export function boardRows(routes, known, now, live) {
  const old = now - (known?.t || 0), L = live && known?.list && old < 120000 ? known.list.map((q) => ({ ref: String(q.route), to: q.headsign || '', min: Math.round(q.min - old / 60000) })).filter((q) => q.min >= 0).slice(0, 3) : []; return L.length ? L : routes.slice(0, 3).map((r) => ({ ref: r.ref, to: r.to }));
}
/** The arrivals board, one canvas pixel for each lamp. rows: [{ ref, to, min }]; min is left out when it is not known */
export function drawBoard(c, rows) {
  const [W, H] = LED, g = c.getContext('2d'); c.width = W; c.height = H; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textBaseline = 'middle';
  rows.slice(0, 3).forEach((r, i) => { const y = i * 16 + 8.5; g.font = `700 14px ${F}`; g.textAlign = 'left'; g.fillText(r.ref, 2, y, 30); let end = W - 2; if (r.min != null) { g.textAlign = 'right'; const s = `${r.min} წთ`; g.fillText(s, W - 2, y); end -= g.measureText(s).width + 6; } g.save(); g.beginPath(); g.rect(36, i * 16, end - 36, 16); g.clip(); g.textAlign = 'left'; g.font = `600 12px ${F}`; g.fillText(r.to, 36, y); g.restore(); });
}

const star = (g, x, y, r, n = 5, k = 0.42) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = -Math.PI / 2 + (i * Math.PI) / n, s = i % 2 ? r * k : r; g.lineTo(x + Math.cos(q) * s, y + Math.sin(q) * s); } g.closePath(); g.fill(); };
/** Poster of the season on the left, the lake and the blocks on the right */
export function drawPosters(c, festive) {
  const g = c.getContext('2d'), w = c.width / 2, h = c.height, k = w / 512; const grad = (y0, y1, ...s) => { const q = g.createLinearGradient(0, y0, 0, y1); s.forEach((v, i) => q.addColorStop(i / (s.length - 1), v)); return q; }, rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(7); g.setTransform(k, 0, 0, k, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
  const lake = (x, dusk) => {
    g.save(); g.translate(x, 0); g.beginPath(); g.rect(0, 0, 512, 850); g.clip(); g.fillStyle = dusk ? grad(0, 520, '#23365e', '#8a6a8f', '#f0a878') : grad(0, 480, '#3f8fc4', '#a8d3e2', '#eef0dc'); g.fillRect(0, 0, 512, 850); g.fillStyle = dusk ? '#ffe2b0' : '#fff7d6'; g.beginPath(); g.arc(360, 330, 44, 0, 7); g.fill();
    for (const [y, a, col] of dusk ? [[420, 60, '#5d5478'], [470, 42, '#433f63']] : [[410, 62, '#7fa3a0'], [465, 44, '#5e8a72']]) { g.fillStyle = col; g.beginPath(); g.moveTo(0, 850); for (let i = 0; i <= 64; i++) g.lineTo(i * 8, y - Math.sin(i * 0.11 + a) * a * 0.6 - Math.sin(i * 0.27 + a * 2) * 13); g.lineTo(512, 850); g.fill(); }
    for (let i = 0, X = -10; X < 512; i++) { const bw = 44 + rnd() * 52, bh = 74 + rnd() * 62; g.fillStyle = dusk ? '#2c2f4c' : ['#e9e2d2', '#d8cfbd', '#cbbfae'][i % 3]; g.fillRect(X, 560 - bh, bw, bh + 6); for (let a = 0; a < Math.floor(bw / 11); a++) for (let b = 0; b < Math.floor(bh / 12); b++) { g.fillStyle = dusk ? (rnd() < 0.45 ? '#ffd58a' : '#3c4062') : '#6f8791'; g.fillRect(X + 4 + a * 11, 565 - bh + b * 12, 5.5, 6.5); } X += bw + 5 + rnd() * 12; }
    g.fillStyle = dusk ? grad(560, 850, '#6d5f86', '#26304f') : grad(560, 850, '#7fbcd0', '#2f7f9e'); g.fillRect(0, 562, 512, 300); g.globalAlpha = 0.3; g.fillStyle = '#fff'; for (let i = 0; i < 46; i++) g.fillRect(rnd() * 480, 575 + rnd() * 260, 14 + rnd() * 48, 1.7); g.globalAlpha = 1; g.strokeStyle = dusk ? '#151b2c' : '#3f5c33'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const X = rnd() * 512, l = 40 + rnd() * 80; g.beginPath(); g.moveTo(X, 850); g.quadraticCurveTo(X + 4, 850 - l * 0.6, X + (rnd() - 0.4) * 24, 850 - l); g.stroke(); }
    g.fillStyle = '#fff'; g.font = `700 78px ${F}`; g.fillText('გლდანი', 256, 128); g.font = `500 30px ${F}`; g.fillText('ტბა, პარკი, სახლი', 256, 196); g.restore();
  };
  if (festive) { g.fillStyle = grad(0, 850, '#0d2a4a', '#164a6b', '#0e2f4d'); g.fillRect(0, 0, 512, 850); g.fillStyle = '#dfeefa'; for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + rnd() * 0.6; g.beginPath(); g.arc(rnd() * 512, rnd() * 850, 1 + rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; for (let i = 0; i < 5; i++) { const y = 330 + i * 78, r = 60 + i * 30; g.fillStyle = ['#2f8a5f', '#27794f'][i % 2]; g.beginPath(); g.moveTo(256, y - 74); g.quadraticCurveTo(256 + r * 0.5, y + 10, 256 + r, y + 44); g.quadraticCurveTo(256, y + 72, 256 - r, y + 44); g.quadraticCurveTo(256 - r * 0.5, y + 10, 256, y - 74); g.fill(); for (let j = 0; j < 4 + i * 2; j++) { g.fillStyle = ['#ffcf5a', '#ee5747', '#f6f1e4'][(i + j) % 3]; const q = (j + 0.5) / (4 + i * 2) - 0.5; g.beginPath(); g.arc(256 + q * r * 1.7, y + 46 - q * q * 60, 6.5, 0, 7); g.fill(); } } g.fillStyle = '#6a4a33'; g.fillRect(238, 700, 36, 52); g.fillStyle = '#ffd257'; star(g, 256, 250, 38); g.fillStyle = '#eef4f7'; g.beginPath(); g.ellipse(256, 850, 420, 104, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 50px ${F}`; g.fillText('გილოცავთ', 256, 92); g.font = `600 36px ${F}`; g.fillText('შობა-ახალ წელს', 256, 154); }
  else lake(0, true); lake(512, false);
}
