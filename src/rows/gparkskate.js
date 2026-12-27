// The skating ground and the spiral in the middle of Gldani park: a bent wall to ride up at either end, a row of waves, two small ramps; beside them a round, raised
// floor whose edge winds inwards as a spiral, with painted buttresses in the south, earth and mint-coloured beams in the east, stairs down to a round basin.
// Places and heights from three aerial photographs (looked at only) by solving for their cameras, good to some 30 cm. The paintings are drawings of our own.
import { MINT, PALE, arc, beside, between, mural, plateau, plot, stakes, wall } from './gparkbits.js';
import { BASIN, COIL as INNER, DECK, RIM as OUTER, YOUNG, curve } from './gparkplace.js';
import { S } from './kit.js';
import { clamp, smooth } from '../util.js';

/** Both lines as smooth bends: two pieces between every two points that were read off */
const RIM = curve(OUTER, 2), COIL = curve(INNER, 2);
const EDGE = '#8ab9aa', FLOOR = '#b3ada3', at0 = plot(-140, 150), mix = (a, b, t) => a + (b - a) * t;
/** Height of the raised floor at a spot: level by the spiral, in the west it runs down to the skating ground */
export const deck = (x, y, ground) => mix(ground + 0.05, Math.max(DECK, ground + 0.06), smooth(-151.5, -139.5, x));
/** Wall that bends in at its foot: the way along its upper edge P, rideable side to the left, height h(share of the way), radius r */
function bowl(k, g, P, h, r, art, col) {
  const n = P.length, H = P.map((p, i) => h(i / (n - 1))), foot = P.map((p) => g(...p)), I = 5, line = (e) => { const Q = P.map((p, i) => { const f = Math.acos(1 - Math.min(H[i] / r, 0.98)), a = f * (1 - e / I); return [r * (Math.sin(f) - Math.sin(a)), r * (1 - Math.cos(a))]; }); return P.map((p, i) => { const q = beside(P, -Q[i][0])[i]; return [...k.P(...q), foot[i] + 0.02 + Q[i][1] * (H[i] / (r * (1 - Math.cos(Math.acos(1 - Math.min(H[i] / r, 0.98))))))]; }); };
  const L = Array.from({ length: I + 1 }, (_, e) => line(e)); for (let e = 0; e < I; e++) between(k, L[e], L[e + 1], ['#aaa49b', '#b1aba2', '#b5afa6', '#b7b1a8', '#b6b0a6'][e]);
  wall(k, P.map((p) => k.P(...p)), 0.24, (i) => foot[i] - 0.3, (i) => foot[i] + H[i] + 0.05, { right: col, top: '#b9c9bd', art });
  for (const i of [0, n - 1]) { const F = L.map((l) => l[i]), low = foot[i] - 0.2; for (let e = 0; e < I; e++) { const [a, b] = [F[e], F[e + 1]], q = [[a[0], a[1], low], [b[0], b[1], low], b, a]; k.quad(...(i ? q.reverse() : q), col, S.plaster); } }
}
/** Small dark drawing on the wall of the spiral: a plant, a bird, a house, a sun, a fish */
function figure(c, x, y, r, i) {
  c.fillStyle = c.strokeStyle = ['#2b3742', '#30505a', '#3a4a42', '#7f5a3c'][i % 4]; c.lineWidth = r * 0.22; const L = (...P) => { c.beginPath(); for (const [a, b] of P) c.lineTo(x + a * r, y + b * r); }, O = (a, b, q) => { c.beginPath(); c.arc(x + a * r, y + b * r, q * r, 0, 6.2832); };
  if (i % 5 === 0) { L([0, 1.1], [0, -0.9]); c.stroke(); for (const s of [-1, 1]) for (const h of [-0.5, 0.2]) { L([0, h + 0.4], [s * 0.7, h - 0.2], [s * 0.2, h - 0.1]); c.fill(); } } else if (i % 5 === 1) { L([-1.1, -0.5], [0, 0.1], [1.1, -0.6], [0.2, 0.7], [-0.2, 0.7]); c.fill(); } else if (i % 5 === 2) { L([-0.7, 1], [-0.7, -0.1], [0, -0.9], [0.7, -0.1], [0.7, 1]); c.stroke(); O(0, 0.35, 0.24); c.fill(); } else if (i % 5 === 3) { O(0, 0, 0.5); c.fill(); for (let t = 0; t < 8; t++) { L([Math.cos(t * 0.785) * 0.7, Math.sin(t * 0.785) * 0.7], [Math.cos(t * 0.785) * 1.1, Math.sin(t * 0.785) * 1.1]); c.stroke(); } } else { L([-1, 0], [-0.1, -0.55], [0.6, 0], [1.1, -0.5], [1.1, 0.5], [0.6, 0], [-0.1, 0.55]); c.fill(); }
}
export function skatepark(ground) {
  const { k, P, g } = at0(ground); k.P = P; const line = (Q) => Q.map((p) => P(...p));
  const long = k.page.room('skate east', 1000, 88, (c, W, H) => mural(c, W, H, 5)), short = k.page.room('skate west', 1200, 120, (c, W, H) => mural(c, W, H, 11, '#a9a89f'));
  // high wall in the west, low one in the east; they are walked with the ground for riding to the left
  const west = [[-170.8, 158.9], [-172.6, 158.2], [-174, 156.8], [-174.7, 154.8], [-174.8, 152.4], [-174.7, 150], [-174.1, 147.9], [-172.8, 146.4], [-171, 145.6], [-168.8, 145.4], [-166.3, 145.4]], east = [[-146.1, 146], [-144.2, 146.2], [-142.5, 147.2], [-141.4, 148.7], [-140.9, 150.6], [-141.1, 152.5], [-142.1, 154], [-143.9, 155], [-146.4, 155.2]];
  bowl(k, g, west, (t) => 2.35 - 1.15 * smooth(0.45, 1, t), 2.5, short, '#b1aba1'); bowl(k, g, east, () => 1.3, 1.7, long, '#a7a096');
  { const D = [[-173.6, 154.2], [-173.9, 151.2]].map(([x, y]) => [...P(x, y), g(x, y) + 1.65]); k.quad(...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => [mix(D[0][0], D[1][0], s) - 0.32 * t, mix(D[0][1], D[1][1], s), D[0][2] - 0.35 + t * 0.6]), '#8f8a86', S.plaster); }
  // four waves in a row
  { const x0 = -167.3, x1 = -151.2, ya = 154.3, yb = 156.9, n = 40, h = (i) => (0.36 - 0.2 * Math.cos((i / n) * 8 * Math.PI)) * smooth(0, 5, Math.min(i, n - i)) + 0.03, X = (i) => mix(x0, x1, i / n), A = [], B = []; for (let i = 0; i <= n; i++) { const z = Math.max(g(X(i), ya), g(X(i), yb)); A.push([...P(X(i), ya), z + h(i)]); B.push([...P(X(i), yb), z + h(i)]); } between(k, A, B, '#bdb8af'); for (let i = 0; i < n; i++) { const low = g(X(i), ya) - 0.2; k.quad([A[i][0], A[i][1], low], [A[i + 1][0], A[i + 1][1], low], A[i + 1], A[i], '#8fa79c', S.plaster); k.quad([B[i + 1][0], B[i + 1][1], low], [B[i][0], B[i][1], low], B[i], B[i + 1], '#a49e95', S.plaster); } }
  // a ramp with a drawn back and a small hill
  for (const [x0, x1, ya, yb, H, hill] of [[-165, -161.4, 149, 152, 0.95, 0], [-157, -152.4, 149, 152, 0.75, 1]]) {
    const n = 8, z = g((x0 + x1) / 2, ya), f = (t) => (hill ? H * Math.sin(Math.PI * clamp(t)) ** 0.8 : H * (1 - Math.cos(t * 1.45)) / (1 - Math.cos(1.45))) + 0.03, X = (i) => mix(x0, x1, i / n), A = [], B = []; for (let i = 0; i <= n; i++) { A.push([...P(X(i), ya), z + f(i / n)]); B.push([...P(X(i), yb), z + f(i / n) + 0.12]); } between(k, A, B, '#b7b1a8');
    for (let i = 0; i < n; i++) { const low = z - 0.2; k.quad([A[i][0], A[i][1], low], [A[i + 1][0], A[i + 1][1], low], A[i + 1], A[i], hill ? '#86a598' : '#8f8d8b', S.plaster); k.quad([B[i + 1][0], B[i + 1][1], low], [B[i][0], B[i][1], low], B[i], B[i + 1], '#a49e95', S.plaster); }
    if (!hill) { const uv = k.page.room('ramp', 170, 60, (c, W, H2) => mural(c, W, H2, 9, '#8f9a9c')); const [a, b] = [P(x1, ya), P(x1, yb)]; k.quad([a[0], a[1], z - 0.2], [b[0], b[1], z - 0.2], [b[0], b[1], z + H + 0.15], [a[0], a[1], z + H + 0.03], '#ffffff', S.picture, uv); }
  }
  // the raised floor: its outline round the middle, in three rings, and the tongue that runs down to the skaters
  const C = [-127.4, 158.8], O = [...RIM.slice(8), [-137.9, 157.4], [-138.2, 160], [-138.4, 163]], z = (x, y) => deck(x, y, g(x, y)), pt = (x, y) => [...P(x, y), z(x, y)], ring = (f) => [...O, O[0]].map(([x, y]) => pt(mix(C[0], x, f), mix(C[1], y, f)));
  { const R = [1, 0.72, 0.42, 0.004].map(ring); for (let e = 0; e < 3; e++) between(k, R[e + 1], R[e], ['#b0aaa0', FLOOR, '#aca69c'][e]); }
  { const N = [[-152, 159.7], [-149, 159.7], [-146, 159.8], [-142.4, 160.9], [-140.2, 163.6], [-138.2, 165.8]], Q = [[-152, 157.2], [-149, 156.9], [-146, 156.4], [-142.8, 155.9], [-140, 155.8], [-137.7, 155.8]]; between(k, Q.map((p) => pt(...p)), N.map((p) => pt(...p)), FLOOR); wall(k, line(Q), 0.16, (i) => g(...Q[i]) - 0.2, (i) => z(...Q[i]), { right: EDGE, top: null }); }
  // its edge: a low broad beam all round, where the ground lies deeper a wall under it; the spiral is the same beam on a wall of its own that rises inwards
  const E = line(RIM), top = (i) => z(...RIM[i]) + 0.36; wall(k, [...E].reverse(), 0.5, (i) => g(...RIM[RIM.length - 1 - i]) - 0.3, (i) => top(RIM.length - 1 - i), { left: MINT, right: EDGE, top: MINT });
  { const n = COIL.length, D = [...COIL], h = (i) => DECK + 0.36 + 0.72 * smooth(0, 14, i), uv = k.page.room('coil', 2000, 46, (c, W, H) => { c.fillStyle = '#97c0b2'; c.fillRect(-2, -2, W + 4, H + 4); for (let x = 20, i = 0; x < W; x += 47, i++) figure(c, x, H * 0.52, H * 0.3, i); }); wall(k, line(D), 0.4, () => DECK - 0.05, h, { right: EDGE, left: MINT, top: '#aed3c7' }); wall(k, beside(line(D), -0.21).reverse(), 0.01, () => DECK, (i) => h(n - 1 - i) - 0.14, { art: uv, ends: false }); }
  // painted wall with buttresses in the south
  { const a = 26, b = 40, Q = RIM.slice(a, b + 1), uv = k.page.room('deck south', 1500, 130, (c, W, H) => mural(c, W, H, 21, '#8fbdaf')); const F = beside(line(Q), -0.27); let run = 0; const all = F.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - F[i][0], p[1] - F[i][1]), 0);
    for (let i = 0; i + 1 < F.length; i++) { const l = Math.hypot(F[i + 1][0] - F[i][0], F[i + 1][1] - F[i][1]), u = (s) => mix(uv[0][0], uv[1][0], 1 - s / all), lo = (e) => g(...Q[e]) - 0.2, hi = (e) => z(...Q[e]) + 0.1; k.quad([...F[i + 1], lo(i + 1)], [...F[i], lo(i)], [...F[i], hi(i)], [...F[i + 1], hi(i + 1)], '#ffffff', S.picture, [[u(run + l), uv[0][1]], [u(run), uv[0][1]], [u(run), uv[2][1]], [u(run + l), uv[2][1]]]); run += l; }
    Q.forEach(([x, y], i) => { if (i % 2) return; const o = [...k.o], t = Math.atan2(y - C[1], x - C[0]), [u, v] = P(x, y); k.at0(o, u, v, t); k.box(0.1, -0.2, g(x, y) - 0.3, 0.75, 0.2, DECK + 0.3, i % 4 ? MINT : '#9cc7b9', S.plaster, 'db'); k.o = o; }); }
  // earth that leans against the wall in the east, beams that run down over it, the stairs with their two cheeks, the basin
  const rays = [[[-120.8, 150.1], [-117.6, 146.8]], [[-118.6, 152.1], [-114.6, 148.6]], [[-117.4, 154.9], [-112.7, 152.8]], [[-117.2, 156.6], [-113.8, 156.4]], [[-117.2, 158.9], [-113.8, 159.1]], [[-117.4, 161.1], [-112.7, 162]], [[-119.5, 165.9], [-116.6, 167.6]]], foot = ([x, y]) => [...P(x, y), g(x, y) + 0.02], head = ([x, y]) => [...P(x, y), z(x, y) + 0.12];
  for (let i = 0; i + 1 < rays.length; i++) if (i !== 3) between(k, [head(rays[i][0]), head(rays[i + 1][0])].reverse(), [foot(rays[i][1]), foot(rays[i + 1][1])].reverse(), ['#5f5a48', '#4f6136', '#506237', 0, '#516338', '#4f6136'][i]);
  for (const [a, b] of rays) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 3, Q = Array.from({ length: n + 1 }, (_, i) => [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n)]); wall(k, line(Q), 0.34, (i) => g(...Q[i]) - 0.3, (i) => mix(z(...a) + 0.34, g(...b) + 0.3, (i / n) * (l / (l + 0.1))), { right: EDGE, left: EDGE, top: MINT }); }
  { const n = 6, zt = z(-117.3, 157.7), zb = g(-113.9, 157.7) + 0.04; for (let i = 0; i < n; i++) { const xa = mix(-117.1, -113.9, i / n), s = mix(zt, zb, (i + 1) / n), [u, v] = P(xa, 156.7); k.box(u, v, zb - 0.4, u + 3.2 / n, v + 2.1, s, '#8d8a88', S.plaster, 'dlrb'); k.quad([u + 0.001, v + 2.1, s], [u + 0.001, v, s], [u + 0.001, v, s + (zt - zb) / n], [u + 0.001, v + 2.1, s + (zt - zb) / n], '#6f7f78', S.plaster); } }
  { const [x, y, r] = BASIN, [u, v] = P(x, y), h = g(x, y); wall(k, arc(u, v, r + 0.1, 0.38, 2.75, 10), 0.36, () => h - 0.3, () => h + 0.4, { right: EDGE, left: EDGE, top: MINT }); wall(k, arc(u, v, r + 0.1, 3.53, 5.9, 10), 0.36, () => h - 0.3, () => h + 0.4, { right: EDGE, left: EDGE, top: MINT }); plateau(k, u, v, r, h + 0.05, '#aca69d', S.plaster, 16); }
  // the tall lamp between the two grounds, and stakes of the young trees nearby
  { const [u, v] = P(-138.6, 153.2), h = g(-138.6, 153.2); k.pole(u, v, h - 0.2, h + 6.4, 0.07, 0.045, 6, '#232527', S.metal); k.box(u, v - 0.03, h + 6.3, u + 1.1, v + 0.03, h + 6.37, '#232527', S.metal); k.box(u + 0.75, v - 0.12, h + 6.22, u + 1.35, v + 0.12, h + 6.3, '#dcdcd4', S.lamp); }
  for (const [x, y] of YOUNG) if (x > -185 && x < -110.5) stakes(k, ...P(x, y), g(x, y));
  return { k };
}
