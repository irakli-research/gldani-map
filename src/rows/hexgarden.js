// Public kindergarten no. 205 in the fifth microdistrict: a round hall under a ribbed cone, three wings of six-sided rooms round it, one storey between them.
// No photograph of it from the street was found. Plan, roofs, colours and the pale yard follow satellite pictures of June 2022 and June 2024 (looked at only), its height the length
// of its walls on them; windows, doors, plinth and railings are assumed.
import { inset } from '../mall/front.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const ZERO = 78.6, FLOOR = 79.3, FOOT = 76.4, STOREY = 3.3, TOP = FLOOR + 2 * STOREY + 0.3, WALL = '#e4d7a4', RIM = '#d9d3c4', FELT = '#74766f', PVC = '#eceae3', BASE = '#a39c8e';
/** A wing to the east, from the hall outwards and back: two small rooms at its end, two larger ones before them; the other two are turned by a third */
const WING = [[11.8, -2.2], [17.8, -4.2], [17.4, -8.6], [21.8, -11.3], [25.9, -8.9], [29.5, -10.8], [33.3, -8.5], [33.3, -4.4], [29.8, -2.1], [29.8, 2.1], [33.3, 4.4], [33.3, 8.5], [29.5, 10.8], [25.9, 8.9], [21.8, 11.3], [17.4, 8.6], [17.8, 4.2], [11.8, 2.2]];
/** Between two wings, east as the middle between them: the room that stands out, and the two that join it to the wings */
const MID = [[10.3, -4.6], [15.2, -4.8], [19, -3], [19, 3], [15.2, 4.8], [10.3, 4.6]], SIDE = [[10.3, 4.6], [15.2, 4.8], [16.15, 10.77], [12.54, 13.3], [7.65, 9.44]], OTHER = SIDE.map(([x, y]) => [x, -y]).reverse();
/** Which way each gap looks and the colours of its roofs: north-east, west, south-east */
const GAPS = [[Math.PI / 3, '#ded6d2', '#46635f'], [Math.PI, '#e2dcd6', '#c0a29c'], [-Math.PI / 3, '#c9b2a4', '#46635f']];
const turn = (R, a) => { const c = Math.cos(a), s = Math.sin(a); return R.map(([x, y]) => [x * c - y * s, x * s + y * c]); }, round = (r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [r * Math.cos(a0 + (i * 2 * Math.PI) / n), r * Math.sin(a0 + (i * 2 * Math.PI) / n)]);
/** Height of the roof at x, y: the hall rises over the wings */
export const hexTop = (x, y) => TOP - ZERO + (Math.hypot(x, y) < 9.6 ? 2 : 0);
/** Flat roof with a low wall round it; hole: what stands on it */
export function deck(k, R, z, col, hole) { const I = inset(R, 0.24); k.at(); k.flat(I, z - 0.32, col, S.roof, hole ? [hole] : []); R.forEach((a, i) => { const j = (i + 1) % R.length, b = R[j]; k.quad([...a, z], [...b, z], [...I[j], z], [...I[i], z], RIM, S.concrete); k.quad([...I[j], z - 0.32], [...I[i], z - 0.32], [...I[i], z], [...I[j], z], RIM, S.concrete); }); }
/** Wall from a to b: render over a plinth, one wide window to a room in each storey from `from` on */
function side(k, a, b, top, { from = 0, col = WALL, door = false, blank = false } = {}) {
  const L = k.wall(a, b), n = Math.round((top - 0.3 - FLOOR) / STOREY), w = Math.min(2.9, L - 0.9); k.sheet(0, FOOT, L, FLOOR, 0, BASE, S.concrete); k.sheet(0, FLOOR, L, top, 0, col, S.plaster);
  for (let i = from; i < n; i++) { const z = FLOOR + i * STOREY, m = L / 2, y = -0.03; if (i || from) k.box(0, -0.05, z - 0.12, L, 0, z + 0.12, RIM, S.concrete, 'l'); if (blank) continue; if (door && !i) { k.window(m - 1.1, z + 0.02, m + 1.1, z + 2.5, y, { n: 2, sub: 0.82, col: '#7a5a45' }); k.box(m - 1.7, -1.5, z + 2.7, m + 1.7, 0, z + 2.86, RIM, S.concrete); k.steps(m - 1.6, m + 1.6, z, -0.02, 4); continue; } k.window(m - w / 2, z + 0.85, m + w / 2, z + 2.55, y, { n: 3, sub: 0.3, col: PVC, glass: '#79858a', sill: true }); }
  k.box(0, -0.06, top - 0.16, L, 0, top, RIM, S.concrete, 'l'); k.at();
}
export function hexgarden(ground) {
  const k = opener(TEMKA, ZERO)(ground), third = (2 * Math.PI) / 3, R = [0, 1, 2].flatMap((i) => [...turn(WING, i * third), ...turn([28, 44, 60, 76, 92].map((d) => [11.9 * Math.cos((d * Math.PI) / 180), 11.9 * Math.sin((d * Math.PI) / 180)]), i * third)]), n = WING.length + 5;
  // wings and the ring round the hall: one roof; walls that look over the low rooms begin above them
  R.forEach((a, i) => { const j = i % n, b = R[(i + 1) % R.length], outer = j > 1 && j < 15; side(k, a, b, TOP, outer ? { col: j % 3 ? WALL : '#e9dfb9' } : { from: 1, col: '#ddd6c6', blank: j !== 1 && j !== 15 && (j < 18 || j > 21) }); }); deck(k, R, TOP, FELT, round(9.1, 24)); k.flat(round(11.55, 36), TOP - 0.3, '#8f918a', S.concrete, [round(9.1, 24)]);
  // low rooms between the wings; the way in is from the paved yard in the south-east
  GAPS.forEach(([a, mid, flank], g) => { const M = turn(MID, a), z = FLOOR + STOREY + 0.55; for (const i of [1, 2, 3]) side(k, M[i], M[i + 1], z, { col: '#e6e0d2', door: i === 2 && g === 2 }); for (const [p, q] of [[M[0], M[1]], [M[4], M[5]]]) { const L = k.wall(p, q); k.sheet(0, FLOOR, L, z, 0, '#e6e0d2', S.plaster); } deck(k, M, z, mid); [[SIDE, 1], [OTHER, 2]].forEach(([P, i]) => { const Q = turn(P, a); side(k, Q[i], Q[i + 1], z - 0.3, { col: '#e6e0d2' }); deck(k, Q, z - 0.3, flank); }); });
  // the hall: a drum with small dark openings under the eaves, a cone of 24 folds, a vent beside its tip
  k.at(); const D = round(9.1, 48), ze = TOP + 0.55, zr = ze + 1.75; k.hull(D, TOP - 0.4, ze + 0.1, '#c9c8c0', S.plaster); for (let i = 0; i < 24; i++) { const a = D[i * 2], b = D[i * 2 + 1], L = k.wall(a, b); k.sheet(0.25, TOP - 0.05, L - 0.25, TOP + 0.32, -0.03, '#2b2f31', S.gloss); }
  k.at(); const E = round(9.55, 48).map(([x, y], i) => [x, y, ze + (i % 2 ? 0.24 : 0)]), I = round(0.6, 48).map(([x, y]) => [x, y, zr]); E.forEach((a, i) => { const j = (i + 1) % 48; k.quad(a, E[j], I[j], I[i], i % 2 ? '#aeb2ad' : '#b5b9b3', S.metal); }); k.flat(round(0.62, 16), zr + 0.01, '#9a9f9b', S.metal); k.box(-2.4, 0.1, ze + 1, -1.5, 0.8, zr + 0.35, '#5f6462', S.metal, 'd');
  return { k };
}
