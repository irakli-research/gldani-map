import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batch, join, joins } from '../src/gfx/batch.js';
import { geometry } from '../src/gfx/common.js';

// An engine that only makes the meshes, as Engine.add does
const engine = () => ({ add(geo, mat, o) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = o.cull; if (o.depth) m.userData.shadow = new THREE.Mesh(geo, o.depth); return m; } });
const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
const tiles = () => Array.from({ length: 60 }, (_, i) => { const x = (i % 10) * 400 - 2000, y = Math.floor(i / 10) * 400 - 1200, z = rnd() * 60; return { a: { position: [new Float32Array([x, y, z, x + 400, y, z, x + 400, y + 400, z, x, y + 400, z]), 3] }, ix: [0, 1, 2, 0, 2, 3], sphere: [x + 200, y + 200, z, 290] }; });
const cams = () => [[900, -700, 300, 0, 0, 0], [0, 0, 2500, 10, 20, 0], [-300, 200, 40, 600, 900, 10], [3000, 3000, 800, 2800, 2600, 0]].map(([x, y, z, a, b, c]) => { const cam = new THREE.PerspectiveCamera(38, 1.6, 1, 42000); cam.up.set(0, 0, 1); cam.position.set(x, y, z); cam.lookAt(a, b, c); cam.updateMatrixWorld(true); return cam; });

test('a batch draws the chunks three would draw as separate meshes, in the same order', () => {
  const parts = tiles(), [geo, chunks] = join(parts), b = batch(engine(), geo, chunks, new THREE.MeshBasicMaterial(), { depth: new THREE.MeshBasicMaterial() }), bytes = geo.index.array.BYTES_PER_ELEMENT;
  const singles = parts.map((p) => new THREE.Mesh(geometry(p.a, new Uint16Array(p.ix), p.sphere)));
  const seen = [];
  for (const cam of cams()) {
    // what three does with one mesh per chunk: cull by the bounding sphere, sort by the depth of its centre, then by the order of making
    const VP = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), F = new THREE.Frustum().setFromProjectionMatrix(VP, THREE.WebGLCoordinateSystem, cam.reversedDepth), v = new THREE.Vector4();
    const want = singles.map((m, i) => ({ i, z: v.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld).applyMatrix4(VP).z, id: m.id })).filter((q) => F.intersectsObject(singles[q.i])).sort((p, q) => (p.z !== q.z ? p.z - q.z : p.id - q.id)).map((q) => q.i);
    b.mesh.onBeforeRender(null, null, cam); const got = Array.from(b.mesh._multiDrawStarts.subarray(0, b.mesh._multiDrawCount), (s) => chunks.findIndex((c) => c.start * bytes === s));
    assert.deepEqual(got, want); seen.push(want.length);
    for (let k = 0; k < got.length; k++) assert.equal(b.mesh._multiDrawCounts[k], chunks[got[k]].count);
    const twin = b.mesh.userData.shadow; twin.onBeforeRender(null, null, cam); assert.deepEqual(Array.from(twin._multiDrawStarts.subarray(0, twin._multiDrawCount)).sort((p, q) => p - q), want.map((i) => chunks[i].start * bytes).sort((p, q) => p - q), 'the shadow twin draws the same chunks');
  }
  assert.ok(seen.some((n) => n > 1 && n < parts.length), `some view holds a part of the chunks: ${seen}`);
  assert.ok(b.mesh.isBatchedMesh && b.mesh._colorsTexture === null && b.mesh.frustumCulled === false);
});

test('a hidden chunk is left out', () => {
  const e = engine(), [geo, chunks] = join(tiles()), b = batch(e, geo, chunks, new THREE.MeshBasicMaterial()), cam = cams()[1]; b.mesh.onBeforeRender(null, null, cam); const n = b.mesh._multiDrawCount, first = b.mesh._multiDrawStarts[0];
  b.show(chunks.findIndex((c) => c.start * geo.index.array.BYTES_PER_ELEMENT === first), false); b.mesh.onBeforeRender(null, null, cam); assert.equal(b.mesh._multiDrawCount, n - 1); assert.ok(!Array.from(b.mesh._multiDrawStarts.subarray(0, n - 1)).includes(first));
});

test('joined chunks keep their vertices and triangles, with indices as narrow as they can be', () => {
  const parts = tiles(), [geo, chunks] = join(parts); assert.equal(geo.attributes.position.count, 240); assert.ok(geo.index.array instanceof Uint16Array); assert.equal(geo.index.count, 360);
  chunks.forEach((c, i) => { const ix = geo.index.array.subarray(c.start, c.start + c.count), p = geo.attributes.position.array; assert.equal(c.count, 6); for (let k = 0; k < 6; k++) for (let q = 0; q < 3; q++) assert.equal(p[ix[k] * 3 + q], parts[i].a.position[0][parts[i].ix[k] * 3 + q]); });
  const big = Array.from({ length: 3 }, () => ({ a: { position: [new Float32Array(30000 * 3), 3] }, ix: [0, 1, 2], sphere: [0, 0, 0, 1] })), g = joins(big); assert.deepEqual(g.map(([q, c]) => [q.attributes.position.count, c.length, q.index.array.constructor.name]), [[60000, 2, 'Uint16Array'], [30000, 1, 'Uint16Array']]);
  const [huge] = join(big); assert.ok(huge.index.array instanceof Uint32Array); assert.deepEqual(Array.from(huge.index.array), [0, 1, 2, 30000, 30001, 30002, 60000, 60001, 60002]);
});
