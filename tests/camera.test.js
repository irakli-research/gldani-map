import test from 'node:test'; import assert from 'node:assert/strict';
import { Rig, LIMIT } from '../src/ui/camera.js';

const world = () => ({ view: { x: 129, y: 240, z: 80, dist: 24, az: 25, el: -6 }, eye: [140, 262, 82], d: { meta: { x0: -2000, x1: 2000, y0: -2000, y1: 2000 } }, gz: () => 78, pick: () => null, place() {}, e: { H: 844, cam: { fov: 38 }, ray: () => [0, 1, 0] } }), sound = (v) => Object.values(v).every(Number.isFinite);
test('a map opened from a link keeps a sound camera through every gesture', () => {
  globalThis.matchMedia ??= () => ({ matches: false }); const el = { addEventListener() {} };
  for (const [name, f] of Object.entries({ drag: (r) => r.set({ x: 100, y: 200 }), pan: (r) => r.pan(20, -30), turn: (r) => r.turn(40, 10), pinch: (r) => { r.zoom(1.4, 195, 420); r.pan(3, 4); r.turn(2, 0); }, glide: (r) => { r.v = { x: 0.02, y: 0.01 }; r.tick(0); r.tick(16); r.tick(32); } })) { const w = world(), r = new Rig(el, w); for (let i = 0; i < 5; i++) f(r); assert.ok(sound(w.view), `${name}: ${JSON.stringify(w.view)}`); assert.ok(w.view.el >= LIMIT.low); }
});
