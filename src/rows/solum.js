// Block of eleven storeys on Mirakishvili street, 2022: a bare concrete frame filled with brick, balconies in every second field like the squares of a chessboard, solar panels on the roof, a row of garages along its foot in the yard.
// After a drone photograph of October 2023 on the developer's page (solum.ge) and one from the street during the works (ec.ge), both looked at only, none is kept here. The camera of the first was worked out; fields, storeys, roof and garages are measured on it, the place on satellite pictures.
// Assumed: the ground floor towards the street (that a pharmacy is in it is known, its front is not), the southern third of the west end, the eastern half of the garages.
// Axes: x along the front to the yard from its western corner, y into the building, heights as on the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { UPPER } from './sheet.js';
import { high, low } from './upper.js';

const zero = 83, start = opener(UPPER, zero), L = 42.97, D = 15.45, STEP = 2.942, SLABTOP = 116.8, DECK = 116.9, RIM = 118.06, HUT = 119.8;
/** Underside of the beam over storey r and its floor; storeys are counted from the top down, the eleventh is the ground floor */
const T = (r) => 116.18 - STEP * (r - 1), F = (r) => T(r) - 2.21;
const BEAM = '#aaa69c', POST = '#b1ada3', RAW = '#a8a49a', BRICK = '#c9987d', IRON = '#26292c', BLACK = '#1d1f21', SLAB = '#b7b1a5', FELT = '#5b6166', CREAM = '#d9d9cc', BACK = '#9a958b', PANE = '#4d6a62', PIPE = '#8f979c', TILES = '#817e78';
/** Middles of the posts along the long fronts and along the ends */
const LONG = Array.from({ length: 9 }, (_, i) => 0.22 + 5.32 * i), END = [0.25, 5.27, 10.25, 15.2];
/** Balconies whose railing is covered with a green hedge of plastic: field from the west, storey from the top; those with a cooling unit on the cupboard */
const GREEN = ['8 1', '5 4', '4 3', '4 9'], COOL = ['6 1', '4 1', '5 6', '2 5'], CLOTH = ['#c9ccce', '#a8707c', '#66788f', '#d2cdc0', '#b98f6c', '#d6d6d2', '#8b8f95', '#7f9086', '#c4b2b4'];

/** Posts, beams and what the fields between them hold: cell(from, to, storey, field) */
function frame(k, w, at, wide, cell) {
  at.forEach((x, i) => { const a = i ? x - wide / 2 : 0, b = i < at.length - 1 ? x + wide / 2 : w; k.box(a, -0.02, 82, b, 0.16, SLABTOP, POST, S.plaster, 'udl'); });
  for (let r = 1; r < 12; r++) { k.box(0.2, 0, T(r), w - 0.2, 0.16, r > 1 ? F(r - 1) : SLABTOP, BEAM, S.plaster, 'lfb'); for (let i = 0; i + 1 < at.length; i++) cell((i ? at[i] : 0) + (i ? wide / 2 : at[0] + wide / 2), at[i + 1] - wide / 2, r, i); }
}
const brick = (k, a, b, r) => { k.sheet(a, F(r), b, T(r), 0.06, BRICK, S.brick); for (const x of [a, b]) k.side(0.06, F(r), 0.16, T(r), x, BRICK, S.brick); };
/** Narrow window from floor to beam: a dark panel at its foot, bars before the lower half */
function slot(k, a, b, r) {
  const z = F(r); k.sheet(a, z, b, z + 0.42, 0.12, IRON, S.metal); k.glaze(a, z + 0.42, b, T(r), 0.14, Math.max(1, Math.round((b - a) / 0.8)), 1, PANE, S.glassDark); k.box(a, 0.02, z + 1.06, b, 0.06, z + 1.11, IRON, S.metal, 'lfb');
  for (let n = Math.round((b - a) / 0.16), i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; k.sheet(x - 0.011, z + 0.4, x + 0.011, z + 1.06, 0.04, IRON, S.metal); }
}
const door = (k, a, b, r) => { k.glaze(a, F(r), b, T(r), 0.14, 2, 1, PANE, S.glassDark); k.sheet((a + b) / 2 - 0.05, F(r), (a + b) / 2 + 0.05, T(r), 0.12, IRON, S.metal); };
/** Balcony across a field: slab, steel channel on its edge, railing of upright bars with a post in the middle */
function balcony(k, a, b, r, green) {
  const z = F(r), Y = -1.19, h = z + 1.05; k.box(a, Y, z - 0.17, b, 0, z, SLAB, S.plaster, 'lu'); k.flat([[a, Y], [b, Y], [b, 0.14], [a, 0.14]], z, TILES, S.panel); k.box(a - 0.01, Y - 0.02, z, b + 0.01, Y + 0.05, z + 0.07, IRON, S.metal, 'd'); k.box(a, Y, h - 0.05, b, Y + 0.05, h, IRON, S.metal);
  for (const x of [a, b - 0.05]) { k.box(x, Y + 0.05, z, x + 0.05, 0, z + 0.07, IRON, S.metal, 'dlr'); k.box(x, Y + 0.05, h - 0.05, x + 0.05, 0, h, IRON, S.metal, 'lr'); for (let i = 1; i < 7; i++) { const y = Y + (i * 1.17) / 7; k.side(y - 0.011, z, y + 0.011, h - 0.03, x + 0.025, IRON, S.metal); } }
  for (let n = Math.round((b - a) / 0.165), i = 0; i <= n; i++) { const x = a + 0.03 + ((b - a - 0.06) * i) / n, w = i === 0 || i === n || i === n >> 1 ? 0.025 : 0.011; k.sheet(x - w, z, x + w, h - 0.03, Y + 0.02, IRON, S.metal); }
  if (green) { k.sheet(a + 0.03, z + 0.05, b - 0.03, h - 0.02, Y + 0.05, '#355c2c', S.hedge); for (const x of [a + 0.05, b - 0.05]) k.side(Y + 0.05, z + 0.05, 0, h - 0.02, x, '#355c2c', S.hedge); }
}
/** Black cupboard with the boiler of the flat, its white flue stands out */
function cupboard(k, x, r, left) {
  const z = F(r), s = left ? -1 : 1, q = x + s * 0.28; k.box(x - 0.66, -0.52, z, x + 0.66, 0.1, z + 2.02, BLACK, S.metal, 'dlu'); k.box(x - 0.72, -0.62, z + 2.02, x + 0.72, 0.1, z + 2.08, '#77797a', S.metal, 'l');
  k.sheet(q - 0.24, z + 1.34, q + 0.24, z + 1.94, -0.525, '#6f675d', S.plaster); k.sheet(x - 0.012, z + 0.05, x + 0.012, z + 1.3, -0.525, '#3a3e41', S.metal); const p = x - s * 0.3; k.tube([[p, -0.52, z + 1.8], [p, -1.12, z + 1.8]], 0.05, 6, '#e4e4e0', S.metal); k.tube([[p, -1.12, z + 1.8], [p, -1.2, z + 1.8]], 0.035, 6, '#2c2e30', S.metal);
}
/** What people keep on a balcony: washing over the railing, a chair */
function things(k, a, b, r, n) { const z = F(r); if (n % 5 === 0) for (let i = 0, x = a + 0.4 + ((n * 1.37) % 1.9); i < 2 + (n % 3); i++) { const w = 0.3 + ((n * 7 + i * 5) % 6) * 0.07; k.sheet(x, z + 0.72 - ((n * 3 + i * 4) % 5) * 0.1, x + w, z + 1.09, -1.225, CLOTH[(n * 2 + i * 5) % 9], S.plain); x += w + 0.06 + ((n + i) % 3) * 0.11; } if (n % 4 === 1) { const x = b - 1.1; k.box(x, -0.95, z + 0.36, x + 0.46, -0.5, z + 0.42, '#8c8478', S.plain, 'd'); k.box(x, -0.54, z, x + 0.46, -0.5, z + 0.9, '#8c8478', S.plain, 'd'); } }
/** One of the two long fronts, seen from outside; west(i): number of field i from the west */
function long(k, A, B, west, yard) {
  k.wall(A, B); frame(k, L, LONG, 0.4, (a, b, r, i) => {
    const n = west(i), c = (a + b) / 2, key = `${n} ${r}`; if (r === 11) return yard ? void k.sheet(a, 82, b, T(11), 0.1, BACK, S.plaster) : street(k, a, b, n);
    if ((n + r) % 2 === 0) { slot(k, a, a + 0.72, r); slot(k, b - 0.72, b, r); brick(k, a + 0.72, b - 0.72, r); if (r === 1) { k.box(a - 0.2, -1.17, SLABTOP - 0.1, b + 0.2, 0, SLABTOP + 0.03, SLAB, S.concrete, 'lu'); k.flat([[a - 0.2, -1.17], [b + 0.2, -1.17], [b + 0.2, 0], [a - 0.2, 0]], SLABTOP + 0.035, FELT, S.roof); } return; }
    door(k, a, a + 1.55, r); door(k, b - 1.55, b, r); k.sheet(a + 1.55, F(r), b - 1.55, T(r), 0.1, BACK, S.plaster); balcony(k, a - 0.2, b + 0.2, r, yard && GREEN.includes(key)); cupboard(k, c, r, (n * 7 + r * 3) % 4 < 2); if (yard && COOL.includes(key)) k.cooler(c - 0.1, F(r) + 1.36, -0.5); things(k, a, b, r, n * 5 + r * 3 + (yard ? 0 : 4));
  });
  for (const i of [1, 3, 5, 7]) { const x = yard ? LONG[i] + 0.31 : L - LONG[i] - 0.31, z = yard ? 87.2 : k.here(x, -0.2) - 0.1; k.box(x - 0.06, -0.14, z, x + 0.06, -0.02, SLABTOP + 0.35, PIPE, S.metal, 'dl'); }
}
/** Ground floor to the street: plain wall set back between the posts, doors to the two stairs, the pharmacy that gives this address on its own page. In which field it is, is a guess after the point there */
function street(k, a, b, n) {
  k.sheet(a, 82, b, T(11), 0.42, BACK, S.plaster); k.quad([a, 0.16, T(11)], [a, 0.42, T(11)], [b, 0.42, T(11)], [b, 0.16, T(11)], SLAB, S.plaster); for (const x of [a, b]) k.side(0.1, 82, 0.42, T(11), x, POST, S.plaster); const c = (a + b) / 2;
  if (n === 2) { const z = high(k, a, b, -0.2) + 0.03, t = T(11) + 0.12; k.box(a, 0.24, z - 0.6, b, 0.42, z, '#9d988e', S.plaster, 'dl'); k.shop(a + 0.05, z, b - 0.05, t, 0.3, { n: 4, door: 2, col: '#8f9598' }); k.board(a - 0.1, t - 0.04, b + 0.1, F(10) - 0.2, -0.03, { g: '#eeedea', d: 0.1, px: 60, t: [['ავერსი', 0.07, 0.14, 0.36, 0.72, '#c52231'], ['აფთიაქი', 0.57, 0.27, 0.34, 0.5, '#c52231']] }); }
  else if (n === 3 || n === 6) { const z = high(k, c - 1, c + 1, -0.2) + 0.04; k.box(c - 1.05, 0.3, z - 0.6, c + 1.05, 0.42, Math.min(T(11), z + 2.3), IRON, S.metal, 'dl'); k.glaze(c - 0.95, z, c + 0.95, Math.min(T(11) - 0.08, z + 2.2), 0.28, 2, 1, PANE, S.glassDark); k.box(c - 1.3, -0.5, z - 0.7, c + 1.3, 0.42, z, '#9d988e', S.plaster, 'dl'); } else for (const x of [c - 1.2, c + 1.2]) { k.sheet(x - 0.6, T(11) - 0.85, x + 0.6, T(11) - 0.2, 0.4, IRON, S.metal); k.glaze(x - 0.55, T(11) - 0.8, x + 0.55, T(11) - 0.25, 0.38, 2, 1, PANE, S.glassDark); }
}
/** The west end: three fields in the same pattern, narrower balconies, the way down to the cars under the corner by the street */
function west(k) {
  k.wall([0, D], [0, 0]); frame(k, D, END, 0.5, (a, b, r, i) => {
    if (r === 11) { if (i) return void k.sheet(a, 82, b, T(11), 0.1, BACK, S.plaster); k.sheet(a, 82, b, T(11), 0.5, '#2f3234', S.slat); for (const x of [a, b]) k.side(0.1, 82, 0.5, T(11), x, POST, S.plaster); return; }
    const left = i === 1, s = (x0, x1) => (left ? [a + b - x1, a + b - x0] : [x0, x1]); if ((i + r) % 2 === 0) { if (i === 1) { slot(k, a, a + 0.72, r); brick(k, a + 0.72, b, r); } else { slot(k, a, a + 1.6, r); brick(k, a + 1.6, b, r); } return; }
    brick(k, ...s(a, a + 1.7), r); k.sheet(...((q) => [q[0], F(r), q[1], T(r)])(s(a + 1.7, b - 1.4)), 0.1, BACK, S.plaster); door(k, ...s(b - 1.4, b), r); balcony(k, a - 0.25, b + 0.25, r, false); things(k, a, b, r, i * 5 + r * 3 + 2);
  });
}
/** Panels on a slope that rises from y0 to y1: pairs of columns side by side, rows of half cells, thin legs */
function solar(k, x0, x1, y0, z0, y1, z1, pairs, rows, legs) {
  const w = (x1 - x0) / pairs, at = (x, t, up = 0) => [x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + up], line = (a, b, t, c, h) => k.quad(at(a, t - h, 0.03), at(b, t - h, 0.03), at(b, t + h, 0.03), at(a, t + h, 0.03), c, S.metal);
  for (let i = 0; i < pairs; i++) { const a = x0 + i * w + 0.03, b = a + w - 0.06, o = 16 * ++k.no; k.quad(at(a, 0), at(b, 0), at(b, 1), at(a, 1), '#4a5058', S.glassDark, [[o, 0], [o + 2, 0], [o + 2, rows], [o, rows]]); k.deep(2).quad(at(a, 0, -0.09), at(a, 1, -0.09), at(b, 1, -0.09), at(b, 0, -0.09), '#4a4e52', S.metal).deep(); for (let j = 1; j < rows; j++) line(a, b, j / rows, j % 2 ? '#566270' : '#77828d', (j % 2 ? 0.012 : 0.02) / Math.hypot(y1 - y0, z1 - z0)); const m = (a + b) / 2; k.quad(at(m - 0.014, 0, 0.03), at(m + 0.014, 0, 0.03), at(m + 0.014, 1, 0.03), at(m - 0.014, 1, 0.03), '#64707c', S.metal); }
  for (const t of [0, 1]) k.quad(at(x0, t, -0.05), at(x1, t, -0.05), at(x1, t), at(x0, t), '#a9b0b5', S.metal);
  for (let i = 0; i <= legs; i++) { const x = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / legs; k.beam(at(x, 0, -0.1), at(x, 1, -0.1), 0.06, 0.09, '#7f878c', S.metal); for (const t of y1 - y0 > 3 ? [0.06, 0.5, 0.94] : [0.08, 0.92]) { const p = at(x, t, -0.1); k.beam([p[0], p[1], DECK], p, 0.06, 0.06, '#7f878c', S.metal); } }
}
function roof(k) {
  k.at(); k.flat([[0.25, 0.25], [L - 0.25, 0.25], [L - 0.25, D - 0.25], [0.25, D - 0.25]], DECK, '#6b7073', S.roof);
  const C = [[0, 0], [L, 0], [L, D], [0, D]]; C.forEach((a, i) => { const b = C[(i + 1) % 4], w = k.wall(a, b); k.box(0, 0.005, SLABTOP, w, 0.25, RIM - 0.05, RAW, S.plaster, 'dufbl'); k.box(-0.02, -0.02, RIM - 0.05, w + 0.02, 0.28, RIM, '#8d9aa6', S.metal, 'fb'); const m = k.wall(b, a); k.sheet(0.25, DECK, m - 0.25, RIM - 0.04, -0.25, CREAM, S.plaster); });
  k.at(); solar(k, 0.5, 42, 0.6, 118.05, 7.3, 119.45, 18, 8, 9); for (const [a, b, n] of [[0.6, 5, 2], [14.6, 27, 6], [36, 42.3, 3]]) solar(k, a, b, 12.5, 118.1, 14.2, 118.7, n, 2, n);
  for (const [a, b, p, q] of [[5.8, 16.6, 8.9, 11.9], [27.4, 38, 33, 35.2]]) { k.box(a, 8.1, DECK, b, 11.6, HUT - 0.1, CREAM, S.plaster, 'du'); k.box(a - 0.06, 7.95, HUT - 0.1, b + 0.06, 11.75, HUT, '#62686c', S.roof, 'd'); k.sheet(p, DECK, q, HUT - 0.3, 8.09, '#1b1d1f', S.plaster); k.box(p - 0.05, 8.04, HUT - 0.3, q + 0.05, 8.1, HUT - 0.24, '#b9b9ac', S.metal, 'l'); }
  k.tube([[37.9, 9.6, 119.2], [38.75, 9.6, 119.22], [39.15, 9.6, 118.85], [39.2, 9.6, DECK]], 0.4, 10, '#b4bbbf', S.metal); k.box(41.2, 8.7, DECK, 42, 9.5, DECK + 0.35, '#3c4145', S.metal, 'd'); k.tube([[42, 7.2, 119.3], [42.25, 7.6, 118.4], [42.25, 8.3, 117.2]], 0.035, 5, '#d9dbd9', S.metal);
}
export function solumhouse(ground) {
  const k = start(ground); long(k, [0, 0], [L, 0], (i) => i + 1, true); long(k, [L, D], [0, D], (i) => 8 - i, false); west(k);
  // the east end: no windows, three fields of brick on every floor
  k.wall([L, 0], [L, D]); frame(k, D, END, 0.52, (a, b, r) => { if (r === 11) k.sheet(a, 80, b, T(11), 0.05, RAW, S.concrete); else k.sheet(a, F(r), b, T(r), 0.05, BRICK, S.brick); });
  roof(k); return { k };
}
export const solumTop = (u, v) => (v > 8 && v < 11.7 && ((u > 5.6 && u < 16.8) || (u > 27.2 && u < 38.2)) ? HUT : RIM) - zero;

/** Garages between the yard and the block: roofs of felt with a pale seam at every second post, wide gates and small doors in turn */
const G0 = 0.7, G1 = 43, GY = -5.5, EAVE = 87.05, WALLTOP = 87.35, SEAMS = [1, 3, 5, 7].map((i) => LONG[i]);
export function solumgarage(ground) {
  const k = start(ground), w = k.wall([G0, GY], [G1, GY]), X = (u) => u - G0, foot = low(k, 0, w, -0.3) - 0.5; k.sheet(0, foot, w, EAVE, 0, '#b5ada0', S.plaster);
  for (const [a, b, gate] of [[2.2, 3.8], [5.8, 11.1, 1], [13.4, 14.9], [17, 22.3, 1], [24, 25.5], [27.4, 32.7, 1], [34.6, 36.1], [38, 42.2, 1]]) { const z = high(k, X(a), X(b), -0.2) + 0.05, t = Math.min(86.75, z + (gate ? 2.7 : 2.2)); k.box(X(a) - 0.08, -0.05, z - 0.5, X(b) + 0.08, 0, t + 0.08, '#8f887c', S.plaster, 'dl'); k.sheet(X(a), z, X(b), t, -0.055, gate ? '#3b3532' : '#42413f', S.side); if (gate) for (const f of [0.24, 0.5, 0.76]) k.sheet(X(a + (b - a) * f) - 0.03, z, X(a + (b - a) * f) + 0.03, t, -0.06, '#1f1e1d', S.metal); k.box(X(b) - 0.32, -0.1, z + 1, X(b) - 0.28, -0.05, z + 1.2, '#8b8f91', S.metal, 'l'); }
  k.wall([G0, -0.05], [G0, GY]); k.poly([[0, 81], [-GY - 0.05, 81], [-GY - 0.05, EAVE], [0, WALLTOP]], 0, '#b5ada0', S.plaster); k.wall([G1, GY], [G1, -0.05]); k.poly([[0, 81], [-GY - 0.05, 81], [-GY - 0.05, WALLTOP], [0, EAVE]], 0, '#b5ada0', S.plaster); k.at();
  [G0 - 0.1, ...SEAMS, G1 + 0.1].reduce((a, b, i) => { k.quad([a, GY - 0.15, EAVE + 0.02], [b, GY - 0.15, EAVE + 0.02], [b, -0.03, WALLTOP], [a, -0.03, WALLTOP], ['', '#5d6266', '#5d6266', '#6b655d', '#5d6266', '#65615c'][i], S.roof, [[a, 0], [b, 0], [b, 5.5], [a, 5.5]]); return b; }); k.box(G0 - 0.1, GY - 0.17, EAVE - 0.12, G1 + 0.1, GY - 0.02, EAVE + 0.03, '#45494c', S.metal, 'l');
  for (const u of SEAMS) { k.beam([u, GY - 0.2, EAVE + 0.07], [u, -0.05, WALLTOP + 0.05], 0.14, 0.12, '#b9b7b0', S.metal); const z = k.here(u, GY - 0.2); k.box(u - 0.05, GY - 0.12, z, u + 0.05, GY - 0.02, EAVE - 0.1, PIPE, S.metal, 'dl'); }
  return { k };
}
export const garageRoof = () => WALLTOP - zero;
