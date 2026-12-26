// Lit name of the Public Service Hall, the flower beside it and the board at the pavement: drawn here after the photographs, nothing is cut from them.
/** name: [text, width, height] in metres; what has no text is drawn below */
const WORDS = { flower: [null, 2.64, 2.64], small: ['იუსტიციის', 4.45, 0.76], big: ['სახლი', 4.6, 1.1], board: [null, 1, 1.55] };
const W = 1024;
/** Where everything lies on the sheet: [left, top, width, height] in its pixels */
export const SHEET = { w: W, h: 640, at: { flower: [6, 6, 396, 396], small: [410, 6, 608, 104], big: [410, 120, 608, 146], board: [410, 276, 226, 350] } };
export const size = (n) => WORDS[n].slice(1);
/** Corners on the sheet, from the lower left round to the upper left */
export const tile = (n) => { const [l, t, w, h] = SHEET.at[n], a = l / SHEET.w, b = (l + w) / SHEET.w, c = t / SHEET.h, d = (t + h) / SHEET.h; return [[a, d], [b, d], [b, c], [a, c]]; };

/** Seven double leaves round an open middle, a gap at the top. r: outer radius */
function flower(g, x, y, r) {
  const P = (q, a) => [x + r * q * Math.cos(a), y - r * q * Math.sin(a)], D = Math.PI / 180;
  for (let i = 0; i < 7; i++) { const m = (90 + 25.714 + i * 51.4286) * D, half = (s) => [[1, 24.2], [1.012, 17], [1.01, 9.5], [0.955, 6.4], [0.87, 2.6], [0.79, 2.2], [0.735, 0]].map(([q, a]) => P(q, m + s * a * D)), A = half(1), B = half(-1).reverse(), n1 = [[0.80, 23.8], [0.62, 20], [0.5, 9.5], [0.5, 0]].map(([q, a]) => P(q, m + a * D)), n2 = [[0.5, -9.5], [0.62, -20], [0.80, -23.8], [1, -24.2]].map(([q, a]) => P(q, m + a * D));
    g.beginPath(); g.moveTo(...A[0]); g.bezierCurveTo(...A[1], ...A[2], ...A[3]); g.bezierCurveTo(...A[4], ...A[5], ...A[6]); g.bezierCurveTo(...B[1], ...B[2], ...B[3]); g.bezierCurveTo(...B[4], ...B[5], ...B[6]); g.bezierCurveTo(...n2[2], ...n2[1], ...P(0.52, m - 11 * D)); g.quadraticCurveTo(...P(0.485, m - 4 * D), ...P(0.485, m)); g.quadraticCurveTo(...P(0.485, m + 4 * D), ...P(0.52, m + 11 * D)); g.bezierCurveTo(...n1[1], ...n1[0], ...A[0]); g.closePath(); g.fill(); }
}
const write = (g, t, x, y, w, h, weight = 800) => { g.save(); g.font = `${weight} 100px "Noto Sans Georgian", sans-serif`; g.textBaseline = 'alphabetic'; const m = g.measureText(t), a = m.actualBoundingBoxAscent, d = m.actualBoundingBoxDescent, l = m.actualBoundingBoxLeft, r = m.actualBoundingBoxRight; g.translate(x, y); g.scale(w / (l + r), h / (a + d)); g.fillText(t, l, a); g.restore(); };
/** Paints the sheet; canvas(w, h) makes the surface, k is the scale */
export function paint(canvas, k = 1) {
  const c = canvas(Math.round(SHEET.w * k), Math.round(SHEET.h * k)), g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; const at = SHEET.at; { const [l, t, w] = at.flower; flower(g, l + w / 2, t + w / 2, w / 2 - 4); } for (const n of ['small', 'big']) { const [l, t, w, h] = at[n]; write(g, WORDS[n][0], l + 4, t + 4, w - 8, h - 8); }
  { const [l, t, w, h] = at.board; g.fillStyle = '#f3f4f2'; g.fillRect(l, t, w, h); g.fillStyle = '#c9a45c'; flower(g, l + w / 2, t + 68, 46); g.fillStyle = '#3c4043'; write(g, 'იუსტიციის სახლი', l + 30, t + 132, w - 60, 22, 700); g.fillStyle = '#d3d6d6'; g.fillRect(l, t + 176, w, 3); g.fillStyle = '#23568c'; write(g, 'იუსტიციის', l + 26, t + 206, w - 52, 26, 700); write(g, 'სახლი', l + 26, t + 242, 104, 26, 700); g.fillStyle = '#5a6064'; write(g, 'PUBLIC SERVICE HALL', l + 26, t + 292, w - 52, 15, 600); }
  return c;
}
