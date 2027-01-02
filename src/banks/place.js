// The earth beside the two avenues. The heights from satellites know the hills behind Khizanishvili and Vekua streets, but smooth away what
// a passer-by sees first: a wall of concrete about as high as a table along the pavement, a grassy slope of three to four metres above it, and stairs
// that lead up to the blocks. Where a wall or a slope begins and ends, and how high it is, was read off street photographs (KartaView, June 2024);
// stairs stand where OpenStreetMap or the photographs have them. Heights are judged by eye, to about half a metre.
import { clamp, smooth } from '../util.js';
import { LAWN } from './lawn.js';
import { MOUTH } from './mouth.js';
import { TERRACE } from './terrace.js';
import { YARD } from './yard.js';

/** Length of a stretch in which the foot of a wall runs straight; a flight of stairs takes the place of one */
export const ROW = 2.5;
/** Foot of the walls at the back of the pavements, [y, x], and to which side the ground rises */
const FOOT = {
  west: { s: -1, line: [[-1080, -133], [-1062.5, -132.9], [-930, -131.9], [-780, -130.1], [-740, -130.1], [-670, -130.4], [-640, -130.4], [-570, -129.5], [-420, -127.4], [-380, -126.8], [-340, -125.6], [-300, -125.9], [-262.5, -126.5], [-245, -125.2], [-222.5, -120.8], [-200, -111.2], [-165, -95.4], [-147.5, -87.2]] },
  inner: { s: 1, line: [[-880, -113.6], [-780, -111.5], [-760, -111.8], [-650, -112.6], [-575, -111.4], [-530, -109.3], [-260, -105.7]] },
  east: { s: 1, line: [[-1130, -5.2], [-920, -3.4], [-860, -2.4], [-800, -1.8], [-670, 3.1], [-650, 4.1], [-440, 3.3], [-400, 2.7], [-350, 3], [-290, 1.6]] },
  middle: { s: -1, line: [[-760, -20.1], [-700, -17.9], [-650, -16.4], [-400, -15], [-290, -16]] },
  // the wall of concrete blocks north of the coffee house, on the bend of Khizanishvili street (src/rows/bend.js)
  bend: { s: -1, line: [[-85, -55.5], [-45.4, -35.4], [12.5, -6.05]] },
  // Vekua street between the 4th and the 7th microdistrict
  hillwest: { s: -1, line: [[655, 284.3], [675, 285.2], [725, 284.6], [730, 284], [762.5, 284], [770, 284.6], [805, 285], [817.5, 286], [905, 286]] },
  hilleast: { s: 1, line: [[490, 307], [535, 306.5], [560, 308], [590, 310], [627.5, 304.8], [672.5, 305.4], [675, 306.6], [695, 306.6], [697.5, 306.3], [700, 306.3], [702.5, 306], [740, 306], [742.5, 304.7], [757.5, 304.7], [767.5, 306.2], [785, 306], [797.5, 304], [812.5, 304], [822.5, 305.5], [830, 306], [880, 303.6], [907.5, 303.4], [930, 304.5], [960, 306.5]] },
};
/** at: the line of its foot; y: from, to; ends: metres over which it rises at both ends; wall: height of the wall, up: of the slope above it, run: how far the slope reaches back,
 *  knots: [y, wall, up, run, straight] where one bank changes along the street from one kind to another, in between it goes evenly from the one to the next; straight: 1 where a slope without a wall rises evenly from its foot, as beside stairs that lie on the grass;
 *  back: where the raised ground begins to sink again and where it has met the map's own heights; stairs: where flights lead up; cut: [from, to, depth] of a place dug into the slope at the height of the street; dry: how yellow the grass is in summer */
export const BANKS = [
  { at: 'west', y: [-1080, -957.5], ends: [2.5, 5], wall: 1, up: 3.6, run: 13, stairs: [-1021, -971] },
  { at: 'west', y: [-890, -670], ends: [5, 4], wall: 1.2, up: 3.8, run: 12, stairs: [-831, -774.7], cut: [[-862.5, -840, 12]] },
  { at: 'west', y: [-650, -572.5], ends: [5, 3], wall: 1.1, up: 3.4, run: 11, stairs: [-576] },
  { at: 'west', y: [-527.5, -420], ends: [7, 3], wall: 1, up: 3.4, run: 11, stairs: [-477.4] },
  // a kiosk stands in a place dug into this one; beyond y -195 the wall gets lower and lower towards the side street
  { at: 'west', y: [-317.5, -147.5], ends: [6, 9], stairs: [-253.7], cut: [[-250, -237.5, 2.5]], knots: [[-317.5, 1, 3.2, 13], [-195, 1, 3.2, 13], [-172.5, 0.6, 3.2, 13], [-155, 0.4, 2.4, 12], [-147.5, 0.3, 0.8, 8]] },
  { at: 'bend', y: [-85, 12.5], ends: [2.5, 15], back: [7, 18], knots: [[-85, 3.45, 0.3, 4], [-77.5, 3.4, 0.4, 4], [-75, 3.75, 0.4, 4], [-60, 3.35, 0.4, 4], [-52.5, 3.35, 0.5, 4], [-45, 3.1, 0.5, 4], [-30, 2.6, 0.6, 4.5], [-15, 2.3, 0.8, 5], [0, 1.8, 1, 5], [12.5, 1.2, 1, 5]] },
  { at: 'inner', y: [-735, -577.5], ends: [9, 5], wall: 1, up: 0.5, run: 6, back: [9, 24] },
  // the yard before the painted building lies level some seven metres above Vekua street and five above Khizanishvili street (aerial photograph of 1987): its two edges; to the south it sinks
  { at: 'inner', y: [-450, -382.5], ends: [5, 0.5], back: [20, 40], knots: [[-450, 0.8, 0.2, 4], [-437.5, 0.8, 1.2, 6], [-415, 0.8, 3.9, 9], [-382.5, 0.8, 3.9, 9]] },
  { at: 'east', y: [-844.5, -690], ends: [0.4, 2], wall: 1.05, up: 3.6, run: 12, stairs: [-842.5, -757] },
  { at: 'east', y: [-647.5, -447.5], ends: [3, 4], wall: 1.1, up: 3.4, run: 12, stairs: [-515.4] },
  { at: 'east', y: [-347.5, -252.5], ends: [6, 10], wall: 0, up: 1.6, run: 14 },
  { at: 'middle', y: [-687.5, -590], ends: [7, 10], wall: 0, up: 2.4, run: 12, back: [16, 42] },
  { at: 'middle', y: [-535, -365], ends: [4, 4], back: [13, 40], stairs: [-503.7], knots: [[-535, 1.2, 2.6, 9], [-462.5, 1.2, 2.6, 9], [-445, 1.2, 3.6, 10], [-430, 1.2, 4.8, 13], [-415, 1.2, 5.6, 15], [-365, 1.2, 5.6, 15]] },
  // earth above a yard, a parapet with trees behind it, a tall wall of concrete in layers, a bank under pines
  { at: 'hillwest', y: [657.5, 805], ends: [2.5, 9], back: [12, 34], knots: [[657.5, 0, 2.4, 4], [672.5, 0, 2.1, 5], [675, 0.95, 1.2, 5.5], [725, 0.95, 1.3, 5.5], [727.5, 5.2, 0.3, 6], [737.5, 5.95, 0.3, 6], [750, 5.95, 0.3, 6], [760, 5.4, 0.4, 6], [762.5, 4.4, 0.8, 6], [765, 0, 2.9, 4.5], [805, 0, 2.9, 5]] },
  { at: 'hillwest', y: [817.5, 905], ends: [7, 8], back: [30, 46], knots: [[817.5, 0, 3.4, 8], [837.5, 0, 3.6, 8], [840, 1.4, 2.2, 8], [862.5, 1.4, 2.3, 8], [865, 0, 3.7, 8], [890, 0, 3.6, 8], [905, 0, 2.9, 8]] },
  { at: 'hilleast', y: [492.5, 590], ends: [5, 5], wall: 0.75, up: 1.1, run: 7, back: [7.5, 14], stairs: [515, 551] },
  // earth under trees, a wall of slabs by the footbridge, a tall one under ivy, grass up to the tower, terraces before the houses; stairs beside the wall, between the wall and the tyre shop, over the grass to the tower
  { at: 'hilleast', y: [627.5, 957.5], ends: [9, 8], back: [30, 62], stairs: [671, 699, 749], cut: [[700, 707.5, 8]], knots: [[627.5, 0, 2, 8], [667.5, 0, 2.5, 8], [670, 0, 2.5, 5, 1], [672.5, 0, 2.5, 5, 1], [675, 3, 0.4, 5], [710, 3.1, 0.5, 5], [712.5, 4.5, 0.3, 5], [732.5, 4.5, 0.3, 5], [735, 3.8, 0.4, 5], [740, 3.8, 0.4, 5], [742.5, 0, 3.4, 6.8, 1], [757.5, 0, 3.4, 6.8, 1], [762.5, 0, 3.7, 9], [785, 0, 3.6, 9], [795, 0.5, 1.4, 4], [812.5, 0.5, 1.1, 3], [817.5, 0, 3.1, 9], [875, 0, 2.9, 9], [885, 0, 1.4, 3], [907.5, 0, 1.4, 3], [915, 0, 1.3, 7], [957.5, 0, 1.3, 7]] },
].map((b) => ({ back: [42, 78], stairs: [], cut: [], dry: { west: 1, inner: 0.6, east: 0.4, middle: 0.35, bend: 0.5, hillwest: 0.45, hilleast: 0.35 }[b.at], ...b, ...(b.knots && { run: Math.max(...b.knots.map((k) => k[3])) }), ...FOOT[b.at] }));

/** Grounds given point by point: the terrace at the footbridge, which has walls of its own (rows/crest.js), the lawn before the police building, the side street at the foot of a hill and the yard between the avenues, which are laid over banks (`after`). around: x and y of where buildings feel them */
const FIELDS = [TERRACE, LAWN, MOUTH, YARD];
/** All places where the ground is laid out cell by cell */
export const SITES = [...BANKS, ...FIELDS];

/** Where the foot of a bank is at y */
export function foot({ line }, y) { let i = 1; while (i < line.length - 1 && y > line[i][0]) i++; const [a, b] = [line[i - 1], line[i]]; return a[1] + (b[1] - a[1]) * clamp((y - a[0]) / (b[0] - a[0])); }
/** Height of the wall and of the slope above it, and how far the slope reaches back, at y */
export function form(b, y) { const K = b.knots; if (!K) return b; let i = 1; while (i < K.length - 1 && y > K[i][0]) i++; const [p, q] = [K[i - 1], K[i]], u = clamp((y - p[0]) / (q[0] - p[0])), [wall, up, run, even] = [1, 2, 3, 4].map((e) => (p[e] ?? 0) + ((q[e] ?? 0) - (p[e] ?? 0)) * u); return { wall, up, run, even }; }
/** How far a bank has risen at y, from 0 at its ends to 1 */
export const share = (b, y) => smooth(b.y[0], b.y[0] + b.ends[0], y) * (1 - smooth(b.y[1] - b.ends[1], b.y[1], y));
/** Height above the street t metres behind the foot */
const slope = (b, t) => { const u = clamp(t / b.run); const v = smooth(0, 1, u); return b.wall + b.up * (b.wall ? 1 - (1 - u) ** 1.6 : v + (u - v) * (b.even || 0)); };
/** The same on a flight of stairs: 1 up for 2 along, until it meets the slope */
export const STEP = [0.32, 0.16];
const flight = (b, t) => Math.min(Math.max((t * STEP[1]) / STEP[0] - 0.05, 0), slope(b, t));
/** Number of its steps, on a bank that has risen by the share f */
export const steps = (b, f = 1) => { let n = 1; while (n * STEP[1] < f * Math.min(slope(b, n * STEP[0]) + 0.02, b.wall + b.up - 0.03)) n++; return n; };
/** Metres to add to the map's own height. n: how much that has risen since the foot; stair: on a flight of stairs */
const lift = (b, y, t, n, stair) => (t < 0 || t > b.back[1] ? 0 : share(b, y) * Math.max((stair ? flight : slope)(form(b, y), t) - n, 0) * (1 - smooth(b.back[0], b.back[1], t)));

/** Builds the banks into the heights z of the terrain. Close to the walls the grid of 10 m is too coarse: there the ground follows the banks themselves, cell by cell (`on`), and form.js draws it */
export function shape(z, bin, { nx, ny, x0, y0, D }) {
  const born = z.slice(); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) for (const f of FIELDS) z[j * nx + i] += f.raised(x0 + i * D, y0 + j * D, z[j * nx + i]);
  const flat = z.slice(), on = new Uint8Array(z.length), mix = (Z, x, y) => { const u = clamp((x - x0) / D, 0, nx - 1.001), v = clamp((y - y0) / D, 0, ny - 1.001), i = u | 0, j = v | 0, a = u - i, c = v - j, k = j * nx + i; return (Z[k] * (1 - a) + Z[k + 1] * a) * (1 - c) + (Z[k + nx] * (1 - a) + Z[k + nx + 1] * a) * c; }, nat = (x, y) => mix(flat, x, y), old = (x, y) => mix(born, x, y), fields = new Map(FIELDS.map((f) => [f, f.laid(old, (x, y) => hill(x, y))]));
  const row = (y) => Math.floor((y - y0) / ROW + 1e-6), rows = SITES.map((b) => ({ stairs: new Set(b.stairs.map(row)), cut: b.cut.map(([a, c, deep]) => [row(a), row(c), deep]) }));
  /** What a row of a bank has: a flight of stairs, a place dug into it */
  const has = (q, r) => ({ stair: rows[q].stairs.has(r), deep: rows[q].cut.find(([a, c]) => r >= a && r < c)?.[2] || 0 });
  /** Height at a spot of bank q as it is in row r; low: in front of the wall, or in the place dug into the slope */
  const height = (q, r, x, y, low) => { const b = SITES[q], n = nat(x, y); if (fields.has(b)) return fields.get(b)(x, y, low); if (low) return n; const f = foot(b, y); return n + lift(b, y, Math.max((x - f) * b.s, 0), n - nat(f, y), has(q, r).stair); };
  BANKS.forEach((b, q) => {
    for (let j = Math.ceil((b.y[0] - y0) / D); y0 + j * D <= b.y[1]; j++) { const y = y0 + j * D, f = foot(b, y), i0 = clamp(Math.floor((f + Math.min(b.s * b.back[1], 0) - x0) / D), 0, nx - 1), i1 = clamp(Math.ceil((f + Math.max(b.s * b.back[1], 0) - x0) / D), 0, nx - 1); for (let i = i0; i <= i1; i++) { const x = x0 + i * D, t = (x - f) * b.s; if (t > 0) z[j * nx + i] += lift(b, y, t, nat(x, y) - nat(f, y)); } }
    for (let j = Math.floor((b.y[0] - y0) / D); y0 + j * D < b.y[1]; j++) for (let i = 0; i < nx - 1; i++) { const X = x0 + i * D; let near = false; for (let e = 0; e <= D / ROW && !near; e++) { const f = foot(b, y0 + j * D + e * ROW), t = [(X - f) * b.s, (X + D - f) * b.s]; near = Math.max(...t) > 0.01 && Math.min(...t) < Math.max(b.run, ...b.cut.map((c) => c[2])) + 2; } if (near) on[j * nx + i] = q + 1; }
  });
  const [banked, was] = [z.slice(), on.slice()]; // the ground with the banks alone
  for (const f of FIELDS) { const q = SITES.indexOf(f) + 1, { x: X, y: Y } = f; for (let j = Math.round((Y[0] - y0) / D); y0 + j * D < Y[1]; j++) for (let i = Math.round((X[0] - x0) / D); x0 + i * D < X[1]; i++) on[j * nx + i] = q; }
  const spot = (Z, on) => (x, y) => { const i = clamp((x - x0) / D, 0, nx - 1.001) | 0, j = clamp((y - y0) / D, 0, ny - 1.001) | 0, q = on[j * nx + i] - 1; if (q < 0) return mix(Z, x, y); const b = SITES[q], r = row(y), t = (x - foot(b, y)) * b.s; return height(q, r, x, y, t <= 0 || t < has(q, r).deep); }, hill = spot(banked, was), ground = spot(z, on);
  for (const f of FIELDS) if (f.after) for (let y = f.y[0]; y <= f.y[1]; y += D) for (let x = f.x[0]; x <= f.x[1]; x += D) z[((y - y0) / D) * nx + (x - x0) / D] = fields.get(f)(x, y);
  // buildings stand on the new ground
  for (let i = 0, r = 0, k = 0; i < bin.b_rings.length; i++) { const n = bin.b_rn[r], x = bin.b_xy[k * 2] / 10, y = bin.b_xy[k * 2 + 1] / 10; if (FIELDS.some(({ around: [a, c, d, e] }) => x > a && x < c && y > d && y < e) || BANKS.some((b) => y > b.y[0] - 90 && y < b.y[1] + 90 && Math.abs(x - foot(b, y)) < b.back[1] + 90)) { let sum = 0, low = 1e9; for (let e = 0; e < n; e++) { const p = bin.b_xy[(k + e) * 2] / 10, c = bin.b_xy[(k + e) * 2 + 1] / 10, h = ground(p, c) - old(p, c); sum += h / n; low = Math.min(low, h); } bin.b_base[i] += Math.round(low * 10); if (bin.b_roof[i] !== 4) bin.b_top[i] += Math.round(sum * 10); } for (let e = 0; e < bin.b_rings[i]; e++) k += bin.b_rn[r++]; }
  return { flat, on, ground, height, has, row, nat, z, grid: { nx, ny, x0, y0, D } };
}
