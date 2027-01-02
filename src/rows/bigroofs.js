// Three large buildings of which no photograph was found: the trade and service house of microdistrict II round its court, the long hall south of the building over the avenues,
// and the white-roofed hall by Astra Park. Outlines, heights, roofs with everything on them and the colours of the walls that lean into view follow satellite pictures of 2024 and 2025 (looked at only).
// The order of windows and doors, and every wall that no picture shows, is assumed.
// Axes: the first two as on the board from the place named in pipeline/models.py; the hall by the park along its own long side. Heights above the zero of the map.
import { assemble, heights, rect, topOf } from './assembly.js';
import { S } from './kit.js';
import { around, letters, opener } from './parts.js';
import { TEMKA } from './sheet.js';

const FELT = '#5b5954', EDGE = '#d6d5ce', inside = ([a, b, c, d], x, y) => x > a && x < c && y > b && y < d;
/** A box on the roof with a light rim */
const hut = (k, a, b, c, d, z, h, col = '#a19c91', roof = '#6a6862') => { k.box(a, b, z - 0.4, c, d, z + h, col, S.plaster, 'du'); k.box(a - 0.15, b - 0.15, z + h, c + 0.15, d + 0.15, z + h + 0.16, EDGE, S.concrete, 'd'); k.quad([a, b, z + h + 0.17], [c, b, z + h + 0.17], [c, d, z + h + 0.17], [a, d, z + h + 0.17], roof, S.roof); };

// Trade and service house: origin (-67, -891). A ring of three storeys round a court with a low hall in it, whose pale roof is a terrace.
const COURT = [-15, -18.6, 16, 17], TERRACE = [[-15, -11], [-11.6, -14], [1.6, -14], [4.6, -11], [4.6, -6], [6, -5], [6, 9.6], [3.4, 13.4], [-1, 16.6], [-15, 16.6]];
const FRONT = [['s', 3.6], ['w', 0], ['x', 1.2, { c: '#b5b1a6' }], ['w', 27], ['s', 3.6]];
const CENTRE = { zero: 42.4, parts: [
  { ring: [[-34.2, -30.8], [33.6, -31.6], [34.6, 30], [-33.4, 30.9]], hole: rect(...COURT), z: 43.8, n: 3, s: 3.3, up: 0.9, wall: '#c6c1b4', low: '#a8a297', roof: FELT, sides: [FRONT, [['w', 0], ['s', 3.6], ['w', 25]], [['w', 25], ['x', 1.2, { c: '#b5b1a6' }], ['w', 0], ['s', 3.6]], [['w', 24], ['s', 3.6], ['w', 0]]],
    strips: [[-2, 17.4, 33.9, 30, '#55513f'], [-33, 20, -23, 30.2, '#6d7370'], [16.4, -14, 33.8, 11, '#5f5f5c'], [22, -31, 33, -14.6, '#8b867b']], hatches: [[-28, -12], [-22, -24], [26, 2], [8, 24]] },
  { ring: TERRACE, z: 43.4, n: 1, s: 3.2, up: 0.1, wall: '#b9b0a1', roof: '#b9b09f', strips: [[-14.6, 3, 5.6, 12, '#cfc8b8']] }],
porches: [{ part: 0, edge: 2, u: 30, w: 9, d: 2.4, doors: 3 }, { part: 0, edge: 0, u: 32.6, w: 6, d: 2.4, doors: 2 }] };
/** Boxes on the roof: outline, height, colour */
const HUTS = [[-28.4, -4, -15.2, 1, 2.6], [-13.6, 23, -8, 30.4, 2.1], [16.2, 11, 28.6, 19.4, 3.5, '#b0ab9f'], [16.2, -15, 22, -10.2, 2]];
export const centreTop = (x, y) => (inside(COURT, x, y) ? (x < 5 && y > -13 ? 4.3 : 0.6) : heights(CENTRE)(x, y) + (HUTS.find((q) => inside(q, x, y))?.[4] ?? 0));
export function servicehouse(ground) {
  const k = opener(TEMKA, CENTRE.zero)(ground); assemble(k, CENTRE); const T = topOf(CENTRE.parts[0]) - 0.3;
  for (const [a, b, c, d, h, col] of HUTS) hut(k, a, b, c, d, T, h, col); k.box(-25.6, 18, T - 0.3, -23, 24, T + 1.7, '#dad8d0', S.plaster, 'd');
  for (const [a, b, c, d] of [[-2.3, 17.2, -2, 30.2], [-23.2, 24, -22.9, 30.4], [16, -9.8, 34, -9.5], [28.6, 11, 34, 11.3], [-3, -31, -2.7, -18.8]]) k.box(a, b, T - 0.2, c, d, T + 0.32, EDGE, S.concrete, 'd');
  // sheds of sheet metal over the south side, and what is left of the roof at the corner
  const sheet = (a, b, c, d, z0, z1, col) => { k.quad([a, b, z0], [c, b, z0], [c, d, z1], [a, d, z1], col, S.slat, [[0, 0], [c - a, 0], [c - a, d - b], [0, d - b]]); for (const [p, q, r, s, e, f] of [[a, b, c, b, z0, z0], [c, b, c, d, z0, z1], [c, d, a, d, z1, z1], [a, d, a, b, z1, z0]]) k.quad([p, q, T - 0.3], [r, s, T - 0.3], [r, s, f], [p, q, e], '#8b9194', S.rib); };
  sheet(-2.2, -30.4, 7, -19.6, T + 0.6, T + 1.1, '#85939b'); sheet(7, -30.6, 22, -25.6, T + 1.4, T + 1.9, '#96a3aa'); sheet(7.6, -24.2, 19.6, -19.4, T + 0.3, T + 0.7, '#7a848a');
  let n = 5; const r = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 34; i++) { const x = 22.4 + r() * 10, y = -30.6 + r() * 15.4, a = 0.3 + r() * 1.1, b = 0.2 + r() * 0.8; k.box(x, y, T - 0.1, x + a, y + b, T + 0.05 + r() * 0.45, ['#a7a094', '#8a5f4d', '#c4c0b4', '#6f6a62'][i % 4], S.concrete, 'd'); } for (const [a, b, c, d] of [[22, -17, 31, -16.7], [27, -24, 27.3, -17]]) k.box(a, b, T - 0.1, c, d, T + 1.1, '#a89a89', S.brick, 'd');
  return { k };
}

// Long hall: origin (-42, -465). One photograph taken from a tower roof (2025, looked at only) shows its north-west corner: white cladding that hangs over a dark set-back ground floor,
// a low head with shutters under a leaning white band with red letters (its words cannot be read, so it only says "shop" here), a paved terrace behind fences of mesh.
const LONG = { zero: 56.6, up: 4.4 /* it stands this much higher than the heights below say: see src/banks/yard.js */, parts: [
  { ring: rect(-9.5, -19, 9.5, 18.6), z: 58, n: 2, s: 3.2, up: 0.8, wall: '#d3d2cc', low: '#55534e', base: '#4d4b47', roof: '#b7b3a8', sides: 'x', strips: [-14, -9, -4, 1, 6, 11].map((y) => [-9.2, y, 9.2, y + 0.3, '#9d998f']), hatches: [] },
  { ring: rect(9.5, -19, 13.5, 17), z: 57.6, n: 1, s: 3.4, up: 0.5, wall: '#c2beb3', roof: '#b3afa4', sides: ['x', 'w', 'x', 'x'] },
  { ring: [[-7, 18.6], [-0.6, 18.6], [-0.6, 24.6], [16, 24.6], [16, 30.6], [-3.6, 30.6], [-7, 27]], z: 58.4, n: 1, s: 3.3, up: 0.7, wall: '#b8b4aa', roof: '#6f7a80', sides: ['x', 'x', 'x', 'w', 'x', 'x', 'x'] },
  { ring: rect(-0.6, 18.6, 14.6, 24.6), z: 58.2, n: 1, s: 2.9, up: 0.3, wall: '#c2beb3', roof: '#bcb8ac', sides: ['x', 'w', 'x', 'x'] }] };
export const longHallTop = heights(LONG);
export function longhall(ground) {
  const k = opener(TEMKA, LONG.zero)((x, y) => ground(x, y) - LONG.up); assemble(k, LONG); for (const y of [-12, -2, 8]) for (const x of [-3.4, 4.6]) k.pole(x, y, 64.6, 65.6, 0.25, 0.25, 8, '#7f7d77', S.metal);
  // cladding of the upper storey, half a metre before the wall, and dark glass under it
  const T = 65.45; around(k, [[10, 19.1], [-10, 19.1], [-10, -19.5], [10, -19.5]], (L) => { k.box(0, 0, 61.2, L, 0.5, T, '#dcdcd8', S.rib, 'l'); k.box(0, -0.06, T - 0.16, L, 0.5, T + 0.04, '#c3c4c1', S.metal, 'l'); k.box(0, -0.03, 61.1, L, 0.5, 61.24, '#6d7072', S.metal, 'l'); });
  around(k, [[-9.5, 18.6], [-9.5, -19], [9.5, -19]], (L, i) => { if (!i) for (let x = 1.4; x < L - 4; x += 5.8) k.glaze(x, 58, x + 4.4, 60.9, -0.03, 3, 1, '#3b4143', S.shop); else { k.shutter(3, 57.6, 6.4, 60.8, -0.03, '#8c9091'); k.window(9.4, 57.6, 11.4, 60, -0.03, { n: 2, col: '#d3d3ce' }); } });
  // the head: shutters between pillars, the white band that leans outward, its words at the corner
  const R = [[16, 24.6], [16, 30.6], [-3.6, 30.6], [-7, 27], [-7, 18.6]], Q = [[16.8, 24.6], [16.8, 31.4], [-3.95, 31.4], [-7.8, 27.35], [-7.8, 18.6]], z0 = 61.45, z1 = 62.75;
  around(k, R, (L, i) => { if (i) { for (let x = 0.6; x + 2.4 < L; x += 3.1) { const g = Math.max(58.4, k.here(x + 1.2, -0.4) + 0.05); if (61 - g > 1.6) (i === 1 && Math.abs(x - 9.9) < 1 ? k.window(x, g, x + 2.4, 61, -0.03, { n: 2, col: '#d3d3ce' }) : k.shutter(x, g, x + 2.4, 61, -0.03, '#80868a')); k.box(x - 0.42, -0.14, 57.4, x - 0.18, 0, z0, '#d7d6d0', S.plaster, 'd'); } } });
  for (let i = 0; i < 4; i++) { const [a, b, c, d] = [R[i], R[i + 1], Q[i], Q[i + 1]]; k.quad([...a, z0], [...b, z0], [...d, z1], [...c, z1], '#f1f1ee', S.metal); k.quad([...c, z1], [...d, z1], [...b, z1 - 0.3], [...a, z1 - 0.3], '#c9cac7', S.metal); }
  { const n = k.wall(Q[2], Q[3]); letters(k, 'მაღაზია', 0.5, z0 + 0.5, n - 0.5, z1 - 0.22, 0.02, '#8e2f30', { thick: 0.16 }); k.at(); }
  return { k };
}
/** The terrace west of it: kerb, posts with mesh, a small pit with green sides; axes as for the hall */
export function hallyard(ground) {
  const k = opener(TEMKA, 0)(ground);
  const fence = (P) => around(k, P, (L) => { const m = Math.max(1, Math.round(L / 2.4)), g = (x) => k.here(x, 0); for (let j = 0; j < m; j++) { const a = (j * L) / m, b = ((j + 1) * L) / m, p = g(a) + 0.3, q = g(b) + 0.3; k.quad([a, 0, p - 0.7], [b, 0, q - 0.7], [b, 0, q], [a, 0, p], '#6a6c69', S.concrete); k.quad([a, 0.2, p], [a, 0, p], [b, 0, q], [b, 0.2, q], '#6d6f6c', S.concrete); k.box(a - 0.025, 0.06, p - 0.1, a + 0.025, 0.11, p + 1.25, '#5f7f86', S.metal, 'd'); for (const h of [0.08, 0.64, 1.2]) k.tube([[a, 0.08, p + h], [b, 0.08, q + h]], 0.014, 3, '#7c9aa0', S.metal); for (let x = a + 0.24; x < b - 0.1; x += 0.24) { const r = p + ((q - p) * (x - a)) / (b - a); k.tube([[x, 0.08, r + 0.08], [x, 0.08, r + 1.2]], 0.009, 3, '#7c9aa0', S.metal); } } });
  fence([[-10.2, -19], [-19.4, -19]].reverse()); fence([[-19.4, 24.6], [-19.4, 13.6]]); fence([[-19.4, 10.4], [-19.4, -19]]); fence([[-7.4, 24.6], [-19.4, 24.6]]);
  { const [a, b, c, d] = [-18.9, 2.4, -16.7, 7]; const g = Math.max(k.here(a, b), k.here(c, d)) + 0.12; k.flat(rect(a, b, c, d), g, '#23413c', S.metal); around(k, [...rect(a, b, c, d), [a, b]], (L) => { k.box(0, -0.06, g - 0.5, L, 0.06, g + 0.42, '#2f5a50', S.metal, 'd'); for (const h of [0.75, 1.1]) k.tube([[0, 0, g + h], [L, 0, g + h]], 0.016, 3, '#7c9aa0', S.metal); k.box(-0.03, -0.03, g, 0.03, 0.03, g + 1.12, '#5f7f86', S.metal, 'd'); }); }
  k.at(); return { k };
}

// Hall by Astra Park: origin (-195, -1622); the fronts on its east side are red-brown and yellow, each with a pale band
const HALL = [[2.6, 40.7], [-5.3, 18.7], [-19.3, 12.1], [-33.5, -31.2], [-4.2, -40.7], [3.6, -17.3], [18.4, -22.4], [27.7, 4.9], [25.2, 6], [33.9, 30.6]], BASE = 22.4, TOP = 31;
export const paleTop = () => TOP - BASE;
export function palehall(ground) {
  const k = opener(TEMKA, BASE)(ground), foot = BASE - 2, R = [...HALL]; let area = 0; R.forEach(([a, b], i) => { const [c, d] = R[(i + 1) % R.length]; area += a * d - c * b; }); if (area < 0) R.reverse();
  around(k, [...R, R[0]], (L, i) => {
    const mid = [0, 1].map((e) => (R[i][e] + R[(i + 1) % R.length][e]) / 2), red = mid[0] > 26 && mid[1] > 6 && L > 20, gold = mid[0] > 20 && !red && L > 20, col = red ? '#8a4a36' : gold ? '#a48432' : '#bcbdb8';
    if (red || gold) {
      k.sheet(0, foot, L, 26.6, 0, col, S.plaster); k.sheet(0, 28.4, L, TOP, 0, col, S.plaster); k.box(0, -0.22, 26.6, L, 0, 28.4, '#c9c5b8', S.metal); k.box(0, -0.28, 26.45, L, 0, 26.6, '#54504a', S.metal); k.box(0, -0.12, TOP - 0.18, L, 0, TOP + 0.1, red ? '#6d3a2c' : '#8a6f2c', S.metal);
      const n = Math.floor(L / 4.6), w = L / n; for (let j = 0; j < n; j++) { const a = j * w + 0.4, b = (j + 1) * w - 0.4, g = Math.max(k.here(a, -0.5), k.here(b, -0.5)); if (j % 3 === 1) { k.window(a + 0.6, g, a + 2.6, Math.min(g + 2.5, 26.2), -0.03, { n: 2, col: '#d3d3ce' }); k.box(a + 0.1, -1.3, Math.min(g + 2.62, 26.3), a + 3.1, 0, Math.min(g + 2.74, 26.42), '#6b6862', S.metal); } else k.glaze(a, g + 0.5, b, Math.min(g + 3, 26.2), -0.02, 3, 1, '#55616a', S.glass); }
    } else { k.sheet(0, foot, L, BASE + 1.4, 0, '#8f8d86', S.concrete); k.sheet(0, BASE + 1.4, L, TOP, 0, col, S.rib); if (L > 20) { for (let x = 6; x < L - 4; x += 12) k.pole(x, -0.1, foot + 1, TOP, 0.07, 0.07, 6, '#8f9290', S.metal); k.window(L / 2 - 1.8, k.here(L / 2, -0.5), L / 2 + 1.8, k.here(L / 2, -0.5) + 3.2, -0.04, { n: 2, col: '#7f8589' }); for (const x of [3, L - 5]) k.cooler(x, BASE + 3.4); } }
    k.box(0, 0, TOP - 0.2, L, 0.25, TOP + 0.12, '#dcdcd8', S.metal, 'd');
  });
  k.flat(R, TOP - 0.05, '#dddeda', S.roof);
  return { k };
}
