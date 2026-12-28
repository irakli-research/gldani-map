// The police building north of the amusement park, on its lawn above the street: two white wings of glass turned towards the crossing, blue edges and rails, red letters on the roof.
// After street photographs of June 2024 (KartaView, CC BY-SA 4.0): places and heights of the two wings were worked out on three of them. Assumed: the sides to the north
// and the west, the roof behind the edges, what lies in the shade of the entrance. The mark of the police between the letters is left out. Heights as on the map.
import { slats } from './bend.js';
import { FENCES, ISLAND } from './policeplace.js';
import { S } from './kit.js';
import { letters, opener, rack, rails } from './parts.js';
import { SKY } from './sheet.js';
import { here, two } from './upper.js';

const WHITE = '#e9e2d3', BLUE = '#5b739b', NAVY = '#3a4a6c', RAIL = '#5f80b4', BAR = '#e8ebec', RED = '#b8252d', STEEL = '#9da3a6', STONE = '#b9b3a6';
/** Where the model is placed, the corner of the western wing, the way along its front */
export const POLICE = [40, 5]; const CORNER = [33.6, -1.6], ALONG = [0.69, 0.724];
/** Levels: ground in front, floor behind the door, upper edges */
const LOW = 73.9, FLOOR = 75.75, ROOF = 83.35;
/** s metres along the front of the western wing, d behind it */
const at = (s, d) => [CORNER[0] - POLICE[0] + ALONG[0] * s - ALONG[1] * d, CORNER[1] - POLICE[1] + ALONG[1] * s + ALONG[0] * d];
export const policeTop = (u, v) => { const x = u + POLICE[0] - CORNER[0], y = v + POLICE[1] - CORNER[1], s = x * ALONG[0] + y * ALONG[1], d = y * ALONG[0] - x * ALONG[1]; return (s < 3.35 && d < 9.4 ? 80.5 : s < 8.2 ? 84.8 : s < 17.4 ? 85.4 : 83) - 75; };

export function police(ground) {
  const k = opener(SKY, 75)(ground); k.wall(at(0, 0), at(1, 0)); const o = [...k.o], back = () => (k.o = [...o]);
  /** Goes to a wall that runs from [s, d] to [s, d]; its front lies to the right of the way */
  const side = (a, b) => { back(); k.at0(o, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  const wall = (L, z0, z1, x0 = 0) => k.sheet(x0, z0, L, z1, 0, WHITE, S.plaster), glass = (x0, z0, x1, z1, n, y = 0.05, nz = 1) => k.glaze(x0, z0, x1, z1, y, n, nz, BAR, S.glass);
  const edge = (L, z0, z1, x0 = 0, y = -0.06) => k.box(x0, y, z0, L, 0.25, z1, BLUE, S.metal, 'l');
  /** Blue rail: posts, two bars, its ends slant down */
  const rail = (P, z, h = 0.55) => { rails(k, P.map(([x, y]) => [x, y, z]), h, { n: 1, col: RAIL, step: 2.4, r: 0.04 }); for (const [a, b] of [[P[0], P[1]], [P.at(-1), P.at(-2)]]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = 0.7 / l; k.tube([[a[0], a[1], z + h], [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + 0.05]], 0.035, 4, RAIL, S.metal); } };
  /** Deep white canopy on slanting cheeks: along x, from the wall outwards */
  const canopy = (x0, x1, z0, z1, reach, cheeks, y = 0) => { k.box(x0, y - reach, z0, x1, y, z1, WHITE, S.plaster, 'l'); for (const x of cheeks) { const p = [...k.o]; for (const [e, a] of [[0.16, 1], [-0.16, -1]]) { k.at0(p, x + e, y, (a * Math.PI) / 2); const u = (d) => -a * d; k.poly(a > 0 ? [[u(reach - 0.1), z0], [0, z0 - 1.1], [0, z0]] : [[0, z0 - 1.1], [u(reach - 0.1), z0], [0, z0]], 0, WHITE, S.plaster); } k.o = p; k.quad([x - 0.16, y - reach + 0.1, z0], [x + 0.16, y - reach + 0.1, z0], [x + 0.16, y, z0 - 1.1], [x - 0.16, y, z0 - 1.1], WHITE, S.plaster); } };

  // ---- the western wing: panes from knee height under a band, a roof terrace, one room above it
  const W = -0.65, U = 3.35, R = 6.2, B = 9.4; wall(R, LOW, 76.44, W); wall(R, 78.9, 79.88, W); k.sheet(W, 76.44, W + 0.12, 78.9, 0, WHITE, S.plaster); k.sheet(6.1, 76.44, R, 78.9, 0, WHITE, S.plaster); glass(W + 0.12, 76.44, 6.1, 78.9, 5); k.box(W, -0.03, 76.4, R, 0, 76.46, BAR, S.metal, 'l');
  { const L = side([W, B], [W, 0]); wall(L, LOW, 76.44); wall(L, 78.9, 79.88); glass(0.12, 76.44, L - 0.12, 78.9, 6); for (const x of [0, L - 0.12]) k.sheet(x, 76.44, x + 0.12, 78.9, 0, WHITE, S.plaster); }
  back(); k.flat([[W, 0], [U, 0], [U, B], [W, B]], 79.5, '#a9a59b', S.concrete); for (const [x0, y0, x1, y1] of [[W, 0, U, 0.2], [W, 0.2, W + 0.2, B]]) k.box(x0, y0, 79.5, x1, y1, 79.88, WHITE, S.plaster, 'd'); rail([[U - 0.05, 0.1], [W + 0.1, 0.1], [W + 0.1, B - 0.1]], 79.88);
  k.sheet(U, 79.88, 3.9, 82.85, 0, WHITE, S.plaster); k.sheet(3.9, 79.88, R, 80.05, 0, WHITE, S.plaster); k.sheet(3.9, 82.47, R, 82.85, 0, WHITE, S.plaster); k.sheet(6.12, 80.05, R, 82.47, 0, WHITE, S.plaster); glass(3.9, 80.05, 6.12, 82.47, 2); edge(R + 0.02, 82.85, 83.69, U - 0.06);
  { const L = side([U, B], [U, 0]); k.poly([[0, 79.5], [L, 79.5], [L, 82.85], [0, 82.85]], 0, WHITE, S.plaster, [[[4.2, 79.6], [8.4, 79.6], [8.4, 81.9], [4.2, 81.9]]]); glass(4.2, 79.6, 8.4, 81.9, 3); edge(L, 82.85, 83.69); canopy(3.6, L, 82.42, 82.85, 1.45, [3.8, L - 0.2]); }

  // ---- the entrance between the wings: a dark blue box over the door, a window above it
  { const L = side([R, 0], [R, 2.5]); wall(L, LOW, 80.4); } back(); k.sheet(R, LOW, 8.2, 79.2, 2.5, WHITE, S.plaster); k.box(6.85, 2.42, FLOOR, 8.15, 2.5, 78.3, BAR, S.metal, 'l'); k.glaze(6.92, FLOOR + 0.08, 8.08, 78.22, 2.4, 2, 1, BAR, S.shop);
  k.box(6.02, -0.3, 79.1, 8.2, 2.5, 80.35, NAVY, S.metal); glass(R, 80.35, 8.2, 82.9, 2, 0.4); k.box(R, -0.02, 82.86, 8.2, 0.5, 83, WHITE, S.plaster, 'l'); k.box(R - 0.12, -0.16, 83, 8.75, 0.5, 84.04, BLUE, S.metal);

  // ---- the eastern wing: a bay of glass that stands out, a balcony on it, behind that the upper floor under a canopy
  const E0 = 8.2, E1 = 17.3, F = -7.5, H = -5.9; back(); k.sheet(E0, 75.4, E1, 76.45, F, WHITE, S.plaster); k.sheet(E0, 79.03, E1, 79.95, F, WHITE, S.plaster); k.sheet(E0, 76.45, 8.34, 79.03, F, WHITE, S.plaster); glass(8.34, 76.45, E1 - 0.12, 79.03, 6, F + 0.05); k.sheet(E1 - 0.12, 76.45, E1, 79.03, F, BAR, S.metal); k.box(E0, F - 0.04, 76.4, E1, F, 76.47, BAR, S.metal, 'l');
  k.flat([[E0, F], [E1, F], [E1, H], [E0, H]], 79.25, '#a9a59b', S.concrete); k.box(E0, F + 0.001, 79.2, E1, F + 0.2, 79.95, WHITE, S.plaster, 'dr'); k.quad([E0, H, 75.4], [E1, H, 75.4], [E1, F, 75.4], [E0, F, 75.4], '#bdb6a8', S.plaster);
  rail([[E0 + 0.1, H], [E0 + 0.1, F + 0.1], [E1 - 0.1, F + 0.1], [E1 - 0.1, H]], 79.95, 0.5);
  // its right end: glass round the corner, a cheek that runs down to the grass
  { const L = side([E1, F], [E1, H]); wall(L, 75.4, 76.45); wall(L, 79.03, 79.95); glass(0.05, 76.45, L, 79.03, 2); k.poly([[0, 75.4], [L, 74.3], [L + 0.9, LOW], [L + 0.9, 75.4]], 0, WHITE, S.plaster); }
  { const L = side([E0, 2.5], [E0, F]); wall(L, LOW, 79.95); for (const x of [3.4, 6.4]) k.window(x, 76.6, x + 1.5, 78.7, 0, { n: 1, col: BAR }); }
  // the cellar under the bay, with two windows close to the ground
  back(); k.sheet(E0, LOW - 0.6, E1, 75.4, H - 0.3, '#ddd5c5', S.plaster); for (const x of [12.9, 14.2]) k.window(x, 74.65, x + 0.95, 75.3, H - 0.3, { n: 1, col: BAR, pane: '#4a525a' });
  { k.at0(o, 0, H, 0); const a = 10.07, b = 15.81; k.poly([[8.7, 79.25], [E1, 79.25], [E1, 82.9], [8.7, 82.9]], 0, WHITE, S.plaster, [[[a, 79.4], [b, 79.4], [b, 82.2], [a, 82.2]]]); glass(a, 79.4, a + 0.75, 81.5, 1); glass(a, 81.5, a + 0.75, 82.2, 1); glass(a + 0.75, 79.4, b, 82.2, 4); k.box(a, 0, 81.46, a + 0.75, 0.05, 81.54, BAR, S.metal);
    canopy(9.1, 16.3, 82.4, 82.92, 1.3, [9.55, 15.95]); k.box(8.6, -0.1, 82.92, E1 + 0.12, 0.25, 83.6, BLUE, S.metal, 'd'); }
  { const L = side([8.7, 0.5], [8.7, H]); wall(L, 79.95, 82.95); edge(L, 82.95, 83.6); } { const L = side([E1, H], [E1, 0.6]), M = 3.7; wall(L, LOW, 82.9); edge(L, 82.92, 83.6); k.pole(M - 0.2, -0.14, 74.4, 82.6, 0.05, 0.05, 6, STEEL, S.metal); }

  // ---- the lower block on the right: a window, two machines, seven letters below each other
  const V = -2.2, Q = [25.9, 2.56], N = 82.88; { const L = side([E1, V], [20.2, V]); wall(L, LOW, 82.2); edge(L + 0.05, 82.2, N); k.window(0.65, 79.4, 2.45, 81.8, 0, { n: 2, col: BAR }); for (const z of [78.75, 77.95]) k.cooler(0.75, z, 0); [...'პოლიცია'].forEach((c, i) => letters(k, c, 1.75, 77.55 - i * 0.36, 2, 77.85 - i * 0.36, 0, '#6d7276', { thick: 0.05 })); }
  { const L = side([20.2, V], Q); wall(L, LOW - 0.4, 82.2); edge(L, 82.2, N); for (const x of [1.6, 4.4]) { k.window(x, 79.6, x + 1.4, 81.6, 0, { n: 2, col: BAR }); k.window(x, 76.2, x + 1.4, 78, 0, { n: 2, col: BAR }); } }
  // ---- the sides to the car park and the street behind: assumed, in the same manner
  const C = [E1, 10.75], G = [8.5, 19.2]; { const L = side(Q, C); wall(L, LOW - 0.4, 82.2); edge(L, 82.2, N); for (const x of [1.4, 4.6, 7.8]) { k.window(x, 79.6, x + 1.6, 81.6, 0, { n: 2, col: BAR }); k.window(x, 76.2, x + 1.6, 78, 0, { n: 2, col: BAR }); } }
  for (const [a, b, xs] of [[C, G, [1.2, 4.4, 7.6]], [G, [3.9, 14.1], [1.2, 4.2]], [[3.9, 14.1], [5.4, B], [1.5]], [[5.4, B], [U, B], []]]) { const L = side(a, b); wall(L, LOW - 0.4, 82.9); edge(L, 82.9, 83.6); for (const x of xs) { k.window(x, 79.6, x + 1.6, 81.6, 0, { n: 2, col: BAR }); k.window(x, 76.4, x + 1.6, 78.2, 0, { n: 2, col: BAR }); } }
  { const L = side([U, B], [W, B]); wall(L, LOW, 79.88); } { const L = side([E1, 0.6], C); k.sheet(0, N - 0.3, L, 83.6, 0, BLUE, S.metal); }

  // ---- roofs: flat behind the edges, a low gable of white sheet in the middle
  back(); k.flat([[U, 0.1], [R, 0.1], [8.7, 0.3], [8.7, H + 0.1], [E1, H + 0.1], C, G, [3.9, 14.1], [5.4, B], [U, B]], ROOF, '#b4b2ab', S.roof); k.flat([[E1, V], [20.2, V], Q, C], N - 0.2, '#b4b2ab', S.roof);
  { const x = 12, w = 5.2, z0 = 83.75, z1 = 85.3, a = 0, b = 10; for (const e of [-1, 1]) { const p = [[x + e * w, a - 0.2, z0], [x, a - 0.2, z1], [x, b, z1], [x + e * w, b, z0]]; two(k, p, '#d5d6d2', S.metal); k.beam([x + e * w, a - 0.22, z0 + 0.02], [x, a - 0.22, z1 + 0.02], 0.22, 0.1, BLUE, S.metal); k.sheet(x + e * w - 0.02, ROOF, x + e * w + 0.02, z0, a, WHITE, S.plaster); const f = side([x + e * w, e < 0 ? b : a], [x + e * w, e < 0 ? a : b]); k.sheet(0, ROOF, f, z0, 0, WHITE, S.plaster); back(); }
    k.poly([[x - w, ROOF], [x + w, ROOF], [x + w, z0], [x, z1], [x - w, z0]], a, WHITE, S.plaster); const f = side([x + w, b], [x - w, b]); k.poly([[0, ROOF], [f, ROOF], [f, z0], [f / 2, z1], [0, z0]], 0, WHITE, S.plaster); back(); k.pole(13.2, -0.6, ROOF, 86, 0.09, 0.09, 8, STEEL, S.metal); }
  // red letters on a frame along the edge; the round shield at the corner stays plain
  letters(k, 'POLICE', 4.55, 84.02, 7.75, 84.72, 0.1, RED, { thick: 0.14 }); rack(k, 4.4, 7.8, 83.6, 84.7, 0.14, { step: 1.1, back: 0.6 });
  { k.plate(Array.from({ length: 20 }, (_, i) => [4.02 + Math.cos(i * 0.3142) * 0.34, 84.32 + Math.sin(i * 0.3142) * 0.34]), 0.1, 0.1, '#d9dcde', S.metal); k.plate(Array.from({ length: 20 }, (_, i) => [4.02 + Math.cos(i * 0.3142) * 0.25, 84.32 + Math.sin(i * 0.3142) * 0.25]), -0.002, 0.03, '#2b303a', S.metal); k.pole(4.02, 0.16, 83.6, 84.1, 0.03, 0.03, 5, STEEL, S.metal); }
  { const L = side([U + 0.1, 4], [U + 0.1, 0.2]); letters(k, 'პოლიცია', 0.35, 83.95, L - 0.2, 84.65, 0, RED, { thick: 0.14 }); rack(k, 0.3, L - 0.1, 83.6, 84.62, 0.04, { step: 1.1, back: 0.6 }); }

  // ---- before the door: a landing with four steps, a ramp with rails along the panes, benches, a bin, a tub
  back(); const D = -2.1; k.box(5.1, D, LOW, 8.2, 2.5, FLOOR, STONE, S.concrete, 'd'); for (let i = 1; i < 5; i++) k.box(5.1, D - i * 0.32, LOW, 8.1, D - (i - 1) * 0.32, FLOOR - i * 0.15, STONE, S.concrete, 'dl');
  k.quad([-0.4, -1.4, 75.2], [5.1, -1.4, FLOOR], [5.1, 0, FLOOR], [-0.4, 0, 75.2], STONE, S.concrete); k.quad([-0.4, -1.4, LOW], [5.1, -1.4, LOW], [5.1, -1.4, FLOOR], [-0.4, -1.4, 75.2], STONE, S.concrete);
  rails(k, [[-0.3, -1.36, 75.2], [5.1, -1.36, FLOOR], [5.1, D, FLOOR]], 0.95, { n: 2, col: STEEL, step: 1.4 }); rails(k, [[8.05, D, FLOOR], [8.05, D - 1.3, FLOOR - 0.6]], 0.95, { n: 1, col: STEEL, step: 1.3 });
  return { k };
}

// ---- the lawn and the street before it: stairs, flags, lamps, a stone with names, the island between the two carriageways, the green fence of the park
export const YARD = [40, -20];
const IRON = '#2a2b2d', GREY = '#a8a196', POST = '#d5d8d8';
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
export function policeyard(ground) {
  const k = opener(SKY, 0)(ground), [X, Y] = YARD, o = [...k.o], P = ([x, y]) => [x - X, y - Y], G = (x, y) => k.ground(x - X, y - Y), home = () => (k.o = [...o]);
  // island: kerbs all round, pale paving that follows the street
  const R = ISLAND, high = 0.17; R.forEach((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(L / 3), z = Array.from({ length: n + 1 }, (_, j) => G(p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n) + high); home(); k.wall(P(p), P(q));
    for (let j = 0; j < n; j++) { const a = (j * L) / n, b = ((j + 1) * L) / n, [s, t] = [z[j], z[j + 1]]; k.quad([a, 0, s - 0.45], [b, 0, t - 0.45], [b, 0, t], [a, 0, s], GREY, S.concrete); k.quad([a, 0, s], [b, 0, t], [b, 0.2, t + 0.01], [a, 0.2, s + 0.01], '#b8b2a6', S.concrete); } }); home();
  { const cut = (x) => { const Q = []; R.forEach((p, i) => { const q = R[(i + 1) % R.length]; if ((p[0] <= x) !== (q[0] <= x)) Q.push(p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])); }); Q.sort((a, b) => a - b); return Q.length ? [Q[0], Q.at(-1)] : null; }, x0 = Math.min(...R.map((p) => p[0])) + 0.02, x1 = Math.max(...R.map((p) => p[0])) - 0.02, V = [...new Set([x0, ...R.map((p) => p[0] + 0.001), ...Array.from({ length: 44 }, (_, i) => -7 + i * 2.5), x1])].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < V.length; i++) { const [a, b] = [V[i], V[i + 1]], p = cut(a), q = cut(b); if (!p || !q || b - a < 0.01) continue; const M = 3, at = (x, [s, n], j) => { const y = s + ((n - s) * j) / M; return [x - X, y - Y, G(x, y) + high]; }; for (let j = 0; j < M; j++) k.quad(at(a, p, j), at(b, q, j), at(b, q, j + 1), at(a, p, j + 1), ['#b1a793', '#aba18d', '#b6ac98'][(i * 2 + j) % 3], S.concrete); } }

  // wide stairs from the pavement: seven steps, a landing, nine steps, cheeks of concrete
  { const [ax, ay] = [39.6, -14.2], w = 1.9; k.at0(o, ax - X, ay - Y, -0.08); const z0 = G(ax, ay), Z = [], at = (t) => (t < 2.45 ? (t / 0.35) * 0.15 : t < 3.55 ? 1.05 : 1.05 + ((t - 3.55) / 0.365) * 0.146); for (let i = 0; i < 7; i++) Z.push([i * 0.35, (i + 1) * 0.15]); for (let i = 0; i < 9; i++) Z.push([3.55 + i * 0.365, 1.05 + (i + 1) * 0.146]);
    Z.forEach(([t, h], i) => { const to = i === 6 ? 3.55 : i === 15 ? 7.7 : Z[i + 1][0], was = i ? Z[i - 1][1] : -0.4; k.quad([-w, t, z0 + was], [w, t, z0 + was], [w, t, z0 + h], [-w, t, z0 + h], '#6f6a61', S.concrete); k.quad([-w, t, z0 + h], [w, t, z0 + h], [w, to, z0 + h], [-w, to, z0 + h], '#9a9488', S.concrete); });
    for (const s of [-1, 1]) { const T = [[-0.25, 0.2], [2.45, 1.24], [3.55, 1.24], [6.85, 2.56], [7.7, 2.56]]; for (let i = 0; i + 1 < T.length; i++) { const [a, h] = T[i], [b, q] = T[i + 1], x0 = s > 0 ? w : -w - 0.32, x1 = x0 + 0.32, C = '#aaa398'; k.quad([x0, a, z0 + h], [x1, a, z0 + h], [x1, b, z0 + q], [x0, b, z0 + q], '#b9b3a7', S.concrete); k.quad([x1, a, z0 + h - 1.6], [x1, b, z0 + q - 1.6], [x1, b, z0 + q], [x1, a, z0 + h], C, S.concrete); k.quad([x0, b, z0 + q - 1.6], [x0, a, z0 + h - 1.6], [x0, a, z0 + h], [x0, b, z0 + q], C, S.concrete); if (!i) k.quad([x0, a, z0 - 0.4], [x1, a, z0 - 0.4], [x1, a, z0 + h], [x0, a, z0 + h], C, S.concrete); } } }

  // three flags hanging in still air: blue with a ring of stars, dark blue and white, the red crosses of Georgia
  home(); [[32.7, -8], [34.3, -8], [35.8, -8]].forEach(([x, y], n) => { const z = G(x, y), t = z + 8.6; k.pole(x - X, y - Y, z - 0.2, t, 0.055, 0.035, 8, POST, S.metal).pole(x - X, y - Y, t, t + 0.09, 0.05, 0.03, 8, '#c9a24a', S.metal);
    k.at0(o, x - X, y - Y, 0.5 + n * 0.12); const W = 0.62, H = 1.75, F = 6, fold = (i) => 0.09 * Math.sin(i * 2.1 + n), drop = (i) => (i / F) * 0.55, cloth = (i, a, b, col) => two(k, [[0.05 + (i * W) / F, fold(i), t - 0.15 - drop(i) - b * H], [0.05 + ((i + 1) * W) / F, fold(i + 1), t - 0.15 - drop(i + 1) - b * H], [0.05 + ((i + 1) * W) / F, fold(i + 1), t - 0.15 - drop(i + 1) - a * H], [0.05 + (i * W) / F, fold(i), t - 0.15 - drop(i) - a * H]], col, S.plain);
    for (let i = 0; i < F; i++) for (const [a, b, col] of [[[0, 0.4, '#274a9e'], [0.4, 0.62, i % 2 ? '#d8b64a' : '#274a9e'], [0.62, 1, '#274a9e']], [[0, 0.45, '#1e2c54'], [0.45, 0.62, '#e6e6e2'], [0.62, 1, '#1e2c54']], i === 2 ? [[0, 1, '#c22a34']] : [[0, 0.42, '#ececea'], [0.42, 0.6, '#c22a34'], [0.6, 1, '#ececea']]][n]) cloth(i, a, b, col); home(); });

  // lamps with a wide white hat, posts with two floodlights
  for (const [x, y] of [[43.4, -7.8], [48.8, -7.9], [31.1, -8.3], [33.5, -10.5], [26.2, -8], [24.1, -1.8], [21.4, -5], [15.6, -7.4], [53.4, 5.8]]) { const z = G(x, y), u = x - X, v = y - Y; k.pole(u, v, z - 0.2, z + 1.1, 0.06, 0.06, 8, POST, S.metal).pole(u, v, z + 1.1, z + 2.95, 0.04, 0.04, 8, POST, S.metal).pole(u, v, z + 2.95, z + 3.2, 0.07, 0.13, 8, '#e9ecea', S.gloss).pole(u, v, z + 3.2, z + 3.26, 0.32, 0.3, 14, POST, S.metal).pole(u, v, z + 3.26, z + 3.36, 0.3, 0.04, 14, '#e4e6e5', S.metal); }
  for (const [x, y, a] of [[53.5, -13.2, 0.3], [30, -12.6, -0.2], [26.6, 1.8, 0.8], [65, -4.6, 0.4]]) { const z = G(x, y); home(); k.pole(x - X, y - Y, z - 0.2, z + 3.9, 0.06, 0.05, 8, '#e3e5e3', S.metal); k.at0(o, x - X, y - Y, a); k.box(-0.3, -0.03, z + 3.86, 0.3, 0.03, z + 3.92, '#d5d7d5', S.metal); for (const s of [-1, 1]) k.box(s * 0.3 - 0.14, -0.2, z + 3.72, s * 0.3 + 0.14, 0.02, z + 3.98, '#4a4e51', S.metal); }
  // a low stone with lines of names that no photograph shows sharply, benches of cast iron, bins, a tub
  home(); { const z = G(21.6, -3.4); k.at0(o, 20 - X, -3 - Y, 0.32); k.board(0, z + 0.25, 3.2, z + 1.35, 0, { g: '#eceae4', d: 0.22, px: 40, name: 'stone with names', edge: '#dddad2', draw: (p) => { p.rect(0.05, 0.12, 0.9, 0.1, '#5b5d60'); for (let i = 0; i < 4; i++) for (const x of [0.12, 0.56]) p.rect(x, 0.34 + i * 0.13, 0.26 + 0.05 * Math.sin(i * 3 + x * 9), 0.05, '#84868a'); } }); k.box(-0.15, -0.35, z - 0.3, 3.35, 0.3, z + 0.25, '#c9c5bb', S.concrete, 'd'); k.box(0, 0, z + 0.25, 3.2, 0.1, z + 1.35, '#dddad2', S.concrete, 'rd'); }
  const bench = (x, y, a) => { k.at0(o, x - X, y - Y, a); const z = here(k, 0); for (const s of [-0.72, 0.72]) { k.box(s - 0.03, -0.42, z - 0.1, s + 0.03, 0.05, z + 0.42, IRON, S.metal, 'd'); k.box(s - 0.03, 0, z + 0.42, s + 0.03, 0.06, z + 0.92, IRON, S.metal, 'd'); } for (let i = 0; i < 4; i++) k.box(-0.8, -0.42 + i * 0.12, z + 0.42, 0.8, -0.33 + i * 0.12, z + 0.46, '#7d5637', S.metal); for (const [a0, b0] of [[0.5, 0.54], [0.86, 0.92]]) k.box(-0.72, 0.01, z + a0, 0.72, 0.05, z + b0, IRON, S.metal); for (let i = -4; i < 5; i++) k.tube([[i * 0.16 - 0.06, 0.03, z + 0.52], [i * 0.16 + 0.08, 0.03, z + 0.7], [i * 0.16 - 0.06, 0.03, z + 0.88]], 0.014, 4, IRON, S.metal); };
  for (const [x, y, a] of [[33.4, -6.4, 0.1], [36.2, -6.6, 0.1], [24.2, -3.6, 0.3], [40.2, -2.4, 0.81 + Math.PI], [34, 1 - 4.6, 0.81], [30, 0.6, 0.81]]) bench(x, y, a);
  home(); for (const [x, y] of [[38.4, -4.2], [35.6, -3.4]]) { const z = G(x, y); k.pole(x - X, y - Y, z - 0.1, z + 0.62, 0.22, 0.24, 10, '#26282a', S.metal); } { const z = G(31.4, -1.6); k.pole(31.4 - X, -1.6 - Y, z - 0.05, z + 0.42, 0.26, 0.36, 10, '#c0663a', S.concrete); }

  // the kerb at the corner of the drive is painted black and white
  { const C = [[54.4, -15.25], [55.6, -15.1], [56.2, -14], [58.4, -6]]; let n = 0; C.slice(1).forEach((q, i) => { const p = C[i]; home(); const L = k.wall(P(p), P(q)), m = Math.max(1, Math.round(L / 1.05)); for (let j = 0; j < m; j++, n++) { const a = (j * L) / m, b = ((j + 1) * L) / m, z = Math.max(here(k, a), here(k, b)); k.box(a, -0.02, z - 0.3, b, 0.2, z + 0.15, n % 2 ? '#e4e2db' : '#2b2c2e', S.concrete, 'd'); } }); }

  // green fence of the park with its gate, oleanders in flower over it, an orange box and a white board at the west end, the old lamp behind
  home(); for (const [i, L] of FENCES.entries()) slats(k, L, X, Y, 51 + i * 6, { dark: '#47704f', light: '#5b8158', post: '#3d6145', of: 14, wide: 0.165 });
  { const a = [39.4, -35.7], b = [42.2, -36.3]; home(); const L = k.wall(P(a), P(b)), z = here(k, L / 2), C = '#4f9a55'; for (const [x0, x1, h0, h1] of [[0, L, 0.18, 0.24], [0, L, 1.72, 1.78], [0, 0.06, 0.1, 1.8], [L - 0.06, L, 0.1, 1.8]]) k.box(x0, -0.03, z + h0, x1, 0.03, z + h1, C, S.metal); for (let i = 1; i < 14; i++) k.box((i * L) / 14 - 0.014, -0.014, z + 0.2, (i * L) / 14 + 0.014, 0.014, z + 1.74, C, S.metal, 'ud'); }
  { const r = seeded(77), PINK = ['#c9506f', '#d96f86', '#b83f60', '#e08a9a'], PALE = ['#ece9e2', '#e2ded4', '#f0eee8']; home(); for (const [x, y, w, d, z0, z1, n, C, leafy] of [[32.6, -37, 2.8, 0.9, 1.5, 3.4, 460, PINK, 0.42], [38.6, -38.2, 1.5, 1, 0.3, 2.4, 280, PALE, 0.4], [29.4, -37.6, 1.2, 0.7, 1.6, 2.6, 120, PALE, 0.5]]) { const g = G(x, y); for (let i = 0; i < n; i++) { const t = r() * 6.28, q = Math.sqrt(r()), e = z0 + (z1 - z0) * r(), s = q * (1 - 0.35 * ((e - z0) / (z1 - z0))), u = x - X + Math.cos(t) * w * s, v = y - Y + Math.sin(t) * d * s, l = 0.09 + 0.09 * r(), c = Math.cos(t * 3) * l, h = Math.sin(t * 3) * l, col = r() < leafy ? ['#4d6b38', '#3f5a30', '#5f7d42'][i % 3] : C[i % C.length]; two(k, [[u - c, v - h, g + e - l * 0.6], [u + c, v - h * 0.4, g + e - l * 0.4], [u + c * 0.8, v + h, g + e + l], [u - c, v + h * 0.6, g + e + l * 0.7]], col); } k.tube([[x - X, y - Y, g - 0.1], [x - X + 0.1, y - Y, g + z0 + 0.6]], 0.05, 5, '#6b5a45', S.stone); } }
  { const x = -1.6, y = -40, z = G(x, y); home(); k.box(x - X - 0.35, y - Y - 0.2, z + 0.9, x - X + 0.35, y - Y + 0.2, z + 1.6, '#b8693a', S.metal); for (const s of [-0.28, 0.28]) k.pole(x - X + s, y - Y, z - 0.2, z + 0.95, 0.03, 0.03, 5, '#8d3a30', S.metal); k.at0(o, x - X - 1.2, y - Y - 0.5, 1.75); k.board(-0.7, z + 1.9, 0.7, z + 3.4, 0, { g: '#e9eaea', d: 0.12, px: 32, name: 'grey board', draw: (p) => { p.rect(0.1, 0.14, 0.7, 0.12, '#6d7173').rect(0.1, 0.34, 0.5, 0.07, '#9a9d9f'); for (let i = 0; i < 9; i++) p.rect(i / 9, i % 2 ? 0.86 : 0.93, 1 / 9, 0.07, '#2b2d2f'); } }); k.box(-0.7, 0, z + 1.9, 0.7, 0.1, z + 3.4, '#c9cccc', S.metal, 'r'); home(); k.pole(x - X - 1.2, y - Y - 0.4, z - 0.2, z + 3.3, 0.05, 0.05, 6, '#7f8486', S.metal); }
  { const x = 46, y = -39.4, z = G(x, y), u = x - X, v = y - Y, C = '#9a9d9b'; home(); k.pole(u, v, z - 0.2, z + 10.6, 0.13, 0.08, 8, C, S.metal); for (const [r, h] of [[2.6, 12.7], [1.9, 11.7]]) { k.tube([[u, v, z + 10.2], [u + r * 0.12, v + r * 0.1, z + h - 0.7], [u + r * 0.4, v + r * 0.45, z + h - 0.12], [u + r * 0.62, v + r * 0.78, z + h]], 0.045, 5, C, S.metal); k.box(u + r * 0.62 - 0.16, v + r * 0.78 - 0.1, z + h - 0.08, u + r * 0.62 + 0.3, v + r * 0.78 + 0.45, z + h + 0.1, '#7f8482', S.metal); } }
  home(); return { k };
}
