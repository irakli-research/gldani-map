import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BODY, BUS, PART, build, shape } from '../src/cars/form.js'; import { layout } from '../src/cars/sheet.js';
const all = Object.entries({ ...BODY, ...BUS }), tris = (g) => g.idx.length / 3, spec = JSON.parse(readFileSync(new URL('../public/data/transport.json', import.meta.url))).models;

test('vehicles: sound geometry at every level of detail, light enough for a phone', () => {
  for (const [n, B] of all) for (const [f, most] of [[3, 34000], [2, 18000], [1, 3300], [0, 720]]) {
    const g = build(B, f), v = g.pos.length / 3; assert.ok(tris(g) <= most, `${n} ${f}: ${tris(g)}`); for (const a of [g.pos, g.uv]) assert.ok(a.every(Number.isFinite), n); assert.ok(Math.max(...g.idx.slice(0, 60000)) < v); assert.equal(g.nor.length, v * 4); assert.equal(g.col.length, v * 4);
    let out = 0, seen = 0; for (let i = 0; i < v; i++) if (g.col[i * 4 + 3] === PART.body && Math.abs(g.pos[i * 3 + 1]) > 0.5 && g.pos[i * 3 + 2] > 0.6 && Math.abs(g.nor[i * 4 + 1]) > 90 && !(B.bed && g.pos[i * 3] < B.bed && Math.abs(g.pos[i * 3 + 1]) < 0.88)) { seen++; /* the inside of an open bed does look inwards */ if (g.pos[i * 3 + 1] * g.nor[i * 4 + 1] > 0) out++; } assert.ok(seen > 4 && out === seen, `${n} ${f}: ${seen - out} of ${seen} corners look inwards`);
  }
});
test('vehicles: the size of the real ones', () => {
  const box = (B) => { const g = build(B, 1), lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < g.pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.pos[i]); hi[i % 3] = Math.max(hi[i % 3], g.pos[i]); } return { lo, hi }; };
  for (const [n, B] of all) { const { lo, hi } = box(B), S = shape(B); assert.ok(lo[2] >= -0.01 && lo[2] < 0.02, `${n} stands on the ground`); assert.ok(lo[0] >= S.X0 - 0.06 && hi[0] <= S.X1 + 0.35, n); }
  for (const [n, k] of [['bmc12', 'bmc12'], ['man12', 'man12'], ['isuzu8', 'isuzu8'], ['transit', 'transit']]) { const S = shape(BUS[n]), { hi } = box(BUS[n]); assert.ok(Math.abs(S.X1 - S.X0 - spec[k].length) < 0.05, `${n} long`); assert.ok(Math.abs(hi[2] - spec[k].height) < 0.09, `${n} high ${hi[2]}`); }
  const L = (n) => shape(BUS[n]).X1 - shape(BUS[n]).X0; assert.ok(L('man18a') + L('man18b') < spec.man18c.length && L('man18a') + L('man18b') > spec.man18c.length - 1.6);
});
test('vehicles: the drawing fits a texture that phones can hold', () => { for (const [n, B] of all) { const { W, H } = layout(B, B.W || 1024); assert.ok(W <= 2048 && H <= 2048, `${n} ${W}x${H}`); } });
test('destination signs have room for every route', async () => { const src = readFileSync(new URL('../src/world/fleet.js', import.meta.url), 'utf8'), fs = readFileSync(new URL('../src/cars/cars.js', import.meta.url), 'utf8'), rows = +src.match(/ROWS = (\d+)/)[1], data = JSON.parse(readFileSync(new URL('../public/data/transport.json', import.meta.url))); assert.ok(Object.keys(data.routes).length <= rows); assert.equal([...fs.matchAll(/\)\/48\./g)].length, 2); assert.equal(rows, 48); });

test('vehicles reported inside each other are drawn one behind the other, close to where they are', async () => {
  const { Fleet } = await import('../src/world/fleet.js'), F = { length: () => 7, model: () => 'transit' }, at = (id, x, y = 0, a = 0) => ({ id, ref: '1', mini: true, x, y, a }), back = (l) => Fleet.prototype.spread.call(F, l).map((p) => +p.back.toFixed(2));
  assert.deepEqual(back([at('a', 100), at('b', 80)]), [0, 0]); assert.deepEqual(back([at('a', 100), at('b', 97)]), [0, 5.2]); assert.deepEqual(back([at('a', 97), at('b', 100)]), [5.2, 0]);
  assert.deepEqual(back([at('a', 100), at('b', 100)]), [0, 8.2]); assert.deepEqual(back([at('a', 100), at('b', 100, 0, Math.PI)]), [0, 0], 'the other way'); assert.deepEqual(back([at('a', 100), at('b', 100, 6)]), [0, 0], 'beside it');
  const many = back(Array.from({ length: 6 }, (_, i) => at(`v${i}`, 100))); assert.ok(Math.max(...many) <= 16);
  const s = {}, step = (x, t) => { const o = Fleet.prototype.ease(s, { x, y: 0, a: 0 }, t); return x + o[0]; }; let x = step(0, 0), t = 0; for (let i = 1; i <= 100; i++) { const n = step(i * 0.5 + (i > 50 ? 12 : 0), (t += 50)); assert.ok(n - x < 1.4 && n > x, `no jump: ${n - x}`); x = n; } assert.ok(Math.abs(x - 62) < 1);
});
