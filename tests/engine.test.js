// A drawable that comes after the start must not hold up the page while its shaders are built: it waits unseen until they are ready.
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Engine } from '../src/gfx/engine.js';
import { U, material, flatten } from '../src/gfx/common.js';

/** As much of an engine as warm(), chill(), thaw() and ask() touch; a material is ready when its `done` says so, and `first` is the first question to its program */
function rig() {
  const log = [], programs = [], r = { target: 'screen', getRenderTarget() { return this.target; }, setRenderTarget(t) { this.target = t; }, compile: (o) => log.push(['compile', o, r.target]), info: { programs },
    properties: { get: (m) => { if (!m.none && !m.prog) { m.prog = { isReady: () => m.done, getUniforms: () => log.push(['first', m]) }; programs.push(m.prog); } return { currentProgram: m.none ? undefined : m.prog }; } } };
  const e = { r, cam: {}, post: { col: 'picture' }, sh: { c: [{ rt: 'map' }], invalidate: () => log.push(['invalidate']) }, cold: [], asked: new WeakSet(), pics: [], dirty: false, moving: false }; for (const k of ['warm', 'thaw', 'chill', 'ask', 'ahead']) e[k] = Engine.prototype[k];
  const mesh = (done, twin, live = false) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), { done }); if (twin !== undefined) { const s = new THREE.Mesh(m.geometry, { done: twin }); s.userData.live = live; m.userData.shadow = s; } return m; };
  return { e, r, log, mesh };
}
const seen = (o) => o.layers.test(new THREE.Layers()), firsts = (log) => log.filter((l) => l[0] === 'first').length;

test('a shader that is built and has had its first question lets its drawable in at once', () => {
  const { e, r, log, mesh } = rig(), m = mesh(true, true); r.properties.get(m.material); r.properties.get(m.userData.shadow.material); e.ask(true); assert.equal(firsts(log), 2); log.length = 0;
  e.warm(m); assert.ok(seen(m) && seen(m.userData.shadow)); assert.equal(e.cold.length, 0); assert.equal(e.poll, undefined);
  assert.deepEqual(log.map((l) => l[2]), ['picture', 'map'], 'each compiled for the target it is drawn into'); assert.equal(r.target, 'screen', 'and the target is as it was');
  const lost = mesh(true); lost.material.none = true; e.warm(lost); assert.ok(seen(lost), 'a material without a program (disposed) does not wait');
});

test('a new shader keeps the drawable and its twin unseen until both are built, then the shadow maps are drawn anew', () => {
  const { e, log, mesh } = rig(), m = mesh(false, false), s = m.userData.shadow; e.warm(m); assert.ok(!seen(m) && !seen(s)); assert.equal(e.cold.length, 1); assert.ok(e.poll, 'it is looked after between frames too');
  m.visible = true; assert.ok(!seen(m), 'show() cannot bring it in early: it is the layer that hides it'); e.thaw(); assert.ok(!seen(m)); m.material.done = true; e.thaw(); assert.ok(!seen(m), 'the twin is not ready yet'); assert.equal(firsts(log), 0, 'and nothing is asked of a program that is not built');
  s.material.done = true; log.length = 0; e.thaw(); assert.ok(seen(m) && seen(s)); assert.deepEqual(log.map((l) => l[0]), ['first', 'first', 'invalidate'], 'both programs have their first question before they are drawn with'); assert.equal(e.dirty, true); assert.equal(e.cold.length, 0); assert.equal(e.poll, null, 'and the watch ends');
});

test('the first question to a built program waits for the view to rest, a second at most, and is put to one drawable at a time', () => {
  const { e, log, mesh } = rig(), a = mesh(true), b = mesh(true); e.moving = true; e.warm(a); e.warm(b); assert.ok(!seen(a) && !seen(b), 'built, but never asked: three would ask in the middle of a picture'); e.thaw(); assert.ok(!seen(a) && !seen(b)); assert.equal(firsts(log), 0);
  e.moving = false; e.thaw(); assert.equal(firsts(log), 1); assert.equal(e.cold.length, 1, 'one a time'); e.thaw(); assert.ok(seen(a) && seen(b)); assert.equal(firsts(log), 2);
  const c = mesh(true); e.moving = true; e.warm(c); e.thaw(); assert.ok(!seen(c)); e.cold[0].r -= 1100; e.thaw(); assert.ok(seen(c), 'a view that never rests gets it after a second');
  const d = mesh(true); d.material = a.material; e.warm(d); assert.ok(seen(d), 'a program that has been asked is not asked again');
});

test('what moves by itself needs no new shadow maps, and nothing waits for ever', () => {
  const { e, log, mesh } = rig(), car = mesh(false, false, true); e.warm(car); car.material.done = car.userData.shadow.material.done = true; log.length = 0; e.thaw(); assert.deepEqual(log.map((l) => l[0]), ['first', 'first']); assert.ok(seen(car));
  const stuck = mesh(false); e.warm(stuck); e.thaw(); assert.ok(!seen(stuck)); e.cold[0].t -= 9000; e.thaw(); assert.ok(!seen(stuck), 'a large shader takes a graphics card on Windows ten seconds and more'); e.cold[0].t -= 40000; e.thaw(); assert.ok(seen(stuck), 'after three quarters of a minute it is shown whatever the card says'); assert.equal(e.poll, null);
});

test('after the first picture, what it did not need and is not built yet waits unseen; of a thing already seen only the shadow waits', () => {
  const { e, r, log, mesh } = rig(), far = mesh(false, false), near = mesh(true, false), done = mesh(true, true), bare = mesh(false); e.scene = { children: [far, near, done, bare, new THREE.Object3D()] }; for (const m of e.scene.children) if (m.isMesh) { r.properties.get(m.material); if (m.userData.shadow) r.properties.get(m.userData.shadow.material); }
  e.chill(); assert.equal(firsts(log), 3, 'every built program has its first question now, under the cover of the start');
  assert.ok(!seen(far) && !seen(far.userData.shadow) && !seen(bare)); assert.ok(seen(near) && !seen(near.userData.shadow), 'what the first picture showed stays'); assert.ok(seen(done) && seen(done.userData.shadow)); assert.equal(e.cold.length, 3); assert.ok(e.poll);
  near.userData.shadow.userData.maps = [true, true, true]; near.userData.shadow.material.done = true; log.length = 0; e.thaw(); assert.ok(seen(near.userData.shadow)); assert.deepEqual(log.map((l) => l[0]), ['first', 'invalidate'], 'its shadow comes into the maps'); assert.equal(e.cold.length, 2);
  far.material.done = far.userData.shadow.material.done = bare.material.done = true; e.thaw(); e.thaw(); assert.ok(seen(far) && seen(far.userData.shadow) && seen(bare)); assert.equal(e.poll, null);
  const again = rig(), m = again.mesh(true, true); again.e.scene = { children: [m] }; again.r.properties.get(m.material); again.r.properties.get(m.userData.shadow.material); again.e.chill(); assert.equal(again.e.cold.length, 0); assert.equal(again.e.poll, undefined, 'nothing to wait for on a later visit');
});

test('pictures of a drawable that are not on the card yet go there one by one while the view rests', () => {
  const { e, r, mesh } = rig(), sent = [], tex = (n, version = 1) => ({ isTexture: true, version, image: {}, n }), a = tex('a'), b = tex('b'), blank = tex('blank', 0), target = { ...tex('target'), isRenderTargetTexture: true }, m = mesh(true);
  m.material.uniforms = { uA: { value: a }, uB: { value: b }, uC: { value: blank }, uD: { value: target }, uE: { value: 3 }, uF: { value: a } }; e.ahead(m); assert.deepEqual(e.pics.map((t) => t.n), ['a', 'b'], 'each once; none that is unpainted or that the card draws itself');
  const props = new Map(); r.properties.get = (t) => { if (!props.has(t)) props.set(t, {}); return props.get(t); }; r.initTexture = (t) => { sent.push(t.n); props.get(t).__version = t.version; }; e.rest = Engine.prototype.rest; e.idle = 0;
  e.rest(1000); assert.deepEqual(sent, ['b']); e.rest(1050); assert.deepEqual(sent, ['b'], 'not in every picture'); props.set(a, { __version: 1 }); e.rest(1200); assert.deepEqual(sent, ['b'], 'one that a picture has sent meanwhile is not sent again'); assert.equal(e.pics.length, 0);
});

test('lists of vectors reach the materials as plain numbers, kept in step with the vectors that the code writes', () => {
  const m = material('', ''), sh = m.uniforms.uSH.value, near = m.uniforms.uNear.value; assert.ok(sh instanceof Float32Array && sh.length === 27); assert.ok(near instanceof Float32Array && near.length === 8); assert.equal(m.uniforms.uNearC.value.length, 6);
  assert.ok(U.uSH.value[2].isVector3, 'the vectors stay for those who write them'); U.uSH.value[2].set(1, 2, 3); U.uNear.value[1].set(4, 5, 6, 7); flatten(); assert.deepEqual([...sh.slice(6, 9)], [1, 2, 3]); assert.deepEqual([...near.slice(4)], [4, 5, 6, 7]); U.uSH.value[2].set(0, 0, 0); U.uNear.value[1].set(0, 0, 0, 0); flatten();
  const M = m.uniforms.uShM.value; assert.ok(M instanceof Float32Array && M.length === 48); assert.equal(m.uniforms.uSunDir, U.uSunDir, 'single values are still shared with U');
});

test('what waits for its shaders stays out of the water mirror as well, and keeps its place among the mirrored', async () => {
  const { Mirror, mirrored } = await import('../src/gfx/mirror.js'), seen = [];
  const cam = new THREE.PerspectiveCamera(38, 1.6, 1, 30000); cam.position.set(0, -200, 60); cam.up.set(0, 0, 1); cam.lookAt(0, 0, 20); cam.updateMatrixWorld(true);
  const cold = mirrored(new THREE.Mesh()), warm = mirrored(new THREE.Mesh()); cold.layers.disable(0); // as warm() leaves it
  const e = { vp: new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), dirty: true, scale: 1, W: 640, H: 400, dpr: 1, cam, scene: new THREE.Scene(), cold: [{ m: cold }], holes: new Set(), sky: { du: { uInv: { value: new THREE.Matrix4() }, uSunDisc: { value: new THREE.Vector3(1, 2, 3) } } },
    r: { setRenderTarget() {}, setClearColor() {}, clear() {}, render: (scene, c) => seen.push([c.layers.test(cold.layers), c.layers.test(warm.layers)]) } };
  const m = new Mirror(0.5); m.draw(e); assert.equal(seen.length, 0, 'no water in view, no mirror');
  m.aim(20); m.draw(e); assert.deepEqual(seen, [[false, true]]);
  assert.equal(cold.layers.mask, 2, 'still among the mirrored, still unseen in the picture'); assert.equal(warm.layers.mask, 3);
  e.cold.length = 0; cold.layers.enable(0); e.dirty = true; m.draw(e); assert.deepEqual(seen[1], [true, true]);
});

test('the mirror of a wet street is drawn in pieces, one for each picture, and shown when it is whole', async () => {
  const { Mirror, onStreet } = await import('../src/gfx/mirror.js'), drawn = [], scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, 1, 1000); cam.position.set(0, 0, 50); cam.lookAt(100, 0, 0); cam.updateMatrixWorld(true);
  const all = Array.from({ length: 12 }, (_, i) => { const m = onStreet(new THREE.Mesh(new THREE.BoxGeometry())); m.renderOrder = i % 3; scene.add(m); return m; }), masks = all.map((m) => m.layers.mask);
  const e = { holes: new Set(), r: { setRenderTarget() {}, setClearColor() {}, clear() { drawn.push('clear'); }, render: (s, c) => drawn.push(...all.filter((m) => c.layers.test(m.layers))) }, sky: { du: { uInv: { value: new THREE.Matrix4() }, uSunDisc: { value: new THREE.Vector3() } } }, scene, cam, cold: [], W: 8, H: 8, dpr: 1, scale: 1 };
  const m = new Mirror(0.5, true), shown = []; m.shown = (t) => shown.push(t); m.lay([0, 0, 0], [0, 0, 1]); m.draw(e); assert.equal(shown.length, 1, 'the first one is there at once'); assert.equal(drawn.length, 13);
  drawn.length = 0; const counts = []; for (let k = 0; k < 4; k++) { const n = drawn.length; m.draw(e); counts.push(drawn.length - n); assert.equal(shown.length, k < 3 ? 1 : 2); }
  assert.equal(drawn.filter((q) => q === 'clear').length, 1); assert.equal(new Set(drawn).size, 13); assert.equal(drawn.length, 13, 'each thing once'); assert.ok(Math.max(...counts) <= 5, counts.join()); assert.deepEqual(all.map((q) => q.layers.mask), masks); assert.notEqual(shown[0], shown[1]);
  m.draw(e); m.draw(e, true); assert.equal(shown.length, 3, 'a picture that must be final has all of it');
});

test('no ray into a room behind glass runs backwards', () => {
  for (const f of ['world/facadeGL.js', 'shops/shops.js', 'porches/porches.js']) assert.match(readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), /max\(min\(min\([^;]*,\s*0\.\)/, f);
});
