// The padel club on Vekua street, north of the hall for car inspection: three blue courts side by side on a raised slab, the one by the street open, the other two under arched dark blue roofs.
// Number, order and size of the courts, the slab, the roofs and the tall net towards the street follow an aerial photograph on the club's own page (looked at only, it is not part of this
// repository). A padel court is 10 by 20 m, which gave the scale. Assumed: the south side, the stairs, the lamps under the roofs, benches.
import { Kit } from '../world/kit.js';
import { S, bar } from './form.js';
import { out } from './place.js';
import { finish } from '../porches/ahead.js';

const A = -0.028, BLACK = '#17191c', BLUE = '#2a5599', CLOTH = '#1a2446', STONE = '#a8a399', RAIL = '#d5d8d8';
/** The slab as a pitch (see place.js): u runs east, v north; top: height of its surface on the map; tall: nobody walks through */
export const PADEL = { id: 0, k: 'padel', x: 263.6, y: 461.54, a: A, c: Math.cos(A), s: Math.sin(A), L: 40.4, W: 23.5, top: 85.55, tall: 5.3 };
/** The courts: middle on the slab, and whether there is a roof. Half of a court is 5 by 10 m, the net lies across at v = MID */
export const COURTS = [{ u: 14, roof: false }, { u: 1.4, roof: true }, { u: -12.7, roof: true }], MID = 0.35;
const X = 5.1, Y = 10.1, EAVE = 5.5, RISE = 3, HALF = 5.4, OUT = 19.75;
/** Masts of the open court: place on the slab, turn of the lamps, height */
const MASTS = [[OUT, MID - 7.4, Math.PI, 7.8], [8.35, MID - 7.4, 0, 7.8]];
/** The courts as places to play on: like pitches, long side along x of the game, and at which height */
export const sites = () => COURTS.map(({ u, roof }, n) => { const [x, y] = out(PADEL, u, MID), a = A + Math.PI / 2; return { id: 0, i: 900 + n, k: 'padel', padel: true, x, y, a, c: Math.cos(a), s: Math.sin(a), L: 20, W: 10, z: PADEL.top + 0.02, roof }; });
/** Light of the lamps for the map of the street lamps, as glow() in place.js; the last one hangs under the canopy of the gas station next door */
export const lights = () => [...MASTS.map(([u, v, a]) => [...out(PADEL, u + Math.cos(a) * 3.4, v + 3), 7.8, 17, 1, 0.03]), ...COURTS.flatMap(({ u, roof }) => (roof ? [-5, 5] : [5]).map((v) => [...out(PADEL, u, MID + v), 6.6, 13, 1, 0.03])), [261.1, 493.2, 4.6, 13, 0.9, 0.03]];

/** Point of the arch: k from 0 at the east eave to 1 at the west one */
const R = (HALF * HALF + RISE * RISE) / (2 * RISE), W = Math.asin(HALF / R), arch = (k) => { const t = W * (1 - 2 * k); return [Math.sin(t) * R, EAVE + RISE - R + Math.cos(t) * R]; };

export function build(p, near, at) { return finish(steps(p, near, at)); }
/** Everything on the slab, in metres from its middle, as a job in pieces like steps() in form.js */
export function* steps(p, near, { gz }) {
  const k = new Kit(), z0 = gz(p.x, p.y), T = p.top - z0, P = (u, v, z) => { const [x, y] = out(p, u, v); return [x - p.x, y - p.y, z + T]; }, low = (u, v) => gz(...out(p, u, v)) - p.top, l = p.L / 2, w = p.W / 2;
  const sheet = (a, b, c, d, col, m, uv, n) => k.quad(a, b, c, d, col, m, uv, n), rod = (a, b, r, col = BLACK, m = S.steel) => bar(k, P(...a), P(...b), r, r, col, m), flat = (u0, v0, u1, v1, z, col, m, uv) => sheet(P(u0, v0, z), P(u1, v0, z), P(u1, v1, z), P(u0, v1, z), col, m, uv);
  /** Upright sheet from a to b between two heights, drawn in metres */
  const up = (a, b, z0, z1, col, m) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); sheet(P(...a, z0), P(...b, z0), P(...b, z1), P(...a, z1), col, m, [[0, z0], [L, z0], [L, z1], [0, z1]]); };
  // ---- the slab: its surface between the courts, its walls down to the ground, a low kerb
  const E = [-l, ...[...COURTS].reverse().flatMap(({ u }) => [u - 5, u + 5]), l]; for (let i = 0; i < E.length; i += 2) flat(E[i], -w, E[i + 1], w, 0, STONE, S.stone); for (const { u } of COURTS) { flat(u - 5, -w, u + 5, MID - 10, 0, STONE, S.stone); flat(u - 5, MID + 10, u + 5, w, 0, STONE, S.stone); }
  for (const [a, b] of [[[-l, -w], [l, -w]], [[l, -w], [l, w]], [[l, w], [-l, w]], [[-l, w], [-l, -w]]]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4), q = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < n; i++) { const c = q(i / n), d = q((i + 1) / n); sheet(P(...c, low(...c) - 0.3), P(...d, low(...d) - 0.3), P(...d, 0.06), P(...c, 0.06), STONE, S.stone); } const s = (i) => { const [x, y] = i; return [x - Math.sign(x) * 0.22, y - Math.sign(y) * 0.22]; }; sheet(P(...a, 0.06), P(...b, 0.06), P(...s(b), 0.06), P(...s(a), 0.06), '#b3aea4', S.stone); }
  yield;
  for (const { u, roof } of COURTS) {
    const q = (x, y) => [u + x, MID + y], post = (x, y, h, r = 0.08) => rod([...q(x, y), 0], [...q(x, y), h], r), rail = (x0, y0, x1, y1, z, r = 0.05) => rod([...q(x0, y0), z], [...q(x1, y1), z], r), wire = (x0, y0, x1, y1, a, b) => up(q(x0, y0), q(x1, y1), a, b, BLACK, S.link), pane = (x0, y0, x1, y1, h) => up(q(x0, y0), q(x1, y1), 0.04, h, '#8fa3a6', S.glass);
    flat(u - 5, MID - 10, u + 5, MID + 10, 0.02, BLUE, S.turf, [[-5, -10], [5, -10], [5, 10], [-5, 10]]);
    // ---- the ends: three panes 3 m high, a metre of wire above them
    for (const s of [-1, 1]) { const N = [-X, -X / 3, X / 3, X]; for (const x of N) post(x, s * Y, roof ? EAVE : 4.05); for (let i = 0; i < 3; i++) { pane(N[i], s * Y, N[i + 1], s * Y, 3); wire(N[i], s * Y, N[i + 1], s * Y, 3, 4); } for (const z of [3, 4]) rail(-X, s * Y, X, s * Y, z); if (near) rail(-X, s * Y, X, s * Y, 0.05); if (roof) rail(-X, s * Y, X, s * Y, EAVE); }
    // ---- the long sides: glass beside the ends, 3 m and then 2 m high, wire between, a way in on either side of the net
    for (const s of [-1, 1]) { const x = s * X; for (const t of [-1, 1]) {
      pane(x, t * Y, x, t * 8.1, 3); wire(x, t * Y, x, t * 8.1, 3, 4); pane(x, t * 8.1, x, t * 6.1, 2); wire(x, t * 8.1, x, t * 6.1, 2, 3); wire(x, t * 6.1, x, t * 1.5, 0.04, 3); wire(x, t * 1.5, x, t * 0.4, 2.15, 3); wire(x, t * 0.4, x, 0, 0.04, 3);
      post(x, t * 8.1, 4.05); for (const y of [6.1, 3.8, 1.5, 0.4]) post(x, t * y, 3.05, 0.06); rail(x, t * Y, x, t * 8.1, 4); rail(x, t * Y, x, 0, 3); rail(x, t * 1.5, x, t * 0.4, 2.15); if (near) { rail(x, t * 8.1, x, t * 6.1, 2, 0.04); rail(x, t * Y, x, t * 1.5, 0.05); rail(x, t * 6.1, x, t * 1.5, 1.5, 0.03); }
    } }
    // ---- the net
    { const a = q(-4.98, 0), b = q(4.98, 0), c = q(0, 0); up(a, c, 0.03, 0.87, '#22262a', S.net); up(c, b, 0.03, 0.87, '#22262a', S.net); for (const e of [a, b]) { rod([...e, 0.92], [...c, 0.87], 0.055, '#e8e9e6', S.white); rod([...e, 0], [...e, 0.98], 0.09); } rod([...c, 0], [...c, 0.86], 0.045, '#e8e9e6', S.white); }
    yield;
    if (!roof) continue;
    // ---- the roof: posts and bows of steel, tie rods, a stretched cloth, wire in the bows at both ends
    const n = near ? 14 : 8, v0 = -10.55, v1 = 10.55; for (const y of [-10.4, -5.2, 0, 5.2, 10.4]) { for (const s of [-1, 1]) rod([...q(s * HALF, y), 0], [...q(s * HALF, y), EAVE], 0.13); for (let i = 0; i < n; i++) { const a = arch(i / n), b = arch((i + 1) / n); rod([...q(a[0], y), a[1] - 0.06], [...q(b[0], y), b[1] - 0.06], 0.08); } rod([...q(-HALF, y), EAVE], [...q(HALF, y), EAVE], 0.06); if (near) for (const x of [-1.8, 1.8]) rod([...q(x, y), EAVE], [...q(x, y), arch((1 - Math.asin(x / R) / W) / 2)[1]], 0.04); }
    for (const e of [0, 0.25, 0.5, 0.75, 1]) { const a = arch(e); rod([...q(a[0], -10.4), a[1] - 0.05], [...q(a[0], 10.4), a[1] - 0.05], 0.06); }
    for (let i = 0; i < n; i++) { const a = arch(i / n), b = arch((i + 1) / n), t = (z) => W * (1 - (2 * z) / n), N = (z) => [Math.sin(t(z)), 0, Math.cos(t(z))], c = k.v; sheet(P(...q(b[0], v0), b[1]), P(...q(a[0], v0), a[1]), P(...q(a[0], v1), a[1]), P(...q(b[0], v1), b[1]), CLOTH, S.cloth, [[(i + 1) / n, 0], [i / n, 0], [i / n, 1], [(i + 1) / n, 1]]); [N(i + 1), N(i), N(i), N(i + 1)].forEach((m, j) => { k.n[(c + j) * 4] = m[0] * p.c * 127; k.n[(c + j) * 4 + 1] = m[0] * p.s * 127; k.n[(c + j) * 4 + 2] = m[2] * 127; });
      for (const y of [-10.4, 10.4]) sheet(P(...q(b[0], y), EAVE), P(...q(a[0], y), EAVE), P(...q(a[0], y), a[1]), P(...q(b[0], y), b[1]), '#2a2e33', S.net, [[b[0], 0], [a[0], 0], [a[0], a[1] - EAVE], [b[0], b[1] - EAVE]], [-p.s, p.c, 0]); }
    for (const s of [-1, 1]) up(q(s * HALF, v0), q(s * HALF, v1), EAVE - 0.3, EAVE, CLOTH, S.cloth);
    for (const y of [-7.6, -2.6, 2.6, 7.6]) for (const s of [-1, 1]) lamp([...q(s * 3.7, y), 6.35], s);
    yield;
  }
  /** Flat lamp that looks down and a little inwards */
  function lamp([u, v, z], s) { const V = (x, y, h) => P(u + x, v + y, z + h + x * s * 0.35); sheet(V(-0.2, 0.3, 0), V(0.2, 0.3, 0), V(0.2, -0.3, 0), V(-0.2, -0.3, 0), '#f2f5f8', S.lamp); sheet(V(-0.2, -0.3, 0.06), V(0.2, -0.3, 0.06), V(0.2, 0.3, 0.06), V(-0.2, 0.3, 0.06), BLACK, S.dark); if (near) rod([u, v, z + 0.05], [u, v, arch((1 - Math.asin((s * 3.7) / R) / W) / 2)[1] - 0.05], 0.03); }
  // ---- the tall net towards the street and on the south side of the open court, the two masts
  { const V = [-w + 0.3, -7.05, -3.85, -0.6, 2.4, 5.4, 8.4, w - 0.3], N = '#2b3034'; for (const v of V) rod([OUT, v, 0], [OUT, v, 5.3], 0.08); for (let i = 0; i + 1 < V.length; i++) up([OUT, V[i]], [OUT, V[i + 1]], i ? 0.05 : 2.2, 5.3, N, S.net); rod([OUT, V[0], 5.3], [OUT, V.at(-1), 5.3], 0.035); rod([OUT, V[1], 0.08], [OUT, V.at(-1), 0.08], 0.03);
    for (const u of [8.3, 12.1, 15.9]) rod([u, V[0], 0], [u, V[0], 4.6], 0.08); up([8.3, V[0]], [OUT, V[0]], 0.05, 4.6, N, S.net); rod([8.3, V[0], 4.6], [OUT, V[0], 4.6], 0.035); }
  for (const [u, v, a, h] of MASTS) { near ? k.tube([P(u, v, 0), P(u, v, h)], 0.06, 8, '#3a3f44', S.steel) : rod([u, v, 0], [u, v, h], 0.1, '#3a3f44'); const d = Math.cos(a); for (const y of [-0.35, 0.35]) { const V = (x, e, z) => P(u + d * (0.1 + x), v + y + e, h - 0.1 + z - x * 0.45); sheet(V(0.36, 0.26, 0), V(0.36, -0.26, 0), V(0, -0.26, 0), V(0, 0.26, 0), '#f2f5f8', S.lamp); sheet(V(0, 0.26, 0.07), V(0, -0.26, 0.07), V(0.36, -0.26, 0.07), V(0.36, 0.26, 0.07), BLACK, S.dark); } rod([u, v - 0.6, h - 0.08], [u, v + 0.6, h - 0.08], 0.05); }
  // ---- benches between the courts
  for (const [u, v] of [[7.7, 2.2], [7.7, -2.4], [-5.65, 2.2], [-5.65, -2.4]]) { const b = (u0, v0, h0, u1, v1, h1, col, m) => { sheet(P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1), col, m); up([u0, v0], [u1, v0], h0, h1, col, m); up([u1, v0], [u1, v1], h0, h1, col, m); up([u1, v1], [u0, v1], h0, h1, col, m); up([u0, v1], [u0, v0], h0, h1, col, m); }; b(u - 0.2, v - 0.8, 0.4, u + 0.2, v + 0.8, 0.45, '#8a6a48', S.seat); for (const y of [-0.62, 0.62]) b(u - 0.17, v + y - 0.04, 0, u + 0.17, v + y + 0.04, 0.4, BLACK, S.dark); }
  yield;
  // ---- the stairs: a landing at the south-east corner, steps along the wall down to the pavement, a white rail
  const u0 = l, u1 = l + 1.45, v0 = -w, v1 = -w + 1.5, foot = low(u1, v1 + 4), n = Math.max(Math.round(-foot / 0.165), 4), run = 0.3, z = (i) => (foot * i) / n, B = (v) => low(u1, v) - 0.3;
  flat(u0, v0, u1, v1, 0, STONE, S.stone); up([u0, v0], [u1, v0], B(v0), 0, STONE, S.stone); up([u1, v0], [u1, v1], B(v0), 0, STONE, S.stone); for (let i = 1; i <= n; i++) { const a = v1 + (i - 1) * run, b = a + run; up([u1, a], [u0, a], z(i), z(i - 1), STONE, S.stone); if (i === n) break; flat(u0, a, u1, b, z(i), STONE, S.stone); up([u1, a], [u1, b], B(b), z(i), STONE, S.stone); }
  const end = v1 + (n - 1) * run, top = [[u0 + 0.05, v0 + 0.06, 0], [u1 - 0.06, v0 + 0.06, 0], [u1 - 0.06, v1, 0], [u1 - 0.06, end, z(n - 1)]]; for (const h of [1, 0.55]) for (let i = 0; i < 3; i++) rod([top[i][0], top[i][1], top[i][2] + h], [top[i + 1][0], top[i + 1][1], top[i + 1][2] + h], 0.045, RAIL, S.white); for (const [u, v, h] of [...top, [u1 - 0.06, (v1 + end) / 2, z(n - 1) / 2]]) rod([u, v, h - 0.1], [u, v, h + 1], 0.045, RAIL, S.white);
  const C = [[-l, -w], [u1, -w], [u1, end], [l, end], [l, w], [-l, w]].map(([u, v]) => out(p, u, v)), runs = C.map((a, i) => { const b = C[(i + 1) % C.length]; return { a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
  return { k, runs, z0 };
}
