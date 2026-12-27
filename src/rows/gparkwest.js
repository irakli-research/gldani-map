// The western half of Gldani park: three round seats with planters, two round pavilions, the green mesh by the basketball court and the stands for those who watch,
// the outdoor gym on green rubber, benches, tables of wood like stars. After aerial photographs (looked at only); the machines of the gym are assumed.
import { bench, bin, pair, pavilion, plot, roundseat, stakes, star } from './gparkbits.js';
import { PAVILIONS, PLANTERS, YOUNG } from './gparkplace.js';
import { S } from './kit.js';
import { opener, rails } from './parts.js';
import { PARK } from './sheet.js';
import { two } from './upper.js';

const HALF = Math.PI / 2, at0 = plot(-190, 125), IRON = '#33373a';
/** Machine of the outdoor gym: post with arms, a seat or steps; n: which one */
function machine(k, u, v, z, a, n) {
  const o = [...k.o]; k.at0(o, u, v, a); if (n === 0) { rails(k, [[-1.3, 0, z], [1.3, 0, z]], 2.2, { n: 0, col: IRON, step: 1.3, r: 0.04 }); rails(k, [[-1.3, 1, z], [1.3, 1, z]], 2.2, { n: 0, col: IRON, step: 1.3, r: 0.04 }); for (let i = 0; i < 6; i++) k.tube([[-1.1 + i * 0.44, 0, z + 2.2], [-1.1 + i * 0.44, 1, z + 2.2]], 0.025, 4, IRON, S.metal); }
  else { k.pole(0, 0, z - 0.05, z + 1.75, 0.055, 0.055, 5, IRON, S.metal); for (const s of [-1, 1]) { k.tube([[0, 0, z + 1.5], [s * 0.42, 0.1, z + 1.3], [s * 0.5, 0.3, z + 0.75]], 0.028, 4, '#6d7478', S.metal); k.box(s * 0.62 - 0.2, 0.1, z + 0.42, s * 0.62 + 0.2, 0.5, z + 0.48, n === 1 ? '#a34a3c' : '#4a7a5c', S.metal, 'd'); } } k.o = o;
}
/** The eastern of the two pavilions, which the map data has as a building */
export const drumTop = () => 3.7;
export function drumroof(ground) { const k = opener(PARK, 83.4)(ground); pavilion(k, 4.4, 4.4, k.ground(4.4, 4.4), 1.55, 'east'); return { k }; }
export function parkwest(ground) {
  const { k, P, g } = at0(ground), put = (x, y, f, ...a) => f(k, ...P(x, y), g(x, y), ...a);
  for (const [i, [x, y, R, r]] of PLANTERS.entries()) put(x, y, roundseat, r, R, [0.5, 0.9, HALF][i]); put(PAVILIONS[0][0], PAVILIONS[0][1], pavilion, -0.75, 'west');
  // mesh of green wire west of the court and along a part of its north side, on posts; it is thin enough to look through
  { const Q = [[-227.7, 112.2], [-227.8, 130], [-214, 130.2]]; Q.slice(1).forEach((b, i) => { const a = Q[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.5), H = 4; for (let j = i ? 1 : 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; k.pole(...P(x, y), g(x, y) - 0.2, g(x, y) + H, 0.045, 0.045, 5, '#2f5a45', S.metal); } for (let h = 0.15; h <= H; h += 0.55) k.tube([[...P(...a), g(...a) + h], [...P(...b), g(...b) + h]], 0.012, 3, '#3a6a52', S.metal); }); }
  // two stands of three dark rows, bent a little towards the court
  for (const [x0, x1, y0] of [[-219.2, -213.9, 109.3], [-211.2, -205.2, 109.1]]) { const z = g((x0 + x1) / 2, y0); for (let i = 0; i < 3; i++) { const [a, b] = P(x0 + 0.3 * i, y0 + 0.75 * (2 - i)), c = P(x1 - 0.3 * i, 0)[0]; k.box(a, b, z + 0.32 * (i + 1) - 0.05, c, b + 0.42, z + 0.32 * (i + 1) + 0.03, '#34363c', S.metal); k.box(a, b - 0.3, z + 0.32 * i - 0.12, c, b + 0.02, z + 0.32 * i - 0.05, '#4a4c50', S.metal, 'd'); } for (const t of [0.08, 0.5, 0.92]) { const [u, v] = P(x0 + (x1 - x0) * t, y0); two(k, [[u, v - 0.2, z - 0.1], [u, v + 2, z - 0.1], [u, v + 1.9, z + 0.3], [u, v, z + 0.95]], '#3b3d42', S.metal); } }
  // outdoor gym
  [[-156.4, 118.6, 0.3, 0], [-153.6, 116.4, 0.6, 1], [-151.6, 119.2, 2.2, 2], [-149.8, 116.8, -0.5, 1], [-148, 119.4, 1.2, 2], [-146, 117.2, 0.1, 0], [-155.6, 115.8, 1.7, 2]].forEach(([x, y, a, n]) => put(x, y, machine, a, n));
  // benches with their bins: on the terraces along the way, by the bent paths and at the round seats
  for (const [x, a] of [[-220.2, -HALF], [-181.5, -HALF], [-157.5, -HALF], [-136.5, -HALF]]) put(x, 139, pair, a); for (const x of [-226.5, -181.5, -136.2]) put(x, 131.9, pair, HALF);
  for (const [x, y, a] of [[-243.6, 118.4, -HALF], [-228.4, 113.6, -1.2], [-219.8, 105.6, 1.2], [-201.6, 107.2, 1.8], [-193.8, 116.4, -0.5], [-165.4, 113.6, 0.6], [-145.4, 109.8, 1.9], [-132.6, 124.6, -0.7], [-124, 129.6, -1.05], [-199.8, 151, -HALF], [-206.4, 151.8, -1.9], [-180.6, 147.2, 2.2], [-172.6, 162.8, -1.8]]) put(x, y, bench, a);
  for (const [x, y, a] of [[-160.2, 162.2, -HALF], [-156.6, 162.4, -HALF]]) put(x, y, bench, a); put(-158.4, 162.3, bin); { const [u, v] = P(-155.2, 161), z = g(-155.2, 161); k.box(u - 0.9, v - 0.75, z + 0.66, u + 0.9, v + 0.75, z + 0.74, '#3a3d40', S.metal); k.box(u - 0.3, v - 0.3, z - 0.05, u + 0.3, v + 0.3, z + 0.66, '#4a4d50', S.metal, 'du'); }
  for (const [i, x] of [-169.3, -163.3, -157.3].entries()) put(x, 131.6, star, 0.3 * i);
  for (const [x, y] of YOUNG) if (x <= -185) put(x, y, stakes);
  return { k };
}
