// Behind the bridge building: the brick restaurant round a small court, its roofs of blue and green sheet, the black flat roof over the market hall.
// After photographs from the roof of a tower near by (2025) and satellite pictures, looked at only. Hidden walls, doors and what stands in the court are assumed.
// Axes: x and y as on the board, from the spot given in pipeline/models.py; heights above the zero of the map.
import { S } from './kit.js';
import { around, letters, opener } from './parts.js';
import { SOUTH } from './sheet.js';

const BRICK = '#7f5a4b', GREY = '#a3a8a8', RUST = '#74483a', BLUE = '#4f7fa6', TEAL = '#4a7a72', DARK = '#26463c', WHITE = '#d9d6cd', FELT = '#454647', CONC = '#98917f', BROWN = '#4a3029';
const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
/** Sheet laid on a slope over a rectangle; z: its height at the four corners a b, c b, c d, a d; ribs run down along `run` */
export function sheet(k, [a, b, c, d], z, col, run = 'x', edge = 0.12) {
  const P = [[a, b, z[0]], [c, b, z[1]], [c, d, z[2]], [a, d, z[3]]], w = c - a, l = d - b; k.quad(...P, col, S.slat, run === 'x' ? [[0, 0], [w, 0], [w, l], [0, l]] : [[0, 0], [0, w], [l, w], [l, 0]]); k.deep(1); k.quad(...P.map(([x, y, h]) => [x, y, h - edge]).reverse(), '#6f6c66', S.metal); k.deep();
  P.forEach((p, i) => { const q = P[(i + 1) % 4]; k.quad([p[0], p[1], p[2] - edge], [q[0], q[1], q[2] - edge], q, p, col, S.metal); });
}
const post = (k, x, y, z0, z1, r = 0.07, col = BROWN) => k.box(x - r, y - r, z0, x + r, y + r, z1, col, S.metal, 'ud');
export const COURT = [[10, -14], [17, -14], [17, 7], [10, 7]];
export function courtyard(ground) {
  const Z = 60.2, k = opener(SOUTH, Z)(ground), foot = Z - 1.2, T = 66.5;
  // the front house along the street and the wing behind it
  around(k, [...box(10, -14, 17, 7), [10, -14]], (L, i) => { k.sheet(0, foot, L, i === 3 ? 66 : T, 0, i === 0 ? '#8d8578' : BRICK, i === 0 ? S.plaster : S.brick); if (i === 1) { for (const x of [3.4, 5.4, 7.4, 12.6, 15.6]) { k.plate([[x - 0.55, 64], [x + 0.55, 64], [x + 0.55, 65.3], ...k.arc(x - 0.55, x + 0.55, 65.3, 6, 0).slice(1, -1).reverse().map(([u, z]) => [u, 65.3 + (z - 65.3) * 0.45]), [x - 0.55, 65.3]], 0, 0.05, '#5a4038', S.slat); k.box(x - 0.65, -0.12, 63.88, x + 0.65, 0, 64, '#a08b7a', S.concrete); } k.cooler(9.6, 63.5); k.cooler(17.6, 63.4); k.cooler(18.9, 64.4); for (const [a, b] of [[1.2, 4.2], [5.4, 8.4], [12.6, 15.6], [16.6, 19.6]]) k.glaze(a, 60.9, b, 62.7, -0.03, 4, 2, '#4a4d50'); k.window(9.4, Z, 11.6, 62.6, -0.03, { n: 2, sub: 0.8, col: BROWN, glass: '#54595c' }); } if (i === 2) { k.glaze(1.6, 63.9, 3.4, 65.2, -0.03, 2, 1, '#6c7377'); k.cooler(4.8, 64.2); } });
  around(k, [[10, 8], [-1, 8], [-1, 2], [10, 2]], (L) => { k.sheet(0, foot, L, 64.4, 0, '#a79f91', S.plaster); });
  sheet(k, [9.6, -14.3, 17.5, 3.4], [66.1, T + 0.12, T + 0.12, 66.1], GREY); sheet(k, [9.6, 3.4, 17.6, 7.4], [66.12, T + 0.15, T + 0.15, 66.12], '#c9cbca'); sheet(k, [-1.3, 1.7, 9.8, 8.4], [64.4, 65, 65, 64.4], '#a9adac'); for (const y of [-9.4, -3.8]) { k.at().box(13.2, y, 66.3, 13.8, y + 0.6, 67, '#8f9190', S.metal, 'd'); }
  // red-brown canopy over the pavement with the word for a place that serves khinkali
  sheet(k, [16.95, -12.6, 19.9, 6.8], [63.5, 62.65, 62.65, 63.5], RUST); for (const y of [-12, -7.6, -3.2, 1.4, 6.2]) post(k, 19.6, y, foot, 62.6); k.wall([19.95, -12.6], [19.95, 6.8]); k.box(0, 0, 62.35, 19.4, 0.06, 62.68, '#5d3429', S.metal); letters(k, 'სახინკლე', 6.6, 62.75, 13, 63.75, 0.1, '#e6e2d8', { thick: 0.08 }); k.at();
  // blue roofs along two sides of the court, a dark green fence under them; tiles, pavilions
  sheet(k, [7.9, -11, 10, 1.6], [63.3, 63.8, 63.8, 63.3], BLUE); sheet(k, [-1, -1.2, 8, 1.8], [63.3, 63.3, 63.75, 63.75], BLUE, 'y'); k.wall([-1, -1.25], [8, -1.25]); k.sheet(0, 62.3, 9, 63.25, 0, DARK, S.slat); k.wall([7.88, 1.6], [7.88, -11]); k.sheet(0, 62.3, 12.6, 63.25, 0, DARK, S.slat); k.at(); for (const x of [-0.8, 2.2, 5.2, 7.7]) post(k, x, -1.1, foot, 63.2); for (const y of [-10.8, -7.6, -4.4]) post(k, 8, y, foot, 63.2);
  sheet(k, [1.2, -7.6, 6.6, -2], [62.9, 62.9, 63.6, 63.6], '#7b5446', 'y'); for (const [x, y] of [[1.4, -7.4], [6.4, -7.4], [1.4, -2.2], [6.4, -2.2]]) post(k, x, y, foot, 62.9); sheet(k, [-8, -10.4, -4.6, -4.4], [63, 63.4, 63.4, 63], '#8d9bb5'); sheet(k, [-4.5, -10.4, -1, -4.4], [63.4, 63.05, 63.05, 63.4], '#5a6fa0'); for (const [x, y] of [[-7.8, -10.2], [-1.2, -10.2], [-7.8, -4.6], [-1.2, -4.6]]) post(k, x, y, foot, 63);
  // awning of dark green sheet between the round towers
  sheet(k, [-5.4, -18.2, -1.2, -12.6], [64.6, 63.9, 63.6, 64.3], '#2f5145'); for (const [x, y] of [[-5.2, -12.8], [-1.4, -12.9]]) post(k, x, y, foot, 63.6);
  // corrugated roofs between the house and the bridge, a terrace with a brown railing under them
  sheet(k, [9.8, -18.6, 18.4, -14], [63.2, 62.7, 63.2, 63.7], '#77756f'); sheet(k, [16.4, -19.4, 23.4, -14.8], [62.55, 62.1, 62.4, 62.85], '#6a6964'); for (const [x, y] of [[23.1, -19.1], [23.1, -15.1], [17.2, -14.4], [13.4, -14.4], [18.2, -18.8]]) post(k, x, y, foot, 62.3); k.hull(box(12.6, -19.6, 23.6, -14.6), foot, Z + 0.75, '#a58c85', S.plaster); k.flat(box(12.6, -19.6, 23.6, -14.6), Z + 0.75, '#8a7f76', S.concrete);
  around(k, [[23.5, -19.5], [23.5, -14.7], [17.2, -14.7]], (L) => { for (const h of [0.35, 0.65, 0.95]) k.box(0, 0, Z + 0.75 + h, L, 0.06, Z + 0.85 + h, BROWN, S.wood); for (let x = 0; x < L + 0.01; x += L / 4) k.box(x - 0.05, 0, Z + 0.75, x + 0.05, 0.08, Z + 1.75, BROWN, S.wood, 'd'); });
  return { k };
}
const inside = (R, x, y) => x > R[0] && x < R[2] && y > R[1] && y < R[3];
export const courtTop = (x, y) => (inside([9.6, -14.3, 17.5, 7.4], x, y) ? 6.4 : inside([-1, 1.7, 10, 8.4], x, y) ? 4.6 : inside([12.6, -19.6, 23.6, -14], x, y) ? 2.8 : 3.4);
/** Hall of the market: walls of blocks, one flat roof of black felt behind a low white wall */
export function markethall(ground) {
  const k = opener(SOUTH, 62)(ground), T = 65.3, R = [[-16, -13], [16, -13], [16, 13.2], [-16, 13.2]]; around(k, [...R, R[0]], (L, i) => { k.sheet(0, 59.6, L, T, 0, CONC, S.concrete); if (i === 1) for (const [a, b] of [[2, 4.4], [8.4, 11.6], [16, 19.2], [22, 24.4]]) k.shutter(a, 61, b, 63.6, -0.03, '#8f8d86'); if (i === 3) for (let x = 1.6; x < L - 4; x += 4.2) k.shutter(x, 62.4, x + 3.2, 64.6, -0.03, ['#8b9296', '#6f7f74', '#94897b'][Math.round(x) % 3]); }); k.at();
  k.flat(R, T - 0.25, FELT, S.roof); R.forEach((p, i) => { const q = R[(i + 1) % 4], n = i === 1 ? [-0.3, 0] : i === 3 ? [0.3, 0] : [0, i ? -0.3 : 0.3], w = i === 0 ? '#77736a' : WHITE; k.quad([...p, T], [...q, T], [q[0] + n[0], q[1] + n[1], T], [p[0] + n[0], p[1] + n[1], T], w, S.plaster); k.quad([p[0] + n[0], p[1] + n[1], T - 0.25], [p[0] + n[0], p[1] + n[1], T], [q[0] + n[0], q[1] + n[1], T], [q[0] + n[0], q[1] + n[1], T - 0.25], w, S.plaster); k.wall(p, q); k.box(0, -0.02, T - 0.35, Math.hypot(q[0] - p[0], q[1] - p[1]), 0, T, w, S.plaster, 'l'); k.at(); });
  for (let i = 0; i < 12; i++) { const a = -15 + ((i * 7.3) % 25), b = -11.5 + ((i * 5.1) % 19), w = 2.5 + (i % 4) * 1.6, d = 1.4 + (i % 3) * 1.5; k.flat(box(a, b, Math.min(a + w, 15.4), Math.min(b + d, 12.6)), T - 0.235 + i * 0.0008, ['#505152', '#3a3b3c', '#5a5953', '#48494a'][i % 4], S.roof); } for (const x of [-7.8, 0.4, 8.4]) k.box(x, -12.6, T - 0.24, x + 0.12, 12.8, T - 0.21, '#333435', S.roof);
  return { k };
}
export const marketTop = () => 3.4;
/** Long shed under green sheet at the back of the court */
export function greenshed(ground) {
  const k = opener(SOUTH, 60.9)(ground); around(k, [...box(-4, -6, 4, 6), [-4, -6]], (L, i) => { k.sheet(0, 59.6, L, 64.1, 0, '#a39b8c', S.plaster); if (i % 2 === 0) k.poly([[0, 64.1], [L, 64.1], [L / 2, 65]], 0, '#a39b8c', S.plaster); if (i === 0) k.glaze(1.4, 61.4, 6.4, 63, -0.03, 5, 1, '#6c7377'); else if (i % 2) { k.box(0, -0.62, 63.72, L, -0.5, 63.84, '#8d8f8c', S.metal); for (const x of [0.4, L - 0.5]) k.box(x, -0.58, 60, x + 0.1, -0.46, 63.74, '#8d8f8c', S.metal, 'd'); for (const x of [2.2, 5.4, 8.6]) k.window(x, 61.6, x + 1.2, 62.8, 0, { n: 2, col: '#6c7377' }); } }); k.at();
  sheet(k, [-4.5, -6.5, 0, 6.5], [64.05, 65.05, 65.05, 64.05], TEAL); sheet(k, [0, -6.5, 4.4, 6.5], [65.05, 64.05, 64.05, 65.05], TEAL); return { k };
}
export const greenShedTop = () => 4;
/** Containers and three poles on the asphalt south of the bridge building, as they stood there in autumn 2025; the lorries beside them are models of src/cars */
export function containers(ground) {
  const k = opener(SOUTH, 0)(ground);
  for (const [x, y, a, L, c] of [[9, -33.4, Math.PI / 2, 12.2, '#33708a'], [-9.6, 17.2, 0.1, 6.1, '#2d4a66'], [-10, 20, 0.1, 6.1, '#b9b5aa']]) { const G = k.ground(x, y); k.from(x, y, G, a); for (const s of [-1, 1]) k.quad([-L / 2, s * 1.22, 0.15], [L / 2, s * 1.22, 0.15], [L / 2, s * 1.22, 2.74], [-L / 2, s * 1.22, 2.74], c, S.slat, [[0, 0], [0, L], [2.6, L], [2.6, 0]]); for (const u of [-L / 2, L / 2]) k.quad([u, -1.22, 0.15], [u, 1.22, 0.15], [u, 1.22, 2.74], [u, -1.22, 2.74], c, S.slat); k.quad([-L / 2, -1.22, 2.74], [L / 2, -1.22, 2.74], [L / 2, 1.22, 2.74], [-L / 2, 1.22, 2.74], c, S.metal); k.from(); }
  for (const y of [-22.9, -21.5, -20.1]) { const G = k.ground(20.2, y); k.tube([[20.2, y, G], [20.2, y, G + 7.5]], 0.05, 6, '#d5d6d4', S.metal); }
  return { k };
}
