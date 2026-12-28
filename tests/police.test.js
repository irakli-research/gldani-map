import test from 'node:test';
import assert from 'node:assert/strict';
import { board, streets } from './node-data.js'; import { LOOSE, ROWS } from '../src/rows/index.js'; import { YARD } from '../src/rows/police.js'; import { BALLS, FENCES, ISLAND, LAMPS, PARKED, TREES } from '../src/rows/policeplace.js'; import { WHITE } from '../src/rows/street.js'; import { network } from '../src/traffic/net.js'; import { gunzipSync } from 'node:zlib'; import { readFileSync } from 'node:fs'; import { unpack } from '../src/data.js';
const d = await board(), st = await streets(d), raw = gunzipSync(readFileSync(new URL('../public/data/ways.bin.gz', import.meta.url))), net = network(unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), d.meta, d.signals, d.cross);
const inside = (R, x, y) => R.reduce((on, [a, b], i) => { const [p, q] = R[(i + 1) % R.length]; return (b > y) !== (q > y) && x < ((p - a) * (y - b)) / (q - b) + a ? !on : on; }, false);
/** How far a point lies from an outline */
const off = (R, x, y) => (inside(R, x, y) ? -1 : 1) * Math.min(...R.map(([a, b], i) => { const [p, q] = R[(i + 1) % R.length], t = Math.max(0, Math.min(1, ((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2))); return Math.hypot(a + (p - a) * t - x, b + (q - b) * t - y); }));
const lanes = net.segs.filter((s) => s.P.some(([x, y]) => x > 0 && x < 100 && y > -36 && y < -10)).flatMap((s) => Array.from({ length: Math.ceil(s.len) }, (_, i) => s.at(i))).filter((p) => p.x > 5 && p.x < 98 && p.y > -36 && p.y < -10);
test('the lawn before the police building rises to the heights worked out from the photographs', () => {
  for (const [x, y, z] of [[48.8, -7.9, 74.1], [43.4, -7.8, 74.3], [33, -8, 74.4], [26, -8, 73.7], [53.5, -13.2, 71.6]]) assert.ok(Math.abs(d.ground(x, y) - z) < 0.35, `${x} ${y}: ${d.ground(x, y)} for ${z}`);
});
test('the pieces before the police building stay within the reach they are drawn with and stand on the ground', () => {
  assert.ok(ROWS.police); const [x, y, z, a, hall, far] = LOOSE.at(-1), at = d.ground(x, y), { k } = hall.make((u, v) => d.ground(x + u, y + v)); assert.deepEqual([x, y, z, a], [...YARD, 0, 0]); assert.ok(k.v > 3000 && k.v < 40000, `${k.v}`); assert.ok(k.p.every(Number.isFinite));
  for (let i = 0; i < k.p.length; i += 3) { const [u, v, h] = [k.p[i], k.p[i + 1], k.p[i + 2]], over = h - d.ground(x + u, y + v); assert.ok(Math.hypot(u, v, h - at) < far, `${x + u} ${y + v} ${h - at}`); assert.ok(over > -2 && over < 13, `${x + u} ${y + v} ${over}`); }
});
test('cars drive clear of the island, of the cars that stand along it and of what stands beside the street', () => {
  assert.ok(lanes.length > 120, `${lanes.length}`);
  for (const p of lanes) assert.ok(off(ISLAND, p.x, p.y) > 1.9, `${p.x} ${p.y}: ${off(ISLAND, p.x, p.y)}`);
  for (const [, x, y, a] of PARKED) { assert.ok(off(ISLAND, x, y) > 0.9, `${x} ${y}`); for (const p of lanes) { const u = (x - p.x) * Math.cos(a) + (y - p.y) * Math.sin(a), v = (y - p.y) * Math.cos(a) - (x - p.x) * Math.sin(a); assert.ok(Math.abs(u) > 2.8 || Math.abs(v) > 1.9, `${x} ${y}: ${u} ${v}`); } }
  for (const [x, y] of [...LAMPS, ...BALLS, ...TREES]) for (const p of lanes) assert.ok(Math.hypot(p.x - x, p.y - y) > 1.7, `${x} ${y}`);
  for (const [i, p] of PARKED.entries()) for (const q of PARKED.slice(i + 1)) assert.ok(Math.hypot(p[1] - q[1], p[2] - q[2]) > 5, `${p[1]} ${q[1]}`);
});
test('no car is parked there by rule on the north kerb, the paint lies on the roadway, the fence keeps off it', () => {
  for (let i = 0; i < st.c_a.length; i++) { const x = st.c_xy[i * 2], y = st.c_xy[i * 2 + 1]; assert.ok(!(x > 5 && x < 100 && y > -21.5 && y < -11.8), `${x} ${y}`); }
  for (const R of WHITE) for (const [x, y] of R) assert.ok(off(ISLAND, x, y) > 1.9, `${x} ${y}`);
  for (const [x, y] of FENCES.flat()) if (x > 5) for (const p of lanes) assert.ok(Math.hypot(p.x - x, p.y - y) > 3.5, `${x} ${y}`);
});
