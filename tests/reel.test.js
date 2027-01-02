// The day as a time-lapse: every picture takes the same small step, and nothing in it goes by the hour.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
import { Air, Reel, SPEED, between, turn } from '../src/world/reel.js'; import { broken, daylight, gaps, Sky } from '../src/gfx/sky.js'; import { evening } from '../src/world/world.js'; import { sunAt, moonAt } from '../src/sky.js'; import { Shadows } from '../src/gfx/shadows.js'; import { U } from '../src/gfx/common.js'; import { Pace, REEL } from '../src/gfx/pace.js';

const HOUR = 36e5, STEP = 16.667 * SPEED, DAY0 = Date.UTC(2027, 0, 1, 20), L = (ms) => ({ sun: sunAt(new Date(ms)), moon: moonAt(new Date(ms)), ms });
/** A forecast in which everything changes from one hour to the next */
const rough = (ms) => { const h = Math.floor(ms / HOUR), q = (k) => Math.abs(Math.sin(h * 12.9898 + k * 78.233) * 43758.5453) % 1; return { cloud: 100 * q(1), rain: q(2) > 0.5 ? 4 * q(3) : 0, wet: 0, snow: 0, fall: 0, pm25: 10 + 60 * q(4), vis: 4000 + 20000 * q(5), wind: 8 * q(6), windAng: (q(7) - 0.5) * 2 * Math.PI, windDir: 360 * q(7), direct: 400 * q(8), diffuse: 90 + 50 * q(9), temp: 10 * q(10), code: 3 }; };

test('the weather of a day that plays has no steps, however rough the forecast is', () => {
  const A = new Air(rough), top = { cloud: 2, rain: 0.06, soak: 0.012, pm25: 1, vis: 300, wind: 0.15, direct: 6 }; let was = null, wet = [1, 0];
  for (let i = 0; i < 3600; i++) { const o = A.now(DAY0 + i * STEP); if (was) for (const k in top) assert.ok(Math.abs(o[k] - was[k]) < top[k], `${k} ${was[k]} ${o[k]}`); was = { ...o }; wet = [Math.min(wet[0], o.soak), Math.max(wet[1], o.soak)]; for (const k in o) assert.ok(typeof o[k] !== 'number' || Number.isFinite(o[k]), k); }
  assert.ok(wet[0] < 0.1 && wet[1] > 0.9, 'it still gets wet and dries'); assert.ok(A.k.size <= 8 && A.raw.size <= 40, 'no more is kept than is needed');
});
test('angles go the shorter way round, and what is no number stays as the nearer moment has it', () => {
  assert.ok(Math.abs(turn(350, 10, 0.5, 360) - 360) < 1e-9); assert.ok(Math.abs(turn(3, -3, 0.5, Math.PI * 2) - Math.PI) < 0.01); assert.deepEqual(between({ a: 1, b: 'x', code: 3, d: null }, { a: 3, b: 'y', code: 45, d: 5 }, 0.25, {}), { a: 1.5, b: 'x', code: 3, d: null });
});
test('sun, clouds and lights of a whole day change by little from one picture to the next', () => {
  const A = new Air(rough), luma = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; let was = null;
  for (let i = 0; i < 3600; i++) { const ms = DAY0 + i * STEP, w = A.now(ms), q = daylight(L(ms), w, 20), g = gaps(q.cover, q.beam, q.alt), now = { sun: luma(q.col) * (g || 1), night: q.night, lit: evening((ms / HOUR + 4) % 24), cloud: g ? ((t) => t * t * (3 - 2 * t))(Math.min(Math.max((broken(q.cover, q.alt) - 0.1) / 0.22, 0), 1)) : 0, turb: q.turb }; if (was) { assert.ok(Math.abs(now.sun - was.sun) < 0.2, `sun ${was.sun} ${now.sun} at ${i}`); assert.ok(Math.abs(now.night - was.night) < 0.02); assert.ok(Math.abs(now.lit - was.lit) < 0.01, `windows ${was.lit} ${now.lit}`); assert.ok(Math.abs(now.cloud - was.cloud) < 0.14, `clouds ${was.cloud} ${now.cloud}`); } was = now; }
});
test('rooms light up by the hour without a step, at midnight neither', () => {
  let was = evening(0); for (let h = 0; h <= 24; h += 1 / 150) { const v = evening(h % 24); assert.ok(Math.abs(v - was) < 0.012, `${h}`); was = v; } for (const [h, v] of [[3, 0.06], [8, 0.34], [12, 0.15], [17, 0.3 + 0.32 * ((t) => t * t * (3 - 2 * t))(1 / 3.5)], [21, 0.62]]) assert.ok(Math.abs(evening(h) - v) < 1e-9, `${h}: ${evening(h)}`);
});
test('broken clouds fade where they end, instead of going out', () => {
  assert.equal(broken(0.5, 40), 0.5); assert.equal(broken(0.89, 40), 0.89); assert.equal(broken(1, 40), 0); assert.equal(broken(0.5, 0.9), 0); let was = gaps(0, 0.3, 20); for (let c = 0; c <= 1; c += 0.002) { const g = gaps(c, 1 - c ** 1.7 * 0.96, 20) || 1; if (c) assert.ok(Math.abs(g - was) < 0.3, `${c}: ${was} ${g}`); was = g; }
});

/** A sky without a graphics card: the table of the sky is a number that follows the sun's height */
function sky() {
  const S = Object.create(Sky.prototype), jobs = []; Object.assign(S, { u: { uS: { value: new THREE.Vector3() }, uCloudK: {}, uTurb: {}, uNightK: {}, uMoonK: {} }, su: { uSkyTex: {} }, rt: {}, small: {}, buf: new Float32Array(4096), base: new Float32Array(27), run: null, opt: {}, du: { uCover: {}, uSunDisc: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector4() }, uAmb: { value: new THREE.Vector3() }, uRoll: { value: new THREE.Vector2() } } });
  let light = 0; S.paint = (q) => { light = 0.02 + Math.max(q.alt + 8, 0) * 0.02; }; S.r = { render() {}, setRenderTarget() {}, readRenderTargetPixelsAsync: (a, x, y, w, h, b) => { const v = light; return new Promise((ok) => jobs.push(() => { b.fill(v); ok(); })); } }; return { S, jobs };
}
test('the light of the sky goes evenly to what it will be, and shadows of clouds drift with the wind alone', async () => {
  const { S, jobs } = sky(), ms0 = DAY0 + 9 * HOUR, w = { cloud: 50, wind: 3, windAng: 0.4, vis: 2e4 }, ahead = (ms) => [L(ms), w], at = (i) => { const s = U.uSunDir.value, c = U.uCloudS.value, z = Math.max(s.z, 0.12); return c.getComponent(1 + i) + (s.getComponent(i) / z) * 900 * 0.00041; }; S.base.fill(0.1); let was = null, n = 0, go = null;
  for (let i = 0; i < 400; i++) { S.glide(L(ms0 + i * STEP), w, 20, { ahead, dt: 16.667 }); const now = { a: S.up.x, x: at(0), y: at(1) }; if (was && i > 2) { const d = [now.x - was.x, now.y - was.y]; if (go) assert.ok(Math.hypot(d[0] - go[0], d[1] - go[1]) < 1e-6, 'one even drift'); go = d; } if (was && i > 30) assert.ok(Math.abs(now.a - was.a) < 0.03, `${was.a} ${now.a}`); was = now; if (i % 3 === 2) while (jobs.length) { jobs.shift()(); n++; await new Promise((r) => setImmediate(r)); } }
  assert.ok(n > 30 && n < 90, `${n} read backs in 400 pictures`); assert.ok(Math.hypot(...go) * 60 / 0.00041 > 60 && Math.hypot(...go) * 60 / 0.00041 < 171, 'metres a second');
});

test('while the sun turns without a rest one shadow map is redrawn in a picture, the nearest most often, and none is forgotten', () => {
  const sh = new Shadows(64, false), cost = [1500, 2000, 3000], log = []; let target = null, turned = 0; sh.copy = () => {}; const r = { info: { render: { triangles: 0 } }, setRenderTarget: (t) => { target = t; }, clear() {}, render() { const i = sh.c.find((c) => c.still === target).i; r.info.render.triangles += cost[i]; log.push(i); } }, whole = { x: 0, y: 0, z: 0, r: 2700 }, go = () => { turned += 0.0018; U.uSunDir.value.set(Math.cos(turned) * 0.8, Math.sin(turned) * 0.8, 0.6); log.length = 0; sh.update(r, [0, 0, 0], 100, false, whole, 1); return [...log]; };
  U.uSunCol.value.set(1, 1, 1); assert.deepEqual(go(), [0, 1, 2], 'the first picture'); sh.film = true; const n = [0, 0, 0]; let most = 0; for (let i = 0; i < 120; i++) { const d = go(); most = Math.max(most, d.reduce((a, k) => a + cost[k], 0)); assert.ok(d.length); for (const k of d) n[k]++; assert.equal(sh.pending, false); }
  assert.ok(most <= 3000, 'never more than the dearest map alone'); assert.ok(n[0] > n[1] && n[1] > n[2] && n[2] >= 4, n.join());
  sh.film = false; sh.update(r, [0, 0, 0], 100, false, whole, 1); let k = 0; while (sh.pending && k++ < 5) sh.update(r, [0, 0, 0], 100, false, whole, 1); assert.ok(k <= 3, 'after the end the maps that lag behind follow one by one'); assert.ok(!sh.pending);
});
test('the edge of a shadow is not laid on whole pixels of its map under a sun that turns', () => {
  const sh = new Shadows(64, false); sh.copy = () => {}; const r = { info: { render: { triangles: 0 } }, setRenderTarget() {}, clear() {}, render() { r.info.render.triangles += 5; } }, whole = { x: 0, y: 0, z: 0, r: 2700 }, where = () => { const m = U.uShM.value; return m[12]; }; U.uSunCol.value.set(1, 1, 1); let was = null, worst = 0; sh.film = true;
  for (let i = 0; i < 60; i++) { const a = i * 0.0018; U.uSunDir.value.set(Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.6); sh.update(r, [300, 200, 0], 100, false, whole, 1); const v = where(); if (was !== null && i > 2) worst = Math.max(worst, Math.abs(v - was)); was = v; } assert.ok(worst < 0.03, `${worst}: a whole pixel would be ${2 / 64}`);
});

test('the clock of the time-lapse takes even steps, also when a picture comes late, and the end puts everything back', () => {
  const calls = { light: 0, all: 0 }, e = { pace: { scale: 1 }, roll(f) { this.film = f; } }, app = { s: { time: DAY0, playing: true }, e, sky: rough, now: null, w: { view: { dist: 900 }, setTime: (d, x, all) => { calls.light++; if (all) calls.all++; } }, fall: { set() {} }, dusk() {}, syncFleet() {}, ui: { bar: { draw() {} }, time() {} } }, R = new Reel(app); let t = 0, was = app.s.time; const steps = [];
  for (let i = 0; i < 300; i++) { const dt = i === 200 ? 50 : 16.667; t += dt; R.step(t, dt); steps.push(app.s.time - was); was = app.s.time; } const late = steps.slice(150); assert.ok(Math.max(...late) / Math.min(...late) < 1.08, 'a late picture is spread over the next ones'); assert.ok(Math.abs((app.s.time - DAY0) / (t * SPEED) - 1) < 0.02, 'and the day takes as long as before'); assert.equal(calls.light, 300); assert.equal(e.film.haste, 4); assert.ok(calls.all > 40 && calls.all < 60, `${calls.all}`);
  e.pace.scale = 0.7; R.stop(); assert.equal(e.pace.scale, 1); assert.equal(e.film, null); R.step(t + 16, 16); assert.equal(e.pace.scale, 0.7, 'the next time it starts with the size that was found');
});
test('while the day plays the resolution goes down when pictures come late and does not go up and down in turns', () => {
  const p = new Pace(), at = new Set(); p.want(REEL); for (let i = 0; i < 2000; i++) { p.step(Math.ceil((5 + 17 * p.scale ** 2) / 16.667) * 16.667); at.add(p.scale.toFixed(3)); } assert.ok(p.scale < 1 && p.scale >= REEL.low); assert.ok(at.size <= 4, [...at].join());
});
