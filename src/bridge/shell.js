// An unfinished two-storey building that people moved into: a bare concrete frame without a facade, its bays closed with whatever
// was at hand. Drawn after a description; which bay is closed with what is a guess. Axes: x along the street side, y to the back.
import { Build, S, cooler, bush } from './form.js';
import { hash } from '../util.js';

const L = 55, D = 10.4, WX = 14.8, WY = 17.2, F = 0.3, H = 3.3, T = 0.3, TOP = F + 2 * H; // main part, wing at the back, floor, storey, slab
const CONC = '#8f897c', DIM = '#777166', BLOCK = '#a09a8d', BRICK = '#8f6a55', RUST = '#7a4a30', WHITE = '#b5b0a2', BLACK = '#17181a';
const CLOTH = ['#b9483f', '#e6e2d8', '#3f6a9a', '#d9b04a', '#6d8f5a', '#cfd4da', '#7a4a78'];

/** One side of the frame, seen from outside, along x at y = 0: columns, slab edges and what fills the bays */
function side(k, len, n, seed) {
  const w = len / n, wallAt = 0.16, R = (i, j) => hash(seed * 31 + i * 7.3 + j * 113.7);
  for (let i = 0; i <= n; i++) { const x = Math.min(Math.max(i * w, 0.2), len - 0.2); k.air(0.85).box(x - 0.2, -0.04, -1.2, x + 0.2, 0.36, TOP, CONC, S.concrete, 'du'); }
  for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) {
    const a = i * w + 0.2, b = (i + 1) * w - 0.2, z = F + f * H, t = z + H - T, q = R(i, f), v = R(i, f + 5), y = wallAt, W = (x0, z0, x1, z1, col, m) => x1 > x0 && z1 > z0 && k.air(0.85).sheet(x0, z0, x1, z1, y, col, m, 0.8, 0.62);
    if (q < 0.17) { // open: a low wall of blocks, the bare room behind
      const h = f ? 0.9 : 0; if (h) { W(a, z, b, z + h, BLOCK, S.brick); k.air(0.8).flat(a, y, b, y + 0.2, z + h, BLOCK, S.concrete); } k.air(0.25).sheet(a, z, b, t, 3.6, DIM, S.brick, 0.3, 0.12); for (const x of [a, b]) k.air(0.3).side(y, z, 3.6, t, x, DIM, S.concrete, 0.45, 0.14); if (v < 0.6) k.air(0.3).box(a + 1, 1.4, z, a + 2.1, 2.2, z + 0.7, '#6a5a48', S.concrete, 'd');
      if (f && v > 0.35) { k.air(1).tube([[a, y - 0.1, t - 0.5], [(a + b) / 2, y - 0.1, t - 0.62], [b, y - 0.1, t - 0.5]], 0.008, 3, BLACK, S.metal); for (let c = 0; c < 6; c++) { const x = a + 0.35 + c * 0.75, e = hash(seed + i * 5 + c), s = 0.36 + 0.24 * e; if (e < 0.2 || x + s > b) continue; k.sheet(x, t - 1.15 - 0.4 * e, x + s, t - 0.58, y - 0.11, CLOTH[Math.floor(e * 6.99)], S.cloth); } } continue;
    }
    const [col, m] = q < 0.72 ? [BLOCK, S.brick] : q < 0.9 ? [BRICK, S.brick] : [WHITE, S.plaster], door = !f && v < 0.3, ww = door ? 0.95 : 1.1 + 0.9 * v, wh = door ? 2.05 : 1.15 + 0.25 * R(i, f + 9), x0 = a + (b - a - ww) * (0.25 + 0.5 * R(i, f + 12)), z0 = door ? z : z + 0.85, x1 = x0 + ww, z1 = z0 + wh;
    W(a, z, x0, t, col, m); W(x1, z, b, t, col, m); W(x0, z1, x1, t, col, m); W(x0, z, x1, z0, col, m); for (const x of [x0, x1]) k.air(0.5).side(y, z0, y + 0.18, z1, x, DIM, S.concrete); k.air(0.7).flat(x0, y, x1, y + 0.18, z0, DIM, S.concrete);
    if (door) k.air(0.7).sheet(x0, z0, x1, z1, y + 0.12, ['#5b4a3a', '#49606e', '#6d6f70'][Math.floor(v * 9.99)], S.metal); else if (v < 0.78) k.panes(x0, z0, x1, z1, y + 0.14, v < 0.5 ? 2 : 3, R(i, f + 3) < 0.4 ? 2 : 1, R(i, f + 4) < 0.55 ? '#e6e4de' : '#6d5a47'); else k.air(0.8).sheet(x0, z0, x1, z1, y + 0.1, v < 0.9 ? '#aebfc6' : '#75664f', S.metal); // film or a board instead of glass
    if (!door && v > 0.3 && v < 0.6) k.air(1).tube([[x1 + 0.35, y, z1 - 0.1], [x1 + 0.35, y - 0.35, z1 - 0.05], [x1 + 0.35, y - 0.38, z1 + 0.9 + v]], 0.06, 7, RUST, S.metal); // stove pipe
    if (v > 0.62 && v < 0.72) cooler(k, x1 + 0.6, y, z + 0.5, 0.75); if (R(i, f + 21) > 0.86) { const cx = x0 - 0.5, cz = z1; k.air(1).tube([[cx, y, cz], [cx, y - 0.35, cz + 0.1]], 0.02, 4, '#8c8f91', S.metal); const g = Array.from({ length: 13 }, (_, j) => [cx + Math.cos(j / 12 * 6.2832) * 0.38, y - 0.42 - 0.1 * Math.sin(j / 12 * 6.2832), cz + 0.12 + Math.sin(j / 12 * 6.2832) * 0.38]); for (let j = 0; j < 12; j++) k.quad([cx, y - 0.34, cz + 0.12], g[j], g[j + 1], g[j + 1], '#c9cbcc', S.metal); }
  }
}
export function shell() {
  const k = new Build(), box = (x0, y0, x1, y1, z0, z1, col = CONC, skip = '') => k.box(x0, y0, z0, x1, y1, z1, col, S.concrete, skip), nx = 9, ny = 2;
  // frame: slabs with bare edges, the rooms behind
  for (const [z, ao] of [[F, 0.75], [F + H, 0.7], [TOP, 0.85]]) { k.air(ao); const s = z === F ? 0 : 0.1, lo = z === F ? -1.2 : z - T; box(-s, -s, L + s, D + s, lo, z); box(-s, D + s, WX + s, WY + s, lo, z); }
  k.air(0.9).flat(-0.1, -0.1, L + 0.1, D + 0.1, TOP + 0.004, '#85806f', S.concrete); k.flat(-0.1, D + 0.1, WX + 0.1, WY + 0.1, TOP + 0.004, '#85806f', S.concrete); k.air(0.2).sheet(0.3, F, L - 0.3, TOP - T, D / 2, DIM, S.brick, 0.2, 0.12);
  for (const [x, y, len, n, a, s] of [[0, 0, L, nx, 0, 1], [L, 0, D, ny, Math.PI / 2, 2], [L, D, L - WX, 7, Math.PI, 3], [WX, D, WY - D, 1, Math.PI / 2, 4], [WX, WY, WX, 2, Math.PI, 5], [0, WY, WY, 3, -Math.PI / 2, 6]]) { k.at(x, y, 0, a); side(k, len, n, s); } k.at();
  // columns of the storey that was never built, with their bars
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const h = hash(i * 17 + j * 5 + 2), x = Math.min(Math.max((i * L) / nx, 0.2), L - 0.2), y = Math.min(Math.max((j * D) / ny, 0.2), D - 0.2), t = h < 0.35 ? 0 : 0.35 + 0.8 * h; if (t) { k.air(1); box(x - 0.2, y - 0.2, x + 0.2, y + 0.2, TOP, TOP + t, CONC, 'd'); } for (const [u, v] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) { const b = 0.5 + 0.6 * hash(i * 3 + j * 11 + u * 50 + v * 9), e = (hash(i + j * 7 + u * 31) - 0.5) * 0.5; k.tube([[x + u, y + v, TOP + t - 0.02], [x + u + e * 0.2, y + v, TOP + t + b * 0.6], [x + u + e, y + v + e * 0.4, TOP + t + b]], 0.012, 4, RUST, S.metal); } }
  // on the roof: old sheets against the rain, blocks to hold them, a tank
  k.air(0.95); for (const [x, y, w, d, c] of [[6.5, 1.2, 7.4, 4.1, '#7d8286'], [13.2, 1.6, 5.2, 3.6, '#8a6a52'], [31, 5.4, 9.2, 4.2, '#74797c'], [2, 11.2, 9.6, 4.8, '#80766a']]) { k.quad([x, y, TOP + 0.1], [x + w, y, TOP + 0.16], [x + w, y + d, TOP + 0.3], [x, y + d, TOP + 0.24], c, S.felt); for (let i = 0; i < 6; i++) box(x + 0.4 + (i * (w - 0.9)) / 5, y + (i % 2 ? 0.3 : d - 0.6), x + 0.8 + (i * (w - 0.9)) / 5, y + (i % 2 ? 0.5 : d - 0.4), TOP + 0.12, TOP + 0.42, BLOCK, 'd'); } k.tube([[46, 3, TOP], [46, 3, TOP + 1.25]], 0.62, 14, '#4f6d8a', S.metal); k.tube([[46, 3, TOP + 1.25], [46, 3, TOP + 1.38]], (t) => 0.62 * (1 - t) + 0.02, 14, '#46627d', S.metal);
  // stairs on the outside, rubble, weeds
  { const n = 18, x0 = L + 0.25, y0 = D + 0.2, zT = F + H; for (let i = 0; i < n; i++) { const y = y0 - 0.3 - i * 0.29, z = ((i + 1) / n) * zT; k.air(0.85); box(x0, y - 0.3, x0 + 1.15, y, z - 0.22, z, '#989184'); } for (const i of [5, 11, 17]) { const y = y0 - 0.45 - i * 0.29; box(x0 + 0.1, y - 0.12, x0 + 0.34, y + 0.12, -1, ((i + 1) / n) * zT - 0.2, CONC, 'du'); } k.air(1).tube([[x0 + 1.1, y0 - 0.4, 1.1], [x0 + 1.1, y0 - 0.3 - n * 0.29, zT + 0.95]], 0.022, 5, RUST, S.metal); for (let i = 1; i < n; i += 4) { const y = y0 - 0.4 - i * 0.29, z = ((i + 1) / n) * zT; k.tube([[x0 + 1.1, y, z], [x0 + 1.1, y, z + 0.92]], 0.016, 4, RUST, S.metal); } }
  for (let i = 0; i < 46; i++) { const u = hash(i * 7 + 1), v = hash(i * 13 + 4), s = 0.12 + 0.3 * hash(i * 3), x = 18 + u * 32, y = D + 0.7 + v * 2.6; k.air(0.8).at(x, y, 0, u * 6); k.box(-s, -s * 0.6, -0.3, s, s * 0.6, s * (0.5 + v), i % 3 ? CONC : BRICK, S.concrete, 'd'); } k.at();
  for (const [x, y, r] of [[21, 12.6, 0.9], [26, 11.7, 0.6], [39.5, 12.2, 0.8], [52, 12.5, 0.7], [-1.2, 5, 0.6], [-1, 14.4, 0.8], [8.6, -1, 0.5], [33.6, -0.9, 0.6]]) bush(k, x, y, 0, r, Math.round(x * 3 + y), ['#5d6f3c', '#6b7a45', '#53653a']);
  return { k, g: null };
}
export const SHELL_TOP = () => TOP + 0.4;
