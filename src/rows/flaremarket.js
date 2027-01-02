// The supermarket between Khizanishvili and Vekua streets, on Jabidze street: broad white panels that curl outwards at the top, tall glass between them, green edges.
// After three sources, all looked at only and none kept here: one photograph of the front (December 2023), the drawing published when the shop opened in December 2015, and
// photographs of its east end and back wall taken from a car in June 2024 (Mapillary, user mapilarria, CC BY-SA 4.0). The cameras were worked out, sizes measured on them.
// On the photographs: the panel with the name, the glass on both sides of it with the door, the east panel, the back wall of the east wing with its coolers, the white door, the duct.
// The line of light under the white band of that back wall: a photograph of May 2018 at night ("Gldani VII at night", Gaga.vaa, Wikimedia Commons, CC BY-SA 4.0).
// After the drawing alone: the other panels of the front, the narrow curled ribs, the green edges, the poles for flags. Assumed: the west and north walls, the roof, what is behind the glass.
// Names in plain letters, without the mark. Axes: x along the front from the west corner, y into the building, heights as on the map.
import { S } from './kit.js';
import { letters, opener } from './parts.js';
import { strip } from './southtowers.js';
import { JABIDZE } from './sheet.js';
import { here } from './upper.js';

const zero = 81, F = 81.2, L = 78.5, D = 28.8, WING = 51.7, DEEP = 13.6, BAY = 0.95, SEAM = 4.53, GLASS = 5.86, TIP = 6.66, BACK = 4.75, LOW = 80.2;
const WHITE = '#ecece8', EDGE = '#dedfda', FRAME = '#3e4548', GREEN = '#58a83c', GREY = '#a4a7a6', FASCIA = '#dfe1df', STEEL = '#b4b8b8', SLAB = '#9c9b95', LEAF = '#40543a', FROST = '#7c8688', MILK = '#c6cdcb';
/** The curve of a panel: upright up to the seam, then outwards; how far it stands before the glass at height z above the floor, and the same for the hollow side at the back */
const out = (z, curl = 0.57, base = 0.23) => -(base + 0.08 * Math.min(1, z / SEAM) + (z > SEAM ? curl * ((z - SEAM) / (TIP - SEAM)) ** 1.7 : 0));
const LEVELS = [LOW - F, SEAM, 4.98, 5.4, 5.8, 6.14, 6.42, TIP];

/** White panel from x0 to x1 with fine upright joints, its two sides, the hollow back over the edge of the roof and a dark strip of tin along the top */
function panel(k, x0, x1, { curl = 0.57, base = 0.23, col = WHITE, m = S.tall, thick = 0.2, levels = LEVELS } = {}) {
  const y = (z) => out(z, curl, base), top = levels.at(-1);
  for (let i = 0; i + 1 < levels.length; i++) {
    const [a, b] = [levels[i], levels[i + 1]], A = y(Math.max(a, 0)), B = y(b), za = F + a, zb = F + b; k.quad([x0, A, za], [x1, A, za], [x1, B, zb], [x0, B, zb], col, m, [[x0 * 2.4, 1], [x1 * 2.4, 1], [x1 * 2.4, 1.2], [x0 * 2.4, 1.2]]);
    const over = a >= 5.79, p = over ? A + thick : 0.02, q = b > 5.81 ? B + thick : 0.02; k.quad([x1, A, za], [x1, p, za], [x1, q, zb], [x1, B, zb], EDGE, S.metal); k.quad([x0, p, za], [x0, A, za], [x0, B, zb], [x0, q, zb], EDGE, S.metal);
    if (over) k.quad([x1, A + thick, za], [x0, A + thick, za], [x0, B + thick, zb], [x1, B + thick, zb], EDGE, S.metal);
  }
  const t = y(top); k.box(x0 - 0.02, t - 0.02, F + top, x1 + 0.02, t + thick + 0.02, F + top + 0.05, '#6a7073', S.metal, 'd'); k.sheet(x0, F + SEAM - 0.012, x1, F + SEAM + 0.012, y(SEAM) - 0.006, '#b9bbb8', S.plain);
}
/** Green edge that runs up a panel and curls with it */
const vein = (k, a, b, curl = 0.57, base = 0.23) => { const d = 0.07, P = LEVELS.filter((z) => z < TIP).concat(TIP - 0.06); for (let i = 0; i + 1 < P.length; i++) { const [p, q] = [P[i], P[i + 1]], A = out(Math.max(p, 0), curl, base), B = out(q, curl, base), za = F + p, zb = F + q; k.quad([a, A - d, za], [b, A - d, za], [b, B - d, zb], [a, B - d, zb], GREEN, S.metal); k.quad([b, A - d, za], [b, A, za], [b, B, zb], [b, B - d, zb], GREEN, S.metal); k.quad([a, A, za], [a, A - d, za], [a, B - d, zb], [a, B, zb], GREEN, S.metal); } };
/** What one sees through the lowest glass: pale walls and green ones, shelves with goods, trolleys, the floor. Made up, but for its colours */
const indoors = (k, x0, n, z0, z1) => k.board(x0, z0, x0 + n * BAY, z1, 0, { g: '#a58d69', d: 0.004, px: 84, name: `indoors${n}`, draw: (p) => {
  const w = 1 / n; p.rect(0, 0, 1, 0.07, '#d8cfb4').rect(0, 0.8, 1, 0.2, '#6d5d43').fade(0, 0.8, 1, 0.2, '#8c7855', '#4e4433'); for (let i = 0; i < n; i++) {
    const x = i * w, t = (i * 3 + n) % 8; if (t === 0 || t === 5) p.rect(x + w * 0.1, 0.07, w * 0.75, 0.74, '#4e7a33').rect(x + w * 0.2, 0.2, w * 0.5, 0.22, '#c9b48a'); else if (t < 4) { p.rect(x + w * 0.06, 0.2, w * 0.9, 0.62, '#5a4a38'); for (let j = 0; j < 6; j++) for (let u = 0; u < 15; u++) p.rect(x + w * (0.08 + u * 0.058), 0.215 + j * 0.1 + 0.03 * p.rnd(), w * 0.05, 0.075, ['#96604f', '#b09a62', '#6b7a50', '#b7b09c', '#75583f', '#5f717a'][Math.floor(p.rnd() * 6)]); }
    else { p.rect(x + w * 0.04, 0.16, w * 0.92, 0.13, '#8a7450'); for (let u = 0; u < 4; u++) p.poly([[x + w * (0.12 + u * 0.12), 0.6], [x + w * (0.52 + u * 0.12), 0.6], [x + w * (0.48 + u * 0.12), 0.8], [x + w * (0.18 + u * 0.12), 0.8]], u % 2 ? '#3a403d' : '#2c3230').line([[x + w * (0.18 + u * 0.12), 0.8], [x + w * (0.16 + u * 0.12), 0.88], [x + w * (0.5 + u * 0.12), 0.88]], '#2a2f2d', 0.012); } }
  p.rect(0, 0, 1, 1, 'rgba(28,34,36,0.36)').fade(0, 0, 1, 0.45, 'rgba(150,165,170,0.22)', 'rgba(150,165,170,0)'); } });
/** Tall glass in n bays: clear below, milky above, grey at the top; dark: seen from outside it only mirrors; open: bays that are clear up to the second bar */
function curtain(k, x0, n, { dark = false, open = [] } = {}) {
  const x1 = x0 + n * BAY, z = [F + 0.1, F + 2.02, F + 3.86, F + GLASS];
  if (dark) { for (const [i, c] of ['#3b4143', '#464d4f', '#50585a'].entries()) k.glaze(x0, z[i], x1, z[i + 1], 0, n, 1, c, S.glass); }
  else { indoors(k, x0, n, z[0], z[1]); k.sheet(x0, z[2], x1, z[3], 0, FROST, S.gloss); const C = [0, ...open, n]; for (let i = 0; i < C.length; i += 2) if (C[i + 1] > C[i]) k.sheet(x0 + C[i] * BAY, z[1], x0 + C[i + 1] * BAY, z[2], 0, MILK, S.gloss); if (open.length) { const [a, b] = open.map((i) => x0 + i * BAY); k.sheet(a, z[1], b, z[2], 0, '#6e6a60', S.gloss); for (let i = 0; i < 7; i++) k.box(a + 0.1 + (i % 3) * 0.12, -0.02, z[1] + 0.2 + i * 0.24, b - 0.1 - (i % 2) * 0.3, 0, z[1] + 0.235 + i * 0.24, '#f6f3e6', S.lamp, 'l'); } }
  for (let i = 0; i <= n; i++) k.box(x0 + i * BAY - 0.035, -0.1, F, x0 + i * BAY + 0.035, 0, F + GLASS, FRAME, S.metal, 'lud'); for (const h of [2.02, 3.86]) k.box(x0, -0.1, F + h - 0.035, x1, 0, F + h + 0.035, FRAME, S.metal, 'lbf');
  k.box(x0, -0.12, F + GLASS - 0.08, x1, 0.02, F + GLASS + 0.02, FRAME, S.metal, 'lbf'); k.box(x0, -0.12, LOW, x1, 0, F + 0.1, '#6f7474', S.concrete, 'ldbf');
}
/** Back wall w long: grey render, a white band along its top, white joints at J, coolers at [x, height, how many over each other] */
function rear(k, w, J, C = []) {
  k.sheet(0, LOW, w, F + 3.3, 0, GREY, S.plaster); k.box(0, -0.1, F + 3.25, w, 0.25, F + BACK, FASCIA, S.long, 'bf'); k.sheet(0, F + 3.2, w, F + 3.26, -0.06, '#6f7475', S.metal);
  for (const x of J) k.box(x - 0.06, -0.09, LOW, x + 0.06, 0, F + 3.25, '#cfd1ce', S.metal, 'lud'); for (const [x, z, n = 1] of C) for (let i = 0; i < n; i++) k.cooler(x, F + z - i * 0.68, 0.02);
}
/** Tub of cast concrete with eight sides, a small conifer and shrubs round it */
function tub(k, x, y, turn) {
  const z = here(k, x, y), dome = (a, b, r, h, c) => { const P = [0, 0.3, 0.6, 0.85, 1]; k.tube(P.map((t) => [a, b, z + 0.48 + h * t]), (t) => r * Math.sqrt(Math.max(0.02, 1 - t * t)), 7, c, S.hedge); }, ring = (r) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.785 + 0.39) * r, y + Math.sin(i * 0.785 + 0.39) * r]);
  k.pole(x, y, z - 0.05, z + 0.34, 0.31, 0.43, 8, '#b9b3a6', S.concrete); k.pole(x, y, z + 0.34, z + 0.54, 0.43, 0.4, 8, '#c0baad', S.concrete); k.flat(ring(0.4), z + 0.53, '#4a3f33', S.plain);
  for (const [r, a, b] of [[0.23, 0.5, 0.92], [0.17, 0.74, 1.14], [0.1, 0.96, 1.42]]) k.tube([[x, y, z + a], [x, y, z + b]], (t) => r * (1 - t) + 0.015, 8, LEAF, S.hedge); for (let i = 0; i < 6; i++) { const a = turn + i * 1.047; dome(x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3, 0.15, 0.13 + 0.07 * (i % 3), i % 3 ? LEAF : '#5f6a40'); }
}
/** Litter bin of upright wooden slats in a dark frame */
function slatbin(k, x, y) {
  const z = here(k, x, y), r = 0.2, o = [...k.o], DARK = '#2c2a28', WOOD = '#99532f'; for (const [i, [a, b]] of [[-r, -r], [r, -r], [r, r], [-r, r]].entries()) { k.at0(o, x + a, y + b, (i * Math.PI) / 2); const w = 2 * r; for (let j = 0; j < 4; j++) k.sheet(0.02 + (j * (w - 0.04)) / 4 + 0.008, z - 0.03, 0.02 + ((j + 1) * (w - 0.04)) / 4 - 0.008, z + 0.68, -0.008, WOOD, S.metal); k.sheet(0, z - 0.05, w, z + 0.7, 0, DARK, S.plain); k.sheet(0.1, z + 0.5, w - 0.1, z + 0.63, -0.012, '#1b1a19', S.plain); k.box(-0.02, -0.02, z - 0.05, 0.025, 0.025, z + 0.72, DARK, S.metal, 'd'); }
  k.o = o; k.box(x - r - 0.02, y - r - 0.02, z + 0.7, x + r + 0.02, y + r + 0.02, z + 0.75, '#4a4642', S.metal);
}
/** White camera on an arm */
const eye = (k, x, z, y = -0.3) => { k.box(x - 0.05, y - 0.07, z - 0.03, x + 0.05, y, z + 0.06, '#e6e7e4', S.metal); k.box(x - 0.26, y - 0.17, z - 0.05, x - 0.02, y - 0.07, z + 0.05, '#e6e7e4', S.metal); k.box(x - 0.28, y - 0.16, z - 0.04, x - 0.26, y - 0.08, z + 0.04, '#1d1f20', S.gloss); };

export function flaremarket(ground) {
  const k = opener(JABIDZE, zero)(ground);
  // the front from west to east: end panel, dark glass, the panel with the name, glass with the door, panel, the longest glass, two curled ribs, corner panel
  panel(k, 0, 10.65); vein(k, 9.75, 9.95); curtain(k, 10.65, 15, { dark: true }); panel(k, 24.9, 42.9); curtain(k, 42.9, 8, { open: [3, 5] }); panel(k, 50.5, 58); vein(k, 57.1, 57.32); curtain(k, 58, 14);
  for (const x of [71.4, 72.2]) { panel(k, x, x + 0.7, { curl: 1.05, base: 0.32, m: S.metal, thick: 0.12 }); vein(k, x + 0.02, x + 0.26, 1.05, 0.32); } k.sheet(71.3, LOW, 73, F + GLASS, 0, '#2f3639', S.metal); panel(k, 73, L);
  letters(k, 'ფრესკო', 30.8, F + 3.08, 34.2, F + 4, -0.3, '#44ad42', { thick: 0.05 }); letters(k, 'FRESCO', 35.1, F + 3.24, 37.9, F + 3.86, -0.3, '#44ad42', { thick: 0.05 }); letters(k, '24/7', 38.4, F + 3.24, 40, F + 3.86, -0.3, '#b4babb', { thick: 0.04 }); eye(k, 42.7, F + 2.5, -0.24); eye(k, 50.9, F + 4.1); eye(k, 50.8, F + 2.75, -0.27);
  // sheet of glass on two rods over the door, mat
  { const a = 45.4, b = 48, z = F + 2.24; k.box(a, -1.15, z, b, -1.12, z + 0.03, '#8e9c9c', S.metal); for (const x of [a, b - 0.02]) k.box(x, -1.15, z, x + 0.02, -0.1, z + 0.025, '#8e9c9c', S.metal); for (const x of [a + 0.25, b - 0.25]) k.tube([[x, -1.05, z + 0.02], [x, -0.06, z + 0.85]], 0.014, 4, STEEL, S.metal); k.box(45.9, -0.13, F + 0.95, 45.94, -0.17, F + 1.35, STEEL, S.metal); k.box(47.5, -0.13, F + 0.95, 47.54, -0.17, F + 1.35, STEEL, S.metal); }
  // raised pavement along the front, tubs and bins before it
  { const n = 10, e = -1.5, X = (i) => (L * i) / n, Z = (i, y) => k.ground(X(i), y) + 0.15; for (let i = 0; i < n; i++) { const [a, b, p, q, r, s] = [X(i), X(i + 1), Z(i, e), Z(i + 1, e), Z(i, 0), Z(i + 1, 0)]; k.quad([a, e, p], [b, e, q], [b, 0, s], [a, 0, r], SLAB, S.square, [[a * 2, 0], [b * 2, 0], [b * 2, 4], [a * 2, 4]]); k.quad([a, e, p - 0.5], [b, e, q - 0.5], [b, e, q + 0.004], [a, e, p + 0.004], '#b4b1a8', S.concrete); }
    k.quad([0, 0, Z(0, 0) - 0.5], [0, e, Z(0, e) - 0.5], [0, e, Z(0, e)], [0, 0, Z(0, 0)], '#b4b1a8', S.concrete); k.quad([L, e, Z(n, e) - 0.5], [L, 0, Z(n, 0) - 0.5], [L, 0, Z(n, 0)], [L, e, Z(n, e)], '#b4b1a8', S.concrete); k.box(46.1, -1.35, F - 0.1, 47.3, -0.45, k.ground(46.7, -1) + 0.17, '#5b5e5e', S.metal, 'd'); }
  for (const [i, [x, y]] of [[32.9, -2.6], [35.9, -2.6], [39.1, -2.3], [42.6, -2.25], [50, -2.2]].entries()) tub(k, x, y, i * 0.7); slatbin(k, 45.8, -2.1); slatbin(k, 48.9, -2.05);
  // east end: glass, then a panel
  k.wall([L, 0], [L, DEEP]); curtain(k, 0, 6); panel(k, 5.7, DEEP); k.sheet(9.62, F + 0.2, 9.66, F + SEAM, -0.32, '#c4c6c3', S.plain); k.at();
  // back of the east wing: coolers, a wide white door, a truck's platform in the corner
  k.wall([L, DEEP], [WING, DEEP]); rear(k, L - WING, [1.7, 9.6, 16], [[2.6, 2.62, 2], [6, 1.85], [8.6, 2.3], [11.8, 1.9]]); k.box(16.3, -0.06, LOW, 22.9, 0, F + 3.2, '#e7e9e8', S.metal, 'ld'); for (const [a, b] of [[0.3, 9.4], [9.8, 15.8]]) k.box(a, -0.16, F + 3.17, b, -0.1, F + 3.23, '#e9edf6', S.lamp, 'l'); k.at();
  k.wall([WING, DEEP], [WING, D]); rear(k, D - DEEP, [7.4]); k.sheet(1.6, F + 0.9, 5.2, F + 3.05, -0.012, '#2a3036', S.metal); k.box(1.4, -0.12, F + 3.05, 5.4, 0, F + 3.18, STEEL, S.metal, 'l'); k.box(0.2, -3.2, LOW, 6, 0, F + 0.9, '#8f918d', S.concrete, 'ld'); k.at();
  k.tube([[42, DEEP + 1.6, F + 5.25], [WING - 0.4, DEEP + 1.6, F + 5.25], [WING + 0.42, DEEP + 1.6, F + 5.1], [WING + 0.62, DEEP + 1.6, F + 4.5], [WING + 0.62, DEEP + 1.6, F + 3.35]], 0.42, 10, STEEL, S.metal);
  // north and west walls
  k.wall([WING, D], [0, D]); rear(k, WING, [6.5, 13, 19.5, 26, 32.5, 39, 45.5], [[10, 2.4], [22, 2.4, 2]]); for (const [a, b] of [[14.6, 18], [40.6, 41.8]]) k.box(a, -0.05, LOW, b, 0, F + 2.9, '#7c8486', S.slat, 'ld'); k.at();
  k.wall([0, D], [0, 0]); k.sheet(0, LOW, D, F + 3.3, 0, '#d9dad6', S.rib, [[0, 0], [D, 0], [D, 4], [0, 4]]); k.box(0, -0.1, F + 3.25, D, 0.25, F + BACK, FASCIA, S.long, 'bf'); k.at();
  // roofs: the high edge behind the glass, the low flat roof with its machines
  k.box(0.02, 0.03, F + 4.2, L - 0.02, 1.15, F + GLASS, FASCIA, S.metal, 'dr'); k.box(L - 1.15, 1.15, F + 4.2, L - 0.02, DEEP - 0.02, F + GLASS, FASCIA, S.metal, 'df'); const z = F + 4.4; k.flat([[0.2, 1], [L - 1, 1], [L - 1, DEEP - 0.2], [WING - 0.2, DEEP - 0.2], [WING - 0.2, D - 0.2], [0.2, D - 0.2]], z, '#8a8983', S.roof);
  for (const [x, y, w] of [[8, 9, 2.4], [15, 18, 3.2], [24, 12, 2.4], [31, 20, 3.2], [38, 9, 2.4], [58, 6.5, 2.4], [66, 8, 2.4]]) k.unit(x, y, z, w, 1.6, 1.15, 0, w > 3 ? 2 : 1); k.at();
  // three poles for flags on the other side of the drive
  for (const x of [71.9, 72.9, 73.9]) { const y = -12.1, g = k.ground(x, y); k.pole(x, y, g - 0.2, g + 0.25, 0.09, 0.09, 8, '#8e9292', S.metal); k.pole(x, y, g + 0.25, g + 8.6, 0.055, 0.035, 8, '#c6c9c8', S.metal); k.pole(x, y, g + 8.6, g + 8.72, 0.06, 0.02, 7, '#d8d9d7', S.metal); }
  return { k };
}
export const flareTop = () => F + TIP + 0.05 - zero;
