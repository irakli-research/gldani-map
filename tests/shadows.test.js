// The shadow maps: one redraw per frame while the view moves, all at once where a picture must be final, and a waiting map stays as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { U } from '../src/gfx/common.js';
import { Shadows } from '../src/gfx/shadows.js';

const whole = { x: 145, y: 185, z: 40, r: 2700 };
/** A renderer that only notes what it is asked to draw */
function rig() {
  const sh = new Shadows(64, false), log = []; let target = null; sh.copy = () => {};
  const r = { setRenderTarget: (t) => { target = t; }, clear() {}, render: (scene) => log.push(scene === sh.live ? 'live' : sh.c.find((c) => c.still === target).i) };
  U.uSunDir.value.set(0.3, 0.2, 0.93).normalize(); U.uSunCol.value.set(1, 1, 1);
  return { sh, log, r, draw: (focus, most, moving = true, fr = 100) => { log.length = 0; sh.update(r, focus, fr, moving, whole, most); return log.filter((x) => x !== 'live'); } };
}
const matrix = (i) => { const m = U.uShM.value; return (m[i]?.elements ? [...m[i].elements] : [...m].slice(i * 16, i * 16 + 16)).join(); };

test('the first picture draws all three maps, a resting one none', () => {
  const { draw, sh } = rig(); assert.deepEqual(draw([0, 0, 0], 1), [0, 1, 2]); assert.equal(sh.pending, false); assert.deepEqual(draw([0, 0, 0], 1), []); assert.deepEqual(draw([3, 2, 0], 1), [], 'a small move keeps them');
});

test('while the view moves one map is redrawn per frame, the nearest first, and the others keep their matrix until their turn', () => {
  const { draw, sh } = rig(); draw([0, 0, 0], 1); const before = [0, 1, 2].map(matrix); sh.invalidate();
  assert.deepEqual(draw([40, 0, 0], 1), [0]); assert.equal(sh.pending, true); assert.notEqual(matrix(0), before[0]); assert.equal(matrix(1), before[1]); assert.equal(matrix(2), before[2]);
  assert.deepEqual(draw([40, 0, 0], 1), [1]); assert.equal(sh.pending, true); assert.equal(matrix(2), before[2]);
  assert.deepEqual(draw([40, 0, 0], 1), [2]); assert.equal(sh.pending, false); assert.deepEqual(draw([40, 0, 0], 1), []);
});

test('a map that has waited goes before one that has just gone out of date', () => {
  const { draw, sh } = rig(); draw([0, 0, 0], 1); sh.c[0].key = sh.c[1].key = ''; assert.deepEqual(draw([0, 0, 0], 1), [0]); sh.c[0].key = ''; /* the nearest is stale again at once */ assert.deepEqual(draw([0, 0, 0], 1), [1]); assert.deepEqual(draw([0, 0, 0], 1), [0]); assert.equal(sh.pending, false);
});

test('a picture that must be final redraws every stale map at once: asked for, after the sun moved, after a jump', () => {
  const { draw, sh, r } = rig(); draw([0, 0, 0], 1); sh.invalidate(); assert.deepEqual(draw([0, 0, 0], 3), [0, 1, 2]);
  sh.invalidate(); sh.update(r, [0, 0, 0], 100, false, whole); assert.equal(sh.pending, false, 'called without a limit, as the path tracer does');
  U.uSunDir.value.set(0.5, 0.2, 0.84).normalize(); assert.deepEqual(draw([0, 0, 0], 1), [0, 1, 2]);
  assert.deepEqual(draw([900, 400, 0], 1), [0, 1], 'the view jumped: both maps around it are redrawn, the map of the whole district still holds');
});

test('zooming in steps asks for the two nearer maps, and they come one after the other', () => {
  const { draw, sh } = rig(); draw([0, 0, 0], 1, true, 100); assert.deepEqual(draw([0, 0, 0], 1, true, 60), [0]); assert.equal(sh.pending, true); assert.deepEqual(draw([0, 0, 0], 1, true, 60), [1]); assert.equal(sh.pending, false);
});

test('at night nothing is drawn and nothing waits', () => {
  const { draw, sh } = rig(); draw([0, 0, 0], 1); sh.invalidate(); U.uSunCol.value.set(0, 0, 0); assert.deepEqual(draw([0, 0, 0], 1), []); assert.equal(sh.pending, false); U.uSunCol.value.set(1, 1, 1);
});

test('what moves by itself is drawn every frame into the two nearer maps from a scene of its own, and leaves through the old door', () => {
  const { sh, log, draw } = rig(), twin = (live) => { const s = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()); s.userData.maps = [true, true, false]; s.userData.live = live; sh.put(s, live); return s; }, car = twin(true), house = twin(false);
  assert.equal(car.parent, sh.live); assert.equal(house.parent, sh.scene); draw([0, 0, 0], 1); draw([0, 0, 0], 1); assert.deepEqual(log, ['live', 'live']);
  car.userData.on = false; draw([0, 0, 0], 1); assert.deepEqual(log, [], 'hidden: only the copies without it'); car.userData.on = true; car.userData.maps = [true, false, false]; draw([0, 0, 0], 1); assert.deepEqual(log, ['live']);
  sh.scene.remove(car); sh.scene.remove(house); assert.equal(car.parent, null); assert.equal(house.parent, null); assert.equal(sh.live.children.length, 0);
});
