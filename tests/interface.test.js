import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json } from './node-data.js'; import { nearness, arrive, sizeOf, hold, SIZES } from '../src/ui/marks.js'; import { heart, within } from '../src/ui/labels.js'; import { distances, frame, REACH } from '../src/gfx/zone.js'; import { tracks, spots, bend, along, written, RANKS } from '../src/world/names.js'; import { ORDER } from '../src/ui/hub.js'; import { T } from '../src/i18n.js'; import { plateNo } from '../src/util.js'; import { Labels } from '../src/ui/labels.js';
const d = await board(), D = json('names'), L = tracks(D, (x, y) => d.ground(x, y));

test('marks: clear near the eye, gone far away, and they unfold from the ground up', () => {
  assert.equal(nearness(10, 50, 100), 1); assert.equal(nearness(200, 50, 100), 0); let was = 1; for (let D = 50; D <= 100; D += 5) { const f = nearness(D, 50, 100); assert.ok(f <= was); was = f; }
  assert.deepEqual(arrive(0), { pole: 0, plate: 0, text: 0 }); assert.deepEqual(arrive(1), { pole: 1, plate: 1, text: 1 }); for (let a = 0.05; a < 1; a += 0.05) { const q = arrive(a); assert.ok(q.pole >= q.plate && q.plate >= q.text, a); }
  assert.equal(sizeOf(1), 1); assert.equal(sizeOf(0), SIZES[0]); assert.ok(sizeOf(0.5) < 1);
});
test('a number stands inside its block, also when the block is bent', () => {
  const bent = [[0, 0], [60, 0], [60, 12], [12, 12], [12, 60], [0, 60]], [x, y] = heart([bent]); assert.ok(within(bent, x, y)); assert.ok(!within(bent, 40, 40));
});
test('the focus knows the inside of every district from the outside, with room for the soft edge', () => {
  for (const m of d.md) { const F = frame(m.ring), n = 48, q = distances(m.ring, F, n); let inside = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = F[0] + ((i + 0.5) / n) * F[2], y = F[1] + ((j + 0.5) / n) * F[2]; assert.equal(q[j * n + i] < 0, within(m.ring, x, y)); if (q[j * n + i] < 0) inside++; }
    assert.ok(Math.abs((inside * (F[2] / n) ** 2) / 1e4 / m.ha - 1) < 0.12, m.ka); assert.ok(Math.min(...q.slice(0, n)) > 74 && REACH > 74); }
});
test('streets are named in both languages along lines on the map', () => {
  assert.ok(D.names.length > 60 && D.names.every(([ka, en, r]) => ka && en && RANKS[r])); assert.ok(L.length >= D.names.length * 0.9);
  for (const q of L) { assert.ok(q.p.every(Number.isFinite)); const [x, y] = along(q, q.len / 2); assert.ok(Math.abs(x) < 4000 && Math.abs(y) < 4000); assert.ok(bend(q, 0, q.len) >= 0); assert.ok(spots(q.len).every((s) => s.s > 0 && s.s < q.len)); }
});
test('the dashboard goes through all ten districts and has its words in both languages', () => {
  assert.deepEqual([...ORDER].sort(), d.md.map((m) => m.ka).sort()); const keys = (o) => Object.keys(o).sort(); assert.deepEqual(keys(T.ka.hub), keys(T.en.hub)); for (const k in T.ka.hub) assert.equal(typeof T.ka.hub[k], typeof T.en.hub[k], k);
});
test('block numbers are written in the reader\'s alphabet', () => {
  assert.equal(plateNo('79ბ', false), '79b'); assert.equal(plateNo('79b', true), '79ბ'); assert.equal(plateNo('10 ა', true), '10ა'); assert.equal(plateNo('85', false), '85');
});
test('under the pointer a school or a named hall says what it is, a house or a garage does not', () => {
  const at = (kind, name) => Labels.prototype.nameless({ id: 7, kind, name, cx: 1, cy: 2, top: 3 }); assert.ok(at(4)); assert.ok(at(0, ['დარბაზი', 'Hall'])); for (const k of [0, 2, 3, 11, 13]) assert.equal(at(k), null);
});
test('street names are written short and in capitals, each language by itself', () => {
  assert.equal(written('Ilia Vekua Street'), 'ILIA VEKUA ST'); assert.equal(written('ილია ვეკუას ქუჩა'), 'ილია ვეკუას ქ.'.toUpperCase()); assert.equal(written('Karlo Moreti 1st Lane'), 'KARLO MORETI 1ST LN');
  for (const [ka, en] of D.names) { assert.ok(!/[a-z]/i.test(ka.replace(/[IVX]+/g, '')), ka); assert.ok(!/[ა-ჰ]/.test(en), en); }
});
test('an open mark stays under the pointer although it rises and grows', () => {
  const rest = [100, 200, 130, 224], open = [100, 138, 210, 208], q = { id: 'h1', on: true, it: { hit: { stop: 1 } }, a: 1, f: 1, p: [0, 0, 5], r: rest, hold: hold(rest) }, L = { hover: null, m: { all: new Map([['h1', q]]) } }, at = (x, y) => Labels.prototype.hitAt.call(L, [x, y])?.id;
  assert.equal(at(115, 220), 'h1'); L.hover = 'h1'; q.r = open; q.hold = hold(open, rest); assert.equal(at(115, 220), 'h1', 'where the pointer was before the mark rose'); assert.equal(at(200, 150), 'h1', 'on the facts'); assert.equal(at(115, 240), undefined); assert.equal(at(230, 150), undefined);
  L.hover = null; assert.equal(at(115, 220), undefined, 'only an open mark holds on');
});
test('a dashboard that was closed goes away, however often the panel is drawn meanwhile', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] }); const was = [globalThis.document, globalThis.innerWidth]; globalThis.document = { documentElement: { classList: { toggle() {} } } }; globalThis.innerWidth = 1500; t.after(() => { [globalThis.document, globalThis.innerWidth] = was; });
  const { Interface } = await import('../src/ui/interface.js'), hub = { hidden: false, classList: { add() {} }, replaceChildren() { this.empty = true; } }, ui = { app: { s: { sel: null }, rig: {} }, input: { value: '' }, shown: 'md:4', hub }, draw = () => Interface.prototype.board.call(ui);
  assert.equal(draw(), false); t.mock.timers.tick(100); draw(); draw(); t.mock.timers.tick(200); assert.ok(hub.hidden && hub.empty, 'it would lie unseen over the map');
});
test('a microdistrict lists only its own city projects', async () => {
  const { inside } = await import('../src/ui/hub.js'), d = await board(), P = json('district').projects, named = P.filter((p) => / მიკრორაიონში/.test(p.ka)); assert.ok(named.length > 7);
  for (const m of d.md) assert.deepEqual(inside(m, P).map((p) => p.id), named.filter((p) => p.ka.split(' ').at(p.ka.split(' ').findIndex((w) => /^მიკრორაიონში/.test(w)) - 1) === m.ka).map((p) => p.id), m.ka);
});
test('the map names its rights holder in one language at a time', () => {
  assert.equal(T.ka.rights, '2026 ფოში გეტოში'); assert.equal(T.en.rights, '2026 Poshi Getoshi');
  for (const l of ['ka', 'en']) assert.ok(T[l].about[0].includes(`© ${T[l].rights}`), l);
});
test('the directions of the compass stand where they truly are, outside of everything that is Gldani', async () => {
  const { SIDES, NEAR, rim, outward } = await import('../src/world/compass.js'), { readFileSync } = await import('node:fs'), start = +readFileSync(new URL('../src/core.js', import.meta.url), 'utf8').match(/const START = \{[^}]*dist: (\d+)/)[1], d = await board(), m = d.meta, turn = (a) => ((a % 360) + 540) % 360 - 180;
  const inner = (x, y) => { const cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2, az = (Math.atan2(x - cx, y - cy) * 180) / Math.PI + m.bearing, r = rim(m, az); return Math.hypot(x - cx, y - cy) < Math.hypot(r[0] - cx, r[1] - cy); };
  assert.deepEqual(SIDES.map((q) => q[0]), [0, 45, 90, 135, 180, 225, 270, 315]); for (const [az, ka, kaW, en, enW] of SIDES) {
    assert.ok(/^[Ა-Ჿ]+$/.test(ka) && /^[Ა-Ჿ]*$/.test(kaW) && /^[NESW]+$/.test(en) && /^[A-Z]*$/.test(enW), en); assert.equal(!!enW, az % 90 === 0); assert.equal(!!kaW, az % 90 === 0); assert.ok(kaW.startsWith(kaW && ka) && enW.startsWith(enW && en));
    const [x, y] = rim(m, az), [ox, oy] = outward(m, az), true_ = (Math.atan2(x - (m.x0 + m.x1) / 2, y - (m.y0 + m.y1) / 2) * 180) / Math.PI + m.bearing; assert.ok(Math.abs(turn(true_ - az)) < 0.01, en); assert.ok(Math.abs(Math.hypot(ox, oy) - 1) < 1e-6 && !inner(x + ox * 5, y + oy * 5) && inner(x - ox * 5, y - oy * 5), `${en} points outwards`);
  }
  for (const q of d.md) for (const [x, y] of q.ring) assert.ok(inner(x, y), `microdistrict ${q.ka} lies inside the ring`);
  const N = rim(m, 0), S = rim(m, 180), E = rim(m, 90), W = rim(m, 270); assert.ok(N[1] > S[1] && E[0] > W[0], 'north and east are not taken for each other'); assert.ok(start > NEAR[0] && NEAR[0] > NEAR[1], 'it is there when the map opens');
});
