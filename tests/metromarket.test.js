// The covered market by the metro, the rows of stalls and the open market behind them, after satellite pictures of 2024 and 2025; the inside of the hall after two photographs
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { openmarket } from '../src/rows/openmarket.js';
import { CARS, ROUND, SELLERS, TENTS } from '../src/rows/openmarketplace.js'; import { INSIDE, ISLANDS, MARKET_LAMPS, POSTS, V, hallOpen, roofOver } from '../src/rows/hallplan.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { S } from '../src/rows/kit.js'; import { STALLS } from '../src/rows/crestplace.js'; import { Town } from '../src/crowd/town.js';
const d = await board(), model = buildBuildings(d, json('blocks')), of = (form) => model.list.find((b) => b.model?.form === form), st = avenue(kerbs(await streets(d))), FORMS = ['metrohall', 'sheetway', 'greenmall', 'longstalls', 'greenstalls', 'awningrow', 'widehouse'];
const made = (form) => { const m = of(form).model, c = Math.cos(m.a), s = Math.sin(m.a); return ROWS[form].make((u, v) => d.ground(m.x + u * c - v * s, m.y + u * s + v * c) - m.z).k; };
test('the market is on the board, and none of it is a housing block', () => { for (const f of FORMS) { assert.ok(of(f), f); assert.notEqual(of(f).kind, 1, f); } assert.equal(of('metrohall').rings.length, 2, 'the open gap in the great roof'); });
test('the great roof goes down to the south in steps and stays over the heads', () => {
  const b = of('metrohall'), z = (y) => b.over(45, y); assert.ok(z(-1323.6) > z(-1322) + 0.3, 'the south half is higher than the gutter'); assert.ok(z(-1318.2) > z(-1302) + 0.25); assert.ok(z(-1341) > z(-1343) + 0.15 && z(-1348) > z(-1351) + 0.1);
  for (let x = 14; x < 85; x += 4) for (let y = -1340; y < -1303; y += 4) if (model.grid.at(x, y) === b) { const h = b.over(x, y) - d.ground(x, y); assert.ok(h > 3.7 && h < 6.6, `${x} ${y} ${h}`); }
});
test('one can walk in from the lane, along every aisle and out to the row of shops, but not through a counter', () => {
  const shut = (x, y) => [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].some(([i, j]) => { const b = model.grid.at(x + i, y + j); return b && b.kind !== 11 && b.under?.(x + i, y + j) == null; }), S = 0.5, seen = new Set(), Q = [[118, -1303]];
  while (Q.length) { const [x, y] = Q.pop(), k = `${x},${y}`; if (seen.has(k) || x < 6 || x > 122 || y < -1356 || y > -1291 || shut(x, y)) continue; seen.add(k); Q.push([x + S, y], [x - S, y], [x, y + S], [x, y - S]); }
  for (const [x, y] of [[94, -1331], [80, -1325], [20, -1325], [43, -1330], [43, -1345.5], [43, -1315.5], [43, -1304], [9, -1300], [9, -1335], [60, -1352], [26, -1297]]) assert.ok(seen.has(`${x},${y}`), `${x} ${y}`); for (const [u, v] of ISLANDS) assert.equal(hallOpen(u, v), null); assert.ok([...seen].every((k) => k !== '9,-1291.5'), 'no way through the north wall');
  for (const [x, y] of POSTS) assert.ok(roofOver(x, y + 0.02) - d.ground(x, y - V(0)) > 3.7, `${x} ${y}`); for (const [x, y] of MARKET_LAMPS.metrohall) assert.notEqual(roofOver(x, y), null);
});
test('counters, posts and floor stand on the ground wherever they are', () => {
  const k = made('metrohall'), low = new Map(); for (let i = 0; i < k.p.length; i += 3) { const x = k.p[i], y = k.p[i + 1]; for (const [u, v, a, , n] of ISLANDS) { const c = Math.cos(a), s = Math.sin(a), p = (x - u) * c + (y - v) * s, q = (y - v) * c - (x - u) * s; if (Math.abs(p) > 3.8 || Math.abs(q) > 1.5) continue; const z = k.p[i + 2] + 28 - d.ground(x, y - V(0)); if (z < 1.6 && z > -1) { const o = low.get(n) ?? [9, -9]; o[0] = Math.min(o[0], z); o[1] = Math.max(o[1], z); low.set(n, o); } } }
  assert.equal(low.size, ISLANDS.length); for (const [n, [a, b]] of low) assert.ok(a > -0.6 && a < 0.1 && b > 0.85, `${n} ${a} ${b}`);
});
test('the rows of stalls step down with the ground', () => {
  for (const f of ['longstalls', 'greenstalls', 'awningrow']) { const b = of(f), m = b.model, k = made(f); let low = 1e9, high = 0; for (let i = 0; i < k.p.length; i += 3) if (k.c[(i / 3) * 4 + 3] === S.slat && k.n[i + 2] > 100) { const over = m.z + k.p[i + 2] - d.ground(m.x + k.p[i], m.y + k.p[i + 1]); if (over < 1.2) continue; /* sills of the shop windows */ low = Math.min(low, over); high = Math.max(high, over); } assert.ok(low > 2.3 && high < 5.4, `${f} ${low} ${high}`); assert.ok(b.model.tall < 3.6 && b.floors === 1); }
});
test('tents, umbrellas, vans and tables stand on free ground', () => {
  assert.equal(LOOSE.filter((q) => q[0] === 170 && q[1] === -1205).length, 1); for (const [x, y] of [...TENTS, ...ROUND]) assert.equal(model.grid.at(x, y), null, `${x} ${y}`); for (const [x, y] of CARS) assert.equal(model.grid.at(x, y), null, `car ${x} ${y}`);
  const { k } = openmarket((u, v) => d.ground(170 + u, v - 1205)); for (let i = 0; i < k.p.length; i += 3) { const over = k.p[i + 2] - d.ground(170 + k.p[i], k.p[i + 1] - 1205); assert.ok(over > -1.8 && over < 4.6, `${170 + k.p[i]} ${k.p[i + 1] - 1205} ${over}`); assert.ok(Math.hypot(k.p[i], k.p[i + 1]) < 78); }
  const own = CARS.map((c) => c.slice(0, 2)); own.forEach((a, i) => own.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 1.9, `${a} and ${b}`)));
});
test('no wall or kerb of the rule crosses the market', () => { const B = st.bin; for (let i = 0, v = 0; i < B.w_n.length; v += B.w_n[i++]) { const x = st.w_xy[v * 2], y = st.w_xy[v * 2 + 1]; assert.ok(!(x > 146 && x < 170 && y > -1222 && y < -1172), `${x} ${y}`); } });
test('whoever sells stands behind the counter by day, whoever buys in front of it', () => {
  assert.ok(SELLERS.length > 60); for (const p of SELLERS) assert.equal(model.grid.at(p.x, p.y), null, `${p.x} ${p.y}`);
  assert.ok(INSIDE.length > 60); for (const p of INSIDE) { assert.equal(model.grid.at(p.x, p.y), of('metrohall')); assert.ok(p.near > 20); } // between the counters of the hall, on show from close by only
  // the row behind the footbridge looks to the west, as before
  assert.ok(STALLS.every((p) => Math.abs(Math.cos(p.a) + 1) < 1e-9)); assert.equal(typeof Town, 'function');
});
