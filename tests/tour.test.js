// The guided tour: its script, its scenes and the film that puts the two together.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { SCRIPT, SOURCES, VOICED, shown, spoken } from '../src/tour/script.js';
import { CHAPTERS, SCENES } from '../src/tour/scenes.js';
import { WORDS, SPOTS } from '../src/tour/words.js';
import { LEAD, TAIL, cut, guess, yearAt, beatAt, lineAt, reach, pose, between, flight } from '../src/tour/film.js';
import { T } from '../src/i18n.js';

const NOW = 2026.9, json = (f) => JSON.parse(readFileSync(new URL(`../public/data/${f}.json`, import.meta.url)));
const films = (l) => CHAPTERS.map((c) => { const words = Object.fromEntries(Object.entries(SCRIPT[c.id]).map(([b, q]) => [b, q[l].map(spoken)])); return [c, cut(SCENES[c.id], guess(words), NOW)]; });

test('the tour starts in microdistrict „ა“, visits every other one and then both lakes', () => {
  assert.equal(CHAPTERS[0].md, 'ა'); const md = CHAPTERS.filter((c) => c.md).map((c) => c.md); assert.equal(new Set(md).size, 10); assert.deepEqual(CHAPTERS.filter((c) => c.lake != null).map((c) => c.lake).sort(), [0, 1]);
  for (let i = 1; i < CHAPTERS.length; i++) assert.ok(CHAPTERS[i].hour > CHAPTERS[i - 1].hour, 'the day goes on');
});

test('every beat has a scene and the same number of lines in both languages', () => {
  assert.deepEqual(Object.keys(SCRIPT), CHAPTERS.map((c) => c.id));
  for (const c of CHAPTERS) { assert.deepEqual(Object.keys(SCENES[c.id]), Object.keys(SCRIPT[c.id]), c.id); for (const [b, q] of Object.entries(SCRIPT[c.id])) { assert.ok(q.ka.length && q.ka.length === q.en.length, `${c.id}.${b}`); const y = SCENES[c.id][b].y; if (Array.isArray(y)) assert.ok(y.length <= q.ka.length + 1, `${c.id}.${b}: a year without a line`); } }
});

test('lines are short enough for the screen, in the right letters, and are read as words', () => {
  for (const [c, B] of Object.entries(SCRIPT)) for (const [b, q] of Object.entries(B)) for (const l of ['ka', 'en']) for (const s of q[l]) { const at = `${c}.${b} ${l}: ${s}`; assert.ok(shown(s).length <= 150, at); assert.doesNotMatch(shown(s), /[[\]|]|—/, at); assert.doesNotMatch(spoken(s), /[[\]|0-9]/, at); if (l === 'en') assert.doesNotMatch(s, /[ა-ჰ]/, at); }
});

test('marks, kinds of places, words and sources exist', () => {
  const src = json('sources'), keys = new Set(JSON.stringify(src).match(/"[\w.]+"/g).map((k) => k.slice(1, -1)));
  for (const c of CHAPTERS) { for (const k of SOURCES[c.id]) assert.ok(keys.has(k), k); for (const q of Object.values(SCENES[c.id])) { for (const m of q.marks || []) { assert.ok(SPOTS[m], m); assert.ok(WORDS.ka.marks[m] && WORDS.en.marks[m], m); } for (const k of q.cats || []) assert.ok(T.ka.cat[k] && T.en.cat[k], k); } }
  assert.deepEqual(Object.keys(WORDS.ka).sort(), Object.keys(WORDS.en).sort());
});

test('beats follow one another without a gap, and each line is on the screen at its time', () => {
  for (const l of ['ka', 'en']) for (const [c, F] of films(l)) {
    assert.equal(F.beats[0].from, -LEAD); F.beats.forEach((b, i) => { if (i) assert.equal(b.from, F.beats[i - 1].to, c.id); assert.ok(b.to >= b.t1); b.lines.forEach(([a, z], n) => { const t = (a + z) / 2; assert.equal(beatAt(F.beats, t), i, c.id); assert.equal(lineAt(b, t), n, c.id); }); }); assert.equal(F.end, F.beats.at(-1).t1 + TAIL); assert.equal(lineAt(F.beats[0], -1), -1);
  }
});

test('years never leave 1968 to today and end in the present', () => {
  for (const [c, F] of films('ka')) { let was = 0; for (let t = -LEAD; t <= F.end; t += 0.1) { const y = yearAt(F.years, t, NOW); assert.ok(y >= 1968 && y <= NOW, `${c.id} ${t} ${y}`); assert.ok(t < -LEAD + 0.2 || Math.abs(y - was) < 5, `${c.id}: the year jumps at ${t}`); was = y; } assert.equal(yearAt(F.years, F.end, NOW), NOW, c.id); }
  for (const [, F] of films('ka')) assert.ok(F.years.every((k, i, K) => !i || k[0] >= K[i - 1][0]));
});

test('the camera arrives before the next beat begins, and goes the short way round', () => {
  for (const [c, F] of films('ka')) F.beats.forEach((b, i) => { if (!i) return; const P = (q) => ({ x: q.scene.at?.[0] ?? 0, y: q.scene.at?.[1] ?? 0, z: 0, dist: 900, az: q.scene.az, el: q.scene.el }); assert.ok(flight(P(F.beats[i - 1]), P(b)) < b.to - b.from, `${c.id}.${b.id}`); });
  const a = { x: 0, y: 0, z: 0, dist: 500, az: 350, el: 30 }, b = { x: 100, y: 50, z: 4, dist: 900, az: 20, el: 40 }, o = {}; between(a, b, 0.5, o); assert.ok(Math.abs(((o.az % 360) + 360) % 360 - 5) < 1e-6); between(a, b, 1, o); assert.ok(Math.abs(o.x - 100) + Math.abs(o.dist - 900) < 1e-6); between(a, b, 0, a); assert.equal(a.x, 0);
  assert.equal(pose({ x: 1, y: 2, z: 3, dist: 100, az: 10, el: 20, turn: 2, near: 0, t: 5 }, 7, o).az, 14);
});

test('a narrow screen stands farther off than a wide one, within limits', () => {
  const q = { w: 700, h: 400, el: 35 }; assert.ok(reach(q, 0.8) >= reach(q, 1.6)); for (const a of [0.4, 1, 2.4]) { const d = reach({ w: 9000, h: 9000, el: 40 }, a); assert.ok(d >= 60 && d <= 4300); }
});

test('a language is called voiced only when its recording is there', () => { for (const l of VOICED) { const V = json(`tour-${l}`); for (const c of CHAPTERS) { assert.ok(existsSync(new URL(`../public/tour/${l}-${c.id}.mp3`, import.meta.url))); for (const [b, q] of Object.entries(SCRIPT[c.id])) assert.equal(V[c.id][b].length, q[l].length, `${c.id}.${b}`); } } });

test('the numbers of blocks in the text are those of the map', async () => {
  const { board } = await import('./node-data.js'), { buildBuildings } = await import('../src/world/buildings.js'), d = await board(), L = buildBuildings(d, json('blocks')).list;
  for (const c of CHAPTERS.filter((q) => q.md)) { const n = L.filter((b) => b.kind === 1 && b.md === d.md.findIndex((m) => m.ka === c.md) + 1).length;
    for (const [l, re] of [['ka', /(?:^|\s)([0-9]+) (?:საცხოვრებელი )?კორპუს(?:ი|ში)(?![ა-ჰ])/], ['en', /\b([0-9]+) (?:apartment )?blocks/]]) for (const q of Object.values(SCRIPT[c.id])) for (const s of q[l]) { const m = shown(s).match(re); if (m) assert.equal(+m[1], n, `${c.id} ${l}: ${shown(s)}`); } }
});
