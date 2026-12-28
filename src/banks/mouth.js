// The side street off Vekua street that bends round the hill of the 7th microdistrict, by the stop at block 24. The hill beside it (`hillwest` in place.js) is laid on the
// 10 m grid of the terrain, whose last raised points lie almost on the kerb: the street climbed over the foot of the hill and fell again. Here the ground is finer: street and
// pavement keep the map's own even heights, and the hill, as high as before, begins behind them.
import { smooth } from '../util.js';
import { woven } from './terrace.js';

/** South kerb of the street, [x, y] */
const KERB = [[223.6, 900], [236, 899], [246.3, 899.9], [262.3, 904.2], [283.3, 913.1]];
/** Metres behind the kerb that stay level with the street, and over which the hill then rises */
export const LEVEL = 4, RISE = 7.5;
/** Metres from the kerb, towards the hill */
export const behind = (x, y) => { let m = 1e9, s = 1; for (let i = 1; i < KERB.length; i++) { const [a, b] = KERB[i - 1], ux = KERB[i][0] - a, uy = KERB[i][1] - b, k = Math.min(Math.max(((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy), 0), 1), d = Math.hypot(x - a - ux * k, y - b - uy * k); if (d < m) { m = d; s = uy * (x - a) - ux * (y - b) > 0 ? 1 : -1; } } return m * s; };
const X = [240, 280], Y = [880, 910];
/** nat: the map's own height; hill: the same with the banks. In the east the bank goes on cell by cell and ends before the pavement by itself */
const point = (nat, hill) => (x, y) => { const n = nat(x, y); return n + (hill(x, y) - n) * Math.max(smooth(LEVEL, LEVEL + RISE, behind(x, y)), smooth(X[1] - 5, X[1], x)); };
/** Laid out cell by cell, after the banks; it has no wall, so the line of its foot lies far away */
export const MOUTH = { at: 'mouth', s: 1, x: X, y: Y, around: [0, 0, 0, 0], run: 6, stairs: [], cut: [], line: [[Y[0], -1e4], [Y[1], -1e4]], after: true, laid: (nat, hill) => woven((_, x, y) => point(nat, hill)(x, y))(nat), raised: () => 0 };
