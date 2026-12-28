import test from 'node:test'; import assert from 'node:assert/strict';
import { perInstance, shaders } from '../src/world/own.js';
import { LOOSE } from '../src/rows/index.js';

test('every fragment shader of a building with a model of its own can share its material', () => {
  const { solid, glass } = shaders(); assert.ok(solid.length >= 3 && glass.length >= 1);
  for (const fs of solid) {
    const t = perInstance(fs), name = fs.slice(0, 90).replace(/\s+/g, ' ');
    assert.ok(t, `A fragment shader declares uMe or uTint in a way that own.js cannot turn into per-instance values: "${name}...". Declare them exactly as the others do: "uniform float uSel, uHov, uMe, uDim;" and "uniform vec4 uTint;" (uMe alone in "uniform float uMe;" works too). Until then each building with this shader gets a material of its own, which is slow.`);
    assert.ok(!/\buniform\b[^;]*\b(uMe|uTint)\b/.test(t), 'no uniform of that name is left'); assert.ok(t.includes('#define uMe vMe') && t.includes('#define uTint vTint') && t.includes('flat in float vMe; flat in vec4 vTint;'));
    assert.equal((t.match(/\buniform\b/g) || []).length, (fs.match(/\buniform\b/g) || []).length - (/\buniform\s+vec4\s+uTint\s*;/.test(fs) ? 1 : 0), 'the other uniforms stay');
    assert.ok(/\buSel\b/.test(t) && /\buDim\b/.test(t), 'selection and dimming stay uniforms');
  }
  for (const fs of glass) assert.ok(!/\b(uMe|uTint)\b/.test(fs), 'glass needs nothing per building, so one material serves all');
});

test('a declaration that is not known keeps the building on a material of its own', () => {
  assert.equal(perInstance('uniform highp float uMe; void main(){}'), null); assert.equal(perInstance('uniform vec3 uTint; void main(){}'), null);
  assert.ok(perInstance('uniform float uMe; uniform vec4 uTint; void main(){}').endsWith('  void main(){}'));
  assert.ok(perInstance('uniform float uA, uMe;\nuniform vec4 uTint, uB; void main(){}').includes('uniform float uA;\nuniform vec4 uB; void main(){}'));
});

test('the vertex shader of the kit can read a building from a table, so that the buildings of a look are one piece of drawing', async () => {
  const { TABLE_VS } = await import('../src/world/own.js'), { KIT_VS } = await import('../src/world/kit.js');
  assert.ok(TABLE_VS, 'own.js looks for "in vec4 aN, iA, iB, iE;" and "void main(){" in KIT_VS of kit.js. If they are worded otherwise each building is drawn by itself again, which is slow: keep the wording or teach TABLE_VS in own.js the new one.');
  assert.ok(!/\bin\s+vec4[^;]*\biA\b/.test(TABLE_VS) && !/\bin\s[^;]*\b(iB|iE|iT|iM)\b/.test(TABLE_VS), 'nothing comes per instance any more');
  assert.ok(TABLE_VS.includes('texelFetch(uOwn,ivec2(0,row),0)') && TABLE_VS.includes('flat out vec4 vTint; flat out float vMe;') && TABLE_VS.includes('in vec4 aN;'));
  // all that the kit's own shader computes is still there, after the row is read
  const body = KIT_VS.slice(KIT_VS.indexOf('void main(){') + 12); assert.ok(TABLE_VS.endsWith(body));
  // rows 0..254 come back from the signed byte that carries them
  for (let row = 0; row < 255; row++) { const byte = new Int8Array([row - 127])[0], w = Math.fround(Math.max(byte / 127, -1)); assert.equal(Math.trunc(Math.fround(Math.fround(w * 127) + 127.5)), row); }
});

// The buildings themselves, made as the world makes them, by an engine that only makes the meshes
import * as THREE from 'three'; import { board, json } from './node-data.js';
const pen = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : pen), set: () => true, apply: () => pen });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => pen }) };
const { buildBuildings } = await import('../src/world/buildings.js'), { Own } = await import('../src/world/own.js');
const d = await board(), model = buildBuildings(d, json('blocks')), made = [];
const engine = { quiet: false, sh: { invalidate() {} }, depthUniforms: (u) => ({ ...u }), add(geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat); m.renderOrder = o.order || 0; m.frustumCulled = o.cull !== false; if (o.depth) m.userData.shadow = new THREE.Mesh(geo, o.depth); made.push(m); return m; }, show(m, on) { m.visible = on; } };
const city = { u: { uDim: { value: 0 }, uYear: { value: 1e4 } }, paintData: new Uint8Array(256 * Math.ceil(model.list.length / 256) * 4) }, O = new Own(engine, city, model.list, d.ground), solids = made.filter((m) => m.renderOrder >= 1 && m.renderOrder < 2);
const shown = (q) => q.piece.mesh.userData.batch.on[q.i] === 1, row = (q) => Array.from(q.G.data.subarray(q.row * 12, q.row * 12 + 12));

test('the buildings of a look are drawn together: far fewer pieces of drawing than buildings', () => {
  assert.ok(O.all.length > 100 && O.all.every((q) => q.G && q.piece), 'every building sits in a table'); assert.ok(solids.every((m) => m.isBatchedMesh && m.userData.shadow.isBatchedMesh && !m.frustumCulled));
  assert.ok(solids.length * 4 < O.all.length, `${O.all.length} buildings in ${solids.length} pieces of drawing`); assert.equal(O.all.length, solids.reduce((s, m) => s + m.userData.batch.n, 0));
  for (const G of O.tables) { assert.ok(G.of.length <= 255); assert.equal(G.tex.image.width, 3); assert.equal(G.tex.image.height, G.of.length); assert.equal(G.mat.uniforms.uOwn.value, G.tex); assert.equal(G.dep.uniforms.uOwn.value, G.tex); assert.equal(G.mat.uniforms.uDim, city.u.uDim); }
  for (const m of solids) assert.ok(m.geometry.index.array instanceof Uint16Array || m.userData.batch.n === 1, 'short indices, as each building had them');
});

test('every vertex names the row of its building, and the row holds its place, paint and number', () => {
  for (const q of O.all) { const B = q.piece.mesh.userData.batch, g = q.piece.mesh.geometry, ix = g.index.array, N = g.attributes.aN.array, from = B.start[q.i] / ix.BYTES_PER_ELEMENT; assert.ok(B.count[q.i] > 0);
    for (let j = from; j < from + B.count[q.i]; j += 7) assert.equal(N[ix[j] * 4 + 3] + 127, q.row); // every seventh corner is enough to find a slip
    assert.deepEqual(row(q), [...q.A, 0, 0, 0, 0, q.b.id, 0, 0, 0]); const s = B.c.subarray(q.i * 4, q.i * 4 + 4); assert.ok(Math.hypot(s[0] - q.A[0], s[1] - q.A[1]) < s[3] + 200 && s[3] >= 1, 'culled by the sphere it always had'); }
});

test('what touches is drawn in the order it was made, as when each building had a material of its own', () => {
  const turn = (q) => q.piece.mesh.renderOrder * 1e6 + q.i / 1e3, hit = (a, b) => a[0] < b[3] && b[0] < a[3] && a[1] < b[4] && b[1] < a[4] && a[2] < b[5] && b[2] < a[5]; let pairs = 0;
  assert.equal(O.boxes.length, O.all.length); for (let j = 0; j < O.all.length; j++) for (let i = 0; O.all[j].b.id >= 0 && i < j; i++) if (hit(O.boxes[i].box, O.boxes[j].box)) { pairs++; if (!(turn(O.all[i]) < turn(O.all[j]))) assert.fail(`building ${i} was made before ${j} and touches it, but is drawn after it`); }
  assert.equal(O.all.filter((q) => q.b.id < 0).length, LOOSE.length); // the road signs hang free over the streets, long boxes with no wall in them
  assert.ok(pairs > 20, 'there are neighbours to speak of'); for (const m of solids) assert.equal(m.userData.sorted, false, 'and within a piece the order is the order of making');
  // the walls of the town (order 1) come first and nothing else lies between 1 and 2
  assert.ok(solids.every((m) => m.renderOrder >= 1 && m.renderOrder < 1.1));
});

test('paint, year and market hours reach the table and the piece, and only when they change', () => {
  const eye = [0, 0, 500], q = O.all.find((x) => !x.day && x.b.h > 4), v = () => O.tables.map((G) => G.tex.version); O.open = true; O.update(eye); const v0 = v(); O.update(eye); assert.deepEqual(v(), v0, 'a still town sends nothing');
  assert.ok(O.all.every(shown));
  // paint
  city.paintData.set([255, 128, 0, 51], q.b.id * 4); O.update(eye); assert.deepEqual(row(q).slice(4, 8), [1, 128 / 255, 0, 51 / 255].map(Math.fround)); { const mine = new Set(O.all.filter((x) => x.b === q.b && x.G).map((x) => O.tables.indexOf(x.G))); v().forEach((x, i) => assert.equal(x !== v0[i], mine.has(i), 'only the tables that hold this building are sent again')); } city.paintData.fill(0); O.update(eye); assert.deepEqual(row(q).slice(4, 8), [0, 0, 0, 0]);
  // the year before it was built it is gone, half a year after it stands half sunk
  q.b.yr = 1975; city.u.uYear.value = q.b.yr - 1; O.update(eye); assert.equal(shown(q), false); city.u.uYear.value = q.b.yr + 0.45; O.update(eye); assert.equal(shown(q), true); assert.ok(row(q)[2] < q.z - 0.2 && Math.abs(row(q)[2] - (q.z - 0.5 * (q.b.h + 1))) < 0.01, 'half way up'); assert.equal(q.A[2], row(q)[2]);
  city.u.uYear.value = 1e4; O.update(eye); assert.equal(row(q)[2], Math.fround(q.z)); assert.ok(O.all.every(shown)); delete q.b.yr;
  // stalls are out by day only
  const stall = O.all.find((x) => x.day); if (stall) { O.open = false; O.update(eye); assert.equal(shown(stall), false); assert.equal(shown(q), true); O.open = true; O.update(eye); assert.equal(shown(stall), true); }
});
