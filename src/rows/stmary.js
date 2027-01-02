// Church of St Mary behind the Akhmeteli theatre: a church of tuff blocks between bare concrete posts and bands, a drum of twelve sides under a pale metal cone; before it the gate house with an open belfry and the
// wall with round stones along its top and crosses in it. After two photographs of 2011 in a church magazine (looked at only, their cameras worked out), its text (24 by 18 metres, 33 metres high) and satellite
// pictures of 2020, 2022 and 2025. Seen: the north, west and south sides, the gate and the wall from outside. Assumed: the small windows of the east wall, the back of the gate house, the doors, where the wall ends.
import { opener } from './parts.js';
import { S } from './kit.js';
import { TEMKA } from './sheet.js';

const TUFF = '#a69683', CAST = '#aaa294', SHEET = '#a3aaa4', WHITE = '#e4e4df', PALE = '#d6cec1', DARK = '#26292b', IRON = '#2a2826', CONE = '#c3c8c5', GOLD = '#b39a5a';
/** Courses of cut blocks: what `draw` adds as brick gets joints w by h metres */
const blocks = (k, draw, w = 0.5, h = 0.23) => { const i = k.v; draw(); for (let j = i; j < k.v; j++) { k.u[j * 2] *= 0.26 / w; k.u[j * 2 + 1] *= 0.078 / h; } };
const round = (u, r, zs, n = 8) => Array.from({ length: n + 1 }, (_, i) => [u + r * Math.cos((Math.PI * i) / n), zs + r * Math.sin((Math.PI * i) / n)]);
/** Opening with a round head: u its middle, from z0 to z1, w wide */
const arch = (u, z0, z1, w, n = 8) => [[u - w / 2, z0], [u + w / 2, z0], ...round(u, w / 2, z1 - w / 2, n)];
/** Wall of blocks with openings of some depth; wins: [u, z0, z1, w, frame, depth, back] */
function wall(k, out, wins = [], { col = TUFF, m = S.brick, n = 6 } = {}) {
  const cuts = wins.map(([u, a, b, w]) => arch(u, a, b, w, n)); blocks(k, () => k.poly(out, 0, col, m, cuts));
  wins.forEach(([u, a, b, w, frame, d = 0.22, back = '#5f6f78'], i) => { const c = cuts[i]; c.forEach((p, j) => { const q = c[(j + 1) % c.length]; k.quad([p[0], 0, p[1]], [p[0], d, p[1]], [q[0], d, q[1]], [q[0], 0, q[1]], frame || CAST, S.plaster); }); if (back) k.poly(c, d, back, d < 0.5 ? S.glass : S.plaster); if (frame) { const r = arch(u, a - 0.08, b + 0.08, w + 0.16, n); k.poly(r, -0.03, frame, S.plain, [c]); if (b - a > 1.6) k.box(u - w / 2, 0.14, a + (b - a) * 0.3, u + w / 2, 0.2, a + (b - a) * 0.3 + 0.08, frame, S.plain, 'lrb'); } });
}
/** Bare concrete on a wall: posts [u0, u1, z0, z1] */
const cast = (k, list) => { for (const [a, c, b, d] of list) k.sheet(a, b, c, d, -0.02, CAST, S.plaster); };
/** A cross standing on z: h high, in the plane of the axes */
const cross = (k, x, y, z, h, col = GOLD) => { const t = 0.045; k.box(x - t, y - t, z, x + t, y + t, z + h, col, S.metal, 'd'); k.box(x - h * 0.24, y - t, z + h * 0.66, x + h * 0.24, y + t, z + h * 0.66 + 2 * t, col, S.metal); };
/** Cone over a ring of n sides with a hanging edge and ribs */
function cone(k, x, y, n, r, z, top, col, turn) {
  const at = (i, q) => [x + q * Math.cos(turn + (i * 2 * Math.PI) / n), y + q * Math.sin(turn + (i * 2 * Math.PI) / n)];
  for (let i = 0; i < n; i++) { const a = at(i, r), b = at(i + 1, r); k.quad([...a, z], [...b, z], [...b, z + 0.28], [...a, z + 0.28], '#6f716d', S.metal); k.quad([...at(i, r * 0.8), z], [...at(i + 1, r * 0.8), z], [...b, z], [...a, z], '#77756d', S.plaster); k.quad([...a, z + 0.28], [...b, z + 0.28], [x, y, top], [x, y, top], col, S.metal); k.beam([...a, z + 0.3], [x, y, top + 0.02], 0.05, 0.05, '#a9aeab', S.metal); for (const t of [0.3, 0.62]) { const q = r * (1 - t), h = z + 0.3 + (top - z - 0.28) * t; k.beam([...at(i, q), h], [...at(i + 1, q), h], 0.03, 0.03, '#a9aeab', S.metal); } }
}

/** Zero of the church, its west end and its axis in the metres of the model; heights from the zero: eaves and ridges */
const M0 = 30.3, X0 = -0.3, AXIS = 7.9, NAVE = 4.4, SIDE = 9, WEST = 3.85, EAST = 27.9, ARM = [13.5, 20.6], REACH = 8.05, HUB = 17.05, EAVE = 13.4, RIDGE = 15.5, LOW = 7.6, LEAN = 9.7, PLINTH = 15.9, CROWN = 23.5, TIP = 30.95;
export const marychurchTop = (u, v) => {
  const x = u - X0, y = Math.abs(v - AXIS), r = Math.hypot(x - HUB, y); if (r < 0.8) return 32.6; if (r < 4) return TIP - ((TIP - CROWN) * r) / 4; if (y > SIDE || x < 0 || x > EAST) return 0.4;
  if (x < WEST) return y < 4.35 ? 8.2 - (y * 1.8) / 4.35 : 5 - ((y - 4.35) * 1.7) / 4.65; if (y < NAVE) return RIDGE - (y * (RIDGE - EAVE)) / NAVE; if (x > ARM[0] && x < ARM[1]) return y < REACH ? 15.2 - Math.abs(x - 17.05) * 0.53 : 0.4; return LEAN - ((y - NAVE) * (LEAN - LOW)) / (SIDE - NAVE);
};
export function marychurch(ground) {
  const k = opener(TEMKA, M0)(ground), o = [X0, AXIS], P = (x, y) => [x + o[0], y + o[1]], Z = (z) => M0 + z, lo = -1.8, W = (a, b) => k.wall(P(...a), P(...b)), up = (L) => L.map(([u, z]) => [u, Z(z)]), win = (u, a, b, w, ...r) => [u, Z(a), Z(b), w, ...r], posts = (L) => cast(k, L.map(([a, b, c, d]) => [a, b, Z(c), Z(d)]));
  /** Sheet roof from the edge a-b up to c-d, with a seam every metre and its dark edge */
  const roof = (a, b, c, d, col = SHEET) => { const A = [a, b, c, d].map(([x, y, z]) => [...P(x, y), Z(z)]), mid = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), n = Math.round(Math.hypot(...A[0].map((v, i) => v - A[1][i]))); k.at(); k.quad(...A, col, S.metal); for (let i = 0; i <= n; i++) { const p = mid(A[0], A[1], i / n), q = mid(A[3], A[2], i / n); k.beam([p[0], p[1], p[2] + 0.03], [q[0], q[1], q[2] + 0.03], 0.05, 0.05, '#8b938e', S.metal); } };
  /** The top of a gable wall, which stands a little above the roof: points from left to right as seen from outside */
  const coping = (L, t = 0.35) => { for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i]; k.quad([a, 0, Z(b)], [c, 0, Z(d)], [c, t, Z(d)], [a, t, Z(b)], CAST, S.plaster); k.quad([c, t, Z(d - 0.5)], [a, t, Z(b - 0.5)], [a, t, Z(b)], [c, t, Z(d)], CAST, S.plaster); } };
  const H = 0.28; // how far the gables stand above the roofs
  // the porch to the west: a deep pale niche behind a round arch, lower parts on both sides
  W([0, SIDE], [0, -SIDE]); { const top = [[0, 3.3 + H], [4.65, 5 + H], [4.65, 6.4 + H], [9, 8.2 + H], [13.35, 6.4 + H], [13.35, 5 + H], [18, 3.3 + H]]; wall(k, up([[0, lo], [18, lo], ...[...top].reverse()]), [win(3, 1.3, 2.5, 0.7, WHITE), win(15, 1.3, 2.5, 0.7, WHITE), win(9, 0, 5, 4, '', 1.5, PALE)], { n: 12 }); coping(top); posts([[4.5, 5.1, lo, 4.2], [12.9, 13.5, lo, 4.2], [0, 0.5, lo, 3.2], [17.5, 18, lo, 3.2], [0.5, 4.5, 2.9, 3.25], [13.5, 17.5, 2.9, 3.25]]); k.poly([...round(9, 2.85, Z(3), 12), ...round(9, 2.02, Z(3), 12).reverse()], -0.02, CAST, S.plaster); k.box(8.1, 1.42, Z(0), 9.9, 1.49, Z(2.5), '#5a3d28', S.wood, 'd'); k.box(6.9, -0.9, Z(lo), 11.1, 1.5, Z(0.02), '#a39c8f', S.plaster, 'd'); }
  for (const s of [1, -1]) { const e = (y) => s * y; s > 0 ? W([WEST, SIDE], [0, SIDE]) : W([0, -SIDE], [WEST, -SIDE]); wall(k, up([[0, lo], [WEST, lo], [WEST, 3.3], [0, 3.3]])); s > 0 ? W([WEST, 4.35], [0, 4.35]) : W([0, -4.35], [WEST, -4.35]); wall(k, up([[0, 4.6], [WEST, 4.6], [WEST, 6.4], [0, 6.4]])); roof([0.3, e(SIDE + 0.25), 3.24], [WEST, e(SIDE + 0.25), 3.24], [WEST, e(4.35), 5.05], [0.3, e(4.35), 5.05]); roof([0.3, e(4.6), 6.34], [WEST, e(4.6), 6.34], [WEST, 0, 8.24], [0.3, 0, 8.24]); }
  // the west and the east wall over the whole width, the high middle with the gable and the sides under their lean-to roofs
  const face = [[0, LOW + H], [4.6, LEAN + H], [4.6, EAVE + H], [9, RIDGE + H], [13.4, EAVE + H], [13.4, LEAN + H], [18, LOW + H]], rim = up([[0, lo], [18, lo], ...[...face].reverse()]), bands = [[4.45, 4.95, 0, EAVE], [13.05, 13.55, 0, EAVE], [0, 0.55, lo, LOW], [17.45, 18, lo, LOW], [0.55, 4.45, 6.5, 6.9], [13.55, 17.45, 6.5, 6.9], [4.95, 13.05, 11.6, 12]];
  W([WEST, SIDE], [WEST, -SIDE]); wall(k, rim, [win(7.4, 7.9, 11.05, 0.55, WHITE), win(10.6, 7.9, 11.05, 0.55, WHITE), win(2.4, 4.4, 5.6, 0.65, WHITE), win(15.6, 4.4, 5.6, 0.65, WHITE)]); coping(face); posts(bands);
  W([EAST, -SIDE], [EAST, SIDE]); wall(k, rim, [win(9, 5.2, 7.7, 0.45, WHITE), win(3.9, 3.9, 5.4, 0.45, WHITE), win(14.1, 3.9, 5.4, 0.45, WHITE)]); coping(face); posts(bands);
  for (const s of [1, -1]) {
    const e = (y) => s * y, along = (a, b, y) => (s > 0 ? W([b, y], [a, y]) : W([a, -y], [b, -y])), U = (x, a, b) => (s > 0 ? b - x : x - a);
    for (const [a, b, wins] of [[WEST, ARM[0], [8, 10.35, 12.7]], [ARM[1], EAST, [24.25]]]) {
      const L = along(a, b, SIDE); wall(k, up([[0, lo], [L, lo], [L, LOW], [0, LOW]]), wins.map((x) => win(U(x, a, b), 3, 5.7, 0.42, WHITE))); posts([[0, 0.4, lo, LOW], [L - 0.4, L, lo, LOW], [0.4, L - 0.4, LOW - 0.35, LOW]]);
      along(a, b, NAVE); wall(k, up([[0, LEAN - 0.3], [L, LEAN - 0.3], [L, EAVE], [0, EAVE]])); posts([[0, L, 10.6, 10.95], [0, L, EAVE - 0.3, EAVE], [L / 2 - 0.2, L / 2 + 0.2, LEAN, EAVE]]);
      const p = a === WEST ? a + 0.3 : a, q = b === EAST ? b - 0.3 : b; roof([p, e(SIDE + 0.3), LOW - 0.08], [q, e(SIDE + 0.3), LOW - 0.08], [q, e(NAVE), LEAN], [p, e(NAVE), LEAN]);
      const x = a === WEST ? b : a; (s > 0) === (a === WEST) ? W([x, REACH], [x, SIDE]) : W([x, s * (s > 0 ? SIDE : REACH)], [x, s * (s > 0 ? REACH : SIDE)]); k.sheet(0, Z(lo), SIDE - REACH, Z(LOW), 0, CAST, S.plaster); // the end beside the arm
    }
    // the arms with their gables and two slits each
    const L = along(...ARM, REACH), top = [[0, 13.3 + H], [L / 2, 15.2 + H], [L, 13.3 + H]]; wall(k, up([[0, lo], [L, lo], ...[...top].reverse()]), [win(L / 2 - 1.2, 7.8, 10.8, 0.42, WHITE), win(L / 2 + 1.2, 7.8, 10.8, 0.42, WHITE)]); coping(top); posts([[0, 0.5, lo, 13.3], [L - 0.5, L, lo, 13.3], [0.5, L - 0.5, 6.5, 6.9], [0.5, L - 0.5, 11.75, 12.05]]);
    for (const [x, t] of [[ARM[0], 1], [ARM[1], 0]]) { (s > 0) === !!t ? W([x, s > 0 ? REACH : -NAVE], [x, s > 0 ? NAVE : -REACH]) : W([x, s > 0 ? NAVE : -REACH], [x, s > 0 ? REACH : -NAVE]); wall(k, up([[0, LOW - 0.6], [REACH - NAVE, LOW - 0.6], [REACH - NAVE, 13.3], [0, 13.3]])); }
    for (const x of ARM) { const t = x < HUB ? -0.25 : 0.25, E = [x + t, e(REACH - 0.3), 13.2], F = [x + t, e(0), 13.2]; roof(E, F, [HUB, 0, 15.25], [HUB, e(REACH - 0.3), 15.25]); }
    roof([WEST + 0.3, e(NAVE + 0.3), EAVE - 0.12], [EAST - 0.3, e(NAVE + 0.3), EAVE - 0.12], [EAST - 0.3, 0, RIDGE + 0.03], [WEST + 0.3, 0, RIDGE + 0.03]);
  }
  // the drum on its square foot: twelve sides, a tall slit in each, open below and glazed above
  const C = P(HUB, 0), Q = [[-3.5, -3.5], [3.5, -3.5], [3.5, 3.5], [-3.5, 3.5]].map(([x, y]) => [C[0] + x, C[1] + y]), R = Array.from({ length: 12 }, (_, i) => { const t = Math.PI / 12 + (i * Math.PI) / 6; return [C[0] + 3.5 * Math.cos(t), C[1] + 3.5 * Math.sin(t)]; });
  Q.forEach((a, i) => { const L = k.wall(a, Q[(i + 1) % 4]); k.sheet(0, Z(13), L, Z(PLINTH), 0, CAST, S.plaster); }); k.at(); k.flat(Q, Z(PLINTH), CAST, S.plaster);
  R.forEach((a, i) => { const L = k.wall(a, R[(i + 1) % 12]), m = L / 2, w = 0.21, a0 = Z(18.2), b0 = Z(22.2), c = [[m - w, a0], [m + w, a0], [m + w, b0], [m - w, b0]]; k.poly([[0, Z(PLINTH - 0.1)], [L, Z(PLINTH - 0.1)], [L, Z(CROWN)], [0, Z(CROWN)]], 0, '#aca396', S.plaster, [c]); c.forEach((p, j) => { const q = c[(j + 1) % 4]; k.quad([p[0], 0, p[1]], [p[0], 0.3, p[1]], [q[0], 0.3, q[1]], [q[0], 0, q[1]], CAST, S.plaster); }); k.sheet(m - w, a0, m + w, a0 + 1.25, 0.3, DARK, S.plain); k.sheet(m - w, a0 + 1.25, m + w, b0, 0.12, '#cfd6d8', S.gloss); k.poly([[m - w - 0.06, a0 + 1.2], [m + w + 0.06, a0 + 1.2], [m + w + 0.06, b0 + 0.06], [m - w - 0.06, b0 + 0.06]], -0.02, WHITE, S.plain, [[[m - w, a0 + 1.26], [m + w, a0 + 1.26], [m + w, b0], [m - w, b0]]]); });
  k.at(); cone(k, ...C, 12, 4.05, Z(CROWN), Z(TIP), CONE, Math.PI / 12); cross(k, ...C, Z(TIP - 0.1), 2.4); return { k };
}

/** The gate house: a deep arch with iron leaves between two white niches, a higher body set back above lower sides, an open belfry of eight sides. x along its front from the east corner, y inwards */
const G0 = 32.3, GW = 10.5, GD = 5.1, MID = GW / 2;
export const marygateTop = (x, y) => { const r = Math.hypot(x - MID, y - GD / 2); if (r < 0.3) return 19; if (r < 2.5) return 17.7 - r * 1.8; if (x < 0 || x > GW || y < 0 || y > GD) return 0.3; const d = Math.min(x, GW - x); return d < 0.75 ? 4 : Math.min(8.15, 7.2 + ((d - 0.75) * 0.95) / 2.15); };
export function marygate(ground) {
  const k = opener(TEMKA, G0)(ground), Z = (z) => G0 + z, lo = -1.4, up = (L) => L.map(([u, z]) => [u, Z(z)]), win = (u, a, b, w) => [u, Z(a), Z(b), w, '', 0.3, DARK], big = [[3.85, Z(lo)], [6.65, Z(lo)], ...round(MID, 1.4, Z(3.65), 12)], ow = 1.4;
  const high = [[0.75, 7.2], [2.9, 8.15], [7.6, 8.15], [9.75, 7.2]], out = up([[0, lo], [GW, lo], [GW, 3.86], [9.75, 4.33], ...[...high].reverse(), [0.75, 4.33], [0, 3.86]]);
  for (const back of [0, 1]) {
    back ? k.wall([GW, GD], [0, GD]) : k.wall([0, 0], [GW, 0]); const holes = [win(MID, 6.45, 7.7, 0.4), win(2.1, 4.85, 6.4, 0.36), win(GW - 2.1, 4.85, 6.4, 0.36)], cuts = [big, ...holes.map(([u, a, b, w]) => arch(u, a, b, w, 5))]; blocks(k, () => k.poly(out, 0, TUFF, S.brick, cuts), 0.62, 0.29);
    holes.forEach(([, , , , , d], i) => { const c = cuts[i + 1]; c.forEach((p, j) => { const q = c[(j + 1) % c.length]; k.quad([p[0], 0, p[1]], [p[0], d, p[1]], [q[0], d, q[1]], [q[0], 0, q[1]], CAST, S.plaster); }); k.poly(c, d, DARK, S.plain); });
    for (const [a, b] of [[0, 2.95], [GW - 2.95, GW]]) { // the lower part of concrete with a white niche in it
      const m = (a + b) / 2 + (a ? -0.18 : 0.18) * -1, n = arch(m, Z(0), Z(3.2), 2.05, 10), e = a ? [[a, lo], [b, lo], [b, 3.84], [9.75, 4.3], [a, 4.3]] : [[a, lo], [b, lo], [b, 4.3], [0.75, 4.3], [a, 3.84]]; if (back) { k.poly(up(e), -0.03, CAST, S.plaster); continue; }
      k.poly(up(e), -0.03, CAST, S.plaster); k.poly(n, -0.04, PALE, S.plaster); k.poly(arch(m + 0.16, Z(0), Z(2.95), 1.5, 10), -0.05, '#cbc2b5', S.plaster); k.poly(arch(m + 0.3, Z(0), Z(2.8), 1.1, 10), -0.06, '#d9d2c6', S.plaster); k.box(m - 1.02, -0.1, Z(2), m - 0.5, -0.03, Z(2.12), '#e0dacf', S.plaster);
    }
    k.poly([[2.95, Z(lo)], [3.85, Z(lo)], ...round(MID, 1.4, Z(3.65), 12).reverse(), [6.65, Z(lo)], [7.55, Z(lo)], [7.55, Z(5.6)], [2.95, Z(5.6)]], -0.02, CAST, S.plaster); cast(k, [[2.75, 3, Z(5.6), Z(8.1)], [7.5, 7.75, Z(5.6), Z(8.1)]]);
  }
  k.at(); big.forEach((p, j) => { const q = big[(j + 1) % big.length]; if (j) k.quad([p[0], 0, p[1]], [p[0], GD, p[1]], [q[0], GD, q[1]], [q[0], 0, q[1]], j === 1 || j === big.length - 1 ? '#9a8975' : '#8f8473', S.plaster); }); k.box(3.85, 0, Z(lo), 6.65, GD, Z(Math.max(k.here(MID, 0), k.here(MID, GD)) - G0 + 0.03), '#98938a', S.plaster, 'd');
  // iron leaves that rise towards the middle, a white cross on each
  { const g = Math.max(k.here(MID, 0), k.here(MID, GD)) + 0.06; for (const s of [-1, 1]) { const a = MID + s * 1.36, b = MID + s * 0.02, h = (t) => 2.25 + 0.75 * Math.sin(t * 1.35), X = (t) => a + (b - a) * t; for (let i = 0; i <= 10; i++) { const t = i / 10, x = X(t); k.box(x - 0.014, 0.8, g, x + 0.014, 0.83, g + h(t), IRON, S.metal, 'dub'); if (i) for (const o of [0, -0.3]) k.beam([X(t - 0.1), 0.81, g + h(t - 0.1) + o], [x, 0.81, g + h(t) + o], 0.045, 0.045, IRON, S.metal); } for (const z of [0.08, 0.95]) k.box(Math.min(a, b), 0.79, g + z, Math.max(a, b), 0.84, g + z + 0.05, IRON, S.metal, 'b'); const c = X(0.5); for (const [w, t] of [[0.24, 0.07], [0.07, 0.24]]) k.box(c - w, 0.76, g + 1.3 - t, c + w, 0.79, g + 1.3 + t, WHITE, S.metal, 'b'); } }
  // the sides: a low wall with a slit under a sheet of waves, the higher wall set back
  const sheet = (a, b, c, d) => k.quad(...[a, b, c, d].map(([x, y, z]) => [x, y, Z(z)]), '#b3b5b0', S.rib);
  for (const s of [0, 1]) {
    const X = (x) => (s ? GW - x : x); for (const [x, a, b, z0, z1, t] of [[0, lo, 3.84, 2.3, 3.45, 2.6], [0.75, 4, 7.2, 4.85, 6.4, 2.36]]) { s ? k.wall([X(x), 0], [X(x), GD]) : k.wall([X(x), GD], [X(x), 0]); const w = win(s ? t : GD - t, z0, z1, 0.46), c = arch(w[0], w[1], w[2], 0.46, 5); blocks(k, () => k.poly(up([[0, a], [GD, a], [GD, b], [0, b]]), 0, TUFF, S.brick, [c]), 0.62, 0.29); c.forEach((p, j) => { const q = c[(j + 1) % c.length]; k.quad([p[0], 0, p[1]], [p[0], 0.3, p[1]], [q[0], 0.3, q[1]], [q[0], 0, q[1]], CAST, S.plaster); }); k.poly(c, 0.3, DARK, S.plain); if (!x) cast(k, [[0, 0.35, Z(lo), Z(3.84)], [GD - 0.35, GD, Z(lo), Z(3.84)], [0.35, GD - 0.35, Z(3.55), Z(3.84)]]); }
    k.at(); const f = (x, y, z) => [X(x), y, z], P = [f(-0.3, GD + 0.15, 3.78), f(-0.3, -0.15, 3.78), f(0.76, -0.15, 4.4), f(0.76, GD + 0.15, 4.4)], R = [f(0.45, GD + 0.2, 7.12), f(0.45, -0.2, 7.12), f(2.9, -0.2, 8.22), f(2.9, GD + 0.2, 8.22)]; sheet(...P); sheet(...R);
  }
  sheet([2.9, -0.2, 8.22], [7.6, -0.2, 8.22], [7.6, GD + 0.2, 8.22], [2.9, GD + 0.2, 8.22]);
  // the belfry: eight arches on pillars, crosses over them, a cone of pale metal
  const r = 2.2, V = (q, i) => { const t = Math.PI / 8 + (i * Math.PI) / 4; return [MID + q * Math.cos(t), GD / 2 + q * Math.sin(t)]; };
  for (let i = 0; i < 8; i++) for (const [a, b, q] of [[V(r, i), V(r, i + 1), 1], [V(r - 0.38, i + 1), V(r - 0.38, i), 0]]) { const L = k.wall(a, b), m = L / 2, w = q ? 0.55 : 0.43, top = Z(13.25), A = round(m, w, Z(11.35), 8); k.poly([[0, Z(7.9)], [m - w, Z(7.9)], ...[...A].reverse(), [m + w, Z(7.9)], [L, Z(7.9)], [L, top], [0, top]], 0, q ? CAST : '#8d8678', S.plaster); if (q) { const J = [[m - w, Z(8.1)], ...[...A].reverse(), [m + w, Z(8.1)]]; for (let j = 1; j < J.length; j++) { const p = J[j - 1], e = J[j]; k.quad([p[0], 0, p[1]], [p[0], 0.37, p[1]], [e[0], 0.37, e[1]], [e[0], 0, e[1]], '#968e7f', S.plaster); } for (const s of [-1, 1]) k.box(m + s * w - 0.09, -0.05, Z(11.2), m + s * w + 0.09, 0.06, Z(11.34), '#b0a797', S.plaster); k.sheet(m - 0.04, Z(12.35), m + 0.04, Z(13.05), -0.03, '#7c7365', S.plaster); k.sheet(m - 0.22, Z(12.68), m + 0.22, Z(12.76), -0.03, '#7c7365', S.plaster); } }
  k.at(); k.flat(Array.from({ length: 8 }, (_, i) => V(r, i)), Z(8.3), '#8d8a82', S.roof); k.pole(MID, GD / 2, Z(10.6), Z(11.1), 0.28, 0.13, 10, '#7a5f33', S.metal); k.pole(MID, GD / 2, Z(11.1), Z(13.2), 0.02, 0.02, 4, IRON, S.metal);
  cone(k, MID, GD / 2, 8, 2.55, Z(13.2), Z(17.7), '#c9d2d2', Math.PI / 8); cross(k, MID, GD / 2, Z(17.6), 2.25); return { k };
}

/** The wall on both sides of the gate house: [x, y] on the board from the theatre to the gate and from the gate to the trees */
export const spot = (u, v) => { const c = Math.cos(0.5819), s = Math.sin(0.5819); return [-550.8 + u * c - v * s, -1478.3 + u * s + v * c]; };
export const MARYGATE = { o: spot(31.8, 35.2), a: 0.5819 + 2.54 }, MARYWALL = [-554, -1432, 42];
export function marywall(ground) {
  const k = opener(TEMKA, 0)(ground), P = (u, v) => { const [x, y] = spot(u, v); return [x - MARYWALL[0], y - MARYWALL[1]]; }, STEP = 1.14, ROCK = '#a59c8d', D = 0.42;
  const run = (A, B, gate) => {
    const full = k.wall(A, B), n = Math.round(full / STEP), d = full / n, top = []; for (let i = 0; i <= n; i++) top.push(k.here(i * d, 0) + 2.25);
    for (let i = 0; i < n; i++) {
      const a = i * d, b = a + d, m = a + d / 2, z = (top[i] + top[i + 1]) / 2, lo = Math.min(k.here(a), k.here(b)) - 0.5;
      if (i === gate) { const g = k.here(m) + 0.06; for (let j = 0; j <= 8; j++) { const x = a + 0.06 + ((d - 0.12) * j) / 8; k.box(x - 0.012, 0.18, g, x + 0.012, 0.21, z - 0.2, IRON, S.metal, 'dub'); } for (const t of [0.15, 1, 1.8]) k.box(a, 0.17, g + t, b, 0.22, g + t + 0.04, IRON, S.metal, 'b'); for (const [w, t] of [[0.17, 0.05], [0.05, 0.17]]) k.box(m - w, 0.14, g + 1.4 - t, m + w, 0.17, g + 1.4 + t, WHITE, S.metal, 'b'); continue; }
      const holed = i % 4 === 2 && i !== gate, c = k.here(m) + 1.35, w = 0.4, t = 0.1, H = holed ? [[m - t, c - 0.55], [m + t, c - 0.55], [m + t, c - t], [m + w, c - t], [m + w, c + t], [m + t, c + t], [m + t, c + 0.4], [m - t, c + 0.4], [m - t, c + t], [m - w, c + t], [m - w, c - t], [m - t, c - t]] : null;
      for (const y of [0, D]) { const o = k.o; if (y) k.at0([...o], b, D, Math.PI); blocks(k, () => k.poly([[y ? 0 : a, lo], [y ? d : b, lo], [y ? d : b, z], [y ? 0 : a, z]], 0, ROCK, S.brick, H && !y ? [H] : []), 0.55, 0.27); k.o = o; }
      if (H) { H.forEach((p, j) => { const q = H[(j + 1) % 12]; k.quad([p[0], 0, p[1]], [p[0], 0.2, p[1]], [q[0], 0.2, q[1]], [q[0], 0, q[1]], '#8f8779', S.plaster); }); k.poly(H, 0.2, '#4b4740', S.plain); }
      k.quad([a, 0, z], [b, 0, z], [b, D, z], [a, D, z], '#9b9384', S.plaster); if (i % 4 === 0) k.box(a - 0.02, -0.07, lo, a + 0.42, D + 0.07, z + 0.02, '#9d9586', S.plaster, 'd');
      const Q = round(m, 0.42, z, 7); for (const y of [0.05, D - 0.05]) k.poly(Q, y, '#98907f', S.plaster); for (let j = 1; j < Q.length; j++) k.quad([Q[j - 1][0], 0.05, Q[j - 1][1]], [Q[j - 1][0], D - 0.05, Q[j - 1][1]], [Q[j][0], D - 0.05, Q[j][1]], [Q[j][0], 0.05, Q[j][1]], '#a0988a', S.plaster);
    }
    k.at();
  };
  run(P(22.8, 41.3), P(11.4, 49)); run(P(45.3, 25.4), P(40.9, 28.5)); run(P(40.9, 28.5), P(36.6, 31.5), 3); run(P(36.6, 31.5), P(32, 34.9));
  // the bed in the shape of a cross in the yard north of the church
  { const C = P(14, 27.8), z = k.here(...C), c = Math.cos(0.5819), s = Math.sin(0.5819), b = (w, h) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [C[0] + x * c - y * s, C[1] + x * s + y * c]); for (const [w, h] of [[2.7, 0.65], [0.65, 2.4]]) { const R = b(w, h); k.hull(R, z - 0.5, z + 0.3, '#cfc9bb', S.plaster); k.flat(R, z + 0.3 + (w > 1 ? 0 : 0.01), '#d6d0c3', S.plaster); } }
  return { k };
}
