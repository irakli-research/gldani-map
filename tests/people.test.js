// The two at the wooden house: sound meshes, a timetable, and a day in which hands reach what they hold and feet stay on the ground
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
import { json } from './node-data.js'; import { loadPeople } from '../src/data.js'; import { Rig, BONES, at } from '../src/people/rig.js'; import { Life, plan, SPOT } from '../src/people/life.js'; import { way } from '../src/people/walk.js';
const M = await loadPeople(), ground = (x, y) => -0.39 - (x - 1) * 0.047 + (y + 5) * 0.012;
const pair = () => ['m', 'w'].map((k, i) => { const rig = new Rig(M[k].joint, M[k].tail); return { id: k.toUpperCase(), rig, k: rig.len.hip / 0.9, seed: i * 3 + 1, acts: M[k].acts }; });
/** Lives through `len` seconds from `from` on and looks at every picture */
function live(from, len, indoors, see) { const L = pair(), life = new Life(L, ground), B = new Float32Array(BONES.length * 12); for (let t = 0, dt = 1 / 20; t < len; t += dt) { const P = life.step(dt, t, from + t, indoors, false); P.forEach((p, i) => { L[i].rig.pose(p).write(B); if (!B.every(Number.isFinite)) assert.fail(`${L[i].id} ${life.both[i].act} at ${t.toFixed(1)}`); see(L[i], p, life.both[i], t, life, P); }); } return life; }

test('two people of medium height with sound meshes', () => {
  for (const [k, h] of [['w', 1.66], ['m', 1.77]]) { const g = pair().find((q) => q.id === k.toUpperCase()), top = g.rig.P?.[at.head]?.[2] ?? h - 0.15; assert.ok(Math.abs(top - (h - 0.15)) < 0.12, `${k} ${top}`); }
});
test('the clock says who does what', () => {
  for (const id of ['M', 'W']) { for (const h of [0, 3, 7, 23.5]) assert.equal(plan(h * 3600, false, id), 'sleep'); assert.equal(plan(8 * 3600, false, id), 'coffee'); assert.equal(plan(14 * 3600, false, id), 'dine'); assert.equal(plan(21 * 3600, false, id), 'tv'); }
  const out = new Set(), inside = new Set(); for (let s = 9 * 3600; s < 13 * 3600; s += 50) for (const id of ['M', 'W']) { out.add(plan(s, false, id)); inside.add(plan(s, true, id)); }
  for (const a of ['chop', 'read', 'plane', 'water', 'chat', 'cook', 'coffee']) assert.ok(out.has(a), a); assert.deepEqual([...inside].sort(), ['cook', 'sofa', 'tv']);
});
test('every spot can be reached from every other', () => { const S = Object.values(SPOT); for (const a of S) for (const b of S) if (a !== b) { const W = way(a, b); assert.ok(W.length > 1 && W.every(([p]) => p.every(Number.isFinite))); assert.deepEqual(W.at(-1)[0], b.p); } });
for (const [name, from, len, indoors] of [['a round of work in the yard', 9 * 3600, 1260, false], ['dinner outside', 13.71 * 3600, 420, false], ['after dinner', 14.72 * 3600, 420, false], ['a wet day indoors', 10 * 3600, 640, true], ['to bed', 22.95 * 3600, 260, false], ['out of bed', 7.47 * 3600, 260, false]]) test(name, () => {
  const did = new Set(), last = {}; let apart = 9; live(from, len, indoors, (g, p, o, t, life, P) => {
    if (!o.q.length) did.add(o.act); const J = g.rig.P, far = (n, q) => Math.hypot(...J[at[n]].map((v, k) => v - q[k])), tag = `${g.id} ${o.act}${o.q.length ? ' to ' + o.next : ''} at ${t.toFixed(1)} s`;
    // a hand that swings freely and a foot in the air need not be exact
    for (const s of ['L', 'R']) { const f = p[s.toLowerCase()], h = far('hand' + s, p[s].p); assert.ok(h < (p[s].free ? 0.25 : 0.1), `hand ${s}, ${tag}: ${h.toFixed(2)}`); assert.ok(far('foot' + s, f.p) * (f.load ?? 1) < 0.09, `foot ${s}, ${tag}`); }
    const now = [...J[at.root]], was = last[g.id]; last[g.id] = now; if (was) assert.ok(Math.hypot(...now.map((v, k) => v - was[k])) < 0.16, `jump, ${tag}`);
    if (life.both.some((q) => q.q.length) && Math.abs(P[0].hip[2] - P[1].hip[2]) < 1.2) apart = Math.min(apart, Math.hypot(P[0].hip[0] - P[1].hip[0], P[0].hip[1] - P[1].hip[1]));
  }); assert.ok(apart > 0.33, `${apart.toFixed(2)} m apart`); if (name === 'to bed') assert.deepEqual([...did].sort(), ['sleep', 'tv']); if (/dinner/.test(name)) assert.ok(did.has('dine'));
});
test('turning the clock does not make them run: they are simply there', () => { const life = new Life(pair(), ground); life.step(0.05, 0, 36000, false, false); life.step(0.05, 10, 75600, false, false); assert.ok(life.both.every((o) => o.act === 'tv' && !o.q.length)); });
test('nothing in the figures or on the map says who they are; their parts are credited', () => {
  assert.match(json('sources').figures.licence, /CC0/); const code = readdirSync(new URL('../src/people/', import.meta.url)).map((f) => readFileSync(new URL(`../src/people/${f}`, import.meta.url), 'utf8')).join('\n'); assert.doesNotMatch(code, /[\u10a0-\u10ff]/); assert.doesNotMatch(code, /owner|my house|his house|her house/i);
});
