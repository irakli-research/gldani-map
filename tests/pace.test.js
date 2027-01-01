// The resolution of the picture while the view moves: down when it is slow, and back up again.
import test from 'node:test'; import assert from 'node:assert/strict'; import { FLIGHT, MAP, Pace } from '../src/gfx/pace.js';

const HZ = 1000 / 60, screen = (ms, hz = HZ) => Math.ceil(ms / hz - 1e-9) * hz; // a picture waits for the screen
/** n pictures on a machine that needs `full` ms for all pixels, of which `fixed` do not depend on them */
const run = (p, n, full, fixed = 5, hz = HZ) => { for (let i = 0; i < n; i++) p.step(screen(fixed + (full - fixed) * p.scale ** 2, hz)); return p.scale; };

test('a fast machine keeps every pixel, also through pauses for loading', () => { const p = new Pace(); for (let i = 0; i < 600; i++) p.step(i % 40 < 3 ? 250 : HZ); assert.equal(p.scale, 1); p.step(1800); run(p, 60, 9); assert.equal(p.scale, 1); });
test('a heavy view lowers the resolution, a light one raises it again on a 60 Hz screen', () => { const p = new Pace(); assert.ok(run(p, 400, 48) < 0.8); assert.equal(run(p, 900, 9), 1); });
test('the same on a screen of 144 Hz', () => { const p = new Pace(), hz = 1000 / 144; assert.ok(run(p, 400, 48, 5, hz) < 0.9); assert.equal(run(p, 900, 6, 3, hz), 1); });
test('a slow machine settles: it tries to rise less and less often', () => { const p = new Pace(); let was = p.scale, n = 0; for (let i = 0; i < 20000; i++) { run(p, 1, 48); if (p.scale !== was) { n++; was = p.scale; } } assert.ok(n < 30, `${n} changes`); assert.ok(p.scale >= 0.5 && p.scale < 1); });
test('a battery saver that allows 30 pictures a second does not cost sharpness', () => { const p = new Pace(); let low = 0; for (let i = 0; i < 3000; i++) { p.step(1000 / 30); if (p.scale < 1) low++; } assert.equal(p.scale, 1); assert.ok(low < 200, `${low} pictures below full resolution`); });
test('never below half', () => { const p = new Pace(); assert.equal(run(p, 2000, 900, 20), 0.5); });
test('a flight gives up a few pixels to keep its pictures fluent, and the map has them back after it', () => { const hz = 1000 / 144, p = new Pace(); assert.equal(run(p, 300, 22, 5, hz), 1); p.want(FLIGHT); const s = run(p, 400, 22, 5, hz); assert.ok(s < 1 && s >= FLIGHT.low && screen(5 + 17 * s ** 2, hz) < 18.6, `${s}`); p.want(FLIGHT); assert.equal(p.scale, s); assert.ok(run(p, 2000, 90, 20) >= FLIGHT.low); p.want(MAP); assert.equal(run(p, 900, 9), 1); const q = new Pace(); q.want(FLIGHT); assert.equal(run(q, 2000, 9), 1); });
