// Sky light as the render has it (measured 2027-01-02): the maps made at start must keep what was fitted to it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
/** The curve both maps put on the share of sky that their coarse search finds */
const fit = (v) => { const t = Math.min(Math.max((v - 0.93) / 0.07, 0), 1); return v ** 1.06 * (0.94 + 0.06 * t * t * (3 - 2 * t)); };

test('a coarse search sees too much sky: both maps correct it with the same curve, and an open place stays open', () => {
  const sky = src('world/fields.js'), grid = src('gfx/bounce.js'), curve = /pow\((\w+),1\.06\)\*\(\.94\+\.06\*smoothstep\(\.93,1\.,\1\)\)/;
  assert.match(sky, curve); assert.match(grid, curve);
  assert.ok(Math.abs(fit(1) - 1) < 1e-9); assert.equal(fit(0), 0);
  assert.ok(Math.abs(fit(0.9) - 0.84) < 0.01, 'a park between blocks: the search says .90, a search at every two metres .81 to .83');
  for (let v = 0.02; v <= 1; v += 0.02) { assert.ok(fit(v) <= v + 1e-9); assert.ok(fit(v) > fit(v - 0.02)); }
});

test('the strip of ground along a wall is not darkened by the house itself, and the ground keeps its own height in the map', () => {
  const s = src('world/fields.js');
  assert.match(s, /if \(c\.g-c\.r > 1\.5\) \{[^}]*h\.g-h\.r < 1\.5 && l < best/, 'under a roof the nearest open ground is looked from');
  assert.ok(s.includes('vec2 q = at+d*r*px/uS*1.5'), 'the search starts there'); assert.ok(!s.includes('vec2 q = vUv+d*r*px/uS*1.5'));
  assert.match(s, /o = vec4\(clamp\(vis\*\.92\+\.08,0\.,1\.\), texture\(uT,vUv\)\.r, own, texture\(uT,vUv\)\.g\)/);
});

test('crowns are no walls of leaves, low roofs see the sky, and a wall is lit nearly evenly from its foot up', () => {
  const sky = src('world/fields.js'), grid = src('gfx/bounce.js'), lib = src('gfx/common.js'), wall = src('world/facadeGL.js');
  assert.ok(sky.includes('mix(mix(.25,.72,uLeaf),.82,t.b)')); assert.ok(grid.includes('mix(mix(.2,.5,uSummer),.6,cr.b)'));
  assert.ok(lib.includes('au = mix(G.r,1.,smoothstep(1.,7.,h))'));
  const m = wall.match(/aoK = nk\.x\*nk\.y\*\((\.\d+)-(\.\d+)\*exp\(-max\(y,0\.\)\*(\.\d+)\)\);/); assert.ok(m, 'the line the render replaces (src/path/shaders.js) is still written this way');
  const [top, dip] = [+m[1], +m[2]]; assert.ok(top - dip >= 0.7 && top <= 0.86, 'the foot loses little: it was .38 of the top and the render showed 1.5 times more light there');
  assert.match(src('path/shaders.js'), /aoK = nk\\\.x\[\^;\]\*;/);
});
