// The park of microdistrict III with the yellow walking track: plan after satellite pictures of 2024 and 2025, things in it after a photograph of autumn 2025 from a tower roof (all looked at only).
// The long arbour over the middle way shows its beams in February and is covered with vines in October. Which bench stands where, the inner rows of trees and the furniture under the arbour are assumed.
import { curve, lane } from './gparkplace.js';
const YELLOW = '#a28239', PAVED = '#6f6b66';
/** The middle of the yellow track, once round */
export const OVAL = curve([[128.4, -370.8], [124.4, -371.9], [120.4, -375.4], [117, -381.1], [115.6, -387.1], [116.4, -393.1], [120, -398.3], [124.9, -401.3], [130.4, -402.3], [150, -402.3], [170, -402.4], [190, -402.4], [208.4, -402.4], [214.9, -401.1], [219.7, -397.1], [221.6, -391.6], [221.4, -384.1], [218.9, -377.6], [214.4, -373.4], [208.4, -371.7], [190, -371.4], [170, -371.3], [150, -371.1], [128.4, -370.8]], 4);
const MID = -388.3, box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], way = (P, w = 2, col = 'slabs') => [col, lane(P, -w / 2, w / 2)];
/** Where the arbour stands: from x to x */
export const ARBOUR = [[127.4, 158.4], [162.2, 187.4], [192.4, 216]];
export const SURFACES = [
  ['lawn', [[112.6, -380], [116, -372], [124, -368.4], [214, -368.8], [222, -374], [225.4, -384], [225.4, -394], [221, -402], [214, -405], [175.6, -405], [136, -403], [126, -404], [117.6, -402], [112.6, -395]]],
  way([[103, -391.4], [110, -389.6], [117, MID], [168, MID], [217, MID], [226, -389.6]], 3.7), way([[160.2, -371.6], [160.2, -402.2]], 1.8), way([[190, -371.6], [190, -407.6]], 1.4), way([[127.4, -388], [127.4, -383]], 1.6),
  ...[174.3, 181.4, 208].map((x) => ['slabs', box(x - 0.6, -371, x + 0.6, -367.6)]), [PAVED, box(135.6, -407, 176, -403)], [PAVED, lane(curve([[137, -404.6], [130.4, -405], [124, -403.8], [118.4, -400.4], [113.9, -394.4]], 4), -0.8, 0.8)], [PAVED, [[133.4, -431], [137.3, -431], [137.3, -404], [132.6, -404.4]]],
  way(OVAL, 2.7, YELLOW)];
const run = (x0, x1, step, y, ...t) => { const o = []; for (let x = x0, i = 0; x <= x1; x += step, i++) if (Math.abs(x - 160.2) > 1.8 && Math.abs(x - 190) > 1.8) o.push([x, y + 0.5 * Math.sin(i * 2.3), ...t]); return o; };
/** Along the track, d metres to its right hand (outside) or left (inside) */
const beside = (d, from, to, step, ...t) => { const o = []; let s = 0, next = from; OVAL.slice(1).forEach((b, i) => { const a = OVAL[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (; next <= Math.min(s + l, to); next += step) { const f = (next - s) / l; o.push([a[0] + (b[0] - a[0]) * f - ((b[1] - a[1]) / l) * d, a[1] + (b[1] - a[1]) * f + ((b[0] - a[0]) / l) * d, ...t]); } s += l; }); return o; };
const LEN = OVAL.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - OVAL[i][0], b[1] - OVAL[i][1]), 0);
export const BARE = [[112, -404.6, 226, -369], [120, -408, 214, -404], [131, -431, 137.3, -404], [124.8, -416, 137.4, -405]];
export const CLEAR = [[110, -408, 226, -369], [131, -431, 137.3, -404]];
export const TREES = [
  ...run(126, 214, 4.7, -399.2, 'F', 4.7, 0.36), ...run(123, 214, 5.6, -394.4, 'F', 4.2, 0.34), ...run(128, 212, 5, -374.8, 'F', 4.4, 0.34), ...run(133, 210, 6.4, -380, 'F', 4, 0.34), [119.6, -393.6, 'F', 4.4, 0.34], [122.6, -396.6, 'F', 4.6, 0.34], [118.8, -383.4, 'F', 4.2, 0.34], [121.4, -378.4, 'F', 4.2, 0.34],
  // round bushes on both edges of the track
  ...beside(2, 0, LEN, 3.1, 'S', 0.85, 0.62), ...beside(-2, 12, 42, 3.4, 'S', 0.8, 0.62), ...beside(-2.1, 96, 128, 3.6, 'S', 0.9, 0.62), [136.2, -409.6, 'S', 0.9, 0.6], [136.2, -414, 'S', 0.9, 0.6],
  // what stood there before: pines, the cedar before the shop windows, the great crown and the bare tree at its west wall
  [131.6, -374.6, 'N', 10, 0.32], [135.6, -373.8, 'N', 11, 0.32], [146.4, -373.6, 'N', 9, 0.32], [187, -378, 'N', 9, 0.3], [199.6, -379.4, 'N', 8, 0.32], [204.6, -394.6, 'N', 12, 0.34], [209.4, -396.4, 'N', 11, 0.32], [170.6, -398.4, 'C', 6.5, 0.24], [149.8, -404.7, 'D', 6, 0.24], [128.4, -419, 'B', 13, 0.4], [134.4, -415.6, 'B', 7, 0.3], [124.6, -397.8, 'C', 3.2, 0.24], [122, -391.6, 'C', 2.6, 0.24]];
/** Every lamp leans over the track */
const lamps = (d, from, to, step) => beside(d, from, to, step).map(([x, y]) => { let m = [1e9]; for (const [u, v] of OVAL) { const l = Math.hypot(u - x, v - y); if (l < m[0]) m = [l, Math.atan2(v - y, u - x)]; } return [x, y, m[1], 42]; });
export const LAMPS = [...lamps(-1.9, 6, 44, 12), ...lamps(1.9, 48, 138, 9.4), ...lamps(-1.9, 144, LEN - 8, 13)];
const Q = Math.PI / 2, COLOURS = { col: '#a5532f' };
export const SQUARE = ['iii-oval', 168, -388, 66, [
  ...ARBOUR.map(([a, b]) => ['arbour', (a + b) / 2, MID, 0, { l: b - a, d: 4, h: 2.75 }]), ...[131, 141, 151, 167, 177, 197, 207].flatMap((x, i) => [['bench', x, MID + 1.55, 0], ['bench', x + 4.2, MID - 1.55, Math.PI], ...(i % 2 ? [['bin', x + 2, MID + 1.6]] : [])]),
  ['hang', 178.4, -397.6, 0], ['hang', 143.6, -397.4, 0], ['hang', 205.6, -376.2, Math.PI], ['hang', 151.6, -376, Math.PI], ['hang', 120.8, -383.4, Q], ['bench', 200.6, -405.2, Math.PI], ['bench', 186, -405.2, Math.PI], ['bench', 165.6, -374, 0], ['bin', 188, -405], ['bin', 153.8, -399.8], ['rider', 127, -407.8, 0.8, COLOURS]]];
