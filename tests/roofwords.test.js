// Words painted on the roofs of two blocks
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE } from '../src/rows/index.js'; import { ROOFTEXT, ROOFWORDS } from '../src/rows/roofwords.js'; import { HUTS } from '../src/world/looks.js';
const d = await board(), model = buildBuildings(d, json('blocks'));
test('every stroke lies on the roof of its block, clear of the stair houses, and no web address is written', () => {
  for (const [i, { osm, at, z, strokes, text }] of ROOFTEXT.entries()) {
    const b = model.list.find((q) => q.osm === osm); assert.ok(Math.abs(b.zr - z) < 0.02, `${text}: roof at ${b.zr}`); assert.deepEqual(b.huts, HUTS[osm]); assert.ok(!/www|\.com/i.test(text));
    for (const s of strokes) for (let j = 0; j + 1 < s.length; j += 2) { const [x, y] = [s[j], s[j + 1]]; assert.equal(model.grid.at(x, y)?.osm, osm, `${text} ${x} ${y}`); assert.ok(b.huts.every(([u, v]) => Math.abs(u - x) > 3.5 || Math.abs(v - y) > 1.5), `${text} ${x} ${y} under a stair house`); }
    const [X, Y, make, far] = ROOFWORDS[i], { k } = make((u, v) => d.ground(X + u, Y + v)); assert.equal(LOOSE.filter((q) => q[0] === X && q[1] === Y).length, 1); for (let j = 0; j < k.p.length; j += 3) { assert.ok(Math.hypot(k.p[j], k.p[j + 1]) < far); assert.ok(Math.abs(k.p[j + 2] - z) < 0.1); } assert.equal(at[2], far);
  }
});
