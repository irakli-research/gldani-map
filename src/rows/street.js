// Two streets are wider than the lines of the map say, and lie nearer to the blocks: the upper street of the 7th microdistrict, with a lane for parked cars on its
// south side and a broad shoulder before the houses on its north side, and Jabidze street, with such a lane too. Their cross-sections were read off photographs of June 2024 (Mapillary, "mapilarria", CC BY-SA 4.0)
// laid flat on the road. Everything that belongs to a street moves with it: kerbs, paint, pavements, driving lanes, ways on foot, stops.

/** Along each street, x: north kerb, middle line and south kerb as mapped, then as they are; band: between which y it holds; south: how far off the south kerb nothing moves any more */
const STREETS = [
  { band: [1055, 1100], south: 13, at: [
    [430, 1085.2, 1081.3, 1077.9, 1085.2, 1081.3, 1077.9], [480, 1085.2, 1081.6, 1077.9, 1083.4, 1079.5, 1073.4], [556, 1085.8, 1082.1, 1078.4, 1083.4, 1079.5, 1073.4], [614, 1085.9, 1082.3, 1078.8, 1083.4, 1079.4, 1073.2],
    [727, 1083.4, 1079.8, 1076.2, 1083, 1079.2, 1072.6], [740, 1084.2, 1080.6, 1076.9, 1084.2, 1080, 1072.4], [765, 1086.7, 1083.2, 1079.4, 1086.7, 1082.8, 1076.6], [782, 1094, 1090, 1086, 1094, 1090, 1086]] },
  // Jabidze street between Vekua street and the baths: the south kerb lies almost 3 m further out, a row of parked cars stands along it
  { band: [381, 409], south: 12, at: [
    [322, 404.2, 400.8, 397.2, 404.2, 400.8, 397.2], [347, 403.8, 400.3, 396.7, 403.5, 399.1, 393.7], [415, 403.4, 400, 396.1, 403.3, 398.9, 393.3], [636, 403.5, 400, 396.2, 403.3, 398.9, 393.3], [736, 403.3, 399.9, 396.1, 403.3, 398.9, 393.3], [752, 403.3, 399.9, 396.2, 403.3, 399.9, 396.2]] },
];
/** Pavement beside the kerbs */
const PAVE = 3.5, NORTH = 3.6;
export const wide = (x, y) => {
  const st = STREETS.find((o) => x > o.at[0][0] && x < o.at.at(-1)[0] && y >= o.band[0] && y <= o.band[1]); if (!st) return y; const AT = st.at, i = AT.findIndex((r) => r[0] > x), a = AT[i - 1], b = AT[i], f = (x - a[0]) / (b[0] - a[0]), [, n, c, s, N, C, S] = a.map((v, k) => v + (b[k] - v) * f);
  const from = [s - st.south, s - PAVE, s, c, n, n + NORTH], to = [s - st.south, S - PAVE, S, C, N, n + NORTH]; if (y <= from[0] || y >= from[5]) return y; const k = from.findIndex((v) => v > y); return to[k - 1] + ((y - from[k - 1]) * (to[k] - to[k - 1])) / (from[k] - from[k - 1]);
};
/** The same for a list whose places begin at its k-th entry */
export const shift = (list, k = 0) => { for (const p of list || []) p[k + 1] = +wide(p[k], p[k + 1]).toFixed(1); };
/** The broken line between the driving lane and the parked cars */
export const PARKING = [[[478, 1076.3], [518, 1076.3]], [[537, 1076.3], [574, 1076.3]], [[606, 1076.1], [614, 1076.1], [719, 1075.6]], [[352, 395.7], [436, 395.6]], [[482, 395.6], [587, 395.6]], [[601, 395.6], [638, 395.6]], [[655, 395.6], [739, 395.6]]];
/** The middle line of these streets and of Ketskhoveli street is broken too, not drawn through as the rule has it for streets with two lanes */
const BROKEN = [[455, 1074, 770, 1084], [308, 397.5, 755, 402], [64, -141, 760, -133]];
export function broken(xy, n, kind, [solid, dash]) { for (let i = 0, v = 0; i < n.length; v += n[i++]) { let on = kind[i] === solid; for (let k = v; k < v + n[i]; k++) on &&= BROKEN.some(([x0, y0, x1, y1]) => xy[k * 2] > x0 && xy[k * 2] < x1 && xy[k * 2 + 1] > y0 && xy[k * 2 + 1] < y1); if (on) kind[i] = dash; } }
/** A car parked by rule in the lane beside the red house, for which the narrow drive has no room */
export const tight = (x, y) => Math.hypot(x - 573.4, y - 1135.2) < 1;
