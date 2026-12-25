// The eye's adaptation to shade.
import test from 'node:test'; import assert from 'node:assert/strict'; import { expose, inShade } from '../src/world/eye.js';
test('shade opens the picture on a clear day, and changes nothing under a grey sky or at night', () => {
  const lum = (sky, sun) => 0.32 * (0.85 * (0.3 * sky[0] + 0.59 * sky[1] + 0.11 * sky[2]) + sun), blue = [0.35, 0.55, 1.05], grey = [0.8, 0.8, 0.8], clear = inShade(blue, expose(lum(blue, 2.2))), dull = inShade(grey, expose(lum(grey, 0))), dark = inShade([0, 0, 0], expose(0));
  assert.ok(clear.gain > 1.6 && clear.gain <= 2.7); assert.ok(clear.tint[0] > 1.1 && clear.tint[2] < 0.9, 'the blue of the sky is taken out'); assert.ok(dull.gain < 1.5 && dull.tint.every((v) => Math.abs(v - 1) < 0.01)); assert.ok(dark.gain <= 1.0001 && dark.tint.every(Number.isFinite)); for (const l of [0, 1e-4, 0.1, 1, 10]) assert.ok(expose(l) > 0 && Number.isFinite(expose(l)));
});
