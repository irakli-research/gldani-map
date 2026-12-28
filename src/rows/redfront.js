// Street front of the red house at Vekua 79: below, the painting of Svaneti; above it, set back between white piers of narrow bricks, the entrance at the north end, three
// windows whose lower half is frosted, and three boards with dishes. Each pier carries a tower of Svaneti in thin lines. Measured on two photographs of a resident (one by
// day, from before the painting; one of December 2026) and a street photograph of June 2024 (KartaView, CC BY-SA 4.0). All of it is lit by the street alone, so everything
// is PAINT. The four small floodlights on the ledge are off, as on the photograph of December 2026.
import { PAINT, S } from './kit.js';
import { strip } from './parts.js';
import { pen } from './sheet.js';
import { SVAN, svaneti } from './svanmural.js';

export const RED = '#a8383c';
/** The painting on the wall, in metres: along the front from its north end, and above the sea */
export const PICTURE = { x: [4.18, 4.18 + SVAN[0] / 100], z: [46.4 - SVAN[1] / 100, 46.4] };
/** North end of the house; middle of each pier, windows from side to side, boards from side to side; the entrance and the window beside it */
export const START = -3.85, PIERS = [-3.62, -0.33, 2.7, 5.73, 8.77], PANES = [[0.5, 2.38], [3.5, 5.4], [6.44, 8.1]], FOOD = [[0.28, 2.42], [3.32, 5.45], [6.13, 8.34]], DOOR = [-2.66, -1.74], SIDE = [-1.7, -0.74];
const PX = 180, WIDE = 0.44, DEEP = 0.2, BLACK = '#26282a';

/** A pier w wide and h high: narrow white bricks, and in the upper half a smooth field with the tower */
function pier(g, w, h, W, H) {
  g.save(); g.scale(w / W, h / H); g.fillStyle = '#a9aaa8'; g.fillRect(-0.02, -0.02, W + 0.04, H + 0.04); const c = 0.053, l = 0.26, tint = ['#cfd0cd', '#d6d7d4', '#c9cac8', '#d2d3cf'];
  for (let i = 0; i * c < H; i++) for (let j = -1; j * l < W; j++) { const x = j * l + (i % 2 ? l / 2 : 0); g.fillStyle = tint[(i * 7 + j * 5 + 8) % 4]; g.fillRect(x + 0.004, i * c + 0.004, l - 0.008, c - 0.009); }
  g.fillStyle = '#d3d4d1'; g.fillRect(0, H * 0.21, W, H * 0.34); g.fillStyle = '#8b8d8c'; g.fillRect(0, H * 0.55, W, 0.008); g.strokeStyle = '#33363a'; g.lineWidth = 0.011; g.lineJoin = 'round';
  const X = (u) => W * u, Z = (v) => H * (0.25 + 0.27 * v), line = (...P) => { g.beginPath(); P.forEach(([u, v], i) => (i ? g.lineTo(X(u), Z(v)) : g.moveTo(X(u), Z(v)))); g.stroke(); };
  line([0.14, 0.34], [0.1, 0.12], [0.5, 0], [0.88, 0.1], [0.86, 0.32]); line([0.1, 0.15], [0.5, 0.03], [0.88, 0.13]); line([0.14, 0.34], [0.22, 0.38], [0.26, 0.26], [0.32, 0.23], [0.36, 0.26], [0.38, 0.36], [0.44, 0.35], [0.46, 0.25], [0.51, 0.21], [0.56, 0.25], [0.58, 0.35], [0.64, 0.34], [0.66, 0.24], [0.71, 0.2], [0.75, 0.24], [0.78, 0.33], [0.86, 0.32]); line([0.18, 0.37], [0.18, 1]); line([0.86, 0.34], [0.86, 0.98]); g.fillStyle = '#33363a'; g.fillRect(X(0.47), Z(0.43), X(0.05), Z(0.56) - Z(0.43)); g.fillRect(X(0.46), Z(0.8), X(0.12), Z(0.94) - Z(0.8)); g.restore();
}

/** Curtains behind the glass above, frosted glass below with mountains drawn on it; i: which window */
const pane = (i) => (p) => {
  p.rect(0, 0, 1, 1, '#20262a'); for (const [a, b] of [[0.04, 0.4], [0.72, 1]]) for (let j = 0; j < 9; j++) p.poly([[a + ((b - a) * j) / 9, 0], [a + ((b - a) * (j + 1)) / 9, 0], [a + ((b - a) * (j + 0.9)) / 9 + (a < 0.5 ? -0.02 : 0.04), 0.5], [a + ((b - a) * j) / 9 + (a < 0.5 ? -0.02 : 0.04), 0.5]], j % 3 === 1 ? '#7d7863' : j % 2 ? '#969079' : '#8a856f');
  p.rect(0, 0.5, 1, 0.5, '#7f8b8c').fade(0, 0.5, 1, 0.5, 'rgba(160,170,168,.35)', 'rgba(90,102,106,.25)'); const K = 'rgba(30,38,42,.85)';
  if (i !== 1) p.line(Array.from({ length: 13 }, (_, j) => [0.55 + 0.2 * Math.cos(3.3 + j * 0.2), 0.74 + 0.15 * Math.sin(3.3 + j * 0.2)]), K, 0.006);
  if (i === 1) { p.line([[0.1, 0.96], [0.22, 0.88], [0.34, 0.8], [0.42, 0.79], [0.48, 0.85], [0.58, 0.77], [0.7, 0.68], [0.84, 0.76], [0.98, 0.86]], K, 0.008).line([[0.34, 0.9], [0.48, 0.85], [0.56, 0.88]], K, 0.006).line([[0.7, 0.68], [0.78, 0.86]], K, 0.006); for (let j = 0; j < 5; j++) p.line([[0.4 + j * 0.08, 0.62], [0.43 + j * 0.08, 0.6], [0.44 + j * 0.08, 0.65]], K, 0.006); return; }
  p.poly([[0.3, 0.88], [0.36, 0.8], [0.42, 0.72], [0.45, 0.76], [0.5, 0.7], [0.56, 0.62], [0.62, 0.68], [0.7, 0.73], [0.62, 0.72], [0.6, 0.78], [0.55, 0.7], [0.52, 0.78], [0.47, 0.82], [0.43, 0.78], [0.39, 0.86]], K).line([[0.44, 0.9], [0.52, 0.86], [0.5, 0.91], [0.6, 0.87], [0.68, 0.91]], K, 0.01); for (const [x, y, s] of i ? [[0.7, 0.78, 0.1], [0.8, 0.66, 0.22]] : [[0.22, 0.76, 0.12], [0.76, 0.8, 0.09]]) for (let j = 0; j < 4; j++) p.poly([[x, y + s * j * 0.22], [x + 0.02 + 0.012 * j, y + s * (0.34 + j * 0.22)], [x - 0.02 - 0.012 * j, y + s * (0.34 + j * 0.22)]], K);
};

/** The three boards: salads, breads and dumplings, hot dishes */
const crumbs = (p, x, y, r, n, cols) => { for (let i = 0; i < n; i++) { const t = p.rnd() * 6.28, q = r * Math.sqrt(p.rnd()); p.disc(x + Math.cos(t) * q * 0.3, y + Math.sin(t) * q, r * (0.12 + 0.12 * p.rnd()), cols[i % cols.length]); } };
const dish = (p, x, y, r, rim, fill, cols, n = 16) => { p.disc(x, y, r, rim).disc(x, y, r * 0.84, fill); crumbs(p, x, y, r * 0.66, n, cols); }, skewers = (p, x0, x1, y0, y1, n, cols) => { for (let i = 0; i < n; i++) { const a = y0 + ((y1 - y0) * i) / n; p.line([[x0, a + 0.12], [x1, a]], '#b9a68a', 0.012); for (let j = 1; j < 9; j++) p.disc(x0 + ((x1 - x0) * j) / 9, a + 0.12 - (0.12 * j) / 9, 0.035, cols[(i + j) % cols.length]); } };
const GREEN = ['#5c7a3c', '#7d9a4a', '#44602f'], MEAT = ['#6e4030', '#84503a', '#5a3226', '#96644a'], DOUGH = ['#c9a56a', '#d6b87e', '#b98d52'];
const FOODS = [
  (p) => { p.rect(0, 0, 1, 1, '#33322f'); crumbs(p, 0.03, 0.4, 0.26, 26, [...GREEN, '#a08a4a']); crumbs(p, 0.96, 0.3, 0.3, 30, [...GREEN, '#7a3a30']); crumbs(p, 0.84, 0.36, 0.13, 12, ['#8a4a34', '#a08a4a', '#5c7a3c']); dish(p, 0.2, 0.76, 0.22, '#8f8d84', '#5c6a3c', [...GREEN, '#a8483c']); p.poly([[0.4, 0.58], [0.53, 0.5], [0.58, 0.86], [0.44, 0.98]], '#bdbab0'); crumbs(p, 0.49, 0.74, 0.17, 18, [...GREEN, '#c9c4a4']); p.poly([[0.62, 0.52], [0.86, 0.46], [0.88, 0.98], [0.66, 0.98]], '#a4a49a'); dish(p, 0.76, 0.74, 0.22, '#c4c3ba', '#a8a878', ['#c9bf7e', '#7d9a4a', '#b9744a']); p.text('საოცარი სალათები', 0.22, 0.15, 0.46, 0.2, '#cfccc4', { weight: 600 }); },
  (p) => { p.rect(0, 0, 0.36, 1, '#2c2a28').rect(0.36, 0, 0.64, 1, '#a59c90'); for (const [x, y, r, c] of [[0.1, 0.24, 0.23, 1], [0.24, 0.3, 0.27, 0], [0.08, 0.74, 0.22, 2], [0.24, 0.82, 0.2, 0]]) dish(p, x, y, r, '#b3aa9c', DOUGH[c], [...DOUGH, '#a8603c'], 14); crumbs(p, 0.33, 0.66, 0.12, 9, ['#8c3a30']); dish(p, 0.47, 0.2, 0.28, '#b98d52', '#cdb27a', ['#ded0a4', '#c9a56a'], 12); dish(p, 0.64, 0.3, 0.27, '#8f979c', '#c4c0b4', ['#d9d5c9', '#b9b3a4', '#cfcabd'], 18); dish(p, 0.43, 0.8, 0.24, '#a8786a', '#5c6a4a', ['#9a3a32', '#b0463a', '#c4c6b4', '#6f8a58']); dish(p, 0.55, 0.6, 0.11, '#c9c0b0', '#6e2a2c', ['#8c343a']); skewers(p, 0.6, 0.86, 0.74, 0.94, 3, ['#84503a', '#a8785a', '#b99a6c']); for (const [x, y] of [[0.755, 0.16], [0.785, 0.14], [0.77, 0.27], [0.795, 0.25]]) p.disc(x, y, 0.07, '#b98a68'); p.poly([[0.82, 0.04], [0.97, 0.06], [0.99, 0.36], [0.92, 0.42], [0.9, 0.2]], '#c4baa8'); p.disc(0.92, 0.6, 0.29, '#2b2826').disc(0.92, 0.6, 0.22, '#c09458'); crumbs(p, 0.92, 0.6, 0.14, 9, ['#d9b46a', '#b07a40']); crumbs(p, 0.88, 0.94, 0.12, 14, GREEN); },
  (p) => {
    p.rect(0, 0, 1, 1, '#373632').rect(0, 0.5, 0.19, 0.5, '#6e655a').rect(0.19, 0.5, 0.2, 0.5, '#4a413b').rect(0.39, 0.5, 0.22, 0.5, '#b3b0aa').rect(0.61, 0.5, 0.19, 0.5, '#5a6066').rect(0.8, 0, 0.2, 1, '#4c423a');
    crumbs(p, 0.02, 0.1, 0.12, 6, ['#9a3a30', '#b0503c']); dish(p, 0.095, 0.28, 0.27, '#26221f', '#8a452c', ['#a85a36', '#6e3524', '#5c7a3c', '#96502f'], 22); for (const [x, y] of [[0.26, 0.38], [0.71, 0.32]]) { for (let i = 0; i < 6; i++) p.line([[x - 0.04 + i * 0.016, y + 0.06], [x - 0.07 + i * 0.03, y - 0.14]], ['#a08a5c', '#6f8a4a', '#b9a68a'][i % 3], 0.02); crumbs(p, x, y + 0.06, 0.1, 14, ['#b06a30', '#6f8a4a', '#8c3a30', '#b9a24a']); }
    p.disc(0.09, 0.76, 0.24, '#b09a6a'); for (let i = 0; i < 3; i++) p.line([[0.05, 0.68 + i * 0.1], [0.08, 0.72 + i * 0.1], [0.115, 0.7 + i * 0.1], [0.135, 0.64 + i * 0.1]], MEAT[i], 0.075); crumbs(p, 0.15, 0.62, 0.08, 5, ['#a83a30']); crumbs(p, 0.03, 0.92, 0.09, 8, GREEN); p.disc(0.16, 0.8, 0.055, '#c9a24a');
    p.disc(0.285, 0.72, 0.21, '#6a4230').disc(0.285, 0.68, 0.17, '#8c4a34').line([[0.3, 0.66], [0.38, 0.55]], '#b98a5c', 0.03); crumbs(p, 0.285, 0.68, 0.12, 10, ['#a8644a', '#c08a6c']); for (let i = 0; i < 3; i++) p.line([[0.415, 0.72 + i * 0.07], [0.58, 0.68 + i * 0.07]], MEAT[i], 0.1); for (let i = 0; i < 4; i++) p.disc(0.435 + i * 0.025, 0.82 + i * 0.03, 0.05, '#dddad2', 0.018); crumbs(p, 0.55, 0.6, 0.07, 8, ['#cfc4ae']); p.disc(0.705, 0.76, 0.22, '#b99a62').disc(0.705, 0.72, 0.15, '#4a3024'); crumbs(p, 0.705, 0.71, 0.09, 8, ['#c09458', '#a8744a']);
    skewers(p, 0.8, 1, 0.08, 0.42, 4, MEAT); skewers(p, 0.8, 1, 0.56, 0.92, 4, [...MEAT, '#8c3a30']); crumbs(p, 0.83, 0.6, 0.1, 10, ['#8fae5c', '#c4cf9a']); p.text('უგემრიელესი ცხელი კერძები', 0.235, 0.05, 0.505, 0.2, '#dbd8d0', { weight: 600 });
  },
];

/** One picture for all of the front, so that it takes one strip of the sheet: [left, top, width, height] of each part in dots */
const TALL = Math.ceil(2.53 * PX), PARTS = { mural: [0, 0, Math.ceil(4.55 * PX), TALL], pier: [823, 0, 54, 390], pane0: [881, 0, 184, 170], pane1: [881, 174, 184, 170], pane2: [1069, 0, 184, 170], food0: [1069, 174, 228, 78], food1: [1069, 256, 267, 78], food2: [1069, 338, 288, 78] };
const part = (high) => (n, c, w, h) => { const i = +n.at(-1); if (n === 'mural') svaneti(c, w, h); else if (n === 'pier') pier(c, w, h, WIDE, high); else (n.startsWith('pane') ? pane(i) : FOODS[i])(pen(c, w, h)); };

/** The whole front between the ground g, the ledge F and the roof T, up to M along it; k: axes of the front */
export function redfront(k, M, g, F, T) {
  const x0 = START, back = F + 0.14, show = strip(k, 'redfront', PARTS, part(T - F)), IN = DEEP + 0.1;
  k.sheet(x0, g, M, F, 0, RED, S.plaster); k.quad([x0, 0, F], [M, 0, F], [M, DEEP, back], [x0, DEEP, back], '#93353a', S.plaster); k.holed(x0, back, M, T, [[DOOR[0], back + 0.01, DOOR[1], 49.05], [SIDE[0], 47.2, SIDE[1], 49.05], ...PANES.map(([a, b]) => [a, 47.24, b, 49])], DEEP, 0.12, RED, S.plaster);
  show('mural', PICTURE.x[0], PICTURE.z[0], PICTURE.x[1], PICTURE.z[1], -0.006);
  const frame = (a, z0, b, z1, c, t = 0.06) => { for (const [p, q, r, s] of [[a, z0, a + t, z1], [b - t, z0, b, z1], [a, z0, b, z0 + t], [a, z1 - t, b, z1]]) k.box(p, IN - 0.05, q, r, IN, s, c, S.metal, 'l'); };
  PANES.forEach(([a, b], i) => { const [u, v] = FOOD[i]; show(`pane${i}`, a, 47.24, b, 49, IN); frame(a, 47.24, b, 49, '#b9b6ac'); k.box(u, DEEP - 0.04, 46.62, v, DEEP, 47.22, '#2c2b29', S.metal, 'lr'); show(`food${i}`, u, 46.62, v, 47.22, DEEP - 0.045); });
  // The entrance: a black door with frosted glass over a plain panel, and a narrow window with the same glass beside it
  { const [a, b] = DOOR, [c, d] = SIDE, z = back + 0.01; k.sheet(a, 47.36, b, 49.05, IN, '#565d5f', S.gloss); k.sheet(a, z, b, 47.36, IN, '#1f2224', S.metal); k.box(a, IN - 0.04, 47.3, b, IN, 47.4, BLACK, S.metal, 'l'); frame(a, z, b, 49.05, BLACK, 0.09); k.box(b - 0.2, IN - 0.11, 47.52, b - 0.06, IN - 0.08, 47.55, '#b9bcbc', S.metal); k.sheet(c, 47.2, d, 49.05, IN, '#5d6465', S.gloss); frame(c, 47.2, d, 49.05, BLACK, 0.07); }
  for (const m of PIERS) { const a = m - WIDE / 2, b = m + WIDE / 2; k.box(a, 0, F, b, DEEP + 0.02, T, '#b9bab6', S.metal, 'rlud'); show('pier', a, F, b, T, 0); }
  // Ledge, the grey cable along it and the floodlights
  k.box(x0, -0.03, F - 0.02, M, 0.02, F + 0.015, '#7a5a52', S.concrete, 'l'); k.tube([[4.1, -0.035, F + 0.03], [5.6, -0.04, F + 0.02], [7.2, -0.035, F + 0.035], [8.85, -0.04, F + 0.02]], 0.013, 4, '#8f9294', S.metal);
  for (const x of [4.22, 5.67, 7.18, 8.78]) { k.box(x - 0.012, -0.08, F + 0.01, x + 0.012, -0.04, F + 0.07, BLACK, S.metal, 'd'); k.beam([x - 0.09, -0.1, F + 0.1], [x + 0.09, -0.1, F + 0.1], 0.05, 0.09, BLACK, S.metal); }
}
