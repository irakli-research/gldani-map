// More large buildings of which no photograph from the street was found: two clinics and a shop by microdistrict II, the sports house between the towers in the south, a long house in the west,
// the workshops by the western edge and two arched hangars on Kerchi street. Outlines, heights, the parts of the roofs and the fronts that lean into view follow satellite pictures of 2024 and 2025
// (looked at only). Doors, colours of the walls and every side that leans away are assumed.
// Axes: x along each building from the corner or middle named in pipeline/models.py. Heights above the zero of the map.
import { assemble, heights, rect, topOf } from './assembly.js';
import { sheet } from './bridgeyard.js';
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { TEMKA } from './sheet.js';

const FELT = '#63666a', PALE = '#d9d7cf', WALL = '#bfbaae', LOW = '#9d988c';
/** Two slopes of sheet metal over a rectangle, the ridge along x at y = m, with the gables under them */
function ridge(k, [a, b, c, d], m, T, h, north, south, wall) {
  sheet(k, [a - 0.2, b - 0.3, c + 0.2, m], [T, T, T + h, T + h], south, 'y'); sheet(k, [a - 0.2, m, c + 0.2, d + 0.3], [T + h, T + h, T, T], north, 'y');
  for (const [p, q] of [[[c, b], [c, d]], [[a, d], [a, b]]]) { const L = k.wall(p, q), u = p[1] < q[1] ? m - b : d - m; k.poly([[0, T - 0.5], [L, T - 0.5], [L, T - 0.05], [u, T + h - 0.08], [0, T - 0.05]], 0, wall, S.plaster); } k.at();
}
export const LARGE = {
  shopwest: { zero: 43.6, parts: [
    { ring: rect(-9.6, 1, 15, 22.3), z: 45, n: 2, s: 3.4, up: 0.9, wall: WALL, low: LOW, roof: FELT, sides: ['x', 'w', [['w', 9], ['x', 0], ['w', 6]], 'x'] }, { ring: rect(-9.6, -15.3, 14.8, 1), z: 45, n: 2, s: 3.4, up: 0.5, wall: WALL, low: LOW, roof: '#6d7071', sides: ['x', 'w', 'x', 'x'], hatches: [[-4, -2]] },
    { ring: rect(-9.6, -21.6, 14.6, -15.3), z: 44.6, n: 2, s: 3.4, up: 0.4, wall: PALE, low: PALE, roof: '#dddcd6', sides: ['r', 'r', 'x', 'x'] }, { ring: rect(-15.2, -21.4, -9.6, 22.4), z: 45, n: 1, s: 3.2, up: 0.3, wall: '#aca698', roof: '#7d7c77', sides: ['w', 'x', 'c', [['w', 12], ['x', 8], ['w', 9], ['x', 0]]] }],
  porches: [{ part: 2, edge: 0, u: 12, w: 9, d: 2.2, doors: 3 }] },
  clinicnorth: { zero: 43.2, parts: [
    { ring: [[-9.3, -17.8], [6.5, -15.4], [7.2, -4], [12.7, 9.9], [0.4, 14.5], [-4.6, 7.3], [-9.1, 9.5], [-10.1, -0.7], [-8.8, -10.7]], z: 44, n: 4, s: 3.25, up: 0.8, wall: '#cbc7bc', low: '#aaa599', roof: FELT, sides: [[['c', 3], ['r', 0]], 'w', 'w', 'w', 'w', 'w', 'c', 'w', 'c'], hatches: [[0, 3]] }],
  porches: [{ part: 0, edge: 0, u: 8, w: 6, d: 2, doors: 2 }], caps: [[-6.4, -14.2, 5.2, -9.4, 0.9], [4.2, -7.6, 6.6, 0.6, 0.7], [-9, 1.4, -5, 7.6, 1.1]] },
  clinicsouth: { zero: 38.4, parts: [
    { ring: rect(-9.9, 9.6, 8.7, 28), z: 41, n: 4, s: 3.15, up: 0.6, wall: '#cfccc3', low: '#b0aca1', roof: FELT, sides: ['x', 'w', 'w', 'w'], hatches: [[-1, 21, '#dfded8']], strips: [[-9.7, 24, 8.5, 24.2, PALE]] }, { ring: rect(-3.4, 9.6, 6.6, 16.6), z: 41, n: 4, s: 3.15, up: 1, wall: '#cfccc3', roof: '#7a7d7e', sides: 'x' },
    { ring: rect(-4.5, -10, 11, 9.6), z: 41, n: 4, s: 3.15, up: 1.4, wall: '#d6d3ca', low: '#b0aca1', roof: '#5f6265', sides: ['x', [['w', 6], ['s', 0], ['w', 6]], 'x', 'w'] },
    { ring: rect(-11, -27.6, 8.2, -10), z: 40.6, n: 4, s: 3.15, up: 0.9, wall: '#d6d3ca', low: '#b0aca1', roof: FELT, sides: ['w', 'w', 'x', 'w'] }, { ring: rect(-4.4, -17, 6, -10), z: 40.6, n: 4, s: 3.15, up: 1.3, wall: '#cfccc3', roof: '#7a7d7e', sides: 'x' }],
  porches: [{ part: 2, edge: 1, u: 9.8, w: 5, d: 2.4, doors: 2 }] },
  westlong: { zero: 95, parts: [
    { ring: rect(0, 0, 20, 54.3), z: 96.6, n: 3, s: 2.95, up: 0.6, wall: WALL, low: LOW, roof: '#6f6860', sides: ['x', [['w', 15], ['x', 0], ['w', 21]], 'c', 'w'], strips: [[9.8, 0.4, 10.1, 54, '#5e584f']], hatches: [[6, 4]] }, { ring: rect(20, 15.5, 50, 32.4), z: 96.6, n: 3, s: 2.95, up: 0.4, wall: '#c6c2b6', low: LOW, roof: FELT, sides: ['w', 'x', 'w', 'x'], strips: [[38, 15.8, 38.3, 32, PALE]] },
    { ring: rect(50, 18, 54.6, 30), z: 96.4, n: 2, s: 2.95, up: 0.3, wall: LOW, roof: '#5a5c5e', sides: ['c', 'x', 'c', 'x'] }, { ring: rect(54.6, 13.3, 74.5, 32.4), z: 96.4, n: 3, s: 2.95, up: 0.3, wall: '#c6c2b6', low: LOW, roof: '#75787a', sides: ['w', [['c', 6], ['x', 0]], 'w', 'x'] }],
  porches: [{ part: 1, edge: 0, u: 15, w: 5, d: 2, doors: 2 }] },
  westshops: { zero: 21, parts: [
    { ring: rect(0, 0, 11, 21.6), z: 23.6, n: 1, s: 6.6, up: 0.3, wall: '#b9b6ac', low: '#b9b6ac', roof: '#d6d9d5', sides: ['x', 'x', 'x', 'g'] }, { ring: rect(11, 0, 33, 20.4), z: 23.2, n: 1, s: 4.4, up: 0.1, wall: '#b2ada1', low: '#b2ada1', roof: '#8d989c', sides: ['g', 'x', 'x', 'x'] },
    { ring: rect(17.6, 20.4, 31, 25.2), z: 23.2, n: 1, s: 3.8, up: 0.1, wall: '#a8a498', low: '#a8a498', roof: '#8fa1a8', sides: ['x', 'x', [['x', 6], ['w', 0]], 'x'] }, { ring: rect(33, 0, 49.5, 21.6), z: 22.6, n: 1, s: 4.6, up: 0.2, wall: '#bdb9ae', low: '#bdb9ae', roof: '#cfd6d5', sides: ['g', [['x', 6], ['g', 0]], [['g', 9], ['x', 0]], 'x'] }],
  gable: [[11, 0, 33, 20.4], 11.2, 27.75, 1.5, '#8fa3aa', '#c9d2d2', '#b2ada1'], gates: [[3, 2, 9], [1, 0, 9], [0, 2, 3]] },
  sportblock: { zero: 23.8, parts: [
    { ring: rect(11, 0, 40.9, 19.5), z: 25.8, n: 6, s: 3.45, up: 0.3, wall: '#8d979b', low: '#777f83', roof: '#7e8a8e', sides: ['r', 'x', 'w', 'x'] }, { ring: rect(0.1, 0, 11, 19.5), z: 25.4, n: 5, s: 3.45, up: 0.5, wall: '#a3a9ab', low: '#777f83', roof: '#5d6164', sides: ['r', 'x', 'w', 'r'], hatches: [[8, 15, '#d9dad8']] }],
  porches: [{ part: 1, edge: 3, u: 9.6, w: 7, d: 2.4, doors: 3 }] },
};
export const largeTop = (form) => { const h = heights(LARGE[form]), q = LARGE[form].gable; if (form === 'sportblock') return (x, y) => h(x, y) + (x > 11 ? 0.1 + 0.8 * Math.min(1, Math.max(0, y / 19.5)) : 0); return q ? (x, y) => h(x, y) + (x > q[0][0] && x < q[0][2] && y > 0 && y < q[0][3] ? q[3] * (y < q[1] ? y / q[1] : (q[0][3] - y) / (q[0][3] - q[1])) : 0) : h; };
export const large = (form) => (ground) => {
  const q = LARGE[form], k = opener(TEMKA, q.zero)(ground); assemble(k, q); const T = topOf(q.parts[0]);
  for (const [a, b, c, d, h] of q.caps ?? []) { k.box(a, b, T - 0.4, c, d, T + h - 0.12, '#a9a69d', S.plaster, 'du'); sheet(k, [a - 0.15, b - 0.15, c + 0.15, d + 0.15], [T + h - 0.1, T + h - 0.1, T + h + 0.15, T + h + 0.15], '#e6e6e2', 'y'); }
  if (q.gable) ridge(k, ...q.gable);
  for (const [p, e, u] of q.gates ?? []) { const R = q.parts[p].ring, L = k.wall(R[e], R[(e + 1) % R.length]), x = Math.min(u, L - 4), g = Math.max(k.ground(x, -0.4), k.ground(x + 3.6, -0.4)) + 0.03; k.shutter(x, g, x + 3.6, g + 3.2, -0.05, '#66737a'); for (const v of [x - 0.12, x + 3.6]) k.box(v, -0.09, g, v + 0.12, 0, g + 3.3, '#50565a', S.metal, 'd'); k.box(x, -0.09, g + 3.2, x + 3.6, 0, g + 3.3, '#50565a', S.metal); k.at(); }
  if (form === 'sportblock') { // one slope of pale blue sheet over the high part, bare beams over the terrace
    sheet(k, [10.7, -0.5, 41.2, 19.9], [T + 0.1, T + 0.1, T + 0.9, T + 0.9], '#a9c4ca', 'y'); for (const [p, r] of [[[41, 0], [41, 19.5]], [[11, 19.5], [11, 0]], [[41, 19.5], [11, 19.5]]]) { const L = k.wall(p, r); k.poly(p[1] < r[1] ? [[0, T - 0.1], [L, T - 0.1], [L, T + 0.8], [0, T + 0.05]] : p[0] === r[0] ? [[0, T - 0.1], [L, T - 0.1], [L, T + 0.05], [0, T + 0.8]] : [[0, T - 0.1], [L, T - 0.1], [L, T + 0.8], [0, T + 0.8]], 0, '#9fb0b4', S.metal); } k.at();
    const Z = topOf(q.parts[1]); for (const y of [0.3, 6.6, 12.9, 19.2]) { for (const x of [0.4, 5.6]) k.box(x, y - 0.15, Z - 0.3, x + 0.3, y + 0.15, Z + 2.9, '#cfcfca', S.concrete, 'd'); k.box(0.2, y - 0.18, Z + 2.9, 11, y + 0.18, Z + 3.2, '#cfcfca', S.concrete); }
  }
  return { k };
};
/** Arched hangar: L long and W wide under a half round of ribbed sheet, x0: where the arch begins behind a low annex; side: a lean-to on its left */
const HANGARS = { hangarred: { zero: 67, L: 39.1, W: 13.4, x0: 4.4, col: '#9c6650', wall: '#a8775c', low: '#c6c4ba' }, hangarwhite: { zero: 67.8, L: 32.9, W: 13.1, x0: 5, col: '#d3dad8', wall: '#b9beba', low: '#d5d3c9', side: [5, 13.1, 21, 19.5, '#94a5a5'], front: 19.5 } };
const RISE = 7.2, FOOT = 2.2;
export const hangarTop = (form) => (x, y) => { const { L, W, x0, side } = HANGARS[form]; if (x > x0 && x < L && y > 0 && y < W) return FOOT + (RISE - FOOT) * Math.sqrt(Math.max(0, 1 - (y / (W / 2) - 1) ** 2)); return side && x > side[0] && x < side[2] && y > side[1] ? 4.4 : 3.4; };
export const hangar = (form) => (ground) => {
  const { zero, L, W, x0, col, wall, low, side, front = W } = HANGARS[form], k = opener(TEMKA, zero)(ground), Z = zero + FOOT, H = RISE - FOOT, n = 14, foot = zero - 1.4, P = Array.from({ length: n + 1 }, (_, i) => { const t = (i * Math.PI) / n; return [W / 2 - Math.cos(t) * (W / 2), Z + Math.sin(t) * H]; });
  let run = 0; for (let i = 0; i < n; i++) { const [a, b] = P[i], [c, d] = P[i + 1], s = Math.hypot(c - a, d - b); k.quad([x0, c, d], [x0, a, b], [L, a, b], [L, c, d], col, S.slat, [[run + s, 0], [run, 0], [run, L - x0], [run + s, L - x0]]); run += s; }
  k.wall([x0, 0], [L, 0]); k.sheet(0, foot, L - x0, Z, 0, wall, S.rib); k.wall([L, W], [x0, W]); k.sheet(0, foot, L - x0, Z, 0, wall, S.rib);
  for (const [p, r] of [[[L, 0], [L, W]], [[x0, W], [x0, 0]]]) { k.wall(p, r); k.poly([[0, foot], [W, foot], [W, Z], ...P.slice(1, -1).reverse(), [0, Z]], 0, wall, S.rib); k.tube(P.map(([y, z]) => [y, -0.03, z]), 0.07, 4, '#8b8f8d', S.metal); if (p[0] === L) { const g = Math.max(k.ground(W / 2 - 2, -0.5), k.ground(W / 2 + 2, -0.5)) + 0.03; k.shutter(W / 2 - 2, g, W / 2 + 2, g + 3.8, -0.05, '#7a8488'); k.box(W / 2 - 0.04, -0.09, g, W / 2 + 0.04, 0, g + 3.8, '#4f5558', S.metal, 'd'); k.box(W / 2 - 2.1, -0.09, g + 3.8, W / 2 + 2.1, 0, g + 3.92, '#4f5558', S.metal); } } k.at();
  // the low annex before the end wall and the lean-to
  { const T = zero + 3.2; around(k, [...rect(0, 0, x0, front), [0, 0]], (l, i) => { k.sheet(0, foot, l, T, 0, low, S.plaster); if (i === 3) for (let x = 1.4; x < l - 2; x += 3.4) { const g = k.ground(x, -0.4); if (T - g > 2.4) k.window(x, g + 1, x + 1.7, T - 0.5, -0.02, { n: 2, col: '#d8d8d3' }); } }); sheet(k, [-0.3, -0.2, x0 + 0.1, front + 0.2], [T, T + 0.35, T + 0.35, T], '#cdccc4'); }
  if (side) { const [a, b, c, d, roof] = side, T = zero + 3.7; around(k, [[c, b], [c, d], [a, d]], (l) => { k.sheet(0, foot, l, T, 0, '#a9aaa3', S.rib); }); k.wall([c, b], [c, d]); k.poly([[0, T], [d - b, T], [0, T + 0.7]], 0, '#a9aaa3', S.rib); k.at(); sheet(k, [a, b - 0.6, c + 0.15, d + 0.2], [T + 0.7, T + 0.7, T, T], roof, 'y'); }
  return { k };
};
export const HANGAR = Object.keys(HANGARS);
