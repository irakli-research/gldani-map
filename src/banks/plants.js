// What grows and stands on the banks beside the avenues, after the same street photographs as the banks themselves: which kinds of tree, how tall and how dense.
// The single trees within a stretch are placed by rule. Farther back the trees that satellites saw stay as they are.
import { hash } from '../util.js';
import { pip } from '../data.js';
import { BANKS, ROW, foot, form, share } from './place.js';

/** Letters for the kinds of world/trees.js: [number there, share of the height that the crown is wide to one side, factor by which that file makes this kind taller] */
export const KIND = { B: [0, 0.36, 1.5], P: [1, 0.13, 1.25], N: [2, 0.3, 1.5], C: [3, 0.11, 1.6], S: [5, 0.62, 1], E: [6, 0.5, 1], L: [7, 0.42, 1.2], D: [8, 0.33, 1], F: [4, 0.42, 1.2] };
/** Stretches: line of the foot, y from and to, metres behind the foot from and to, metres between trees, kinds as often as they are named, height from and to */
export const GROVES = [
  ['west', -1058, -1027, 1.2, 9.5, 5.4, 'BBBN', 15, 20], ['west', -1026, -958, 2, 17, 4.3, 'BBBBBBN', 9, 14],
  ['west', -882, -863, 6, 14, 5, 'NBL', 6, 12], ['west', -842, -803, 4, 17, 4.6, 'BBBS', 6, 9.5], ['west', -802, -778, 11, 18, 5.4, 'BN', 5, 8], ['west', -774, -736, 3, 17, 4.7, 'BBBN', 7, 12], ['west', -735, -692, 3.5, 17, 4.3, 'BBBBBD', 7, 13], ['west', -691, -671, 8, 17, 5, 'BS', 4, 8],
  ['west', -649, -606, 5, 17, 4.6, 'BBBS', 4.5, 9], ['west', -604, -577, 7, 14, 6, 'BBP', 10, 16],
  ['west', -527, -456, 5, 16, 5, 'NNNDB', 9, 14.5], ['west', -526, -460, 2.5, 5, 7, 'BN', 4, 6], ['west', -455, -421, 3, 15, 4.3, 'FNBFDB', 5.5, 10.5],
  ['west', -317, -262, 1.6, 15, 4.3, 'BBBBNB', 6.5, 12.5], ['west', -262, -251, 1.5, 12, 3.6, 'BSSB', 3, 7.5], ['west', -251, -237, 3.6, 16, 4.2, 'BBBBS', 7, 11], ['west', -237, -193, 1.6, 17, 4.2, 'BBBBBS', 7, 11],
  ['bend', -84.5, -78, 1.2, 7, 3, 'BL', 5, 8], ['bend', -78, -66, 1.2, 8, 3.6, 'BBN', 6, 9], ['bend', -66, -52, 0.9, 5, 3, 'NBS', 2.5, 5.5], ['bend', -52, -28, 0.9, 4, 3.2, 'SBS', 4, 6], ['bend', -28, 5, 1.3, 9, 4.2, 'BBBL', 6, 8.5],
  ['inner', -985, -782, 0.7, 1.4, 7.6, 'B', 14, 18.5], ['inner', -728, -692, 1, 3, 3.6, 'SSB', 1.6, 3.4], ['inner', -689, -640, 1.5, 9, 6, 'SBSB', 2.5, 6], ['inner', -640, -566, 2.5, 10, 7.4, 'DDDDN', 12, 16.5], ['inner', -304, -258, 0, 0.9, 2.5, 'C', 10.5, 14],
  ['east', -847, -760, 2, 17, 4.4, 'BBBBNS', 8, 14], ['east', -757, -696, 3, 15, 4.5, 'NNBNF', 7.5, 13], ['east', -647, -621, 2, 13, 4.5, 'BFN', 5.5, 12], ['east', -620, -561, 4, 11, 6.2, 'BBE', 3.6, 7.5], ['east', -560, -519, 2, 14, 4.6, 'NNB', 9, 13.5], ['east', -512, -449, 3, 13, 4.8, 'NNNB', 7, 11.5],
  ['middle', -688, -606, 4, 13, 7.6, 'DDDDN', 11, 15.5], ['middle', -604, -578, 2, 7, 3.6, 'SSN', 1.6, 4], ['middle', -534, -434, 3, 10.5, 5.4, 'NNNNB', 7, 11.5],
  // what grows under them: bushes and young trees with leaves down to the grass, close where the photographs show no trunks, behind open grass elsewhere
  ['west', -1056, -960, 3.4, 15, 3.7, 'SEFE', 1.8, 4.2], ['west', -842, -804, 3.4, 15, 3.0, 'SEFE', 1.8, 4.4], ['west', -774, -692, 4.4, 16, 3.1, 'ESEF', 1.8, 4.4], ['west', -649, -606, 4.4, 15, 3.2, 'SEFS', 1.8, 4.4], ['west', -604, -578, 3.4, 13, 3.0, 'SEFE', 1.9, 4.6], ['west', -527, -456, 4.4, 15, 3.5, 'EFES', 1.7, 4], ['west', -453, -422, 3.4, 14, 2.9, 'SEFF', 1.9, 4.6], ['west', -315, -262, 1.6, 14, 2.9, 'SEFE', 1.8, 4.6], ['west', -236, -194, 1.6, 15, 3.0, 'SEFE', 1.8, 4.6],
  ['east', -846, -762, 1.6, 13, 2.8, 'SEFES', 1.9, 4.6], ['east', -756, -697, 3.4, 14, 3.1, 'EEFS', 1.8, 4.2], ['east', -646, -563, 3.4, 13, 3.4, 'SEFE', 1.8, 4.4], ['east', -559, -520, 1.6, 13, 2.9, 'SEFES', 1.9, 4.8], ['east', -511, -450, 1.6, 12, 2.8, 'SEFES', 1.9, 4.8],
];
/** Single trees: [x, y, kind, height] */
const SINGLE = [[-133.4, -322, 'B', 13.5], [-131.6, -335.2, 'B', 11], [-137.5, -582.5, 'B', 16], [-136, -599, 'P', 18], [-135.2, -879.5, 'L', 7.5], [-103.4, -541, 'D', 12], [-96.4, -541.6, 'D', 13], [-99.5, -735, 'D', 14], [-99, -743.5, 'D', 13], [-98.4, -726, 'D', 12.5], [-18.8, -430.4, 'L', 6.5], [-47, -57, 'N', 10], [-47, -40, 'D', 17.5], [-42, -33, 'D', 16.5]];
/** Rows of cypresses round the yard of the church: from, to, metres between them, height from and to */
const ROWS = [[[-101.5, -256.4], [-60.5, -255.8], 2.5, 9, 13], [[-59.6, -258.5], [-60.4, -322], 2.6, 8.5, 13], [[-97, -261], [-70, -259.6], 3.1, 7, 11], [[-64, -262], [-64.6, -312], 3.4, 7, 11], [[-101.8, -262], [-100.2, -300], 3, 8, 12]];
/** Rows of three large bins on wheels in front of the walls: line of the foot, y */
const BINS = [['west', -258], ['west', -491], ['west', -787], ['west', -871], ['west', -998], ['east', -744], ['east', -608], ['east', -533]];

export const join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
/** Trees of the groves as [x, y, kind, height, radius], in metres; free(x, y, r): may something as wide as r stand there? */
export function trees(free) {
  const o = SINGLE.map(([x, y, k, h]) => [x, y, k, h]); GROVES.forEach(([at, y0, y1, t0, t1, gap, kinds, h0, h1], q) => {
    const b = BANKS.find((b) => b.at === at), n = Math.max(Math.round((y1 - y0) / gap), 1), m = Math.max(Math.round((t1 - t0) / gap), 1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const s = q * 7919 + i * 131 + j * 17, y = y0 + ((i + 0.5 + (hash(s) - 0.5) * 0.8) / n) * (y1 - y0), t = t0 + ((j + 0.5 + (hash(s + 1) - 0.5) * 0.9) / m) * (t1 - t0), k = kinds[Math.floor(hash(s + 2) * kinds.length)], h = h0 + (h1 - h0) * hash(s + 3); o.push([foot(b, y) + b.s * t, y, k, k === 'S' ? Math.min(h, 3.2) : k === 'E' ? Math.min(h, 4) : h]); }
  }); ROWS.forEach(([a, b, gap, h0, h1], q) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap); for (let i = 0; i <= n; i++) { const s = q * 613 + i * 37 + 5, t = (i + (hash(s) - 0.5) * 0.3) / n; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 'C', h0 + (h1 - h0) * hash(s + 1)]); } });
  return o.filter(([x, y, k, h]) => free(x, y, k === 'S' ? 0.8 : 0.9)).map(([x, y, k, h], i) => [x, y, KIND[k][0], h / KIND[k][2], (h * KIND[k][1] * (0.88 + 0.24 * hash(i * 23))) / (k === 'S' || k === 'E' ? 1 : 1.22)]);
}
/** Puts trees and bins on and before the banks and takes away what the photographs do not show there: shrubs on the pavement and in the way of stairs, railings along the kerb */
export function plant(st, d) {
  const B = st.bin, near = (x, y, f) => BANKS.some((b) => { if (y < b.y[0] - 1 || y > b.y[1] + 1) return false; const t = (x - foot(b, y)) * b.s; return t > -6 && t < 24 && f(b, t, y); }), zone = (x, y) => GROVES.some(([at, y0, y1, t0, t1]) => { if (y < y0 || y > y1) return false; const b = BANKS.find((b) => b.at === at), t = (x - foot(b, y)) * b.s; return t > Math.min(t0 - 1, 0) - 1 && t < t1 + 0.5; }), stair = (b, t, y) => t < 13 && b.stairs.some((s) => Math.abs((Math.floor((s - d.meta.y0) / ROW) + 0.5) * ROW + d.meta.y0 - y) < 2.1);
  // outlines that no tree may stand in: buildings, streets, paths
  const R = []; { const b = d.bin; for (let i = 0, r = 0, k = 0; i < b.b_rings.length; i++) for (let e = 0; e < b.b_rings[i]; e++, r++) { const n = b.b_rn[r], x = b.b_xy[k * 2] / 10, y = b.b_xy[k * 2 + 1] / 10; if (!e && x > -240 && x < 110 && y > -1130 && y < 30) R.push(Array.from({ length: n }, (_, j) => [b.b_xy[(k + j) * 2] / 10, b.b_xy[(k + j) * 2 + 1] / 10])); k += n; } }
  for (let i = 0, q = 0, v = 0; i < B.s_c.length; i++) for (let e = 0; e < B.s_r[i]; e++, q++) { const n = B.s_rn[q]; if (!e && ['road', 'buslane', 'service', 'parking', 'walk'].includes(st.surf[B.s_c[i]])) { const p = Array.from({ length: n }, (_, j) => [st.s_xy[(v + j) * 2], st.s_xy[(v + j) * 2 + 1]]); if (p.some(([x, y]) => x > -160 && x < 40 && y > -1130 && y < 30)) R.push(p); } v += n; }
  const box = R.map((r) => r.reduce((o, [x, y]) => [Math.min(o[0], x), Math.min(o[1], y), Math.max(o[2], x), Math.max(o[3], y)], [1e9, 1e9, -1e9, -1e9])), inside = (x, y) => R.some((r, i) => x > box[i][0] && x < box[i][2] && y > box[i][1] && y < box[i][3] && pip(r, x, y)), free = (x, y, r) => ![[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inside(x + a, y + b)) && !near(x, y, stair);
  for (let i = 0; i < B.v_k.length; i++) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (zone(x, y) || near(x, y, (b, t, y) => stair(b, t, y) || (form(b, y).wall > 0 && share(b, y) > 0.3 && t < 0.9))) B.v_h[i] = 0; }
  const add = trees(free); st.v_xy = join(st.v_xy, add.flatMap((v) => [v[0], v[1]])); B.v_k = join(B.v_k, add.map((v) => v[2])); B.v_h = join(B.v_h, add.map((v) => Math.round(v[3] * 10))); B.v_r = join(B.v_r, add.map((v) => Math.round(v[4] * 10)));
  const rail = st.furn.indexOf('rail'), kerb = Array.from({ length: 38 }, (_, i) => -331 + i * 2).map((y) => [foot(BANKS.find((b) => b.at === 'inner'), y) - 3.15, y, Math.PI / 2 - 0.0133]) /* railing along the kerb before the church */, bin = st.furn.indexOf('dumpster'), keep = [...B.f_k.keys()].filter((i) => !(B.f_k[i] === rail && near(st.f_xy[i * 2], st.f_xy[i * 2 + 1], (b, t, y) => b.wall > 0 && t < 1))), more = BINS.map(([at, y]) => { const b = BANKS.find((b) => b.at === at); return [foot(b, y) - b.s * 0.75, y, (hash(y * 7) - 0.5) * 0.06]; });
  st.f_xy = Float32Array.from([...keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]), ...[...more, ...kerb].flatMap((m) => [m[0], m[1]])]); st.f_a = Float32Array.from([...keep.map((i) => st.f_a[i]), ...[...more, ...kerb].map((m) => m[2])]); B.f_k = B.f_k.constructor.from([...keep.map((i) => B.f_k[i]), ...more.map(() => bin), ...kerb.map(() => rail)]); B.f_h = B.f_h.constructor.from([...keep.map((i) => B.f_h[i]), ...[...more, ...kerb].map(() => 0)]); return st;
}
