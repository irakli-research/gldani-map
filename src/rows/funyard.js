// What stands on and beside the course for small cars in the north of the amusement park: a playhouse with a yellow cone, a winding slide and a green bridge, seesaws, a ball of white
// rods, the blue tower with a wind wheel like a palm, the row of boards and the awnings by the square. After one sharp news photograph of May 2022 from the north-west (looked at only),
// whose camera was worked out from the buildings on it; places are good to about three metres. What spruces or the thing itself hide is made up in the same manner, so is the back of everything.
import { ball, booth, hoops, round, skin, turned, TURN, twin } from './funbits.js';
import { S } from './kit.js';
import { two } from './upper.js';

const NAVY = '#27458f', SKY = '#3579b5', ORANGE = '#d9962f', GREEN = '#3f8f74', DEEP = '#1d4a8c', AWN = '#6fa39a';
/** Places on the map: playhouse, tower, ball of rods, seesaws [x, y, turn, colour of the seat, of the beam], ends of the row of boards */
export const PLAYHOUSE = [-5.6, -68.4], MILL = [3, -88.4], RODS = [-2.3, -60.2], SEESAWS = [[3, -66, 0.5, NAVY, '#d9d9d6'], [1.4, -62.4, 0.2, '#b8434a', NAVY], [-5.6, -61.6, 0.75, '#e0a02c', '#2f6fb8']], ROW = [[8.7, -88.8], [18.2, -67.4]];

/** Playhouse: x runs to the right and y away as seen from the north-west; decks on blue posts at 0.75 and 2 m */
function playhouse(k, z) {
  const post = (x, y, h) => k.pole(x, y, z - 0.1, z + h, 0.055, 0.055, 6, NAVY, S.metal), slab = (a, b, c, d, h) => k.box(a, b, z + h - 0.06, c, d, z + h, '#8a5a3c', S.metal), plate = (a, b, h0, h1, col) => two(k, [[a[0], a[1], z + h0], [b[0], b[1], z + h0], [b[0], b[1], z + h1], [a[0], a[1], z + h1]], col, S.plain);
  // the tower with its cone and the waves under it
  for (const x of [-1, 1]) for (const y of [-1, 1]) post(x, y, 4.5); slab(-1, -1, 1, 1, 0.75); slab(-1, -1, 1, 1, 2);
  plate([-1, -1], [0, -1], 0.85, 1.85, ORANGE); plate([-1, -1], [-1, 1], 0.85, 1.85, '#c9862a'); plate([-1, -1], [0.05, -1], 2.1, 3.15, SKY); plate([0.12, -1], [1, -1], 2.1, 3.05, '#2f6a9f'); plate([1, -1], [1, 0.1], 3.1, 4.05, ORANGE); plate([1, 1], [-1, 1], 2.1, 3.1, SKY);
  for (let i = 0; i < 4; i++) k.box(-0.85 + i * 0.2, -1.03, z + 1, -0.78 + i * 0.2, -0.99, z + 1.7, '#e9c070', S.plain); { const q = Array.from({ length: 8 }, (_, i) => [0.56 + Math.cos(i * 0.785) * 0.28, -1.03, z + 2.58 + Math.sin(i * 0.785) * 0.28]); two(k, [q[0], q[1], q[2], q[3]], '#9aa4a8', S.plain); two(k, [q[3], q[4], q[7], q[0]], '#9aa4a8', S.plain); two(k, [q[4], q[5], q[6], q[7]], '#9aa4a8', S.plain); }
  turned(k, 0, 0, [[1.42, z + 4.3], [1.36, z + 4.52]], 16, (j, i) => (i % 2 ? '#3f86c8' : '#2f76b8'), S.plain); turned(k, 0, 0, [[1.34, z + 4.5], [0.9, z + 5.1], [0.42, z + 5.75], [0.03, z + 6.15]], 16, '#dfa02f', S.plain); k.flat(Array.from({ length: 12 }, (_, i) => [Math.cos(-i * 0.5236) * 1.34, Math.sin(-i * 0.5236) * 1.34]), z + 4.48, '#b9822a', S.plain); for (const t of [0, 2.09, 4.19]) ball(k, 1.1 + 0.2 * Math.cos(t), -1.05, z + 4.3 + 0.2 * Math.sin(t), 0.22, 0.05, 0.18, '#d98f35', S.plain, 0, 7, 3);
  // the deck beside it under a palm, from which the slide winds down
  for (const y of [-0.9, 0.7]) post(-2, y, 3.9); slab(-2, -0.9, -1, 0.7, 2.5); plate([-2, 0.7], [-1, 0.7], 2.6, 3.6, '#a8453a'); k.box(-1.95, -0.92, z + 3.3, -1, -0.86, z + 3.42, ORANGE, S.plain); k.pole(-1.5, -0.1, z + 2.5, z + 4.3, 0.06, 0.05, 6, '#8a5a3c', S.plain); round(k, -1.5, -0.1, 6, (q) => two(q, [[0, -0.14, z + 4.35], [0.45, -0.22, z + 4.5], [0.85, 0, z + 4.12], [0.45, 0.22, z + 4.5]], GREEN, S.plain));
  { const n = 26, c = [-2.75, -0.35], p = (i, r, h) => { const t = 0.35 + (i / n) * 3.4 * Math.PI, e = z + 2.55 - 2.3 * (i / n); return [c[0] + Math.cos(t) * r, c[1] + Math.sin(t) * r, e + h]; }; k.pole(...c, z - 0.1, z + 3.4, 0.07, 0.07, 7, '#c9862a', S.metal);
    for (let i = 0; i < n; i++) { two(k, [p(i, 0.16, 0), p(i, 0.78, 0), p(i + 1, 0.78, 0), p(i + 1, 0.16, 0)], '#e0a24a', S.plain); two(k, [p(i, 0.78, 0), p(i + 1, 0.78, 0), p(i + 1, 0.86, 0.34), p(i, 0.86, 0.34)], i % 2 ? '#d9973c' : '#dc9b40', S.plain); } for (const x of [-0.32, 0.32]) k.tube([p(0, 0.5 + x, 0.1), [c[0] + 0.5 + x, c[1] + 0.1, z + 3.3], [c[0] + 0.5, c[1] + 0.1, z + 3.65]], 0.07, 5, ORANGE, S.plain); }
  // blue slide out of a short tube towards the front
  turned(k, 0.55, -1.15, [[0.5, z + 0.7], [0.52, z + 1.3], [0.36, z + 1.72], [0.05, z + 1.85]], 10, '#2f7fc0', S.plain); { const L = [[0.6, -1.5, 1.15], [0.85, -2.1, 0.82], [1.15, -2.8, 0.42], [1.4, -3.4, 0.2], [1.55, -3.8, 0.17]], R = L.map(([x, y, h]) => [-1, -0.62, 0, 0.62, 1].map((t) => [x + t * 0.36, y + t * 0.14, z + h + (Math.abs(t) === 1 ? 0.28 : t ? 0.04 : 0)])); skin(k, R, '#3a8fd0', S.plain); skin(k, [...R].reverse(), '#2f7fc0', S.plain); }
  // green arched bridge to a second deck, half hidden by spruces on the photograph
  for (const y of [-0.5, 0.5]) { const at = (i) => [1 + i * 0.275, y, z + 1.95 + 0.3 * Math.sin((i / 6) * Math.PI)]; for (let i = 0; i < 6; i++) { const [a, b] = [at(i), at(i + 1)]; two(k, [a, b, [b[0], y, b[2] + 0.12], [a[0], y, a[2] + 0.12]], GREEN, S.plain); two(k, [[a[0], y, a[2] + 0.75], [b[0], y, b[2] + 0.75], [b[0], y, b[2] + 0.87], [a[0], y, a[2] + 0.87]], GREEN, S.plain); k.box(a[0] + 0.1, y - 0.02, a[2], a[0] + 0.17, y + 0.02, a[2] + 0.8, GREEN, S.plain, 'du'); if (y < 0) two(k, [a, b, [b[0], 0.5, b[2]], [a[0], 0.5, a[2]]], '#8a5a3c', S.metal); } }
  for (const x of [2.65, 4.05]) for (const y of [-0.7, 0.7]) { post(x, y, 3); ball(k, x, y, z + 3.05, 0.09, 0.09, 0.09, '#d9c04a', S.plain, 0, 5, 3); } slab(2.65, -0.7, 4.05, 0.7, 1.95); plate([2.65, 0.7], [4.05, 0.7], 2.05, 2.9, GREEN); plate([4.05, 0.7], [4.05, -0.7], 2.05, 2.9, SKY); plate([2.65, -0.7], [3.2, -0.7], 2.05, 2.9, ORANGE);
  { const L = [[3.6, -0.75, 1.95], [3.6, -1.7, 1.25], [3.6, -2.6, 0.5], [3.6, -3.1, 0.25]], R = L.map(([x, y, h]) => [-1, -0.7, 0.7, 1].map((t) => [x + t * 0.3, y, z + h + (Math.abs(t) === 1 ? 0.22 : 0)])); skin(k, R, '#b8383a', S.plain); skin(k, [...R].reverse(), '#a83234', S.plain); }
}
/** Tower of blue boards, narrower towards its top, with a round shield and a wheel like a palm above it, and the chest of its works at its foot */
function mill(k, z) {
  const H = 5.7, a = 1.1, b = 0.52, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; C.forEach((p, i) => { const q = C[(i + 1) % 4]; k.quad([p[0] * a, p[1] * a, z - 0.2], [q[0] * a, q[1] * a, z - 0.2], [q[0] * b, q[1] * b, z + H], [p[0] * b, p[1] * b, z + H], i % 2 ? '#214f97' : DEEP, S.slat, [[0, 0], [2.2, 0], [1.6, H], [0.6, H]]); }); k.flat(C.map(([x, y]) => [x * b, y * b]), z + H, '#2a5aa4', S.metal);
  // the open shaft in its front, with the rails on which something once rode up
  k.quad([0.02, -a - 0.015, z + 0.1], [0.42, -a - 0.015, z + 0.1], [0.3, -b - 0.02, z + H - 0.3], [0.02, -b - 0.02, z + H - 0.3], '#232c3d', S.plain); for (const x of [0.05, 0.36]) k.beam([x, -a - 0.03, z], [x * 0.85, -b - 0.04, z + H + 0.2], 0.06, 0.06, '#3f6fae', S.metal);
  k.box(0.35, -2.1, z - 0.1, 1.35, -a, z + 1.05, '#31406f', S.metal, 'd'); k.box(0.3, -2.15, z + 1.05, 1.4, -a, z + 1.12, '#7f88a8', S.metal);
  k.pole(0, 0, z + H, z + H + 2.5, 0.08, 0.05, 6, DEEP, S.metal); const c = z + H + 1.25; k.at0([...k.o], 0, 0, 0); turned(k, -0.55, 0, [[0.16, c - 0.95], [0.16, c - 0.9]], 6, DEEP, S.metal); { const P = Array.from({ length: 14 }, (_, i) => [-0.45 + Math.cos(i * 0.4488) * 0.86, c + Math.sin(i * 0.4488) * 0.95]); k.poly(P, -0.12, '#24539c', S.metal); const o = [...k.o]; k.at0(o, -0.9, 0, Math.PI); k.poly(P.map(([x, h]) => [-0.9 - x, h]), 0, '#1f4a8e', S.metal); k.o = o; }
  for (let i = 0; i < 11; i++) { const t = (i / 11) * TURN + 0.2, p = (r, d, y) => [0.5 + Math.cos(t + d) * r, y, c + 0.15 + Math.sin(t + d) * r]; two(k, [p(0.12, -0.9, -0.1), p(0.62, -0.16, -0.22), p(1.1, 0, -0.1 - 0.12 * (i % 2)), p(0.62, 0.16, -0.16)], i % 2 ? '#2b62b0' : '#1f4d98', S.plain); }
}
/** Flat awning of ribbed sheet on blue posts that lean out past it: from a to b, w wide; lean: sticks that rise over the roof */
function awning(k, P, g, a, b, w, h, n, lean) {
  const A = P(...a), B = P(...b), L = Math.hypot(B[0] - A[0], B[1] - A[1]), z = Math.max(g(...a), g(...b)), o = [...k.o]; k.at0(o, ...A, Math.atan2(B[1] - A[1], B[0] - A[0]));
  two(k, [[-0.2, -w / 2, z + h - 0.1], [L + 0.2, -w / 2, z + h - 0.1], [L + 0.2, w / 2, z + h + 0.08], [-0.2, w / 2, z + h + 0.08]], AWN, S.rib); for (let i = 0; i <= n; i++) { const x = (i * L) / n; k.pole(x, w / 2 - 0.1, z - 0.3, z + h, 0.05, 0.05, 5, '#2f62ac', S.metal); if (lean) k.beam([x, w / 2, z + h - 0.7], [x, -w / 2 - 0.5, z + h + 0.75], 0.08, 0.08, '#3f78b8', S.metal); } k.o = o;
}
export function yard(k, P, g) {
  const o = [...k.o], put = ([x, y], t, f) => { k.at0(o, ...P(x, y), t); f(k, g(x, y)); k.o = o; }, FROM = -2.606; put(PLAYHOUSE, FROM, playhouse); put(MILL, FROM, mill);
  // ball of rods on a pole, low over the asphalt, and the lamp beside it
  put(RODS, 0, (q, z) => { q.pole(0, 0, z - 0.1, z + 2.5, 0.07, 0.06, 6, '#c9ccca', S.metal); ball(q, 0, 0, z + 2.5, 0.15, 0.15, 0.15, '#8f9496', S.metal); for (let i = 0; i < 34; i++) { const e = Math.asin(1 - (2 * (i + 0.5)) / 34), a = i * 2.39996, c = Math.cos(e); q.tube([[0, 0, z + 2.5], [Math.cos(a) * c * 1.85, Math.sin(a) * c * 1.85, z + 2.5 + Math.sin(e) * 1.85]], 0.014, 3, '#d5d8d6', S.metal); } }); twin(k, ...P(-4.2, -60.9), g(-4.2, -60.9), 6.6, 0.55, 1.2);
  for (const [x, y, t, c, d] of SEESAWS) put([x, y], t, (q, z) => { q.box(-0.3, -0.16, z - 0.05, 0.3, 0.16, z + 0.55, c, S.plain, 'd'); q.box(-0.42, -0.2, z + 0.4, -0.2, 0.2, z + 0.62, c, S.plain); q.box(0.2, -0.2, z + 0.4, 0.42, 0.2, z + 0.62, c, S.plain); q.beam([-1.35, 0, z + 0.2], [1.35, 0, z + 0.5], 0.14, 0.05, d, S.metal); for (const s of [-1, 1]) q.pole(s * 0.95, 0, z + 0.35 + s * 0.1, z + 0.72 + s * 0.1, 0.02, 0.02, 4, '#8f9496', S.metal); });
  // the row of boards: grey, without anything to read on them
  { const [a, b] = ROW, n = 12, t = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI; for (let i = 0; i <= n; i++) { const p = [0, 1].map((c) => a[c] + ((b[c] - a[c]) * i) / n); put(p, t, (q, z) => { for (const x of [-0.6, 0.54]) q.box(x, -0.03, z - 0.1, x + 0.06, 0.03, z + 1.85, '#5f6f86', S.metal, 'd'); q.box(-0.54, -0.02, z + 0.8, 0.54, 0.03, z + 1.8, i % 3 ? '#5b5a5c' : '#656366', S.plain); }); } }
  booth(k, ...P(7, -91), g(7, -91), 2.3, 1.1, '#5f7f9f'); hoops(k, P, g, [[13.6, -65.6], [13.2, -70.6], [10.4, -76.2], [6.2, -80.2], [1.4, -82.4], [-4.4, -81.6]], 1, GREEN, { n: 2, step: 2.1 });
  // awnings on the far side of the square and on its lawn, bins
  awning(k, P, g, [11.4, -123.6], [20.4, -117.4], 1.5, 2.5, 4, true); awning(k, P, g, [13.2, -102.4], [15.7, -103.1], 2, 2.4, 1, false); for (const [x, y] of [[16, -101], [5.4, -86], [14.6, -62.8]]) put([x, y], 0, (q, z) => { q.pole(0, 0, z - 0.1, z + 0.5, 0.03, 0.03, 4, '#8f9496', S.metal); turned(q, 0, 0, [[0.14, z + 0.45], [0.2, z + 1]], 8, '#c8582c', S.plain); });
}
