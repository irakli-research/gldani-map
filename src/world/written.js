// Words laid out on the grass in white: on the slope over the White Lake, read from the water. Seen on a satellite picture of June 2024; the strokes follow the
// plain capitals that can be told there, their width is judged by eye.
const FORM = { W: [[0, 1, 0.25, 0, 0.5, 0.75, 0.75, 0, 1, 1]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], I: [[0.5, 0, 0.5, 1]], T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], E: [[1, 0, 0, 0, 0, 1, 1, 1], [0, 0.5, 0.8, 0.5]], L: [[0, 1, 0, 0, 1, 0]], A: [[0, 0, 0.5, 1, 1, 0], [0.2, 0.36, 0.8, 0.36]], K: [[0, 0, 0, 1], [1, 1, 0, 0.42], [0.3, 0.6, 1, 0]] };
/** at: foot of the first letter; to: foot of the end of the last one, metres of the board; h: height of the letters */
export const WORDS = [{ text: 'WHITE', at: [670.7, 1454.5], to: [656.6, 1454.3], h: 4.3 }, { text: 'LAKE', at: [654.4, 1454], to: [642.6, 1452.8], h: 4.3 }];
export function strokes(list = WORDS) {
  const out = []; for (const { text, at, to, h } of list) { const n = text.length, dx = (to[0] - at[0]) / n, dy = (to[1] - at[1]) / n, l = Math.hypot(dx, dy), up = [(-dy / l) * h, (dx / l) * h];
    [...text].forEach((c, i) => { for (const s of FORM[c]) { const pts = []; for (let j = 0; j < s.length; j += 2) { const u = i + 0.12 + s[j] * 0.72, v = s[j + 1]; pts.push([at[0] + dx * u + up[0] * v, at[1] + dy * u + up[1] * v]); } out.push({ pts, w: 0.5 }); } }); }
  return out;
}
