// The man in the studio (player.js says how he moves) and what moves with him: guitar, chair, headphones, pen. One mesh for him and one for his things, on show only while somebody is near.
import * as THREE from 'three';
import { HEAD, geometry, ints, material, plain, pic as file } from '../gfx/common.js';
import { loadMusician } from '../data.js';
import { BONES, at } from '../people/rig.js';
import { add, axis, by, turn } from '../people/math.js';
import { Room, S } from './kit.js';
import { guitar } from './guitar.js';
import { DEPTH, FS, MAN_FS, MAN_VS, PART_VS } from './look.js';
import { PRESS, Player, ROUND, part } from './player.js';
import { Song, heard } from './song.js';
import { STUDIO } from './place.js';

export const PARTS = ['guitar', 'chair', 'head', 'pen'], BLACK = '#17181a';
const N = BONES.length, DYE = ['#4c5359', '#39465a', '#2a211b'];
/** His things in one kit: { p, n, c, u, i } and the piece each corner belongs to. Headphones are written where his head is when he stands */
export function things(room) {
  const k = new Room(room, [], 0), part = [], mark = (i) => { while (part.length < k.v) part.push(i); }; k.o = [0, 0, 0, 0];
  guitar(k); mark(0);
  { k.turned(0, 0, 0.05, [[0.026, 0], [0.026, 0.3]], 10, '#3a3c3f', S.steel); k.turned(0, -0.02, STUDIO.seat - 0.085, [[0.2, 0], [0.235, 0.025], [0.24, 0.06], [0.215, 0.085]], 22, '#23262a', S.plain); k.tube([[0, -0.2, STUDIO.seat - 0.06], [0, -0.29, STUDIO.seat - 0.02], [0, -0.30, 0.72]], 0.017, 7, '#3a3c3f', S.steel); const W = 9, H = 5, id = (i, j, s) => { const u = (i / (W - 1)) * 2 - 1, v = j / (H - 1), w = 0.2 * (1 - 0.25 * v * v), r = Math.min(1, Math.hypot(Math.max(Math.abs(u) - 0.6, 0) / 0.4, Math.max(Math.abs(v * 2 - 1) - 0.5, 0) / 0.5)), t = 0.022 * Math.sqrt(1 - r * r * 0.95); return k.vert([u * w, -0.27 + 0.055 * u * u + s * t, 0.66 + v * 0.36], [s * -u * 0.45, s, 0], '#23262a', S.plain, u, v); }; for (const s of [1, -1]) { const g = Array.from({ length: H }, (_, j) => Array.from({ length: W }, (_, i) => id(i, j, s))); for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) k.i.push(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j][i], g[j + 1][i + 1], g[j + 1][i]); } mark(1); }
  { const y = 0.035, z = 1.672, band = Array.from({ length: 15 }, (_, i) => { const a = (i / 14) * Math.PI; return [Math.cos(a) * 0.132, y - 0.012 * Math.sin(a), z + 0.035 + Math.sin(a) ** 0.8 * 0.128]; }); for (const o of [-0.009, 0, 0.009]) k.tube(band.map((p) => [p[0], p[1] + o, p[2]]), 0.0055, 6, BLACK, S.gloss); for (const s of [-1, 1]) { const ring = (x, r) => Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [x * s, y + Math.cos(a) * r * 0.86, z + Math.sin(a) * r]; }), R = [[0.097, 0.040, '#0f1011'], [0.106, 0.047, '#0f1011'], [0.119, 0.046, '#2a2c2f'], [0.133, 0.041, '#2a2c2f'], [0.142, 0.027, '#8f9396'], [0.144, 0.001, '#8f9396']]; let was = null; for (const [x, r, c] of R) { const e = ring(x, r).map((p) => { const d = [x > 0.13 ? s * 0.8 : s * 0.2, p[1] - y, p[2] - z], l = Math.hypot(d[0], d[1] * 22, d[2] * 22); return k.vert(p, [d[0] / l, (d[1] * 22) / l, (d[2] * 22) / l], c, S.gloss); }); if (was) for (let i = 0; i < 16; i++) k.i.push(was[i], was[i + 1], e[i + 1], was[i], e[i + 1], e[i]); was = e; } } mark(2); }
  k.tube([[0, 0, 0], [0, 0, 0.011]], (t) => 0.0006 + 0.0027 * t, 6, '#c9ccce', S.steel); k.tube([[0, 0, 0.011], [0, 0, 0.14]], 0.0041, 8, '#1f3f8a', S.gloss); k.tube([[0.005, 0, 0.1], [0.0055, 0, 0.138]], 0.001, 4, '#c9ccce', S.steel); mark(3); return { k, part };
}
/** A turn and a place as three rows of numbers */
const rows = (o, i, q, p) => { const x = turn(q, [1, 0, 0]), y = turn(q, [0, 1, 0]), z = turn(q, [0, 0, 1]); for (let r = 0; r < 3; r++) o.set([x[r], y[r], z[r], p[r]], (i * 3 + r) * 4); };
const LYING = by(axis([0, 0, 1], 0.5), axis([1, 0, 0], 1.5708));

/** Metres from his window: nearer than NEAR he begins anew for someone who was farther than FAR */
const NEAR = 24, FAR = 40;

export class Musician {
  /** w: the world, u: uniforms of the rooms, play: what the room shows of the song (look.js, uPlay) */
  constructor(w, u, play) { this.w = w; this.e = w.e; this.u = u; this.play = play; this.B = new Float32Array(N * 12); this.P = new Float32Array(PARTS.length * 12); this.near = 1e9; this.on = false; this.M = new Float32Array(N * 12); this.song = new Song('./data/song.mp3'); this.clock = PRESS; this.fresh = true; }
  load(q) { return (this.p ??= Promise.all([loadMusician(), this.e.picture(file('musician'), 8)]).then(([m, t]) => { if (this.gone) return t.dispose(); this.make(q, m, t); }).catch((x) => { console.warn('musician', x); this.p = null; this.wait = performance.now() + 2e4; })); }
  make(q, m, pic) {
    const { e } = this, r = q.shop.rooms[0], [a, b, c, d] = q.shop.hole, z = r.z0 - q.shop.zero, V = (...v) => ({ value: new THREE.Vector4(...v) }), [lx, ly, lz] = STUDIO.lamp, [gx, gy, gz] = STUDIO.screen, near = { uHome: V(q.m.x, q.m.y, q.m.z, q.m.a), uSides: V(r.x0, r.y0, r.x1, r.y1), uLevels: (this.levels = V(z, r.z1 - q.shop.zero, -0.001, 0)), uBulb: V(lx, ly, lz + z, STUDIO.bulb), uHole: V(a, b, c, d) }, o = { side: THREE.DoubleSide }, S0 = [q.m.x + 1.6, q.m.y + 1.6, q.m.z + 1, 2.5];
    this.z = z; this.player = new Player(m.joint, m.tail); const u = { ...this.u, ...near, uB: { value: this.B }, uP: { value: this.P }, uPic: { value: pic }, uDye: { value: DYE.map((h) => new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255))) }, uGlow: { value: new THREE.Vector3(gx + 0.1, gy - 0.05, gz + z) } }, depth = (vs) => plain(HEAD + vs, DEPTH, { ...e.depthUniforms(), ...u }, o), how = { maps: [true, false, false], order: 3, live: true };
    const g = geometry({ position: [m.pos, 3, true], aN: [m.nor, 4, true], aU: [m.uv, 2, true], aW: [m.bw, 4, true], aK: [m.kind, 1] }, m.idx, S0); g.setAttribute('aB', ints(m.bi)); this.body = e.add(g, material(MAN_VS(N), MAN_FS, u, o), { ...how, depth: depth(MAN_VS(N)) });
    const { k, part } = things(r); this.things = e.add(geometry({ position: [new Float32Array(k.p), 3], aN: [new Int8Array(k.n), 4, true], aCol: [new Uint8Array(k.c), 4], aUv: [new Float32Array(k.u), 2], aPart: [new Uint8Array(part), 1] }, new Uint16Array(k.i), S0), material(PART_VS(PARTS.length), FS, u, o), { ...how, depth: depth(PART_VS(PARTS.length)) }); this.show(false); e.dirty = true;
  }
  show(on) { this.on = on; if (!this.body) return; this.e.show(this.body, on); this.e.show(this.things, on); }
  hide() { if (this.on) this.show(false); this.near = 1e9; this.fresh = true; this.song.quiet(); }
  dispose() { this.gone = true; this.song.free(); for (const m of [this.body, this.things]) if (m) { this.e.remove(m); m.geometry.dispose(); } this.body = null; }
  /** q: the flat (inside.js), D: how far the eye is, lit: strength of the lamp, t: ms */
  update(q, D, lit, t) {
    if (!this.body) { if (!this.p && performance.now() > (this.wait || 0)) this.load(q); return; } if (!this.on) this.show(true); this.near = D; this.levels.value.z = -(0.001 + lit); this.time(q, D, t); this.pose(this.clock); const s = this.player.s; this.play.set(s.beat % 4096, s.rec, s.loud, s.voice);
  }
  /** His clock. Whoever comes near from afar finds him starting the recording, so the song is heard from its beginning; while it is heard, he keeps time with it */
  time(q, D, t) {
    const dt = Math.min(Math.max((t - (this.t ?? t)) / 1000, 0), 0.25), { song, w } = this; this.t = t; this.clock = (this.clock + dt) % ROUND; if (D > FAR) this.fresh = true; else if (this.fresh && D < NEAR) { this.fresh = false; this.clock = PRESS + 2.4; }
    const at_ = this.clock < PRESS && part(this.clock)[0] === 'record', [x, y, z] = w.eye, m = w.e.cam.matrixWorld.elements, c = Math.cos(q.m.a), s = Math.sin(q.m.a), [cx, cy] = STUDIO.chair, dx = q.m.x + cx * c - cy * s - x, dy = q.m.y + cx * s + cy * c - y, dz = q.m.z + this.z + 1.1 - z, l = Math.hypot(dx, dy, dz) || 1;
    this.clock = song.follow(at_, this.clock, heard(D, -(dx * m[8] + dy * m[9] + dz * m[10]) / l, dx * -s + dy * c), D < FAR && w.dogs?.voice.on !== false, t);
  }
  /** Bones and pieces in the axes of the room at s seconds */
  pose(s) {
    const { player: p, B, M, P, z } = this, [cx, cy] = STUDIO.chair, { items: I } = p.pose(s), a = Math.PI - I.yaw, c = Math.cos(a), d = Math.sin(a), base = axis([0, 0, 1], a), out = (v) => { const [x, y, h] = turn(base, v); return [cx + x, cy + y, z + h]; };
    p.rig.write(M); for (let i = 0; i < N * 12; i += 12) for (let j = 0; j < 4; j++) { const x = M[i + j], y = M[i + 4 + j]; B[i + j] = c * x - d * y + (j === 3 ? cx : 0); B[i + 4 + j] = d * x + c * y + (j === 3 ? cy : 0); B[i + 8 + j] = M[i + 8 + j] + (j === 3 ? z : 0); }
    rows(P, 0, by(base, I.guitar[1]), out(I.guitar[0])); rows(P, 1, base, out([0, 0, 0])); P.set(B.subarray(at.head * 12, at.head * 12 + 12), 2 * 12); const top = STUDIO.desk[4]; if (I.pen) rows(P, 3, by(base, I.pen[1]), out(I.pen[0])); else rows(P, 3, LYING, add([STUDIO.notes[0] + 0.03, STUDIO.notes[1] + 0.05, 0], [0, 0, z + top + 0.014]));
  }
}
