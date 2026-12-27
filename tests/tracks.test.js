import test from 'node:test';
import assert from 'node:assert/strict';
import { OPEN, TRACK, GAUGE, SPREAD, tracks } from '../src/world/tracks.js';

const lane = (P, off) => ({ P, off, k: 0 });

test('a band lies along every lane, as wide on both sides', () => {
  const net = { dirs: [{ c: 0, inner: true, e: { w: 7 }, lanes: [lane([[0, 0], [10, 0], [20, 0]], 1.6)] }] }, { P, U, I } = tracks(net);
  assert.equal(P.length, 12); assert.equal(U.length, 18); assert.equal(I.length, 12);
  for (let i = 0; i < 6; i++) { assert.ok(Math.abs(Math.abs(P[i * 2 + 1]) - 1.75) < 1e-5); assert.ok(Math.abs(Math.abs(U[i * 3]) - 1.75) < 1e-5); }
  assert.ok(Math.max(...I) < 6);
});

test('a lane for one car at a time gets its tracks once', () => {
  const back = { c: 3, inner: true, one: true, e: { w: 3 }, lanes: [lane([[0, 0], [9, 0]], 0)] }, again = { ...back, back: true };
  assert.equal(tracks({ dirs: [back, again] }).I.length, 6);
});

test('two tracks fit into a lane and apart from the class of other ground', () => {
  assert.ok(GAUGE - 2 * SPREAD > 0.2, 'snow is left between the tracks'); assert.ok(GAUGE + SPREAD < 1.2, 'the narrowest lane holds them'); assert.ok(OPEN < TRACK && TRACK / 255 < 0.1);
});
