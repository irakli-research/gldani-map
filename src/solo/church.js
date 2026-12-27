// St George's church of Lomisi beside Khizanishvili street: the hall of the church, the bell tower of brick, a chapel of stone and the wall round the yard.
// Tower, chapel, wall and gate follow street photographs of June 2024. Of the church itself they show only the gable behind cypresses: its walls and windows are assumed.
// Axes: from the middle of the west front of the church, x to the right as seen from the street, y along the nave, height above the yard.
import { S, Solo } from './tools.js';
import { foot, BANKS } from '../banks/place.js';

export const CHURCH = { x: -100.45, y: -315.55, a: -1.0555, z: 63.5, W: 4.55, L: 19.1 };
const c = Math.cos(CHURCH.a), s = Math.sin(CHURCH.a), into = (x, y) => [(x - CHURCH.x) * c + (y - CHURCH.y) * s, (y - CHURCH.y) * c - (x - CHURCH.x) * s];
const STONE = '#a8a59a', PALE = '#c4bba0', BRICK = '#98705f', DARKBRICK = '#84604f', TILE = '#a47866', OLD = '#7c7064', LEAD = '#97a39c', IRON = '#222326', LINE = '#a9836f', WALLSTONE = '#a09d92';
const CHAPEL = { x: 0, y0: 0, y1: 5, w: 2.2, ze: 5.2, zr: 7 }, SPOT = [1, -6.26] /* middle of the chapel's gable: its ridge runs across the nave */, TOWER = { x: 9.55, y: -6.4, r: 2.5, top: 11, floor: 11.35, head: 15.5, tip: 19.4, oct: 2.02 };

function hall(k, { x, y0, y1, w, ze, zr }, col) {
  const at = [[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]]; at.forEach((p, i) => { const L = k.wall(p, at[(i + 1) % 4]); i % 2 ? k.sheet(0, -0.8, L, ze, 0, col, S.sand) : k.poly([[0, -0.8], [L, -0.8], [L, ze], [L / 2, zr], [0, ze]], 0, col, S.sand); }); k.at();
}
export function church() {
  const k = new Solo(), { W, L } = CHURCH, H = { x: 0, y0: 0, y1: L, w: W, ze: 8.4, zr: 12.2 }; hall(k, H, PALE); k.gable(0, 0, L, W, H.ze, H.zr, 0.35, [OLD, TILE]);
  // west front: portal and window; three narrow windows on either side
  k.wall([-W, 0], [W, 0]); k.plate([[W - 1.1, -0.6], [W + 1.1, -0.6], ...k.arc(W - 0.9, W + 0.9, 2.2, 8, 0.2).reverse()], 0, 0.1, STONE, S.sand); k.poly([[W - 0.8, -0.6], [W + 0.8, -0.6], ...k.arc(W - 0.8, W + 0.8, 2.2).reverse()], -0.11, '#4a3323', S.wood); k.slit(W, 5.6, 0.55, 1.7, STONE, S.sand); k.cross(W, -0.1, H.zr + 0.05, 1.5);
  for (const [a, b] of [[[W, 0], [W, L]], [[-W, L], [-W, 0]]]) { k.wall(a, b); for (const x of [3.6, 9.5, 15.4]) k.slit(x, 3.4, 0.5, 2, STONE, S.sand); k.box(0, -0.12, H.ze - 0.42, L, 0, H.ze - 0.1, STONE, S.sand); }
  // the round apse with a lower roof
  k.at(); const n = 10, R = 3, A = Array.from({ length: n + 1 }, (_, i) => { const t = (Math.PI * i) / n; return [Math.cos(t) * R, L + Math.sin(t) * R]; }); let u = 0; for (let i = 0; i < n; i++) { const [p, q] = [A[i], A[i + 1]], d = Math.hypot(q[0] - p[0], q[1] - p[1]), o = (e) => [e[0] * 1.08, L + (e[1] - L) * 1.08]; k.quad([...p, -0.8], [...q, -0.8], [...q, 6.2], [...p, 6.2], PALE, S.sand, [[u, 0], [u + d, 0], [u + d, 7], [u, 7]]); k.quad([...o(p), 6.15], [...o(q), 6.15], [0, L, 8.3], [0, L, 8.3], TILE, S.tile, [[u, 0], [u + d, 0], [u + d / 2, 3.6], [u + d / 2, 3.6]]); u += d; }
  return { k };
}
export const churchTop = (x, y) => (Math.abs(x) < 0.4 && Math.abs(y) < 0.4 ? 13.8 /* the cross */ : Math.abs(x) < CHURCH.W + 0.4 && y > -0.4 && y < CHURCH.L + 0.4 ? 12.2 - Math.abs(x) * 0.83 : Math.hypot(x, y - CHURCH.L) < 3.2 && y > 0 ? 7.5 : 0.3);

/** Corners of the wall round the yard: along the inner edge of the pavement, round the corner of the side street. Board metres */
export const WALL = (() => { const b = BANKS.find((q) => q.at === 'inner'), at = (y) => [foot(b, y) - 1.2, y]; return { long: [-320.2, -303, -287, -271, -256.5].map(at), turn: [[-106.1, -254.6], [-104, -253.9], [-90.5, -253.7]], gate: [at(-323.2), at(-320.7)], end: [at(-329), at(-323.7)] }; })();
/** Bell tower, chapel, wall and gate */
export function belfry(ground) {
  const k = new Solo(ground), T = TOWER, r = T.r; k.from(...SPOT, 0, -Math.PI / 2); hall(k, CHAPEL, STONE); k.gable(CHAPEL.x, CHAPEL.y0, CHAPEL.y1, CHAPEL.w, CHAPEL.ze, CHAPEL.zr, 0.28, [TILE, TILE]);
  k.wall([CHAPEL.x - CHAPEL.w, CHAPEL.y0], [CHAPEL.x + CHAPEL.w, CHAPEL.y0]); k.plate([[1.4, 2.5], [3, 2.5], ...k.arc(1.4, 3, 4.05).reverse()], 0, 0.06, '#b1ada0', S.sand); k.wall([CHAPEL.x - CHAPEL.w, CHAPEL.y0 - 0.06], [CHAPEL.x + CHAPEL.w, CHAPEL.y0 - 0.06]); k.slit(CHAPEL.w, 2.9, 0.34, 1.1, STONE, S.sand); k.wall([CHAPEL.x - CHAPEL.w, CHAPEL.y1], [CHAPEL.x - CHAPEL.w, CHAPEL.y0]); k.slit(2.5, 2.7, 0.34, 1.1, STONE, S.sand); k.from();
  // square foot of brick, its small roof of tiles
  const Q = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, y]) => [T.x + x, T.y + y]), O = (R, z) => Array.from({ length: 8 }, (_, i) => { const t = (i + 0.5) * Math.PI / 4 - Math.PI / 2; return [T.x + Math.cos(t) * R / Math.cos(Math.PI / 8), T.y + Math.sin(t) * R / Math.cos(Math.PI / 8), ...(z == null ? [] : [z])]; });
  k.hull(Q, -0.8, T.top, BRICK, S.brick); { const e = (d, z) => Q.map(([x, y]) => [T.x + (x - T.x) * (1 + d / r), T.y + (y - T.y) * (1 + d / r), z]), a = e(0.3, T.top - 0.05), b = e(-0.75, T.top + 0.38); a.forEach((p, i) => { const j = (i + 1) % 4; k.quad(p, a[j], b[j], b[i], TILE, S.tile, [[0, 0], [5.6, 0], [4.6, 1.1], [0.9, 1.1]]); }); k.block(e(0.16, 0).map((p) => p.slice(0, 2)), T.top - 0.32, T.top - 0.06, DARKBRICK, S.brick, DARKBRICK, S.brick, true); k.flat(b.map((p) => p.slice(0, 2)), T.top + 0.38, '#8c8478', S.concrete); }
  // eight pillars and arches, open to all sides
  const P = O(T.oct), z0 = T.top + 0.3, w = Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), p = 0.32, zs = T.head - 0.55 - (w - 2 * p) / 2, d = 0.42;
  P.forEach((a, i) => { k.wall(a, P[(i + 1) % 8]); k.portal(w, z0, T.head, p, w - p, zs, 0, BRICK, S.brick); k.deep(1).portal(w, z0, T.head, p, w - p, zs, d, DARKBRICK, S.brick); k.deep(); k.reveal(p, w - p, z0, zs, 0, d, DARKBRICK, S.brick); { const I = k.arc(p, w - p, zs), X = k.arc(p, w - p, zs, 8, 0.2); for (let j = 0; j < 8; j++) k.quad([I[j][0], -0.03, I[j][1]], [I[j + 1][0], -0.03, I[j + 1][1]], [X[j + 1][0], -0.03, X[j + 1][1]], [X[j][0], -0.03, X[j][1]], LINE, S.plain); } k.box(-0.04, -0.06, zs - 0.12, p + 0.03, d, zs, LINE, S.plain); k.box(w - p - 0.03, -0.06, zs - 0.12, w + 0.04, d, zs, LINE, S.plain); for (const z of [0.35, 1]) k.tube([[p, 0.2, z0 + z], [w - p, 0.2, z0 + z]], 0.022, 4, IRON, S.metal); for (let j = 1; j < 5; j++) k.tube([[p + ((w - 2 * p) * j) / 5, 0.2, z0], [p + ((w - 2 * p) * j) / 5, 0.2, z0 + 1]], 0.014, 3, IRON, S.metal); }); k.at();
  k.deep(2).flat(P, T.head - 0.05, '#6c5a4c'); k.deep(); k.block(O(T.oct + 0.12), T.head - 0.16, T.head + 0.08, DARKBRICK, S.brick, DARKBRICK, S.brick, true);
  { const E = O(T.oct + 0.3, T.head + 0.02); E.forEach((a, i) => { const b = E[(i + 1) % 8], tip = [T.x, T.y, T.tip]; k.quad(a, b, tip, tip, LEAD, S.metal, [[0, 0], [1.9, 0], [0.95, 4.4], [0.95, 4.4]]); k.tube([a, tip], 0.045, 4, '#7d8a82', S.metal); const m = a.map((v, j) => (v + b[j]) / 2); k.tube([m, m.map((v, j) => v + (tip[j] - v) * 0.72)], 0.03, 3, '#7d8a82', S.metal); }); k.tube([[T.x, T.y, T.head - 0.4], [T.x, T.y, T.head - 1]], 0.03, 4, IRON, S.metal); k.pole(T.x, T.y, T.head - 1.6, T.head - 0.95, 0.42, 0.16, 12, '#6f5a34', S.metal); } k.cross(T.x, T.y, T.tip - 0.1, 1.15);
  // the wall: courses of stone, a coping of tiles that steps down with the street
  const g = (q) => ground(...q), piece = (A, B, top, t = 0.36) => { const a = into(...A), b = into(...B), L = k.wall(b, a), z = Math.min(g(a), g(b)) - 0.7; k.box(0, 0, z, L, t, top, STONE, S.sand); for (const [y0, y1] of [[-0.16, t / 2], [t + 0.16, t / 2]]) k.quad([-0.08, y0, top - 0.02], [L + 0.08, y0, top - 0.02], [L + 0.08, y1, top + 0.24], [-0.08, y1, top + 0.24], TILE, S.tile, [[0, 0], [L, 0], [L, 0.44], [0, 0.44]]); for (const x of [-0.08, L + 0.08]) k.quad([x, -0.16, top - 0.02], [x, t + 0.16, top - 0.02], [x, t / 2, top + 0.24], [x, t / 2, top + 0.24], '#8d6353'); k.at(); };
  const N = WALL.long; for (let i = 0; i + 1 < N.length; i++) piece(N[i], N[i + 1], g(into(...N[i + 1])) + 1.95); { const M = [N.at(-1), ...WALL.turn]; for (let i = 0; i + 1 < M.length; i++) piece(M[i], M[i + 1], g(into(...N.at(-1))) + 1.95); }
  piece(...WALL.end, g(into(...WALL.end[1])) + 2);
  // the gate between two pillars
  { const [A, B] = WALL.gate.map((q) => into(...q)), z = Math.min(g(A), g(B)), L = k.wall(B, A); for (const x of [0, L]) { k.box(x - 0.34, -0.2, z - 0.6, x + 0.34, 0.48, z + 2.55, '#a59c86', S.sand); k.box(x - 0.42, -0.28, z + 2.55, x + 0.42, 0.56, z + 2.75, '#b9b09a', S.concrete); } for (let x = 0.42; x < L - 0.38; x += 0.13) k.tube([[x, 0.14, z + 0.1], [x, 0.14, z + 2.05]], 0.013, 3, IRON, S.metal); for (const h of [0.2, 1.1, 1.9]) k.tube([[0.36, 0.14, z + h], [L - 0.36, 0.14, z + h]], 0.024, 4, IRON, S.metal); k.at(); }
  return { k };
}
export const belfryTop = (x, y) => { const u = Math.max(Math.abs(x - TOWER.x), Math.abs(y - TOWER.y)), v = Math.abs(y - SPOT[1]); return u < 0.4 ? 20.4 /* the cross */ : u < TOWER.r + 0.2 ? Math.max(TOWER.top, TOWER.tip - Math.max(u - 0.2, 0) * 2) : v < CHAPEL.w + 0.3 && x > SPOT[0] - 0.3 && x < SPOT[0] + CHAPEL.y1 + 0.3 ? CHAPEL.zr - v * 0.8 : 0.3; };
