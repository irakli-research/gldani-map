// The covered market behind the row of shops at the metro: one great roof of white sheet in long steps, lower grey roofs along its north side, an arm that runs out to the
// north-east, a white canopy over the way beyond it; and the shopping house with green roofs beside the arm.
// After satellite pictures of 2024 and 2025, looked at only: outlines, steps, seams and colours are read off them. How high the roofs are, that the hall stands open between its
// posts and what it is like inside (hallinside.js) follow two photographs taken in it. Shop fronts, the outer walls of the shops and the green house are assumed.
// Names of businesses are left out.
// Axes: x and y as on the board, counted from (0, -1340); the green house has its own along its long front. Heights above the zero of the map.
import { bays, inside } from './hallinside.js';
import { FLAT, LEAN, LOW, NORTH_LOW, ROOFS, V, WEST_LOW, WHITE } from './hallplan.js';
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { MARKET } from './sheet.js';

export { hallOpen, hallTopAt } from './hallplan.js';
const HALF = Math.PI / 2, PANE = '#4d585d', SHEET = '#b9bbb6', UNDER = ['#7f8280', S.rib];
/** Sheet roof over any four corners [x, y] given counter-clockwise; z(x, y): its height; run: the way the ribs go, as a turn from x */
export function cover(k, P, z, col, run = 0, edge = 0.14, m = S.slat, [low, lm] = ['#6f6c66', S.metal]) {
  const c = Math.cos(run), s = Math.sin(run), Q = P.map(([x, y]) => [x, y, z(x, y)]); k.quad(...Q, col, m, P.map(([x, y]) => [-x * s + y * c, x * c + y * s])); k.deep(1); k.quad(...Q.map(([x, y, h]) => [x, y, h - edge]).reverse(), low, lm, lm === S.rib ? P.map(([x, y]) => [x * c + y * s, y * c - x * s]).reverse() : undefined); k.deep();
  Q.forEach((p, i) => { const q = Q[(i + 1) % 4]; k.quad([p[0], p[1], p[2] - edge], [q[0], q[1], q[2] - edge], q, p, col, S.metal); });
}
/** Shop fronts from u0 to u1 of a wall: glass, rolled shutters, a door now and then, a board over each */
const BOARDS = ['#8c4a42', '#3f5f7d', '#b7a45c', '#566b55', '#75706a', '#a9a59a'], SHUT = ['#8f9294', '#a39f95', '#6f7f8a'];
export function fronts(k, u0, u1, f, h, seed, step = 3.4) {
  const n = Math.max(1, Math.round((u1 - u0) / step)), w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const a = u0 + i * w + 0.12, b = a + w - 0.24, q = (i * 5 + seed) % 7, z = Math.max(f, k.here((a + b) / 2, -0.3)) + 0.05; k.box(a - 0.12, -0.1, f - 0.6, a, 0, f + h + 0.5, '#aaa79e', S.metal, 'd'); k.box(a, -0.14, f + h, b, 0, f + h + 0.5, BOARDS[(i * 3 + seed) % 6], S.metal, ''); if (f + h - z < 1.2) continue; if (q < 3) k.shutter(a, z, b, f + h, -0.04, SHUT[(i + seed) % 3]); else k.shop(a, z, b, f + h, -0.05, { n: 2, door: q % 2, stall: 0.5, sc: '#8d8a83', col: q > 4 ? '#d8d8d4' : '#33363a' }); }
}
/** Walls of the shops around the hall as [x, y, top of the wall from here on]: those towards the streets and, seen from the hall, those with their fronts under the great roof */
const OUTSIDE = [
  [[88, -1314, 32.7], [101.6, -1314, 33.2], [101.6, -1307, 33.6], [105.4, -1306.8, 33.6], [113.2, -1298.6, 33.6], [109.6, -1294.6, NORTH_LOW], [12.4, -1293, 34.3], [12.2, -1291.2, 34.3], [6.4, -1291.2, 34.3], [6.4, -1338.6, WEST_LOW], [8.2, -1344.4, WEST_LOW], [27.7, -1364.4, WEST_LOW], [33, -1364.4, WEST_LOW], [33, -1360, LOW], [66, -1360, LOW], [66, -1353.9, 0]],
  [[33, -1360, WEST_LOW], [33, -1353.8, 0]]];
const INSIDE = [[66, -1353.9, LOW], [33, -1353.9, WEST_LOW], [24.4, -1353.9, WEST_LOW], [21.6, -1342.1, WEST_LOW], [12.6, -1342.1, WEST_LOW], [12.6, -1337.3, WEST_LOW], [6.5, -1337.3, 34.4], [6.5, -1291.3, 34.4], [12.5, -1291.3, 34], [12.5, -1301.2, 34], [22.5, -1301.2, 34], [22.5, -1293.4, 34.1], [30, -1293.4, NORTH_LOW], [30, -1301.2, NORTH_LOW], [62, -1301.2, NORTH_LOW], [62, -1307, 33.8], [87.4, -1307, 33.2], [87.4, -1314.1, 0]];
export function metrohall(ground) {
  const k = opener(MARKET, 28)(ground), line = (R, make) => R.slice(1).forEach(([x, y], i) => make(k.wall([R[i][0], V(R[i][1])], [x, V(y)]), R[i][2], i));
  for (const R of OUTSIDE) line(R, (L, T, i) => {
    const g = Math.min(k.here(0, -0.2), k.here(L, -0.2)), f = Math.max(k.here(0, -0.2), k.here(L, -0.2)), near = R.length > 2 && i < 6; k.sheet(0, g - 2.6, L, f + 0.25, 0, '#8b877e', S.concrete); k.sheet(0, f + 0.25, L, T, 0, near ? SHEET : '#a9a59b', near ? S.rib : S.plaster);
    if (R.length > 2 && (i === 0 || i === 13)) fronts(k, 0.4, L - 0.4, f, 2.6, i + 2); if (i === 13) for (const x of [6, 17, 28]) k.cooler(x, f + 3.3);
  });
  // the shops that look into the hall, a few metres at a time, as the ground falls; above them daylight comes in under the great roof
  k.deep(1); line(INSIDE, (L, T, i) => { const o = [...k.o], n = Math.max(1, Math.round(L / 7)), w = L / n; for (let j = 0; j < n; j++) { k.at0(o, j * w, 0); const f = Math.max(k.here(0, -0.2), k.here(w, -0.2)), g = Math.min(k.here(0, -0.2), k.here(w, -0.2)); k.sheet(0, g - 0.4, w, T, 0, '#8d8a82', S.plaster); if (w > 2.4) bays(k, w, f, Math.min(2.45, T - f - 0.6), i * 3 + j); } }); k.at(); k.deep();
  for (const [P, z, col, run = 0] of ROOFS) cover(k, P, z, col, run, 0.12, S.slat, UNDER); for (const [P, z, col, run = 0] of LEAN) cover(k, P, z, col, run); for (const [P, z, col] of FLAT) k.flat(P, z, col, S.roof);
  // short gutters between the lower sheets, dark on the white
  for (const [r, a, b, X] of [[3, -1342, -1338.2, [34.2, 44.8, 54.2, 64.6]], [6, -1349.2, -1342.4, [39.6, 59.8]], [7, -1353.5, -1349.8, [34.4, 44.8, 54.4, 64.8]]]) for (const x of X) { const z = (y) => ROOFS[r][1](x, V(y)) + 0.02; k.quad([x - 0.2, V(a), z(a)], [x + 0.2, V(a), z(a)], [x + 0.2, V(b), z(b)], [x - 0.2, V(b), z(b)], '#6b6c68', S.metal); }
  // on the flat roofs: huts, pipes and coolers
  for (const [x, y, w, d, h, z] of [[36.4, -1296, 2.6, 1.6, 1.1, NORTH_LOW], [52.6, -1295.2, 2.4, 1.8, 1.2, NORTH_LOW], [71.8, -1295.4, 2.6, 1.6, 1.1, NORTH_LOW], [27, -1357.6, 3, 2.4, 1.6, WEST_LOW], [58, -1357, 2.2, 1.6, 0.9, LOW]]) k.box(x - w / 2, V(y) - d / 2, z - 0.1, x + w / 2, V(y) + d / 2, z + h, '#a7a79f', S.concrete, 'd'); for (const [x, y, z] of [[39.6, -1297.4, NORTH_LOW], [51.4, -1297.6, NORTH_LOW], [70.6, -1297.6, NORTH_LOW], [91, -1304, 33.6], [97, -1304, 33.6], [44, -1357, LOW]]) k.pole(x, V(y), z - 0.1, z + 0.9, 0.28, 0.24, 8, '#7d7d77', S.metal);
  k.flat([[33.1, V(-1363)], [35.6, V(-1363)], [35.6, V(-1355)], [33.1, V(-1355)]], LOW + 0.06, '#8a5444', S.roof); for (const [x, y] of [[42, -1359.4], [49, -1359.4], [57, -1359.4]]) { k.at(x, V(y), LOW, 0); k.cooler(0, 0); k.at(); }
  inside(k); return { k };
}
/** White canopy over the way between the arm and the lane of stalls: open at both ends, on steel posts */
const WAY = [[100, -1311.4], [105.4, -1317.6], [120.6, -1306], [113.6, -1299]];
export const wayTop = () => 4.9;
/** Room to walk between the boxes along its sides */
export const wayOpen = (x, y) => { const A = WAY[1], B = WAY[2], L = Math.hypot(B[0] - A[0], B[1] - A[1]), v = ((x - A[0]) * (A[1] - B[1]) + (y - V(A[1])) * (B[0] - A[0])) / L; return v > 2.1 && v < 6.3 ? 3.9 : null; };
export function sheetway(ground) {
  const k = opener(MARKET, 28)(ground), P = WAY.map(([x, y]) => [x, V(y)]), z = (x) => 32.75 - 0.045 * (x - 100), n = 5; cover(k, P, z, WHITE, 0.72);
  for (const [a, b] of [[P[0], P[3]], [P[1], P[2]]]) for (let i = 0; i < n; i++) { const t = (i + 0.15) / (n - 0.7), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, g = k.here(x, y); k.box(x - 0.08, y - 0.08, g - 0.3, x + 0.08, y + 0.08, z(x, y) - 0.1, '#8f9290', S.metal, 'ud'); } for (let i = 0; i < n; i++) { const t = (i + 0.15) / (n - 0.7), A = [P[0][0] + (P[3][0] - P[0][0]) * t, P[0][1] + (P[3][1] - P[0][1]) * t], B = [P[1][0] + (P[2][0] - P[1][0]) * t, P[1][1] + (P[2][1] - P[1][1]) * t]; k.beam([...A, z(...A) - 0.3], [...B, z(...B) - 0.3], 0.12, 0.24, '#8f9290', S.metal); }
  for (const [a, b, s] of [[P[1], P[2], 3], [P[3], P[0], 1]]) { const L = k.wall(a, b); for (let x = 1; x < L - 3; x += 3.4) { const g = Math.min(k.here(x, 1), k.here(x + 3, 1)); k.box(x, 0.2, g - 0.4, x + 3.1, 2, g + 2.6, ['#9aa19f', '#7a4b42', '#6a7d8a', '#b2ab9a'][(Math.round(x) + s) % 4], S.rib, 'd'); k.sheet(x + 0.3, g + 0.1, x + 2.8, g + 2.3, 0.17, SHUT[(Math.round(x) + s) % 3], S.slat); } k.at(); }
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
