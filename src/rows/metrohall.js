// The covered market behind the row of shops at the metro: one great roof of white sheet in long steps, lower grey roofs along its north side, an arm that runs out to the
// north-east, a white canopy over the way beyond it; and the shopping house with green roofs beside the arm.
// After satellite pictures of 2024 and 2025, looked at only: outlines, steps, seams and colours are read off them, heights from how far the roofs lean on two dates.
// No street photograph was found: walls, shop fronts, gates and everything inside are assumed. Names of businesses are left out.
// Axes: x and y as on the board, counted from (0, -1340); the green house has its own along its long front. Heights above the zero of the map.
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { MARKET } from './sheet.js';

const WHITE = '#d3d5d2', GREY = '#9b9c96', CREAM = '#c3b9a4', PANE = '#4d585d', SHEET = '#b9bbb6', DARK = '#2b2a29', V = (y) => y + 1340;
/** Sheet roof over any four corners [x, y] given counter-clockwise; z(x, y): its height; run: the way the ribs go, as a turn from x */
export function cover(k, P, z, col, run = 0, edge = 0.14, m = S.slat) {
  const c = Math.cos(run), s = Math.sin(run), Q = P.map(([x, y]) => [x, y, z(x, y)]); k.quad(...Q, col, m, P.map(([x, y]) => [-x * s + y * c, x * c + y * s])); k.deep(1); k.quad(...Q.map(([x, y, h]) => [x, y, h - edge]).reverse(), '#6f6c66', S.metal); k.deep();
  Q.forEach((p, i) => { const q = Q[(i + 1) % 4]; k.quad([p[0], p[1], p[2] - edge], [q[0], q[1], q[2] - edge], q, p, col, S.metal); });
}
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]], slope = (y0, z0, y1, z1) => (_, y) => z0 + ((z1 - z0) * (y - V(y0))) / (y1 - y0), level = (z) => () => z;
/** Shop fronts from u0 to u1 of a wall: glass, rolled shutters, a door now and then, a board over each */
const BOARDS = ['#8c4a42', '#3f5f7d', '#b7a45c', '#566b55', '#75706a', '#a9a59a'], SHUT = ['#8f9294', '#a39f95', '#6f7f8a'];
export function fronts(k, u0, u1, f, h, seed, step = 3.4) {
  const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w + 0.12, b = a + w - 0.24, q = (i * 5 + seed) % 7, z = Math.max(f, k.ground((a + b) / 2, -0.3)) + 0.05; k.box(a - 0.12, -0.1, f - 0.6, a, 0, f + h + 0.5, '#aaa79e', S.metal, 'd'); k.box(a, -0.14, f + h, b, 0, f + h + 0.5, BOARDS[(i * 3 + seed) % 6], S.metal, ''); if (f + h - z < 1.2) continue; if (q < 3) k.shutter(a, z, b, f + h, -0.04, SHUT[(i + seed) % 3]); else k.shop(a, z, b, f + h, -0.05, { n: 2, door: q % 2, stall: 0.5, sc: '#8d8a83', col: q > 4 ? '#d8d8d4' : '#33363a' }); }
}
/** Opening in a wall with a dark room behind it, lit by a row of lamps; the wall itself must leave it out */
function mouth(k, a, b, z, h, deep, stalls = true) {
  k.sheet(a, z - 0.5, b, z + h, deep, DARK, S.plaster); for (const [u, w] of [[a, 1], [b, -1]]) k.quad(...(w > 0 ? [[u, 0, z - 0.5], [u, deep, z - 0.5], [u, deep, z + h], [u, 0, z + h]] : [[u, deep, z - 0.5], [u, 0, z - 0.5], [u, 0, z + h], [u, deep, z + h]]), '#3b3936', S.plaster); k.quad([a, 0, z + 0.03], [b, 0, z + 0.03], [b, deep, z + 0.03], [a, deep, z + 0.03], '#6d6a64', S.concrete); k.quad([a, deep, z + h], [b, deep, z + h], [b, 0, z + h], [a, 0, z + h], '#5a5752', S.metal);
  const m = (a + b) / 2; for (let v = 1.5; v < deep; v += 2.6) k.box(m - 0.7, v - 0.06, z + h - 0.18, m + 0.7, v + 0.06, z + h - 0.08, '#e9e6da', S.lamp); if (stalls) for (const [u, w] of [[a, 1], [b, -1]]) for (let v = 0.8; v < deep - 1.4; v += 2.4) { const p = Math.min(u + w * 0.15, u + w * 1.35), q = Math.max(u + w * 0.15, u + w * 1.35); k.box(p, v, z, q, v + 1.9, z + 0.9, ['#5b6a60', '#6d5f52', '#4f5c6d'][Math.round(v) % 3], S.wood, 'd'); k.box(p + 0.05, v + 0.1, z + 0.9, q - 0.05, v + 1.8, z + 1.08, ['#8f3f35', '#6f8a4d', '#c08b45', '#d2c3a0'][Math.round(v * 3 + (w > 0)) % 4], S.plain, 'd'); }
  k.box(a - 0.1, -0.06, z + h, b + 0.1, 0.06, z + h + 0.16, '#8d8b84', S.metal, '');
}
const LOW = 34.35, WALLS = [[33, -1360], [66, -1360], [66, -1355.4], [78.5, -1355.2], [104.2, -1327.2], [98.3, -1320.3], [89, -1328], [87.2, -1323], [88, -1314], [101.6, -1314], [101.6, -1307], [105.4, -1306.8], [113.2, -1298.6], [109.6, -1294.6], [12.4, -1293], [12.2, -1291.2], [6.4, -1291.2], [6.4, -1338.6], [8.2, -1344.4], [27.7, -1364.4], [33, -1364.4]];
/** Roofs: corners, height, colour, turn of the ribs. North to south; what lies in front of a step is lower */
const HALF = Math.PI / 2, ARM = 0.7155, arm = (x, y) => { const d = (x - 74) * Math.sin(ARM) - (y - V(-1342.4)) * Math.cos(ARM); return 36.1 - 0.05 * d; };
const ROOFS = [
  // the great roof: its ridge at y -1318, a gutter five metres south of it, then the higher roof over the south half
  [box(12.5, V(-1318), 62, V(-1301)), slope(-1318, 36.9, -1301, 35.75), WHITE], [box(62, V(-1318), 87.5, V(-1307)), slope(-1318, 36.9, -1301, 35.75), WHITE], [box(16.1, V(-1323), 87.4, V(-1318)), slope(-1323, 36.42, -1318, 36.9), WHITE],
  [box(16.1, V(-1342), 73, V(-1322.9)), slope(-1342, 35.75, -1323, 36.95), WHITE], [[[73, V(-1338.4)], [83.5, V(-1332.6)], [83.5, V(-1322.9)], [73, V(-1322.9)]], slope(-1342, 35.75, -1323, 36.95), WHITE], [[[83.5, V(-1332.6)], [88.9, V(-1328.2)], [87.4, V(-1322.9)], [83.5, V(-1322.9)]], slope(-1342, 35.75, -1323, 36.95), WHITE],
  [box(21.6, V(-1349.6), 74, V(-1341.9)), slope(-1349.6, 35, -1342, 35.5), WHITE], [box(24.4, V(-1353.7), 66, V(-1349.5)), slope(-1353.7, 34.62, -1349.6, 34.86), WHITE], [box(66, V(-1355.4), 74, V(-1349.5)), slope(-1355.4, 34.62, -1349.6, 34.9), WHITE],
  // the strip along the row of shops, a pale crossing in it
  [box(6.2, V(-1337.2), 12.6, V(-1319.4)), level(35.95), WHITE, HALF], [box(6.2, V(-1319.4), 12.6, V(-1318)), level(35.9), '#9aa1a3', HALF], [box(6.2, V(-1318), 12.5, V(-1291)), level(35.95), WHITE, HALF], [box(12.6, V(-1342), 16.1, V(-1317.9)), level(35.85), WHITE, HALF],
  [box(22.5, V(-1301), 30, V(-1293.2)), level(35.6), WHITE], [box(94.6, V(-1301), 109.8, V(-1294)), level(35.55), WHITE], [[[101.6, V(-1307)], [105.6, V(-1306.6)], [113.4, V(-1298.4)], [101.6, V(-1301)]], level(35.5), WHITE], [[[101.6, V(-1301)], [113.4, V(-1298.4)], [109.8, V(-1294)], [101.6, V(-1294.2)]], level(35.53), WHITE], [box(75.4, V(-1307), 101.8, V(-1301)), slope(-1307, 35, -1301, 35.3), '#ccc6b8'], [box(87.5, V(-1314.2), 101.8, V(-1307)), slope(-1314.2, 34.3, -1307, 34.8), '#8b979c'],
  // the arm to the north-east with a grey band along its edge
  [[[74, V(-1355.4)], [79, V(-1355.6)], [89, V(-1344.8)], [74, V(-1342)]], arm, WHITE, ARM + HALF], [[[89, V(-1344.8)], [104.7, V(-1327.6)], [98.2, V(-1319.9)], [74, V(-1342)]], arm, WHITE, ARM + HALF], [[[83, V(-1334.5)], [84.2, V(-1335.4)], [98.8, V(-1321.7)], [97.6, V(-1320.4)]], (x, y) => arm(x, y) + 0.3, '#a3a59d', ARM + HALF]];
const FLAT = [[box(12.6, V(-1301), 22.5, V(-1293.2)), 35.3, '#8d8e87'], [box(30, V(-1301), 75.2, V(-1294)), 35.1, '#85867f'], [box(75.2, V(-1301), 94.6, V(-1294)), 35.1, '#b0a184'], [box(62, V(-1307), 66.2, V(-1301)), 34.9, '#75776f'], [box(66.2, V(-1307), 75.4, V(-1301)), 34.95, '#8b8b83'],
  [box(33, V(-1360), 66, V(-1353.7)), LOW, '#93958f'], [[[8.2, V(-1344.4)], [27.7, V(-1364.4)], [33, V(-1364.4)], [33, V(-1353.7)], [24.4, V(-1353.7)], [21.6, V(-1342)], [12.6, V(-1342)], [12.6, V(-1337.2)], [6.4, V(-1337.2)]], LOW, '#8f8d84']];
const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [p, q] = R[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
export const hallTopAt = (x, y) => { let h = 5.6; for (const [P, z] of ROOFS) if (within(P, x, y)) h = Math.max(h, z(x, y) - 28); for (const [P, z] of FLAT) if (within(P, x, y)) h = Math.max(h, z - 28 + 0.25); return h; };
export function metrohall(ground) {
  const k = opener(MARKET, 28)(ground), R = WALLS.map(([x, y]) => [x, V(y)]);
  around(k, [...R, R[0]], (L, i) => {
    const g = Math.min(k.ground(0, -0.2), k.ground(L, -0.2)), f = Math.max(k.ground(0, -0.2), k.ground(L, -0.2)), T = [LOW, LOW, 34.5, 35.4, 35.7, 35.8, 36.2, 36.3, 34.2, 34.5, 35.1, 35.4, 35.4, 35, 35.8, 35.8, 35.8, 34.3, LOW, LOW, LOW][i], open = { 2: [2, 8.4], 4: [1.2, L - 1.2], 7: [2.4, 6.6] }[i]; let runs = [[0, L]]; if (open) { mouth(k, open[0], open[1], (f + g) / 2, 3.6, 7); runs = [[0, open[0]], [open[1], L]]; k.sheet(open[0], (f + g) / 2 + 3.6, open[1], T, 0, SHEET, S.rib); }
    for (const [a, b] of runs) { k.sheet(a, g - 2.6, b, f + 0.25, 0, '#8b877e', S.concrete); k.sheet(a, f + 0.25, b, T, 0, i < 14 ? SHEET : '#a9a59b', i < 14 ? S.rib : S.plaster); }
    if ([0, 3, 5, 6].includes(i)) fronts(k, 0.4, L - 0.4, f, 2.7, i + 2); if (i === 0) for (const x of [6, 17, 28]) k.cooler(x, f + 3.6); if (i === 3) for (let x = 3; x < L - 4; x += 6.8) k.glaze(x, f + 4.2, x + 3.6, f + 5.4, -0.03, 4, 1, PANE);
  });
  for (const [P, z, col, run = 0] of ROOFS) cover(k, P, z, col, run); for (const [P, z, col] of FLAT) k.flat(P, z, col, S.roof);
  // short gutters between the lower sheets, dark on the white
  for (const [x, a, b, z] of [[34.2, -1342, -1338.2, slope(-1342, 35.75, -1323, 36.95)], [44.8, -1342, -1338.2, slope(-1342, 35.75, -1323, 36.95)], [54.2, -1342, -1338.2, slope(-1342, 35.75, -1323, 36.95)], [64.6, -1342, -1338.2, slope(-1342, 35.75, -1323, 36.95)], [39.6, -1349.2, -1342.4, slope(-1349.6, 35, -1342, 35.5)], [59.8, -1349.2, -1342.4, slope(-1349.6, 35, -1342, 35.5)], ...[34.4, 44.8, 54.4, 64.8].map((x) => [x, -1353.5, -1349.8, slope(-1353.7, 34.62, -1349.6, 34.86)])]) k.quad([x - 0.2, V(a), z(0, V(a)) + 0.02], [x + 0.2, V(a), z(0, V(a)) + 0.02], [x + 0.2, V(b), z(0, V(b)) + 0.02], [x - 0.2, V(b), z(0, V(b)) + 0.02], '#6b6c68', S.metal);
  // on the flat roofs: huts, pipes and coolers
  for (const [x, y, w, d, h, z] of [[36.4, -1296, 2.6, 1.6, 1.1, 35.1], [52.6, -1295.2, 2.4, 1.8, 1.2, 35.1], [71.8, -1295.4, 2.6, 1.6, 1.1, 35.1], [27, -1357.6, 3, 2.4, 1.6, LOW], [58, -1357, 2.2, 1.6, 0.9, LOW]]) k.box(x - w / 2, V(y) - d / 2, z - 0.1, x + w / 2, V(y) + d / 2, z + h, '#a7a79f', S.concrete, 'd'); for (const [x, y, z] of [[39.6, -1297.4, 35.1], [51.4, -1297.6, 35.1], [70.6, -1297.6, 35.1], [91, -1304, 35.2], [97, -1304, 35.2], [44, -1357, LOW]]) k.pole(x, V(y), z - 0.1, z + 0.9, 0.28, 0.24, 8, '#7d7d77', S.metal);
  k.flat(box(31.6, V(-1363), 35.6, V(-1355)), LOW + 0.06, '#8a5444', S.roof); for (const [x, y] of [[42, -1359.4], [49, -1359.4], [57, -1359.4]]) { k.at(x, V(y), LOW, 0); k.cooler(0, 0); k.at(); }
  return { k };
}
/** White canopy over the way between the arm and the lane of stalls: open at both ends, on steel posts */
const WAY = [[100, -1311.4], [105.4, -1317.6], [120.6, -1306], [113.6, -1299]];
export const wayTop = () => 7.9;
export function sheetway(ground) {
  const k = opener(MARKET, 28)(ground), P = WAY.map(([x, y]) => [x, V(y)]), z = (x, y) => 35.7 - 0.05 * (x - 100), n = 5; cover(k, P, z, WHITE, 0.72);
  for (const [a, b] of [[P[0], P[3]], [P[1], P[2]]]) for (let i = 0; i < n; i++) { const t = (i + 0.15) / (n - 0.7), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, g = k.ground(x, y); k.box(x - 0.08, y - 0.08, g - 0.3, x + 0.08, y + 0.08, z(x, y) - 0.1, '#8f9290', S.metal, 'ud'); } for (let i = 0; i < n; i++) { const t = (i + 0.15) / (n - 0.7), A = [P[0][0] + (P[3][0] - P[0][0]) * t, P[0][1] + (P[3][1] - P[0][1]) * t], B = [P[1][0] + (P[2][0] - P[1][0]) * t, P[1][1] + (P[2][1] - P[1][1]) * t]; k.beam([...A, z(...A) - 0.3], [...B, z(...B) - 0.3], 0.12, 0.24, '#8f9290', S.metal); }
  for (const [a, b, s] of [[P[1], P[2], 3], [P[3], P[0], 1]]) { const L = k.wall(a, b); for (let x = 1; x < L - 3; x += 3.4) { const g = Math.min(k.ground(x, 1), k.ground(x + 3, 1)); k.box(x, 0.2, g - 0.4, x + 3.1, 2, g + 2.6, ['#9aa19f', '#7a4b42', '#6a7d8a', '#b2ab9a'][(Math.round(x) + s) % 4], S.rib, 'd'); k.sheet(x + 0.3, g + 0.1, x + 2.8, g + 2.3, 0.17, SHUT[(Math.round(x) + s) % 3], S.slat); } k.at(); }
  return { k };
}
// ---- the green house: origin (78.2, -1354), x along its front to the market, y to the north-west (so the house lies at negative y)
const G = 25.6, T = 36.5, GREEN = '#597362', HOUSE = [[0, 0], [0, -18.8], [15.2, -19.6], [15, -24.4], [29.3, -27], [29.2, 0]], WALLC = '#c9c3b4';
export const greenMallTop = (x, y) => (x > 9.6 && x < 23.2 && y < -13 ? 7.6 : 11.4);
export function greenmall(ground) {
  const k = opener(MARKET, G)(ground), f = 26.6, s = 3.25;
  around(k, [...HOUSE, HOUSE[0]], (L, i) => {
    const cut = { 1: 9.6, 3: L - 6.2 }[i], runs = i === 2 ? [[0, L, 33.2]] : i === 1 ? [[0, cut, 35.7], [cut, L, 33.2]] : i === 3 ? [[0, cut, 33.2], [cut, L, 36.3]] : [[0, L, i > 3 ? 37 : 36.8]], t = Math.max(...runs.map((r) => r[2])), top = (x) => runs.find((r) => x <= r[1])[2]; k.sheet(0, 24, L, f, 0, '#8b867b', S.concrete);
    for (const [a, b, h] of runs) { k.sheet(a, f, b, h, 0, WALLC, S.plaster); k.box(a, -0.12, h - 0.3, b, 0, h + (h < 34 ? 0.9 : 0.4), '#dbd7cb', S.concrete, ''); }
    fronts(k, 0.5, L - 0.5, f, 2.7, i * 2 + 1, 3.7); for (let z = f + s + 0.9; z < t - 1; z += s) { const n = Math.max(1, Math.round((L - 1.6) / 3.9)), w = (L - 1.6) / n; for (let j = 0; j < n; j++) { const a = 0.8 + j * w + 0.25; if (z + 1.9 > Math.min(top(a), top(a + w - 0.5))) continue; k.glaze(a, z, a + w - 0.5, z + 1.75, -0.03, 3, 1, ['#59666c', '#4b565b', '#66747a'][(j + i) % 3]); k.box(a - 0.08, -0.12, z - 0.1, a + w - 0.42, 0, z, '#b9b4a6', S.concrete, 'l'); } }
    if (i === 0 || i === 5) for (const x of [3.4, 9.4, 15.8]) if (x < L - 1) k.cooler(x, f + s + 0.2);
  });
  // walls over the lower part, its terrace with a hut and what stands about on it
  for (const [a, b] of [[[9.6, -18.9], [9.6, -13]], [[9.6, -13], [23.2, -13]], [[23.2, -13], [23.2, -25.8]]]) { const L = k.wall(a, b); k.sheet(0, 33, L, T, 0, '#d8d3c5', S.plaster); const n = Math.floor(L / 3.2); for (let j = 0; j < n; j++) k.glaze(0.7 + (j * L) / n, 34, 2.4 + (j * L) / n, 35.7, -0.03, 2, 1, '#566268'); k.at(); }
  k.flat([[9.6, -19.3], [15.2, -19.6], [15.1, -24.4], [23.2, -25.9], [23.2, -13], [9.6, -13]], 33.3, '#b9b4a6', S.roof); k.box(17, -18.6, 33.2, 21.4, -14.6, 35.4, '#a08f7a', S.plaster, 'd'); k.box(16.7, -18.9, 35.4, 21.7, -14.3, 35.55, '#7b6e60', S.metal); for (const [x, y, w, d, h, c] of [[18.2, -21.6, 2.4, 1.6, 0.9, '#8a7f72'], [21.4, -22.6, 1.4, 1.4, 1.2, '#c8c9c5'], [12.4, -16.6, 1.1, 1.1, 1, '#c8c9c5']]) k.box(x - w / 2, y - d / 2, 33.2, x + w / 2, y + d / 2, 33.2 + h, c, S.metal, 'd');
  // roofs that fall towards the court, a valley where the wings meet
  const z1 = (x, y) => 37.55 + 0.08 * y, z2 = (x) => 37.55 + 0.08 * ((x - 29.7) * 2.05), A = [29.7, 0.4], B = [23.2, -13]; k.deep(0);
  cover(k, [[-0.4, -13], B, A, [-0.4, 0.4]], (x, y) => z1(x, y), GREEN, 0); cover(k, [[-0.4, -19.2], [9.7, -19.3], [9.7, -13], [-0.4, -13]], (x, y) => z1(x, y), GREEN, 0); cover(k, [B, [23.1, -25.9], [29.8, -27.3], A], (x) => z2(x), GREEN, HALF);
  return { k };
}
