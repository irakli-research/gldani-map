// The cats: five coats on one sound mesh, and half an hour of their life that never leaves free ground
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { board, json } from './node-data.js'; import { loadCats } from '../src/data.js'; import { CATS, BONES } from '../src/cats/form.js'; import { Body } from '../src/cats/body.js'; import { Clowder } from '../src/cats/mind.js'; import { Place } from '../src/cats/place.js'; import { furniture } from '../src/cats/things.js'; import { BITS, loud } from '../src/cats/sound.js';
const d = await board(), M = await loadCats(CATS, './data/'), m = { ...Object.values(d.models).find((q) => q.form === 'aframe') }; m.z ??= d.ground(m.x, m.y); const P = new Place(m, (x, y) => d.ground(x, y)), B = new Float32Array(BONES.length * 12);
/** The same chances every time */
const dice = (seed) => { let q = seed; Math.random = () => (q = (q * 16807) % 2147483647) / 2147483647; };
/** minutes of their day; returns what was seen and heard */
function live(seed, minutes, ctx) {
  dice(seed); const G = CATS.map((c, i) => ({ c, body: new Body(c, 0, 0, 0, i * 0.37) })), acts = new Set(), say = {}, angry = new Set(), licks = new Set(), marks = [], pairs = new Set(), W = new Clowder(G, P, { say: (g, k) => { say[k] = (say[k] || 0) + 1; if (/growl|yowl|hiss|scream/.test(k)) angry.add(g.c.id); }, mark: (p, k) => marks.push([p, k]) }); let door = 0, away = 0, n = 0, lies = 0, indoors = 0; W.scatter(ctx);
  for (let k = 0; k < minutes * 60 * 30; k++) {
    door += Math.max(-0.05, Math.min(0.06, (W.ask ? 0.55 : 0) - door)); W.step(1 / 30, { door, eye: [840, 755, 90], people: [[854, 775]], ...ctx }); if (W.two) pairs.add(`${W.two.kind} ${W.two.a.c.id} ${W.two.b.c.id}`);
    for (const g of G) { const b = g.body; acts.add(g.act); if (g.steps[0]?.lickCat) licks.add(`${g.c.id} ${g.steps[0].lickCat.c.id}`); assert.ok(Number.isFinite(b.x + b.y + b.z + b.a), `${g.c.id} ${g.act}`); if (k % 60) continue; n++; b.pose(); b.bones(B); assert.ok(B.every(Number.isFinite), `${g.c.id} ${g.act}`); if (b.lie === 'curl') lies++; if (P.inside(b.x, b.y)) indoors++; if (!g.on && !b.hop && !P.inside(b.x, b.y) && !P.out2.is(b.x, b.y)) away++; assert.ok(Math.hypot(b.x - m.x, b.y - m.y) < 70, `${g.c.id} strayed`); }
  }
  return { acts, say, angry, licks, marks, pairs: [...pairs], away: away / n, curled: lies / n, indoors: indoors / n };
}
test('five cats share one sound mesh and each has a coat of its own', () => {
  assert.deepEqual(CATS.map((c) => c.name), ['დარქი', 'ვივი', 'ჩილი-ვილი', 'კრავა', 'დრამა']); const n = M.pos.length / 3; assert.ok(M.idx.length / 3 > 50000); for (const i of M.idx) if (i >= n) assert.fail(`point ${i}`); for (const v of M.bi) if (v >= BONES.length) assert.fail(`bone ${v}`);
  const mean = CATS.map(({ id }) => { const c = M.col[id]; assert.equal(c.length, n * 4); const s = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) s[k] += c[i * 4 + k] / n; return s; }); for (let i = 0; i < 5; i++) for (let k = 0; k < i; k++) assert.ok(Math.hypot(...mean[i].map((v, q) => v - mean[k][q])) > 12, `${CATS[i].id} looks like ${CATS[k].id}`);
  const [grey, clay, black, , white] = mean; assert.ok(white[1] > grey[1] && clay[1] > grey[1] && grey[1] > black[1]); assert.ok(clay[0] - clay[2] > 25, 'clay is warm');
});
test('in forty minutes they run, play, rest, call, sleep, eat, relieve themselves and quarrel, on free ground', () => {
  const r = live(7, 40, { hour: 10, bad: 0 }); for (const a of ['nap', 'sit', 'roam', 'lick', 'eat', 'poo', 'pee', 'ball']) assert.ok(r.acts.has(a), a); for (const k of ['chase', 'friend', 'fight']) assert.ok(r.pairs.some((p) => p.startsWith(k)), k); for (const k of ['meow', 'purr', 'hiss']) assert.ok(r.say[k], k); assert.ok(r.say.purr < 60, `${r.say.purr} purrs`); assert.ok(r.marks.some(([, k]) => k === 'earth')); assert.ok(r.curled > 0.05, `${r.curled} curled`); assert.ok(r.away < 0.004, `${r.away} off free ground`);
});
test('კრავა alone quarrels and makes the angry sounds, the other four wash one another', () => {
  const R = [live(7, 40, { hour: 10, bad: 0 }), live(5, 40, { hour: 15, bad: 1 })], pairs = R.flatMap((r) => r.pairs); for (const p of pairs) { const [kind, a, b] = p.split(' '); if (kind === 'fight') assert.ok(a === 'krava' && b !== 'krava', p); else assert.ok(a !== 'krava' && b !== 'krava', p); }
  for (const r of R) assert.deepEqual([...r.angry], ['krava']); const licks = new Set(R.flatMap((r) => [...r.licks])); assert.ok(licks.size >= 8, [...licks].join()); for (const l of licks) { assert.doesNotMatch(l, /krava/); assert.ok(licks.has(l.split(' ').reverse().join(' ')), `${l}, never back`); }
});
test('their voices are heard from close by only', () => { for (const k of Object.keys(BITS)) { assert.ok(loud(k, 3) > 0.1, k); assert.equal(loud(k, 24), 0); assert.ok(loud(k, 14) < loud(k, 3) * 0.6, k); } });
test('at night and in the rain they keep to dry places', () => { const r = live(11, 20, { hour: 23.6, bad: 2 }); assert.ok(r.indoors > 0.3, `${r.indoors} indoors`); assert.ok(r.away < 0.004); });
test('a tap wakes a sleeper gently and never breaks off a meal', () => { dice(3); const G = CATS.map((c) => ({ c, body: new Body(c, 0, 0, 0, 0) })), heard = [], W = new Clowder(G, P, { say: (g, k) => heard.push(k), mark() {} }), ctx = { hour: 14, bad: 0, eye: [850, 765, 80], people: [], door: 1 }; W.scatter(ctx); for (const act of ['nap', 'eat']) { const g = G[0]; W[act](g); for (let i = 0; i < 30 * 60 && !(act === 'nap' ? g.act === 'nap' && g.steps[0]?.sleep : g.steps[0]?.eat); i++) W.step(1 / 30, ctx); const was = g.act; heard.length = 0; W.greet(g); assert.equal(g.act, was); assert.ok(heard.length > 0); } });
test('tree and bowls are whole, and every sound lies in the file', () => { const k = furniture(); assert.ok(k.i.length > 3000); for (const v of k.p) assert.ok(Number.isFinite(v)); let end = 0; for (const L of Object.values(BITS)) for (const [a, l] of L) { assert.ok(a >= 0 && l > 0.3); end = Math.max(end, a + l); } assert.ok(end < 29.5); assert.match(json('sources').meow.licence, /CC0/); });
test('nothing says whose cats they are', () => { for (const f of readdirSync('src/cats')) { const s = readFileSync(`src/cats/${f}`, 'utf8'); assert.doesNotMatch(s, /owner|my cats?\b|my house|his (house|cats)|her (house|cats)/i, f); } });
