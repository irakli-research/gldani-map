// What the photograph from the roof of a tower (autumn 2025, looked at only) shows in and beside the amusement park: the olive fences and tall lamps of the grove in the south, a dome
// of orange tubes to climb on, the kerbs of the course for small electric cars, a stall under a blue vault, a small hut with a green roof and torn boards by the round house.
// What hangs in the stall and lies in the hut is made up.
import { wall } from './gparkbits.js';
import { WHITE, YELLOW, spot, twin } from './funbits.js';
import { rails } from './fungate.js';
import { INNER, LENS, OUTER } from './funplace.js';
import { BARS, MASTS, POLE } from './groveplace.js';
import { S } from './kit.js';
import { two } from './upper.js';

const ORANGE = '#c8653f', SHED = '#6d93a8', PLANK = '#5d463a';
export function grove(ground) {
  const { k, P, g } = spot(-50, -212)(ground); rails(k, P, g, BARS, '#66763f', 1.75);
  for (const [x, y, h, a] of MASTS) twin(k, ...P(x, y), g(x, y), h, a, 1.5); { const [x, y, h] = POLE, z = g(x, y); k.pole(...P(x, y), z - 0.2, z + h, 0.06, 0.045, 6, WHITE, S.metal); }
  // dome of bent tubes, 3.4 m wide and 3 m high, with two rings
  { const x = -33.2, y = -185.2, z = g(x, y), [u, v] = P(x, y), at = (a, e) => [u + Math.cos(a) * Math.cos(e) * 1.7, v + Math.sin(a) * Math.cos(e) * 1.7, z + Math.sin(e) * 2.9]; for (let i = 0; i < 6; i++) k.tube([0, 0.35, 0.75, 1.15, 1.5].map((e) => at(i * 1.0472, e)), 0.045, 5, ORANGE, S.metal); for (const e of [0.6, 1.1]) k.tube(Array.from({ length: 13 }, (_, i) => at(i * 0.5236, e)), 0.03, 4, ORANGE, S.metal); for (const s of [-0.3, 0.3]) k.tube([[u + s, v, z + 2.85], [u + s * 2.2, v + 0.2, z + 3.2]], 0.035, 4, ORANGE, S.metal); }
  return { k };
}
/** Kerbs of the course for small electric cars and of the half moon beside it */
export function kartway(ground) {
  const { k, P } = spot(-3, -69)(ground); for (const [L, closed] of [[OUTER, false], [INNER.slice(0, -1), true], [LENS.slice(0, -1), true]]) { const Q = L.map((p) => P(...p)), h = Q.map((p) => k.ground(...p)); wall(k, Q, 0.2, (i) => h[i] - 0.15, (i) => h[i] + 0.14, { right: '#aaa598', left: '#aaa598', top: '#c2bcae', m: S.concrete, closed }); } return { k };
}
/** Stall under a blue vault, hut with a green roof, boards with torn sheets */
export function stalls(ground) {
  const { k, P, g } = spot(-21.6, -145.9)(ground), o = [...k.o];
  { const z = g(-21.6, -145.9), L = 3, W = 2.45, E = z + 2.35, n = 8, a = (i) => (Math.PI * (0.13 + (0.74 * i) / n)), R = W / Math.cos(a(0)), low = R * Math.sin(a(0)), up = (i) => [-Math.cos(a(i)) * R, E + R * Math.sin(a(i)) - low]; k.at0(o, 0, 0, -0.67); // x along the vault towards the round house
    for (let i = 0; i < n; i++) { const [y0, z0] = up(i), [y1, z1] = up(i + 1); two(k, [[-L - 0.25, y0, z0], [L + 0.45, y0, z0], [L + 0.45, y1, z1], [-L - 0.25, y1, z1]], i % 2 ? SHED : '#7299ad', S.rib); }
    for (const x of [L, -L]) for (let i = 0; i < n; i++) { const [y0, z0] = up(i), [y1, z1] = up(i + 1); two(k, [[x, y0, E], [x, y1, E], [x, y1, z1 - 0.02], [x, y0, z0 - 0.02]], '#5f8aa3', S.metal); }
    for (const x of [-L + 0.05, -1, 1, L - 0.05]) for (const y of [-W + 0.05, W - 0.05]) k.box(x - 0.05, y - 0.05, z - 0.3, x + 0.05, y + 0.05, E, '#4a6f8c', S.metal, 'du'); k.box(-L, W - 0.1, z - 0.2, L, W, E, '#4a6f8c', S.metal); k.box(-L, -W, z - 0.2, -L + 0.1, W, E, '#4a6f8c', S.metal); k.box(L, -W, E - 0.62, L + 0.05, W, E, '#d5d6d0', S.plain); k.flat([[-L, -W], [L, -W], [L, W], [-L, W]], z + 0.05, '#77736a', S.concrete);
    k.box(-L + 0.3, -W + 0.1, z, L - 0.4, -W + 0.75, z + 0.95, '#7a5a44', S.wood, 'd'); [['#b84a62', 0.5], ['#e0c04a', 0.7], ['#6a4a92', 0.55], ['#d9d4c8', 0.8], ['#3f8fa0', 0.6], ['#c96a3a', 0.5], ['#8fae4c', 0.65]].forEach(([c, h], i) => { const x = -L + 0.35 + i * 0.75; k.box(x, -W + 0.02, E - 0.15 - h, x + 0.5, -W + 0.09, E - 0.12, c, S.plain); if (i % 2) k.box(x, -W + 0.2, z + 0.95, x + 0.45, -W + 0.6, z + 1.3, c, S.plain, 'd'); }); }
  { const x = -17, y = -140.6, z = g(x, y); k.at0(o, ...P(x, y), 0.69); k.box(-1.6, -1.2, z - 0.3, 1.6, 1.2, z + 2.3, PLANK, S.wood, 'd'); two(k, [[-1.85, -1.45, z + 2.25], [1.85, -1.45, z + 2.25], [1.85, 1.45, z + 2.75], [-1.85, 1.45, z + 2.75]], '#3f7a52', S.metal); for (const s of [-1.6, 1.6]) two(k, [[s, -1.2, z + 2.2], [s, 1.2, z + 2.2], [s, 1.2, z + 2.68], [s, -1.2, z + 2.28]], PLANK, S.wood); k.box(0.2, -1.25, z, 1.05, -1.19, z + 1.95, '#4a372e', S.wood); }
  { const a = [-24.6, -155.2], b = [-20.9, -156.4], z = Math.max(g(...a), g(...b)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at0(o, ...P(...a), Math.atan2(b[1] - a[1], b[0] - a[0])); for (const x of [0, l / 2, l]) k.box(x - 0.04, -0.04, z - 0.6, x + 0.04, 0.04, z + 1.75, '#b9bcba', S.metal, 'd'); for (const h of [0.12, 1.68]) k.box(0, -0.02, z + h, l, 0.02, z + h + 0.05, '#b9bcba', S.metal); two(k, [[0.05, -0.05, z + 1.05], [l - 0.05, -0.05, z + 1.2], [l - 0.05, -0.05, z + 1.7], [0.05, -0.05, z + 1.7]], '#d9dad6', S.plain); two(k, [[0.05, -0.06, z + 0.15], [l * 0.55, -0.06, z + 0.15], [l * 0.7, -0.03, z + 0.5], [l * 0.3, -0.05, z + 0.72], [0.05, -0.06, z + 0.62]].slice(0, 4), '#cfd1cd', S.plain); two(k, [[l * 0.72, -0.06, z + 0.15], [l - 0.05, -0.06, z + 0.15], [l - 0.05, -0.06, z + 0.85], [l * 0.62, -0.02, z + 0.7]], '#d5d6d2', S.plain); }
  k.o = o; return { k };
}
/** Shop at the corner of the grove: a flat roof of ribbed sheet inside a blue edge with a white line, without the name that stands on it; behind it a wall of concrete with white sheets on it, which runs on beside the empty lot */
export function shopback(ground) {
  const { k, P, g } = spot(-44, -222)(ground), o = [...k.o], [A, B, C, D] = [[-50.8, -230.4], [-38.4, -230.9], [-38, -222.3], [-50.4, -221.7]].map((p) => P(...p)), t = Math.max(g(-44, -226), g(-50, -230)) + 3.1, BLUE_ = '#2f5f9e';
  [[A, B, BLUE_], [B, C, '#c9cbc8'], [C, D, '#c9cbc8'], [D, A, '#b9c6d2']].forEach(([a, b, c]) => { const L = k.wall(a, b); k.box(-0.36, -0.36, t - 0.4, L + 0.36, 0.05, t + 0.46, c, S.metal); if (c === BLUE_) { k.sheet(-0.36, t - 0.39, L + 0.36, t - 0.27, -0.37, '#b8433c', S.metal); k.sheet(-0.36, t + 0.34, L + 0.36, t + 0.46, -0.37, '#dfe2e2', S.metal); } });
  k.o = [...o]; k.quad([...A, t + 0.1], [...B, t + 0.1], [...C, t + 0.2], [...D, t + 0.2], '#a9adae', S.slat, [[0, 0], [12.4, 0], [12.4, 8.7], [0, 8.7]]);
  const W = [[-51.6, -221], [-51.5, -216.3], [-36.6, -216.6], [-36.3, -224.8], [-17, -224.6]].map((p) => P(...p)); for (let i = 0; i + 1 < W.length; i++) { const [a, b] = [W[i], W[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 3)), q = (e) => [0, 1].map((c) => a[c] + ((b[c] - a[c]) * e) / n); for (let j = 0; j < n; j++) { const c = q(j), d = q(j + 1), z = Math.min(k.ground(...c), k.ground(...d)), L = k.wall(c, d); k.box(0, -0.14, z - 0.5, L, 0.14, z + 0.95, j % 2 ? '#98958c' : '#a19e94', S.concrete, 'd'); k.box(0, -0.03, z + 0.95, L, 0.03, z + 2.35, '#d9dcdc', S.rib, 'd'); k.box(-0.04, 0.03, z + 0.9, 0.04, 0.1, z + 2.4, '#8f9698', S.metal, 'd'); k.o = [...o]; } }
  k.o = o; return { k };
}
