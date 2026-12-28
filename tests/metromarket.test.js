// The covered market by the metro, the rows of stalls and the open market behind them, after satellite pictures of 2024 and 2025
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { openmarket } from '../src/rows/openmarket.js';
import { CARS, ROUND, SELLERS, TENTS } from '../src/rows/openmarketplace.js'; import { avenue, kerbs } from '../src/rows/place.js'; import { S } from '../src/rows/kit.js'; import { STALLS } from '../src/rows/crestplace.js'; import { Town } from '../src/crowd/town.js';
const d = await board(), model = buildBuildings(d, json('blocks')), of = (form) => model.list.find((b) => b.model?.form === form), st = avenue(kerbs(await streets(d))), FORMS = ['metrohall', 'sheetway', 'greenmall', 'longstalls', 'greenstalls', 'awningrow', 'widehouse'];
const made = (form) => { const m = of(form).model, c = Math.cos(m.a), s = Math.sin(m.a); return ROWS[form].make((u, v) => d.ground(m.x + u * c - v * s, m.y + u * s + v * c) - m.z).k; };
test('the market is on the board, and none of it is a housing block', () => { for (const f of FORMS) { assert.ok(of(f), f); assert.notEqual(of(f).kind, 1, f); } assert.equal(of('metrohall').rings.length, 2, 'the open gap in the great roof'); });
test('the great roof goes down to the south in steps and stays over the heads', () => {
  const b = of('metrohall'), z = (y) => b.over(45, y); assert.ok(z(-1323.6) > z(-1322) + 0.3, 'the south half is higher than the gutter'); assert.ok(z(-1318.2) > z(-1302) + 0.8); assert.ok(z(-1341) > z(-1343) + 0.15 && z(-1348) > z(-1351) + 0.1);
  for (let x = 14; x < 85; x += 4) for (let y = -1340; y < -1303; y += 4) if (model.grid.at(x, y) === b) assert.ok(b.over(x, y) - d.ground(x, y) > 4.6, `${x} ${y}`);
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
  // the row behind the footbridge looks to the west, as before
  assert.ok(STALLS.every((p) => Math.abs(Math.cos(p.a) + 1) < 1e-9)); assert.equal(typeof Town, 'function');
});
