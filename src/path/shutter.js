// The shutter of the render. A photograph takes a moment, and what moves in that moment is smeared along its way: cars that drive, real buses, some of those who walk.
// Every pass of a render finds them at another point of that moment, and the mean of all passes is the smear: with turning wheels, with the shadow, and by night with
// streaks of the lamps. What stands still stays sharp. Nothing of the streets themselves is changed: only the lists that the last picture sent to the graphics card.
import { U } from '../gfx/common.js';
import { hash, lerp, smooth } from '../util.js';

/** Seconds the shutter is open for what drives, by day and by night, each close by and far away, and for who walks; metres from the camera between which it grows: a car right in front keeps its shape, one at the end of the street still shows that it drives; the share of walkers who are smeared (the others stay sharp, as an architect's picture has it); m/s from which something counts as moving */
export const OPEN = { day: [0.06, 0.13], night: [0.18, 0.34], walk: 0.27, from: [10, 90] }, SHARE = 0.4, MOVES = { car: 1.2, foot: 0.5 };
/** Who walks together is smeared together */
export const smeared = (p) => p.v > MOVES.foot && p.mix >= 1 && !p.brolly && p.act !== 'led' && hash((p.of?.id ?? p.id) * 5.17) < SHARE;
/** The moment of a movement `back` seconds ago: [one picture of it, the next, how far between them] */
export function moment(m, f, back, rate) { const u = ((((f - (back * rate) / m.time) % 1) + 1) % 1) * m.n, i = Math.floor(u) % m.n; return [m.at + i, m.at + ((i + 1) % m.n), u - Math.floor(u)]; }

const key = (x, y) => `${Math.fround(x)},${Math.fround(y)}`;
/** Finds again in a list of the graphics card who stands where: place to its first numbers */
const index = (M, A, n, of) => { for (let i = 0; i < n; i++) { const k = key(A[i * 4], A[i * 4 + 1]); M.has(k) || M.set(k, []); M.get(k).push({ of, i: i * 4 }); } return M; };

export class Shutter {
  constructor(world) { this.w = world; this.run = []; this.dirty = new Set(); }
  /** Right after an ordinary picture: notes who moves, and where in the lists they are */
  open() {
    this.run = []; this.cars(); this.buses(); this.people(OPEN.walk); return this.run.length;
  }
  /** How long for what drives at a spot */
  time(x, y) { const e = this.w.eye, k = smooth(...OPEN.from, Math.hypot(x - e[0], y - e[1], this.w.gz(x, y) - e[2])), n = U.uNight.value; return lerp(lerp(OPEN.day[0], OPEN.day[1], k), lerp(OPEN.night[0], OPEN.night[1], k), n); }
  /** Something that was drawn at [x, y] with the heading a. way(back): where it was so many seconds ago, { x, y, a } */
  add(at, T, way, extra) { if (!at?.length) return; const gz = (q) => this.w.gz(q.x, q.y), here = way(0), g = gz(here); this.run.push({ T, set: (back) => { const q = way(back), z = gz(q) - g; for (const { of, i } of at) { const { A, a0 } = of; A[i] = a0[i] + q.x - here.x; A[i + 1] = a0[i + 1] + q.y - here.y; A[i + 2] = a0[i + 2] + z; A[i + 3] = a0[i + 3] + q.a - here.a; extra?.(of, i, back); this.dirty.add(of); } } }); }
  /** A list of the card with a copy of how it was */
  list(g, names, arrays) { return { g, names, A: arrays[0], a0: arrays[0].slice(), B: arrays[1], b0: arrays[1]?.slice() }; }
  cars() {
    const t = this.w.traffic; if (!t?.was) return; const F = t.flow, M = new Map(), L = new Map(), P = {}; for (const m of t.all) if (m.n) index(M, m.Q[0], m.n, this.list(m.g, ['iA', 'iF'], [m.Q[0], m.Q[3]])); index(L, t.GA, t.gg.instanceCount, this.list(t.gg, ['iA'], [t.GA]));
    // the car a little way back on its own lane, bends included; the flow itself is left as it was
    const then = (c, back, f) => { const s = c.s; c.s -= c.v * back; const q = f(); c.s = s; return { x: q.x, y: q.y, a: q.a }; }, roll = (c) => (of, i, back) => (of.B[i] = of.b0[i] - c.v * back);
    for (const c of F.cars) { if (!(c.v > MOVES.car)) continue; F.pose(c, P); const body = M.get(key(P.x, P.y)), box = P.tow && M.get(key(P.tow.x, P.tow.y)), lamp = F.spot(c, 0.15), T = this.time(P.x, P.y) * (0.85 + 0.3 * hash(c.id * 3.1)); this.add(body, T, (b) => then(c, b, () => F.pose(c, P)), roll(c)); if (box) this.add(box, T, (b) => then(c, b, () => F.pose(c, P).tow), roll(c)); this.add(L.get(key(lamp.x, lamp.y)), T, (b) => then(c, b, () => F.spot(c, 0.15))); }
  }
  /** Real buses: along the way they look, as fast as the feed has them */
  buses() {
    const f = this.w.fleet; if (!f?.drawn.length) return; for (const n in f.m) { const m = f.m[n], of = m.n && this.list(m.g, ['iA'], [m.A]); for (let i = 0; i < m.n; i++) { const x = m.A[i * 4], y = m.A[i * 4 + 1], a = m.A[i * 4 + 3], b = f.drawn.find((q) => Math.hypot(q.x - x, q.y - y) < q.L / 2 + 1), v = Math.min(f.sm.get(b?.id)?.sp || 0, 16); if (v > MOVES.car) this.add([{ of, i: i * 4 }], this.time(x, y), (s) => ({ x: x - Math.cos(a) * v * s, y: y - Math.sin(a) * v * s, a })); } }
  }
  /** People on foot: a step back along their way, and the step itself as it was then */
  people(T) {
    const c = this.w.crowd, S = c?.sets[c.shown]; if (!S?.cast || !c.town) return; const M = new Map(); for (const id in S.bodies) { const B = S.bodies[id], m = new Map(); B.lod.forEach((L, l) => { if (L.n) index(m, L.A.iA, L.n, Object.assign(this.list(L.g, ['iA', 'iB'], [L.A.iA, L.A.iB]), { far: l > 1 })); }); M.set(id, m); }
    for (const p of c.town.list) { const at = smeared(p) && M.get(p.body)?.get(key(p.x, p.y)), m = at && S.cast[p.body].moves[p.now]; if (!m) continue; const rate = m.speed ? p.v / (m.speed * p.size) : 1, { x, y, a } = p; this.add(at, T, (s) => ({ x: x - Math.cos(a) * p.v * s, y: y - Math.sin(a) * p.v * s, a }), (of, i, back) => { const q = moment(m, p.f, back, rate); of.B[i] = of.far && q[2] > 0.5 ? q[1] : q[0]; of.B[i + 1] = q[1]; of.B[i + 2] = q[2]; }); }
  }
  /** Everybody where they were at the share k of the moment: 1 is its end, as the map shows it */
  at(k) { for (const r of this.run) r.set((1 - k) * r.T); for (const of of this.dirty) for (const n of of.names) of.g.attributes[n].needsUpdate = true; this.dirty.clear(); }
  /** All as it was */
  close() { if (!this.run.length) return; for (const r of this.run) r.set(0); for (const of of this.dirty) { of.A.set(of.a0); of.B?.set(of.b0); for (const n of of.names) of.g.attributes[n].needsUpdate = true; } this.dirty.clear(); this.run = []; }
}
