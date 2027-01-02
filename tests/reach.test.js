import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { loadReach } from '../src/data.js'; import { buildBuildings } from '../src/world/buildings.js'; import { TO, Reach, about, flats, home, mark, nearest } from '../src/ui/reach.js'; import { Marks } from '../src/ui/marks.js'; import { T } from '../src/i18n.js'; import { SQUARES } from '../src/rows/squareplace.js'; import { PLAY } from '../src/rows/gparkplace.js';

/** Small town: blocks 0 to 3, a garage, a house; stops at both ends, a shop, a market, a playground, and one more playground beyond the edge */
const B = (id, cx, cy, kind = 1, more = {}) => ({ id, cx, cy, kind, top: 30, area: 400, num: String(id), ...more }), LIST = [B(0, 0, 10), B(1, 40, 0), B(2, 160, 0), B(3, 200, 30), B(4, 5, 5, 3), B(5, 190, 0, 2)], STOPS = [{ x: 0, y: 0, z: 1 }, { x: 200, y: 0, z: 2 }];
const PLACES = [{ id: 'a', cat: 'grocery', sub: 'convenience', x: 100, y: 0, z: 0, ka: 'მაღაზია', en: 'Shop' }, { id: 'b', cat: 'cafe', x: 0, y: 0, z: 0 }, { id: 'c', cat: 'market', x: 300, y: 0, z: 0, ka: 'ბაზარი', en: 'Market' }, { id: 'd', cat: 'playground', x: 50, y: 50, z: 0 }, { id: 'e', cat: 'grocery', sub: 'honey', x: 160, y: 2, z: 0 }];
/** Its ways on foot run round one corner, first along x and then along y */
const far = () => {
  const lists = { stop: ['s0', 's1'], shopd: ['a', 'c'], parkd: ['d', 'out'] }, beyond = { out: { x: 230, y: -40, k: 'parkd' } }, bin = {}, at = { s0: STOPS[0], s1: STOPS[1], out: beyond.out, ...Object.fromEntries(PLACES.map((p) => [p.id, p])) };
  for (const [k, L] of Object.entries(lists)) { const D = LIST.map((b) => { const m = L.map((id) => Math.abs(at[id].x - b.cx) + Math.abs(at[id].y - b.cy)), i = m.indexOf(Math.min(...m)), p = at[L[i]]; return { i, m: m[i], way: [b.cx, b.cy, p.x, b.cy, p.x, p.y] }; }); Object.assign(bin, { [`${k}_i`]: Uint16Array.from(D, (q) => q.i), [`${k}_m`]: Uint16Array.from(D, (q) => q.m), [`${k}_lo`]: Uint16Array.from(D, (q, i) => q.m - (i === 1 ? 15 : 0)), [`${k}_hi`]: Uint16Array.from(D, (q) => q.m), [`${k}_n`]: Uint8Array.from(D, () => 3), [`${k}_xy`]: Int16Array.from(D.flatMap((q) => q.way), (v) => v * 4) }); }
  return { lists, beyond, bin, lived: [], hotel: [] };
};
const town = (foot = false) => {
  const app = { D: { far: far() }, s: { mode: 'layers', paint: 'stop', foot, lang: 'en', sel: null }, rig: {}, places: PLACES, t: T.en, nm: (o) => o.en || '', d: { stops: [['s0', 'პირველი', 'First'], ['s1', 'მეორე', 'Second']] }, w: { gz: () => 5, model: { list: LIST }, props: { stops: STOPS } }, labels: { hover: null, byId: new Map(LIST.filter((b) => b.kind === 1).map((b) => [b.id, { b, id: `b${b.id}`, x: b.cx, y: b.cy, z: 30 }])), nameless: () => null }, paint: { times: 0, colour() { this.times++; }, scheme: () => ({ f: () => '#123456' }) } };
  const R = (app.reach = new Reach(app)); return { app, R, at: (id, dt = 16) => { app.labels.hover = id; return R.tick(dt, false); } };
};
const ends = (q) => [[...q.path.slice(0, 3)], [...q.path.slice(-3)]], long = (P) => { let m = 0; for (let i = 3; i < P.length; i += 3) m += Math.hypot(P[i] - P[i - 3], P[i + 1] - P[i - 2]); return m; };

test('every building is measured to the nearest place, and to no other', () => {
  let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 1000, list = Array.from({ length: 300 }, (_, id) => ({ id, cx: rnd(), cy: rnd() })), pts = Array.from({ length: 40 }, () => ({ x: rnd(), y: rnd() })), n = nearest(list, pts);
  for (const b of list) { const all = pts.map((p) => Math.hypot(p.x - b.cx, p.y - b.cy)), m = Math.min(...all); assert.ok(Math.abs(n.d[b.id] - m) < 1e-3); assert.equal(n.i[b.id], all.indexOf(m)); }
});
test('the places of all stops together take every home once', () => {
  const { R, at } = town(), seen = []; for (const i of STOPS.keys()) { at(`h${i}`); seen.push(...R.of); assert.equal(R.rays.length, R.of.size); } assert.deepEqual(seen.sort(), LIST.filter(home).map((b) => b.id));
});
test('pointing at a building draws one line to its place, at a place one to each of its buildings', () => {
  const { app, R, at } = town(); assert.equal(at(null), false); assert.equal(R.rays, null); assert.equal(R.k, 'stop'); assert.equal(R.cats, null);
  assert.equal(at('b1'), true, 'the line grows'); assert.equal(R.link, 'h0'); assert.equal(R.rays.length, 1); assert.deepEqual(ends(R.rays[0]), [[40, 0, 30], [0, 0, 1]]); assert.equal(R.rays[0].dash, true); assert.equal(app.paint.times, 0, 'the colours stay as they are');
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
  const { app, R, at } = town(); app.s.paint = 'shopd'; at('b2'); assert.equal(R.link, 'qa'); assert.equal(R.cats, TO.shopd); assert.equal(R.name(R.at('shopd').i[2]), 'Shop'); assert.equal(R.has(PLACES[0]), true); assert.equal(R.has(PLACES[4]), false, 'honey is not food enough'); app.s.paint = 'parkd'; at('b1'); assert.equal(R.link, 'qd'); assert.equal(R.name(0), T.en.cat.playground, 'without a name it says what it is');
  for (const out of [() => (app.s.paint = 'floors'), () => (app.s.mode = 'district'), () => (app.past = true), () => (app.rig.walk = {}), () => (app.s.tour = {})]) { Object.assign(app, { past: false }); Object.assign(app.s, { mode: 'layers', paint: 'parkd', tour: null }); app.rig.walk = null; at('qd'); assert.ok(R.of); out(); at('qd'); assert.equal(R.k, null); assert.equal(R.cats, null); assert.equal(R.of, null); assert.equal(R.rays, null); }
});
test('the words: how far and to where, how many and how near', () => {
  const { app, R, at } = town(); at(null); assert.deepEqual(R.facts(LIST[1], T.en), [{ label: 'To the stop in a straight line', value: '40 m' }, { value: 'First' }]); assert.deepEqual(R.facts(LIST[4], T.en), []); assert.deepEqual(R.sum('h1', T.en).map((q) => q.value), ['2 blocks, 1 house', '10–40 m']); assert.deepEqual(R.sum('b1', T.en), []);
  app.s.paint = 'shopd'; at(null); assert.deepEqual(R.sum('qa', T.en).map((q) => q.value), ['4 blocks, 1 house', '60–104 m']); assert.deepEqual(R.sum('qc', T.en), [{ value: T.en.l.noHomes }]);
  const keys = (o) => Object.keys(o).sort(); assert.deepEqual(keys(T.ka.l), keys(T.en.l)); for (const k of ['to', 'point', 'who']) for (const t of [T.ka, T.en]) assert.deepEqual(keys(t.l[k]), keys(TO)); assert.equal(T.ka.l.homes(3, 0), '3 კორპუსი'); assert.equal(T.en.l.homes(1, 2), '1 block, 2 houses');
});
test('on foot: the way itself is drawn, on the ground, and the words tell the entrances', () => {
  const { app, R, at } = town(true); at('b1', 1000); assert.equal(R.foot, true); assert.equal(R.at('stop').d[1], 40); const W = R.rays[0].path; assert.deepEqual(ends(R.rays[0]), [[40, 0, Math.fround(5.4)], [0, 0, 1]]); assert.ok(Math.abs(long(W) - 40) < 0.01); assert.ok(W.length / 3 >= 5, 'it takes up the height of the ground on the way'); for (let i = 5; i < W.length - 3; i += 3) assert.ok(Math.abs(W[i] - 5.4) < 1e-5);
  assert.deepEqual(R.facts(LIST[1], T.en), [{ label: 'To the stop on foot', value: '40 m' }, { label: 'By entrance', value: '25–40 m' }, { value: 'First' }]); assert.deepEqual(R.facts(LIST[2], T.en).length, 2, 'entrances that lie close together are not told apart');
  assert.equal(at('b3'), true); assert.equal(R.at('stop').d[3], 30); at('h1', 1000); for (const q of R.rays) { const [a, b] = ends(q); assert.deepEqual(a, [200, 0, 2], 'from the place outwards'); assert.ok(LIST.some((o) => R.of.has(o.id) && o.cx === b[0] && o.cy === b[1])); } const m = R.rays.map((q) => long(q.path)); assert.deepEqual(m.slice(0, 2), [40, 30], 'blocks first, and the nearest last');
  const was = R.sig; app.s.foot = false; at('h1'); assert.notEqual(R.sig, was); assert.equal(R.rays[0].path[2], 2); assert.equal(R.a < 1, true, 'the switch draws the lines anew');
});
test('a place beyond the edge is measured to and says where it stands', () => {
  const { app, R, at } = town(true); app.s.paint = 'parkd'; at('b3'); assert.equal(R.link, 'qout'); assert.equal(R.at('parkd').out.length, 1); assert.deepEqual(R.facts(LIST[3], T.en).slice(-2).map((q) => q.value), [T.en.cat.playground, T.en.l.out]); at('qout'); assert.deepEqual([...R.of], [2, 3, 5]); assert.equal(R.sum('qout', T.en).at(-1).value, T.en.l.out); for (const t of [T.ka, T.en]) for (const k of ['out', 'outside', 'onFoot', 'straight', 'how', 'doors']) assert.ok(t.l[k], k);
});
test('a line ends where the eye ends, never behind it', () => {
  const drawn = [], g = new Proxy({}, { get: (_, k) => (k === 'moveTo' || k === 'lineTo' ? (x, y) => drawn.push([k, x, y]) : () => {}), set: () => true }), M = Array(16).fill(0); M[3] = 1; M[0] = 0.5; // the depth is x itself, and everything lies in the middle of the picture's height
  const path = Float32Array.from(Array.from({ length: 17 }, (_, i) => [400 - i * 50, 0, 0]).flat()), draw = (t) => { drawn.length = 0; Marks.prototype.lines.call({ g }, { W: 800, H: 600, vp: { elements: M } }, [{ path, color: '#fff', w: 2 }], t); return drawn.filter((q) => q[0] === 'lineTo').length; };
  assert.equal(draw(1), 7); for (const [, x, y] of drawn) assert.ok(Math.abs(x - 600) < 1e-9 && y === 300); assert.ok(draw(0.05) < 7, 'it grows');
});
test('the playgrounds: all that the map shows are on the list, once, and say what is not certain about them', () => {
  const P = json('places').p.filter((p) => p.cat === 'playground'), S = json('sources'), near = (x, y, r) => P.filter((p) => Math.hypot(p.x - x, p.y - y) < r); assert.equal(P.length, 37);
  for (const [n, , , , things] of SQUARES) for (const [piece, x, y] of things) if (piece === 'castle') assert.ok(near(x, y, 26).length, `${n} ${x} ${y}`); // a tower to play on belongs to a playground of the list
  assert.equal(near(...PLAY, 6).length, 1, 'Gldani park, where the photographs show it'); assert.equal(near(-169.9, 110.7, 60).length, 0); for (const [i, p] of P.entries()) for (const q of P.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 40, `${p.id} ${q.id}`);
  const ours = P.filter((p) => p.id.startsWith('z:')); assert.equal(ours.length, 17); for (const p of ours) { assert.ok(p.md || ['z:play-smalllake', 'z:play-theatre'].includes(p.id), p.id); for (const k of p.src) assert.ok(S[k], k); assert.ok(p.src.some((k) => k !== 'esri') || p.sat, `${p.id} rests on satellite pictures alone and says so`); }
});
test('a distance to a place that is only roughly known says so', () => {
  const { app, R, at } = town(); app.s.paint = 'parkd'; Object.assign(R.pts?.[0] || R.at('parkd').pts[0], { pos_c: 'crowns', sat: true }); at(null); assert.equal(R.metres(LIST[1], T.en), `≈${Math.round(R.at('parkd').d[1])} m`); const rows = R.sum('qd', T.en).map((q) => q.value); assert.match(rows[1], /^≈\d+–\d+ m$/); assert.deepEqual(rows.slice(2), [T.en.p.approx, T.en.p.sat]);
  delete PLACES[3].pos_c; delete PLACES[3].sat; assert.equal(about({}), ''); assert.equal(about({ pos_c: 'mall' }), ''); assert.ok(T.ka.p.sat && T.ka.p.approx);
});

// ---- the data themselves (pipeline/reach.py). They have to be made anew whenever a place, a stop, an entrance or a building changes
const d = await board(), real = await loadReach(), blocks = json('blocks').b, model = buildBuildings(d, json('blocks')), PL = json('places').p, byId = new Map(PL.map((p) => [p.id, p])); mark(model.list, real); const homes = model.list.filter(home);
const way = (k, off, id) => real.bin[`${k}_xy`].subarray(off[id] * 2, off[id + 1] * 2), offs = (k) => { const n = real.bin[`${k}_n`], o = new Uint32Array(n.length + 1); for (let i = 0; i < n.length; i++) o[i + 1] = o[i] + n[i]; return o; };
const wall = (b, x, y) => { let m = Infinity; for (const R of b.rings) for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], ux = q[0] - p[0], uy = q[1] - p[1], t = Math.min(Math.max(((x - p[0]) * ux + (y - p[1]) * uy) / (ux * ux + uy * uy || 1), 0), 1); m = Math.min(m, Math.hypot(x - p[0] - ux * t, y - p[1] - uy * t)); } return m; };
test('the lists have every stop, food shop, playground and the rest that the app has now, and no other', () => {
  const FOOD = ['supermarket', 'convenience', 'grocery', 'marketplace'], want = { stop: d.stops.map((s) => s[0]), shopd: PL.filter((p) => TO.shopd.has(p.cat) && FOOD.includes(p.sub)).map((p) => p.id), parkd: PL.filter((p) => p.cat === 'playground' && !p.yard).map((p) => p.id), ...Object.fromEntries(['pharmacy', 'school', 'kindergarten', 'atm'].map((c) => [c, PL.filter((p) => p.cat === c).map((p) => p.id)])) };
  assert.deepEqual(Object.keys(real.lists).sort(), Object.keys(want).sort()); for (const k in want) { assert.deepEqual(real.lists[k].slice(0, want[k].length), want[k], k); for (const id of real.lists[k].slice(want[k].length)) { const q = real.beyond[id]; assert.ok(q && q.k === k, id); assert.ok(q.x < -1000 || q.x > 1290 || q.y < -1760 || q.y > 2130 || (q.y < -625 && q.x > 0), `${id} stands beyond the edge`); } for (const s of ['i', 'm', 'lo', 'hi']) assert.equal(real.bin[`${k}_${s}`].length, model.count, 'as many buildings as the map has'); }
  assert.ok(PL.some((p) => p.yard), 'a playground of a kindergarten is told apart'); assert.ok(!PL.some((p) => p.id.startsWith('ov:cb06fced')), 'the supermarket that closed is gone'); assert.ok(PL.filter((p) => TO.shopd.has(p.cat)).length > want.shopd.length);
});
test('every home has a way: it starts at its wall, at an entrance of a block, ends at the place, and is as long as told', () => {
  assert.ok(homes.length > 3600); for (const k of ['stop', 'shopd', 'parkd']) {
    const off = offs(k), { [`${k}_m`]: m, [`${k}_i`]: who, [`${k}_lo`]: lo, [`${k}_hi`]: hi } = real.bin; for (const b of homes) {
      const W = way(k, off, b.id), n = W.length; assert.ok(n >= 4, `${k} ${b.id}`); let L = 0; for (let i = 2; i < n; i += 2) L += Math.hypot(W[i] - W[i - 2], W[i + 1] - W[i - 1]) / 4; assert.ok(Math.abs(L - m[b.id]) < 1, `${k} ${b.id}: ${L} and ${m[b.id]}`); assert.ok(wall(b, W[0] / 4, W[1] / 4) < 0.5, `${k} ${b.id} starts at its wall`); assert.ok(lo[b.id] <= m[b.id] && m[b.id] <= hi[b.id]);
      const G = (blocks[b.id]?.gates || []).filter((g) => g.length < 4); if (G.length) assert.ok(G.some((g) => Math.hypot(g[0] - W[0] / 4, g[1] - W[1] / 4) < 1.5), `${k} ${b.id} starts at an entrance`);
      const id = real.lists[k][who[b.id]], p = real.beyond[id] || byId.get(id) || { x: d.stops[who[b.id]][3], y: d.stops[who[b.id]][4] }; assert.ok(Math.hypot(p.x - W[n - 2] / 4, p.y - W[n - 1] / 4) < { stop: 4, shopd: 45, parkd: 0.5 }[k], `${k} ${b.id} ends at ${id}`); // some stops are moved a little with the kerb of the widened street, and a shop is reached at the wall of its building
    } }
});
test('no block has a way through another building, and none is measured on foot shorter than it can be', () => {
  const off = offs('stop'), S = nearest(model.list, d.stops.map((s) => ({ x: s[3], y: s[4] }))); let through = 0; for (const b of homes) if (b.kind === 1) {
    const W = way('stop', off, b.id); for (let i = 2; i < W.length; i += 2) { const L = Math.hypot(W[i] - W[i - 2], W[i + 1] - W[i - 1]) / 4; for (let s = 0; s < L; s += 2) { const x = (W[i - 2] + ((W[i] - W[i - 2]) * s) / L) / 4, y = (W[i - 1] + ((W[i + 1] - W[i - 1]) * s) / L) / 4, q = model.grid.at(x, y); if (q && q.kind !== 11 && wall(q, x, y) > 1.5) through += 2; } }
    assert.ok(real.bin.stop_i[b.id] >= d.stops.length || real.bin.stop_m[b.id] + Math.sqrt(b.area) * 2.5 > S.d[b.id], b.id);
  } assert.ok(through < 260, `${through} m of all ways to the stops lie in buildings`); // passages through houses, and corners
});
test('flats that the models take for something else are homes, a hotel is none', () => {
  assert.equal(real.lived.length, 6); for (const i of real.lived) { const b = model.list.find((q) => q.id === i); assert.ok(home(b) && flats(b)); assert.notEqual(b.kind, 1); } for (const i of real.hotel) assert.equal(home(model.list.find((q) => q.id === i)), false);
});
test('the dashboard of every microdistrict finds its distances, on foot', async () => {
  const { digest } = await import('../src/ui/hub.js'), to = Object.fromEntries(['stop', 'shopd', 'parkd'].map((k) => [k, { foot: { d: Float32Array.from(real.bin[`${k}_m`], (v) => (v === 65535 ? Infinity : v)) } }])), app = { d, w: { model }, facts: json('district'), places: PL, projects: [], areas: [], photos: [], reach: { to } };
  assert.equal(d.md.length, 10); d.md.forEach((m, i) => { const q = digest(app, i); assert.ok(q.blocks.length, m.ka); for (const k of ['toStop', 'toShop', 'toPlay']) assert.ok(q[k] > 20 && q[k] < 900, `${m.ka} ${k} ${q[k]}`); });
});
