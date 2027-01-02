// The render as a still: what moves is smeared along its own way and all is put back afterwards, and the plates of glass say only what the map knows.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Shutter, moment, OPEN } from '../src/path/shutter.js'; import { layout, facts, named, degrees, sign, SHOWN } from '../src/path/still.js';
import { T, when } from '../src/i18n.js'; import { makeGeo } from '../src/data.js'; import { board } from './node-data.js';

const put = (L, v) => L.forEach((q, i) => v.forEach((x, k) => (q[i * 4 + k] = Array.isArray(x) ? x[i] : x)));
/** A street along x with a car that drives, one that waits at a light and one parked beside them (which the traffic does not know) */
const street = () => {
  const car = (id, s, v) => ({ id, s, v, K: {} }), flow = { cars: [car(1, 50, 12), car(2, 80, 0)], pose: (c, o = {}) => { o.x = c.s; o.y = 2; o.a = 0; return o; }, spot: (c, b) => ({ x: c.s - b, y: 2, a: 0 }) }, geo = () => ({ attributes: { iA: {}, iB: {}, iF: {} } });
  const iA = Float32Array.of(50, 2, 7, 0, 80, 2, 7, 0, 60, 5, 7, 0), iF = new Float32Array(12).fill(1), GA = Float32Array.of(49.85, 2, 7.6, 0, 79.85, 2, 7.6, 0); return { world: { traffic: { was: true, flow, all: [{ n: 3, g: geo(), Q: [iA, null, null, iF] }], GA, gg: { ...geo(), instanceCount: 2 } }, gz: () => 7, eye: [50, -4, 8] }, iA, iF, GA };
};

test('a driving car is smeared back along its lane with turning wheels and its lamps, what stands stays, and afterwards all is as it was', () => {
  const { world, iA, iF, GA } = street(), was = [iA, iF, GA].map((a) => a.slice()), S = new Shutter(world); assert.equal(S.open(), 2, 'the body and the light of one car'); S.at(0); const back = was[0][0] - iA[0]; assert.ok(back > 12 * OPEN.day[0] * 0.84 && back < 12 * OPEN.day[0] * 1.16, `${back}`); assert.ok(S.time(50, 200) > S.time(50, 2) * 1.9, 'far away the smear would not be seen if it were as short'); assert.ok(Math.abs(was[2][0] - GA[0] - back) < 1e-3); assert.ok(Math.abs(was[1][0] - iF[0] - back) < 1e-3, 'a wheel turns as far as the car goes');
  assert.deepEqual([...iA.slice(4)], [...was[0].slice(4)]); S.at(0.5); assert.ok(Math.abs(was[0][0] - iA[0] - back / 2) < 1e-3); assert.ok(world.traffic.all[0].g.attributes.iA.needsUpdate); S.at(1); assert.ok(Math.abs(iA[0] - was[0][0]) < 1e-4); S.at(0.3); S.close(); assert.deepEqual([iA, iF, GA], was); assert.equal(world.traffic.flow.cars[0].s, 50); assert.equal(S.run.length, 0);
});

test('a step as it was a moment ago: the right two pictures of the movement, also across its beginning', () => {
  const m = { at: 100, n: 20, time: 1 }; assert.deepEqual(moment(m, 0.5, 0, 1), [110, 111, 0]); const [a, b, k] = moment(m, 0.02, 0.1, 1); assert.deepEqual([a, b], [118, 119]); assert.ok(Math.abs(k - 0.4) < 1e-6); assert.deepEqual(moment(m, 0.99, 0, 1).slice(0, 2), [119, 100]);
});

test('the plates lie inside the picture and never on each other, whatever its shape', () => {
  for (const [W, H] of [[1440, 810], [960, 540], [1920, 900], [2560, 1440], [1024, 768], [900, 1400], [700, 1100], [3440, 1440]]) for (const n of [0, 2, 5]) for (const first of [300, 430]) { const { at } = layout(W, H, n, first); assert.equal(at.length, n + 1); at.forEach(([x, y, w, h], i) => { assert.ok(x >= 0 && y >= 0 && x + w <= W + 0.01 && y + h <= H - 29.9, `${W}x${H}, ${n}: ${[x, y, w, h]}`); for (const [X, Y, A, B] of at.slice(i + 1)) assert.ok(x + w < X || X + A < x || y + h < Y || Y + B < y, `${W}x${H}, ${n}`); }); }
});

test('the plates name the place and say nothing about a weather that is not known', async () => {
  const d = await board(), geo = makeGeo(d.meta), app = (lang, o = {}) => { const t = T[lang], ka = lang === 'ka', eye = o.eye || [-124, -640, d.ground(-124, -640) + 2]; return { d, geo, t, ka, dark: false, past: false, s: { time: Date.parse('2026-10-15T12:30:00Z'), wx: 'real', lang, ...o.s }, now: o.now || { cloud: 18, wind: 2, unknown: true }, nm: (q) => (ka ? q.ka || q.en : q.en || q.ka) || '', when: (ms) => when(ms, lang), w: { eye, view: { x: -124, y: -664 }, gz: (x, y) => d.ground(x, y) } }; };
  const f = facts(app('en')); assert.match(f.place, /Khizanishvili/); assert.equal(f.time, '16:30'); assert.equal(f.date, '15 October 2026'); assert.equal(f.wx, null); assert.equal(f.air, null); assert.ok(f.stop.lines.length); assert.ok(f.sun.rise < f.sun.ms && f.sun.ms < f.sun.set); assert.match(facts(app('ka')).place, /ხიზანიშვილის/);
  const made = facts(app('ka', { s: { wx: 'snow' }, now: { made: true, temp: 12, snow: 1, fall: 1, cloud: 92, aqi: 30 } })); assert.deepEqual(made.wx, { icon: 'snow', text: T.ka.w.tries.snow }); assert.equal(made.air, null, 'a weather somebody chose has no measured air');
  const real = facts(app('en', { now: { temp: 7.6, feels: 5, hum: 58, wind: 2, windDir: 320, code: 2, cloud: 60, aqi: 49, pm25: 22, vis: 2e4 } })); assert.equal(real.wx.temp, 7.6); assert.equal(real.wx.from, 'NW'); assert.equal(real.air.k, 2);
  const a = app('en'), c = (r) => r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]); assert.deepEqual(named(a, { x: 0, y: 0 }, 1500), ['Gldani', 'Tbilisi']); const m = d.md.find((q) => { const [x, y] = c(q.ring); return named(a, { x, y }, 500)[0] !== 'Gldani'; }); assert.ok(m); const [x, y] = c(m.ring); assert.deepEqual(named(a, { x, y }, 500), [T.en.md(m.en || m.ka), 'Gldani, Tbilisi']);
  for (const p of [[0, 0], [-900, 1800], [1200, -1700]]) { const q = geo.toBoard(...degrees(geo, ...p)); assert.ok(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01); } assert.equal(sign({ rain: 1, cloud: 90 }), 'rain'); assert.equal(sign({ cloud: 10 }, true), 'moon'); assert.equal(SHOWN[0], 'none'); for (const l of ['ka', 'en']) assert.equal(T[l].shot.signs.length, SHOWN.length);
});
