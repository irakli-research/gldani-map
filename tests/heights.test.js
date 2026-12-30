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
test('blocks elsewhere that the map had as low houses have their storeys, and the other way round', () => {
  for (const [way, floors, high] of [[1247791910, 12, 41.5], [1334576196, 13, 44.5], [880304569, 8, 28.5], [1351917866, 8, 28.5], [1351917865, 8, 28.5], [1062295686, 7, 27.5], [836413563, 8, 28], [1073373827, 9, 31.5], [1073373828, 5, 19], [1342982832, 7, 25.5], [1343856472, 10, 35.5], [1213880793, 9, 32], [476042085, 12, 40.5], [1213808184, 12, 41.5], [1342983193, 13, 44.5], [1213609613, 8, 28], [1222606911, 16, 53], [1071336227, 18, 60], [64220094, 9, 30], [64220095, 9, 30], [184342111, 9, 30], [292573640, 5, 19], [1212682382, 2, 8], [1222941796, 1, 4.5], [1343585564, 1, 4]]) {
    const b = by(way); assert.ok(b, `${way} is there`); assert.equal(b.floors, floors, `storeys of ${way}`); assert.ok(Math.abs(b.h - high) < 2.2, `${way} is ${b.h.toFixed(1)} m high, not ${high}`);
  }
});
test('raw frames are building sites and small houses are no housing blocks', () => {
  for (const way of [1343570510, 1334576194, 1334576195, 1344880873, 1342982957]) assert.equal(by(way).kind, 12, `${way} is a site`);
  for (const way of [1243550643, 1222941796, 1222941797, 1073373825, 1343585564, 127758124, 1336513869]) { assert.equal(by(way).kind, 0, `${way} is no block`); assert.ok(!json('blocks')[way]?.people, `nobody is counted in ${way}`); }
  assert.equal(by(1212682382).kind, 5, 'the new kindergarten'); assert.equal(by(1343570510).floors, 10);
});
test('a storey of the old blocks is three metres high, one of the new blocks a little more', () => {
  // measured on 60 walls of seven photographs taken from the roof of a tower in autumn 2025
  for (const [way, floors, high] of [[1213880790, 14, 49], [1213880792, 10, 34], [1342982880, 14, 47.5], [1241987474, 12, 42], [1047831034, 16, 53.5], [1047831035, 18, 59.5], [1343856405, 11, 37.5], [188511479, 9, 30], [292695071, 9, 30], [187776660, 17, 53]]) {
    const b = by(way); assert.ok(b, `${way} is there`); assert.equal(b.floors, floors, `storeys of ${way}`); assert.ok(Math.abs(b.h - high) < 2.2, `${way} is ${b.h.toFixed(1)} m high, not ${high}`);
  }
  const L = M.list.filter((b) => b.kind === 1 && b.floors === 9).map((b) => b.h).sort((a, b) => a - b); assert.ok(Math.abs(L[L.length >> 1] - 30) < 0.7, `nine storeys are ${L[L.length >> 1]} m`);
});
