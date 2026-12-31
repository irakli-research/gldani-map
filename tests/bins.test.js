// Bins that need emptying (src/lab/fill.js): where containers stand, who fills them, and when.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { settle } from '../src/hall/place.js'; import { tidy } from '../src/lane/place.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { bays } from '../src/world/bays.js'; import { buildBuildings } from '../src/world/buildings.js';
import { PERSON, by, fullAt, level, places, state, visit } from '../src/lab/fill.js'; import { WORDS } from '../src/lab/words.js';
const d = await board(), st = bays(avenue(kerbs(settle(tidy(await streets(d)))))), M = buildBuildings(d, json('blocks')), P = places(d, M.list, st.skips, json('places').p, (x, y) => !!M.grid.at(x, y)), T = Date.UTC(2026, 11, 31, 14), o = { every: 1, rate: PERSON }, H = 36e5;

test('everybody has bins within reach, and assumed ones are called so', () => {
  const all = M.list.reduce((s, b) => s + (b.info?.people || 0), 0), use = P.reduce((s, p) => s + p.people, 0); assert.ok(use > all * 0.97 && use <= all + P.length, `${use} of ${all}`); const real = P.filter((p) => !p.made); assert.ok(real.length > 20 && real.every((p) => p.bins.every((b) => st.skips.includes(b)))); assert.ok(P.length < 320);
  for (const p of P.filter((q) => q.made)) { assert.ok(p.n >= 2 && p.n <= 5); for (const [x, y] of p.bins) assert.ok(!M.grid.at(x, y), `in a building ${x} ${y}`); for (const q of P) if (q !== p) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 30); } P.forEach((p, i) => assert.equal(p.id, i));
});
test('a bin fills by the hour, is empty after the truck, and rarer trucks leave more', () => {
  assert.ok(Math.abs(by(T + 24 * H) - by(T) - 1) < 1e-9); for (const p of P.filter((_, i) => i % 7 === 0)) {
    let was = level(p, o, T), seen = visit(p, 1, T); assert.ok(seen <= T && T - seen < 24 * H); for (let t = T + H; t < T + 48 * H; t += H) { const v = level(p, o, t), s = visit(p, 1, t); if (s === seen) assert.ok(v >= was - 1e-9); else assert.ok(s > seen && s <= t); was = v; seen = s; }
    assert.ok(level(p, o, visit(p, 1, T)) < 1e-9); assert.ok(T - visit(p, 3, T) < 72 * H && level(p, { ...o, every: 3 }, T) >= level(p, o, T) - 1e-9); const f = fullAt(p, o, T); if (f && level(p, o, T) < 1) assert.ok(level(p, o, f) >= 1 && level(p, o, f - H) < 1); const q = { ...p, hand: T }; assert.equal(level(q, o, T), 0); assert.ok(level(q, o, T - H) > 0 || level(p, o, T - H) === 0, 'an emptying to come changes nothing');
  }
});
test('at any hour some need a truck and most do not', () => { for (let h = 0; h < 24; h += 4) { const n = [0, 0, 0]; for (const p of P) n[state(level(p, o, T + h * H))]++; assert.ok(n[2] > 4 && n[1] > 4 && n[0] > P.length * 0.6, `${h}: ${n}`); } });
test('the panel says what is assumed, and where the kilograms come from', () => { assert.match(WORDS.en.bin_.lead, /not measured/); assert.match(WORDS.ka.bin_.lead, /გამოთვლილია/); assert.ok(json('sources').waste_tbilisi.url); });
