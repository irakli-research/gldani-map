// Three paved islands at the crossing by the metro, where Vekua street parts: the large one that runs out in a point, a narrow one beside it with a way for people on
// foot between the two, and the one that parts the lanes of the side street. High kerbs of concrete, inside them light sawn slabs and dark split stones laid like a
// chessboard, dry grass in the middle of the large one. After ten street photographs of June 2024 (KartaView, CC BY-SA 4.0), good to about half a metre in the west and
// a metre in the east. Assumed: the east end of the third island and the tufts of grass.
import { S } from './kit.js';
import { opener } from './parts.js';
import { SOUTH } from './sheet.js';
import { inset } from '../mall/front.js';
import { HIGH, ISLES } from './southplace.js';

export const SPOT = [-6, -1394];
const RIM = 0.24, CONCRETE = ['#b1aba0', '#aca69b', '#b5afa4'], STONE = [0.21, 0.3], N = [12, 8], W = STONE[0] * N[0], H = STONE[1] * N[1], PX = 64;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, grey = (v, d) => `rgb(${v + d},${v},${v - d})`;
/** Slabs and pairs of split stones, weeds in some joints */
const stones = (seed) => (c, w, h) => {
  const R = seeded(seed), a = w / N[0], b = h / N[1]; c.fillStyle = '#6f695c'; c.fillRect(-2, -2, w + 4, h + 4);
  for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) { const x = i * a, y = j * b; if ((i + j) % 2) { c.fillStyle = grey(Math.round(154 + R() * 20), 14); c.fillRect(x + 0.7, y + 0.7, a - 1.4, b - 1.4); continue; }
    for (const s of [0, 1]) { c.fillStyle = grey(Math.round(88 + R() * 20), 6); c.fillRect(x + 0.7, y + 0.7 + (s * b) / 2, a - 1.4, b / 2 - 1.2); c.fillStyle = grey(Math.round(108 + R() * 20), 7); c.fillRect(x + 1.5 + R() * 3, y + 2 + (s * b) / 2 + R() * 3, a * 0.5, 1.6); } }
  for (let i = 0; i < 26; i++) { c.fillStyle = R() < 0.5 ? '#75764c' : '#948a5c'; const x = Math.floor(R() * N[0]) * a, y = Math.floor(R() * N[1]) * b; R() < 0.5 ? c.fillRect(x - 1, y + R() * 6, 2, 4 + R() * 9) : c.fillRect(x + R() * 5, y - 1, 3 + R() * 7, 2); }
};
/** What of a ring lies within the box from 0, 0 to W, H (Sutherland and Hodgman) */
function within(R) {
  for (const [e, lim, s] of [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]]) { const o = []; R.forEach((p, i) => { const q = R[(i + 1) % R.length], a = (p[e] - lim) * s, b = (q[e] - lim) * s; if (a >= 0) o.push(p); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); R = o; if (R.length < 3) return []; }
  return R;
}
export function metroisles(ground) {
  const k = opener(SOUTH, 0)(ground), up = (x, y) => k.ground(x, y) + HIGH, page = k.page, SETS = [71, 72].map((s) => page.room(`chess ${s}`, W * PX, H * PX, stones(s)));
  ISLES.forEach(({ ring, a, grass }, n) => {
    const R = ring.map(([x, y]) => [x - SPOT[0], y - SPOT[1]]), long = R.flatMap((p, i) => { const q = R[(i + 1) % R.length], m = Math.max(Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6), 1); return Array.from({ length: m }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]); }), edge = inset(long, 0.05), I = inset(long, RIM);
    long.forEach((p, i) => { const e = (i + 1) % long.length, q = long[e], c = CONCRETE[(i * 7 + n) % 3], [zp, zq] = [up(...p), up(...q)]; // face, bevel, top
      k.quad([...p, zp - 0.4], [...q, zq - 0.4], [...q, zq - 0.05], [...p, zp - 0.05], c, S.concrete); k.quad([...p, zp - 0.05], [...q, zq - 0.05], [...edge[e], zq], [...edge[i], zp], c, S.concrete); k.quad([...edge[i], zp], [...edge[e], zq], [...I[e], zq], [...I[i], zp], c, S.concrete); });
    // the stones, one sheet of them after the other, cut at the kerb
    const C = Math.cos(a), D = Math.sin(a), L = I.map(([x, y]) => [x * C + y * D, y * C - x * D]), lo = [0, 1].map((e) => Math.min(...L.map((p) => p[e]))), hi = [0, 1].map((e) => Math.max(...L.map((p) => p[e]))), pick = seeded(n + 5);
    for (let u = lo[0]; u < hi[0]; u += W) for (let v = lo[1]; v < hi[1]; v += H) { const P = within(L.map(([x, y]) => [x - u, y - v])), [s, , t] = SETS[pick() < 0.5 ? 0 : 1]; if (P.length < 3) continue; const i0 = k.v; for (const [x, y] of P) { const g = [(x + u) * C - (y + v) * D, (x + u) * D + (y + v) * C]; k.vert([...g, up(...g) - 0.004], [0, 0, 1], '#ffffff', S.picture, s[0] + ((t[0] - s[0]) * x) / W, s[1] + ((t[1] - s[1]) * y) / H); } for (let i = 1; i + 1 < P.length; i++) k.i.push(i0, i0 + i, i0 + i + 1); }
    // dry grass over them
    if (grass) { const r = seeded(33), [ax, ay, bx, by, wide] = grass, len = Math.hypot(bx - ax, by - ay); for (let i = 0; i < 420; i++) { const f = r(), s = (r() + r() - 1) * wide * (1 - 0.5 * Math.abs(2 * f - 1)), x = ax + (bx - ax) * f - ((by - ay) / len) * s - SPOT[0], y = ay + (by - ay) * f + ((bx - ax) / len) * s - SPOT[1], w = 0.05 + 0.15 * r() ** 2, t = r() * 6.28, m = 6, z = up(x, y) + 0.004 + i * 0.00005; k.flat(Array.from({ length: m }, (_, j) => { const q = t + (j * 6.2832) / m, d = w * (0.55 + 0.6 * r()); return [x + Math.cos(q) * d * 1.5, y + Math.sin(q) * d]; }), z, ['#857d60', '#777254', '#686a49', '#8d8468'][i % 4], S.plain); } }
  });
  return { k };
}
