// What the plants do on a day of the year in Tbilisi. The dates are typical ones, not a forecast: plum, almond and peach
// flower in the second half of March, cherry and apple into April; the leaves come out through April; they turn from October and are down by early December.
import { smooth, clamp } from '../util.js';

/** The day each season is shown on when it is picked: the middle of the blossom, high summer, the height of the colours, bare January */
export const DAYS = { spring: [3, 3], summer: [6, 5], autumn: [10, 5], winter: [0, 20] };
export const NAMES = Object.keys(DAYS);
const month = (d) => d.getUTCMonth() + (d.getUTCDate() - 1) / 30.5;

/** leaf: share of the leaves (0-1), young: how light and fresh they are, bloom: share of the blossom, turn: autumn colour, down: leaves or petals on the ground, fall: how many leaves are coming down */
export function season(date) {
  const m = month(date), leaf = m < 6 ? smooth(2.5, 4, m) : 1 - smooth(9.4, 11.1, m), bloom = smooth(2.25, 2.65, m) * (1 - smooth(3.15, 3.65, m)), young = smooth(2.5, 3, m) * (1 - smooth(4, 5.3, m)), turn = m > 7 ? smooth(9, 10.25, m) * (1 - smooth(10.9, 11.6, m)) : 0, down = m > 7 ? smooth(9.5, 10.4, m) * (1 - 0.55 * smooth(11, 11.9, m)) : 0.45 * (1 - smooth(0.5, 2.6, m));
  return { leaf, young, bloom, turn, down, fall: m > 7 ? smooth(9, 9.9, m) * (1 - smooth(10.85, 11.5, m)) : 0, petals: clamp(smooth(2.6, 3.1, m) * (1 - smooth(3.6, 4, m))) };
}
/** Which of the four a day belongs to */
export const nameOf = (date) => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][date.getUTCMonth()];
/** The nearest day of a season to a moment, at the same hour */
export function dayIn(name, ms) { const H = 4 * 36e5, d = new Date(ms + H), [m, q] = DAYS[name], at = (y) => Date.UTC(y, m, q, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()) - H, y = d.getUTCFullYear(); return [y - 1, y, y + 1].map(at).sort((a, b) => Math.abs(a - ms) - Math.abs(b - ms))[0]; }
