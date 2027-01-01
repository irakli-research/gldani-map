// Sun shadows found by rays: a switch that is off unless asked for, that loads nothing until then, and that walks the tree of boxes as the render does.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { AO } from '../src/gfx/post.js'; import { HEAD, BODY } from '../src/path/rays.js'; import { TRACE, DEEP } from '../src/path/shaders.js'; import { WIDE } from '../src/path/scene.js';
const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('without the switch the pass is the one it was: no ray, no further texture', () => {
  const plain = AO(), rays = AO(HEAD, BODY); assert.ok(!/sunRay|uNodes|uShapes|uCol/.test(plain)); assert.ok(plain.includes('float cs = 1.;') && plain.endsWith(' o.b = cs; }'));
  assert.ok(rays.includes('float sunRay(vec3 o, vec3 d)') && rays.indexOf('cs = min(cs, sunRay(') > rays.indexOf('float cs = 1.;') && rays.indexOf('cs = min(cs, sunRay(') < rays.lastIndexOf('o.b = cs;'), 'the ray takes the sun away where a small shadow would');
  assert.equal(rays.length - plain.length, HEAD.length + BODY.length);
});

test('the ray meets triangles and boxes as the render does, leaves crowns to the shadow maps, and is sent only where the sun still arrives', () => {
  for (const line of ['x = dot(C.xyz,q)/den, y = -dot(B.xyz,q)/den', 'vec3 g = cross(B.xyz,C.xyz); float den = dot(d,g); if (k != 1 && den >= 0.) continue;', 'vec2 t = slab(-B.xyz,B.xyz,lo,li);']) assert.ok(TRACE.includes(line) && HEAD.includes(line), line);
  assert.ok(HEAD.includes('if (k > 4) continue;') && HEAD.indexOf('if (k > 4) continue;') < HEAD.indexOf('texelFetch(uShapes,c+ivec2(1,0),0)'), 'a crown costs one read'); assert.ok(HEAD.includes(`int stack[${DEEP}]`) && HEAD.includes(`(at*4)%${WIDE}`));
  assert.ok(/k >= 0\. && k < \.96/.test(BODY) && BODY.includes('dot(n,uSunV) > .03') && BODY.includes('uSunV.z > -2.'));
});

test('off unless asked for, fetched only then, never on phones, and not over a past year', () => {
  const app = read('app.js'), ui = read('ui/interface.js'), rays = read('path/rays.js'); assert.ok(app.includes("this.rayWant = store.get('gldani-rays') === '1'")); assert.equal(app.split("import('./path/rays.js')").length, 2); assert.ok(!/^import[^\n]*path\//m.test(app + ui));
  assert.ok(/if \(tier\.lean \|\| !this\.e\.q\.ao\) return; try \{ const \{ Rays \}/.test(app)); assert.ok(ui.includes('tier.lean || !app.e.q.ao ? [] : [check(t.set.rays')); assert.ok(app.includes('uYear.value < 9999') && rays.includes('|| this.skip()) return null;'));
  const path = read('path/path.js'), own = read('path/district.js'); assert.ok(path.includes('take(this.base)') && path.includes('give();') && !path.includes('new Worker'), 'the Render button and the rays share one copy'); assert.ok(own.includes('--users === 0'));
});
