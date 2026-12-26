import test from 'node:test'; import assert from 'node:assert/strict';
import { daylight, gaps } from '../src/gfx/sky.js';
const L = (alt) => ({ sun: { alt, az: 180 }, moon: { alt: -30, az: 0, lit: 0.5 } });

test('the sun in the gaps between clouds is brighter than the average, but never brighter than a clear sky', () => {
  assert.equal(gaps(0.05, 1, 40), 0); assert.equal(gaps(1, 0.05, 40), 0); assert.equal(gaps(0.5, 0.7, -5), 0);
  for (const cover of [0.2, 0.4, 0.6, 0.8]) { const { beam, sun } = daylight(L(40), { cloud: cover * 100 }, 0), clear = daylight(L(40), { cloud: 0 }, 0).sun, k = gaps(cover, beam, 40); assert.ok(k >= 1 && beam * k <= 1.0001, `${cover}: ${beam * k}`); sun.forEach((v, i) => assert.ok(v * k <= clear[i] * 1.001)); }
});
test('a low sun is weaker and redder than a high one', () => {
  const hi = daylight(L(60), { cloud: 0 }, 0).sun, lo = daylight(L(5), { cloud: 0 }, 0).sun; assert.ok(lo[0] < hi[0]); assert.ok(lo[2] / lo[0] < 0.6 * (hi[2] / hi[0]));
});
