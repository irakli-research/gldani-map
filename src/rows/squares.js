// The new squares between the blocks: each is one piece on the ground, put together from the things of squarebits.js by the tables of squareplace.js.
import { stakes } from './gparkbits.js';
import { opener } from './parts.js';
import { TEMKA } from './sheet.js';
import * as BITS from './squarebits.js';
import { SQUARES, YOUNG } from './squareplace.js';

/** For src/rows/index.js: [x, y, maker, reach] */
export const PLACES = SQUARES.map(([name, X, Y, far, things]) => [X, Y, (ground) => {
  const k = opener(TEMKA, 0)(ground); for (const [piece, x, y, a = 0, o] of things) BITS[piece](k, x - X, y - Y, k.ground(x - X, y - Y), a, o);
  const near = (x, y) => SQUARES.reduce((m, s) => { const d = Math.hypot(s[1] - x, s[2] - y); return d < m[0] ? [d, s[0]] : m; }, [1e9])[1]; for (const [x, y] of YOUNG) if (near(x, y) === name) stakes(k, x - X, y - Y, k.ground(x - X, y - Y)); return { k };
}, far]);
