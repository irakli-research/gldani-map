import test from 'node:test'; import assert from 'node:assert/strict';
import { json } from './node-data.js'; import { TO, Reach, about, home, nearest } from '../src/ui/reach.js'; import { Marks } from '../src/ui/marks.js'; import { T } from '../src/i18n.js'; import { SQUARES } from '../src/rows/squareplace.js'; import { PLAY } from '../src/rows/gparkplace.js';

/** Small town: blocks 0 to 3, a garage, a house; stops at both ends, a shop, a market, a playground */
const B = (id, cx, cy, kind = 1, more = {}) => ({ id, cx, cy, kind, top: 30, area: 400, num: String(id), ...more }), LIST = [B(0, 0, 10), B(1, 40, 0), B(2, 160, 0), B(3, 200, 30), B(4, 5, 5, 3), B(5, 190, 0, 2)], STOPS = [{ x: 0, y: 0, z: 1 }, { x: 200, y: 0, z: 2 }];
const PLACES = [{ id: 'a', cat: 'grocery', x: 100, y: 0, z: 0, ka: 'მაღაზია', en: 'Shop' }, { id: 'b', cat: 'cafe', x: 0, y: 0, z: 0 }, { id: 'c', cat: 'market', x: 300, y: 0, z: 0, ka: 'ბაზარი', en: 'Market' }, { id: 'd', cat: 'playground', x: 50, y: 50, z: 0 }];
const town = () => {
  const app = { s: { mode: 'layers', paint: 'stop', lang: 'en', sel: null }, rig: {}, places: PLACES, t: T.en, nm: (o) => o.en, d: { stops: [['s0', 'პირველი', 'First'], ['s1', 'მეორე', 'Second']] }, w: { model: { list: LIST }, props: { stops: STOPS } }, labels: { hover: null, byId: new Map(LIST.filter((b) => b.kind === 1).map((b) => [b.id, { b, id: `b${b.id}`, x: b.cx, y: b.cy, z: 30 }])), nameless: () => null }, paint: { times: 0, colour() { this.times++; }, scheme: () => ({ f: () => '#123456' }) } };
  const R = (app.reach = new Reach(app)); return { app, R, at: (id, dt = 16) => { app.labels.hover = id; return R.tick(dt, false); } };
};

test('every building is measured to the nearest place, and to no other', () => {
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 1000, list = Array.from({ length: 300 }, (_, id) => ({ id, cx: rnd(), cy: rnd() })), pts = Array.from({ length: 40 }, () => ({ x: rnd(), y: rnd() })), n = nearest(list, pts);
  for (const b of list) { const all = pts.map((p) => Math.hypot(p.x - b.cx, p.y - b.cy)), m = Math.min(...all); assert.ok(Math.abs(n.d[b.id] - m) < 1e-3); assert.equal(n.i[b.id], all.indexOf(m)); }
});
test('the places of all stops together take every home once', () => {
  const { R, at } = town(), seen = []; for (const i of STOPS.keys()) { at(`h${i}`); seen.push(...R.of); assert.equal(R.rays.length, R.of.size); } assert.deepEqual(seen.sort(), LIST.filter(home).map((b) => b.id));
});
test('pointing at a building draws one line to its place, at a place one to each of its buildings', () => {
  const { app, R, at } = town(); assert.equal(at(null), false); assert.equal(R.rays, null); assert.equal(R.k, 'stop'); assert.equal(R.cats, null);
  assert.equal(at('b1'), true, 'the line grows'); assert.equal(R.link, 'h0'); assert.deepEqual(R.rays.map((q) => [q.from, q.to, q.dash]), [[[40, 0, 30], [0, 0, 1], true]]); assert.equal(app.paint.times, 0, 'the colours stay as they are');
  assert.equal(at('b1', 1000), false); assert.equal(R.a, 1); at('h1'); assert.deepEqual([...R.of], [2, 3, 5]); assert.deepEqual(R.blocks.map((q) => q.b.id), [2, 3]); assert.equal(R.a < 1, true); assert.equal(app.paint.times, 1); assert.equal(R.link, null);
  at(null); assert.equal(R.of, null); assert.equal(R.rays, null); assert.equal(app.paint.times, 2, 'all get their colour back');
  at('b4'); assert.equal(R.rays, null, 'a garage has no distance');
});
test('what is chosen shows its lines until something else is pointed at', () => {
  const { app, R, at } = town(); app.s.sel = { kind: 'stop', id: 1 }; at(null); assert.equal(R.p, 1); at('b0'); assert.equal(R.b, 0); assert.equal(R.of, null); at(null); assert.equal(R.p, 1); app.s.sel = { kind: 'building', id: 2 }; at(null); assert.equal(R.link, 'h1');
});
test('the lines do not blink while a mouse button is down', () => {
  const { app, R, at } = town(); at('h1', 1000); app.held = true; at(null); assert.equal(R.p, 1); assert.equal(R.a, 1); app.held = false; at('h1'); assert.equal(R.a, 1); assert.equal(app.paint.times, 1); at(null); assert.equal(R.p, -1);
});
test('each distance has its own places, and they leave together with it', () => {
  const { app, R, at } = town(); app.s.paint = 'shopd'; at('b2'); assert.equal(R.link, 'qa'); assert.equal(R.cats, TO.shopd); assert.equal(R.name(R.to.shopd.i[3]), 'Shop'); app.s.paint = 'parkd'; at('b2'); assert.equal(R.link, 'qd'); assert.equal(R.name(0), T.en.cat.playground, 'without a name it says what it is');
  for (const out of [() => (app.s.paint = 'floors'), () => (app.s.mode = 'district'), () => (app.past = true), () => (app.rig.walk = {}), () => (app.s.tour = {})]) { Object.assign(app, { past: false }); Object.assign(app.s, { mode: 'layers', paint: 'parkd', tour: null }); app.rig.walk = null; at('qd'); assert.ok(R.of); out(); at('qd'); assert.equal(R.k, null); assert.equal(R.cats, null); assert.equal(R.of, null); assert.equal(R.rays, null); }
});
test('the words: how far and to where, how many and how near', () => {
  const { app, R, at } = town(); at(null); assert.deepEqual(R.facts(LIST[1], T.en), [{ label: 'To the stop', value: '40 m' }, { value: 'First' }]); assert.deepEqual(R.facts(LIST[4], T.en), []); assert.deepEqual(R.sum('h1', T.en).map((q) => q.value), ['2 blocks, 1 house', '10–40 m']); assert.deepEqual(R.sum('b1', T.en), []);
  app.s.paint = 'shopd'; at(null); assert.deepEqual(R.sum('qc', T.en), [{ value: T.en.l.noHomes }]);
  const keys = (o) => Object.keys(o).sort(); assert.deepEqual(keys(T.ka.l), keys(T.en.l)); for (const k of ['to', 'point']) for (const t of [T.ka, T.en]) assert.deepEqual(keys(t.l[k]), keys(TO)); assert.equal(T.ka.l.homes(3, 0), '3 კორპუსი'); assert.equal(T.en.l.homes(1, 2), '1 block, 2 houses');
});
test('a line ends where the eye ends, never behind it', () => {
  const drawn = [], g = new Proxy({}, { get: (_, k) => (k === 'moveTo' || k === 'lineTo' ? (x, y) => drawn.push([x, y]) : () => {}), set: () => true }), e = { W: 800, H: 600, project: (x) => (x > 0 ? [x, 300, x] : null) };
  Marks.prototype.lines.call({ g }, e, [{ from: [400, 0, 0], to: [-400, 0, 0], color: '#fff', w: 2 }], 1); assert.ok(drawn.length); for (const [x, y] of drawn) assert.ok(x > 0 && x <= 400 && y === 300);
});
test('the playgrounds: all that the map shows are on the list, once, and say what is not certain about them', () => {
  const P = json('places').p.filter((p) => p.cat === 'playground'), S = json('sources'), near = (x, y, r) => P.filter((p) => Math.hypot(p.x - x, p.y - y) < r); assert.equal(P.length, 31);
  for (const [n, , , , things] of SQUARES) for (const [piece, x, y] of things) if (piece === 'castle') assert.ok(near(x, y, 26).length, `${n} ${x} ${y}`); // a tower to play on belongs to a playground of the list
  assert.equal(near(...PLAY, 6).length, 1, 'Gldani park, where the photographs show it'); assert.equal(near(-169.9, 110.7, 60).length, 0); for (const [i, p] of P.entries()) for (const q of P.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 40, `${p.id} ${q.id}`);
  const ours = P.filter((p) => p.id.startsWith('z:')); assert.equal(ours.length, 11); for (const p of ours) { assert.ok(p.md, p.id); for (const k of p.src) assert.ok(S[k], k); assert.ok(p.src.some((k) => k !== 'esri') || p.sat, `${p.id} rests on satellite pictures alone and says so`); }
});
test('a distance to a place that is only roughly known says so', () => {
  const { app, R, at } = town(); app.s.paint = 'parkd'; Object.assign(R.to.parkd.pts[0], { pos_c: 'crowns', sat: true }); at(null); assert.equal(R.metres(LIST[1], T.en), `≈${Math.round(R.to.parkd.d[1])} m`); const rows = R.sum('qd', T.en).map((q) => q.value); assert.match(rows[1], /^≈\d+–\d+ m$/); assert.deepEqual(rows.slice(2), [T.en.p.approx, T.en.p.sat]);
  delete PLACES[3].pos_c; delete PLACES[3].sat; assert.equal(about({}), ''); assert.equal(about({ pos_c: 'mall' }), ''); assert.ok(T.ka.p.sat && T.ka.p.approx);
});
