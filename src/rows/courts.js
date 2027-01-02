// The two houses with a raised court that the footbridges over the avenues run through: one by Vekua street at the park of microdistrict III, its twin in microdistrict II.
// Courts after photographs of autumn 2018 (looked at only): one from above into the court by Vekua street, one of its gallery, one across the court of the twin towards the way out to the bridge.
// Which photograph shows which house follows from the blocks behind the roof, the way in beside the south-west corner and the paving on dated satellite pictures; outlines, corners and
// boxes on the roofs follow satellite pictures of 2020. Both have two storeys above the court: a plastered one, a band of concrete, brick set between posts, a high parapet.
// Assumed: every wall that no photograph shows (the outer ones and the south side of both courts), drawn in the same manner, and the stairs outside the open bays of the gallery.
import { deck } from './hexgarden.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const C = { low: '#a99d86', plaster: '#b6a98f', brick: '#bcae94', block: '#a29d93', band: '#b9ad97', post: '#aea28c', dim: '#5d564b', dark: '#2b2926', wood: '#7c553a', white: '#e7e6e1', brown: '#5a4032', iron: '#4d443c', felt: '#5b5954', grey: '#8d959a', gate: '#6c6a66' }, PANE = ['#77838a', '#69757c', '#8a949a', '#5f6a70'];
const inside = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d;
/** Heights of a house: Y the court, T the roof; f the lower edge of the band, u its upper edge, p the lower edge of the parapet */
const levels = (Y, T) => ({ Y, T, f: Y + (T - Y) * 0.345, u: Y + (T - Y) * 0.52, p: Y + (T - Y) * 0.85 });
/** A window in the wall: a middle, width, z0, z1, number of leaves, frame ('w' white, 'b' brown), air conditioner */
const win = (k, x, w, z0, z1, y, n = 2, col = C.white, i = 0) => k.window(x - w / 2, z0, x + w / 2, z1, y, { n, col, glass: PANE[i % 4], t: 0.07 });

/**
 * A wall from A to B, seen from the side where the corners run left to right. H: heights; g: its foot.
 * low: [kind, from, to] in the lower storey: 's' a strip of low windows under the band, 'w' a window, 'd' a door of sheet metal, 'o' open to what lies behind, with its floor and top if they differ;
 * up: [middle, width, leaves, frame, 1 for an air conditioner] in the upper one; fill: brick, plaster or block for every bay between two posts
 */
function face(k, A, B, H, { g, low = [], up = [], fill = 'bp', base = [], post = C.post, seed = 0 }) {
  const L = k.wall(A, B), n = Math.max(1, Math.round(L / 6)), w = L / n, { Y, T, f, u, p } = H, clear = (a, b, z) => Math.max(k.here(a, -0.4), k.here(b, -0.4)) < z - 0.15;
  low = low.filter(([m, a, b]) => m === 'o' || clear(a, b, m === 's' ? f - 1.15 : m === 'w' ? Y + 0.95 : Y + 0.15)); base = base.filter(([a, z0, b]) => clear(a, b, z0)); const cut = low.map(([m, a, b, z0, z1]) => (m === 's' ? [a, f - 1.15, b, f - 0.4] : m === 'w' ? [a, Y + 0.95, b, f - 0.55] : [a, z0 ?? Y + 0.01, b, Math.min(z1 ?? f - 0.02, m === 'o' ? 1e9 : Y + 2.6)]));
  // openings that reach over the band (a way in that starts higher up) are cut through all of it
  const high = cut.filter((c) => c[3] > f), bays = [...cut.filter((c) => c[3] <= f), ...base]; k.holed(0, g, L, f, [...bays, ...high.map(([a, b, c]) => [a, Math.min(b, f - 0.3), c, f - 0.01])], 0, 0.2, C.low, S.plaster, C.dim);
  low.forEach(([m, a, b], i) => { const [x0, z0, x1, z1] = cut[i]; if (m === 's') k.window(x0, z0, x1, z1, 0.14, { n: Math.max(2, Math.round((b - a) / 1.1)), col: '#c9c8c0', glass: PANE[(i + seed) % 4], t: 0.05 }); else if (m === 'w') k.window(x0, z0, x1, z1, 0.14, { n: b - a > 1.7 ? 3 : 2, col: i % 2 ? C.white : C.brown, glass: PANE[(i + seed) % 4] }); else if (m === 'd') { k.sheet(x0, z0, x1, z1, 0.1, C.gate, S.metal); k.box((x0 + x1) / 2 - 0.02, 0.06, z0, (x0 + x1) / 2 + 0.02, 0.1, z1, C.dark, S.metal, 'lud'); } });
  base.forEach(([a, z0, b, z1], i) => k.window(a, z0, b, z1, 0.14, { n: 3, col: '#b9b6ac', glass: PANE[(i + seed) % 4], t: 0.05 }));
  const spans = []; { let x = 0; for (const [a, , b] of [...high].sort((q, r) => q[0] - r[0])) { spans.push([x, a]); x = b; } spans.push([x, L]); }
  for (const [a, b] of spans) k.box(a, -0.07, f, b, 0.12, u, C.band, S.concrete, 'l'); for (const [a, , b, z1] of high) { k.box(a, -0.07, z1, b, 0.12, Math.max(u, z1 + 0.35), C.band, S.concrete, 'l'); }
  for (let i = 0; i < n; i++) { const a = i * w, b = a + w, m = fill[(i + seed) % fill.length], W = up.filter((q) => q[0] >= a && q[0] < b).map(([x, e, ...r]) => [Math.min(Math.max(x, a + e / 2 + 0.3), b - e / 2 - 0.3), e, ...r]), col = m === 'b' ? C.brick : m === 'g' ? C.block : C.plaster; k.holed(a, u - 0.02, b, p + 0.02, W.map(([x, e, , , , h]) => [x - e / 2, u + 0.12, x + e / 2, Math.min(u + 0.12 + (h ?? 1.75), p - 0.1)]), 0.08, 0.14, col, m === 'p' ? S.plaster : S.brick, C.dim);
    W.forEach(([x, e, leaves = 2, frame = 'w', cool, h], j) => { win(k, x, e, u + 0.12, Math.min(u + 0.12 + (h ?? 1.75), p - 0.1), 0.18, leaves, frame === 'w' ? C.white : C.brown, i + j + seed); if (cool) k.cooler(x + e / 2 - 0.3, u - 0.62, -0.07); }); if (i) k.box(a - 0.18, -0.02, u, a + 0.18, 0.08, p, post, S.concrete, 'lud'); }
  k.box(0, -0.09, p, L, 0.1, T, C.band, S.concrete, 'l'); k.box(0, -0.14, T - 0.12, L, -0.09, T, '#8f8777', S.concrete, 'l'); for (let i = 1; i < n; i += 2) if (!low.some(([, q, r]) => i * w + 0.45 > q && i * w + 0.25 < r)) k.pole(i * w + 0.35, -0.14, Math.max(g, Y - 0.1), p, 0.055, 0.055, 5, '#a9aaa6', S.metal);
  for (const [z, a, b] of [...spans.map((q) => [f + 0.06, ...q]), [u + 0.02, 0, L]]) { const P = []; for (let i = 0; i <= 8; i++) P.push([a + ((b - a) * i) / 8, -0.1, z - (i % 2 ? 0.05 : 0)]); k.tube(P, 0.018, 3, C.dark, S.metal); } return L;
}
/** Washing on a line from a to b: how many pieces, which colours */
const WASH = ['#e6e5e0', '#d9dde4', '#2f3440', '#8c2f35', '#3d5276', '#e9e7df', '#5a5f45', '#c7b9a0', '#262629', '#b5495a'];
function washing(k, a, b, z, y, n, seed = 1) { let r = seed * 7919; const q = () => (r = (r * 16807) % 2147483647) / 2147483647; k.tube([[a, y, z], [(a + b) / 2, y, z - 0.07], [b, y, z]], 0.008, 3, C.dark, S.metal); for (let i = 0; i < n; i++) { const w = ((b - a) / n) * (0.55 + 0.35 * q()), x = a + ((b - a) * (i + 0.1)) / n, h = 0.45 + 0.5 * q(), s = z - 0.06; k.quad([x, y - 0.01, s - h], [x + w, y + 0.02, s - h * (0.94 + 0.06 * q())], [x + w, y, s], [x, y, s], WASH[Math.floor(q() * WASH.length)], S.plain); } }

/** Corner of a court cut off at the height of the upper storey: a balcony over a wall that runs across. P, Q: its ends, left to right from the court; V: the corner behind it.
 * kind 'open': parapet and washing; 'roof': a sheet of metal over it on thin posts; 'shut': built up with blocks, a window in it, a roof lower than the parapets */
function corner(k, P, Q, V, H, { kind = 'open', strip = true, grille = false, seed = 0, sheet = C.grey }) {
  const L = k.wall(P, Q), { Y, f, u, p } = H, fl = f + 0.3; k.holed(0, Y - 0.4, L, f, [grille ? [L * 0.16, Y + 0.5, L * 0.84, f - 0.15] : [L * 0.2, f - 1.2, L * 0.8, f - 0.35]], 0, 0.2, C.low, S.plaster, C.dim);
  if (grille) { k.sheet(L * 0.16, Y + 0.5, L * 0.84, f - 0.15, 0.2, '#3b3f44', S.gloss); for (let x = L * 0.16 + 0.1; x < L * 0.84; x += 0.2) k.box(x - 0.025, 0.02, Y + 0.5, x + 0.025, 0.05, f - 0.15, '#9a8fa8', S.metal, 'ud'); } else if (strip) k.window(L * 0.2, f - 1.2, L * 0.8, f - 0.35, 0.14, { n: 4, col: '#c9c8c0', glass: PANE[seed % 4], t: 0.05 });
  k.box(0, -0.07, f, L, 0.12, u - 0.1, C.band, S.concrete); k.at(); k.flat([P, Q, V], fl, '#8b8375', S.concrete); k.wall(P, Q);
  if (kind === 'shut') { k.holed(0, u - 0.1, L, p + 0.1, [[L / 2 - 0.85, u + 0.1, L / 2 + 0.85, Math.min(u + 1.85, p - 0.1)]], 0.03, 0.14, C.block, S.brick, C.dim); win(k, L / 2, 1.7, u + 0.1, Math.min(u + 1.85, p - 0.1), 0.13, 2, C.white, seed); k.box(-0.1, -0.3, p + 0.1, L + 0.1, 0.1, p + 0.28, '#7d6250', S.concrete); k.at(); k.flat([P, Q, V], p + 0.27, '#77736b', S.roof); return; }
  washing(k, 0.5, L - 0.5, u + 0.95, 0.1, 7, seed + 3);
  if (kind === 'roof') { for (let i = 0; i <= 3; i++) k.box((L * i) / 3 - 0.03, 0.02, u - 0.1, (L * i) / 3 + 0.03, 0.08, p - 0.05, C.iron, S.metal, 'ud'); k.box(-0.2, -0.45, p - 0.08, L + 0.2, -0.33, p + 0.06, '#d5d6d3', S.metal); k.at(); const e = 0.45, d = [Q[1] - P[1], P[0] - Q[0]].map((q) => (q / L) * e), a = [P[0] + d[0], P[1] + d[1], p], b = [Q[0] + d[0], Q[1] + d[1], p]; k.quad(a, b, [...V, p + 0.55], [...V, p + 0.55], sheet, S.slat, [[0, 0], [L, 0], [L / 2, L / 2], [L / 2, L / 2]]); return; }
  k.at();
}
/** A box on the roof with a light rim */
const hut = (k, [a, b, c, d, h], T) => { k.box(a, b, T - 0.5, c, d, T + h, C.plaster, S.plaster, 'du'); k.box(a - 0.15, b - 0.15, T + h, c + 0.15, d + 0.15, T + h + 0.16, '#c9c4b8', S.concrete, 'd'); k.flat([[a, b], [c, b], [c, d], [a, d]], T + h + 0.17, '#6a6862', S.roof); };
/** Windows one after another along a wall: where they begin and end, how far apart, and what to leave out */
const every = (a, b, step, make, skip = []) => { const o = []; for (let x = a, i = 0; x <= b; x += step, i++) if (!skip.some(([c, d]) => x > c && x < d)) o.push(make(x, i)); return o; };
/** An outer wall: a storey below the court where the ground allows, then the same order as inside */
const outer = (L, { open = [], s = 0 } = {}) => { const skip = open.map(([, a, b]) => [a - 1.5, b + 1.5]); return { seed: s, fill: 'bpbbp', low: [...open, ...every(3, L - 2, 3, (x, i) => (i % 4 === 3 ? ['s', x - 1.1, x + 1.1] : ['w', x - 0.9, x + 0.9]), skip)], up: every(1.6, L - 1.2, 3, (x, i) => [x, i % 3 === 1 ? 2.1 : 1.3, i % 3 === 1 ? 3 : 2, (i * 7 + s) % 5 < 2 ? 'b' : 'w', (i * 5 + s) % 6 === 0], skip) }; };
/** The storey under the court on the outside */
const under = (L, z0, z1, skip = []) => every(3, L - 2, 3, (x) => [x - 1, z0, x + 1, z1], skip);

// ---- By Vekua street. Axes as on the board from (247.4, 690.9)
const VEKUA = { zero: 90, H: levels(94.7, 105.4), ring: [[-33.9, -30.8], [33.6, -30.8], [33.8, 30.6], [-33.7, 30.6]], court: [-15.2, -15.9, 14.5, 18.1], huts: [[-30.4, -3.9, -18.4, 2.1, 2.6], [-15.2, 24.8, -8.4, 30.4, 3], [13.6, 13.6, 26.2, 19.6, 2.5], [14.6, -16.1, 20.8, -9.7, 2.1]] };
/** The open side to the north: a gallery on posts six metres apart over two open bays */
function gallery(k, A, B, H) {
  const L = k.wall(A, B), { Y, T, f, u, p } = H, w = L / 5, D = 2.5, fl = f + 0.32, open = [2 * w + 0.2, 4 * w - 0.2], deep = 12.3;
  // below: wall, two open bays, a built-in lodging with an awning
  k.holed(0, Y - 0.4, open[0], f, [[2.2, f - 1.15, 5.2, f - 0.4], [7.4, Y + 0.01, 8.5, Y + 2.2]], 0, 0.2, C.low, S.plaster, C.dim); k.window(2.2, f - 1.15, 5.2, f - 0.4, 0.14, { n: 3, col: '#c9c8c0', glass: PANE[1], t: 0.05 }); k.sheet(7.4, Y, 8.5, Y + 2.2, 0.1, C.gate, S.metal);
  k.holed(open[1], Y - 0.4, L, f, [[open[1] + 1, Y + 0.01, open[1] + 2, Y + 2.1], [open[1] + 2.7, Y + 1, open[1] + 3.9, Y + 2.3]], 0, 0.2, C.low, S.plaster, C.dim); k.sheet(open[1] + 1, Y, open[1] + 2, Y + 2.1, 0.1, C.wood, S.wood); k.window(open[1] + 2.7, Y + 1, open[1] + 3.9, Y + 2.3, 0.14, { n: 2, col: C.brown, glass: PANE[3] });
  k.quad([open[1] - 0.6, -1.9, f - 0.75], [L - 0.2, -1.9, f - 0.75], [L - 0.2, 0, f - 0.25], [open[1] - 0.6, 0, f - 0.25], '#7c8b94', S.slat); for (const x of [open[1] - 0.4, open[1] + 2.4, L - 0.5]) k.pole(x, -1.8, Y, f - 0.72, 0.03, 0.03, 5, C.iron, S.metal);
  // the way through under the gallery, open to the north
  k.box(open[0] - 0.2, 0.2, Y - 0.4, open[0], deep, f + 0.1, C.low, S.plaster, 'ud'); k.box(open[1], 0.2, Y - 0.4, open[1] + 0.2, deep, f + 0.1, C.low, S.plaster, 'ud'); k.quad([open[0], 0, f], [open[0], deep, f], [open[1], deep, f], [open[1], 0, f], '#7b7264', S.concrete); k.quad([open[0], 0, Y + 0.005], [open[1], 0, Y + 0.005], [open[1], deep, Y + 0.005], [open[0], deep, Y + 0.005], '#8a857b', S.concrete);
  for (const y of [4.2, 8.2]) { k.box(3 * w - 0.2, y - 0.2, Y, 3 * w + 0.2, y + 0.2, f, C.post, S.concrete, 'ud'); k.box(open[0], y - 0.2, f - 0.35, open[1], y + 0.2, f, C.post, S.concrete, 'u'); }
  // above: floor, back wall of brick with doors and windows, ceiling
  k.box(0, -0.1, f, L, 0.1, u - 0.05, C.band, S.concrete); k.quad([0, 0.1, fl], [L, 0.1, fl], [L, D, fl], [0, D, fl], '#837b6e', S.concrete); k.quad([0, 0, p + 0.05], [0, D, p + 0.05], [L, D, p + 0.05], [L, 0, p + 0.05], '#6f675a', S.concrete); const W = [[1.6, 1, 2.2], [4.3, 0.9, 1.3, 1], [8.9, 1, 2.2], [13.4, 1.1, 2.2], [15.6, 1.2, 1.4, 0.8], [20.4, 2.3, 1.5, 0.8], [26.4, 1, 2.2], [28.2, 1.3, 1.4, 0.8]];
  k.holed(0, fl, L, p + 0.05, W.map(([x, e, h, s = 0.01]) => [x - e / 2, fl + s, x + e / 2, fl + s + h]), D, 0.12, C.brick, S.brick, C.dim); W.forEach(([x, e, h, s], i) => (s ? win(k, x, e, fl + s, fl + s + h, D + 0.1, e > 2 ? 3 : 2, i % 2 ? '#a9744a' : C.white, i) : k.sheet(x - e / 2, fl, x + e / 2, fl + h, D + 0.08, i % 2 ? C.wood : C.brown, S.wood)));
  for (let i = 0; i <= 5; i++) { const x = Math.min(Math.max(i * w, 0.2), L - 0.2), z = i > 1 && i < 5 ? Y : u - 0.05; k.box(x - 0.2, -0.13, z, x + 0.2, 0.25, p, C.post, S.concrete, 'ud'); if (i % 2) k.box(x - 0.15, 0.25, p - 0.3, x + 0.15, D, p + 0.05, C.post, S.concrete, 'lu'); } k.pole(3 * w + 0.28, -0.2, Y, p, 0.06, 0.06, 6, '#c9cac6', S.metal);
  // one bay built up by half, with a lit strip of glass under the ceiling
  k.holed(w + 0.2, u - 0.05, w + 4, p, [[w + 1.5, p - 1.5, w + 3.8, p - 0.2]], 0.05, 0.1, C.plaster, S.plaster, C.dim); k.window(w + 1.5, p - 1.5, w + 3.8, p - 0.2, 0.1, { n: 2, col: '#b98b4e', glass: '#c7a86a' });
  k.box(0, -0.12, p, L, 0.1, T, C.band, S.concrete, 'l'); k.box(0, -0.17, T - 0.12, L, -0.12, T, '#8f8777', S.concrete, 'l');
  washing(k, 0.5, w - 0.5, u + 0.55, -0.16, 9, 2); washing(k, 2 * w + 0.4, 3 * w - 0.3, u + 0.5, -0.16, 5, 5); washing(k, 3 * w + 0.3, 4 * w - 0.3, u - 0.35, -0.3, 11, 9); washing(k, 4 * w + 0.4, L - 0.4, u + 1.1, 0.3, 10, 4);
  for (const [x, e, h, c] of [[w + 2, 2, 2.4, '#8d8577'], [2 * w + 1, 1.7, 2.1, '#86786a']]) { k.sheet(x - e / 2, u - 0.1 - h, x + e / 2, u - 0.05, -0.16, c, S.plain); k.sheet(x - e / 2 + 0.2, u + 0.15 - h, x + e / 2 - 0.2, u - 0.3, -0.17, '#9d8f7c', S.plain); }
}
export const yardHouseTop = (x, y) => (inside(VEKUA.court, x, y) ? 4.7 : Math.abs(x) < 33.9 && Math.abs(y) < 30.8 ? VEKUA.H.T - VEKUA.zero + (VEKUA.huts.find((q) => inside(q, x, y))?.[4] ?? 0) : 0.4);
export function courthouse(ground) {
  const k = opener(TEMKA, VEKUA.zero)(ground), { H, ring: R, court: [a, b, c, d] } = VEKUA, g = Math.min(...R.map((p) => ground(...p))) + VEKUA.zero - 0.8, W = (y) => d - y /* metres from the north end of a wall */;
  // outside: the doors of the bridges lie higher than the court, the open bays of the gallery level with it
  const z0 = 91.9, z1 = 93.5, west = [30.6 + 10.5 - 2.1, 30.6 + 10.5 + 2.1], east = [30.8 - 4.5 - 2.1, 30.8 - 4.5 + 2.1], w = (c - a) / 5, north = [33.8 - (a + 4 * w - 0.2), 33.8 - (a + 2 * w + 0.2)];
  face(k, R[0], R[1], H, { g, ...outer(67.5, { s: 1 }), base: under(67.5, z0, z1) }); face(k, R[1], R[2], H, { g, ...outer(61.4, { s: 2, open: [['o', ...east, 96.9, 99.8]] }), base: under(61.4, z0, z1) }); face(k, R[3], R[0], H, { g, ...outer(61.4, { s: 3, open: [['o', ...west, 96.9, 99.8]] }), base: under(61.4, z0, z1) });
  face(k, R[2], R[3], H, { g, ...outer(67.5, { s: 4, open: [['o', ...north]] }), base: under(67.5, z0, z1, [[north[0] - 2, north[1] + 2]]) });
  // a landing before the open bays and steps along the wall, eastward, down to where the ground rises to meet them
  { k.wall(R[2], R[3]); const [e, f] = north, t = 0.32, r = 0.165, D = -2.2; let n = 1; while (n < 30 && H.Y - n * r > k.here(e - (n - 0.5) * t, D / 2) + 0.12) n++; k.box(e, D, g, f, 0, H.Y, C.band, S.concrete, 'ld'); for (let i = 1; i < n; i++) k.box(e - t * i, D, g, e - t * (i - 1), 0, H.Y - r * i, '#a7a294', S.concrete, 'ldf');
    for (const h of [1, 0.55]) { k.tube([[f, 0, H.Y + h], [f, D + 0.06, H.Y + h], [e, D + 0.06, H.Y + h], [e - t * (n - 1), D + 0.06, H.Y + h - r * (n - 1)]], 0.025, 5, C.iron, S.metal); } for (let x = f - 0.03; x > e - t * (n - 1); x -= 1.4) { const z = H.Y - Math.max(0, Math.ceil((e - x) / t)) * r; k.pole(x, D + 0.06, z, z + 1, 0.018, 0.018, 4, C.iron, S.metal); } }
  // the court, each wall left to right as one sees it from the court
  face(k, [a, b], [a, d], H, { g: H.Y - 0.5, fill: 'bpbbb', low: [['o', -10.5 - b - 2.1, -10.5 - b + 2.1, 94.71, 97.6], ['s', 9.6, 10.7], ['s', 12.6, 16.4], ['s', 17, 23.4], ['s', 24, 30]], up: [[2, 1.2, 2, 'b'], [11, 1.5, 2, 'w', 1], [17.4, 2.5, 3], [22.4, 1, 2, 'b'], [25, 0.9, 2, 'b'], [28.4, 0.9, 2, 'b'], [31, 0.9, 2, 'b']] });
  gallery(k, [a, d], [c, d], H);
  face(k, [c, d], [c, b], H, { g: H.Y - 0.5, fill: 'pbpgb', seed: 1, low: [['w', 8.4, 9.9], ['o', W(-4.5) - 2.1, W(-4.5) + 2.1, 94.71, 97.6], ['s', 25.4, 28.6]], up: [[7.9, 1, 2], [9.8, 1, 2, 'w', 1], [12.4, 1.6, 2], [15, 1, 2], [19, 1.6, 3, 'b'], [22, 1, 2], [25.4, 1.6, 2, 'w', 1], [28.6, 1.1, 2]] });
  face(k, [c, b], [a, b], H, { g: H.Y - 0.5, fill: 'bbpbp', seed: 2, low: [['s', 7, 11], ['d', 13, 14.4], ['s', 16, 20.4], ['w', 22.4, 24]], up: [[7.4, 1.5, 2], [10.4, 1, 2, 'b'], [14, 2.1, 3, 'w', 1], [17.6, 1, 2], [20.6, 1.5, 2, 'b'], [24, 1.5, 2], [27.4, 1, 2, 'w', 1]] });
  corner(k, [a, d - 7], [a + 7.4, d], [a, d], H, { seed: 1 }); corner(k, [c - 7, d], [c, d - 6.6], [c, d], H, { kind: 'roof', seed: 2, sheet: '#b9808a' }); corner(k, [c, b + 5], [c - 5.4, b], [c, b], H, { kind: 'shut', seed: 3 });
  roofs(k, VEKUA, [[-33.4, 18.4, 33.3, 22, '#646159'], [15, -30.4, 19, 18, '#565350']]); return { k };
}
function roofs(k, { H, ring, court: [a, b, c, d], huts }, strips) { const { T } = H; deck(k, ring, T, C.felt, [[a, b], [a, d], [c, d], [c, b]]); for (const [p, q, r, s, col] of strips) k.flat([[p, q], [r, q], [r, s], [p, s]], T - 0.29, col, S.roof); for (const q of huts) hut(k, q, T); k.at(); for (const [x, y] of [[a - 6, b - 7], [a + 9, b - 6], [c + 8, b - 9], [c + 11, d - 9], [a + 14, d + 7], [a - 12, d + 4]]) k.pole(x, y, T - 0.4, T + 0.5, 0.13, 0.13, 6, '#565450', S.metal); }

// ---- Its twin in the south. Axes as on the board from (-67, -891)
const TWIN = { zero: 42.4, H: levels(48.6, 57.4), ring: [[-34.2, -30.8], [33.6, -31.6], [34.6, 30], [-33.4, 30.9]], court: [-15, -18.6, 16, 17], huts: [[-28.4, -4, -15.2, 1, 2.6], [-13.6, 23, -8, 30.4, 2.1], [16.2, 11, 28.6, 19.4, 3], [16.2, -15, 22, -10.2, 2]] };
export const twinTop = (x, y) => (inside(TWIN.court, x, y) ? 6.2 : Math.abs(x) < 34 && Math.abs(y) < 31 ? TWIN.H.T - TWIN.zero + (TWIN.huts.find((q) => inside(q, x, y))?.[4] ?? 0) : 0.4);
export function twin(ground) {
  const k = opener(TEMKA, TWIN.zero)(ground), { H, ring: R, court: [a, b, c, d] } = TWIN, g = Math.min(...R.map((p) => ground(...p))) + TWIN.zero - 0.8, z0 = 45.1, z1 = 46.7;
  const south = [33.6 - 1.2, 33.6 + 1.2], east = [-4.1 + 31.6 - 3.3, -4.1 + 31.6 + 3.3], west = [30.9 + 6.9 - 2.1, 30.9 + 6.9 + 2.1];
  face(k, R[0], R[1], H, { g, ...outer(67.8, { s: 2, open: [['o', ...south, 48.4, 51.3]] }), base: under(67.8, z0, z1) }); face(k, R[1], R[2], H, { g, ...outer(61.6, { s: 3, open: [['o', ...east, 48.61, 51.6]] }), base: under(61.6, z0, z1) }); face(k, R[2], R[3], H, { g, ...outer(68, { s: 1 }), base: under(68, z0, z1) }); face(k, R[3], R[0], H, { g, ...outer(61.7, { s: 4, open: [['o', ...west, 48.61, 51.5]] }), base: under(61.7, z0, z1) });
  k.at(); k.flat([[a, b], [c, b], [c, d], [a, d]], H.Y, '#85827b', S.pave); k.flat([[a + 1, 4], [c - 6, 4], [c - 6, d - 0.6], [a + 1, d - 0.6]], H.Y + 0.012, '#8d8a82', S.concrete); k.flat([[c - 11, -12], [c, -12], [c, 3], [c - 11, 3]], H.Y + 0.01, '#97938a', S.pave);
  face(k, [a, b], [a, d], H, { g: H.Y - 0.5, fill: 'bbpbp', low: [['o', 11.7 - 2.1, 11.7 + 2.1, 48.61, 51.5], ['s', 16, 20], ['d', 22, 23.3], ['s', 25, 28]], up: [[7.6, 1.5, 2], [10.6, 1, 2, 'b'], [14, 1.5, 2, 'w', 1], [17, 2.1, 3], [20.4, 1, 2, 'b'], [23.4, 1.5, 2], [26.4, 1.5, 2, 'b', 1]] });
  face(k, [a, d], [c, d], H, { g: H.Y - 0.5, fill: 'bpbbb', seed: 1, low: [['s', 9, 13], ['w', 15, 16.6], ['d', 18, 19.3], ['s', 20.6, 24.4]], up: [[9.4, 1.5, 2], [12.4, 1, 2, 'b'], [15.4, 2.1, 3], [18.6, 1.5, 2, 'w', 1], [21.6, 1, 2, 'b'], [24.2, 1.3, 2]] });
  // east: the wide way out to the bridge over the avenue; its southern end stands back, a red wall with a small window
  { const s = d + 0.2, e = d + 9.5; face(k, [c, d], [c, b], H, { g: H.Y - 0.5, fill: 'b', seed: 1, low: [['s', 8, 10.6], ['s', 13.2, 16.2], ['o', s, e, 48.61, H.f - 0.02]], up: [[7.8, 1, 2, 'b'], [12.4, 1.5, 2, 'w'], [15.9, 1.6, 2, 'b'], [20, 1.5, 2], [22.6, 1.6, 2], [25.4, 1.5, 2]] }); washing(k, 18.6, 20, H.u - 0.1, -0.2, 5, 6); k.cooler(13.4, H.u - 0.6, -0.07);
    k.box(s, 0.2, H.Y - 0.3, e, 19, H.Y, '#908c83', S.concrete, 'ldfb'); k.quad([s, 0, H.f], [s, 3.2, H.f], [e, 3.2, H.f], [e, 0, H.f], '#6f685c', S.concrete); k.box(s, 0.2, H.Y, s + 0.7, 3.2, H.f, '#a7a79f', S.plaster, 'ud'); k.holed(e - 2, H.Y, e, H.f, [[e - 1.5, H.Y + 1.9, e - 0.7, H.Y + 2.5]], 1.6, 0.15, '#7d3f38', S.plaster); k.window(e - 1.5, H.Y + 1.9, e - 0.7, H.Y + 2.5, 1.74, { n: 2, col: C.white }); k.box(e - 0.05, 0.2, H.Y, e, 1.6, H.f, '#7d3f38', S.plaster, 'ud'); k.box(e - 2.02, 1.6, H.Y, e - 1.96, 3.3, H.f, '#a7a79f', S.plaster, 'ud'); k.sheet(s, H.Y, s + 0.72, H.f, 3.2, '#a7a79f', S.plaster); }
  face(k, [c, b], [a, b], H, { g: H.Y - 0.5, fill: 'bbpbp', seed: 2, low: [['s', 9, 12], ['w', 13.6, 15], ['d', 16.6, 17.8], ['s', 20, 23.6]], up: [[9.4, 1.5, 2], [12.4, 1, 2], [15.4, 1.5, 2, 'b', 1], [18.6, 2.1, 3], [21.6, 1, 2, 'b'], [24, 1.2, 2]] });
  corner(k, [a, d - 7.4], [a + 7.6, d], [a, d], H, { seed: 1 }); corner(k, [c - 6, d], [c, d - 6], [c, d], H, { seed: 2 }); corner(k, [c, b + 7], [c - 7, b], [c, b], H, { kind: 'shut', grille: true, seed: 3 }); corner(k, [a + 6, b], [a, b + 6], [a, b], H, { kind: 'roof', seed: 4, sheet: '#8fa3b0' });
  roofs(k, TWIN, [[-2, 17.4, 33.9, 29.6, '#55513f'], [-33, 20, -23, 30, '#6d7370'], [16.4, -14, 33.6, 11, '#5f5f5c']]); sheds(k, H.T); return { k };
}
/** Sheds of sheet metal over the south side of the twin, and what is left of the roof at the corner */
function sheds(k, T) {
  const sheet = (a, b, c, d, z0, z1, col) => { k.quad([a, b, z0], [c, b, z0], [c, d, z1], [a, d, z1], col, S.slat, [[0, 0], [c - a, 0], [c - a, d - b], [0, d - b]]); for (const [p, q, r, s, e, f] of [[a, b, c, b, z0, z0], [c, b, c, d, z0, z1], [c, d, a, d, z1, z1], [a, d, a, b, z1, z0]]) k.quad([p, q, T - 0.3], [r, s, T - 0.3], [r, s, f], [p, q, e], '#8b9194', S.rib); };
  sheet(-2.2, -30.4, 7, -19.6, T + 0.6, T + 1.1, '#85939b'); sheet(7, -30.6, 22, -25.6, T + 1.4, T + 1.9, '#96a3aa'); sheet(7.6, -24.2, 15.6, -19.4, T + 0.3, T + 0.7, '#7a848a');
  let n = 5; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) { const x = 22.4 + r() * 10, y = -30.6 + r() * 15.4, a = 0.3 + r() * 1.1, b = 0.2 + r() * 0.8; k.box(x, y, T - 0.1, x + a, y + b, T + 0.05 + r() * 0.45, ['#a7a094', '#8a5f4d', '#c4c0b4', '#6f6a62'][i % 4], S.concrete, 'd'); } for (const [a, b, c, d] of [[22, -17, 31, -16.7], [27, -24, 27.3, -17]]) k.box(a, b, T - 0.1, c, d, T + 1.1, '#a89a89', S.brick, 'd');
}
