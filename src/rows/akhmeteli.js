// Akhmeteli street: the strip with the planes between its two roadways, the white block with the two orange frames, the row of small shops with the zoo shop, the pub with the glass gable between two round
// bays, the shop building of brown brick, and the dark glass foot of the tall block by the theatre. Read by eye off panoramas taken from a car on 29 August 2023 (Mapillary, by akalongman, CC BY-SA 4.0);
// none is kept here. Widths come from the outlines of the map and the perspective of the pictures and are good to about half a metre, heights to about one. The street fronts and the west side of the white
// block were seen; backs, roofs and the remaining sides are assumed, and so are most words on the boards. Walls run from left to right as one sees them from outside, y goes into the house.
import { S, PAINT } from './kit.js';
import { letters, opener, round, umbrella } from './parts.js';
import { MARKET } from './sheet.js';
import { bow, pane, strip } from './southtowers.js';
import { HALF, PIECES, RISE, middle, wide } from './akhmeteliplace.js';

const P = S.plaster, DARK = '#26282b', each = (n, f) => { for (let i = 0; i < n; i++) f(i); };
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const around = (k, R, f) => { const o = [...k.o]; R.forEach((A, i) => { k.o = [...o]; f(i, k.wall(A, R[(i + 1) % R.length])); }); k.o = [...o]; };
/** Flat roof behind a low wall */
const roof = (k, R, top, low, col, rim) => { k.flat(R, top - low, col, S.roof); const o = [...k.o]; R.forEach((A, i) => { k.o = [...o]; const L = k.wall(R[(i + 1) % R.length], A); k.sheet(0, top - low, L, top, 0.002, rim, P); }); k.o = o; };

// ---- the strip in the middle of the street
/** Trodden earth under the planes, with fallen leaves and a little dry grass; 2.4 by 4.8 m */
const earth = (seed) => (c, w, h) => {
  const R = seeded(seed), m = w / 4.8, blot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }; c.fillStyle = '#6d5f4c'; c.fillRect(-2, -2, w + 4, h + 4);
  each(70, () => blot(R() * w, R() * h, (0.1 + 0.3 * R()) * m, ['rgba(108,92,70,.16)', 'rgba(146,128,102,.18)', 'rgba(92,80,60,.14)'][Math.floor(R() * 3)]));
  each(60, () => { c.fillStyle = ['#7f7a4b', '#8f8452', '#6c7042'][Math.floor(R() * 3)]; c.fillRect(R() * w, R() * h, 1 + R() * 4, 1 + R()); });
  each(330, () => { const x = R() * w, y = R() * h, r = (0.035 + 0.045 * R()) * m, t = R() * 6.28; c.fillStyle = ['#75604a', '#6b5440', '#7f6a4e', '#5f4a3a', '#877255', '#6a5644'][Math.floor(R() * 6)]; c.beginPath(); each(10, (i) => { const q = t + i * 0.6283, d = i % 2 ? r * 0.45 : r; i ? c.lineTo(x + Math.cos(q) * d, y + Math.sin(q) * d) : c.moveTo(x + Math.cos(q) * d, y + Math.sin(q) * d); }); c.fill(); });
};
/** Where a piece of the strip stands on the board and how far it reaches */
export const STRIPS = PIECES.map(([a, b]) => [(a + b) / 2, middle((a + b) / 2), (b - a) / 2 + 2]);
export const planted = (n) => (ground) => {
  const k = opener(MARKET, 0)(ground), [a, b] = PIECES[n], [X, Y] = STRIPS[n], up = (x, y) => k.ground(x, y), R = seeded(91 + n), SET = [31, 32].map((s) => k.page.room(`leaves ${s}`, 4.8 * 60, 2.4 * 60, earth(s)));
  const U = [0.02, 0.18, 0.5, 0.95, HALF], inner = b - a - 2 * HALF, m = Math.round(inner / 1.6), T = [...U.map((d) => a + d), ...Array.from({ length: m - 1 }, (_, i) => a + HALF + (inner * (i + 1)) / m), ...[...U].reverse().map((d) => b - d)], KERB = ['#817c73', '#7b766d', '#88837b'];
  const at = (x, s, d) => { const w = Math.max(wide(x, a, b) - d, 0); return [x - X, middle(x) + s * w - Y]; };
  T.slice(1).forEach((q, i) => { const p = T[i], c = KERB[(i * 7) % 3];
    for (const s of [-1, 1]) { const [e, f] = s < 0 ? [p, q] : [q, p], A = at(e, s, 0), B = at(f, s, 0), a1 = at(e, s, 0.03), b1 = at(f, s, 0.03), a2 = at(e, s, 0.17), b2 = at(f, s, 0.17), zA = up(...A), zB = up(...B), H = RISE + 0.02;
      k.quad([...A, zA - 0.3], [...B, zB - 0.3], [...B, zB + H - 0.03], [...A, zA + H - 0.03], c, S.concrete); k.quad([...A, zA + H - 0.03], [...B, zB + H - 0.03], [...b1, zB + H], [...a1, zA + H], c, S.concrete); k.quad([...a1, zA + H], [...b1, zB + H], [...b2, zB + H], [...a2, zA + H], c, S.concrete); }
    const L = at(p, -1, 0.17), M = at(q, -1, 0.17), N = at(q, 1, 0.17), O = at(p, 1, 0.17), [[u0, v0], , [u1, v1]] = SET[(i * 5 + n) % 3 ? 0 : 1], s = ((p - a) % 4.8) / 4.8, t = Math.min(s + (q - p) / 4.8, 1), uv = (x, pt) => [u0 + (u1 - u0) * x, v0 + (v1 - v0) * Math.min(Math.max((pt[1] + Y - middle(pt[0] + X)) / 2.4 + 0.5, 0), 1)], i0 = k.v;
    [[L, s], [M, t], [N, t], [O, s]].forEach(([pt, x]) => k.vert([...pt, up(...pt) + RISE], [0, 0, 1], PAINT, S.picture, ...uv(x, pt))); k.i.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); });
  // single leaves that stand up from the ground, tufts of dry grass
  each(Math.round((b - a) * 3.2), () => { const x = a + 1 + (b - a - 2) * R(), w = wide(x, a, b) - 0.22, y = middle(x) + (R() * 2 - 1) * w, u = x - X, v = y - Y, z = up(u, v) + RISE + 0.008, t = R() * 6.28, r = 0.05 + 0.05 * R(), c = ['#7b6047', '#6f543e', '#866c4d', '#8d7756'][Math.floor(R() * 4)], q = (e, h) => [u + Math.cos(t + e) * r, v + Math.sin(t + e) * r, z + h * R()]; k.quad(q(0, 0.01), q(1.4, 0.04), q(3.1, 0.01), q(4.6, 0.05), c, S.plain); });
  each(Math.round((b - a) * 1.1), () => { const x = a + 1 + (b - a - 2) * R(), w = wide(x, a, b) - 0.25, u = x - X, v = middle(x) + (R() * 2 - 1) * w - Y, z = up(u, v) + RISE, C = R() < 0.6 ? ['#9c8e5c', '#a89a68'] : ['#6b7544', '#5f6b3a']; each(4, (j) => { const t = R() * 6.28, h = 0.07 + 0.13 * R(), s = t + 1.57, g = 0.014; const i0 = k.vert([u - Math.cos(s) * g, v - Math.sin(s) * g, z], [0, 0, 1], C[j % 2], S.plain); k.vert([u + Math.cos(s) * g, v + Math.sin(s) * g, z], [0, 0, 1], C[j % 2], S.plain); k.vert([u + Math.cos(t) * h * 0.6, v + Math.sin(t) * h * 0.6, z + h], [0, 0, 1], C[(j + 1) % 2], S.plain); k.i.push(i0, i0 + 1, i0 + 2); }); });
  return { k };
};

// ---- the white block with the orange frames
const WO = [-598.9, -1435.4], WB = [[-572.1, -1435.4], [-571.5, -1413.4], [-598.3, -1412.8], [-598.9, -1434.8]].map(([x, y]) => [x - WO[0], y - WO[1]]), WZ = 32, W0 = 37.7, WH = 3.1, WT = 60.45;
export const amberFrameTop = (x, y) => (x > 9.4 && x < 17.8 && y > 8 && y < 14.8 ? WT + 2.3 : WT) - WZ;
export function orangeframes(ground) {
  const k = opener(MARKET, WZ)(ground), WHITE = '#e6e4df', JAMB = '#c3c1ba', ORANGE = '#c2673f', GREY = '#55585c', SLAB = '#8f9092', Z = (i) => W0 + WH * i, pvc = '#e6e6e2', low = 31;
  const win = (x, z, w, n, d = 0.13) => { k.window(x, z, x + w, z + 1.5, d, { n, col: pvc, glass: ['#86827a', '#7c868c', '#8d9499'][(k.no * 7 + Math.round(x * 3 + z)) % 3] }); };
  /** One of the two fronts: white ends with windows, a column of loggias on both sides of an orange frame with long balconies in it */
  const front = (L, [a, b, c, d], wins) => {
    const cut = []; each(7, (i) => { for (const [x, w] of wins) cut.push([x, Z(i) + 0.95, x + w, Z(i) + 2.45]); }); for (const [p, q] of [[a, b], [c, d]]) cut.push([p, W0 + 0.1, q, Z(7) - 0.35]); cut.push([b + 0.72, W0 + 0.55, c - 0.72, Z(7) - 0.3]);
    k.holed(0, W0, L, WT, cut, 0, 0.14, WHITE, P, JAMB);
    each(7, (i) => { const z = Z(i); for (const [x, w, n] of wins) win(x, z + 0.95, w, n);
      for (const [p, q] of [[a, b], [c, d]]) { const first = i === 0; if (first) { k.sheet(p, W0 + 0.1, q, Z(7) - 0.35, 1.35, '#b9b7b0', P); k.side(0, W0 + 0.1, 1.35, Z(7) - 0.35, p, '#aaa8a1', P); k.side(1.35, W0 + 0.1, 0, Z(7) - 0.35, q, '#aaa8a1', P); k.quad([p, 0, Z(7) - 0.35], [p, 1.35, Z(7) - 0.35], [q, 1.35, Z(7) - 0.35], [q, 0, Z(7) - 0.35], '#9c9a93', P); }
        if (i) k.box(p, -0.06, z - 0.2, q, 1.35, z, '#cfcdc6', P, 'lfb'); pane(k, (p + q) / 2 - 0.2, z + 0.05, 1.25, 2.2, 1.34, 2, pvc); for (const h of [0.3, 0.55, 0.8, 1.05]) k.box(p, 0.02, z + h - 0.02, q, 0.05, z + h + 0.02, '#4a4c4f', S.metal, 'l'); }
      // the long balcony in the frame: dark slab, a rail of glass, white doors in a dark wall
      const p = b + 0.72, q = c - 0.72, w = (q - p) / 2; if (!i) { k.sheet(p, W0 + 0.55, q, Z(7) - 0.3, 1.5, GREY, P); k.side(0, W0 + 0.55, 1.5, Z(7) - 0.3, p, '#8f4d31', P); k.side(1.5, W0 + 0.55, 0, Z(7) - 0.3, q, '#8f4d31', P); k.quad([p, 0, Z(7) - 0.3], [p, 1.5, Z(7) - 0.3], [q, 1.5, Z(7) - 0.3], [q, 0, Z(7) - 0.3], '#6a6c6f', P); }
      k.box(p, -0.28, z - 0.42, q, 1.5, z + 0.02, i % 3 === 2 ? '#3f4245' : '#4b4e52', P, 'lfb'); k.box(p, -0.27, z + 0.06, q, -0.23, z + 1.02, '#a9b1b6', i % 3 === 1 ? S.metal : S.glass, 'l'); k.box(p, -0.29, z + 1.02, q, -0.21, z + 1.07, '#d2d4d4', S.metal, 'l');
      for (const e of [0.36, 1.5]) { const x = p + w * e + 0.1 * ((i * 5) % 3), g = 1.5; pane(k, x + 0.25, z + 0.06, w * 0.68, 2.25, g, 3, pvc, ['#a9aca9', '#86827a', '#94a0a6'][(i + (e > 1 ? 1 : 0)) % 3]); } });
    for (const [x0, x1] of [[b, b + 0.72], [c - 0.72, c]]) k.box(x0, -0.42, W0 - 0.3, x1, 0.01, WT + 0.02, ORANGE, P); k.box(b + 0.72, -0.42, Z(7) - 0.32, c - 0.72, 0.01, WT + 0.02, ORANGE, P, 'lfb'); k.box(b + 0.72, -0.42, W0 - 0.3, c - 0.72, 0.01, W0 + 0.56, ORANGE, P, 'lfb'); k.box(b - 0.4, -0.8, WT + 0.02, c + 0.4, 0.1, WT + 0.14, '#3c3e40', S.metal);
  };
  /** Ground floor, set back under the white wall: d deep, o what stands in it [kind, from, to] */
  const foot = (L, d, o) => {
    k.sheet(0, low, L, W0, d, '#3d4043', S.metal); k.quad([0, d, W0], [L, d, W0], [L, 0, W0], [0, 0, W0], '#84837d', P); const g = k.here(L / 2, -0.4) + 0.15;
    for (const [kind, a, b, c] of o) { if (kind === 'picture') k.board(a, g + 0.55, b, W0 - 0.55, d, { g: '#cfd6d8', d: 0.03, name: `wb${a}`, paint: true, draw: (p) => { p.pill(0.1, 0.55, 0.8, 0.3, c, 0.3); p.disc(0.35, 0.4, 0.14, '#e2b48c'); p.disc(0.66, 0.44, 0.12, '#b8543f'); } });
      else if (kind === 'glass') k.glaze(a, g + (c ?? 0.1), b, W0 - 0.5, d - 0.03, Math.max(1, Math.round((b - a) / 1.3)), 1, '#4a4c4e', S.shop); else if (kind === 'sign') k.box(a, d - 0.1, W0 - 0.95, b, d, W0 - 0.4, c, S.plain, 'l'); else if (kind === 'door') { k.box(a - 0.08, d - 0.08, g - 0.1, b + 0.08, d, g + 2.7, '#cdb891', S.metal, 'l'); k.glaze(a, g, b, g + 2.6, d - 0.1, 2, 1, '#cdb891', S.shop); } else if (kind === 'dark') k.sheet(a, g, b, W0 - 0.9, d - 0.02, '#17181a', S.gloss); }
    k.box(0, -0.9, low, L, d, g - 0.1, '#9a968c', S.concrete, 'd');
  };
  const prop = (x, s, d) => { const g = k.here(x, d) + 0.05; k.beam([x, d - 0.15, g], [x + s, 0.3, W0], 0.34, 0.4, '#cfccc3', P); };
  around(k, WB, (i, L) => {
    if (i === 1) { front(L, [7.3, 9.35, 17.45, 19.5], [[1.6, 1.3, 2], [3.25, 1.3, 2], [21.9, 1.3, 2], [23.55, 1.3, 2]]); foot(L, 1.7, [['picture', 1, 3.6, '#8f6b55'], ['sign', 4.6, 6.2, '#8a9a2f'], ['dark', 4.8, 6, 0], ['picture', 6.8, 8.3, '#3f7f92'], ['dark', 11, 13.6, 0], ['glass', 17.4, 19.4, 0.9], ['sign', 19.8, 20.6, '#b4532f'], ['door', 22.6, 24.4, 0]]); prop(20.6, 0.9, 1.5); prop(24.9, 1.1, 1.5); }
    else if (i === 2) { front(L, [5.3, 7.1, 14.9, 16.7], [[2, 1.9, 3], [18.3, 1.5, 2]]); foot(L, 1.3, [['glass', 1.5, 6.4, 0.3], ['dark', 8.2, 10, 0], ['glass', 11.6, 15.6, 0.3], ['glass', 17, 20.4, 0.5]]); prop(0.6, 1, 1.1); prop(3, 1, 1.1); }
    else { const n = i ? 4 : 3, w = (L - 2.4) / n, X = Array.from({ length: n }, (_, j) => 1.2 + w * (j + 0.5)), cut = []; each(7, (f) => X.forEach((x) => cut.push([x - 1.5, Z(f) + 0.95, x - 0.2, Z(f) + 2.45], [x + 0.2, Z(f) + 0.95, x + 1.5, Z(f) + 2.45]))); k.holed(0, W0, L, WT, cut, 0, 0.14, WHITE, P, JAMB); for (const c of cut) win(c[0], c[1], 1.3, 2); k.sheet(0, low, L, W0, 0, '#a9a79f', P); for (const x of X) k.sheet(x - 1.1, W0 - 1.5, x + 1.1, W0 - 0.5, -0.01, DARK, S.glassDark); }
  });
  roof(k, WB, WT, 0.6, '#615f5b', '#c9c7c1'); k.box(9.5, 8.1, WT - 0.6, 17.7, 14.7, WT + 2.3, '#c4c2bb', P, 'd'); k.flat([[9.3, 7.9], [17.9, 7.9], [17.9, 14.9], [9.3, 14.9]], WT + 2.31, '#6b6965', S.roof);
  return { k };
}

// ---- the row of small shops
const RZ = 35.5;
export const zoorowTop = (x) => 39.45 - RZ + (x < 6 ? 0.15 : 0);
export function zoorow(ground) {
  const k = opener(MARKET, RZ)(ground), D = 8.4, T = 39.3, low = 35, g = (x) => k.here(x, -0.5) + 0.08; k.at();
  const wall = (a, b, col, m = P) => k.sheet(a, low, b, T, 0, col, m);
  // the dark end under an awning, the shop with pictures, the white one
  wall(0, 1.3, '#3a3733'); k.sheet(0.2, g(0.6), 1.2, T - 0.5, -0.02, '#1f2021', S.gloss); wall(1.3, 3.9, '#6d4034'); k.shop(1.5, g(2), 3.7, T - 0.75, -0.05, { n: 2, door: 1, col: '#3a2a25', stall: 0.5, sc: '#7c4a3a' }); k.board(1.35, T - 0.68, 3.85, T - 0.1, -0.1, { g: '#7e3127', t: [['საცხობი', 0.14, 0.14, 0.72, 0.72, '#f0e3c8']] });
  wall(3.9, 6, '#dcdbd6'); k.shop(4.05, g(5), 5.9, T - 0.6, -0.05, { n: 3, door: 1, col: '#eceae6', stall: 0.7, sc: '#dcdbd6' }); k.quad([0, -2, T - 0.75], [6, -2, T - 0.75], [6, 0, T - 0.1], [0, 0, T - 0.1], '#35322f', S.metal); k.quad([6, -2, T - 0.77], [0, -2, T - 0.77], [0, 0, T - 0.12], [6, 0, T - 0.12], '#2a2826', S.metal); for (const x of [0.1, 3, 5.9]) k.tube([[x, -1.95, low], [x, -1.95, T - 0.76]], 0.035, 5, '#4a4640', S.metal);
  // the stall with clothes under the yellow board
  k.sheet(6, low, 10.2, T, 2.4, '#3c3a35', S.plain); k.side(0, low, 2.4, T, 6, '#45423c', S.plain); k.side(2.4, low, 0, T, 10.2, '#45423c', S.plain); k.quad([6, 0, T - 0.02], [6, 2.4, T - 0.02], [10.2, 2.4, T - 0.02], [10.2, 0, T - 0.02], '#4b463e', S.plain); k.box(6, 0, low, 10.2, 2.4, g(8), '#8b8579', S.concrete, 'd'); for (const [a, b] of [[6.02, 8.05], [8.12, 10.18]]) k.board(a, T - 0.55, b, T + 0.35, -0.25, { g: '#e6d11f', d: 0.06, name: `yellow${a}`, t: [[a < 7 ? 'ტანსაცმელი' : 'ფეხსაცმელი', 0.08, 0.14, 0.84, 0.4, '#6b5c17']], draw: (p) => p.print(0.14, 0.66, 0.72, 0.2, 1, '#8c7a20') });
  k.tube([[6.1, -0.1, T - 1], [10.1, -0.1, T - 1]], 0.02, 5, '#8b8d8d', S.metal); ['#b8403a', '#d9d6cf', '#3f5f86', '#c77a9a', '#dfd3b4', '#6b7f55', '#c44a3e', '#8fa9bd', '#e4e1da'].forEach((c, i) => { const x = 6.25 + i * 0.42, h = 0.75 + 0.14 * (i % 3); k.poly([[x, T - 1.05 - h], [x + 0.34, T - 1.05 - h], [x + 0.35, T - 1.2], [x + 0.19, T - 1.03], [x, T - 1.2]], -0.1 - 0.02 * (i % 2), c, S.plain); }); k.box(6.5, 0.5, g(8), 9.8, 1.3, g(8) + 0.8, '#77604a', S.wood, 'd');
  k.beam([10.2, -0.9, g(10) + 0.05], [10.05, -0.35, g(10) + 1.3], 0.8, 0.04, '#d8b92a', S.metal);
  // the plain wall with the pipe of a stove, the white shop with the brown board, the green poster
  wall(10.2, 16.4, '#c5b8a2'); k.sheet(10.2, low, 16.4, g(13) + 0.35, -0.01, '#a2937c', P); k.poly([[11.1, 37.2], [12.4, 37], [12.9, 37.9], [11.7, 38.3]], -0.012, '#b7a88f', P); k.poly([[14, 37.6], [15.6, 37.3], [15.9, 38.5], [14.5, 38.7]], -0.012, '#d0c5b1', P); k.tube([[13.1, 0.5, T - 0.2], [13.1, 0.5, T + 2.5]], 0.17, 8, '#a49d90', S.concrete); k.box(12.85, 0.25, T + 2.5, 13.35, 0.75, T + 2.65, '#8f887b', S.concrete);
  wall(16.4, 21, '#d9d7d1'); for (const [z, c] of [[g(16) + 0.9, '#39434d'], [g(16) + 1.75, '#8a7f78']]) k.board(15.75, z, 16.35, z + 0.75, 0, { g: '#dcd9d2', d: 0.03, paint: true, name: `face${c}`, draw: (p) => p.pill(0.24, 0.5, 0.52, 0.44, c, 0.4).disc(0.5, 0.34, 0.2, '#c49a7c') });
  k.shop(16.7, g(18), 19.5, T - 0.65, -0.05, { n: 2, door: 1, col: '#e6e4df', stall: 0.85, sc: '#e1dfd9' }); k.board(16.3, T - 0.6, 19.6, T - 0.05, -0.08, { g: '#4a2f27', t: [['სილამაზის სალონი', 0.08, 0.16, 0.84, 0.66, '#b5533f']] });
  k.board(19.7, g(20) + 0.1, 20.95, T - 0.5, -0.02, { g: '#2f7a48', d: 0.03, paint: true, name: 'greenposter', draw: (p) => p.pill(0.12, 0.6, 0.76, 0.24, '#d8cfa8', 0.4).disc(0.34, 0.56, 0.13, '#b99a6a').disc(0.64, 0.6, 0.11, '#e4ddcc').print(0.16, 0.1, 0.68, 0.16, 2, '#e8c84a') });
  // the zoo shop: a green board on the roof, letters under it, sacks before a white wall, a dark door
  wall(21, 24.5, '#d3d0c9'); k.sheet(23.1, g(23), 24.1, T - 0.75, -0.02, '#191a1b', S.gloss); k.box(21, -0.12, T - 0.72, 24.5, 0, T - 0.2, '#332f2d', S.metal, 'l'); letters(k, 'ზოომაღაზია / ZOO SHOP', 21.1, T - 0.66, 24.4, T - 0.26, -0.12, '#efeee9', { thick: 0.05, px: 64, weight: 800 }); k.board(21.2, T - 0.05, 24.6, T + 0.5, -0.3, { g: '#3d8a5d', t: [['ზოომაღაზია', 0.1, 0.12, 0.8, 0.76, '#e9f0ea']] }); k.spots(21.2, 24.4, T - 0.72, 5, -0.12, 0.2);
  k.sheet(21.3, T - 1.5, 22.9, T - 0.8, -0.015, '#2f3436', S.glassDark); [['#8f9aa0', 0], ['#c9c4b6', 0.5], ['#7f5a42', 1], ['#b9bcb8', 1.5]].forEach(([c, u]) => k.box(21.25 + u, -0.55, g(22), 21.68 + u, -0.15, g(22) + 0.62 + 0.2 * (u % 1), c, S.plain, 'd')); k.box(24.15, -0.18, g(24) + 0.1, 24.85, -0.06, T - 0.9, '#d9b02c', S.plain);
  // bricks, a window behind bars, a pallet
  wall(24.5, 29.6, '#a8917d', S.brick); k.sheet(24.5, T - 0.35, 29.6, T, -0.01, '#8f867a', S.concrete); k.box(25.7, -0.02, T - 2, 28.2, 0.06, T - 0.65, '#d8d5cd', S.metal, 'l'); k.sheet(25.78, T - 1.93, 28.12, T - 0.72, -0.03, '#25282a', S.glassDark); for (let x = 25.9; x < 28.1; x += 0.19) k.box(x, -0.07, T - 1.95, x + 0.022, -0.05, T - 0.7, '#1f2122', S.metal, 'l'); each(4, (i) => k.box(25.4, -0.16 - 0.01 * i, g(26) + 0.15 + 0.2 * i, 27.5, -0.06, g(26) + 0.29 + 0.2 * i, '#8a6a4b', S.wood)); k.sheet(28.4, g(29), 29.2, g(29) + 1.9, -0.02, '#d2cfc8', S.metal);
  // ends, back, the roofs in pieces, the red-brown pipe along the front
  const o = [...k.o]; k.wall([29.6, 0], [29.6, D]); k.sheet(0, low, D, T, 0, '#a08a77', S.brick); k.o = [...o]; k.wall([29.6, D], [0, D]); k.sheet(0, low, 29.6, T, 0, '#a59d8f', S.concrete); k.o = [...o]; k.wall([0, D], [0, 0]); k.sheet(0, low, D, T, 0, '#a59d8f', P); k.o = o;
  for (const [a, b, c, d] of [[0, 6, '#5e5a54', 0.15], [6, 10.2, '#77726a', 0], [10.2, 16.4, '#6a675f', 0.05], [16.4, 21, '#8d918e', 0.1], [21, 24.5, '#67645d', 0], [24.5, 29.6, '#7e9695', 0.08]]) k.box(a - 0.03, -0.22, T + d - 0.1, b + 0.03, D + 0.1, T + d, c, S.roof, 'd'); k.tube([[3, -0.35, T + 0.3], [13, -0.35, T + 0.32], [21, -0.35, T + 0.62], [30.5, -0.35, T + 0.75]], 0.07, 6, '#6d4a39', S.metal);
  return { k };
}

// ---- the pub between two round bays
const PO = [-420.7, -1377], PZ = 35;
export const karaokeTop = (x) => (x < 2.7 ? 42 : x < 8.2 || x > 17.7 ? 42.1 : 44.75 - (Math.abs(x - 12.95) / 4.75) * 1.2) - PZ;
export function karaoke(ground) {
  const k = opener(MARKET, PZ)(ground), L = 22.8, D = 13.2, g = k.ground(11, -0.6), low = g - 1, Z1 = g + 3.4, ZP = g + 6.3, EAVE = g + 7.8, APEX = g + 9, TILE = '#dfdfdb', GREY = '#a7a9a8', TEAL = '#3f8d86', RED = '#8e3a35'; k.at();
  // the narrow grey part with the dark upright board
  k.sheet(0, Z1, 2.7, ZP - 0.25, 0.35, GREY, S.tile); k.sheet(0, low, 2.7, Z1, 0.35, '#979998', S.metal); k.box(0, 0.25, Z1 - 0.08, 2.7, 0.35, Z1 + 0.06, '#c9cac7', S.metal, 'l'); k.board(0.55, Z1 + 0.3, 2.05, ZP - 0.5, 0.35, { g: '#2b2d30', name: 'solarium', draw: (p) => p.pill(0.3, 0.34, 0.4, 0.5, '#7fa3b8', 0.3), t: [['სოლარიუმი', 0.1, 0.06, 0.8, 0.12, '#d9dcdc'], ['SOLARIUM', 0.16, 0.88, 0.68, 0.08, '#d9dcdc']] }); k.sheet(0.8, g + 2.55, 2.4, Z1 - 0.15, 0.33, '#23282a', S.glassDark); k.glaze(0.7, g + 0.1, 1.65, g + 2.45, 0.32, 1, 1, '#dfe1df', S.shop); k.sheet(1.7, g + 0.1, 2.45, g + 2.45, 0.33, '#1d1e20', S.gloss);
  /** A round bay of two storeys: glass below with curtains behind it, above white plates or windows, a parapet with a lip */
  const bay = (a, b, s, left) => {
    const n = 8, B = bow(a, b, s, n), O = bow(a - 0.05, b + 0.05, s + 0.12, n), F = B.map(([x, y]) => [x, y + 0.14]), len = (i) => Math.hypot(B[i + 1][0] - B[i][0], B[i + 1][1] - B[i][1]);
    strip(k, B, low, g + 0.45, '#8b8f8d', S.plaster); strip(k, O, Z1 - 0.12, Z1 + 0.1, '#c9cac7', S.metal); k.deep(1).flat([...O, [b, 0.3], [a, 0.3]], Z1 + 0.1, '#c9cac7', S.metal).deep(); strip(k, B, ZP - 0.95, ZP, TILE, S.metal); strip(k, O, ZP - 0.12, ZP + 0.02, '#e3e3df', S.metal); k.flat([...B, [b, 3.4], [a, 3.4]], ZP - 0.5, '#8d8a83', S.roof); strip(k, B.map(([x, y]) => [x, y + 0.15]).reverse(), ZP - 0.5, ZP, '#c9c9c4', S.metal);
    if (left) strip(k, B, Z1 + 0.1, ZP - 0.95, TILE, S.panel); else strip(k, B, Z1 + 0.1, Z1 + 0.5, TILE, S.metal);
    const o = [...k.o]; each(n, (i) => { k.o = [...o]; k.wall(F[i], F[i + 1]); const w = len(i), door = left && (i === 4 || i === 5); // one pane after the other round the bay
      const teal = left ? i < 3 || i === 7 : i % 3 !== 1; k.sheet(0, g + 0.45, w, Z1 - 0.12, 0.05, teal ? TEAL : '#24292b', S.gloss); if (teal) for (let x = 0.08; x < w - 0.05; x += 0.16) k.sheet(x, g + 0.5, x + 0.06, Z1 - 0.15, 0.045, '#2f7670', S.gloss); k.box(-0.04, -0.07, g + 0.4, 0.04, 0.02, Z1 - 0.1, '#d3d5d3', S.metal, 'l'); k.box(0, -0.05, Z1 - 0.95, w, 0.01, Z1 - 0.88, '#d3d5d3', S.metal, 'l');
      if (door) { k.sheet(0.05, g + 0.45, w - 0.05, g + 2.5, -0.09, '#191b1c', S.glassDark); k.box(0.03, -0.14, g + 0.42, 0.11, -0.08, g + 2.55, '#dfe0dd', S.metal, 'l'); k.box(w - 0.11, -0.14, g + 0.42, w - 0.03, -0.08, g + 2.55, '#dfe0dd', S.metal, 'l'); }
      if (!left) { k.sheet(0, Z1 + 0.5, w, ZP - 0.95, 0.05, i % 3 === 1 ? '#c9cac6' : '#2b2f31', i % 3 === 1 ? S.plain : S.gloss); k.box(-0.05, -0.08, Z1 + 0.5, 0.05, 0.02, ZP - 0.95, '#dcddd9', S.metal, 'l'); k.box(0, -0.05, Z1 + 1.55, w, 0.01, Z1 + 1.61, '#dcddd9', S.metal, 'l'); } else if (i === 1 || i === 6) each(5, (j) => k.sheet(w * 0.15, Z1 + 0.65 + j * 0.16, w * 0.85, Z1 + 0.72 + j * 0.16, -0.16, '#5c6062', S.plain)); });
    k.o = [...o]; for (const [x, y] of B.filter((_, i) => i % 2)) { k.tube([[x, y + 0.08, ZP], [x, y + 0.08, ZP + 0.28]], 0.03, 5, '#8d8f8e', S.metal); k.box(x - 0.1, y - 0.02, ZP + 0.26, x + 0.1, y + 0.18, ZP + 0.44, '#e3e0d4', S.plain); }
  };
  bay(2.7, 8.2, 1.35, true); bay(17.7, L, 1.25, false);
  letters(k, 'ბარი', 4.9, ZP - 0.72, 6, ZP - 0.32, -1.5, '#a9713a', { thick: 0.05 }); k.board(4.55, Z1 - 0.62, 6.9, Z1 - 0.1, -1.5, { g: '#17191a', d: 0.1, name: 'cocktail', t: [['COCKTAIL BAR', 0.14, 0.24, 0.72, 0.5, '#d8d8d4']] }); letters(k, 'კარაოკე', 19.5, ZP - 0.66, 21, ZP - 0.34, -1.3, '#3a3b3d', { thick: 0.05 });
  // black cloth over the terrace on the left bay, a wooden lean-to over the right one
  k.quad([3, -0.9, ZP + 0.9], [8.2, -0.6, ZP + 0.75], [8.2, 3.4, ZP + 1.75], [3.4, 3.4, ZP + 1.45], '#1c1d1f', S.metal); k.quad([8.2, -0.6, ZP + 0.72], [3, -0.9, ZP + 0.87], [3.4, 3.4, ZP + 1.42], [8.2, 3.4, ZP + 1.72], '#141516', S.metal); for (const x of [3.3, 5.6]) k.tube([[x, -0.75, ZP - 0.4], [x, -0.75, ZP + 0.88]], 0.035, 5, '#2b2c2e', S.metal); k.box(17.7, 0.3, ZP + 1.15, L - 0.3, 3.6, ZP + 1.28, '#4a3b30', S.wood); for (const x of [19.6, 22.2]) k.tube([[x, 0.45, ZP - 0.5], [x, 0.45, ZP + 1.16]], 0.05, 5, '#4a3b30', S.wood);
  // the middle: a white gable with five panes, the beam with the name, a deep balcony, the band of the salon
  const a = 8.2, b = 17.7, m = (a + b) / 2, A = a + 0.75, B = b - 0.75, edge = (x) => APEX - (Math.abs(x - m) / (m - a)) * (APEX - EAVE), y = -0.45, G0 = g + 6.5;
  k.poly([[a, low], [b, low], [b, EAVE], [m, APEX], [a, EAVE]], y, TILE, S.panel, [[[A, g - 0.05], [A, g + 3], [B, g + 3], [B, g - 0.05]], [[A, g + 3.75], [A, g + 5.35], [B, g + 5.35], [B, g + 3.75]], [[A, G0], [A, edge(A) - 0.35], [m, APEX - 0.35], [B, edge(B) - 0.35], [B, G0]]]);
  for (const [x, s] of [[a, 1], [b, -1]]) k.side(s > 0 ? 3.4 : y, low, s > 0 ? y : 3.4, EAVE, x, TILE, S.panel);
  k.box(A, y, g + 3.75, B, 1.2, g + 5.35, '#c9cac7', S.metal, 'flr'); k.sheet(A, g + 3.75, B, g + 5.35, 1.2, '#c9cac6', S.metal); k.flat([[A, y], [B, y], [B, 1.2], [A, 1.2]], g + 3.76, '#8f8d87', S.concrete); k.quad([A, y, g + 5.35], [A, 1.2, g + 5.35], [B, 1.2, g + 5.35], [B, y, g + 5.35], '#b5b6b3', S.metal); for (const x of [A, B]) k.quad([x, x === A ? y : 1.2, g + 3.75], [x, x === A ? 1.2 : y, g + 3.75], [x, x === A ? 1.2 : y, g + 5.35], [x, x === A ? y : 1.2, g + 5.35], '#b9bab7', S.metal);
  each(5, (i) => k.sheet(A + 2.6 + i * 1.05, g + 4.15, A + 3.5 + i * 1.05, g + 5.15, 1.18, i % 2 ? '#dfe1de' : '#b4bcbd', S.metal)); k.sheet(A + 0.9, g + 4.75, A + 1.7, g + 5.1, 1.18, DARK, S.gloss); k.box(A + 0.5, 0.75, g + 4.2, A + 2.1, 1.2, g + 4.62, '#dadbd7', S.metal);
  k.poly([[A, G0], [B, G0], [B, edge(B) - 0.35], [m, APEX - 0.35], [A, edge(A) - 0.35]], y + 0.2, '#a9bcc0', S.gloss); each(5, (i) => { const x0 = A + ((B - A) * i) / 5, x1 = A + ((B - A) * (i + 1)) / 5; for (let x = x0 + 0.12; x < x1 - 0.1; x += 0.27) k.quad([x, y + 0.18, G0 + 0.05], [x + 0.12, y + 0.18, G0 + 0.05], [x + 0.12, y + 0.18, edge(x + 0.12) - 0.42], [x, y + 0.18, edge(x) - 0.42], '#d3dcdb', S.plain); if (i) k.box(x0 - 0.05, y + 0.02, G0, x0 + 0.05, y + 0.2, edge(x0) - 0.33, '#e6e7e4', S.metal, 'l'); }); k.box(A, y + 0.02, G0 - 0.02, B, y + 0.2, G0 + 0.08, '#e6e7e4', S.metal, 'l'); k.box(A, y + 0.05, G0 + 0.92, B, y + 0.2, G0 + 0.98, '#e6e7e4', S.metal, 'l');
  letters(k, 'PUB KARAOKE', A + 1.7, g + 5.62, B - 0.9, g + 6.2, y, '#33353a', { thick: 0.1, weight: 800 });
  k.board(A - 0.6, g + 3.02, B + 0.55, g + 3.72, y, { g: '#dcdcd4', d: 0.08, name: 'beauty', t: [['სილამაზის სალონი', 0.13, 0.2, 0.44, 0.6, '#b9ac55'], ['BEAUTY', 0.64, 0.22, 0.24, 0.56, '#b3b4ae']], draw: (p) => p.disc(0.6, 0.5, 0.3, '#c8a13a') });
  // below: a stall with pictures behind glass and a red umbrella, the black front with the green counter
  const c = A + 4.1; k.side(y, low, 1.4, g + 3, A, '#4b3a33', S.plain); k.side(1.4, low, y, g + 3, B, '#4b3a33', S.plain); k.quad([A, y, g + 3], [A, 1.4, g + 3], [B, 1.4, g + 3], [B, y, g + 3], '#3a302b', S.plain); k.sheet(A, low, B, g + 3, 1.4, '#3a302b', S.plain); k.flat([[A, y], [B, y], [B, 1.4], [A, 1.4]], g + 0.05, '#8d867a', S.pave); k.glaze(A, g + 1.15, A + 2.9, g + 2.4, y + 0.3, 3, 1, '#5a4a40', S.shop); k.board(A, g + 0.1, c - 0.9, g + 1.1, y + 0.3, { g: '#b98a52', name: 'snacks', d: 0.05, draw: (p) => { ['#c96f3a', '#e0b36a', '#9c4a2c', '#d99a4a', '#e6d0a0', '#b5533a'].forEach((col, i) => p.disc(0.1 + i * 0.16, 0.5 + 0.12 * (i % 2), 0.3, col)); } }); k.board(A, g + 2.45, c, g + 2.95, y + 0.25, { g: '#6b2f27', t: [['ლობიანი  ·  ხაჭაპური', 0.08, 0.2, 0.84, 0.6, '#e8cfa0']] }); k.sheet(A + 2.95, g + 0.1, c - 0.05, g + 2.4, y + 0.35, '#1e1b1a', S.gloss);
  k.board(A - 0.75, g + 2.7, A + 0.55, g + 3.2, y - 0.15, { g: '#c33a36', t: [['ცხელი საჭმელი', 0.1, 0.2, 0.8, 0.6, '#f2ece6']] }); k.tube([[c - 0.25, y - 1.1, g], [c - 0.25, y - 1.1, g + 2.9]], 0.03, 5, '#b9bab6', S.metal); k.pole(c - 0.25, y - 1.1, g + 0.7, g + 2.75, 0.3, 0.1, 9, '#9c2f33', S.plain);
  k.sheet(c, g, B, g + 2.35, y + 0.25, '#17181a', S.metal); k.board(c, g + 2.3, B, g + 3, y + 0.1, { g: '#141516', d: 0.1, t: [['შაურმა  ·  SHAWARMA', 0.14, 0.22, 0.78, 0.56, '#f0f0ee']], draw: (p) => p.disc(0.07, 0.45, 0.2, '#f0f0ee') }); k.glaze(c + 0.2, g + 1.05, c + 2.5, g + 2.2, y + 0.2, 2, 1, '#2a2c2e', S.shop); k.box(c + 0.1, y - 0.15, g + 0.15, c + 2.6, y + 0.25, g + 1.02, '#3fa04e', S.plain, 'd'); round(k, B - 0.75, g + 1.8, 0.24, y + 0.24, 0.02, { g: '#e6e6e2', rim: '#e6e6e2' }); k.sheet(B - 0.55, g + 0.05, B - 0.05, g + 1.3, y + 0.23, '#2b2d2f', S.gloss);
  // steps and plants before the left bay, a brown cloth between it and the stall
  each(3, (i) => k.box(5, -1.85 - 0.33 * i, low, 7.3, -1.2, g + 0.42 - 0.14 * i, '#5f7f73', S.concrete, 'd')); for (const [x, yy, r, h] of [[3.1, -1.5, 0.42, 1.7], [3.9, -1.85, 0.5, 1], [4.55, -2, 0.36, 0.8], [8.1, -1.9, 0.45, 1.9], [8.75, -1.6, 0.38, 1.3]]) { k.pole(x, yy, g - 0.1, g + 0.35, 0.22, 0.26, 7, '#7a4a38', S.plain); k.pole(x, yy, g + 0.3, g + 0.3 + h * 0.55, r * 0.7, r, 7, '#4f6a3c', S.hedge); k.pole(x, yy, g + 0.3 + h * 0.55, g + 0.3 + h, r, 0.05, 7, '#5b7744', S.hedge); } k.quad([7.5, -2.6, g - 0.05], [8.5, -1.5, g - 0.05], [8.5, -1.5, g + 1.05], [7.5, -2.6, g + 1.25], '#9a4c2b', S.plain); k.quad([8.5, -1.52, g - 0.05], [7.5, -2.62, g - 0.05], [7.5, -2.62, g + 1.25], [8.5, -1.52, g + 1.05], '#8a4427', S.plain);
  // the gabled roof behind its rim, sides and back
  for (const [p, q, zp, zq] of [[a - 0.25, m, EAVE - 0.06, APEX], [m, b + 0.25, APEX, EAVE - 0.06]]) { k.quad([p, y - 0.25, zp + 0.08], [q, y - 0.25, zq + 0.08], [q, D + 0.2, zq + 0.08], [p, D + 0.2, zp + 0.08], '#97362f', S.rib); k.quad([p, y - 0.26, zp - 0.08], [q, y - 0.26, zq - 0.08], [q, y - 0.26, zq + 0.08], [p, y - 0.26, zp + 0.08], RED, S.metal); k.deep(1).quad([q, y - 0.25, zq - 0.08], [p, y - 0.25, zp - 0.08], [p, D + 0.2, zp - 0.08], [q, D + 0.2, zq - 0.08], '#cfcfca', S.metal).deep(); }
  const wallc = '#c4bfb2', o = [...k.o]; for (const [A0, B0, h] of [[[0, D], [0, 0.35], ZP - 0.25], [[a, D], [a, 3.4], EAVE], [[b, 3.4], [b, D], EAVE], [[L, 0], [L, D], ZP]]) { k.o = [...o]; const w = k.wall(A0, B0); k.sheet(0, low, w, h, 0, wallc, P); for (let x = 2; x < w - 1.5; x += 3.2) k.window(x, Z1 + 0.9, x + 1.2, Z1 + 2, -0.02, { n: 2, col: '#d8d7d2' }); } k.o = [...o]; k.wall([L, D], [0, D]); k.sheet(0, low, L, ZP - 0.25, 0, wallc, P); k.poly([[L - b, ZP - 0.25], [L - a, ZP - 0.25], [L - a, EAVE], [L - m, APEX], [L - b, EAVE]], 0, wallc, P); k.o = o;
  k.flat([[0, 0.35], [2.7, 0.35], [2.7, 3.4], [a, 3.4], [a, D], [0, D]], ZP - 0.25, '#7b776f', S.roof); k.flat([[b, 3.4], [L, 3.4], [L, D], [b, D]], ZP - 0.25, '#7b776f', S.roof);
  return { k };
}

// ---- the shop building of brown brick
const BO = [-479.8, -1423.3], BR = [[-479.8, -1422.5], [-457.2, -1423.3], [-456.8, -1413.8], [-479.4, -1413]].map(([x, y]) => [x - BO[0], y - BO[1]]), BZ = 33;
export const browncubeTop = () => 41.35 - BZ;
export function browncube(ground) {
  const k = opener(MARKET, BZ)(ground), T = 41.35, low = 32, BRICK = '#a68775', CON = '#9b968c', IRON = '#2a2523';
  const glass = (a, b, z0, z1, n, y = 0.16) => { k.sheet(a, z0, b, z1, y, '#23282b', S.gloss); k.box(a, y - 0.06, z0, b, y, z0 + 0.06, IRON, S.metal, 'l'); k.box(a, y - 0.06, z1 - 0.06, b, y, z1, IRON, S.metal, 'l'); each(n + 1, (i) => { const x = a + ((b - a) * i) / n; k.box(x - 0.04, y - 0.06, z0, x + 0.04, y, z1, IRON, S.metal, 'l'); }); };
  around(k, BR, (i, L) => {
    const g = k.here(L / 2, -0.5) + 0.1; if (i !== 2) { const n = i === 0 ? 5 : 2, w = L / n, cut = []; each(n, (j) => cut.push([j * w + w / 2 - 0.9, 38.7, j * w + w / 2 + 0.9, 40.3], ...(i ? [] : [[j * w + w / 2 - 0.9, 35.2, j * w + w / 2 + 0.9, 36.6]]))); k.holed(0, low, L, T, i === 0 ? cut : [], 0, 0.16, BRICK, S.brick); if (i === 0) for (const c of cut) glass(c[0], c[2], c[1], c[3], 2); return; }
    // the street side: a concrete box under every pair of upper windows, hung with pictures, dark shops below
    const U = [[0.4, 4.6, [1.1, 2.9, 2], [3.2, 4, 1]], [5.1, 7.9, [5.3, 7, 2], null], [8.6, 13.1, [9, 10.8, 2], [11.2, 12.1, 1]], [13.7, 17.9, [14.1, 15.9, 2], [16.3, 17.1, 1]], [18.5, 22.1, [18.9, 20.7, 2], null]], F1 = g + 4.05, B0 = g + 2.65, D = [[0.8, 2.5, 2], [2.8, 3.55, 1], [5, 6.75, 2], [7.8, 8.8, 1], [9.6, 11.6, 2], [12.5, 15.2, 3], [16, 17.2, 1], [18.6, 21.2, 3]];
    const cut = [...U.flatMap(([, , p, q]) => [p, q].filter(Boolean).map(([a, b]) => [a, F1 + 0.05, b, F1 + 2])), ...D.map(([a, b]) => [a, g, b, g + 2.5])]; k.holed(0, low, L, T, cut, 0, 0.16, BRICK, S.brick, '#5d463b'); for (const [, , p, q] of U) for (const w of [p, q]) if (w) glass(w[0], w[1], F1 + 0.05, F1 + 2, w[2]); for (const [a, b, n] of D) glass(a, b, g, g + 2.5, n);
    U.forEach(([a, b], j) => { k.box(a, -0.95, B0, b, 0, B0 + 0.3, CON, S.concrete); k.box(a, -0.95, B0 + 0.3, b, -0.8, F1 - 0.05, CON, S.concrete); for (const x of [a, b - 0.15]) k.box(x, -0.8, B0 + 0.3, x + 0.15, 0, F1 - 0.05, CON, S.concrete); k.box(a + 0.02, -0.55, T - 1.35, a + 0.42, 0, T - 0.35, CON, S.concrete); k.box(b - 0.42, -0.55, T - 1.35, b - 0.02, 0, T - 0.35, CON, S.concrete);
      const q = [{ g: '#dddad2', name: 'animals', draw: (p) => { p.pill(0.16, 0.18, 0.16, 0.66, '#6d6660', 0.4).disc(0.46, 0.55, 0.24, '#9c6a48').disc(0.52, 0.34, 0.12, '#86573b').pill(0.66, 0.42, 0.07, 0.3, '#2f2d2c', 0.5).pill(0.76, 0.5, 0.2, 0.16, '#b5382f', 0.5); } }, { g: '#e0ddd6', name: 'birds', draw: (p) => { p.pill(0.16, 0.16, 0.12, 0.7, '#b3423a', 0.4).disc(0.42, 0.66, 0.12, '#7d8f6a').pill(0.72, 0.16, 0.12, 0.66, '#7f8d8b', 0.4).print(0.36, 0.2, 0.28, 0.24, 2, '#8d8a84'); } }, { g: '#d8a92c', t: [['ვეტერინარი', 0.26, 0.24, 0.66, 0.5, '#3b3526']], draw: (p) => p.disc(0.12, 0.5, 0.3, '#3b3526') }, null, { g: '#dcdad4', t: [['ოპტიკა', 0.24, 0.2, 0.52, 0.6, '#3f5c86']] }][j];
      if (q) k.board(a + (j === 2 ? 1.4 : 0.35), B0 + 0.28, b - 0.05, F1 - 0.04, -0.95, { ...q, d: 0.04, paint: true }); });
    round(k, 4.25, g + 1.75, 0.46, 0, 0.05, { g: '#d9cfc8', rim: '#c9beb6' }); k.box(-0.1, -0.35, T - 0.12, L + 0.1, 0.05, T, '#4d3c34', S.metal); k.box(0, -1.2, low, L, 0, g, '#9a958a', S.concrete, 'd'); for (const [x, c] of [[1.2, '#e3e0d8'], [5.5, '#c9d4cf'], [13, '#d9c9a8'], [14, '#a9c0cf']]) k.board(x, g + 1.1, x + 0.5, g + 1.75, 0.09, { g: c, d: 0.01, paint: true, name: `bill${x}`, draw: (p) => p.print(0.14, 0.14, 0.72, 0.7, 5, '#6b6862') });
  });
  k.flat(BR, T, '#8f8e84', S.roof);
  return { k };
}

// ---- what stands at the foot of the tall blocks on the north side
/** The two lowest storeys of block 7: dark glass between piers of grey stone over a flight of steps, a blue band, two green ones, pictures on the panes */
export function glassfoot(ground) {
  const k = opener(MARKET, 33)(ground), L = 24.7, D = 14.5, g = 34.45, M = g + 3.55, T = g + 7.1, low = 32, X = [0, 6.1, 12.3, 18.5, L], STONE = '#a3a19b'; k.at();
  const field = (a, b, y, lower, n) => { k.sheet(a, g, b, M - 0.15, y, lower, S.gloss); k.sheet(a, M + 0.35, b, T - 0.25, y, '#2b3236', S.gloss); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; k.box(x - 0.035, y - 0.07, g, x + 0.035, y, T - 0.25, i % 2 ? '#c9cbc9' : '#7d8183', S.metal, 'l'); } for (const z of [g, g + 2.35, M + 0.35, M + 1.95, T - 0.3]) k.box(a, y - 0.06, z, b, y, z + 0.07, z > M ? '#c9cbc9' : '#54585a', S.metal, 'l'); for (let i = 0; i < n; i++) { const w = (b - a) / n; if ((i * 5 + Math.round(a)) % 3) k.sheet(a + w * i + 0.06, M + 0.45, a + w * (i + 1) - 0.06, M + 1.9, y - 0.01, (i * 7 + Math.round(a)) % 4 ? '#a9b2b0' : '#5b6568', S.gloss); } };
  X.slice(1).forEach((b, i) => field(X[i] + 0.4, b - 0.4, 0, '#22282b', 4));
  for (const x of X) k.box(Math.max(x - 0.42, -0.42), -0.38, low, Math.min(x + 0.42, L + 0.42), 0.05, T, STONE, S.concrete, 'l'); k.box(-0.42, -0.42, T - 0.2, L + 0.42, 0.05, T + 0.25, '#b9b8b3', S.concrete, 'l');
  k.board(0.42, M - 0.2, 12, M + 0.42, -0.42, { g: '#2f86c4', d: 0.06, name: 'blueband', t: [['რესტორანი', 0.34, 0.2, 0.3, 0.6, '#e4eef4']] });
  for (const [a, b] of [[12.5, 18.2], [18.9, 24.4]]) { k.box(a, -0.55, M + 0.1, b, 0, M + 0.38, '#2f8a55', S.metal, 'l'); k.box(a, -0.53, M - 0.14, b, 0, M + 0.1, '#e1e2de', S.metal, 'l'); }
  const pic = (a, b, z0, z1, name, g0, draw) => k.board(a, z0, b, z1, -0.05, { g: g0, d: 0.02, paint: true, name, px: 40, draw });
  pic(12.9, 14.2, g + 0.1, M - 0.3, 'foot1', '#4d93ad', (p) => p.pill(0.1, 0.62, 0.8, 0.28, '#dfeaec', 0.3).disc(0.5, 0.4, 0.2, '#e8ecea')); pic(14.3, 15.5, g + 0.1, M - 0.3, 'foot2', '#5f9c5c', (p) => p.pill(0.14, 0.12, 0.72, 0.3, '#e9e6d0', 0.4).pill(0.2, 0.56, 0.6, 0.3, '#3f7a48', 0.4)); pic(15.7, 18, g + 2.4, M - 0.2, 'foot3', '#d9652f', (p) => p.pill(0.2, 0.24, 0.6, 0.5, '#f0ece4', 0.5)); pic(19.1, 20.6, g + 0.1, M - 0.3, 'foot4', '#c9cfc4', (p) => p.pill(0.2, 0.3, 0.6, 0.5, '#7fa06a', 0.5)); pic(22.8, 24.1, g + 0.1, M - 0.3, 'foot5', '#cfd6d8', (p) => p.pill(0.16, 0.2, 0.68, 0.3, '#5f8fae', 0.5));
  for (const x of [7.6, 16.6, 21.6]) { k.glaze(x - 0.9, g + 0.05, x + 0.9, g + 2.35, -0.08, 2, 1, '#4b4f51', S.shop); } for (let i = 0; i < 5; i++) k.box(1.2 + i * 1, -0.02, g + 1.6, 1.24 + i, 0.02, g + 2.2, '#e2b667', S.plain);
  // the flight of steps along the whole front
  for (let i = 0; i < 6; i++) k.box(-0.42, -1.5 - 0.34 * i, low, L + 0.42, 0, g - 0.02 - 0.155 * i, i % 2 ? '#8b8a85' : '#96958f', S.concrete, 'dl'); k.box(-0.9, -3.3, low, -0.42, 0, g + 0.25, STONE, S.concrete, 'd'); k.box(L + 0.42, -3.3, low, L + 0.9, 0, g + 0.25, STONE, S.concrete, 'd');
  // round the east corner for a few metres
  const o = [...k.o]; k.wall([L, 0], [L, D]); field(0.4, 6.6, -0.05, '#22282b', 4); field(7.4, D - 0.4, -0.05, '#22282b', 4); for (const x of [7, D]) k.box(x - 0.4, -0.38, low, x + 0.4, 0.05, T, STONE, S.concrete, 'l'); k.box(0, -0.42, T - 0.2, D, 0.05, T + 0.25, '#b9b8b3', S.concrete, 'l'); k.box(0.4, -0.5, M + 0.1, 6.6, 0, M + 0.38, '#2f8a55', S.metal, 'l'); k.o = o;
  return { k };
}
/** The shop floor of tower 68: square columns of pale stone before dark glass, a long yellow-green board over it that goes round the corner; to the west the red shack for shawarma under its awning */
export function limeboard(ground) {
  const k = opener(MARKET, 34)(ground), L = 20.2, g = 34.85, T = g + 4.1, low = 32.5; k.at(); k.sheet(0, g, L, T, -0.25, '#23282a', S.gloss);
  for (let i = 0; i <= 12; i++) k.box((L * i) / 12 - 0.03, -0.31, g, (L * i) / 12 + 0.03, -0.25, T, '#3a3d3f', S.metal, 'l'); k.box(0, -0.31, g + 2.5, L, -0.25, g + 2.57, '#3a3d3f', S.metal, 'l'); for (let i = 0; i < 6; i++) k.box(0.1 + i * 3.88, -0.75, low, 0.7 + i * 3.88, -0.24, T, '#c4b69c', S.plaster, 'l');
  k.box(-0.4, -1.5, T, L + 0.4, 0, T + 0.16, '#8fa02c', S.metal); k.board(-0.3, T + 0.16, L + 0.3, T + 1.35, -0.95, { g: '#b5c832', d: 0.2, name: 'lime', px: 36, t: [['სუპერმარკეტი', 0.3, 0.26, 0.26, 0.5, '#55642a']], draw: (p) => p.print(0.62, 0.4, 0.18, 0.24, 1, '#7f9030') }); k.box(-0.3, -0.95, T + 0.16, L + 0.3, 0, T + 1.35, '#a9bb34', S.metal, 'rd'); k.box(-0.1, -2, low, L + 0.1, 0, g - 0.02, '#99948a', S.concrete, 'd');
  // the shack, ten metres to the west
  const o = [...k.o]; k.at(-15.4, -4.3, 0, -0.069); const h = k.here(3, 0) + 0.12, RED = '#a8322b'; k.box(0, 0, h - 1, 5.4, 2.6, h + 2.7, '#7d2c27', S.metal, 'd'); k.sheet(0.25, h + 1, 3.6, h + 2.3, -0.02, '#211c1b', S.gloss); k.board(0.1, h + 0.05, 3.8, h + 0.95, 0, { g: '#b5372e', d: 0.05, paint: true, name: 'shackfront', draw: (p) => ['#d99a4a', '#e6d0a0', '#9c4a2c', '#d9b26a'].forEach((c, i) => p.disc(0.14 + 0.24 * i, 0.5, 0.3, c)) }); k.box(4, -0.03, h, 5.1, 0, h + 2.1, '#2a2422', S.metal, 'l');
  k.quad([-2.6, -1.7, h + 2.45], [5.6, -1.7, h + 2.45], [5.6, 0, h + 2.95], [-2.6, 0, h + 2.95], RED, S.metal); k.quad([5.6, -1.7, h + 2.43], [-2.6, -1.7, h + 2.43], [-2.6, 0, h + 2.93], [5.6, 0, h + 2.93], '#7d2723', S.metal); for (const x of [-2.5, 1.5, 5.5]) k.tube([[x, -1.65, h - 0.2], [x, -1.65, h + 2.45]], 0.03, 5, '#5b2a26', S.metal); k.board(1.2, h + 2.95, 4.2, h + 3.75, 0.1, { g: '#b23a30', t: [['შაურმა', 0.2, 0.14, 0.6, 0.72, '#f0dcc8']] });
  for (const x of [-2, -0.9]) { k.box(x, -1.2, h + 0.62, x + 0.7, -0.5, h + 0.68, '#5a3b2a', S.wood); k.box(x + 0.3, -0.9, h - 0.1, x + 0.38, -0.82, h + 0.62, '#3b2b22', S.metal); } k.o = o;
  return { k };
}
/** The garden of the pub: pale umbrellas over tables behind a dark printed fence */
export function pubgarden(ground) {
  const k = opener(MARKET, 35)(ground); k.at(); const z = (x, y) => k.ground(x, y) + 0.06;
  for (const [x, y] of [[2.4, 3], [6.2, 3.4], [10, 3], [4.2, 7]]) { const h = z(x, y); umbrella(k, x, y, h, h + 3, 1.5, '#ddd6c8', 4); k.pole(x, y, h + 0.68, h + 0.72, 0.5, 0.5, 10, '#6b4d36', S.wood); k.flat(Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * 0.5, y + Math.sin(i * 0.628) * 0.5]), h + 0.72, '#7a5a40', S.wood); for (const a of [0.6, 2.2, 3.7, 5.3]) { const u = x + Math.cos(a) * 0.95, v = y + Math.sin(a) * 0.95; k.box(u - 0.2, v - 0.2, h + 0.42, u + 0.2, v + 0.2, h + 0.47, '#4b3a2e', S.wood); for (const [p, q] of [[-0.17, -0.17], [0.17, 0.17]]) k.box(u + p - 0.02, v + q - 0.02, h, u + p + 0.02, v + q + 0.02, h + 0.42, '#2f2a27', S.metal); k.box(u - 0.2 + (Math.cos(a) > 0 ? 0.36 : 0), v - 0.2, h + 0.47, u - 0.16 + (Math.cos(a) > 0 ? 0.36 : 0), v + 0.2, h + 0.9, '#4b3a2e', S.wood); } }
  for (let i = 0; i < 5; i++) { const a = 0.2 + i * 2.6, h = Math.min(z(a, 0), z(a + 2.5, 0)); k.board(a, h, a + 2.5, h + 1.35, 0, { g: '#26262b', d: 0.04, paint: true, name: 'printed', draw: (p) => { for (let u = 0; u < 7; u++) for (let v = 0; v < 4; v++) p.disc(0.08 + u * 0.14, 0.14 + v * 0.24, 0.035, (u + v) % 2 ? '#8d7a4a' : '#5d5a63'); p.pill(0.36, 0.3, 0.28, 0.4, '#b0823a', 0.5); } }); k.box(a - 0.05, -0.04, h - 0.2, a, 0.03, h + 1.4, '#1c1d1f', S.metal); }
  return { k };
}
