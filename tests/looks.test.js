import test from 'node:test'; import assert from 'node:assert/strict';
import { board } from './node-data.js'; import { LOOKS } from '../src/world/looks.js'; import { CELL, STYLE, planWall, styleOf } from '../src/world/facade.js';

const d = await board(), ways = new Map([...d.bin.b_osm].map((w, i) => [w, i])), KEYS = new Set(['s', 'c', 'r', 'a', 'b', 'd', '+x', '-x', '+y', '-y', 'long', 'end', 'rows', 'bal', 'fr', 'crown', 'top', 'shops', 'roof', 'rise', 'bay']);
test('every front that was seen belongs to a building of the map and is written in terms the drawing knows', () => {
  assert.ok(Object.keys(LOOKS).length > 130);
  for (const [w, l] of Object.entries(LOOKS)) {
    assert.ok(ways.has(+w), `no building ${w}`); assert.ok(!('s' in l) || l.s in STYLE, `${w} ${l.s}`); for (const k of Object.keys(l)) assert.ok(KEYS.has(k), `${w} ${k}`);
    for (const k of ['c', 'r', 'a', 'b', 'd']) assert.ok(!l[k] || /^#[0-9a-f]{6}$/.test(l[k]), `${w} ${k} ${l[k]}`); if (l.bal) assert.ok(/^#[0-9a-f]{6}$/.test(l.bal[0]) && Math.abs(l.bal[1]) <= 1, w);
    for (const p of [l['+x'], l['-x'], l['+y'], l['-y'], l.long, l.end, ...(l.rows || []).map((q) => q[2])]) if (typeof p === 'string') assert.match(p.replace('=', ''), /^([xwsblgithcWpruvTkq][0-7]?)( [xwsblgithcWpruvTkq][0-7]?)*$/, w);
    for (const n of [1, 2, 3]) if (JSON.stringify(l).match(new RegExp(`"[^"#]*[a-zA-Z]${n}[ "]`))) assert.ok(l[' abd'[n]] || n === 1, `${w} has no paint ${n}`);
  }
});
test('a pattern falls on the bays as it was written, and floors that differ keep their own', () => {
  const b = (osm, floors) => ({ id: 7, osm, kind: 1, floors, area: 600 }), wall = (n) => ({ L: 34, i: 0, long: 1, n, doors: [], street: false }), at = (p, f, k) => p.cells[(f * p.nb + k) * 4];
  const id = 1073291700, st = styleOf(b(id, 11), null, 1), blank = planWall(b(id, 11), st, wall([0, 1]), 11), front = planWall(b(id, 11), st, wall([1, 0]), 11); assert.equal(st, STYLE.modern);
  for (let k = 0; k < blank.nb; k++) assert.equal(at(blank, 6, k), CELL.blank | (2 << 5)); assert.equal(at(front, 1, 0) & 31, CELL.tall); assert.equal(at(front, 1, 0) >> 5, 3); assert.equal(at(front, 5, 0) & 31, CELL.balc); assert.ok(front.balc.length > 20);
});
