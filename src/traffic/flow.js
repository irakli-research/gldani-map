// Cars that find their way through the network of lanes. Each keeps its distance from the one in front, slows for bends, stops at red lights, for people on a
// crossing and for whoever has the right of way, and changes lanes to pass. None of them is a real car: the app says so, and buses are never made up here.
import { clamp, smooth } from '../util.js';
import { connect, meet, colour } from './net.js';

/** L: length, f: front overhang, w: wheelbase, lamp: height of the front and rear lamps, a: pull, k: hurry, of a hundred cars, min: smallest street it uses, tow: [pivot behind the front, length and axle of the trailer] */
export const KINDS = {
  sedan: { L: 4.62, lamp: [0.68, 0.86], f: 0.93, w: 2.7, a: 1.7, n: 25 }, hatch: { L: 4.18, lamp: [0.68, 0.92], f: 0.82, w: 2.58, a: 1.7, n: 25 }, suv: { L: 4.62, lamp: [0.84, 1.04], f: 0.93, w: 2.72, a: 1.7, n: 19 }, ev: { L: 4.7, lamp: [0.66, 0.88], f: 0.86, w: 2.88, a: 2.3, n: 7 }, evx: { L: 4.76, lamp: [0.76, 0.98], f: 0.86, w: 2.89, a: 2.3, n: 5 },
  van: { L: 5.6, lamp: [0.8, 1.02], f: 0.95, w: 3.3, a: 1.4, n: 8 }, box: { L: 6.9, lamp: [0.72, 0.78], f: 1.12, w: 3.9, a: 1.1, n: 5, heavy: 1 }, tip: { L: 8.1, lamp: [0.86, 0.82], f: 1.4, w: 4.35, a: 0.9, n: 3, heavy: 2 }, rig: { L: 16.4, lamp: [0.86, 0.9], f: 1.45, w: 3.8, a: 0.75, n: 2.4, heavy: 2, tow: [4.65, 13.4, 7.7] },
};
const FLOW = [1, 0.85, 0.5, 0.085], GO = [9, 6, 2.6, 0.55], wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** How full the streets are at an hour of the day, 0 to 1: the two rush hours, a busy day, an empty night. A choice, not a count */
export const busy = (h) => { const P = [[0, 0.22], [2, 0.09], [5, 0.07], [7, 0.42], [8.5, 0.95], [10, 0.72], [13, 0.74], [16, 0.82], [18.5, 1], [20.5, 0.72], [22.5, 0.42], [24, 0.22]]; let i = 0; while (i < P.length - 2 && P[i + 1][0] < h) i++; return P[i][1] + (P[i + 1][1] - P[i][1]) * smooth(P[i][0], P[i + 1][0], h); };

export class Flow {
  constructor(net, rnd = Math.random) {
    this.net = net; this.rnd = rnd; this.cars = []; this.id = 0; this.t = 0; this.want = 0; this.gates = net.nodes.filter((n) => n.rim).flatMap((n) => n.out); this.walk = () => false; this.room = net.segs.reduce((a, s) => a + s.len * FLOW[s.d.c], 0);
    this.grid = new Map(); for (const s of net.segs) for (let q = 0; q <= s.len; q += 4) { const o = s.at(q), k = Math.floor(o.x / 12) * 4096 + Math.floor(o.y / 12); this.grid.has(k) || this.grid.set(k, []); this.grid.get(k).push([s, q, o.x, o.y, o.a]); }
  }
  pick(list, w) { let t = 0; for (const q of list) t += w(q); if (t <= 0) return null; let r = this.rnd() * t; for (const q of list) if ((r -= w(q)) <= 0) return q; return list.at(-1); }
  kind(c) { return this.pick(Object.keys(KINDS), (k) => (KINDS[k].heavy > 1 ? (c < 2 ? KINDS[k].n : 0) : KINDS[k].heavy ? (c < 3 ? KINDS[k].n : KINDS[k].n * 0.3) : KINDS[k].n)); }
  put(seg, s, v, kind = this.kind(seg.d.c)) { const K = KINDS[kind], c = { id: ++this.id, kind, K, L: K.L, seg, s, v, k: 0.84 + this.rnd() * 0.3, tint: this.rnd(), roll: this.rnd() * 6, lat: 0, trail: [seg], next: null, link: null, held: null, wait: 0, acc: 0, turn: 0, tries: 0 }; let i = seg.cars.findIndex((o) => o.s < s); if (i < 0) i = seg.cars.length; seg.cars.splice(i, 0, c); seg.d.busy++; this.cars.push(c); this.choose(c); return c; }
  free(seg, s, L, gap = 7) { return seg.cars.every((o) => o.s - o.L > s + gap || o.s < s - L - gap) && seg.ghosts.every((o) => o.s - o.L > s + gap || o.s < s - L - gap) && !(seg.d.one && seg.d.twin?.busy); }
  /** Puts n cars on the streets at once */
  fill(n) { this.clear(); const S = this.net.segs.filter((s) => s.len > 14); for (let i = 0, m = 0; i < n && m < n * 8; m++) { const seg = this.pick(S, (s) => s.len * FLOW[s.d.c]), kind = this.kind(seg.d.c), L = KINDS[kind].L, s = L + 1 + this.rnd() * Math.max(seg.len - L - 6, 0); if (L + 7 > seg.len || !this.free(seg, s, L)) continue; this.put(seg, s, seg.v * 0.6, kind); i++; } this.want = n; }
  clear() { for (const s of this.net.segs) { s.cars.length = 0; s.d.busy = 0; } for (const n of this.net.nodes) { n.live.length = 0; for (const c of n.conn) c.cars.length = 0; } this.cars.length = 0; }
  drop(c) { const i = c.seg.cars.indexOf(c); if (i >= 0) c.seg.cars.splice(i, 1); this.cars.splice(this.cars.indexOf(c), 1); if (c.link) { c.link.to.d.busy--; c.link.node.live.splice(c.link.node.live.indexOf(c), 1); } if (c.held) this.release(c); if (!c.seg.conn) c.seg.d.busy--; else c.seg.from.d.busy -= c.held ? 0 : 1; }
  /** The tail has left the junction: the way through it and the street before it are free again */
  release(c) { const h = c.held; h.node.live.splice(h.node.live.indexOf(c), 1); h.from.d.busy--; c.held = null; }
  /** The next street, and the lane in it */
  choose(c, not) {
    const d = c.seg.conn ? c.seg.to.d : c.seg.d, n = this.net.nodes[d.b], from = c.seg.conn ? c.seg.to : c.seg; c.next = null; c.turn = 0; if (n.rim && !n.out.some((o) => o !== d.twin)) return; const a = from.at(from.len).a, ways = n.out.filter((o) => o !== d.twin).map((o) => ({ o, t: wrap(o.lanes[0].at(0).a - a) })).filter((q) => Math.abs(q.t) < 2.5); if (n.rim && this.rnd() < 0.8) return;
    const w = this.pick(ways, ({ o, t }) => GO[o.c] * (c.K.heavy > 1 && o.c > 2 ? 0.002 : 1) * (Math.abs(t) < 0.5 ? 2.2 : 1) * (o.one && o.twin?.busy ? 0.02 : 1) * (o === not ? 0.01 : 1)); const o = w ? w.o : d.twin; if (!o) return; const m = o.lanes.length, k = m === 1 ? 0 : w && w.t < -0.6 ? 0 : w && w.t > 0.6 ? m - 1 : Math.min(from.k, m - 1); c.next = o.lanes[k]; c.turn = w ? w.t : 3;
  }
  /** Asks for the way through the junction ahead. Granted for good, so whoever has it drives on without stopping */
  ask(c, rest) {
    const n = this.net.nodes[c.seg.d.b]; if (!c.next) return n.rim ? 1 : (this.choose(c), 0); const t = c.next, d = t.d, W = connect(this.net, c.seg, t); if (d.one && d.twin?.busy) { if (++c.tries % 8 === 0) this.choose(c, d); return 0; }
    for (const o of n.live) if (o !== c && (o.held?.node === n && o.seg === o.held.to ? this.tail(o, W) : meet(o.held?.node === n ? o.held : o.link, W))) return 0; const last = t.cars.at(-1); let room = last ? last.s - last.L : 99; for (const o of n.live) if ((o.link || (o.seg.conn && o.held))?.to === t) room -= o.L + 1.8; c.full = room < c.L + 1.6 && (!last || last.v < 4); if (c.full) { if (c.wait > 16) this.choose(c, d); return 0; } if (t.ghosts.some((g) => g.s - g.L < c.L + 1.6 && g.s > 0 && g.v < 2)) return 0;
    if (c.wait < 8) for (const i of n.in) for (const l of i.lanes) { const o = l.cars[0]; if (!o || o === c || o.link || l === c.seg || !o.next) continue; const far = l.len - o.s; if (this.red(o, i) || !meet(W, connect(this.net, l, o.next))) continue; const before = i.c !== c.seg.d.c ? i.c < c.seg.d.c : Math.abs(Math.abs(o.turn) - Math.abs(c.turn)) > 0.5 ? Math.abs(o.turn) < Math.abs(c.turn) : wrap(l.at(l.len).a - c.seg.at(c.seg.len).a) > 0; if (before && far / Math.max(o.v, 2.5) < (rest + W.len + c.L) / Math.max(c.v, 4) + 0.6) return 0; }
    // somebody has waited long to get across: let them go first, if there is still time to stop
    if (rest > (c.v * c.v) / 5) for (const i of n.in) for (const l of i.lanes) { const o = l.cars[0]; if (o && o !== c && !o.link && !o.full && o.next && l !== c.seg && o.wait > 14 && o.wait > c.wait && !this.red(o, i) && meet(W, connect(this.net, l, o.next))) return 0; }
    c.link = W; c.tries = 0; n.live.push(c); d.busy++; return 1;
  }
  /** Does the way W pass the part of a car that has not yet left the junction? */
  tail(o, W) { if (W.to === o.seg) return true; for (let b = Math.max(o.s, 0); b <= o.L + 0.5; b += 1.4) { const p = this.spot(o, b); for (let j = 0; j <= W.len; j += 1.1) { const q = W.at(j); if ((p.x - q.x) ** 2 + (p.y - q.y) ** 2 < 4.6) return true; } } return false; }
  /** Is there a red light between the car and the end of its lane? */
  red(c, d) { for (const q of d.stops) if (q.kind === 'light' && q.s > c.s - 0.5 && colour(this.t, this.net.light[q.id]) > 0) return true; return false; }
  /** Real buses, as things to keep behind: [{ id, x, y, a, L }] */
  buses(list) {
    for (const s of this.haunted || []) s.ghosts.length = 0; this.haunted = new Set(); this.was ??= new Map(); const now = new Map();
    for (const b of list) { const w = this.was.get(b.id), dt = w ? this.t - w.t : 0, v = w ? (dt > 0.05 ? Math.min(Math.hypot(b.x - w.x, b.y - w.y) / dt, 16) : w.v) : 0; now.set(b.id, dt > 0.05 || !w ? { x: b.x, y: b.y, v, t: this.t } : w); const best = new Map(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [s, q, x, y, a] of this.grid.get((Math.floor(b.x / 12) + i) * 4096 + Math.floor(b.y / 12) + j) || []) { const c = Math.cos(a), n = Math.sin(a), u = (b.x - x) * c + (b.y - y) * n, l = Math.abs((b.y - y) * c - (b.x - x) * n); if (Math.abs(u) > 2.6 || l > 2.1 || Math.cos(b.a - a) < 0.75) continue; if (!best.has(s) || l < best.get(s)[1]) best.set(s, [q + u, l]); }
      for (const [s, [q]] of best) { s.ghosts.push({ s: q + b.L / 2, L: b.L, v, soft: b.soft }); this.haunted.add(s); } } this.was = now;
    for (const c of [...this.cars]) for (const g of c.seg.ghosts) if (!g.soft && c.s > g.s - g.L + 0.5 && c.s - c.L < g.s - 0.5) { this.drop(c); break; }
  }
  step(dt) {
    this.t += dt; const T = this.t; if (this.cars.length < this.want && this.gates.length) { const d = this.pick(this.gates, (g) => FLOW[g.c]), s = d.lanes[Math.floor(this.rnd() * d.lanes.length)], l = s.cars.at(-1), kind = this.kind(d.c); if ((!l || l.s - l.L > 9) && !(d.one && d.twin?.busy) && s.len > 12) { const c = this.put(s, 0.1, Math.min(s.v * 0.8, l ? l.v + 2 : 99), kind); c.s = 0.1; } }
    for (const c of this.cars) {
      const g = c.seg, K = c.K, v = c.v; let lim = g.v * c.k, a = 9; const brake = 2.1, idm = (gap, vl) => { const s = 1.7 + v * 1.15 + (v * (v - vl)) / (2 * Math.sqrt(K.a * brake)), q = Math.max(gap, 0.15); a = Math.min(a, K.a * (1 - (Math.max(s, 1.7) / q) ** 2)); };
      const i = g.cars.indexOf(c), lead = i > 0 ? g.cars[i - 1] : null; if (lead) idm(lead.s - lead.L - c.s, lead.v); for (const o of g.ghosts) if (o.s > c.s + 0.5) idm(o.s - o.L - c.s, o.v); const rest = g.len - c.s, sight = (v * v) / 3 + 14;
      if (g.conn) { const l = g.to.cars.at(-1); if (l && !lead) idm(rest + l.s - l.L, l.v); for (const o of g.to.ghosts) if (o.s - o.L > -4) idm(rest + o.s - o.L, o.v); for (const w of g.from.links.values()) if (w !== g) for (const o of w.cars) if (o.s > c.s && o.s - o.L < 4) idm(Math.max(o.s - o.L - c.s, 0.4), o.v); }
      else {
        for (const q of g.d.stops) { const far = q.s - c.s; if (far < -0.3 || far > sight + 20) continue; const need = (v * v) / 6.4; if (q.kind === 'light' ? ((k) => k === 2 || (k === 1 && far > need))(colour(T, this.net.light[q.id])) && far > need * 0.6 - 1 : this.walk(q.id) && far > need) idm(far, 0); }
        if (!c.link && rest < sight + 4 && (i === 0 || lead.link)) (this.net.nodes[g.d.b].rim && !c.next) || this.ask(c, rest) || idm(rest - 0.2, 0);
        const W = c.link; if (W) { lim = Math.min(lim, Math.sqrt(W.v * W.v + 2 * 1.5 * Math.max(rest, 0))); if (!lead) { const l = W.cars.at(-1) || W.to.cars.at(-1); if (l) idm(rest + (l.seg === W ? 0 : W.len) + l.s - l.L, l.v); } for (const w of g.links?.values() || []) if (w !== W) for (const o of w.cars) if (o.s - o.L < 3) idm(rest + Math.max(o.s - o.L, 0) + 0.3, o.v); } else if (c.next && rest < 60) { const s = g.links?.get(c.next)?.v ?? 6; lim = Math.min(lim, Math.sqrt(s * s + 2 * 1.5 * rest)); }
      }
      a = Math.min(a, K.a * (1 - (v / Math.max(lim, 0.5)) ** 4)); a = clamp(a, -7, K.a); c.acc += (a - c.acc) * Math.min(dt * 6, 1); c.v = Math.max(v + a * dt, 0); if (c.v < 0.06 && a <= 0) c.v = 0; const ds = (v + c.v) * 0.5 * dt; c.s += ds; c.roll += ds; c.wait = c.v < 0.4 ? c.wait + dt : c.v > 2 ? 0 : c.wait; c.lat *= Math.exp(-dt * (0.25 + 0.16 * Math.min(c.v, 8)));
      if (!g.conn && g.d.lanes.length > 1 && !c.link && c.s > c.L + 4 && rest > 28 && !K.tow && Math.abs(c.lat) < 0.25 && (c.id * 7 + Math.floor(T * 3)) % 9 === 0) this.shift(c, lead, lim);
      this.pass(c);
    }
    for (const c of this.cars.filter((o) => o.out)) this.drop(c);
  }
  /** Into the lane beside: to pass a slow car, or to turn */
  shift(c, lead, lim) { const g = c.seg, d = g.d, slow = lead && lead.v < lim - 2 && lead.s - lead.L - c.s < 22, w = c.turn < -0.6 ? 0 : c.turn > 0.6 ? d.lanes.length - 1 : null, k = w !== null && w !== g.k ? g.k + Math.sign(w - g.k) : slow && w === null ? (g.k + 1 < d.lanes.length ? g.k + 1 : g.k - 1) : -1, t = d.lanes[k]; if (!t || c.v < 1.5) return; const s = (c.s / g.len) * t.len; for (const o of t.cars) if (o.link && o.s < s) return; for (const o of [...t.cars, ...t.ghosts]) if (o.s - o.L < s + 4 + c.v * 0.5 && o.s > s - c.L - 4 - o.v * 0.7) return; g.cars.splice(g.cars.indexOf(c), 1); c.lat += g.off - t.off; c.seg = t; c.s = s; c.trail = [t]; let i = t.cars.findIndex((o) => o.s < s); if (i < 0) i = t.cars.length; t.cars.splice(i, 0, c); if (!d.lanes.includes(c.next)) { const n = c.next; if (n) { const m = n.d.lanes; c.next = m[Math.min(t.k, m.length - 1)]; } } }
  /** From one stretch to the next */
  pass(c) {
    if (c.held && c.seg === c.held.to && c.s - c.L > 0.3) this.release(c); const g = c.seg; if (c.s <= g.len) return;
    if (!g.conn) { if (!c.link) { if (this.net.nodes[g.d.b].rim && !c.next) { if (c.s - c.L > g.len) c.out = true; } else c.s = g.len; return; } if (c.held) this.release(c); g.cars.splice(g.cars.indexOf(c), 1); c.s -= g.len; c.seg = c.link; c.held = c.link; c.link = null; c.seg.cars.push(c); }
    else { g.cars.splice(g.cars.indexOf(c), 1); c.s -= g.len; c.seg = g.to; c.seg.cars.push(c); this.choose(c); }
    c.trail.unshift(c.seg); if (c.trail.length > 7) c.trail.length = 7;
  }
  /** A point of the car's way, b metres behind its front */
  spot(c, b, o = {}) { let q = c.s - b, i = 0; const T = c.trail; while (q < 0 && T[i + 1]) q += T[++i].len; T[i].at(q, o); if (c.lat && i === 0) { o.x += Math.sin(o.a) * c.lat; o.y -= Math.cos(o.a) * c.lat; } return o; }
  /** Where the body stands: its middle and heading from both axles; for a lorry also those of the trailer */
  pose(c) {
    const K = c.K, F = this.spot(c, K.f), R = this.spot(c, K.f + K.w), a = Math.hypot(F.x - R.x, F.y - R.y) > 0.4 ? Math.atan2(F.y - R.y, F.x - R.x) : F.a, L = K.tow ? 6.1 : K.L, m = L / 2 - K.f, o = { x: F.x + Math.cos(a) * -m, y: F.y + Math.sin(a) * -m, a, steer: clamp(wrap(F.a - a) * 1.25, -0.6, 0.6) }; if (!K.tow) return o; const [p, tl, ax] = K.tow, P = { x: F.x - Math.cos(a) * (p - K.f), y: F.y - Math.sin(a) * (p - K.f) }, B = this.spot(c, p + ax), b = Math.atan2(P.y - B.y, P.x - B.x); o.tow = { x: P.x - Math.cos(b) * (tl / 2 - 1.2), y: P.y - Math.sin(b) * (tl / 2 - 1.2), a: b }; return o;
  }
}
