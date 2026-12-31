// The room with the guitar behind a real opening in a block (src/inside): the wall has a hole where the glass is, he keeps his seat and his hold, and his round goes on without a jump.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { board, json } from './node-data.js'; import { unpack } from '../src/data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { SHOPS, STUDIO } from '../src/inside/place.js'; import { casement } from '../src/inside/inside.js'; import { at } from '../src/people/rig.js';
import { PLAN, Player, ROUND, part } from '../src/inside/player.js';

const raw = gunzipSync(readFileSync(new URL('../public/data/musician.bin.gz', import.meta.url))), body = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), he = new Player(body.joint, body.tail), shop = SHOPS.find((s) => s.make === 'studio'), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const spots = (t) => { he.pose(t); return ['head', 'handL', 'handR', 'root', 'footL', 'footR'].filter((n) => n in at).map((n) => [...he.rig.P[at[n]]]); };

test('the round holds playing, recording, writing and singing', () => { for (const n of ['play', 'record', 'write', 'sing']) assert.ok(PLAN.some((p) => p[0] === n && p[1] > 50), n); assert.equal(PLAN.reduce((s, p) => s + p[1], 0), ROUND); assert.equal(part(1)[0], 'play'); assert.equal(part(ROUND + 1)[0], 'play'); });
test('fingers reach the strings, the pen and the key', () => { for (const H of [...Object.values(he.left), ...Object.values(he.right), he.pen, he.key]) for (const d of H.off) assert.ok(d < 0.012, `${d}`); });
test('every pose is finite and he does not jump, round and round', () => { let a = spots(0); for (let t = 0.05; t < ROUND + 2; t += 0.05) { const b = spots(t); b.forEach((p, i) => { assert.ok(p.every(Number.isFinite), `${t}`); assert.ok(dist(p, a[i]) < 0.07, `${part(t)[0]} ${t.toFixed(2)}: ${i} moves ${dist(p, a[i])}`); }); a = b; } });
test('he keeps his seat: hips over the chair, head inside the room', () => { for (let t = 0; t < ROUND; t += 1.7) { const P = spots(t); assert.ok(P[0][2] > 1.0 && P[0][2] < 1.5, `${t} ${P[0]}`); assert.ok(Math.hypot(P[0][0], P[0][1]) < 0.6); } const r = shop.rooms[0]; assert.ok(STUDIO.chair[0] > r.x0 && STUDIO.chair[0] < r.x1 && STUDIO.chair[1] > r.y0 && STUDIO.chair[1] < r.y1); });

const d = await board(), m = buildBuildings(d, json('blocks')), b = m.list.find((q) => q.osm === shop.osm);
test('the wall is open where the room is, and only there', () => {
  assert.ok(b.room, 'place of the room'); const { x, y, z, a } = b.room, c = Math.cos(a), s = Math.sin(a), P = m.P, X = m.IX;
  const covers = (u, h) => { let n = 0; for (let i = 0; i < X.length; i += 3) { const T = [0, 1, 2].map((k) => { const j = X[i + k] * 3, dx = P[j] - x, dy = P[j + 1] - y; return [dx * c + dy * s, dy * c - dx * s, P[j + 2] - z]; }); if (T.some((q) => Math.abs(q[1]) > 0.02)) continue; const e = (p, q) => (q[0] - p[0]) * (h - p[2]) - (q[2] - p[2]) * (u - p[0]), w = [e(T[0], T[1]), e(T[1], T[2]), e(T[2], T[0])]; if (w.every((v) => v > 0) || w.every((v) => v < 0)) n++; } return n; };
  const [x0, z0, x1, z1] = shop.hole; for (const [u, h] of [[x0 + 0.1, z0 + 0.1], [1.61, 1.83], [x1 - 0.1, z1 - 0.1]]) assert.equal(covers(u, h), 0, `closed at ${u}, ${h}`); for (const [u, h] of [[x0 - 0.1, 1.8], [x1 + 0.1, 1.8], [1.5, z0 - 0.1], [1.7, z1 + 0.1], [6.13, 1.81], [1.53, 4.9], [1.57, -1.3]]) assert.equal(covers(u, h), 1, `open at ${u}, ${h}`);
});
test('the frame stays within its opening', () => { const l = casement({ p: [], n: [], u: [], s: [], i: [] }, shop, { x: 0, y: 0, z: 0, a: 0 }), [x0, z0, x1, z1] = shop.hole; for (let i = 0; i < l.p.length; i += 3) { assert.ok(l.p[i] > x0 - 0.05 && l.p[i] < x1 + 0.05 && l.p[i + 2] > z0 - 0.03 && l.p[i + 2] < z1 + 0.001); assert.ok(l.p[i + 1] >= -0.06 && l.p[i + 1] < shop.rooms[0].y0); } });
