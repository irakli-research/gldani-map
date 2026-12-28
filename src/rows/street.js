// Five streets differ from the lines of the map. Three are wider and lie nearer to the blocks: the upper street of the 7th microdistrict, with a lane for parked cars on its
// south side and a broad shoulder before the houses on its north side, Jabidze street and Kurdadze street, with such a lane too. Their cross-sections were read off photographs of June 2024 (Mapillary, "mapilarria", CC BY-SA 4.0)
// laid flat on the road. Everything that belongs to a street moves with it: kerbs, paint, pavements, driving lanes, ways on foot, stops.

/** Along each street, x: north kerb, middle line and south kerb as mapped, then as they are; band: between which y it holds; south and north: how far off the kerbs nothing moves any more */
const STREETS = [
  { band: [1055, 1100], south: 13, at: [
    [430, 1085.2, 1081.3, 1077.9, 1085.2, 1081.3, 1077.9], [480, 1085.2, 1081.6, 1077.9, 1083.4, 1079.5, 1073.4], [556, 1085.8, 1082.1, 1078.4, 1083.4, 1079.5, 1073.4], [614, 1085.9, 1082.3, 1078.8, 1083.4, 1079.4, 1073.2],
    [727, 1083.4, 1079.8, 1076.2, 1083, 1079.2, 1072.6], [740, 1084.2, 1080.6, 1076.9, 1084.2, 1080, 1072.4], [765, 1086.7, 1083.2, 1079.4, 1086.7, 1082.8, 1076.6], [782, 1094, 1090, 1086, 1094, 1090, 1086]] },
  // The drive before the supermarket with the curled panels: narrower, so that the raised pavement and the asphalt with the tubs before the front have their room (src/rows/flaremarket.js)
  { band: [345, 369], south: 12, at: [
    [200, 365.05, 361.9, 358.8, 365.05, 361.9, 358.8], [207, 364.8, 361.7, 358.55, 362, 359.5, 357], [229, 364.1, 361, 357.85, 361.8, 359.3, 356.8], [277, 362.5, 359.5, 356.4, 361.3, 358.8, 356.3], [283, 362.4, 359.3, 356.2, 362.4, 359.3, 356.2]] },
  // Jabidze street between Vekua street and the baths: the south kerb lies almost 3 m further out, a row of parked cars stands along it
  { band: [381, 409], south: 12, at: [
    [322, 404.2, 400.8, 397.2, 404.2, 400.8, 397.2], [347, 403.8, 400.3, 396.7, 403.5, 399.1, 393.7], [415, 403.4, 400, 396.1, 403.3, 398.9, 393.3], [636, 403.5, 400, 396.2, 403.3, 398.9, 393.3], [736, 403.3, 399.9, 396.1, 403.3, 398.9, 393.3], [752, 403.3, 399.9, 396.2, 403.3, 399.9, 396.2]] },
  // Kurdadze street: it bends less than its line on the map, so in the west both kerbs lie up to 7 m farther north; a lane of parked cars runs along its south side
  { band: [-150, -112], south: 9, north: 14, at: [
    [-392, -132.4, -136.3, -138.6, -132.4, -136.3, -138.6], [-384, -132.5, -136.3, -138.7, -130.6, -133.4, -136], [-371, -133.6, -137.4, -139.8, -128.7, -131.7, -134.9], [-352, -135.2, -139.1, -141.4, -128.7, -131.7, -136.5], [-340, -135.5, -139.4, -141.7, -128.6, -131.9, -137],
    [-300, -134.8, -138.7, -141, -129.6, -132.7, -137.9], [-237, -133.7, -137.6, -139.9, -130.9, -133.9, -139.1], [-200, -133.25, -137.1, -139.6, -131.1, -134.3, -139.7], [-160, -133.3, -137.2, -139.5, -131.2, -134.7, -140.2], [-110, -133.3, -137.1, -139.4, -131.4, -134.9, -140.6], [-95, -133.5, -137.3, -139.6, -133.5, -137.3, -139.6]] },
  // The market street of the sixth microdistrict is narrower. Its last two numbers: how wide the pavement before the stalls is, and how far behind the north kerb people walk, where hedges and stands leave them room
  { band: [-1178, -1143], south: 13, north: 9, at: [
    [0, -1152.5, -1156.9, -1161.4, -1152.5, -1156.9, -1161.4, 3.5, 1.5], [14, -1152.6, -1157.1, -1161.6, -1152.4, -1156.8, -1161.3, 3.5, 1.5], [50, -1153.1, -1157.6, -1162.1, -1152.4, -1156.75, -1161.1, 3.5, 1.5], [57, -1153.2, -1157.7, -1162.2, -1152.4, -1156.75, -1161.1, 0.6, 1.5], [78, -1153.5, -1158, -1162.5, -1152.4, -1156.75, -1161.1, 0.6, 1.5], [86, -1153.6, -1158.1, -1162.6, -1152.4, -1156.75, -1161.1, 0.6, 4.6], [105, -1153.9, -1158.4, -1162.9, -1152.4, -1156.75, -1161.1, 0.6, 4.6], [111, -1154, -1158.5, -1163, -1152.4, -1156.75, -1161.1, 0.6, 2.4],
    [128, -1154.1, -1158.6, -1163.2, -1152.4, -1156.75, -1161.1, 0.6, 2.4], [133, -1154.2, -1158.7, -1163.2, -1152.4, -1156.75, -1161.1, 0.6, 4.8], [143, -1154.3, -1158.8, -1163.4, -1152.4, -1156.75, -1161.1, 0.6, 4.8], [150, -1154.4, -1158.9, -1163.5, -1152.5, -1156.8, -1161.1, 0.6, 1.5], [169, -1154.7, -1159.1, -1163.7, -1153, -1157.2, -1161.4, 0.6, 1.5], [177, -1154.8, -1159.2, -1163.8, -1153.4, -1157.7, -1162, 3.5, 1.5], [200, -1155.2, -1159.7, -1164.1, -1155.2, -1159.7, -1164.1, 3.5, 1.5]] },
];
/** Pavement beside the kerbs */
const PAVE = 3.5, NORTH = 3.6, WALK = 1.5;
/** Ways on foot that meet a flight of stairs on Vekua street a little beside the place where it stands (src/banks/place.js): [x0, y0, x1, y1, how far along the street] */
const AIM = [[300, 669, 325, 672.3, 1], [300, 696.2, 324.5, 699, 1.25], [300, 743.4, 313.3, 744.8, 5]];
/** Khizanishvili street beside the wall of blocks (src/rows/bend.js): west kerb, and how far the way on foot, which the map has behind that wall, moves on to the pavement: [x, y of the kerb, metres] */
const KERB = [[-74, -130.5, 5.2], [-72.6, -127.8, 5.6], [-40, -65.6, 11.4], [-26.3, -39.4, 12.6], [-16, -19, 13.4], [-5, 2.8, 13], [12, 36.3, 0]], OFF = [8.2, 21];
export const wide = (x, y) => {
  if (x > KERB[0][0] && x < KERB.at(-1)[0] && y > -125 && y < 58) { const i = KERB.findIndex((r) => r[0] > x), a = KERB[i - 1], b = KERB[i], f = (x - a[0]) / (b[0] - a[0]), d = y - a[1] - (b[1] - a[1]) * f; if (d > OFF[0] && d < OFF[1]) return y - a[2] - (b[2] - a[2]) * f; }
  if (x > 299 && x < 326) for (const [x0, y0, x1, y1, by] of AIM) if (x > x0 && x < x1 && y > y0 && y < y1) return y + by;
  const st = STREETS.find((o) => x > o.at[0][0] && x < o.at.at(-1)[0] && y >= o.band[0] && y <= o.band[1]); if (!st) return y; const AT = st.at, i = AT.findIndex((r) => r[0] > x), a = AT[i - 1], b = AT[i], f = (x - a[0]) / (b[0] - a[0]), [, n, c, s, N, C, S, p = PAVE, q] = a.map((v, k) => v + (b[k] - v) * f);
  const far = n + (st.north ?? NORTH), path = q === undefined ? [] : [n + WALK], from = [s - st.south, s - PAVE, s, c, n, ...path, far], to = [s - st.south, S - p, S, C, N, ...path.map(() => N + q), far]; if (y <= from[0] || y >= far) return y; const k = from.findIndex((v) => v > y); return to[k - 1] + ((y - from[k - 1]) * (to[k] - to[k - 1])) / (from[k] - from[k - 1]);
};
/** The same for a list whose places begin at its k-th entry */
export const shift = (list, k = 0) => { for (const p of list || []) p[k + 1] = +wide(p[k], p[k + 1]).toFixed(1); };
/** The broken line between the driving lane and the parked cars */
export const PARKING = [[[478, 1076.3], [518, 1076.3]], [[537, 1076.3], [574, 1076.3]], [[606, 1076.1], [614, 1076.1], [719, 1075.6]], [[352, 395.7], [436, 395.6]], [[482, 395.6], [587, 395.6]], [[601, 395.6], [638, 395.6]], [[655, 395.6], [739, 395.6]],
  [[-334, -134.9], [-300, -135.8], [-247, -136.9]], [[-239, -137], [-200, -137.6], [-160, -138.1], [-128, -138.4]]];
/** White paint on the way before the police building (src/rows/police.js), as polygons: the edge of the parked cars in short dashes, close to each other, and the arrow that sends drivers to the left */
const EDGE = [[14, -32], [21.8, -31.2], [30.3, -30.25], [48.9, -28.2], [57, -27.1], [77, -25], [92, -23.7]], TURN = [[-4.6, 0], [0, 0], [0, 0.68], [0.5, 0.66], [-0.45, 1.08], [-1.5, 0.72], [-0.85, 0.72], [-0.85, 0.2], [-4.6, 0.2]];
export const WHITE = [TURN.map(([u, v]) => { const c = Math.cos(3.229), s = Math.sin(3.229); return [27.5 + c * u - s * v, -31.95 + s * u + c * v]; }), ...EDGE.slice(1).flatMap(([x1, y1], i) => { const [x0, y0] = EDGE[i], l = Math.hypot(x1 - x0, y1 - y0), n = Math.round(l / 0.8), c = (x1 - x0) / l, s = (y1 - y0) / l; return Array.from({ length: n }, (_, k) => [[0, -0.06], [0.5, -0.06], [0.5, 0.06], [0, 0.06]].map(([u, v]) => [x0 + c * ((l * k) / n + u) - s * v, y0 + s * ((l * k) / n + u) + c * v])); })];
/** The middle line of these streets and of Ketskhoveli street is broken too, not drawn through as the rule has it for streets with two lanes */
const BROKEN = [[455, 1074, 770, 1084], [308, 397.5, 755, 402], [64, -141, 760, -133], [-388, -140, -95, -128]];
export function broken(xy, n, kind, [solid, dash]) { for (let i = 0, v = 0; i < n.length; v += n[i++]) { let on = kind[i] === solid; for (let k = v; k < v + n[i]; k++) on &&= BROKEN.some(([x0, y0, x1, y1]) => xy[k * 2] > x0 && xy[k * 2] < x1 && xy[k * 2 + 1] > y0 && xy[k * 2 + 1] < y1); if (on) kind[i] = dash; } }
/** Cars parked by rule where there is no room: one in the narrow drive beside the red house, those on the north kerb of Kurdadze street, where people park on the pavement instead, and those on the north kerb before the police building, where they stand along the island */
export const tight = (x, y) => Math.hypot(x - 573.4, y - 1135.2) < 1 || (x > -392 && x < -95 && y > -137.5 && y < -128 && wide(x, y) > -132.6) || (x > 5 && x < 100 && y > -21.5 && y < -11.8);
/** On which side of a street cars are parked, where it is not the one that the rule for the parked cars has found: [a point of its line, 32 for the left of the way that cars drive, 64 for the right].
 *  Before the police building (src/rows/police.js) they stand along the island in the middle, not on the north kerb */
const SIDES = [[57.1, -18.3, 64]];
export const beside = (P, f) => { const s = SIDES.find(([x, y]) => P.some((p) => Math.hypot(p[0] - x, p[1] - y) < 0.3)); return s ? (f & ~96) | s[2] : f; };
