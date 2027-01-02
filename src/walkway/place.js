// Footbridges between the two avenues and over them: where they run, how high they lie, what a walker finds underfoot.
// Lines and widths come from OpenStreetMap. What they look like follows street photographs of the bridges at the two courtyard buildings;
// heights, columns, stairs and rails that no photograph shows are assumed after those.
import { clamp } from '../util.js';

/** Thickness of a deck with its girders, height of a railing, clear height that a deck keeps above the street */
export const DEEP = 1.25, RAIL = 1.1, CLEAR = 5;
/** The building with a courtyard that the bridge at the park runs through: ways in and out, and the paved yard one storey up */
export const HOUSE = { osm: 2529135, x0: 213.55, x1: 281.15, west: { y: 680.4, x: 232.2 }, east: { y: 686.4, x: 261.9 }, half: 2.1, tall: 2.9, yard: 94.7 };
/** A way into the southern building of the same kind that one cannot walk through: where the bridge meets its wall. [x, y, floor, direction one looks out, depth, half the width] */
export const DOORS = [[-67.6, -922.65, 48.4, [0, -1], 14, 1.2]];
/** The thick round columns of the footbridge over Vekua street by the third microdistrict, measured on photographs of June 2024 and December 2026: wider at the foot, a heavy beam lies on each pair, two girders on the beam */
export const BENT = { r: 0.555, v: 1.65, girders: [2.33, 0.25], beam: [0.665, 0.95, 2.55] };
/** Each part is a straight strip from a to b: deck, stair (from the upper to the lower end), earth (a solid ramp or landing), room (a corridor inside) or yard. z: height at both ends, w: width.
 * cols: metres along the strip where a pair of columns stands; bent: what they are like where photographs show it: { r: radius of the shaft, v: distance from the middle, girders: [distance from the middle, half the width], beam: [half its length along the strip, height, half its width across] };
 * screen: [from, to, side, height] of a ribbed sheet on the railing; board: [from, to, side, kind]; rail: false for none; at: [open width, offset] of what goes on at the start or the end */
export const PARTS = [
  // from the park over Khizanishvili street to the courtyard building
  { k: 'earth', a: [159.6, 680.4], b: [163.4, 680.4], z: [95.45, 95.45], w: 5.6 }, { k: 'earth', a: [163.4, 680.4], b: [168.4, 680.4], z: [95.45, 96.9], w: 5.6, steps: 9 },
  { k: 'deck', a: [168.4, 680.4], b: [213.55, 680.4], z: [96.9, 96.9], w: 6.2, cols: [24.6], board: [[8.6, 23.4, 1, 'dark'], [8.6, 23.4, -1, 'dark']] },
  { k: 'earth', a: [160.4, 668.7], b: [173, 668.7], z: [95.3, 90.8], w: 2.6, steps: 28, rail: true },
  { k: 'room', a: [213.55, 680.4], b: [232.2, 680.4], z: [96.9, 94.7], w: 4.2 }, { k: 'yard', a: [232.2, 681.5], b: [261.9, 685.5], z: [94.7, 94.7], w: 3 }, { k: 'room', a: [261.9, 686.4], b: [281.15, 686.4], z: [94.7, 96.9], w: 4.2 },
  // on over Vekua street
  { k: 'deck', a: [281.15, 686.4], b: [308.2, 686.4], z: [96.9, 96.9], w: 6.1, cols: [6.6, 24.3], board: [[7.4, 25.4, -1, 'grey'], [7.4, 25.4, 1, 'grey']], end: [2.8, 0] },
  { k: 'stair', a: [308.2, 686.4], b: [315.3, 686.4], z: [96.9, 94], w: 2.8 },
  // the raised walk between the avenues
  { k: 'stair', a: [235.2, 503.8], b: [234.85, 490.4], z: [91.4, 84.4], w: 3.4 }, { k: 'deck', a: [235.2, 503.8], b: [235.5, 555.6], z: [91.4, 91.4], w: 7.6, cols: [1.2, 20.6, 36, 50.6], start: [3.4, 0], end: [5.2, 0] }, { k: 'stair', a: [235.5, 555.6], b: [235.7, 567.4], z: [91.4, 86.9], w: 5.2 },
  { k: 'stair', a: [246.8, 787.4], b: [247, 773.6], z: [98.7, 92.25], w: 3.4 }, { k: 'deck', a: [246.8, 787.4], b: [246.8, 821.6], z: [98.7, 98.7], w: 6, cols: [1.2, 17.8, 33], start: [3.4, 0], end: [3, 0.6] }, { k: 'stair', a: [246.2, 821.6], b: [246, 831.2], z: [98.7, 94.33], w: 3 },
  // the other courtyard building, to the south
  { k: 'stair', a: [-142, -898], b: [-151.6, -906.2], z: [50.5, 45.35], w: 3 }, { k: 'deck', a: [-142, -897.9], b: [-110.6, -897.9], z: [50.5, 50.5], w: 7.3, cols: [8.4, 27.2], board: [[7, 24.6, 1, 'red'], [7, 24.6, -1, 'red']], start: [3.6, 0] }, { k: 'deck', a: [-110.6, -897.9], b: [-101.5, -897.9], z: [50.5, 48.6], w: 7.3, steps: 12 },
  // through it: in from the west, over the court, out by the wide way in the east
  { k: 'room', a: [-101.5, -897.9], b: [-82, -897.9], z: [48.6, 48.6], w: 4.2 }, { k: 'yard', a: [-82, -891.8], b: [-51, -891.8], z: [48.6, 48.6], w: 35.4 }, { k: 'room', a: [-51, -895.1], b: [-32.2, -895.1], z: [48.6, 48.6], w: 6.6, tall: 3 },
  { k: 'deck', a: [-32.2, -895.1], b: [-23.6, -895.1], z: [48.6, 49.1], w: 6.6, steps: 3 }, { k: 'deck', a: [-23.6, -895.1], b: [0.5, -895.1], z: [49.1, 49.1], w: 6.6, cols: [2, 20.95], bent: BENT, board: [[4.6, 19.2, 1, 'red'], [4.6, 19.2, -1, 'red']] },
  // its eastern end goes down to a landing above the yard of the clinic, level with the street that climbs beside it
  { k: 'deck', a: [0.5, -895.1], b: [5.9, -895.1], z: [49.1, 46.42], w: 6.6, steps: 17, bent: BENT, screen: [[0.1, 5.3, 1, 1.15]], end: [5.9, -0.35] }, { k: 'earth', a: [5.9, -895.45], b: [8, -895.45], z: [46.42, 46.42], w: 5.9 },
  { k: 'deck', a: [-67.6, -922.4], b: [-68.8, -934.7], z: [48.4, 48.4], w: 3, cols: [10.6] }, { k: 'stair', a: [-68.8, -934.7], b: [-71.1, -948.4], z: [48.4, 41.4], w: 2.6 },
  { k: 'stair', a: [-73.7, -985.4], b: [-73.7, -978.6], z: [42.8, 39.8], w: 2.4 }, { k: 'deck', a: [-73.7, -985.4], b: [-73.9, -1012.8], z: [42.8, 42.8], w: 2.8, cols: [14, 26.4] }, { k: 'deck', a: [-73.9, -1012.8], b: [-73.9, -1015.5], z: [42.8, 43.5], w: 2.8, steps: 5 },
  { k: 'deck', a: [-73.9, -1015.5], b: [-74.1, -1049], z: [43.5, 43.5], w: 6.4, cols: [1.2, 15.6, 32.2], start: [2.8, 0], end: [2.6, 0] }, { k: 'stair', a: [-74.1, -1049], b: [-73.7, -1064.6], z: [43.5, 36.55], w: 2.6 },
  // between two low buildings, over the street and level with their roofs
  { k: 'deck', a: [-62.8, -536.4], b: [-62.8, -561.8], z: [58.7, 58.7], w: 6.4, cols: [2.4, 22.8] },
];
/** Roofs that the walk between two low buildings runs level with: [way, height of the top] */
const LEVEL = [[1342982808, 59.3], [1342982807, 59.3]];
export const raise = (b) => { for (const [way, z] of LEVEL) { const i = b.b_osm.indexOf(way); if (i >= 0) b.b_top[i] = Math.round(z * 10); } };

export const len = (p) => (p.L ??= Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]));
/** A spot in the strip's own axes: u along it from a, v across it to the left */
export const into = (p, x, y) => { const L = len(p), c = (p.b[0] - p.a[0]) / L, s = (p.b[1] - p.a[1]) / L, dx = x - p.a[0], dy = y - p.a[1]; return [dx * c + dy * s, dy * c - dx * s]; };
export const out = (p, u, v) => { const L = len(p), c = (p.b[0] - p.a[0]) / L, s = (p.b[1] - p.a[1]) / L; return [p.a[0] + u * c - v * s, p.a[1] + u * s + v * c]; };
/** How a strip rises and falls: [metres from a, height] at every bend. A stair has a landing after at most 14 steps */
export function run(p) {
  if (p.R) return p.R; const L = len(p), [z0, z1] = p.z; if (p.k !== 'stair') return (p.R = [[0, z0], [L, z1]]); const n = Math.round(Math.abs(z0 - z1) / 0.165), f = Math.ceil(n / 14), rest = 1.3, t = (L - rest * (f - 1)) / n, R = [[0, z0]]; p.n = n; let u = 0, i = 0;
  for (let q = 0; q < f; q++) { const m = Math.round((n * (q + 1)) / f) - i; i += m; u += m * t; R.push([u, z0 + ((z1 - z0) * i) / n]); if (q < f - 1) { u += rest; R.push([u, R.at(-1)[1]]); } } R.at(-1)[0] = L; return (p.R = R);
}
export const at = (p, u) => { const R = run(p); for (let i = 1; i < R.length; i++) if (u <= R[i][0] || i === R.length - 1) return R[i - 1][1] + (R[i][1] - R[i - 1][1]) * clamp((u - R[i - 1][0]) / (R[i][0] - R[i - 1][0])); };
const over = (x, y, m = 0) => PARTS.filter((p) => { const [u, v] = into(p, x, y); return u > -0.05 - m && u < len(p) + 0.05 + m && Math.abs(v) < p.w / 2 + m; });
const near = PARTS.reduce((o, p) => [Math.min(o[0], p.a[0], p.b[0]), Math.min(o[1], p.a[1], p.b[1]), Math.max(o[2], p.a[0], p.b[0]), Math.max(o[3], p.a[1], p.b[1])], [1e9, 1e9, -1e9, -1e9]), away = (x, y) => x < near[0] - 9 || x > near[2] + 9 || y < near[1] - 9 || y > near[3] + 9;
/** What someone whose feet are at height z stands on after a step to (x, y): the highest surface they can step up to. g: the ground there; yard(x, y): is it the courtyard? */
export function floor(x, y, z, g, yard) {
  if (away(x, y)) return g; let best = g <= z + 0.7 ? g : -1e9; for (const p of over(x, y)) { const h = at(p, into(p, x, y)[0]); if (h <= z + 0.7 && h > best) best = h; } if (yard?.(x, y) && HOUSE.yard <= z + 0.7 && HOUSE.yard > best) best = HOUSE.yard; return best === -1e9 ? g : best;
}
/** Can someone at height z not go there? The edge of a deck, a column, the low side of a stair or a landing */
export function shut(x, y, z, g, yard) {
  if (away(x, y)) return false; const f = floor(x, y, z, g, yard); if (f < z - 0.9 && z > g + 0.9) return true; if (z < g + 0.9 || f === g) for (const p of over(x, y, 0.25)) { const h = at(p, into(p, x, y)[0]); if (h > f + 0.75 && (p.k === 'earth' || h - (p.k === 'deck' ? DEEP : 0.35) < f + 1.85)) return true; } if (z > g + 0.9) { const P = over(x, y); if (P.length && !P.some((p) => { const [, v] = into(p, x, y); return Math.abs(at(p, into(p, x, y)[0]) - f) < 0.8 && Math.abs(v) < p.w / 2 - 0.35; }) && !yard?.(x, y)) return true; }
  return columns().some((c) => c.z1 > f + 0.5 && c.z1 < z + 9 && Math.hypot(c.x - x, c.y - y) < c.r + 0.35 && f < c.z1 - 1);
}
/** Is someone at height z on a deck, in a corridor or in the yard here, so that walls of the building do not count? */
export const inside = (x, y, z, yard) => !away(x, y) && (over(x, y).some((p) => p.k !== 'earth' && Math.abs(at(p, into(p, x, y)[0]) - z) < 0.9) || !!(yard?.(x, y) && Math.abs(HOUSE.yard - z) < 0.9));
let cols; /** The columns: spot, height of their top, the direction of the deck they carry */
export const columns = () => (cols ??= PARTS.flatMap((p) => (p.cols || []).flatMap((u) => (p.w > 4 ? [-1, 1] : [0]).map((s) => { const [x, y] = out(p, u, s * (p.bent?.v ?? p.w / 2 - 1.35)); return { x, y, z1: at(p, u) - DEEP - (p.bent?.beam[1] ?? 0.5), a: Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]), slim: p.w <= 4, r: p.bent?.r ?? 0.5, stout: !!p.bent }; }))));

/** Takes trees, lamps and parked cars out of the way of decks, columns and stairs */
export function clear(st) {
  const B = st.bin, hit = (x, y, m) => !away(x, y) && PARTS.some((p) => { if (p.k === 'room' || p.k === 'yard') return false; const [u, v] = into(p, x, y); return u > -m && u < len(p) + m && Math.abs(v) < p.w / 2 + m; }), n = { trees: 0, posts: 0, cars: 0 };
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i] && hit(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 1.9)) { B.v_h[i] = 0; n.trees++; }
  const low = new Set(['bollard', 'rail'].map((k) => st.furn.indexOf(k))), keep = [...B.f_k.keys()].filter((i) => { const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1]; return !(low.has(B.f_k[i]) ? columns().some((c) => Math.hypot(c.x - x, c.y - y) < 1) || PARTS.some((p) => (p.k === 'stair' || p.k === 'earth') && Math.hypot(x - p.a[0], y - p.a[1]) < 30 && hit(x, y, 0.3)) : hit(x, y, 0.6)); }); n.posts = B.f_k.length - keep.length;
  if (n.posts) { st.f_xy = Float32Array.from(keep.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]])); st.f_a = Float32Array.from(keep, (i) => st.f_a[i]); for (const k of ['f_k', 'f_h']) if (B[k]) B[k] = B[k].constructor.from(keep, (i) => B[k][i]); }
  const low2 = (x, y) => columns().some((c) => Math.hypot(c.x - x, c.y - y) < 2.4) || PARTS.some((p) => { if (p.k !== 'stair' && p.k !== 'earth') return false; const [u, v] = into(p, x, y); return u > -1 && u < len(p) + 2 && Math.abs(v) < p.w / 2 + 1.6; }), c = [...st.c_a.keys()].filter((i) => away(st.c_xy[i * 2], st.c_xy[i * 2 + 1]) || !low2(st.c_xy[i * 2], st.c_xy[i * 2 + 1])); n.cars = st.c_a.length - c.length;
  if (n.cars) { st.c_xy = Float32Array.from(c.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]])); st.c_a = Float32Array.from(c, (i) => st.c_a[i]); for (const k of Object.keys(B)) if (k.startsWith('c_') && k !== 'c_xy' && k !== 'c_a' && B[k].length === n.cars + c.length) B[k] = B[k].constructor.from(c, (i) => B[k][i]); }
  return n;
}
/** The highest surface at a spot, or null; behind the doors of the southern building its floor goes on for a few steps */
export function top(x, y, yard) { if (away(x, y)) return null; const h = floor(x, y, 999, -1e9, yard); if (h > -1e8) return h; for (const [a, b, z, [c, d], deep, w] of DOORS) { const u = -(x - a) * c - (y - b) * d; if (u > -0.3 && u < Math.min(deep, 6) && Math.abs((x - a) * d - (y - b) * c) < w) return z; } return null; }
/** Is a spot in plan on one of the strips? */
export const strip = (x, y) => !away(x, y) && over(x, y, 0.3).length > 0;
/** Ways for the people on foot over the bridges. dead: ends inside a building, where they turn back unseen */
export const ROUTES = [
  { line: [[152.6, 681.1], [159.8, 680.6], [213.6, 680.4], [232.2, 680.5], [261.9, 686.4], [308.2, 686.4], [315.3, 686.4]] }, { line: [[234.8, 489.6], [234.85, 490.4], [235.2, 503.8], [235.5, 555.6], [235.7, 567.4], [235.8, 568.6]] }, { line: [[247.2, 772.4], [247, 773.6], [246.8, 787.4], [246.4, 821.6], [246, 831.2], [246, 836.4]] },
  { line: [[-152.6, -907], [-151.6, -906.2], [-142, -898], [-101.5, -897.9], [-82, -897.9], [-51, -895.1], [-32.2, -895.1], [0.5, -895.1], [5.9, -895.1], [8, -895.1], [11.4, -895.3]] }, { line: [[-71.3, -949.4], [-71.1, -948.4], [-68.8, -934.7], [-67.6, -922.6], [-67.4, -918.4]], dead: 1 }, { line: [[-73.7, -977.4], [-73.7, -985.4], [-73.9, -1015.5], [-74.1, -1049], [-73.7, -1064.6], [-73.7, -1065.8]] },
];
