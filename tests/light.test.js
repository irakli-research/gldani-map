import test from 'node:test'; import assert from 'node:assert/strict';
import fs from 'node:fs'; import { daylight, gaps } from '../src/gfx/sky.js'; import { U } from '../src/gfx/common.js'; import { T } from '../src/i18n.js';
const L = (alt) => ({ sun: { alt, az: 180 }, moon: { alt: -30, az: 0, lit: 0.5 } });

test('the sun in the gaps between clouds is brighter than the average, but never brighter than a clear sky', () => {
  assert.equal(gaps(0.05, 1, 40), 0); assert.equal(gaps(1, 0.05, 40), 0); assert.equal(gaps(0.5, 0.7, -5), 0);
  for (const cover of [0.2, 0.4, 0.6, 0.8]) { const { beam, sun } = daylight(L(40), { cloud: cover * 100 }, 0), clear = daylight(L(40), { cloud: 0 }, 0).sun, k = gaps(cover, beam, 40); assert.ok(k >= 1 && beam * k <= 1.0001, `${cover}: ${beam * k}`); sun.forEach((v, i) => assert.ok(v * k <= clear[i] * 1.001)); }
});
test('a low sun is weaker and redder than a high one', () => {
  const hi = daylight(L(60), { cloud: 0 }, 0).sun, lo = daylight(L(5), { cloud: 0 }, 0).sun; assert.ok(lo[0] < hi[0]); assert.ok(lo[2] / lo[0] < 0.6 * (hi[2] / hi[0]));
});
test('painted light has a switch in the settings, in both languages, and changes nothing when it is off', () => {
  const read = (f) => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
  assert.equal(U.uBrush.value, 0); for (const l of ['ka', 'en']) { assert.ok(T[l].set.painted); assert.ok(T[l].set.paintedNote); }
  assert.match(read('ui/interface.js'), /app\.painted\(on\)/); assert.match(read('app.js'), /store\.set\('gldani-painted'/);
  assert.match(read('gfx/common.js'), /if \(uBrush > \.004\) painted\(/); assert.match(read('gfx/post.js'), /if \(uBrush > 0\.\) \{/);
});

test('painted edges follow the shadows of things only: half shade under a cloud is not brushed over', () => {
  const s = fs.readFileSync(new URL('../src/gfx/common.js', import.meta.url), 'utf8'), body = s.slice(s.indexOf('void painted('), s.indexOf('vec3 shade('));
  assert.match(s, /float s = cast_ = mapShadow\(p,n\); return s > 0\. \? s\*cloudShade\(p\)/);
  assert.match(body, /s = cast_, .*edge = 4\.\*s\*\(1\.-s\)/); assert.doesNotMatch(body, /sun\*\(1\.-sun\)/);
});
