// The way out of the car park under Gldani Mall: a concrete canopy over the ramp beside Khizanishvili street, the slatted hut next to it and what the
// traders keep under tarpaulins along its wall. After street photographs of June 2024 (KartaView) and a panorama of August 2023 (Mapillary, CC BY-SA 4.0);
// how the ramp goes on behind the canopy no photograph shows, there a plain wall and roof are assumed.
// Axes: from the north-west corner, x away from the street, y towards Eurasia, so the building lies below y = 0, height above the pavement.
import { hash } from '../util.js';
import { S, Solo } from './tools.js';

const CONCRETE = '#9f968a', SHADE = '#83776a', TARP = ['#2c62b0', '#2a5aa4', '#3367b4'], LONG = 21.9, WIDE = 4.05, HIGH = 3.55, HUT = 2.55;
/** A pile under a tarpaulin from a to b, w deep and h high, that hangs down in folds */
function pile(k, a, b, y0, y1, h, seed) {
  const u = 6, v = 3, c = TARP[seed % 3], uv = [[0.3, 0.3], [0.9, 0.3], [0.9, 0.9], [0.3, 0.9]], P = (s, t) => { const x = a + ((b - a) * s) / u, y = y0 + ((y1 - y0) * t) / v, r = hash(seed * 71 + s * 13 + t * 5); return [x, y, k.ground(x, y) + h - 0.3 * r - (s % u && t % v ? 0 : 0.12)]; }, m = [(a + b) / 2, (y0 + y1) / 2];
  for (let s = 0; s < u; s++) for (let t = 0; t < v; t++) k.quad(P(s, t), P(s + 1, t), P(s + 1, t + 1), P(s, t + 1), c, S.gloss, uv);
  const low = ([x, y]) => { const r = 0.05 + 0.09 * hash(Math.round(x * 7) + Math.round(y * 11) * 31), l = Math.hypot(x - m[0], y - m[1]), X = x + ((x - m[0]) / l) * r, Y = y + ((y - m[1]) / l) * r; return [X, Y, k.ground(X, Y) + 0.02]; };
  const edge = [...Array.from({ length: u }, (_, s) => [[s, 0], [s + 1, 0]]), ...Array.from({ length: v }, (_, t) => [[u, t], [u, t + 1]]), ...Array.from({ length: u }, (_, s) => [[u - s, v], [u - s - 1, v]]), ...Array.from({ length: v }, (_, t) => [[0, v - t], [0, v - t - 1]])];
  for (const [q, r] of edge) { const A = P(...q), B = P(...r); k.quad(low(A), low(B), B, A, c, S.gloss, uv); }
}
export function ramp(ground) {
  const k = new Solo(ground), g = (x, y) => ground(x, y), b = g(0, -2), W = -WIDE;
  // the canopy: a box that rises towards the street, open below
  const X = [-0.5, 5.6], lo = [b + 2.2, b + 1.85], hi = [b + HIGH, b + 3.2], F = [[X[0], 0.15], [X[0] + 0.35, W - 0.15]];
  const face = (p, q, z) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]); k.quad([...p, z[0]], [...q, z[1]], [...q, z[3]], [...p, z[2]], CONCRETE, S.plaster, [[0, z[0]], [L, z[1]], [L, z[3]], [0, z[2]]]); };
  k.at(); const N = [X[1], 0.15], M = [X[1], W - 0.15]; face(F[0], F[1], [lo[0], lo[0], hi[0], hi[0]]); face(N, F[0], [lo[1], lo[0], hi[1], hi[0]]); face(F[1], M, [lo[0], lo[1], hi[0], hi[1]]); face(M, N, [lo[1], lo[1], hi[1], hi[1]]);
  k.quad([...F[0], hi[0]], [...F[1], hi[0]], [...M, hi[1]], [...N, hi[1]], '#7f786c', S.roof); k.deep(2); k.quad([...F[0], lo[0]], [...F[1], lo[0]], [...M, lo[1]], [...N, lo[1]], SHADE, S.plaster);
  // the opening under it, black, with its piers, a post and a round mirror with an orange rim
  k.sheet(0, 0, 0, 0, 0, SHADE); k.wall([1.9, 0], [1.9, W]); k.sheet(0, b - 0.6, WIDE, lo[0], 0, '#131313', S.plain); k.deep(1); k.box(0, -0.35, b - 0.6, 0.35, 0.02, lo[0], CONCRETE, S.plaster, 'd'); k.box(WIDE - 0.75, -0.35, b - 0.6, WIDE, 0.02, lo[0], CONCRETE, S.plaster, 'd'); k.deep();
  k.at(); k.pole(0.9, -1.5, b - 0.3, lo[0] + 0.1, 0.05, 0.05, 6, '#26282a', S.metal); { k.wall([0.8, 0], [0.8, W]); const c = Array.from({ length: 14 }, (_, i) => [1.35 + Math.cos(i * 0.4488) * 0.34, b + 1.55 + Math.sin(i * 0.4488) * 0.34]), q = c.map(([x, z]) => [1.35 + (x - 1.35) * 0.82, b + 1.55 + (z - b - 1.55) * 0.82]); k.plate(c, 0, 0.05, '#c9552c'); k.poly(q, -0.06, '#4a4f52', S.metal); }
  { const L = k.wall(F[0], F[1]); k.sign('noentry', L * 0.4, lo[0] + 0.38, -0.02, '#ffffff', { m: S.picture, d: 0.03, k: 0.62 }); }
  // the way down behind it: walls and a flat roof
  k.at(); for (const [p, q] of [[[1.9, 0], [1.9, 0]], [[LONG, 0], [1.9, 0]], [[LONG, W], [LONG, 0]], [[1.9, W], [LONG, W]]]) if (p[0] !== q[0] || p[1] !== q[1]) { const L = k.wall(p, q); k.sheet(0, Math.min(g(...p), g(...q)) - 0.6, L, b + 1.95, 0, CONCRETE, S.plaster); }
  k.at(); k.box(X[1] - 0.05, W - 0.12, b + 1.75, LONG + 0.12, 0.12, b + 2, CONCRETE, S.plaster);
  for (const [a, c, h, s] of [[2.6, 5.2, 1.45, 1], [5.5, 9.6, 1.75, 2], [10, 13.4, 1.5, 3]]) pile(k, a, c, 0.35, 2.3, h, s);
  return { k };
}
/** Dark slatted hut under a thin roof */
export function louvre(ground) {
  const k = new Solo(ground), R = [[0, 0], [5.9, 0], [5.9, 3], [0, 3]], z = Math.min(...R.map((p) => ground(...p))) - 0.3;
  R.forEach((A, i) => { const L = k.wall(A, R[(i + 1) % 4]), n = Math.round(L / 0.2); k.sheet(0, z, L, HUT - 0.1, 0.08, '#1b1c1c'); for (let j = 0; j <= n; j++) { const x = (L * j) / n; k.box(x - 0.035, -0.02, z, x + 0.035, 0.07, HUT - 0.1, '#33332f', S.metal, 'dul'); } });
  k.at(); k.box(-0.35, -0.4, HUT - 0.1, 6.25, 3.3, HUT + 0.06, '#4b4640', S.metal); return { k };
}
export const rampTop = (x) => (x < 5.6 ? HIGH - 0.35 : 2), louvreTop = () => HUT;
