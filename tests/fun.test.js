// The amusement park between the avenues: places read off one aerial photograph that was only looked at.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js'; import { loadWalks } from '../src/data.js'; import { Walks } from '../src/crowd/walks.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { clear } from '../src/solo/place.js'; import { buildBuildings } from '../src/world/buildings.js';
import { BARS, LAMPS, TREES, under } from '../src/rows/funplace.js'; import { TRACK } from '../src/rows/funeast.js'; import { outside, strolls, taken } from '../src/rows/funwalks.js';

const d = await board(), st = avenue(kerbs(clear(await streets(d)))), M = buildBuildings(d, json('blocks'));
test('no tree or lamp stands in the pool, in a ride or in a house', () => {
  for (const [x, y] of [...TREES, ...LAMPS]) { assert.ok(!taken(x, y), `${x}, ${y}`); assert.ok(!M.grid.at(x, y), `${x}, ${y} in a house`); }
});
test('nobody walks through the pool, the rides, the coaster or the fences, and its paths are joined to the pavements', async () => {
  const W = new Walks(await loadWalks(), d.meta), was = W.ways.length; strolls(W); const bad = new Set(); for (const w of W.around(0, -130, 110)) for (let s = 0; s < w.len; s += 0.5) for (const e of [-1, 1]) { const q = W.spot(w, s, e, 0, {}), f = w.k < 2 ? outside(q.x, q.y) : null; if (taken(q.x, q.y) || (f != null && f < 0 && f > -2)) bad.add(`${w.i}: ${q.x.toFixed(0)}, ${q.y.toFixed(0)}`); } assert.ok(bad.size < 3, [...bad].join(' | '));
  const seen = new Set([W.near(-1.2, -153).w]), todo = [...seen]; while (todo.length) { const w = todo.pop(); for (const n of [w.a, w.b]) for (const q of W.nodes[n].ways) if (!seen.has(q)) { seen.add(q); todo.push(q); } } assert.ok(seen.has(W.near(31, -161).w) && W.ways.length > was);
});
test('no parked car stands on its paths, and its fence stays off the road', () => {
  for (let i = 0; i < st.c_a.length; i++) { const [x, y] = [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]; assert.ok(!(x > -57 && x < 20 && y > -200 && y < -100) || !under(x, y) || under(x, y) === 'asphalt', `${x}, ${y}`); }
  const kerb = (y) => 43.2 + 0.5064 * (y + 141.4); for (const [x, y] of [...BARS[0], ...BARS[2], ...TRACK.slice(4, 9)]) assert.ok(x < kerb(y) + 0.2, `${x}, ${y}`);
});
