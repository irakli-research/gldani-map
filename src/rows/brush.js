// What the murals of the district are drawn with: soft and straight lines through points, spots with ragged edges, worn places, the grain of old plaster.

export const INK = '#2d2c31';
/** A line through points "x,y": it bends softly from one to the next and turns sharply at a point marked with ! */
export function trace(g, text, closed) {
  const P = text.trim().split(/\s+/).map((t) => ({ x: parseFloat(t), y: parseFloat(t.split(',')[1]), hard: t.endsWith('!') })), n = P.length, at = (i) => (closed ? P[(i + n) % n] : P[Math.min(Math.max(i, 0), n - 1)]);
  g.moveTo(P[0].x, P[0].y); for (let i = 0; i < (closed ? n : n - 1); i++) { const b = at(i), c = at(i + 1), a = b.hard ? b : at(i - 1), d = c.hard ? c : at(i + 2), s = 1 / 6; g.bezierCurveTo(b.x + (c.x - a.x) * s, b.y + (c.y - a.y) * s, c.x - (d.x - b.x) * s, c.y - (d.y - b.y) * s, c.x, c.y); }
  if (closed) g.closePath();
}
const straight = (g, text) => { g.beginPath(); for (const t of text.trim().split(/\s+/)) { const [x, y] = t.split(','); g.lineTo(+x, +y); } };
/** What the pictures are drawn with: closed shapes, open lines, ovals, letters */
export function hand(g) {
  g.lineJoin = g.lineCap = 'round'; const o = {
    fill(text, col, wide = 0, ink = INK) { g.beginPath(); trace(g, text, true); g.fillStyle = col; g.fill(); if (wide) { g.strokeStyle = ink; g.lineWidth = wide; g.stroke(); } return o; },
    line(text, wide, col = INK) { g.beginPath(); trace(g, text, false); g.strokeStyle = col; g.lineWidth = wide; g.stroke(); return o; },
    /** The same with straight edges, for what is cut sharp: rocks, roofs, cracks */
    cut(text, col, wide = 0, ink = INK) { straight(g, text); g.closePath(); if (col) { g.fillStyle = col; g.fill(); } if (wide) { g.strokeStyle = ink; g.lineWidth = wide; g.stroke(); } return o; },
    edge(text, wide, col = INK) { straight(g, text); g.strokeStyle = col; g.lineWidth = wide; g.stroke(); return o; },
    oval(x, y, a, b, col, wide = 0, turn = 0) { g.beginPath(); g.ellipse(x, y, a, b, turn, 0, 6.3); if (col) { g.fillStyle = col; g.fill(); } if (wide) { g.strokeStyle = INK; g.lineWidth = wide; g.stroke(); } return o; },
    /** Handwriting: each letter a list of lines in a field 10 wide and 10 high, set at x, y and made s times as large */
    script(L, x, y, s, wide, col = '#4a4746', turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); g.strokeStyle = col; g.lineWidth = wide / s; for (const [u, v, ...T] of L) { g.save(); g.translate(u, v); for (const t of T) { g.beginPath(); trace(g, t, false); g.stroke(); } g.restore(); } g.restore(); return o; },
  };
  return o;
}
export const random = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
/** A spot with a ragged edge */
export function blot(g, x, y, a, b, col, rnd, n = 13) { g.beginPath(); for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832, r = 0.72 + 0.4 * rnd(); g.lineTo(x + Math.cos(t) * a * r, y + Math.sin(t) * b * r); } g.closePath(); g.fillStyle = col; g.fill(); }
/** A worn place: many small spots, thick in the middle and thin at the edge */
export function worn(g, x, y, a, b, rgb, much, rnd) { for (let i = 0; i < Math.sqrt(a * b) * 9; i++) { const t = rnd() * 6.2832, r = (rnd() + rnd()) * 0.62, s = 0.35 + 1.5 * rnd() * rnd() * Math.min(1.6, Math.sqrt(a * b) / 7); blot(g, x + Math.cos(t) * a * r, y + Math.sin(t) * b * r, s * (0.8 + rnd()), s * (0.6 + 0.5 * rnd()), `rgba(${rgb},${much * (0.45 + 0.55 * rnd())})`, rnd, 6); } }
/** Grain of the old plaster under the paint, seen through it in flecks */
export function grain(g, w, h, rnd) { for (let i = 0; i < w * h * 0.075; i++) { const x = rnd() * w, y = h * (1 - (1 - rnd()) ** 1.25), r = 0.2 + 0.5 * rnd() * rnd(); g.fillStyle = rnd() < 0.62 ? `rgba(74,62,52,${0.08 + 0.2 * rnd()})` : `rgba(242,236,226,${0.06 + 0.14 * rnd()})`; g.fillRect(x, y, r * (1.2 + rnd()), r); } }
/** A soft patch of another tone, for paint that has faded unevenly */
export function cloud(g, x, y, a, b, rgb, much) { g.save(); g.translate(x, y); g.scale(a, b); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${rgb},${much})`); q.addColorStop(0.5, `rgba(${rgb},${much * 0.55})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); }
/** Rough cast under the paint: each bump with its light and its shade; much: how strong at the top and at the bottom */
export function rough(g, w, h, rnd, a = 0.2, b = 0.4, n = w * h * 0.34) {
  g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, m = (a + (b - a) * (y / h) ** 3) * (0.35 + 0.65 * rnd()), l = 0.35 + 1.1 * rnd() * rnd(), t = (rnd() - 0.5) * 1.3; g.lineWidth = 0.22 + 0.26 * rnd(); g.strokeStyle = `rgba(52,44,40,${m})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l * t); g.stroke(); if (i % 2) { g.strokeStyle = `rgba(244,240,234,${m * 0.9})`; g.beginPath(); g.moveTo(x, y - 0.45); g.lineTo(x + l, y - 0.45 + l * t); g.stroke(); } }
}
