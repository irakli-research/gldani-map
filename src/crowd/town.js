// Life on foot around the place that is on show: people walk along the pavements and through the yards, wait at crossings, stops and entrances, sit on
// benches, talk, run and play. They are made up, as the cars are. How many there are follows the hour and the weather.
import { clamp, smooth } from '../util.js';
import { colour, green, CYCLE } from '../traffic/net.js';
import { CROSS, HOP, PATH, STEPS, FOOT } from './walks.js';
import { market } from '../rows/crestplace.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D2 = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
/** Share of the most people there can be, by hour. A choice, not a count */
export const lively = (h) => { const P = [[0, 0.1], [2, 0.03], [5, 0.03], [6.5, 0.22], [8.4, 0.92], [10, 0.7], [12.5, 0.72], [15, 0.78], [18, 1], [20, 0.8], [22, 0.38], [24, 0.1]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < h) i++; return P[i][1] + (P[i + 1][1] - P[i][1]) * smooth(P[i][0], P[i + 1][0], h); };

export class Town {
  /** walks: the network; at: { doors, shops, benches, stops, play }; flow: the cars; cast: { id: { n, walk, old, kid, moves } } */
  constructor(walks, at, flow, cast, { cross = [], signals = [], cars = [], free = () => true, wall = () => false, step = () => false } = {}, rnd = Math.random) {
    this.W = walks; this.flow = flow; this.cast = cast; this.rnd = rnd; this.list = []; this.id = 0; this.t = 0; this.hour = 12; this.warm = 0.5; this.wet = 0; this.want = 0; this.wish = new Map(); this.c = { x: 0, y: 0, r: 0 }; this.fresh = true; this.crowds = new Map(); this.posts = []; /* others who stand in the street, to be walked round */
    this.cars = new Map(); for (const [x, y] of cars) { const k = Math.floor(x / 8) * 8192 + Math.floor(y / 8); this.cars.has(k) || this.cars.set(k, []); this.cars.get(k).push([x, y]); }
    // a crossing beside a traffic light goes by the light
    this.light = cross.map(([x, y]) => { let b = -1, d = 9; signals.forEach((s, i) => { const q = Math.hypot(s[0] - x, s[1] - y); if (q < d) { d = q; b = i; } }); return b; });
        if (flow) flow.walk = (id) => (this.wish.get(id) || 0) > this.t;
    const open = (p, o) => { const n = Math.ceil(Math.hypot(o.x - p.x, o.y - p.y) / 0.6); for (let i = 1; i <= n; i++) if (wall(p.x + ((o.x - p.x) * i) / n, p.y + ((o.y - p.y) * i) / n)) return false; return true; }, wide = (p) => { for (let i = 0; i < 9; i++) { const r = i ? 0.95 : 0, x = p.x + Math.cos(i * 0.785) * r, y = p.y + Math.sin(i * 0.785) * r; if (wall(x, y) || step(x, y)) return false; } return true; };
    const link = (p, i, L) => { const q = walks.near(p.x, p.y, 24); if (!q) return null; for (const d of [0, 2, -2, 4, -4, 6, -6, 9, -9]) { const s = clamp(q.s + d, 0, q.w.len), o = q.w.at(s); if (this.clear(p.x, p.y, o.x, o.y) && open(p, o)) return Object.assign(p, { w: q.w, s, i }); } return null; };
    this.doors = [...(at.doors || []).map((p) => ({ ...p, kind: 'door' })), ...(at.shops || []).map((p) => ({ ...p, kind: 'shop' }))].map(link).filter(Boolean); for (const d of this.doors) (d.w.doors ??= []).push(d);
    this.places = [...(at.stalls || []).map((p) => ({ ...p, kind: 'stall', sort: p.kind })), ...(at.benches || []).map((p) => ({ ...p, kind: 'bench' })), ...(at.stops || []).map((p) => ({ ...p, kind: 'stop' })), ...(at.play || []).map((p) => ({ ...p, kind: 'play' })), ...this.doors.map((p, i) => { const k = (i % 2 ? 1 : -1) * (p.kind === 'shop' ? 2.2 : 1.7), o = p.out ?? 1.2; return { x: p.x + Math.cos(p.a) * o - Math.sin(p.a) * k, y: p.y + Math.sin(p.a) * o + Math.cos(p.a) * k, a: p.a, kind: 'group', shop: p.kind === 'shop' }; }).filter((p) => this.clear(p.x, p.y, p.x, p.y) && free(p.x, p.y) && wide(p))].map((p, i) => ({ ...p, i, on: false }));
  }
  /** Is there no parked car between two places? */
  clear(x0, y0, x1, y1) { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(Math.ceil(L / 1.2), 1); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * i) / n, a = Math.floor(x / 8), b = Math.floor(y / 8); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const c of this.cars.get((a + u) * 8192 + b + v) || []) if (Math.hypot(c[0] - x, c[1] - y) < 1.75) return false; } return true; }
  pick(list, w) { let t = 0; for (const q of list) t += w(q); if (t <= 0) return null; let r = this.rnd() * t; for (const q of list) if ((r -= w(q)) <= 0) return q; return list.at(-1); }
  /** Who comes by at this hour */
  who(ok = () => true) { const h = this.hour, kids = h > 7.4 && h < 20.5 ? 1 : 0, old = h > 7 && h < 20 ? 1 : 0.12; return this.pick(Object.keys(this.cast), (k) => { const c = this.cast[k]; return ok(c) ? c.n * (c.kid ? kids : c.old ? old : 1) : 0; }); }
  add(body, x, y, a, o = {}) {
    const c = this.cast[body], id = ++this.id, p = { id, body, x, y, a, size: 0.965 + this.rnd() * 0.07, act: 'walk', move: '', f: this.rnd(), old: -1, mix: 1, v: 0, lat: (this.rnd() - 0.5) * 0.5, hurry: 0.9 + this.rnd() * 0.2, gait: `walk${Math.floor(this.rnd() * c.walk.length)}`, until: Infinity, seat: 0, ...o };
    if (!c.kid && this.wet > 0.05 && c.moves.up && this.rnd() < 0.72) { p.gait = 'up'; p.brolly = true; } else if (c.moves.text && this.rnd() < 0.09) p.gait = 'text'; this.play(p, p.move || p.gait, 0, 0); this.list.push(p); return p;
  }
  /** Sets somebody going along a stretch */
  walker(w, s, dir, body = this.who()) {
    if (!body) return null; const q = this.W.spot(w, s, dir), p = this.add(body, q.x, q.y, q.a, { w, s, dir }); if (w.k !== STEPS && !p.brolly && this.rnd() < 0.24) { // two together
      const c = this.cast[body], o = this.who((k) => (c.kid ? k.kid || !k.old : c.old ? !k.kid : true) && !(k.kid && c.kid && this.rnd() < 0.5)); if (o) { const side = this.rnd() < 0.5 ? 1 : -1; p.lat = -side * 0.12; const m = this.add(o, q.x + Math.sin(q.a) * 0.6 * side, q.y - Math.cos(q.a) * 0.6 * side, q.a, { act: 'with', of: p, side, brolly: false }); if (m.gait === 'up' || m.gait === 'text') m.gait = 'walk0'; p.mate = m; } }
    return p;
  }
  drop(p) { p.gone = true; if (p.mate) p.mate.gone = true; if (p.of?.mate === p) p.of.mate = null; }
  /** What the clock and the weather say */
  setTime(hour, { warm = 0.5, wet = 0 } = {}) { if (Math.abs(hour - this.hour) > 0.7 && Math.abs(hour - this.hour) < 23.3 || Math.abs(wet - this.wet) > 0.3) this.fresh = true; this.hour = hour; this.warm = warm; this.wet = wet; }
  /** The part of town that is on show, and how many people it may hold */
  look(x, y, r, most, eye) {
    const c = this.c, far = Math.hypot(x - c.x, y - c.y); this.eye = eye || { x, y }; if (far > c.r + r || !c.r) this.fresh = true; if (!this.fresh && far < 9 && Math.abs(r - c.r) < 12 && most === this.most) return; this.most = most; this.c = { x, y, r };
    this.ways = this.W.around(x, y, r).filter((w) => { const m = w.at(w.len / 2); return Math.hypot(m.x - x, m.y - y) < r + w.len / 2 && w.k < CROSS; }); { const S = (this.sums = new Float64Array(this.ways.length)); let t = 0; this.ways.forEach((w, i) => (S[i] = t += w.len * w.busy)); this.room = t; } if (this.fresh) { this.fresh = false; this.list.length = 0; for (const p of this.places) p.on = false; this.settle(); for (let i = 0, n = this.goal(); i < n; i++) this.come(true); } else { this.settle(); for (let i = 0, n = this.goal(); i < n; i++) this.come(true, c); }
  }
  goal() { return Math.min(this.room * 0.05 * lively(this.hour) * (this.wet > 0.05 ? 0.5 : 1) * (0.55 + 0.45 * this.warm), this.most * 0.8); }
  /** One of the ways on show by chance, the longer and busier the likelier. The same choice as pick() would make, but found in the running sums that look() keeps: a view on the move asks hundreds of times per picture */
  way() { const S = this.sums, n = S ? S.length : 0; if (!n || !(S[n - 1] > 0)) return null; const r = this.rnd() * S[n - 1]; let a = 0, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (S[m] >= r) b = m; else a = m + 1; } return this.ways[a]; }
  /** A new passer-by: anywhere when the streets are filled (but not in the part that was on show before), else out of a door or from the edge of what is on show */
  come(any, was) {
    const { c, eye } = this, w = this.way(); if (!w) return; if (!any && w.doors && this.rnd() < 0.6) { const d = w.doors[Math.floor(this.rnd() * w.doors.length)], b = this.who(); if (b && Math.hypot(d.x - eye.x, d.y - eye.y) > 12) { const p = this.add(b, d.x, d.y, d.a, { act: 'go', to: [w.at(d.s)], then: { w, s: d.s, dir: this.rnd() < 0.5 ? 1 : -1 } }); p.v = 0.3; } return; }
    const s = this.rnd() * w.len, q = w.at(s), D = Math.hypot(q.x - c.x, q.y - c.y); if (D > c.r || (was && Math.hypot(q.x - was.x, q.y - was.y) < was.r) || (!any && D < c.r * 0.8 && Math.hypot(q.x - eye.x, q.y - eye.y) < 140)) return; this.walker(w, s, this.rnd() < 0.5 ? 1 : -1);
  }
  /** Those who stay: on benches, at stops, before the entrances, at play */
  settle() {
    const { c, hour: h, warm, wet } = this, day = smooth(6.5, 9, h) * (1 - smooth(19.5, 22.5, h)), fine = wet > 0.05 ? 0 : 0.15 + 0.85 * warm; let room = this.most * 0.45 - this.list.filter((p) => p.place).length;
    for (const q of this.places) {
      const D = Math.hypot(q.x - c.x, q.y - c.y), E = q.near ? Math.hypot(q.x - this.eye.x, q.y - this.eye.y) / q.near : 0; /* under a roof: seen from close by only */ if (D > c.r * 1.12 || E > 1.12) { if (q.on) { q.on = false; for (const p of this.list) if (p.place === q) p.gone = true; } continue; } if (q.on || D > c.r || E > 1) continue; q.on = true; if (room < 1) continue; const r = this.rnd, put = (n) => (room -= n);
      if (q.kind === 'stall') { // whoever sells sits or stands behind the things; now and then one or two stop to look at them
        if (!market(h, wet)) continue; const b = this.who((k) => !k.kid && (k.old || r() < 0.4)); if (!b) continue; if (q.sits) this.sit(b, q, 0); else this.add(b, q.x, q.y, q.a, { act: 'stand', place: q, move: r() < 0.6 ? 'wait' : 'wait1', brolly: false }); put(1);
        for (let i = 0, n = r() < 0.5 ? 1 + (r() < 0.35) : 0; i < n; i++) { const o = this.who((k) => !k.kid); if (o) { const e = 1.95 + 0.15 * r(), l = (i ? 0.75 : -0.15) + 0.4 * (r() - 0.5), c = Math.cos(q.a), d = Math.sin(q.a); this.add(o, q.x + c * e + d * l, q.y + d * e - c * l, q.a + Math.PI + (r() - 0.5) * 0.5, { act: 'stand', place: q, move: r() < 0.5 ? 'talk1' : 'wait', brolly: false }); } put(1); }
      } else if (q.kind === 'bench') { if (r() < 0.34 * day * fine) { const two = r() < 0.55, n = two ? 2 : 1; for (let i = 0; i < n; i++) { const b = this.who((k) => !k.kid && (k.old || r() < 0.45)); if (b) this.sit(b, q, two ? (i ? 0.42 : -0.42) : (r() - 0.5) * 0.8); } put(n); } }
      else if (q.kind === 'stop') { const n = Math.floor((q.busy ?? 2.2) * lively(h) * (0.35 + r() * 1.5)); for (let i = 0; i < n; i++) this.wait(q, i); put(n); }
      else if (q.kind === 'group') { if (r() < (q.shop ? 0.13 : 0.10) * (0.25 + 0.75 * day) * fine * lively(h) * 1.4) { const n = 2 + Math.floor(r() * 2.2), a0 = r() * 6.28; for (let i = 0; i < n; i++) { const b = this.who((k) => !k.kid || i > 1); if (!b) continue; const a = a0 + (i / n) * 6.283 + (r() - 0.5) * 0.3, R = 0.5 + n * 0.06; this.add(b, q.x + Math.cos(a) * R, q.y + Math.sin(a) * R, a + Math.PI + (r() - 0.5) * 0.4, { act: 'stand', place: q, move: r() < 0.5 ? 'talk' : 'talk1', brolly: false }); } put(n); } }
      else if (q.kind === 'play') { const n = Math.round(q.n * day * fine * (0.4 + r() * 0.8) * (h > 8.5 && h < 13.5 ? 0.45 : 1)); for (let i = 0; i < n; i++) { const kid = i % 3 < 2, b = this.who((k) => (kid ? k.kid : !k.kid)); if (!b) continue; const a = r() * 6.28, R = Math.sqrt(r()) * q.r; this.add(b, q.x + Math.cos(a) * R, q.y + Math.sin(a) * R, r() * 6.28, kid ? { act: 'play', place: q, pause: r() * 3, brolly: false } : { act: 'stand', place: q, move: r() < 0.5 ? 'wait' : 'talk1', brolly: false }); } put(n); }
    }
  }
  sit(b, q, u) { const c = Math.cos(q.a), s = Math.sin(q.a), m = this.cast[b].moves, mv = this.rnd() < 0.5 && m.sit1 ? 'sit1' : 'sit'; return this.add(b, q.x - s * u, q.y + c * u, q.a, { act: 'sit', place: q, move: mv, seat: q.seat ?? 0.46, brolly: false }); }
  /** Waiting at a stop: a few on the bench, the others about the shelter, looking to where the bus comes from */
  wait(q, i) {
    const r = this.rnd, c = Math.cos(q.a), s = Math.sin(q.a), at = (u, v) => [q.x + c * u - s * v, q.y + s * u + c * v]; if (q.bench && i < 3 && r() < 0.7) { const b = this.who((k) => !k.kid); if (b) { const [x, y] = at(-0.25 + i * 0.72, 0.3); this.add(b, x, y, q.a - Math.PI / 2, { act: 'sit', place: q, move: r() < 0.5 ? 'sit' : 'sit1', seat: 0.57, brolly: false }); } return; }
    for (let k = 0; k < 8; k++) { const [x, y] = at((r() - 0.5) * 7.5, q.bench ? (r() < 0.5 ? -0.05 - r() * 0.5 : 0.1) : (r() - 0.5) * 1.4); if (this.list.some((o) => (o.x - x) ** 2 + (o.y - y) ** 2 < 0.42)) continue; const b = this.who(); if (b) this.add(b, x, y, q.a - Math.PI / 2 + (r() - 0.35) * 1.5, { act: 'stand', place: q, move: r() < 0.5 ? 'wait' : 'wait1' }); return; }
  }
  /** May this crossing be stepped on now? */
  go(w, p) {
    const T = this.flow?.t ?? this.t; if (w.k === HOP) { const m = w.at(w.len / 2); return !(this.flow?.cars || []).some((c) => { const o = this.flow.spot(c, 0, {}), d = Math.hypot(o.x - m.x, o.y - m.y); return d < 5 + c.v * 2.6 && (d < 5 || Math.cos(Math.atan2(m.y - o.y, m.x - o.x) - o.a) > 0.2); }); }
    const L = this.light[w.x]; if (L >= 0 && this.flow) { const f = (((T + this.flow.net.light[L]) % CYCLE) + CYCLE) % CYCLE; return f > green(this.flow.net.light[L]) + 4.5 && f + w.len / 1.25 < 60; }
    this.wish.set(w.x, this.t + 1.2); void p; for (const [l, s] of this.flow?.net.zebra[w.x] || []) for (const c of l.from ? [...l.cars, ...l.from.cars.filter((q) => q.link === l)] : l.cars) { const far = s - c.s + (c.seg === l ? 0 : c.seg.len); if (far > -8 - c.L && far < 0.3) return false; if (far >= 0.3 && far < c.v * 2.4 && c.v > 0.7) return false; } return true;
  }
  /** The next stretch from a corner */
  next(p) {
    if (p.route) { const q = p.route.shift(); if (q && this.W.nodes[p.dir > 0 ? p.w.b : p.w.a].ways.includes(q.w)) return q; p.route = null; } // on the way to somewhere
    const n = this.W.nodes[p.dir > 0 ? p.w.b : p.w.a], a = p.w.at(p.dir > 0 ? p.w.len : 0).a + (p.dir > 0 ? 0 : Math.PI), old = this.cast[p.body].old, ways = n.ways.length > 1 ? n.ways.filter((w) => w !== p.w) : n.ways; if (n.ways.length < 2) return { w: p.w, dir: -p.dir };
    const w = this.pick(ways, (w) => { const d = w.a === n.i ? 1 : -1, b = w.at(d > 0 ? 0 : w.len).a + (d > 0 ? 0 : Math.PI), t = Math.abs(wrap(b - a)), base = w.k === CROSS ? 0.55 : w.k === HOP ? 0.09 : Math.max(w.busy, 0.12) ** 0.75; return base * (t < 0.6 ? 2.6 : t < 1.9 ? 1 : 0.18) * (w.len < 9 && w.k !== CROSS ? 0.5 : 1) * (old && w.k === STEPS ? 0.3 : 1) * (w.k === PATH ? 0.6 : 1); }); return { w, dir: w.a === n.i ? 1 : -1 };
  }
  /** Turns and moves somebody towards a point */
  steer(p, x, y, v, dt) {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); p.v += clamp(v - p.v, -3 * dt, 1.8 * dt); if (d > 0.03) { const t = wrap(Math.atan2(dy, dx) - p.a); p.a = wrap(p.a + clamp(t, -4.2 * dt, 4.2 * dt)); const k = Math.max(Math.cos(t), 0.12); p.x += Math.cos(p.a) * p.v * k * dt; p.y += Math.sin(p.a) * p.v * k * dt; } return d;
  }
  /** Whoever is in the way: slow down behind, step aside before those who come towards one */
  dodge(p, v, dt) {
    const c = Math.cos(p.a), s = Math.sin(p.a); let side = 0; const near = (o, r = 0.6) => { const dx = o.x - p.x, dy = o.y - p.y, u = dx * c + dy * s, l = dx * s - dy * c; if (u < 0.05 || u > 2.6 || Math.abs(l) > r) return; const same = Math.cos((o.a ?? p.a) - p.a) > 0.3; side += l > 0 || (Math.abs(l) < 0.12 && !same) ? -1 : 1; if (l > -0.02 && !same) side += 0; if (u < 1.1 && same) v = Math.min(v, Math.max((o.v ?? 0) - 0.1, 0.25)); };
    const a = Math.floor(p.x / 3), b = Math.floor(p.y / 3); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of this.crowds.get((a + i) * 8192 + b + j) || []) if (o !== p && o !== p.mate && o !== p.of && o.of !== p) near(o); if (this.guest) near(this.guest, 0.85); for (const o of this.posts) near(o, 0.7);
    p.lat = clamp(p.lat + (side ? Math.sign(side) * 0.75 : -p.lat * 0.25) * dt, -0.75, 0.75); return v;
  }
  /** Plays a movement, passing softly from the last one */
  play(p, name, rate, dt) { const M = this.cast[p.body].moves, m = M[name] || M.walk0; if (p.now !== name) { if (p.now) { p.from = p.k > 0.5 ? p.m1 : p.m0; p.mix = 0; } p.now = name; p.f = /^walk|text|up|run/.test(name) && p.f ? p.f : this.rnd(); } p.f = (p.f + (dt * rate) / m.time) % 1; const u = p.f * m.n, i = Math.floor(u); p.m0 = m.at + i; p.m1 = m.at + ((i + 1) % m.n); p.k = u - i; if (p.mix < 1) { p.mix = Math.min(p.mix + dt / 0.35, 1); p.m1 = p.m0; p.m0 = p.from; p.k = smooth(0, 1, p.mix); } }
  step(dt) {
    this.t += dt; const { c, rnd: r } = this; this.crowds.clear(); for (const p of this.list) { const k = Math.floor(p.x / 3) * 8192 + Math.floor(p.y / 3); this.crowds.has(k) || this.crowds.set(k, []); this.crowds.get(k).push(p); }
    for (const p of this.list) {
      const C = this.cast[p.body], M = C.moves, pace = (M[p.gait] || M.walk0).speed * p.size * p.hurry;
      if (p.act === 'walk') {
        let { w } = p; const end = p.dir > 0 ? w.len - p.s : p.s; let v = pace, look = 0.95; if (w.k >= CROSS) { v *= 1.12; if (w.x >= 0) this.wish.set(w.x, this.t + 0.8); }
        if (end < 2.2 && !p.next) p.next = this.next(p); const nx = p.next, hold = nx && nx.w.k >= CROSS && w.k < CROSS && !p.pass && end < 1.0; if (hold && ((p.ask = (p.ask ?? 0) - dt) <= 0)) { p.ask = 0.4; p.pass = this.go(nx.w, p); if (!p.pass && (p.held = (p.held || 0) + 0.4) > (nx.w.k === HOP ? 12 : 45)) { p.next = null; p.held = 0; const o = w; p.dir = -p.dir; p.w = o; } }
        if (hold && !p.pass) { p.v = Math.max(p.v - 3 * dt, 0); const q = nx.w.at(nx.dir > 0 ? 0 : nx.w.len), a = q.a + (nx.dir > 0 ? 0 : Math.PI); p.a = wrap(p.a + clamp(wrap(a - p.a), -2 * dt, 2 * dt)); this.play(p, p.brolly ? 'wait' : p.id % 2 ? 'wait' : 'wait1', 1, dt); continue; }
        v = this.dodge(p, v, dt); if (w.k === STEPS) v *= 0.75; const s = p.s + look * p.dir, over = p.dir > 0 ? s - w.len : -s, o = over > 0 && nx ? this.W.spot(nx.w, nx.dir > 0 ? over : nx.w.len - over, nx.dir, p.lat) : this.W.spot(w, clamp(s, 0, w.len), p.dir, p.lat), d = this.steer(p, o.x, o.y, v, dt); p.s += p.dir * p.v * dt * (d > 1.9 ? 0.25 : d > 1.25 ? 0.75 : d < 0.6 ? 1.35 : 1.02);
        if (p.dir > 0 ? p.s >= w.len : p.s <= 0) { const q = p.next || this.next(p), rest = p.dir > 0 ? p.s - w.len : -p.s; p.w = q.w; p.dir = q.dir; p.s = q.dir > 0 ? rest : q.w.len - rest; p.next = null; p.pass = false; p.held = 0; p.ask = 0; w = p.w; if (w.doors && r() < 0.16 && !p.mate && !p.route) p.home = w.doors[Math.floor(r() * w.doors.length)]; else p.home = null; }
        if (p.home && Math.abs(p.s - p.home.s) < 0.6) { const h = p.home; p.home = null; p.act = 'go'; p.to = [h]; p.then = null; }
        this.play(p, p.v > 0.12 ? p.gait : 'wait', p.v > 0.12 ? p.v / ((M[p.gait] || M.walk0).speed * p.size) : 1, dt); if ((p.x - c.x) ** 2 + (p.y - c.y) ** 2 > (c.r * 1.18) ** 2) this.drop(p);
      } else if (p.act === 'with') {
        const l = p.of; if (l.gone) { p.gone = true; continue; } const thin = l.w && (l.w.k === STEPS || l.w.k === FOOT || l.w.k === PATH), q = l.a, s = p.side, b = thin ? -0.75 : -0.05, u = thin ? 0.22 * s : 0.62 * s; if (l.act !== 'walk') { p.v = Math.max(p.v - 2 * dt, 0); } const x = l.x + Math.cos(q) * b + Math.sin(q) * u, y = l.y + Math.sin(q) * b - Math.cos(q) * u, dx = x - p.x, dy = y - p.y, ahead = dx * Math.cos(q) + dy * Math.sin(q); this.steer(p, x + Math.cos(q) * 1.3, y + Math.sin(q) * 1.3, l.v < 0.1 && Math.hypot(dx, dy) < 0.35 ? 0 : clamp(l.v + ahead * 1.2, 0, pace * 1.7), dt); const g = M[p.gait] || M.walk0, k = p.v / (g.speed * p.size); this.play(p, p.v > 0.12 ? (k > 1.6 && M.run && C.kid ? 'run' : p.gait) : p.id % 2 ? 'wait' : 'wait1', p.v > 0.12 ? (k > 1.6 && M.run && C.kid ? p.v / (M.run.speed * p.size) : k) : 1, dt);
      } else if (p.act === 'go') {
        const q = p.to[0], d = this.steer(p, q.x, q.y, this.dodge(p, pace * 0.9, dt), dt); this.play(p, p.gait, Math.max(p.v, 0.2) / ((M[p.gait] || M.walk0).speed * p.size), dt); if (d < 0.35 || (p.late = (p.late || 0) + dt) > 40) { p.to.shift(); p.late = 0; if (!p.to.length) { if (p.then) { Object.assign(p, p.then, { act: 'walk', then: null }); } else this.drop(p); } }
      } else if (p.act === 'led') p.lead(p, dt); // somebody else says what this one does
      else if (p.act === 'play') {
        const q = p.place; if (p.pause > 0) { p.pause -= dt; p.v = Math.max(p.v - 5 * dt, 0); this.play(p, p.v > 0.6 ? 'run' : p.id % 2 ? 'wait' : 'wait1', 1, dt); if (p.pause <= 0) { const a = r() * 6.283, R = Math.sqrt(r()) * q.r; p.aim = [q.x + Math.cos(a) * R, q.y + Math.sin(a) * R]; } continue; } const R = M.run || M.walk0, d = this.steer(p, p.aim[0], p.aim[1], R.speed * p.size * (C.kid ? 0.75 : 0.72), dt); this.play(p, 'run', Math.max(p.v, 0.8) / (R.speed * p.size), dt); if (d < 0.7) p.pause = 0.5 + r() * r() * 7;
      } else this.play(p, p.move, 1, dt);
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].gone) { this.list[i] = this.list.at(-1); this.list.pop(); }
    if (this.ways?.length && (this.due = (this.due ?? 0) - dt) <= 0) { this.due = 0.35; const n = this.list.reduce((a, p) => a + (p.act === 'walk' || p.act === 'go' || p.act === 'with' ? 1 : 0), 0), g = this.goal(); for (let i = 0; i < 8 && n + i < g; i++) this.come(false); if (n > g * 1.2 + 4) { const p = this.list.find((q) => q.act === 'walk' && D2(q, this.eye) > 120 ** 2); if (p) this.drop(p); } }
  }
  /** A real bus stands at a stop: some of those who wait get on, and a few get off */
  bus(q, x, y) { if (this.t - (q.last ?? -99) < 25) return; q.last = this.t; for (const p of this.list) if (p.place === q && this.rnd() < 0.55) { p.act = 'go'; p.place = null; p.seat = 0; p.to = [{ x, y }]; p.then = null; } const n = Math.floor(this.rnd() * 3.4), w = this.W.near(q.x, q.y, 14); if (w) for (let i = 0; i < n; i++) { const b = this.who(); if (b) this.add(b, x + (this.rnd() - 0.5) * 0.8, y + (this.rnd() - 0.5) * 0.8, 0, { act: 'go', to: [{ x: w.x, y: w.y }], then: { w: w.w, s: w.s, dir: this.rnd() < 0.5 ? 1 : -1 }, late: -i * 0.8 }); } }
}
