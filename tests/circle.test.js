import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { board, json, streets } from './node-data.js'; import { AT, BLOCK, FOOT, HIGH, RING, SQUARE, clear, stops, within } from '../src/circle/place.js';
import { build, carve } from '../src/circle/form.js'; import { BOX, form, net } from '../src/circle/shape.js'; import { DEPTH, FS, VS } from '../src/circle/look.js'; import { Walks } from '../src/crowd/walks.js'; import { unpack } from '../src/data.js';

const d = await board(), st = await streets(d), gone = clear(st), gz = (x, y) => d.ground(x, y), load = (n) => { const b = gunzipSync(readFileSync(new URL(`../public/data/${n}.bin.gz`, import.meta.url))); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const houses = (() => { const B = d.bin, o = []; let r = 0, v = 0; for (let i = 0; i < B.b_osm.length; i++) { const R = []; for (let j = 0; j < B.b_rings[i]; j++, r++) { const q = []; for (let n = 0; n < B.b_rn[r]; n++, v++) q.push([B.b_xy[v * 2] / 10, B.b_xy[v * 2 + 1] / 10]); R.push(q); } o.push({ osm: B.b_osm[i], ring: R[0], floors: B.b_floors[i], tall: (B.b_top[i] - B.b_base[i]) / 10 }); } return o; })();
const sum = (a) => { for (let i = 3; i < a.length; i++) a[i] += a[i - 3]; return a; };

test('the monument has one mark, and it is in the middle of the circle', () => { const L = json('places').p.filter((p) => /ბროწეულის ძეგლი/.test(p.ka || '')); assert.equal(L.length, 1); assert.ok(Math.hypot(L[0].x - AT.x, L[0].y - AT.y) < 0.5); assert.ok(within(SQUARE, AT.x, AT.y)); });
test('the square is clear of trees, houses and of cars in the way round the circle', () => {
  const B = st.bin; assert.ok(gone.trees < 40); for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i]) assert.ok(!within(SQUARE, st.v_xy[i * 2], st.v_xy[i * 2 + 1])); assert.equal(st.c_xy.length, st.c_a.length * 2);
  for (let i = 0; i < st.c_a.length; i++) assert.ok(Math.hypot(st.c_xy[i * 2] - AT.x, st.c_xy[i * 2 + 1] - AT.y) > RING + 5); for (const [x, y] of SQUARE) assert.ok(!houses.some((b) => Math.hypot(b.ring[0][0] - x, b.ring[0][1] - y) < 90 && within(b.ring, x, y)), `${x} ${y}`);
});
test('the wall, the earth and the pedestal are a sound shape on the ground', () => {
  const { k, z } = build(gz), v = k.p.length / 3; assert.ok(k.p.every(Number.isFinite) && k.i.every((i) => i < v) && v < 20000); assert.ok(Math.abs(z - gz(AT.x, AT.y) - HIGH - FOOT.h) < 0.2); let low = 1e9; for (let i = 0; i < k.p.length; i += 3) low = Math.min(low, k.p[i + 2] - gz(k.p[i], k.p[i + 1])); assert.ok(low < 0 && low > -0.5);
});
test('the packed sculpture is the shape that the code describes', () => {
  const b = load('pomegranate'); for (const n of ['near', 'far']) { const o = { pos: sum(b[`${n}_pos`]), nor: b[`${n}_nor`], open: b[`${n}_open`], what: b[`${n}_what`], idx: sum(b[`${n}_idx`]) }, m = carve(o, BOX, 0), N = o.what.length; assert.ok(o.idx.every((i) => i < N) && m.p.every(Number.isFinite)); assert.ok(o.what.includes(0) && o.what.includes(1));
    let off = 0; for (let i = 0; i < N; i += 7) { const p = [0, 1, 2].map((e) => BOX[0][e] + (o.pos[i * 3 + e] / 4095) * (BOX[1][e] - BOX[0][e])); if (p[2] > 0.05) off = Math.max(off, Math.abs(form(...p)[0])); } assert.ok(off < (n === 'near' ? 0.025 : 0.06), `${n}: ${off.toFixed(3)} m`); }
  const c = net(0.16); assert.ok(c.p.length > 900 && c.n.every(Number.isFinite)); for (const s of [VS, FS, DEPTH]) assert.ok(!/undefined|NaN/.test(s));
});
test('nobody walks through the circle', () => {
  assert.ok(stops(AT.x + RING, AT.y) && !stops(AT.x + RING + 1, AT.y)); const W = new Walks(load('walks'), d.meta).fenced([BLOCK]); for (const w of W.around(AT.x, AT.y, 12)) if (W.nodes[w.a].ways.includes(w)) for (let s = 0; s <= w.len; s += 0.25) for (const dir of [1, -1]) { const q = W.spot(w, s, dir); assert.ok(!stops(q.x, q.y, 0), `${q.x.toFixed(1)} ${q.y.toFixed(1)}`); }
});
test('block 7ვ has the sixteen storeys that a resident counts', () => { const b = houses.find((q) => q.osm === 64941800); assert.equal(b.floors, 16); assert.ok(b.tall > 47 && b.tall < 53); });
