// The padel club on Vekua street: shapes, and the games that are played there.
import test from 'node:test'; import assert from 'node:assert/strict';
import { board, json, streets } from './node-data.js'; import { loadCrowd, loadMotion, loadPlay } from '../src/data.js'; import { hash } from '../src/util.js'; import { clear, into, on, out } from '../src/sport/place.js';
import { COURTS, MID, PADEL, build, lights, sites } from '../src/sport/padel.js'; import { Motion, Frame, bake } from '../src/crowd/motion.js'; import { HOLD, MOVES, Rig } from '../src/play/actor.js'; import { Felt, Padel } from '../src/play/padel.js'; import { games, open, sport } from '../src/play/play.js';
const d = await board(), gz = (x, y) => d.ground(x, y), M = new Motion(await loadMotion()).with(new Motion(await loadPlay()));
const rigs = Object.values(await loadCrowd('teens-cold')).map((g) => { const f = new Frame(g.joint, g.tail), { list, F } = bake(M, f, MOVES); return new Rig({ moves: list, F, frame: f, palms: [[...g.grip.subarray(0, 3)], [...g.grip.subarray(3, 6)]] }); }), cast = Object.assign((t, i) => ({ size: 0.96 + 0.03 * (t + i) }), { rig: (t, i) => rigs[(t * 2 + i) % 4] }), chance = (s) => { let i = s * 1000; return () => hash(++i); };

test('three courts lie side by side on the slab, and the slab stands above the ground', () => {
  assert.equal(COURTS.length, 3); assert.equal(COURTS.filter((c) => c.roof).length, 2); for (const { u } of COURTS) assert.ok(Math.abs(u) + 5.1 < PADEL.L / 2 && Math.abs(MID) + 10.1 < PADEL.W / 2); for (let i = 0; i < 2; i++) assert.ok(COURTS[i].u - COURTS[i + 1].u > 11);
  for (const u of [-1, 0, 1]) for (const v of [-1, 1]) { const g = gz(...out(PADEL, (u * PADEL.L) / 2, (v * PADEL.W) / 2)); assert.ok(PADEL.top - g > 1 && PADEL.top - g < 3.2, `${PADEL.top - g}`); }
});
test('the club is a sound shape near and far, and no part of it is without a direction', () => {
  const n = [false, true].map((near) => { const { k, z0 } = build(PADEL, near, { gz }); for (const q of ['p', 'n', 'c', 'u']) assert.ok(k[q].every(Number.isFinite), q); assert.ok(k.i.every((i) => i < k.v)); for (let i = 2; i < k.p.length; i += 3) assert.ok(k.p[i] + z0 > 80 && k.p[i] + z0 < PADEL.top + 9, `${k.p[i] + z0}`); return k.v; }); assert.ok(n[1] > n[0] && n[0] < 9000, `${n}`); for (const l of lights()) assert.ok(l.every(Number.isFinite)); assert.equal(lights().filter((l) => on(PADEL, l[0], l[1], 1)).length, lights().length - 1);
});
test('nothing grows or parks on the slab', async () => { const st = await streets(d); clear(st, [PADEL]); for (let i = 0; i < st.bin.v_k.length; i++) if (st.bin.v_h[i]) assert.ok(!on(PADEL, st.v_xy[i * 2], st.v_xy[i * 2 + 1], 0)); });
test('the club is on the map with its hours, and the games keep to them', () => {
  const p = json('places').p.find((q) => q.sport === 'padel'); assert.equal(p.hours, 'Mo-Su 08:00-02:00'); assert.ok(on(PADEL, p.x, p.y)); for (const h of [2.5, 5, 7.9]) assert.equal(open(h, { roof: true }), 0); assert.ok(open(20) > open(11) && open(1) > 0); assert.equal(open(20, { wet: 0.4 }), 0); assert.ok(open(20, { wet: 0.4, roof: true }) > 0.5);
  const S = sites(); assert.equal(S.length, 3); for (const s of S) { assert.equal(sport(s), 'padel'); const G = games(s, 5, () => cast, chance(2)); assert.equal(G.length, 1); assert.ok(G[0] instanceof Padel); for (const q of G[0].list) { const [u, v] = into(PADEL, ...G[0].world(q.x, q.y)); assert.ok(Math.abs(u) < PADEL.L / 2 && Math.abs(v) < PADEL.W / 2); } }
});
test('a ball that is struck comes down where it was meant to, and off the glass again', () => { const b = new Felt(); Object.assign(b, { x: -7, y: 1, h: 1 }); b.to(8, -2, 1.1); b.put(1.1); assert.ok(Math.hypot(b.x - 8, b.y + 2) < 0.15 && b.h < 0.2, `${b.x} ${b.y} ${b.h}`); b.put(1.6); assert.ok(b.vx < 0, 'it has met the glass'); assert.ok(b.second > 1.2 && b.second < 3); });
test('two against two: the racket meets the ball, rallies last, everybody stays on their side and the ball in the cage', () => {
  for (const s of [1, 2, 3]) {
    const g = new Padel(sites()[s - 1], cast, chance(s)), far = [], o = new Float64Array(7), strike = g.strike.bind(g); let idle = 0;
    g.strike = (p, to) => { // the middle of the racket's face at the moment that the recording has for it
      const T = p.act.T, A = p.act, [px, py] = p.along(T, T.hit, A.aim), was = [p.m0, p.m1, p.mk, p.x, p.y, p.a]; Object.assign(p, { m0: T.at + T.hit, m1: T.at + T.hit, x: A.x + px + A.dx, y: A.y + py + A.dy, a: A.aim + p.yaw(T, T.hit) }); p.racket(o); [p.m0, p.m1, p.mk, p.x, p.y, p.a] = was;
      const [x, y, z, w] = o.subarray(3), m = HOLD.mid; assert.ok(Math.abs(Math.hypot(x, y, z, w) - 1) < 1e-6); const q = [o[0] + 2 * (x * y - z * w) * m, o[1] + (1 - 2 * (x * x + z * z)) * m, o[2] + 2 * (y * z + x * w) * m]; far.push(Math.hypot(q[0] - g.ball.x, q[1] - g.ball.y, q[2] - g.ball.h)); strike(p, to); assert.ok(g.ball.apex < 5.4 && g.ball.wall < 4, `${g.ball.apex} ${g.ball.wall}`);
    };
    for (let i = 0; i < 300 * 30; i++) { g.step(1 / 30); const b = g.ball; assert.ok([b.x, b.y, b.h, ...b.q].every(Number.isFinite)); assert.ok(Math.abs(b.x) < 10.4 && Math.abs(b.y) < 5.4 && b.h > 0 && b.h < 5.5, `${b.x} ${b.y} ${b.h}`); idle = g.phase === 'play' ? 0 : idle + 1; assert.ok(idle < 30 * 30, `${g.phase} takes too long`); for (const p of g.list) { assert.ok(p.x * p.side > 0.3 && Math.abs(p.x) < 10 && Math.abs(p.y) < 5, `${p.name} ${p.x} ${p.y}`); assert.ok(p.v < 7, `${p.v}`); } }
    far.sort((a, b) => a - b); assert.ok(far.length > 40 && far[far.length >> 1] < 0.1 && far.at(-1) < 0.3, `${far.length} ${far[far.length >> 1]} ${far.at(-1)}`); assert.ok(g.points > 8 && g.score[0] > 1 && g.score[1] > 1, `${g.score}`); const mean = g.long.reduce((a, b) => a + b, 0) / g.long.length; assert.ok(mean > 3.5 && mean < 14, `${mean} strokes a rally`);
  }
});
