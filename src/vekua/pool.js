// The swimming pool of the fifth microdistrict beside the shopping centre, after four photographs; its roofs follow a satellite picture, heights are estimated.
// Axes: from the north-west corner of the map data's outline, x along the front to the south, y away from the street, height above the entrance.
import { Block, S } from './block.js';
import { POOL } from './ground.js';
import { size } from './sheet.js';

const { W, D, b0, b1, out } = POOL;
/** Depth of the block behind the glass front, straight piece before the bow, eaves and ridge of the hall, where the hall ends */
const FRONT = 8.4, STUB = 2.6, TOP = 9.5, EAVE = 8.8, RIDGE = 11.2, HALL = 43.6, LOW = 6.4;
const C = { blue: '#1d859c', yellow: '#e2bf1c', bar: '#17191c', glass: '#8c9ea7', beige: '#d5ccba', white: '#dedfda', letter: '#2456a6' };
/** The bow of the front as a line of n pieces */
export const BOW = (() => { const n = 26, c = b1 - b0, h = out - STUB, R = (c * c) / (8 * h) + h / 2, half = Math.asin(c / 2 / R), m = (b0 + b1) / 2; return { n, R, half, x: m, y: R - out, at: (t, r = 0) => { const a = -half + 2 * half * t; return [m + Math.sin(a) * (R + r), R - out - Math.cos(a) * (R + r)]; } }; })();
/** Heights: footing, panes of the ground floor with their upper row, the narrow yellow band, panes of the first floor, the wide band */
const H = { foot: 0.45, sill: 3.4, band: 4.2, floor: 4.8, head: 7.7, top: TOP };

export function pool(ground) {
  const k = new Block(ground), P = Array.from({ length: BOW.n + 1 }, (_, i) => BOW.at(i / BOW.n)), sweep = (z0, z1, col, m, nz = 1, r = 0) => { for (let i = 0; i < BOW.n; i++) { const [a, b] = [BOW.at(i / BOW.n, r), BOW.at((i + 1) / BOW.n, r)], glass = m !== S.gloss, o = 16 * ++k.no; k.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, m, glass ? [[o, 0], [o + 1, 0], [o + 1, nz], [o, nz]] : [[i * 2.4, z0 + 0.03], [i * 2.4 + 2.4, z0 + 0.03], [i * 2.4 + 2.4, z1 + 0.03], [i * 2.4, z1 + 0.03]]); } };
  k.at(); sweep(-2, H.foot, C.blue, S.gloss, 1, 0.05); sweep(H.foot, H.sill, C.glass, S.clear); sweep(H.sill, H.band, C.glass, S.clear); sweep(H.band, H.floor, C.yellow, S.gloss, 1, 0.06); sweep(H.floor, H.head, C.glass, S.clear); sweep(H.head, H.top, C.yellow, S.gloss, 1, 0.14);
  P.forEach((_, i) => { const q = BOW.at(i / BOW.n, 0.05); k.pole(q[0], q[1], 0.05, H.head, 0.04, 0.04, 4, C.bar, S.metal); });
  k.flat([...P, [b1, 0], [b0, 0]], TOP - 0.55, '#a8a59c', S.roof); { const I = Array.from({ length: BOW.n + 1 }, (_, i) => BOW.at(i / BOW.n, -0.2)); for (let i = 0; i < BOW.n; i++) { k.quad([...BOW.at(i / BOW.n, 0.14), TOP], [...BOW.at((i + 1) / BOW.n, 0.14), TOP], [...I[i + 1], TOP], [...I[i], TOP], '#d9c13c', S.metal); k.quad([...I[i + 1], TOP - 0.55], [...I[i], TOP - 0.55], [...I[i], TOP], [...I[i + 1], TOP], C.white, S.plain); } }
  // letters and the round emblem along the bow
  const bend = (name, s0, z, col, { k: s = 1, m = S.letter } = {}) => { const [w, h] = size(name).map((v) => v * s), uv = k.tile(name), n = Math.max(2, Math.round(w / 0.45)), L = 2 * BOW.half * BOW.R, q = (i, r) => BOW.at((s0 + (w * i) / n) / L, r), u = (i) => uv[0][0] + ((uv[1][0] - uv[0][0]) * i) / n; for (const [r, c] of m === S.letter ? [[0.18, '#1a3564'], [0.22, '#1a3564'], [0.27, col]] : [[0.24, col]]) for (let i = 0; i < n; i++) k.quad([...q(i, r), z], [...q(i + 1, r), z], [...q(i + 1, r), z + h], [...q(i, r), z + h], c, m, [[u(i), uv[0][1]], [u(i + 1), uv[0][1]], [u(i + 1), uv[2][1]], [u(i), uv[2][1]]]); };
  { const s = 8.2, z = H.head + 0.36; bend('satsurao', s, z, C.letter); bend('wave', s + 11, z - 0.2, '#ffffff', { m: S.picture }); bend('auzi', s + 13.3, z, C.letter); }
  // the turquoise block on both sides of the bow and behind it
  const block = (A, B, z1 = TOP, cut = []) => { const L = k.wall(A, B); k.poly([[0, -2.5], [L, -2.5], [L, z1], [0, z1]], 0, C.blue, S.square, cut); return L; }, hole = (a, b, z0, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]];
  { const L = block([0, FRONT], [0, 0], TOP, [[2.2, 5.9], [3.75, 5.9], [2.6, 2], [3.7, 2]].map(([x, z]) => hole(FRONT - x - 2.4, FRONT - x - 1.7, z, z + 0.52))); for (const [x, z] of [[2.2, 5.9], [3.75, 5.9], [2.6, 2], [3.7, 2]]) k.glaze(L - x - 2.4, z, L - x - 1.7, z + 0.52, 0.18, 1, 1, C.glass, S.clear); }
  block([0, 0], [b0, 0]); k.sign('paper', 0.55, 1.75, -0.03, '#ffffff', { m: S.picture, k: 1.25 }); k.sign('paper', 1.4, 1.6, -0.03, '#ffffff', { m: S.picture, k: 1.6 }); k.box(0.35, -0.04, 2.65, 0.8, -0.01, 2.9, '#1c55a8', S.gloss);
  // the piece with the door looks along the front to the north
  { const d = [0.35, 2.3]; block([b0, 0], [b0, -STUB - 0.05], TOP, [hole(...d, -0.05, 2.75)]); k.deep(1); k.glaze(d[0], 0, d[1], 2.75, 0.35, 2, 1, C.glass, S.clear); for (const x of d) k.side(0, 0, 0.35, 2.75, x, C.blue, S.plain); k.quad([d[0], 0.35, 2.75], [d[1], 0.35, 2.75], [d[1], 0, 2.75], [d[0], 0, 2.75], C.blue, S.plain); k.deep(0); for (const x of [1.2, 1.45]) k.box(x - 0.02, 0.26, 0.9, x + 0.02, 0.32, 1.4, '#c9ccce', S.metal); }
  block([b1, -STUB - 0.05], [b1, 0]); block([b1, 0], [W, 0]); block([W, 0], [W, FRONT]); k.at(); k.box(-0.1, -2.9, -1.4, b0 - 0.02, -0.02, -0.02, '#a8a59d', S.concrete, 'd'); k.box(-0.5, -3.3, -1.4, b0 - 0.02, -2.9, -0.17, '#a09d95', S.concrete, 'd'); k.box(-0.5, -2.9, -1.4, -0.1, -0.02, -0.17, '#a09d95', S.concrete, 'd');
  k.flat([[0, 0], [W, 0], [W, FRONT], [0, FRONT]], TOP - 0.7, '#9d9b93', S.roof); for (const [a, b] of [[[0, 0], [b0, 0]], [[b1, 0], [W, 0]], [[W, 0], [W, FRONT]], [[0, FRONT], [0, 0]]]) { const L = k.wall(a, b); k.box(-0.03, -0.03, TOP - 0.7, L + 0.03, 0.22, TOP + 0.03, '#278ca2', S.metal, 'd'); }
  // the hall with a gable at each end, strips of windows along both sides
  const side = (A, B, win) => { const L = k.wall(A, B), z = win ? [3.9, 6.9] : null, a = 1.2, b = L - 1.2; k.poly([[0, -3.5], [L, -3.5], [L, EAVE], [0, EAVE]], 0, C.blue, S.square, z ? [hole(a, b, ...z)] : []); if (z) { k.glaze(a, z[0], b, z[1], 0.14, Math.round((b - a) / 1.25), 2, C.glass, S.clear); k.box(a, 0, z[0] - 0.05, b, 0.14, z[0], C.bar, S.metal); } return L; };
  side([0, HALL], [0, FRONT], true); side([W, FRONT], [W, HALL], true); const gable = (y, t) => { const L = k.wall(...(t ? [[W, y], [0, y]] : [[0, y], [W, y]])); k.poly([[0, t ? -3.5 : TOP - 1], [L, t ? -3.5 : TOP - 1], [L, EAVE], [L / 2, RIDGE - 0.05], [0, EAVE]], 0, t ? C.white : C.beige, S.tall); }; gable(FRONT, false); gable(HALL, true);
  k.at(); const m = W / 2, o = 0.35, dz = ((RIDGE - EAVE) / m) * o; for (const s of [0, 1]) { const x = s ? W + o : -o, z = EAVE - dz + 0.06; k.quad(...(s ? [[m, FRONT - 0.15, RIDGE + 0.06], [x, FRONT - 0.15, z], [x, HALL + 0.3, z], [m, HALL + 0.3, RIDGE + 0.06]] : [[x, FRONT - 0.15, z], [m, FRONT - 0.15, RIDGE + 0.06], [m, HALL + 0.3, RIDGE + 0.06], [x, HALL + 0.3, z]]), C.beige, S.rib, s ? [[0, 0], [0, m], [HALL - FRONT, m], [HALL - FRONT, 0]] : [[0, m], [0, 0], [HALL - FRONT, 0], [HALL - FRONT, m]]); k.box(s ? x : x - 0.12, FRONT - 0.1, z - 0.16, s ? x + 0.12 : x, HALL + 0.3, z + 0.02, '#c9c9c3', S.metal); } k.tube([[m, FRONT - 0.15, RIDGE + 0.08], [m, HALL + 0.3, RIDGE + 0.08]], 0.12, 5, C.white, S.metal);
  // low rooms at the back
  for (const [A, B] of [[[0, D], [0, HALL]], [[W, HALL], [W, D]], [[W, D], [0, D]]]) { const L = k.wall(A, B); k.sheet(0, -3.5, L, LOW, 0, L > 20 ? C.white : C.blue, L > 20 ? S.long : S.square); k.box(-0.02, -0.04, LOW - 0.25, L + 0.02, 0.25, LOW + 0.05, C.white, S.metal); } k.at(); k.flat([[0, HALL], [W, HALL], [W, D], [0, D]], LOW - 0.35, '#a19e94', S.roof); k.box(3, HALL + 6, LOW - 0.35, W, HALL + 6.4, LOW + 0.1, C.white, S.metal, 'd');
  for (const [x, y, w, d, h, f] of [[9, 3.6, 2.4, 1.3, 1.5, 2], [16, 5, 3.2, 1.6, 1.8, 3], [23.5, 3.2, 2.2, 1.3, 1.4, 2]]) k.unit(x, y, TOP - 0.7, w, d, h, 0, f); for (const [x, y, w, d, h, f] of [[6, HALL + 3, 2.6, 1.6, 1.6, 2], [13, HALL + 9.5, 3, 1.6, 1.7, 2], [22, HALL + 3.2, 2.2, 1.4, 1.5, 2]]) k.unit(x, y, LOW - 0.35, w, d, h, 0, f);
  yard(k); k.at(); return { k, g: null };
}

/** The way in from the street: barrier, black posts, four blue ones. Places in the axes of the building */
export const GATE = [-5.6, -27.2], BLACK = [[-7.6, -27.6], [-7.4, -25.4], [-3.4, -26], [-3.2, -22.6], [-3, -19.2]], BLUE = [[1.4, -27.6], [2.7, -28.2], [4, -28.8], [5.3, -29.4]];
function yard(k) {
  const g = k.ground; { const [x, y] = GATE, z = g(x, y); k.at(x, y, z, -0.42); k.box(-0.18, -0.17, -0.1, 0.18, 0.17, 1.05, '#23272a', S.metal, 'd'); for (let i = 0; i < 9; i++) k.box(-0.15 - (i + 1) * 0.42, -0.25, 0.95, -0.15 - i * 0.42, -0.2, 1.04, i % 2 ? '#d5311f' : '#efefea', S.metal); }
  for (const [P, c, r, h] of [[BLACK, '#1b1d1f', 0.06, 1], [BLUE, '#1f49b0', 0.085, 1.1]]) for (const [x, y] of P) { k.at(x, y, g(x, y)); k.pole(0, 0, -0.1, h, r, r, 10, c, S.metal); k.pole(0, 0, h, h + 0.04, r, r * 0.4, 10, c, S.metal); }
}

export const poolTop = (x, y) => (y < 0 ? (x > b0 && x < b1 && Math.hypot(x - BOW.x, y - BOW.y) < BOW.R + 0.3 ? TOP : 0) : y < FRONT ? TOP : y < HALL ? RIDGE - (Math.abs(x - W / 2) / (W / 2)) * (RIDGE - EAVE) : LOW);
