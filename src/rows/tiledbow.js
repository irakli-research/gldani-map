// The large block round a courtyard on Nozadze street: a bow of balconies between tiled piers on its corner, two wings with a pale net of parapets before dark loggias.
// After three dated photographs of November 2025 on korter.ge (looked at only, none is kept here); their cameras were worked out, storeys and piers measured on them.
// Assumed: everything below the ninth storey from the top, the ends to the north, the courtyard, the roof.
// Axes: x along the south wing from the tiled corner, y into the building, heights as on the map.
import { S } from './kit.js';
import { opener } from './parts.js';
import { strip } from './southtowers.js';
import { SOUTH } from './sheet.js';
import { high } from './upper.js';

const zero = 22, start = opener(SOUTH, zero), STEP = 3.073, ROOF = 60.5, FOOT = 34.5, LOW = 20.5;
/** Storeys are counted from the roof down: underside and upper edge of the parapet of storey k */
const H = (k) => 59.08 - STEP * k, U = (k) => 60.33 - STEP * k;
const TILE = '#a8a095', CREAM = '#cbbfab', FRAME = '#8f8c87', BACK = '#4b4e51', SLAB = '#a39d93', BROWN = '#654a3d', IRON = '#2f3235', PVC = '#d4d5d3', PANE = '#59666c', YARD = '#c4bcae';
/** The wings, seen from outside with x to the right: where they start in the axes of the building, their turn, length; dark: loggias without the net; W: ends of the cross walls */
const EAST = { u: 49.82, v: 0, a: 1.5599, L: 59.5 }, WEST = { u: -6.625, v: 74.311, a: -1.58377, L: 60 };
const far = (s) => 60 - (10 + (s - 10) * 1.065), D = 1.75;

/** Tiles in courses on an upright piece: joints lie level */
const tiled = (k, a, b, z0, z1, col = TILE) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = 0.86; k.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], col, S.rib, [[z0 * q, 0], [z0 * q, L], [z1 * q, L], [z1 * q, 0]]); };
const pier = (k, x0, x1, y0, y1, z1 = 60.8, z0 = LOW) => { tiled(k, [x0, y0], [x1, y0], z0, z1); tiled(k, [x1, y0], [x1, y1], z0, z1); tiled(k, [x0, y1], [x0, y0], z0, z1); k.flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z1, FRAME, S.concrete); };
/** Parapet of upright tiles between two points, with a thin rail over it */
const apron = (k, P, i) => { const z0 = H(i), z1 = U(i), n = 0.72; let u = 0; for (let j = 0; j + 1 < P.length; j++) { const [a, b] = [P[j], P[j + 1]], v = u + Math.hypot(b[0] - a[0], b[1] - a[1]); k.quad([...a, z0], [...b, z0], [...b, z1], [...a, z1], TILE, S.rib, [[u * n, z0], [v * n, z0], [v * n, z1], [u * n, z1]]); u = v; } strip(k, [...P].reverse(), z0, z1, SLAB, S.plaster); for (let j = 0, w = 0.3; j + 1 < P.length; j++) { const [a, b] = [P[j], P[j + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (t) => [a[0] + ((b[0] - a[0]) * t) / L + ((b[1] - a[1]) * 0.012) / L, a[1] + ((b[1] - a[1]) * t) / L - ((b[0] - a[0]) * 0.012) / L]; for (; w < L - 0.04; w += 0.56) k.quad([...at(w), z0], [...at(w + 0.035), z0], [...at(w + 0.035), z1], [...at(w), z1], '#5c5852', S.metal); w -= L; } if (i) strip(k, P, z1 + 0.2, z1 + 0.25, IRON, S.metal); };
/** Railing of upright bars */
const railing = (k, a, b, z, y) => { k.box(a, y, z + 1.02, b, y + 0.05, z + 1.08, IRON, S.metal, 'lbf'); k.sheet(a, z + 0.06, b, z + 0.12, y, IRON, S.metal); for (let n = Math.round((b - a) / 0.26), i = 1; i < n; i++) { const x = a + ((b - a) * i) / n; k.sheet(x - 0.017, z + 0.1, x + 0.017, z + 1.04, y + 0.02, IRON, S.metal); } };
/** Window or balcony door in a back wall */
const light = (k, x, z, w, h, y, n = 2) => { k.sheet(x - w / 2 - 0.06, z - 0.05, x + w / 2 + 0.06, z + h + 0.06, y - 0.015, PVC, S.metal); k.glaze(x - w / 2, z, x + w / 2, z + h, y - 0.03, n, 1, PANE); };

/** Loggias of a wing between x0 and x1. W: cross walls [from, to] from the left; pale(i): from where to where the net covers storey i (or null), post(i, j): 'p' pale upright, 'b' brown boards or '' at cross wall j; top: colour of the beam under the roof; b0, b1: ends of the wall behind them */
function loggias(k, { x0, x1, W, pale, post, top, piers, b0 = x0, b1 = x1 }) {
  k.box(x0, 0, H(0), x1, 0.45, ROOF, top, S.panel, 'd'); k.quad([x0, 0.45, H(0)], [x0, D, H(0)], [x1, D, H(0)], [x1, 0.45, H(0)], SLAB, S.plaster);
  k.sheet(b0, FOOT, b1, H(0), D, BACK, S.plaster); const cuts = [b0, ...W.map(([a, b]) => (a + b) / 2), b1];
  for (let i = 1; i < 9; i++) {
    const z = H(i) + 0.3, P = pale(i); k.deep(1).quad([x0, 0.08, H(i)], [x0, D, H(i)], [x1, D, H(i)], [x1, 0.08, H(i)], SLAB, S.plaster).deep(); k.flat([[x0, 0.08], [x1, 0.08], [x1, D], [x0, D]], z, SLAB, S.concrete);
    const bare = P ? [[x0, P[0]], [P[1], x1]].filter(([a, b]) => b - a > 0.3) : [[x0, x1]]; for (const [a, b] of bare) { k.sheet(a, H(i), b, z, 0.08, '#b5afa4', S.concrete); railing(k, a, b, z - 0.06, 0.1); }
    if (P) { k.box(P[0], 0, H(i), P[1], 0.26, U(i), CREAM, S.panel); }
    for (let j = 0; j + 1 < cuts.length; j++) { const a = cuts[j] + 0.35, b = cuts[j + 1] - 0.35, w = b - a, two = w > 4; if (w > 1.4) for (const c of two ? [a + w * 0.27, a + w * 0.75] : [a + w / 2]) light(k, c, z + 0.03, Math.min(1.7, w - 0.3), 2.25, D, 2); }
  }
  for (const [j, [a, b]] of W.entries()) { const c = (a + b) / 2; k.box(c - 0.11, 0.3, FOOT, c + 0.11, D, H(0), '#5d6063', S.plaster, 'udl'); let last = 0; for (let i = 1; i < 10; i++) { const z0 = i < 9 ? U(i) : FOOT, z1 = H(i - 1), t = i < 9 ? post(i, j) : ''; if (t === 'p') k.box(a, 0.005, z0, b, 0.26, z1, CREAM, S.panel, 'udl'); else if (t === 'b') k.box(a, 0.2, z0 - 0.1, b, 0.34, z1, BROWN, S.rib, 'udl'); if (i < 9 && !last && (pale(i)?.[0] ?? 1e9) < a + 0.4 && pale(i)[1] > b - 0.4) last = i; } if (piers.includes(j)) k.box(a + 0.1, 0.02, last ? U(last) : FOOT, b - 0.1, 0.5, H(0), top === CREAM ? CREAM : FRAME, S.panel, 'udl'); }
}
/** Shops and glass below the net: two high storeys between broad piers, a band for names under them; the pavement climbs to the north */
function foot(k, x0, x1, W, doors) {
  k.quad([x0, 0, FOOT], [x0, D, FOOT], [x1, D, FOOT], [x1, 0, FOOT], SLAB, S.plaster); k.sheet(x0, 29.4, x1, FOOT, 0.9, '#3d4144', S.metal); for (let n = Math.max(1, Math.round((x1 - x0) / 5.4)), i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n + 0.1, b = x0 + ((x1 - x0) * (i + 1)) / n - 0.1; k.glaze(a, 29.5, b, 34.3, 0.86, 4, 2, PANE); k.glaze(a, LOW, b, 28.3, 0.86, 3, 1, '#2f3335', S.shop); }
  k.box(x0, 0.1, 28.3, x1, 0.95, 29.45, CREAM, S.panel, 'l'); for (const [j, [a, b]] of W.entries()) k.box(a, 0.02, j % 2 ? 29.45 : LOW, b, 0.95, FOOT, j % 2 ? BROWN : CREAM, j % 2 ? S.rib : S.panel, 'ud');
  for (const x of doors) { const z = high(k, x - 0.8, x + 0.8, -0.3); k.box(x - 1.3, 0.05, z - 0.9, x + 1.3, 0.9, z + 2.75, '#3d4144', S.metal, 'd'); k.glaze(x - 1.05, z + 0.05, x + 1.05, z + 2.35, 0.03, 2, 1, IRON, S.shop); k.box(x - 1.6, -1.2, z + 2.6, x + 1.6, 0.06, z + 2.78, '#6d7073', S.metal); }
}
/** Plain wall with windows from the foot to the roof, w wide; low: down to where */
function plain(k, w, low, col, top = ROOF) { k.sheet(0, low, w, top, 0, col, S.plaster); for (let n = Math.floor((w - 1.2) / 3.5), i = 0; i < n; i++) { const x = 0.6 + ((w - 1.2) * (i + 0.5)) / n, wide = i % 3 === 1; for (let j = 1; H(j) > low + 1; j++) { const z = H(j) + 0.3; light(k, x, wide ? z + 0.03 : z + 0.85, wide ? 2 : 1.4, wide ? 2.2 : 1.45, 0, wide ? 3 : 2); if (wide) { k.box(x - 1.5, -1.1, z - 0.2, x + 1.5, 0, z, SLAB, S.concrete, 'l'); k.box(x - 1.5, -1.1, z, x + 1.5, -1.02, z + 1, col, S.plaster, 'd'); for (const s of [-1.5, 1.42]) k.box(x + s, -1.02, z, x + s + 0.08, 0, z + 1, col, S.plaster, 'd'); } } } }

export function tiledbow(ground) {
  const k = start(ground), odd = (i) => i % 2 === 1;
  // bow on the corner: a circle of 7 m whose middle lies inside, parapets all round, a wall of glass behind them
  const O = [1.19, 8.2], arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [O[0] + Math.cos(t) * r, O[1] + Math.sin(t) * r]; }), A = arc(6.95, 163, 283, 18), I = arc(5.35, 160, 288, 12), top = (t) => U(0) + 1.2 * Math.max(0, Math.sin(t * Math.PI)) ** 1.4;
  for (let i = 0; i < 10; i++) { apron(k, A, i); k.deep(1).flat([...A, [2.7, 6], [-2, 10]], H(i), SLAB, S.plaster).deep(); k.flat([...A, [2.7, 6], [-2, 10]], H(i) + 0.3, SLAB, S.concrete); strip(k, I, H(i + 1), H(i), BACK, S.plaster); if (i === 9) break;
    const z = H(i + 1) + 0.35; for (let j = 1; j < 12; j++) { if (j === 4 || j === 8) continue; const [a, b] = [I[j], I[j + 1]]; const o = [...k.o], w = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at0(o, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); k.sheet(0, z, w, z + 2.25, -0.03, PVC, S.metal); k.glaze(0.05, z + 0.06, w - 0.05, z + 2.19, -0.05, 2, 1, PANE); k.o = o; } for (const j of [4, 8]) { const p = arc(5.2, 160, 288, 24)[j * 2 + 1]; k.box(p[0] - 0.13, p[1] - 0.13, H(i) - 0.12, p[0] + 0.13, p[1] + 0.13, H(i), '#e9e7e0', S.lamp); } }
  // the shield over it, with a round hole
  for (let j = 0; j < 18; j++) { const [a, b] = [A[j], A[j + 1]], za = top(j / 18), zb = top((j + 1) / 18), o = [...k.o], w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (j === 8 || j === 9) continue; k.at0(o, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); k.quad([0, 0, U(0)], [w, 0, U(0)], [w, 0, zb], [0, 0, za], TILE, S.rib, [[0, 0], [w * 0.72, 0], [w * 0.72, zb - U(0)], [0, za - U(0)]]); k.o = o; }
  { const o = [...k.o], a = A[8], b = A[10], w = Math.hypot(b[0] - a[0], b[1] - a[1]), c = w / 2, z = U(0) + 0.6; k.at0(o, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); k.poly([[0, U(0)], [w, U(0)], [w, top(10 / 18)], [c, top(0.5)], [0, top(8 / 18)]], 0, TILE, S.plaster, [Array.from({ length: 14 }, (_, i) => [c + Math.cos(i * 0.4488) * 0.42, z - Math.sin(i * 0.4488) * 0.42])]); k.o = o; }
  k.flat([...A, [2.7, 20.5], [-6, 20.5]], ROOF - 0.35, '#7f7d79', S.roof); k.flat([[2.7, 2.6], [10.2, 2.6], [10.2, 0.3], [49.5, 0.3], [49.5, 20.5], [2.7, 20.5]], ROOF - 0.35, '#7f7d79', S.roof); for (const [x, y] of [[6, 9], [38, 9], [40, 44], [1, 48]]) k.box(x, y, ROOF - 0.35, x + 4.4, y + 3.4, 62.9, TILE, S.plaster, 'd');
  // foot of the bow: glass, a band for names, pillars
  strip(k, I, LOW, H(9), '#5d5a57', S.shop); strip(k, arc(6.6, 160, 286, 14), 28.3, 29.45, CREAM, S.panel); for (const p of arc(6.5, 172, 276, 4)) k.pole(p[0], p[1], LOW, H(9), 0.32, 0.32, 10, TILE, S.concrete);
  // south wing: pier, balconies set back, pier
  pier(k, 2.6, 4.05, 1.2, 6); pier(k, 10, 11.34, 0, 4.2); const column = (a, b, y) => { for (let i = 1; i < 10; i++) { apron(k, [[a, y], [b, y]], i); k.deep(1).quad([a, y, H(i)], [a, y + 1.5, H(i)], [b, y + 1.5, H(i)], [b, y, H(i)], SLAB, S.plaster).deep(); k.flat([[a, y], [b, y], [b, y + 1.5], [a, y + 1.5]], H(i) + 0.3, SLAB, S.concrete); for (const x of [a + (b - a) * 0.28, a + (b - a) * 0.72]) light(k, x, H(i) + 0.33, 1.7, 2.25, y + 1.5); }
    k.sheet(a, LOW, b, ROOF, y + 1.5, BACK, S.plaster); for (let i = 0; i < 5; i++) k.box(a, y, H(0) + 0.05 + i * 0.29, b, y + 0.12, H(0) + 0.22 + i * 0.29, TILE, S.concrete, 'l'); k.glaze(a, LOW, b, 28.3, y + 0.9, 3, 1, '#2f3335', S.shop); k.box(a, y + 0.2, 28.3, b, y + 1.5, 29.45, CREAM, S.panel, 'l'); };
  column(4.05, 10, 2.5);
  // its net: storeys with an open corner and storeys with a closed one take turns, and the uprights with them
  const R = [[15.1, 17], [18.8, 20.1], [24.6, 26.1], [31, 32.6], [39.5, 41.1]], S1 = [[5.8, 7.4], [12, 13.5], [18.1, 19.7], [24, 25.6], [31.1, 33], [38, 39.8], [46, 47.2], [52.9, 54.4]];
  loggias(k, { x0: 11.34, x1: 49.82, b1: 49.82 - D, W: R, top: FRAME, piers: [1, 2, 3, 4], pale: (i) => (i > 1 ? [15.1, 49.82] : null), post: (i, j) => (i < 3 ? '' : j === 0 ? (odd(i) ? 'p' : 'b') : j === 1 ? (odd(i) ? 'b' : '') : odd(i) === (j % 2 === 0) ? 'p' : 'b') });
  for (let i = 4; i < 9; i += 2) k.box(48.4, 0.005, U(i), 49.82, 0.26, H(i - 1), CREAM, S.panel, 'ud'); foot(k, 11.34, 49.82, R, [13.4, 28.4]);
  // east wing: the net steps down to the north by one cross wall with every storey
  const o = [...k.o], turn = (w) => k.at0(o, w.u, w.v, w.a); turn(EAST);
  loggias(k, { x0: 0, x1: EAST.L, b0: D, W: S1, top: FRAME, piers: [0, 1, 2, 3, 4, 5, 6, 7], pale: (i) => (i > 1 ? [0, S1[Math.min(7, i)][1]] : null), post: (i, j) => (i < 3 || j > i - 1 ? '' : (i + j + 1) % 2 === 0 ? 'p' : 'b') });
  for (let i = 4; i < 9; i += 2) k.box(0, 0.005, U(i), 1.23, 0.26, H(i - 1), CREAM, S.panel, 'ud'); foot(k, 0, EAST.L, S1, [21.8, 56.8]);
  k.box(-0.02, -0.02, 29.45, 1.5, 1.4, FOOT, BROWN, S.rib, 'ud');
  // north end of the east wing: open loggias round the corner, a plain grey wall
  k.box(EAST.L - 0.3, 0, H(0), EAST.L + 0.9, D, ROOF, FRAME, S.panel); for (let i = 1; i < 9; i++) k.box(EAST.L - 0.06, 0.1, H(i) + 0.3, EAST.L, D, H(i) + 1.3, IRON, S.slat); { const p = [...k.o]; k.at0(p, EAST.L, D, Math.PI / 2); plain(k, 18.3, 22, '#86888a'); k.o = p; } k.flat([[20.4, 0.3], [EAST.L, 0.3], [EAST.L, 20], [20.4, 20]], ROOF - 0.35, '#7f7d79', S.roof);
  // west wing: pier, balconies, pier, dark loggias, and the net from the roof down
  turn(WEST); pier(k, 62.3, 64.3, 1.1, 4); pier(k, 54.95, 56.3, 0, 3.4); column(56.3, 62.3, 1.15);
  const V = [[51.7, 53.7], [48.7, 51], [42.2, 44.4], [35.2, 37.2], [29.3, 31.3], [22.4, 24.3], [16.4, 18.2], [10, 11.6]].map(([a, b]) => [far(b), far(a)]);
  loggias(k, { x0: 0, x1: 54.95, W: V, top: FRAME, piers: [], pale: () => [0, far(10)], post: (i, j) => (odd(i) === (j % 2 === 0) ? 'p' : 'b') });
  k.box(0, -0.02, H(0), far(10), 0.3, ROOF + 0.02, CREAM, S.panel); for (let i = 2; i < 9; i += 2) k.box(0, 0.005, U(i), 1.2, 0.26, H(i - 1), CREAM, S.panel, 'ud'); foot(k, 0, 54.95, V, [52.2, 24.6]);
  for (let i = 1; i < 9; i++) k.box(0, 0.26, H(i), 0.26, D, U(i), CREAM, S.panel); k.box(0, 0.45, H(0), 0.26, D, ROOF, CREAM, S.panel); { const p = [...k.o]; k.at0(p, 0, 16.7, -Math.PI / 2); plain(k, 16.7 - D, 26, '#8d9092'); k.o = p; k.at0(p, 54.3, 16.7, Math.PI); plain(k, 54.3, 22, YARD); k.o = p; } k.flat([[0, 0.3], [53.8, 0.3], [53.8, 16.7], [0, 16.7]], ROOF - 0.35, '#7f7d79', S.roof);
  // courtyard
  const wall = (a, b) => { k.at0(o, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])); plain(k, Math.hypot(b[0] - a[0], b[1] - a[1]), 22, YARD); }; wall([29.5, 20.8], [10.07, 20.46]); wall([30.4, 59.5], [29.5, 20.8]); k.o = o; return { k };
}
export const tiledBowTop = () => 62.9 - zero;
