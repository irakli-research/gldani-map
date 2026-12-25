// A bus stop as it stands in Tbilisi: dark steel shelter with glass walls, bench, lit poster, route map, arrivals board and the sign on its pole.
// Shapes and proportions follow street photographs. x runs along the kerb, the road is at -y.
import { Kit } from '../world/kit.js';

/** Material codes of these models */
export const S = { steel: 1, trim: 2, wood: 3, strip: 4, sheet: 5, led: 6, poster: 7, pad: 8, black: 9, flag: 10, bolt: 11 };
/** Codes of the see-through parts */
export const G = { pane: 1, cover: 2 };
/** Where things are drawn on a stop's own sheet: x, y, width, height as shares of it */
export const SHEET = { map: [0, 0, 640 / 1024, 880 / 1024], flag: [648 / 1024, 0, 368 / 1024, 512 / 1024] };
export const LED = [192, 48];

const DARK = '#2c3134', ALU = '#a9aeb0', LX = 2.08, BACK = 0.64, FRONT = -0.6;
/** Underside of the roof: it falls towards the back */
const under = (y) => 2.5 + (0.8 - y) * 0.045;
const uvs = ([x, y, w, h], flip) => { const a = flip ? x + w : x, b = flip ? x : x + w; return [[a, y + h], [b, y + h], [b, y], [a, y]]; };

/** Bar with rounded edges between two points; w and h across it. Lies along x, y or z */
export function bar(k, a, b, w, h, r, col, m, caps = true) {
  const ax = [0, 1, 2].reduce((q, i) => (Math.abs(b[i] - a[i]) > Math.abs(b[q] - a[q]) ? i : q), 0), u = (ax + 1) % 3, v = (ax + 2) % 3, [wu, wv] = ax === 2 ? [w, h] : ax === 0 ? [w, h] : [h, w], ring = [];
  for (const [su, sv, q0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (const t of [0, 0.5, 1]) { const q = ((q0 + t) * Math.PI) / 2; ring.push([su * (wu / 2 - r) + Math.cos(q) * r, sv * (wv / 2 - r) + Math.sin(q) * r, Math.cos(q), Math.sin(q)]); }
  const n = ring.length, put = (p, e, no) => { const o = [0, 0, 0], q = [0, 0, 0]; o[ax] = p[ax]; o[u] = p[u] + e[0]; o[v] = p[v] + e[1]; if (no) q[ax] = no; else { q[u] = e[2]; q[v] = e[3]; } return k.vert(o, q, col, m, o[ax], e[0] + e[1]); }, A = ring.map((e) => put(a, e)), B = ring.map((e) => put(b, e)), s = b[ax] > a[ax] ? 1 : -1;
  const tri = (x, y, z) => (s > 0 ? k.i.push(x, y, z) : k.i.push(x, z, y)); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]); }
  if (caps) for (const [p, d] of [[a, -1], [b, 1]]) { const c = ring.map((e) => put(p, e, d * s)); for (let i = 1; i + 1 < n; i++) d > 0 ? tri(c[0], c[i], c[i + 1]) : tri(c[0], c[i + 1], c[i]); } return k;
}
/** Flat plate with rounded corners standing in the x-z plane: a face for each side and the edge between them */
function plate(k, x0, z0, x1, z1, y, t, r, edge, m, face, col = '#ffffff') {
  const pt = []; for (const [cx, cz, q0] of [[x1 - r, z0 + r, 3], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2]]) for (let i = 0; i <= 4; i++) { const q = ((q0 + i / 4) * Math.PI) / 2; pt.push([cx + Math.cos(q) * r, cz + Math.sin(q) * r, Math.cos(q), Math.sin(q)]); }
  for (const s of [-1, 1]) { const ids = pt.map(([x, z]) => { const u = (x - x0) / (x1 - x0), w = (z - z0) / (z1 - z0); return k.vert([x, y + (s * t) / 2, z], [0, s, 0], col, m, ...face(s < 0 ? u : 1 - u, w)); }); for (let i = 1; i + 1 < ids.length; i++) s < 0 ? k.i.push(ids[0], ids[i], ids[i + 1]) : k.i.push(ids[0], ids[i + 1], ids[i]); }
  const A = pt.map(([x, z, a, b]) => k.vert([x, y - t / 2, z], [a, 0, b], edge, S.trim)), B = pt.map(([x, z, a, b]) => k.vert([x, y + t / 2, z], [a, 0, b], edge, S.trim)); for (let i = 0; i < pt.length; i++) { const j = (i + 1) % pt.length; k.i.push(A[i], B[j], A[j], A[i], B[i], B[j]); } return k;
}
const foot = (k, x, y, z = 0.1) => { bar(k, [x, y, z], [x, y, z + 0.014], 0.2, 0.17, 0.012, DARK, S.steel); for (const a of [-1, 1]) for (const b of [-1, 1]) k.pole(x + a * 0.075, y + b * 0.06, z + 0.012, z + 0.034, 0.011, 0.011, 6, ALU, S.bolt); };

/** Bench of five slats on steel legs; `back`: with a backrest */
function bench(k, x0, x1, y, z, back) {
  for (let i = 0; i < 5; i++) bar(k, [x0, y + (i - 2) * 0.082, z - (i === 0 || i === 4 ? 0.006 : 0)], [x1, y + (i - 2) * 0.082, z - (i === 0 || i === 4 ? 0.006 : 0)], 0.066, 0.034, 0.008, '#7d5b40', S.wood);
  const L = x1 - x0; for (const f of [0.1, 0.5, 0.9]) { const x = x0 + L * f; bar(k, [x, y - 0.19, z - 0.035], [x, y + 0.19, z - 0.035], 0.045, 0.028, 0.004, DARK, S.steel); bar(k, [x, y + 0.02, 0.1], [x, y + 0.02, z - 0.045], 0.05, 0.09, 0.006, DARK, S.steel); bar(k, [x, y - 0.13, 0.112], [x, y + 0.17, 0.112], 0.06, 0.014, 0.003, DARK, S.steel); if (back) k.tube([[x, y + 0.17, z - 0.03], [x, y + 0.23, z + 0.16], [x, y + 0.27, z + 0.44]], 0.016, 8, DARK, S.steel); }
  if (back) for (const [dy, dz] of [[0.225, 0.2], [0.248, 0.31], [0.268, 0.42]]) bar(k, [x0, y + dy, z + dz], [x1, y + dy, z + dz], 0.026, 0.074, 0.008, '#7d5b40', S.wood);
  for (const x of [x0 + 0.03, (x0 + x1) / 2, x1 - 0.03]) k.tube([[x, y - 0.15, z + 0.01], [x, y - 0.155, z + 0.19], [x, y - 0.12, z + 0.225], [x, y + 0.13, z + 0.225], [x, y + 0.165, z + 0.19], [x, y + 0.17, z + 0.01]], 0.013, 7, DARK, S.steel);
}
/** Arrivals board, readable from both sides; hangs with its lower edge at z */
function board(k, x, y, z, w = 1.36) {
  const h = w / 4, W = w / 2; bar(k, [x - W - 0.06, y, z + h / 2 + 0.045], [x + W + 0.06, y, z + h / 2 + 0.045], 0.13, h + 0.1, 0.014, '#17191a', S.black);
  for (const s of [-1, 1]) { const q = y + s * 0.0665, a = x + s * W, b = x - s * W; k.quad([b, q, z + 0.045], [a, q, z + 0.045], [a, q, z + h + 0.045], [b, q, z + h + 0.045], '#000000', S.led, s < 0 ? [[1, 0], [0, 0], [0, 1], [1, 1]] : [[1, 0], [0, 0], [0, 1], [1, 1]], [0, s, 0]); }
  bar(k, [x - W - 0.06, y, z + h + 0.104], [x + W + 0.06, y, z + h + 0.104], 0.19, 0.018, 0.004, '#17191a', S.black);
}
function bin(k, x, y) {
  for (let i = 0; i < 20; i++) { const q = (i / 20) * 6.28319; k.at(x + Math.cos(q) * 0.175, y + Math.sin(q) * 0.175, 0, q); k.box(-0.004, -0.02, 0.17, 0.004, 0.02, 0.74, DARK, S.steel, 'du'); } k.at();
  k.pole(x, y, 0.19, 0.7, 0.158, 0.158, 18, '#15181a', S.black); const ring = (z, r, t) => k.tube(Array.from({ length: 19 }, (_, i) => [x + Math.cos((i / 18) * 6.28319) * r, y + Math.sin((i / 18) * 6.28319) * r, z]), t, 6, DARK, S.steel); ring(0.17, 0.178, 0.011); ring(0.745, 0.18, 0.014); k.pole(x, y, 0.09, 0.19, 0.05, 0.05, 10, DARK, S.steel); k.pole(x, y, 0.09, 0.106, 0.14, 0.14, 14, DARK, S.steel);
}

function shelter(k, g, led) {
  // the slab it stands on goes deep, so that it meets sloping ground
  k.box(-2.5, -1.02, -0.6, 2.5, 0.98, 0.1, '#b0aca3', S.pad, 'd');
  // posts: two in front, four behind, feet bolted down
  for (const x of [-LX, LX - 0.02]) { bar(k, [x, FRONT, 0.1], [x, FRONT, under(FRONT) - 0.05], 0.085, 0.085, 0.012, DARK, S.steel, false); foot(k, x, FRONT); } for (const x of [-LX, -0.72, 0.68, LX - 0.02]) { bar(k, [x, BACK, 0.1], [x, BACK, under(BACK) - 0.05], 0.07, 0.07, 0.01, DARK, S.steel, false); foot(k, x, BACK); }
  // roof: beams, ribs, a thin sheet with an aluminium edge
  for (const y of [FRONT, BACK]) bar(k, [-LX - 0.2, y, under(y) - 0.055], [LX + 0.2, y, under(y) - 0.055], 0.07, 0.11, 0.008, DARK, S.steel); const X = 2.42, Y0 = -1.12, Y1 = 0.84;
  for (let i = 0; i < 6; i++) { const x = -LX + ((LX * 2 - 0.02) * i) / 5; k.quad([x - 0.02, Y0 + 0.06, under(Y0)], [x - 0.02, Y1 - 0.05, under(Y1)], [x - 0.02, Y1 - 0.05, under(Y1) - 0.055], [x - 0.02, Y0 + 0.06, under(Y0) - 0.03], DARK, S.steel, undefined, [-1, 0, 0]); k.quad([x + 0.02, Y0 + 0.06, under(Y0)], [x + 0.02, Y1 - 0.05, under(Y1)], [x + 0.02, Y1 - 0.05, under(Y1) - 0.055], [x + 0.02, Y0 + 0.06, under(Y0) - 0.03], DARK, S.steel, undefined, [1, 0, 0]); k.quad([x - 0.02, Y0 + 0.06, under(Y0) - 0.03], [x + 0.02, Y0 + 0.06, under(Y0) - 0.03], [x + 0.02, Y1 - 0.05, under(Y1) - 0.055], [x - 0.02, Y1 - 0.05, under(Y1) - 0.055], DARK, S.steel, undefined, [0, 0, -1]); }
  k.quad([-X, Y0, under(Y0)], [-X, Y1, under(Y1)], [X, Y1, under(Y1)], [X, Y0, under(Y0)], '#4b5155', S.steel, undefined, [0, 0, -1]); k.quad([-X, Y0, under(Y0) + 0.07], [X, Y0, under(Y0) + 0.07], [X, Y1, under(Y1) + 0.07], [-X, Y1, under(Y1) + 0.07], '#6d7478', S.steel, undefined, [0, 0.045, 1]);
  bar(k, [-X, Y0, under(Y0) + 0.035], [X, Y0, under(Y0) + 0.035], 0.05, 0.1, 0.018, ALU, S.trim); bar(k, [-X, Y1, under(Y1) + 0.03], [X, Y1, under(Y1) + 0.03], 0.08, 0.1, 0.018, ALU, S.trim);
  for (const x of [-X, X]) { const t = 0.018; for (const [q, n] of [[x + Math.sign(x) * t, Math.sign(x)], [x - Math.sign(x) * t, -Math.sign(x)]]) k.quad([q, Y0, under(Y0) - 0.015], [q, Y1, under(Y1) - 0.015], [q, Y1, under(Y1) + 0.085], [q, Y0, under(Y0) + 0.085], ALU, S.trim, undefined, [n, 0, 0]); k.quad([x - t, Y0, under(Y0) + 0.085], [x + t, Y0, under(Y0) + 0.085], [x + t, Y1, under(Y1) + 0.085], [x - t, Y1, under(Y1) + 0.085], ALU, S.trim, undefined, [0, 0, 1]); k.quad([x - t, Y0, under(Y0) - 0.015], [x + t, Y0, under(Y0) - 0.015], [x + t, Y1, under(Y1) - 0.015], [x - t, Y1, under(Y1) - 0.015], ALU, S.trim, undefined, [0, 0, -1]); }
  k.tube([[LX + 0.1, Y1, under(Y1) - 0.02], [LX + 0.1, 0.76, 2.36], [LX + 0.1, 0.73, 2.2], [LX + 0.1, 0.73, 0.14], [LX + 0.1, 0.8, 0.1]], 0.026, 8, DARK, S.steel); // rain pipe
  for (const x of [-1.05, 1.05]) bar(k, [x - 0.62, 0.02, under(0.02) - 0.018], [x + 0.62, 0.02, under(0.02) - 0.018], 0.07, 0.034, 0.008, '#ffffff', S.strip); // lamps
  // back wall: three glazed bays, the first with the route map
  for (const [a, b] of [[-LX, -0.72], [-0.72, 0.68], [0.68, LX - 0.02]]) { const q0 = a + 0.035, q1 = b - 0.035; for (const z of [0.24, 2.3]) bar(k, [q0, BACK, z], [q1, BACK, z], 0.04, 0.04, 0.005, DARK, S.steel, false); for (const x of [q0 + 0.018, q1 - 0.018]) bar(k, [x, BACK, 0.26], [x, BACK, 2.28], 0.036, 0.04, 0.005, DARK, S.steel, false); g.quad([q0, BACK, 0.25], [q1, BACK, 0.25], [q1, BACK, 2.29], [q0, BACK, 2.29], '#ffffff', G.pane, undefined, [0, -1, 0]); }
  { const x0 = -1.85, x1 = -0.95, z0 = 0.93, z1 = z0 + (x1 - x0) * (880 / 640), y = BACK - 0.045; for (const z of [z0 - 0.02, z1 + 0.02]) bar(k, [x0 - 0.04, y, z], [x1 + 0.04, y, z], 0.05, 0.04, 0.008, ALU, S.trim); for (const x of [x0 - 0.02, x1 + 0.02]) bar(k, [x, y, z0 - 0.04], [x, y, z1 + 0.04], 0.04, 0.05, 0.008, ALU, S.trim); k.quad([x0, y - 0.004, z0], [x1, y - 0.004, z0], [x1, y - 0.004, z1], [x0, y - 0.004, z1], '#ffffff', S.sheet, uvs(SHEET.map), [0, -1, 0]); k.quad([x1, y + 0.022, z0], [x0, y + 0.022, z0], [x0, y + 0.022, z1], [x1, y + 0.022, z1], '#3b4043', S.steel, undefined, [0, 1, 0]); g.quad([x0, y - 0.022, z0], [x1, y - 0.022, z0], [x1, y - 0.022, z1], [x0, y - 0.022, z1], '#ffffff', G.cover, undefined, [0, -1, 0]); }
  // far end: a half-depth pane; near end: the lit poster
  { const x = -LX, y0 = -0.12, y1 = BACK - 0.035; for (const z of [0.24, 2.3]) bar(k, [x, y0, z], [x, y1, z], 0.04, 0.04, 0.005, DARK, S.steel, false); bar(k, [x, y0, 0.1], [x, y0, 2.32], 0.045, 0.045, 0.006, DARK, S.steel); foot(k, x, y0); g.quad([x, y1, 0.25], [x, y0, 0.25], [x, y0, 2.29], [x, y1, 2.29], '#ffffff', G.pane, undefined, [1, 0, 0]); }
  { const x = LX, y0 = -0.545, y1 = 0.595, z0 = 0.36, z1 = 2.24, t = 0.075; bar(k, [x, y0 + 0.03, 0.1], [x, y0 + 0.03, z0], 0.11, 0.07, 0.01, DARK, S.steel); bar(k, [x, y1 - 0.03, 0.1], [x, y1 - 0.03, z0], 0.11, 0.07, 0.01, DARK, S.steel); for (const z of [z0 + 0.05, z1 - 0.05]) bar(k, [x, y0, z], [x, y1, z], 0.15, 0.1, 0.03, DARK, S.steel); for (const y of [y0 + 0.035, y1 - 0.035]) bar(k, [x, y, z0], [x, y, z1], 0.15, 0.07, 0.024, DARK, S.steel);
    const a = y0 + 0.07, b = y1 - 0.07, p = z0 + 0.1, q = z1 - 0.1; k.quad([x - t + 0.03, b, p], [x - t + 0.03, a, p], [x - t + 0.03, a, q], [x - t + 0.03, b, q], '#ffffff', S.poster, [[0, 1], [1, 1], [1, 0], [0, 0]], [-1, 0, 0]); k.quad([x + t - 0.03, a, p], [x + t - 0.03, b, p], [x + t - 0.03, b, q], [x + t - 0.03, a, q], '#ffffff', S.poster, [[0, 1], [1, 1], [1, 0], [0, 0]], [1, 0, 0]);
    g.quad([x - t + 0.012, b, p], [x - t + 0.012, a, p], [x - t + 0.012, a, q], [x - t + 0.012, b, q], '#ffffff', G.cover, undefined, [-1, 0, 0]); g.quad([x + t - 0.012, a, p], [x + t - 0.012, b, p], [x + t - 0.012, b, q], [x + t - 0.012, a, q], '#ffffff', G.cover, undefined, [1, 0, 0]); }
  bench(k, -0.58, 1.86, 0.33, 0.55); bin(k, -2.32, -0.2); if (led) { board(k, 0.2, FRONT - 0.01, 2.0); for (const x of [-0.25, 0.65]) k.pole(x, FRONT - 0.01, 2.42, 2.5, 0.014, 0.014, 6, DARK, S.steel); }
}
/** Pole with the stop's sign; its parts are marked, because it stands on ground of its own beside the shelter */
function flag(k, led) {
  const n0 = k.n.length; k.pole(0, 0, -0.3, 3.02, 0.038, 0.038, 14, '#7c8285', S.trim); k.pole(0, 0, 3.02, 3.035, 0.04, 0.012, 14, '#3a3f42', S.steel); k.pole(0, 0, -0.1, 0.035, 0.1, 0.1, 16, DARK, S.steel); for (const z of [2.3, 2.82]) bar(k, [-0.16, 0, z], [0.16, 0, z], 0.095, 0.035, 0.006, ALU, S.trim);
  const [x, y, w, h] = SHEET.flag; for (const s of [-1, 1]) plate(k, -0.28, 2.17, 0.28, 2.95, s * 0.053, 0.012, 0.035, ALU, S.flag, (u, v) => [x + w * u, y + h * (1 - v)]); if (led) board(k, 0, 0, 1.62, 0.92);
  for (let i = n0 + 3; i < k.n.length; i += 4) k.n[i] = 127; return k;
}

const made = new Map();
/** Solid and glass parts of a stop: what: { sh: shelter, led: arrivals board, bench } */
export function form({ sh, led, bench: b }) {
  const key = `${+!!sh}${+!!led}${+!!b}`; if (made.has(key)) return made.get(key); const k = new Kit(), g = new Kit(); if (sh) shelter(k, g, led); else if (b) bench(k, -0.9, 0.9, 0.2, 0.52, true); flag(k, led && !sh); const o = { k, g: sh ? g : null }; made.set(key, o); return o;
}

/** The same stop from further away, for the shared street kit: [shelter, sign] */
export function distant(M) {
  const k = new Kit(), D = DARK, f = new Kit(); k.box(-2.5, -1.02, -0.6, 2.5, 0.98, 0.1, '#b0aca3', 0, 'd'); for (const [x, y] of [[-LX, FRONT], [LX, FRONT], [-LX, BACK], [-0.72, BACK], [0.68, BACK], [LX, BACK]]) k.box(x - 0.04, y - 0.04, 0.1, x + 0.04, y + 0.04, 2.5, D, M.pole, 'du'); k.box(-2.42, -1.12, 2.5, 2.42, 0.84, 2.62, '#6d7478', M.pole); k.box(-2.44, -1.14, 2.54, 2.44, -1.1, 2.65, ALU, M.metal);
  for (const z of [0.24, 2.3]) k.box(-LX, BACK - 0.02, z - 0.02, LX, BACK + 0.02, z + 0.02, D, M.pole); k.box(-1.87, BACK - 0.05, 0.91, -0.93, BACK - 0.02, 2.19, '#dfe3dd', 0); k.box(-1.66, -0.02, 2.44, 1.66, 0.06, 2.48, '#fff6e2', M.lamp); k.box(-0.58, 0.13, 0.52, 1.86, 0.53, 0.57, '#7d5b40'); for (const x of [-0.34, 0.64, 1.62]) k.box(x - 0.03, 0.3, 0.1, x + 0.03, 0.4, 0.52, D, M.pole);
  k.box(LX - 0.07, -0.545, 0.36, LX + 0.07, 0.595, 2.24, D, M.pole); k.quad([LX - 0.075, 0.52, 0.46], [LX - 0.075, -0.47, 0.46], [LX - 0.075, -0.47, 2.14], [LX - 0.075, 0.52, 2.14], '#ffffff', M.ad, undefined, [-1, 0, 0]); k.quad([LX + 0.075, -0.47, 0.46], [LX + 0.075, 0.52, 0.46], [LX + 0.075, 0.52, 2.14], [LX + 0.075, -0.47, 2.14], '#ffffff', M.ad, undefined, [1, 0, 0]); k.box(-0.54, FRONT - 0.07, 2.0, 0.94, FRONT + 0.06, 2.44, '#17191a', M.pole);
  f.pole(0, 0, -0.3, 3.02, 0.038, 0.038, 6, '#7c8285', M.metal); f.box(-0.28, -0.06, 2.17, 0.28, 0.06, 2.95, '#14694f', M.paint); f.box(-0.24, -0.064, 2.44, 0.24, 0.064, 2.91, '#1d5fb4', M.paint); f.box(-0.14, -0.068, 2.53, 0.14, 0.068, 2.82, '#f2f4f2', M.paint); return [k, f];
}
