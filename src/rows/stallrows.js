// Lanes of the open market east of the covered one: the long double row under pale and green sheet, the row under a long green roof beside it, the shops with sloping roofs along
// the foot of the blocks, and the wide house of three storeys at the south end of the lane.
// After satellite pictures of 2024 and 2025, looked at only: outlines, colours of the roofs and awnings are read off them. No street photograph was found: fronts, shutters,
// counters and the storeys of the wide house are assumed. Names of businesses are left out.
// Axes: x and y as on the board from the points below; the ground falls six metres to the south, so every few metres the rows step down. Heights above the zero of the map.
import { S } from './kit.js';
import { carton, table } from './market.js';
import { cover, fronts } from './metrohall.js';
import { around, opener } from './parts.js';
import { MARKET } from './sheet.js';

const PALE = '#c6c3b8', GREEN = '#4c6a5e', GREY = '#a9aaa5', SHUT = ['#8f9294', '#a39f95', '#6f7f8a', '#7f5148'];
const EAST = Math.PI / 2, rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
/** One step of a row: walls, a roof that falls to the west (fall > 0) or to the east, fronts towards the lanes on either side */
function unit(k, x0, x1, y0, y1, col, { h = 3.1, fall = 0.25, west = true, east = true, seed = 0, wall = '#b5b0a4' } = {}) {
  const G = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => k.ground(x, y)), f = Math.max(...G) + 0.08, lo = Math.min(...G) - 0.5, T = f + h, z = (x) => T + 0.12 + (fall > 0 ? (x - x0) : (x1 - x)) * Math.abs(fall) / (x1 - x0);
  around(k, [...rect(x0, y0, x1, y1), [x0, y0]], (L, i) => { k.sheet(0, lo, L, T, 0, wall, i % 2 ? S.rib : S.plaster); if ((i === 1 && east) || (i === 3 && west)) fronts(k, 0.15, L - 0.15, f, 2.45, seed + i, 3); }); cover(k, rect(x0 - 0.35, y0 - 0.05, x1 + 0.35, y1 + 0.05), z, col, 0, 0.1); return f;
}
/** Awning over the lane from a wall at x, towards s (1 east, -1 west), on thin struts */
function awning(k, x, s, y0, y1, z, col, reach = 1.7) { const a = Math.min(x, x + s * reach), b = Math.max(x, x + s * reach); cover(k, rect(a, y0, b, y1), (u) => z - Math.abs(u - x) * 0.3, col, 0, 0.05, S.metal); for (let y = y0 + 0.2; y < y1; y += 2.8) k.beam([x, y, z - 1], [x + s * (reach - 0.1), y, z - reach * 0.3 - 0.05], 0.035, 0.035, '#5b5d5d', S.metal); }
/** Counter before a front, L long and D deep, its front towards -y before it is turned by a: heaps of fruit and greens, or piles of folded clothes and cartons */
const FOOD = ['tomato', 'potato', 'cucumber', 'greens', 'peach', 'cabbage', 'pepper', 'aubergine', 'melon'], CLOTH = ['#6b4640', '#59604a', '#8d744f', '#b3ab98', '#454f63', '#5f4656', '#9d9c96', '#34373b'];
export function counter(k, x, y, L, D, seed, { z = k.ground(x, y), a = 0, food = true } = {}) {
  const o = [...k.o], u = L / 2, v = D / 2; k.at0(o, x, y, a); if (food) { const n = Math.max(2, Math.round(L / 0.72)); table(k, -u, u, -v, v, z, 0.78, ['#566158', '#655a50', '#4d5866', '#7f786d'][seed % 4], Array.from({ length: n }, (_, i) => FOOD[(i * 4 + seed) % 9])); k.o = o; return; }
  k.box(-u, -v, z + 0.68, u, v, z + 0.72, '#8c8579', S.wood, ''); for (const s of [-1, 1]) for (const t of [-1, 1]) k.box(s * (u - 0.08) - 0.02, t * (v - 0.08) - 0.02, z - 0.2, s * (u - 0.08) + 0.02, t * (v - 0.08) + 0.02, z + 0.68, '#5b5d5d', S.metal, 'ud');
  const n = Math.floor(L / 0.42), m = Math.max(1, Math.floor(D / 0.36)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = (i * 7 + j * 5 + seed * 3) % 11, c = -u + ((i + 0.5) * L) / n, e = -v + ((j + 0.5) * D) / m, h = 0.04 + 0.018 * q; if (q < 9) k.box(c - 0.17, e - 0.13, z + 0.72, c + 0.17, e + 0.13, z + 0.72 + h, CLOTH[(q * 3 + i + seed) % 8], S.plaster, 'd'); }
  if (seed % 3 === 0) for (const [c, h] of [[-u * 0.5, 0], [-u * 0.5 + 0.06, 0.28], [u * 0.4, 0]]) carton(k, c, 0, z + h, seed, 0.5, 0.38, 0.26); k.o = o;
}
/** Rail with clothes on hangers, L long */
export function rail(k, x, y, L, a, seed, z = k.ground(x, y)) { const o = [...k.o], u = L / 2; k.at0(o, x, y, a); for (const s of [-u, u]) k.box(s - 0.02, -0.02, z - 0.2, s + 0.02, 0.02, z + 1.6, '#8f9290', S.metal, 'ud'); k.box(-u, -0.015, z + 1.56, u, 0.015, z + 1.6, '#8f9290', S.metal, ''); for (let i = 0, c = -u + 0.1; c < u - 0.1; c += 0.11, i++) { const q = (i * 5 + seed * 3) % 8; if ((i + seed) % 9) k.box(c - 0.03, -0.22, z + 0.62 + 0.05 * (q % 4), c + 0.03, 0.22, z + 1.5, CLOTH[q], S.plaster, 'd'); } k.o = o; }

/** Long double row. Origin (120, -1260): pale roofs along the west lane, green ones along the east lane, flat grey ones and a white corner in the south */
export function longstalls(ground) {
  const k = opener(MARKET, 30)(ground), Y = (y) => y + 1260;
  [[-1204, -1198], [-1198, -1192], [-1192, -1186], [-1186, -1180], [-1180, -1175.6]].forEach(([a, b], i) => { unit(k, 0.4, 3.7, Y(a), Y(b), PALE, { east: false, seed: i, h: 3.2 }); if (i < 4 || b > -1180) unit(k, 3.7, 7, Y(a), Y(b), ['#d0d1cc', '#d2d3cf', '#c3bba8', '#c6c3b8', '#cfd0cb'][i], { west: false, east: i === 4, seed: i + 2, fall: -0.2, h: 3 }); });
  [[-1203, -1197.4], [-1197.4, -1191.8], [-1191.8, -1186.2], [-1186.2, -1180.6]].forEach(([a, b], i) => unit(k, 7.05, 11.1, Y(a), Y(b), GREEN, { west: false, seed: i + 4, fall: -0.3, h: 2.9 }));
  [[-1250, -1244], [-1244, -1238], [-1238, -1232], [-1232, -1226], [-1226, -1220]].forEach(([a, b], i) => unit(k, 0.4, 6.8, Y(a), Y(b), ['#a5a69f', '#a9aaa4', '#9fa09a', '#abaca5', '#a3a49d'][i], { seed: i * 2, h: 3.1 })); unit(k, 0.6, 8.9, Y(-1259.4), Y(-1250.1), '#d0d1cd', { seed: 3, h: 3.2 });
  // low wall round the tree in the gap, a bench of planks
  for (const [a, b, c, d] of [[1.2, -1216.4, 6.6, -1216], [1.2, -1208.6, 6.6, -1208.2], [1.2, -1216, 1.6, -1208.6], [6.2, -1216, 6.6, -1208.6]]) { const g = Math.min(k.ground(a, Y(b)), k.ground(c, Y(d))); k.box(a, Y(b), g - 0.4, c, Y(d), Math.max(k.ground(a, Y(b)), k.ground(c, Y(d))) + 0.4, '#9b978d', S.concrete, 'd'); }
  // awnings and goods along both lanes
  for (const [y0, y1, col] of [[-1258, -1253, '#8a4a42'], [-1248.6, -1243, '#51697f'], [-1236, -1230.4, '#a59f90'], [-1224.6, -1220.4, '#8a4a42'], [-1203, -1198.4, '#b5a869'], [-1191.4, -1186.6, '#51697f'], [-1180, -1176, '#8a4a42']]) awning(k, 0.35, -1, Y(y0), Y(y1), Math.max(k.ground(0.3, Y(y0)), k.ground(0.3, Y(y1))) + 2.95, col, 1.15);
  for (const [y0, y1, col] of [[-1202.4, -1198, '#5b7a68'], [-1191, -1187, '#8a4a42'], [-1185.6, -1181.4, '#b9b6ac']]) awning(k, 11.45, 1, Y(y0), Y(y1), Math.max(k.ground(11.4, Y(y0)), k.ground(11.4, Y(y1))) + 2.85, col, 1.3);
  [-1256, -1246, -1233, -1222, -1201, -1189, -1178].forEach((y, i) => counter(k, -0.3, Y(y), 2.6, 0.8, i, { a: -EAST, food: i % 3 !== 1 })); [-1200, -1194.6, -1189, -1183.4].forEach((y, i) => counter(k, 12, Y(y), 2.8, 0.9, i + 3, { a: EAST, food: i % 2 === 0 })); [-1197.4, -1186].forEach((y, i) => rail(k, 11.9, Y(y), 1.8, EAST, i)); return { k };
}
export const longStallTop = (x, y) => { const g = 30.2 + (Math.max(0, y) * 6.5) / 85; return g - 30 + 3.5; };
/** Row under the long green roof. Origin (137, -1197); a grey-brown lean-to on its east side */
export function greenstalls(ground) {
  const k = opener(MARKET, 33.4)(ground), Y = (y) => y + 1197; for (let i = 0; i < 5; i++) unit(k, 0.5, 5.8, Y(-1196.4 + i * 6), Y(-1190.4 + i * 6), GREEN, { seed: i + 1, fall: 0.3, h: 2.9 }); unit(k, 5.9, 9.4, Y(-1184), Y(-1177.4), '#8d8478', { west: false, seed: 2, fall: -0.4, h: 2.4 });
  for (const [y0, y1, col] of [[-1195.6, -1191.2, '#8a4a42'], [-1183.6, -1179, '#d0cfca'], [-1177.6, -1173, '#8a4a42']]) awning(k, 0.15, -1, Y(y0), Y(y1), Math.max(k.ground(0.1, Y(y0)), k.ground(0.1, Y(y1))) + 2.85, col, 1.4); [-1193.4, -1187.6, -1181.4, -1175.4].forEach((y, i) => counter(k, -0.6, Y(y), 2.8, 0.9, i + 1, { a: -EAST, food: i % 2 === 1 })); [-1190.4, -1178.4].forEach((y, i) => rail(k, -0.4, Y(y), 2, EAST, i + 2)); return { k };
}
export const greenRowTop = (x, y) => { const g = 33.6 + (Math.max(0, y) * 2.6) / 30; return g - 33.4 + (x > 6 ? 3 : 3.4); };
/** Shops with sloping roofs along the foot of the blocks. Origin (117, -1295): each piece [y from, y to, depth, colour, height] */
const LEAN = [[-1294.6, -1284.6, 5.2, '#7f98a4', 3.4], [-1284.6, -1279.4, 6.8, '#7d8f97', 3.2], [-1279.2, -1270, 5.4, '#cdcfcc', 3.6], [-1270, -1261.4, 5.4, '#cdcfcc', 3.6], [-1261.2, -1254.4, 3.4, '#c9cac6', 3.2], [-1247.8, -1241, 4.8, '#d0d1cd', 3.2], [-1241, -1234.6, 4.8, '#8a7060', 3], [-1234.6, -1227.4, 4.8, PALE, 3.1], [-1227.4, -1220.4, 4.8, PALE, 3.1], [-1220.2, -1212, 4.8, '#8a4a42', 3], [-1212, -1203.6, 4.8, '#8a4a42', 3], [-1203.4, -1195, 4.8, GREY, 3.1], [-1195, -1186.4, 4.8, '#cbccc7', 3], [-1186.4, -1177.4, 4.8, PALE, 3.1], [-1177.4, -1168, 4.8, GREY, 3.1]];
export function awningrow(ground) {
  const k = opener(MARKET, 28.4)(ground), Y = (y) => y + 1295; LEAN.forEach(([a, b, d, col, h], i) => unit(k, -d - 0.6, -0.9, Y(a), Y(b), col, { west: false, seed: i, fall: -0.7, h }));
  LEAN.forEach(([a, b, , , h], i) => { if (i % 2) awning(k, -0.55, 1, Y(a) + 0.5, Y(b) - 0.5, Math.max(k.ground(-0.6, Y(a)), k.ground(-0.6, Y(b))) + h - 0.15, ['#51697f', '#b9b6ac', '#8a4a42', '#b5a869'][(i >> 1) % 4], 1); if (i > 1) counter(k, 0.05, Y((a + b) / 2) + 1, 2.6, 0.8, i, { a: EAST, food: i % 3 !== 0 }); }); return { k };
}
export const leanTop = (x, y) => { const g = y < 40 ? 28.6 + (Math.max(0, y) * 2.2) / 40 : 30.8 + ((y - 40) * 6.2) / 88; return g - 28.4 + 3.8; };
/** Wide house of three storeys at the south end of the lane, a low roof of pale sheet. Origin (141, -1280) */
const WIDE = [[-17.4, -12.8], [-0.6, -13], [17.8, -4.4], [18.3, 9.2], [4.6, 8.9], [4.5, 13.2], [-18.2, 12.4]], RIDGE = 0.4;
export const wideTop = (x, y) => 9.9 - 0.05 * Math.abs(y - RIDGE);
export function widehouse(ground) {
  const k = opener(MARKET, 26.6)(ground), f = 27.4, s = 2.75, T = f + 3 * s + 0.35, z = (_, y) => 36.45 - 0.05 * Math.abs(y - RIDGE);
  around(k, [...WIDE, WIDE[0]], (L, i) => {
    k.sheet(0, 25, L, f, 0, '#8b867b', S.concrete); k.sheet(0, f, L, T, 0, '#beb6a4', S.plaster); for (const h of [f + s, f + 2 * s]) k.box(0, -0.06, h - 0.1, L, 0, h + 0.1, '#a9a290', S.concrete, ''); if ([5, 6].includes(i)) fronts(k, 0.4, L - 0.4, f + (i === 5 ? 1.4 : 0.9), 2.5, i, 3.8);
    const n = Math.max(1, Math.floor((L - 0.8) / 3.1)), w = L / n; for (let j = 0; j < n; j++) for (let q = [5, 6].includes(i) ? 1.6 : 0; q < 3; q++) { const a = (j + 0.5) * w - 0.95, b = a + 1.9, h = f + q * s + 0.95; if (h + 1.4 > T) continue; k.glaze(a, h, b, h + 1.4, -0.03, 2, 1, ['#59666c', '#4b565b', '#66747a'][(j * 3 + i) % 3]); k.box(a - 0.05, -0.1, h - 0.06, b + 0.05, 0, h, '#c4c1b8', S.metal, 'ld'); }
  });
  for (const P of [[[-18.6, RIDGE], [-17.8, -13.2], [-0.4, -13.4], [-0.4, RIDGE]], [[-0.4, -13.4], [18.2, -4.8], [18.5, RIDGE], [-0.4, RIDGE]], [[-18.6, RIDGE], [4.9, RIDGE], [4.9, 13.6], [-18.6, 12.8]], [[4.9, RIDGE], [18.5, RIDGE], [18.7, 9.6], [4.9, 9.3]]]) cover(k, P, z, '#cfcdbf', Math.PI / 2, 0.16); k.box(-18.6, RIDGE - 0.15, 36.44, 18.5, RIDGE + 0.15, 36.52, '#b9b7aa', S.metal, 'd'); for (const [x, y] of [[-9, -5], [6, 5], [-12, 6]]) k.box(x - 0.5, y - 0.5, 35.9, x + 0.5, y + 0.5, 37, '#a9a8a0', S.metal, 'd'); return { k };
}
