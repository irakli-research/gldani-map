// The white house of five storeys by the start of Khizanishvili street: its long side to the south, the higher end with the stairs, and the yard under it.
// After photographs from the roof of a tower near by (autumn 2025) and satellite pictures, looked at only. The side to the north, behind the trees, is assumed.
// Along the wall: x from its west corner, y out of the wall below zero; heights above the zero of the map.
import { PAINT, S } from './kit.js';
import { around, opener } from './parts.js';
import { SKY } from './sheet.js';

const WALL = '#dfdfd3', BARS = '#6a6963', PALE = '#d5d8d6', BOARD = '#dfe1e0', RUST = '#6d4a3d', FELT = '#474849', DARK = '#1f2123', BLOCKS = '#8b8a86', SLAB = '#a19f98', TOP = 96.2;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const BAYS = [[8.3, 12.3], [13.6, 18.1], [19.3, 23.8], [25.4, 29.6], [31, 35.4], [36.8, 41.2], [42.5, 46.5]], ROWS = [80, 84.85, 89.6, 94.2], HIGH = 2.65;
/** Big window of steel bars, the pane set back a little */
function bars(k, a, b, z, col = BARS) { k.box(a - 0.06, -0.03, z - HIGH - 0.12, b + 0.06, 0, z - HIGH, '#b9b9ae', S.concrete); k.glaze(a, z - HIGH, b, z, -0.025, 4, 3, col, S.glass); }
const shutter = (k, a, b, z) => { k.sheet(a, z - HIGH, b, z, -0.02, DARK, S.plain); k.sheet(a + 0.1, z - HIGH + 0.3, b - 0.08, z - 0.32, -0.035, BOARD, S.plain); for (let i = 1; i < 4; i++) { const x = a + ((b - a) * i) / 4; k.sheet(x - 0.03, z - HIGH, x + 0.03, z, -0.045, BARS, S.metal); } };

export function longwall(ground) {
  const k = opener(SKY, 74.7)(ground);
  ROWS.forEach((z, r) => BAYS.forEach(([a, b], i) => {
    if (r === 0 && i < 3) return;
    if (r === 3) return i === 3 || i === 5 ? (k.sheet(a, z - HIGH, b, z, -0.02, DARK, S.plain), i === 5 && [0.36, 0.7].forEach((t) => k.box(a + (b - a) * t - 0.08, -0.05, z - HIGH, a + (b - a) * t + 0.08, -0.02, z, '#a9aaa4', S.metal))) : shutter(k, a, b, z);
    bars(k, a, b, z, r === 0 && i < 6 ? PALE : BARS);
  }));
  for (const [a, b] of [[90.45, 94.4], [85.75, 89.9], [81, 85.15], [77.25, 80.45]]) { k.glaze(50.26, a, 51.46, b, -0.02, 2, 4, BARS, S.glass); if (a > 90) k.sheet(50.26, 91.8, 51.46, b, -0.035, BOARD, S.plain); }
  for (const z of [92.4, 87.4, 82.5, 77.5]) { k.window(2.7, z - 1.15, 3.9, z, -0.005, { n: 1, col: '#a5a59b' }); }
  for (const [a, b] of [[8.7, 9.7], [11.6, 12.35], [20.8, 21.7], [22.5, 23.4]]) k.window(a, 76, b, 77.2, -0.005, { n: 1, col: '#b5b4aa' });
  // coolers on a shelf by the west corner and two under the last windows, render that fell off along the foot
  k.box(5.4, -0.7, 75.3, 12, 0, 75.4, '#6b5148', S.metal); for (let i = 0; i < 5; i++) k.cooler(5.6 + i * 1.3, 75.42); k.cooler(37, 75.9); k.cooler(38.7, 75.9);
  for (const [a, b, z0, z1] of [[25.6, 29.4, 75.6, 76.4], [30.2, 33.8, 74.9, 76.2], [34.6, 36.6, 75.5, 76.5], [44, 46.8, 75.2, 76.2], [13, 15.4, 74.8, 75.6]]) k.plate([[a, z0 + 0.2], [a + (b - a) * 0.4, z0], [b, z0 + 0.35], [b - 0.3, z1 - 0.2], [a + (b - a) * 0.6, z1], [a + 0.3, z1 - 0.3]], -0.006, 0.004, '#a69d8b', S.concrete);
  // drain pipe between the bays and the tall windows, a rusty edge of the roof
  k.box(48.2, -0.16, 74.4, 48.34, -0.02, TOP - 0.3, '#c3c4b8', S.metal, 'd'); k.box(7.3, -0.07, TOP - 0.16, 53.9, 0.1, TOP + 0.05, RUST, S.metal);
  // the higher end over the stairs, all the depth of the house; an old hut beside it
  const H = 98.1; k.at(); around(k, [[0, 0], [7.2, 0], [7.2, 17.1], [0, 17.1], [0, 0]], (L, i) => { k.sheet(0, TOP - 0.8, L, H, 0, WALL, S.plaster); if (i === 1) { for (const x of [3, 11.4]) k.window(x, 96.6, x + 1.1, 97.6, 0, { n: 1, col: '#8f8f88' }); for (const x of [5.4, 6.8]) k.cooler(x, 96.7); k.box(13.4, -0.04, TOP - 0.6, 14.5, 0, 97.7, '#8fa9b4', S.metal); } });
  k.at(); k.flat([[-0.15, -0.15], [7.35, -0.15], [7.35, 17.25], [-0.15, 17.25]], H + 0.02, FELT, S.roof); around(k, [[-0.15, -0.15], [7.35, -0.15], [7.35, 17.25], [-0.15, 17.25], [-0.15, -0.15]], (L) => k.box(0, 0, H - 0.18, L, 0.12, H + 0.02, '#55524e', S.metal)); k.at();
  k.box(8.6, 2.4, TOP - 0.8, 13.2, 6, 97.3, '#a59d8c', S.plaster, 'd'); k.box(8.3, 2.1, 97.3, 13.5, 6.3, 97.45, FELT, S.roof, 'd');
  return { k };
}

/** The yard: a house of concrete frame and grey blocks that is being built, a white cabin with a red roof, a shed, a fence of sheet */
export function whiteyard(ground) {
  // the house of bare blocks: outline after a satellite picture of October 2025, storeys, columns and openings after the photograph; a terrace lies on the ground storey in the north-east
  const k = opener(SKY, 73)(ground), Z = 72.8, ONE = 77.05, TWO = 80.45, G = (x, y) => k.ground(x, y), at = (P) => P.map(([x, y]) => [x + 168.6, y + 205.2]), uv = k.page.room('bare blocks', 160, 100, (c, W, H) => { const r = seeded(23), C = ['#8f908d', '#868784', '#979893', '#7e7f7c', '#8b8c88']; c.fillStyle = '#6c6c68'; c.fillRect(-2, -2, W + 4, H + 4); for (let j = 0; j < 14; j++) for (let i = -1; i < 9; i++) { c.fillStyle = C[Math.floor(r() * 5)]; c.fillRect(((i + (j % 2) / 2) * W) / 9 + 0.6, (j * H) / 14 + 0.6, W / 9 - 1.2, H / 14 - 1.2); } });
  const storey = (P, z0, z1, holes) => around(k, [...P, P[0]], (L, i) => {
    const n = Math.max(1, Math.round(L / 3.6)), [a, , c] = uv; for (let j = 0; j < n; j++) { const x0 = (L * j) / n, x1 = (L * (j + 1)) / n, u = a[0] + (c[0] - a[0]) * Math.min(1, (x1 - x0) / 3.8), v = a[1] + (c[1] - a[1]) * Math.min(1, (z1 - z0) / 3.8); k.quad([x0, -0.04, z0], [x1, -0.04, z0], [x1, -0.04, z1 - 0.35], [x0, -0.04, z1 - 0.35], PAINT, S.picture, [[a[0], a[1]], [u, a[1]], [u, v], [a[0], v]]); }
    k.box(0, -0.1, z1 - 0.35, L, 0.1, z1, SLAB, S.concrete); for (let j = 0; j <= n; j += 1) { if (j && j < n && (j % 2 || L < 6)) continue; const x = Math.min(Math.max((L * j) / n - 0.17, 0), L - 0.35); k.box(x, -0.09, z0, x + 0.35, 0, z1 - 0.35, SLAB, S.concrete); }
    for (const [b, d, u, v] of holes[i] || []) { k.sheet(b, z0 + u, d, z0 + v, -0.052, DARK, S.plain); k.box(b - 0.15, -0.1, z0 + v, d + 0.15, -0.04, z0 + v + 0.2, '#c2c0b8', S.concrete); }
  });
  const UP = at([[-164.5, -210.5], [-158.7, -210.5], [-158.7, -209.2], [-154.8, -209], [-155, -200.5], [-157, -200.5], [-157, -194.8], [-165.2, -195.5]]), LOW = at([[-164.5, -210.5], [-158.7, -210.5], [-158.7, -209.2], [-154.8, -209], [-154.9, -194.6], [-157, -194.8], [-165.2, -195.5]]);
  storey(LOW, Z, ONE, { 0: [[2, 3.6, 2, 3.4]], 3: [[10.5, 11.9, 2, 3.4]], 5: [[2, 3, 1.1, 3.2]], 6: [[4, 5.6, 2, 3.4], [9.6, 11.2, 2, 3.4]] }); storey(UP, ONE, TWO, { 0: [[2, 3.6, 0.9, 2.3]], 3: [[6, 7.4, 0.9, 2.3]], 5: [[2.4, 3.4, 0, 2.2]], 6: [[2, 3.6, 0.9, 2.3]], 7: [[4, 5.6, 0.9, 2.3], [9.6, 11.2, 0.9, 2.3]] });
  { const T = at([[-157.1, -200.6], [-154.85, -200.6], [-154.85, -194.55], [-157.1, -194.75]]); k.flat(T, ONE + 0.01, SLAB, S.concrete); for (const [x, y] of [T[1], T[2], [T[2][0], (T[1][1] + T[2][1]) / 2]]) k.pole(x - 0.12, y, ONE, ONE + 1, 0.025, 0.025, 4, '#7d4a3a', S.metal); k.tube([[T[1][0] - 0.12, T[1][1], ONE + 0.98], [T[2][0] - 0.12, T[2][1], ONE + 0.98]], 0.02, 3, '#8a5a40', S.metal); k.box(T[0][0] + 0.7, T[0][1] + 2.4, ONE, T[0][0] + 1.6, T[0][1] + 4, ONE + 0.7, '#7f8488', S.metal, 'd'); k.tube([[T[0][0] + 0.5, T[0][1] + 0.8, ONE], [T[0][0] + 0.12, T[0][1] + 1, ONE + 2.7]], 0.05, 4, '#8a5238', S.wood); }
  k.flat(UP, TWO + 0.01, '#b9b6ad', S.concrete); around(k, [...UP, UP[0]], (L) => k.box(-0.02, -0.06, TWO, L + 0.02, 0.18, TWO + 0.62, '#97968f', S.concrete, 'd')); k.at();
  // cabin, shed, planks, fence
  { const x = 23.4, z = G(24, 4.5); k.box(x, 2, z, x + 2.4, 8.6, z + 2.5, '#d3d5d4', S.rib, 'd'); k.box(x - 0.08, 1.92, z + 2.5, x + 2.48, 8.68, z + 2.62, '#8a3f45', S.slat); k.sheet(x + 0.5, z + 1.2, x + 1, z + 1.8, 1.985, '#50585c', S.glass); }
  { const z = G(22, 12); for (const [a, b, c, d, h, col] of [[22.7, 8.6, 25.8, 15.4, 2.5, '#c2c7c8'], [18.8, 15.5, 25.2, 18.1, 2.6, '#e2e4e2']]) { k.box(a + 0.1, b + 0.1, z - 0.4, c - 0.1, d - 0.1, z + h - 0.05, '#a9aba6', S.rib, 'd'); k.box(a, b, z + h - 0.05, c, d, z + h + 0.05, col, S.slat); } }
  { const z = G(11.6, 13); for (let i = 0; i < 6; i++) k.box(16.8 + (i % 2) * 0.3, 11.8 + i * 0.46, z - 0.1, 20.4 + (i % 3) * 0.3, 12.12 + i * 0.46, z + 0.45 + (i % 2) * 0.2, i % 3 ? '#8a6a48' : '#6e5038', S.wood, 'd'); }
  for (const [a, b] of [[[23.2, 1.6], [23.2, -6.6]], [[23.2, -6.4], [2, -6.2]], [[2, -6.2], [-3.4, -1]]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let i = 0; i < n; i++) { const p = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * i) / n), q = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * (i + 1)) / n), z = Math.min(G(...p), G(...q)); const L = k.wall(p, q); k.box(0, -0.03, z - 0.3, L, 0.03, z + 1.95, '#a3a8aa', S.rib, 'd'); k.at(); } }
  return { k };
}
