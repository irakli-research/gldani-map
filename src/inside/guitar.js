// A steel-string guitar: its measures, where its strings and frets are, and its solids. Drawn for this map, after nothing that anybody made.
// Its axes: x along the strings from the saddle to the nut, y across them towards the bass strings, z out of the top. Metres.
import { S } from './kit.js';

export const SCALE = 0.65, DEEP = 0.105;
/** Distance of a fret from the saddle, height and place of string s (6 the lowest, 1 the highest) at x */
export const fret = (n) => SCALE * 2 ** (-n / 12);
export const string = (s, x) => { const k = (s - 3.5) / 2.5, t = x / SCALE; return [x, k * (0.0275 + (0.0185 - 0.0275) * t), 0.0175 + (0.0098 - 0.0175) * t]; };
/** Where a finger presses string s behind fret n */
export const press = (s, n) => string(s, fret(n) + 0.32 * (fret(n - 1) - fret(n)));
/** Half the width of the body along x */
const SIDE = [[-0.2, 0], [-0.197, 0.05], [-0.176, 0.112], [-0.13, 0.166], [-0.062, 0.193], [0.008, 0.183], [0.066, 0.15], [0.114, 0.127], [0.162, 0.13], [0.208, 0.143], [0.25, 0.134], [0.278, 0.098], [0.289, 0.05], [0.291, 0]];
const spline = (P, n) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; for (let j = 0; j < n; j++) { const t = j / n; o.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } } o.push(P.at(-1)); return o; };
export const EDGE = spline(SIDE, 3).map(([x, y]) => [x, Math.max(y, 0)]);
const DARK = '#2a1a13', METAL = '#c9ccce';

/** Adds the guitar to a kit. col: colours of its top, of back and sides */
export function guitar(k, { top = '#c98d4c', wood = '#5b2e1b' } = {}) {
  const n = EDGE.length, ring = (z, s, nz, c, m, i0 = 0) => EDGE.map(([x, y], i) => { const a = EDGE[Math.max(i - 1, 0)], b = EDGE[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, N = nz ? [0, 0, nz] : [-(b[1] - a[1]) / l, (s * (b[0] - a[0])) / l, 0]; return k.vert([x, y * s, z], N, c, m, x + i0, y * s); });
  for (const [z, nz, c, m] of [[0, 1, top, S.top], [-DEEP, -1, wood, S.wood]]) { const A = ring(z, 1, nz, c, m), B = ring(z, -1, nz, c, m); for (let i = 0; i + 1 < n; i++) k.i.push(A[i], B[i], B[i + 1], A[i], B[i + 1], A[i + 1]); }
  for (const s of [1, -1]) for (const [a, b, c, m] of [[-DEEP, -0.006, wood, S.gloss], [-0.006, 0.0004, '#e6d8b8', S.gloss], [-DEEP - 0.0004, -DEEP + 0.005, '#e6d8b8', S.gloss]]) { const A = ring(a, s, 0, c, m), B = ring(b, s, 0, c, m); for (let i = 0; i + 1 < n; i++) k.i.push(A[i], A[i + 1], B[i + 1], A[i], B[i + 1], B[i]); }
  // bridge, saddle, fretboard, nut
  k.box(-0.022, -0.078, 0, 0.012, 0.078, 0.0085, DARK, S.gloss, 'd'); k.box(-0.003, -0.037, 0.008, 0.001, 0.037, 0.0165, '#efe9d8', S.gloss, 'd'); for (let s = 1; s < 7; s++) k.box(-0.0145, string(s, 0)[1] - 0.0028, 0.008, -0.009, string(s, 0)[1] + 0.0028, 0.013, '#efe9d8', S.gloss, 'd');
  const w = (x) => 0.0275 + (0.0215 - 0.0275) * ((x - 0.2) / (SCALE - 0.2)), X = [0.205, 0.291, 0.42, 0.54, SCALE]; for (let i = 0; i + 1 < X.length; i++) { const [a, b] = [X[i], X[i + 1]], q = w(a), r = w(b); k.quad([a, -q, 0.0062], [b, -r, 0.0062], [b, r, 0.0062], [a, q, 0.0062], DARK, S.gloss); for (const s of [1, -1]) k.quad([a, s * q, 0], [b, s * r, 0], [b, s * r, 0.0062], [a, s * q, 0.0062], DARK, S.gloss); }
  for (let f = 1; f < 20; f++) { const x = fret(f), q = w(x); if (x > 0.21) k.box(x - 0.0011, -q, 0.0062, x + 0.0011, q, 0.0073, METAL, S.steel, 'dfb'); } for (const f of [3, 5, 7, 9, 12]) { const x = (fret(f) + fret(f - 1)) / 2; k.box(x - 0.003, -0.003, 0.0062, x + 0.003, 0.003, 0.0065, '#e9e4d6', S.gloss, 'dlrfb'); }
  k.box(SCALE, -0.0215, 0, SCALE + 0.004, 0.0215, 0.0092, '#efe9d8', S.gloss);
  // the neck: half round behind the fretboard, with a heel at the body
  const M = 7, row = (x, d, s = 0) => Array.from({ length: M }, (_, j) => { const a = (j / (M - 1)) * Math.PI, q = w(Math.max(x, 0.2)) - s; return k.vert([x, Math.cos(a) * q, -(Math.sin(a) ** 0.8) * d], [0, Math.cos(a), -Math.sin(a)], wood, S.gloss, x, j * 0.01); }); let was = null; for (const [x, d] of [[0.288, 0.092], [0.3, 0.07], [0.318, 0.036], [0.345, 0.0225], [0.5, 0.0205], [0.64, 0.019], [0.655, 0.021]]) { const r = row(x, d); if (was) for (let j = 0; j + 1 < M; j++) k.i.push(was[j], r[j], r[j + 1], was[j], r[j + 1], was[j + 1]); was = r; }
  // head, tilted back, with its pegs
  const t = Math.tan(0.25), H = [[SCALE + 0.004, 0.0225], [0.69, 0.031], [0.76, 0.0355], [0.832, 0.037], [0.842, 0.03]]; const h = (x) => 0.002 - (x - SCALE) * t; for (let i = 0; i + 1 < H.length; i++) { const [a, q] = H[i], [b, r] = H[i + 1], A = h(a), B = h(b), T = 0.015; k.quad([a, -q, A], [b, -r, B], [b, r, B], [a, q, A], '#4a2b1a', S.gloss); k.quad([a, q, A - T], [b, r, B - T], [b, -r, B - T], [a, -q, A - T], wood, S.gloss); for (const s of [1, -1]) k.quad([a, s * q, A - T], [b, s * r, B - T], [b, s * r, B], [a, s * q, A], wood, S.gloss); } k.quad([0.842, -0.03, h(0.842) - 0.015], [0.842, 0.03, h(0.842) - 0.015], [0.842, 0.03, h(0.842)], [0.842, -0.03, h(0.842)], wood, S.gloss);
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, x = 0.705 + (i % 3) * 0.045, y = s * 0.0245; k.tube([[x, y, h(x)], [x, y, h(x) + 0.013]], 0.0032, 6, METAL, S.steel); k.tube([[x, s * 0.034, h(x) - 0.008], [x, s * 0.05, h(x) - 0.008]], 0.0026, 5, METAL, S.steel); k.box(x - 0.008, s > 0 ? 0.05 : -0.062, h(x) - 0.012, x + 0.008, s > 0 ? 0.062 : -0.05, h(x) - 0.004, METAL, S.steel); }
  // strings, on to their pegs
  for (let s = 1; s < 7; s++) { const r = 0.00028 + 0.00011 * s, c = s > 3 ? '#b98a56' : '#d6d8da', a = string(s, 0), b = string(s, SCALE), i = s > 3 ? 6 - s : s - 1, x = 0.705 + (i % 3) * 0.045, y = (s > 3 ? 1 : -1) * 0.0245; k.tube([a, b], r, 3, c, S.steel); k.tube([b, [x, y, h(x) + 0.006]], r, 3, c, S.steel); } return k;
}
