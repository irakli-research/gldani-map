// Parts that several rows of shops share: a hall with back walls and roof, leaves of film, teeth over dentists' doors, plates with house numbers, round boards, boards hung aslant.
import { PAINT, Row, S } from './kit.js';
import { pen } from './sheet.js';

const ROOF = '#8d8a84', RENDER = '#b3aa9c', PVC = '#e6e6e2';
/** Opens a model whose heights are written above the sea of the map; zero: the height it is placed at */
export const opener = (page, zero) => (ground) => { const k = new Row((u, v) => ground(u, v) + zero, page); k.from(0, 0, -zero); return k; };
/** Back, sides and roof of a hall L wide and D deep; low: down to where; windows in the back wall */
export function hall(k, L, D, low, top, { col = RENDER, m = S.plaster, sill = top - 2.9, north = true, south = true, edge = 0.25 } = {}) {
  const W = []; for (let x = 1.4; x + 1.9 < L; x += 3.4) W.push([x, sill, x + 1.8, sill + 1.5]); k.wall([L, D], [0, D]); k.holed(0, low, L, top, W, 0, 0.16, col, m); for (const [a, b, c, d] of W) k.glaze(a, b, c, d, 0.16, 2, 1, PVC, S.glass);
  if (north) { k.wall([L, 0], [L, D]); k.sheet(0, low, D, top, 0, col, m); } if (south) { k.wall([0, D], [0, 0]); k.sheet(0, low, D, top, 0, col, m); } k.at(); const t = top - edge, R = [[0, 0.2], [L, 0.2], [L, D], [0, D]]; k.flat(R, t, ROOF, S.roof);
  if (edge > 0.06) { k.box(0, D - 0.22, t, L, D - 0.001, top, col, S.plaster, 'db'); k.box(0.001, 0.2, t, 0.22, D - 0.22, top, col, S.plaster, 'dl'); k.box(L - 0.22, 0.2, t, L - 0.001, D - 0.22, top, col, S.plaster, 'dr'); }
}
export const leaf = (k, a, z0, b, z1, o, y = 0) => k.board(a, z0, b, z1, y - 0.03, { ...o, d: 0.01 });
/** A tooth cut out of a board that stands out from the wall, with names on it */
export function tooth(k, x, z0, z1, reach, t, { col = '#e9e8e4', gap = 0.12, y = 0 } = {}) {
  const p = [...k.o], h = z1 - z0, O = [[0.3, 0], [0.42, 0.34], [0.5, 0.4], [0.58, 0.34], [0.72, 0], [0.82, 0.08], [0.88, 0.45], [1, 0.72], [0.93, 0.94], [0.72, 1], [0.5, 0.93], [0.28, 1], [0.07, 0.94], [0, 0.72], [0.12, 0.45], [0.18, 0.08]].map(([a, b]) => [a * reach, z0 + b * h]);
  for (const s of [1, -1]) { s > 0 ? k.at0(p, x, y - gap - reach, Math.PI / 2) : k.at0(p, x, y - gap, -Math.PI / 2); k.plate(O, 0, 0.06, col, S.metal); if (t) k.board(reach * 0.14, z0 + h * 0.5, reach * 0.86, z0 + h * 0.93, -0.064, { g: col, d: 0.004, t }); } k.o = p; k.box(x - 0.02, y - gap - 0.05, z0 + h * 0.75, x + 0.02, y, z0 + h * 0.78, '#2b2d2f', S.metal);
}
/** A flat tooth on a wall */
export const badge = (k, x, z, w, h, y, col = '#e9e8e4') => k.plate([[0.3, 0], [0.42, 0.34], [0.5, 0.4], [0.58, 0.34], [0.72, 0], [0.84, 0.1], [0.88, 0.45], [1, 0.72], [0.93, 0.94], [0.72, 1], [0.5, 0.93], [0.28, 1], [0.07, 0.94], [0, 0.72], [0.12, 0.45], [0.16, 0.1]].map(([a, b]) => [x + a * w, z + b * h]), y, 0.08, col, S.metal);
export const plate = (k, x, z, no, y = 0) => k.board(x - 0.25, z - 0.14, x + 0.25, z + 0.14, y, { g: '#3d7fc2', d: 0.03, t: [[no, 0.28, 0.2, 0.44, 0.6, '#f0f3f5']] });
export const round = (k, x, z, r, y, d, o) => { const P = Array.from({ length: 24 }, (_, i) => [x + Math.cos(i * 0.2618) * r, z + Math.sin(i * 0.2618) * r]); k.plate(P, y, d, o.rim ?? o.g, S.metal); if (o.draw || o.t) k.board(x - r * 0.7, z - r * 0.7, x + r * 0.7, z + r * 0.7, y - d - 0.004, { ...o, d: 0.004 }); };
/** An oval board that stands out from the wall and is read from both sides; r: half its height, wide: how much wider than high */
export function oval(k, x, z, r, wide, o, { gap = 0.15, y = 0 } = {}) {
  const p = [...k.o], w = r * wide, P = Array.from({ length: 28 }, (_, i) => [w + Math.cos(i * 0.2244) * w, z + Math.sin(i * 0.2244) * r]);
  for (const s of [1, -1]) { s > 0 ? k.at0(p, x + 0.04, y - gap - 2 * w, Math.PI / 2) : k.at0(p, x - 0.04, y - gap, -Math.PI / 2); k.plate(P, 0, 0.05, o.rim ?? o.g, S.metal); k.board(w * 0.3, z - r * 0.7, w * 1.7, z + r * 0.7, -0.054, { ...o, d: 0.004 }); } k.o = p; k.box(x - 0.02, y - gap - 0.05, z + r * 0.4, x + 0.02, y, z + r * 0.4 + 0.04, '#2b2d2f', S.metal);
}
/** Fan palm in the pavement: trunk of old leaf stems and a round head of stiff fans */
export function palm(k, x, y, z, h, r = 1.15) {
  k.tube([[x, y, z - 0.2], [x + 0.03, y, z + h * 0.5], [x, y, z + h]], 0.15, 7, '#5b4a37', S.stone); let n = 11; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 30; i++) {
    const a = i * 2.39996, e = 1.25 - (i / 30) * 2.1, L = r * (0.8 + 0.25 * rnd()), c = Math.cos(a), s = Math.sin(a), q = Math.cos(e) * 0.45 * L, Z = z + h + Math.sin(e) * 0.45 * L, o = [x + c * q, y + s * q, Z], col = ['#4c6a35', '#5a783c', '#425c30', '#6a8344'][i % 4]; k.beam([x, y, z + h - 0.05], o, 0.02, 0.02, '#6f7d45', S.metal);
    for (let j = -3; j <= 3; j++) { const t = a + j * 0.3, l = L * 0.62 * (1 - Math.abs(j) * 0.06), C = Math.cos(t), D = Math.sin(t), tip = [o[0] + C * l * Math.cos(e), o[1] + D * l * Math.cos(e), Z + Math.sin(e) * l - 0.12 * l], m = [o[0] + C * l * 0.5 * Math.cos(e), o[1] + D * l * 0.5 * Math.cos(e), Z + Math.sin(e) * l * 0.5], b = 0.055; const Q = [o, [m[0] - D * b, m[1] + C * b, m[2]], tip, [m[0] + D * b, m[1] - C * b, m[2]]]; k.quad(...Q, col, S.metal); k.quad(...[...Q].reverse(), col, S.metal); }
  }
}
/** Market umbrella: four or more slopes with a small hanging edge */
export function umbrella(k, x, y, z, top, r, col, n = 4) {
  const rim = top - r * 0.42, P = Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) * 2 * Math.PI) / n; return [x + (Math.cos(a) * r) / Math.cos(Math.PI / n), y + (Math.sin(a) * r) / Math.cos(Math.PI / n)]; }); k.tube([[x, y, z - 0.1], [x, y, top - 0.05]], 0.03, 6, '#b9bab6', S.metal);
  P.forEach((a, i) => { const b = P[(i + 1) % n], A = [...a, rim], B = [...b, rim], t = [x + (a[0] - x) * 0.02, y + (a[1] - y) * 0.02, top], T = [x + (b[0] - x) * 0.02, y + (b[1] - y) * 0.02, top], a0 = [...a, rim - 0.18], b0 = [...b, rim - 0.18], back = (...Q) => { k.quad(...Q, col, S.metal); k.quad(...Q.reverse(), col, S.metal); }; back(A, B, T, t); back(a0, b0, B, A); });
}
/** Coffee kiosk: grey booth with a deep fascia, posters on all sides */
export function booth(k, L, D, z, h, { col = '#676b6a', name = 'ტემპო', sub = 'TEMPO' } = {}) {
  const f = z + h - 0.62, pic = (n) => ({ g: '#1d1f1f', name: `snack${n}`, t: [[sub, 0.12, 0.05, 0.46, 0.07, '#dfe3e0']], draw: (p) => { p.disc(0.66, 0.085, 0.035, '#3f8a5a'); [['#c98a4a', '#e3c48c', '#a8483a'], ['#6a3f2c', '#d9b27a', '#b5402f'], ['#d99a4a', '#8a4a30', '#e9d9b0']][n % 3].forEach((c, i) => p.pill(0.16 + i * 0.05, 0.28 + i * 0.2, 0.62, 0.15, c, 0.5)); p.print(0.16, 0.9, 0.5, 0.06, 2, '#8d9290'); } });
  const o = [...k.o]; [[0, 0, L, 0], [L, 0, D, 1], [L, D, L, 2], [0, D, D, 3]].forEach(([x, y, l, i]) => { k.at0(o, x, y, (i * Math.PI) / 2); k.sheet(0, z - 0.4, l, f, 0, '#a9adac', S.metal); const n = Math.max(1, Math.round(l / 1.5)), w = l / n; for (let j = 0; j < n; j++) leaf(k, j * w + 0.14, z + 0.35, (j + 1) * w - 0.14, f - 0.12, pic(i + j), 0); k.box(-0.16, -0.16, f, l + 0.16, 0.1, z + h, col, S.metal); if (i !== 2) { k.board(l * 0.24, f + 0.16, l * 0.8, f + 0.58, -0.17, { g: col, d: 0.01, t: [[i ? sub : name, 0.2, 0.1, 0.8, 0.8, '#eceeed']], draw: (p) => p.disc(0.09, 0.5, 0.42, '#eceeed', 0.09).disc(0.09, 0.5, 0.3, '#2f6a48') }); k.board(l * 0.5, f - 0.02, l * 0.86, f + 0.15, -0.19, { g: '#2f7a50', d: 0.02, t: [['ყავა და მეტი', 0.1, 0.18, 0.8, 0.6, '#eceeed']] }); } });
  k.o = o; k.box(-0.15, -0.15, z + h - 0.03, L + 0.15, D + 0.15, z + h, '#8d9190', S.metal, 'd');
}
/** Board of a pawnshop on a lamp post, seen from both sides */
export const poster = (k, x, y, z) => k.blade(x, z, z + 1.15, 0.74, { g: '#e6e4e0', edge: '#2b2d2f', thick: 0.08, t: [['ოქროს ლომბარდი', 0.08, 0.05, 0.84, 0.07, '#8a3a3c'], ['კაპიტალი', 0.1, 0.74, 0.8, 0.1, '#3a3c40']], draw: (p) => p.rect(0.12, 0.17, 0.76, 0.5, '#b8363c').rect(0.12, 0.17, 0.76, 0.2, '#c9484c').rect(0.2, 0.24, 0.44, 0.05, '#efe2de').rect(0.2, 0.31, 0.3, 0.04, '#efe2de').disc(0.42, 0.55, 0.09, '#d9b34a').disc(0.6, 0.57, 0.07, '#e0bf5c').poly([[0.62, 0.88], [0.7, 0.92], [0.62, 0.96]], '#b8363c').poly([[0.74, 0.88], [0.82, 0.92], [0.74, 0.96]], '#b8363c') }, 0.12, y);
/** A board hung aslant: corners as [x, z] from the lower left round to the upper left */
export function slant(k, P, y, { g = '#e9e9e6', t = [], draw, px = 56, name = '' } = {}) {
  const w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), h = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]), uv = k.page.room(JSON.stringify([name, g, t, w.toFixed(2), h.toFixed(2)]), w * px, h * px, (c, W, H) => { c.fillStyle = g; c.fillRect(-2, -2, W + 4, H + 4); const p = pen(c, W, H); draw?.(p); for (const [s, a, b, e, f, col, q] of t) p.text(s, a, b, e, f, col, q); });
  return k.quad(...P.map(([x, z]) => [x, y, z]), '#ffffff', S.picture, uv);
}
/** Goes round a front seen from above, corner by corner, and calls make(length, number) with the axes on each wall */
export function around(k, P, make) { P.slice(1).forEach((b, i) => make(k.wall(P[i], b), i)); k.at(); }
/** The same line d metres farther out (to the left of its way) */
export function outward(P, d) {
  return P.map((p, i) => { const N = []; for (const [a, b] of [[P[i - 1], p], [p, P[i + 1]]]) if (a && b) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); } const n = [0, 1].map((e) => N.reduce((s, v) => s + v[e], 0) / N.length), q = n[0] ** 2 + n[1] ** 2; return [p[0] + (n[0] / q) * d, p[1] + (n[1] / q) * d]; });
}
/** Letters that stand out from the plane y by themselves, fitted between x0, z0 and x1, z1 */
export function letters(k, text, x0, z0, x1, z1, y, col, { thick = 0.12, px = 72, weight = 700 } = {}) {
  const w = x1 - x0, h = z1 - z0, uv = k.page.room(JSON.stringify(['letters', text, weight, w.toFixed(2), h.toFixed(2)]), w * px, h * px, (c, W, H) => pen(c, W, H).text(text, 0.004, 0.02, 0.992, 0.96, '#ffffff', { weight, full: true })), low = '#' + [1, 3, 5].map((i) => Math.round(parseInt(col.slice(i, i + 2), 16) * 0.5).toString(16).padStart(2, '0')).join('');
  for (const t of [0, 0.35, 0.7, 1]) k.quad([x0, y - 0.02 - thick * t, z0], [x1, y - 0.02 - thick * t, z0], [x1, y - 0.02 - thick * t, z1], [x0, y - 0.02 - thick * t, z1], t < 1 ? low : col, S.letter, uv); return k;
}
/** Steel rack behind letters: rails and uprights in the plane y, legs back to the roof */
export function rack(k, x0, x1, z0, z1, y, { step = 1.6, back = 0.7, col = '#8f9496', r = 0.025 } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / step)); for (const t of [0.22, 0.78]) k.tube([[x0, y, z0 + (z1 - z0) * t], [x1, y, z0 + (z1 - z0) * t]], r, 4, col, S.metal); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; k.tube([[x, y, z0], [x, y, z1]], r, 4, col, S.metal); if (back) k.tube([[x, y, z0 + (z1 - z0) * 0.7], [x, y + back, z0]], r, 4, col, S.metal); }
}
/** Railing: posts, a rail on top and thin rails under it; P: its line seen from above, each point with its height */
export function rails(k, P, h = 1, { n = 3, col = '#2f3133', step = 1.6, r = 0.022 } = {}) {
  P.slice(1).forEach((b, i) => { const a = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / step)); for (let j = i ? 1 : 0; j <= m; j++) { const q = a.map((v, e) => v + ((b[e] - v) * j) / m); k.tube([[q[0], q[1], q[2] - 0.05], [q[0], q[1], q[2] + h]], r, 4, col, S.metal); } for (let j = 0; j <= n; j++) { const z = h * (1 - (j * 0.82) / (n || 1)); k.tube([[a[0], a[1], a[2] + z], [b[0], b[1], b[2] + z]], j ? r * 0.6 : r * 1.15, 4, col, S.metal); } });
}
/** Several drawings that share one strip of the sheet; P: [left, top, width, height] in dots by name; draw(name, context, width, height). Gives back what puts one of them on the plane y */
export function strip(k, key, P, draw) {
  const L = Object.entries(P), W = Math.max(...L.map(([, [x, , w]]) => x + w)), H = Math.max(...L.map(([, [, y, , h]]) => y + h)), [A, B, , D] = k.page.room(key, W, H, (c) => { for (const [n, [x, y, w, h]] of L) { c.save(); c.beginPath(); c.rect(x - 1.5, y - 1.5, w + 3, h + 3); c.clip(); c.translate(x, y); draw(n, c, w, h); c.restore(); } });
  const U = (x) => A[0] + ((B[0] - A[0]) * (x - 0.5)) / (W - 1), V = (y) => D[1] + ((A[1] - D[1]) * (y - 0.5)) / (H - 1);
  return (n, a, z0, b, z1, y, col = PAINT) => { const [x, t, w, h] = P[n], [u, v, p, q] = [U(x + 0.5), U(x + w - 0.5), V(t + 0.5), V(t + h - 0.5)]; return k.quad([a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1], col, S.picture, [[u, q], [v, q], [v, p], [u, p]]); };
}
