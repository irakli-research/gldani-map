// The men in black at the corner of Vekua and Jabidze streets: draws them, in black clothes for the weather, with what they hold.
// The bodies are fetched when somebody first comes near enough to see them. What they do is in trio.js, what they say is drawn by speech.js.
import { loadCrowd } from '../data.js';
import { Body } from '../crowd/body.js';
import { looks } from '../crowd/crowd.js';
import { N } from '../crowd/motion.js';
import { pic as file, tier } from '../gfx/common.js';
import { clamp } from '../util.js';
import { MOVES, SPOT, Trio } from './trio.js';
import { Things } from './things.js';

const FAR = tier.lean ? 300 : 760, KEEP = tier.lean ? 2e4 : 12e4, HAND = [9, 17]; // metres from which they can be seen; ms that clothes nobody wears are kept; the bones of the hands
/** Everything they wear is black; only the hair tells how old they are */
const BLACK = { top: ['#141519', '#101114', '#17181b'], low: ['#111215', '#15161a'], gear: ['#121316'], bag: ['#000000'] }, HAIR = [['#1b1613'], ['#1b1613'], ['#4a4643']];
const PHONE = [0.078, 0.009, 0.158], BOOK = [0.115, 0.012, 0.165], PEN = [0.008, 0.008, 0.14], CARD = [0.086, 0.002, 0.054];

/** What they wear: a polo shirt in the heat, a long shirt on mild days, a hooded jacket when it is cool or rains, a padded jacket and a hat in the cold. was: what they wear now, so that they do not change to and fro */
export function clothes(feels, wet = 0, was = '') { const S = ['cold', 'cool', 'mild', 'hot'], lim = [6, 14, 25], at = (f) => { const i = lim.findIndex((v) => f < v), k = i < 0 ? 3 : i; return wet > 0.05 ? Math.min(k, 1) : k; }, now = at(feels), old = S.indexOf(was); return S[old >= 0 && now !== old && (at(feels - 1) === old || at(feels + 1) === old) ? old : now]; }

export class Patrol {
  constructor(w) { this.w = w; this.e = w.e; this.sets = {}; this.near = 1e9; this.list = []; this.set = null; }
  get on() { const c = this.w.crowd; return c.on && !c.off; }
  async load(name) {
    if (this.sets[name]) return this.sets[name].ready; const S = (this.sets[name] = { bodies: [] });
    S.ready = (async () => {
      const [M, m] = await Promise.all([loadCrowd(`men-${name}`), this.w.crowd.moving()]), cast = {};
      for (const [i, id] of Object.keys(M).sort().entries()) { const pic = await this.e.picture(file(`crowd-${id}`)); if (this.sets[name] !== S) { pic.dispose(); return S; } const B = new Body(this.e, M[id], pic, m, MOVES); B.look = looks({ ...BLACK, hair: HAIR[i] }, 11 + i * 3); B.look[3] = 128; S.bodies.push(B); cast[i] = { moves: B.moves }; B.clear(); B.send(); do await new Promise((r) => setTimeout(r, 30)); while (!this.e.quiet); if (this.sets[name] !== S) return S; }
      this.things ??= new Things(this.e); S.cast = cast; this.e.dirty = true; return S;
    })(); S.ready.catch(() => { this.drop(name); this.wait = performance.now() + 20000; }); return S.ready;
  }
  drop(name) { const S = this.sets[name]; if (!S) return; delete this.sets[name]; for (const B of S.bodies) B.dispose(); if (this.shown === name) this.shown = null; }
  tidy(now) { for (const n in this.sets) { const S = this.sets[n]; if (n === this.shown || !S.cast) S.seen = now; else if (now - (S.seen ??= now) > KEEP) this.drop(n); } }
  blank() { for (const n in this.sets) for (const B of this.sets[n].bodies) { B.clear(); B.send(); } }
  hide() { if (!this.shown) return; this.shown = null; if (this.trio?.act) this.trio.end(); if (this.trio) this.trio.said = null; this.list.length = 0; if (this.w.crowd.town) this.w.crowd.town.posts = []; this.blank(); this.things?.send(); this.near = 1e9; this.e.dirty = true; }
  update(w, t) {
    this.tidy(performance.now()); const C = w.crowd, T = C.town, [ex, ey, ez] = w.eye, dt = clamp((t - (this.t ?? t)) / 1000, 0, 0.25), D = Math.hypot(SPOT[0] - ex, SPOT[1] - ey, w.gz(...SPOT) - ez); this.t = t; if (!this.on || !C.shown || !T || D > FAR) return this.hide();
    const want = clothes(C.feels, C.wet, this.set), S = this.sets[want]; this.set = want; if (!S?.cast) { if (!S && this.e.quiet && performance.now() > (this.wait || 0)) this.load(want).catch(() => 0); if (!this.sets[this.shown]?.cast) return this.hide(); } else if (this.shown !== want) { this.blank(); this.shown = want; }
    const V = this.sets[this.shown]; this.trio ??= new Trio(V.cast); if (this.trio.cast !== V.cast) { this.trio.cast = V.cast; for (const m of this.trio.men) { m.now = null; m.mix = 1; } } this.list = T.posts = this.trio.men; for (let q = dt; q > 1e-4; q -= 0.05) this.trio.step(Math.min(q, 0.05), T); this.draw(V, w);
  }
  draw(V, w) {
    const [ex, ey, ez] = w.eye, foot = w.view.dist < 6, big = [10, 14, 20][Math.min(this.e.level | 0, 2)]; let near = 1e9;
    for (const m of this.trio.men) {
      const B = V.bodies[m.body]; B.clear(); if (m.m0 == null) continue; m.z = w.gz(m.x, m.y) + 0.015; const D = Math.hypot(m.x - ex, m.y - ey, m.z + 1 - ez), l = D < big ? 0 : D < 75 ? 1 : 2; if (D < near) near = D; if (!foot || D > 0.55) B.put(l, m.x, m.y, m.z, m.a - Math.PI / 2, l === 2 && m.k > 0.5 ? m.m1 : m.m0, m.m1, m.k, m.size, B.look); B.send();
      if (D > 60) continue; const yaw = m.a - Math.PI / 2; if (m.now === 'snap') this.things.put(this.hand(m, B, 1, 0.02, 0.05), yaw, PHONE, 0.06, [0.03, 0.03, 0.035, this.trio.flash]);
      if (m.now === 'write') { this.things.put(this.hand(m, B, 0, 0.03, 0.03), yaw, BOOK, -0.95, [0.85, 0.84, 0.78, -1]); this.things.put(this.hand(m, B, 1, 0.01, 0), yaw, PEN, 0.7, [0.05, 0.08, 0.3, -1]); } if (m.card) this.things.put(this.hand(m, B, 1, 0.05, 0.01), yaw, CARD, -0.8, [0.72, 0.78, 0.80, -1]);
    }
    const p = this.trio.who, B = p && this.trio.civ?.card && w.crowd.bodies[p.body]; if (B && p.z != null && near < 60) this.things.put(this.hand(p, B, 1, 0.05, 0.01), p.a - Math.PI / 2, CARD, -0.8, [0.72, 0.78, 0.80, -1]); this.things.send(); this.near = near;
  }
  /** Where a hand is now (0 left, 1 right), and a little further on (fore) and up */
  hand(m, B, i, fore, up) { const g = B.palms[i], at = (f, r) => { const k = (f * N + HAND[i]) * 12 + r * 4, F = B.F; return F[k] * g[0] + F[k + 1] * g[1] + F[k + 2] * g[2] + F[k + 3]; }, v = (r) => (at(m.m0, r) * (1 - m.k) + at(m.m1, r) * m.k) * m.size, x = v(0), y = v(1) + fore, a = m.a - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [m.x + x * c - y * s, m.y + x * s + y * c, m.z + v(2) + up]; }
}
