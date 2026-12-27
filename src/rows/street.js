// The upper street of the 7th microdistrict is wider than the lines of the map say, and lies nearer to the blocks: a lane for parked cars on its south side,
// a broad shoulder before the houses on its north side. Its cross-section was read off photographs of June 2024 (Mapillary, "mapilarria", CC BY-SA 4.0)
// laid flat on the road. Everything that belongs to the street moves with it: kerbs, paint, pavements, driving lanes, ways on foot, stops.

/** Along the street, x: north kerb, middle line and south kerb as mapped, then as they are */
const AT = [
  [430, 1085.2, 1081.3, 1077.9, 1085.2, 1081.3, 1077.9], [480, 1085.2, 1081.6, 1077.9, 1083.4, 1079.5, 1073.4], [556, 1085.8, 1082.1, 1078.4, 1083.4, 1079.5, 1073.4], [614, 1085.9, 1082.3, 1078.8, 1083.4, 1079.4, 1073.2],
  [727, 1083.4, 1079.8, 1076.2, 1083, 1079.2, 1072.6], [740, 1084.2, 1080.6, 1076.9, 1084.2, 1080, 1072.4], [765, 1086.7, 1083.2, 1079.4, 1086.7, 1082.8, 1076.6], [782, 1094, 1090, 1086, 1094, 1090, 1086],
];
/** Pavement beside the kerbs, and how far off nothing moves any more */
const PAVE = 3.5, NORTH = 3.6, SOUTH = 13;
export const wide = (x, y) => {
  if (x <= AT[0][0] || x >= AT.at(-1)[0] || y < 1055 || y > 1100) return y; const i = AT.findIndex((r) => r[0] > x), a = AT[i - 1], b = AT[i], f = (x - a[0]) / (b[0] - a[0]), [, n, c, s, N, C, S] = a.map((v, k) => v + (b[k] - v) * f);
  const from = [s - SOUTH, s - PAVE, s, c, n, n + NORTH], to = [s - SOUTH, S - PAVE, S, C, N, n + NORTH]; if (y <= from[0] || y >= from[5]) return y; const k = from.findIndex((v) => v > y); return to[k - 1] + ((y - from[k - 1]) * (to[k] - to[k - 1])) / (from[k] - from[k - 1]);
};
/** The same for a list whose places begin at its k-th entry */
export const shift = (list, k = 0) => { for (const p of list || []) p[k + 1] = +wide(p[k], p[k + 1]).toFixed(1); };
/** The broken line between the driving lane and the parked cars */
export const PARKING = [[[478, 1076.3], [518, 1076.3]], [[537, 1076.3], [574, 1076.3]], [[606, 1076.1], [614, 1076.1], [719, 1075.6]]];
/** The middle line of that street is broken too, not drawn through as the rule has it for streets with two lanes */
export function broken(xy, n, kind, [solid, dash]) { for (let i = 0, v = 0; i < n.length; v += n[i++]) { let on = kind[i] === solid; for (let k = v; k < v + n[i]; k++) on &&= xy[k * 2] > 455 && xy[k * 2] < 770 && xy[k * 2 + 1] > 1074 && xy[k * 2 + 1] < 1084; if (on) kind[i] = dash; } }
/** A car parked by rule in the lane beside the red house, for which the narrow drive has no room */
export const tight = (x, y) => Math.hypot(x - 573.4, y - 1135.2) < 1;
