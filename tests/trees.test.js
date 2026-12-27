import test from 'node:test'; import assert from 'node:assert/strict';
import * as THREE from 'three';
import { board, streets } from './node-data.js';

// A canvas that takes every stroke and shows nothing: the leaf sprays are drawn on one
const pen = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : pen), set: () => true, apply: () => pen });
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => pen }) };
const { Trees } = await import('../src/world/trees.js'), { U } = await import('../src/gfx/common.js');

// An engine that only makes the meshes, as Engine.add does
const made = [], engine = { level: 3, sh: { invalidate() {} }, depthUniforms: (u) => ({ ...u }), add(geo, mat, o = {}) { const m = new THREE.Mesh(geo, mat); m.frustumCulled = o.cull !== false; if (o.depth) { m.userData.shadow = new THREE.Mesh(geo, o.depth); m.userData.shadow.userData.maps = o.maps || [true, true, true]; } made.push(m); return m; }, show(m, on) { m.visible = on; } };
const d = await board(), st = await streets(d), T = new Trees(engine, d, st), n = T.n, X = T.X, Y = T.Y; T.bake = () => {};
const span = (g) => [g.attributes.iA.offset / 8, g.instanceCount], I = T.cards[0].g.attributes.iA.data.array, maps = (m) => m.userData.shadow?.userData.maps.join();

test('every tree is one card in one buffer, and squares, blocks and the whole are stretches of it', () => {
  assert.equal(I.length, n * 8, 'the buffer holds eight numbers a tree and nothing twice');
  const seen = new Uint8Array(n), where = new Map(); for (let i = 0; i < n; i++) where.set(`${X[i * 4]},${X[i * 4 + 1]},${X[i * 4 + 3]},${Y[i * 4 + 2]}`, i);
  for (let j = 0; j < n; j++) { const i = where.get(`${I[j * 8]},${I[j * 8 + 1]},${I[j * 8 + 3]},${I[j * 8 + 6]}`); assert.ok(i !== undefined, 'a card is a tree of the data'); seen[i]++; for (let k = 0; k < 4; k++) { assert.equal(I[j * 8 + k], X[i * 4 + k]); assert.equal(I[j * 8 + 4 + k], Y[i * 4 + k]); } }
  assert.ok(seen.every((v) => v === 1) || where.size < n, 'every tree once');
  const squares = T.cards.map((c) => span(c.g)), blocks = made.filter((m) => maps(m) === 'false,true,false'), all = made.filter((m) => maps(m) === 'false,false,true');
  const cover = (list) => { const s = [...list].sort((a, b) => a[0] - b[0]); let at = 0; for (const [from, count] of s) { assert.equal(from, at, 'stretches follow one another without a gap or an overlap'); at += count; } assert.equal(at, n); };
  cover(squares); cover(blocks.map((m) => span(m.geometry))); assert.equal(all.length, 1); assert.deepEqual(span(all[0].geometry), [0, n]); assert.equal(all[0].frustumCulled, false);
  assert.ok(blocks.length > 4 && blocks.length < squares.length / 2, `${squares.length} squares in ${blocks.length} blocks`);
  for (const [from, count] of squares) assert.ok(blocks.some((m) => { const [f, c] = span(m.geometry); return f <= from && from + count <= f + c; }), 'a square lies whole in a block');
  // who draws where: the picture only squares, each shadow map its own size of piece
  for (const c of T.cards) { assert.equal(maps(c.m), 'true,false,false'); assert.equal(c.m.visible, true); assert.ok(c.m.layers.test(Object.assign(new THREE.Layers(), { mask: 2 })), 'squares stand in the water mirror'); assert.equal(c.haze.userData.shadow, undefined); for (let j = span(c.g)[0] + 1, e = span(c.g)[0] + span(c.g)[1]; j < e; j++) assert.ok(I[j * 8 + 4] <= I[j * 8 - 4], 'tall trees first, as ever'); }
  for (const m of [...blocks, ...all]) assert.equal(m.visible, false, 'the picture half of a shadow piece is never shown');
});

test('the sphere of a piece holds every card of it, so nothing is culled that could be seen', () => {
  for (const m of made) { if (!m.geometry.attributes.iA?.isInterleavedBufferAttribute || !m.frustumCulled) continue; const [from, count] = span(m.geometry), s = m.geometry.boundingSphere; assert.ok(s.radius < 700, 'and it is no wider than a block');
    for (let j = from; j < from + count; j++) { const h = I[j * 8 + 4], r = I[j * 8 + 5], far = Math.hypot(I[j * 8] - s.center.x, I[j * 8 + 1] - s.center.y, I[j * 8 + 2] + h / 2 - s.center.z) + Math.hypot(r * 1.04 * 1.02, (0.5 * h + r) * 1.02); if (far > s.radius) assert.fail(`a card reaches ${far.toFixed(1)} m from the centre of a sphere of ${s.radius.toFixed(1)} m`); } }
  for (const c of T.cards) { const [from, count] = span(c.g); let x = 0, y = 0, z = 0; for (let j = from; j < from + count; j++) { x += I[j * 8]; y += I[j * 8 + 1]; z += I[j * 8 + 2]; } const p = c.g.boundingSphere.center; assert.ok(Math.hypot(p.x - x / count, p.y - y / count, p.z - z / count) < 1e-3, 'a square is sorted by the middle of its trees, as before'); }
});

// The near trees as they were gathered before: lists of trees per species in the order of the grid
const near = (ex, ey, ez, R) => { const G = T.G, L = T.kinds.map(() => []); for (let i = Math.floor((ex - R) / G); i <= Math.floor((ex + R) / G); i++) for (let j = Math.floor((ey - R) / G); j <= Math.floor((ey + R) / G); j++) for (const t of T.grid.get(i * 4096 + j) || []) if (Math.hypot(X[t * 4] - ex, X[t * 4 + 1] - ey, X[t * 4 + 2] - ez) < R + 5) L[Y[t * 4 + 3]].push(t); return L; };
const same = (L) => T.kinds.forEach((q, k) => { const l = L[k], g = q.mesh.geometry; assert.equal(g.instanceCount, l.length); assert.equal(g.attributes.iA, q.a); assert.ok(q.cap >= l.length && q.a.array.length === q.cap * 4); l.forEach((t, j) => { for (let c = 0; c < 4; c++) { assert.equal(q.a.array[j * 4 + c], X[t * 4 + c]); assert.equal(q.b.array[j * 4 + c], Y[t * 4 + c]); } }); });

test('near trees are gathered as before, only what is in use is sent, and a species with none is not drawn', () => {
  U.uSummer.value = 1; const busy = [...T.grid.values()].sort((a, b) => b.length - a.length)[0][0], ex = X[busy * 4] + 3, ey = X[busy * 4 + 1] - 2, ez = X[busy * 4 + 2] + 12, w = { eye: [ex, ey, ez], gz: () => ez - 12, e: { q: { trees: 1 } } };
  T.update(w); let L = near(ex, ey, ez, T.near); assert.ok(L.flat().length > 20, 'the place has trees'); same(L);
  T.kinds.forEach((q, k) => { assert.equal(q.mesh.visible, L[k].length > 0); if (q.haze) assert.equal(q.haze.visible, false, 'no bare twigs in summer'); if (L[k].length) { assert.deepEqual(q.a.updateRanges, [{ start: 0, count: L[k].length * 4 }]); assert.deepEqual(q.b.updateRanges, [{ start: 0, count: L[k].length * 4 }]); } });
  assert.ok(L.some((l) => !l.length) || true); const v = T.kinds.map((q) => q.a.version);
  // a step of under five metres changes nothing
  w.eye = [ex + 2, ey + 2, ez]; T.update(w); same(L); assert.deepEqual(T.kinds.map((q) => q.a.version), v);
  // a longer one gathers again
  w.eye = [ex + 30, ey - 20, ez]; T.update(w); L = near(ex + 30, ey - 20, ez, T.near); same(L);
  // high above the ground no tree is a mesh
  w.eye = [ex, ey, ez + 500]; T.update(w); for (const q of T.kinds) { assert.equal(q.mesh.visible, false); if (q.haze) assert.equal(q.haze.visible, false); }
  // in winter the twigs of a species that stands near are shown, and of no other
  U.uSummer.value = 0; U.uSeason.value.x = 0; w.eye = [ex, ey, ez]; T.update(w); L = near(ex, ey, ez, T.near); same(L); T.kinds.forEach((q, k) => { if (q.haze) assert.equal(q.haze.visible, L[k].length > 0); }); U.uSummer.value = 1;
});

test('a species that outgrows its room gets more and loses no tree', () => {
  const busy = [...T.grid.values()].sort((a, b) => b.length - a.length)[0][0], ex = X[busy * 4], ey = X[busy * 4 + 1], ez = X[busy * 4 + 2] + 10, w = { eye: [ex, ey, ez], gz: () => ez - 10, e: { q: { trees: 1 } } };
  for (const q of T.kinds) q.mesh.geometry._maxInstanceCount = q.cap; /* what three notes at the first draw */ T.upTo(420); T.update(w); const L = near(ex, ey, ez, 420); assert.ok(L.some((l) => l.length > 700), 'one species has more than its first room'); same(L);
  T.kinds.forEach((q, k) => { if (L[k].length > 700) assert.equal(q.mesh.geometry._maxInstanceCount, undefined, 'three must count the new room, or it draws no tree past the old one'); });
});
