// The roofs of the blocks as read from the picture: everything has to lie on the roof of its own block
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { buildBuildings, inRing } from '../src/world/buildings.js'; import { FACE } from '../src/world/buildings.js'; import { ROOFTOPS } from '../src/world/rooftops.js'; import { HUTS } from '../src/world/looks.js';
const d = await board(), model = buildBuildings(d, json('blocks')), by = new Map(model.list.map((b) => [b.osm, b]));
const place = (T) => (u, v) => [T.x + u * Math.cos(T.a) - v * Math.sin(T.a), T.y + u * Math.sin(T.a) + v * Math.cos(T.a)], on = (b, x, y) => inRing(b.rings[0], x, y) && !b.rings.slice(1).some((r) => inRing(r, x, y));

test('stair houses, slabs, patches and pipes lie on the roof of their own block', () => {
  const n = { huts: 0, ribs: 0, patches: 0, pipes: 0 };
  for (const [osm, T] of ROOFTOPS) {
    const b = by.get(osm), at = place(T); assert.ok(b && b.kind === 1, `${osm} is a block`); assert.ok(!HUTS[osm], `${osm} has its stair houses by hand`); for (const k in n) n[k] += T[k].length;
    for (const [u, v, l, w, h, t] of T.huts) { assert.ok(l >= 1 && w >= 1 && h >= 1.2 && h <= 6, `${osm} ${l} ${w} ${h}`); for (const p of [-1, 0, 1]) for (const q of [-1, 0, 1]) { const e = (p * l * 0.96) / 2, f = (q * w * 0.96) / 2, [x, y] = at(u + e * Math.cos(t) - f * Math.sin(t), v + e * Math.sin(t) + f * Math.cos(t)); assert.ok(on(b, x, y), `${osm}: stair house at ${u} ${v} hangs over the edge`); } }
    for (const k of ['ribs', 'patches']) for (const [a, c, e, f] of T[k]) { assert.ok(e > a && f > c); for (const q of [[a, c], [e, c], [e, f], [a, f]]) { const [x, y] = at(...q); assert.ok(on(b, x, y), `${osm}: ${k} at ${q} beyond the edge`); } }
    for (const [u, v, s] of T.pipes) { const [x, y] = at(u, v); assert.ok(on(b, x, y) && s > 0.4 && s < 1.3, `${osm}: pipe at ${u} ${v}`); }
    assert.equal(b.huts.length, b.floors ? T.huts.length : b.huts.length);
  }
  assert.ok(ROOFTOPS.size > 390 && n.huts > 1100 && n.ribs > 400 && n.pipes > 2000, JSON.stringify(n));
});

test('slabs fill their stretch exactly and carry their width to the shader', () => {
  const f = model.CC, u = model.UV; let k = 0;
  for (let i = 0; i < f.length / 4; i++) if (f[i * 4 + 2] === FACE.roof && u[i * 4 + 3] > 0.3) { k++; const m = u[i * 4] / u[i * 4 + 3]; assert.ok(Math.abs(m - Math.round(m)) < 1e-3); } assert.ok(k > 1600, `${k}`);
});
