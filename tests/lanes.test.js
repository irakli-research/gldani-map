import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { board, streets } from './node-data.js'; import { unpack } from '../src/data.js'; import { Walks } from '../src/crowd/walks.js'; import { lanePaint, offLane } from '../src/world/lanes.js';

const d = await board(), st = await streets(d), B = st.bin, load = (n) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}.bin.gz`, import.meta.url))); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

const at = (a, i) => [a[i * 2], a[i * 2 + 1]];

test('posts stand only in the one row that photographs show', () => {
  const k = st.furn.indexOf('bollard'), P = [...B.f_k.keys()].filter((i) => B.f_k[i] === k).map((i) => at(st.f_xy, i)); assert.ok(P.length > 40 && P.length < 60, `${P.length} posts`);
  for (const [x, y] of P) assert.ok(x > -129 && x < -126 && y > -1506 && y < -1412, `post at ${x} ${y}`);
});
test('every kind of line has its paint and lies on the board', () => {
  assert.deepEqual(st.lines, ['kerb', 'solid', 'dash', 'yellow', 'stop', 'gap', 'bike', 'block']); const n = st.lines.map(() => 0); for (const k of B.l_k) n[k]++; assert.ok(n.every((v) => v > 0), n.join(' ')); assert.equal(B.l_n.reduce((a, v) => a + v, 0) * 2, st.l_xy.length);
});
test('arrows and words are whole and lie between the yellow line and the kerb', () => {
  const m = lanePaint(st.marks), Y = []; let v = 0; for (let i = 0; i < B.l_k.length; v += B.l_n[i++]) if (['yellow', 'gap'].includes(st.lines[B.l_k[i]])) for (let k = v; k < v + B.l_n[i] - 1; k++) Y.push([...at(st.l_xy, k), ...at(st.l_xy, k + 1)]);
  const off = (x, y) => Math.min(...Y.map(([a, b, c, e]) => { const X = c - a, Z = e - b, t = Math.min(Math.max(((x - a) * X + (y - b) * Z) / (X * X + Z * Z || 1), 0), 1); return Math.hypot(a + X * t - x, b + Z * t - y); }));
  assert.ok(m.arrows.length > 30 && m.words.length === st.marks.bus.length * 4 && m.zigzags.length > 10); for (const p of [...m.arrows, ...m.words, ...m.zigzags].flat()) assert.ok(p.every(Number.isFinite));
  for (const [x, y] of [...st.marks.arrow, ...st.marks.bus]) { const o = off(x, y); assert.ok(o > 0.8 && o < 2.6, `${x} ${y}: ${o.toFixed(2)} m from the yellow line`); }
});
test('nobody walks in the lane behind the posts, the pavement beside it stays open', () => {
  const W = offLane(new Walks(load('walks'), d.meta)), spots = W.around(-126, -1450, 24).flatMap((w) => Array.from({ length: Math.ceil(w.len) }, (_, s) => w.at(s))).filter((q) => q.y < -1415 && q.y > -1475);
  assert.ok(!spots.some((q) => q.x < -124 && q.x > -129)); assert.ok(spots.some((q) => q.x > -123 && q.x < -119));
});
