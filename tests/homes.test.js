// The quarters of private houses, the cemeteries and the words on the slope
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, streets } from './node-data.js';
import { FORM, boxes, tents } from '../src/world/roofs.js'; import { outside, quarter } from '../src/world/homes.js'; import { GRAVES, YARDS, beds, cemetery, plots, tile } from '../src/world/graves.js'; import { WORDS, strokes } from '../src/world/written.js';
const d = await board(), b = d.bin, area = (r) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const ring = []; for (let i = 0, r = 0, v = 0; i < b.b_kind.length; i++) { ring.push(Array.from({ length: b.b_rn[r] }, (_, j) => [b.b_xy[(v + j) * 2] / 10, b.b_xy[(v + j) * 2 + 1] / 10])); for (let j = 0; j < b.b_rings[i]; j++) v += b.b_rn[r++]; }

test('an L of two wings becomes two rectangles that cover it and nothing else', () => {
  const L = [[0, 0], [12, 0], [12, 6], [5, 6], [5, 14], [0, 14]], B = boxes(L, 0); assert.equal(B.length, 2);
  for (let x = 0.25; x < 12; x += 0.5) for (let y = 0.25; y < 14; y += 0.5) assert.equal(B.some(([a, c, e, f]) => x > a && x < e && y > c && y < f), y < 6 || x < 5, `${x}, ${y}`);
  assert.equal(boxes([[0, 0], [10, 3], [14, 11], [6, 14], [-3, 8]], 0), null, 'no such roof on a crooked outline');
});
test('ridges run along the house or across it as the data say, hips only where they are asked for', () => {
  const R = [[0, 0], [12, 0], [12, 7], [0, 7]], ridge = (form) => { const [t] = tents(R, { ax: 0, form, s: 0.5 }), m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], [a, c] = [m(t.ring[3], t.ring[0]), m(t.ring[1], t.ring[2])]; return [Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1]), t]; };
  assert.deepEqual(ridge(FORM.along).slice(0, 2), [12, 0]); assert.deepEqual(ridge(FORM.across).slice(0, 2), [0, 7]); assert.deepEqual(ridge(FORM.hip)[2].hip, [true, true]); assert.deepEqual(ridge(FORM.along)[2].hip, [false, false]);
});
test('the roofs read from the picture are in the data and the houses that the map lacked stand clear of the others', () => {
  assert.equal(b.b_tile.length, b.b_kind.length); const n = b.b_tile.reduce((s, x) => s + (x > 0), 0); assert.ok(n > 3400 && n < 3800, `${n} colours`); assert.ok(b.b_roof.every((x) => x <= 6)); assert.ok(b.b_tile.every((x, i) => !x || b.b_kind[i] !== 1), 'no block of flats takes one');
  const mine = ring.filter((_, i) => b.b_osm[i] >= 1000 && b.b_osm[i] < 2000); assert.equal(mine.length, 115); for (const r of mine) { assert.ok(area(r) > 12 && area(r) < 700, `${area(r)} m²`); const x = r.reduce((s, p) => s + p[0], 0) / r.length, y = r.reduce((s, p) => s + p[1], 0) / r.length; const n = ring.filter((q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; }).length; assert.ok(n < 2 && (n || r.length > 4), `one house at ${x.toFixed()}, ${y.toFixed()}`); }
});
test('lanes among private houses are told from the streets of the blocks', () => {
  const at = quarter(b, d.meta); assert.ok(at(-740, -226), 'lane in the west'); assert.ok(!at(-20, -900), 'Khizanishvili street'); assert.ok(!at(180, -436), 'between blocks');
  assert.deepEqual(outside([[0, 0], [30, 0]], (x) => x > 10 && x < 20).flat(), [[0, 0], [10, 0], [20, 0], [30, 0]]); assert.equal(outside([[0, 0], [30, 0]], () => true).length, 0);
});
test('plots lie inside the cemeteries, apart from each other, without a single name', () => {
  const T = cemetery(d); assert.ok(T.length > 600, `${T.length} tiles`); for (const [x, y, f] of T) { assert.ok(YARDS.some(({ box: q }) => x > q[0] && y > q[1] && x < q[2] && y < q[3])); assert.ok(f >= 0 && f < GRAVES); }
  for (let f = 0; f < GRAVES; f++) { const P = plots(f); for (const p of P) for (const q of P) assert.ok(p === q || p.x1 <= q.x0 || q.x1 <= p.x0 || p.y1 <= q.y0 || q.y1 <= p.y0, `form ${f}`); assert.ok(P.every((p) => p.x1 > p.x0 + 0.8 && p.y1 > p.y0 + 1.2)); const k = tile(f); assert.ok(k.i.length / 3 < 1200, `${k.i.length / 3} triangles`); }
  assert.ok(beds(T.slice(0, 40)).every(({ ring: r }) => area(r) > 0.2));
});
test('the white words on the slope read from the water', () => {
  assert.deepEqual(WORDS.map((w) => w.text), ['WHITE', 'LAKE']); const S = strokes(); for (const { pts } of S) for (const [x, y] of pts) assert.ok(x > 641 && x < 672 && y > 1447 && y < 1456, `${x}, ${y}`);
  const [w] = WORDS; assert.ok(w.at[0] > w.to[0], 'the first letter lies in the east'); assert.ok(Math.max(...S[0].pts.map((p) => p[1])) - w.at[1] < 0.2, 'its foot is towards the water');
});

test('no tree stands on the shores of the Big Lake but the conifers of the private place in the east', async () => {
  const { bin: B, v_xy: v } = await streets(d), R = json('gldani').lakes.find((l) => l.ka === 'დიდი ტბა').ring, far = (x, y) => Math.min(...R.map((p, i) => { const q = R[(i + 1) % R.length], a = q[0] - p[0], c = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * a + (y - p[1]) * c) / (a * a + c * c))); return Math.hypot(x - p[0] - a * t, y - p[1] - c * t); })), other = []; let n = 0;
  for (let i = 0; i < B.v_k.length; i++) { const x = v[i * 2], y = v[i * 2 + 1]; if (!B.v_h[i] || x < -470 || x > 680 || y < 1250 || y > 2040) continue; const m = far(x, y), east = x > 565 && y > 1435 && y < 1640; if (east && B.v_k[i] === 3) n++; else if (east && x < 634 && y > 1505) other.push(`${x.toFixed()} ${y.toFixed()}`); else if (m < 28 || (y > 1660 && x > -380 && x < 560 && m < 60)) other.push(`${x.toFixed()} ${y.toFixed()}`); }
  assert.deepEqual(other, []); assert.ok(n > 60 && n < 110, `${n}`);
});
