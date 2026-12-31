// Works done and the repair queue: true addresses, cited costs, and an order that anyone can work out again.
import test from 'node:test'; import assert from 'node:assert/strict'; import { board, json, has } from './node-data.js'; import { buildBuildings } from '../src/world/buildings.js';
import { measures, queue, works, RULES } from '../src/ui/care.js'; import { T } from '../src/i18n.js';
const d = await board(), L = buildBuildings(d, json('blocks')).list, C = json('care'), F = json('district'), S = json('sources'), W = works(C, F);

test('every work has a name, a place, a date and a source that is known', () => {
  for (const w of W) { assert.ok(w.ka && w.en && /^\d{4}-\d\d/.test(w.date), w.id); assert.ok(w.x != null && w.y != null, w.id); assert.ok(w.src.length && w.src.every((k) => S[k]), w.id); assert.ok(T.ka.cr.kind[w.kind] && T.en.cr.state[w.state], w.id); if (w.shots) assert.ok(S[w.shots.src] && has(`photos/${w.shots.a}`) && has(`photos/${w.shots.b}`)); }
  assert.deepEqual(W.map((w) => w.date), W.map((w) => w.date).sort().reverse()); const l = W.find((w) => w.id === 'lift38'), b = L[l.b[0]]; assert.equal(b.num, '38'); assert.equal(d.md[b.md - 1].ka, 'II'); assert.equal(b.info.gates[9][0], l.x); assert.equal(L[W.find((w) => w.id === 'roof21').b[0]].num, '21');
});
test('the blocks of the queue are those of the map, and what counts for them is known', () => {
  for (const q of C.queue) { const b = L[q.b]; assert.equal(b.num, q.num, q.id); assert.equal(d.md[b.md - 1].ka, q.md, q.id); if (q.gate) assert.ok(b.info.gates.some((g) => g[2] === q.gate), q.id); for (const [k, [v, raw]] of Object.entries(measures(q, b))) assert.ok(v >= 0 && v <= 1 && Number.isFinite(raw), `${q.id} ${k}`); }
  assert.equal(new Set(C.queue.map((q) => q.id)).size, C.queue.length); const done = new Set(W.filter((w) => w.kind === 'lift' || w.kind === 'roof').flatMap((w) => w.b)); for (const q of C.queue) assert.ok(!done.has(q.b));
});
test('points add up, the order follows them, and the money goes to the front', () => {
  for (const k of ['lift', 'roof']) {
    const Q = queue(C, L, k, RULES[k], 100000), one = C.price[k].sum / C.price[k].n; assert.equal(Object.values(RULES[k]).reduce((a, v) => a + v), 100); assert.ok(Q.length >= 5); Q.forEach((o, i) => { assert.equal(o.no, i + 1); assert.ok(o.sum <= 100 && (!i || !o.q.state || o.sum <= Q[i - 1].sum)); assert.ok(Math.abs(Object.values(o.part).reduce((a, v) => a + v) - o.sum) < 1e-9); }); assert.equal(Q.filter((o) => o.paid).length, Math.min(Q.length, Math.floor(100000 / one)));
    const last = Q.at(-1), was = last.q.state; last.q.state = 3; const now = queue(C, L, k).find((o) => o.q === last.q); last.q.state = was; assert.ok(was === 3 || now.no < last.no, 'a worse condition brings a block forward'); for (const o of queue(C, L, k, Object.fromEntries(Object.keys(RULES[k]).map((m) => [m, 0])))) assert.equal(o.sum, 0);
    const top = queue(C, L, k)[0]; const s = top.q.state; top.q.state = 0; const Z = queue(C, L, k); top.q.state = s; assert.equal(Z.at(-1).q, top.q); assert.equal(Z.at(-1).paid, false, 'what works gets no money');
  }
});
test('both languages have the same words, and the examples are called examples', () => {
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? keys(v, `${p}${k}.`) : [`${p}${k}`])); assert.deepEqual(keys(T.ka.cr), keys(T.en.cr)); assert.match(T.en.cr.demo, /made up/); assert.match(T.ka.cr.demo, /გამოგონილია/); for (const l of ['ka', 'en']) for (const k of ['lift', 'roof']) for (const v of T[l].cr.howQ('1', '1', '1', k)) assert.ok(!/undefined|NaN/.test(v));
});
test('the lift keeps to its shaft and its floors, and goes as its condition says', async () => {
  const { Trip, shaft, GAIT } = await import('../src/world/liftview.js'), inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) if (R[i][1] > y !== R[j][1] > y && x < ((R[j][0] - R[i][0]) * (y - R[i][1])) / (R[j][1] - R[i][1]) + R[i][0]) c = !c; return c; };
  for (const q of [{ b: 185, gate: 10 }, ...C.queue.filter((o) => o.kind === 'lift')]) { const b = L[q.b], g = b.info.gates.find((v) => v[2] === q.gate), s = shaft(b, g); assert.ok(inside(b.rings[0], s.x, s.y), `${b.num}: the shaft stands inside`); assert.ok(!inside(b.rings[0], g[0] + s.n[0] * 4, g[1] + s.n[1] * 4), `${b.num}: the way out leads out`); }
  for (const st of [0, 1, 2, 3]) { const t = new Trip(9, st, 7), F = new Set(); let stuck = 0, open = 0; for (let i = 0; i < 12000; i++) { const was = t.at; t.step(0.03); assert.ok(t.at >= 0 && t.at <= 8); assert.ok(Math.abs(t.at - was) < 0.12, 'no jumps'); if (t.door > 0.02) { open++; assert.ok(Math.abs(t.at - Math.round(t.at)) < 1e-6, 'the door opens at a floor only'); } if (t.stuck) stuck++; F.add(Math.round(t.at)); } if (GAIT[st].v) assert.ok(F.size === 9 && open > 100); else assert.ok(F.size === 1 && stuck === 12000); assert.equal(stuck > 0, st > 1); }
});
