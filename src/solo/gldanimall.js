// Gldani Mall between the two avenues: a box of travertine that stands out over two storeys of glass on slanted beams.
// The wall towards the car park and the one towards Khizanishvili street follow street photographs of June 2024 (heights, openings, windows, posters, beams, canopy).
// The blank wall towards the crossing with Akhmeteli street follows a panorama of August 2023 (Mapillary, CC BY-SA 4.0). The other sides stand behind shops and no open photograph shows them:
// there the same stone, windows and shop fronts are assumed, and the height of the older block on the roof is a guess.
// Axes: from the north-east corner of the wall towards the car park, x to the right as seen from there, y into the building, height above the pavement at the street corner.
import { S, Solo } from './tools.js';

export const MALL = { x: -91.5, y: -1326.1, a: 3.1176, z: 30.5 };
const STONE = '#a3998c', SHADE = '#8f8577', BEAM = '#8f7f6b', DARK = '#1f2226', FRAME = '#26282b', ROOF = '#6c6d6c', CONCRETE = '#a19581', OLD = '#a3927b';
/** Outline, counter-clockwise from the corner by the car park; 0 to 1 the wall towards the car park, 1 to 2 the one towards the street */
export const PLAN = [[0, 0], [20.81, 0], [20.94, 27.71], [-8.47, 57.11], [-46.06, 56.01], [-58.09, 44.72], [-29.32, 17], [-25.08, 15.4], [-9.1, 16.69], [2.02, 3.45]];
const FOOT = 3.2, SOLE = 7.2, SILL = 17.15, HEAD = 19.25, TOP = 20.9, LID = 20.05, IN = 1.8, IW = 2;
/** The older block on the roof, set back from both walls */
const BLOCK = [[1.5, 6.5], [13.6, 6.5], [15.2, 34], [-6, 47], [-36, 47], [-41, 40], [-19.5, 23.5], [-3.5, 21.5]], RIDGE = 26;

/** One of the two walls that were photographed: L long, n bays with a loggia each; wins: slits, up: posters [name, from, to] */
function face(k, A, B, n, slits, up, back) {
  const L = k.wall(A, B), p = L / n, t = 0.29; k.holed(0, SOLE, L, TOP, [...Array.from({ length: n }, (_, i) => [i * p + t, SILL, (i + 1) * p - t, HEAD]), ...slits.flatMap((x) => [[x, 8.2, x + 1.1, 11], [x, 12.25, x + 1.1, 15]])], 0, 0.95, STONE, S.course, SHADE);
  for (const x of slits) for (const [z0, z1] of [[8.2, 11], [12.25, 15]]) k.glaze(x, z0, x + 1.1, z1, 0.24, 1, 1, '#7d8f8c', S.coated);
  // the loggias: glass at the back, a wall between them here and there
  k.deep(1); for (let i = 0; i < n; i++) { const a = i * p + t, b = (i + 1) * p - t; k.sheet(a, SILL, b, HEAD, 2.6, '#5d5348', S.sand); k.glaze(a + 0.3, SILL, a + (b - a) * 0.56, HEAD - 0.3, 2.55, 2, 1, DARK, S.glassDark); k.glaze(a + (b - a) * 0.72, SILL, b - 0.2, HEAD - 0.3, 2.55, 1, 1, DARK, S.glassDark); k.quad([a, 0.95, SILL], [b, 0.95, SILL], [b, 2.6, SILL], [a, 2.6, SILL], '#8a7f70', S.sand); k.quad([a, 2.6, HEAD], [b, 2.6, HEAD], [b, 0.95, HEAD], [a, 0.95, HEAD], '#7b6e5f', S.plain); }
  for (const x of [t + 0.01, L - t - 0.01]) k.side(0.95, SILL, 2.6, HEAD, x, '#76695b', S.sand); k.deep();
  for (const [name, a, b] of up) { k.box(a, -0.28, 8.1, b, 0, 15.05, '#1e2024', S.metal, 'l'); k.picture(name, a + 0.06, 8.16, b - 0.06, 14.99, -0.28); }
  // underside, then the storeys behind the beams
  k.deep(1).quad([0, back, SOLE], [L, back, SOLE], [L, 0, SOLE], [0, 0, SOLE], SHADE, S.sand); k.box(0.02, 0.3, SOLE - 0.22, L - 0.02, 0.75, SOLE, SHADE, S.sand, 'u'); k.deep();
  // beams: down from the posts of the loggias to a foot in the middle of each bay
  for (let i = 0; i < n; i++) { const f = [(i + 0.5) * p, back - 0.12, FOOT - 0.05]; for (const s of [i * p + 0.3, (i + 1) * p - 0.3]) k.beam([s, 0.32, SOLE], f, 0.5, 0.46, BEAM, S.sand); k.box((i + 0.5) * p - 0.36, back - 0.42, FOOT - 0.42, (i + 0.5) * p + 0.36, back, FOOT + 0.1, SHADE, S.sand); }
  return { L, p };
}
/** The set-back storeys behind the beams: shop fronts below, a band of dark glass above, a pier at every foot of the beams */
function under(k, A, B, n, p, off, g, posters) {
  const L = k.wall(A, B), low = Math.min(g(...A), g(...B)) - 0.5, c = Array.from({ length: n }, (_, i) => (i + 0.5) * p - off).filter((x) => x > 0.2 && x < L - 0.2); k.deep(1); k.sheet(0, FOOT, L, SOLE, 0, SHADE, S.sand); k.sheet(0, low, L, 0.35, 0, SHADE, S.sand); const E = [0, ...c, L];
  for (let i = 0; i + 1 < E.length; i++) { const a = E[i] + (i ? 0.42 : 0.1), b = E[i + 1] - (i + 2 < E.length ? 0.42 : 0.1); if (b - a < 0.5) continue; const m = Math.max(1, Math.round((b - a) / 1.5)); k.glaze(a, 4.45, b, SOLE - 0.25, -0.03, Math.max(1, Math.round((b - a) / 1.9)), 1, DARK, S.glassDark); k.sheet(a, 0.3, b, FOOT, 0, '#1a1c1f', S.plain); k.glaze(a, 0.3, b, 2.35, -0.04, m, 1, '#3a3d40', S.shop);
    if (posters) { k.box(a, -0.16, 2.72, b, 0, FOOT, '#232427', S.metal); for (let j = 0; j < m; j++) if ((i + j) % 2) { const w = (b - a) / m; k.picture('shut', a + j * w + 0.1, 0.5, a + (j + 1) * w - 0.1, 2.3, -0.04); } }
    else for (let j = 0; j < m; j++) { const w = (b - a) / m; k.picture('sticker', a + j * w + 0.05, 2.35, a + (j + 1) * w - 0.05, FOOT - 0.08, -0.03); } }
  for (const x of c) k.box(x - 0.4, -0.3, low, x + 0.4, 0, SOLE, STONE, S.sand, 'ud'); k.deep(); return L;
}
export function gldanimall(ground) {
  const k = new Solo(ground), g = (x, y) => ground(x, y), [P0, P1, P2] = PLAN;
  const north = face(k, P0, P1, 4, [16.6], [['window', 2.9, 5.75], ['basket', 7.55, 10.45], ['stairs', 12.3, 15.15]], IN);
  k.wall(P0, P1); for (const d of [0.05, 0.1, 0.15]) k.sign('ring', 18.6, 9.72, 0, '#ffffff', { m: S.picture, d }); k.sign('gldaniMall', 17.95, 8.85, 0, '#b3202f', { thick: 0.14 });
  const west = face(k, P1, P2, 5, [4.6, 21.2], [['couple', 7.3, 10.85], ['letters', 11.8, 15.35], ['wave', 15.95, 19.55], ['faces', 23.95, 27.35]], IW);
  // corner of the set-back storeys
  const C = [P1[0] - IW, IN], D = [P2[0] - IW, P2[1]]; under(k, [0, IN], C, 4, north.p, 0, g, false); under(k, C, D, 5, west.p, IN, g, true);
  // the open ends of the box: stone down to the pavement
  k.wall([P0[0], IN], P0); k.sheet(0, g(0, 0) - 0.6, IN, SOLE, 0, STONE, S.course); k.wall(P2, D); k.sheet(0, g(...P2) - 0.8, IW, SOLE, 0, STONE, S.course); k.wall(D, P2); k.sheet(0, g(...P2) - 0.8, IW, SOLE, 0, SHADE, S.course); k.wall(P0, [0, IN]); k.sheet(0, g(0, 0) - 0.6, IN, SOLE, 0, SHADE, S.course);
  // the blank wall towards the crossing, seen on a panorama of August 2023, and the sides that no photograph shows
  { const [A, B] = [P2, PLAN[3]], L = k.wall(A, B); k.sheet(0, Math.min(g(...A), g(...B)) - 0.8, L, TOP, 0, STONE, S.course); k.box(5.2, -0.03, 0, 5.5, 0, TOP, '#c2b39d', S.sand, 'ud'); }
  for (let i = 3; i < PLAN.length; i++) { const A = PLAN[i], B = PLAN[(i + 1) % PLAN.length], L = k.wall(A, B), z = Math.min(g(...A), g(...B)) - 0.8, n = Math.floor((L - 3) / 5.4), p = n > 0 ? (L - 2) / n : 0, cut = Array.from({ length: Math.max(n, 0) }, (_, j) => 1 + (j + 0.5) * p - 0.55).flatMap((x) => [[x, 8.2, x + 1.1, 11], [x, 12.25, x + 1.1, 15]]); k.holed(0, z, L, TOP, cut, 0, 0.24, STONE, S.course, SHADE); for (const [a, b, c, e] of cut) k.glaze(a, b, c, e, 0.24, 1, 1, '#7d8f8c', S.coated); if (L > 20 && i < 6) for (let j = 0; j < n; j++) { const x = 1 + j * p + 0.5; k.box(x, -0.07, z + 0.9, x + p - 1, 0, z + 4.1, FRAME, S.metal, 'l'); k.glaze(x + 0.1, z + 1, x + p - 1.1, z + 4, -0.08, 3, 1, '#3a3d40', S.shop); } }
  // roof with its parapet, the older block with its cooling units
  k.at(); const R = PLAN.map((p, i) => { const a = PLAN[(i + PLAN.length - 1) % PLAN.length], b = PLAN[(i + 1) % PLAN.length], u = Math.hypot(p[0] - a[0], p[1] - a[1]), v = Math.hypot(b[0] - p[0], b[1] - p[1]), n = [-(p[1] - a[1]) / u, (p[0] - a[0]) / u], m = [-(b[1] - p[1]) / v, (b[0] - p[0]) / v], q = 0.35 / Math.max(1 + n[0] * m[0] + n[1] * m[1], 0.35); return [p[0] + (n[0] + m[0]) * q, p[1] + (n[1] + m[1]) * q]; });
  k.flat(R, LID, ROOF, S.roof); PLAN.forEach((p, i) => { const j = (i + 1) % PLAN.length, [a, b, c, d] = [p, PLAN[j], R[j], R[i]]; k.quad([...a, TOP], [...b, TOP], [...c, TOP], [...d, TOP], '#4d4b48', S.metal); k.quad([...c, LID], [...d, LID], [...d, TOP], [...c, TOP], SHADE, S.sand); });
  k.block(BLOCK, LID, RIDGE, OLD, S.concrete, '#5f605f', S.roof); BLOCK.forEach((A, i) => { const L = k.wall(A, BLOCK[(i + 1) % BLOCK.length]), n = Math.max(1, Math.floor(L / 3.9)), p = L / n; for (let j = 0; j < n; j++) { const x = (j + 0.5) * p; k.box(x - 0.72, -0.05, 22.6, x + 0.72, 0, 24.5, '#cfcdc6', S.metal, 'l'); k.glaze(x - 0.64, 22.68, x + 0.64, 24.42, -0.06, 1, 1, '#8b9296', S.glass); if ((i * 3 + j) % 2 === 0) { k.box(x + 0.95, -0.42, 23.3, x + 1.85, 0, 23.95, '#d5d6d3', S.metal); k.box(x + 1.1, -0.44, 23.36, x + 1.65, -0.42, 23.88, '#6b6e70', S.slat); } } k.box(-0.15, -0.18, RIDGE - 0.25, L + 0.15, 0.1, RIDGE + 0.1, '#4a4846', S.metal); });
  for (const [x, y, a] of [[-12, 52, 0], [-20, 52.5, 0], [-28, 52, 0], [-44, 45, 0.8], [17.5, 40, 0.8], [18.6, 22, 1.5], [18.4, 14, 1.5], [7, 4.4, 0]]) k.unit(x, y, LID, 3.4, 1.6, 1.7, a, 2);
  // the concrete canopy over the way down to the garage, with its sign
  { const b = g(9, -3), Q = [[0.6, 0], [4.2, -2.4], [11.3, -4.6], [14.6, -0.35], [14.6, 0]]; k.at(); k.hull(Q, b + 3.35, b + 5.85, CONCRETE, S.concrete); k.flat(Q, b + 5.85, '#7f786c', S.roof); k.deep(2); k.flat(Q, b + 3.35, '#5e574c', S.concrete); k.deep(); const L = k.wall(Q[2], Q[3]); k.sign('noentry', L * 0.62, b + 3.75, -0.03, '#ffffff', { m: S.picture, d: 0.03 }); k.at(); for (const [x, y] of [[9.6, -3.2], [4.6, -1.7]]) k.box(x - 0.2, y - 0.2, b - 0.6, x + 0.2, y + 0.2, b + 3.4, CONCRETE, S.concrete, 'ud'); }
  return { k };
}
const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
export const mallTop = (x, y) => (inside(BLOCK, x, y) ? RIDGE : TOP);
