// The lakes: still water that only a strong wind ripples, what it mirrors, its shore and the reeds round it.
import test from 'node:test'; import assert from 'node:assert/strict'; import { json } from './node-data.js';
import { shoreline, ripple, low } from '../src/world/water.js'; import { BEDS, depthIn, inBed } from '../src/world/reeds.js'; import { soften, pip } from '../src/data.js';

const S = 6, field = (ring) => { const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]), x0 = Math.min(...xs) - 12, y0 = Math.min(...ys) - 12, n = Math.ceil((Math.max(...xs) - x0 + 12) / S) + 1, m = Math.ceil((Math.max(...ys) - y0 + 12) / S) + 1; return { n, m, x0, y0, D: shoreline(ring, x0, y0, S, n, m) }; };

test('distance from the shore is positive on the water and negative on land', () => {
  const { D, n } = field([[0, 0], [300, 0], [300, 200], [0, 200]]), at = (x, y) => D[Math.round((y + 12) / S) * n + Math.round((x + 12) / S)]; assert.ok(Math.abs(at(150, 60) - 60) < 0.1); assert.ok(at(-12, 90) < -11);
});

test('the water lies still until the wind is strong, and then the ripples grow with it', () => {
  for (const w of [0, 2, 4, 5]) assert.equal(ripple(w), 0); assert.ok(ripple(8) > 0 && ripple(8) < 0.5); assert.ok(ripple(11) > ripple(8)); assert.equal(ripple(15), 1);
});

test('what stands around is mirrored for a low eye only', () => {
  assert.equal(low(20, 600), 1); assert.equal(low(900, 700), 0); assert.ok(low(300, 560) > 0 && low(300, 560) < 1);
});

test('softened shores keep their place and lose their sharp corners', () => {
  const turn = (R) => Math.max(...R.map((p, i) => { const a = R[(i + R.length - 1) % R.length], b = R[(i + 1) % R.length], t = Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0]); return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))); }));
  for (const { ring, en } of json('gldani').lakes) { const s = soften(soften(ring, 4), 2); assert.ok(turn(s) < turn(ring) * 0.62, en); for (const p of s) assert.ok(Math.abs(depthIn(ring, p[0], p[1])) < 3, `${en} ${p}`); }
});

test('the reeds stand along the shores, and widest in the south-west', () => {
  const L = json('gldani').lakes, area = (R) => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
  for (const b of BEDS) { const near = Math.min(...L.flatMap((l) => b.ring.map((p) => Math.abs(depthIn(l.ring, p[0], p[1]))))); assert.ok(near < 6, `${b.ring[0]} is ${near} m from the water`); assert.ok(b.ring.length > 8); }
  const [sw, rest] = [BEDS.filter((b) => b.sw), BEDS.filter((b) => !b.sw)].map((q) => q.reduce((s, b) => s + area(b.ring), 0)); assert.ok(sw > 15000 && sw > rest * 0.7, `${sw} ${rest}`);
  const b = BEDS[1]; let on = 0, n = 0; for (let x = -110; x < 405; x += 3) for (let y = 1344; y < 1532; y += 3) if (depthIn(b.ring, x, y) > 4) { n++; on += inBed(b, x, y) > 0; } assert.ok(on / n > 0.97, `no gaps in the bed: ${on / n}`); assert.ok(pip(b.ring, 100, 1415));
});
