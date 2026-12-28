// Two shops on Khizanishvili street south of the bridge building: the supermarket whose upper floor sits in a yellow frame (east side), and the shop for tools with
// the blue band and two floors of glass (west side). Measured on street photographs of June 2024 (KartaView, CC BY-SA 4.0); the photographs show the street fronts and
// the north side of the supermarket. The back and roof of the supermarket follow one photograph from a tower roof (2025, looked at only). Other sides and the north half of the tool shop are assumed. No marks of firms; posters are made up. Heights are those of the map.
import { S } from './kit.js';
import { letters, opener, rails } from './parts.js';
import { SKY } from './sheet.js';

const start = opener(SKY, 60), YELLOW = '#d9aa3c', BROWN = '#4b3f3b', DARK = '#24272a', FASCIA = '#595d69', BLUE = '#3f62c4', RUST = '#7d4a38', GREY = '#a9aeb1';

export const yellowTop = () => 4.3;
/** The supermarket: x along the street from its north corner, y away from the street */
export function yellowframe(ground) {
  const k = start(ground), L = 28.6, D = 14.7, g = 53, F = 55.35, LOW = 58.6, T = 64.3, Y = -0.32;
  k.wall([0, 0], [L, 0]);
  // the frame, its dark inside with two bands of windows
  k.box(0, -1, LOW, L, 0.3, 59.2, YELLOW, S.metal, 'l'); k.box(0, -1, 63, L, 0.3, 63.6, YELLOW, S.metal, 'l'); for (const a of [0, L - 0.6]) k.box(a, -1, 59.2, a + 0.6, 0.3, 63, YELLOW, S.metal, 'lud');
  k.box(0, -0.45, 63.6, L - 1.8, 0.3, T, FASCIA, S.metal, 'ld'); k.sheet(0.6, 59.2, L - 0.6, 63, Y, BROWN, S.metal); for (const x of [0.75, 8.35, 18.7, 19.4, 24.9]) k.box(x - 0.02, Y - 0.03, 59.3, x + 0.02, Y, 62.95, '#332b29', S.metal, 'lud');
  for (const [a, b, n] of [[0.95, 7.95, 4], [9.5, 18.3, 5]]) k.window(a, 59.95, b, 62.8, Y - 0.01, { n, col: DARK, t: 0.09, deep: 0.1 });
  // name in a green outline
  { const x0 = 20.1, x1 = 24.4, z0 = 60.35, z1 = 62.35, r = 0.5, P = []; for (const [cx, cz, a] of [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]]) for (let i = 0; i <= 3; i++) P.push([cx + Math.cos((a + i / 3) * Math.PI / 2) * r, Y - 0.1, cz + Math.sin((a + i / 3) * Math.PI / 2) * r]); k.tube([...P, P[0]], 0.05, 5, '#4f9a4a', S.metal); k.tube([[22.2, Y - 0.1, z1], [22.3, Y - 0.1, z1 + 0.32]], 0.04, 4, '#4f9a4a', S.metal); }
  letters(k, 'აგრო', 20.35, 60.75, 22.3, 61.95, Y - 0.02, '#dcdcd8'); letters(k, 'ჰაბი', 22.4, 60.75, 24.2, 61.95, Y - 0.02, '#d99a35'); k.board(20.6, 59.62, 24, 59.9, Y, { g: BROWN, d: 0.03, px: 40, name: 'hubline', draw: (p) => { for (let i = 0; i < 12; i++) if (i !== 6) p.rect(0.02 + i * 0.08, 0.15, 0.055, 0.7, '#b9b7b0'); } });
  // glass under it between dark piers, a strip of light along the ceiling
  k.sheet(0, g, L, F, 0.12, '#87837b', S.concrete); k.glaze(0, F, L, LOW, 0.16, 17, 1, DARK, S.shop); k.box(0, 0.06, LOW - 0.28, L, 0.16, LOW, '#2f2b2a', S.metal, 'l');
  for (let i = 0; i <= 17; i++) { const x = (i * L) / 17; k.box(x - 0.05, 0.04, F, x + 0.05, 0.16, LOW - 0.28, DARK, S.metal, 'lud'); } for (const x of [0.25, 5.1, 7.4, 12.2, 17, 21.8, 27.9]) k.box(x - 0.24, -0.06, g, x + 0.24, 0.2, LOW, '#463b37', S.metal, 'lu');
  for (const x of [2.2, 8.6, 12.9, 14.9]) k.box(x, -0.5, LOW - 0.05, x + 1.4, -0.42, LOW - 0.005, '#e9ecec', S.metal, 'u'); { const a = 3.36; k.box(a, -0.02, F, a + 1.7, 0.15, F + 2.35, '#17191b', S.metal, 'l'); k.sheet(a + 0.1, F + 0.05, a + 1.6, F + 2.25, -0.03, '#3c4a4c', S.gloss); k.box(a + 0.82, -0.05, F, a + 0.88, 0, F + 2.3, '#17191b', S.metal, 'l'); k.steps(a - 0.3, a + 2, F, 0, 2, '#9b9890'); }
  // north side: dark corner, a white sheet over the wall, glass over grey panels, a railing
  k.wall([0, D], [0, 0]); k.sheet(0, 59.2, D, T, 0, BROWN, S.metal); k.board(D - 7.2, 59.25, D - 1.6, 62.3, 0, { g: '#dcdbd6', d: 0.04, px: 24, name: 'hubwhite' }); k.box(0, -0.03, 58.8, D, 0.1, 59.2, '#2f2b2a', S.metal, 'l'); k.sheet(0, g, D, 57.3, 0.06, '#a5a8a6', S.panel); k.glaze(0, 57.3, D - 2.6, 58.8, 0.08, 7, 1, DARK, S.shop); k.glaze(D - 2.6, F, D, 58.8, 0.04, 2, 1, DARK, S.shop);
  for (const x of [0.2, 4.2, 8.2, D - 4.1, D - 2.7, D - 1.35, D - 0.12]) k.box(x - 0.12, -0.04, g, x + 0.12, 0.1, 58.8, '#463b37', S.metal, 'lu'); { const z = (x) => k.ground(x, -1.5); rails(k, [0, 4, 8, D - 0.6].map((x) => [x, -1.5, Math.max(z(x), F - 0.2)]), 1.05, { n: 7, col: '#2b2e30' }); }
  // the sides nobody photographed
  k.wall([L, 0], [L, D]); k.sheet(0, g, D, T, 0, BROWN, S.metal); for (const x of [1.2, 5.6, 10]) { k.window(x, 60, x + 3.4, 62.7, -0.01, { n: 2, col: DARK }); k.window(x, 56, x + 3.4, 58.2, -0.01, { n: 2, col: DARK, m: S.shop }); }
  // the back, as a photograph from a tower roof shows its north end (2025): red-brown over a yellow foot, small upright windows
  k.wall([L, D], [0, D]); k.sheet(0, g, L, 57.6, 0, '#b98f35', S.plaster); k.sheet(0, 57.6, L, T, 0, '#5f4440', S.rib); k.box(0, -0.03, 57.5, L, 0, 57.66, '#4a3431', S.metal); for (let x = L - 2.4; x > 2; x -= 2.9) k.window(x - 0.36, 59.4, x + 0.36, 61.2, -0.02, { n: 1, sub: 0, col: '#3a2b29' }); for (const x of [6, 19]) k.sheet(x, g, x + 2.4, 56.4, -0.02, '#5d6365', S.slat);
  k.at(); k.flat([[0, 0], [L, 0], [L, D], [0, D]], 63.95, '#5b5e60', S.roof); k.box(1.6, D - 5.4, 63.9, 4.6, D - 2.4, 65.7, '#6b4a43', S.plaster, 'd'); k.box(1.4, D - 5.6, 65.7, 4.8, D - 2.2, 65.86, '#3c3f41', S.roof); for (const [x, y] of [[5.4, D - 2.2], [8.4, D - 2.4], [15, D - 9], [16.6, D - 9]]) k.box(x, y, 63.95, x + 1.1, y + 1, 65.15, '#c9cbca', S.metal, 'd'); for (const [x, y, w] of [[4, 6, 2.2], [9, 9, 1.6], [20, 7, 2.6]]) { k.box(x, y, 63.9, x + w, y + 1.5, 65.1, '#a9acab', S.metal, 'd'); k.box(x + 0.2, y - 0.02, 64.1, x + w - 0.2, y, 64.95, '#565b5d', S.slat, 'l'); } for (const y of [1.6, 1.9, 2.2]) k.pole(1.6 + y * 0.4, y, 63.9, 65.5, 0.05, 0.05, 6, '#c9cbca', S.metal);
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
