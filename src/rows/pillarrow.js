// Start of Vekua street, west side, across from the round tower of the shopping centre: the white shop with the rounded corner, the row of two storeys between piers of
// travertine (red shop, clothes shop behind a bay of glass, small shops, a bank), the taller glass front after it, and the eight-cornered tower with the pointed roof.
// Measured on street photographs of June 2024 (KartaView, CC BY-SA 4.0), which show the street fronts, the south wall of the row and the upper part of the tower.
// Backs, roofs, the foot of the tower and what lies north of the glass front are assumed. No marks of firms; posters are made up. Heights are those of the map.
import { S } from './kit.js';
import { letters, opener, rails } from './parts.js';
import { SOUTH } from './sheet.js';

const start = opener(SOUTH, 20), STONE = '#cdbfa6', SHADE = '#a2978a', DARK = '#24272a', RED = '#a92a38', NAVY = '#30409a', PALE = '#d6d5cf', FRAME = '#8f979a', ROOF = '#7f7b75';
const bars = (n, c, y = 0.3, h = 0.4) => (p) => { for (let i = 0; i < n; i++) if (i % 5 !== 3) p.rect(0.05 + (i * 0.9) / n, y, 0.62 / n, h, c); };
/** Piers that stand out from the front: lower left corners X, w wide, from the ground to z */
const piers = (k, X, w, y, z, col = STONE) => { for (const x of X) k.box(x, y, 22.6, x + w, 0.5, z, col, S.concrete, 'ld'); };
/** Back, far side and roof that no photograph shows; depth D, top of the roof z */
function rest(k, L, D, z, { south = false, north = false } = {}) {
  k.wall([L, D], [0, D]); k.sheet(0, 22.6, L, z, 0, '#b3a994', S.plaster); for (let x = 2; x + 1.8 < L; x += 4.1) k.window(x, z - 2.6, x + 1.8, z - 1.2, -0.01, { n: 2, col: PALE });
  if (south) { k.wall([0, D], [0, 0]); k.sheet(0, 22.6, D, z, 0, SHADE, S.concrete); } if (north) { k.wall([L, 0], [L, D]); k.sheet(0, 22.6, D, z, 0, SHADE, S.concrete); }
  k.at(); k.flat([[0, 0.4], [L, 0.4], [L, D], [0, D]], z - 0.12, ROOF, S.roof); for (let x = 3; x + 2 < L; x += 8.3) { k.box(x, D * 0.45, z - 0.15, x + 1.5, D * 0.45 + 1, z + 0.75, '#b5b7b5', S.metal, 'd'); k.sheet(x + 0.15, z + 0.05, x + 1.35, z + 0.65, D * 0.45 - 0.01, '#5b6062', S.slat); }
}
/** Glass of a ground floor with doors: from x0 to x1, up to z */
function below(k, x0, x1, z, y, doors = []) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.35)), w = (x1 - x0) / n; k.glaze(x0, 22.6, x1, z, y, n, 1, FRAME, S.shop); for (let i = 0; i <= n; i++) k.box(x0 + i * w - 0.03, y - 0.05, 22.6, x0 + i * w + 0.03, y, z, FRAME, S.metal, 'lud');
  for (const x of doors) { const g = Math.min(k.ground(x, -0.6), z - 2.3); k.box(x, y - 0.09, g - 0.3, x + 1.7, y, g + 2.25, '#d7d8d5', S.metal, 'l'); k.sheet(x + 0.08, g + 0.02, x + 1.62, g + 2.17, y - 0.1, '#2f3a3d', S.gloss); k.box(x + 0.82, y - 0.12, g, x + 0.88, y - 0.09, g + 2.2, '#d7d8d5', S.metal, 'l'); }
}

export const redPiersTop = () => 11.7;
/** The red shop: x along the street from the south corner of the row, y away from the street */
export function redpiers(ground) {
  const k = start(ground), L = 30.49, D = 13.8, T = 31.6, X = [0, 5.5, 11.3, 17.2, 23.1, 29.9];
  k.wall([0, 0], [L, 0]); k.box(-0.3, -0.95, 30.95, L, 0.5, T, STONE, S.concrete, 'lf'); k.box(-0.36, -1.01, T, L, 0.6, T + 0.06, '#4b4a48', S.metal, 'df'); k.box(0, 0.12, 30.62, L, 0.5, 30.95, SHADE, S.concrete, 'lufb'); k.box(0, 0.05, 26.6, L, 0.5, 27.95, SHADE, S.concrete, 'lfb');
  k.glaze(0, 27.95, L, 30.62, 0.44, 30, 1, FRAME, S.glass); for (let i = 0; i <= 30; i++) if (i % 2) k.box(i * 1.0163 - 0.02, 0.38, 27.95, i * 1.0163 + 0.02, 0.44, 30.62, '#b9bfc0', S.metal, 'lud'); below(k, 0, L, 26.62, 0.44, [2.6, 26.4]); piers(k, X, 0.55, -0.25, 30.95);
  // swimming pools above, balloons below, a grey sign that stands out from the first pier
  k.board(0.55, 29.55, 5.6, 30.75, -0.3, { g: '#2d5f9f', d: 0.1, px: 48, t: [['აუზები', 0.05, 0.12, 0.42, 0.42, '#dfe4e6'], ['POOLS', 0.55, 0.26, 0.38, 0.46, '#dfe4e6']], draw: (p) => p.rect(0.05, 0.66, 0.34, 0.1, '#a9bdd3') });
  k.board(0.6, 27.85, 5.5, 29.5, -0.2, { g: '#7d9440', d: 0.04, px: 40, name: 'poolposter', draw: (p) => { p.rect(0, 0, 1, 0.34, '#3f5c33'); for (let i = 0; i < 9; i++) p.rect(0.02 + i * 0.11, 0.02 + (i % 3) * 0.05, 0.07, 0.3, i % 2 ? '#54733f' : '#2f4a2b'); p.rect(0.08, 0.5, 0.42, 0.24, '#dfe9ea').rect(0.1, 0.52, 0.38, 0.14, '#7fc0d6').rect(0.6, 0.38, 0.26, 0.2, '#d9e4e4').rect(0.62, 0.4, 0.22, 0.12, '#6fb2cc').rect(0.3, 0.8, 0.5, 0.12, '#e2ead9'); } });
  k.board(0.3, 26.65, 5.6, 27.8, -0.36, { g: NAVY, d: 0.1, px: 48, t: [['საჩუქრები', 0.08, 0.16, 0.36, 0.42, '#e8c84a'], ['ბურთები', 0.58, 0.16, 0.36, 0.42, '#e07a5a']], draw: (p) => { p.rect(0.08, 0.7, 0.24, 0.1, '#b9c2e2').rect(0.68, 0.7, 0.24, 0.1, '#b9c2e2'); ['#6fc06a', '#d95757', '#e6b93f'].forEach((c, i) => p.rect(0.47, 0.12 + i * 0.26, 0.06, 0.22, c)); } });
  k.blade(0.1, 28.05, 29.5, 2.1, { g: '#76899a', name: 'greyblade', px: 20 }, 0.4, -0.25); for (let i = 0; i < 12; i++) k.box(0.7 + i * 0.4, -0.5, 26.34, 0.8 + i * 0.4, -0.4, 26.48, '#f4f1e6', S.lamp);
  // the long red board
  const ring = (p) => { p.rect(0.2, 0.16, 0.6, 0.06, '#e6d3d4').rect(0.2, 0.78, 0.6, 0.06, '#e6d3d4').rect(0.18, 0.18, 0.07, 0.64, '#e6d3d4').rect(0.75, 0.18, 0.07, 0.64, '#e6d3d4').rect(0.46, 0.32, 0.08, 0.32, '#e6d3d4'); };
  k.box(5.6, -0.42, 26.75, 29.5, 0.1, 27.8, RED, S.metal, 'l'); k.board(5.6, 26.72, 7, 27.84, -0.43, { g: RED, d: 0.06, px: 40, name: 'redring', draw: ring }); k.board(17.5, 26.6, 18.8, 27.98, -0.43, { g: RED, d: 0.12, px: 40, name: 'redring', draw: ring }); k.board(29.5, 26.72, 30.45, 27.7, -0.4, { g: RED, d: 0.05, px: 40, name: 'redring', draw: ring });
  letters(k, 'მეგატექნიკა', 7.5, 26.92, 17, 27.66, -0.42, '#efe9e6'); letters(k, 'MEGATECHNICA', 19.3, 26.95, 29, 27.62, -0.42, '#efe9e6'); k.spots(6.5, 29.5, 27.9, 12, -0.3, 0.8);
  k.board(22.5, 24.55, 23.02, 26.55, -0.3, { g: '#26355f', d: 0.05, px: 34, name: 'bluestrip', draw: (p) => { for (let i = 0; i < 11; i++) p.rect(0.28, 0.04 + i * 0.087, 0.44, 0.055, '#c9d3e6'); } });
  k.wall([0, D], [0, 0]); k.box(0, -0.3, 30.95, D + 0.3, 0.3, T, STONE, S.concrete, 'lb'); rest(k, L, D, T, { south: true }); k.at(); k.pole(1.2, 0.6, T, T + 0.75, 0.08, 0.08, 6, '#8b8d8c', S.metal); return { k };
}

export const fashionTop = () => 13.1;
/** The clothes shop: a bay of glass with a rounded south corner over a blue board */
export function fashionbay(ground) {
  const k = start(ground), L = 24.83, D = 13.4, T = 32.1, B = 31.3, F = 28.85, P = [[0.05, 0.5], [0.05, -0.05], [0.22, -0.36], [0.55, -0.55], [1, -0.6], [L - 0.35, -0.6], [L - 0.35, 0.5]];
  for (let i = 0; i + 1 < P.length; i++) {
    const w = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = i === 4 ? 9 : 1; k.wall(P[i], P[i + 1]); k.sheet(0, B, w, T, 0, '#b4b1a9', S.panel); k.sheet(0, T, w, T + 0.05, -0.02, '#e2e2de', S.metal); k.glaze(0, F, w, B, 0, n, 1, '#a9b6b8', S.shop);
    if (n > 1) for (let j = 1; j < n; j++) k.box((j * w) / n - 0.025, -0.03, F, (j * w) / n + 0.025, 0, B, j % 3 ? '#93a2a5' : '#3d464a', S.metal, 'lud');
  }
  k.wall([0, 0], [L, 0]); k.box(0.7, -0.78, 27.5, L - 0.2, 0.4, F, NAVY, S.metal, 'l'); letters(k, 'მია მოდური', 3.2, 27.82, 11.2, 28.55, -0.78, '#e9ebf2'); letters(k, 'MIA FASHION', 15, 27.86, 23, 28.5, -0.78, '#e9ebf2'); k.board(12.5, 27.75, 13.7, 28.7, -0.78, { g: NAVY, d: 0.012, px: 40, name: 'fan', draw: (p) => { for (let i = 0; i < 5; i++) p.rect(0.14 + i * 0.16, 0.2 + Math.abs(i - 2) * 0.12, 0.07, 0.5 - Math.abs(i - 2) * 0.1, '#e9ebf2'); } });
  below(k, 0.3, L, 27.52, 0.4, [9.2]); for (const x of [0.25, 6.6, 11.9, 17.6, 23.9]) k.box(x, -0.45, 22.6, x + 0.6, 0.1, 27.52, PALE, S.plaster, 'ud'); k.box(0, 0.35, 22.6, 0.3, 0.6, B, SHADE, S.concrete, 'lu'); k.spots(1.5, L - 1, T - 0.1, 11, -0.6, 0.85);
  // red letters on the roof
  letters(k, 'KONTAKT.GE', 0.9, T + 0.12, 10.4, T + 0.98, -0.1, '#c23a44'); for (const x of [1.2, 4, 7, 10]) { k.pole(x, 0.1, T, T + 1, 0.04, 0.04, 5, '#9a9c9b', S.metal); k.pole(x, 0.8, T, T + 0.1, 0.04, 0.04, 5, '#9a9c9b', S.metal); } k.box(0.8, 0.02, T + 0.5, 10.4, 0.08, T + 0.56, '#9a9c9b', S.metal);
  rest(k, L, D, T); return { k };
}

/** Upper windows full of a poster: a pale ribbon on black; pale green with leaves; writing on dark glass */
const ribbon = (p) => { p.rect(0, 0, 1, 1, '#1c1f20'); for (let i = 0; i < 9; i++) p.rect(0.3 + Math.sin(i * 0.9) * 0.16, 0.04 + i * 0.105, 0.26 + Math.cos(i * 1.3) * 0.08, 0.08, i % 2 ? '#d9dedc' : '#eef0ee'); },
  leaves = (p) => { p.rect(0, 0, 1, 1, '#c3d3c4'); for (let i = 0; i < 7; i++) p.rect(0.1 + ((i * 0.29) % 0.8), 0.12 + ((i * 0.37) % 0.7), 0.1, 0.12, i % 2 ? '#dfe6b4' : '#9db98f'); p.rect(0.1, 0.05, 0.3, 0.03, '#f3f5f0').rect(0.62, 0.06, 0.25, 0.03, '#f3f5f0'); },
  scribble = (p) => { p.rect(0, 0, 1, 1, '#2b3230'); for (const [x, y, w] of [[0.42, 0.12, 0.22], [0.46, 0.16, 0.14], [0.42, 0.32, 0.2], [0.45, 0.36, 0.12]]) p.rect(x, y, w, 0.012, '#cfd6d0'); p.rect(0.05, 0.36, 0.24, 0.05, '#7f9d98').rect(0.7, 0.44, 0.26, 0.05, '#7f9d98').rect(0.08, 0.5, 0.14, 0.4, '#93aaa4').rect(0.74, 0.54, 0.16, 0.38, '#93aaa4').rect(0.35, 0, 0.012, 1, '#8c9795').rect(0.67, 0, 0.012, 1, '#8c9795'); };
export const stoneRowTop = () => 12.75;
/** Small shops between piers of travertine that rise above the roof edge */
export function stonerow(ground) {
  const k = start(ground), L = 30.45, D = 12.7, T = 32.5, X = [3.2, 9.5, 16.1, 22.5, 29.3], W = 0.62;
  k.wall([0, 0], [L, 0]); k.box(0, -0.12, 31.7, L, 0.4, T, STONE, S.concrete, 'lfb'); k.box(0, -0.18, T, L, 0.5, T + 0.05, '#4b4a48', S.metal, 'dfb'); k.box(0, 0.08, 28.2, L, 0.4, 29.2, SHADE, S.concrete, 'lfb'); k.glaze(0, 29.2, L, 31.7, 0.34, 27, 1, FRAME, S.glass); below(k, 0, L, 28.2, 0.34, [5.4, 12, 18.6, 25]);
  piers(k, X, W, -0.55, 32.68); for (const x of X) k.box(x - 0.02, -0.57, 32.68, x + W + 0.02, 0.5, 32.73, '#5a5751', S.metal, 'd');
  k.board(4.6, 29.25, 7.6, 31.65, 0.33, { g: '#1c1f20', d: 0.01, px: 38, name: 'ribbon', draw: ribbon }); k.board(16.8, 29.25, 22.4, 31.65, 0.33, { g: '#c3d3c4', d: 0.01, px: 30, name: 'leaves', draw: leaves }); for (const x of [10.2, 13.4, 23.2, 25, 27.6]) k.sheet(x, 29.25, x + 1.3, 31.65, 0.33, '#c9c6bb', S.plain);
  k.blade(2.7, 28.1, 29.55, 1.1, { g: '#c9402f', name: 'redwhite', px: 44, t: [['ONLINE', 0.1, 0.58, 0.8, 0.3, '#f2eeea']], draw: (p) => p.rect(0, 0, 1, 0.48, '#e9e7e1').rect(0.1, 0.1, 0.8, 0.12, '#c9402f').rect(0.1, 0.28, 0.6, 0.1, '#c9402f') });
  k.board(3.9, 28.15, 9.4, 29.2, -0.02, { g: '#e4e4df', d: 0.08, px: 44, name: 'firms', draw: (p) => { p.rect(0.03, 0.12, 0.05, 0.22, '#2f5fae').rect(0.1, 0.12, 0.05, 0.22, '#cf4638').rect(0.17, 0.12, 0.05, 0.22, '#3e9a57').rect(0.3, 0.1, 0.62, 0.12, '#3a3f45').rect(0.3, 0.28, 0.4, 0.1, '#3a3f45'); ['#2f5fae', '#cf4638', '#2b2d30', '#3e9a57', '#cf4638', '#2f5fae', '#d9a32e', '#2b2d30'].forEach((c, i) => p.rect(0.04 + i * 0.12, 0.52 + (i % 2) * 0.2, 0.09, 0.11, c)); } });
  k.board(10.2, 28.25, 16, 29.15, -0.06, { g: '#2c2b2e', d: 0.1, px: 40, name: 'dusk', draw: (p) => { bars(9, '#cfcdc8', 0.32, 0.3)({ rect: (x, ...r) => p.rect(x * 0.42, ...r) }); bars(10, '#cfcdc8', 0.32, 0.3)({ rect: (x, ...r) => p.rect(0.56 + x * 0.42, ...r) }); p.rect(0.46, 0.18, 0.07, 0.6, '#dcdad4').rect(0.475, 0.32, 0.04, 0.32, '#2c2b2e'); } }); k.spots(10.5, 15.8, 29.2, 5, -0.05, 0.6);
  k.box(16.5, -0.6, 28.05, 22.8, 0.1, 29.2, '#2f443b', S.metal, 'l'); letters(k, 'კერამიკა', 17.3, 28.35, 21.9, 28.95, -0.6, '#dcc93f'); k.board(23, 28.2, 29.2, 29.1, -0.06, { g: '#26272a', d: 0.1, px: 40, name: 'quads', draw: (p) => { p.rect(0.08, 0.22, 0.1, 0.55, '#8f9a97').rect(0.42, 0.18, 0.09, 0.62, '#d9b93c').rect(0.56, 0.24, 0.34, 0.2, '#e4e2dc').rect(0.56, 0.54, 0.26, 0.2, '#e4e2dc'); } });
  k.board(9.1, 25.7, 9.62, 28, -0.56, { g: '#27407e', d: 0.05, px: 34, name: 'bluestrip2', draw: (p) => { for (let i = 0; i < 8; i++) p.rect(0.25, 0.05 + i * 0.118, 0.5, 0.075, '#cdd7ea'); } }); for (const [x, c] of [[19.6, '#3a63a8'], [14.6, '#c9b23a']]) { const g = k.ground(x, -1); k.board(x, g, x + 0.6, g + 1, -0.95, { g: c, d: 0.05, px: 30, name: 'stander', draw: bars(6, '#f0efe9', 0.2, 0.1) }); }
  rest(k, L, D, T); return { k };
}

export const bankRowTop = () => 13.05;
/** Dark glass with writing and the bank: the last three bays, deep between broad piers */
export function bankrow(ground) {
  const k = start(ground), A = -2, L = 19.35, D = 8.7, T = 33.1, at = [[-0.3, 6.2], [6.9, 12.4], [13.2, 18.5]];
  k.wall([0, 0], [L, 0]); k.box(A, -0.32, 32.5, L, 0.5, T, STONE, S.concrete, 'l'); k.box(A - 0.04, -0.4, T, L + 0.04, 0.6, T + 0.06, '#45433f', S.metal, 'd'); k.box(A, 0.1, 28.75, L, 0.6, 29.7, SHADE, S.concrete, 'lfb'); piers(k, [6.2, 18.5], 0.7, -0.25, 32.5); piers(k, [12.4], 0.8, -0.25, 32.5); k.box(A, -0.25, 22.6, -0.3, 0.6, 32.5, STONE, S.concrete, 'ld');
  for (const [a, b] of at) { k.glaze(a, 29.7, b, 32.5, 0.55, 5, 1, '#a7b0b1', S.glass); below(k, a, b, 28.75, 0.55); } k.board(at[0][0] + 0.1, 29.75, at[0][1] - 0.1, 32.45, 0.5, { g: '#2b3230', d: 0.01, px: 34, name: 'scribble', draw: scribble, t: [['Aries', 0.4, 0.78, 0.2, 0.13, '#d8ddd8', { weight: 300 }]] });
  k.box(at[0][0], -0.3, 28.6, at[0][1], 0.1, 29.72, '#4a5850', S.metal, 'l'); letters(k, 'არიესი', 1.6, 28.85, 4.6, 29.5, -0.3, '#c6cc62', { weight: 400, thick: 0.04 });
  k.board(at[1][0] - 0.5, 28.85, at[2][1], 29.62, -0.32, { g: '#24509b', d: 0.12, px: 44, name: 'bank', t: [['ბაზისბანკი', 0.2, 0.22, 0.24, 0.5, '#e6ebf3'], ['BASISBANK', 0.6, 0.24, 0.24, 0.46, '#e6ebf3']], draw: (p) => { p.rect(0, 0.6, 1, 0.4, '#3d74b8').rect(0.02, 0.72, 0.16, 0.2, '#a9c4dd').rect(0.5, 0.76, 0.12, 0.16, '#b7cde2').rect(0.86, 0.66, 0.14, 0.34, '#c2d4e4'); } });
  k.blade(6.5, 27.65, 28.55, 1, { g: '#1f3f92', px: 40, name: 'atm', t: [['ATM', 0.24, 0.3, 0.52, 0.4, '#eef1f7']] }, 0.12, -0.25); k.blade(-1.1, 28.35, 29.5, 1.7, { g: '#1d1f22', px: 48, name: 'razoma', t: [['რაზომა', 0.24, 0.44, 0.52, 0.22, '#e8e7e2'], ['Razoma', 0.24, 0.7, 0.52, 0.2, '#e8e7e2']], draw: (p) => p.rect(0.3, 0.1, 0.16, 0.22, '#d9b93c').rect(0.54, 0.12, 0.18, 0.05, '#9ba38f') }, 0.12, -0.25);
  k.blade(-1.1, 27.75, 28.25, 1.1, { g: '#2e62b5', px: 34, name: 'offer', draw: bars(6, '#e9eef6', 0.3, 0.4) }, 0.4, -0.25); { const g = k.ground(8, -0.3); k.steps(6.9, 12.4, g + 0.3, 0.1, 2, '#a7a299'); }
  k.wall([A, D], [A, 0]); k.sheet(0, 22.6, D, T, 0, STONE, S.concrete); rest(k, L, D, T, { north: true }); k.flat([[A, 0.4], [0, 0.4], [0, D], [A, D]], T - 0.12, ROOF, S.roof); return { k };
}

export const glassHeadTop = () => 16.2;
/** The taller front of glass under a slanting roof, and the grey part behind it; x along the street from its south corner */
export function glasshead(ground) {
  const k = start(ground), N = 6.7, D = 15.8, H = 35.75, E = 33.95, up = (x) => H + ((E - H) * x) / N, CREAM = '#cbbd9a', G = '#8d9296', Z = 33.6;
  // east front: two rows of glass in a frame of travertine
  k.wall([0, 0], [N, 0]); k.sheet(0, 22.6, N, 29.4, 0.25, '#393c3e', S.panel); k.box(0, -0.05, 29.35, N, 0.3, 30, '#35383a', S.metal, 'l'); k.board(1, 29.45, 5.8, 29.92, -0.05, { g: '#35383a', d: 0.02, px: 40, name: 'privato', draw: bars(12, '#d5d3cc', 0.25, 0.5) }); k.box(0, 0, 22.6, 0.5, 0.3, 32.5, STONE, S.concrete, 'lu'); k.box(N - 0.25, -0.02, 22.6, N, 0.3, 32.5, STONE, S.concrete, 'lu'); k.box(0, -0.06, 32.4, N, 0.3, 32.72, STONE, S.concrete, 'l');
  k.glaze(0.5, 30, N - 0.25, 32.4, 0.1, 5, 1, STONE, S.glass); k.box(0.5, 0.04, 31.55, N - 0.25, 0.1, 31.62, STONE, S.metal, 'l'); const w = (N - 0.1) / 5; for (let i = 0; i < 5; i++) { const a = 0.05 + i * w, b = a + w; k.poly([[a, 32.72], [b, 32.72], [b, up(b)], [a, up(a)]], 0.1, '#ffffff', S.glass); k.box(a - 0.05, 0.02, 32.72, a + 0.05, 0.12, up(a), STONE, S.metal, 'lu'); k.box(0.5 + i * 1.19 - 0.04, 0.02, 30, 0.5 + i * 1.19 + 0.04, 0.12, 32.4, STONE, S.metal, 'lud'); }
  k.shop(0.6, k.ground(2, -0.5), N - 0.4, 29.2, 0.2, { n: 4, door: 2, col: '#1f2224' }); k.box(5, -1.1, 29.5, N + 1.2, 0, 29.6, '#3f7f74', S.metal);
  // roof: a thick pale edge that stands out, dark above
  const O = [[-0.45, -0.6, H + 0.12], [N, -0.6, E], [N, D, E], [-0.45, D, H + 0.12]], top = O.map(([x, y, z]) => [x, y, z + 0.38]); k.at(); k.quad(...top, '#5b5b5a', S.roof); k.quad(O[3], O[2], O[1], O[0], CREAM, S.plaster); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; k.quad(O[i], O[j], top[j], top[i], i ? '#6b6a68' : '#d9ceb8', i ? S.metal : S.concrete); }
  // south wall over the roof of the bank: a pier at the corner, then plaster
  k.wall([0, D], [0, 0]); k.sheet(0, 22.6, D - 1.5, H, 0.02, CREAM, S.plaster); k.sheet(D - 1.5, 22.6, D, H, 0, STONE, S.concrete); k.wall([N, 0], [N, D]); k.poly([[0, Z - 0.5], [D, Z - 0.5], [D, E], [0, E]], 0, CREAM, S.plaster); k.wall([N, D], [0, D]); k.poly([[0, 22.6], [N, 22.6], [N, H], [0, E]], 0, CREAM, S.plaster);
  // the lower grey part up to the corner by the metro
  const R = [[N, 0.25], [11.6, 0.25], [30.9, 5.6], [32.35, 8.4], [30, 12.1], [20.5, 14.95], [13.4, 18.15], [N, D]]; R.slice(0, -1).forEach((a, i) => { const b = R[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 4.2)), s = l / n, g = Math.min(k.at().ground(...a), k.ground(...b)); k.wall(a, b); k.sheet(0, 22.6, l, Z, 0, G, S.panel); for (let j = 0; j < n && l > 3; j++) { k.window(j * s + s * 0.2, 31, j * s + s * 0.8, 32.5, -0.01, { n: 2, col: i % 2 ? PALE : '#9a7a5a' }); if (i < 3) k.window(j * s + s * 0.12, g + 0.3, j * s + s * 0.88, g + 2.7, -0.01, { n: 2, col: DARK, m: S.shop }); } k.box(0, -0.06, Z, l, 0.2, Z + 0.12, '#6f7376', S.metal, 'd'); });
  k.at(); k.flat(R, Z - 0.1, ROOF, S.roof); return { k };
}

export const lanternTop = () => 32;
/** The eight-cornered tower: its lantern of concrete frames with small windows, the roof of pale planks, the railing on top */
export function lantern(ground) {
  const k = start(ground), O = [[-2.8, -2.5], [-0.7, -4.4], [1.3, -4.1], [2.8, -2.9], [2.9, 2.7], [1.2, 4.4], [-1, 4.4], [-2.7, 2.5]], C = '#bfae91', LIGHT = '#d8cdb6', ring = (f, e = 0) => O.map(([x, y]) => { const l = Math.hypot(x, y); return [x * (f + e / l), y * (f + e / l)]; });
  const each = (P, f) => P.forEach((a, i) => { const b = P[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.wall(a, b); f(l, i); }), band = (P, z0, Q, z1, col, m) => { k.at(); P.forEach((a, i) => { const j = (i + 1) % 8; k.quad([...a, z0], [...P[j], z0], [...Q[j], z1], [...Q[i], z1], col, m); }); };
  // foot, shaft, the ledge that carries the lantern
  each(O, (l, i) => { k.sheet(0, 26, l, 32, 0, C, S.concrete); k.box(-0.05, -0.1, 32, l + 0.05, 0.2, 32.3, LIGHT, S.concrete, 'd'); if (l > 5) { k.shop(0.5, k.ground(l / 2, -0.5), l - 0.5, 30.8, -0.01, { n: 4, door: 2, col: '#3a3532' }); } }); k.at(); k.flat(O, 32.25, ROOF, S.roof);
  const A = ring(0.74), B = ring(0.78), E = ring(0.8, 0.25), T = ring(0.3), U = ring(0.3, 0.32);
  each(A, (l) => { k.sheet(0, 32.2, l, 44.2, 0, C, S.concrete); const n = l > 4 ? 2 : 1, s = l / n; for (let j = 0; j < n; j++) for (const z of [34.6, 37.4, 40.2, 42.95]) { const w = Math.min(1.15, s - 0.7); if (w > 0.5) k.window(j * s + (s - w) / 2, z, j * s + (s + w) / 2, z + 1.15, -0.01, { n: 2, col: '#4d463e', t: 0.05 }); } }); band(A, 44, B, 44.3, LIGHT, S.concrete);
  each(B, (l) => { k.sheet(0, 44.3, l, 47.6, 0, C, S.concrete); const n = l > 4 ? 2 : 1, s = l / n; for (let j = 0; j < n; j++) { const w = Math.min(1.35, s - 0.55), a = j * s + (s - w) / 2; k.sheet(a, 46.15, a + w, 47.35, -0.01, LIGHT, S.plaster); if (w > 0.5) k.window(a, 44.65, a + w, 45.85, -0.01, { n: 2, col: '#4d463e', t: 0.05 }); } for (const x of [0, l - 0.2]) k.box(x, -0.09, 44.3, x + 0.2, 0, 47.6, C, S.concrete, 'lud'); k.box(0, -0.09, 45.9, l, 0, 46.1, C, S.concrete, 'lfb'); });
  k.at(); k.flat(E, 47.62, C, S.concrete); band(B, 47.4, E, 47.6, C, S.concrete); band(E, 47.6, E, 47.72, LIGHT, S.metal); band(E, 47.72, T, 50.5, '#dfd3b8', S.slat); band(T, 50.5, T, 51.1, '#5a2f2d', S.metal); band(T, 51.05, U, 51.2, '#2f2c2c', S.metal); k.flat(U, 51.22, '#2f2c2c', S.metal);
  rails(k, [...U, U[0]].map(([x, y]) => [x, y, 51.22]), 0.85, { n: 2, col: '#5d5a58' }); k.pole(0, 0, 51.2, 53.2, 0.05, 0.05, 6, '#a9aaa8', S.metal); return { k };
}

export const whiteBowTop = () => 12.4;
/** The white shop on the corner: a bow of glass and white bands over a dark ground floor, a darker storey set back on its roof */
export function whitebow(ground) {
  const k = start(ground), O = [[-113.7, -1513.8], [-109.7, -1517.7], [-103.2, -1521.5], [-96.9, -1523.4], [-90.2, -1523.35], [-83.7, -1522.3], [-77.9, -1518.6], [-73, -1513.7]].map(([x, y]) => [x + 96.9, y + 1523.4]), back = [[-86, -1508.4], [-87.9, -1506.5], [-93, -1504.9], [-101.6, -1504.7], [-103.5, -1507], [-117.4, -1507.5]].map(([x, y]) => [x + 96.9, y + 1523.4]);
  const WHITE = '#d9dbd8', all = [...O, ...back], inner = (P, d) => { const n = P.length; return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...u); return [p[0] - (u[1] / l) * d, p[1] + (u[0] / l) * d]; }); };
  const bow = (P, f) => P.slice(0, -1).forEach((a, i) => { const b = P[i + 1]; k.wall(a, b); f(Math.hypot(b[0] - a[0], b[1] - a[1]), i); }), F = inner(all, 0.55).slice(0, O.length), G = inner(all, 1.7).slice(0, O.length);
  bow(O, (l) => { k.sheet(0, 29.5, l, 30.6, 0, WHITE, S.panel); k.sheet(0, 25.85, l, 26.8, 0, WHITE, S.panel); k.sheet(0, 30.6, l, 30.66, -0.02, '#8d8f8d', S.metal); });
  bow(F, (l, i) => { const n = Math.max(1, Math.round(l / 2.3)); k.sheet(0, 28.5, l, 29.5, 0, '#5f7f9a', S.gloss); k.glaze(0, 26.8, l, 28.5, 0, n, 1, '#cfd6d6', i % 3 === 1 ? S.shop : S.glass); if (l > 6) k.board(l * 0.3, 27.05, l * 0.3 + 2.4, 28.35, -0.02, { g: '#dfe7e4', d: 0.03, px: 30, name: `frost${i % 2}`, draw: (p) => { for (let j = 0; j < 12; j++) p.rect((j * 0.37) % 0.85, (j * 0.23) % 0.8, 0.12, 0.2, j % 3 ? '#8fb3a6' : '#f4f8f5'); } }); if (i === 2 || i === 4) letters(k, 'ტექნიკა თქვენს სახლში', 0.4, 28.8, l - 0.4, 29.25, 0, '#33495c', { thick: 0.02 }); });
  bow(G, (l, i) => { k.sheet(0, 22.4, l, 25.9, 0.02, '#2a2f31', S.gloss); k.shop(0.1, Math.max(k.ground(0, -0.8), k.ground(l, -0.8)), l - 0.1, 25.7, 0, { n: Math.max(2, Math.round(l / 1.7)), door: 1, col: '#4c5456' }); if (i) k.box(-0.3, -0.5, 22.4, 0.3, 0.05, 25.9, i % 2 ? '#e3e3df' : '#c9c8c2', S.plaster, 'lud'); });
  k.at(); const ledge = (P, Q, z, turn) => P.slice(0, -1).forEach((a, i) => { const R = [[...a, z], [...P[i + 1], z], [...Q[i + 1], z], [...Q[i], z]]; k.quad(...(turn ? R.reverse() : R), '#c4c6c3', S.plaster); }); ledge(O, F, 26.8); ledge(O, F, 29.5, 1); ledge(O, G, 25.88, 1);
  // names on the upper band
  { const [a, b] = [O[5], O[6]]; k.wall(a, b); letters(k, 'ტექნიკა', 1.6, 29.7, 5.2, 30.42, -0.02, '#b3262e'); k.wall(O[3], O[4]); letters(k, 'ტექნიკა', 1.4, 29.72, 5, 30.42, -0.02, '#b3262e'); }
  // the wing wall of travertine at the corner, back walls, roof
  const Q = [O[7], ...back, O[0]]; Q.slice(0, -1).forEach((a, i) => { const b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.wall(a, b); k.sheet(0, 22.4, l, 30.6, 0, i ? '#b9b3a6' : '#8f877b', i ? S.plaster : S.concrete); if (i && l > 4) for (let x = 0.8; x + 1.6 < l; x += 3.2) { k.window(x, 27.6, x + 1.6, 29, -0.01, { n: 2, col: PALE }); } if (!i) { k.sheet(0, 29.5, 2, 30.6, -0.02, WHITE, S.panel); k.sheet(0, 25.85, 1.2, 29.5, -0.02, '#d2d4d0', S.plaster); } });
  k.at(); k.flat(all, 30.45, ROOF, S.roof); const M = inner(all, 4.2); M.forEach((a, i) => { const b = M[(i + 1) % M.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) return; k.wall(a, b); k.sheet(0, 30.4, l, 32.2, 0, '#6d6257', S.slat); if (l > 3 && i < O.length) for (let x = 0.4; x + 1.5 < l; x += 1.9) k.window(x, 30.9, x + 1.5, 32, -0.01, { n: 2, col: '#5a5148' }); k.box(-0.2, -0.55, 32.2, l + 0.2, 0.1, 32.4, '#4a4744', S.metal); }); k.at(); k.flat(M, 32.38, '#55524e', S.roof);
  { const [a, b] = [M[4], M[5]]; k.wall(a, b); k.box(0.6, -1, 32.3, 4, -0.7, 33.4, '#3a3634', S.metal); k.box(0.5, -1.05, 32.24, 4.1, -0.65, 32.34, '#c9c7c0', S.metal); } return { k };
}
