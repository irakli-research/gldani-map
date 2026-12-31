import test from 'node:test'; import assert from 'node:assert/strict';
import { FURNITURE } from '../src/world/models.js';
import { skip } from '../src/world/gear.js';

const LIST = ['bin', 'gate', 'liftgate', 'gym', 'swing', 'slide', 'tap', 'bench', 'bench2'], box = (k) => { const b = [9, 9, 9, -9, -9, -9]; for (let i = 0; i < k.p.length; i++) { b[i % 3] = Math.min(b[i % 3], k.p[i]); b[(i % 3) + 3] = Math.max(b[(i % 3) + 3], k.p[i]); } return b; };
test('street objects are whole, stand on the ground and stay light', () => {
  for (const n of [...LIST, ...'godbrc']) { const k = FURNITURE[n]?.() ?? skip(n), b = box(k); assert.ok(k.p.every(Number.isFinite) && k.n.every(Number.isFinite), n); assert.ok(Math.max(...k.i) < k.v, n); assert.ok(b[2] > -0.12 && b[2] < 0.03, `${n} ${b[2]}`); assert.ok(k.i.length / 3 < 4000, n); }
});
test('a bench keeps its outline from afar, and the height of its seat for those who sit on it', () => {
  const a = box(FURNITURE.bench()), b = box(FURNITURE.bench2()); for (let i = 0; i < 6; i++) assert.ok(Math.abs(a[i] - b[i]) < 0.04, `${i} ${a[i]} ${b[i]}`);
  for (const n of ['bench', 'bench2']) { const k = FURNITURE[n](); let top = 0; for (let i = 0; i < k.p.length; i += 3) if (Math.abs(k.p[i]) < 0.09 && Math.abs(k.p[i + 1]) < 0.95 && k.p[i + 2] < 0.6) top = Math.max(top, k.p[i + 2]); assert.ok(Math.abs(top - 0.458) < 0.01, `${n} ${top}`); }
});
