import test from 'node:test';
import assert from 'node:assert/strict';
import { board } from './node-data.js'; import { Cloth, NX, NY, PX, PY } from '../src/flags/cloth.js'; import { MEAN, Wind } from '../src/flags/wind.js'; import { H, PLACES, W } from '../src/flags/place.js'; import { gust, LOOP } from '../src/world/breeze.js'; import { FLAGS } from '../src/vekua/college.js'; import { college } from '../src/vekua/ground.js';
const d = await board();
/** Lets a flag blow for ten seconds and says how far its free end stands out and how low it hangs in the next five, on average */
const fly = (speed, soak = 0, poles = []) => { const c = new Cloth({ x: 5, y: -3, z: 8, r: 0.04, w: W, h: H, poles, seed: 4 }), a = 0.6; for (let i = 0; i < 600; i++) c.move(1 / 60, speed, a, soak); let out = 0, drop = 0, low = 9, way = 0; const o = (Math.floor(PY / 2) * PX + NX) * 3; let y0 = 0; for (let i = 0; i < 300; i++) { c.move(1 / 60, speed, a, soak); const p = c.p, u = p[o] - 5, v = p[o + 1] + 3, y = v * Math.cos(a) - u * Math.sin(a); out += (u * Math.cos(a) + v * Math.sin(a)) / 300; drop += (8 - H / 2 - p[o + 2]) / 300; if (i) way += Math.abs(y - y0) / 5; y0 = y; for (let k = 2; k < p.length; k += 3) low = Math.min(low, p[k]); } return { c, out, drop, low: 8 - low, way }; };

test('a flag hangs down its pole in a calm, is lifted by a breeze and stands out in a strong wind', () => {
  const calm = fly(0.3), light = fly(2.5), fresh = fly(7); assert.ok(calm.out < 0.5 && calm.drop > 1, `${calm.out} ${calm.drop}`); assert.ok(calm.low > 1.8 && calm.low < 2.25, `hangs ${calm.low} m, on photographs 1.9`);
  assert.ok(light.drop > fresh.drop + 0.2 && light.drop < calm.drop - 0.2, `${light.drop}`); assert.ok(fresh.out > 1.55 && fresh.drop < 0.25, `${fresh.out} ${fresh.drop}`);
});
test('the harder it blows, the faster a flag beats; in a calm it is all but still', () => { const w = [0.3, 4, 8, 14].map((v) => fly(v).way); assert.ok(w[0] < 0.15, `${w}`); for (let i = 1; i < w.length; i++) assert.ok(w[i] > w[i - 1] * 1.2, `${w}`); });
test('a wet flag is heavier: it hangs in a breeze that lifts a dry one', () => { const dry = fly(2.5), wet = fly(2.5, 1); assert.ok(wet.drop > dry.drop + 0.15, `${wet.drop} ${dry.drop}`); });
test('the cloth neither tears nor blows up in a gale, and keeps out of the poles', () => {
  const { c } = fly(26, 0, [5 + 1.6 * Math.cos(0.6), -3 + 1.6 * Math.sin(0.6), 0.05]); assert.ok(c.p.every(Number.isFinite)); for (let j = 0; j < PY; j++) { const a = j * PX * 3, b = a + NX * 3; assert.ok(Math.hypot(c.p[a] - c.p[b], c.p[a + 1] - c.p[b + 1], c.p[a + 2] - c.p[b + 2]) < W * 1.02); }
  for (let k = 0; k < c.p.length; k += 3) for (let j = 0; j < c.poles.length; j += 3) assert.ok(Math.hypot(c.p[k] - c.poles[j], c.p[k + 1] - c.poles[j + 1]) > c.poles[j + 2] - 1e-3); assert.equal(c.p.length, (NX + 1) * (NY + 1) * 3);
});
test('the wind at the flags has the mean, the gusts and the direction of the hour', () => {
  let m = 0, n = 0; for (let t = 0; t < LOOP; t += 0.1, n++) m += gust(t); assert.ok(Math.abs(m / n - MEAN) < 0.005, `${m / n}`);
  const w = new Wind(); w.set({ wind: 5, gust: 9, windAng: 2 }); let s = 0, top = 0; n = 0; for (let t = 0; t < LOOP; t += 0.1, n++) { const v = w.speed(t); s += v; top = Math.max(top, v); } assert.ok(Math.abs(s / n - 5 * 0.875) < 0.05, `${s / n}`); assert.ok(Math.abs(top - 9 * 0.875) < 0.1, `${top}`); assert.ok(Math.abs(Math.atan2(w.y, w.x) - 2) < 1e-9);
  w.set({ wind: 12, gust: 20, windAng: -2 }); const v0 = w.speed(3); w.follow(1 / 60); assert.ok(Math.abs(w.speed(3) - v0) < 0.2, 'no leap when the hour changes'); for (let i = 0; i < 1800; i++) w.follow(1 / 60); assert.ok(Math.abs(w.v - 12 * 0.875) < 0.01 && Math.abs(Math.atan2(w.y, w.x) + 2) < 0.01); w.set({ wind: 0, windAng: 0 }); for (let i = 0; i < 1800; i++) w.follow(1 / 60); assert.ok(w.speed(9) < 1 && w.speed(9) >= 0); w.set(null); w.set({ wind: 2, rain: 3 }); assert.ok(w.to.soak > 0.9);
});
test('six flags, each at a pole that stands: three at the college, three before the police building', () => {
  assert.deepEqual(PLACES.map((p) => p.of.length), [3, 3]); FLAGS.forEach(([u, v], i) => assert.deepEqual(PLACES[0].of[i].at, college.from(u, v)));
  for (const { of } of PLACES) for (const { at: [x, y], top, kind } of of) { assert.ok(d.ground(x, y) > 50 && top - H > 5.5 && top < 8.6); assert.ok(kind >= 0 && kind < 3); }
});
