// The two cemeteries of the board: the long one in the north-west, the end of Gldani's cemetery, and a corner of another beyond the eastern slope. Satellite pictures
// show plots of some three metres, close together and in rows, with pale and dark slabs, low walls and rails, a few roofs on four posts, and trees over the older parts.
// Where they are dense, thin or missing was noted by eye; the direction of the rows was measured. Every single plot is by rule: none stands for a real grave, and no stone bears a name.
import { Kit, M } from './kit.js';
import { hash } from '../util.js';

const U = 6.3, V = 6.8, FORMS = 7, STONE = ['#a79f91', '#97917f', '#bdb8ac', '#74777a', '#37393c', '#8a8274', '#a59c89', '#54575a', '#c9c4b8'], KERB = ['#7f7b70', '#8d8879', '#6b6d6a', '#989284', '#5f625f', '#75735f'], BED = ['#8a8272', '#6d6e62', '#585f42', '#47494a', '#667052', '#5f664c', '#77735f', '#50583f'], RAIL = ['#2b3033', '#3d5a63', '#5d6a5c', '#74787a'], ROOF = ['#6b322b', '#565a5b', '#5a463b'];
/** Direction of the rows, and how much of the ground plots take at a place */
export const YARDS = [
  { box: [-1000, 1284, -811, 1874], a: -0.227, share: (x, y) => (y > 1690 && (x + 905) * 125 + (y - 1870) * 80 > 0 ? 0 : y > 1700 ? 0.62 : y > 1490 ? 0.85 : 0.97) },
  { box: [1179, 162, 1290, 381], a: -0.436, share: (x, y) => (y < 292 && x > 1184 && (x > 1232 || y < 242) ? 0.95 : x > 1262 && y < 350 ? 0.45 : 0) },
];
const pick = (a, h) => a[Math.min(a.length - 1, Math.floor(h * a.length))];
/** The four plots of one form of tile: where, and what stands on them */
export const plots = (f) => Array.from({ length: 4 }, (_, i) => {
  const h = (k) => hash(f * 71 + i * 13 + k * 7 + 3), g = (k) => hash(f * 29 + k * 101 + 17), cu = (g(1) - 0.5) * 1.1, cv = (g(2 + (i % 2)) - 0.5) * 1.3, a = i % 2 ? cu : -U / 2, c = i % 2 ? U / 2 : cu, b = i >> 1 ? cv : -V / 2, e = i >> 1 ? V / 2 : cv, w = c - a - 0.12 - 0.4 * h(1), v = e - b - 0.12 - 0.35 * h(2), x = (a + c) / 2, y = (b + e) / 2, two = w > 2.5 && h(3) > 0.5, s = pick(STONE, h(4)); // four plots of unequal size share a tile
  return { x0: x - w / 2, y0: y - v / 2, x1: x + w / 2, y1: y + v / 2, bed: pick(BED, h(5)), edge: h(6) < 0.62 ? 'wall' : 'rail', wall: pick(KERB, h(7)), rail: pick(RAIL, h(8)), high: 0.14 + 0.3 * h(9), roof: f === 1 && i === 2 ? ROOF[1] : null, slabs: (two ? [-0.62, 0.6] : [(h(10) - 0.5) * 0.9]).map((u, k) => ({ x: x + u, y: y + 0.1, w: 0.7 + 0.2 * h(50 + k), l: Math.min(1.95, v - 0.8), h: 0.16 + 0.22 * h(20 + k), col: k ? pick(STONE, h(11)) : s, stone: 0.85 + 0.75 * h(30 + k), wide: 0.6 + 0.25 * h(40 + k) })) };
});
/** Middles of the tiles in one yard: [x, y, form, turned round]; free(x, y): no way, house or edge there */
export function tiles({ box: [x0, y0, x1, y1], a, share }, free) {
  const c = Math.cos(a), s = Math.sin(a), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, R = Math.hypot(x1 - x0, y1 - y0) / 2, out = [], at = (x, y, u, v) => [x + c * u - s * v, y + s * u + c * v];
  for (let j = Math.ceil(-R / V); j <= R / V; j++) for (let i = Math.ceil(-R / U); i <= R / U; i++) {
    const u = i * U + (hash(j * 17 + 5) - 0.5) * 3, v = j * V + Math.floor(j / 3) * 0.7 + (hash(i * 11 + j * 307) - 0.5) * 0.7, [x, y] = at(mx, my, u, v), h = hash(i * 131 + j * 7919 + 11); if (x < x0 || y < y0 || x > x1 || y > y1 || h > share(x, y)) continue;
    if ([[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].every(([p, q]) => free(...at(x, y, (p * U) / 2, (q * V) / 2)))) out.push([x, y, Math.floor(hash(i * 37 + j * 911) * FORMS), hash(i * 7 + j * 53) < 0.5, a + (hash(i * 59 + j * 23) - 0.5) * 0.12]); }
  return out;
}
/** What the ground map shows of them, so that they are there from any height: [{ ring, col }] */
export function beds(list) {
  const P = Array.from({ length: FORMS }, (_, f) => plots(f)), out = [];
  for (const [x, y, f, back, a] of list) { const q = a + (back ? Math.PI : 0), c = Math.cos(q), s = Math.sin(q), rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([u, v]) => [x + c * u - s * v, y + s * u + c * v]); for (const p of P[f]) { out.push({ ring: rect(p.x0, p.y0, p.x1, p.y1), col: p.roof || p.wall }); if (p.roof) continue; out.push({ ring: rect(p.x0 + 0.16, p.y0 + 0.16, p.x1 - 0.16, p.y1 - 0.16), col: p.bed }); for (const b of p.slabs) out.push({ ring: rect(b.x - b.w / 2, b.y - b.l / 2, b.x + b.w / 2, b.y + b.l / 2 + 0.2), col: b.col }); } }
  return out;
}
export function tile(f) {
  const k = new Kit(), D = -0.7;
  for (const p of plots(f)) { const { x0, y0, x1, y1 } = p, t = 0.13;
    if (p.edge === 'wall') { const z = p.high; k.box(x0, y0, D, x1, y0 + t, z, p.wall, M.matte, 'd').box(x0, y1 - t, D, x1, y1, z, p.wall, M.matte, 'd').box(x0, y0 + t, D, x0 + t, y1 - t, z, p.wall, M.matte, 'drl').box(x1 - t, y0 + t, D, x1, y1 - t, z, p.wall, M.matte, 'drl'); }
    else { const C = p.rail, bar = (a, b, z0, z1) => k.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], C, M.pole), Q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; Q.forEach((a, i) => { const b = Q[(i + 1) % 4], m = (u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; bar(a, b, 0.74, 0.79); bar(a, b, 0.2, 0.24); for (let j = 0; j < 9; j++) bar(m((j + 0.45) / 9), m((j + 0.55) / 9), j % 4 ? 0.2 : D, 0.79); }); }
    k.quad([x0 + t, y0 + t, 0.05], [x1 - t, y0 + t, 0.05], [x1 - t, y1 - t, 0.05], [x0 + t, y1 - t, 0.05], p.bed, M.matte);
    for (const b of p.slabs) { const y = b.y + b.l / 2; k.box(b.x - b.w / 2, b.y - b.l / 2, 0, b.x + b.w / 2, y, b.h, b.col, M.matte, 'd').box(b.x - b.wide / 2, y + 0.04, 0, b.x + b.wide / 2, y + 0.17, b.h + b.stone, b.col, M.matte, 'd'); }
    if (p.roof) { for (const x of [x0 + 0.2, x1 - 0.2]) for (const y of [y0 + 0.2, y1 - 0.2]) k.pole(x, y, D, 2.35, 0.035, 0.035, 4, '#3a3d3f', M.pole); const m = (x0 + x1) / 2; k.quad([x0 - 0.15, y0 - 0.15, 2.3], [m, y0 - 0.15, 2.75], [m, y1 + 0.15, 2.75], [x0 - 0.15, y1 + 0.15, 2.3], p.roof, M.pole).quad([m, y0 - 0.15, 2.75], [x1 + 0.15, y0 - 0.15, 2.3], [x1 + 0.15, y1 + 0.15, 2.3], [m, y1 + 0.15, 2.75], p.roof, M.pole); } }
  return k;
}
/** All tiles of the board: inside the mapped cemeteries, off the ways and clear of houses */
export function cemetery(d) {
  const b = d.bin, rings = []; for (let i = 0, r = 0, k = 0; i < b.a_class.length; i++) for (let j = 0; j < b.a_rings[i]; j++, r++) { if (!j && d.areas[b.a_class[i]] === 'cemetery') rings.push(Array.from({ length: b.a_rn[r] }, (_, n) => [b.a_xy[(k + n) * 2] / 10, b.a_xy[(k + n) * 2 + 1] / 10])); k += b.a_rn[r]; }
  const inn = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }, CELL = 2, busy = new Set(), key = (x, y) => Math.floor((x + 2000) / CELL) * 4096 + Math.floor((y + 2000) / CELL), near = (x, y) => YARDS.some(({ box: q }) => x > q[0] - 9 && y > q[1] - 9 && x < q[2] + 9 && y < q[3] + 9), mark = (x, y, m) => { for (let u = -m; u <= m; u += 1) for (let v = -m; v <= m; v += 1) if (u * u + v * v <= m * m) busy.add(key(x + u, y + v)); };
  for (let i = 0, k = 0; i < b.r_n.length; k += b.r_n[i++]) for (let j = k; j < k + b.r_n[i] - 1; j++) { const [ax, ay, cx, cy] = [0, 1, 2, 3].map((q) => b.r_xy[j * 2 + q] / 10); if (!near(ax, ay) && !near(cx, cy)) continue; const n = Math.ceil(Math.hypot(cx - ax, cy - ay) / 2); for (let t = 0; t <= n; t++) mark(ax + ((cx - ax) * t) / n, ay + ((cy - ay) * t) / n, (b.r_class[i] & 15) < 5 ? b.r_w[i] / 20 + 0.3 : 0.8); }
  for (let i = 0, r = 0, k = 0; i < b.b_kind.length; i++) for (let j = 0; j < b.b_rings[i]; j++, r++) { const n = b.b_rn[r]; if (!j && near(b.b_xy[k * 2] / 10, b.b_xy[k * 2 + 1] / 10)) { const p = Array.from({ length: n }, (_, m) => [b.b_xy[(k + m) * 2] / 10, b.b_xy[(k + m) * 2 + 1] / 10]), X = p.map((q) => q[0]), Y = p.map((q) => q[1]); for (let x = Math.min(...X); x <= Math.max(...X) + 1; x += 2) for (let y = Math.min(...Y); y <= Math.max(...Y) + 1; y += 2) mark(x, y, 1); } k += n; }
  return YARDS.flatMap((q) => tiles(q, (x, y) => rings.some((r) => inn(r, x, y)) && !busy.has(key(x, y))));
}
export const GRAVES = FORMS;
