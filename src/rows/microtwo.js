// The long two-storey house no. 25ბ in the second microdistrict: render gone grey, a flat roof, on its north side open galleries under boxes of concrete and huts of blocks that were built on to it.
// After one photograph and the plan in a study of the district of 2010 (S. Gerritsen, A. van der Meer: Microrayon Living, g5-54.com), looked at only, and satellite pictures of 2020, 2022 and 2025. The photograph
// shows the north-east corner; the windows of the other sides, the door in the inner corner and the heights of the huts are assumed.
import { assemble, heights } from './assembly.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const WALL = '#b4aba1', BLOCK = '#a7a49c', BOX = '#aaa196', RAIL = '#55585a', WOOD = '#9c6a3c', N = 15.4;
export const LONG25 = { zero: 43.2, parts: [{ ring: [[-34.4, 10], [-34.4, -18.1], [-18.6, -18], [-18.6, -4.6], [26.5, -4.4], [26.5, N], [-26.9, N], [-26.9, 9.9]], z: 44.5, n: 2, s: 3.3, up: 0.9, wall: WALL, low: '#aca398', roof: '#6c6f69', sides: [[['x', 2], ['w', 0], ['x', 2]], 'w', 'w', 'w', [['c', 5.9, { c: '#c3bbb0' }], ['c', 5.9, { c: '#c3bbb0' }], ['c', 0]], [['x', 0]], 'x', 'x'], hatches: [[-29, 4]] }], porches: [{ part: 0, edge: 3, u: 4, w: 5, d: 1.6, doors: 2 }] };
/** Galleries: from, to along the north side counted from the east; huts: from, to, depth, height, colour of the wall, of the roof */
const GALLERIES = [[5.6, 9.8], [11.5, 23.2], [28.6, 41], [46, 53]], HUTS = [[3.2, 10.6, 3.6, 2.7, BLOCK, '#c9c9c3'], [10.8, 21.4, 4.3, 2.6, '#b9b2a6', '#c6c6c0'], [22, 28, 3.9, 2.5, BLOCK, '#a9aaa5'], [34.5, 42.6, 4.2, 2.7, '#a89c8c', '#c4c4bd'], [43.8, 52, 4, 2.6, '#8f8a80', '#bfc0ba']];
const east = (x, y) => 26.5 - x, top = heights(LONG25);
/** Where the house stands on the board */
export const AT25 = [-385, -1118];
export const long25Top = (x, y) => { const u = east(x, y), d = y - N; if (d <= 0) return top(x, y); if (d < 1.3 && GALLERIES.some(([a, b]) => u > a && u < b)) return 8.8; const h = HUTS.find(([a, b, e]) => u > a && u < b && d < e); return h ? h[3] + 1.4 : 0.4; };
export function long25(ground) {
  const q = LONG25, k = opener(TEMKA, q.zero)(ground), p = q.parts[0], F = p.z + p.s, T = p.z + 2 * p.s + p.up; assemble(k, q); const L = k.wall([26.5, N], [-26.9, N]), open = (u) => GALLERIES.some(([a, b]) => u > a - 0.3 && u < b + 0.3), under = (u) => HUTS.some(([a, b]) => u > a - 0.9 && u < b + 0.9);
  const sash = (u, z, w, h, col) => k.window(u - w / 2, z, u + w / 2, z + h, -0.03, { n: 2, col, glass: '#79858a' });
  for (let u = 1.6, i = 0; u < L - 1; u += 2.9, i++) { if (!open(u) && u > 5) sash(u, F + 0.9, 1.5, 1.6, i % 3 ? '#e2e1db' : WOOD); if (!under(u) && u > 5) sash(u, p.z + 0.9, 1.5, 1.6, i % 2 ? '#e2e1db' : WOOD); }
  for (const [a, b] of GALLERIES) {
    k.box(a, -1.3, F - 0.22, b, 0, F, BOX, S.concrete); k.box(a - 0.1, -1.45, F + 2.35, b + 0.1, 0, T + 0.12, BOX, S.plaster); const n = Math.max(1, Math.round((b - a) / 3.9)); // the floor, the box over it, posts, doors behind, a rail
    for (let i = 0; i <= n; i++) { const x = a + 0.15 + ((b - a - 0.3) * i) / n; k.box(x - 0.14, -1.28, F, x + 0.14, -1, F + 2.35, '#a09789', S.plaster, 'ud'); k.box(x - 0.14, -1.28, k.here(x, -1.1) - 0.4, x + 0.14, -1, F - 0.22, '#a09789', S.plaster, 'ud'); if (i < n) { const m = x + (b - a - 0.3) / n / 2; sash(m - 0.55, F + 0.02, 0.9, 2.1, WOOD); sash(m + 0.65, F + 0.9, 1.2, 1.2, '#dcdbd5'); if (i % 3 === 1) k.sheet(x + 0.3, F + 0.3, m + 0.4, F + 1.6, -1.34, ['#a63f52', '#5d6f93', '#cfc6b4'][i % 3], S.plain); } }
    for (const z of [0.5, 0.98]) k.box(a, -1.28, F + z, b, -1.24, F + z + 0.04, RAIL, S.metal, 'b'); for (let x = a + 0.3; x < b; x += 0.3) k.box(x - 0.01, -1.27, F, x + 0.01, -1.25, F + 0.98, RAIL, S.metal, 'dub');
  }
  HUTS.forEach(([a, b, d, h, wall, roof], i) => {
    const o = k.o, lo = Math.min(k.here(a, -d), k.here(b, -d)) - 0.5, z = Math.max(k.here(a, 0), k.here(b, 0), k.here((a + b) / 2, -d)) + h; k.box(a, -d, lo, b, 0, z, wall, i % 2 ? S.plaster : S.pave, 'ub'); k.quad([a - 0.15, -d - 0.25, z - 0.06], [b + 0.15, -d - 0.25, z - 0.06], [b + 0.15, 0, z + 0.3], [a - 0.15, 0, z + 0.3], roof, S.rib); k.box(a - 0.15, -d - 0.25, z - 0.16, b + 0.15, -d - 0.2, z - 0.04, '#8b8a85', S.metal);
    const g = k.here(a + 1.4, -d) + 0.25; k.sheet(a + 0.9, g, a + 1.9, g + 2, -d - 0.02, i % 2 ? '#5b7a90' : WOOD, S.wood); k.box(a + 0.7, -d - 1, lo, a + 2.1, -d, g, '#9b968b', S.concrete, 'd'); if (b - a > 5) k.window(a + 3, g + 0.85, a + 4.4, g + 1.9, -d - 0.02, { n: 2, col: '#dcdbd5', glass: '#79858a' }); k.o = o;
  });
  k.at(); return { k };
}
