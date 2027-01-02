// The housing estate behind the Akhmeteli Theatre: three cream towers on a dark foot with a grey stair shaft between solid balconies, a long block of loggias between strips of windows, two blocks with three
// wings in white and olive, one in cream, and a block in stripes of dark green, slate and cream. Read off panoramas taken from a car on 29 August 2023 (Mapillary, by akalongman, CC BY-SA 4.0); none is
// kept here. The seen fronts were set upright and measured: widths are good to about half a metre, heights to about one. Sides that no panorama shows repeat the seen ones; roofs are assumed.
// Everything is given in the metres of the board; heights above the sea of the map. A wall runs from left to right as one sees it from outside, y goes into the house.
import { deck } from './hexgarden.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { SOUTH } from './sheet.js';
import { bow, pane, strip } from './southtowers.js';

const CREAM = '#d8d2c6', FOOT = '#808183', PALE = '#b3b2af', SLATE = '#6f7174', WHITE = '#dcdad6', PIPE = '#d8d6d0', SHADE = '#a9a295', IRON = '#33302e', GLASS = ['#86827a', '#7c868c', '#8d9499'];
const P = S.plaster, each = (a, b, f) => { for (let i = a; i < b; i++) f(i); };
const win = (k, x, z, w, h, y = 0, n = w > 1.5 ? 3 : w > 0.95 ? 2 : 1, col) => pane(k, x, z, w, h, y, n, col, GLASS[(k.no * 7) % 3]);
const pipe = (k, x, z0, z1, y = 0) => k.pole(x, y - 0.09, z0, z1, 0.065, 0.065, 5, PIPE, S.metal);
/** Thin upright bars with a rail along a straight or bent line */
const bars = (k, Q, z, h = 1, step = 0.24) => { for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / step)); for (const e of [0.08, h - 0.05]) k.quad([...a, z + e], [...b, z + e], [...b, z + e + 0.05], [...a, z + e + 0.05], IRON, S.metal); for (let j = 0; j <= n; j++) { const t = j / n, d = 0.014 / L, p = [a[0] + (b[0] - a[0]) * (t - d), a[1] + (b[1] - a[1]) * (t - d)], q = [a[0] + (b[0] - a[0]) * (t + d), a[1] + (b[1] - a[1]) * (t + d)]; k.quad([...p, z + 0.08], [...q, z + 0.08], [...q, z + h], [...p, z + h], IRON, S.metal); } } };
/** Floor of a balcony over an outline that is closed by the wall, and what runs along its edge Q */
function edge(k, Q, R, z, kind, col, slab = '#c3bdb0') {
  const solid = kind === 'solid'; strip(k, Q, z - 0.24, solid ? z + 0.98 : z + 0.04, solid ? col : slab); k.deep(2).flat(R, z - 0.24, '#a29c90', P).deep(1).flat(R, z, '#938d83', P).deep();
  if (solid) strip(k, Q.map(([x, y]) => [x, y + 0.1]).reverse(), z, z + 0.98, SHADE); else if (kind === 'bars') bars(k, Q, z); else if (kind === 'shut') { strip(k, Q, z, z + 0.95, col); k.sweep(Q, z + 0.95, z + 2.66, 3, 1, '#9aa1a3', S.glass); }
}
/**
 * A column of loggias or balconies from a to b: a niche r deep, floors that stand out by p. z(i): heights of the floors; from, to: storeys; kind(i): solid, bars, shut or none;
 * open: the side without a wall, where the loggia goes round the corner ('l', 'r'); doors: middle and width of the doors in the wall behind
 */
function loggias(k, a, b, { r = 1.2, p = 0, z, from = 0, to, kind = () => 'solid', col = CREAM, back = SHADE, side = back, open = '', slab, doors = [[0.5, Math.min(2.2, b - a - 0.5)]] }) {
  const z0 = z(from), z1 = z(to); if (r > 0) { k.deep(1).sheet(a, z0, b, z1, r, back, P); if (open !== 'l') k.side(0, z0, r, z1, a, side, P); if (open !== 'r') k.side(r, z0, 0, z1, b, side, P); k.deep(2).quad([a, 0, z1], [a, r, z1], [b, r, z1], [b, 0, z1], '#a29c90', P).deep(); }
  each(from, to, (i) => { const Q = p > 0 ? [[a, 0], [a, -p], [b, -p], [b, 0]] : [[a, 0.002], [b, 0.002]], R = [[a, -p], [b, -p], [b, r], [a, r]], w = kind(i); edge(k, Q, R, z(i), w, col, slab); if (w !== 'shut') for (const [t, e] of doors) win(k, a + (b - a) * t, z(i) + 0.08, e, 2.2, r); });
}
/** Wall with gaps where the loggias are */
const wall = (k, L, z0, z1, gaps, col, y = 0, m = P) => { let u = 0; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[L, L]])) { if (a > u + 0.01) k.sheet(u, z0, a, z1, y, col, m); u = Math.max(u, b); } };
/** Foot of a house: a wall down into the ground */
const foot = (k, L, z, col, y = 0, a = 0) => k.sheet(a, z - 12, L, z, y, col, P);
const rim = (k, L, z, col, y = 0) => k.box(0, y - 0.07, z - 0.24, L, y, z, col, S.concrete, 'l');

// ---- Three towers of thirteen cream storeys on two dark ones ----
/** ring: the cream storeys; street: which wall looks at the street; zb: where the cream begins; foot: what stands along the street */
const SHAFT = 2.75, RISE = 3.2, UP = 13;
export const TOWERS = {
  creamtower1: { o: [-328, -1549], zero: 26.5, zb: 33.2, ring: [[-313.3, -1559.7], [-309.3, -1545.3], [-338.5, -1537.4], [-342.5, -1551.8]], street: 3, wins: [[7, 1.35], [9.75, 1.75]], stripe: '#b4b3b0', panel: '#8d8d8c' },
  creamtower2: { o: [-353, -1516], zero: 27.6, zb: 34.6, ring: [[-361.3, -1535], [-345.9, -1535.7], [-344.1, -1497.8], [-359.5, -1497.1]], street: 3, wins: [[7.8, 1.6], [10.8, 1.5], [14, 1.6]], stripe: '#9b9c9f', panel: '#66686d' },
  creamtower3: { o: [-319, -1484], zero: 29.6, zb: 36.2, ring: [[-332.4, -1494.9], [-302, -1487.7], [-305.5, -1472.5], [-336, -1479.7]], street: 2, wins: [[7, 1.35], [9.75, 1.75]], stripe: '#a9a9a8', panel: '#808184', box: true },
};
const CORNER = 3.4, DEEP = 1.4;
function shaft(k, c, q, z, T) { // grey wall set back between the balconies: brown slats at both sides, a pale band at every floor
  const a = c - SHAFT, b = c + SHAFT, y = 1.25, g = q.zb - 2.3; k.sheet(a, g, b, T, y, q.panel, S.concrete); k.side(0, g, y, T, a, SLATE, P); k.side(y, g, 0, T, b, SLATE, P); k.deep(2).quad([a, 0, T], [a, y, T], [b, y, T], [b, 0, T], '#6b6d70', P).deep();
  each(-1, UP, (i) => { const u = z(i); k.sheet(a, u - 0.26, b, u + 0.24, y - 0.03, q.stripe, S.concrete); for (const [p, e] of [[a + 0.12, a + 1.02], [b - 1.02, b - 0.12]]) k.sheet(p, u + 0.24, e, u + RISE - 0.26, y - 0.02, '#4f3d35', S.slat); });
  k.box(a - 0.45, -0.7, g - 0.55, b + 0.45, y, g, '#4b403a', S.metal); k.box(a - 0.4, -0.6, g - 0.95, b + 0.4, y, g - 0.55, '#b3a78f', P, 'u'); k.sheet(a, q.zero - 6, b, g - 0.9, y, '#4d4f52', P); k.window(c - 1.1, k.here(c, 0.6) + 0.1, c + 1.1, g - 1.2, y - 0.04, { n: 2, sub: 0.75, col: '#3a3c3e', glass: '#4c5154' });
}
function front(k, L, q, z, T, street) {
  const c = L / 2, B = [SHAFT, SHAFT + 2.3], ends = street ? CORNER : 0, gaps = [[c - B[1], c + B[1]]]; if (street) gaps.push([0, CORNER], [L - CORNER, L]); wall(k, L, q.zb, T, gaps, CREAM); rim(k, L, T + 0.75, '#bcb5a6'); k.sheet(0, T, L, T + 0.55, 0, CREAM, P);
  for (const s of [-1, 1]) { const a = s < 0 ? c - B[1] : c + B[0], b = a + B[1] - B[0]; loggias(k, a, b, { r: DEEP, p: 0.7, z, to: UP, side: CREAM, doors: [[s < 0 ? 0.4 : 0.6, 1.7]] }); if (!street && s < 0) continue; each(0, UP, (i) => (i * 5 + s) % 4 === 1 && k.cooler(s < 0 ? b - 0.6 : a + 0.6, z(i) + 1.15, DEEP)); }
  for (const [x, w] of q.wins) for (const s of [-1, 1]) each(0, UP, (i) => win(k, c + s * x, z(i) + 0.85, w, 1.55));
  if (street) { shaft(k, c, q, z, T); loggias(k, 0, ends, { r: DEEP, p: 0, z, to: UP, open: 'l', back: '#8f8b83' }); loggias(k, L - ends, L, { r: DEEP, p: 0, z, to: UP, open: 'r', back: '#8f8b83' }); } else { k.sheet(c - SHAFT, q.zb, c + SHAFT, T, 0.02, CREAM, P); for (const s of [-1, 1]) each(0, UP, (i) => win(k, c + s * 1.3, z(i) + 0.85, 1.35, 1.55)); if (L > 35) k.cooler(3, z(4) + 1, 0); }
  // The cream storeys stand out by a metre over the dark foot, on short beams
  const y = 1; for (const [a, b] of street ? [[0, c - SHAFT], [c + SHAFT, L]] : [[0, L]]) k.deep(2).quad([a, 0, q.zb], [a, y, q.zb], [b, y, q.zb], [b, 0, q.zb], '#aaa498', P); k.deep(); for (let x = 0.3; x < L; x += (L - 0.6) / Math.round(L / 3.2)) if (Math.abs(x - c) > SHAFT + 0.4 || !street) k.box(x - 0.16, 0.04, q.zb - 0.4, x + 0.16, y, q.zb, '#b9b3a6', P, 'ul');
  wall(k, L, q.zero - 8, q.zb, street ? [[c - SHAFT, c + SHAFT]] : [], FOOT, y); for (const x of [4.2, 7.4, 10.6, 13.8, 17]) if (x < c - 0.9) for (const s of [-1, 1]) win(k, c + s * x, q.zb - 2.15, 1.5, 1.6, y, 2); k.at();
}
/** Narrow end: blank and pale; balconies at the corner to the yard, the loggia of the street goes round the other one. yard: 'l' or 'r', where the yard is */
function end(k, L, q, z, T, yard, far) {
  const l = yard === 'l', W = 5.6, a = l ? 1 : L - W - 1, b = a + W, e = DEEP; wall(k, L, q.zb, T, l ? [[a, b], [L - e, L]] : [[a, b], [0, e]], PALE); k.sheet(0, T, L, T + 0.55, 0, PALE, P); rim(k, L, T + 0.75, '#a3a29e');
  loggias(k, a, b, { r: 1, p: 1.15, z, to: q.box && far ? UP - 1 : UP, side: PALE, back: PALE, doors: [[0.3, 1.3], [0.72, 1.3]] }); if (q.box && far) { k.box(a - 0.4, -1.3, z(UP - 1) - 0.3, b + 0.6, 1, T + 0.2, CREAM, P); win(k, a + 1.4, z(UP - 1) + 0.9, 1, 1.3, -1.3); }
  const [c, d] = l ? [L - e, L] : [0, e]; each(0, UP, (i) => edge(k, [[c, 0.002], [d, 0.002]], [[c, 0], [d, 0], [d, 0.02], [c, 0.02]], z(i), 'solid', CREAM)); pipe(k, l ? L - e - 0.12 : e + 0.12, q.zero - 1, T);
  if (q.box) each(0, UP, (i) => win(k, l ? b + 2 : a - 2, z(i) + 1.1, 0.5, 0.9, 0, 1)); wall(k, L - 1, q.zero - 8, q.zb, [[0, 1]], FOOT); k.at();
}
/** Shops along the foot of the towers, on the wall one metre back */
const SHOPS = {
  creamtower1(k, L, f) { for (const [a, b] of [[1, 4.2], [4.7, 7.9], [8.4, 11.4]]) { k.shop(a, f, b, f + 2.7, 0.97, { n: 3, door: -1, col: '#45474a' }); for (let x = a; x < b - 0.1; x += 0.45) { const w = Math.min(0.9, b - x); k.quad([x, 0.9, f + 0.1], [x + 0.05, 0.9, f + 0.1], [x + w, 0.9, f + 2.6], [x + w - 0.05, 0.9, f + 2.6], '#c9c8c4', S.metal); k.quad([x + w - 0.05, 0.89, f + 0.1], [x + w, 0.89, f + 0.1], [x + 0.05, 0.89, f + 2.6], [x, 0.89, f + 2.6], '#c9c8c4', S.metal); } }
    k.shop(18.6, f, 23.2, f + 2.5, 0.97, { n: 4, door: 1, col: '#55585a' }); k.board(18.6, f + 2.6, 23.4, f + 3.7, 0.95, { g: '#dfe3d6', name: 'estategreens', draw: (p) => { for (let i = 0; i < 26; i++) p.disc(0.03 + 0.038 * i, 0.72 + 0.1 * ((i * 7) % 3), 0.11, ['#c8452f', '#d98a2b', '#6d9a3a', '#b9382f', '#e0b23c', '#4f7f35'][i % 6]); }, t: [['ხილ-ბოსტანი', 0.1, 0.1, 0.8, 0.42, '#b32f2a']] }); k.shop(24, f, 28.6, f + 2.5, 0.97, { n: 4, door: 2, col: '#55585a' }); k.board(23.9, f + 2.6, 28.8, f + 3.35, 0.95, { g: '#b3272b', name: 'estatemarket', t: [['მარკეტი', 0.2, 0.16, 0.6, 0.66, '#f3ecea']] }); },
  creamtower2(k, L, f) { k.shop(1.4, f, 15.4, f + 2.75, 0.97, { n: 9, door: 7, col: '#3c3e40' }); k.board(1.2, f + 2.85, 15.7, f + 3.65, 0.9, { g: '#6e1a2b', d: 0.4, name: 'estatewine', t: [['მაღაზია', 0.52, 0.2, 0.2, 0.58, '#e8dcdc']] });
    k.shop(22.4, f, 26, f + 2.5, 0.97, { n: 3, door: 1, col: '#2c2622' }); k.board(22.2, f + 2.55, 26.3, f + 3.7, 0.92, { g: '#2e2621', name: 'estaterest', edge: '#241d19', t: [['რესტორანი', 0.16, 0.3, 0.68, 0.4, '#d8cdb9']] }); k.shutter(26.6, f, 28.7, f + 2.7, 0.95, '#e3e3e0'); k.shutter(28.9, f, 31, f + 2.7, 0.95, '#e3e3e0');
    k.box(31.5, 0.2, f - 0.6, L, 1, f, '#77787a', S.concrete, 'd'); k.shop(31.8, f, 37.4, f + 2.5, 0.97, { n: 5, door: 2, col: '#2f3133' }); k.board(31.4, f + 2.6, L + 0.12, f + 3.55, 0.9, { g: '#eceded', d: 0.16, name: 'estatepharm', draw: (p) => ['#c2447c', '#eaa832', '#58a848', '#2f4d9a', '#58a848', '#eaa832', '#c2447c'].forEach((c, i) => p.disc(0.09 + i * 0.105, 0.5, 0.3, c)), t: [['აფთიაქი', 0.79, 0.28, 0.19, 0.44, '#2f4d9a']] }); },
  creamtower3(k, L, f) { for (const [a, b] of [[1.5, 5.3], [6.3, 10.1]]) k.shop(a, f, b, f + 2.6, 0.97, { n: 3, door: 1, col: '#45474a' }); for (const a of [20.6, 24.6]) k.shutter(a, f, a + 3.4, f + 2.5, 0.96, '#a3a5a5'); },
};
export const creamtower = (form) => (ground) => {
  const q = TOWERS[form], k = opener(SOUTH, q.zero)(ground), R = q.ring.map(([x, y]) => [x - q.o[0], y - q.o[1]]), z = (i) => q.zb + 0.35 + i * RISE, T = z(UP), s = q.street;
  R.forEach((A, i) => { const B = R[(i + 1) % 4], L = k.wall(A, B); if (i === s || i === (s + 2) % 4) { front(k, L, q, z, T, i === s); k.wall(A, B); if (i === s) { const g = Math.max(k.here(2, -0.5), k.here(L - 2, -0.5)) + 0.12; SHOPS[form](k, L, Math.min(g, q.zb - 6.1)); } k.at(); } else end(k, L, q, z, T, i === (s + 1) % 4 ? 'r' : 'l', i === (s + 1) % 4); });
  deck(k, R, T + 0.75, '#84817a'); const L = k.wall(R[s], R[(s + 1) % 4]); k.box(L / 2 - 3.4, 2.4, T + 0.4, L / 2 + 3.4, 8.2, T + 3, PALE, P, 'd'); k.box(L / 2 - 3.6, 2.2, T + 3, L / 2 + 3.6, 8.4, T + 3.16, '#5d5a55', S.roof); k.at(); return { k };
};
export const creamtowerTop = (form) => { const q = TOWERS[form], h = q.zb + 0.35 + UP * RISE + 0.75 - q.zero; return () => h; };

// ---- Three wings round a recess: two blocks in white and olive with twelve storeys, one in cream with seventeen ----
const OLIVE = '#85826a', MOSS = '#6f6c55', KHAKI = '#a7a78f';
const WINGS = [[-261, -1629.3], [-257.1, -1634.9], [-255.7, -1646.8], [-237.6, -1644.6], [-239.1, -1632.1], [-236.8, -1627.1], [-226.4, -1619.5], [-237.3, -1604.7], [-246.6, -1611.6], [-253.5, -1612.5], [-264, -1607.6], [-271.9, -1624.3]];
export const WINGED = {
  olivewings1: { o: [-325, -1624], zero: 22.2, n: 12, s: 3.05, z0: 22.6, ring: [[-339.4, -1623.4], [-337.8, -1630], [-340.9, -1641.7], [-323.3, -1646.3], [-320.1, -1634], [-316.1, -1630.2], [-303.7, -1627], [-308.3, -1609.3], [-319.5, -1612.2], [-326.2, -1610.5], [-334.2, -1602.1], [-347.6, -1614.7]] },
  olivewings2: { o: [-369, -1648], zero: 21, n: 12, s: 3.05, z0: 21.4, ring: [[-375.6, -1658.6], [-369, -1660.7], [-360.7, -1669.3], [-347.6, -1656.6], [-356.4, -1647.6], [-357.5, -1642.2], [-353.9, -1629.9], [-371.5, -1624.7], [-374.8, -1635.9], [-379.7, -1640.7], [-391.1, -1643.2], [-387.2, -1661.2]] },
  creamwings: { o: [-249, -1625], zero: 22.9, n: 17, s: 3.2, z0: 23.4, ring: WINGS, cream: true },
};
/** Floors 1 to 5 end before the corner, where a balcony goes round it; from the sixth on the corner is closed */
const HUNG = 6, BACK = 1.5;
function oliveEnd(k, L, q, z, T) {
  const c = L / 2; foot(k, L - BACK, z(1), KHAKI, 0, BACK); k.sheet(BACK, z(1), L - BACK, z(HUNG), 0, WHITE, P); k.sheet(0, z(HUNG), L, T, 0, WHITE, P); k.deep(2).quad([0, 0, z(HUNG)], [0, BACK, z(HUNG)], [L, BACK, z(HUNG)], [L, 0, z(HUNG)], '#a5a49a', P).deep(); k.box(BACK, -0.08, z(1) - 0.12, L - BACK, 0, z(1) + 0.06, '#bdbca8', S.concrete, 'l');
  // The olive field stands out from the second floor up and runs a metre over the roof, with a row of small openings there
  const a = 3.6, b = 9.9, d = 0.55; k.box(a, -d, z(2) - 0.25, b, 0.4, T + 1.05, OLIVE, P); for (let i = 0; i < 4; i++) k.sheet(a + 0.85 + i * 1.35, T + 0.3, a + 1.3 + i * 1.35, T + 0.75, -d - 0.01, '#3b3a31', P);
  for (const x of [5.5, 8]) { each(2, q.n, (i) => win(k, x, z(i) + 0.75, 0.78, 1.5, -d)); win(k, x, z(1) + 0.75, 0.9, 1.45); win(k, x, z(0) + 1, 1, 1.3); } each(1, q.n, (i) => win(k, 1.9, z(i) + 0.9, 0.7, 1.35)); win(k, 11.2, z(1) + 0.75, 1.7, 1.5); win(k, 11.2, z(0) + 1, 1.7, 1.3); each(4, q.n, (i) => win(k, 15, z(i) + 0.8, 0.95, 1.4));
  // Beside it balconies with an olive cheek on the far side and bars on the near one; small ones on the left
  each(2, q.n, (i) => { const y = z(i), Q = [[b, 0], [b, -1.15], [b + 1.5, -1.15]], W = [[b + 1.5, -1.15], [b + 2.3, -1], [b + 2.75, 0]]; k.deep(2).flat([[b, 0], ...Q.slice(1), ...W.slice(1)], y - 0.24, '#77745f', P).deep(1).flat([[b, 0], ...Q.slice(1), ...W.slice(1)], y, '#918e7c', P).deep(); strip(k, Q.slice(1), y - 0.24, y + 0.06, OLIVE); bars(k, Q.slice(1), y); strip(k, W, y - 0.24, y + 0.98, OLIVE); win(k, 11.2, y + 0.08, 1.7, 2.2); const V = [[2.5, 0], [2.5, -0.9], [a, -0.9]], U = [[2.5, 0], [2.5, -0.9], [a, -0.9], [a, 0]]; k.deep(2).flat(U, y - 0.24, '#77745f', P).deep(1).flat(U, y, '#918e7c', P).deep(); strip(k, V, y - 0.24, y + 0.98, OLIVE); win(k, 3.05, y + 0.08, 0.75, 2.2, 0, 1); });
  rim(k, a, T, '#a4a28a'); k.box(b, -0.07, T - 0.24, L, 0, T, '#a4a28a', S.concrete, 'l'); k.at();
}
/** Wall between the end of a wing (left at u = 0, else right at u = L) and the recess */
function oliveSide(k, L, q, z, T, left) {
  const X = (u) => (left ? u : L - u), at = (a, b) => [Math.min(X(a), X(b)), Math.max(X(a), X(b))], W = 6.4, [a, b] = at(0, W), [c, d] = at(W + 0.1, W + 2.4), [e, f] = at(L - 2.7, L - 0.5);
  foot(k, left ? L : L - BACK, z(1), KHAKI, 0, left ? BACK : 0); wall(k, L, z(1), z(HUNG), [[a, b], [e, f]], WHITE); wall(k, L, z(HUNG), T, [at(3.6, 5.9), [e, f]], WHITE); k.deep(2).quad([a, 0, z(HUNG)], [a, BACK, z(HUNG)], [b, BACK, z(HUNG)], [b, 0, z(HUNG)], '#a5a49a', P).deep();
  loggias(k, a, b, { r: BACK, z, from: 1, to: HUNG, kind: (i) => (i % 3 ? 'bars' : 'solid'), col: OLIVE, back: WHITE, slab: OLIVE, open: left ? 'l' : 'r', doors: [[0.3, 1.5], [0.72, 1.5]] }); { const [g, h] = at(3.6, 5.9); loggias(k, g, h, { r: 1.1, z, from: HUNG, to: q.n, kind: (i) => (i % 4 === 2 ? 'shut' : 'solid'), col: WHITE, back: '#8c8a84' }); }
  loggias(k, e, f, { r: 1, z, from: 1, to: q.n, kind: (i) => (i % 5 === 3 ? 'shut' : 'bars'), col: WHITE, back: '#8c8a84', slab: WHITE }); loggias(k, c, d, { r: 0, p: 0.95, z, from: 1, to: q.n, kind: () => 'bars', slab: WHITE, doors: [[0.5, 1.4]] }); each(0, q.n, (i) => i % 3 === 1 && k.cooler((c + d) / 2 + (left ? 1.5 : -1.5), z(i) + 1.9)); for (const u of [2.2, 5.2, 8.4]) win(k, X(u), z(0) + 1, 1.3, 1.3); rim(k, L, T, '#a4a28a'); k.at();
}
function oliveNook(k, L, q, z, T) { const m = L / 2; foot(k, L, z(1), KHAKI); k.window(m - 0.95, k.here(m, -0.4) + 0.08, m + 0.95, z(0) + 2.35, -0.03, { n: 2, sub: 0.8, col: '#4a443d', glass: '#5b6062' }); k.box(m - 1.7, -1.3, z(0) + 2.6, m + 1.7, 0, z(0) + 2.78, '#8f8d79', P); wall(k, L, z(1), T, [[0.5, m - 0.15], [m + 0.15, L - 0.5]], MOSS); for (const [a, b] of [[0.5, m - 0.15], [m + 0.15, L - 0.5]]) loggias(k, a, b, { r: 1.1, p: 0.35, z, from: 1, to: q.n, kind: () => 'bars', back: '#77745f', side: MOSS, slab: KHAKI }); rim(k, L, T, '#8f8d79'); k.at(); }
const CANOPY = '#4a403a';
function creamEnd(k, L, q, z, T) {
  const c = L / 2, A = [2.1, 5.1], B = [L - 5.1, L - 2.1], hi = q.n - 4; foot(k, L, z(0), '#b8b0a1'); wall(k, L, z(0), T, [A, B], CREAM);
  for (const [[a, b], s] of [[A, 1], [B, -1]]) { k.deep(1).sheet(a, z(0), b, T, 1.3, SHADE, P); k.side(0, z(0), 1.3, T, a, CREAM, P); k.side(1.3, z(0), 0, T, b, CREAM, P); k.deep(); each(0, q.n, (i) => { const M = (t) => (s > 0 ? a + t : b - t), Q = [[M(0), 0.55], [M(1.1), -0.5], [M(2.2), -0.5], [M(3), 0.1]], U = s > 0 ? Q : Q.reverse(), y = z(i); k.deep(2).flat([...U, [b, 1.3], [a, 1.3]], y - 0.24, '#a29c90', P).deep(1).flat([...U, [b, 1.3], [a, 1.3]], y, '#938d83', P).deep(); strip(k, U, y - 0.24, y + 0.1, CREAM); bars(k, U, y); win(k, (a + b) / 2, y + 0.08, 1.9, 2.25, 1.3, 2); }); k.box(a - 0.1, -0.6, T - 0.35, b + 0.1, 1.3, T - 0.1, CANOPY, S.metal); }
  for (const x of [c - 1.85, c + 1.85]) each(0, hi, (i) => win(k, x, z(i) + 0.8, 1.45, 1.7, 0, 2)); pipe(k, c, z(0) - 1, z(hi)); pipe(k, 1.9, z(0) - 1, T); pipe(k, L - 1.9, z(0) - 1, T);
  // The last four storeys between them have white balconies under a dark canopy
  each(hi, q.n, (i) => { edge(k, [[A[1] + 0.4, 0], [A[1] + 0.4, -0.95], [B[0] - 0.4, -0.95], [B[0] - 0.4, 0]], [[A[1] + 0.4, -0.95], [B[0] - 0.4, -0.95], [B[0] - 0.4, 0], [A[1] + 0.4, 0]], z(i), 'solid', WHITE); for (const x of [c - 1.85, c + 1.85]) win(k, x, z(i) + 0.08, 1.7, 2.3, 0, 2); }); k.box(A[1] + 0.2, -1.15, T - 0.5, B[0] - 0.2, 0.3, T - 0.28, CANOPY, S.metal); rim(k, L, T, '#b9b1a2'); k.at();
}
function creamSide(k, L, q, z, T, left) {
  const X = (u) => (left ? u : L - u), a = Math.min(X(3.1), X(6.3)), b = a + 3.2; foot(k, L, z(0), '#b8b0a1'); k.sheet(0, z(0), L, T, 0, WHITE, P); each(0, q.n, (i) => { win(k, X(1.7), z(i) + 0.75, 0.8, 1.7); for (const u of [7.8, 10.2]) win(k, X(u), z(i) + 0.8, 1.35, 1.55, 0, 2); win(k, (a + b) / 2, z(i) + 0.08, 2.2, 2.25, 0, 3); if (i) { const Q = [[a, 0], [a + 0.55, -1.25], [b - 0.55, -1.25], [b, 0]]; edge(k, Q, Q, z(i), 'solid', CREAM); } if (i % 4 === 2) k.cooler(X(9), z(i) + 2.05); });
  { const Q = [[a - 0.1, 0], [a + 0.5, -1.35], [b - 0.5, -1.35], [b + 0.1, 0]]; strip(k, Q, T - 0.45, T - 0.25, CANOPY, S.metal); k.flat(Q, T - 0.25, CANOPY, S.metal).flat(Q, T - 0.45, CANOPY, S.metal); } rim(k, L, T, '#c9c6bd'); k.at();
}
function creamNook(k, L, q, z, T) { const m = L * 0.66; foot(k, L, z(0), '#b8b0a1'); wall(k, L, z(0), T, [[0.35, m], [m + 0.2, L - 0.35]], WHITE); for (const [a, b] of [[0.35, m], [m + 0.2, L - 0.35]]) loggias(k, a, b, { r: 1.2, z, from: 0, to: q.n, kind: (i) => ((i * 7 + Math.round(a)) % 9 === 4 ? 'shut' : 'solid'), col: WHITE, back: '#8f8b84', side: '#bab7b0' }); pipe(k, 0.15, z(0) - 1, T); rim(k, L, T, '#c9c6bd'); k.at(); }
export const winged = (form) => (ground) => {
  const q = WINGED[form], k = opener(SOUTH, q.zero)(ground), R = q.ring.map(([x, y]) => [x - q.o[0], y - q.o[1]]), z = (i) => q.z0 + 0.3 + i * q.s, T = z(q.n) + 0.45, [E, D, N] = q.cream ? [creamEnd, creamSide, creamNook] : [oliveEnd, oliveSide, oliveNook];
  R.forEach((A, i) => { const L = k.wall(A, R[(i + 1) % 12]); if (i % 4 === 2) E(k, L, q, z, T); else if (i % 4 === 0) N(k, L, q, z, T); else D(k, L, q, z, T, i % 4 === 3); });
  deck(k, R, T, '#7d7a72'); k.at(0, 0, 0, 0); k.box(-4, -3.2, T - 0.3, 4, 3.2, T + 2.35, q.cream ? CREAM : KHAKI, P, 'd'); k.box(-4.2, -3.4, T + 2.35, 4.2, 3.4, T + 2.51, '#55514b', S.roof); return { k };
};
export const wingedTop = (form) => { const q = WINGED[form], h = q.z0 + 0.3 + q.n * q.s + 0.45 - q.zero; return () => h; };

// ---- The block in stripes: fifteen storeys, every strip of wall runs from the ground to the roof in one colour ----
/** c cream, d slate with a window, D slate with two, g green, G green with two windows, b balconies; with the width in metres, left to right */
const STRIPES = { o: [-288, -1675], zero: 19, z0: 19.9, n: 15, s: 3.22, ring: [[-311.4, -1683.4], [-294.6, -1672], [-272.4, -1704.8], [-258, -1695], [-286.9, -1652.2], [-290, -1654.3], [-293.3, -1649.3], [-302.2, -1655.3], [-301, -1657], [-320.4, -1670.1]],
  walls: ['c1.2 d1.7 b2.7 g1 c.7 d1.7 b2.7 g1 c.7 D3.2 c1.4', 'c1.4 d1.7 b2.7 g1 c.6 d1.8 b2.7 g1 c.6 d1.8 b2.7 g1 c.6 d1.8 b2.7 g1 c.6 d1.8 b2.7 g1 c.6 d1.8 c1.4', 'c1 d1.7 b2.6 G4.6 b2.6 d1.7 c1', 'c1.6 d1.9 c.5 b2.5 g1.2 b2.5 c.8 d1.8 g1.1 b2.8 c.7 d1.8 g1.1 b2.7 c.8 d1.8 g1.1 b2.8 c.7 d1.8 g1.1 b2.8 c.8 d1.7 c.4 g1.1 b2.8 c.6 D4.1 c.9 b2.6 g1.2', 'g3.7', 'd2 c2 b1.8', 'G10.7', 'b2.1', 'g.5 d1.6 b3 c1 d2.4 c1.1 b3 c1 d1.6 b2.6 g.9 d1.7 c1.3', 'c1.3 d1.7 b2.7 G5 b2.7 d1.7 c1'] };
const STRIPE = { c: '#c6b9a4', d: '#454a4d', D: '#454a4d', g: '#33604f', G: '#33604f', b: '#a3937c' };
export function stripeblock(ground) {
  const q = STRIPES, k = opener(SOUTH, q.zero)(ground), R = q.ring.map(([x, y]) => [x - q.o[0], y - q.o[1]]), z = (i) => q.z0 + i * q.s, T = z(q.n) + 0.5;
  R.forEach((A, e) => { const L = k.wall(A, R[(e + 1) % R.length]), W = q.walls[e].split(' ').map((t) => [t[0], +t.slice(1)]), f = L / W.reduce((s, w) => s + w[1], 0); let u = 0; foot(k, L, q.z0, '#55585a');
    W.forEach(([t, w], j) => { const a = u, b = u + w * f, c = (a + b) / 2, col = STRIPE[t]; u = b; if (t === 'b') { loggias(k, a, b, { r: 1.1, p: 0.5, z, to: q.n, kind: (i) => ((i * 5 + j * 3 + e) % 13 === 6 ? 'shut' : (j * 5 + e) % 7 === 3 && i > 4 ? 'bars' : 'solid'), col: '#bba98e', back: '#8b7f6d', side: '#9c8e78', doors: [[0.5, Math.min(1.9, b - a - 0.4)]] }); k.sheet(a, z(q.n), b, T, 0, '#a3937c', P); return; }
      const out = t === 'c' ? 0.12 : 0; if (out) k.box(a, -out, q.z0 - 0.4, b, 0, T + 0.1, col, P, 'dl'); else k.sheet(a, q.z0, b, T, 0, col, P); const n = t === 'D' || t === 'G' ? 2 : t === 'd' ? 1 : 0; for (let m = 0; m < n; m++) each(0, q.n, (i) => win(k, a + ((m + 0.5) / n) * (b - a), z(i) + 0.8, t === 'G' ? 1.25 : 1.3, 1.6, 0, 2, '#c9ccca')); if (t === 'c' && w > 1.2) pipe(k, b - 0.1, q.z0, T, -out); });
    k.box(0, -0.16, T - 0.02, L, 0, T + 0.12, '#4b4e50', S.metal, 'l'); k.at(); });
  deck(k, R, T + 0.1, '#7b7770'); for (const [x, y] of [[-7, 19.5], [-4, 21.5]]) { for (const s of [0, 1.6]) k.tube([[x + s, y, T], [x + s, y, T + 2.1]], 0.05, 4, '#8a8d8e', S.metal); k.tube([[x - 0.4, y, T + 2.1], [x + 2, y, T + 2.1]], 0.05, 4, '#8a8d8e', S.metal); } k.at(-12, -5, 0, 0.6); k.box(-3, -2.4, T - 0.3, 3, 2.4, T + 2.35, '#8d8a83', P, 'd'); k.at(2, -5, 0, 0.6); k.box(-3, -2.4, T - 0.3, 3, 2.4, T + 2.35, '#8d8a83', P, 'd'); k.at(); return { k };
}
export const stripeblockTop = () => STRIPES.z0 + STRIPES.n * STRIPES.s + 0.6 - STRIPES.zero;

// ---- The long block of loggias: cream strips with one column of windows between grids of loggias, purple ends, steps down at both sides ----
const LONG = { o: [-385.5, -1582.7], zero: 24, z0: 25.4, s: 3.2, ring: [[-371.9, -1615], [-378.5, -1548.2], [-399.2, -1550.3], [-392.6, -1617.1]],
  /** kind, width, storeys: m purple with a window, w cream with a window, l grid of so many loggias */
  run: [['m', 2.4, 11], ['l', 6.2, 11, 2], ['w', 3.9, 13], ['l', 6.5, 14, 2], ['w', 3.3, 14], ['l', 19, 14, 6], ['w', 4.2, 14], ['l', 6.5, 14, 2], ['w', 4.5, 13], ['l', 5.3, 11, 2], ['m', 5.3, 11]] };
const PURPLE = '#7d6c69', BEIGE = '#d3c9b0';
export function loggiablock(ground) {
  const q = LONG, k = opener(SOUTH, q.zero)(ground), R = q.ring.map(([x, y]) => [x - q.o[0], y - q.o[1]]), z = (i) => q.z0 + i * q.s, f = 67.1 / q.run.reduce((s, r) => s + r[1], 0), top = (n) => z(n) + 0.5, tint = ['#8a6a4e', '#a39a8a', '#7f8f8d', '#9a8f7a', '#4f6f63', '#8f8a80'];
  for (const back of [false, true]) { const L = k.wall(...(back ? [R[2], R[3]] : [R[0], R[1]])); let u = 0; foot(k, L, q.z0, '#a59d8d');
    (back ? [...q.run].reverse() : q.run).forEach(([t, w, n, m], j) => { const a = u, b = u + w * f, T = top(n); u = b; if (t !== 'l') { const o = t === 'w' ? 0.25 : 0; if (o) k.box(a, -o, q.z0 - 0.6, b, 0, T, BEIGE, P, 'dl'); else { k.sheet(a, q.z0, b, z(4), 0, BEIGE, P); k.sheet(a, z(4), b, T, 0, PURPLE, P); } each(0, n, (i) => win(k, (a + b) / 2, z(i) + 0.75, 1.25, 1.6, -o, 2)); return; }
      const g = (b - a) / m; k.deep(1).sheet(a, q.z0, b, z(n), 1.25, '#9a8f7c', P).deep(); k.sheet(a, z(n), b, T, 0, BEIGE, P); for (let c = 0; c <= m; c++) k.box(a + c * g - 0.09, -0.02, q.z0, a + c * g + 0.09, 1.25, z(n), BEIGE, P, 'udl');
      for (let c = 0; c < m; c++) each(0, n, (i) => { const p = a + c * g + 0.09, e = p + g - 0.18, h = (i * 7 + c * 5 + j * 3 + back * 4) % 11, y = z(i); k.box(p, -0.04, y - 0.2, e, 1.25, y, BEIGE, P, 'lfb'); if (h === 2 || h === 7) { k.sheet(p, y, e, y + 0.95, 0.02, tint[(i + c) % 6], P); k.glaze(p, y + 0.95, e, y + 3, 0.03, 3, 1, '#a9b1b0', S.glass); } else { if (h % 2) k.sheet(p, y + 0.02, e, y + 0.95, 0.02, tint[(i * 3 + c) % 6], h === 9 ? S.slat : P); else bars(k, [[p, 0.03], [e, 0.03]], y, 1, 0.3); win(k, (p + e) / 2 + (c % 2 ? 0.4 : -0.4), y + 0.06, 1.4, 2.25, 1.25, 2); } }); });
    k.at(); }
  // Ends: cream up to the fourth floor, purple above, curved balconies round a post in the middle, three small gables on the roof
  for (const s of [1, 3]) { const L = k.wall(R[s], R[(s + 1) % 4]), T = top(11), m = 10.4; foot(k, L, q.z0, '#a59d8d'); k.sheet(0, q.z0, L, z(4), 0, BEIGE, P); k.sheet(0, z(4), L, T, 0, PURPLE, P); for (const [x, w] of [[3.2, 1.4], [6.3, 1.1], [14.6, 1.1], [17.7, 1.4]]) each(0, 11, (i) => win(k, x, z(i) + 0.8, w, 1.6, 0, 2));
    each(2, 11, (i) => { const y = z(i); for (const [a, b] of [[7.3, m], [m, 13.5]]) { const B = bow(a, b, 1.15, 5); strip(k, B, y - 0.2, y + 0.05, BEIGE); k.deep(2).flat(B, y - 0.2, '#8d8579', P).deep(1).flat(B, y, '#938b7e', P).deep(); bars(k, B, y, 1, 0.3); win(k, (a + b) / 2, y + 0.06, 1.5, 2.25, 0, 2); } }); k.box(m - 0.1, -0.2, z(2), m + 0.1, 0, T, BEIGE, P, 'dl'); rim(k, L, T, '#5e524f');
    for (const x of [5, 9.2, 15.4]) { k.poly([[x - 1.3, T - 0.1], [x + 1.3, T - 0.1], [x + 1.3, T + 0.6], [x, T + 1.5], [x - 1.3, T + 0.6]], 0, PURPLE, P); k.side(3, T - 0.1, 0, T + 0.6, x - 1.3, PURPLE, P); k.side(0, T - 0.1, 3, T + 0.6, x + 1.3, PURPLE, P); k.quad([x - 1.5, -0.15, T + 0.46], [x, -0.15, T + 1.55], [x, 3, T + 1.55], [x - 1.5, 3, T + 0.46], '#4f4a46', S.roof); k.quad([x, -0.15, T + 1.55], [x + 1.5, -0.15, T + 0.46], [x + 1.5, 3, T + 0.46], [x, 3, T + 1.55], '#4f4a46', S.roof); } k.at(); }
  // Roofs, one for each height, and the walls where they step
  k.wall(R[0], R[1]); const D = 20.8, zones = []; let u = 0; for (const [, w, n] of q.run) { const b = u + w * f, e = zones.at(-1); if (e && e[2] === n) e[1] = b; else zones.push([u, b, n]); u = b; } zones.forEach(([a, b, n], i) => { const T = top(n); k.flat([[a, 0], [b, 0], [b, D], [a, D]], T - 0.35, '#7f7b73', S.roof); for (const y of [0, D - 0.22]) k.box(a, y, T - 0.4, b, y + 0.22, T, '#a59d8c', P, 'd'); for (const [x, o, s] of [[a, zones[i - 1], -1], [b, zones[i + 1], 1]]) if (!o || o[2] < n) { k.box(s < 0 ? x : x - 0.22, 0, T - 0.4, s < 0 ? x + 0.22 : x, D, T, '#a59d8c', P, 'd'); if (o) { const y = top(o[2]) - 0.5; s < 0 ? k.side(D, y, 0, T, x, BEIGE, P) : k.side(0, y, D, T, x, BEIGE, P); } } });
  for (const x of [25, 49]) { k.box(x, 3.5, top(14) - 0.4, x + 7.6, 9.5, top(14) + 2.3, '#b5ab97', P, 'd'); k.box(x - 0.3, 3.1, top(14) + 2.3, x + 7.9, 9.9, top(14) + 2.5, '#463b35', S.roof); } k.at(); return { k };
}
export const loggiablockTop = (x, y) => { const q = LONG, [a, b] = [q.ring[0], q.ring[1]], u = ((x + q.o[0] - a[0]) * (b[0] - a[0]) + (y + q.o[1] - a[1]) * (b[1] - a[1])) / 67.1, f = 67.1 / q.run.reduce((s, r) => s + r[1], 0); let e = 0, n = 11; for (const [, w, m] of q.run) { if (u >= e) n = m; e += w * f; } return q.z0 + n * q.s + 0.5 - q.zero; };

// ---- The house with the ice rink and the pool: three high storeys, two more set back behind green glass, a roof of brown boards on leaning frames ----
/** Columns of windows of the long south wall, drainpipes, windows of the ground floor; storeys: first eaves, second, top */
const RINK = { L: 40.9, D: 19.5, zero: 23.8, g: 24.3, T: [11.75, 15.1, 18.5], cols: [1.7, 6.5, 11.3, 16.3, 20.7, 24.9, 29.7, 34.1, 38.5], pipes: [0.4, 10.4, 17.4, 23.9, 30.4, 36.2], low: [1.7, 6.5, 11.3, 14.2, 24.5, 34.1], beige: [[13.7, 27.3]] };
const TILE = '#c0b5a8', RENDER = '#e2ddd5', GREEN = '#3c6a5c', FRAME = '#4e3f37';
const tall = (k, x, z, w = 1.25) => { k.deep(1).box(x - w / 2 - 0.08, -0.06, z - 0.1, x + w / 2 + 0.08, 0, z, FRAME, S.metal, 'l').deep(); k.sheet(x - w / 2, z, x + w / 2, z + 0.66, -0.02, '#e6e5e1', S.metal); pane(k, x, z + 0.72, w - 0.1, 2, 0, 2, '#e6e5e1', GREEN); };
/** Railing of green glass between short posts */
const green = (k, a, b, z, y = 0.08) => { const n = Math.round((b - a) / 1.15), e = (b - a) / n; k.glaze(a, z + 0.1, b, z + 1.02, y, n, 1, '#8fc4ae', S.glass); for (let i = 0; i <= n; i += 2) k.box(a + i * e - 0.03, y, z, a + i * e + 0.03, y + 0.06, z + 1.08, '#6a6f6c', S.metal, 'd'); k.box(a, y, z + 1.02, b, y + 0.05, z + 1.07, '#6a6f6c', S.metal); };
export function rinkhouse(ground) {
  const q = RINK, { L, D, g } = q, k = opener(SOUTH, q.zero)(ground), [E, F, T] = q.T.map((t) => g + t), I = 1.5, J = 4;
  // south: white render with a beige middle and a beige foot
  k.wall([0, 0], [L, 0]); foot(k, L, g + 3.15, TILE); let u = 0; for (const [a, b] of q.beige) { k.sheet(u, g + 3.15, a, E, 0, RENDER, P).sheet(a, g + 3.15, b, E, 0, TILE, P); u = b; } k.sheet(u, g + 3.15, L, E, 0, RENDER, P);
  for (const x of q.cols) { tall(k, x, g + 4.4); if (x < 38) tall(k, x, g + 8.2); } for (const x of q.low) pane(k, x, g + 0.5, 1.45, 1.7, 0, 2, '#e6e5e1', GREEN); for (const x of q.pipes) k.pole(x, -0.09, g - 1, E, 0.06, 0.06, 5, '#8b8480', S.metal);
  k.sheet(36.9, g + 8.1, L, g + 9, -0.03, '#5e4434', S.slat); k.glaze(36.9, g + 9, L, g + 10.95, -0.04, 3, 2, '#2f5a4c', S.glass); k.box(0, -0.12, E - 0.12, L, 0, E + 0.06, FRAME, S.metal, 'l'); green(k, 0, L, E); k.at();
  // west end: a glazed corner with a board above it, the porch that stands out on the street, a board with plain letters
  k.wall([0, D], [0, 0]); foot(k, D, E, RENDER); for (const z of [0.4, 4.1, 7.5]) k.glaze(0.9, g + z, 4.7, g + z + 2.9, -0.04, 3, 2, '#35584e', S.glass); for (const x of [0.84, 4.7]) k.box(x, -0.1, g + 0.2, x + 0.1, 0, g + 10.5, '#d8d6d0', S.metal, 'l'); k.window(1.9, k.here(2.8, -0.5) + 0.05, 3.9, g + 2.9, -0.06, { n: 2, sub: 0.8, col: '#d8d6d0', glass: '#43655b' });
  k.board(0.4, g + 10.55, 11.6, g + 11.65, -0.05, { g: '#d9d4cb', d: 0.02, name: 'rinkname', t: [['ყინულის მოედანი', 0.03, 0.12, 0.94, 0.72, '#2d4f93']] }); tall(k, 6.6, g + 4.4); tall(k, 9.4, g + 4.4); tall(k, 9.4, g + 8.2);
  { const a = 11.9, b = 18.7, y = -2.6, z = g + 3, Z = g + 9.2; k.box(a, y, z, b, 0, Z, RENDER, P, 'l'); k.sheet(a, g - 1, b, z, 0.02, '#8d8880', P); k.at(); k.wall([y, D - a], [y, D - b]); tall(k, 4.3, g + 4.3); tall(k, 6, g + 4.3); k.quad([0.1, -0.35, g + 5.6], [3.4, -0.35, g + 4.9], [3.4, -0.35, g + 6.1], [0.1, -0.35, g + 7.4], RENDER, P); k.quad([0.1, -0.35, g + 5.6], [3.4, -0.35, g + 4.9], [3.4, 0, g + 4.9], [0.1, 0, g + 5.6], SHADE, P); k.quad([0.1, -0.35, g + 7.4], [3.4, -0.35, g + 6.1], [3.4, 0, g + 6.1], [0.1, 0, g + 7.4], RENDER, P); k.side(0, g + 4.9, -0.35, g + 6.1, 3.4, RENDER, P); k.side(-0.35, g + 5.6, 0, g + 7.4, 0.1, RENDER, P);
    k.board(0.3, g + 3.05, 3.7, g + 4.35, -0.12, { g: '#e9eef2', name: 'rinkpool', draw: (p) => { p.disc(0.06, 0.2, 0.34, '#8fb9dd'); p.disc(0.94, 0.9, 0.3, '#5f97cf'); }, t: [['აუზი', 0.22, 0.18, 0.56, 0.64, '#27498c']] }); k.at(); k.wall([0, D], [0, 0]); k.window(13.2, k.here(14, -0.5) + 0.05, 15.6, g + 2.5, -0.03, { n: 2, sub: 0.8, col: '#5a5f62', glass: '#3f4a4a' }); }
  k.box(0, -0.12, E - 0.12, D, 0, E + 0.06, FRAME, S.metal, 'l'); green(k, 0, D - 0.2, E); k.at();
  // north: one blank beige wall up to the roof; east: plain, the low hall stands against it
  k.wall([L, D], [0, D]); foot(k, L, F, TILE); k.sheet(0, F, L - 11, T + 0.85, 0, TILE, P); k.pole(0.5, -0.09, g - 1, F, 0.06, 0.06, 5, '#8b8480', S.metal); k.at(); k.wall([L, 0], [L, D]); foot(k, D, E, RENDER); tall(k, 3.4, g + 8.2); k.box(0, -0.12, E - 0.12, D, 0, E + 0.06, FRAME, S.metal, 'l'); green(k, 0.2, D, E); k.at();
  // fourth storey behind the first terrace, fifth behind the second
  k.flat([[0, 0], [L, 0], [L, D], [0, D]], E, '#a49c90', S.concrete); k.wall([I, I], [L - I, I]); const M = L - 2 * I; k.sheet(0, E, M, F, 0, RENDER, P); for (let x = 2.2; x < M; x += 4.55) pane(k, x, E + 0.5, 1.7, 2, 0, 2, '#e6e5e1', GREEN); k.box(0, -0.1, F - 0.1, M, 0, F + 0.06, FRAME, S.metal, 'l'); green(k, 0, M, F); k.at();
  k.wall([I, D], [I, I]); k.sheet(0, E, D - I, F, 0, RENDER, P); pane(k, 6, E + 0.5, 1.7, 2, 0, 2, '#e6e5e1', GREEN); pane(k, 12, E + 0.5, 1.7, 2, 0, 2, '#e6e5e1', GREEN); green(k, 0, D - I, F); k.at(); k.wall([L - I, I], [L - I, D]); k.sheet(0, E, D - I, F, 0, RENDER, P); green(k, 0, D - I, F); k.at();
  k.flat([[I, I], [L - I, I], [L - I, D], [I, D]], F, '#8d857b', S.concrete); k.wall([11, J], [L - 1.5, J]); k.sheet(0, F, L - 12.5, T + 0.1, 0, RENDER, P); for (let x = 2; x < L - 13; x += 4.55) pane(k, x, F + 0.1, 1.9, 2.3, 0, 2, '#e6e5e1', GREEN); k.at(); k.wall([11, D], [11, J]); k.poly([[0, F], [D - J, F], [D - J, T + 0.1], [0, T + 0.85]], 0, RENDER, P); k.at(); k.wall([L - 1.5, J], [L - 1.5, D]); k.poly([[0, F], [D - J, F], [D - J, T + 0.85], [0, T + 0.1]], 0, RENDER, P); k.at();
  const sheet = (x0, y0, x1, y1, za, zb, col, m) => k.quad([x0, y0, za], [x1, y0, za], [x1, y1, zb], [x0, y1, zb], col, m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); sheet(10.7, J - 0.2, L - 1.2, D + 0.3, T + 0.14, T + 0.92, '#a9c4ca', S.slat);
  // roof of brown boards over the second terrace, on thin frames that stand on the edge of the first
  sheet(3.6, 0.5, L - 3, J, T - 0.55, T - 0.25, '#4a352a', S.slat); sheet(3.6, 0.5, L - 3, J, T - 0.47, T - 0.17, '#6a5b50', S.roof); k.box(3.6, 0.44, T - 0.6, L - 3, 0.54, T - 0.42, FRAME, S.metal);
  for (let x = 4; x < L - 2; x += 4.1) { k.tube([[x, 0.12, E], [x, 0.12, T - 0.7], [x, 0.5, T - 0.5]], 0.045, 4, FRAME, S.metal); k.tube([[x, 0.12, F - 0.4], [x, I, F]], 0.035, 4, FRAME, S.metal); k.tube([[x, -0.25, T + 0.35], [x, J, T - 0.1]], 0.035, 4, FRAME, S.metal); k.tube([[x, 0.12, T - 0.75], [x, -0.25, T + 0.35]], 0.035, 4, FRAME, S.metal); } k.tube([[4, -0.25, T + 0.35], [L - 4, -0.25, T + 0.35]], 0.035, 4, FRAME, S.metal);
  for (const y of [5, 9.8, 14.6, 19.2]) { for (const x of [1.8, 6]) k.box(x, y - 0.13, F, x + 0.26, y + 0.13, T - 0.4, '#cfcfca', S.concrete, 'd'); k.box(1.6, y - 0.15, T - 0.4, 11, y + 0.15, T - 0.12, '#cfcfca', S.concrete); }
  return { k };
}
export const rinkhouseTop = (x, y) => RINK.g - RINK.zero + (x > 11 && y > 3.5 ? RINK.T[2] + 0.95 : x > 1.5 && x < 39.4 && y > 1.5 ? RINK.T[2] : RINK.T[0] + 1);
export const ESTATE = [...Object.keys(TOWERS), ...Object.keys(WINGED), 'stripeblock', 'loggiablock', 'rinkhouse'];
