// The white house of five storeys by the start of Khizanishvili street: its long side to the south, the higher end with the stairs, and the yard under it.
// After photographs from the roof of a tower near by (autumn 2025) and satellite pictures, looked at only. The side to the north, behind the trees, is assumed.
// Along the wall: x from its west corner, y out of the wall below zero; heights above the zero of the map.
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { SKY } from './sheet.js';

const WALL = '#dfdfd3', BARS = '#6a6963', PALE = '#d5d8d6', BOARD = '#dfe1e0', RUST = '#6d4a3d', FELT = '#474849', DARK = '#1f2123', BLOCKS = '#8b8a86', SLAB = '#a19f98', TOP = 96.2;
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
  const k = opener(SKY, 73)(ground), Z = 72.6, ONE = 76.2, TWO = 79.5, G = (x, y) => k.ground(x, y);
  const storey = (P, z0, z1, holes) => around(k, [...P, P[0]], (L, i) => {
    k.sheet(0, z0, L, z1 - 0.35, 0, BLOCKS, S.block ?? S.brick); k.box(0, -0.05, z1 - 0.35, L, 0.2, z1, SLAB, S.concrete); const n = Math.max(1, Math.round(L / 4.2)); for (let j = 0; j <= n; j++) { const x = Math.min((L * j) / n, L - 0.35); k.box(x, -0.04, z0, x + 0.35, 0, z1 - 0.35, SLAB, S.concrete); }
    for (const [a, b, u, v] of holes[i] || []) k.sheet(a, z0 + u, b, z0 + v, -0.012, DARK, S.plain);
  });
  storey([[0, 0], [10.6, 0], [10.6, 12.6], [0, 12.6]], Z, ONE, { 0: [[1.6, 3, 1.1, 2.5], [6.4, 9, 0.2, 2.5]], 1: [[2, 3.6, 1.1, 2.5], [8.2, 9.8, 1.1, 2.5]] }); k.flat([[-0.05, -0.05], [10.65, -0.05], [10.65, 12.65], [-0.05, 12.65]], ONE, SLAB, S.concrete);
  storey([[0, 0], [8.4, 0], [8.4, 14.6], [0, 14.6]], ONE, TWO, { 0: [[3.4, 5, 0.9, 2.3]], 1: [[1.6, 3, 0.9, 2.3], [5.2, 6.8, 0.9, 2.3], [11, 13.2, 0, 2.3]] }); k.flat([[-0.1, -0.1], [8.5, -0.1], [8.5, 14.7], [-0.1, 14.7]], TWO, '#b5b2aa', S.concrete);
  for (const [a, b, c, d] of [[-0.1, -0.1, 8.5, 0.1], [8.3, -0.1, 8.5, 14.7], [-0.1, 14.5, 8.5, 14.7], [-0.1, -0.1, 0.1, 14.7]]) k.box(a, b, TWO, c, d, TWO + 0.3, SLAB, S.concrete, 'd');
  // cabin, shed, planks, fence
  { const x = 23.4, z = G(24, 4.5); k.box(x, 2, z, x + 2.4, 8.6, z + 2.5, '#d3d5d4', S.rib, 'd'); k.box(x - 0.08, 1.92, z + 2.5, x + 2.48, 8.68, z + 2.62, '#8a3f45', S.slat); k.sheet(x + 0.5, z + 1.2, x + 1, z + 1.8, 1.985, '#50585c', S.glass); }
  { const z = G(22, 12); for (const [a, b, c, d, h, col] of [[21.8, 8.8, 25.6, 17.6, 2.5, '#c2c7c8'], [16.8, 15.6, 21.8, 18.8, 2.3, '#a9adac']]) { k.box(a + 0.1, b + 0.1, z - 0.4, c - 0.1, d - 0.1, z + h - 0.05, '#a9aba6', S.rib, 'd'); k.box(a, b, z + h - 0.05, c, d, z + h + 0.05, col, S.slat); } }
  { const z = G(11.6, 13); for (let i = 0; i < 6; i++) k.box(10.6 + (i % 2) * 0.3, 12.8 + i * 0.42, z - 0.1, 15 + (i % 3) * 0.4, 13.1 + i * 0.42, z + 0.45 + (i % 2) * 0.2, i % 3 ? '#8a6a48' : '#6e5038', S.wood, 'd'); }
  for (const [a, b] of [[[23.2, 1.6], [23.2, -6.6]], [[23.2, -6.6], [-4, -6.2]]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4); for (let i = 0; i < n; i++) { const p = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * i) / n), q = [0, 1].map((e) => a[e] + ((b[e] - a[e]) * (i + 1)) / n), z = Math.min(G(...p), G(...q)); const L = k.wall(p, q); k.box(0, -0.03, z - 0.3, L, 0.03, z + 1.95, '#a3a8aa', S.rib, 'd'); k.at(); } }
  return { k };
}
