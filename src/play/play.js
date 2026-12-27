// Players on the pitches and courts between the blocks: basketball where there are hoops, football where there are goals, a ball passed about in a ring where
// there is neither, padel on the courts of the club. Which pitch is in use when, who plays and what happens is made up. The bodies are fetched when somebody first comes near enough to see them.
import { loadCrowd, loadPlay } from '../data.js';
import { Body } from '../crowd/body.js';
import { Motion } from '../crowd/motion.js';
import { looks } from '../crowd/crowd.js';
import { pic as file, tier } from '../gfx/common.js';
import { clamp, hash, smooth } from '../util.js';
import { MOVES, Rig } from './actor.js';
import { Basketball, hoops } from './basketball.js';
import { Football, Ring, side } from './football.js';
import { Padel } from './padel.js';
import { sites } from '../sport/padel.js';
import { Balls } from './ball.js';
import { job, work } from '../porches/ahead.js';

const FAR = tier.lean ? 300 : 760, KEEP = tier.lean ? 2e4 : 12e4, MOST = tier.lean ? 3 : 9, HOURS = 1.5; // metres from which they can be seen; ms that clothes nobody wears are kept; games at once; hours after which others play
/** Courts that the map data has for basketball alone, though their surface is artificial grass */
const ONLY = new Set([79812497, 79812495]);
const HAIR = ['#120d0a', '#120d0a', '#1a120d', '#22160f', '#2e1d12', '#3a2415', '#4b2a17'], LOW = ['#17191d', '#17191d', '#1d2a44', '#22252b', '#2c3036', '#1f3557'], CAP = ['#17191d', '#7d2a2e', '#2c3d5c', '#3a3d40'];
/** Shirts of the two sides: one light or bright, the other dark, and the keepers' */
const SHIRTS = [[['#d8dad9', '#cfd6dc', '#e2e0d6'], ['#1d2a44', '#17191d', '#22335c']], [['#b3282d', '#c23a2f', '#a32b2f'], ['#17191d', '#24272c', '#1d2a44']], [['#d8a429', '#d9b23c', '#c8942a'], ['#23508f', '#1f4680', '#2a5a9c']], [['#d8dad9', '#e2e0d6', '#cfd6dc'], ['#8d2f33', '#7d2a2e', '#a32b2f']], [['#4d8a3f', '#3f7a3a', '#5b9446'], ['#17191d', '#2a2f38', '#1d2a44']], [['#e0752c', '#d8682a', '#e08a3c'], ['#1d2a44', '#23315a', '#17191d']]], KEEPER = ['#c8d63a', '#3aa6a0', '#d06a9a', '#7a5ab0'];

/** Share of the pitches in use at an hour, a choice, not a count: from the morning until the floodlights go out, most after school; nobody in the rain, fewer in the cold */
export function busy(h, { feels = 15, wet = 0, free = false } = {}) { if (wet > 0.05) return 0; return smooth(8, 10, h) * (1 - smooth(21.4, 22.6, h)) * (free || h > 13.6 || h < 8 ? 0.96 : 0.78) * (0.55 + 0.45 * smooth(-8, 4, feels)); }
/** The same for the padel club, open from 8 in the morning until 2 at night (its own page says so): fullest in the evening; under a roof also in the rain */
export function open(h, { feels = 15, wet = 0, free = false, roof = false } = {}) { if (h >= 2 && h < 8) return 0; if (!roof && wet > 0.05) return 0; const e = h < 2 ? 0.35 : 0.3 + (free ? 0.3 : 0) * smooth(9, 12, h) + 0.65 * smooth(15.5, 18.5, h) * (1 - 0.45 * smooth(22.4, 24, h)); return Math.min(e, 0.96) * (0.5 + 0.5 * smooth(roof ? -12 : -4, roof ? 0 : 8, feels)); }
/** What is played on a pitch: 'padel', 'basket', 'foot', 'ring' or nothing. Where the map data names both, now the one and now the other */
export const sport = (p, k = 0) => (p.padel ? 'padel' : p.net ? null : p.hoops ? (!p.goals || ONLY.has(p.id) || k < 0.5 ? 'basket' : 'foot') : p.goals ? 'foot' : 'ring');

/** The games on a pitch in one stretch of the day; cast(seed): who plays, rnd: chance */
export function games(p, seed, cast, rnd) {
  const kind = sport(p, hash(seed * 3.1)), c = (n) => cast(seed * 17 + n); if (kind === 'padel') return [new Padel(p, c(0), rnd)]; if (kind === 'foot') { const m = side(p); return [new Football(p, Math.max(m - (m > 2 && rnd() < 0.4 ? 1 : 0), 1), c(0), rnd)]; }
  if (kind === 'basket') { const H = hoops(p), two = H.length > 1 && H[0].half > 4.6 && rnd() < 0.55, L = two ? H : [H[Math.floor(rnd() * H.length)]]; return L.map((h, i) => { const X = two ? Math.min(h.X, h.half - 0.3) : h.X, room = X * h.Y * 2, most = room > 90 ? 3 : room > 55 ? 2 : 1; return new Basketball(h, Math.max(most - (i || rnd() < 0.25 ? 1 : 0), 1), c(i), rnd, X); }); }
  return kind ? [new Ring({ x: p.x, y: p.y, a: p.a }, [-p.L / 2 + 0.5, -p.W / 2 + 0.5, p.L / 2 - 0.5, p.W / 2 - 0.5], 3 + Math.floor(rnd() * 3), c(0), rnd)] : [];
}

export class Play {
  constructor(w) { this.w = w; this.e = w.e; this.sets = {}; this.live = new Map(); this.jobs = new Map(); this.near = 1e9; this.list = []; this.sites = [...(w.d.sport?.list.filter((p) => sport(p)) || []), ...sites()]; this.R = new Float64Array(7); this.Q = new Float64Array(4); }
  get on() { const c = this.w.crowd; return c.on && !c.off; }
  async load(name) {
    if (this.sets[name]) return this.sets[name].ready; const S = (this.sets[name] = { bodies: {}, rigs: {} });
    S.ready = (async () => {
      const [M, m] = await Promise.all([loadCrowd(`teens-${name}`), (this.motion ??= Promise.all([this.w.crowd.moving(), loadPlay()]).then(([a, b]) => a.with(new Motion(b))).catch((x) => { this.motion = null; throw x; }))]);
      for (const id of Object.keys(M)) { const pic = await this.e.picture(file(`crowd-${id}`)), B = (S.bodies[id] = new Body(this.e, M[id], pic, m, MOVES)); B.clear(); B.send(); S.rigs[id] = new Rig(B); S.rigs[id].id = id; do await new Promise((r) => setTimeout(r, 30)); while (!this.e.quiet); if (this.sets[name] !== S) return S; }
      this.balls ??= new Balls(this.e); S.done = true; this.e.dirty = true; return S;
    })(); S.ready.catch(() => { this.drop(name); this.wait = performance.now() + 20000; }); return S.ready;
  }
  drop(name) { const S = this.sets[name]; if (!S) return; delete this.sets[name]; for (const id in S.bodies) S.bodies[id].dispose(); if (this.shown === name) { this.shown = null; this.live.clear(); this.jobs.clear(); } }
  tidy(now) { for (const n in this.sets) { const S = this.sets[n]; if (n === this.shown || !S.done) S.seen = now; else if (now - (S.seen ??= now) > KEEP) this.drop(n); } }
  hide() { if (!this.shown) return; this.shown = null; this.live.clear(); this.jobs.clear(); this.list.length = 0; for (const S of Object.values(this.sets)) for (const id in S.bodies) { S.bodies[id].clear(); S.bodies[id].send(); } this.balls?.send(); this.near = 1e9; this.e.dirty = true; }
  /** Bodies and clothes of the players of one game */
  cast(S, seed) {
    const ids = Object.keys(S.rigs), pair = SHIRTS[Math.floor(hash(seed * 1.7) * SHIRTS.length)], who = (t, i) => ids[(Math.floor(hash(seed + 5) * 4) + t * 2 + i + Math.floor(i / 2)) % ids.length], one = (L, k) => [L[Math.floor(hash(k) * L.length)]];
    return Object.assign((t, i, keeper) => { const k = seed * 31 + t * 101 + i * 7; return { size: 0.95 + hash(k + 3) * 0.08, look: looks({ top: keeper ? [KEEPER[(Math.floor(hash(seed) * 4) + t) % 4]] : one(pair[t], k), low: one(LOW, k + 1), hair: HAIR, gear: CAP, bag: ['#000000'] }, k) }; }, { rig: (t, i) => S.rigs[who(t, i)] });
  }
  /** The games of one pitch, each played on for some seconds so that nobody stands at the kick-off. Up to 300 steps a game, 12 to 25 ms for a pitch: a job that is put down every few steps (see ahead.js), so that a pitch that comes near does not stop the picture; the players come in a few pictures later */
  *roll(S, p, seed) { let i = seed * 7; const rnd = () => hash(++i), G = games(p, seed, (n) => this.cast(S, n), rnd); yield; for (const q of G) for (let k = 0, n = 60 + rnd() * 240; k < n; k++) { q.step(1 / 30); if (k % 8 === 7) yield; } return G; }
  update(w, t) {
    this.tidy(performance.now()); const C = w.crowd, v = w.view, [ex, ey, ez] = w.eye, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.25); this.t = t; if (!this.on || !this.sites.length || v.dist > FAR || ez - w.gz(ex, ey) > FAR * 0.8) return this.hide();
    const day = w.date ? new Date(+w.date + 144e5) : new Date(0), free = day.getUTCDay() % 6 === 0, date = Math.floor(+day / 864e5), use = busy(C.hour, { feels: C.feels, wet: C.wet, free }), fx = v.x - ex, fy = v.y - ey, L = Math.hypot(fx, fy) || 1;
    const all = []; for (const p of this.sites) { const D = Math.hypot(p.x - ex, p.y - ey, ez - (p.z || w.gz(p.x, p.y))), R = Math.max(p.L, p.W) / 2; if (D > FAR + R) continue; const back = ((p.x - ex) * fx + (p.y - ey) * fy) / L < -R - 6, turn = Math.floor(C.hour / HOURS + hash(p.i * 3.3)), seed = Math.floor(hash(p.i * 9.7 + date * 1.3 + turn * 77.1) * 1e5); if (hash(seed * 0.7 + 3) < (p.padel ? open(C.hour, { feels: C.feels, wet: C.wet, free, roof: p.roof }) : use)) all.push([D + (back ? 260 : 0), p, seed]); }
    all.sort((a, b) => a[0] - b[0]); all.length = Math.min(all.length, MOST); const S = this.sets[C.set]; if (!all.length && !this.live.size) return this.hide(); if (!S?.done) { if (!S && this.e.quiet && performance.now() > (this.wait || 0)) this.load(C.set).catch(() => 0); return; }
    if (this.shown !== C.set) { this.hide(); this.shown = C.set; } const keep = new Set(); for (const [, p, seed] of all) { keep.add(p.i); const g = this.live.get(p.i); if (g?.seed === seed) continue; let j = this.jobs.get(p.i); if (j?.seed !== seed) this.jobs.set(p.i, (j = Object.assign(job(this.roll(S, p, seed)), { seed }))); if (!work(j, this.e, t)) continue; this.jobs.delete(p.i); this.live.set(p.i, { seed, G: j.value }); } for (const i of this.live.keys()) if (!keep.has(i)) this.live.delete(i); for (const i of this.jobs.keys()) if (!keep.has(i)) this.jobs.delete(i);
    this.draw(S, w, dt);
  }
  /** A turn in the axes of a game as seen on the map */
  turned(a, x, y, z, w) { const k = a / 2, s = Math.sin(k), c = Math.cos(k), Q = this.Q; Q[0] = c * x - s * y; Q[1] = c * y + s * x; Q[2] = c * z + s * w; Q[3] = c * w - s * z; return Q; }
  draw(S, w, dt) {
    const [ex, ey, ez] = w.eye, foot = w.view.dist < 6, big = [10, 14, 20][Math.min(this.e.level | 0, 2)]; let near = 1e9; for (const id in S.bodies) S.bodies[id].clear(); this.list.length = 0;
    for (const { G } of this.live.values()) for (const g of G) {
      g.run(dt); for (const p of g.list) { const [x, y] = g.world(p.x, p.y), z = (g.z ?? w.gz(x, y)) + 0.015, D = Math.hypot(x - ex, y - ey, z + 1 - ez), a = p.turn + g.at.a - Math.PI / 2; this.list.push({ x, y }); if (D < near) near = D; if (foot && D < 0.55) continue; let l = D < big ? 0 : D < 75 ? 1 : 2; const B = S.bodies[p.rig.id]; while (l < 3 && !B.put(l, x, y, z, a, l === 2 && p.mk > 0.5 ? p.m1 : p.m0, p.m1, p.mk, p.size, p.look)) l++; if (p.twist != null && D < 160) { const R = p.racket(this.R), [rx, ry] = g.world(R[0], R[1]); this.balls.put(rx, ry, z + R[2], 4 + Math.floor(p.seed) % 4, this.turned(g.at.a, R[3], R[4], R[5], R[6])); } }
      const b = g.ball, [x, y] = g.world(b.x, b.y); this.balls.put(x, y, (g.z ?? w.gz(x, y)) + b.h + 0.01, g instanceof Basketball ? -b.r : b.r, this.turned(g.at.a, ...b.q));
    }
    for (const id in S.bodies) S.bodies[id].send(); this.balls.send(); this.near = near;
  }
}
