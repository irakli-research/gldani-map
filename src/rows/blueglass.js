// Small house of blue mirror glass on Khizanishvili street across from the church of the Holy Archangels: two rows of panes in pale frames stand out over a ground floor with painted boards.
// After one photograph on the page of the parish (looked at only), taken before the wall along the street was built. The paintings are made up, the sides and the back are assumed.
import { S } from './kit.js';
import { hall, opener } from './parts.js';
import { ANGEL } from './sheet.js';

const ZERO = 80, PANES = ['#1d2840', '#243450', '#19223a', '#2d4366', '#1f2c48', '#365078'], FRAME = '#7f8ea6', WALL = '#3f4d7c';
const leaves = (n) => ({ g: ['#4c7f5a', '#3f7468'][n], d: 0.03, px: 48, name: `leaves${n}`, draw: (p) => { for (let i = 0; i < 26; i++) { const x = p.rnd(), y = p.rnd(), s = 0.1 + 0.16 * p.rnd(), a = p.rnd() * 6; p.poly([[x, y], [x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s], [x + Math.cos(a + 0.5) * s, y + Math.sin(a + 0.5) * s * 1.6], [x + Math.cos(a + 1) * s * 0.5, y + Math.sin(a + 1) * s]], ['#7fae5a', '#a9c46a', '#2f5f49', '#5f9a72', '#c9b45a'][i % 5]); } for (const [x, y] of [[0.2, 0.6], [0.55, 0.35], [0.8, 0.7]]) { p.disc(x, y, 0.09, '#d9a25a'); p.disc(x, y, 0.035, '#6d4a2c'); } } });
export const blueTop = () => 7.9;
export function blueglass(ground) {
  const k = opener(ANGEL, ZERO)(ground), [L, D] = [14.33, 12.7], g = 80.35, low = 79, f = g + 2.75, m = f + 2.55, t = m + 1.85; hall(k, L, D, low, t, { col: '#8d95a6', edge: 0.2, north: false, south: false });
  /** Panes in frames from a to b in the plane y; seen: numbers of the panes with crossed bars */
  const glass = (a, b, z0, z1, y, n, seen = [], up = 0) => { const w = (b - a) / n; for (let i = 0; i < n; i++) k.sheet(a + i * w, z0, a + (i + 1) * w, z1, y, PANES[(i * 5 + up * 3 + (i >> 1)) % 6], S.gloss); for (let i = 0; i <= n; i++) k.box(a + i * w - 0.03, y - 0.05, z0, a + i * w + 0.03, y, z1, FRAME, S.metal, 'l'); for (const z of [z0, z1 - 0.06]) k.box(a, y - 0.06, z, b, y, z + 0.06, FRAME, S.metal, 'l');
    for (const i of seen) for (const s of [0, 1]) k.beam([a + (i + s) * w, y - 0.03, z0], [a + (i + 1 - s) * w, y - 0.03, z1], 0.05, 0.04, FRAME, S.metal); };
  // street: the middle stands out further and higher
  k.wall([0, 0], [L, 0]); k.sheet(0, low, L, f, 0, WALL, S.plain); const o = -0.45, c0 = 5.7, c1 = 9.7, u = -0.95; for (const [a, b, seen] of [[0, c0, [2]], [c1, L, [2]]]) { glass(a, b, f, m, o, b - a > 5 ? 5 : 4, seen); glass(a, b, m, t, o, b - a > 5 ? 5 : 4, [], 1); }
  glass(c0, c1, f, m, u, 4, [1, 2]); glass(c0, c1, m, t + 0.45, u, 4, [], 2); for (const [x, s] of [[c0, -1], [c1, 1]]) { const p = [...k.o]; s < 0 ? k.at0(p, x, o, -Math.PI / 2) : k.at0(p, x, u, Math.PI / 2); glass(0, 0.5, f, t + 0.45, 0, 1); k.o = p; }
  k.quad([0, o, f], [0, 0, f], [L, 0, f], [L, o, f], '#33466f', S.metal); k.quad([c0, u, f], [c0, o, f], [c1, o, f], [c1, u, f], '#33466f', S.metal); k.box(0, o - 0.04, t - 0.02, L, 0.2, t + 0.1, FRAME, S.metal, 'd'); k.box(c0 - 0.03, u - 0.04, t + 0.45, c1 + 0.03, 0.2, t + 0.55, FRAME, S.metal);
  for (const x of [0.12, 5.45, 7.55, 9.75, L - 0.35]) k.box(x, -0.2, low, x + 0.24, 0, f, '#56679a', S.plain, 'l'); k.board(0.6, g + 0.35, 2.9, g + 2.35, 0, leaves(0)); k.board(3, g + 0.35, 5.3, g + 2.35, 0, leaves(1)); k.board(10.15, g + 0.4, 12.1, g + 2.3, 0, leaves(0)); k.board(12.6, g + 1.1, 13.45, g + 1.95, 0, { g: '#e4e2dc', d: 0.03, px: 48, draw: (p) => p.print(0.15, 0.2, 0.7, 0.6, 4, '#a4545a') });
  for (const x of [5.8, 7.9]) { k.shop(x, g, x + 1.65, g + 2.35, -0.01, { n: 2, door: 0, col: '#2b3040' }); } k.steps(5.6, 9.8, g, -0.02, 2, '#9a988f');
  // sides: the glass goes round the corners, plain render behind it
  for (const [A, B, e] of [[[L, 0], [L, D], 0], [[0, D], [0, 0], 1]]) { k.wall(A, B); k.sheet(0, low, D, t, 0, '#8d95a6', S.plaster); const a = e ? D - 4.4 : -0.45, b = e ? D + 0.45 : 4.4; glass(a, b, f, m, -0.04, 4); glass(a, b, m, t, -0.04, 4, [], 1); k.sheet(Math.max(a, 0), low, Math.min(b, D), f, -0.03, WALL, S.plain); for (const x of e ? [1.6, 4.8] : [6, 9.2]) k.window(x, m - 1.5, x + 1.5, m - 0.1, -0.03, { n: 2, col: '#dfe1e2' }); }
  return { k };
}
