import test from 'node:test'; import assert from 'node:assert/strict';
import { board } from './node-data.js'; import { LOOKS } from '../src/world/looks.js'; import { TONES } from '../src/world/tones.js'; import { CELL, STYLE, planWall, styleOf } from '../src/world/facade.js';

const d = await board(), ways = new Map([...d.bin.b_osm].map((w, i) => [w, i])), KEYS = new Set(['open', 'round', 'nb', 's', 'c', 'r', 'a', 'b', 'd', '+x', '-x', '+y', '-y', 'long', 'end', 'rows', 'bal', 'fr', 'crown', 'top', 'shops', 'roof', 'rise', 'bay', 'attic', 'stilts', 'lay']), ONE = /^#\d+$/; // #n: one single wall, by the number of its edge
test('every front that was seen belongs to a building of the map and is written in terms the drawing knows', () => {
  assert.ok(Object.keys(LOOKS).length > 100);
  for (const [w, l] of Object.entries(LOOKS)) {
    assert.ok(ways.has(+w), `no building ${w}`); assert.ok(!('s' in l) || l.s in STYLE, `${w} ${l.s}`); for (const k of Object.keys(l)) assert.ok(KEYS.has(k) || ONE.test(k), `${w} ${k}`);
    for (const k of ['c', 'r', 'a', 'b', 'd']) assert.ok(!l[k] || /^#[0-9a-f]{6}$/.test(l[k]), `${w} ${k} ${l[k]}`); if ('lay' in l) assert.ok(Number.isInteger(l.lay) && l.lay > 1 && l.lay < 13, `${w} lay`); if (l.bal) assert.ok(/^#[0-9a-f]{6}$/.test(l.bal[0]) && Math.abs(l.bal[1]) <= 1, w);
    for (const p of [l['+x'], l['-x'], l['+y'], l['-y'], l.long, l.end, l.round, ...Object.keys(l).filter((k) => ONE.test(k)).map((k) => l[k]), ...(l.rows || []).map((q) => q[2])]) if (typeof p === 'string') assert.match(p.replace('=', ''), /^([xwsblgithcWpruvTkqfnPeoG][0-7]?)( [xwsblgithcWpruvTkqfnPeoG][0-7]?)*$/, w);
    for (const n of [1, 2, 3]) if (JSON.stringify(l).match(new RegExp(`"[^"#]*[a-zA-Z]${n}[ "]`))) assert.ok(l[' abd'[n]] || n === 1, `${w} has no paint ${n}`);
  }
});
test('the colours read from the air belong to blocks of the map that have no colour of their own yet, and none is far from what was seen', () => {
  assert.ok(Object.keys(TONES).length > 150);
  for (const [w, c] of Object.entries(TONES)) { assert.ok(ways.has(+w), `no building ${w}`); assert.match(c, /^#[0-9a-f]{6}$/); assert.equal(d.bin.b_kind[ways.get(+w)], 1, w); assert.ok(!LOOKS[w]?.c, `${w} has a colour from a photograph`); const g = parseInt(c.slice(3, 5), 16); assert.ok(g > 140 && g < 240, `${w} ${c}`); }
});
test('a pattern falls on the bays as it was written, and floors that differ keep their own', () => {
  const b = (osm, floors) => ({ id: 7, osm, kind: 1, floors, area: 600 }), wall = (n) => ({ L: 34, i: 0, long: 1, n, doors: [], street: false }), at = (p, f, k) => p.cells[(f * p.nb + k) * 4];
  const id = 933972521, st = styleOf(b(id, 9), null, 1), front = planWall(b(id, 9), st, wall([0, 1]), 9); assert.equal(st, STYLE.modern);
  assert.equal(at(front, 0, 0), CELL.blank | (1 << 5)); assert.equal(at(front, 0, 1), CELL.curtain | (1 << 5)); assert.equal(at(front, 5, 0) & 31, CELL.balc); assert.equal(at(front, 5, 1), CELL.win | (1 << 5)); assert.ok(front.balc.length > 20);
  const side = planWall(b(830709657, 9), st, wall([-1, 0]), 9); assert.deepEqual(Array.from({ length: side.nb }, (_, k) => at(side, 6, k)), [0, 0, 0, 0, CELL.win | (1 << 5), ...[1, 1, 1, 1].map((q) => CELL.blank | (q << 5)), 0], 'the blank end wall with its dark band and one row of windows');
});
