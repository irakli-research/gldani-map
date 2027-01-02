// The worn edges of the old blocks: strips of tin along every free edge, few triangles, and the same words for their colours near and far
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { STYLE } from '../src/world/facade.js'; import { LOOKS } from '../src/world/looks.js'; import { OLD, RIM, STRIP, WORN } from '../src/world/wornGL.js'; import { WALL_FS } from '../src/world/facadeGL.js'; import { REACH, Rims, strip } from '../src/world/rims.js'; import { relight } from '../src/path/shaders.js';
const d = await board(), M = buildBuildings(d, json('blocks')), rows = M.inst.rim, by = new Map(); for (const r of rows) by.has(r[10]) ? by.get(r[10]).push(r) : by.set(r[10], [r]);

test('the strips lie end to end along the whole upper edge of every old block that carries tin', () => {
  let blocks = 0; for (const b of M.list) {
    const L = by.get(b.id); if (!L) continue; blocks++; assert.ok(OLD.includes(b.style) && b.style !== STYLE.tower, `${b.osm}: style ${b.style}`); const top = LOOKS[b.osm]?.top; assert.ok(!top || top === 'plain', `${b.osm}: battlements carry no tin`);
    let round = 0; for (const r of b.rings) r.forEach((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 0.4) round += l; }); const sum = L.reduce((s, r) => s + r[4], 0); assert.ok(Math.abs(sum - round) < 1e-3 * round + 0.01, `${b.osm}: ${sum} of ${round} m`);
    for (const r of L) { assert.ok(Math.abs(r[2] - b.zt) < 1e-6 && r[4] > 0.39 && r[4] < STRIP * 1.51 && r[5] + r[4] < r[6] + 1e-6, `${b.osm}: ${r}`); for (const m of [r[7], r[8]]) assert.ok(m === 9 || Math.abs(m) < 1.6); }
  }
  assert.ok(blocks > 220 && rows.length > 15000 && rows.length < 26000, `${blocks} blocks, ${rows.length} strips`);
});

test('they are one draw call and stay light wherever the eye is', () => {
  const made = [], e = { add: (g, m, o) => { made.push({ g, m, o }); return { visible: true }; }, show: (m, on) => { m.visible = on; } }, R = new Rims(e, rows, {}); assert.equal(made.length, 1); assert.ok(!made[0].o.depth, 'no shadow of their own'); assert.ok(strip().ix.length / 3 <= 16);
  let most = 0; for (let i = 0; i < M.list.length; i += 7) { const b = M.list[i]; R.update([b.cx, b.cy, b.zt + 20]); most = Math.max(most, made[0].g.instanceCount * R.tris); } assert.ok(most > 4000 && most < 90000, `${most} triangles at most`);
  const r = rows[0]; R.update([r[0], r[1], r[2] + 5]); const n = made[0].g.instanceCount, A = made[0].g.attributes.iA.array; let near = 0, got = 0; for (const q of rows) if (Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2] - 5) < REACH) near++; for (let i = 0; i < n; i++) if (Math.hypot(A[i * 4] - r[0], A[i * 4 + 1] - r[1], A[i * 4 + 2] - r[2] - 5) < REACH) got++; assert.equal(got, near);
  R.update([1e5, 0, 0]); assert.equal(made[0].g.instanceCount, 0); assert.ok(relight(made[0].m.fragmentShader), 'the render can light them too'); assert.ok(made[0].m.vertexShader.includes(RIM) && WALL_FS.includes(RIM), 'the same colours near and far');
});

test('the wear is worked out without a further picture, and never with a hole in the wall', () => {
  assert.ok(!/texture|texelFetch|noise\(|discard/.test(WORN)); assert.ok(!/discard/.test(WALL_FS)); const city = readFileSync(new URL('../src/world/city.js', import.meta.url), 'utf8'); assert.ok(city.includes('this.rims.update(eye, k)'));
});

test('the tree of the render gets no strips', () => assert.equal(buildBuildings(d, json('blocks'), undefined, true).inst.rim.length, 0));
