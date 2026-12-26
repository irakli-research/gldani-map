// The garden behind the wooden house: nothing stands in anything else, one can get to every seat, the fire burns when it may.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TABLE, TOP, TREE, FIRE, STUMPS, BULBS, CHERRY, BED, EARTH, fire, outside } from '../src/yard/place.js';
import { form } from '../src/yard/form.js';
import { SPOT, plan } from '../src/people/life.js';
import { way, ROUND } from '../src/people/walk.js';

const dry = { rain: 0, snow: 0, temp: 9, wind: 2 }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
test('the table stands under the cherry, the bulbs hang over its end, the fire is behind it', () => {
  const top = CHERRY.flatMap((l) => l.P).filter((p) => p[2] > 2.5), over = top.filter((p) => Math.abs(p[0] - TABLE[0]) < 0.9 && Math.abs(p[1] - TABLE[1]) < 1.2); assert.ok(over.length > 5); assert.ok(far(TREE, TABLE) - Math.hypot(TOP.x, 0) > 0.6);
  for (const b of BULBS) { assert.ok(b[2] > 1.9 && b[2] < 2.7); assert.ok(far(b, TABLE) < 1.1); } assert.ok(FIRE[1] < TABLE[1] - TOP.y - 1.2, 'a safe way from the table'); for (const s of STUMPS) assert.ok(far(s, FIRE) > 0.85);
});
test('the shapes are whole, in every quality', () => {
  for (const level of [0, 1, 2]) { const r = form((x, y) => 0.02 * x - 0.03 * y, level); for (const k of [r.solid, r.flat, ...r.near, r.far]) { assert.ok(k.p.every(Number.isFinite) && k.n.every(Number.isFinite)); assert.ok(Math.max(...k.i.slice(0, 60000)) < k.v); assert.ok(k.i.length % 3 === 0); } assert.equal(r.hang.length, r.solid.v * 2); assert.ok(r.far.i.length < r.near[0].i.length / 6); }
});
test('the fire burns on dry evenings only and dies down before two', () => {
  assert.equal(fire(12 * 3600, dry).flame, 0); assert.equal(fire(20.5 * 3600, dry).flame, 1); assert.equal(fire(20.5 * 3600, { ...dry, rain: 1 }).flame, 0); assert.equal(fire(20.5 * 3600, { ...dry, snow: 0.6 }).ember, 0); assert.equal(fire(23.5 * 3600, dry).flame, 0); assert.ok(fire(23.5 * 3600, dry).ember > 0.9); assert.ok(fire(3600, dry).ember > 0 && fire(3600, dry).ember < 1); assert.equal(fire(3 * 3600, dry).ember, 0);
  assert.equal(outside(21 * 3600, undefined), false); assert.equal(outside(21 * 3600, { ...dry, temp: -1 }), false); for (const id of ['M', 'W']) { assert.equal(plan(21 * 3600, true, id, outside(21 * 3600, dry)), 'fire'); assert.equal(plan(21 * 3600, true, id, false), 'tv'); assert.equal(plan(23.2 * 3600, true, id, true), 'sleep'); }
});
test('every seat and every job in the garden can be walked to, round what stands there', () => {
  const inside = (r, [x, y]) => Math.hypot(x - r[0], y - r[1]) < r[2] - 0.02, solid = ROUND.filter(([x, y]) => [TREE, FIRE].some((q) => far(q, [x, y]) < 0.01)); for (const a of Object.values(SPOT)) for (const b of Object.values(SPOT)) { if (a === b || a.up || b.up) continue; const w = way(a, b); assert.ok(w.length >= 2); for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.05) { const p = [0, 1].map((k) => w[i - 1][0][k] + (w[i][0][k] - w[i - 1][0][k]) * t); for (const r of solid) assert.ok(!inside(r, p), `${p.map((v) => v.toFixed(2))} runs into ${r}`); assert.ok(!(Math.abs(p[0] - TABLE[0]) < TOP.x + 0.1 && Math.abs(p[1] - TABLE[1]) < TOP.y + 0.05), `through the table at ${p}`); assert.ok(!(p[0] > BED.x0 && p[0] < BED.x1 && p[1] > BED.y0 && p[1] < BED.y1)); } }
});
test('painted ground is closed rings; nothing says whose garden it is', () => {
  for (const [ring, col, a] of EARTH) { assert.ok(ring.length > 8); assert.match(col, /^#[0-9a-f]{6}$/); assert.ok(a > 0 && a <= 1); } const code = ['yard', 'lane'].flatMap((d) => readdirSync(new URL(`../src/${d}/`, import.meta.url)).map((f) => readFileSync(new URL(`../src/${d}/${f}`, import.meta.url), 'utf8'))).join('\n'); assert.doesNotMatch(code, /owner|my house|his house|her house|my yard/i);
});
