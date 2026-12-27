// The ground round the buildings of this folder: what is painted there. Laid out by eye; paths in the yard of the church are only like the real ones.
import { pip } from '../data.js';
import { WALL } from './church.js';
import { MALL, PLAN } from './gldanimall.js';

const line = (P, w) => { const n = P.map((p, i) => { const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]; }); return [...P.map((p, i) => [p[0] + n[i][0], p[1] + n[i][1]]), ...P.map((p, i) => [p[0] - n[i][0], p[1] - n[i][1]]).reverse()]; };
const bend = (P, n = 8) => P.flatMap((p, i) => { if (i + 1 === P.length) return [p]; const a = P[Math.max(i - 1, 0)], b = P[i + 1], c = P[Math.min(i + 2, P.length - 1)]; return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((e) => 0.5 * (2 * p[e] + (b[e] - a[e]) * t + (2 * a[e] - 5 * p[e] + 4 * b[e] - c[e]) * t * t + (3 * p[e] - a[e] - 3 * b[e] + c[e]) * t ** 3)); }); });
const ring = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * 0.2618) * r, y + Math.sin(i * 0.2618) * r]);
/** [surface, outline] in the order in which they are painted; surfaces as in world/ground.js */
export const SURFACES = [
  ['grass', [...WALL.long.map(([x, y]) => [x + 0.3, y]), [-90, -254.4], [-90, -258], [-102, -260], [-103, -321]]],
  ['slabs', [[-107.2, -324.4], [-107, -316], [-101, -314.6], [-96, -321.8], [-98.5, -323.6], [-104, -323.8]]], ['slabs', line(bend([[-101.5, -314], [-97.5, -300.5], [-89, -296], [-83.5, -299], [-82, -304]]), 1.7)], ['slabs', line(bend([[-97.5, -300.5], [-92, -289], [-85, -283.5]]), 1.5)], ['slabs', line(ring(-81, -277.5, 6.2), 1.5)], ['slabs', line(bend([[-76, -273.5], [-71, -270], [-68, -275], [-69, -290], [-78, -301]]), 1.4)],
];

/** Where street photographs show no plot walls although the map draws some by rule: boxes [x0, y0, x1, y1] */
const OPEN = [[-121, -1326, -54, -1285], [-68, -1293, -18, -1273.7], [-21, -1130, -18.5, -1105]];
/** Where furniture would stand inside the buildings of this folder or in their doors: the mall's north side, Eurasia, the way out of the car park, the hut */
const SHUT = [[-114.5, -1356, -90, -1324], [-117.6, -1289, -65.2, -1251.9], [-116.6, -1302.2, -93.4, -1295.4], [-114.9, -1308.5, -111, -1301.7]], MALLS = [PLAN.map(([u, v]) => [MALL.x + u * Math.cos(MALL.a) - v * Math.sin(MALL.a), MALL.y + u * Math.sin(MALL.a) + v * Math.cos(MALL.a)])];
/** Takes away walls and posts that the photographs do not show there */
export function clear(st) {
  const B = st.bin, on = (L, x, y) => L.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);
  for (let i = 0, v = 0; i < B.w_k.length; v += B.w_n[i++]) { let n = 0; for (let j = v; j < v + B.w_n[i]; j++) n += on(OPEN, st.w_xy[j * 2], st.w_xy[j * 2 + 1]); if (n === B.w_n[i]) for (let j = v; j < v + n; j++) { st.w_xy[j * 2] = -999; st.w_xy[j * 2 + 1] = -1759; } }
  const keep = Array.from(B.f_k.keys()).filter((i) => { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1]; return !on(SHUT, x, y) && !MALLS.some((R) => pip(R, x, y)); }); st.f_xy = Float32Array.from(keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]])); st.f_a = Float32Array.from(keep.map((i) => st.f_a[i])); for (const f of ['f_k', 'f_h']) B[f] = B[f].constructor.from(keep.map((i) => B[f][i]));
  return st;
}
