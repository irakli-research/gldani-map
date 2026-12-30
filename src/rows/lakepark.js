// The park round the small lake as pieces on the ground: the round canopy, the pergola, the pier on the water, the playground, boulders on the bank, walls, fences, benches.
// Forms after press photographs of the opening in September 2025, taken at night from the air and from the bank; sizes by eye off a satellite picture. What cannot be made out
// on them is assumed: the underside of the canopy, the joints of the gangway, which toys stand on the rubber.
import { arc, beside, plateau, stakes, wall } from './gparkbits.js';
import { S } from './kit.js';
import { BANK, BEDS, BENCHES, BINS, CANOPY, EDGE, GABION, KERB, NORTHKERB, PERGOLA, PROM, YOUNG, rows } from './lakeparkplace.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';
import * as BITS from './squarebits.js';

const BLACK = '#232527', PALE = '#c4c3bd', RAIL = '#c9ccca', TIMBER = '#a96a2c', RED = '#98372a', Q = Math.PI / 2;
const own = (k, x, y, z, a, draw) => { const o = [...k.o]; k.at(x, y, z, a); draw(); k.o = o; };
const rod = (k, a, b, r, col, n = 4) => k.tube([a, b], r, n, col, S.metal);
const both = (k, P, up, low, m = S.metal, t = 0.05) => { k.quad(...P, up, m); k.quad(...[...P].reverse().map(([x, y, z]) => [x, y, z - t]), low, m); };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A ring of a roof, longer than wide, round an open middle, on thin posts; a round bed with shrubs under the opening */
function canopy(k, x, y, z) {
  const { a, r: [A, B], hole: h, h: H, bed } = CANOPY, n = 40, c = Math.cos(a), s = Math.sin(a), at = (t, f) => { const [p, q] = [Math.cos(t), Math.sin(t)], u = h * p + (A - h) * p * f, v = h * q + (B - h) * q * f; return [x + u * c - v * s, y + u * s + v * c]; }, top = z + H, low = top - 0.34;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * Math.PI, e = ((i + 1) / n) * 2 * Math.PI, [o, p, q, w] = [at(t, 1), at(e, 1), at(e, 0), at(t, 0)]; k.quad([...o, top], [...p, top], [...q, top + 0.12], [...w, top + 0.12], PALE, S.metal); k.quad([...w, low], [...q, low], [...p, low], [...o, low], '#4a4540', S.plaster);
    k.quad([...o, low], [...p, low], [...p, top + 0.05], [...o, top + 0.05], BLACK, S.metal); k.quad([...q, low], [...w, low], [...w, top + 0.16], [...q, top + 0.16], BLACK, S.metal);
  }
  for (let i = 0; i < 10; i++) { const [u, v] = at(((i + 0.5) / 10) * 2 * Math.PI, 0.82); k.pole(u, v, z - 0.3, low + 0.02, 0.055, 0.055, 6, BLACK, S.metal); } for (let i = 0; i < 5; i++) { const [u, v] = at((i / 5) * 2 * Math.PI, 0.1); k.pole(u, v, z - 0.3, low + 0.02, 0.045, 0.045, 5, BLACK, S.metal); }
  wall(k, arc(x, y, bed + 0.16, 0, 2 * Math.PI, 20).slice(0, -1).reverse(), 0.3, () => z - 0.2, () => z + 0.42, { right: '#a8a39a', left: '#8d8880', top: '#b5b0a6', closed: true }); plateau(k, x, y, bed + 0.05, z + 0.3, '#6a4a37', S.plaster, 16);
}
/** Three frames of black steel over the way in the north-west, dull panels on the outer two, climbers up their south side */
function pergola(k, X, Y, z0) {
  const { x, y, a, l, d, h } = PERGOLA, c = Math.cos(a), s = Math.sin(a), g = (u) => k.ground(x - X + u * c, y - Y + u * s) - z0, L = l / 3 - 0.5; seed = 71;
  own(k, x - X, y - Y, z0, a, () => {
    for (let i = 0; i < 3; i++) {
      const u0 = -l / 2 + i * (L + 0.75), u1 = u0 + L, b = Math.min(g(u0), g(u1)), t = Math.max(g(u0), g(u1)) + h, D = d / 2; for (const u of [u0, u1]) for (const v of [-D, D]) k.box(u - 0.06, v - 0.06, b - 0.4, u + 0.06, v + 0.06, t, BLACK, S.metal, 'du');
      for (const v of [-D, D]) k.box(u0 - 0.06, v - 0.06, t, u1 + 0.06, v + 0.06, t + 0.14, BLACK, S.metal); for (const u of [u0, u1]) k.box(u - 0.06, -D, t, u + 0.06, D, t + 0.14, BLACK, S.metal);
      if (i === 1) for (let j = 1; j < 9; j++) k.box(u0, -D + (j * d) / 9 - 0.03, t + 0.02, u1, -D + (j * d) / 9 + 0.03, t + 0.12, BLACK, S.metal); else { both(k, [[u0, -D, t + 0.17], [u1, -D, t + 0.17], [u1, D, t + 0.17], [u0, D, t + 0.17]], '#9aa3a0', '#a9b0ac', S.metal, 0.03); for (let j = 1; j < 4; j++) k.box(u0, -D + (j * d) / 4 - 0.025, t + 0.05, u1, -D + (j * d) / 4 + 0.025, t + 0.13, BLACK, S.metal); }
      for (let j = 1; j < 6; j++) rod(k, [u0 + (j * L) / 6, D, b], [u0 + (j * L) / 6, D, t], 0.008, BLACK, 3); k.box(u0 + 0.3, -D + 0.12, b + 0.4, u1 - 0.3, -D + 0.56, b + 0.46, '#a57a48', S.plaster); for (const u of [u0 + 0.6, u1 - 0.7]) k.box(u, -D + 0.18, b - 0.1, u + 0.08, -D + 0.5, b + 0.4, BLACK, S.metal, 'du');
      for (let j = 0; j < 150; j++) { const u = u0 + rnd() * L, e = rnd(), v = b + 0.15 + e * e * h * 1.02, w = 0.09 + 0.12 * rnd(), q = rnd() * 6.28, f = D + (rnd() - 0.5) * 0.22, m = Math.cos(q) * w, n = Math.sin(q) * w, P = [[u - m, f - 0.03, v - n], [u + n, f + 0.05, v - m], [u + m, f + 0.02, v + n], [u - n, f - 0.05, v + m]], G = ['#4d6632', '#5b7539', '#425a2b'][j % 3]; k.quad(...P, G, S.metal); k.quad(...[...P].reverse(), G, S.metal); }
    }
  });
}
/** Balustrade of thin bars between two points in height, h high */
const guard = (k, a, b, h, n, col = RAIL) => { const at = (t, z = 0) => a.map((v, i) => v + (b[i] - v) * t + (i === 2 ? z : 0)); k.beam(at(0, h), at(1, h), 0.05, 0.05, col, S.metal); k.beam(at(0, 0.12), at(1, 0.12), 0.035, 0.035, col, S.metal); for (let i = 0; i <= n; i++) rod(k, at(i / n, 0), at(i / n, h), i % 4 ? 0.012 : 0.028, col, i % 4 ? 3 : 4); };
/** A concrete ramp over the pebbles, a gangway between two trusses, a raft with a railing round it */
function pier(k, X, Y, water) {
  const [ax, ay] = [-402.4 - X, 953.9 - Y], a = Math.atan2(943.7 - 953.9, -396 + 402.4), g = k.ground(ax, ay), deck = water + 0.52, W = 1.15;
  own(k, ax, ay, 0, a, () => {
    const E = 5.2, F = 10.35, up = g + 0.04, mid = Math.max(deck + 0.42, up - 0.25); k.box(3.6, -1.3, water - 1.6, E, 1.3, mid - 0.02, '#a19d94', S.plaster, 'd'); both(k, [[-1.5, -W, up], [E, -W, mid], [E, W, mid], [-1.5, W, up]], '#aaa69c', '#8d8981', S.plaster, 0.28); for (const v of [-W, W]) { k.beam([-1.5, v, up - 0.12], [E, v, mid - 0.12], 0.16, 0.34, '#a19d94', S.plaster); guard(k, [-0.6, v, up], [E, v, mid], 1.05, 26); }
    both(k, [[E, -0.85, mid], [F, -0.85, deck + 0.06], [F, 0.85, deck + 0.06], [E, 0.85, mid]], '#8e8a80', '#6d6a64', S.metal, 0.08); for (const v of [-0.95, 0.95]) { const lo = (t) => [E + (F - E) * t, v, mid + (deck + 0.06 - mid) * t - 0.04], hi = (t) => { const p = lo(t); return [p[0], v, p[2] + 1.12]; }; k.beam(lo(0), lo(1), 0.09, 0.14, RAIL, S.metal); k.beam(hi(0), hi(1), 0.09, 0.09, RAIL, S.metal); for (let i = 0; i <= 6; i++) rod(k, lo(i / 6), hi(i / 6), 0.028, RAIL); for (let i = 0; i < 6; i++) rod(k, i % 2 ? hi(i / 6) : lo(i / 6), i % 2 ? lo((i + 1) / 6) : hi((i + 1) / 6), 0.022, RAIL); }
    const u0 = F, u1 = F + 3.4, D = 3.8; k.box(u0, -D, deck - 0.12, u1, D, deck, '#8b857a', S.plaster); for (let i = 1; i < 12; i++) k.box(u0 + 0.02, -D + (i * 2 * D) / 12 - 0.012, deck + 0.001, u1 - 0.02, -D + (i * 2 * D) / 12 + 0.012, deck + 0.004, '#5d5850', S.plaster); for (const v of [-2.9, 0, 2.9]) k.box(u0 + 0.15, v - 0.75, water - 0.4, u1 - 0.15, v + 0.75, deck - 0.12, '#a9aba8', S.metal, 'd');
    k.box(u0 - 0.02, -D - 0.02, deck - 0.2, u1 + 0.02, D + 0.02, deck - 0.1, RAIL, S.metal); const C = [[u0, 0.95], [u0, D], [u1, D], [u1, -D], [u0, -D], [u0, -0.95]].map(([u, v]) => [u, v, deck]); for (let i = 0; i < 5; i++) guard(k, C[i], C[i + 1], 1.1, Math.round(Math.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]) / 0.2));
  });
}
/** Net to climb on in a frame, a swing with a round seat */
const web = (k, x, y, z, a) => own(k, x, y, z, a, () => { for (const u of [-1.3, 1.3]) k.pole(u, 0, -0.2, 2.5, 0.055, 0.055, 6, TIMBER, S.plaster); k.box(-1.35, -0.05, 2.4, 1.35, 0.05, 2.52, TIMBER, S.plaster); for (let i = 1; i < 9; i++) rod(k, [-1.3 + i * 0.29, 0, 0.15], [-1.3 + i * 0.29, 0, 2.4], 0.012, '#b8b19c', 3); for (let i = 0; i < 8; i++) rod(k, [-1.3, 0, 0.2 + i * 0.3], [1.3, 0, 0.2 + i * 0.3], 0.012, '#b8b19c', 3); });
const nest = (k, x, y, z, a) => own(k, x, y, z, a, () => { for (const u of [-1.5, 1.5]) for (const v of [-0.9, 0.9]) k.beam([u, v, -0.15], [u * 0.92, 0, 2.35], 0.1, 0.1, TIMBER, S.plaster); k.beam([-1.5, 0, 2.38], [1.5, 0, 2.38], 0.11, 0.11, BLACK, S.metal); const P = arc(0, 0, 0.55, 0, 2 * Math.PI, 10); wall(k, P.slice(0, -1).reverse(), 0.09, () => 0.46, () => 0.55, { right: RED, left: RED, top: RED, closed: true }); for (let i = 0; i < 10; i += 2) { const [u, v] = P[i]; rod(k, [u, v, 0.5], [u > 0 ? 0.62 : -0.62, 0, 2.34], 0.012, '#8b9092', 3); rod(k, [u, v, 0.5], [-u, -v, 0.48], 0.012, BLACK, 3); } });
function playground(k, X, Y) {
  const put = (f, x, y, a, o) => f(k, x - X, y - Y, k.ground(x - X, y - Y), a, o), wood = { post: TIMBER, wall: '#a8652a', roof: RED, second: '#8f3a2c', chute: '#a88628' }; put(BITS.castle, -422.6, 987.2, 0.42, wood); put(BITS.swings, -428.4, 990, -0.5, { col: TIMBER }); put(web, -430.6, 985.8, 1.2); put(nest, -418.6, 990.2, 0.2); put(BITS.seesaw, -427.4, 984, 0.9, { col: RED });
  put(BITS.rider, -414.6, 988.2, 0.6, { col: '#a08328' }); put(BITS.rider, -414.4, 983.2, 2.2, { col: '#3b6a8c' }); own(k, -410.9 - X, 976.6 - Y, k.ground(-410.9 - X, 976.6 - Y), 0.5, () => { for (const u of [-0.5, 0.5]) k.box(u - 0.04, -0.04, -0.2, u + 0.04, 0.04, 1.9, BLACK, S.metal, 'd'); k.box(-0.6, -0.05, 0.8, 0.6, 0.05, 1.8, '#51707f', S.metal); });
}
/** Boulders in two rows where the water ends */
function boulders(k, X, Y, P, water) {
  seed = 4001; const COL = ['#6b675f', '#77726a', '#5d5a54', '#837d72', '#706a5f'];
  for (const [row, off, lift] of [[0, 0.1, 0.05], [1, 0.85, 0.42], [2, 1.5, 0.72]]) for (const [x, y] of rows(P, -off, row === 2 ? 1.5 : 0.92, rnd())) {
    if (row === 2 && rnd() < 0.4) continue; const r = 0.4 + 0.3 * rnd(), u = x - X + (rnd() - 0.5) * 0.35, v = y - Y + (rnd() - 0.5) * 0.3, z = Math.max(water + lift - 0.3, k.ground(u, v) - 0.12), h = r * (0.5 + 0.5 * rnd()), t = rnd() * 6.28, n = 5, R = Array.from({ length: n }, (_, i) => { const e = t + (i / n) * 6.283, f = r * (0.85 + 0.35 * rnd()); return [u + Math.cos(e) * f, v + Math.sin(e) * f, z - 0.25 + 0.1 * rnd()]; }), lean = [(rnd() - 0.5) * r * 0.5, (rnd() - 0.5) * r * 0.5], T = R.map(([p, q]) => [u + lean[0] + (p - u) * (0.42 + 0.34 * rnd()), v + lean[1] + (q - v) * (0.42 + 0.34 * rnd()), z + h * (0.6 + 0.55 * rnd())]), c = COL[Math.floor(rnd() * 5)];
    for (let i = 0; i < n; i++) k.quad(R[i], R[(i + 1) % n], T[(i + 1) % n], T[i], c, S.plaster); k.quad(T[0], T[1], T[2], T[3], c, S.plaster); k.quad(T[0], T[3], T[4], T[4].map((v, i) => (v + T[0][i]) / 2), c, S.plaster);
  }
}
/** Fence of one bar that runs up, along, down and along again, like battlements */
function battlements(k, X, Y, P, d) {
  const R = beside(P.map(([x, y]) => [x - X, y - Y]), d); for (let i = 0; i + 1 < R.length; i++) { const [p, q] = [R[i], R[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.2)), a = Math.atan2(q[1] - p[1], q[0] - p[0]); for (let j = 0; j < n; j++) { const at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], u = at(j / n), w = l / n, z = k.ground(...u), rise = k.ground(...at((j + 1) / n)) - z, m = 5, e = w / m; own(k, ...u, z, a, () => { for (let b = 0; b < m; b++) { const x = b * e, y = (rise * b) / m; for (const f of [0, 0.5]) k.box(x + f * e - 0.022, -0.022, y - 0.1, x + f * e + 0.022, 0.022, y + 0.92, '#33302e', S.metal, 'du'); k.box(x, -0.022, y + 0.88, x + e / 2, 0.022, y + 0.92, '#33302e', S.metal); k.box(x + e / 2, -0.022, y + 0.16, x + e, 0.022, y + 0.2, '#33302e', S.metal); } }); } }
}
/** Stones in a cage of wire, half a metre high */
const gabion = (k, X, Y) => { const P = GABION.flatMap((p, i) => { const q = GABION[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2); return Array.from({ length: n }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]); }).map(([x, y]) => [x - X, y - Y]), z = P.map(([x, y]) => k.ground(x, y)); wall(k, P, 0.5, (i) => z[i] - 0.5, (i) => z[i] + 0.55, { right: '#8b867b', left: '#8b867b', top: '#968f83', m: S.stone }); };
/** Concrete wall with a fence of wire on it, round the park in the south-east */
function edge(k, X, Y) {
  const P = EDGE.flatMap((p, i) => { const q = EDGE[i + 1]; if (!q) return [p]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.5); return Array.from({ length: n }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]); }).map(([x, y]) => [x - X, y - Y]), lv = P.map((_, i) => Math.max(...[-1, 0, 1].map((e) => { const p = P[Math.min(P.length - 1, Math.max(0, i + e))]; return k.ground(...p); })) + 0.35), low = P.map(([x, y]) => k.ground(x, y) - 2.2);
  wall(k, P, 0.3, (i) => low[i], (i) => lv[i], { right: '#9a968d', left: '#a29e95', top: '#aaa69c' }); P.forEach(([x, y], i) => k.pole(x, y, lv[i] - 0.05, lv[i] + 1.6, 0.03, 0.03, 5, '#4b5352', S.metal)); for (let i = 0; i + 1 < P.length; i++) for (const h of [0.08, 0.4, 0.72, 1.04, 1.36, 1.56]) rod(k, [...P[i], lv[i] + h], [...P[i + 1], lv[i + 1] + h], 0.008, '#5a6362', 3);
}
/** The culvert under the way in the north, with a railing over it on the side of the lake */
const culvert = (k, X, Y) => { const [x, y] = [-376.2 - X, 986.2 - Y], z = k.ground(x, y); own(k, x, y, 0, 0.24, () => { k.box(-2.6, -0.2, z - 1.7, 2.6, 0.12, z + 0.1, '#a29e95', S.plaster, 'd'); k.box(-0.8, -0.23, z - 1.6, 0.8, -0.2, z - 0.75, '#1d1e1f', S.plaster); guard(k, [-2.5, -0.05, z + 0.1], [2.5, -0.05, z + 0.1], 1, 20, '#5b605f'); }); };
/** Box of weathered planks round a bed of the double square */
const bed = (k, x, y, r) => { const z = k.ground(x, y); wall(k, arc(x, y, r, 0, 2 * Math.PI, 14).slice(0, -1).reverse(), 0.14, () => z - 0.2, () => z + 0.32, { right: '#7f4b38', left: '#7f4b38', top: '#8a5440', closed: true }); };

/** The low house by the way in (1910 in pipeline/missing.txt): its flat dark roof stands out over the walls */
const eaves = (k, x, y) => { const z = k.ground(x, y) + 4.15; own(k, x, y, z, 0.24, () => { k.box(-6.4, -3.5, 0, 6.4, 3.5, 0.24, '#3f4143', S.metal); }); };
/** Quarters of the park: middle and the distance that holds what belongs to it; every bench, bin and young tree goes to the nearest */
const QUARTERS = [[-446, 962, 68], [-333, 1000, 74], [-232, 1005, 84], [-229, 874, 88], [-335, 808, 84], [-460, 818, 79], [-528, 905, 76]], nearest = (x, y) => QUARTERS.reduce((m, q, i) => { const d = Math.hypot(q[0] - x, q[1] - y) - q[2] * 0.3; return d < m[0] ? [d, i] : m; }, [1e9])[1], WATER = 92.6;
const part = (P, i) => { const o = []; let run = []; for (const p of P) if (nearest(...p) === i) run.push(p); else { if (run.length > 1) o.push(run); run = []; } if (run.length > 1) o.push(run); return o; };
/** The same line with a point at every two metres, so that it can be cut where one quarter ends */
const fine = (P) => P.flatMap((p, i) => { const q = P[i + 1]; if (!q) return [p]; const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2)); return Array.from({ length: n }, (_, j) => [p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n]); });
/** Cuts a fine line into stretches that share their ends, one list for every quarter */
const shares = (P) => { const F = fine(P), o = QUARTERS.map(() => []); let run = [F[0]], at = nearest(...F[0]); for (let i = 1; i < F.length; i++) { run.push(F[i]); const n = nearest(...F[i]); if (n !== at) { o[at].push(run); run = [F[i]]; at = n; } } if (run.length > 1) o[at].push(run); return o; };
/** For LOOSE in src/rows/index.js: [x, y, maker, reach] */
export const LAKEPARK = QUARTERS.map(([X, Y, far], q) => [X, Y, (ground) => {
  const k = opener(TEMKA, 0)(ground), g = (x, y) => k.ground(x - X, y - Y), mine = (x, y) => nearest(x, y) === q;
  if (mine(CANOPY.x, CANOPY.y)) { canopy(k, CANOPY.x - X, CANOPY.y - Y, g(CANOPY.x, CANOPY.y)); pergola(k, X, Y, g(PERGOLA.x, PERGOLA.y)); playground(k, X, Y); pier(k, X, Y, WATER); eaves(k, -474.7 - X, 988.2 - Y); }
  if (mine(-363, 1001)) { for (const [x, y, r] of BEDS) bed(k, x - X, y - Y, r); culvert(k, X, Y); } if (mine(-245, 829)) gabion(k, X, Y); if (mine(-231, 829)) edge(k, X, Y);
  for (const P of shares(KERB)[q]) battlements(k, X, Y, P, 0.4); for (const P of shares(NORTHKERB)[q]) battlements(k, X, Y, P, 0.4); for (const P of shares(BANK)[q]) boulders(k, X, Y, P, WATER);
  for (const [x, y, a] of BENCHES) if (mine(x, y)) BITS.bench(k, x - X, y - Y, g(x, y), a); for (const [x, y] of BINS) if (mine(x, y)) BITS.bin(k, x - X, y - Y, g(x, y)); for (const [x, y, kind, , , stem] of YOUNG) if (kind === 'F' && mine(x, y)) { const z = g(x, y); stakes(k, x - X, y - Y, z); if (stem) k.pole(x - X, y - Y, z - 0.1, z + stem + 0.1, 0.035, 0.028, 5, '#6d5f4e', S.plaster); } return { k };
}, far]);
