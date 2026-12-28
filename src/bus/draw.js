// What is written and drawn on the display at the window: cards in the manner of a car's screen, and the line of the bus as over the doors of a metro train.
// One unit is about a millimetre. Everything that moves by itself (the bus on its line, metres, the small map) is laid over this by the shader in panel.js.
export const YELLOW = '#ffc61a', WHITE = '#ffffff', SOFT = 'rgb(255 255 255 / .66)', FAINT = 'rgb(255 255 255 / .30)', CARD = 'rgb(13 17 21 / .60)', F = '"Google Sans", "Noto Sans Georgian", system-ui, sans-serif';

/** Where the cards lie. scale: metres to a unit; slots: stops on the line; rows: stops in the list; k, lk: how large the words are, in the list of a phone larger still, to be read at arm's length. full: a computer; low: a phone on its side; tall: a phone held upright */
export const LAYOUT = {
  full: { W: 2300, H: 1000, scale: 0.001, R: 54, map: [30, 30, 800, 540], next: [850, 30, 730, 540], list: [1600, 30, 670, 540], line: [30, 590, 2240, 380], slots: 12, rows: 6, k: 1 },
  low: { W: 1560, H: 796, scale: 0.00146, R: 46, map: [24, 24, 520, 366], next: [560, 24, 976, 366], list: null, line: [24, 408, 1512, 364], slots: 8, rows: 0, k: 1 },
  tall: { W: 1120, H: 1580, scale: 0.001, R: 54, map: [28, 546, 1064, 280], next: [28, 28, 1064, 500], list: [28, 844, 1064, 708], line: null, slots: 0, rows: 5, k: 1.12, lk: 1.55, foot: 50 },
};
/** Which stops the line shows when there are more than places: some behind the bus, those ahead, and always the last one. gap: how many are left out before the last */
export function windowOf(n, next, slots, back = 2) { if (n <= slots) return { list: Array.from({ length: n }, (_, i) => i), gap: 0, first: 0 }; let first = Math.min(Math.max(next - back, 0), n - slots); if (first === n - slots - 1 && first < next) first++; /* no gap for a single stop */ const list = Array.from({ length: slots - 1 }, (_, i) => first + i); list.push(n - 1); return { list, gap: n - 1 - list.at(-2) - 1, first }; }
/** The rows of the list: what was passed last, the next stops, and the last one */
export function rowsOf(n, next, rows) { return windowOf(n, Math.min(next, n - 1), rows, 1); }

const round = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const font = (g, px, w = 500) => { g.font = `${w} ${px}px ${F}`; };
const cut = (g, s, w) => { if (g.measureText(s).width <= w) return s; let q = s; while (q.length > 1 && g.measureText(`${q}…`).width > w) q = q.slice(0, -1).trimEnd(); return `${q}…`; };
/** Splits into at most n lines that fit; the last one is cut if it must be */
export function wrap(g, s, w, n = 2) { const W = s.split(/\s+/), o = []; let l = ''; for (let i = 0; i < W.length; i++) { const t = l ? `${l} ${W[i]}` : W[i]; if (g.measureText(t).width <= w || !l) { l = t; continue; } if (o.length === n - 1) { l = `${l} ${W.slice(i).join(' ')}`; break; } o.push(l); l = W[i]; } o.push(cut(g, l, w)); return o; }
/** The largest size at which the words fit into the lines */
function fit(g, s, w, px, min, n, weight) { for (let p = px; ; p -= 4) { font(g, p, weight); const l = wrap(g, s, w, n); if (p <= min || !l.at(-1).endsWith('…')) return [l, p]; } }
const text = (g, s, x, y, c = WHITE, a = 'left') => { g.fillStyle = c; g.textAlign = a; g.fillText(s, x, y); };
const card = (g, [x, y, w, h], r = 34) => { g.fillStyle = CARD; round(g, x, y, w, h, r); g.fill(); g.strokeStyle = 'rgb(255 255 255 / .09)'; g.lineWidth = 2; round(g, x + 1, y + 1, w - 2, h - 2, r - 1); g.stroke(); };
/** A pill with words, its left edge at x. Gives back its width */
export function pill(g, s, x, y, h, { fill = YELLOW, ink = '#14171a', px = h * 0.5, weight = 600, right = false } = {}) { font(g, px, weight); const w = g.measureText(s).width + h * 0.86, X = right ? x - w : x; g.fillStyle = fill; round(g, X, y, w, h, h / 2); g.fill(); text(g, s, X + w / 2, y + h * 0.52, ink, 'center'); return w; }
/** A stop on the line: passed ones are filled, those ahead are rings, the last one is a square ring; a metro station has its red dot */
function dot(g, x, y, r, s) { g.beginPath(); if (s.end) g.roundRect(x - r * 1.25, y - r * 1.25, r * 2.5, r * 2.5, r * 0.7); else g.arc(x, y, r, 0, 7); g.fillStyle = s.past ? YELLOW : '#14181c'; g.fill(); g.lineWidth = r * 0.42; g.strokeStyle = s.past || s.next ? YELLOW : 'rgb(255 255 255 / .82)'; g.stroke(); }

/**
 * V: { ref, mini, to, stops: [{ name, past, next, at, end, metro, time }], next, at, done, left, w: words, pill, sky }
 * Gives back where the moving parts go: { xs: place of each stop shown on the line, y, d: metres between them, list: which stops, live: where the numbers stand }
 */
export function paint(g, L, V) {
  const { w: W } = V, out = {}; g.textBaseline = 'middle'; g.clearRect(0, 0, L.W, L.H); for (const k of ['next', 'list', 'line']) if (L[k]) card(g, L[k]); const S = V.stops, n = S.length, cur = V.at >= 0 ? V.at : Math.min(V.next, n - 1), now = S[cur];
  { // the next stop
    const [x, y, w, h] = L.next, k = L.k, p = 38 * k, tall = h > 480, bw = pill(g, V.ref, x + p, y + p, 74 * k, { px: 44 * k, weight: 700 }), tx = x + p + bw + 24 * k, tw = w - p * 2 - bw - 24 * k; font(g, 25 * k, 500); text(g, W.to, tx, y + p + 15 * k, SOFT); { const [l, px] = fit(g, V.to, tw, 34 * k, 28 * k, 1, 600); font(g, px, 600); text(g, l[0], tx, y + p + 53 * k); }
    const top = y + p + (L.k > 1 ? 112 : L.list ? 128 : 92) * k; font(g, 30 * k, 500); text(g, V.at >= 0 ? (V.at === n - 1 ? W.last : W.at) : V.next >= n - 1 ? W.nextLast : W.next, x + p, top, YELLOW); const two = tall ? 2 : L.W > 1300 ? 1 : 2, [l, px] = fit(g, now.name, w - p * 2, (L.k > 1 ? 62 : tall ? 70 : 66) * k, 46 * k, two, 600); font(g, px, 600); l.forEach((s, i) => text(g, s, x + p, top + (36 + px * 0.62) * 1 + i * px * 1.12)); out.live = [x + p, y + h - p - (tall ? 104 : 84) * k, w - p * 2]; out.bar = [x + p, y + h - p - 6, w - p * 2];
  }
  if (L.list) { // the list, passed stops with the minute they were passed
    const [x, y, w, h] = L.list, k = L.lk || L.k, p = 38 * k, q = rowsOf(n, cur, L.rows), y0 = y + p + 92 * k, d = (y + h - p * 0.7 - (L.foot || 0) - y0) / q.list.length; font(g, 34 * k, 600); text(g, W.list, x + p, y + p + 27 * k); pill(g, V.pill[0], x + w - p, y + p, 54 * k, { right: true, px: 26 * k, fill: V.pill[1] ? YELLOW : 'rgb(255 255 255 / .22)', ink: V.pill[1] ? '#14171a' : WHITE });
    const X = x + p + 13 * k, Y = (i) => y0 + d * (i + 0.5); q.list.forEach((s, i) => { if (!i) return; const a = q.list[i - 1], far = s - a > 1; g.strokeStyle = S[s].past || (S[a].past && s === cur) ? YELLOW : FAINT; g.lineWidth = 6 * k; g.setLineDash(far ? [2, 13 * k] : []); g.lineCap = 'round'; g.beginPath(); g.moveTo(X, Y(i - 1)); g.lineTo(X, Y(i)); g.stroke(); g.setLineDash([]); });
    q.list.forEach((s, i) => { const o = S[s], on = s === cur; if (on) { g.fillStyle = 'rgb(255 255 255 / .11)'; round(g, x + 14 * k, Y(i) - d * 0.47, w - 28 * k, d * 0.94, 22 * k); g.fill(); } dot(g, X, Y(i), (on ? 13 : 10.5) * k, { ...o, next: on }); font(g, 27 * k, 500); const tw = o.time ? g.measureText(o.time).width : 0; if (o.time) text(g, o.time, x + w - p, Y(i), o.past ? SOFT : WHITE, 'right'); font(g, (on ? 33 : 30) * k, on ? 600 : 500); text(g, cut(g, o.name, w - p * 2 - 44 * k - tw - 22 * k), X + 34 * k, Y(i), o.past ? SOFT : WHITE); });
  }
  if (L.line) { // the line from its first stop to its last
    const [x, y, w, h] = L.line, p = 40, q = windowOf(n, cur, L.slots), x0 = x + p + 26, x1 = x + w - 292, d = (x1 - x0) / Math.max(q.list.length - 1, 1), Y = y + h - 98, xs = q.list.map((_, i) => x0 + d * i); out.xs = xs; out.y = Y; out.d = d; out.list = q.list; out.first = q.first; font(g, 34, 600); text(g, W.passed(V.done), x + p, y + 40, YELLOW); const pw = g.measureText(W.passed(V.done)).width; text(g, W.left(V.left), x + p + pw + 34, y + 40);
    g.lineCap = 'butt'; if (q.first > 0) { const G = g.createLinearGradient(x + 8, 0, x0, 0); G.addColorStop(0, 'rgb(255 198 26 / 0)'); G.addColorStop(1, YELLOW); g.strokeStyle = G; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 8, Y); g.lineTo(x0, Y); g.stroke(); }
    q.list.forEach((s, i) => { if (!i) return; const far = i === q.list.length - 1 && q.gap; g.strokeStyle = S[s].past || (V.at === s) ? YELLOW : FAINT; g.lineWidth = 12; g.setLineDash(far ? [5, 13] : []); g.beginPath(); g.moveTo(xs[i - 1], Y); g.lineTo(xs[i], Y); g.stroke(); g.setLineDash([]); if (far) { font(g, 26, 600); const t = `+${q.gap}`, tw = g.measureText(t).width + 26, m = (xs[i - 1] + xs[i]) / 2; g.fillStyle = '#2b3238'; round(g, m - tw / 2, Y - 21, tw, 42, 21); g.fill(); text(g, t, m, Y + 1, WHITE, 'center'); } });
    const A = -0.60, sin = Math.sin(-A), room = (Y - 26 - (y + 74)) / sin; q.list.forEach((s, i) => { const o = S[s], on = s === cur; dot(g, xs[i], Y, on ? 17 : 13, { ...o, next: on }); if (o.metro) { g.fillStyle = '#e0323d'; g.beginPath(); g.arc(xs[i], Y + 40, 13, 0, 7); g.fill(); font(g, 18, 700); text(g, 'M', xs[i], Y + 41, WHITE, 'center'); } g.save(); g.translate(xs[i] + 6, Y - 26); g.rotate(A); const pitch = d * sin, px = 29; font(g, px, on ? 700 : 500); const l = wrap(g, o.name, Math.min(room - 6, 330), pitch > 76 ? 2 : 1), c = on ? YELLOW : o.past ? SOFT : WHITE; l.forEach((t, j) => text(g, t, 4, (j - (l.length - 1)) * px * 1.1 + 2, c)); g.restore(); });
    // the whole way in small: a mark for every stop
    const by = y + h - 32, bx = x + p, bw = w - p * 2, e = bw / n; S.forEach((o, i) => { g.fillStyle = o.past ? YELLOW : i === cur ? WHITE : FAINT; round(g, bx + e * i + 2, by - (i === cur ? 6 : 4), e - 4, i === cur ? 12 : 8, 5); g.fill(); });
  }
  if (V.sky) { const [x, y, w] = L.map; font(g, 30, 600); const tw = g.measureText(V.sky[1]).width; g.fillStyle = 'rgb(13 17 21 / .72)'; round(g, x + w - tw - 104, y + 20, tw + 84, 62, 31); g.fill(); g.save(); g.translate(x + w - tw - 86, y + 33); g.scale(1.5, 1.5); g.fillStyle = YELLOW; g.fill(new Path2D(V.sky[0])); g.restore(); text(g, V.sky[1], x + w - 38, y + 52, WHITE, 'right'); }
  return out;
}

/** The sheet with what changes every few seconds. Rows: metres and minutes, how the road goes on, the street, a word on old reports; and the small bus that moves along the line */
export const LIVE = { W: 1080, H: 420, dist: [0, 0, 960, 104], turn: [0, 110, 520, 66], street: [0, 182, 760, 60], note: [0, 248, 960, 50], bus: [980, 0, 90, 90] };
export function numbers(g, L, N) {
  const k = L.k > 1 ? 1.1 : 1; g.textBaseline = 'middle'; g.clearRect(0, 0, LIVE.W, LIVE.H); { const [x, y] = LIVE.dist; let X = x; for (const [s, big] of N.dist) { font(g, (big ? 78 : 38) * k, 500); text(g, s, X, y + (big ? 52 : 63), big ? WHITE : SOFT); X += g.measureText(s).width + (big ? 14 : 34); } }
  if (N.turn) { const [x, y, , h] = LIVE.turn; font(g, 29, 600); const tw = g.measureText(N.turn[1]).width; g.fillStyle = 'rgb(13 17 21 / .72)'; round(g, x + 1, y + 1, tw + 96, h - 4, 31); g.fill(); g.save(); g.translate(x + 40, y + h / 2 - 1); g.rotate(N.turn[0]); g.strokeStyle = YELLOW; g.lineWidth = 6.5; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 15); g.lineTo(0, -14); g.moveTo(-11, -4); g.lineTo(0, -15); g.lineTo(11, -4); g.stroke(); g.restore(); text(g, N.turn[1], x + 72, y + h / 2); }
  if (N.street) { const [x, y, w, h] = LIVE.street; font(g, 27, 500); const s = cut(g, N.street, w - 50), tw = g.measureText(s).width; g.fillStyle = 'rgb(13 17 21 / .72)'; round(g, x + 1, y + 1, tw + 44, h - 4, 28); g.fill(); text(g, s, x + 23, y + h / 2); }
  if (N.note) { const [x, y, w, h] = LIVE.note; font(g, 28 * k, 500); text(g, N.note, L.line ? x + w - 2 : x + 2, y + h / 2, SOFT, L.line ? 'right' : 'left'); }
  { const [x, y, w] = LIVE.bus; g.fillStyle = 'rgb(255 198 26 / .28)'; g.beginPath(); g.arc(x + w / 2, y + w / 2, 44, 0, 7); g.fill(); g.fillStyle = YELLOW; g.beginPath(); g.arc(x + w / 2, y + w / 2, 34, 0, 7); g.fill(); g.save(); g.translate(x + w / 2 - 23, y + w / 2 - 23.5); g.scale(1.92, 1.92); g.fillStyle = '#14171a'; g.fill(new Path2D(N.icon), 'evenodd'); g.restore(); }
}
