// While distances are looked at, no mark may hide the ways: src/ui/ways.js finds the room, labels.js uses it, marks.js draws the plate that stands off
import test from 'node:test'; import assert from 'node:assert/strict';
import { STAY, Ways } from '../src/ui/ways.js'; import { Labels } from '../src/ui/labels.js'; import { Marks, hold } from '../src/ui/marks.js';

/** An eye straight above: x, y of a point are its pixels in a picture of 1000 by 700 */
const W = 1000, H = 700, M = new Array(16).fill(0); M[0] = 2 / W; M[12] = -1; M[5] = -2 / H; M[13] = 1; M[15] = 1; const eye = { vp: { elements: M }, W, H, project: (x, y, z) => [x, y, 100 - z] };
const ray = (...p) => ({ path: Float32Array.from(p.flatMap(([x, y]) => [x, y, 0])) }), star = (x, y, r = 260, n = 9) => Array.from({ length: n }, (_, i) => { const a = -Math.PI + (i / (n - 1)) * Math.PI; return ray([x, y], [x + r * Math.cos(a), y + r * Math.sin(a)]); });
const lay = (rays) => { const w = new Ways(); w.lay(eye, rays, W, H); return w; }, ALL = [0, 0, W, H], any = () => true;
/** Whether a way runs through a rectangle, asked of the ways themselves */
const hides = (rays, x, y, w, h) => rays.some((r) => { for (let i = 3; i < r.path.length; i += 3) for (let k = 0; k <= 400; k++) { const u = r.path[i - 3] + ((r.path[i] - r.path[i - 3]) * k) / 400, v = r.path[i - 2] + ((r.path[i + 1] - r.path[i - 2]) * k) / 400; if (u > x && u < x + w && v > y && v < y + h) return true; } return false; });

test('what lies under a rectangle is known, and thin ways count little', () => {
  const w = lay([ray([100, 305], [900, 305])]); assert.ok(w.under(200, 280, 400, 330) >= 20); assert.equal(w.under(200, 320, 400, 400), 0); assert.equal(w.under(0, 0, W, 290), 0); const all = w.under(0, 0, W, H); assert.ok(all >= 78 && all <= 84, `${all}`);
  const thin = lay([{ ...ray([100, 305], [900, 305]), thin: true }]); assert.ok(thin.under(0, 0, W, H) < all / 3 + 1); const many = lay(Array.from({ length: 50 }, () => ray([100, 305], [900, 305]))); assert.ok(many.under(0, 0, W, H) <= all * 4, 'a street that many ways share does not outweigh everything');
  assert.equal(w.under(-300, -300, -10, -10), 0); assert.equal(w.under(W + 10, 0, W + 500, H), 0); w.lay(eye, [], W, H); assert.equal(w.under(0, 0, W, H), 0, 'nothing stays from the picture before'); w.lay(eye, [ray([10, 10], [30, 10])], 500, 300); assert.ok(w.under(0, 0, 500, 300) > 0);
});
test('an open plate goes where it hides no way, close to its place', () => {
  const rays = star(500, 400), w = lay(rays), box = [500, 366, 524, 390], home = [524, 300], [x, y] = w.aside(250, 66, box, home, null, ALL, any); assert.ok(hides(rays, home[0], home[1], 250, 66), 'where it would stand by itself it hides them');
  assert.ok(!hides(rays, x, y, 250, 66), `${x} ${y}`); assert.ok(y > 380 && y < 470 && x > 200 && x < 600, `below the place, where nothing runs: ${x} ${y}`);
  const free = lay([ray([500, 400], [500, 690])]); assert.deepEqual(free.aside(250, 66, box, home, [100, 100], ALL, any), home, 'it stays at home while it hides nothing there');
});
test('the plate keeps clear of panels, of other marks and of the pointer, and does not wander', () => {
  const rays = star(500, 400), w = lay(rays), box = [500, 366, 524, 390], home = [524, 300], room = [380, 72, 928, 460]; const [x, y] = w.aside(250, 66, box, home, null, room, any); assert.ok(x >= 388 && y >= 80 && x + 250 <= 920 && y + 66 <= 452, `${x} ${y}`);
  const taken = [380, 400, 900, 500], [u, v] = w.aside(250, 66, box, home, null, ALL, (b) => b[0] >= taken[2] || b[2] <= taken[0] || b[1] >= taken[3] || b[3] <= taken[1]); assert.ok(u + 250 <= 380 || v >= 500 || v + 66 <= 400);
  const at = w.aside(250, 66, box, home, null, ALL, any), hand = [at[0] + 100, at[1] + 30], [a, b] = w.aside(250, 66, box, home, null, ALL, any, hand); assert.ok(!(hand[0] > a && hand[0] < a + 250 && hand[1] > b && hand[1] < b + 66), 'it does not open under the pointer');
  const was = [at[0] + 20, at[1] + 10]; assert.deepEqual(w.aside(250, 66, box, home, was, ALL, any), was, 'a spot that is nearly as good is kept'); const stub = lay([...rays, ray([at[0] + 100, at[1] + 40], [at[0] + 100, at[1] + 60])]); assert.deepEqual(stub.aside(250, 66, box, home, at, ALL, any, null, STAY[0]), at, 'while the view turns it may touch a way for a moment'); assert.equal(stub.under(...((q) => [q[0], q[1], q[0] + 250, q[1] + 66])(stub.aside(250, 66, box, home, at, ALL, any))), 0, 'at rest it moves off it'); assert.notDeepEqual(w.aside(250, 66, box, home, [560, 200], ALL, any), [560, 200], 'a bad one is not'); assert.deepEqual(w.aside(250, 66, box, home, null, ALL, () => false), home, 'without any room it stays');
});

/** Marks without a canvas: letters are 7 pixels wide */
const marks = () => Object.assign(Object.create(Marks.prototype), { W, H, k: 1, all: new Map(), width: (t) => t.length * 7 });
const labels = (rays, over = {}) => { const L = Object.assign(Object.create(Labels.prototype), { w: { e: eye }, m: marks(), ways: new Ways(), box: [], covers: [], out: [], clear: [0, 0, W, H], hover: null, point: null, see: new Map(), looks: 9, ...over }); if (rays) L.lay({ rays }); L.ways.on = !!rays; return L; };
const stop = (x, y, o = {}) => ({ id: 'h1', x, y, z: 0, f: 1, text: 'ნიკო კეცხოველის ქუჩა', icon: 'bus', px: 12.5, h: 24, max: 290, up: 34, force: true, open: true, more: [{ label: 'from', value: '14 blocks' }, { label: 'on foot', value: '58–404 m' }], aside: true, hit: { stop: 1 }, ...o });

test('the icon of a place stays where it is, only the plate moves', () => {
  const rays = star(500, 400), L = labels(rays), it = stop(500, 400); assert.equal(L.place(it), true); const S = it.box, left = 500 - 0.6 + S.h + it.ox, top = 400 - 34 + it.oy, w = Math.max(S.w - S.tile, S.rw); assert.ok(!hides(rays, left, top, w, S.h + S.mh)); assert.equal(L.box.length, 2, 'both take their room');
  const [icon, plate] = L.box; assert.ok(icon[0] < 500 && icon[1] < 366 && icon[3] > 400); assert.ok(plate[0] < left && plate[2] > left + w && plate[3] > top + S.h + S.mh); assert.ok(plate[2] <= icon[0] || plate[0] >= icon[2] || plate[3] <= icon[1] || plate[1] >= icon[3], 'they do not touch');
});
test('the plate of a building is where the map says it is, also when it leaves its roof', () => {
  const rays = [ray([420, 330], [700, 330], [700, 600])], L = labels(rays), it = { id: 'b1', x: 500, y: 400, z: 0, f: 1, text: '82', px: 14.5, h: 26, up: 34, force: true, point: true, open: true, aside: true, more: [{ label: 'floors', value: 9 }, { label: 'flats', value: 32 }], hit: { building: 1 } }; L.point = { b: { id: 1 }, at: [500, 400, 0] }; assert.equal(L.place(it), true); const S = it.box, left = 499.4 + it.ox, top = 400 - 34 - S.mh - 12 + it.oy; assert.ok(it.ox || it.oy); assert.ok(!hides(rays, left, top, S.mw, S.h + S.mh)); const b = L.box[0]; assert.ok(Math.abs(b[0] + 6 - left) < 1.1 && Math.abs(b[1] + 6 - top) < 1.1);
});
test('blocks at the ends of the ways lean aside, and what has nothing to do with them steps back', () => {
  const way = ray([500, 420], [500, 352], [620, 352]), L = labels([way]), it = { id: 'b2', x: 500, y: 400, z: 0, f: 1, text: '81 · 85 m', px: 12.5, h: 22, up: 34, side: true }; assert.equal(L.place(it), true); const S = it.box; assert.ok(!hides([way], 499.4 + it.ox + 2, 366 + it.oy + 1, S.w - 4, S.h - 2), `${it.ox} ${it.oy}`);
  const alone = labels([ray([10, 10], [20, 10])]), same = { ...it, at: null, ox: 5, oy: 5 }; alone.place(same); assert.ok(same.ox === 0 && same.oy === 0, 'where nothing is in the way it stands on its pole'); const park = { id: 'L1', x: 480, y: 390, z: 0, f: 1, text: 'park', px: 13, up: 34 }; assert.equal(labels([way]).place({ ...park }), false); assert.equal(labels(null).place({ ...park }), true, 'without ways it is there'); assert.equal(labels([way]).place({ ...park, x: 100 }), true, 'so it is beside them');
});
test('a plate that stands off can be pointed at, and the place under the pointer stays open', () => {
  const icon = [500, 366, 524, 390], far = [200, 420, 450, 486], q = { id: 'h1', on: true, it: { hit: { stop: 1 } }, a: 1, f: 1, p: [0, 0, 5], r: icon, hold: hold(icon), far }, L = { hover: 'h1', m: { all: new Map([['h1', q]]) } }, at = (x, y) => Labels.prototype.hitAt.call(L, [x, y])?.id; assert.equal(at(510, 380), 'h1'); assert.equal(at(300, 450), 'h1', 'on the plate'); assert.equal(at(480, 405), undefined, 'the room between them belongs to the map'); L.hover = null; assert.equal(at(300, 450), 'h1'); q.far = null; assert.equal(at(300, 450), undefined);
});

/** A canvas that takes everything and shows nothing */
const paper = () => new Proxy({}, { get: (o, k) => (k in o ? o[k] : k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); globalThis.Path2D ??= class {};
const show = (L, o = {}) => { const m = L.m; for (const it of L.out) m.want(it, 1, 0); return m.paint(eye, { dt: 16, still: true, hover: null, rays: null, ...o }); }, ready = (L) => Object.assign(L.m, { g: paper(), L: [], G: [], panes: [], n: 0, stale: true, text: () => ({ c: { width: 8, height: 8 }, w: 8, h: 8 }) }) && L, close = (p, b) => Math.abs(p[0] - b[0] - 6) < 1.6 && Math.abs(p[1] - b[1] - 6) < 1.6 && Math.abs(p[0] + p[2] + 6 - b[2]) < 1.6 && Math.abs(p[1] + p[3] + 6 - b[3]) < 1.6;
test('the plate is painted where room was found for it, and can be hit there', () => {
  const L = ready(labels(star(500, 400))); L.hover = 'h1'; L.place(stop(500, 400)); show(L, { hover: 'h1' }); const q = L.m.all.get('h1'), [icon, plate] = L.m.panes; assert.equal(L.m.panes.length, 2); assert.ok(close(plate, L.box[1]), `${plate.slice(0, 4)} / ${L.box[1]}`); assert.ok(Math.abs(icon[0] - 499.4) < 0.1 && Math.abs(icon[1] - 362) < 0.1 && icon[2] === 24, 'the icon only lifts a little'); assert.ok(q.far[0] < plate[0] && q.far[3] > plate[1] + plate[3]); assert.ok(q.r[2] < 530);
  const rays = [ray([420, 330], [700, 330], [700, 600])], B = ready(labels(rays)), it = { id: 'b1', x: 500, y: 400, z: 0, f: 1, text: '82', px: 14.5, h: 26, up: 34, force: true, open: true, aside: true, more: [{ label: 'floors', value: 9 }], hit: { building: 1 } }; B.place(it); show(B); assert.equal(B.m.panes.length, 1); assert.ok(close(B.m.panes[0], B.box[0]), `${B.m.panes[0].slice(0, 4)} / ${B.box[0]}`);
});
test('a plate slides out from its icon and fades where it was, the icon never moves', () => {
  const L = ready(labels(star(500, 400))), it = stop(500, 400), rest = { ...it, text: '', aside: false, open: false, force: false, ox: 0, oy: 0 }; L.out = [rest]; show(L); assert.equal(L.m.panes.length, 1); const home = L.m.panes[0].slice(0, 2); L.out = []; L.box = []; L.place(it); let live = true, n = 0, seen = []; while (live && n++ < 200) { live = show(L, { still: false }); seen.push(L.m.panes.map((p) => [...p])); assert.deepEqual(L.m.panes[0].slice(0, 2), home); }
  assert.ok(n > 5 && n < 80, `${n} pictures`); assert.ok(seen.some((p) => p.length === 2 && !close(p[1], L.box[1]))); assert.ok(close(seen.at(-1)[1], L.box[1])); const end = seen.at(-1)[1]; L.out = [rest]; live = true; n = 0; seen = []; while (live && n++ < 200) { live = show(L, { still: false }); seen.push(L.m.panes.map((p) => [...p])); assert.deepEqual(L.m.panes[0].slice(0, 2), home); }
  assert.ok(n < 60); for (const p of seen) if (p[1]) assert.deepEqual(p[1].slice(0, 4), end.slice(0, 4), 'it does not run back over the ways'); assert.equal(seen.at(-1).length, 1); const q = L.m.all.get('h1'); assert.ok(!q.card && !q.far && q.m === 0 && !q.ox && !q.oy);
});
