import test from 'node:test'; import assert from 'node:assert/strict';
import { Rig, LIMIT } from '../src/ui/camera.js';

const world = () => ({ view: { x: 129, y: 240, z: 80, dist: 24, az: 25, el: -6 }, eye: [140, 262, 82], d: { meta: { x0: -2000, x1: 2000, y0: -2000, y1: 2000 } }, gz: () => 78, pick: () => null, place() {}, e: { H: 844, cam: { fov: 38 }, ray: () => [0, 1, 0] } }), sound = (v) => Object.values(v).every(Number.isFinite);
test('a map opened from a link keeps a sound camera through every gesture', () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const el = { addEventListener() {} };
  for (const [name, f] of Object.entries({ drag: (r) => r.set({ x: 100, y: 200 }), pan: (r) => r.pan(20, -30), turn: (r) => r.turn(40, 10), pinch: (r) => { r.zoom(1.4, 195, 420); r.pan(3, 4); r.turn(2, 0); }, glide: (r) => { r.v = { x: 0.02, y: 0.01 }; r.tick(0); r.tick(16); r.tick(32); } })) { const w = world(), r = new Rig(el, w); for (let i = 0; i < 5; i++) f(r); assert.ok(sound(w.view), `${name}: ${JSON.stringify(w.view)}`); assert.ok(w.view.el >= LIMIT.low); }
});
test('on foot the view follows the pointer: right turns right, up looks up', () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const w = world(); Object.assign(w.d, { inside: () => true, lakes: [] }); w.model = { grid: { at: () => null } }; const r = new Rig({ addEventListener() {}, focus() {} }, w); assert.ok(r.enter(0, 0, 0)); const drag = (x, y) => { const e = { pointerId: 1, button: 0, pointerType: 'mouse' }; r.down(e, [200, 200]); r.move(e, [200 + x, 200 + y]); r.up(e); }, side = () => { const { x, y } = r.walk; r.step(1, 0); const d = [r.walk.x - x, r.walk.y - y]; return d; };
  const yaw = r.walk.yaw, pitch = r.walk.pitch; drag(100, 0); assert.ok(r.walk.yaw > yaw); assert.ok(side()[0] > 0, 'facing north, a move to the right turns east'); drag(0, -80); assert.ok(r.walk.pitch > pitch); drag(0, 160); assert.ok(r.walk.pitch < pitch);
});
