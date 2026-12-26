// The dogs: their meshes are sound, and ten minutes of their life stay on the lawn
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, streets, json } from './node-data.js'; import { loadDogs } from '../src/data.js'; import { buildBuildings } from '../src/world/buildings.js';
import { BREEDS, BONES } from '../src/dogs/form.js'; import { Body } from '../src/dogs/body.js'; import { Pack } from '../src/dogs/mind.js'; import { AREA, BEND, LAP, SIGN, posts } from '../src/dogs/place.js';
const d = await board(), st = await streets(d), model = buildBuildings(d), P = posts(st), M = await loadDogs(BREEDS, './data/');
test('four different dogs, each with a full mesh', () => {
  assert.equal(BREEDS.length, 4); for (const { id } of BREEDS) { const m = M[id], n = m.pos.length / 3; assert.ok(m.idx.length / 3 > 30000, id); assert.equal(m.col.length, n * 4); for (let i = 0; i < m.idx.length; i++) if (m.idx[i] >= n) assert.fail(`${id}: point ${m.idx[i]}`); for (const v of m.bi) if (v >= BONES.length) assert.fail(`${id}: bone ${v}`); for (const v of m.pos) if (!Number.isFinite(v)) assert.fail(id); }
});
/** Ten minutes at an hour of the day: how often they bark, and when */
const live = (hour, cars = []) => {
  const G = BREEDS.map((b, i) => ({ b, body: new Body(b, [778.5, 784, 794.5, 787.5][i], [677.9, 677.6, 682.5, 678.2][i], i, i * 0.37) })), pack = new Pack(G, AREA, P, BEND, LAP), did = new Set(), B = new Float32Array(BONES.length * 12); const barks = []; let k = 0; pack.heard = () => barks.push(k / 30);
  for (; k < 600 * 30; k++) { pack.step(1 / 30, [786, 668, 3], cars, hour); for (const g of G) { did.add(g.act?.name); const e = pack.edge(g.body.x, g.body.y); if (!e.in && e.d > 0.4) assert.fail(`${g.b.id} is ${e.d.toFixed(2)} m outside`); if (k % 90 === 0) { g.body.pose(() => 0, 0); g.body.bones(B); for (const v of B) if (!Number.isFinite(v)) assert.fail(`${g.b.id}: broken pose`); } } if (pack.game) did.add('game'); }
  return { did, barks };
};
test('they walk, sit, lie and play for ten minutes without leaving the lawn, and make no sound by day', () => { const { did, barks } = live(14, [{ x: BEND[0], y: BEND[1] }]); for (const w of ['wander', 'sit', 'lie', 'game']) assert.ok(did.has(w), w); assert.equal(barks.length, 0); });
test('at night one of them barks now and then', () => { const { barks } = live(23.5), first = barks.filter((t, i) => !i || t - barks[i - 1] > 10); assert.ok(first.length >= 2 && first.length <= 7, `${first.length} times`); first.forEach((t, i) => i && assert.ok(t - first[i - 1] > 90)); assert.ok(barks.length <= first.length * 4); });
test('a dog has a whole pose before it has taken a step', () => { const g = new Body(BREEDS[0], 0, 0, 0, 0), B = new Float32Array(BONES.length * 12); g.pose(() => 0, 0); g.bones(B); assert.ok([...B].every(Number.isFinite)); });
test('the name lies on free ground: no building, tree or lamp on it', () => { const h = SIGN.w * 224 / 1536; for (let x = -SIGN.w / 2; x <= SIGN.w / 2; x += 0.4) for (const y of [-h / 2, 0, h / 2]) { assert.ok(!model.grid.at(SIGN.x + x, SIGN.y + y)); for (const [a, b, r] of P) assert.ok(Math.hypot(a - SIGN.x - x, b - SIGN.y - y) > r, `${a}, ${b}`); } });
test('the barks are credited', () => assert.match(json('sources').bark.licence, /CC0/));
