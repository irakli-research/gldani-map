// The red pavilion before the sixth entrance of block 23 in the eighth microdistrict and the path through it, built for an exhibition of architecture in 2018.
// After photographs by Benjamin Wells of "8-23-VI" by Medium (divisare.com, 2018), looked at only: a ring of corrugated iron on panels that turn, benches of pinkish concrete blocks, a path from the lawn to the
// passage in the house, a raised walk with a wall and steps west of it. The place follows from the recess of the house and the drawn section; satellite pictures show it standing in 2025.
// Axes as on the board from the middle of the pavilion; heights as on the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { HILLS } from './sheet.js';

export const AT = [63.6, 680];
const RED = '#9c1f26', DEEP = '#7c171d', BLOCK = '#a78a84', TOP = '#b79d95', PAVE = '#a08a84', KERB = '#a9a69d', WALL = '#a39d90', X = 3.05, Y = 2, B = 1.2;
/** Blocks (trees and shrubs by rule would stand in the way): [x0, y0, x1, y1] on the board */
export const BARE = [[59.4, 676, 68, 694.6], [56.6, 684.6, 60.5, 694.6]];
/** Trees of the photographs: pines on the raised walk, shrubs and a cypress east of the passage */
export const TREES = [[56.4, 689.5, 'N', 11, 0.5], [53.6, 691, 'N', 10, 0.5], [51, 688.6, 'N', 9.5, 0.5], [72.6, 687.6, 'C', 7, 0.3], [70, 689.6, 'E', 4.5, 0.9]];

export function redpavilion(ground) {
  const k = opener(HILLS, 95)(ground), g = k.ground(0, 0) + 0.04, iron = (a, b, z0, z1, col) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, S.slat, [[z0, 0], [z0, L], [z1, L], [z1, 0]]); }, both = (a, b, z0, z1, col) => { iron(a, b, z0, z1, col); iron(b, a, z0, z1, col); };
  // what lies on the ground follows its slope
  const lay = (x0, y0, x1, y1, col, up, m = S.plaster) => { const n = Math.max(1, Math.round(Math.max(x1 - x0, y1 - y0) / 4)), long = y1 - y0 > x1 - x0; for (let i = 0; i < n; i++) { const [a, b, c, d] = long ? [x0, y0 + ((y1 - y0) * i) / n, x1, y0 + ((y1 - y0) * (i + 1)) / n] : [x0 + ((x1 - x0) * i) / n, y0, x0 + ((x1 - x0) * (i + 1)) / n, y1], p = (x, y) => [x, y, k.ground(x, y) + up]; k.quad(p(a, b), p(c, b), p(c, d), p(a, d), col, m); } };
  const kerb = (x, y0, y1) => { for (let y = y0; y < y1 - 0.1; y += 2) { const z = Math.max(k.ground(x, y), k.ground(x, y + 2)); k.box(x - 0.07, y, z - 0.3, x + 0.07, Math.min(y + 2, y1), z + 0.13, KERB, S.concrete, 'd'); } };
  kerb(-1.6, -12, -Y - 0.5); kerb(1.6, -12, -Y - 0.5); lay(-3.15, Y + 0.1, 3.2, 14.6, '#aba08c', 0.05);
  k.box(-X - 0.1, -Y - 0.35, g - 0.5, X + 0.1, Y + 0.2, g + 0.06, PAVE, S.concrete, 'd');
  // benches: higher in the south-west, an opening in the middle of both long sides
  const bench = (a, b, c, d, h) => { k.box(a, b, g, c, d, g + h - 0.05, BLOCK, S.square, 'd'); k.box(a - 0.02, b - 0.02, g + h - 0.05, c + 0.02, d + 0.02, g + h, TOP, S.concrete); };
  bench(-X, -Y, -X + B, Y, 0.72); bench(-X + B, -Y, -0.5, -Y + B, 0.72); bench(1.5, -Y, X, -Y + B, 0.5); bench(X - B, -Y + B, X, Y, 0.5); bench(0.6, Y - 0.9, X - B, Y, 0.5);
  // the ring of the roof: a high edge outside and inside, its top falls a little to the inside
  const z0 = g + 2.15, z1 = g + 3, O = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]], I = [[-X + B, -Y + B], [X - B, -Y + B], [X - B, Y - B], [-X + B, Y - B]];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, L = Math.hypot(O[j][0] - O[i][0], O[j][1] - O[i][1]); iron(O[i], O[j], z0, z1, RED); iron(I[j], I[i], z0, z1 - 0.12, DEEP); k.quad([...O[i], z1], [...O[j], z1], [...I[j], z1 - 0.12], [...I[i], z1 - 0.12], '#8e2a31', S.slat, [[0, 0], [0, L], [B, L - B], [B, B]].map(([a, b]) => [b, a])); k.quad([...O[j], z0], [...O[i], z0], [...I[i], z0], [...I[j], z0], DEEP, S.metal); }
  // the panels turn about an iron rod in their middle: [x, y, turn, width, stands on a bench of this height]
  for (const [x, y, a, w, h] of [[-2.45, -1.55, 0, 0.92, 0.72], [-1.45, -1.55, 0.05, 0.92, 0.72], [0, -1.5, 1.5, 0.92, 0], [0.95, -1.5, 1.62, 0.92, 0], [2.05, -1.55, 0.04, 0.92, 0.5], [2.6, -0.7, 1.5, 0.92, 0.5], [2.6, 0.35, 0.9, 0.92, 0.5], [2.55, 1.45, 0.1, 0.92, 0.5], [1.4, 1.5, 0.3, 0.92, 0.5], [0.3, 1.5, 1.45, 0.92, 0], [-0.7, 1.5, 1.75, 0.92, 0], [-2.55, -0.55, 1.57, 0.92, 0.72], [-2.5, 0.5, 1.2, 0.92, 0.72], [-2.5, 1.45, 0.5, 0.92, 0.72]]) {
    const u = [(Math.cos(a) * w) / 2, (Math.sin(a) * w) / 2], n = [-Math.sin(a) * 0.05, Math.cos(a) * 0.05], b = g + h + 0.05, c = z0 - 0.02, P = (s, t) => [x + u[0] * s + n[0] * t, y + u[1] * s + n[1] * t];
    iron(P(-1, -1), P(1, -1), b, c, RED); iron(P(1, 1), P(-1, 1), b, c, RED); k.quad([...P(1, -1), b], [...P(1, 1), b], [...P(1, 1), c], [...P(1, -1), c], RED, S.metal); k.quad([...P(-1, 1), b], [...P(-1, -1), b], [...P(-1, -1), c], [...P(-1, 1), c], RED, S.metal);
  }
  // the raised walk west of the passage: slabs behind a wall, steps down to the path
  const h = k.ground(-3.2, 10) + 1.05, y0 = 7, y1 = 14.4; k.box(-3.5, y0, g - 0.6, -3.2, y1, h + 0.16, WALL, S.concrete, 'd'); k.box(-6.6, y0, g - 0.6, -3.5, y1, h, '#a8a294', S.concrete, 'd');
  for (let i = 0; i < 6; i++) k.box(-6.4, y0 - 0.32 * (i + 1), g - 0.6, -3.5, y0 - 0.32 * i, h - 0.17 * (i + 1), '#b0aa9c', S.concrete, 'd'); k.box(-3.5, y0 - 1.9, g - 0.6, -3.25, y0, h - 0.5, WALL, S.concrete, 'd');
  return { k };
}
