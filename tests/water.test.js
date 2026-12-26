// The long waves of the lakes: how they slow down and turn towards the shore.
import test from 'node:test'; import assert from 'node:assert/strict'; import { json } from './node-data.js';
import { shoreline, phases, speed, SLOW, SPREAD } from '../src/world/swell.js';

const S = 6, field = (ring) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs) - 12, y0 = Math.min(...ys) - 12, n = Math.ceil((Math.max(...xs) - x0 + 12) / S) + 1, m = Math.ceil((Math.max(...ys) - y0 + 12) / S) + 1; return { n, m, x0, y0, D: shoreline(ring, x0, y0, S, n, m) }; };

test('waves run slower towards the shore and freely over deep water', () => {
  assert.equal(speed(0), SLOW); assert.equal(speed(500), 1); for (let d = 0; d < 100; d += 5) assert.ok(speed(d + 5) >= speed(d));
});

test('distance from the shore is positive on the water and negative on land', () => {
  const { D, n } = field([[0, 0], [300, 0], [300, 200], [0, 200]]), at = (x, y) => D[Math.round((y + 12) / S) * n + Math.round((x + 12) / S)]; assert.ok(Math.abs(at(150, 60) - 60) < 0.1); assert.ok(at(-12, 90) < -11);
});

test('on both lakes crests lag in the shallows, bend towards the shore and never jump', () => {
  for (const l of json('gldani').lakes) for (const o of SPREAD) {
    const { D, n, m } = field(l.ring), a = -0.6 + o, T = phases(D, S, n, m, a), cx = Math.cos(a), cy = Math.sin(a); let deep = [], shore = [];
    for (let j = 1; j < m - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; assert.ok(Number.isFinite(T[k]) && T[k] > -1 && T[k] < 400, `${l.en} ${T[k]}`); if (D[k] < 3) continue; const g = Math.hypot((T[k + 1] - T[k - 1]) / (2 * S) + cx, (T[k + n] - T[k - n]) / (2 * S) + cy); assert.ok(g < 1.25 / SLOW, `${l.en} growth ${g}`); (D[k] < 15 ? shore : D[k] > 80 ? deep : []).push(g); }
    const mean = (q) => q.reduce((s, v) => s + v, 0) / q.length; assert.ok(mean(shore) > 1.6, `crests close up by the shore: ${mean(shore)}`); if (deep.length) assert.ok(Math.abs(mean(deep) - 1) < 0.12, `and stand apart in the middle: ${mean(deep)}`);
  }
});
