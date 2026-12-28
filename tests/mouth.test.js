// The side street by the stop at block 24 runs level past the foot of the hill beside it, and the hill stays as high as it was.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board } from './node-data.js'; import { LEVEL, MOUTH, RISE, behind } from '../src/banks/mouth.js';

const d = await board(), { ground, nat } = d.banks, [X0, X1] = MOUTH.x, [Y0, Y1] = MOUTH.y;
test('street and pavement have no hump: from the kerb to the back of the pavement the ground keeps its even fall', () => {
  for (let x = 200; x <= 290; x += 1) for (let y = 893; y <= 925; y += 1) if (behind(x, y) < LEVEL - 0.7) assert.ok(Math.abs(d.ground(x, y) - nat(x, y)) < 0.12, `${x}, ${y}: ${d.ground(x, y) - nat(x, y)}`);
  const line = [[193.9, 915.5], [214.1, 906.5], [223.8, 903.6], [235.6, 902.6], [245.3, 903.4], [261, 907.6], [282.8, 917.2]], z = []; for (let i = 1; i < line.length; i++) for (let t = 0; t < 1; t += 0.1) z.push(d.ground(line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t));
  for (let i = 5; i < z.length - 5; i++) assert.ok(z[i] - (z[i - 5] + z[i + 5]) / 2 < 0.1, `hump at ${i}`);
});
test('the hill beside it still stands some three metres above the street', () => { for (const x of [262, 268, 275]) assert.ok(d.ground(x, 884) - nat(x, 884) > 3, `${x}`); });
test('the finer ground joins what lies round it without a step', () => {
  // the banks curve between the points of the drawn grid, 2.5 m apart, while this ground is straight there: the points themselves must agree
  const e = 1e-4, near = (a, b, c, f, most) => assert.ok(Math.abs(ground(a, b) - ground(c, f)) < most, `${a}, ${b}: ${ground(a, b)} and ${ground(c, f)}`), at = (v) => (v % 2.5 ? 0.2 : 0.01);
  for (let y = Y0 + 0.5; y < Y1; y += 0.5) for (const x of [X0, X1]) near(x - e, y, x + e, y, at(y)); for (let x = X0 + 0.5; x < X1; x += 0.5) for (const y of [Y0, Y1]) near(x, y - e, x, y + e, at(x));
  for (let x = X0; x < X1; x += 0.5) for (let y = Y0; y < Y1; y += 0.5) assert.ok(Math.abs(ground(x + 0.5, y) - ground(x, y)) < 0.5 && Math.abs(ground(x, y + 0.5) - ground(x, y)) < 0.5, `steep at ${x}, ${y}`); assert.ok(RISE > 5);
});
