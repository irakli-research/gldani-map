// Three paved islands at the crossing by the metro, where Vekua street parts: the large one that runs out in a point, a narrow one beside it with a way for people on
// foot between the two, and the one that parts the lanes of the side street. High kerbs of concrete, inside them rows of pale sawn slabs with dark split stones between
// them, never in a strict order, earth and weeds in the joints, dry and green grass over the middle of the large one. After ten street photographs of June 2024
// (KartaView, CC BY-SA 4.0), good to about half a metre in the west and a metre in the east. Assumed: the east end of the third island and where each tuft stands.
// The paving is paint, not a sign: only the lamps of the street light it at night.
import { PAINT, S } from './kit.js';
import { opener } from './parts.js';
import { SOUTH } from './sheet.js';
import { inset, inside } from '../mall/front.js';
import { HIGH, ISLES } from './southplace.js';

export const SPOT = [-6, -1394];
const RIM = 0.24, CONCRETE = ['#b1aba0', '#aca69b', '#b5afa4'], MAT = ['#8f8659', '#7f7c4e', '#98895d', '#6f7345', '#857a52'], ROWS = 10, W = 2.52, H = 2.4, PX = 64;
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, tone = (v, a, b) => `rgb(${Math.round(v + a)},${Math.round(v)},${Math.round(v - b)})`;
/** Rows of slabs and split stones of many widths, two or three pale ones side by side here and there, stains of earth, weeds in the joints */
const stones = (seed) => (c, w, h) => {
  const R = seeded(seed), m = w / W, b = h / ROWS, out = (P, col) => { c.fillStyle = col; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.fill(); }, blot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); }; c.fillStyle = '#6a6150'; c.fillRect(-2, -2, w + 4, h + 4);
  for (let j = 0; j < ROWS; j++) for (let x = -R() * 0.2 * m, pale = R() < 0.7; x < w; ) {
    const l = (0.2 + 0.2 * R()) * m, q = () => 0.4 + R() * 1.3, y = j * b, P = [[x + q(), y + q()], [x + l - q(), y + q()], [x + l - q(), y + b - q()], [x + q(), y + b - q()]], v = R();
    if (pale) out(P, v < 0.2 ? tone(144 + R() * 10, 8, 16) : tone(160 + R() * 18, 8, 18)); else if (v < 0.16) out(P, tone(130 + R() * 12, 8, 17)); else { out(P, tone(102 + R() * 22, 6, 13)); const s = x + l * (0.3 + 0.4 * R()); out([[s, y + 1], [s + 1.1, y + 1], [s + (R() - 0.5) * 5, y + b - 1], [s - 0.6, y + b - 1]], '#6b6252'); }
    x += l; pale = R() < (pale ? 0.62 : 0.86);
  }
  for (let i = 0; i < 26; i++) blot(R() * w, R() * h, (0.08 + 0.26 * R()) * m, `rgba(104,92,70,${(0.05 + 0.11 * R()).toFixed(3)})`);
  for (let i = 0; i < 70; i++) { c.fillStyle = ['#75764c', '#948a5c', '#6a6d45', '#8a7f58'][Math.floor(R() * 4)]; const x = R() * w, y = Math.round(R() * ROWS) * b; c.fillRect(x, y - 1.2, 2 + R() * 7, 1.6 + R() * 1.2); }
};
/** What of a ring lies within the box from 0, 0 to W, H (Sutherland and Hodgman) */
function within(R) {
  for (const [e, lim, s] of [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]]) { const o = []; R.forEach((p, i) => { const q = R[(i + 1) % R.length], a = (p[e] - lim) * s, b = (q[e] - lim) * s; if (a >= 0) o.push(p); if ((a >= 0) !== (b >= 0)) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); R = o; if (R.length < 3) return []; }
  return R;
}
export function metroisles(ground) {
  const k = opener(SOUTH, 0)(ground), up = (x, y) => k.ground(x, y) + HIGH, page = k.page, SETS = [71, 72].map((s) => page.room(`slabs ${s}`, W * PX, H * PX, stones(s)));
  ISLES.forEach(({ ring, a, grass }, n) => {
    const R = ring.map(([x, y]) => [x - SPOT[0], y - SPOT[1]]), long = R.flatMap((p, i) => { const q = R[(i + 1) % R.length], m = Math.max(Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6), 1); return Array.from({ length: m }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]); }), edge = inset(long, 0.05), I = inset(long, RIM);
    long.forEach((p, i) => { const e = (i + 1) % long.length, q = long[e], c = CONCRETE[(i * 7 + n) % 3], [zp, zq] = [up(...p), up(...q)]; // face, bevel, top
      k.quad([...p, zp - 0.4], [...q, zq - 0.4], [...q, zq - 0.05], [...p, zp - 0.05], c, S.concrete); k.quad([...p, zp - 0.05], [...q, zq - 0.05], [...edge[e], zq], [...edge[i], zp], c, S.concrete); k.quad([...edge[i], zp], [...edge[e], zq], [...I[e], zq], [...I[i], zp], c, S.concrete); });
    // the stones, one sheet of them after the other, cut at the kerb
    const C = Math.cos(a), D = Math.sin(a), L = I.map(([x, y]) => [x * C + y * D, y * C - x * D]), lo = [0, 1].map((e) => Math.min(...L.map((p) => p[e]))), hi = [0, 1].map((e) => Math.max(...L.map((p) => p[e]))), pick = seeded(n + 5);
    for (let u = lo[0]; u < hi[0]; u += W) for (let v = lo[1]; v < hi[1]; v += H) { const P = within(L.map(([x, y]) => [x - u, y - v])), set = SETS[pick() < 0.5 ? 0 : 1], [s, , t] = pick() < 0.5 ? set : [set[1], 0, set[3]]; if (P.length < 3) continue; const i0 = k.v; for (const [x, y] of P) { const g = [(x + u) * C - (y + v) * D, (x + u) * D + (y + v) * C]; k.vert([...g, up(...g) - 0.004], [0, 0, 1], PAINT, S.picture, s[0] + ((t[0] - s[0]) * x) / W, s[1] + ((t[1] - s[1]) * y) / H); } for (let i = 1; i + 1 < P.length; i++) k.i.push(i0, i0 + i, i0 + i + 1); }
    // grass: mats that hide the stones in the middle, bare earth and single tufts towards the kerbs
    if (grass) { const r = seeded(33), [ax, ay, bx, by, wide] = grass, len = Math.hypot(bx - ax, by - ay), spot = (more) => { for (;;) { const f = r(), s = (r() + r() - 1) * wide * more * (1 - 0.5 * Math.abs(2 * f - 1)), p = [ax + (bx - ax) * f - ((by - ay) / len) * s - SPOT[0], ay + (by - ay) * f + ((bx - ax) / len) * s - SPOT[1]]; if (inside(lawn, ...p)) return p; } }, lawn = inset(long, RIM + 0.12);
      for (let i = 0; i < 110; i++) { const [x, y] = spot(1.15), w = 0.16 + 0.34 * r(), t = r() * 6.28, z = 0.004 + i * 0.0001, P = Array.from({ length: 11 }, (_, j) => { const q = t + (j * 6.2832) / 11, d = w * (0.55 + 0.6 * r()), e = Math.cos(q) * d * 1.5, f = Math.sin(q) * d; return [x + e * C - f * D, y + e * D + f * C]; }); if (!P.every((p) => inside(lawn, ...p))) continue; const i0 = k.v; for (const p of [[x, y], ...P]) k.vert([...p, up(...p) + z], [0, 0, 1], MAT[i % 5], S.hedge); for (let j = 0; j < 11; j++) k.i.push(i0, i0 + 1 + j, i0 + 1 + ((j + 1) % 11)); }
      for (let i = 0; i < 180; i++) { const [x, y] = spot(1.3), w = 0.04 + 0.13 * r() ** 2, t = r() * 6.28, z = up(x, y) + 0.014 + i * 0.00005; k.flat(Array.from({ length: 7 }, (_, j) => { const q = t + (j * 6.2832) / 7, d = w * (0.5 + 0.7 * r()); return [x + Math.cos(q) * d * 1.5, y + Math.sin(q) * d]; }), z, ['#7a7058', '#77704f', '#6c6749', '#827a5c'][i % 4], S.plain); }
      for (let i = 0; i < 470; i++) { const [x, y] = spot(1.3), z = up(x, y), dry = r() < 0.62, tall = (0.07 + 0.17 * r() ** 2) * (dry ? 1 : 0.8), C = dry ? ['#9c8e5c', '#a89a68', '#8d8152'] : ['#5f6b3a', '#6b7544', '#55613a'], n = 4 + Math.floor(r() * 3); for (let j = 0; j < n; j++) { const a = r() * 6.28, d = 0.05 * r(), e = tall * (0.35 + 0.6 * r()), [u, v] = [x + Math.cos(a) * d, y + Math.sin(a) * d], w = 0.012 + 0.016 * r(), s = a + 1.57; k.vert([u - Math.cos(s) * w, v - Math.sin(s) * w, z], [0, 0, 1], C[j % 3], S.plain); k.vert([u + Math.cos(s) * w, v + Math.sin(s) * w, z], [0, 0, 1], C[j % 3], S.plain); const t = k.vert([u + Math.cos(a) * e * 0.6, v + Math.sin(a) * e * 0.6, z + tall * (0.7 + 0.3 * r())], [0, 0, 1], C[(j + 1) % 3], S.plain); k.i.push(t - 2, t - 1, t); } } }
  });
  return { k };
}
