// Akhmeteli street between Khizanishvili street and the bend by the library, x -650 to -165: the strip of earth with plane trees and lamps that parts its two roadways. Read by eye off panoramas taken from a car on
// 29 August 2023 (Mapillary, by akalongman, CC BY-SA 4.0); the red bark, the round shrubs and the dark lamps off a news photograph of September 2025, after the street was rebuilt (looked at only). That the strip runs along the whole street, its high kerb, the planes of uneven size and the thin lamps with two arms were seen there; where it is broken
// follows the gaps in the painted lines of the map and the crossings, where each tree and lamp stands is assumed.
/** Middle of the strip: halfway between the inner lanes of the two roadways */
const MID = [[-650, -1391.4], [-617, -1392.8], [-562.5, -1393.75], [-486, -1394.65], [-414, -1395.9], [-382, -1396.5], [-291, -1397.7], [-259, -1398.2], [-183, -1398.8], [-151, -1399]];
/** From where to where a piece of it reaches */
export const PIECES = [[-645, -587], [-570, -497], [-478, -411], [-385, -288], [-262, -168]];
/** Half of its width and how high its top lies above the road */
export const HALF = 1.35, RISE = 0.17;
export const middle = (x) => { let i = 0; while (i < MID.length - 2 && x > MID[i + 1][0]) i++; const [a, b] = [MID[i], MID[i + 1]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
/** Half the width at x in the piece from a to b: round ends */
export const wide = (x, a, b) => { const d = Math.min(x - a, b - x); return d <= 0 ? 0 : d >= HALF ? HALF : Math.sqrt(HALF * HALF - (HALF - d) ** 2); };
/** Height of the strip above the road where somebody stands on it, null elsewhere */
export const planted = (x, y) => { if (y > -1389 || y < -1401 || x < -645 || x > -168) return null; for (const [a, b] of PIECES) if (x > a && x < b) return Math.abs(y - middle(x)) < wide(x, a, b) ? RISE : null; return null; };
const n = (i, k = 1) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
/** Planes every 7 to 11 m, here and there a gap or a young one */
export const TREES = PIECES.flatMap(([a, b], p) => { const o = []; for (let x = a + 5 + 2 * n(p), i = 0; x < b - 3; x += 7.2 + 4 * n(i + p * 20, 2), i++) { const m = p * 20 + i; if (n(m, 3) < 0.1) continue; const h = n(m, 4) < 0.16 ? 5.5 + 2 * n(m, 5) : 11.5 + 5.5 * n(m, 5); o.push([+x.toFixed(1), +(middle(x) + 0.5 * (n(m, 6) - 0.5)).toFixed(1), 'B', +h.toFixed(1), 0.42]); } return o; });
/** Round shrubs in a loose row between the planes, planted in 2025; none within a metre and a half of a trunk */
const SHRUBS = PIECES.flatMap(([a, b], p) => { const o = []; for (let x = a + 2.4, i = 0; x < b - 2; x += 1.7 + 1.5 * n(i + p * 90, 7), i++) { const m = p * 90 + i; if (TREES.some((t) => Math.abs(t[0] - x) < 1.5) || n(m, 8) < 0.12) continue; o.push([+x.toFixed(1), +(middle(x) + 0.7 * (n(m, 9) - 0.5)).toFixed(1), 'E', +(0.65 + 0.4 * n(m, 10)).toFixed(2)]); } return o; });
TREES.push(...SHRUBS);
/** Lamps with two arms: two of the map's lamps back to back */
export const LAMPS = PIECES.flatMap(([a, b]) => { const c = Math.max(1, Math.round((b - a) / 30)); return Array.from({ length: c }, (_, i) => a + 2.2 + ((b - a - 4.4) * (i + 0.5)) / c).flatMap((x) => [[+x.toFixed(1), +middle(x).toFixed(1), Math.PI / 2], [+x.toFixed(1), +middle(x).toFixed(1), -Math.PI / 2]]); });
export const LAMPED = [[-652, -1410, -165, -1383]];
/** No line is painted on either roadway */
export const UNLINED = [[-700, -1409, -160, -1383]];
/** No tree of the map before the pub, in its garden, where the red shack stands, along the steps of block 7 */
export const BARE = [[-419, -1390, -396.5, -1376], [-396.5, -1380.5, -383, -1370], [-381, -1384, -369, -1373], [-317, -1384.5, -289, -1378], [-361.5, -1377.5, -340.5, -1371.5]];
