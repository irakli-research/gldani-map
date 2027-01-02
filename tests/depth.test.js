// What gives the picture its depth (2027-01-02, after Irakli's render was set beside a repainted one and beside the path traced one):
// trees in the shadow of a house, surfaces that stand out against what is around them, warm light against cool shade. None of it may cost a pass or a texture of its own.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { relight } from '../src/path/shaders.js';
import { LIGHT } from '../src/gfx/common.js';
import { LEAF } from '../src/world/trees.js';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('a tree in the shadow of a house has lost the bright half of the sky: its leaves take less light from around, by as much as the sun outshines the sky', () => {
  const trees = src('world/trees.js'), grid = src('gfx/bounce.js');
  // the shadow outline of the houses is read once for a corner of a tree, never for a pixel
  assert.match(trees, /const LIT = 'uniform sampler2D uGiR;[^']*textureLod\(uGiR,q,0\.\)\.r\); }';/); assert.ok(!/in float vLit;[^`]*texture(Lod)?\(uGiR/.test(trees), 'no read in a fragment shader');
  assert.equal(trees.split('leafLit = vLit;').length, 3, 'full trees and cards both'); assert.ok(trees.includes("${shadow ? '' : LIT}"), 'the shadow maps do not need it');
  assert.ok(LEAF.includes('dim = mix(1., mix(1.-.25*uGiK, 1., leafLit), 1.-uPast);'), 'the fit on 657 trees of one view was .42 (0.69 of the traced light before, about 1 after); Irakli chose about half of it; not in a year of the past, when the houses were not there');
  assert.ok(LEAF.includes('(irradiance(normalize(n+vec3(0,0,.25)))*ao+uGroundCol*.3*ao)*dim'));
  // 1 on a clear day, 0 under cloud and at night
  const k = (sun, sky) => Math.min(Math.max((sun / sky - 0.5) / 2, 0), 1); assert.equal(k(4.1, 0.9), 1); assert.equal(k(0.14, 0.56), 0); assert.ok(grid.includes('U.uGiK.value = up ? Math.min(Math.max((lum(U.uSunCol.value) / Math.max(lum(up), 1e-4) - 0.5) / 2, 0), 1) : 0;')); assert.ok(grid.includes('U.uGiR.value = this.reach.texture;'));
  // the render follows rays to the house itself and must not count it twice
  const s = relight(`${LIGHT}${LEAF} out vec4 o; void main(){ o = vec4(1.); }`); assert.ok(s.includes('dim = 1.;') && !s.includes('*ao+uGroundCol*.3*ao)*dim'));
});

test('surfaces stand out against the brightness around them, and light is warm against cool shade: one read in the last pass, nothing else', () => {
  const post = src('gfx/post.js'); assert.match(post, /const CLEAR = 0\.1, SPLIT = 0\.35;/);
  // the brightness around a pixel rides in the alpha of the small pictures that the glow needs anyway
  assert.ok(post.includes('if (!(y >= 0.)) { c = vec3(0.); y = 0.; }') && post.includes('b = log2(y+.02);') && post.includes('o = vec4(c/16.*uK, 0.);'), 'the glow is added to the colours and leaves the alpha alone');
  assert.ok(post.includes('this.f.uWide.value = this.chain[3].texture;')); assert.equal(post.split('texture(uWide,vUv)').length, 2, 'one read');
  assert.ok(post.includes('c *= g > 0. ? clamp(g,.62,1.5) : 1.;'), 'never more than a stop and a half: no rims of light around roofs; and a pixel without a valid number stays as it is instead of turning a whole tile black (Irakli saw black tiles flicker, 2027-01-02)');
  assert.ok(post.includes('uSplit*uGiK); }') && post.includes('uGiK: U.uGiK,'), 'only where the sun outshines the sky: not under cloud, not at night');
  assert.equal(post.split('pass(r, ').length, 9, 'no pass was added for it; the eighth is hold(), only while the day plays'); assert.ok(post.includes('hold ? this.hold(hold) : this.col.texture'));
  // the last pass is written on one line: a // comment in it would cut off its end, and the picture would stay black
  assert.ok(!post.split('\n').find((l) => l.includes('c = agx(c*1.18)')).includes('//'));
});

test('a grey roof is a warm grey with soft dust and no double sheen; a painted or tin roof keeps its colour', () => {
  const f = src('world/facadeGL.js'); assert.ok(f.includes('if (vU.z < .5) { float hi = max(alb.r,max(alb.g,alb.b)), lo = min(alb.r,min(alb.g,alb.b)); alb = mix(dot(alb,vec3(.33))*vec3(1.06,1.,.9), alb, smoothstep(.12,.3,(hi-lo)/max(hi,1e-3))); }'));
  assert.ok(f.includes('noise(vP.xy*.0047+seed*3.).b'), 'dust in wide soft fields, never in strips: Irakli reads straight patterns on a roof as tiles'); assert.ok(f.includes('alb = max(alb-.016, alb*.55);'));
});

test('a night in town: no black beside the lit places, fewer and dimmer windows (Irakli, 2027-01-02)', () => {
  const c = src('gfx/common.js'), f = src('world/facadeGL.js'), x = src('world/context.js'), post = src('gfx/post.js');
  assert.ok(c.includes('vec3 town(vec3 n){ return CITY*uNight*(1.+1.4*uGrey)*(.7+.3*n.z); }') && c.includes('+town(n); }'), 'the glow of the town in the light of the sky, nothing by day');
  assert.ok(c.includes('lampCol(L)*L.r*uNight*(.10*dn*exp(-h*.05))'), 'the ground under the lamps throws light up the walls'); assert.ok(c.includes('(uLit*uNight*(1.-open)*ao)'), 'lit windows light what the houses enclose');
  assert.ok(f.includes('step(1.-uLit*.68,hid.y)*uNight') && f.includes("lit*(shop > .5 ? .24 : .46)")); assert.ok(x.includes('step(1.-uLit*.36, hw)') && x.includes('town(nn)*.93*smoothstep(1400.,4000.'), 'far houses are no specks of gold, far hills stay dark');
  assert.ok(post.includes('g = pow(l/b,uClar*(1.-.85*uNight));'), 'the contrast step would darken what lies beside a lamp');
});

