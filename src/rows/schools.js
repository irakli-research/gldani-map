// Public school no. 6 on Tianeti highway: the dark frame round its front, downpipes, the board with its name, and the wire behind the fence of concrete panels before the sports ground.
// After one photograph on the page of the school in the state's register (looked at only); it shows the side towards the highway, the other sides are assumed.
import { S } from './kit.js';
import { opener } from './parts.js';
import { PARK } from './sheet.js';

const HERE = [-925, 440], DARK = '#4b3a42', PIPE = '#b9bcbc';
/** The front towards the highway, from its north corner to its south corner */
export const FRONT = [[-912, 458.1], [-904.6, 419.6]];
const at = ([x, y]) => [x - HERE[0], y - HERE[1]];
export function school6(ground) {
  const k = opener(PARK, 96)(ground), o = [...k.o];
  // green wire on posts behind the fence of concrete panels (kerchinorth.js), twice as high: thin enough to look through
  { const a = [-931.4, 460.2], b = [-921, 405.4], n = 15, P = Array.from({ length: n + 1 }, (_, i) => at([a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n])), z = P.map((p) => k.ground(...p));
    P.forEach((p, i) => k.box(p[0] - 0.045, p[1] - 0.045, z[i] - 0.1, p[0] + 0.045, p[1] + 0.045, z[i] + 4.6, '#4f8a45', S.metal, 'd')); for (const [h, r] of [[4.55, 0.035], [2.75, 0.03], ...[2.2, 2.5, 3.05, 3.35, 3.65, 3.95, 4.25].map((h) => [h, 0.008])]) k.tube(P.map((p, i) => [...p, z[i] + h]), r, r > 0.01 ? 4 : 3, '#4f8a45', S.metal); }
  // the front: dark strips at both ends, three downpipes with their funnels, small openings under the roof, the board beside the first window
  k.o = o; const L = k.wall(at(FRONT[0]), at(FRONT[1])), z = 97.5, T = 111.9, e = -0.03; k.box(L - 1.05, e, z, L + 0.02, 0.02, T, DARK, S.plaster, 'ud');
  for (const x of [8.4, 17.6, 28.1]) { k.tube([[x, -0.12, z - 0.4], [x, -0.12, T - 1.15], [x, -0.05, T - 0.9]], 0.06, 6, PIPE, S.metal); k.box(x - 0.17, -0.3, T - 1.05, x + 0.17, 0, T - 0.78, PIPE, S.metal); }
  for (let i = 0; i < 11; i++) k.sheet(7.4 + i * 3.02, T - 1.55, 7.62 + i * 3.02, T - 1.33, -0.012, '#191619', S.plain);
  k.board(2.6, z + 4.3, 4.6, z + 5.35, 0, { g: '#e9e9e8', d: 0.05, t: [['თბილისის', 0.08, 0.08, 0.84, 0.2, '#6d7077'], ['№6', 0.3, 0.31, 0.4, 0.27, '#b8383c'], ['საჯარო სკოლა', 0.08, 0.63, 0.84, 0.26, '#2f3f63']] });
  return { k };
}
