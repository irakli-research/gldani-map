// The lens flare follows from a real lens, the sun and the camera's place: these are the sums behind it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BLADES, FOCUS, Flare, LOOK, SENSOR, WAVES, aloft, coated, ghosts, lasts, stray, thinner } from '../src/gfx/flare.js';
import { U } from '../src/gfx/common.js';

test('the lens is the one it is said to be: 22 mm, sharp where the sensor lies', () => { assert.ok(Math.abs(FOCUS.f - 22) < 0.1, String(FOCUS.f)); assert.ok(FOCUS.back > 10 && FOCUS.back < 20); assert.equal(WAVES.length, 3); assert.equal(BLADES % 2, 1); });

test('a coat of a quarter wave takes most of the reflection away, most at its own wave', () => {
  const bare = ((1.772 - 1) / 2.772) ** 2, at = coated(1, 1.772, 540, 540); assert.ok(at < bare / 5); assert.ok(coated(1, 1.772, 460, 540) > at && coated(1, 1.772, 640, 540) > at); assert.ok(Math.abs(coated(1, 1.772, 540, 540) - coated(1.772, 1, 540, 540)) < 1e-9, 'the same from both sides');
});

test('ghosts lie on both sides of the middle, come brightest first, and each is fainter than white paper', () => {
  const g = ghosts(); assert.ok(g.length >= 15); assert.ok(g.some((q) => q.c[1] < -0.5) && g.some((q) => q.c[1] > 0.3)); for (let i = 1; i < g.length; i++) assert.ok(g[i].l[1] <= g[i - 1].l[1]);
  for (const q of g) { for (const v of [...q.c, ...q.r, ...q.l]) assert.ok(Number.isFinite(v)); assert.ok(q.l[1] < 0.5); assert.ok(q.rims.length, 'some rim cuts it off'); } assert.ok(g.some((q) => Math.abs(q.c[0] - q.c[2]) > 0.02), 'glass bends blue more than red, so rims are coloured'); assert.ok(SENSOR < 0.05);
});

test('stray light is even inside the picture, falls fast outside it and ends some 40 degrees beyond', () => {
  assert.equal(stray(0, 19), 1); assert.ok(stray(18, 19) > 0.9); assert.ok(stray(32, 19) < 0.4); assert.equal(stray(60, 19), 0); assert.equal(stray(120, 31), 0); for (const f of [stray, lasts]) for (let a = 1; a < 100; a++) assert.ok(f(a, 19) <= f(a - 1, 19) + 1e-9); assert.ok(lasts(32, 19) > stray(32, 19));
});

test('from high up the low sun is clearer, blue gains most, and near the ground the glass is clean', () => {
  const low = thinner(3000, 6, 1.3), noon = thinner(3000, 70, 1.3); assert.ok(low[1] > 1.2 && low[1] > noon[1] && low[2] > low[1] && low[1] > low[0]); assert.deepEqual(thinner(0, 6, 1.3), [1, 1, 1]); assert.equal(aloft(2), 0); assert.equal(aloft(900), 1); assert.ok(aloft(120) > 0.2 && aloft(120) < 0.7);
});

/** As much of the world as a flare asks for: a camera `high` metres up, looking level and north, the sun `az` degrees aside and `alt` high */
function world(alt, az, { high = 1000, beam = 2, wall = 0, tilt = 0 } = {}) {
  const R = Math.PI / 180, cam = new THREE.PerspectiveCamera(38, 16 / 9, 1, 30000); cam.up.set(0, 0, 1); cam.position.set(0, 0, high); cam.lookAt(0, 100, high + 100 * Math.tan(tilt * R)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  U.uSunCol.value.set(beam, beam, beam); U.uCloudS.value.set(0, 0, 0); const s = new THREE.Vector3(Math.sin(az * R) * Math.cos(alt * R), Math.cos(az * R) * Math.cos(alt * R), Math.sin(alt * R));
  return { e: { cam, sky: { L: { sun: { alt } }, u: { uS: { value: s }, uTurb: { value: 1.3 } }, du: { uSunDisc: { value: new THREE.Vector3(beam, beam, beam) } } }, post: { col: { texture: null } } }, eye: [0, 0, high], gz: (x, y) => (y > 300 ? wall : 0), fields: { top: () => null } };
}
const look = (...a) => { const f = new Flare(), w = world(...a); f.update(w); return f; };

test('there is a flare with a low sun in front, and none behind, at night, at noon from above, in the street or when switched off', () => {
  assert.equal(look(8, 10).on, true); assert.equal(look(8, 180).on, false); assert.equal(look(-5, 0).on, false); assert.equal(look(70, 0, { tilt: -30 }).on, false); assert.equal(look(8, 10, { high: 2 }).on, false); assert.equal(look(8, 10, { beam: 0 }).on, false); const f = new Flare(); f.want = false; f.update(world(8, 10)); assert.equal(f.on, false);
});

test('the camera closes only while the sun is in the picture, smoothly as it comes in', () => {
  assert.equal(look(8, 60).shut, 1); assert.ok(Math.abs(look(8, 0).shut - (1 - LOOK.shut)) < 0.02); let last = look(8, 50).shut; for (let a = 49; a >= 0; a--) { const s = look(8, a).shut; assert.ok(Math.abs(s - last) < 0.1, `jump at ${a}`); last = s; } assert.equal(look(70, 0, { tilt: -30 }).shut, 1);
});

test('a hill before a sun outside the picture takes the flare away', () => { assert.equal(look(30, 0, { high: 300 }).on, true); assert.equal(look(30, 0, { high: 300, wall: 4000 }).on, false); });

test('the flare lays nothing like haze over the town: no wide sheet of light and only ghosts that are small in the picture', () => { const f = new Flare(); assert.ok(f.g.length >= 6); for (const g of f.g) assert.ok(Math.abs(g.r[1]) < 0.12); assert.equal(f.wide, undefined); assert.equal(f.u.uC.value.length, f.g.length); });
