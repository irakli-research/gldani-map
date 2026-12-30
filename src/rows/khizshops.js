// Two shops on Khizanishvili street south of the bridge building: the bakery Madart, whose upper floor sits in a yellow frame (east side), and the shop for tools with
// the blue band and two floors of glass (west side). Measured on street photographs of June 2024 (KartaView, CC BY-SA 4.0). The back and the north side of the bakery
// follow a photograph on a public business page (looked at only), its roof one from a tower (2025). Its south side and the north half of the tool shop are assumed.
// Names in plain letters, no marks of firms; pictures and posters are made up. Heights are those of the map.
import { S } from './kit.js';
import { letters, opener } from './parts.js';
import { SKY } from './sheet.js';
import { HEAD, MADART, PIERS, SILL, UPPER } from '../inside/place.js';

import { hash } from '../util.js';
const start = opener(SKY, 60), YELLOW = '#d9aa3c', BROWN = '#4b3f3b', DARK = '#24272a', FASCIA = '#595d69', BLUE = '#3f62c4', RUST = '#7d4a38', GREY = '#a9aeb1';

export const yellowTop = () => 4.3;
/** A cake with berries on a plate before blue cloth, drawn for this map: the picture on the north side */
const cake = (p) => {
  p.fade(0, 0, 1, 1, '#2f566e', '#16303f').poly([[0.5, 1], [0.66, 0], [0.7, 0], [0.545, 1]], '#c9d3d8').poly([[0.545, 1], [0.7, 0], [0.735, 0], [0.6, 1]], '#3d2f35').poly([[0.6, 1], [0.735, 0], [1, 0], [1, 1]], '#d9dcdc');
  const e = (x, y, a, b, c) => p.poly(Array.from({ length: 40 }, (_, i) => [x + Math.cos(i * 0.157) * a, y + Math.sin(i * 0.157) * b]), c);
  e(0.27, 0.8, 0.255, 0.15, '#9fb6c2'); e(0.27, 0.785, 0.235, 0.13, '#dfe7ea'); for (const [z, h, c] of [[0.74, 0.1, '#e9e2d6'], [0.64, 0.1, '#33211d'], [0.55, 0.1, '#eadfce'], [0.47, 0.07, '#3b2622']]) { p.rect(0.08, z - h, 0.38, h, c); e(0.27, z, 0.19, 0.085, c); } e(0.27, 0.4, 0.19, 0.085, '#efe6d8');
  for (let i = 0; i < 26; i++) p.disc(0.09 + (i % 13) * 0.03, 0.655 + (i > 12 ? 0.05 : 0) + Math.sin((i % 13) * 0.26) * 0.075, 0.018, '#c9c0b2'); for (let i = 0; i < 90; i++) { const r = Math.sqrt(p.rnd()), a = p.rnd() * 6.28, x = 0.27 + Math.cos(a) * r * 0.175, y = 0.36 + Math.sin(a) * r * 0.09 - (1 - r) * 0.13, c = ['#4a3152', '#7c2a3c', '#33304f', '#96404c', '#5c3a5e'][i % 5]; p.disc(x, y, 0.036, c).disc(x - 0.004, y - 0.012, 0.012, '#d9c3cb'); }
};
/** A delivery scooter: yellow and black, a red tail; it stands with its front to +y */
function scooter(k, x, y, z, a) {
  const o = [...k.o], c = Math.cos(o[3]), s = Math.sin(o[3]); k.o = [o[0] + x * c - y * s, o[1] + x * s + y * c, o[2] + z, o[3] + a]; const Y = '#dba51f', B = '#17181a', R = '#b3231f';
  for (const v of [-0.62, 0.6]) { const P = Array.from({ length: 12 }, (_, i) => [0, v + Math.cos(i * 0.5236) * 0.18, 0.23 + Math.sin(i * 0.5236) * 0.18]); k.tube([...P, P[0]], 0.055, 5, B, S.metal); } k.box(-0.17, -0.85, 0.42, 0.17, -0.1, 0.68, Y, S.metal); k.box(-0.13, -0.98, 0.5, 0.13, -0.85, 0.66, R, S.metal); k.box(-0.15, -0.8, 0.68, 0.15, -0.02, 0.78, B, S.metal); k.box(-0.16, -0.2, 0.24, 0.16, 0.36, 0.34, B, S.metal);
  k.beam([0, 0.36, 0.3], [0, 0.44, 0.98], 0.34, 0.07, Y, S.metal); k.box(-0.06, 0.5, 0.3, 0.06, 0.78, 0.46, Y, S.metal); k.tube([[0, 0.6, 0.24], [0, 0.42, 1.02]], 0.035, 5, B, S.metal); k.tube([[-0.33, 0.33, 1.06], [0, 0.43, 1.02], [0.33, 0.33, 1.06]], 0.022, 5, B, S.metal); for (const u of [-1, 1]) { k.tube([[u * 0.24, 0.38, 1.05], [u * 0.3, 0.42, 1.26]], 0.008, 4, B, S.metal); k.box(u * 0.3 - 0.06, 0.4, 1.24, u * 0.3 + 0.06, 0.42, 1.33, '#8b9094', S.metal); } k.box(-0.21, -0.72, 0.2, -0.13, -0.2, 0.32, '#6b6e70', S.metal);
  k.o = o; return k;
}
/** The bakery and pastry shop: x along the street from its north corner, y away from the street. Its panes are drawn by src/inside, which also has what lies behind them */
export function yellowframe(ground) {
  const k = start(ground), { L, D, F, LOW, UP, N, B, DOOR, BACK, SIDE } = MADART, g = 52.8, T = 64.3, Y = -0.32, CLAD = '#8a7065', FOOT = '#d9a62c', post = (x, z0, z1, y0 = -0.1, y1 = 0.02, w = 0.045) => k.box(x - w, y0, z0, x + w, y1, z1, DARK, S.metal, 'ud');
  k.wall([0, 0], [L, 0]);
  // the frame, its brown inside with two bands of windows
  k.box(0, -1, LOW, L, 0.3, UP, YELLOW, S.metal, 'l'); k.box(0, -1, 63, L, 0.3, 63.6, YELLOW, S.metal, 'l'); for (const a of [0, L - 0.6]) k.box(a, -1, UP, a + 0.6, 0.3, 63, YELLOW, S.metal, 'lud'); k.box(0, -0.45, 63.6, L - 1.8, 0.3, T, FASCIA, S.metal, 'ld');
  k.holed(0.6, UP, L - 0.6, 63, UPPER.map(([a, b]) => [a, SILL, b, HEAD]), Y, 0.14, BROWN, S.metal, DARK); for (const x of [8.35, 18.7]) k.box(x - 0.02, Y - 0.03, 59.3, x + 0.02, Y, 62.95, '#332b29', S.metal, 'lud');
  for (const [a, b, n] of UPPER) { for (let i = 0; i <= n; i++) post(a + ((b - a) * i) / n, SILL, HEAD, Y - 0.07, Y + 0.06); for (const z of [SILL, HEAD]) k.box(a, Y - 0.07, z - 0.045, b, Y + 0.06, z + 0.045, DARK, S.metal); }
  // a groove round the field of the name, small green leaves under the south windows
  for (const [a, b, c, d] of [[19.4, 59.5, 19.44, 62.9], [19.4, 59.5, 25.4, 59.54]]) k.box(a, Y - 0.02, b, c, Y, d, '#2c2523', S.metal, 'l'); for (let i = 0; i < 64; i++) { const j = i % 4, x = 9.9 + ((i >> 2) + 0.9 * hash(i * 3.1)) * 0.34, z = 59.33 + j * 0.125 + 0.05 * hash(i * 7.7), w = 0.06 + 0.06 * hash(i * 1.9); if (hash(i * 5.3) < 0.22 + (x - 9.9) * 0.05) continue; k.quad([x - w, Y - 0.03, z], [x, Y - 0.06, z - 0.035], [x + w, Y - 0.03, z], [x, Y - 0.06, z + 0.035], i % 3 ? '#3f7a38' : '#5c9a4a', S.metal); }
  // the name: a green outline with an ear of wheat on it, letters that stand out, the trade under it
  { const x0 = 20.2, x1 = 24.5, z0 = 60.25, z1 = 62.35, r = 0.5, P = [], G = '#3f9a45', y = Y - 0.12; for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let i = 0; i <= 4; i++) P.push([cx + Math.cos((a + i / 4) * Math.PI / 2) * r, y, cz + Math.sin((a + i / 4) * Math.PI / 2) * r]); k.tube([...P, P[0]], 0.065, 6, G, S.metal);
    k.tube([[22.35, y, z1 - 0.12], [22.35, y, z1 + 0.42]], 0.03, 5, G, S.metal); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const z = z1 + 0.02 + i * 0.14; k.quad([22.35, y - 0.03, z], [22.35 + s * 0.17, y - 0.05, z + 0.07], [22.35 + s * 0.15, y - 0.03, z + 0.2], [22.35, y - 0.05, z + 0.12], G, S.metal); }
    letters(k, 'მად', 20.42, 60.62, 22.36, 62, Y - 0.05, '#e4e4e0', { thick: 0.16, weight: 800 }); letters(k, 'Art', 22.42, 60.62, 24.34, 62, Y - 0.05, '#e59a2b', { thick: 0.16, weight: 800 }); letters(k, 'საცხობი BAKERY', 20.75, 59.72, 24, 59.96, Y - 0.02, '#d9d7d0', { thick: 0.04, px: 60 }); for (const [a, b] of [[20.42, 20.66], [24.09, 24.33]]) k.box(a, Y - 0.05, 59.83, b, Y - 0.02, 59.855, '#d9d7d0', S.metal, 'l'); }
  // the glass under it stands between dark piers on a low plinth; a sliding door
  k.sheet(N, g, L, F, 0.1, '#87837b', S.concrete); k.box(N, 0.02, F - 0.03, L, 0.22, F + 0.06, DARK, S.metal); k.box(N, 0.06, LOW - 0.28, L, 0.22, LOW, '#2f2b2a', S.metal);
  { const n = 14, w = (L - DOOR[1]) / n; for (let i = 0; i <= n; i++) post(DOOR[1] + i * w, F, LOW - 0.28, 0.08, 0.2); post(N + 0.05, F, LOW - 0.28, 0.08, 0.2); post(DOOR[0], F, LOW - 0.28, 0.06, 0.22, 0.06); post((DOOR[0] + DOOR[1]) / 2, F, F + 2.3, 0.06, 0.22, 0.06); k.box(DOOR[0], 0.02, F + 2.26, DOOR[1], 0.24, F + 2.42, DARK, S.metal); k.box(3.55, 0.12, F + 1.35, 3.8, 0.13, F + 1.7, '#e9e9e4', S.plain); k.steps(DOOR[0] - 0.3, DOOR[1] + 0.3, F, 0.04, 2, '#9b9890'); }
  for (const x of PIERS) k.box(x - 0.24, -0.06, g, x + 0.24, 0.24, LOW, '#463b37', S.metal, 'u'); for (const x of [2.2, 8.6, 13.4, 18.6, 23.4]) k.box(x, -0.6, LOW - 0.03, x + 1.4, -0.52, LOW - 0.005, '#f1f1ec', S.lamp, 'u');
  // a low bench of concrete before the south windows
  { const z = Math.max(k.here(20.5, -1.6), k.here(25.5, -1.6)); k.box(20.4, -1.85, z - 0.7, 25.6, -1.4, z + 0.42, '#a19d95', S.concrete, 'd'); }
  // north side: the upper storey stands over, a picture of a cake covers it; under it glass towards the street and a yellow wall
  k.wall([0, D], [0, 0]); k.sheet(0, UP - 0.6, D, T, 0, CLAD, S.panel); k.board(0.12, 58.95, D - 1.7, 63.85, -0.01, { g: '#d9dcdc', d: 0.05, px: 44, name: 'cakewall', paint: true, draw: cake, t: [['მადარტი', 0.74, 0.5, 0.2, 0.13, '#6b5a52'], ['საცხობი', 0.78, 0.66, 0.12, 0.05, '#8a7a70']] }); k.box(D - 1.55, -0.02, LOW, D, 0, T, BROWN, S.metal, 'l');
  k.wall([N, B], [N, 0]); { const w = B - SIDE; k.sheet(0, g, w, LOW, 0, FOOT, S.plaster); k.sheet(w, g, B, F, 0, '#87837b', S.concrete); for (let i = 0; i <= 4; i++) post(w + ((B - w - 0.16) * i) / 4, F, LOW, -0.05, 0.08); for (const z of [F, LOW - 0.1]) k.box(w, -0.05, z - 0.05, B, 0.08, z + 0.05, DARK, S.metal); }
  // south side: the same without a picture. Nobody photographed it whole: that it has glass towards the street is seen from the front
  k.wall([L, 0], [L, D]); k.sheet(0, LOW, D, T, 0, CLAD, S.panel); k.sheet(0, g, SIDE, F, 0, '#87837b', S.concrete); k.sheet(SIDE, g, B, LOW, 0, FOOT, S.plaster); for (let i = 0; i <= 4; i++) post(((SIDE - 0.16) * i) / 4 + 0.16, F, LOW, -0.05, 0.08); for (const z of [F, LOW - 0.1]) k.box(0, -0.05, z - 0.05, SIDE, 0.08, z + 0.05, DARK, S.metal);
  // the back, after a photograph: smooth pale brown with eight upright windows and four pipes that turn in under the storey; the yellow foot stands back
  k.wall([L, D], [0, D]); { const W = Array.from({ length: 8 }, (_, i) => 1.7 + i * 3.55), O = W.map((x) => [x, 60.15, x + 0.62, 61.95]); k.holed(0, LOW, L, T, O, 0, 0.3, CLAD, S.plaster, '#4b3a34'); for (const [a, b, c, d] of O) { k.sheet(a, b, c, d, 0.22, '#5d6763', S.gloss); k.sheet(a + 0.06, b, c - 0.2, d, 0.215, '#8b9088', S.gloss); } for (const x of [0.55, 7.35, 14.45, 21.5, 27.9]) { k.box(x - 0.06, -0.12, LOW - 0.08, x + 0.06, -0.01, 63.5, '#33292a', S.metal); k.box(x - 0.05, -0.12, LOW - 0.12, x + 0.05, D - B, LOW - 0.02, '#33292a', S.metal); k.box(x - 0.05, D - B - 0.1, g, x + 0.05, D - B, LOW - 0.02, '#33292a', S.metal, 'ud'); } k.box(18.2, -0.02, 62.3, 18.5, 0, 62.6, '#5b4842', S.slat); k.box(0, -0.05, T - 0.1, L, 0.05, T, '#3a3130', S.metal); }
  k.wall([L, B], [N, B]); { const l = L - N, a = L - BACK[1], b = L - BACK[0]; k.sheet(0, g, a, LOW, 0, FOOT, S.plaster); k.sheet(b, g, l, LOW, 0, FOOT, S.plaster); k.sheet(a, g, b, F, 0, '#87837b', S.concrete); for (let i = 0; i <= 4; i++) post(a + ((b - a) * i) / 4, F, LOW, -0.07, 0.08, i % 4 ? 0.045 : 0.09); for (const z of [F, F + 2.25, LOW - 0.1]) k.box(a, -0.07, z - 0.05, b, 0.08, z + 0.05, DARK, S.metal); k.steps(a + 1, b - 1, F, -0.02, 6, '#a5a199');
    for (const x of [1.1, 5]) k.box(x, -0.03, Math.max(k.here(x, 0) - 0.1, g), x + 1.05, 0, F + 1.5, '#4a3a36', S.metal, 'l'); k.box(7.6, -0.5, F + 0.35, 9.4, -0.05, F + 0.4, DARK, S.metal); k.box(8.1, -0.4, F + 0.4, 8.8, -0.08, F + 0.72, '#3a3d40', S.metal); for (const x of [18.6, 21, 23.4]) { k.box(x, -0.42, F + 1.55, x + 0.95, -0.02, F + 2.05, '#2f3234', S.metal); k.sheet(x + 0.06, F + 1.6, x + 0.89, F + 2, -0.43, '#75797a', S.slat); }
    for (let i = 0; i < 8; i++) { const x = 18.1 + i * 0.98; scooter(k, x, -1.55, k.here(x, -1.5), 0.32); } { const x = 26.6, z = k.here(x, -1.2); k.tube([[x, -1.2, z], [x, -1.2, z + 0.62]], (t) => 0.17 - 0.14 * t, 9, '#c9552a', S.metal); k.box(x - 0.2, -1.4, z, x + 0.2, -1, z + 0.04, '#c9552a', S.metal); } }
  // underside of the upper storey with small lamps
  k.at(); k.deep(1); k.flat([[0, B], [L, B], [L, D], [0, D]], LOW - 0.005, '#5f4a43', S.metal); k.flat([[0, 0.3], [N, 0.3], [N, B], [0, B]], LOW - 0.005, '#5f4a43', S.metal); k.deep(); for (let x = 1.6; x < L; x += 2.8) k.box(x - 0.09, 13.5, LOW - 0.03, x + 0.09, 13.68, LOW - 0.008, '#f4efe2', S.lamp, 'u'); for (const y of [2, 5.4, 8.8]) k.box(0.55, y, LOW - 0.03, 0.73, y + 0.18, LOW - 0.008, '#f4efe2', S.lamp, 'u');
  // the roof, after a photograph from a tower (2025, looked at only)
  k.flat([[0, 0], [L, 0], [L, D], [0, D]], 63.95, '#5b5e60', S.roof); k.box(1.6, D - 5.4, 63.9, 4.6, D - 2.4, 65.7, '#6b4a43', S.plaster, 'd'); k.box(1.4, D - 5.6, 65.7, 4.8, D - 2.2, 65.86, '#3c3f41', S.roof); for (const [x, y] of [[5.4, D - 2.2], [8.4, D - 2.4], [15, D - 9], [16.6, D - 9]]) k.box(x, y, 63.95, x + 1.1, y + 1, 65.15, '#c9cbca', S.metal, 'd'); for (const [x, y, w] of [[4, 6, 2.2], [9, 9, 1.6], [20, 7, 2.6]]) { k.box(x, y, 63.9, x + w, y + 1.5, 65.1, '#a9acab', S.metal, 'd'); k.box(x + 0.2, y - 0.02, 64.1, x + w - 0.2, y, 64.95, '#565b5d', S.slat, 'l'); } for (const y of [1.6, 1.9, 2.2]) k.pole(1.6 + y * 0.4, y, 63.9, 65.5, 0.05, 0.05, 6, '#c9cbca', S.metal);
  return { k };
}

/** A made-up poster for tools: scaffolding against a bright sky, a machine in front of it */
const tools = (n) => (p) => { p.rect(0, 0, 1, 1, n ? '#1f4f8f' : '#b9d3e4'); for (let i = 0; i < 6; i++) p.rect(0.04 + i * 0.17, 0.12, 0.018, 0.88, n ? '#4a78b4' : '#f2f6f8').rect(0, 0.2 + i * 0.15, 1, 0.02, n ? '#3a69a6' : '#e6eef2'); p.rect(0, 0, 1, 0.13, '#1b3f78'); const c = n ? '#c9d6e4' : '#24508f'; p.rect(0.2, 0.42, 0.42, 0.15, c).rect(0.5, 0.52, 0.13, 0.26, c).rect(0.44, 0.76, 0.26, 0.1, '#23282d').rect(0.02, 0.475, 0.19, 0.04, '#8d9398').rect(0.58, 0.42, 0.06, 0.15, '#c03a35'); };
export const toolsTop = () => 8.75;
/** The shop for tools: x along the street from its south corner, y away from the street */
export function bluetools(ground) {
  const k = start(ground), L = 18.5, D = 5.6, g = 60, F = 63.05, M = 65.85, U = 68, T = 68.72;
  const side = (n, blind) => {
    k.sheet(0, g, n, F - 0.13, 0, '#b3ada2', S.concrete); k.box(0, -0.05, F - 0.13, n, 0.1, F + 0.04, BLUE, S.metal, 'l'); const m = Math.round(n / 1.28), w = n / m;
    for (let i = 0; i < m; i++) { k.box(i * w, -0.08, U, (i + 1) * w, 0.2, T, i % 3 === 1 ? '#5472cc' : BLUE, S.metal, 'lfbd'); k.box(i * w - 0.03, -0.1, U, i * w + 0.03, -0.08, T, RUST, S.metal, 'lud'); if (!blind) k.sheet(i * w + 0.62, U + 0.08, i * w + 0.8, U + 0.34, -0.085, '#27356b', S.metal); } k.box(0, -0.12, T, n, 0.25, T + 0.06, RUST, S.metal); k.box(0, -0.1, U - 0.06, n, 0.1, U, RUST, S.metal, 'l');
    if (blind) { k.sheet(0, F, n, U - 0.06, 0, '#a8adb0', S.rib); return; } for (const a of [0, n - 0.85]) { k.box(a, -0.07, F - 0.13, a + 0.85, 0.1, U - 0.06, '#4c6ccb', S.metal, 'l'); for (const z of [64.4, 65.6, 66.8]) k.box(a, -0.075, z, a + 0.85, -0.07, z + 0.03, '#25346a', S.metal, 'l'); }
  };
  k.wall([0, 0], [L, 0]); side(L);
  const X = [0.85, 2.87, 4, 4.9, 6.9, 9.2, 11.4, 13.4, 15.5, L - 0.85]; k.glaze(0.85, F, L - 0.85, M - 0.1, 0.02, 11, 1, GREY, S.shop); k.glaze(0.85, M, L - 0.85, U - 0.06, 0.02, 9, 1, GREY, S.glass);
  k.box(0.85, -0.05, M - 0.14, L - 0.85, 0.03, M, GREY, S.metal, 'l'); k.sheet(2.5, M - 0.52, 9.6, M - 0.16, 0.012, '#d9d8d2', S.plain); for (const x of X) k.box(x - 0.04, -0.05, M, x + 0.04, 0.02, U - 0.06, GREY, S.metal, 'lud'); for (const x of [0.89, 2.5, 3.55, 4.55, 6.7, 8.8, 10.9, 12.6, 14.6, 16.4, L - 0.89]) k.box(x - 0.04, -0.05, F, x + 0.04, 0.02, M - 0.1, GREY, S.metal, 'lud');
  k.box(2.5, -0.05, F + 2.2, 3.55, 0.02, F + 2.28, GREY, S.metal, 'l'); k.box(2.62, -0.08, F + 0.9, 2.66, -0.05, F + 1.3, '#5b5f61', S.metal, 'l'); [[4.94, 6.86], [6.94, 9.16], [13.44, 15.46]].forEach(([a, b], i) => k.board(a, M + 0.03, b, U - 0.1, -0.02, { g: '#b9d3e4', d: 0.015, px: 46, name: `toolposter${i % 2}`, draw: tools(i % 2) }));
  k.wall([L, 0], [L, D]); side(D, 1); k.wall([L, D], [0, D]); side(L, 1); k.wall([0, D], [0, 0]); side(D, 1); k.at(); k.flat([[0, 0], [L, 0], [L, D], [0, D]], 68.4, '#8b8984', S.roof); for (let x = 1; x < L; x += 1.45) k.box(x, 0.3, T, x + 0.5, 0.55, T + 0.12, '#b9b3a6', S.concrete, 'd');
  return { k };
}
