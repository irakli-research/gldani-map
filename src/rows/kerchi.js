// Five large buildings along Kerchi street, former works and institutes of concrete panels, and the sheds round a yard north of them. No photograph from the street was found: outlines, heights,
// bands of windows, stair towers and what stands on the roofs follow satellite pictures of 2022 to 2025 (looked at only). Doors, colours of the walls and every side that leans away are assumed.
// Axes: x along each building, from the corner named in pipeline/models.py. Heights above the zero of the map.
import { assemble, heights, rect, topOf } from './assembly.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const PANEL = '#b9b4a8', LOW = '#9d988c', FELT = '#64676a', PALE = '#d8d6ce', BRICK = '#9a6f5a';
const seam = (a, b, c, d) => [a, b, c, d, PALE];
export const KERCHI = {
  // two high storeys, a hall raised out of the middle of the roof
  liftedhall: { zero: 61.2, parts: [
    { ring: rect(0, 0, 68.1, 30.9), z: 62.4, n: 2, s: 4.7, up: 0.8, wall: PANEL, low: LOW, roof: FELT, sides: [[['s', 5], ['r', 0], ['s', 5]], [['x', 9], ['g', 0], ['x', 9]], [['s', 5], ['r', 0], ['s', 5]], 'g'], hatches: [[6, 24], [60, 6]] },
    { ring: rect(12.3, 8, 49, 28), z: 62.4, n: 2, s: 4.7, up: 3.5, wall: '#c4c0b5', roof: '#6b6e70', sides: 'x', strips: [seam(12.5, 8.2, 12.9, 27.8), seam(48.4, 8.2, 48.8, 27.8)] }],
  porches: [{ part: 0, edge: 0, u: 34, w: 6, d: 2.2, doors: 2 }] },
  // two high storeys with bands of glass between two stair towers that stand forward
  bandworks: { zero: 67.4, parts: [
    { ring: rect(0.1, 5, 80.1, 21.9), z: 68.9, n: 2, s: 5.3, up: 1, wall: PANEL, low: PANEL, roof: FELT, sides: [[['x', 6.4], ['r', 33], ['x', 1, { c: PALE }], ['r', 0], ['x', 7]], [['g', 0]], [['r', 40], ['x', 1, { c: PALE }], ['r', 0]], 'x'], strips: [seam(39.6, 5.2, 40, 9)], hatches: [[20, 14], [58, 13]] },
    { ring: rect(0, 0, 6.3, 5.1), z: 68.5, n: 3, s: 3.4, up: 2.2, wall: PALE, low: LOW, roof: FELT, sides: ['v', 'x', 'x', 'c'] }, { ring: rect(73.1, 0, 80, 5.1), z: 68.9, n: 3, s: 3.4, up: 1.9, wall: PALE, low: LOW, roof: FELT, sides: ['v', 'c', 'x', 'x'] }],
  porches: [{ part: 1, edge: 0, u: 3.1, w: 3.4, d: 1.8, doors: 1 }, { part: 2, edge: 0, u: 3.4, w: 3.4, d: 1.8, doors: 1 }] },
  // five storeys, bands of glass, a hut on the roof, low brick sheds at its foot
  bandhouse: { zero: 67.6, parts: [
    { ring: [[0, 0], [78.7, 0], [78.7, 10.2], [80.2, 10.2], [80.2, 17.7], [-2.1, 17.7], [-2.1, 10.3], [0, 10.3]], z: 68.5, n: 5, s: 3.1, up: 0.6, wall: '#b5b2a8', low: LOW, roof: FELT, sides: [[['r', 41], ['s', 3.6], ['r', 0]], 'x', 'x', 'c', [['r', 38], ['s', 3.6], ['r', 0]], 'c', 'x', 'x'], strips: [seam(43.8, 0.2, 44.3, 17.4)], hatches: [[16, 9], [60, 8]] },
    { ring: rect(72.5, 9.4, 80, 17.6), z: 84, n: 1, s: 2.5, up: 0.3, wall: PALE, roof: '#c9c8c1', sides: ['c', 'x', 'x', 'c'] },
    { ring: rect(8.4, -8.2, 24.6, -2.8), z: 68.1, n: 1, s: 2.8, up: 0.3, wall: BRICK, roof: '#a98672', sides: [[['x', 2], ['w', 0]], 'x', 'x', 'c'] }, { ring: rect(47, -5.4, 60, -1.6), z: 69.4, n: 1, s: 2.6, up: 0.2, wall: '#a88a74', roof: '#a98672', sides: 'x' }, { ring: rect(60, -6, 67, -1.6), z: 69.5, n: 1, s: 2.8, up: 0.2, wall: '#cfcdc5', roof: '#d9d9d5', sides: ['w', 'x', 'x', 'x'] }],
  porches: [{ part: 0, edge: 0, u: 42.8, w: 5, d: 2, doors: 2 }] },
  // four storeys with stair towers behind both ends
  towerends: { zero: 66, parts: [
    { ring: rect(0, 0, 61.4, 12), z: 67.2, n: 4, s: 3.05, up: 0.8, wall: '#c0bcb0', low: LOW, roof: FELT, sides: [[['w', 9], ['r', 0], ['w', 9]], 'c', 'w', 'c'], hatches: [[30, 6]] },
    { ring: rect(2.3, 12, 13.5, 16.3), z: 67.2, n: 4, s: 3.05, up: 0.6, wall: '#c8c4b9', low: LOW, roof: FELT, sides: ['x', 'x', [['c', 5.6], ['s', 0]], 'x'] }, { ring: rect(48, 12, 58.5, 15.6), z: 67.6, n: 4, s: 3.05, up: 0.2, wall: '#c8c4b9', low: LOW, roof: FELT, sides: ['x', 'x', [['c', 5.2], ['s', 0]], 'x'] },
    { ring: rect(-4.8, 5.4, 0, 11.4), z: 66.6, n: 1, s: 2.8, up: 0.2, wall: '#cfccc3', roof: '#dcdcd8', sides: ['x', 'x', 'x', 'c'] }],
  porches: [{ part: 1, edge: 2, u: 8.4, w: 4, d: 1.8, doors: 1 }, { part: 2, edge: 2, u: 7.8, w: 4, d: 1.8, doors: 1 }] },
  // three storeys on a slope, a machine room by the north edge
  slopeworks: { zero: 58.8, parts: [
    { ring: [[0, 0], [65.3, 0], [65.3, 12], [-5.1, 12]], z: 61, n: 3, s: 3.2, up: 0.8, wall: '#bab5aa', low: LOW, base: '#8b867b', roof: FELT, sides: [[['r', 0], ['s', 3.6], ['r', 30]], [['c', 5], ['x', 0]], [['r', 27], ['s', 3.6], ['r', 0]], 'x'], hatches: [[52, 7, '#c4c2ba'], [59, 4, '#c4c2ba']] },
    { ring: rect(28.6, 8, 33, 12.1), z: 61, n: 3, s: 3.2, up: 2.6, wall: '#c4c0b5', roof: '#73767a', sides: 'x' }],
  porches: [{ part: 0, edge: 2, u: 35, w: 5, d: 2, doors: 2 }] },
  // sheds that grew together, their roofs of sheet in several greys
  yardsheds: { zero: 67.6, parts: [
    { ring: [[3.5, 12.6], [-7.9, 37.3], [-22.3, 30.6], [-10.9, 5.9]], z: 68.8, n: 1, s: 5.2, up: 0.5, wall: '#c9c7be', low: '#c9c7be', roof: '#cfd1cd', sides: ['g', 'x', 'g', 'x'] },
    { ring: [[-34.4, 3.8], [-24.5, -17.4], [-3.8, -7.9], [-13.7, 13.3]], z: 68.4, n: 1, s: 4.4, up: 0.4, wall: '#bdb7aa', low: '#bdb7aa', roof: '#c6c8c4', sides: ['g', 'x', 'x', [['x', 4], ['w', 0]]] },
    { ring: [[-3.8, -7.9], [12.1, -5.4], [25.4, 0.9], [16.9, 18.9], [3.5, 12.6], [-10.9, 5.9]], z: 68.4, n: 1, s: 4, up: 0.4, wall: '#b4b0a6', low: '#b4b0a6', roof: '#9ea2a1', sides: ['x', [['w', 0], ['x', 4]], 'x', 'g', 'x', 'x'] },
    { ring: [[14.4, -4.3], [25.4, 0.9], [16.9, 18.9], [5.9, 13.7]], z: 68.6, n: 1, s: 5, up: 0.4, wall: '#a9a89f', low: '#a9a89f', roof: '#6e7374', sides: ['g', 'x', 'g', 'x'] },
    { ring: [[-24.5, -17.4], [-20.9, -15.6], [-15.2, -27.6], [2.6, -19.2], [6.3, -27.1], [19.3, -20.9], [12.1, -5.4], [-3.8, -7.9]], z: 68, n: 1, s: 3.6, up: 0.4, wall: '#a89f92', low: '#a89f92', roof: '#77797a', sides: ['x', 'x', [['x', 3], ['w', 0]], 'w', 'x', [['w', 0], ['x', 4]], 'x', 'x'] }] },
};
export const kerchiTop = (form) => heights(KERCHI[form]);
/** Makes one of them; gates of sheet metal at the sheds, vents on the long roofs */
export const kerchi = (form) => (ground) => {
  const q = KERCHI[form], k = opener(TEMKA, q.zero)(ground); assemble(k, q); const T = topOf(q.parts[0]);
  if (form === 'yardsheds') for (const [p, e, u] of [[0, 0, 12], [2, 1, 9], [4, 5, 8], [1, 0, 13]]) { const R = q.parts[p].ring, A = R[e], B = R[(e + 1) % R.length], L = k.wall(A, B), x = Math.min(u, L - 4), g = Math.max(k.ground(x, -0.4), k.ground(x + 3.4, -0.4)) + 0.03; k.shutter(x, g, x + 3.4, g + 3.3, -0.05, ['#5f7480', '#7c8286', '#6d6a63', '#77604f'][p % 4]); k.box(x - 0.12, -0.09, g, x, 0, g + 3.42, '#55595b', S.metal, 'd'); k.box(x + 3.4, -0.09, g, x + 3.52, 0, g + 3.42, '#55595b', S.metal, 'd'); k.box(x, -0.09, g + 3.3, x + 3.4, 0, g + 3.42, '#55595b', S.metal); k.at(); }
  else if (form === 'liftedhall') { const H = topOf(q.parts[1]); for (const x of [36, 38.4]) k.pole(x, 21, H - 0.4, H + 1, 0.4, 0.4, 9, '#b8bbbb', S.metal); k.box(33, 20.6, T - 0.3, 34, 21.4, H + 0.5, '#a5a29a', S.concrete, 'd'); }
  return { k };
};
