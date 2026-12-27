// A drawable that comes after the start must not hold up the page while its shaders are built: it waits unseen until they are ready.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Engine } from '../src/gfx/engine.js';

/** As much of an engine as warm() and thaw() touch; a material is ready when its `done` says so */
function rig() {
  const log = [], r = { target: 'screen', getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; }, compile: (o) => log.push(['compile', o, r.target]), properties: { get: (m) => ({ currentProgram: m.none ? undefined : { isReady: () => m.done } }) } };
  const e = { r, cam: {}, post: { col: 'picture' }, sh: { c: [{ rt: 'map' }], invalidate: () => log.push(['invalidate']) }, cold: [], dirty: false, warm: Engine.prototype.warm, thaw: Engine.prototype.thaw };
  const mesh = (done, twin, live = false) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), { done }); if (twin !== undefined) { const s = new THREE.Mesh(m.geometry, { done: twin }); s.userData.live = live; m.userData.shadow = s; } return m; };
  return { e, r, log, mesh };
}
const seen = (o) => o.layers.test(new THREE.Layers());

test('a shader that is already built lets its drawable in at once', () => {
  const { e, r, log, mesh } = rig(), m = mesh(true, true); e.warm(m); assert.ok(seen(m) && seen(m.userData.shadow)); assert.equal(e.cold.length, 0); assert.equal(e.poll, undefined);
  assert.deepEqual(log.map((l) => l[2]), ['picture', 'map'], 'each compiled for the target it is drawn into'); assert.equal(r.target, 'screen', 'and the target is as it was');
  const lost = mesh(true); lost.material.none = true; e.warm(lost); assert.ok(seen(lost), 'a material without a program (disposed) does not wait');
});

test('a new shader keeps the drawable and its twin unseen until both are built, then the shadow maps are drawn anew', () => {
  const { e, log, mesh } = rig(), m = mesh(false, false), s = m.userData.shadow; e.warm(m); assert.ok(!seen(m) && !seen(s)); assert.equal(e.cold.length, 1); assert.ok(e.poll, 'it is looked after between frames too');
  m.visible = true; assert.ok(!seen(m), 'show() cannot bring it in early: it is the layer that hides it'); e.thaw(); assert.ok(!seen(m)); m.material.done = true; e.thaw(); assert.ok(!seen(m), 'the twin is not ready yet');
  s.material.done = true; log.length = 0; e.thaw(); assert.ok(seen(m) && seen(s)); assert.deepEqual(log, [['invalidate']]); assert.equal(e.dirty, true); assert.equal(e.cold.length, 0); assert.equal(e.poll, null, 'and the watch ends');
});

test('what moves by itself needs no new shadow maps, and nothing waits for ever', () => {
  const { e, log, mesh } = rig(), car = mesh(false, false, true); e.warm(car); car.material.done = car.userData.shadow.material.done = true; log.length = 0; e.thaw(); assert.deepEqual(log, []); assert.ok(seen(car));
  const stuck = mesh(false); e.warm(stuck); e.thaw(); assert.ok(!seen(stuck)); e.cold[0].t -= 9000; e.thaw(); assert.ok(seen(stuck), 'after eight seconds it is shown whatever the card says'); assert.equal(e.poll, null);
});
