// The underground passage at the corner of Gobronidze Street: where its opening lies, how deep one stands in it, and where one can go down there.
// The course of the passage and its stairs come from OpenStreetMap; the outline of the opening was read by eye from satellite pictures of several years, the railing from
// street photographs. The number of steps, the depth, the entrance at the bottom and everything inside are assumed.
import { drawn } from '../rows/funplace.js';

/** The opening has axes of its own: u along its upper edge, which runs like the fronts of the shops, t down the stairs; MID is a point on the line t = 0 */
export const MID = [7, -1362.85], ALONG = [0.65, -0.76], DOWN = [-0.76, -0.65];
const N = Math.hypot(...ALONG); for (const v of [ALONG, DOWN]) { v[0] /= N; v[1] /= N; }
export const out = (u, t) => [MID[0] + ALONG[0] * u + DOWN[0] * t, MID[1] + ALONG[1] * u + DOWN[1] * t];
export const into = (x, y) => { const a = x - MID[0], b = y - MID[1]; return [a * ALONG[0] + b * ALONG[1], a * DOWN[0] + b * DOWN[1]]; };

/** Top edge, wall to the north-west, wall with the entrance, wall on the side of the street */
export const TOP = 0.2, END = 9.3, LEFT = -2.9, CORNERS = [[LEFT, TOP], [11, TOP], [3.9, 8.6], [1.7, END], [LEFT, END]];
/** Outline on the board, and for each side the direction inwards with its distance from MID */
export const RING = CORNERS.map(([u, t]) => out(u, t));
export const SIDES = RING.map((a, i) => { const b = RING[(i + 1) % RING.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, (a[0] - b[0]) / L], d = -((a[0] - MID[0]) * n[0] + (a[1] - MID[1]) * n[1]), s = Math.sign((RING[(i + 3) % RING.length][0] - MID[0]) * n[0] + (RING[(i + 3) % RING.length][1] - MID[1]) * n[1] + d); return [n[0] * s, n[1] * s, d * s]; });
/** Metres to the nearest side, less than nothing outside; the upper edge counts only when asked for */
export const deep = (x, y, edge = true) => { let m = 1e9; for (let i = edge ? 0 : 1; i < SIDES.length; i++) m = Math.min(m, (x - MID[0]) * SIDES[i][0] + (y - MID[1]) * SIDES[i][1] + SIDES[i][2]); return m; };
export const inPit = (x, y) => Math.abs(x - 5) < 12 && Math.abs(y + 1365) < 12 && deep(x, y) > 0;
/** How far the stairs reach towards the street at a depth t */
export const right = (t) => (t < 8.6 ? 11 - ((t - TOP) * 7.1) / 8.4 : 3.9 - ((t - 8.6) * 2.2) / 0.7);

// ---- stairs: two flights of 13 with a landing between them
export const STEPS = 26, TREAD = 0.3, LAND = 1.3, FLOOR = 23.85, HIGH = 2.45, RISE = 0.2; // RISE: how far the concrete edge stands above the pavement
/** Where riser k (1 to 26) stands */
export const riser = (k) => TOP + (k - 1) * TREAD + (k > STEPS / 2 ? LAND - TREAD : 0);
/** The pavement falls a little along the upper edge and the steps fall with it, less and less towards the level floor. k: steps gone down */
const EDGE = [28.054, 27.583], brink = (u) => EDGE[0] + ((EDGE[1] - EDGE[0]) * (u - LEFT)) / (11 - LEFT);
export const level = (u, k) => FLOOR + (brink(u) - FLOOR) * (1 - k / STEPS);
/** Steps gone down at t: whole ones for feet that stand, or as on a slope for an eye that walks */
export function gone(t, slope) { if (slope) { const a = TOP + 12.5 * TREAD, b = a + LAND - TREAD; return Math.min(Math.max(t < a ? (t - TOP) / TREAD + 0.5 : t < b ? 13 : 13 + (t - b) / TREAD, 0), STEPS); } let k = 0; while (k < STEPS && t >= riser(k + 1)) k++; return k; }
export const stair = (x, y, slope) => { const [u, t] = into(x, y); return level(u, gone(t, slope)); };

// ---- the passage: from the entrance to a fork, on to the building at Gobronidze Street 1 and to the lowest floor of Gldani Mall
export const HALF = 2, AXIS = -0.6, GATE = [-2.5, 1.3], FORK = out(AXIS, 22.65), WAYS = [{ p: out(AXIS, END), z: FLOOR }, { p: [-1.9, -1415.3], z: 22.2 }, { p: [-47.7, -1387.5], z: FLOOR }].map((w) => { const L = Math.hypot(w.p[0] - FORK[0], w.p[1] - FORK[1]); return { ...w, L, d: [(w.p[0] - FORK[0]) / L, (w.p[1] - FORK[1]) / L] }; });
/** The branch at a place below ground: { w, s: metres from the fork, o: metres from its middle } */
export function branch(x, y) { let b = null; for (const w of WAYS) { const a = x - FORK[0], c = y - FORK[1], s = Math.min(Math.max(a * w.d[0] + c * w.d[1], 0), w.L), o = Math.hypot(a - w.d[0] * s, c - w.d[1] * s); if (!b || o < b.o) b = { w, s, o }; } return b; }
/** Level round the fork, then falling evenly to the end of the branch */
export const BEND = 4.5, floorAt = ({ w, s }) => FLOOR + (w.z - FLOOR) * Math.max((s - BEND) / (w.L - BEND), 0);

// ---- walls and railings that stop whoever walks above
/** Outline moved outwards by e metres, but not at the upper edge */
export const wider = (e) => SIDES.map((b, i) => { const a = SIDES.at(i - 1), k = a[0] * b[1] - a[1] * b[0], A = -a[2] - (i === 1 ? 0 : e), B = -b[2] - (i === 0 ? 0 : e); return [MID[0] + (A * b[1] - B * a[1]) / k, MID[1] + (a[0] * B - b[0] * A) / k]; });
/** The railing goes on along the paved corner north of the opening */
export const WEST = [[-2.72, -1363.5], [-2.72, -1355.5]];
/** Runs of railing on their concrete edge: along the three walls, and along the corner */
export const RAILS = (() => { const r = wider(0.16); return [[r[1], r[2], r[3], r[4], r[0]], [r[4], ...WEST]]; })();
/** The railing along the kerb at this corner, in the map data a plain fence, is of the same make */
export const FENCE = [[1.8, -1378.7], [-2.1, -1376.9], [-6.9, -1372.9], [-9.8, -1366.9], [-9.8, -1320.9], [-7.5, -1317.6]], ours = (p) => drawn(p) || (p.length === FENCE.length && p.every((q, i) => Math.hypot(q[0] - FENCE[i][0], q[1] - FENCE[i][1]) < 0.3));
const BARS = RAILS.flatMap((r) => r.slice(1).map((b, i) => [...r[i], ...b])), near = ([ax, ay, bx, by], x, y) => { const dx = bx - ax, dy = by - ay, k = Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0), 1); return Math.hypot(x - ax - dx * k, y - ay - dy * k); };
const side = (ax, ay, bx, by, x, y) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), cut = ([a, b, c, d], x0, y0, x1, y1) => side(a, b, c, d, x0, y0) * side(a, b, c, d, x1, y1) < 0 && side(x0, y0, x1, y1, a, b) * side(x0, y0, x1, y1, c, d) < 0;
/** The switch cabinet beside the wall: middle, half sizes */
export const CABINET = [4, -1372.4, 0.38, 0.2];
const box = (x, y, r) => Math.abs(x - CABINET[0]) < CABINET[2] + r && Math.abs(y - CABINET[1]) < CABINET[3] + r;
/** Is a railing within r metres? */
export const stops = (x, y, r = 0.3) => x > -5 && x < 16 && y > -1374 && y < -1354 && (box(x, y, r) || BARS.some((b) => near(b, x, y) < r));
/** May somebody at o go to x, y? true: something stands in the way, false: free, null: nothing of the passage is near. o.low: is below the street */
export function bars(o, x, y) {
  if (o.low) { if (inPit(x, y) && deep(x, y, false) > 0.3) return false; const b = branch(x, y); return !(b.o < HALF - 0.4 && (b.w === WAYS[0] || b.s < b.w.L - 0.6)); }
  return stops(x, y) || (Math.abs(x - 5) < 14 && Math.abs(y + 1365) < 14 && BARS.some((b) => cut(b, o.x, o.y, x, y))) || null;
}
/** Height under the feet of o, or null where the street is; keeps in mind whether o is below it */
export function foot(o, slope) {
  if (inPit(o.x, o.y)) { const [, t] = into(o.x, o.y); o.low = t > 5; return stair(o.x, o.y, slope); }
  if (!(o.low || o.w?.low || o.then?.w?.low)) return null; const b = branch(o.x, o.y); o.low = b.o < HALF + 0.6; return o.low ? floorAt(b) : null;
}
/** What a ray from below ground meets there: a place, or the distance at which it comes out into the open */
export function ray(o, d, ground) {
  let x = o[0], y = o[1], z = o[2]; for (let t = 0.1; t < 60; t += 0.1) { const X = o[0] + d[0] * t, Y = o[1] + d[1] * t, Z = o[2] + d[2] * t; if (inPit(X, Y)) { if (Z > ground(X, Y)) return { t }; if (Z <= stair(X, Y, true)) return { x: X, y: Y, z: Z }; } else { const b = branch(X, Y), f = floorAt(b); if (b.o > HALF || Z < f || Z > f + HIGH) return Z > ground(X, Y) ? { t } : { x, y, z: f }; } x = X; y = Y; z = Z; } return { x, y, z };
}

/** People go down the stairs and come up again. The network of ways led them from the lowest step straight up to the pavement */
export function descend(W) {
  const q = W.near(4.1, -1363.9, 3, (w) => w.k === 4); if (!q) return W; const s = q.w, [a, b] = [s.a, s.b].map((i) => W.nodes[i]), low = inPit(...b.p) ? b : a; for (const w of [...low.ways]) if (w !== s) W.close(w);
  const n = W.corner(out(AXIS, 20)), w = W.add([low.p, out(AXIS, END - 0.2), n.p], { k: s.k - 2, a: low.i, b: n.i, busy: 1.8, x: -1, n: 3, off: Int8Array.from([4, -4, 13, -13, 16, -16]), low: true });
  const e = w.at(w.len); w.doors = [{ x: n.p[0], y: n.p[1], a: e.a + Math.PI, w, s: w.len, kind: 'door' }]; return W;
}

/** The strip of concrete in the pavement above the first step */
export const LIP = [[LEFT - 0.3, -0.25], [11.4, -0.25], [11.1, TOP + 0.1], [LEFT - 0.3, TOP + 0.1]].map(([u, t]) => out(u, t));

const f = (v) => (Number.isInteger(+v.toFixed(5)) ? `${v.toFixed(0)}.` : v.toFixed(5));
/** For shaders: is a place in the opening? */
export const PIT = /* glsl */ `bool pit(vec2 p){ vec2 q = p-vec2(${MID.map(f)}); if (abs(q.x)+abs(q.y) > 20.) return false; return ${SIDES.map((s) => `dot(q,vec2(${f(s[0])},${f(s[1])})) > ${f(-s[2])}`).join(' && ')}; }`;
/** Share of the sky that a surface in the opening sees over its rims. High: height of the rims */
export const SKY = /* glsl */ `float pitSky(vec3 p, vec3 n, float high){ float H = high-p.z; if (H < .02) return 1.; vec2 q = p.xy-vec2(${MID.map(f)}); vec3 E[5]; ${SIDES.map((s, i) => `E[${i}] = vec3(${s.map(f)});`).join(' ')} float a = 0., b = 0., w = 1e-4; for (int i = 0; i < 12; i++) { float g = float(i)*.5236+.2; vec2 d = vec2(cos(g),sin(g)); float r = 60.; for (int e = 0; e < 5; e++) { float k = -dot(E[e].xy,d); if (k > .001) r = min(r, max(dot(E[e].xy,q)+E[e].z,.02)/k); } float T = H/r, u = max(dot(d,n.xy),0.); a += 1./(1.+T*T); b += u*(1.-(atan(T)+T/(1.+T*T))*.63662); w += u; } return clamp(mix(b/w, a/12., clamp(n.z,0.,1.)),0.,1.); }`;
