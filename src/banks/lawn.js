// The lawn before the police building. The satellites' heights let the ground rise evenly here; on street photographs of June 2024 (KartaView) the building stands on a
// level place some three metres above the pavement, and grass falls from it to the street within about twelve metres. How the ground lies behind it, no photograph shows.
import { clamp, smooth } from '../util.js';
import { line, woven } from './terrace.js';

/** Level of the ground at the foot of the building, [x, height]: it sinks towards the drive in the east */
const LEVEL = [[24, 75.6], [31, 75.45], [36, 75.1], [46, 74.9], [52, 74.35], [60, 73.6]];
/** Metres over which it rises from the street, [x, metres]: steep before the eastern wing, gentle west of the stairs */
const RISE = [[20, 24], [27, 22], [33, 11.2], [43.5, 9.1], [48.8, 7.6], [56, 7]];
/** How far a point lies within the back of the pavement, the pavement of Khizanishvili street, the car park, the drive and the finer ground by the shopping centre (src/vekua/ground.js), and over how many metres the ground rises from each */
const EDGES = [[(x, y) => y + 13 - 0.08 * (x - 55), (x) => line(RISE, x)], [(x, y) => (x - 9.4 - 0.507 * y) * 0.89, () => 8], [(x, y) => (49.6 - 0.456 * x - y) * 0.91, () => 6.5], [(x, y) => (59.4 + 0.28 * y - x) * 0.963, () => 8],
  [(x, y) => Math.hypot(Math.max(30 - x, 0), Math.max(30 - y, 0)), () => 4]];
/** How much of the way up it is at a point, from 0 to 1 */
const up = (x, y) => EDGES.reduce((a, [f, w]) => a * smooth(0, w(x), f(x, y)), 1);

const point = (nat, x, y) => { const n = nat(x, y); return n + Math.max(line(LEVEL, x) - n, 0) * up(x, y); };
/** Laid out cell by cell; it has no wall, so the line of its foot lies far away */
export const LAWN = { at: 'lawn', s: 1, x: [10, 70], y: [-20, 40], around: [10, 70, -20, 45], run: 6, stairs: [], cut: [], line: [[-20, -1e4], [40, -1e4]], laid: woven(point), raised: (x, y, n) => (x < 0 || x > 70 || y < -20 || y > 40 ? 0 : point(() => n, x, y) - n) };
