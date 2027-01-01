// The light map: which device gets it, that it stays small, and that its pack tells the same as the full map's data.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { choose, handheld } from '../src/ui/choice.js';
import { gesture } from '../src/ui/lens.js';
import { T } from '../src/i18n.js';

const root = resolve(import.meta.dirname, '..'), read = (p) => readFileSync(join(root, p), 'utf8');

test('a phone and a tablet open the light map by themselves, a computer the full one', () => {
  const ua = (userAgent, platform = '', maxTouchPoints = 0) => handheld({ userAgent, platform, maxTouchPoints }, false);
  assert.ok(ua('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1', 'iPhone', 5)); assert.ok(ua('Mozilla/5.0 (Linux; Android 16; Pixel 10) Chrome/150 Mobile Safari/537.36', 'Linux armv81', 5)); assert.ok(ua('Mozilla/5.0 (Linux; Android 16; SM-X910) Chrome/150 Safari/537.36', 'Linux armv81', 10)); assert.ok(ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.1 Safari/605.1.15', 'MacIntel', 5), 'an iPad that says it is a Mac');
  assert.ok(!ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.1 Safari/605.1.15', 'MacIntel', 0)); assert.ok(!ua('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/150 Safari/537.36', 'Win32', 10), 'a laptop with a touch screen');
  assert.equal(choose('', null, true), 'light'); assert.equal(choose('', null, false), 'full'); assert.equal(choose('#v=1,2,3,4,5&map=light', null, false), 'light'); assert.equal(choose('', 'full', true), 'full', 'the switch goes before the device'); assert.equal(choose('#map=light', 'full', false), 'full'); assert.equal(choose('#map=heavy', null, true), 'light');
});

test('the light map brings no part of the full one along', () => {
  const seen = new Set(), walk = (f) => { if (seen.has(f)) return; seen.add(f); if (!f.endsWith('.js')) return; const s = readFileSync(f, 'utf8'); for (const m of s.matchAll(/^\s*(?:import|export)\s[^;]*?from\s*'([^']+)'|^import\s*'([^']+)'/gm)) { const n = m[1] || m[2]; if (n.startsWith('.')) walk(resolve(dirname(f), n.split('?')[0])); else assert.match(n, /^three\/src\/extras\/lib\/earcut/, `${f} asks for ${n}`); } };
  walk(join(root, 'src/lite/main.js')); assert.ok(seen.size > 30); for (const f of ['src/app.js', 'src/world/world.js', 'src/gfx/engine.js', 'src/ui/camera.js']) assert.ok(!seen.has(join(root, f)), f);
  const first = ['lite.bin.gz', 'lite-green.bin.gz'].reduce((n, f) => n + statSync(join(root, 'public/data', f)).size, 0); assert.ok(first < 9e5, `the model weighs ${first}`); assert.match(read('src/main.js'), /import\('\.\/lite\/main\.js'\)/); assert.match(read('src/main.js'), /import\('\.\/full\.js'\)/); assert.doesNotMatch(read('src/main.js'), /from 'three'/);
});

test('the pack of the light map was made from the data the full map has now', async () => {
  const { board } = await import('./node-data.js'), { load } = await import('../src/lite/shape.js'), d = await board(), { bin, list, G } = await load(null);
  assert.equal(list.length, d.bin.b_osm.length, 'run: node pipeline/lite.mjs'); for (const b of list) { assert.equal(b.osm, d.bin.b_osm[b.id]); assert.equal(b.floors, d.bin.b_floors[b.id]); assert.equal(b.kind, d.bin.b_kind[b.id]); assert.ok(Number.isFinite(b.plinth) && Number.isFinite(b.fh)); } assert.ok(Math.abs(G.ground(0, 0) - d.ground(0, 0)) < 0.6);
  assert.ok(bin.trees[0] > 1e5);
});

test('two fingers: both up or down tilt, apart or round pinch, and the first small move decides nothing', () => {
  const f = (x0, y0, dx, dy) => ({ x0, y0, x: x0 + dx, y: y0 + dy }); assert.equal(gesture(f(150, 300, 0, 8), f(270, 300, 0, 0)), null); assert.equal(gesture(f(150, 300, 0, 12), f(270, 300, 1, 8)), 'tilt'); assert.equal(gesture(f(150, 300, -12, 0), f(270, 300, 12, 0)), 'pinch'); assert.equal(gesture(f(150, 300, 0, -14), f(270, 300, 0, 12)), 'pinch'); assert.equal(gesture(f(150, 300, 0, 0), f(270, 300, 26, 0)), 'pinch');
});

test('the map turns the way the fingers turn, on both maps', async () => {
  const { LiteRig } = await import('../src/lite/rig.js'), { Camera } = await import('../src/ui/camera.js').then((m) => ({ Camera: Object.values(m).find((c) => c?.prototype?.pair) }));
  for (const C of [LiteRig, Camera]) { const got = [], r = Object.create(C.prototype), f = (id, x, y) => [id, { x0: x, y0: y, x, y, b: 0 }]; Object.assign(r, { p: new Map([f(1, 100, 300), f(2, 260, 300)]), mode: 'pinch', w: { view: {} }, follow: () => null, cb: {}, zoom() {}, pan() {}, turn: (da) => got.push(da) }); r.pr = r.pair(); r.move({ pointerId: 2, pointerType: 'touch' }, [255, 340]); assert.equal(got.length, 1, C.name); assert.ok(got[0] < -5, `${C.name}: clockwise fingers, the camera goes the other way round`); }
});

test('the switch speaks both languages', () => { const k = (o) => Object.keys(o).sort().join(); assert.equal(k(T.ka.map), k(T.en.map)); assert.ok(readdirSync(join(root, 'src/lite')).length > 6); });
