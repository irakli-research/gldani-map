// Buildings that the map data give a storey or two, though they are blocks: seen to be higher, so they must not fall back
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js';
const d = await board(), M = buildBuildings(d, json('blocks')), by = (w) => M.list.find((b) => b.osm === w);
test('the blocks by Jabidze street in the fifth microdistrict have their storeys', () => {
  for (const [way, floors, low, high] of [[1343585606, 10, 29, 34], [1343585608, 11, 32, 37], [106, 8, 23, 28], [1344782685, 13, 39, 44], [1343585605, 5, 15, 20], [104, 3, 9, 13], [105, 3, 9, 13], [1344782686, 3, 9, 13], [18438306, 2, 6, 9], [184912530, 2, 7, 10], [1343585594, 3, 10, 14]]) {
    const b = by(way); assert.ok(b, `${way} is there`); assert.equal(b.floors, floors, `storeys of ${way}`); assert.ok(b.h > low && b.h < high, `${way} is ${b.h.toFixed(1)} m high`);
  }
});
test('no two houses of that corner stand in each other', () => {
  const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
  const L = [1343585606, 1343585608, 106, 1344782685, 104, 105, 1344782686, 1343585605, 1343585607].map(by);
  for (let x = 600.3; x < 725; x += 0.5) for (let y = 0.2; y < 112; y += 0.5) { const n = L.filter((b) => inside(b.rings[0], x, y)); assert.ok(n.length < 2, `${n.map((b) => b.osm)} at ${x}, ${y}`); }
});
