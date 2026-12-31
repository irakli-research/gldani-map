// A flat offered on the map (src/flat): what is said of its sun and view follows from the heights round it, and an invented flat stays recognisable as one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { planWall } from '../src/world/facade.js';
import { FLATS, PRICES, compass, gateOf, side } from '../src/flat/list.js'; import { days, lookOut, meets, sunIn } from '../src/flat/measure.js'; import { WORDS } from '../src/flat/words.js';

const flat = () => 0, P = [0, 0, 20], south = -Math.PI / 2, D3 = days(2026);
test('a wall stands in the way as high and as far as it is', () => { const wall = (x) => (x > 50 && x < 60 ? 30 : 0); const r = meets(wall, P, 0, 0); assert.ok(r > 50 && r < 53, `${r}`); assert.equal(meets(wall, P, 0, 0.5), Infinity); assert.equal(meets(wall, P, Math.PI, 0), Infinity); });
test('sun in an open window: south gets more in December than in June, north nothing in December', () => {
  const S = D3.map((d) => sunIn(flat, P, south, d, 0)), N = D3.map((d) => sunIn(flat, P, -south, d, 0)); assert.ok(S[0].h > 8.4 && S[0].h <= S[0].up, `${S[0].h}`); assert.ok(S[2].h < S[1].h, 'high sun grazes the wall'); assert.equal(N[0].h, 0); assert.ok(N[2].h > 2); for (const q of [...S, ...N]) assert.ok(Math.abs(q.spans.reduce((s, [a, b]) => s + b - a, 0) / 36e5 - q.h) < 1e-9);
});
test('a block before the window takes the winter sun and leaves the summer sun', () => { const top = (x, y) => (y < -30 && y > -42 ? 45 : 0); assert.ok(sunIn(top, P, south, D3[0], 0).h < 1); assert.ok(sunIn(top, P, south, D3[2], 0).h > 5); });
test('the view tells what is ahead and how much is open', () => { const v = lookOut((x) => (x > 100 ? 50 : 0), P, 0); assert.ok(v.ahead >= 100 && v.ahead < 110); assert.ok(v.open < 0.5); assert.deepEqual([lookOut(flat, P, 0).ahead, lookOut(flat, P, 0).open], [Infinity, 1]); });
test('points of the compass', () => { assert.deepEqual([Math.PI / 2, 0, south, Math.PI].map((n) => compass(n, 0)), [0, 2, 4, 6]); assert.equal(compass(Math.PI / 2, 45), 1); });

const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}${Array.isArray(v) ? v.length : ''}`])).sort();
test('both languages say the same', () => assert.deepEqual(keys(WORDS.ka), keys(WORDS.en)));
test('an invented flat says so, and nobody is named', () => {
  for (const f of FLATS.filter((q) => q.made)) { for (const k of ['name', 'phone', 'tel', 'no', 'seller']) assert.ok(!(k in f), k); assert.match(f.id, /^sample-/); } assert.match(WORDS.en.pin('$1'), /^Sample/); assert.match(WORDS.ka.pin('$1'), /^ნიმუში/); assert.match(WORDS.en.sample, /not for sale/); for (const p of PRICES) assert.ok(p.v > 500 && p.v < 5000 && p.at && p.url.startsWith('https://'));
});

const d = await board(), m = buildBuildings(d, json('blocks'));
test('every flat hangs on its block: storey, bays, rooms and an entrance', () => {
  for (const f of FLATS) {
    const b = m.list.find((q) => q.osm === f.osm); assert.ok(b, f.id); assert.ok(f.floor >= 1 && f.floor <= b.floors); const R = b.rings[0];
    const S = [f.front, f.back].map((s) => { const p = R[s.wall], e = R[(s.wall + 1) % R.length], L = Math.hypot(e[0] - p[0], e[1] - p[1]), nb = planWall(b, b.style, { L, i: s.wall, n: [(e[1] - p[1]) / L, (p[0] - e[0]) / L], long: 1, deep: b.deep, doors: [], street: false }, b.floors).nb; assert.ok(s.bay + s.bays <= nb, `bays of wall ${s.wall}: ${nb}`); return side(b, f.floor, s, nb); });
    assert.ok(Math.abs(Math.abs(S[0].n - S[1].n) - Math.PI) < 0.1, 'front and back look away from each other'); assert.ok(Math.abs(S[0].at[0] - S[1].at[0]) < 6, 'the two sides are one flat'); assert.ok(gateOf(b, S[1].at) > 0);
    const [W, H] = f.size, area = f.plan.filter((r) => r[0] !== 'stair' && r[0] !== 'balc').reduce((s, r) => s + r[3] * r[4], 0); assert.ok(Math.abs(Math.hypot(S[0].ends[0][0] - S[0].ends[1][0], S[0].ends[0][1] - S[0].ends[1][1]) - W) < 0.3, 'as wide as its bays'); assert.ok(area > f.m2 && area < f.m2 * 1.2, `rooms ${area}`); for (const [, x, , a, dd] of f.plan) assert.ok(x >= 0 && x + a <= W + 0.01 && dd <= H);
    assert.equal(f.plan.filter((r) => r[0] === 'live' || r[0] === 'bed').length, f.rooms);
  }
});
