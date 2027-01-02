// The estate behind the Akhmeteli Theatre (src/rows/estate.js) and the garden in its middle (src/rows/estateplace.js)
import assert from 'node:assert/strict';
import test from 'node:test';
import { ESTATE, TOWERS, WINGED } from '../src/rows/estate.js';
import { CARS, SQUARE } from '../src/rows/estateplace.js';
import { ROWS } from '../src/rows/index.js';
import { board } from './node-data.js';

const d = await board();
const AT = { stripeblock: [-288, -1675, 19], loggiablock: [-385.5, -1582.7, 24], rinkhouse: [-304.5, -1599.9, 23.8, 0.1127] };
const place = (f) => AT[f] ?? [...(TOWERS[f] ?? WINGED[f]).o, (TOWERS[f] ?? WINGED[f]).zero];
test('every house of the estate is built whole, rises to its top and stays light', () => {
  for (const f of ESTATE) {
    const [x, y, z, a = 0] = place(f), c = Math.cos(a), s = Math.sin(a), { k } = ROWS[f].make((u, v) => d.ground(x + u * c - v * s, y + u * s + v * c) - z); let hi = -1e9, top = 0;
    for (let i = 0; i < k.p.length; i += 3) { assert.ok(Number.isFinite(k.p[i] + k.p[i + 1] + k.p[i + 2]), f); hi = Math.max(hi, k.p[i + 2]); }
    for (let u = -30; u <= 42; u += 3) for (let v = -36; v <= 36; v += 3) top = Math.max(top, ROWS[f].top(u, v)); assert.ok(hi >= top - 1.2 && hi < top + 4.2, `${f} ${hi} ${top}`); assert.ok(k.i.length / 3 < 20000, `${f} ${k.i.length / 3}`);
  }
});
test('the garden is fenced but for its gate, a good part of the wall is blue, and no car stands in it', () => {
  const F = SQUARE[4].filter((t) => t[0] === 'arches'), l = F.reduce((m, t) => m + t[4].l, 0), b = F.filter((t) => t[4].birds).reduce((m, t) => m + t[4].l, 0); assert.ok(l > 110 && l < 175, `${l}`); assert.ok(b > 25, `${b}`);
  for (const [x, y] of CARS) assert.ok(!(x > -359 && x < -321 && y > -1590 && y < -1570), `${x} ${y}`);
});
