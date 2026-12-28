// Public kindergarten no. 35 in the first microdistrict, built in 2015: a long house of grey panels with ribbons of dark plum, and before it a pink frame with rounded edges round a high front of glass.
// After one news photograph of the opening in May 2016 (looked at only), whose camera was worked out, and a satellite picture of June 2022. The photograph shows the frame from the street
// and a strip of the house beside it; the other sides of the house, the door in the glass and the way up to the terrace are assumed.
import { inset } from '../mall/front.js';
import { bush, slats } from './garden101.js';
import { S } from './kit.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';

const X0 = 465.6, Y0 = -908.4, ZERO = 45, TOP = 53.45, FOOT = 43.6, PINK = '#b59693', JOINT = '#7a5f5d', PANEL = '#93a3aa', DARK = '#7f8f95', PLUM = '#3b2b33', FRAME = '#2b2f31', CONC = '#aaa79c';
export const G35 = [X0, Y0], SPOT35 = [490, -890];
const RING = [[0, 0], [18, 0], [18, 42.5], [0, 42.5]], F = { x0: 17.9, x1: 23.4, a: 8.2, b: 34.5, lo: 45.5, hi: 51.8, r: 0.7, t: 0.45, glass: 22 };
export const top35 = (x) => (x > 18.05 ? F.hi : TOP) - ZERO;
/** Rounded outline of the frame in y and z, d inside its outer face, against the clock seen from the street */
const outline = (d) => { const r = Math.max(0.08, F.r - d), P = []; for (const [cy, cz, a0] of [[F.b - d - r, F.lo + d + r, -90], [F.b - d - r, F.hi - d - r, 0], [F.a + d + r, F.hi - d - r, 90], [F.a + d + r, F.lo + d + r, 180]]) for (let i = 0; i <= 5; i++) { const a = ((a0 + i * 18) * Math.PI) / 180; P.push([cy + r * Math.cos(a), cz + r * Math.sin(a)]); } return P; };
/** Side of the long house: panels, a ribbon of plum in each storey, a strip of glass under the roof */
function side(k, a, b, cut) {
  const L = k.wall(a, b), run = (u0, u1) => { k.sheet(u0, FOOT, u1, 45.35, 0, '#8b897f', S.concrete); k.sheet(u0, 45.35, u1, 45.95, 0, '#5e7376', S.metal); k.sheet(u0, 48.4, u1, 48.97, 0, PANEL, S.metal); k.sheet(u0, 51.45, u1, 51.6, 0, DARK, S.metal); k.sheet(u0, 52.45, u1, TOP, 0, PANEL, S.metal); for (const [z0, z1] of [[45.95, 48.4], [48.97, 51.45]]) { k.sheet(u0, z0, u1, z1, 0.09, PLUM, S.gloss); for (let u = u0 + 0.12; u < u1 - 0.05; u += 0.24) k.box(u - 0.02, -0.0, z0, u + 0.02, 0.09, z1, '#4a3640', S.metal, 'lud'); k.box(u0, -0.02, z0, u1, 0.09, z0 + 0.06, FRAME, S.metal, 'l'); k.box(u0, -0.02, z1 - 0.06, u1, 0.09, z1, FRAME, S.metal, 'l'); } k.window(u0, 51.6, u1, 52.45, 0.05, { n: Math.max(1, Math.round((u1 - u0) / 1.9)), col: FRAME }); for (let u = Math.ceil(u0 / 1.9) * 1.9; u < u1 - 0.1; u += 1.9) for (const [z0, z1] of [[52.45, TOP], [48.4, 48.97]]) k.box(u - 0.008, -0.004, z0, u + 0.008, 0, z1, '#5d6a6f', S.metal, 'l'); };
  if (cut) { run(0, cut[0]); run(cut[1], L); k.sheet(cut[0], F.hi - 0.7, cut[1], 52.45, 0, DARK, S.metal); k.sheet(cut[0], 52.45, cut[1], TOP, 0, PANEL, S.metal); } else run(0, L); k.at();
}
export function garden35(ground) {
  const k = opener(TEMKA, ZERO)(ground); side(k, RING[0], RING[1]); side(k, RING[1], RING[2], [F.a, F.b]); side(k, RING[2], RING[3]); side(k, RING[3], RING[0]);
  { const I = inset(RING, 0.3); k.at(); k.flat(I, TOP - 0.25, '#93a3a8', S.roof); RING.forEach((a, i) => { const j = (i + 1) % 4; k.quad([...a, TOP], [...RING[j], TOP], [...I[j], TOP], [...I[i], TOP], '#b4c0c4', S.metal); k.quad([...I[j], TOP - 0.25], [...I[i], TOP - 0.25], [...I[i], TOP], [...I[j], TOP], '#a5b1b5', S.metal); }); k.box(5, 3.6, TOP - 0.3, 12.2, 38, TOP + 0.9, '#c9d0d0', S.metal, 'd'); k.box(5.35, 3.95, TOP + 0.9, 11.85, 37.65, TOP + 0.96, '#8d9da3', S.roof, 'd'); }
  // the frame: skin, its front edge, the inside, the ends of its plates
  const O = outline(0), I = outline(F.t), n = O.length, { x0, x1, glass } = F; for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b, c, d] = [O[i], O[j], I[j], I[i]]; k.quad([x1, ...a], [x0, ...a], [x0, ...b], [x1, ...b], PINK, S.gloss); k.quad([x1, ...a], [x1, ...b], [x1, ...c], [x1, ...d], PINK, S.gloss); k.quad([glass - 0.05, ...d], [x1, ...d], [x1, ...c], [glass - 0.05, ...c], PINK, S.gloss); }
  for (const [y, s] of [[F.a, -1], [F.b, 1]]) { const w = (p, q, z0, z1) => k.box(p, y - 0.006, z0, q, y + 0.006, z1, JOINT, S.metal); for (let x = x0 + 0.55; x < x1 - 0.4; x += 1.08) w(x - 0.008, x + 0.008, F.lo + F.r, F.hi - F.r); for (const z of [46.75, 48.15, 49.6, 51.1]) w(x0, x1, z - 0.008, z + 0.008); void s; }
  for (let y = F.a + 1.3; y < F.b - 0.6; y += 1.6) k.box(x1 - 0.004, y - 0.008, F.hi - F.t, x1 + 0.005, y + 0.008, F.hi - 0.02, JOINT, S.metal, 'b'); for (let y = F.a + 1.6; y < F.b - 1; y += 2.35) k.pole((glass + x1) / 2, y, F.hi - F.t - 0.03, F.hi - F.t + 0.01, 0.13, 0.13, 10, '#eef0ea', S.gloss);
  { const L = k.wall([glass, F.a + F.t], [glass, F.b - F.t]), z0 = 45.75, z1 = F.hi - F.t, m = 13; k.window(0, z0, L, 48.05, 0, { n: m, col: FRAME, t: 0.07 }); k.window(0, 48.05, L, 49.13, 0, { n: m, col: FRAME, t: 0.07 }); k.window(0, 49.13, L, z1, 0, { n: m, col: FRAME, t: 0.07 }); const d = L / m; for (const i of [6, 7]) { k.box(i * d + 0.06, -0.09, z0, i * d + 0.13, -0.03, 48, FRAME, S.metal); k.box(i * d + (i === 6 ? d - 0.25 : 0.2), -0.16, 46.5, i * d + (i === 6 ? d - 0.21 : 0.24), -0.12, 47.3, '#c9cccd', S.metal); } }
  { const w = 3.6, z = 51.33, L = k.wall([x1, F.a], [x1, F.b]); k.board(9.1, z, 9.1 + w, z + 0.4, -0.01, { g: PINK, d: 0.005, px: 80, name: 'garden35', t: [['საბავშვო ბაღი', 0.02, 0.1, 0.96, 0.8, '#f1ece8', { weight: 600 }]] }); void L; }
  // what carries it, and the blocks under its front
  k.at(); k.block([[x0, F.a + 0.7], [x1 - 1.4, F.a + 0.7], [x1 - 1.4, F.b - 0.7], [x0, F.b - 0.7]], FOOT, F.lo + 0.02, CONC, S.concrete); return { k };
}
/** Terrace, low walls and the fence along the pavement; axes of the map from SPOT35 */
export function yard35(ground) {
  const k = opener(TEMKA, 0)(ground), X = (x) => x - SPOT35[0], Y = (y) => y - SPOT35[1], g = (x, y) => k.ground(X(x), Y(y)), STEEL = '#b4b8ba', z = 45.72;
  k.block([[487.7, -899.2], [492.8, -899.2], [492.8, -874.6], [487.7, -874.6]].map(([x, y]) => [X(x), Y(y)]), 44, z, CONC, S.concrete, '#b9b5aa', S.pave); k.box(X(489.2), Y(-899.4), 44, X(492.8), Y(-899.1), 46.05, '#b5b1a5', S.concrete, 'd'); k.box(X(492.6), Y(-905), g(492.7, -905) - 0.4, X(492.95), Y(-899.1), 45.72, '#e3e3df', S.plaster, 'd');
  const rail = (P) => { for (const h of [0.35, 0.62, 0.95]) k.tube(P.map(([x, y]) => [X(x), Y(y), z + 0.05 + h]), 0.02, 5, STEEL, S.metal); for (const [x, y] of P) k.pole(X(x), Y(y), z - 0.05, z + 1, 0.022, 0.022, 5, STEEL, S.metal); }; rail([[489.3, -899.2], [491, -899.2], [492.7, -899.2], [492.7, -897], [492.7, -895]]); rail([[492.7, -884], [492.7, -881], [492.7, -878], [492.7, -874.8], [489.4, -874.8]]);
  // fence: plinth, bars, square pillars of concrete with a round lamp, open before the terrace
  for (const P of [[[496.6, -911.5], [496.6, -896]], [[496.6, -886], [496.6, -871]]]) { const [a, b] = P, n = 5; for (let i = 0; i < n; i++) { const y0 = a[1] + ((b[1] - a[1]) * i) / n, y1 = a[1] + ((b[1] - a[1]) * (i + 1)) / n; k.box(X(496.45), Y(y0), Math.min(g(496.6, y0), g(496.6, y1)) - 0.4, X(496.75), Y(y1), Math.max(g(496.6, y0), g(496.6, y1)) + 0.3, '#b4b0a5', S.concrete, 'd'); } slats(k, P.map(([x, y]) => [X(x), Y(y)]), 1.15, '#8e9497', 0.13, 0.1); for (const y of [a[1], (a[1] + b[1]) / 2, b[1]]) { const h = g(496.6, y); k.box(X(496.38), Y(y - 0.22), h - 0.4, X(496.82), Y(y + 0.22), h + 1.3, '#bdb9ae', S.concrete, 'd'); k.pole(X(496.6), Y(y), h + 1.3, h + 1.36, 0.08, 0.08, 8, '#6d7072', S.metal); for (let j = 0; j < 6; j++) { const u = (j * Math.PI) / 6, v = ((j + 1) * Math.PI) / 6; k.pole(X(496.6), Y(y), h + 1.52 - 0.16 * Math.cos(u), h + 1.52 - 0.16 * Math.cos(v), Math.max(0.01, 0.16 * Math.sin(u)), Math.max(0.01, 0.16 * Math.sin(v)), 10, '#eef0ec', S.gloss); } } }
  bush(k, X(485.6), Y(-868), 0.6, '#4d5f38'); bush(k, X(487), Y(-870.6), 0.5, '#4d5f38'); return { k };
}
