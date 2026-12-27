// Entrances as solids. Local axes: x along the wall, the yard at -y, z up from the threshold.
import { Kit } from '../world/kit.js';
import { DOOR, FORM, LEAF, RISER, SIZE, TREAD } from './place.js';
import { hash } from '../util.js';

/** Material codes of these models */
export const S = { house: 1, concrete: 2, step: 3, paint: 4, steel: 5, glass: 6, grille: 7, hall: 8, lamp: 9, plate: 10, paper: 11, film: 12, sheet: 13, brick: 14, stone: 15, wood: 16, keys: 17, boxes: 18 };
const F = FORM, D = DOOR, pick = (a, h) => a[Math.min(a.length - 1, Math.floor(h * a.length))], CEMENT = '#a29d93', FELT = '#85817a', RAIL = ['#5d6163', '#3a4a40', '#2f3a48', '#7a7d7e'];
/** Colours in which people have painted an entrance themselves */
const FRESH = ['#d3cdc0', '#c2b59e', '#b9c1bb', '#cfcac0', '#aab6bf', '#cbbfa6', '#b9a294'], POLY = ['#5b7f94', '#6b8f7c', '#8a6a48', '#9fb2ba'];

/** Measures that the near and the far solid share */
export function measure(p) {
  const r = (k) => hash(Math.round(p.seed * 1e6) + k * 977), { half: W, deep, roof: R, door: Y } = SIZE[p.form], trim = r(1) < 0.3 ? pick(FRESH, r(2)) : p.wall, low = Math.min(p.low - p.z, -p.rise) - 0.35;
  return { r, W, deep, R, Y, trim, low, n: p.steps, rise: p.rise, lw: p.form === F.hut ? W + 0.06 : p.form === F.pylon || p.form === F.tower ? W - 0.012 : W, /* never in one plane with the walls */ sw: p.form === F.pylon ? W - 0.02 : W, thick: p.form === F.tower ? 0.42 : p.form === F.lobby ? 0.14 : p.form === F.back ? 0.1 : 0.2, stone: p.form === F.lobby ? pick(['#4b4744', '#6d655c', '#8a8076', '#3c3b3a'], r(3)) : '#a39e94', leaf: LEAF[p.leaf], rail: pick(RAIL, r(4)), film: pick(POLY, r(5)), side: r(6) < 0.5 ? -1 : 1, w: p.door === D.lobby ? 1.02 : p.door === D.plain ? 0.46 : 0.68, h: p.door === D.lobby ? 2.36 : 2.1, brick: r(7) < 0.4 };
}
const dome = (k, x, y, z, r, col, m, flat = 0.6) => { const N = 8, Q = 3, ids = []; for (let i = 0; i <= Q; i++) for (let j = 0; j <= N; j++) { const a = (i / Q) * 1.5708, b = (j / N) * 6.28319, n = [Math.sin(a) * Math.cos(b), -Math.cos(a), Math.sin(a) * Math.sin(b)]; ids.push(k.vert([x + n[0] * r, y + n[1] * r * flat, z + n[2] * r], n, col, m)); } for (let i = 0; i < Q; i++) for (let j = 0; j < N; j++) { const a = ids[i * (N + 1) + j], c = ids[(i + 1) * (N + 1) + j]; k.i.push(a, c, c + 1, a, c + 1, a + 1); } };

/** The way up: landing, steps, a strip of concrete before them, rails, two channels for prams */
function stairs(k, p, g) {
  const { r, W, lw, deep, low, n, rise, sw, stone } = g, m = p.form === F.lobby ? S.stone : S.step, end = deep + (n - 1) * TREAD, x = g.side;
  k.box(-lw, -deep, low, lw, 0.02, 0, stone, m, 'ld'); for (let i = 1; i < n; i++) k.box(-sw, -deep - i * TREAD, low, sw, -deep - (i - 1) * TREAD, -(i * rise) / n, stone, m, 'ld');
  { const X = sw + 0.2, [a, b, c, d] = [[-X, -end - 1.15], [X, -end - 1.15], [X, -end], [-X, -end]].map((q, i) => [...q, p.yard[i] + 0.05]), f = (q) => [q[0], q[1], q[2] - 0.4], col = '#8d8982'; k.quad(a, b, c, d, col, S.concrete); for (const [q, e] of [[a, b], [b, c], [d, a]]) k.quad(f(q), f(e), e, q, col, S.concrete); } // paving, laid on the ground as it runs if (p.form !== F.lobby && p.form !== F.back) k.box(-lw, -deep - 0.02, -0.05, lw, -deep, 0.004, '#7d7a75', S.concrete, 'ld');
  const open = p.form === F.post || p.form === F.slab || p.form === F.vault || p.form === F.lobby, rail = (u, from) => {
    const c = p.form === F.lobby ? '#c3c7c8' : g.rail, q = 0.021, foot = -end + 0.12; k.tube([[u, -from, 0.9], [u, -deep + 0.05, 0.9], [u, foot, 0.9 - rise + RISER], [u, foot, -rise]], q, 6, c, S.steel); for (const v of [from + 0.02, deep - 0.08]) k.tube([[u, -v, 0.9], [u, -v, -0.01]], q * 0.85, 6, c, S.steel);
    if (r(20) < 0.6) k.tube([[u, -from, 0.48], [u, -deep + 0.05, 0.48], [u, foot, 0.48 - rise + RISER]], q * 0.7, 5, c, S.steel);
  };
  if (n > 2 || (n > 1 && r(21) < 0.4)) { if (open) { rail(x * (W - 0.06), 0.1); if (n > 3 || r(22) < 0.35) rail(-x * (W - 0.06), 0.1); } else if (p.form !== F.back && r(23) < 0.7) { const u = x * (sw - 0.12), c = g.rail; k.tube([[u, -deep + 0.1, 0], [u, -deep + 0.1, 0.88], [u, -end + 0.1, 0.88 - rise + RISER], [u, -end + 0.1, -rise]], 0.021, 6, c, S.steel); } }
  if (n > 1 && !p.back && p.form !== F.lobby && r(24) < 0.45) { const u = -x * (sw - 0.5), y0 = -deep + 0.04, y1 = -end - 0.32, z1 = -rise + 0.05; for (const e of [-0.25, 0.25]) for (const [a, b, h] of [[-0.075, 0.075, 0.012], [-0.08, -0.07, 0.05], [0.07, 0.08, 0.05]]) k.quad([u + e + a, y1, z1 + h], [u + e + b, y1, z1 + h], [u + e + b, y0, 0.012 + h], [u + e + a, y0, 0.012 + h], '#6d6f6f', S.steel); }
}
/** The roof over the door and what it rests on */
function roof(k, p, g) {
  const { r, W, deep, R, thick: t, trim, low } = g, z = R, slab = (x0, x1, y0, col = CEMENT, m = S.concrete) => { k.box(x0, y0, z, x1, 0.02, z + t, col, m, 'l'); k.box(x0 + 0.05, y0 + 0.05, z + t - 0.01, x1 - 0.05, 0.02, z + t + 0.025, FELT, S.concrete, 'ld'); };
  if (p.form === F.pylon) {
    slab(-W - 0.1, W + 0.1, -deep - 0.12); const col = r(30) < 0.5 ? trim : p.wall, hole = r(31) < 0.42;
    for (const s of [-1, 1]) { const a = s < 0 ? -W : W - 0.16, b = a + 0.16, y0 = -deep + 0.03; if (!hole) k.box(a, y0, low, b, 0.02, z, col, S.house, 'lud'); else { k.box(a, y0, low, b, 0.02, 0.95, col, S.house, 'ld'); k.box(a, y0, 1.85, b, 0.02, z, col, S.house, 'lu'); k.box(a, y0, 0.95, b, y0 + 0.3, 1.85, col, S.house, 'ud'); k.box(a, -0.28, 0.95, b, 0.02, 1.85, col, S.house, 'lud'); } }
  } else if (p.form === F.post) {
    slab(-W - 0.12, W + 0.12, -deep - 0.1); const steel = r(32) < 0.6; for (const s of [-1, 1]) if (steel) k.pole(s * (W - 0.07), -deep + 0.09, -0.01, z, 0.038, 0.038, 8, g.rail, S.steel); else k.box(s * (W - 0.1) - 0.09, -deep + 0.01, low, s * (W - 0.1) + 0.09, -deep + 0.19, z, CEMENT, S.concrete, 'ud');
    if (r(33) < 0.4) { const s = -g.side, x = s * (W - 0.24); k.box(x - 0.17, -deep + 0.28, 0.42, x + 0.17, -0.2, 0.46, '#7a5a3c', S.wood); for (const y of [-deep + 0.4, -0.35]) k.box(x - 0.13, y - 0.03, 0, x + 0.13, y + 0.03, 0.42, '#55595b', S.steel, 'ud'); }
  } else if (p.form === F.slab) {
    slab(-W - 0.15, W + 0.15, -deep - 0.05); if (r(34) < 0.5) for (const s of [-1, 1]) k.tube([[s * (W - 0.15), -deep + 0.2, z + t], [s * (W - 0.15), -0.01, z + t + 0.62]], 0.014, 5, '#5d6163', S.steel); else for (const s of [-1, 1]) k.quad([s * W - 0.05, 0.02, z - 0.34], [s * W - 0.05, 0.02, z], [s * W - 0.05, -deep * 0.72, z], [s * W - 0.05, -0.12, z - 0.34], CEMENT, S.concrete).quad([s * W + 0.05, 0.02, z - 0.34], [s * W + 0.05, -0.12, z - 0.34], [s * W + 0.05, -deep * 0.72, z], [s * W + 0.05, 0.02, z], CEMENT, S.concrete).quad([s * W - 0.05, -0.12, z - 0.34], [s * W + 0.05, -0.12, z - 0.34], [s * W + 0.05, -deep * 0.72, z], [s * W - 0.05, -deep * 0.72, z], CEMENT, S.concrete);
  } else if (p.form === F.vault) { // clear plastic sheets bent over arches of steel tube
    const N = 9, up = 0.52, X = W + 0.08, y0 = -deep - 0.15, P = Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (i / N); return [-Math.cos(a) * X, z + Math.sin(a) * up]; }); for (let i = 0; i < N; i++) k.quad([P[i][0], y0, P[i][1]], [P[i + 1][0], y0, P[i + 1][1]], [P[i + 1][0], 0, P[i + 1][1]], [P[i][0], 0, P[i][1]], g.film, S.film);
    for (const y of [y0 + 0.04, y0 / 2, -0.04]) k.tube(P.map(([x, h]) => [x, y, h - 0.02]), 0.018, 5, g.rail, S.steel); for (const s of [-1, 1]) { k.tube([[s * X, y0 + 0.02, z], [s * X, 0, z]], 0.022, 6, g.rail, S.steel); k.pole(s * X, y0 + 0.08, low, z, 0.028, 0.028, 8, g.rail, S.steel); } k.tube([[-X, y0 + 0.05, z], [X, y0 + 0.05, z]], 0.015, 5, g.rail, S.steel);
  } else if (p.form === F.hut) { // a porch closed in by the people of the stair
    const Y = g.Y, w = g.w + 0.01, col = g.brick ? '#8d5a44' : trim, m = g.brick ? S.brick : S.house, d = Y - 0.13, wall = (x0, y0, z0, x1, y1, z1, no) => k.box(x0, y0, z0, x1, y1, z1, col, m, no); for (const s of [-1, 1]) { wall(s < 0 ? -W : W - 0.13, -d, low, s < 0 ? -W + 0.13 : W, 0.02, z, 'lud'); wall(s < 0 ? -W : w, -Y, low, s < 0 ? -w : W, -d, z, 'ud'); } wall(-w, -Y, g.h, w, -d, z, 'u');
    const y0 = -Y - 0.3, a = z + 0.02, b = z + 0.3, X = W + 0.16; k.quad([-X, y0, a], [X, y0, a], [X, 0.02, b], [-X, 0.02, b], '#8c9193', S.sheet, [[-X, 0], [X, 0], [X, 1.9], [-X, 1.9]]).quad([-X, y0, a - 0.03], [-X, 0.02, b - 0.03], [X, 0.02, b - 0.03], [X, y0, a - 0.03], '#6b4d33', S.wood); k.box(-X, y0 - 0.015, a - 0.1, X, y0 + 0.01, a + 0.005, '#6b4d33', S.wood); for (const s of [-1, 1]) k.quad([s * (W - 0.01), -Y, z - 0.01], [s * (W - 0.01), 0.02, z - 0.01], [s * (W - 0.01), 0.02, b - 0.03], [s * (W - 0.01), -Y, a - 0.02], col, m);
    if (r(35) < 0.6) { const s = g.side, x = s * W; for (const q of [0.012]) { k.quad([x + s * q, -1.05, 1.3], [x + s * q, -0.45, 1.3], [x + s * q, -0.45, 1.9], [x + s * q, -1.05, 1.9], '#ffffff', S.grille, [[-0.3, 1.3], [0.3, 1.3], [0.3, 1.9], [-0.3, 1.9]], [s, 0, 0]); } }
  } else if (p.form === F.tower) { // two broad piers and a beam, as before the sixteen storeys
    k.box(-W - 0.1, -deep - 0.1, z, W + 0.1, 0.02, z + t, trim, S.house, 'l'); k.box(-W - 0.16, -deep - 0.16, z + t, W + 0.16, 0.02, z + t + 0.08, CEMENT, S.concrete, 'l'); k.box(-W, -deep, z + t + 0.07, W, 0.02, z + t + 0.1, FELT, S.concrete, 'ld');
    for (const s of [-1, 1]) k.box(s < 0 ? -W : W - 0.34, -deep + 0.03, low, s < 0 ? -W + 0.34 : W, -deep + 0.5, z, r(36) < 0.5 ? trim : p.wall, S.house, 'ud'); const s = -g.side; k.box(s < 0 ? -W : W - 0.12, -deep + 0.5, low, s < 0 ? -W + 0.12 : W, 0.02, r(37) < 0.5 ? z : 1.05, trim, S.house, 'ld');
  } else if (p.form === F.lobby) { // stone round a wide glazed door, a thin slab of glass or steel over it
    const c = g.stone; for (const s of [-1, 1]) k.box(s < 0 ? -W + 0.05 : 1.16, -0.16, low, s < 0 ? -1.16 : W - 0.05, 0.02, z + 0.42, c, S.stone, 'l'); k.box(-1.16, -0.16, g.h + 0.06, 1.16, 0.02, z + 0.42, c, S.stone, 'lbf'); k.box(-W - 0.1, -deep - 0.15, z, W + 0.1, -0.1, z + t, '#34383b', S.paint, 'l'); for (const s of [-1, 1]) k.tube([[s * (W - 0.3), -deep + 0.2, z + t], [s * (W - 0.3), -0.15, z + 0.38 + 0.4]], 0.012, 5, '#c3c7c8', S.steel);
    for (const s of [-0.8, 0, 0.8]) k.quad([s - 0.09, -deep * 0.62 - 0.09, z - 0.004], [s - 0.09, -deep * 0.62 + 0.09, z - 0.004], [s + 0.09, -deep * 0.62 + 0.09, z - 0.004], [s + 0.09, -deep * 0.62 - 0.09, z - 0.004], '#ffffff', S.lamp, undefined, [0, 0, -1]);
  } else k.box(-0.8, -0.62, z, 0.8, 0.02, z + t, CEMENT, S.concrete, 'l');
}
/** The door in its frame; Y: distance from the wall */
function door(k, p, g) {
  const { r, w, h, Y, leaf, trim } = g, y = -Y, q = (...a) => k.quad(...a), pane = (x0, x1, z0, z1, m, d = 0.035) => q([x0, y - d, z0], [x1, y - d, z0], [x1, y - d, z1], [x0, y - d, z1], '#ffffff', m, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [0, -1, 0]), bar = (x0, x1, z0, z1, d = 0.06, c = leaf, m = S.paint) => k.box(x0, y - d, z0, x1, y - 0.012, z1, c, m, 'l');
  if (p.door !== D.lobby && Y === 0) { const d = 0.1, e = p.door === D.plain ? 0.09 : 0.14; for (const s of [-1, 1]) k.box(s < 0 ? -w - e : w, -d, 0, s < 0 ? -w : w + e, 0.02, h + e, trim, S.house, 'ld'); k.box(-w, -d, h, w, 0.02, h + e, trim, S.house, 'lfb'); }
  const handle = (x, d = 0.06) => { k.tube([[x, y - d, 0.92], [x, y - d - 0.05, 0.94], [x, y - d - 0.05, 1.16], [x, y - d, 1.18]], 0.011, 5, '#b9bdbe', S.steel); k.box(x - 0.03, y - d - 0.008, 0.78, x + 0.03, y - d, 0.9, '#9da1a2', S.steel, 'l'); };
  if (p.door === D.steel || p.door === D.plain) {
    const two = p.door === D.steel, s = g.side, m = two ? s * 0.26 : s * w, a = two ? Math.min(-s * w, m) : -w, b = two ? Math.max(-s * w, m) : w; bar(a + 0.008, b - 0.008, 0.02, h - 0.01, 0.055); if (two) bar(Math.min(m, s * w) + 0.004, Math.max(m, s * w) - 0.004, 0.02, h - 0.01, 0.045);
    if (r(40) < 0.6) for (const [z0, z1] of [[0.18, 0.86], [1.04, h - 0.2]]) k.box(a + 0.13, y - 0.066, z0, b - 0.13, y - 0.05, z1, leaf, S.paint, 'l'); else for (const z of [0.3, 1.05, 1.8]) k.box(a + 0.02, y - 0.066, z, b - 0.02, y - 0.05, z + 0.05, leaf, S.paint, 'l');
    handle(two ? m - s * 0.09 : m - s * 0.08); if (two && r(41) < 0.35) { const x = (a + b) / 2; k.box(x - 0.13, y - 0.071, 1.35, x + 0.13, y - 0.05, 1.72, '#1b1d1e', S.paint, 'l'); pane(x - 0.11, x + 0.11, 1.37, 1.7, S.grille, 0.073); } if (two) k.box(a + (s > 0 ? 0.05 : b - a - 0.4), y - 0.1, h - 0.11, a + (s > 0 ? 0.4 : b - a - 0.05), y - 0.055, h - 0.05, '#7d8182', S.steel, 'l');
  } else if (p.door === D.glazed) {
    for (const [a, b] of [[-w, 0.02], [0.02, w]]) { const x0 = a + 0.006, x1 = b - 0.006; bar(x0, x1, 0.02, 0.8); bar(x0, x1, h - 0.08, h - 0.01); bar(x0, x0 + 0.075, 0.8, h - 0.08); bar(x1 - 0.075, x1, 0.8, h - 0.08); pane(x0 + 0.075, x1 - 0.075, 0.8, h - 0.08, r(42) < 0.7 ? S.grille : S.glass); k.box(x0 + 0.1, y - 0.068, 0.14, x1 - 0.1, y - 0.055, 0.68, leaf, S.paint, 'l'); } handle(-0.06);
  } else if (p.door === D.open) { // the leaf stands open, the stairwell is seen
    pane(-w, w, 0, h, S.hall, 0.004); const s = g.side, x = s * (w + 0.02), d = 0.045; k.box(Math.min(x, x + s * d), y - 0.98, 0.02, Math.max(x, x + s * d), y - 0.1, h - 0.02, leaf, S.paint); k.box(Math.min(x - s * 0.012, x), y - 0.86, 1.04, Math.max(x - s * 0.012, x), y - 0.22, h - 0.2, leaf, S.paint); k.box(-w, y - 0.09, h - 0.05, w, y - 0.01, h, leaf, S.paint, 'l');
  } else { // aluminium and glass
    const c = '#2a2d2f', f = 0.045; pane(-w - 0.1, w + 0.1, 0.02, h, S.glass, 0.05); for (const x of [-w - 0.1, -0.52, 0.52, w + 0.1]) bar(x - f, x + f, 0, h, 0.085, c); for (const x of [-0.035, 0.035]) bar(x - 0.03, x + 0.03, 0.02, 2.12, 0.08, c); bar(-w - 0.1, w + 0.1, h - 0.06, h + 0.06, 0.085, c); bar(-0.52, 0.52, 2.1, 2.16, 0.08, c); bar(-w - 0.1, w + 0.1, 0, 0.09, 0.08, c); for (const x of [-0.11, 0.11]) k.tube([[x, y - 0.075, 0.7], [x, y - 0.13, 0.7], [x, y - 0.13, 1.6], [x, y - 0.075, 1.6]], 0.014, 6, '#c3c7c8', S.steel);
  }
}
/** Number, bell board, lamp, letter boxes, notices, urn */
function things(k, p, g) {
  const { r, w, h, Y, W, deep, R } = g, y = -Y, s = g.side, q = (x0, x1, z0, z1, d, col, m, uv) => k.quad([x0, y - d, z0], [x1, y - d, z0], [x1, y - d, z1], [x0, y - d, z1], col, m, uv, [0, -1, 0]), lobby = p.door === D.lobby, wall = p.form === F.hut ? W - 0.02 : 1.42;
  // plate with the number of the stair, beside the door or over it; without a known number only the word
  if (!p.back) { const over = p.form === F.tower, ink = r(50) < 0.55 && !over ? 0 : r(51) < 0.75 ? 1 : 2, col = ink === 0 ? p.wall : ink === 1 ? '#1d4585' : '#e7e4da', c = p.n < 20 ? p.n : 0, u = (c % 4) / 4, v = Math.floor(c / 4) / 5, uv = [[u + ink * 2, v + 0.2], [u + 0.25 + ink * 2, v + 0.2], [u + 0.25 + ink * 2, v], [u + ink * 2, v]], H = over ? 0.3 : 0.23, X = H; if (p.form === F.tower) k.quad([-X, -deep - 0.105, R + 0.06], [X, -deep - 0.105, R + 0.06], [X, -deep - 0.105, R + 0.06 + H], [-X, -deep - 0.105, R + 0.06 + H], col, S.plate, uv, [0, -1, 0]); else { const x = lobby ? s * 1.36 : (p.door === D.open ? -s : s) * (w + 0.14 + (wall - w - 0.14) / 2), z = 1.72, e = lobby ? 0.175 : 0.012; q(x - X * 0.92, x + X * 0.92, z, z + H * 0.92, e, col, S.plate, uv); } }
  // bell board and code lock
  if (!p.back && p.door !== D.open && r(52) < 0.8) { const x = -s * (w + (lobby ? 0.32 : p.form === F.hut ? 0.24 : 0.23)), e = lobby ? 0.16 : 0, d = 0.03 + e; k.box(x - 0.06, y - d, 1.28, x + 0.06, y - e + 0.01, 1.52, '#4a4e50', S.steel, 'l'); q(x - 0.05, x + 0.05, 1.29, 1.51, d + 0.002, '#1c1f21', S.keys, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  // lamp
  if (p.form !== F.lobby) { const x = p.back ? 0 : s * 0.42, z = p.form === F.hut ? R - 0.14 : Math.min(h + 0.24, R - 0.09); dome(k, p.form === F.tower ? 0 : x, p.form === F.tower ? -deep * 0.55 : y - 0.03, p.form === F.tower ? R - 0.1 : z, 0.085, '#ffffff', S.lamp, p.form === F.tower ? 1 : 0.8); if (p.form !== F.tower) k.box(x - 0.1, y - 0.035, z - 0.1, x + 0.1, y + 0.01, z + 0.1, '#8a8d8e', S.steel, 'l'); else k.box(-0.1, -deep * 0.55 - 0.02, R - 0.2, 0.1, -deep * 0.55 + 0.1, R, '#8a8d8e', S.steel, 'u'); }
  // letter boxes on the side wall
  if (p.form === F.pylon && r(53) < 0.3) { const x = -s * (W - 0.16), a = Math.min(x, x + s * 0.11), b = Math.max(x, x + s * 0.11); k.box(a, -1.12, 1.0, b, -0.22, 1.72, pick(['#4d6b7c', '#5d7a66', '#8a8f91'], r(54)), S.paint); k.quad([s > 0 ? b + 0.002 : a - 0.002, -1.12, 1.0], [s > 0 ? b + 0.002 : a - 0.002, -0.22, 1.0], [s > 0 ? b + 0.002 : a - 0.002, -0.22, 1.72], [s > 0 ? b + 0.002 : a - 0.002, -1.12, 1.72], pick(['#4d6b7c', '#5d7a66', '#8a8f91'], r(54)), S.boxes, [[0, 0], [4, 0], [4, 4], [0, 4]], [s, 0, 0]); }
  // notices
  if (!lobby && !p.back) for (let i = 0, m = Math.floor(r(55) * 6); i < m; i++) { const on = p.door === D.steel && r(60 + i) < 0.45, u = on ? (r(70 + i) - 0.5) * 0.8 : -s * (w + 0.24 + r(70 + i) * 0.3), z = 1.12 + r(80 + i) * (p.door === D.open ? 0.3 : 0.62), a = 0.09 + r(90 + i) * 0.03, b = a * (0.75 + r(100 + i) * 0.75), t = (r(110 + i) - 0.5) * 0.12, c = Math.cos(t), o = Math.sin(t), d = on ? 0.072 : 0.036 + i * 0.001, P = (e, f) => [u + e * c - f * o, y - d, z + e * o + f * c]; if (!on && Math.abs(u) + a > wall) continue; k.quad(P(-a, -b), P(a, -b), P(a, b), P(-a, b), pick(['#ecebe4', '#ecebe4', '#efe6b8', '#e8cdc6', '#cfe0ea'], r(120 + i)), S.paper, undefined, [0, -1, 0]); }
  if (!p.back && r(56) < 0.4) { const x = s * (W + 0.42), v = -deep - 0.25, z = -p.rise - 0.02; k.pole(x, v, z, z + 0.52, 0.17, 0.23, 10, '#9b968c', S.concrete); k.pole(x, v, z + 0.44, z + 0.45, 0.2, 0.0, 10, '#2a2826', S.concrete); }
}
/** Seen from farther away: the same measures and colours without the small things */
function plainly(k, p, g) {
  const { W, lw, deep, R, thick: t, trim, low, w, h, Y, n, rise, sw, stone, leaf } = g, end = deep + (n - 1) * TREAD, y = -Y, m = p.form === F.lobby ? S.stone : S.step; k.box(-lw, -deep, low, lw, 0.02, 0, stone, m, 'ld'); if (n > 1) { k.box(-sw, -end, low, sw, -deep, -rise * 0.55, stone, m, 'ld'); }
  if (p.form === F.vault) { const X = W + 0.08, y0 = -deep - 0.15, P = [[-X, R], [-X * 0.62, R + 0.42], [0, R + 0.52], [X * 0.62, R + 0.42], [X, R]]; for (let i = 0; i < 4; i++) k.quad([P[i][0], y0, P[i][1]], [P[i + 1][0], y0, P[i + 1][1]], [P[i + 1][0], 0, P[i + 1][1]], [P[i][0], 0, P[i][1]], g.film, S.film); }
  else if (p.form === F.hut) { const c = g.brick ? '#8d5a44' : trim, e = g.brick ? S.brick : S.house, X = W + 0.16, y0 = -Y - 0.3; k.box(-W, -Y, low, W, 0.02, R + 0.05, c, e, 'lud').quad([-X, y0, R + 0.02], [X, y0, R + 0.02], [X, 0.02, R + 0.3], [-X, 0.02, R + 0.3], '#8c9193', S.sheet, [[-X, 0], [X, 0], [X, 1.9], [-X, 1.9]]); }
  else if (p.form === F.lobby) { k.box(-W + 0.05, -0.16, low, W - 0.05, 0.02, R + 0.42, stone, S.stone, 'ld').box(-W - 0.1, -deep - 0.15, R, W + 0.1, -0.1, R + t, '#34383b', S.paint, 'l'); }
  else { const X = p.form === F.back ? 0.8 : W + 0.1, y0 = p.form === F.back ? -0.62 : -deep - 0.1, tower = p.form === F.tower; k.box(-X, y0, R, X, 0.02, R + t + (tower ? 0.08 : 0), tower ? trim : CEMENT, tower ? S.house : S.concrete, 'lu').quad([-X, y0, R + t + (tower ? 0.08 : 0.02)], [X, y0, R + t + (tower ? 0.08 : 0.02)], [X, 0.02, R + t + (tower ? 0.08 : 0.02)], [-X, 0.02, R + t + (tower ? 0.08 : 0.02)], FELT, S.concrete); if (p.form === F.pylon || tower) { const q = tower ? 0.34 : 0.16, e = tower ? -deep + 0.5 : 0.02, col = (tower ? g.r(36) : g.r(30)) < 0.5 ? trim : p.wall; for (const s of [-1, 1]) k.box(s < 0 ? -W : W - q, -deep + 0.03, low, s < 0 ? -W + q : W, e, R, col, S.house, 'lud'); } if (p.form === F.post) for (const s of [-1, 1]) k.box(s * (W - 0.08) - 0.045, -deep + 0.05, 0, s * (W - 0.08) + 0.045, -deep + 0.14, R, CEMENT, S.concrete, 'ud'); }
  const d = p.form === F.lobby ? 0.18 : 0.05, X = p.door === D.lobby ? w + 0.1 : w, pane = (z0, z1, m2, c) => k.quad([-X, y - d, z0], [X, y - d, z0], [X, y - d, z1], [-X, y - d, z1], c, m2, [[-X, z0], [X, z0], [X, z1], [-X, z1]], [0, -1, 0]); if (p.door === D.open) pane(0, h, S.hall, '#ffffff'); else if (p.door === D.lobby) pane(0.02, h, S.glass, '#ffffff'); else if (p.door === D.glazed) { pane(0.02, 0.8, S.paint, leaf); pane(0.8, h, S.glass, '#ffffff'); } else pane(0.02, h, S.paint, leaf);
}
/** Adds one entrance to a kit, near or far */
export function entrance(k, p, near = true, g = measure(p)) { if (near) { stairs(k, p, g); roof(k, p, g); door(k, p, g); things(k, p, g); } else plainly(k, p, g); return k; }

/** Where the lamp hangs */
export const lampOf = (p) => { const s = SIZE[p.form], g = measure(p); return p.form === F.tower || p.form === F.lobby ? [0, -s.deep * 0.55, s.roof - 0.15] : [p.back ? 0 : g.side * 0.42, -s.door - 0.12, p.form === F.hut ? s.roof - 0.14 : Math.min(g.h + 0.24, s.roof - 0.09)]; };
/**
 * All entrances of one square in world coordinates: { k: kit, s: for every corner its own number, light of the lamp, open sky (0 to 255), b: number of the building }
 */
export function build(list, near = true) {
  const k = new Kit(), s = [], b = []; for (const p of list) {
    const from = k.v, L = lampOf(p), c = Math.cos(p.a), o = Math.sin(p.a), { half, deep, roof: R } = SIZE[p.form], dark = p.form === F.vault ? 0.86 : 0.66; k.at(p.x, p.y, p.z, p.a); entrance(k, p, near);
    for (let i = from; i < k.v; i++) {
      const X = k.p[i * 3] - p.x, Y = k.p[i * 3 + 1] - p.y, u = X * c + Y * o, v = -X * o + Y * c, z = k.p[i * 3 + 2] - p.z, nx = k.n[i * 4] / 127, ny = k.n[i * 4 + 1] / 127, n = [nx * c + ny * o, -nx * o + ny * c, k.n[i * 4 + 2] / 127], d = [L[0] - u, L[1] - v, L[2] - z], q = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, l = Math.sqrt(q) || 1, face = Math.max((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l, 0);
      const under = Math.abs(u) < half + 0.05 && v > -deep && z < R + 0.02 && z > -0.02, sky = n[2] < -0.5 ? 0.55 : under ? dark + (1 - dark) * Math.min(1, Math.max(0, -v / deep)) ** 2 : 1; s.push(p.seed * 255, p.lamp ? Math.min(255, (255 * (face * 0.85 + 0.15)) / (q * 0.8 + 0.5)) : 0, sky * 255, 0); b.push(p.id);
    }
  } return { k, s, b };
}
/** The large parts of an entrance as plain boxes, for the path traced still: [x0, y0, z0, x1, y1, z1, colour] */
export function boxes(p) {
  const { W, deep, R, thick: t, trim, low, rise, sw, stone, Y, brick, r } = measure(p), o = [[-W, -deep, low, W, 0, 0, stone]], tower = p.form === F.tower; for (let i = 1; i < p.steps; i++) o.push([-sw, -deep - i * TREAD, low, sw, -deep - (i - 1) * TREAD, -(i * rise) / p.steps, stone]);
  if (p.form === F.hut) o.push([-W, -Y, 0, W, 0, R + 0.1, brick ? '#8d5a44' : trim]); else if (p.form === F.lobby) o.push([-W, -deep - 0.15, R, W, 0, R + t, '#34383b']); else if (p.form === F.back) o.push([-0.8, -0.62, R, 0.8, 0, R + t, CEMENT]); else if (p.form !== F.vault) o.push([-W - 0.1, -deep - 0.1, R, W + 0.1, 0, R + t, tower ? trim : CEMENT]);
  if (p.form === F.pylon || tower) for (const s of [-1, 1]) { const q = tower ? 0.34 : 0.16; o.push([s < 0 ? -W : W - q, -deep, low, s < 0 ? -W + q : W, tower ? -deep + 0.5 : 0, R, (tower ? r(36) : r(30)) < 0.5 ? trim : p.wall]); } return o;
}
