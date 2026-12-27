import test from 'node:test'; import assert from 'node:assert/strict';
import { angel, festive, onMain } from '../src/world/festive.js'; import { City } from '../src/world/city.js';
import { board, streets } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js';

test('the Christmas lights are up from 15 December to 31 January, Tbilisi time', () => {
  for (const [t, on] of [['2026-12-14T19:59:00Z', false], ['2026-12-14T20:01:00Z', true], ['2026-12-25T12:00:00Z', true], ['2027-01-31T19:59:00Z', true], ['2027-01-31T20:01:00Z', false], ['2027-07-10T12:00:00Z', false]]) assert.equal(festive(new Date(t)), on, t);
});
test('the angel is sound, hangs clear of the ground and points its trumpet over the road', () => {
  let last = Infinity; for (const lod of [0, 1, 2]) {
    const { p } = angel(lod); assert.ok(p.length > 0); let z0 = 99, z1 = -99, x1 = -99; for (let i = 0; i < p.length; i += 3) { assert.ok(Number.isFinite(p[i] + p[i + 1] + p[i + 2])); z0 = Math.min(z0, p[i + 2]); z1 = Math.max(z1, p[i + 2]); x1 = Math.max(x1, p[i]); }
    assert.ok(z0 > 3.2 && z1 < 5.7 && x1 > 1.3 && x1 < 2.4, `${lod}: ${z0} ${z1} ${x1}`); assert.ok(p.length < last); last = p.length;
  }
});
test('angels hang on the main street only, not inside the microdistricts', async () => {
  const d = await board(), st = await streets(d), k = st.furn.indexOf('lamp'), P = []; for (let i = 0; i < st.bin.f_k.length; i++) if (st.bin.f_k[i] === k && st.bin.f_h[i] > 90) P.push([st.f_xy[i * 2], st.f_xy[i * 2 + 1]]); const M = P.filter((p) => onMain(...p)); assert.ok(M.length > 150 && M.length < P.length / 3, `${M.length} of ${P.length}`);
  const deep = ([x, y], R) => { let c = false, q = 1e9; R.forEach(([ax, ay], i) => { const [bx, by] = R[(i + 1) % R.length], u = bx - ax, v = by - ay, t = Math.min(Math.max(((x - ax) * u + (y - ay) * v) / (u * u + v * v || 1), 0), 1); q = Math.min(q, Math.hypot(x - ax - u * t, y - ay - v * t)); if (ay > y !== by > y && x < ax + (u * (y - ay)) / v) c = !c; }); return c ? q : 0; };
  for (const p of M) for (const m of d.md) assert.ok(deep(p, m.ring) < 14, `${p} in ${m.num ?? m.en}`);
});
test('few balconies carry lights, and they go dark outside the season', async () => {
  const M = buildBuildings(await board()), made = [], fake = { sets: [], u: {}, e: {}, inst: City.prototype.inst }; fake.e.add = (geo) => { made.push(geo); return { geo }; };
  City.prototype.fairy.call(fake, M.inst.balc); const share = fake.few / M.inst.balc.length; assert.ok(share > 0.04 && share < 0.09, `${share}`);
  for (const g of made) for (const n of ['iA', 'iB', 'iD']) assert.ok(g.attributes[n].array.every(Number.isFinite), n);
  City.prototype.setDate.call(fake, new Date('2027-07-10T12:00:00Z')); assert.ok(fake.fairies.every((s) => s.off)); City.prototype.setDate.call(fake, new Date('2026-12-31T20:00:00Z')); assert.ok(fake.fairies.every((s) => !s.off));
});
