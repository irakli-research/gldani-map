// Houses between the blocks that only photographs from the air show well: the small church of dark stone beside block 21 in the first microdistrict, a high nave between two low aisles under red iron,
// and the long flat hall east of it, with pale frames round its tall windows, a roof of ribbed slabs and two canopies on the garden side.
// Read by eye off a news photograph of 2 June 2023 (commersant.ge; looked at only, nothing of it is kept or shown here) whose camera was worked out, outlines compared with a satellite picture of June 2026.
// On Teimuraz Bochorishvili street: the villa with the round corner, sand-coloured stone and tall windows, its neighbour under red iron and the low house between them, after a news photograph of December 2019 from the east, looked at only.
// Assumed: the walls that face away from those cameras, the door of the church, what the hall is used for (no board says it), both heights to about half a metre.
import { S } from './kit.js';
import { prepare } from './midhouses.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';
import { yard, yardTop } from './workyards.js';

const at = (P, o) => ({ at: P, ...o }), RED = '#8f4439', STONE = '#6b6862', PALE = '#c4bdad', BEIGE = '#c9bb9f', IRON = '#8f9899', NAVE = [172.7, -732.1, 191, -733.3], HALL = [220.6, -719.4, 277, -719.4];
/** Arched window in the wall set last: middle, sill, width, height of the straight part, with a raised frame of pale stone */
const arch = (k, x, z, w, h, frame = PALE) => { const P = (r) => [[x - w / 2 - r, z - r], [x + w / 2 + r, z - r], ...k.arc(x - w / 2, x + w / 2, z + h, 6, r).reverse()]; k.poly(P(0.16), -0.05, frame, S.stone); k.poly(P(0), -0.07, '#3a4145', S.glass); };
/** The villa with the round corner: outline in metres along and away from its south wall, walls, eaves with a dark edge, stone round the tall windows, a balcony in the corner */
function roundvilla(k, P) {
  const A = P(-516, -1700.4), B = P(-506.4, -1703), L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], W = ([u, v]) => [A[0] + d[0] * u - d[1] * v, A[1] + d[1] * u + d[0] * v], R = 4, low = 19, F = 23.5, T = 27.2, TOP = 28, SAND = '#c2995c', CREAM = '#e3dccb';
  const round = (e) => Array.from({ length: 8 }, (_, i) => { const t = (i * Math.PI) / 14; return [10 - R + Math.cos(t) * (R + e), 11.5 - R + Math.sin(t) * (R + e)]; }), O = (e) => [[-e, -e], [6.9 - e, -e], [6.9 - e, -1.3 - e], [10 + e, -1.3 - e], ...round(e), [-e, 11.5 + e]];
  const wall = (e, z0, z1, col, m) => { const Q = O(e); Q.forEach((a, i) => k.sheet(0, z0, k.wall(W(a), W(Q[(i + 1) % Q.length])), z1, 0, col, m)); }, side = (a, b) => k.wall(W(a), W(b));
  wall(0, low, T, CREAM, S.plaster); wall(0.6, T, TOP, CREAM, S.plaster); wall(0.66, T - 0.02, T + 0.14, '#4a3b38', S.metal); side([0, 0], [10, 0]); k.flat([...O(0.6)].reverse(), T + 0.02, '#cfc7b4', S.plaster); k.flat(O(0.6), TOP - 0.02, '#5d504a', S.roof);
  const tall = (a, b, lo, hi, n = 1, m = 2) => { k.glaze(a, lo, b, hi, -0.06, n, m, '#5f6f75', S.glass); };
  // east wall: stone round two tall windows, then plaster with a door to a shallow balcony
  side([10, -1.3], [10, 7.5]); k.sheet(0, low, 2.7, T, -0.03, SAND, S.brick); tall(0.55, 2, F + 0.35, T - 0.35); tall(0.55, 2, 20.9, 22.6, 1, 2); k.sheet(4.5, low, 6.1, F - 0.2, -0.03, SAND, S.brick); tall(4.5, 6.1, F, T - 0.4, 2, 2); tall(4.5, 6.1, 20.7, 22.7, 2, 1);
  k.box(4.1, -0.55, F - 0.28, 6.5, 0, F - 0.05, CREAM, S.plaster); bars(k, 4.15, -0.5, 6.45, F); for (const u of [4.15, 6.42]) k.box(u, -0.5, F + 0.95, u + 0.04, 0, F + 1, IRONS, S.metal);
  // south side: the stone corner that stands forward, the balcony beside it
  side([6.9, -1.3], [10, -1.3]); k.sheet(0, low, 3.1, T, -0.03, SAND, S.brick); tall(1.3, 2.7, F + 0.35, T - 0.35); tall(1.3, 2.7, 20.9, 22.6); side([0, 0], [6.9, 0]); k.sheet(2.2, low, 5.6, T, -0.03, SAND, S.brick); tall(3.4, 4.8, F, T - 0.7, 1, 2); tall(3.2, 4.9, 20.8, 22.5, 2, 1); tall(0.6, 1.6, F + 0.9, T - 0.9, 1, 1);
  k.box(1.7, -1.3, F - 0.3, 6.9, 0, F - 0.05, CREAM, S.plaster); bars(k, 1.75, -1.25, 6.9, F); k.box(1.75, -1.25, F + 0.95, 1.79, 0, F + 1, IRONS, S.metal);
  side([0, 11.5], [0, 0]); tall(2, 3.4, F + 0.9, T - 0.9, 2, 1); tall(7, 8.4, F + 0.9, T - 0.9, 2, 1); side([6, 11.5], [0, 11.5]); tall(1.5, 2.9, F + 0.9, T - 0.9, 2, 1); tall(1.5, 2.9, 21, 22.5, 2, 1); k.at();
}
const IRONS = '#33302f', bars = (k, a, y, b, z) => { k.box(a, y, z + 0.95, b, y + 0.04, z + 1, IRONS, S.metal); for (let i = 0, n = Math.round((b - a) / 0.22); i <= n; i++) { const x = a + ((b - a) * i) / n; k.box(x - 0.01, y, z, x + 0.01, y + 0.02, z + 0.95, IRONS, S.metal, 'du'); } };
const MANOR = [-513.4, -1685.5, -502, -1677.8], RED2 = '#9c3f45', CORN = '#dcc680';
export const AIR = {
  redchapel: { g: 51.2, o: [182, -727], houses: [
    at(NAVE, { v: [2.8, 9.1], t: 9.3, roof: 'gable', rise: 2.3, e: 0.35, col: RED, two: RED, wall: STONE, mat: S.brick }),
    at(NAVE, { v: [0, 2.8], t: 5.3, rise: 1.4, e: 0.25, col: RED, wall: STONE, mat: S.brick, bare: [2] }), at(NAVE, { v: [9.1, 11.9], t: 6.7, rise: -1.4, e: 0.25, col: RED, wall: STONE, mat: S.brick, bare: [0] })], more(k, P) {
    const A = P(172.7, -732.1), B = P(191, -733.3), n = [(B[1] - A[1]) / -18.34, (B[0] - A[0]) / 18.34], C = [B[0] + n[0] * 11.9, B[1] + n[1] * 11.9], D = [A[0] + n[0] * 11.9, A[1] + n[1] * 11.9], g = 51.3;
    k.wall(B, C); k.poly([[2.8, 58], [9.1, 58], [9.1, 60.55], [5.95, 62.78], [2.8, 60.55]], -0.03, PALE, S.plaster); arch(k, 1.5, g + 1.8, 0.5, 1); arch(k, 5.95, g + 1.9, 0.5, 1.9); arch(k, 10.5, g + 1.8, 0.5, 1); for (const x of [4.1, 7.8]) { k.poly([[x - 0.75, g + 4.1], [x + 0.75, g + 4.1], ...k.arc(x - 0.75, x + 0.75, g + 4.1, 8).reverse().slice(1, -1)], -0.05, '#3b3a38', S.plaster); arch(k, x, g + 1.9, 0.45, 1.5); }
    for (const [p, q] of [[A, B], [C, D]]) { k.wall(p, q); for (const x of [3.2, 9.2, 15.1]) arch(k, x, g + 2, 0.5, 1.3); }
    k.wall(D, A); arch(k, 5.95, g + 0.1, 1.7, 2.1); k.box(4.5, -0.9, g - 0.4, 7.4, 0, g + 0.1, '#99958b', S.concrete, 'dl'); arch(k, 5.95, g + 4.4, 0.55, 1.5); k.at(); } },
  framehall: { g: 51.4, o: [250, -702], houses: [
    at(HALL, { w: 22.4, t: 5.2, roof: 'flat', col: '#67635e', rim: '#a9a49a', wall: '#b3a892', spots: [[1, 1, 55.4, 7, '#716d68'], [1, 7, 55.4, 7.25, '#2e2c2b'], [1, 19, 55.4, 21.4, '#5f5b57']], open: { 2: [['w', 1, 9.4, 4, 1.3, 1.5, 0.9], ['w', 12, 55, 14, 1.3, 1.9, 0.9]], 3: [['w', 2, 20, 5, 1.4, 2, 0.9]], 1: [['w', 9, 21, 4, 1.4, 1.8, 0.9]] }, bits: [6, 13, 20, 27, 34, 41, 48].flatMap((u, i) => [[u, 15.4, 0.9, 0.3, 0.35, '#b9a48c'], [u + 2.6, 11.6, 0.9, 0.3, 0.35, i % 3 ? '#a8a49b' : '#a0614a']]) }),
    at([267.2, -697, 282.8, -697], { w: 15, t: 4.8, roof: 'flat', col: '#6d6964', rim: '#a9a49a', wall: '#b3a892', open: { 1: [['w', 1, 14, 5, 1.3, 1.6, 0.9]], 2: [['w', 1, 14.6, 5, 1.3, 1.6, 0.9]] } }), at([276.9, -711.4, 282.8, -711.4], { w: 14.5, t: 3.8, roof: 'flat', col: '#5e5a56', rim: '#9f9a90', wall: '#aba08a', open: { 1: [['g', 4, 3.4, 2.9, '#6c7a80']] } })], more(k, P) {
    const g = 51.5, T = 56.6; k.wall(P(220.6, -719.4), P(277, -719.4)); // tall windows between pale frames that stand forward in turn
    for (const [a, b, d] of [[0.6, 6.6, 0.1], [7.2, 12.2, 0.75], [12.8, 23.8, 0.1], [24.4, 29.2, 0.75], [29.8, 40.6, 0.1], [41.2, 46.2, 0.75], [46.8, 55.8, 0.1]]) { k.glaze(a + 0.35, g + 0.5, b - 0.35, T - 0.7, -d, Math.round((b - a) / 1.5), 2, '#5d7373', S.glass); k.box(a, -d - 0.25, g - 0.5, a + 0.35, 0, T + 0.25, BEIGE, S.plaster, 'd'); k.box(b - 0.35, -d - 0.25, g - 0.5, b, 0, T + 0.25, BEIGE, S.plaster, 'd'); k.box(a + 0.35, -d - 0.25, T - 0.7, b - 0.35, 0, T + 0.25, BEIGE, S.plaster); k.box(a + 0.35, -d - 0.12, g - 0.5, b - 0.35, 0, g + 0.5, '#a89d88', S.plaster, 'd'); }
    for (const [a, b, h, c] of [[10.4, 17.2, 2.9, '#a04a50'], [18, 25.1, 3.1, IRON], [25.7, 31.3, 2.8, IRON]]) { k.quad([a, -3.1, g + h - 0.35], [b, -3.1, g + h - 0.35], [b, -0.3, g + h], [a, -0.3, g + h], c, S.rib); k.deep(1); k.quad([a, -0.3, g + h - 0.03], [b, -0.3, g + h - 0.03], [b, -3.1, g + h - 0.38], [a, -3.1, g + h - 0.38], '#6f7474', S.metal); k.deep(); for (const x of [a + 0.1, b - 0.1]) k.box(x - 0.04, -3.05, k.here(x, -3) - 0.3, x + 0.04, -2.97, g + h - 0.37, '#6d7376', S.metal); } k.at(); } },
  tinvilla: { g: 20.5, o: [-521, -1692], houses: [at([-528.1, -1697, -517.3, -1700], { w: 13.2, t: 4.6, roof: 'gable', rise: 1, col: '#b9bfbd', wall: '#c9bb98', open: { 0: [['d', 2], ['w', 4, 10.5, 2, 1.3, 1.5]], 3: [['w', 2, 12, 3, 1.3, 1.5]] } })] },
  redvilla: { g: 21.3, o: [-510, -1678], houses: [
    at(MANOR, { w: 16.2, t: 6.7, roof: 'hip', rise: 3.2, e: 0.5, col: RED2, wall: CORN, open: { 0: [['w', 0.6, 3.6, 1, 1.5, 1.9], ['d', 2], ['w', 11.4, 13.4, 1, 1.5, 1.5]], 1: [['w', 1.5, 15, 4, 1.5, 1.5]], 2: [['w', 1.5, 12.5, 3, 1.5, 1.5]], 3: [['w', 1.5, 15, 4, 1.5, 1.5]] } }),
    at([-513.44, -1678.29, -509.41, -1684.26], { w: 7, t: 6.7, roof: 'gable', rise: 2.5, e: 0.45, col: RED2, wall: CORN, bare: [0, 2, 3] })], more(k, P) { const [d, n] = [[0.829, 0.56], [-0.56, 0.829]], W = (u, v) => P(-513.4 + d[0] * u + n[0] * v, -1685.5 + d[1] * u + n[1] * v), E = 28, F = 24.9;
    k.wall(W(4, -1.2), W(11, -1.2)); k.poly([...k.arc(1.5, 5.5, E - 0.1, 12)].reverse(), -0.06, '#efe9da', S.plaster); k.poly([...k.arc(1.75, 5.25, E, 12)].reverse(), -0.09, '#56636a', S.glass); for (const x of [2.5, 3.46, 4.4]) k.box(x, -0.13, E, x + 0.09, -0.08, E + 1.3, '#efe9da', S.metal);
    for (const x of [1, 2.9, 4.8]) { k.glaze(x, E - 2, x + 1.2, E - 0.5, -0.04, 1, 1, '#6f7c82', S.glass); k.glaze(x, F - 2.3, x + 1.2, F - 0.7, -0.04, 1, 1, '#6f7c82', S.glass); } k.box(-3.9, -0.5, F - 0.15, 9.8, 0, F + 0.1, '#ece5d3', S.plaster); k.at(); } },
  roundvilla: { g: 20.2, o: [-510, -1697], houses: [], more: roundvilla },
};
export const AIRS = prepare(AIR), AIRFORMS = Object.keys(AIR);
export const fromair = (form) => (ground) => { const q = AIR[form], { k } = yard(form, AIRS, {})(ground); k.from(0, 0, -q.g); k.at(); q.more?.(k, (x, y) => [x - q.o[0], y - q.o[1]]); return { k }; };
export const fromairTop = (form) => (form === 'roundvilla' ? (x, y) => { const X = x + 6, Y = y + 3.4, u = X * 0.965 - Y * 0.261, v = X * 0.261 + Y * 0.965; return u > 0 && u < 10 && v > 0 && v < 11.5 ? 7.8 : 0.4; } : yardTop(form, AIRS, {}));
