// What stands round the works of workyards.js and is not on the map as a building: huts and lean-tos in the lane off Khizanishvili street, vans before the depot, glazed strips along the low hall in
// the south, a red hut before the new hall in the west, five tables of solar panels in a garden in the west; and two pieces that are no houses: the deserted concrete floor by the unfinished frame and the white roof over the lane between the market halls.
// Places and colours after satellite pictures of 2024 and 2025, looked at only. Doors and walls, how the white roof is carried and what the floor was meant for are not known.
import { ShapeUtils, Vector2 } from 'three';
import { deck } from './hexgarden.js';
import { S } from './kit.js';
import { ball } from './market.js';
import { van } from './openmarket.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';
import { house } from './workyards.js';

const WHITE = '#cfcfc8', RUST = '#74473a', GREY = '#8f8d86';
/** Pieces of a yard: the middle, how far they are seen, huts as in workyards.js with their height over the ground, vans [x, y, turn, colour] */
export const LOTS = {
  laneyard: { o: [360, -1208], far: 62, houses: [
    { at: [371, -1196.8, 363.6, -1181.6], w: 4.4, h: 2.9, rise: 0.5, col: '#aebbbf', wall: '#8d9492', mat: S.rib, bare: [0] }, { at: [362.4, -1176.4, 359.4, -1169.4], w: 5, h: 3.2, rise: 0.4, col: '#a3b0b2' }, { at: [362, -1171.6, 371.4, -1167.4], w: 6.6, h: 3.4, rise: 0.8, col: '#3f5448', wall: '#a39d8f', open: { 0: [['g', 3, 3, 2.6]] } },
    { at: [349.4, -1193.4, 344, -1181.8], w: 5.2, h: 3.4, rise: 0.4, col: WHITE, wall: '#b4b2a8', mat: S.rib, open: { 3: [['g', 1, 3, 2.7]] } }, { at: [340.4, -1183, 347, -1179.8], w: 6, h: 3.4, rise: 0.4, col: '#8d8c85', open: { 0: [['d', 2]] } },
    { at: [360, -1201.2, 370.4, -1196.4], w: 3.9, h: 3, rise: -0.3, col: '#d3d4cf', wall: '#b1aea4', open: { 2: [['g', 1, 3, 2.4], ['d', 7]] } }, { at: [371, -1196.1, 380.6, -1191.7], w: 2.5, h: 2.6, rise: -0.2, col: GREY, wall: '#9f8d78' }, { at: [381, -1191.2, 391.4, -1186.5], w: 7.4, h: 4, rise: 0.4, col: '#d3d5d1', wall: '#bdbab0', open: { 2: [['g', 3, 3.4, 3]] } }, { at: [391.8, -1186.2, 397.4, -1183.6], w: 3.8, h: 2.8, col: '#a0957f', wall: '#a59a87' },
    { at: [366.2, -1220.4, 373.4, -1217.1], w: 4.6, h: 3, roof: 'gable', rise: 1.1, col: RUST, wall: '#b9ae9a', open: { 0: [['d', 1], ['w', 2.6, 6.6, 2]] } }, { at: [371.6, -1228, 383.2, -1222.7], w: 6.6, h: 3.2, rise: 0.5, col: '#c6c3b8', wall: '#b0a999', open: { 0: [['g', 1.4, 3.2, 2.7], ['w', 6, 12, 2]] } }, { at: [361.2, -1233, 370.2, -1228.9], w: 6.4, h: 3, rise: 0.3, col: '#85827a', wall: '#a39d8f', open: { 0: [['r', 0.6, 9.2, 2, 3, 2.5]] } }, { at: [359.8, -1225.4, 364.8, -1223.1], w: 5, h: 2.9, col: '#cbc9c0', wall: '#aba597', open: { 3: [['d', 1.6]] } },
    { at: [330, -1233.4, 326, -1225.6], w: 4.4, h: 2.8, roof: 'gable', rise: 0.8, col: '#74443c', wall: '#a99b87' }, { at: [337.2, -1239.8, 329.4, -1226], w: 4, h: 3, rise: -0.4, col: '#a5b0b0', wall: '#9aa19f', mat: S.rib }, { at: [337.4, -1247, 334, -1241], w: 3.8, h: 2.7, col: '#c9c7bf', wall: '#b1ab9d', open: { 3: [['d', 1]] } }] },
  depotyard: { o: [806, 565], far: 58, vans: [[808.6, 598.4, 0], [808.9, 594.6, 0.03], [808.4, 580.2, 3.12], [808.8, 576.8, 3.16], [809.4, 560.6, 0], [808.6, 554.4, 3.1], [809.6, 537, 0.02], [809.4, 533.6, 0, '#5b6066'], [801, 599, 1.6, '#8a4b42']] },
  southstrips: { o: [-615, -1597], far: 34, houses: [{ at: [-617.6, -1602.6, -615.4, -1581.6], u: [0, 10], w: 2.6, h: 2.5, rise: -0.4, col: '#a9b9ac', wall: '#9fa39a', mat: S.rib }, { at: [-617.6, -1602.6, -615.4, -1581.6], u: [10.6, 21], w: 3.6, h: 2.7, rise: -0.4, col: '#b3c1b6', wall: '#a3a79d', mat: S.rib }, { at: [-617.8, -1616.6, -606.6, -1617.8], w: 7.6, h: 2.9, rise: 0.6, col: '#657f7c', wall: '#a8a294', open: { 0: [['g', 1, 3.2, 2.5], ['d', 7]] } }] },
  westhut: { o: [-808, 297], far: 30, houses: [{ at: [-806, 292.6, -807.3, 300.4], w: 7.4, h: 2.8, roof: 'gable', rise: 1.2, col: '#6d4039', wall: '#b9ae9b', open: { 0: [['d', 1.4], ['w', 3.2, 7.4, 2]] } }] },
  // built between June 2024 and October 2025: [x, y] the middles of the first and the last table, how many, their length
  sungarden: { o: [-897, -425], far: 22, sun: [[-898.4, -413.2], [-895.5, -436.5], 5, 9.3] },
};
/** A table of solar panels on posts, open to the south: x, y its middle, L its length from west to east, three metres from its foot to its upper edge */
const EAST = [0.84, 0.54], NORTH = [-0.54, 0.84];
function table(k, x, y, L) {
  const at = (u, v, h) => [x + EAST[0] * u + NORTH[0] * v, y + EAST[1] * u + NORTH[1] * v, h], z = Math.max(...[-1, 1].map((s) => k.ground(...at((s * L) / 2, 0)))), P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => at((s * L) / 2, t * 1.36, z + 1.25 + t * 0.62)), n = Math.round(L / 1.13);
  k.quad(...P, '#a3a9ac', S.metal); const on = (i, j) => { const a = P[0], b = P[1], d = P[3], u = i / n, v = j / 3; return a.map((q, e) => q + (b[e] - q) * u + (d[e] - q) * v + (e === 2 ? 0.012 : 0)); }, m = 0.03;
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) k.quad(on(i + m, j + m), on(i + 1 - m, j + m), on(i + 1 - m, j + 1 - m), on(i + m, j + 1 - m), '#151e33', S.gloss); const Q = P.map((p) => [p[0], p[1], p[2] - 0.05]); k.quad(Q[3], Q[2], Q[1], Q[0], '#9aa0a3', S.metal);
  for (let i = 0; i < 4; i++) for (const t of [-0.8, 0.8]) { const p = at((i / 3 - 0.5) * (L - 1.2), t * 1.3, 0); k.pole(p[0], p[1], k.ground(p[0], p[1]) - 0.2, z + 1.2 + t * 0.6, 0.045, 0.045, 5, '#8e9395', S.metal); }
  for (const t of [-0.8, 0.8]) k.beam(at(-L / 2, t * 1.3, z + 1.16 + t * 0.6), at(L / 2, t * 1.3, z + 1.16 + t * 0.6), 0.07, 0.07, '#8e9395', S.metal);
}
export const lot = (name) => (ground) => { const { o, houses = [], vans = [], sun } = LOTS[name], k = opener(TEMKA, 0)(ground); if (sun) { const [a, b, n, L] = sun; k.at(); for (let i = 0; i < n; i++) table(k, a[0] + ((b[0] - a[0]) * i) / (n - 1) - o[0], a[1] + ((b[1] - a[1]) * i) / (n - 1) - o[1], L); } for (const q of houses) house(k, 0, o, q); vans.forEach(([x, y, a, col], i) => van(k, x - o[0], y - o[1], a, col, i % 3 ? 5.2 : 5.8, i)); return { k }; };

/** Flat floor of concrete on low walls that nothing was ever built on: a stump of the pit in its roof, rubble, bushes. Axes: x along its front to the south-east */
const L = 44.7, W = 22.3, TOP = 4.3, Z = 37;
export const floorTop = () => TOP;
export function deserted(ground) {
  const k = opener(TEMKA, Z)(ground), T = Z + TOP - 0.3, R = [[0, 0], [L, 0], [L, W], [0, W]], CON = '#8f8a7f';
  R.forEach((A, i) => { const l = k.wall(A, R[(i + 1) % 4]), n = Math.floor(l / 5.2); k.sheet(0, Z - 0.6, l, T, 0, CON, S.concrete); for (let c = 0; c < n; c++) { const u = (c + 0.5) * (l / n), g = Math.max(k.here(u, -0.3), Z), h = [2.1, 1.1, 2.1, 0, 1.1][(c * 3 + i) % 5]; if (h && T - g > 2.6) k.box(u - 0.8, -0.03, h > 2 ? g : T - 1.7, u + 0.8, 0, h > 2 ? g + h : T - 0.6, '#2c2b29', S.concrete, 'l'); if (c) k.box(c * (l / n) - 0.17, -0.12, Z - 0.6, c * (l / n) + 0.17, 0, T, '#99948a', S.concrete, 'l'); } k.box(-0.1, -0.2, T - 0.35, l + 0.1, 0, T + (i ? 0.02 : 0.3), '#a09b90', S.concrete, 'l'); k.at(); });
  deck(k, R, T + 0.3, '#6d675b'); const z = T - 0.02; // the pit: four walls without a roof, planks beside it
  for (const [a, b, c, d] of [[20, 14.2, 25, 14.5], [20, 17.6, 25, 17.9], [20, 14.5, 20.3, 17.6], [24.7, 14.5, 25, 17.6]]) k.box(a, b, z, c, d, z + 1.1, '#aba698', S.concrete, 'd'); k.flat([[20.3, 14.5], [24.7, 14.5], [24.7, 17.6], [20.3, 17.6]], z + 0.05, '#2b2a27', S.concrete);
  for (let i = 0; i < 34; i++) { const u = 1.5 + ((i * 17.3) % (L - 3)), v = 1.4 + ((i * 7.9 + (i % 5) * 2.3) % (W - 3)), s = 0.3 + ((i * 13) % 7) / 9; if (u > 19 && u < 26 && v > 13 && v < 19) continue; if (i % 3) ball(k, u, v, z - 0.25, s * 0.9, ['#5b5f3c', '#6e6a48', '#4c5636'][i % 3], 0.8, S.hedge, 6); else { const p = [...k.o]; k.at0(p, u, v, i * 1.3); k.box(-s * 1.6, -0.12, z, s * 1.6, 0.12, z + 0.12, i % 2 ? '#8a8478' : '#7b6a55', S.concrete, 'd'); k.box(-s, 0.2, z, s * 0.6, 0.2 + s, z + 0.2, '#938d82', S.concrete, 'd'); k.o = p; } }
  return { k };
}

/** White sheet roof in two parts that lean towards a gutter between them, on steel posts. Axes of the board, counted from (-80, -1420) */
const O = [-80, -1420], EAVES = 32.9, ZERO = 26, GUTTER = [[-76.2, -1404.4], [-81.7, -1420], [-82.2, -1423.8], [-95.2, -1455.6]];
const WEST = [[-95.2, -1455.6], [-99.2, -1474], [-100.2, -1455.7], [-94.6, -1416.7], [-97.1, -1416.1], [-93.3, -1395], [-106.7, -1392.7], [-114.1, -1385.7], [-113.7, -1367.4], [-111.6, -1367.3], [-92.8, -1380.5], [-93.7, -1381.9], [-76.2, -1400.2], [-76.2, -1404.4], [-81.7, -1420], [-82.2, -1423.8]].reverse();
const EASTERN = [[-95.2, -1455.6], [-99.2, -1474], [-83.1, -1473.1], [-78.1, -1474.8], [-66.9, -1454.3], [-61.4, -1454.1], [-48.4, -1426.3], [-44.9, -1425.5], [-37.9, -1408], [-44.7, -1405.6], [-43.4, -1392.9], [-38.2, -1387], [-34.2, -1381], [-36.9, -1380.4], [-45.7, -1391.4], [-65.8, -1411.1], [-76.2, -1400.2], [-76.2, -1404.4], [-81.7, -1420], [-82.2, -1423.8]];
const N = [0.921, -0.389], off = (x, y) => Math.abs((x + 82) * N[0] + (y + 1422) * N[1]), roofAt = (x, y) => EAVES + Math.min(1.1, 0.045 * off(x, y));
const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [p, q] = R[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
export const whiteTop = (x, y) => (inside(WEST, x + O[0], y + O[1]) || inside(EASTERN, x + O[0], y + O[1]) ? roofAt(x + O[0], y + O[1]) - ZERO : 0.4);
export function whiteroof(ground) {
  const k = opener(TEMKA, ZERO)(ground), IRON = '#8f9496';
  for (const R of [WEST, EASTERN]) {
    const V = R.map(([x, y]) => new Vector2(x, y)), ccw = !ShapeUtils.isClockWise(V), P = R.map(([x, y]) => [x - O[0], y - O[1], roofAt(x, y)]);
    for (const [low, col, m] of [[0, '#d9dbd8', S.slat], [0.14, '#8f9290', S.metal]]) { const i0 = k.v; for (const [x, y, z] of P) k.vert([x, y, z - low], [0, 0, low ? -1 : 1], col, m, x * N[1] - y * N[0], x * N[0] + y * N[1]); for (const t of ShapeUtils.triangulateShape(V, [])) { const [a, b, c] = t, up = (V[b].x - V[a].x) * (V[c].y - V[a].y) - (V[c].x - V[a].x) * (V[b].y - V[a].y) > 0; k.i.push(i0 + a, i0 + (up === !low ? b : c), i0 + (up === !low ? c : b)); } }
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = ccw ? p : q, b = ccw ? q : p; k.quad([a[0], a[1], a[2] - 0.32], [b[0], b[1], b[2] - 0.32], b, a, '#c9cbc8', S.metal); });
  }
  // posts along the gutter and near the edges, a truss from each across the roof
  for (let i = 0; i + 1 < GUTTER.length; i++) { const [a, b] = GUTTER[i], [c, d] = GUTTER[i + 1]; k.beam([a - O[0], b - O[1], EAVES - 0.1], [c - O[0], d - O[1], EAVES - 0.1], 0.3, 0.2, '#6d716f', S.metal); }
  for (let t = 0; t < 8; t++) {
    const x = -76.4 - t * 2.62, y = -1406 - t * 6.9, z = k.here(x - O[0], y - O[1]); k.pole(x - O[0], y - O[1], z - 0.3, roofAt(x, y) - 0.3, 0.09, 0.09, 8, IRON, S.metal); k.box(x - O[0] - 0.22, y - O[1] - 0.22, z - 0.2, x - O[0] + 0.22, y - O[1] + 0.22, z + 0.12, '#8d8980', S.concrete, 'd');
    for (const s of [-1, 1]) { let r = 0; while (r < 34 && inside(s < 0 ? WEST : EASTERN, x + N[0] * s * (r + 1), y + N[1] * s * (r + 1))) r += 0.5; if (r < 4) continue; const e = r - 0.4, A = (q, h) => [x + N[0] * s * q - O[0], y + N[1] * s * q - O[1], roofAt(x + N[0] * s * q, y + N[1] * s * q) - h], n = Math.max(2, Math.round(e / 1.8)); k.tube([A(0.1, 0.22), A(e, 0.22)], 0.045, 4, IRON, S.metal); k.tube([A(0.1, 0.78), A(e, 0.6)], 0.04, 4, IRON, S.metal); for (let i = 0; i < n; i++) k.tube([A(0.1 + (i * (e - 0.1)) / n, i % 2 ? 0.7 : 0.22), A(0.1 + ((i + 1) * (e - 0.1)) / n, i % 2 ? 0.22 : 0.7)], 0.025, 3, IRON, S.metal); const [X, Y, H] = A(e - 0.3, 0.6), g = k.here(X, Y); if (H - g > 2.6) k.pole(X, Y, g - 0.3, H, 0.07, 0.07, 7, IRON, S.metal); }
  }
  return { k };
}
