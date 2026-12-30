import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { daylight, gaps, hazy, Sky } from '../src/gfx/sky.js'; import { U } from '../src/gfx/common.js'; import { nooks, WINGS } from '../src/world/nooks.js';
const L = (alt) => ({ sun: { alt, az: 180 }, moon: { alt: -30, az: 0, lit: 0.5 } });

test('the sun in the gaps between clouds is brighter than the average, but never brighter than a clear sky', () => {
  assert.equal(gaps(0.05, 1, 40), 0); assert.equal(gaps(1, 0.05, 40), 0); assert.equal(gaps(0.5, 0.7, -5), 0);
  for (const cover of [0.2, 0.4, 0.6, 0.8]) { const { beam, sun } = daylight(L(40), { cloud: cover * 100 }, 0), clear = daylight(L(40), { cloud: 0 }, 0).sun, k = gaps(cover, beam, 40); assert.ok(k >= 1 && beam * k <= 1.0001, `${cover}: ${beam * k}`); sun.forEach((v, i) => assert.ok(v * k <= clear[i] * 1.001)); }
});
test('a low sun is weaker and redder than a high one', () => {
  const hi = daylight(L(60), { cloud: 0 }, 0).sun, lo = daylight(L(5), { cloud: 0 }, 0).sun; assert.ok(lo[0] < hi[0]); assert.ok(lo[2] / lo[0] < 0.6 * (hi[2] / hi[0]));
});

test('haze moves light from the sun to the sky: level ground gets about as much as before, and each side of a house its own share', () => {
  for (const alt of [8, 25, 60]) {
    const e = (alt * Math.PI) / 180, key = [Math.cos(e), 0, Math.sin(e)], col = [4, 3.6, 3], up = new THREE.Vector3(); for (const q of U.uSH.value) q.set(0, 0, 0); const left = Sky.prototype.veil.call({ up, haze: hazy(1.32, 0.1) }, col, key), c = U.uSH.value, sky = (x, y, z) => c[0].y * 0.282095 + 0.488603 * (c[1].y * y + c[2].y * z + c[3].y * x);
    const before = col[1] * key[2], after = left[1] * key[2] + sky(0, 0, 1); assert.ok(left[1] < col[1] * 0.95 && left[1] > col[1] * 0.85 && after > before * 0.95 && after < before * 1.2, `${alt}: ${before} ${after}`); assert.ok(Math.abs(sky(0, 0, 1) - up.y) < 1e-6);
    assert.ok(sky(0, 0, 1) > sky(1, 0, 0) && sky(1, 0, 0) > sky(0, 1, 0) && sky(0, 1, 0) > sky(-1, 0, 0) && sky(-1, 0, 0) > 0);
  }
});
test('on a clear day the sun keeps nine tenths of its beam, so that shadows are as deep as real ones; smog and clouds spread more of it over the sky', () => {
  const clear = hazy(1.1, 0), usual = hazy(1.32, 0.1), smog = hazy(3.1, 0.1), broken = hazy(1.32, 0.5); assert.ok(clear > 0.04 && clear < usual && usual < 0.11 && smog > usual + 0.04 && broken > usual + 0.04 && hazy(5, 1) <= 0.45, `${clear} ${usual} ${smog} ${broken}`);
});
test('the inner corner of an L-shaped block is found from both of its walls, outer corners are not', () => {
  const r = [[0, 0], [40, 0], [40, 12], [12, 12], [12, 40], [0, 40]], at = (i) => { const p = r[i], q = r[(i + 1) % 6], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], k = nooks(r, i, d, [d[1], -d[0]]); return [WINGS[Math.floor(k / 11)], WINGS[k % 11]]; };
  assert.deepEqual(at(0), [0, 0]); assert.deepEqual(at(1), [0, 0]); assert.deepEqual(at(2), [0, 21]); assert.deepEqual(at(3), [21, 0]); assert.deepEqual(at(5), [0, 0]);
});
