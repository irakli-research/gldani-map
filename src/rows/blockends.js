// Home-made rooms at the ends of five nine-storey blocks: about 1990 steel frames as high as the house were set before the end walls, and the people who live there have filled them, each
// storey in its own way: rooms of brick and of blocks, balconies with washing, here and there nothing but the beams. Where they stand, how deep they are and which have a pale roof over
// them was seen on satellite pictures of 2021 to 2026. The end of block 63 follows a photograph in "Microrayon Living" (2009), looked at only; what fills the other four is assumed in its manner.
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const RUST = '#6b4f40', IRON = '#55504a', SLAB = '#8f8a80', DARK = '#3b3833', ZINC = '#c3c8c9', PVC = '#e6e6e2';
/** Walls of a room: colour, surface */
const R = { r: ['#93685a', S.brick], o: ['#a4705a', S.plaster], w: ['#bdb7aa', S.plaster], g: ['#a19c91', S.concrete], y: ['#b5a888', S.plaster], b: ['#97a3a2', S.metal] };
const CLOTH = ['#b9485a', '#e4e1da', '#4b6590', '#d9a9b8', '#3f7f78', '#dcd2b0'];
/** A window of n panes in a white frame */
const pane = (k, a, z, b, y, n = 1) => { k.sheet(a, z, b, z + 1.3, y - 0.02, PVC, S.metal); for (let i = 0; i < n; i++) { const w = (b - a) / n; k.sheet(a + i * w + 0.07, z + 0.08, a + (i + 1) * w - 0.07, z + 1.22, y - 0.03, '#3d474e', S.gloss); } };
/**
 * w: width along the wall, d: depth, H: height of the house, z: first floor over the ground, cells: one line for each storey from below, one word for each bay. A word: kind, then a number for what varies:
 * r o w g y b rooms; B balcony with bars, P with panels, C with washing; F beams alone; _ nothing. roof: bays with a pale roof over the last storey; foot: a low annex [x0, x1, depth, colour]
 */
const ends = ({ w, d, H, z = 1.2, cells, roof, foot = [] }) => (ground) => {
  const h = (H - z - 0.3) / cells.length;
  const k = opener(TEMKA, 0)(ground), n = cells[0].split(' ').length, W = w / n, top = z + cells.length * h, low = Math.min(k.here(0, -d), k.here(w, -d), k.here(0, 0), k.here(w, 0)) - 0.6;
  for (let i = 0; i <= n; i++) for (const y of [-d + 0.1, -0.25]) k.box(i * W - 0.1, y - 0.1, low, i * W + 0.1, y + 0.1, top, RUST, S.metal, 'du');
  cells.forEach((line, f) => {
    const z0 = z + f * h, z1 = z0 + h; for (const y of [-d + 0.02, -0.3]) k.box(-0.1, y, z0 - 0.22, w + 0.1, y + 0.14, z0, RUST, S.metal); for (const x of [0, w]) k.box(x - 0.07, -d, z0 - 0.22, x + 0.07, 0, z0, RUST, S.metal, 'rl');
    line.split(' ').forEach((word, i) => {
      const t = word[0], v = +(word[1] ?? 0), first = i === 0, last = i === n - 1; if (t === '_') return; const a = i * W, b = a + W;
      if (t === 'F') { for (let j = 1; j < 6; j++) k.box(a + (j * W) / 6 - 0.04, -d, z0 - 0.14, a + (j * W) / 6 + 0.04, 0, z0 - 0.04, IRON, S.metal, 'rl'); return; }
      const room = R[t], out = room ? [0, 0.7, 1.1][v % 3] : v % 2 ? 0.6 : 0.15, A = first ? a - (v > 2 ? 0.7 : 0.12) : a, B = last ? b + (v > 2 ? 0.7 : 0.12) : b, y = -d - out; k.box(A, y, z0 - 0.16, B, 0, z0, SLAB, S.concrete, 'l');
      if (room) {
        const [col, m] = room, m1 = A + (B - A) * 0.28, m2 = A + (B - A) * 0.72; k.box(A, y, z0, B, 0, z1 - 0.16, col, m, 'dl'); k.box(A - 0.06, y - 0.08, z1 - 0.18, B + 0.06, 0, z1 - 0.1, '#7f7c76', S.metal, 'l');
        if (v === 1 || v === 4) pane(k, (A + B) / 2 - 1.3, z0 + 0.85, (A + B) / 2 + 1.3, y, 3); else { pane(k, m1 - 0.75, z0 + 0.85, m1 + 0.75, y, 2); pane(k, m2 - 0.6, z0 + 0.85, m2 + 0.6, y, 2); }
        for (const [on, x, s] of [[first, A, -1], [last, B, 1]]) if (on) { const q = x + s * 0.02; k.side(-d * 0.62, z0 + 0.9, -d * 0.4, z0 + 2.1, q, PVC, S.metal); k.side(-d * 0.6, z0 + 0.98, -d * 0.42, z0 + 2.02, q + s * 0.01, '#3d474e', S.gloss); }
        return;
      }
      const rail = (c, p, q) => { if (t === 'P') k.box(p, y, z0 + 0.1, q, y + 0.05, z0 + 1, c, S.metal); else for (let x = p + 0.1; x < q; x += 0.42) k.box(x, y + 0.01, z0, x + 0.03, y + 0.04, z0 + 1, IRON, S.metal, 'dul'); };
      rail(v % 2 ? '#d5d0c4' : '#b98e55', A, (A + B) / 2); rail('#c9c8c2', (A + B) / 2, B); k.box(A, y, z0 + 1, B, y + 0.06, z0 + 1.06, IRON, S.metal);
      for (const [on, x] of [[first, A], [last, B]]) if (on) { k.box(x - 0.03, y, z0 + 1, x + 0.03, 0, z0 + 1.06, IRON, S.metal, 'rl'); k.side(y, z0 + 0.1, 0, z0 + 0.95, x, t === 'P' ? '#c9c8c2' : '#77726a', S.metal); }
      if (t === 'C') { const y1 = y + 0.3; let x = A + 0.5; for (let j = 0; x < B - 0.8; j++) { const l = 0.5 + ((j * 7 + f * 3) % 5) * 0.14, H = 0.7 + ((j * 5 + f) % 4) * 0.2; k.sheet(x, z0 + 2.2 - H, x + l, z0 + 2.2, y1, CLOTH[(j + f * 2 + i) % 6], S.plain); x += l + 0.12; } k.box(A, y1, z0 + 2.2, B, y1 + 0.02, z0 + 2.22, IRON, S.metal, 'du'); }
      if (v > 1) k.sheet(A + 0.1, z0, (A + B) / 2, z1 - 0.2, -d * 0.45, v > 2 ? '#8d6a55' : '#a7a297', v > 2 ? S.brick : S.plaster);
    });
  });
  // the roof of pale sheets, a little lower to the front
  for (const [a, b] of roof) { const x0 = a * W - 0.35, x1 = b * W + 0.35, y0 = -d - 0.5; k.quad([x0, y0, top + 0.12], [x1, y0, top + 0.12], [x1, 0.1, top + 0.5], [x0, 0.1, top + 0.5], ZINC, S.rib, [[0, 0], [x1 - x0, 0], [x1 - x0, d], [0, d]]); k.box(x0, y0, top - 0.05, x1, y0 + 0.06, top + 0.12, '#9da3a5', S.metal); for (const x of [x0, x1]) k.quad([x, y0, top - 0.05], [x, 0.1, top - 0.05], [x, 0.1, top + 0.5], [x, y0, top + 0.12], '#9da3a5', S.metal); k.quad([x0, y0, top - 0.04], [x0, 0.1, top - 0.04], [x1, 0.1, top - 0.04], [x1, y0, top - 0.04], DARK, S.metal); }
  for (const [x0, x1, e, c] of foot) { const [col, m] = R[c], g = Math.max(k.here(x0, -e), k.here(x1, -e)), t = g + 2.9, u = Math.min(k.here(x0, -e), k.here(x1, -e)) - 0.5; k.box(x0, -e, u, x1, 0, t, col, m, 'dl'); k.quad([x0 - 0.25, -e - 0.35, t], [x1 + 0.25, -e - 0.35, t], [x1 + 0.25, 0, t + 0.35], [x0 - 0.25, 0, t + 0.35], '#8c8a85', S.rib, [[0, 0], [x1 - x0, 0], [x1 - x0, e], [0, e]]); k.box(x0 - 0.25, -e - 0.35, t - 0.1, x1 + 0.25, -e - 0.3, t, '#6f6b65', S.metal); const c0 = (x0 + x1) / 2, r = Math.min(1.4, (x1 - x0) * 0.3); pane(k, c0 - r, g + 1.1, c0 + r, -e, 3); }
  return { k };
};
/** As on the photograph, from below: the low annex, washing, a white and a red room, a grey one beside bars, the curtain, brick with washing, panels, beams, and a room under the roof on the right */
export const end63 = ends({ w: 11, d: 6.6, H: 30.5, roof: [[1, 2]], foot: [[-3.4, 7.6, 7.9, 'g'], [7.6, 14, 8, 'o']], cells: ['_ _', 'C B', 'w o4', 'g B3', 'P1 _', 'r4 B1', 'P3 P3', 'F B2', 'F y'] });
export const end62 = ends({ w: 14.2, d: 6.8, H: 31.4, roof: [[0, 3]], foot: [[1, 9, 7.6, 'g']], cells: ['g _ y', 'B2 w1 r', 'g w3 C', 'r4 B3 w', 'P1 g y1', 'w C g3', 'B3 r1 P', '_ w B2', 'P1 g1 w'] });
export const end29 = ends({ w: 12.1, d: 8.4, H: 30.4, roof: [[0, 2]], foot: [[-0.5, 8, 9.6, 'w']], cells: ['g r', 'w C', 'B3 y1', 'r4 g', 'P1 w3', 'g B2', 'w1 r', 'C o1', 'y P3'] });
export const end26 = ends({ w: 6.6, d: 7, H: 30, roof: [[0, 1]], cells: ['g', 'r1', 'B3', 'w', 'C1', 'y4', 'g1', 'P3', 'w1'] });
export const end28 = ends({ w: 13.4, d: 6.5, H: 28.4, roof: [[0, 2]], foot: [[2, 11, 7.5, 'y']], cells: ['w g', 'B2 w1', 'y C', 'g4 P1', 'r B3', 'w1 g', 'P3 _', 'B y1', 'g1 P'] });
