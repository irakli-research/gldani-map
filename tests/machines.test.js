import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { FORMS, SEEN, machines } from '../src/world/machines.js'; import { machine } from '../src/world/models.js';

const d = await board(), st = avenue(kerbs(await streets(d))), { grid } = buildBuildings(d, json('blocks')), places = json('places').p, was = st.f_a.length, list = machines(st, places, grid), pay = st.furn.indexOf('terminal'), B = st.bin;
const by = new Map(places.map((p) => [p.id, p])), free = (x, y) => { const b = grid.at(x, y); return !b || b.kind === 11; };
test('every machine that belongs to somebody has the mark on itself, and only one', () => {
  for (const [id] of SEEN) assert.ok(id === null || by.has(id), id); const own = list.filter((m) => m.id); assert.equal(new Set(own.map((m) => m.id)).size, own.length);
  for (const m of own) assert.deepEqual(by.get(m.id).stand, [m.x, m.y]); assert.equal(places.filter((p) => p.stand).length, own.length); assert.ok(own.length > 40, `${own.length}`);
  assert.deepEqual(by.get('n10939932925').stand, [289.3, 791.2], 'the terminal by the stop of the pomegranate square');
});
test('no machine stands inside a building, in another one or in a railing', () => {
  const rail = st.furn.indexOf('rail'), bad = []; list.forEach((m, i) => { if (!free(m.x, m.y)) bad.push(['wall', m.id]); for (const o of list.slice(i + 1)) if (Math.hypot(o.x - m.x, o.y - m.y) < 0.6) bad.push(['pair', m.id, o.id]); });
  for (let i = 0; i < B.f_k.length; i++) if (B.f_k[i] === rail) { const c = Math.cos(st.f_a[i]), s = Math.sin(st.f_a[i]); for (const m of list) { const u = (m.x - st.f_xy[i * 2]) * c + (m.y - st.f_xy[i * 2 + 1]) * s, v = (m.y - st.f_xy[i * 2 + 1]) * c - (m.x - st.f_xy[i * 2]) * s; if (u > -0.3 && u < 2.3 && Math.abs(v) < 0.3) bad.push(['rail', m.id]); } } assert.deepEqual(bad, []);
});
test('the furniture list stays whole, each machine once', () => {
  assert.equal([...B.f_k].filter((k) => k === pay).length, list.length); assert.equal(st.f_a.length, B.f_k.length); assert.equal(st.f_xy.length, 2 * B.f_k.length); assert.equal(B.f_h.length, B.f_k.length); assert.ok(st.f_a.length <= was + SEEN.length && st.f_a.every(Number.isFinite));
});
test('every form is a whole shape of the size of a machine', () => {
  for (const f of FORMS) { const k = machine(f), at = (e) => Array.from({ length: k.p.length / 3 }, (_, i) => k.p[i * 3 + e]); for (const a of [k.p, k.n, k.u]) assert.ok(a.every(Number.isFinite), f); assert.ok(k.i.every((i) => i < k.v)); assert.ok(Math.max(...at(2)) > 1.8 && Math.max(...at(2)) < 2.2 && Math.min(...at(2)) === 0, f); assert.ok(Math.max(...at(0).map(Math.abs)) < 0.5 && Math.max(...at(1).map(Math.abs)) < 0.4, f); }
  for (const m of list) assert.ok(FORMS.includes(m.form), m.form);
});
