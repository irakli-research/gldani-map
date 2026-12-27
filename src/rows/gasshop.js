// North of the padel courts on Vekua street: the shop of the gas station under its flat dark roof, the canopy over the pumps, and the banners on the ends of the courts (src/sport/padel.js).
// After an aerial photograph at dusk on the page of the padel club (looked at only). It shows the north and the east side of the shop and the edge of the canopy; the rest is assumed:
// how far the shop goes on to the west, its back, what stands under the canopy. The station's name is left out and no advertiser of the real banners is named. Heights are those of the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { JABIDZE } from './sheet.js';
import { low } from './upper.js';

const GREY = '#85868a', PALE = '#b4b5b8', DARK = '#26282c', ROOF = '#3b3d43', RED = '#c22a2e';
/** Origin at the north-east corner, front to the north: 14.2 m of shop windows, then a wing that stands 3.4 m further out */
const L = 37.4, STEP = 14.2, OUT = -3.4, D = 6.6;
export function gasshop(ground) {
  const k = opener(JABIDZE, 84)(ground), g = 83.3, f = 84.12, T = 87.9, o = [...k.o], wall = (a, b) => { k.o = [...o]; return k.wall(a, b); }, body = (w) => { k.sheet(0, g, w, T, 0, GREY, S.clad); k.box(-0.06, -0.07, T - 0.55, w + 0.06, 0.18, T, PALE, S.metal); };
  k.flat([[0, 0], [STEP, 0], [STEP, D], [0, D]], T - 0.3, ROOF, S.roof); k.flat([[STEP, OUT], [L, OUT], [L, D], [STEP, D]], T - 0.3, ROOF, S.roof);
  for (const [x, y] of [[4.7, 2.4], [18.2, 1.3], [29.8, 0.4]]) { k.box(x - 0.5, y - 0.4, T - 0.3, x + 0.5, y + 0.4, T + 0.55, '#8f9194', S.metal, 'd'); k.box(x - 0.36, y - 0.42, T - 0.18, x + 0.36, y - 0.4, T + 0.44, '#4a4d51', S.slat); }
  // the front: red letters under the roof, a dark frame with four tall panes and the door
  let w = wall([0, 0], [STEP, 0]); body(w); k.board(3.1, T - 0.5, 5.7, T - 0.08, -0.08, { g: PALE, d: 0.02, name: 'shopred', t: [['მაღაზია', 0.03, 0.08, 0.94, 0.84, RED]] }); k.sheet(5.3, g, 13.5, T - 0.95, -0.03, DARK, S.metal); k.window(7, f + 0.25, 12.9, T - 1.35, -0.04, { n: 4, col: '#1d1f22', m: S.shop }); k.shop(5.5, f, 6.75, T - 1.35, -0.04, { n: 1, door: 0 });
  k.box(1, -0.75, f - 0.1, 2.9, -0.06, f + 1.15, RED, S.metal, 'd'); k.sheet(1.1, f + 0.2, 2.8, f + 1.05, -0.76, '#d8dcdf', S.gloss); k.box(3.4, -0.6, f - 0.1, 4.5, -0.06, f + 1.5, '#d9dbdc', S.metal, 'd'); k.steps(5.2, 7, f, 0, 1, '#9a9890');
  w = wall([STEP, 0], [STEP, OUT]); body(w); for (const [x, col] of [[0.55, '#b8c3cc'], [1.95, '#cfc6c2']]) { k.board(x, f + 0.75, x + 0.85, f + 2.05, -0.03, { g: col, d: 0.03, name: 'poster' + col, draw: (p) => p.rect(0.12, 0.1, 0.76, 0.5, col === '#b8c3cc' ? '#5b7f9f' : '#a8443f').rect(0.12, 0.68, 0.6, 0.07, '#4b4f54').rect(0.12, 0.8, 0.42, 0.06, '#7b7f84') }); }
  w = wall([STEP, OUT], [L, OUT]); body(w); k.sheet(1, g, 2.9, T - 1.1, -0.03, DARK, S.metal); k.shutter(1.15, f, 2.75, T - 1.25, -0.04, '#4d5054');
  for (const [a, b] of [[3.9, 6.3], [7.3, 9.4], [10.3, 12.6], [13.8, 15.8], [17, 19], [20.2, 22.2]]) { k.box(a, -0.09, f + 1.4, b, 0, T - 1.05, DARK, S.metal); k.window(a + 0.22, f + 1.6, b - 0.22, T - 1.27, -0.1, { n: 2, col: DARK, m: S.shop }); }
  // the other sides: a small door with a lamp to the east, bare walls to the south and the west
  w = wall([L, OUT], [L, D]); body(w); w = wall([L, D], [0, D]); body(w); w = wall([0, D], [0, 0]); body(w); k.sheet(3, g, 4.05, f + 2.05, -0.03, '#6d6f73', S.metal); k.box(3.05, -0.05, f + 1, 3.12, -0.03, f + 1.16, '#c9cbcd', S.metal); k.box(2.45, -0.16, f + 2.05, 2.6, 0, f + 2.4, '#e2b45a', S.lamp);
  k.o = o; return { k };
}
export const shopTop = () => 3.95;

/** The canopy: a flat dark roof with a red band on four round posts, two islands with pumps */
export function gascanopy(ground) {
  const k = opener(JABIDZE, 84.3)(ground), W = 13.4, B = 9.6, z = 88.9, T = 89.85; k.flat([[0, 0], [W, 0], [W, B], [0, B]], T - 0.12, '#2f3136', S.roof); k.flat([[0, B], [W, B], [W, 0], [0, 0]], z, '#d7d8d6', S.metal);
  { const o = [...k.o]; for (const [a, b] of [[[0, 0], [W, 0]], [[W, 0], [W, B]], [[W, B], [0, B]], [[0, B], [0, 0]]]) { k.o = [...o]; const w = k.wall(a, b); k.sheet(0, z, w, z + 0.24, 0, '#d9dad8', S.metal); k.sheet(0, z + 0.24, w, T, 0, RED, S.metal); } k.o = o; }
  for (const x of [2.6, W - 2.6]) for (const y of [2.9, B - 2.9]) { const g = k.ground(x, y); k.pole(x, y, g - 0.2, z, 0.16, 0.16, 12, '#c9cbcb', S.metal); } for (const x of [2.6, W - 2.6]) for (const y of [2, B / 2, B - 2]) k.box(x - 0.3, y - 0.3, z - 0.04, x + 0.3, y + 0.3, z, '#f2efe6', S.lamp, 'u');
  for (const x of [2.6, W - 2.6]) { const g = k.ground(x, B / 2); k.box(x - 0.55, 1.6, g - 0.3, x + 0.55, B - 1.6, g + 0.16, '#a9a69d', S.concrete, 'd'); for (const y of [B / 2 - 0.75, B / 2 + 0.75]) { k.box(x - 0.26, y - 0.42, g + 0.16, x + 0.26, y + 0.42, g + 1.95, '#dfe1e0', S.metal, 'd'); k.box(x - 0.27, y - 0.43, g + 1.5, x + 0.27, y + 0.43, g + 1.95, RED, S.metal); for (const s of [-1, 1]) k.box(x + s * 0.265 - 0.01, y - 0.3, g + 0.95, x + s * 0.265 + 0.01, y + 0.3, g + 1.4, '#22262a', S.gloss); } }
  return { k };
}
export const canopyTop = () => 5.6;

/** Banners between the panes and the wire at both ends of each court, read from inside and outside. Axes of the slab, origin in its middle */
export function banners(ground) {
  const k = opener(JABIDZE, 0)(ground), o = [...k.o], z = 85.55 + 3.04, w = 10.1, word = [['პადელი', 0.03, 0.2, 0.2, 0.6, '#e9ecef'], ['PADEL', 0.29, 0.24, 0.16, 0.52, '#e9ecef'], ['პადელი', 0.52, 0.2, 0.2, 0.6, '#e9ecef'], ['PADEL', 0.79, 0.24, 0.16, 0.52, '#e9ecef']];
  for (const u of [14, 1.4, -12.7]) for (const s of [-1, 1]) for (const t of [-1, 1]) { k.o = [...o]; const y = 0.35 + s * 10.1 + t * 0.055; k.wall([u + (w / 2) * t, y], [u - (w / 2) * t, y]); k.board(0, z, w, z + 0.82, 0, { g: s < 0 ? '#25478f' : '#33262c', d: 0.012, px: 40, name: 'padel', t: word }); }
  // the yellow machine on the ground between the slab and the shop
  k.o = o; { const x = 4.4, y = 14.2, g = low(k, x, x + 2.2, y), [Y, B] = ['#c79a2c', '#2b2d30']; k.box(x, y, g - 0.2, x + 2.3, y + 1.1, g + 0.22, B, S.metal, 'd'); k.box(x + 0.05, y + 0.04, g + 0.22, x + 2.25, y + 1.06, g + 1.5, Y, S.metal, 'd'); k.box(x + 0.3, y + 0.02, g + 0.5, x + 1.1, y + 0.04, g + 1.25, B, S.slat); k.box(x + 1.4, y + 1.06, g + 0.5, x + 2.1, y + 1.08, g + 1.25, B, S.slat); k.pole(x + 1.9, y + 0.8, g + 1.5, g + 1.85, 0.05, 0.05, 7, B, S.metal); }
  return { k };
}
