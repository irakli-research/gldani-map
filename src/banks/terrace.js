// The mouth of Kontradmiral Javakhishvili street on Vekua street. The heights from satellites spread its climb over a hundred metres; on street photographs of
// June 2024 (KartaView) the street rises by more than three metres within some fourteen, from the zebra to a level place with shops, and cars stand on it at a
// steep slant. Beside it a flight of stairs climbs along the end of the row, a wall holds the earth under the ramp of the footbridge, and a lower wall with
// painted animals and a balustrade the yard of the clinic to the north; two flights of steps lead up to that yard, one at each end of the wall. How the ground lies behind the row, one storey above the pavement, no photograph shows: it follows the floors of its upper storey.
import { clamp, smooth } from '../util.js';

/** Height of a table [place, value] at v, in straight lines */
export const line = (T, v) => { let i = 1; while (i < T.length - 1 && v > T[i][0]) i++; const [a, b] = [T[i - 1], T[i]]; return a[1] + (b[1] - a[1]) * clamp((v - a[0]) / (b[0] - a[0])); };
/** Metres between the points that the ground is made of here */
const STEP = 2.5;
/** Level of the upper ground along the street, [y, height] */
const LEVEL = [[-1060, 35], [-1046, 38], [-1022.5, 42], [-1017.5, 42.2], [-997.5, 43.5], [-975, 43.9], [-962.5, 44.2], [-940, 44.7], [-925, 45.2], [-915, 45.8], [-910, 46.3], [-905, 46.45], [-897.5, 46.45], [-885, 46.3], [-850, 46.3], [-830, 45], [-800, 38]];
/** How much of the climb is done at x: on the street, on the earth under the flight of stairs, through the gap between two houses, inside the houses, whose fronts stand low and whose backs stand high */
const ROAD = [[-5, 0], [-2.5, 0.09], [0, 0.26], [2.5, 0.47], [5, 0.68], [7.5, 0.87], [10, 1]], STAIR = [[-2.5, 0], [0, 0.18], [2.5, 0.58], [5, 1]], GAP = [[-2.5, 0], [5, 1]], HOUSE = [[0, 0], [2.5, 0.45], [5, 1]];
/** Which of them holds at y, [y, which]; in between it goes over evenly from the one to the next */
const KIND = [[-1025, HOUSE], [-1022.5, GAP], [-1020, GAP], [-1017.5, HOUSE], [-915, HOUSE], [-912.5, STAIR], [-910, STAIR], [-907.5, ROAD]];

/** The upper ground: level near the row and the street, a little higher towards the towers, until the map's own hill is higher. n: the map's own height */
function upper(x, y, n) { const a = line(LEVEL, y) + smooth(10, 26, x) * (1 - smooth(-925, -912, y)) + 0.012 * clamp(x - 10, 0, 100) * smooth(-925, -912, y), d = clamp((a - n + 0.7) / 1.4), k = a - n; return k > 0.7 ? a : k < -0.7 ? n : n + 1.4 * d * d * 0.5; }
/** The part of the terrain that is raised as a whole, before the banks are laid out: metres to add at a point of its grid */
const raised = (x, y, n) => (x < 9.9 || x > 160 || y < -1050 || y > -800 ? 0 : Math.max(upper(x, y, n) - n, 0));

/** Close to the street the ground is laid out cell by cell, as on the banks. at, line, s: the foot of the wall under the footbridge and round the yard, as in FOOT */
export const TERRACE = { at: 'terrace', s: 1, x: [-10, 10], y: [-1050, -850], around: [-20, 180, -1080, -780], run: 6, stairs: [], cut: [[-892.5, -890, 2.8], [-882.5, -880, 2.8]], line: [[-1050, 10], [-902.5, 10], [-900, 3.55], [-880.2, 3.5], [-879.2, 3.8], [-866.6, 3.8], [-865.6, 3.5], [-850, 3.5]] }; // behind the front of the red house, whose wall stands 10 cm further back
/** Height of the ground at a point of the fine grid. nat: the map's own height; low: in front of the wall */
function point(nat, x, y, low) {
  const n = nat(x, y), s = nat(-5.5, y), A = upper(Math.max(x, 10), y, nat(Math.max(x, 10), y)); if (x < -5) return n;
  if (y <= -900) { let i = 1; while (i < KIND.length - 1 && y > KIND[i][0]) i++; const [p, q] = [KIND[i - 1], KIND[i]], u = clamp((y - p[0]) / (q[0] - p[0])), t = line(p[1], x) * (1 - u) + line(q[1], x) * u; return n + (A - nat(Math.min(x, 0), y)) * t - (n - nat(Math.min(x, 0), y)) * t; }
  const yard = n + smooth(-3, 3.5, x) * (0.33 + 0.2 * smooth(-890, -882.5, y) * (1 - smooth(-880, -870, y))), way = s + (A - s) * line(ROAD, x), w = 1 - smooth(-901, -893.4, y); if (low) return yard + (way - yard) * w;
  // behind the wall: bare earth under the ramp, the level yard before the clinic, and the red house
  const f = line(TERRACE.line, y), top = line([[-900, 46.2], [-897.5, 46.0], [-895, 45.95], [-892.5, 45.3], [-850, 45.3]], y), t = clamp((x - f) / 6), flat = y > -893 && y < -878; return top + (A - top) * (flat ? smooth(7.4, 10, x) : 1 - (1 - t) ** 2);
}
/** A ground given point by point, laid out straight between the points of its grid */
export const woven = (point) => (nat) => { const M = new Map(), at = (i, j, low) => { const k = `${i},${j},${low ? 1 : 0}`; let v = M.get(k); if (v == null) M.set(k, (v = point(nat, i * STEP, j * STEP, low))); return v; }; return (x, y, low) => { const u = x / STEP, v = y / STEP, i = Math.floor(u + 1e-6), j = Math.floor(v + 1e-6), a = clamp(u - i), b = clamp(v - j), q = (e, f) => (e && !a) || (f && !b) ? 0 : at(i + e, j + f, low); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; }; };
Object.assign(TERRACE, { laid: woven(point), raised });
