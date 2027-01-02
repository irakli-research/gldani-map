import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOCALS } from '../pipeline/locals.mjs';
const d = await board(), D = json('blocks'), B = Object.values(D.b), n = (k, c) => B.filter((b) => b.local === k && (!c || b.local_c === c)).length;

test('every local name of a block has its words in both languages and says what it rests on', () => {
  assert.deepEqual(D.locals, LOCALS);
  for (const q of Object.values(LOCALS)) assert.ok(q.ka && q.en && q.about.ka && q.about.en);
  for (const b of B) if (b.local && b.local !== '?') { assert.ok(LOCALS[b.local], b.local); assert.ok(['both', 'design', 'advert'].includes(b.local_c)); } else assert.equal(b.local_c, undefined);
});
test('the names rest on adverts and on the design, not on adverts alone', () => {
  assert.ok(n('kav') >= 30 && n('cze') >= 100 && n('mos') >= 80 && n('lvo') >= 20); let both = 0, alone = 0; for (const k of Object.keys(LOCALS)) { assert.ok(n(k, 'both') >= 3, k); both += n(k, 'both'); alone += n(k, 'advert'); } assert.ok(both > 10 * alone);
});
test('towers of the Kavlashvili project are tall, the other three have about nine storeys', () => {
  for (const b of buildBuildings(d, D).list) { const k = b.info?.local; if (!k || k === '?') continue; if (k === 'kav') assert.ok(b.floors >= 12, `${b.id} ${b.floors}`); else assert.ok(b.floors >= 7 && b.floors <= 12, `${b.id} ${k} ${b.floors}`); }
});
