// Where the waste containers stand, and the recesses in the pavement that leave room for them: the kerb turns in, runs behind them and comes back, and the floor is asphalt at the height of the road.
// Number, kind and whether there is a recess follow street photographs of June 2024 (KartaView and Mapillary, CC BY-SA 4.0); where a photograph shows none, they stand on the pavement or on the road before the kerb.
import { hash } from '../util.js';

/** Metres of kerb that one container takes along the street, and with its short side to the street; depth of the recess for both */
const STEP = [1.5, 1.24], DEPTH = [1.32, 1.66];
/** [x, y near the kerb, direction to the pavement, containers from the lower to the higher coordinate, how: bay, walk (on the pavement), road (before the kerb), here (just there, turned by the last number), turned with the short side to the street].
 * g galvanised with its lid, o galvanised and full, d dark plastic, b the same and full, r dark with a round lid, c cage for plastic bottles */
export const SPOTS = [
  [-119.6, -258, '-x', 'gog', 'bay'], [-123.7, -497.5, '-x', 'gogg', 'bay'], [-126.5, -787, '-x', 'oog', 'bay'], [-127.5, -877.7, '-x', 'ddd', 'bay'], [-128.7, -999.4, '-x', 'dgogg', 'bay'],
  [-4.4, -744, '+x', 'gog', 'bay', 1], [-2.1, -608, '+x', 'g', 'bay'], [-2.1, -533, '+x', 'go', 'bay'],
  [403.4, 403.4, '+y', 'rro', 'bay'], [459, 403, '+y', 'bb', 'bay'], [462.4, 403, '+y', 'c', 'road'], [499.4, 403.1, '+y', 'bb', 'bay'], [666, 403.3, '+y', 'r', 'bay'],
  [341.2, 1084.3, '+y', 'ddd', 'bay'], [220.5, 1083.6, '+y', 'd', 'road'], [300.8, 631.8, '+x', 'gggg', 'walk'], [300.8, 825.6, '+x', 'ob', 'walk'],
  [230.2, -141.6, '-y', 'rrrrgg', 'bay'], [224.4, -141.6, '-y', 'c', 'road'], [-288.8, -138.1, '-y', 'rdb', 'bay'], [-148.6, -140.3, '-y', 'rrrbbr', 'bay'],
  [711, 1072.7, '-y', 'oo', 'road'], [603, 1072.5, '-y', 'bb', 'road'], [494.5, 1073.3, '-y', 'bb', 'road'],
  [697.3, 47.4, '+y', 'ggo', 'bay'], // this one stands on the map only, its recess is assumed
  [-832.8, -164.6, '+x', 'bd', 'walk'], [-916.4, 352.2, '+x', 'gg', 'road'], // Kerchi street, panoramas of August 2023
  [-137.1, -1535.7, 0, 'oo', 'here', Math.PI / 2], [-142.2, -1647.1, '-x', 'gg', 'bay'],
];
const DIR = { '-x': [-1, 0], '+x': [1, 0], '-y': [0, -1], '+y': [0, 1] };

/** The polylines of the kerbs: [first point, number, line] */
function lines(st) { const B = st.bin, K = st.lines.indexOf('kerb'), o = []; for (let i = 0, v = 0; i < B.l_n.length; v += B.l_n[i++]) o.push({ k: B.l_k[i], kerb: B.l_k[i] === K, p: Array.from({ length: B.l_n[i] }, (_, j) => [st.l_xy[(v + j) * 2], st.l_xy[(v + j) * 2 + 1]]) }); return o; }
/** Nearest point of the kerbs: line, metres along it, distance */
function nearest(L, x, y) {
  let best = { d: 1e9 }; for (const l of L) { if (!l.kerb) continue; let s = 0; for (let j = 0; j + 1 < l.p.length; j++) { const a = l.p[j], b = l.p[j + 1], ex = b[0] - a[0], ey = b[1] - a[1], q = Math.hypot(ex, ey); if (!q) continue; const t = Math.min(Math.max(((x - a[0]) * ex + (y - a[1]) * ey) / (q * q), 0), 1), d = Math.hypot(a[0] + ex * t - x, a[1] + ey * t - y); if (d < best.d) best = { l, s: s + t * q, d, x: a[0] + ex * t, y: a[1] + ey * t, u: [ex / q, ey / q] }; s += q; } }
  return best;
}
/** Cuts line l between s0 and s1 metres: the parts before and after */
function cut(p, s0, s1) { const A = [], C = []; let s = 0; const at = (a, b, q, w) => [a[0] + ((b[0] - a[0]) * w) / q, a[1] + ((b[1] - a[1]) * w) / q]; for (let j = 0; j < p.length; j++) { if (j) { const a = p[j - 1], b = p[j], q = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s < s0 && s + q >= s0) A.push(at(a, b, q, s0 - s)); if (s <= s1 && s + q > s1) C.push(at(a, b, q, s1 - s)); s += q; } if (s < s0) A.push(p[j]); else if (s > s1) C.push(p[j]); } return [A, C]; }

/** Puts every container in its place (st.skips: [x, y, turn, kind]), cuts the recesses into the kerbs and leaves their floors in st.bays; st.racks: what people on foot walk round */
export function bays(st) {
  const B = st.bin, tip = st.furn.indexOf('dumpster'), L = lines(st), list = [], floors = [], racks = [], rack = (x, y, a, L, W) => racks.push({ x, y, c: Math.cos(a), s: Math.sin(a), L, W }); // containers of the map data far from the photographed streets stand as before, three in a row (assumed)
  for (let i = 0, n = 0; i < B.f_k.length; i++) if (B.f_k[i] === tip) { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1], a = st.f_a[i]; if (SPOTS.some((s) => Math.hypot(s[0] - x, s[1] - y) < 9.5)) continue; const q = n++ % 2 ? 'dog' : 'ggo'; for (let j = 0; j < 3; j++) list.push([x - Math.sin(a) * (j - 1) * STEP[0], y + Math.cos(a) * (j - 1) * STEP[0], a, q[j]]); rack(x, y, a, 1.1, 3 * STEP[0]); }
  for (const [x, y, dir, kinds, how, turn = 0] of SPOTS) {
    if (how === 'here') { [...kinds].forEach((k, j) => { const e = (j - (kinds.length - 1) / 2) * STEP[0]; list.push([x - Math.sin(turn) * e, y + Math.cos(turn) * e, turn, k]); }); rack(x, y, turn, 1.2, kinds.length * STEP[0] + 0.5); continue; }
    const N = nearest(L, x, y), D = DIR[dir]; if (N.d > 4) continue; let [ux, uy] = N.u; if (ux + uy < 0) { ux = -ux; uy = -uy; } let nx = -uy, ny = ux; if (nx * D[0] + ny * D[1] < 0) { nx = -nx; ny = -ny; }
    const w = STEP[turn], deep = DEPTH[turn], len = kinds.length * w, off = how === 'bay' ? (turn ? 0.76 : 0.6) : how === 'walk' ? 0.95 : -0.72, a = Math.atan2(uy, ux) - (turn ? 0 : Math.PI / 2);
    [...kinds].forEach((k, j) => { const e = (j - (kinds.length - 1) / 2) * w, r = hash(x * 3 + j * 7 + y), s = hash(x + j * 13); list.push([N.x + ux * e + nx * (off + (s - 0.5) * 0.12), N.y + uy * e + ny * (off + (s - 0.5) * 0.12), a + (r < 0.5 ? 0 : Math.PI) + (r * 7 % 1 - 0.5) * (how === 'bay' ? 0.09 : 0.2), k]); });
    { const far = how === 'bay' ? deep : how === 'walk' ? 1.5 : 0, h = (far - 2.5) / 2; if (far) rack(N.x + nx * h, N.y + ny * h, Math.atan2(uy, ux), len + 0.3, far + 2.5); } // wide on the side of the road, so that people pass behind
    if (how !== 'bay') continue; const half = len / 2 + 0.16, P = (e, h) => [N.x + ux * e + nx * h, N.y + uy * e + ny * h], [A, C] = cut(N.l.p, N.s - half, N.s + half), same = N.u[0] * ux + N.u[1] * uy > 0, back = [P(-half, deep), P(half, deep)]; if (!same) back.reverse();
    floors.push([P(-half, -0.32), P(half, -0.32), P(half, deep), P(-half, deep)]); N.l.p = [...(A.length ? A : [P(same ? -half : half, 0)]), ...back, ...(C.length ? C : [P(same ? half : -half, 0)])];
  }
  const Q = L.filter((l) => l.p.length > 1); st.l_xy = Float32Array.from(Q.flatMap((l) => l.p.flat())); B.l_n = B.l_n.constructor.from(Q.map((l) => l.p.length)); B.l_k = B.l_k.constructor.from(Q.map((l) => l.k));
  const keep = [...B.f_k.keys()].filter((i) => B.f_k[i] !== tip); st.f_xy = Float32Array.from([...keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]), ...list.flatMap((c) => [c[0], c[1]])]); st.f_a = Float32Array.from([...keep.map((i) => st.f_a[i]), ...list.map((c) => c[2])]);
  B.f_h = B.f_h.constructor.from([...keep.map((i) => B.f_h[i]), ...list.map(() => 12)]); B.f_k = B.f_k.constructor.from([...keep.map((i) => B.f_k[i]), ...list.map(() => tip)]);
  // no shrub grows and no car made up by rule parks where they stand
  const by = (x, y, r) => list.some((c) => Math.hypot(c[0] - x, c[1] - y) < r); for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && by(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 0.95)) B.v_h[i] = 0;
  const cars = [...st.c_a.keys()].filter((i) => { const c = Math.cos(st.c_a[i]), s = Math.sin(st.c_a[i]); return !list.some(([x, y]) => { const dx = x - st.c_xy[i * 2], dy = y - st.c_xy[i * 2 + 1]; return Math.abs(dx * c + dy * s) < 2.95 && Math.abs(dy * c - dx * s) < 1.55; }); }); st.c_xy = Float32Array.from(cars.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]])); st.c_a = Float32Array.from(cars.map((i) => st.c_a[i]));
  st.skips = list; st.bays = floors; st.racks = racks; return st;
}
