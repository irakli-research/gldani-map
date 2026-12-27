// The park between the long blocks: places read off aerial photographs that were only looked at.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js'; import { loadWalks } from '../src/data.js'; import { Walks } from '../src/crowd/walks.js';
import { DECK, LAMPS, OCTAGON, PAVILIONS, PLANTERS, RIM, SAND, SURFACES, TREES } from '../src/rows/gparkplace.js'; import { stands } from '../src/sport/form.js'; import { pitches } from '../src/sport/place.js';

const d = await board(), st = await streets(d);
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
test('trees and lamps of the park stand on grass, not on its raised ground, its court or its sand', () => {
  const hard = SURFACES.filter(([m]) => m !== 'lawn' && m !== 'grass').map(([, P]) => P);
  for (const [x, y] of LAMPS) assert.ok(!inside(RIM, x, y) && Math.hypot(x - SAND[0], y - SAND[1]) > SAND[2] && !inside(OCTAGON, x, y), `lamp ${x}, ${y}`);
  const wrong = TREES.filter(([x, y, k]) => k !== 'L' && k !== 'E' && hard.some((P) => inside(P, x, y)) && !PLANTERS.some((p) => Math.hypot(p[0] - x, p[1] - y) < 3)); assert.deepEqual(wrong.map((t) => t.slice(0, 2)), []);
});
test('the raised ground stands above the grass round it, and nobody walks through its wall', async () => {
  for (const [x, y] of RIM) { const h = DECK - d.ground(x, y); assert.ok(h > -0.6 && h < 2.6, `${h} at ${x}, ${y}`); }
  const W = new Walks(await loadWalks(), d.meta); let n = 0; for (const w of W.ways) if (!w.gone) for (let s = 0; s < w.len; s += 1) { const q = W.spot(w, s, 1, 0, {}); if (inside(RIM, q.x, q.y)) n++; for (const [x, y, r] of PAVILIONS) if (Math.hypot(q.x - x, q.y - y) < (r || 3) - 0.8) n++; } assert.equal(n, 0);
});
test('no swing, seat or fence by rule stands in the park', () => {
  assert.ok(!d.poi.some((p) => p[0] === 'playground' && p[1] > -262 && p[1] < 5 && p[2] > 88 && p[2] < 182)); const p = pitches(json('sport')).find((q) => Math.hypot(q.x + 212.8, q.y - 121.07) < 1); assert.ok(p.bare && !p.tall); assert.equal(stands(p, () => true).length, 0);
});
