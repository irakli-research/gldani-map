// The pavement in front of the rows of shops, and the railings on the kerbs of the two avenues, read off street photographs of June 2024 (KartaView,
// CC BY-SA 4.0) that were laid flat on the plane of the kerb. Elsewhere in the district the railings stand by rule.
import { KIND, join } from '../banks/plants.js';
import * as AKHMETELI from './akhmeteliplace.js';
import * as ANGEL from './angelplace.js';
import * as AVENUE from './avenueplace.js';
import * as BEND from './bendplace.js';
import * as BRIDGE from './bridgerowplace.js';
import * as CREST from './crestplace.js';
import * as PARK from './gparkplace.js';
import * as POLICE from './policeplace.js';
import * as THEATRE from './estateplace.js';
import * as FUN from './funplace.js';
import * as GROVE from './groveplace.js';
import * as HILL from './hillplace.js';
import * as JABIDZE from './jabidzeplace.js';
import * as KETS from './ketsplace.js';
import * as LAKE from './lakeparkplace.js';
import * as MARKET from './marketplace.js';
import * as SOUTH from './southplace.js';
import * as TEMKA from './temkaplace.js';
import * as VPARK from './vparkplace.js';
import * as MARY from './stmaryplace.js';
import * as MICRO from './microtwoplace.js';
import * as YARDS from './gardensplace.js';
import * as SCHOOLYARDS from './schoolyards.js';
import * as SQUARES from './squareplace.js';
import * as COURTYARD from './bridgeyardplace.js';
import * as WHITEHOUSE from './whitehouseplace.js';
import * as OPENMARKET from './openmarketplace.js';
import * as WORKS from './workplace.js';
import * as MIDDLE from './midplace.js';
import * as KERCHI from './kerchisideplace.js';
import * as KNORTH from './kerchinorthplace.js';
import { TREES as SEEN } from './viewplace.js';
import * as RED from './redpavilion.js';
/** Where railings stand along Khizanishvili and Vekua streets: [x0, y0, x1, y1]; between the runs there is none */
export const RAILS = [
  // Khizanishvili street, west and east kerb
  [-134.05, -1384, -133.95, -1331], [-133.75, -1319, -131.75, -1166], [-125.4, -1478, -122.75, -1388.5], [-122.65, -1384, -122.55, -1373], [-121.6, -1283, -120.55, -1184.4], [-120.5, -1177.3, -118.45, -1057.2],
  // Vekua street, west and east kerb
  [-40.2, -1444, -31, -1424], [-23.55, -1383, -22.6, -1352], [-22.1, -1341, -21.9, -1331], [-21.4, -1310, -21.35, -1303], [-21.35, -1299, -21.2, -1287.5], [-21, -1277, -19.8, -1166], [-19.7, -1160, -19.5, -1145], [-19.3, -1126, -19, -1104], [-18.85, -1087, -18.8, -1081],
  [-11.55, -1365, -10.7, -1338], [-10.15, -1303, -8.3, -1168], [-8.1, -1145, -7.15, -1062], [-6.85, -1038, -6.05, -908],
  // round the corner before the way down to the metro
  [-11.55, -1365, -11.37, -1366.99], [-11.37, -1366.99, -10.42, -1368.76], [-10.42, -1368.76, -9.32, -1370.44], [-9.32, -1370.44, -8.19, -1372.1], [-8.19, -1372.1, -6.87, -1373.62], [-6.87, -1373.62, -5.56, -1375.14], [-5.56, -1375.14, -4.22, -1376.63], [-4.22, -1376.63, -2.76, -1378], [-2.76, -1378, -1.3, -1379.38], [-1.3, -1379.38, 0.3, -1380.6],
  // round the corner at the foot of the round tower
  [-14.78, -1423.47, -14.24, -1421.55], [-14.24, -1421.55, -14.18, -1419.55], [-14.18, -1419.55, -13.8, -1417.59], [-13.8, -1417.59, -12.71, -1415.91], [-12.71, -1415.91, -11.31, -1414.48], [-11.31, -1414.48, -9.87, -1413.1], [-9.87, -1413.1, -8.29, -1411.86], [-8.29, -1411.86, -6.6, -1410.8], [-6.6, -1410.8, -4.85, -1409.84], [-4.85, -1409.84, -3.05, -1408.96], [-3.05, -1408.96, -1.23, -1408.13],
];
/** Trees along both pavements whose trunks two or more photographs show, so that their places could be worked out: [x, y, kind in banks/plants.js, height, share of the height that the crown is wide to one side] */
const TREES = [...SEEN, ...AKHMETELI.TREES, ...RED.TREES, ...JABIDZE.TREES, ...BEND.TREES, ...POLICE.TREES, ...BRIDGE.TREES, ...HILL.TREES, ...KETS.TREES, ...TEMKA.TREES, ...CREST.TREES, ...SOUTH.TREES, ...MARKET.TREES, ...PARK.TREES, ...FUN.TREES, ...GROVE.TREES, ...MIDDLE.TREES, ...KERCHI.TREES, ...KNORTH.TREES, ...ANGEL.TREES, ...YARDS.TREES, ...SQUARES.TREES, ...COURTYARD.TREES, ...OPENMARKET.TREES, ...WORKS.TREES, ...WHITEHOUSE.TREES, ...MICRO.TREES, ...LAKE.TREES,
  // Khizanishvili street, west side: two tall cedars before the house with blue glass, young maples, old pines behind them on the bank
  [-134.4, -562, 'D', 19.5], [-134.6, -550.5, 'D', 20], [-133.4, -540.5, 'B', 9.5], [-133.6, -533.5, 'B', 11], [-134, -527.5, 'F', 7], [-138.4, -535, 'N', 15.5, 0.34], [-139.4, -527.5, 'N', 15, 0.34], [-138.6, -519.5, 'N', 14, 0.34],
  // the upper street of the seventh microdistrict: walnuts before block 121, thick green further west, two cypresses and a few trees behind the garden walls
  [564.5, 1071.4, 'B', 7.5], [569.5, 1071.6, 'B', 8], [575, 1071.3, 'B', 7], [533.5, 1068, 'B', 9], [539, 1067.2, 'B', 10], [545, 1068, 'B', 8.5], [535, 1061, 'B', 10], [543, 1060.6, 'B', 9], [487, 1069.5, 'B', 9.5], [492.5, 1068.6, 'B', 10.5], [498, 1069, 'B', 9.5], [490, 1062, 'B', 10], [497, 1061.5, 'B', 9.5], [511, 1069.8, 'B', 8.5], [517, 1066.6, 'B', 9], [524, 1066, 'B', 10], [508.5, 1062, 'B', 10.5], [529, 1060.5, 'B', 9.5],
  [486.5, 1090, 'B', 9.5], [493, 1091.5, 'B', 11], [500, 1089.8, 'B', 10], [507, 1091, 'D', 11], [514.5, 1090, 'B', 9], [527, 1089, 'B', 8.5], [534, 1090, 'B', 8], [545, 1088.6, 'B', 4.8], [621.5, 1092.6, 'C', 8.6], [624.3, 1093.2, 'C', 8.2], [629.3, 1094.4, 'B', 7], [641, 1095.5, 'B', 7.5],
  [722, 1060.5, 'P', 13], [718.5, 1057, 'B', 8], [726.5, 1055, 'B', 9], [711, 1051.5, 'B', 6], [741, 1063.5, 'B', 9.5], [750, 1062, 'B', 10.5], [758, 1064.5, 'B', 9], [768, 1064, 'B', 10], [662, 1040.5, 'B', 6], [670, 1041.5, 'B', 7.5], [679, 1040, 'B', 6.5], [688, 1042, 'B', 7],
  [-115.3, -1099.6, 'B', 17], [-115, -1119.2, 'B', 18.5], [-115.6, -1124.7, 'B', 9], [-116.2, -1143, 'B', 18], [-115.9, -1160.4, 'B', 17.5], [-117.6, -1173, 'B', 9.5],
  [-142.4, -1147, 'B', 24], [-150, -1141.2, 'B', 23], [-151.5, -1149.5, 'B', 21], [-156, -1126, 'N', 13], [-139.4, -1188.2, 'N', 11.5], [-150.4, -1181.5, 'N', 21], [-158.5, -1371, 'N', 12], [-152.4, -1321, 'N', 14],
  [-134.2, -1064.6, 'C', 7], [-136.1, -1068.2, 'C', 8.5], [-138.4, -1069.6, 'C', 8], [-137.4, -1065.2, 'C', 11], [-136, -1061.6, 'C', 11], [-138.6, -1060.6, 'N', 12], [-140.8, -1064.6, 'N', 14], [-147.5, -1073.5, 'B', 18], [-151, -1066, 'B', 17],
  [-115.2, -977.9, 'B', 19], [-115.4, -989.9, 'B', 21], [-115.4, -997, 'B', 22], [-115.2, -1004.5, 'B', 22], [-115, -1013.5, 'B', 20],
  [-49.8, -1138.4, 'N', 19], [-53.4, -1141.6, 'N', 18.5],
  // Vekua street from the crossing up to the footbridge: the bank behind the rows, the maples between them, conifers across the street
  [13.5, -1080, 'B', 13], [12.5, -1068, 'B', 15], [11.5, -1057, 'B', 17], [0.2, -1054.4, 'B', 10.5], [13.5, -1043, 'B', 20], [14, -1032, 'B', 21], [0, -1021.7, 'B', 13.5], [9.5, -1009, 'B', 22], [8.8, -998, 'B', 24], [8.6, -986, 'B', 25], [9.2, -974, 'B', 25], [8.6, -962, 'B', 26], [9.2, -950, 'B', 26], [8.8, -938, 'B', 26], [9.4, -927, 'B', 23],
  [-25, -1013, 'D', 20], [-26, -1002, 'N', 21], [-24.5, -987, 'D', 18], [-25.5, -966, 'D', 20.5], [-24.5, -956, 'N', 18], [-25, -944, 'D', 18.5], [-21.5, -931, 'N', 15], [-21.3, -921, 'N', 14],
];
/** Ground under the great plane trees, where people walk and cars stand: no shrubs there */
const BARE = [...AKHMETELI.BARE, ...RED.BARE, ...JABIDZE.BARE, ...BEND.BARE, ...POLICE.BARE, ...BRIDGE.BARE, ...HILL.BARE, ...KETS.BARE, ...TEMKA.BARE, ...CREST.BARE, ...SOUTH.BARE, ...MARKET.BARE, ...PARK.BARE, ...FUN.BARE, ...GROVE.BARE, ...ANGEL.BARE, ...VPARK.BARE, ...YARDS.BARE, ...SCHOOLYARDS.BARE, ...SQUARES.BARE, ...COURTYARD.BARE, ...OPENMARKET.BARE, ...WORKS.BARE, ...MIDDLE.BARE, ...KERCHI.BARE, ...KNORTH.BARE, ...WHITEHOUSE.BARE, ...MARY.BARE, [678, 1097, 686, 1106], [558, 1068.2, 598, 1090], [484, 1072, 760, 1090], [-119.5, -1200, -101.5, -978], [-139.5, -1072, -133, -1060]];
/** STREETS: no railings by rule; FRONT: no pay terminals by rule, those of the photographs are in src/world/machines.js */
const STREETS = [-141, -1620, -2, -230], FRONT = [...HILL.FRONT, ...KETS.FRONT, ...TEMKA.FRONT, ...CREST.FRONT, ...SOUTH.FRONT, ...MARKET.FRONT, [600, 1086, 614, 1105], [-139.5, -1385, -131.9, -1166], [-12, -1360, 12, -905], [-60, -1275, -18, -1045], [-147, -1100, -138.5, -1086.5], [-170, -1176, -143, -1161], [-119, -1222, -50, -978]];
/** Iron balls on the kerb at both corners of the side street by Sky Plaza: [x, y] */
const BALLS = [...POLICE.BALLS, [-118.05, -1020.8], [-118.05, -1022.4], [-118.05, -1024], [-118.05, -1025.6], [-118.05, -1027.2], [-115.4, -1041.2], [-117.9, -1043.5], [-118.4, -1046.9], [-118.35, -1051.6], [-118.35, -1053.7], [-118.4, -1055.9]];
/** Cars along the upper street of the seventh microdistrict, before the long glass front on Vekua street and under the plane trees on Khizanishvili street, where the photographs show rows of them; which cars is made up */
const CARS = [...JABIDZE.CARS, ...BEND.CARS, ...HILL.CARS, ...KETS.CARS, ...TEMKA.CARS, ...CREST.CARS, ...SOUTH.CARS, ...MARKET.CARS, ...FUN.CARS, ...ANGEL.CARS, ...COURTYARD.CARS, ...OPENMARKET.CARS, ...WORKS.CARS, ...MIDDLE.CARS, ...KERCHI.CARS, ...KNORTH.CARS, ...THEATRE.CARS, ...[486.5, 500.5, 539.5, 545.2, 557.5, 563.4, 571, 609.4, 615.2, 621.8, 634.5, 640.4, 646.5, 653.3, 665.4, 671.4, 677.6, 684, 696, 702.3, 718].map((x, i) => [x, 1074.6 + 0.15 * Math.sin(i * 2.3), 0.04 * Math.sin(i * 1.7)]),
  ...[506.5, 512.8, 528.4, 571.6, 578.2, 585, 603.4, 608.6, 636.4, 642.2, 653.6, 659.4, 664.8, 671.2, 681.6, 687.8, 694.6, 708.4, 714.2, 744.6].map((x, i) => [x, (x > 735 ? 1086.6 : 1084.2) + 0.25 * Math.sin(i * 2.9), Math.PI + 0.09 * Math.sin(i * 1.3)]), ...[-1181.2, -1177.8, -1174.4, -1171, -1164.2, -1160.8, -1150.6, -1147.2, -1143.8, -1137].map((y, i) => [-23.4 + 0.14 * Math.sin(i * 2.1), y, 1.02 + 0.05 * Math.sin(i * 1.7)]),
  ...[-1126.9, -1131.6, -1137.2].map((y, i) => [-114.6, y, 3.1 + 0.05 * i]), ...[-1147.6, -1150.6, -1153.4, -1156.5, -1165, -1167.9, -1170.8, -1173.6, -1176.6, -1179.5].map((y, i) => [-109.4 + 0.2 * Math.sin(i * 2.3), y, 3.14 + 0.05 * Math.sin(i * 1.9)]), [-107.4, -1190, 3.12], [-113, -1190.8, 3.05]];
/** Lamps on the east pavement of Vekua street and of Khizanishvili street, 30 m apart, their arms over the road; the west pavements have a few: [x, y, turn]. LAMPED: where the lamps set by rule go */
export const LAMPS = [...AKHMETELI.LAMPS, ...JABIDZE.LAMPS, ...BEND.LAMPS, ...POLICE.LAMPS, ...BRIDGE.LAMPS, ...HILL.LAMPS, ...KETS.LAMPS, ...TEMKA.LAMPS, ...CREST.LAMPS, ...SOUTH.LAMPS, ...MARKET.LAMPS, ...PARK.LAMPS, ...FUN.LAMPS, ...ANGEL.LAMPS, ...AVENUE.LAMPS, ...SQUARES.LAMPS, ...THEATRE.LAMPS, ...KERCHI.LAMPS, ...KNORTH.LAMPS, ...LAKE.LAMPS, [519.8, 1084.2, -Math.PI / 2], [551.2, 1084.3, -Math.PI / 2], [590.2, 1084.5, -Math.PI / 2], [623.2, 1084.5, -Math.PI / 2], [647.8, 1084.4, -Math.PI / 2], [675.9, 1084.3, -Math.PI / 2], [700.6, 1084.2, -Math.PI / 2], [737.4, 1085.3, -Math.PI / 2], [-9.5, -1323], [-9.5, -1293.2], [-9.4, -1264.3], [-9.3, -1235], [-8.7, -1204.6], [-7.9, -1173], [-7.6, -1147.2], [-7.3, -1117], [-6.9, -1087], [-6.7, -1054], [-6.4, -1021.5], [-6.2, -990.5], [-5.9, -958], [-5.7, -926],
  [-125, -1497.5], [-124.7, -1480], [-123.9, -1452], [-122.9, -1420.5], [-122, -1389.5], [-121.5, -1347], [-121.2, -1322], [-120.7, -1270], [-120.3, -1236.5], [-119.9, -1204.5], [-119.6, -1172], [-119.1, -1140], [-118.7, -1112.5], [-118.1, -1080], [-117.6, -1051.5], [-130.6, -1047, 0], [-130.4, -1020, 0]];
const LAMPED = [...AKHMETELI.LAMPED, ...JABIDZE.LAMPED, ...BEND.LAMPED, ...POLICE.LAMPED, ...BRIDGE.LAMPED, ...HILL.LAMPED, ...KETS.LAMPED, ...TEMKA.LAMPED, ...CREST.LAMPED, ...SOUTH.LAMPED, ...MARKET.LAMPED, ...PARK.LAMPED, ...FUN.LAMPED, ...ANGEL.LAMPED, ...AVENUE.LAMPED, ...KERCHI.LAMPED, ...KNORTH.LAMPED, [486, 1069, 772, 1095], [-24, -1357, -4, -905], [-138, -1512, -112, -1010]];
export const SURFACES = [...JABIDZE.SURFACES, ...BEND.SURFACES, ...POLICE.SURFACES, ...BRIDGE.SURFACES, ...HILL.SURFACES, ...KETS.SURFACES, ...TEMKA.SURFACES, ...CREST.SURFACES, ...SOUTH.SURFACES, ...MARKET.SURFACES, ...PARK.SURFACES, ...FUN.SURFACES, ...GROVE.SURFACES, ...ANGEL.SURFACES, ...VPARK.SURFACES, ...YARDS.SURFACES, ...SCHOOLYARDS.SURFACES, ...SQUARES.SURFACES, ...COURTYARD.SURFACES, ...OPENMARKET.SURFACES, ...WORKS.SURFACES, ...MIDDLE.SURFACES, ...KERCHI.SURFACES, ...KNORTH.SURFACES, ...WHITEHOUSE.SURFACES, ...MARY.SURFACES, ...LAKE.SURFACES, ['slabs', [[-131.9, -1166.6], [-133.4, -1166.6], [-136, -1181], [-136, -1249], [-138.2, -1250], [-140.2, -1275], [-140.2, -1296], [-138, -1300], [-138.2, -1358], [-139.2, -1360], [-139.2, -1385], [-134.2, -1385], [-133.8, -1319]]]];
/** Steel waste containers, three in a row, on the kerb of the upper street */
const BINS = [...JABIDZE.BINS, ...BRIDGE.BINS, ...HILL.BINS, ...KETS.BINS, ...TEMKA.BINS, ...CREST.BINS, ...SOUTH.BINS, ...MARKET.BINS, [711, 1071.7, Math.PI / 2], [603, 1072, Math.PI / 2], [494.5, 1072.2, Math.PI / 2]];
/** Kind of a fence of thin bars in the street data */
const THIN = 3;
const PANEL = 2, inside = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d;
/** Takes out the walls and fences that lie wholly within one of the boxes */
function gone(st, boxes) {
  const B = st.bin, keep = [], xy = []; for (let i = 0, v = 0; i < B.w_n.length; v += B.w_n[i++]) { const P = Array.from(st.w_xy.subarray(v * 2, (v + B.w_n[i]) * 2)); if (boxes.some((b) => P.every((_, j) => j % 2 || inside(b, P[j], P[j + 1])))) continue; keep.push(i); for (const q of P) xy.push(q); }
  st.w_xy = Float32Array.from(xy); for (const k of ['w_k', 'w_n']) B[k] = B[k].constructor.from(keep.map((i) => B[k][i]));
}
/** Takes single lengths out of walls: a length goes if both its ends are points of one of the chains */
function cut(st, chains) {
  const B = st.bin, on = (c, x, y) => c.some(([a, b]) => Math.hypot(a - x, b - y) < 0.3), n = [], k = [], xy = []; for (let i = 0, v = 0; i < B.w_n.length; v += B.w_n[i++]) { let run = [st.w_xy[v * 2], st.w_xy[v * 2 + 1]]; const end = () => { if (run.length > 2) { n.push(run.length / 2); k.push(B.w_k[i]); for (const q of run) xy.push(q); } }; for (let j = v + 1; j < v + B.w_n[i]; j++) { const [a, b, x, y] = st.w_xy.subarray(j * 2 - 2, j * 2 + 2), gone = chains.some((c) => on(c, a, b) && on(c, x, y)); if (gone) { end(); run = []; } run.push(x, y); } end(); }
  st.w_xy = Float32Array.from(xy); B.w_n = B.w_n.constructor.from(n); B.w_k = B.w_k.constructor.from(k);
}
/** Folds away the ways that lie wholly in the park round the small lake: its own table draws them as wide as they are */
function paved(st) { const B = st.bin, soft = ['dirt', 'walk'].map((n) => st.surf.indexOf(n)), s = st.s_xy; for (let i = 0, q = 0, v = 0; i < B.s_c.length; i++) { const a = v; for (let j = 0; j < B.s_r[i]; j++) v += B.s_rn[q++]; if (!soft.includes(B.s_c[i]) || !LAKE.cleared(s[a * 2], s[a * 2 + 1])) continue; let all = true; for (let k = a; k < v && all; k++) all = LAKE.cleared(s[k * 2], s[k * 2 + 1]); if (all) for (let k = a + 1; k < v; k++) { s[k * 2] = s[a * 2]; s[k * 2 + 1] = s[a * 2 + 1]; } } }
/** Takes out the painted middle lines of the streets that have none on the photographs; all: their kerbs too */
function unlined(st, boxes, all = false) {
  const B = st.bin, kerb = st.lines.indexOf('kerb'), xy = [], keep = []; for (let i = 0, v = 0; i < B.l_n.length; v += B.l_n[i++]) { const P = Array.from(st.l_xy.subarray(v * 2, (v + B.l_n[i]) * 2)); if ((all || B.l_k[i] !== kerb) && boxes.some((b) => P.every((_, j) => j % 2 || inside(b, P[j], P[j + 1])))) continue; keep.push(i); for (const q of P) xy.push(q); }
  st.l_xy = Float32Array.from(xy); for (const k of ['l_k', 'l_n']) B[k] = B[k].constructor.from(keep.map((i) => B[k][i]));
}
/** Takes the railings, terminals and lamps set by rule out of the two streets and puts in the railings and lamps of the photographs */
export function kerbs(st) {
  { const A = st.s_xy; for (let i = 0; i < A.length; i += 2) if (A[i] > -13.6 && A[i] < 4.6 && A[i + 1] > -1402.7 && A[i + 1] < -1385) { const t = SOUTH.TIP.find(([a]) => Math.hypot(A[i] - a[0], A[i + 1] - a[1]) < 0.25); if (t) [A[i], A[i + 1]] = t[1]; } } // the island at the metro
  paved(st);
  const B = st.bin, rail = st.furn.indexOf('rail'), pay = st.furn.indexOf('terminal'), lamp = st.furn.indexOf('lamp'), ball = st.furn.indexOf('ball') + 1 ? st.furn.indexOf('ball') : st.furn.push('ball') - 1, keep = [...B.f_k.keys()].filter((i) => { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1], k = B.f_k[i]; return !([...PARK.EMPTY, ...FUN.EMPTY, ...YARDS.EMPTY, ...COURTYARD.EMPTY, ...OPENMARKET.EMPTY, ...WORKS.EMPTY, ...WHITEHOUSE.EMPTY, ...MARY.EMPTY].some((b) => inside(b, x, y)) || (k === rail && (inside(STREETS, x, y) || [...BEND.OPEN, ...HILL.OPEN, ...KETS.OPEN, ...TEMKA.OPEN, ...CREST.OPEN, ...SOUTH.OPEN, ...MARKET.OPEN, ...ANGEL.OPEN].some((b) => inside(b, x, y)))) || (k === pay && [...FRONT, ...JABIDZE.INSIDE].some((b) => inside(b, x, y))) || (k === st.furn.indexOf('dumpster') && [...JABIDZE.BARE, ...HILL.BARE, ...KETS.BARE, ...CREST.BARE, ...SOUTH.BARE, ...MARKET.BARE].some((b) => inside(b, x, y))) || (k === lamp && LAMPED.some((b) => inside(b, x, y)))); });
  const more = [...LAMPS.map(([x, y, a = Math.PI, h = 95]) => [x, y, a, lamp, h]), ...BINS.map(([x, y, a]) => [x, y, a, st.furn.indexOf('dumpster'), 12]), ...BALLS.map(([x, y]) => [x, y, 0, ball, 4])], h = B.f_h[B.f_k.indexOf(rail)] || 0;
  for (const [x0, y0, x1, y1] of RAILS) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.round(L / PANEL), a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++) more.push([x0 + ((x1 - x0) * i * PANEL) / L, y0 + ((y1 - y0) * i * PANEL) / L, a, rail, h]); }
  st.f_xy = Float32Array.from([...keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]), ...more.flatMap((m) => [m[0], m[1]])]); st.f_a = Float32Array.from([...keep.map((i) => st.f_a[i]), ...more.map((m) => m[2])]);
  B.f_k = B.f_k.constructor.from([...keep.map((i) => B.f_k[i]), ...more.map((m) => m[3])]); B.f_h = B.f_h.constructor.from([...keep.map((i) => B.f_h[i]), ...more.map((m) => m[4])]);
  gone(st, [...HILL.AWAY, ...KETS.AWAY, ...TEMKA.AWAY, ...CREST.AWAY, ...SOUTH.AWAY, ...MARKET.AWAY, ...ANGEL.AWAY, ...JABIDZE.AWAY, ...OPENMARKET.AWAY, ...WORKS.AWAY, ...THEATRE.AWAY, ...KERCHI.AWAY, ...KNORTH.AWAY, ...SCHOOLYARDS.AWAY]); cut(st, MARY.CUT); for (let i = 0, v = 0; i < B.w_n.length; v += B.w_n[i++]) { const n = B.w_n[i], w = st.w_xy, on = (j) => JABIDZE.GONE.find((b) => inside(b, w[j * 2], w[j * 2 + 1])); const all = on(v); if (all && Array.from({ length: n }, (_, j) => on(v + j)).every((b) => b === all)) { for (let j = v + 1; j < v + n; j++) { w[j * 2] = w[v * 2]; w[j * 2 + 1] = w[v * 2 + 1]; } continue; } for (const [a, b] of [[v, v + 1], [v + n - 1, v + n - 2]]) if (on(a) && on(a) === on(b)) { w[a * 2] = w[b * 2]; w[a * 2 + 1] = w[b * 2 + 1]; } } // the first or last length of a wall, or all of it
  { const F = [...FUN.BARS, ...GROVE.BARS, ...ANGEL.BARS], n = F.length; st.w_xy = Float32Array.from([...st.w_xy, ...F.flat(2)]); B.w_n = B.w_n.constructor.from([...B.w_n, ...F.map((P) => P.length)]); B.w_k = B.w_k.constructor.from([...B.w_k, ...Array(n).fill(THIN)]); }
  unlined(st, [...AKHMETELI.UNLINED, ...TEMKA.UNLINED, ...JABIDZE.UNLINED]); unlined(st, [...JABIDZE.FLUSH, ...SOUTH.FLUSH, ...YARDS.FLUSH, ...OPENMARKET.FLUSH], true); const own = [...st.c_a.keys()].filter((i) => ![...TEMKA.CLEAR, ...POLICE.CLEAR, ...VPARK.CLEAR, ...YARDS.CLEAR, ...SCHOOLYARDS.CLEAR, ...SQUARES.CLEAR, ...COURTYARD.CLEAR, ...OPENMARKET.CLEAR, ...WORKS.CLEAR, ...MIDDLE.CLEAR, ...KERCHI.CLEAR, ...KNORTH.CLEAR, ...WHITEHOUSE.CLEAR, ...MARY.CLEAR, ...LAKE.CLEAR, ...SOUTH.CLEAR, ...FUN.BARE, ...ANGEL.BARE].some((b) => inside(b, st.c_xy[i * 2], st.c_xy[i * 2 + 1]))); st.c_xy = own.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]); st.c_a = own.map((i) => st.c_a[i]);
  st.c_xy = Float32Array.from([...st.c_xy, ...CARS.flatMap((c) => [c[0], c[1]])]); st.c_a = Float32Array.from([...st.c_a, ...CARS.map((c) => c[2])]); return st;
}
/** Plants those trees and clears the shrubs that stood there by rule */
export function avenue(st) {
  const B = st.bin; for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (BARE.some((b) => inside(b, x, y)) || LAKE.cleared(x, y) || TREES.some((t) => Math.hypot(t[0] - x, t[1] - y) < 2.5)) B.v_h[i] = 0; }
  st.v_up = new Map(TREES.flatMap((t, i) => (t[5] ? [[B.v_k.length + i, t[5]]] : []))); // crowns that sit on a trunk of their own (rows/vetclinic.js)
  const add = TREES.map(([x, y, k, h, r = KIND[k][1]]) => [x, y, KIND[k][0], (h / KIND[k][2]) * 10, (h * r * 10) / 1.22]); st.v_xy = join(st.v_xy, add.flatMap((v) => [v[0], v[1]]));
  for (const [key, i] of [['v_k', 2], ['v_h', 3], ['v_r', 4]]) B[key] = join(B[key], add.map((v) => Math.round(v[i]))); return st;
}
