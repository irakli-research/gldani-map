// The handball school in microdistrict ა: a hall as high as seven storeys between two low houses, each with a small court beside the hall.
// No photograph of it from the street was found. Satellite pictures of 2024 and 2025, looked at only, show the outlines, heights, roofs with their huts and seams, the south front with seven white
// fields between fins, and the east front with two long bands of windows, a red-brown field by the stairs and a blank wall north of it. The west and north fronts repeat those: assumed, like doors and the insides of the courts.
// Axes: x and y as on the board from the middle of the hall; heights above the zero of the map.
import { S } from './kit.js';
import { around, opener } from './parts.js';
import { TEMKA } from './sheet.js';

const Z = 29, TOP = 49.3, LOW = 37.3, WHITE = '#d3d3cc', FIN = '#c9c9c1', BASE = '#8d897f', RED = '#7f6358', BAND = '#5f7a78', DARK = '#565d5e', FELT = '#5c5a55', PALE = '#8f8b82', SEAM = '#8a877f';
const X = 21.5, Y0 = -36.5, Y1 = 36.5, WY = [-7, 24], REACH = [-52, 53], COURTS = [[-32, 5, -X, 16.5], [X, 5, 32, 16.5]];
const inside = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d;
/** Height of the roofs above the zero of the form */
export const sportHallTop = (x, y) => (inside([-X, Y0, X, Y1], x, y) ? (Math.abs(y + 1.6) < 2 && Math.abs(x) > 13.4 ? TOP + 2.3 : TOP) : COURTS.some((c) => inside(c, x, y)) ? 32 : LOW) - Z;
const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];

export function sporthall(ground) {
  const k = opener(TEMKA, Z)(ground), foot = Z - 1.2;
  /** Seven white fields between fins; under them a band of windows, doors and low windows */
  const fields = (L, doors) => {
    const w = L / 7; k.sheet(0, foot, L, Z + 3.9, 0, BASE, S.plaster); k.sheet(0, Z + 3.9, L, TOP, 0, WHITE, S.plaster); k.box(0, -0.12, Z + 3.72, L, 0, Z + 3.95, FIN, S.concrete);
    for (let i = 0; i < 7; i++) { const a = i * w + 0.7, b = (i + 1) * w - 0.7, g = Math.max(Z, k.ground((a + b) / 2, -0.4)); k.glaze(a, g + 2.75, b, Math.min(g + 3.6, Z + 3.65), -0.02, 5, 1, DARK, S.glass); if (doors.includes(i)) k.window((a + b) / 2 - 1.5, g, (a + b) / 2 + 1.5, g + 2.35, -0.03, { n: 4, col: '#c9c9c4' }); else k.glaze(a + 0.6, g + 0.9, b - 0.6, g + 2.2, -0.02, 3, 1, DARK, S.glass); for (const z of [8, 12, 16]) k.box(i * w + 0.3, -0.006, Z + z, (i + 1) * w - 0.3, 0, Z + z + 0.05, '#b9b9b1', S.concrete, 'lrd'); }
    for (let i = 0; i <= 7; i++) { const x = Math.min(Math.max(i * w, 0.2), L - 0.2); k.box(x - 0.2, -0.85, foot, x + 0.2, 0, TOP + 0.25, FIN, S.concrete); }
  };
  /** Long wall seen from outside; q: the share from the south counted along the wall, back: the wall runs from north to south */
  const flank = (L, back) => {
    const at = (a, b) => (back ? [L - b, L - a] : [a, b]), south = at(0, 30), stairs = at(30, 36); k.sheet(0, foot, L, TOP, 0, WHITE, S.plaster);
    k.sheet(south[0], foot, south[1], Z + 3.8, -0.01, BASE, S.plaster); for (const [a, b] of [[4, 7.8], [8.8, 12.4]]) { k.glaze(south[0] + 0.4, Z + a, south[1] - 0.3, Z + b, -0.03, 20, 2, BAND, S.glass); k.box(south[0] + 0.2, -0.14, Z + a - 0.2, south[1] - 0.1, 0, Z + a, FIN, S.concrete); }
    for (let i = 0; i < 5; i++) { const a = south[0] + i * 6 + 0.8, g = k.ground(a + 2.2, -0.4); k.glaze(a, Math.max(g + 0.9, Z + 0.9), a + 4.4, Z + 3.1, -0.03, 4, 1, DARK, S.glass); k.box(a - 0.95, -0.35, foot, a - 0.65, 0, Z + 12.8, FIN, S.concrete); }
    k.sheet(stairs[0], foot, stairs[1], Z + 14, -0.02, RED, S.brick); for (let f = 1; f < 5; f++) k.window(stairs[0] + 1.6, Z + f * 2.9, stairs[1] - 1.6, Z + f * 2.9 + 1.6, -0.03, { n: 3, col: '#b9b7ae' }); k.sheet(stairs[0], Z + 14, stairs[1], TOP + 2.2, -0.02, '#b9b6ad', S.concrete);
    for (const u of [12, 24.5]) { const x = back ? L - 36 - u : 36 + u; k.box(x - 0.03, -0.01, Z + 8.5, x + 0.03, 0, TOP - 0.3, '#b3b3ab', S.concrete, 'ud'); }
  };
  const cap = (P, z, h = 0.35) => around(k, [...P, P[0]], (L) => k.box(0, -0.06, z - 0.12, L, 0.3, z + h, '#d9d9d3', S.concrete, 'd'));
  k.wall([-X, Y0], [X, Y0]); fields(43, [0, 6]); k.wall([X, Y0], [X, Y1]); flank(73, false); k.wall([X, Y1], [-X, Y1]); fields(43, [3]); k.wall([-X, Y1], [-X, Y0]); flank(73, true); k.at();
  k.flat(rect(-X, Y0, X, Y1), TOP, FELT, S.roof); cap(rect(-X, Y0, X, Y1), TOP);
  // seams of the felt, mended strips, the joint across the middle, huts over the two stairs
  const line = (a, b, c, d, col = SEAM) => k.quad([a, b, TOP + 0.02], [c, b, TOP + 0.02], [c, d, TOP + 0.02], [a, d, TOP + 0.02], col, S.concrete); line(-X + 0.4, -10, X - 0.4, -9.6, '#a5a299'); for (const [y0, y1, n] of [[12, 23, 5], [-33.5, -25, 6]]) { for (let i = 0; i < n; i++) line(-X + 1.4, y0 + ((y1 - y0) * i) / (n - 1), X - 1.4, y0 + ((y1 - y0) * i) / (n - 1) + 0.22); for (let x = -X + 2.5; x < X - 2; x += 2.6) line(x, y0, x + 0.14, y1); }
  for (const s of [-1, 1]) { const a = s < 0 ? -X : X - 8, b = a + 8; around(k, [...rect(a, -3.6, b, 0.4), [a, -3.6]], (L, i) => { if (i !== (s < 0 ? 3 : 1)) k.sheet(0, TOP, L, TOP + 2.2, 0, '#a19e95', S.concrete); if (i === 2) k.window(3, TOP + 0.1, 4, TOP + 2, -0.02, { n: 1, col: '#7d7a72' }); }); k.at().box(a - 0.15, -3.75, TOP + 2.2, b + 0.15, 0.55, TOP + 2.38, '#77746c', S.roof, 'd'); }
  // the low houses
  for (const s of [-1, 1]) {
    const a = s < 0 ? REACH[0] : X, b = s < 0 ? -X : REACH[1], c = COURTS[s < 0 ? 0 : 1], P = rect(a, WY[0], b, WY[1]), wing = s < 0 ? '#c3c0b6' : '#d0cec5';
    around(k, [...P, P[0]], (L, i) => { if (i === (s < 0 ? 1 : 3)) return; k.sheet(0, foot, L, 30.9, 0, BASE, S.concrete); k.sheet(0, 30.9, L, LOW, 0, wing, S.plaster); const n = Math.floor(L / 3), entry = s > 0 && i === 2 ? 5 : s < 0 && i === 3 ? 4 : -1; for (let j = 0; j < n; j++) for (const [f, z] of [31.6, 34.8].entries()) { const x = ((j + 0.5) * L) / n, g = k.ground(x, -0.3); if (!f && j === entry) { k.window(x - 1, Math.max(g, 30.9), x + 1, Math.max(g, 30.9) + 2.3, -0.03, { n: 2, col: '#d9d9d4' }); k.box(x - 1.8, -1.6, 34, x + 1.8, 0, 34.18, '#b9b6ac', S.concrete); k.box(x - 1.6, -1.5, foot, x + 1.6, 0, Math.max(g, 30.9), '#a7a399', S.concrete, 'd'); continue; } const z0 = Math.max(z, g + 0.6); if (33.2 + f * 3.2 - z0 > 0.7) { k.glaze(x - 0.95, z0, x + 0.95, 33.2 + f * 3.2, -0.02, 2, 1, '#7f8a8c', S.glass); k.box(x - 1, -0.08, z0 - 0.06, x + 1, 0, z0, '#bdbab1', S.metal, 'd'); } } });
    k.at(); const hole = rect(...c); k.flat(P, LOW - 0.4, s < 0 ? '#7d776d' : PALE, S.roof, [[...hole].reverse()]); cap(P, LOW, 0.12); k.at(); around(k, [...[...hole].reverse(), hole[3]], (L, i) => { k.sheet(0, foot + 1, L, LOW, 0, '#b3a596', S.plaster); k.box(0, -0.25, LOW - 0.5, L, 0, LOW + 0.1, '#cfcdc4', S.concrete); if (i !== (s < 0 ? 1 : 3)) for (let x = 1.6; x < L - 1; x += 3) for (const z of [31.8, 34.9]) k.glaze(x, z, x + 1.8, z + 1.6, -0.02, 2, 1, '#7f8a8c', S.glass); });
    k.at().quad([c[0], c[1], 31.4], [c[2], c[1], 31.4], [c[2], c[3], 31.4], [c[0], c[3], 31.4], '#7a6552', S.concrete); if (s < 0) k.quad([a + 0.4, WY[1] - 6.2, LOW - 0.37], [c[0], WY[1] - 6.2, LOW - 0.37], [c[0], WY[1] - 0.4, LOW - 0.37], [a + 0.4, WY[1] - 0.4, LOW - 0.37], '#9d9a92', S.concrete);
  }
  return { k };
}
