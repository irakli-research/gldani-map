// Fifteen public kindergartens of one common Soviet design: two long houses of two storeys side by side, joined by two low passages, so that a court lies in the middle.
// No photograph of their fronts was found. Outlines, the low passages, colours of roofs and walls, patches, canopies and sheds follow satellite pictures of June 2022 (looked at only);
// the rows of twelve windows can be made out there on two of them and are taken for all. Doors, end walls, frames, steps and everything that trees hide are assumed.
// Axes: x along the houses, y across them. Heights are written above the zero of the map.
import { deck } from './hexgarden.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const L = 26.3, W = 6.4, STOREY = 3.3, UP = 2 * STOREY + 0.3, BAYS = 12, HIP = 1.8, HALF = 1.55, PVC = '#e9e8e2', OLD = '#9c8f7f', BASE = '#9b958a', FELT = '#74766f';
/** zero: lowest ground; z: floors of the house on the side of -y and of the other one; c: half the way between their middles; wall, roof: colours; pass: middles of the passages; tin: colour of their roofs;
 *  strips: patches of the roofs [house, from, to, colour]; doors: middles of doors in the outer walls [house, x, width of the canopy]; sheds: [house, outside or towards the court, from, to, depth, colour of the roof] */
const OUT = 1, IN = -1, four = (s) => [-19.7, -6.57, 6.57, 19.7].map((x) => [s, x, 2.6]);
export const KINDERS = {
  twinA: { zero: 58.4, z: [60.2, 61.4], wall: '#d5cabd', roof: ['#5f6466', '#5d6163'], pass: [-9.3, 8.7], tin: '#c4c1ba', doors: four(0), sheds: [[1, OUT, -0.4, 14.6, 1.8, '#7d4540'], [1, IN, -6, 7.4, 3.4, '#979793']] },
  twinB: { zero: 85.8, z: [87.8, 87.8], wall: '#cfc6b7', roof: ['#75736c', '#777872'], pass: [-10.2, 10.2], tin: '#8b8a84', doors: [[0, 19.7, 2.6], [0, -6.57, 2.6], [0, -19.7, 2.6], ...four(1)], sheds: [[0, OUT, 0.4, 6, 2.4, '#b4bec2']] },
  twinC: { zero: 94, z: [95.6, 95.6], wall: '#c6bcad', roof: ['#77756d', '#7a786f'], pass: [-9.2, 9.6], tin: '#cfcfcb', doors: [[0, -6.57, 2.6], [0, -19.7, 2.6], ...four(1)], strips: [[0, 8.8, 25.8, '#d2d0ca'], [0, -25.8, -13.7, '#d6d4ce'], [0, 1.4, 6.6, '#c9c7c1'], [1, 0.4, 25.8, '#5f4a40'], [1, -25.8, -2.4, '#d2d0ca']], sheds: [[0, OUT, 17, 25.6, 3, '#73433f'], [0, OUT, 6, 11, 2.2, '#794542']] },
  twinD: { zero: 84.5, z: [85.6, 86.1], wall: '#cfc08e', roof: ['#75726b', '#737069'], pass: [-9.6, 9.2], tin: '#8b8a84', doors: [[0, 19.2, 7.2], [0, 2.2, 3.8], [0, -5.6, 3.8], [0, -14.5, 7.2], ...four(1)], round: true },
  twinE: { zero: 58.4, z: [59.4, 61.3], wall: '#c9c0b0', roof: ['#77776f', '#75746c'], pass: [-9.6, 10.4], tin: '#b1858a', doors: four(0), sheds: [[1, OUT, -12, 13, 2.4, '#848a88']] },
  twinF: { zero: 73.6, z: [75.9, 76.8], c: 12.8, wall: '#d9c1b6', roof: ['#50585c', '#4e565a'], escape: '#8a4038', pass: [-10.4, 11], tin: '#77797a', doors: [...four(0), ...four(1)] },
  twinG: { zero: 100.6, z: [101.9, 101.9], wall: '#cbc3b7', roof: ['#626b68', '#5f6967'], pass: [-10.2, 10], tin: '#8c918f', doors: [...four(0), ...four(1)] },
  twinH: { zero: 90.1, z: [92.1, 93.1], wall: '#dddcd5', roof: ['#454f50', '#76736a'], pass: [-9.2, 9.1], tin: '#4c5556', doors: [...four(0), ...four(1)], strips: [[1, 3, 25.8, '#3e494b']] },
  twinI: { zero: 45.3, z: [47, 47], wall: '#c7bca9', roof: ['#85796a', '#83807a'], pass: [-10.8, 10.2], tin: '#8b8a84', doors: [...four(0), ...four(1)], strips: [[0, 14, 25.8, '#83705f'], [0, -9, 2, '#836f60']] },
  twinJ: { zero: 52.8, z: [54.4, 54.4], wall: '#d3cec4', roof: ['#74766f', '#70726c'], pass: [-9.8, 9.4], tin: '#a8a7a1', doors: [...four(0), ...four(1)], strips: [[1, -2.4, 13.5, '#494641']] },
  twinK: { zero: 55.3, z: [56.7, 56.7], wall: '#cbbb98', roof: ['#6e6b64', '#75716a'], pass: [-9.4, 9.4], tin: '#8b8a84', doors: [...four(0), ...four(1)], sheds: [[1, IN, 12.2, 18, 4.4, '#84504c'], [1, IN, -7, 3, 3.6, '#aebabd'], [0, OUT, -5.4, -1.4, 2, '#a9b1b3']] },
  twinL: { zero: 63, z: [64.3, 65.1], wall: '#cba84a', roof: ['#5f6367', '#666a6c'], pass: [-10.2, 10.2], tin: '#8b8a84', doors: [...four(0), ...four(1)] },
  twinM: { zero: 80.6, z: [82.1, 83.1], wall: '#c4b8a7', hip: '#8b9691', roof: [FELT, FELT], pass: [-8.6, 8.8], tin: '#8b9691', doors: [[0, -6.57, 2.6], [0, -19.7, 2.6], [1, -6.57, 2.6], [1, 19.7, 2.6]], sheds: [[0, OUT, 5.8, 18.4, 2.4, '#dcdcd8'], [0, OUT, -3.8, 5.7, 2.4, '#53413b'], [1, OUT, 3, 17, 2.2, '#939d98'], [1, IN, -25, -11, 2.4, '#939d98']] },
  twinN: { zero: 91, z: [92.8, 92.8], wall: '#cbbd96', roof: ['#6f7370', '#71746f'], pass: [-9.4, 9.2], tin: '#5b5f5e', doors: [...four(0), ...four(1)] },
  twinO: { zero: 69.9, z: [70.9, 70.9], wall: '#d0c296', roof: ['#7c7a70', '#75746d'], pass: [-9.7, 10.4], tin: '#a5a29a', doors: [...four(0), ...four(1)] }
};
const half = (q) => q.c ?? 15.5, level = (q) => (q.z[0] + q.z[1]) / 2;
/** Height of the roof above the lowest ground at x, y */
export const kinderTop = (q) => (x, y) => { const i = y > 0 ? 1 : 0; return Math.abs(Math.abs(y) - half(q)) < W + 0.1 ? q.z[i] + UP + (q.hip ? HIP * Math.min(1, Math.max(0, (W - Math.abs(Math.abs(y) - half(q))) / W, 0.1)) : 0) - q.zero : level(q) + STOREY + 0.25 - q.zero; };
/** Slab over a door on two thin posts, with straight or round ends */
function canopy(k, x, w, z, round) {
  const d = round ? 2 : 1.5, r = d / 2, P = round ? [[x - w / 2, 0], ...[0, 1, 2, 3, 4, 5, 6].map((i) => { const a = Math.PI + (i * Math.PI) / 12; return [x - w / 2 + r + r * Math.cos(a), -d + r - r * Math.sin(-a) + 0]; }).map(([a, b]) => [a, Math.max(-d, b)])] : [[x - w / 2, 0], [x - w / 2, -d]], R = [...P, ...P.map(([a, b]) => [2 * x - a, b]).reverse()];
  k.block(R.filter((p, i) => { const o = R[(i + 1) % R.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.02; }), z, z + 0.2, round ? '#e6e4dd' : '#d3d0c8', round ? S.plaster : S.concrete, round ? '#e2e0d9' : '#c6c4bd'); for (const s of [-1, 1]) k.pole(x + s * (w / 2 - 0.45), -d + 0.35, z - 3.4, z + 0.02, 0.045, 0.045, 6, '#a9aaa6', S.metal);
}
/** Window of n panes with frames that stand out a little and a sill; without the faces nobody sees, for there are ninety in each building */
function pane(k, x0, z0, x1, z1, n, col) {
  const y = -0.03, f = -0.08, t = 0.06; k.glaze(x0, z0, x1, z1, y, n, 1, '#79858a', S.glass); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0 - t) * i) / n; k.box(x, f, z0, x + t, y, z1, col, S.metal, 'lud'); } for (const z of [z0, z1 - t]) k.box(x0, f, z, x1, y, z + t, col, S.metal, 'lfb'); k.box(x0 - 0.05, f - 0.08, z0 - 0.05, x1 + 0.05, 0, z0, '#c9c6bd', S.metal, 'ld');
}
/** One long wall from a to b, seen from outside; keep: is there room for a window at x on the ground floor; doors: [x, width of the canopy] */
function long(k, q, a, b, F, foot, keep, doors) {
  const l = k.wall(a, b), o = Math.sign(b[0] - a[0]), at = (x) => (x - a[0]) * o, X = (u) => a[0] + o * u, w = l / BAYS; k.sheet(0, foot, l, F, 0, BASE, S.concrete); k.sheet(0, F, l, F + UP, 0, q.wall, S.plaster); k.box(0, -0.04, F + STOREY - 0.14, l, 0, F + STOREY + 0.06, q.pale, S.concrete, 'l'); k.box(0, -0.07, F + UP - 0.2, l, 0, F + UP, q.pale, S.concrete, 'l');
  for (let i = 0; i < BAYS; i++) for (const n of [0, 1]) {
    const m = (i + 0.5) * w, door = !n && doors.find((d) => Math.abs(at(d[0]) - m) < w / 2), g = k.here(m, -0.3); if (!n && !door && !keep(X(m))) continue; const z = Math.max(F + n * STOREY + 0.85, n ? 0 : g + 0.2), top = F + n * STOREY + 2.65;
    if (door) { const s = at(door[0]), f = Math.max(F, g + 0.05), e = k.here(s, -2) + 0.02, c = Math.max(0, Math.min(9, Math.ceil((f - e) / 0.16))); k.window(s - 0.95, f, s + 0.95, f + 2.35, -0.03, { n: 2, sub: 0.36, col: q.old ? OLD : PVC }); if (c) { k.box(s - 1.2, -1.3, foot, s + 1.2, 0, f, '#a9a59b', S.concrete, 'ld'); for (let j = 1; j < c; j++) k.box(s - 1.2, -1.3 - 0.3 * j, foot, s + 1.2, -1.3 - 0.3 * (j - 1), f - 0.16 * j, '#a9a59b', S.concrete, 'ld'); } canopy(k, s, door[1], f + 2.62, q.round); continue; }
    if (top - z > 0.7) pane(k, m - 1.3, z, m + 1.3, top, 3, (i * 7 + n * 3 + q.seed) % 5 ? PVC : OLD);
  }
  for (const u of [0.35, l / 2, l - 0.35]) k.pole(u, -0.09, Math.max(F - 0.2, k.here(u, -0.1)), F + UP - 0.1, 0.05, 0.05, 5, '#b9b8b2', S.metal); k.at();
}
/** End wall: one window on the stairs in each storey */
function end(k, q, a, b, F, foot) { const l = k.wall(a, b), m = l / 2; k.sheet(0, foot, l, F, 0, BASE, S.concrete); k.sheet(0, F, l, F + UP, 0, q.wall, S.plaster); k.box(0, -0.07, F + UP - 0.2, l, 0, F + UP, q.pale, S.concrete, 'l'); for (const n of [0, 1]) { const z = Math.max(F + n * STOREY + 0.85, k.here(m, -0.3) + 0.2); if (F + n * STOREY + 2.65 - z > 0.7) pane(k, m - 0.75, z, m + 0.75, F + n * STOREY + 2.65, 2, PVC); } k.at(); }
/** Iron stairs on the end wall, from the upper storey to the ground: an aerial photograph of March 2025 shows them on both houses of twinF */
function escape(k, a, b, F, col) {
  const l = k.wall(a, b), m = l * 0.36, z = F + STOREY, n = 16, e = k.here(m + 5, -0.7), rise = (z - e) / n, run = 4.3 / n; k.window(m - 0.5, z, m + 0.5, z + 2.1, -0.03, { n: 1, col, glass: col, m: S.metal }); k.box(m - 0.8, -1.3, z - 0.08, m + 0.8, 0, z, col, S.metal);
  for (let i = 1; i < n; i++) k.box(m + 0.8 + (i - 1) * run, -1.25, z - i * rise - 0.04, m + 0.8 + i * run, -0.35, z - i * rise, col, S.metal); for (const y of [-1.27, -0.33]) { k.beam([m + 0.8, y, z - 0.1], [m + 5.1, y, e], 0.05, 0.18, col, S.metal); k.beam([m + 0.8, y, z + 0.95], [m + 5.1, y, e + 1], 0.04, 0.04, col, S.metal); for (const t of [0, 0.5, 1]) k.beam([m + 0.8 + 4.3 * t, y, z + (e - z) * t], [m + 0.8 + 4.3 * t, y, z + (e - z) * t + 1], 0.04, 0.04, col, S.metal); }
  for (const x of [m - 0.75, m + 0.75]) k.box(x - 0.04, -1.28, k.here(x, -1.2) - 0.2, x + 0.04, -1.2, z + 1, col, S.metal, 'd'); k.box(m - 0.8, -1.28, z + 0.95, m + 0.8, -1.24, z + 1, col, S.metal); k.at();
}
/** Low shed against a long wall: walls, a roof that falls away from the house, a door and windows; y: the wall, s: which way it stands out */
function shed(k, y, s, [x0, x1, d, col], F) {
  const g = Math.min(...[x0, x1].flatMap((x) => [k.here(x, y), k.here(x, y + s * d)])) - 0.4, hi = F + 3.05, lo = hi - 0.16 * d, e = y + s * d, R = s > 0 ? [[x1, e], [x0, e]] : [[x0, e], [x1, e]], l = k.wall(...R), n = Math.max(1, Math.round(l / 3)), w = l / n; k.sheet(0, g, l, lo - 0.05, 0, '#b3aca0', S.plaster);
  for (let i = 0; i < n; i++) { const m = (i + 0.5) * w, f = Math.max(F - 0.3, k.here(m, -0.3)); if (i === n >> 1) k.box(m - 0.5, -0.05, f, m + 0.5, 0, Math.min(f + 2, lo - 0.15), '#6b5a4a', S.metal, 'l'); else if (lo - f > 1.9) pane(k, m - 0.8, f + 0.85, m + 0.8, Math.min(f + 2, lo - 0.2), 2, PVC); } k.at();
  for (const x of [x0, x1]) { const o = x === x0 ? -1 : 1, Q = [[x, y, g], [x, e, g], [x, e, lo - 0.05], [x, y, hi - 0.05]]; k.quad(...(o * s > 0 ? Q.reverse() : Q), '#aba497', S.plaster); }
  const A = [[x0 - 0.2, y, hi], [x1 + 0.2, y, hi], [x1 + 0.2, e + s * 0.3, lo], [x0 - 0.2, e + s * 0.3, lo]], uv = [[0, 0], [x1 - x0, 0], [x1 - x0, d], [0, d]]; k.quad(...(s > 0 ? [...A].reverse() : A), col, S.metal, uv); k.quad(...(s > 0 ? A : [...A].reverse()).map(([x, v, z]) => [x, v, z - 0.05]), '#6f6b64', S.metal, uv);
}
export const kinder = (form) => (ground) => {
  const q = { ...KINDERS[form] }, k = opener(TEMKA, q.zero)(ground), c = half(q), foot = q.zero - 0.7; q.seed = form.charCodeAt(4); q.pale = lighter(q.wall);
  for (const i of [0, 1]) {
    const s = i ? 1 : -1, y0 = s * c - W, y1 = s * c + W, F = q.z[i], T = F + UP, sheds = (q.sheds ?? []).filter((d) => d[0] === i), free = (side) => (x) => !sheds.some((d) => d[1] === side && x > d[2] - 1.3 && x < d[3] + 1.3), court = (x) => free(IN)(x) && !q.pass.some((p) => Math.abs(x - p) < HALF + 1.2), yard = q.doors.filter((d) => d[0] === i && free(OUT)(d[1])).map((d) => [d[1], d[2]]), R = [[-L, y0], [L, y0], [L, y1], [-L, y1]];
    const inner = [(q.pass[0] + q.pass[1]) / 2].filter(court).map((x) => [x, 2.6]); long(k, q, R[0], R[1], F, foot, i ? court : free(OUT), i ? inner : yard); long(k, q, R[2], R[3], F, foot, i ? free(OUT) : court, i ? yard : inner); end(k, q, R[1], R[2], F, foot); end(k, q, R[3], R[0], F, foot);
    if (q.escape) escape(k, R[3], R[0], F, q.escape);
    for (const d of sheds) { const out = d[1] === OUT ? s : -s; shed(k, s * c + out * W, out, d.slice(2), F); }
    if (q.hip) { const e = 0.45, a = [-L - e, y0 - e, T], b = [L + e, y0 - e, T], u = [L + e, y1 + e, T], v = [-L - e, y1 + e, T], m = [-L + W, s * c, T + HIP], n = [L - W, s * c, T + HIP], w = 2 * L, h = 6.8; k.quad(a, b, n, m, q.hip, S.slat, [[0, 0], [w, 0], [w - h, h], [h, h]]); k.quad(u, v, m, n, q.hip, S.slat, [[0, 0], [w, 0], [w - h, h], [h, h]]); k.quad(b, u, n, n, q.hip, S.slat, [[0, 0], [13, 0], [6.5, h], [6.5, h]]); k.quad(v, a, m, m, q.hip, S.slat, [[0, 0], [13, 0], [6.5, h], [6.5, h]]); k.quad(v, u, b, a, '#8d8a82', S.plaster); continue; }
    deck(k, R, T, q.roof[i]); for (const [j, a, b, col] of q.strips ?? []) if (j === i) k.flat([[a, y0 + 0.45], [b, y0 + 0.7], [b - 0.3, y1 - 0.6], [a + 0.4, y1 - 0.4]], T - 0.29, col, S.roof);
    for (let j = 0; j < 7; j++) { const x = -22 + j * 7.2 + ((j * 5 + q.seed) % 4) * 0.6, y = s * c + (((j * 3 + q.seed) % 5) - 2) * 1.3; if (j % 3) k.pole(x, y, T - 0.4, T + 0.25, 0.11, 0.11, 6, '#4c4b48', S.metal); else { k.box(x - 0.35, y - 0.35, T - 0.4, x + 0.35, y + 0.35, T + 0.28, '#a19d94', S.concrete, 'd'); k.box(x - 0.45, y - 0.45, T + 0.28, x + 0.45, y + 0.45, T + 0.34, '#7f7c75', S.metal); } }
  }
  // the passages: one storey, a row of windows on both sides
  const z = level(q), t = z + STOREY; for (const p of q.pass) for (const [a, b] of [[[p + HALF, W - c], [p + HALF, c - W]], [[p - HALF, c - W], [p - HALF, W - c]]]) { const l = k.wall(a, b), n = 4, w = l / n; k.sheet(0, foot, l, z, 0, BASE, S.concrete); k.sheet(0, z, l, t, 0, q.wall, S.plaster); k.box(0, -0.06, t - 0.16, l, 0, t, q.pale, S.concrete, 'l'); for (let i = 0; i < n; i++) { const m = (i + 0.5) * w, lo = Math.max(z + 0.85, k.here(m, -0.3) + 0.2); if (z + 2.6 - lo > 0.6) pane(k, m - w * 0.32, lo, m + w * 0.32, z + 2.6, 2, PVC); } k.at(); }
  for (const p of q.pass) k.flat([[p - HALF - 0.12, W - c], [p + HALF + 0.12, W - c], [p + HALF + 0.12, c - W], [p - HALF - 0.12, c - W]], t + 0.03, q.tin, S.roof); return { k };
};
const lighter = (c) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * 0.9 + 28)).toString(16).padStart(2, '0')).join('');
