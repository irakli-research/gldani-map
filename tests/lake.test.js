import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { TEXT, MONTHS } from '../src/lake/text.js'; import { PLACES, find, halo, shores } from '../src/lake/places.js'; import { parse } from '../src/lake/board.js'; import { MARKS, TABS, hull } from '../src/lake/scene.js'; import { reachTo, frameOf } from '../src/lake/shore.js'; import { within } from '../src/ui/labels.js'; import { G } from '../src/ui/icons.js';
import { SURVEY, LOW, GOAL, NEED, CHANNEL, EVAP, RAIN, YEAR, SAMPLES, LIMIT, OVER, OLDER, LAB, SALT, BIRDS, atLevel, fill, winters } from '../src/lake/facts.js';
const d = await board(), D = json('lake'), sources = json('sources'), near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m || ''} ${a} ${b}`);
const size = (r) => Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2e4, words = (o, out = []) => { if (typeof o === 'string') out.push(o); else if (o && typeof o === 'object') Object.values(o).forEach((q) => words(q, out)); return out; };

test('the words about the lake are the same set in both languages, and every place in them is on the map', () => {
  const same = (a, b, p) => { assert.equal(typeof a, typeof b, p); if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b), p); for (const k in a) same(a[k], b[k], `${p}.${k}`); } }; same(TEXT.ka, TEXT.en, 'text'); assert.equal(MONTHS.ka.length, 12); assert.equal(MONTHS.en.length, 12); assert.deepEqual(Object.keys(TEXT.ka.tabs), TABS);
  const links = (l) => words(TEXT[l]).flatMap((s) => { const P = parse(s); assert.ok(P.every((q) => typeof q !== 'string' || !/[[\]|]/.test(q)), s); return P.filter((q) => typeof q !== 'string').map((q) => q[0]); }), ka = links('ka'), en = links('en'); assert.ok(ka.length > 30); assert.deepEqual([...new Set(ka)].sort(), [...new Set(en)].sort()); for (const k of ka) assert.ok(PLACES[k], k);
});
test('places stand within reach of the view, and each has ground to stand out from', () => {
  const { x0, x1, y0, y1 } = d.meta; for (const k in PLACES) { const g = find(k, D, d); assert.ok(g?.at.every(Number.isFinite), k); const [x, y] = g.at; assert.ok(x > x0 - 520 && x < x1 + 1250 && y > y0 - 400 && y < y1 + 600, `${k} ${g.at}`); const f = frameOf(g), far = reachTo(g); assert.ok(f[2] > 100 && f[3] > 100, k); assert.ok(Number.isFinite(far(x, y))); assert.ok(halo(g).length > 3 && halo(g).flat().every(Number.isFinite), k); }
  for (const k of ['p1', 'p2', 'p3', 'mouth']) { const [x, y] = find(k, D, d).at; assert.ok(D.levels.at(-1).ring.some((p) => Math.hypot(p[0] - x, p[1] - y) < 90), k); } assert.ok(shores(d.lakes[0].ring).length >= 2); assert.equal(hull([[0, 0], [4, 0], [4, 4], [0, 4], [2, 2], [1, 3]]).length, 4);
});
test('one channel is left: it follows the mapped ditch from the east to the shore, and is drawn wherever its mark stands', () => {
  const C = D.pipes.channel; assert.equal(C.length, 1); const l = C[0], m = find('mouth', D, d), p = find('pipe', D, d), S = d.streams.map((s) => Array.from({ length: s.length / 2 }, (_, i) => [s[i * 2] / 10, s[i * 2 + 1] / 10])).find((s) => Math.hypot(s.at(-1)[0] - 389, s.at(-1)[1] - 1688) < 5);
  assert.deepEqual(l.at(-1), D.places.mouth.at); const far = reachTo({ lines: [S], at: S[0] }); for (const q of m.lines[0]) assert.ok(far(...q) < 4, `${q}`); assert.ok(far(...m.mark) < 4 && m.mark[0] > m.at[0] + 60);
  // true east of a spot is 32.74 degrees below +x on the board: the channel begins well to the east of where it ends, and so does its open part
  const east = ([x, y]) => x * Math.cos((32.74 * Math.PI) / 180) + y * Math.sin((32.74 * Math.PI) / 180), mid = east(d.lakes[0].at); assert.ok(east(m.at) > mid + 150 && east(m.lines[0][0]) > east(m.at) + 300 && east(l[0]) > east(m.at) + 1500); assert.ok(east(p.at) < east(m.at) - 150);
  for (const k in MARKS) if (MARKS[k].includes('pipe')) assert.ok(MARKS[k].includes('mouth'), k);
});
test('shores for every level lie one within the next and have the area that was surveyed', () => {
  const L = D.levels; near(L[0].m, LOW, 1e-6); near(L.at(-1).m, GOAL, 1e-6); for (let i = 0; i < L.length; i++) { near(size(L[i].ring), L[i].ha, 0.5, L[i].m); if (i) { assert.ok(L[i].ha > L[i - 1].ha && L[i].m3 > L[i - 1].m3); } } for (const [m, ha] of SURVEY) near(atLevel(L, m).ha, ha, 0.35, m); near(atLevel(L, (LOW + GOAL) / 2).ha, 32.7, 0.8);
  const [x, y] = d.lakes[0].at; assert.ok(within(L[0].ring, x, y));
});
test('the bath: more water fills sooner, too little never does, and a full lake stays full', () => {
  const L = D.levels, a = fill(L, 30), b = fill(L, NEED), c = fill(L, CHANNEL), z = fill(L, 0); assert.ok(a.reach < b.reach && b.reach > 18 && b.reach < 27); assert.equal(c.reach, null); assert.ok(c.even < L[0].ha); assert.equal(z.reach, null); assert.ok(z.P.at(-1)[1] < LOW - 2); for (const f of [a, b]) assert.ok(f.P.every((p, i) => p[1] <= GOAL + 1e-6 && (!i || p[1] >= f.P[i - 1][1] - 1e-6)));
  near(((EVAP - RAIN) / 1000) * c.even * 1e4 / YEAR * 1000, CHANNEL, 1e-6);
});
test('the satellite series is whole, agrees with the survey and has a shore for each year', () => {
  const Y = Object.entries(D.sat.years); assert.ok(Y.length > 40); for (const [y, q] of Y) { assert.ok(q.ha > 10 && q.ha < 45, y); near(size(q.ring), q.ha, 3.2, y); } const w = D.sat.points.filter(([t]) => t > 2023.9 && t < 2024.1); assert.ok(w.length); for (const [, v] of w) near(v, 28.6, 1.5); for (const V of Object.values(D.sat.green)) { assert.equal(V.length, 12); assert.ok(V.every((v) => v == null || (v >= 0 && v <= 100))); } assert.ok(winters(D.sat.years).length >= 8);
});
test('the residents\' story: every step has a source and runs forward, and the press list leads to pages that exist in the sources', () => {
  const when = (s) => { const m = /^(?:(\d\d)\.)?(?:(\d\d)\.)?(\d{4})$/.exec(s); assert.ok(m, s); const [, a, b, y] = m; return +y * 1e4 + +(b || a || 0) * 100 + (b ? +a : 0); };
  for (const l of ['ka', 'en']) { const K = TEXT[l].folk; for (const L of [K.path.list, K.press.list.map((q) => q.slice(1))]) L.reduce((a, q) => { const n = when(q[0]); assert.ok(n >= a, q[0]); return n; }, 0); for (const q of [...K.path.list, ...K.did.list.map((o) => o.slice(1))]) { assert.ok(q[2].length, q[0]); for (const k of q[2]) assert.ok(sources[k]?.url, k); if (typeof q[3] === 'number') assert.ok(D.sat.years[q[3]], q[0]); } for (const [i, day, , , k] of K.press.list) { assert.ok(K.press.kinds[i] && G[i], i); assert.ok(sources[k].title.includes(day), `${k} ${day}`); } assert.equal(new Set(K.press.list.map((q) => q[4])).size, K.press.list.length); for (const k of K.left.src) assert.ok(sources[k], k); for (const [i, , , , by] of TEXT[l].today.list) { assert.ok(G[i], i); assert.ok([...by].every((k) => TEXT[l].today.by[k] && TEXT[l].how[k])); } for (const q of K.did.list) assert.ok(G[q[0]], q[0]); }
});
test('the analyses of the lake hold together: ions give the salts and the hardness, charges balance, and every measure has its words', () => {
  const V = LAB.v, eq = { ca: 20.04, mg: 12.153, na: 22.99, k: 39.1, so4: 48.03, cl: 35.45, hco3: 61.02 }, near = (a, b, part, what) => assert.ok(Math.abs(a - b) < b * part, `${what}: ${a} ${b}`);
  for (const i of [0, 2]) { const e = (k) => V[k][i] / eq[k], sum = (list) => list.reduce((a, k) => a + e(k), 0); near(Object.keys(eq).reduce((a, k) => a + V[k][i], 0), V.min[i], 0.005, 'salts'); near(e('ca') + e('mg'), V.hard[i], 0.005, 'hardness'); near(sum(['ca', 'mg', 'na', 'k']), sum(['so4', 'cl', 'hco3']), 0.01, 'charge'); }
  assert.deepEqual([...LAB.main, ...LAB.rest].sort(), Object.keys(V).sort()); for (const l of ['ka', 'en']) for (const k in V) assert.ok(TEXT[l].lab.names[k][0], k); for (const k in V) assert.equal(V[k].length, LAB.days.length);
  const salt = Object.fromEntries(SALT); near(salt.lake * 1000, V.min[2], 0.005, 'now'); near(salt.was * 1000, V.min[0], 0.005, 'then'); for (const l of ['ka', 'en']) for (const k in salt) assert.ok(TEXT[l].salt[k], k);
});
test('what is said is cited, samples and limits fit together, and nothing private is in the texts', () => {
  for (const l of ['ka', 'en']) for (const q of [...TEXT[l].story.list, ...TEXT[l].done.list]) { assert.ok(q[2].length); for (const k of q[2]) assert.ok(sources[k], k); if (q[3]) assert.ok(D.sat.years[q[3]], q[0]); } for (const [k, v, now] of OVER) { assert.ok(v > LIMIT[k] && now < v); assert.deepEqual([v, now], [LAB.v[k][0], LAB.v[k][2]]); } for (const [k] of OLDER) assert.ok(LIMIT[k]); for (const k in SAMPLES) assert.ok(PLACES[k] && TEXT.ka.points[k]); assert.equal(BIRDS.kinds.reduce((a, q) => a + q[1], 0), BIRDS.all); assert.equal(new Set(BIRDS.seen.map((b) => b[2])).size, 21);
  const all = [...words(TEXT), ...words(PLACES)].join('\n'); assert.ok(!/@|\+995|\b5\d\d[ -]?\d\d[ -]?\d\d[ -]?\d\d\b|\d\d\.\d\d\.\d\d\.\d\d\d/.test(all));
});
