import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { board, json, streets } from './node-data.js'; import { ODD, KINDS, PITCH_FS, PITCH_VS, clear, fence, glow, into, masts, on, out, pitches, sheets, ways } from '../src/sport/place.js';
import { build, stands, tables } from '../src/sport/form.js'; import { DEPTH, FS, VS } from '../src/sport/look.js'; import { Walks } from '../src/crowd/walks.js'; import { unpack } from '../src/data.js'; import { gunzipSync } from 'node:zlib';

const raw = json('sport'), list = pitches(raw), d = await board(), st = await streets(d), whole = st.bin.v_h.reduce((a, h) => a + (h > 0 ? 1 : 0), 0), gone = clear(st, list), W = ways(st, list), gz = (x, y) => d.ground(x, y), built = () => false, free = () => true;
const sound = (g) => { for (const k of ['p', 'n', 'c', 'u']) assert.ok(!g[k] || g[k].every(Number.isFinite), k); const v = g.p.length / 3; assert.ok(v > 0 && g.i.length % 3 === 0 && g.i.every((i) => i < v)); return v; };

test('every pitch is a known kind of a likely size on the painted ground', () => {
  assert.ok(list.length > 90); assert.equal(new Set(list.filter((p) => p.id).map((p) => p.id)).size, list.filter((p) => p.id).length);
  for (const p of list) { assert.ok(KINDS[p.k], p.k); assert.ok(p.L >= p.W && p.W > 5 && p.L < 125, `${p.id} ${p.L} x ${p.W}`); for (const s of [-1, 1]) for (const t of [-1, 1]) { const [x, y] = out(p, (s * p.L) / 2, (t * p.W) / 2); assert.ok(x > -1000 && x < 1290 && y > -1760 && y < 2130, `${p.id} ${x} ${y}`); } const [u, v] = into(p, ...out(p, 3, -2)); assert.ok(Math.hypot(u - 3, v + 2) < 1e-6); }
  for (const [id, k, x, y] of raw.odd) assert.ok(id > 0 && ODD[k] && Number.isFinite(x + y));
});
test('nothing grows, stands or parks on a pitch any more, and trees elsewhere stay', () => {
  const B = st.bin; assert.ok(gone.trees > 100 && gone.trees < whole * 0.05, `${gone.trees} of ${whole}`);
  for (let i = 0; i < B.v_k.length; i++) if (B.v_h[i]) { const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; assert.ok(!list.some((p) => Math.abs(p.x - x) < 70 && on(p, x, y, 0.6)), `tree at ${x} ${y}`); }
  assert.equal(st.f_xy.length, B.f_k.length * 2); assert.equal(st.f_a.length, B.f_k.length); assert.equal(B.f_h.length, B.f_k.length); assert.equal(st.c_xy.length, st.c_a.length * 2);
});
test('sheets, fences and things on the pitches are sound shapes, near and far', () => {
  const s = sheets(list); assert.equal(s.P.length, list.length * 8); assert.equal(s.I.length, list.length * 6); for (const k of ['P', 'U', 'H', 'K', 'A', 'B']) assert.ok(s[k].every(Number.isFinite), k);
  let far = 0; for (const p of list) { const o = { gz, D: W.near, built, free }, a = sound(build(p, false, o).k); far += a; if (p.i % 9 === 0) assert.ok(sound(build(p, true, o).k) > a); assert.ok(stands(p, free).every((q) => q.flat().every((v) => typeof v !== 'number' || Number.isFinite(v)))); }
  assert.ok(far < 130000, `${far} vertices in the far shape`); for (const t of raw.odd.filter((q) => q[1] === 'tables')) sound(tables(t, gz).k);
});
test('a tall fence goes all the way round and has one door', () => {
  for (const p of list.filter((q) => q.tall)) { const R = fence(p, W.near, built); assert.equal(R.filter((r) => r.door).length, 1, `${p.id}`); const len = R.reduce((a, r) => a + r.l, 0); assert.ok(Math.abs(len - 2 * (p.L + p.W)) < 6, `${p.id} ${len}`); }
});
test('floodlights stand outside the lines and their light falls on the pitch', () => {
  for (const p of list) for (const [u, v] of masts(p)) assert.ok(Math.abs(v) > p.W / 2 && Math.abs(u) < p.L / 2); for (const l of glow(list)) assert.ok(l.every(Number.isFinite) && list.some((p) => on(p, l[0], l[1])));
});
test('people on foot keep off fenced pitches', async () => {
  const g = gunzipSync(readFileSync(new URL('../public/data/walks.bin.gz', import.meta.url))), W = new Walks(unpack(g.buffer.slice(g.byteOffset, g.byteOffset + g.length)), d.meta), still = W.ways.filter((w) => !w.busy).length; W.fenced(list.filter((p) => p.tall || p.rail)); let shut = -still;
  for (const w of W.ways) { if (!w.busy) { shut++; continue; } for (const p of list) { if (!p.tall || Math.hypot(p.x - w.at(0).x, p.y - w.at(0).y) > w.len + 60) continue; for (let s = 0; s <= w.len; s += 1) for (const dir of [1, -1]) { const q = W.spot(w, s, dir); assert.ok(!on(p, q.x, q.y, -0.6), `way ${w.i} crosses pitch ${p.id} at ${q.x} ${q.y}`); } } }
  assert.ok(shut < 12, `${shut} ways closed`);
});
test('shaders keep to one line each without comments; no names of people', () => {
  for (const s of [PITCH_VS, FS(true), FS(false), VS(true), VS(false), DEPTH]) assert.ok(!/\/\//.test(s)); for (const l of PITCH_FS.split('\n')) if (l.includes('//')) assert.match(l.split('//')[0], /\{ $/, 'a comment hides the code behind it'); assert.ok(!/[ა-ჰ]/.test(JSON.stringify(raw)));
});
