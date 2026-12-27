// The keys of the ride and the walk: they work with every keyboard layout, and wherever the focus is
import test from 'node:test'; import assert from 'node:assert/strict';
import { Rig, keyOf } from '../src/ui/camera.js';
globalThis.matchMedia ??= () => ({ matches: false });
/** W A S D as the layouts write them */
const LAYOUTS = { English: 'wasd', 'Caps Lock': 'WASD', Georgian: 'წასდ', 'Georgian with Shift': 'ჭAშD', Russian: 'цфыв', French: 'zqsd' }, CODES = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const node = (kind = '') => ({ closest: (list) => (list.split(', ').includes(kind) ? {} : null) });
/** A page with the map in it: what is pressed goes to the window, as in a browser */
function page(bike) {
  const on = {}, view = { addEventListener: (n, f) => (on[n] ??= []).push(f) }, doc = { defaultView: view, activeElement: null }, el = { ownerDocument: doc, addEventListener() {}, focus() { doc.activeElement = el; } }, w = { view: { x: 0, y: 0, z: 0, dist: 100, az: 180, el: 30 }, eye: [0, -10, 5], d: { meta: { x0: -2000, x1: 2000, y0: -2000, y1: 2000 }, inside: () => true, lakes: [] }, model: { grid: { at: () => null } }, gz: () => 0, bike: { take(r) { this.ride = r; } }, e: { W: 1440, H: 900, cam: { fov: 38 } } }, rig = new Rig(el, w);
  rig.solids = { drive() {}, at: () => false }; assert.ok(rig[bike ? 'mount' : 'enter'](0, 0, 0)); doc.activeElement = el; let t = 0; const send = (type, code, key, target = doc.activeElement, more = {}) => { const e = { type, code, key, target, prevented: false, preventDefault() { this.prevented = true; }, ...more }; for (const f of on[type] || []) f(e); return e; }, run = (s) => { for (let i = 0; i < s * 30; i++) rig.tick((t += 1000 / 30)); }; run(0.1); return { rig, doc, el, send, run };
}

test('W A S D drive the bicycle with every keyboard layout', () => {
  for (const [name, L] of Object.entries(LAYOUTS)) { const { rig, send, run } = page(true), r = rig.walk.bike, hold = (i, s) => { send('keydown', CODES[i], L[i]); run(s); send('keyup', CODES[i], L[i]); };
    hold(0, 4); const v = r.v; assert.ok(v > 3 && r.y > 6, `${name}: W pedals, ${v}`); send('keydown', CODES[0], L[0]); const a = r.yaw; hold(3, 1); assert.ok(r.yaw > a + 0.2, `${name}: D turns right`); const b = r.yaw; hold(1, 2); assert.ok(r.yaw < b - 0.2, `${name}: A turns left`); send('keyup', CODES[0], L[0]); hold(2, 1.2); assert.ok(r.v < v / 2, `${name}: S brakes`); assert.equal(rig.keys.size, 0, `${name}: nothing stays pressed`); }
});
test('W A S D walk with every keyboard layout', () => {
  for (const [name, L] of Object.entries(LAYOUTS)) { const { rig, send, run } = page(false), k = rig.walk, hold = (i) => { const { x, y } = k; send('keydown', CODES[i], L[i]); run(1); send('keyup', CODES[i], L[i]); return [k.x - x, k.y - y]; }; assert.ok(hold(0)[1] > 2, `${name}: W`); assert.ok(hold(1)[0] < -1.5, `${name}: A`); assert.ok(hold(2)[1] < -2, `${name}: S`); assert.ok(hold(3)[0] > 1.5, `${name}: D`); }
});
test('a layout changed in the middle of a ride leaves no key stuck', () => { const { rig, send } = page(true); send('keydown', 'KeyW', 'w'); send('keyup', 'KeyW', 'წ'); assert.equal(rig.keys.size, 0); });
test('gears and the bell work with a Georgian layout too', () => {
  const { rig, send } = page(true), r = rig.walk.bike; send('keydown', 'Digit2', '2'); assert.equal(r.gear, 2); send('keydown', 'KeyE', 'ე'); assert.equal(r.gear, 3); send('keydown', 'KeyQ', 'ქ'); assert.equal(r.gear, 2); send('keydown', 'KeyB', 'ბ'); assert.equal(r.rings, 1); assert.equal(keyOf({ key: 'ArrowUp', code: 'Numpad8' }), 'arrowup'); assert.equal(keyOf({ key: 'w' }), 'w', 'a keyboard that names no places');
});
test('the ride listens after a button has taken the focus, but not while one writes or a dialog is open', () => {
  const { rig, doc, el, send, run } = page(true), r = rig.walk.bike, b = node('button'); doc.activeElement = b; send('keydown', 'KeyW', 'w'); run(2); assert.ok(r.v > 1, 'it rides'); assert.equal(doc.activeElement, el, 'and the map has the keys again'); send('keyup', 'KeyW', 'w');
  for (const kind of ['input', 'dialog']) { doc.activeElement = node(kind); assert.ok(!send('keydown', 'KeyW', 'w').prevented, kind); assert.equal(rig.keys.size, 0, kind); }
  doc.activeElement = b; send('click', '', '', b, { detail: 0 }); assert.equal(doc.activeElement, b, 'pressed with the keyboard it keeps the focus'); assert.ok(!send('keydown', 'Space', ' ').prevented, 'and the space bar'); send('click', '', '', b, { detail: 1 }); assert.equal(doc.activeElement, el, 'pressed with the mouse it gives it back'); assert.ok(send('keydown', 'Space', ' ').prevented && rig.keys.has(' '), 'so that space brakes');
});
test('on the map the keys belong to whatever has the focus', () => { const { rig, doc, send } = page(false); rig.leave(false); doc.activeElement = node('button'); assert.ok(!send('keydown', 'ArrowDown', 'ArrowDown').prevented); assert.equal(rig.keys.size, 0); doc.activeElement = rig.el; send('keydown', 'KeyW', 'წ'); assert.ok(rig.keys.has('w')); });
