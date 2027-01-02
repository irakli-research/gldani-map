// People on the streets: draws those who live in town.js, in clothes for the weather. The bodies are fetched when somebody first comes near enough to see them.
import { offLane } from '../world/lanes.js';
import { loadCrowd, loadMotion, loadWalks } from '../data.js';
import { Body } from './body.js';
import { Motion } from './motion.js';
import { COLD, WARM, moves } from './who.js';
import { Walks } from './walks.js';
import { BLOCK } from '../circle/place.js';
import { PADEL } from '../sport/padel.js';
import { ROUTES, strip } from '../walkway/place.js';
import { descend } from '../under/place.js';
import { on } from '../sport/place.js';
import { DOORS, ROUTE, STALLS, steps as flights } from '../rows/crestplace.js';
import { INSIDE } from '../rows/hallplan.js';
import { SELLERS } from '../rows/openmarketplace.js';
import { isle } from '../rows/southplace.js';
import { planted } from '../rows/akhmeteliplace.js';
import { Town } from './town.js';
import { Umbrellas } from './umbrella.js';
import { U, pic as file, tier } from '../gfx/common.js';
import { clamp, hash } from '../util.js';
import { SIZE, reachOf, tread } from '../porches/place.js';

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), MOST = [150, 280, 420], FAR = tier.lean ? 300 : 760, KEEP = tier.lean ? 2e4 : 12e4; // people at once by quality; metres from which they can be seen; ms that clothes nobody wears are kept
export function looks(w, id) { const o = new Uint8Array(20), pick = (L, k) => rgb(L[Math.floor(hash(id * 7.31 + k * 13.7) * L.length) % L.length]), g = 90 + hash(id * 3.7) * 110; o.set([...pick(w.top, 1), g], 0); o.set([...pick(w.low, 2), 60 + hash(id * 5.3) * 190], 4); o.set([...pick(w.hair, 3), 255], 8); o.set([...pick(w.gear, 4), 255], 12); o.set([...pick(w.bag, 5), 255], 16); return o; }
/** Clothes for the day: below 13 degrees (as it feels) for the cold, above 16 for the warm, between them as before */
export const season = (feels, was) => (feels < 13 ? 'cold' : feels > 16 ? 'warm' : was || (feels < 14.5 ? 'cold' : 'warm'));

/** Places where people stay, gathered from the parts of the world that hold them. Pitches are not among them: those who play there are in src/play */
export function places(w, b) {
  const { x0, y0 } = w.d.meta, out = (a) => a - Math.PI / 2, front = (x, y, a, r) => ({ x: x + Math.sin(a) * r, y: y - Math.cos(a) * r, a: out(a) });
  return {
    stalls: [...INSIDE, ...STALLS, ...SELLERS], doors: w.model.inst.porch.filter((p) => !p.back).map((p) => { const d = SIZE[p.form].door + 0.7; return { ...front(p.x, p.y, p.a, d), out: Math.max(3.4, reachOf(p) - d + 1) }; }), shops: (w.shops.list || []).map((s) => ({ ...front(s.x + Math.cos(s.a) * s.m.dx, s.y + Math.sin(s.a) * s.m.dx, s.a, 0.6), out: 2.3 })).concat(DOORS.map(([x, y]) => ({ x, y, a: 0, out: 1.6 }))), benches: (w.props.benches || []).map((p) => ({ x: p[0], y: p[1], a: p[3] })),
    stops: w.props.halts.list.map((s) => ({ x: s.x, y: s.y, a: s.yaw, bench: s.kind.sh, busy: 1 + Math.min(s.kind.sh ? 2.4 : 1, 3) })), play: Array.from(b.p_r, (r, i) => ({ x: b.p_xy[i * 2] / 16 + x0, y: b.p_xy[i * 2 + 1] / 16 + y0, a: 0, r: Math.min((r / 8) * 0.75, 6.5), n: 5 })).filter((_, i) => !b.p_k[i]),
  };
}
/** Steps and landings before the entrances and the shops: how high somebody stands on them, or null */
export function steps(w) {
  const S = new Map(), put = (x, y, a, hw, reach, h) => { const o = { x, y, c: Math.cos(a), s: Math.sin(a), hw, reach, h }, m = [x + (o.s * reach) / 2, y - (o.c * reach) / 2]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = (Math.floor(m[0] / 4) + i) * 8192 + Math.floor(m[1] / 4) + j; S.has(k) || S.set(k, []); S.get(k).push(o); } };
  for (const p of w.model.inst.porch) put(p.x, p.y, p.a, p.half, reachOf(p), (v) => tread(p, v));
  for (const f of w.shops.list || []) if (f.rise > 0.13) { const m = Math.ceil(f.rise / 0.165); put(f.x + Math.cos(f.a) * f.m.dx, f.y + Math.sin(f.a) * f.m.dx, f.a, Math.min(Math.max(f.m.bw / 2 + 0.3, 0.85), f.w / 2), 1.15 + (m - 1) * 0.3, (v) => f.z - (Math.max(0, Math.ceil((v - 1.15) / 0.3)) * f.rise) / m); }
  return (x, y) => { for (const o of S.get(Math.floor(x / 4) * 8192 + Math.floor(y / 4)) || []) { const dx = x - o.x, dy = y - o.y, u = dx * o.c + dy * o.s, v = dx * o.s - dy * o.c; if (Math.abs(u) < o.hw && v > -0.2 && v < o.reach) return o.h(v); } const h = isle(x, y) ?? planted(x, y); return h == null ? flights(x, y) : w.gz(x, y) + h; };
}
/** Is a place clear of the lanes cars drive on? */
function lanes(net) { const S = new Map(), k = (x, y) => Math.floor(x / 4) * 8192 + Math.floor(y / 4), o = {}; for (const s of net.segs) for (let d = 0; d <= s.len; d += 1.5) { s.at(d, o); const q = k(o.x, o.y); S.has(q) || S.set(q, []); S.get(q).push([o.x, o.y]); } return (x, y, r = 2.3) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of S.get(k(x + i * 4, y + j * 4)) || []) if (Math.hypot(p[0] - x, p[1] - y) < r) return false; return true; }; }

export class Crowd {
  constructor(w) { this.w = w; this.e = w.e; this.sets = {}; this.on = true; this.near = 1e9; this.hour = 12; this.feels = 8; this.wet = 0; this.most = MOST[clamp(w.e.level | 0, 0, 2)] * (tier.lean ? 0.6 : 1); }
  get bodies() { return this.sets[this.set]?.bodies || {}; }
  /** The recorded movements, fetched once */
  moving() { return (this.motion ??= loadMotion().then((x) => new Motion(x)).catch((x) => { this.motion = null; throw x; })); }
  /** Fetches one wardrobe, and with the first the ways and the movements */
  async load(name = this.set || 'cold') {
    if (this.sets[name]) return this.sets[name].ready; const W = name === 'cold' ? COLD : WARM, S = (this.sets[name] = { bodies: {}, W });
    S.ready = (async () => {
      const [M, m, b] = await Promise.all([loadCrowd(name), this.moving(), (this.ways ??= loadWalks().catch((x) => { this.ways = null; throw x; }))]);
      for (const id of Object.keys(M)) { const pic = await this.e.picture(file(`crowd-${id}`)), w = W[id], B = (S.bodies[id] = new Body(this.e, M[id], pic, m, moves(w))); B.w = w; B.clear(); B.send(); do await new Promise((r) => setTimeout(r, 30)); while (!this.e.quiet); if (this.sets[name] !== S) return S; }
      if (!this.town) { const { w } = this, F = w.traffic.flow, st = w.st, cars = Array.from({ length: st.c_a.length }, (_, i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]); this.up = steps(w); this.town = new Town(descend(offLane(new Walks(b, w.d.meta)).fenced([...(w.d.sport?.list || []).filter((p) => p.tall || p.rail), PADEL, BLOCK, ...(st.racks || [])]).high(ROUTES, strip).way(ROUTE, flights)), places(w, b), F, {}, { cross: w.d.cross, signals: w.d.signals, cars, free: lanes(F.net), wall: (x, y) => { const b = w.model.grid.at(x, y); return !!b && b.kind !== 11; }, step: (x, y) => this.up(x, y) != null }); this.shade = new Umbrellas(this.e); }
      S.cast = Object.fromEntries(Object.entries(S.bodies).map(([id, B]) => [id, { n: B.w.n, walk: B.w.walk, old: B.w.old, kid: B.w.kid, man: B.w.man, hang: B.w.hang, moves: B.moves }])); this.e.dirty = true; return S;
    })(); S.ready.catch(() => { this.drop(name); this.wait = performance.now() + 20000; }); return S.ready;
  }
  /** Lets a wardrobe go */
  drop(name) { const S = this.sets[name]; if (!S) return; delete this.sets[name]; for (const id in S.bodies) S.bodies[id].dispose(); if (this.shown === name) this.shown = null; if (this.town?.cast === S.cast) this.town.fresh = true; }
  /** Clothes that nobody has worn for a while are let go */
  tidy(now) { for (const n in this.sets) { const S = this.sets[n]; if (n === this.shown || !S.cast) S.seen = now; else if (now - (S.seen ??= now) > KEEP) this.drop(n); } }
  /** The hour sets how many there are, the weather what they wear and whether they carry an umbrella */
  setTime(date, wx) { this.hour = (date.getTime() / 36e5 + 4) % 24; this.feels = wx?.feels ?? wx?.temp ?? 8 + 18 * U.uSummer.value; this.wet = wx?.rain || 0; if (!this.e.film || !this.set) this.set = season(this.feels, this.set); /* nobody changes clothes in the middle of a day that plays: a wardrobe is large */ }
  hide() { if (!this.shown) return; this.shown = null; for (const S of Object.values(this.sets)) for (const id in S.bodies) { S.bodies[id].clear(); S.bodies[id].send(); } this.shade?.send(0); this.near = 1e9; this.e.dirty = true; }
  update(w, t) {
    if (this.line) return this.parade(t); this.tidy(performance.now()); const v = w.view, e = w.eye, h = e[2] - w.gz(e[0], e[1]), dt = clamp(((t - (this.t ?? t)) / 1000) * (this.e.haste || 1), 0, 0.25); this.t = t; if (!this.on || this.off || v.dist > FAR || h > FAR * 0.8) return this.hide();
    const S = this.sets[this.set]; if (!S?.cast) { if (!S && this.e.quiet && performance.now() > (this.wait || 0)) this.load(this.set).catch(() => 0); if (this.shown && this.shown !== this.set && this.sets[this.shown]?.cast) return this.draw(this.sets[this.shown], w, dt); return; }
    if (this.shown !== this.set) { this.hide(); this.shown = this.set; this.town.cast = S.cast; this.town.fresh = true; } this.draw(S, w, dt);
  }
  draw(S, w, dt) {
    const T = this.town, v = w.view, [ex, ey, ez] = w.eye, foot = v.dist < 6, r = clamp(v.dist * 0.9 + 80, 120, 420), dx = v.x - ex, dy = v.y - ey, L = Math.hypot(dx, dy) || 1, k = foot ? Math.min(r * 0.45, 60) : 0, busy = this.town.fresh; T.setTime(this.hour, { warm: clamp((this.feels + 2) / 20), wet: this.wet }); T.guest = foot ? { x: ex, y: ey, v: 0 } : null; T.look(v.x + (dx / L) * k, v.y + (dy / L) * k, r, this.most, { x: ex, y: ey });
    if (busy) for (let i = 0; i < 24; i++) T.step(0.25); for (let q = dt; q > 1e-4; q -= 0.1) T.step(Math.min(q, 0.1)); this.buses(w); for (const id in S.bodies) S.bodies[id].clear(); let near = 1e9, n = 0; const big = [10, 14, 20][Math.min(this.e.level | 0, 2)];
    for (const p of T.list) {
      const B = S.bodies[p.body]; if (!B) continue; const z = this.stand(w, p, dt), D = Math.hypot(p.x - ex, p.y - ey, z + 1 - ez); if (D < near) near = D; if (foot && D < 0.55) continue; let l = D < big ? 0 : D < 75 ? 1 : 2; const m0 = l === 2 && p.k > 0.5 ? p.m1 : p.m0, a = p.a - Math.PI / 2; p.look ??= looks(B.w, p.id); while (l < 3 && !B.put(l, p.x, p.y, z, a, m0, p.m1, p.k, p.size, p.look)) l++;
      if (p.brolly && D < 260) this.shade.put(n++, p, z, a, B, p.now === p.gait);
    }
    for (const id in S.bodies) S.bodies[id].send(); this.shade.send(n); this.near = near;
  }
  /** Height of the feet. On a bench the hips are on the seat, so the body comes down by what the recording sat higher */
  stand(w, p, dt) { const g = (p.w?.high && w.paths ? w.paths.foot(p.x, p.y, p.z) : Math.max(w.under?.foot(p) ?? w.gz(p.x, p.y), this.up(p.x, p.y) ?? -1e9)) + 0.015; if (p.act === 'sit') return g + (p.seat - 0.45); p.z = p.z == null || Math.abs(p.z - g) > 1.2 ? g : p.z + (g - p.z) * Math.min(dt * 9, 1); return p.z; }
  /** Real buses that stand at a stop let people on and off */
  buses(w) { const T = this.town, S = (this.seen ??= new Map()); for (const v of w.fleet?.drawn || []) { const o = S.get(v.id); if (!o || Math.hypot(o[0] - v.x, o[1] - v.y) > 0.5) { S.set(v.id, [v.x, v.y, T.t]); continue; } if (T.t - o[2] < 2) continue; for (const q of T.places) if (q.on && q.kind === 'stop' && Math.hypot(q.x - v.x, q.y - v.y) < 9) T.bus(q, v.x + Math.sin(v.a) * 1.7, v.y - Math.cos(v.a) * 1.7); } }
  /** A line-up of the bodies, to check them */
  parade(t) { const { bodies } = this; for (const k in bodies) bodies[k].clear(); this.line.forEach(([id, x, y, a, move, f, l, n]) => { const B = bodies[id]; if (!B) return; const m = B.moves[move] || B.moves.wait, u = ((f + t / 1000 / m.time) % 1) * m.n, i = Math.floor(u); B.put(l, x, y, this.w.gz(x, y) + 0.02, a, m.at + i, m.at + ((i + 1) % m.n), u - i, 1, looks(B.w, n)); }); for (const k in bodies) bodies[k].send(); }
}

