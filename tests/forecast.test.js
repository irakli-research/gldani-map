// The forecast is only as good as the data under it: it must know the same building sites, homes and playgrounds as the map, and its sums must hold.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load, about, total, pressed, find } from '../src/ui/outlook.js';
import { T } from '../src/i18n.js';

const J = (n) => JSON.parse(readFileSync(new URL(`../public/data/${n}.json`, import.meta.url), 'utf8')), f = J('forecast'), C = J('construction'), S = J('sources'), P = J('places').p;

test('every site under construction is in the forecast, and only those', () => assert.deepEqual(f.sites.map((s) => s.id).sort(), C.projects.filter((p) => p.status === 'building').map((p) => p.id).sort()));
test('low, likely and high stand in this order, and flats told by a developer stay as told', () => {
  for (const s of f.sites) { if (!s.people) continue; assert.ok(s.people[0] <= s.people[1] && s.people[1] <= s.people[2], s.id); assert.ok(s.flats[0] <= s.flats[1] && s.flats[1] <= s.flats[2], s.id); if (s.how === 'told') assert.equal(new Set(s.flats).size, 1); assert.ok(s.people[1] / s.flats[1] < f.rates.full + 0.05, `${s.id}: nobody lives denser than in the census`); }
  const p = total(f, 'people', 1); assert.ok(p > 8000 && p < 16000); assert.ok(Math.abs(p * f.rates.kinder / 100 - f.kids[1]) < 15);
});
test('the children of the sites are the children of the schools', () => {
  for (const i of [0, 1, 2]) assert.ok(Math.abs(f.schools.reduce((a, s) => a + s.more[i], 0) - (total(f, 'people', i) * f.rates.first) / 100) < 1);
  for (const s of f.schools) for (const id of s.of) assert.equal(f.sites.find((q) => q.id === id).school[0][0], s.no); for (const s of f.sites) if (s.school) assert.ok(s.school[0][1] <= s.school[1][1]);
});
test('a school is short, tight or free by its places', () => {
  const s = (more, a, b) => ({ more: [0, more, 0], free: [a, b] }); assert.equal(load(s(5, 0, 0)), 'none'); assert.equal(load(s(15, 0, 40)), 'late'); assert.equal(load(s(16, 17, 0)), 'tight'); assert.equal(load(s(6, 52, 0)), 'room');
  const L = pressed(f).map(load), R = ['none', 'late', 'tight', 'room']; assert.deepEqual(L, [...L].sort((a, b) => R.indexOf(a) - R.indexOf(b)));
});
test('the spots stand apart from playgrounds, and what they serve adds up', () => {
  const play = P.filter((p) => p.cat === 'playground' && !p.yard); for (const q of f.squares) { assert.ok(q.room >= 9 && q.new <= q.all && q.homes.length); for (const p of play) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 60, p.id); }
  assert.ok(f.together <= f.far && f.together <= f.squares.reduce((a, q) => a + q.new, 0) && f.together >= f.squares[0].new); assert.ok(f.far < f.families && f.lack < f.families); assert.ok(f.areas.every((q, i) => !i || q.new <= f.areas[i - 1].new));
  const all = new Set(f.lacking); for (const a of f.areas) for (const i of a.homes) assert.ok(all.has(i));
});
test('ids lead to what they name, numbers are rounded, sources exist, texts speak', () => {
  const app = { outlook: f }; assert.equal(find(app, 'q0'), f.squares[0]); assert.equal(find(app, 'a0'), f.areas[0]); assert.equal(find(app, `s${f.schools[0].no}`), f.schools[0]); assert.equal(about(11383), 11400); assert.equal(about(94), 90);
  for (const k of ['geostat_done', 'geostat_2024', 'schools_places', 'bm_kinder', 'aiib_metro', 'myc_tbilisi', 'geoln', 'esri', 'osm']) assert.ok(S[k], k);
  for (const l of ['ka', 'en']) for (const v of [...T[l].nx.howGrowth(f), ...T[l].nx.howSquare(f), ...T[l].nx.howSchool(f)]) assert.ok(!/undefined|NaN/.test(v));
});
test('no names of people, phones or addresses of mail in the file', () => assert.ok(!/@|\+995|\b5\d{8}\b|director|დირექტორ/.test(JSON.stringify(f))));
