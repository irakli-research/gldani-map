// The yard between the avenues, south of the painted building over them. The heights from satellites let it lie as low as the streets on both sides; on an aerial photograph of 1987
// it is a level place from which grass falls to both of them, and a photograph of 2018 shows the front of the building from it, one flight of steps higher. Its height was worked out
// from the photograph of 1987. How it sinks towards the long hall in the south is assumed.
import { smooth } from '../util.js';
import { line, woven } from './terrace.js';

/** Level of the yard from south to north; the lot of the car wash in its south-west corner lies lower, as high as Khizanishvili street, and a strip of grass falls to it */
const LEVEL = [[-510, 56.5], [-500, 57.6], [-484, 60.2], [-460, 61.4], [-445, 62.7], [-430, 64.8], [-417, 66.1], [-400, 66.5], [-380, 66.8]], LOW = [-441, -431], STRIP = [-70, -65];
const X = [-100, -30], Y = [-510, -380];
const point = (hill) => (x, y) => { const h = hill(x, y), wash = (1 - smooth(...STRIP, x)) * (1 - smooth(...LOW, y)); return h + (line(LEVEL, y) - h) * (1 - wash) * smooth(X[0], X[0] + 5, x) * (1 - smooth(X[1] - 7.5, X[1], x)) * smooth(Y[0], Y[0] + 7.5, y); };
/** Laid out cell by cell, after the banks along both avenues; it has no wall, so the line of its foot lies far away */
export const YARD = { at: 'yard', s: 1, x: X, y: Y, around: [0, 0, 0, 0], run: 6, stairs: [], cut: [], line: [[Y[0], -1e4], [Y[1], -1e4]], after: true, laid: (nat, hill) => woven((_, x, y) => point(hill)(x, y))(nat), raised: () => 0 };
