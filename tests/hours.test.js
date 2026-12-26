import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseHours, weekText } from '../src/ui/hours.js';
const J = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url))), P = J('places').p, S = J('sources'), by = new Map(P.map((p) => [p.id, p]));
test('every opening time can be read, and says who gave it', () => {
  assert.equal(by.size, P.length, 'ids are unique'); for (const p of P) { if (p.hours) assert.ok(parseHours(p.hours), `${p.id} ${p.hours}`); for (const k of [p.src, p.hs].flat().filter(Boolean)) assert.ok(S[k], `${p.id} ${k}`); if (p.hs) assert.match(p.hc, /^2026-\d\d-\d\d$/); }
  assert.ok(P.filter((p) => p.hs).length > 150); assert.equal(weekText('Mo-Su 08:00-02:00', 'en')[0][1], '08:00–02:00');
});
test('shops of a shopping centre lead to a centre that is on the map', () => { const L = P.filter((p) => p.in); assert.ok(L.length > 60); for (const p of L) { assert.equal(by.get(p.in)?.cat, 'mall', p.id); assert.match(String(p.level), /^-?\d/); } });
