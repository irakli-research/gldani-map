// A ride in a real bus or minibus: it goes where the live feed says that bus is, one sits inside and looks about. The camera rig (src/ui/camera.js) hands its keys and pointers on to here.
// Between two reports the way is a guess, as everywhere on the map; here it is only made smoother, because inside a bus one feels every jolt.
import { clamp, lerp, smooth } from '../util.js';
import { Trip, along, lineOf } from './trip.js';
import { world } from './cab.js';

const D = Math.PI / 180, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);
/** m/s²: how hard the bus pulls away and brakes; m/s: its top speed; m: a gap to the real place that is made up for by driving, more is a jump; ms: how old a report may be before that is said, and how long a bus may be missing before the ride is over */
export const PULL = 1.1, BRAKE = 1.5, TOP = 16.5, CATCH = 420, OLD = 45000, GONE = 50000;
/** m/s²: what is felt in a bend; rad/s: the fastest a bus comes round, also where its line is drawn with a corner */
export const CURVE = 1.7, SPIN = 0.75;
/** Degrees up and down across the picture for a wide window, and how far one can look closer or wider */
export const LENS = 56, NARROW = 0.5, WIDEST = 1.22;
/** Buses keep to the right of the line their route is drawn on, as in src/world/fleet.js */
const SIDE = -1.6;

/** The speed that the next bends allow. They are measured over the length of a bus, so that a corner of the line counts as the curve that is really driven */
export function bends(P, s) { let v = TOP; for (let d = -3; d <= 30; d += 5.5) { const q = s + d; if (q < 7 || q > P.len - 7) continue; const k = Math.abs(turn(P.at(q + 7).a - P.at(q - 7).a)) / 14; if (k > 0.012) v = Math.min(v, Math.sqrt(Math.max(CURVE / k, 5) + 2 * 1.1 * Math.max(d, 0))); } return v; }
/** Which bus to offer: near the middle of the view, on the move, and with a good piece of its way across the map still ahead. list: Fleet.drawn */
export function choose(list, x, y, { ref = null, not = null } = {}) {
  let best = null, m = 1e9; for (const q of list) { if ((ref && q.v.ref !== ref) || q.id === not) continue; const left = q.v.path ? q.v.path.len - q.v.s : 0, c = Math.hypot(q.x - x, q.y - y) + Math.max(1500 - left, 0) * 1.2 + (q.v.still ? 250 : 0) + (q.v.bay ? 1600 : 0) + (q.v.path ? 0 : 900); if (c < m) { m = c; best = q; } } return best;
}
/** Speed after dt seconds. gap: metres to where the bus should be now, goes: how fast that place moves, room: metres to where it is going to stand, if it will, top: the most the way allows */
export function drive(v, gap, goes, dt, room = Infinity, top = TOP) { let want = clamp(goes + gap * 0.3, 0, top); if (room < Infinity) want = Math.min(want, Math.sqrt(2 * 1.05 * Math.max(room, 0))); return Math.max(v + clamp((want - v) * 1.4, -BRAKE, PULL) * dt, 0); }

export class Ride {
  /** T: the live feed, v: the vehicle in it, line: from lineOf, made: numbers that go with the kind of bus */
  constructor(T, v, { kind, L, row = -1, line = null, gz, calm = false, all = null }) {
    Object.assign(this, { T, id: v.id, ref: v.ref, mini: v.mini, kind, L, row, gz, calm, all, dir: v.dir }); this.line = line; this.trip = line && new Trip(line); this.look = { yaw: 0, pitch: 0 }; this.zoom = 1; this.o = [0, 0, 0]; this.v = 0; this.acc = 0; this.lean = 0; this.inside = false; this.dip = 0; this.phase = 'go'; this.age = 0; this.back = 0; this.at = []; this.turns = 0; this.began = Date.now(); this.news = 0; /* where it is beyond the map */ this.out = null;
  }
  get cap() { return this.phase === 'on' || this.phase === 'beyond'; }
  /** The bus in the feed, while it is reported on the map */
  get live() { return this.T.v.get(this.id); }
  /** Takes the place the feed gives, at once */
  jump(now) { const v = this.live; if (!v) return false; const p = this.T.place(v, now); this.path = v.path || null; this.s = v.path ? Math.max(p.s - this.back, 0) : null; this.free = { x: p.x, y: p.y, a: p.a }; this.was = p.s; this.goes = 0; this.v = v.still ? 0 : clamp(v.path ? (v.s1 - v.s0) / Math.max((v.t1 - v.t0) / 1000, 1) : 0, 0, 14); this.o = [0, 0, 0]; this.zs = this.heads = null; return true; }
  /** The front of the bus and b metres behind it; before the start of the line it goes on straight back */
  spot(b) { const { path: P } = this; if (!P) { const { x, y, a } = this.free; return { x: x - Math.cos(a) * b, y: y - Math.sin(a) * b, a }; } const s = this.s - b, q = P.at(s), r = Math.max(-s, 0) - Math.max(s - P.len, 0); return r ? { x: q.x - Math.cos(q.a) * r, y: q.y - Math.sin(q.a) * r, a: q.a } : q; }
  /** An axle: the mean of some metres of the line, so that a bend drawn with corners is driven as a curve */
  axle(b) { let x = 0, y = 0; for (let i = -4; i <= 4; i++) { const p = this.spot(b + i * 1.35), w = 5 - Math.abs(i); x += p.x * w; y += p.y * w; } return [x / 25, y / 25]; }
  body(f, r) { const p = this.axle(f), q = this.axle(r), a = Math.atan2(p[1] - q[1], p[0] - q[0]); return { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, a, w: Math.max(Math.hypot(p[0] - q[0], p[1] - q[1]) / 2, 1) }; }
  /** Where the halves of the bus stand now */
  pose(dt) {
    const { L, kind } = this, B = kind === 'man18c' ? [this.body(2.8, 8), this.body(11.6, 16.6)] : [this.body(L * 0.22, L * 0.75)], [ox, oy, oa] = this.o, m = B[0], c = Math.cos(oa), s = Math.sin(oa), side = this.live?.bay ? 0 : SIDE, k = 1 - Math.exp(-dt * 7), t = (this.t0 = (this.t0 || 0) + dt), jolt = this.calm ? 0 : smooth(0.5, 9, this.v);
    this.zs ??= []; this.at = B.map((q, i) => { const dx = q.x - m.x, dy = q.y - m.y, a = this.come(i, q.a + oa, dt), x = m.x + ox + dx * c - dy * s - Math.sin(a) * side, y = m.y + oy + dx * s + dy * c + Math.cos(a) * side, ca = Math.cos(a) * q.w, sa = Math.sin(a) * q.w, z0 = this.gz(x + ca, y + sa), z1 = this.gz(x - ca, y - sa), Z = (this.zs[i] ??= [z0, z1]); Z[0] += (z0 - Z[0]) * k; Z[1] += (z1 - Z[1]) * k; const n = (f, h) => Math.sin(t * f + h) * Math.sin(t * f * 0.37 + h * 2.1); return { x, y, z: (Z[0] + Z[1]) / 2 + 0.02 + jolt * (n(9.1, i) * 0.006 + n(23.7, i * 3) * 0.002), a, p: Math.atan2(Z[0] - Z[1], 2 * q.w) - (this.calm ? 0 : this.acc * 0.004) + jolt * n(7.3, 1 + i) * 0.0016, r: this.lean + jolt * n(6.1, 2 + i) * 0.0022 }; }); return this.at;
  }
  /** No faster round than a bus comes round */
  come(i, a, dt) { const H = (this.heads ??= []), o = H[i]; return (H[i] = o == null || !(dt > 0) ? a : o + clamp(turn(a - o), -SPIN * dt, SPIN * dt)); }
  /** Does a vehicle of length l with its middle there reach into this bus? */
  hits(x, y, l = 5) { return this.at.some((q) => { const dx = x - q.x, dy = y - q.y, c = Math.cos(q.a), s = Math.sin(q.a), half = this.at.length > 1 ? 4.8 : this.L / 2; return Math.abs(dx * c + dy * s) < half + l * 0.5 && Math.abs(dy * c - dx * s) < 2.3; }); }
  /** One step along the way. now: performance.now() */
  step(dt, now) {
    const v = this.live, was = this.v; if (v) { this.lost = null; this.follow(v, dt, now); } else this.coast(dt, now); this.acc += ((this.v - was) / Math.max(dt, 1e-3) - this.acc) * Math.min(dt * 3, 1); for (let i = 0; i < 3; i++) this.o[i] *= Math.exp(-dt * 1.1);
    const a0 = this.at[0]?.a; this.pose(dt); if (a0 != null && dt > 0) { const w = turn(this.at[0].a - a0) / dt; this.lean += ((this.calm ? 0 : clamp(w * this.v * 0.006, -0.03, 0.03)) - this.lean) * Math.min(dt * 2.5, 1); }
    if (!(now - (this.told ?? -1e9) < 250)) { this.told = now; this.tell(v, now); }
  }
  follow(v, dt, now) {
    const p = this.T.place(v, now); this.seen = v.seen; let { path } = v, s = p.s; if (path !== this.path) {
      // TTC reports a standing bus some metres beside its line: one that sits in it need not be pushed about for that
      const far = Math.hypot(p.x - this.spot(0).x, p.y - this.spot(0).y); if (!path && this.path && !v.bay && far < 60) { path = this.path; s = Math.max(path.nearest(p.x, p.y, this.s).s, this.s); }
      else { const old = this.at[0] && { ...this.at[0] }; this.path = path; if (path) { const h = this.free?.a ?? p.a, q = path.nearest(this.x ?? p.x, this.y ?? p.y, null, h); this.s = q.d < 40 && q.s <= s + 60 && s - q.s < CATCH ? q.s : s - this.back; } else this.free = { x: p.x, y: p.y, a: p.a }; this.was = s; this.goes = 0; if (old) { this.zs = null; const n = this.kind === 'man18c' ? this.body(2.8, 8) : this.body(this.L * 0.22, this.L * 0.75), side = v.bay ? 0 : SIDE, dx = old.x - (n.x - Math.sin(old.a) * side), dy = old.y - (n.y + Math.cos(old.a) * side); if (Math.hypot(dx, dy) < 45) this.o = [dx, dy, turn(old.a - n.a)]; else { this.o = [0, 0, 0]; this.heads = null; this.cut = true; } } }
    }
    if (path) {
      const goes = dt > 0 && this.was != null ? clamp((s - this.was) / dt, 0, TOP) : 0; this.was = s; this.goes = lerp(this.goes || 0, goes, Math.min(dt * 2.5, 1)); const gap = s - this.back - this.s; if (gap > CATCH || gap < -CATCH) { this.s = s - this.back; this.v = this.goes; this.heads = this.zs = null; this.cut = true; } else { this.v = drive(this.v, gap, this.goes, dt, v.still ? v.s1 - this.back - this.s : Infinity, bends(path, this.s)); if (this.v < 0.06 && gap < 1.5) this.v = 0; this.s = Math.min(this.s + this.v * dt, path.len + 1); }
      const q = path.at(this.s); this.free = { x: q.x, y: q.y, a: q.a };
    } else { const f = this.free, k = 1 - Math.exp(-dt * 0.8), d = Math.hypot(p.x - f.x, p.y - f.y); if (d > 120) { this.free = { x: p.x, y: p.y, a: p.a }; this.cut = true; } else { f.x += (p.x - f.x) * k; f.y += (p.y - f.y) * k; f.a += turn(p.a - f.a) * k; } this.v = d > 1 ? Math.min((d * k) / Math.max(dt, 1e-3), 6) : 0; }
    this.x = this.free.x; this.y = this.free.y;
  }
  /** No longer reported on the map. If the feed has it outside, it has driven off the edge: on to the end of the drawn road, then it is beyond. Else one waits a while for the next report */
  coast(dt, now) {
    this.lost ??= now; const out = this.T.away?.get(this.id), P = this.path; if (out && this.phase === 'beyond') { const a = out.head == null ? (this.out?.a ?? this.at[0]?.a ?? 0) : ((90 - out.head + this.T.geo.bearing) * Math.PI) / 180; Object.assign((this.out ??= {}), { x: out.x, y: out.y, a }); } if (out && P && this.phase === 'on') { this.v = Math.max(drive(this.v, 60, 7, dt), Math.min(this.v, 3)); this.s += this.v * dt; if (this.s > P.len - 1 || P.len - this.s > 500 || now - this.lost > 26000) { this.phase = 'beyond'; this.v = 0; this.news++; } } else if (this.phase !== 'beyond') { this.v = drive(this.v, 0, 0, dt); if (P) this.s = Math.min(this.s + this.v * dt, P.len); }
    if (P && this.phase !== 'beyond') { const q = P.at(this.s); this.free = { x: q.x, y: q.y, a: q.a }; } if (!out && now - this.lost > GONE && this.cap) { this.end = this.trip?.over || (this.trip && this.trip.left <= 1) ? 'last' : 'lost'; this.phase = 'end'; this.news++; }
  }
  /** Counts the stops. A bus that turns out to run the other way gets the other list */
  tell(v, now) {
    const { trip } = this, out = !v && this.T.away?.get(this.id); if (v && this.phase === 'beyond') { this.phase = 'on'; this.out = null; this.jump(now); this.cut = true; this.news++; }
    if (v && v.dir !== this.dir && v.path) { if (this.other !== v.dir) { this.other = v.dir; this.heard = v.seen; } else if (v.seen !== this.heard) { if (trip && (trip.over || trip.next >= trip.n - 2) && trip.log.some(Boolean)) { this.finish(); return; } this.turnTo(v.dir); } } else this.other = null;
    if (!this.trip) return; const T = this.trip, k = v?.path ? along(this.line, v.path, this.path === v.path ? this.s : this.T.place(v, now).s) : null, at = v ? [this.x, this.y] : out ? [out.x, out.y] : null; if (!at) return; if (T.step(k, at[0], at[1], v ? v.still && this.v < 0.4 : out.still, Date.now(), (v || out).next)) this.news++; if (out) this.seen = out.seen;
    /* one that already stood at the last stop when it was boarded is waited in until it goes back */
    if (T.over && (T.first < T.last || out) && (v ? this.v < 0.4 || T.lap : true)) { this.done ??= now; if (now - this.done > 3500) this.finish(); } else this.done = null;
  }
  turnTo(dir) { this.dir = dir; this.other = null; const l = this.all && lineOf(this.all, this.ref, dir, this.T.geo, this.T.data.stops); this.line = l; this.trip = l && new Trip(l); this.news++; }
  finish() { if (this.phase === 'end') return; this.phase = 'end'; this.end = 'last'; this.news++; }
  /** Milliseconds since the bus last said where it is, if that is worth telling: one that stands may be silent */
  silent(now) { const v = this.live, o = v || this.T.away?.get(this.id), q = this.lost && !o ? this.lost : o?.seen; if (q == null) return 0; const a = now - q; return a > (o?.still ? OLD * 4 : OLD) ? a : 0; }

  // ---- the one who sits in it
  get place() { return this.cabin.seats[this.sit ?? this.cabin.view[0]]; }
  /** Sits down on a seat and looks at the window across the aisle */
  take(i) { this.sit = i; const q = this.place; this.look = { yaw: (q.out < 0 ? 90 : -90) - q.a / D, pitch: 5 }; return q; }
  /** yaw and pitch in degrees, to the left and up */
  turnHead(dy, dp) { const L = this.look; L.yaw = ((((L.yaw + dy + 180) % 360) + 360) % 360) - 180; L.pitch = clamp(L.pitch + dp, -66, 62); }
  closer(d) { this.zoom = clamp(this.zoom * Math.exp(d), NARROW, WIDEST); }
  /** The eyes, the way they look and how the picture leans: the head goes with the bus and turns round the neck */
  sight() { const p = this.place, B = this.at[Math.min(p.part, this.at.length - 1)], y = this.look.yaw * D, t = this.look.pitch * D, c = Math.cos(t), d = [Math.cos(y) * c, Math.sin(y) * c, Math.sin(t)], O = world(B, [0, 0, 0]), to = (q) => world(B, q).map((v, i) => v - O[i]), eye = world(B, [p.eye[0] + d[0] * 0.07, p.eye[1] + d[1] * 0.07, p.eye[2] + d[2] * 0.03]), dir = to(d), right = to([Math.sin(y), -Math.cos(y), 0]), up = Math.sqrt(Math.max(1 - dir[2] ** 2, 0.05)); return { eye, dir, roll: -Math.asin(clamp(right[2] / up, -0.3, 0.3)) }; }
}
