// The college between Khizanishvili and Vekua streets (გლდანის პროფესიული მომზადების ცენტრი), after seven photographs; the plan of the roof follows a satellite
// picture, heights are estimated. Axes: from the middle of the plan, along the avenues and across them, height above the terrace. Every side is drawn
// in its own axes: x along the gutter, y inwards from it, z up.
import { ShapeUtils, Vector2 } from 'three';
import { Block, S } from './block.js';
import { COLLEGE } from './ground.js';

const { hx: X, hy: Y } = COLLEGE;
/** Heights: underside and top of the upper floor, head of its glass, gutter, foot of the windows under the top roof, that roof */
export const Z = { under: 3.6, deck: 4.3, head: 7.2, gutter: 9.2, crown: 12.6, plate: 14.25 };
/** Depth of the sloping roof, height of the raised strips on it, their width, the gap between them, where the first begins, where a strip turns into its canopy */
const DEEP = 12.6, UP = 1.02, WIDE = 4.3, GAP = 1.04, FIRST = 2.3, FLAP = 2.9, slope = (Z.crown - Z.gutter) / DEEP;
const C = { white: '#e9ebe7', roof: '#dfe2df', low: '#b9bdbb', cream: '#e7dfc6', red: '#6f2027', yellow: '#cdce28', glass: '#7f9097', stone: '#a9a59b', soffit: '#cfc5aa', steel: '#c8cccd' };
const CORNER = 8, BACK = 5.6;
/** What stands along a side between its corners: g a bay of leaning glass, b a balcony */
const PLAN = { long: [['g', 8.6], ['b', 5.2], ['g', 10.7], ['b', 5.2], ['g', 8.6]], short: [['b', 4.6], ['g', 15.8], ['b', 4.6]] };
const SIDES = [{ A: [-X, -Y], B: [X, -Y], plan: 'long' }, { A: [X, -Y], B: [X, Y], plan: 'short' }, { A: [X, Y], B: [-X, Y], plan: 'long', door: true }, { A: [-X, Y], B: [-X, -Y], plan: 'short' }];

/** Part of a ring where f(x, y) is not negative */
const clip = (R, f) => R.flatMap((p, i) => { const q = R[(i + 1) % R.length], a = f(...p), b = f(...q), o = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } return o; });
/** Strips of the roof of a side: from, to */
export function strips(L) { const o = []; let x = FIRST; const n = Math.round((L - 2 * FIRST + GAP) / (WIDE + GAP)), m = (n - 1) / 2; for (let i = 0; i < n; i++) { const w = i === m ? L - 2 * (FIRST + m * (WIDE + GAP)) : WIDE; o.push([x, x + w]); x += w + GAP; } return o; }

class Hall extends Block {
  /** Level or sloping face over a ring: z(x, y) */
  lid(R, z, col, m, turn = 1) { const V = R.map((p) => new Vector2(...p)), h = 0.01, dx = (z(h, 0) - z(0, 0)) / h, dy = (z(0, h) - z(0, 0)) / h, l = Math.hypot(dx, dy, 1), i0 = this.v; for (const [x, y] of R) this.vert([x, y, z(x, y)], [(-dx / l) * turn, (-dy / l) * turn, turn / l], col, m, x, y); for (const t of ShapeUtils.triangulateShape(V, [])) this.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); return this; }
  /** Beam between two points, w wide and h high, upright */
  beam(a, b, w, h, col, m = S.metal) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-3, n = [(-(b[1] - a[1]) / L) * w / 2, ((b[0] - a[0]) / L) * w / 2], p = (q, s, t) => [q[0] + n[0] * s, q[1] + n[1] * s, q[2] + t * h / 2]; this.quad(p(a, -1, -1), p(b, -1, -1), p(b, -1, 1), p(a, -1, 1), col, m); this.quad(p(b, 1, -1), p(a, 1, -1), p(a, 1, 1), p(b, 1, 1), col, m); this.quad(p(a, -1, 1), p(b, -1, 1), p(b, 1, 1), p(a, 1, 1), col, m); this.quad(p(a, 1, -1), p(b, 1, -1), p(b, -1, -1), p(a, -1, -1), col, m); this.quad(p(a, 1, -1), p(a, -1, -1), p(a, -1, 1), p(a, 1, 1), col, m); return this.quad(p(b, -1, -1), p(b, 1, -1), p(b, 1, 1), p(b, -1, 1), col, m); }
  /** Stout beam that may stand steeply: a square section */
  strut(a, b, r, col, m = S.metal) { return this.tube([a, b], r * 1.3, 4, col, m); }
}

export function college(ground) {
  const k = new Hall(ground);
  SIDES.forEach((s, i) => { roof(k, s); upper(k, s); lower(k, s, i); });
  crown(k); around(k); k.at(); return { k, g: null };
}

/** The sloping roof of one side: low sheets, raised strips with glass and a yellow truss in their flanks, a canopy at the foot of each strip */
function roof(k, { A, B }) {
  const L = k.wall(A, B), low = (x, y) => Z.gutter + slope * y, high = (x, y) => low(x, y) + UP, hip = (R) => clip(clip(R, (x, y) => x - y), (x, y) => L - x - y), end = (x) => Math.min(x, L - x, DEEP);
  k.lid([[0, 0], [L, 0], [L - DEEP, DEEP], [DEEP, DEEP]], low, C.low, S.rib); k.box(-0.02, -0.14, Z.gutter - 0.2, L + 0.02, 0.04, Z.gutter + 0.06, C.steel, S.metal);
  for (const [a, b] of strips(L)) {
    k.lid(hip([[a, FLAP], [b, FLAP], [b, DEEP + 0.3], [a, DEEP + 0.3]]), high, C.roof, S.rib);
    for (const [x, t] of [[a, -1], [b, 1]]) { const e = end(x); if (e <= FLAP + 0.05) continue; const P = [[x, FLAP, low(x, FLAP)], [x, e, low(x, e)], [x, e, high(x, e)], [x, FLAP, high(x, FLAP)]], U = [[0, 0], [e - FLAP, 0], [e - FLAP, 1], [0, 1]]; k.quad(...P, C.yellow, S.truss, U, [t, 0, 0]); k.tube([[x + t * 0.03, FLAP, high(x, FLAP) - 0.05], [x + t * 0.03, e, high(x, e) - 0.05]], 0.05, 4, C.white, S.metal); }
    k.quad([a, FLAP, low(a, FLAP)], [b, FLAP, low(b, FLAP)], [b, FLAP, high(b, FLAP)], [a, FLAP, high(a, FLAP)], C.yellow, S.truss, [[0, 0], [b - a, 0], [b - a, 1], [0, 1]]);
    // the canopy: a thin plate that rises outwards
    const o = -1.05, top = (x, y) => high(x, FLAP) + (FLAP - y) * 0.17, F = [[Math.max(a, 0), o], [Math.min(b, L), o], [b, FLAP + 0.05], [a, FLAP + 0.05]]; k.lid(F, (x, y) => top(x, y) + 0.08, C.white, S.rib); k.lid(F, (x, y) => top(x, y) - 0.06, '#f3eedf', S.plain, -1);
    k.beam([a, o, top(0, o) + 0.01], [b, o, top(0, o) + 0.01], 0.05, 0.15, C.white); for (const x of [a, b]) k.beam([x, o, top(0, o) + 0.01], [x, FLAP, top(0, FLAP) + 0.01], 0.05, 0.15, C.white);
    // its yellow struts, crossing over the gutter
    const y = 0.35, z0 = Z.gutter + 0.12, r = 0.055, g = (P) => k.tube(P, r, 4, C.yellow, S.metal); for (const [p, q] of [[a + 0.25, b - 0.9], [b - 0.25, a + 0.9]]) g([[p, y, z0], [q, y - 0.5, top(0, y - 0.5) - 0.08]]); for (const x of [a + 0.15, b - 0.15]) { g([[x, y, z0], [x, o + 0.25, top(0, o + 0.25) - 0.08]]); g([[x, y, z0], [x, FLAP - 0.4, top(0, FLAP - 0.4) - 0.1]]); } g([[a + 0.1, o + 0.3, top(0, o + 0.3) - 0.1], [b - 0.1, o + 0.3, top(0, o + 0.3) - 0.1]]);
  }
  for (const z of [0.42, 0.72]) k.tube([[0.4, 0.2, Z.gutter + z], [L - 0.4, 0.2, Z.gutter + z]], 0.035, 4, C.yellow, S.metal); for (let x = 1; x < L; x += 2.67) k.tube([[x, 0.2, Z.gutter], [x, 0.2, Z.gutter + 0.74]], 0.03, 4, C.yellow, S.metal);
  // small pyramid at the corner, a ridge along the hip
  { const e = 2.5, q = -0.25, P = [[q, q], [e, q], [e, e], [q, e]], z = Z.gutter + 0.12, T = [1.1, 1.1, z + 0.75]; P.forEach((p, i) => { const r = P[(i + 1) % 4], i0 = k.v, n = [p[0] + r[0] - 2.25, p[1] + r[1] - 2.25], l = Math.hypot(...n, 2.6) || 1; for (const v of [[...p, z], [...r, z], T]) k.vert(v, [n[0] / l, n[1] / l, 2.6 / l], C.white, S.plain, v[0], v[1]); k.i.push(i0, i0 + 1, i0 + 2); }); }
  k.tube([[FLAP, FLAP, high(0, FLAP) + 0.02], [DEEP, DEEP, high(0, DEEP) + 0.02]], 0.07, 4, C.white, S.metal);
}

/** Windows under the flat top roof, that roof and what stands on it */
function crown(k) {
  k.at(); const a = X - DEEP, b = Y - DEEP, R = [[-a, -b], [a, -b], [a, b], [-a, b]], o = 1.7, P = [[-a - o, -b - o], [a + o, -b - o], [a + o, b + o], [-a - o, b + o]];
  for (const [p, q] of R.map((p, i) => [p, R[(i + 1) % 4]])) { const L = k.wall(p, q); k.glaze(0, Z.crown - 0.1, L, Z.plate - 0.15, 0, Math.round(L / 1.45), 1, C.glass, S.clear); } k.at(); k.hull(P, Z.plate, Z.plate + 0.28, C.white, S.metal); k.deep(2).flat(P, Z.plate, '#d8d6cc', S.plain).deep(0); k.lid(P, () => Z.plate + 0.28, '#e4e6e3', S.roof);
  const z = Z.plate + 0.28; for (const [x, y, w, d, h] of [[-3.5, 1.2, 3.4, 2.2, 1.7], [5, -2.4, 2.6, 2.8, 1.5]]) k.box(x - w / 2, y - d / 2, z, x + w / 2, y + d / 2, z + h, C.white, S.metal, 'd'); for (const [x, y, f] of [[-8.6, -3.2, 2], [0.8, 3.6, 1], [9.4, 2.8, 2], [-1.2, -4, 1], [11, -4.4, 1]]) k.unit(x, y, z, 1.1 * f, 1, 1.05, 0, f); k.at();
}

/** Upper floor of a side: bays of glass that lean outwards, balconies between them, open corners under red beams */
function upper(k, { A, B, plan }) {
  const L = k.wall(A, B), D = Z.deck, H = Z.head, yb = 2.87, yt = 1.7, COVE = [[yt, H], [1.62, 7.75], [1.25, 8.3], [0.62, 8.75], [0.02, 9.02]]; let x = CORNER; const bays = []; for (const [t, w] of PLAN[plan]) { bays.push([t, x, x + w]); x += w; }
  // the cove from the glass up to the gutter, closed at its ends
  const x0 = CORNER, x1 = L - CORNER; for (let i = 0; i + 1 < COVE.length; i++) { const [p, q] = [COVE[i], COVE[i + 1]], n = Math.hypot(q[0] - p[0], q[1] - p[1]); k.quad([x0, ...p], [x1, ...p], [x1, ...q], [x0, ...q], C.cream, S.plain, [[x0, i], [x1, i], [x1, i + n], [x0, i + n]]); } for (const x of [x0, x1]) { const P = [...COVE, [BACK, 9.02], [BACK, H]], i0 = k.v; for (const [y, z] of P) k.vert([x, y, z], [x === x0 ? -1 : 1, 0, 0], C.cream, S.plain, y, z); for (const t of ShapeUtils.triangulateShape(P.map((p) => new Vector2(...p)), [])) k.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); }
  for (const [t, a, b] of bays) {
    if (t === 'g') { const n = Math.round((b - a) / 1.18), o = 16 * ++k.no; k.quad([a, yb, D], [b, yb, D], [b, yt, H], [a, yt, H], C.glass, S.clear, [[o, 0], [o + n, 0], [o + n, 2], [o, 2]]); for (const x of [a, b]) { k.quad([x, yb, D], [x, BACK, D], [x, BACK, H], [x, yt, H], C.glass, S.clear, [[0, 0], [2, 0], [2, 1], [0, 1]], [x === a ? -1 : 1, 0, 0]); k.strut([x, 1.75, D], [x, 0.62, 8.75], 0.075, C.red); } if (b - a > 12) k.tube([[(a + b) / 2, yb - 0.12, D], [(a + b) / 2, yt - 0.1, H], [(a + b) / 2 - 0.5, 0.9, 8.5], [(a + b) / 2 - 1.5, 0, 9.05]], 0.06, 6, C.white, S.metal); else k.tube([[b + 0.12, 1.6, D], [b + 0.12, 0.9, 7.4], [b - 0.8, 0, 9.05]], 0.05, 6, C.white, S.metal); }
    else { k.deep(1); k.glaze(a, D, b, H, BACK, Math.round((b - a) / 1.3), 2, C.glass, S.clear); k.quad([a, BACK, H], [b, BACK, H], [b, yt, H], [a, yt, H], C.cream, S.plain); k.deep(0); k.strut([(a + b) / 2, 4.4, D], [(a + b) / 2 + 1.1, 1.3, H + 0.2], 0.12, C.red); rail(k, [[a, 1.55], [b, 1.55]]); }
  }
  // open corner at the left end of the side: walls behind it, beams, railing. The other end belongs to the next side
  k.deep(1); k.quad([BACK, BACK, D], [CORNER, BACK, D], [CORNER, BACK, 9], [BACK, BACK, 9], C.cream, S.plain); k.quad([BACK, CORNER, D], [BACK, BACK, D], [BACK, BACK, 9], [BACK, CORNER, 9], C.cream, S.plain); k.lid([[0, 0], [CORNER, 0], [CORNER, BACK], [BACK, BACK], [BACK, CORNER], [0, CORNER]], () => Z.gutter - 0.18, C.cream, S.plain, -1); k.deep(0);
  k.beam([BACK - 0.02, BACK - 0.04, 6.35], [CORNER, BACK - 0.04, 6.35], 0.1, 0.42, C.red); k.beam([BACK - 0.04, CORNER, 6.35], [BACK - 0.04, BACK - 0.02, 6.35], 0.1, 0.42, C.red); const b = 0.65, h = 8.72; k.beam([b, b, h], [CORNER + 0.3, b, h], 0.3, 0.55, C.red); k.beam([b, CORNER + 0.3, h], [b, b, h], 0.3, 0.55, C.red); k.beam([CORNER, b, h], [CORNER, BACK, h], 0.3, 0.5, C.red); k.beam([BACK, CORNER, h], [b, CORNER, h], 0.3, 0.5, C.red);
  k.strut([3.5, 3.5, D], [CORNER - 0.6, 0.75, h], 0.2, C.red); k.strut([3.5, 3.5, D], [0.75, CORNER - 0.6, h], 0.2, C.red); k.strut([2.3, 2.3, D], [0.75, 0.75, h], 0.1, C.red); for (const [p, q] of [[[CORNER, 1.7, D], [CORNER, 0.7, h]], [[1.7, CORNER, D], [0.7, CORNER, h]]]) k.strut(p, q, 0.09, C.red); rail(k, [[1.35, CORNER], [1.35, 1.35], [CORNER, 1.35]]);
  // floor: its white edge swings out under the glass, a red beam below
  const E = [], q = (x) => { for (const [t, a, b] of bays) if (t === 'g' && x > a && x < b) return 1.2 - 0.62 * Math.sin(((x - a) / (b - a)) * Math.PI) ** 0.7; return 1.2; }; for (let i = 0, n = Math.ceil((L - 2.4) / 0.75); i <= n; i++) { const x = 1.2 + ((L - 2.4) * i) / n; E.push([x, q(x)]); }
  for (let i = 0; i + 1 < E.length; i++) { const [p, r] = [E[i], E[i + 1]]; k.quad([...p, D - 0.34], [...r, D - 0.34], [...r, D + 0.02], [...p, D + 0.02], C.white, S.plain); k.quad([...r, D - 0.34], [...p, D - 0.34], [p[0], 2.1, D - 0.34], [r[0], 2.1, D - 0.34], C.soffit, S.plain); } k.lid([...E, [L - BACK, BACK + 0.1], [BACK, BACK + 0.1]], () => D + 0.02, '#a29b8d', S.pave);
  k.beam([2, 2, D - 0.5], [L - 2, 2, D - 0.5], 0.26, 0.5, C.red); k.deep(1).lid([[2, 2], [L - 2, 2], [L - 8.4, 8.4], [8.4, 8.4]], () => Z.under + 0.12, C.soffit, S.plain, -1).deep(0); for (let x = 6.2; x < L - 6; x += (L - 12.4) / Math.round((L - 12.4) / 3.9)) k.beam([x, 2.1, Z.under], [x, 8.4, Z.under], 0.2, 0.34, C.red); k.beam([5.2, 5.2, Z.under], [L - 5.2, 5.2, Z.under], 0.24, 0.4, C.red);
}
/** Dark red railing along a line on the floor */
function rail(k, P) { const D = Z.deck; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.35)); for (const [z, r] of [[1.08, 0.035], [0.84, 0.02], [0.6, 0.02], [0.36, 0.02]]) k.tube([[...a, D + z], [...b, D + z]], r, 4, '#7d2b33', S.metal); for (let j = i ? 1 : 0; j <= n; j++) { const x = a[0] + ((b[0] - a[0]) * j) / n, y = a[1] + ((b[1] - a[1]) * j) / n; k.tube([[x, y, D], [x, y, D + 1.08]], 0.028, 4, '#7d2b33', S.metal); } } }

/** Under the upper floor: round columns whose heads branch into four struts, the ground floor well inside */
function lower(k, { A, B, plan, door }, no) {
  const L = k.wall(A, B), y = 4.2, n = plan === 'long' ? 4 : 3, IN = 8.4; { const q = [0, 1, 2, 3, 4, 5].map((i) => { const t = (i / 5) * Math.PI / 4; return [9.6 - 7.3 * Math.sin(t), 9.6 - 7.3 * Math.cos(t)]; }); const R = [...q.toReversed(), ...q.map(([x, z]) => [L - x, z])]; k.lid([...R, [L - IN, IN], [IN, IN]], () => 0.03, '#a5a095', S.pave); for (let i = 0; i + 1 < R.length; i++) k.quad([...R[i], -0.45], [...R[i + 1], -0.45], [...R[i + 1], 0.03], [...R[i], 0.03], C.stone, S.concrete); }
  for (let i = 0; i < n; i++) { const x = y + ((L - 2 * y) * i) / n; k.pole(x, y, -1.4, 1.95, 0.56, 0.56, 18, C.white, S.plain); k.pole(x, y, 1.95, 2.1, 0.62, 0.62, 18, '#b5713a', S.plain); k.lid(Array.from({ length: 12 }, (_, j) => [x + 0.62 * Math.cos(j * 0.5236), y + 0.62 * Math.sin(j * 0.5236)]), () => 2.1, '#b5713a', S.plain); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.strut([x + a * 0.25, y + b * 0.25, 2.05], [x + a * 1.75, y + b * 1.45, Z.under + 0.02], 0.17, C.red); k.beam([x - 2, y - 1.45, Z.under - 0.05], [x + 2, y - 1.45, Z.under - 0.05], 0.22, 0.3, C.red); }
  // ground floor: panes between pieces of cream wall
  k.deep(1); const cream = plan === 'long' ? [[IN, IN + 2.6], [L - IN - 7, L - IN - 4.4]] : [[L - IN - 3, L - IN]], on = []; let x = IN; for (const [a, b] of cream) { if (a > x) on.push([x, a]); k.sheet(a, 0, b, Z.under + 0.1, IN - 0.05, C.cream, S.plain); x = b; } if (x < L - IN) on.push([x, L - IN]); for (const [a, b] of on) k.glaze(a, 0.05, b, Z.under + 0.1, IN, Math.max(1, Math.round((b - a) / 1.5)), 1, C.glass, S.clear); k.deep(0);
  if (no === 0) k.pole(L - 15, 1.6, -1.2, Z.under + 0.4, 0.34, 0.34, 16, C.white, S.plain);
  if (door) { k.box(L * 0.44 - 0.35, 5.6, 0, L * 0.44 + 0.35, 6.1, 1.6, '#e2b81f', S.gloss, 'd'); k.box(L / 2 - 3.6, 5.8, 2.75, L / 2 + 1.2, IN, 2.95, C.red, S.metal); }
}

/** Stairs down the grass banks: side, place along it, width; the first of the entrance side is wide */
export const STEPS = [[0, 13.5, 2], [0, 40.5, 2], [2, 25, 5.4], [2, 36.5, 2.2], [3, 27, 2]];
export const FLAGS = [[-6.5, -44.5], [-3.7, -44.5], [-0.9, -44.5]];
/** Lamps of the car park towards Khizanishvili street */
export const POLES = [[-13, 41.6], [10, 41.6]];
/** Where the terrace ends, inwards from the gutter */
const EDGE = 2.6;
function around(k) {
  const g = k.ground; for (const [s, x, w] of STEPS) { const { A, B } = SIDES[s]; k.wall(A, B); const c = [(B[0] - A[0]), (B[1] - A[1])], l = Math.hypot(...c), e = [c[0] / l, c[1] / l], at = (x, y) => [A[0] + e[0] * x - e[1] * y, A[1] + e[1] * x + e[0] * y], h = (y) => g(...at(x, y)); let y = EDGE + 0.02, z = 0.03; for (let i = 0; i < 22 && (!i || z > h(y) + 0.02); i++) { k.box(x - w / 2, y - 0.37, z - 0.6, x + w / 2, y + 0.02, z, C.stone, S.concrete, 'd'); y -= 0.37; z -= 0.16; } for (const q of [-1, 1]) k.quad([x + q * (w / 2 + 0.12), EDGE + 0.4, 0.14], [x + q * (w / 2 + 0.12), y, h(y) + 0.14], [x + q * (w / 2 - 0.06), y, h(y) + 0.14], [x + q * (w / 2 - 0.06), EDGE + 0.4, 0.14], '#b8b4aa', S.concrete); }
  for (const [x, y] of POLES) k.lamp(x, y);
  // flags towards the street
  k.at(); FLAGS.forEach(([x, y], i) => { const z = g(x, y); k.at(x, y, z, -Math.PI / 2 + 0.5); k.pole(0, 0, -0.2, 8.2, 0.06, 0.035, 8, '#d3d6d7', S.metal); k.flag(i === 1 ? 'europe' : 'georgia', 0.04, 0, 6.8, 1.8, 1.2); }); k.at();
}

/** The ground under the raised floor counts as open: light reaches it from the side */
export const collegeTop = (x, y) => { const d = Math.min(X - Math.abs(x), Y - Math.abs(y)); return d < 5.5 ? 0 : d > DEEP - 1.7 ? Z.plate + 0.3 : Z.gutter + UP + slope * d; };
