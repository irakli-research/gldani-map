// The ground round the buildings of this folder: what is painted there. Laid out by eye; paths in the yard of the church are only like the real ones.
import { WALL } from './church.js';

const line = (P, w) => { const n = P.map((p, i) => { const a = P[Math.max(i - 1, 0)], b = P[Math.min(i + 1, P.length - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)]; }); return [...P.map((p, i) => [p[0] + n[i][0], p[1] + n[i][1]]), ...P.map((p, i) => [p[0] - n[i][0], p[1] - n[i][1]]).reverse()]; };
const bend = (P, n = 8) => P.flatMap((p, i) => { if (i + 1 === P.length) return [p]; const a = P[Math.max(i - 1, 0)], b = P[i + 1], c = P[Math.min(i + 2, P.length - 1)]; return Array.from({ length: n }, (_, j) => { const t = j / n; return [0, 1].map((e) => 0.5 * (2 * p[e] + (b[e] - a[e]) * t + (2 * a[e] - 5 * p[e] + 4 * b[e] - c[e]) * t * t + (3 * p[e] - a[e] - 3 * b[e] + c[e]) * t ** 3)); }); });
const ring = (x, y, r) => Array.from({ length: 25 }, (_, i) => [x + Math.cos(i * 0.2618) * r, y + Math.sin(i * 0.2618) * r]);
/** [surface, outline] in the order in which they are painted; surfaces as in world/ground.js */
export const SURFACES = [
  ['grass', [...WALL.long.map(([x, y]) => [x + 0.3, y]), [-90, -254.4], [-90, -258], [-102, -260], [-103, -321]]],
  ['slabs', [[-107.2, -324.4], [-107, -316], [-101, -314.6], [-96, -321.8], [-98.5, -323.6], [-104, -323.8]]], ['slabs', line(bend([[-101.5, -314], [-97.5, -300.5], [-89, -296], [-83.5, -299], [-82, -304]]), 1.7)], ['slabs', line(bend([[-97.5, -300.5], [-92, -289], [-85, -283.5]]), 1.5)], ['slabs', line(ring(-81, -277.5, 6.2), 1.5)], ['slabs', line(bend([[-76, -273.5], [-71, -270], [-68, -275], [-69, -290], [-78, -301]]), 1.4)],
];
