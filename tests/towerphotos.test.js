// What photographs from the roof of a tower showed in autumn 2025: low huts on dark roofs, few battlements, greyer concrete; the yard behind the bridge building and the white house with its yard.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { SEEN, TONES, aged } from '../src/world/tones.js'; import { LOOKS } from '../src/world/looks.js'; import { CELL, STYLE } from '../src/world/facade.js'; import { HUNG, LOOSE, ROWS } from '../src/rows/index.js';
import { BARE, SURFACES, TREES } from '../src/rows/whitehouseplace.js'; import { CARS, LORRIES, RIGS } from '../src/rows/bridgeyardplace.js';
const d = await board(), model = buildBuildings(d, json('blocks')), by = (way) => model.list.find((b) => b.osm === way), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255), spread = (c) => Math.max(...c) - Math.min(...c);
const sound = (k, name) => { assert.ok(k.p.every(Number.isFinite) && k.u.every(Number.isFinite), name); assert.ok(k.i.every((i) => i < k.v) && k.i.length % 3 === 0 && k.v > 0 && k.v < 65536, name); };
test('huts on the roofs of the old slabs are low', () => {
  const slabs = model.list.filter((b) => b.kind === 1 && b.floors >= 7 && [STYLE.white, STYLE.castle, STYLE.lattice].includes(b.style) && b.top > b.zt); assert.ok(slabs.length > 200, `${slabs.length}`); for (const b of slabs) assert.ok(b.top - b.zt < 2.2, `${b.osm} ${b.top - b.zt}`);
});
test('beige concrete turns greyer, paint keeps its colour', () => {
  for (const c of ['#cbbca2', '#b9ad98', '#d6c6ad']) assert.ok(spread(aged(hex(c))) < 0.6 * spread(hex(c)), c); for (const c of ['#dfc0bc', '#8fb9a6', '#7a9cc0', '#c79a3c']) assert.ok(spread(aged(hex(c))) > 0.9 * spread(hex(c)), c);
  for (const [way, c] of Object.entries(SEEN)) { assert.match(c, /^#[0-9a-f]{6}$/); assert.ok(by(+way), way); assert.ok(!LOOKS[way]?.c, `${way} has its colour in looks.js`); } assert.ok(Object.keys(SEEN).some((w) => TONES[w]));
});
test('towers have loggias closed by those who live there, each in its own way', () => { const c = (b, t) => { let n = 0; for (let i = 0; i < model.cells.length; i += 4) n += (model.cells[i] & 31) === t; return n; }; assert.ok(c(null, CELL.patch) > 3000); });
test('the white house, its yard and what stands behind the bridge building are sound meshes near their places', () => {
  const hung = HUNG[293014466]; assert.equal(hung.length, 4); for (const [x, y, z, , q, r] of hung) { const { k } = q.make(d.ground); sound(k, `${x} ${y}`); for (let i = 0; i < k.p.length; i += 3) assert.ok(Math.hypot(k.p[i], k.p[i + 1]) < r + 3, `${x} ${y} reaches ${Math.hypot(k.p[i], k.p[i + 1])}, not ${r}`); }
  for (const f of ['courtyard', 'greenshed', 'markethall']) { const b = model.list.find((e) => e.model?.form === f); assert.ok(b, f); sound(ROWS[f].make(d.ground).k, f); }
});
test('lorries stand on the lot, clear of buildings', () => { assert.ok(LOOSE.some(([x, y]) => x === LORRIES[0] && y === LORRIES[1])); for (const [x, y] of [...RIGS, ...CARS]) { const b = model.grid.at(x, y); assert.ok(!b || /^wash(north|south)$/.test(b.model?.form) /* they are being washed */, `${x} ${y}`); } });
test('trees and grounds of the yard lie by the white house', () => { for (const [x, y] of TREES) { assert.ok(!model.grid.at(x, y), `${x} ${y}`); assert.ok(BARE.some(([a, b, c, e]) => x >= a && x <= c && y >= b && y <= e), `${x} ${y}`); } for (const [, P] of SURFACES) assert.ok(P.length > 2); });
test('the east end of the church is a flat wall', () => { assert.doesNotMatch(fs.readFileSync(new URL('../src/solo/church.js', import.meta.url), 'utf8'), /apse\(/); });
