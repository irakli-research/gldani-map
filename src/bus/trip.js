// The way of a bus from its first stop to its last: which stops lie behind it, which one comes next and which are left. Stops and their order are those of
// public/data/lines.json (pipeline/lines.py), also outside the map; where the bus is among them follows from its real position on the line.
import { clamp } from '../util.js';

/** m: how far beside the line a stop may lie, and so much before a stop one is at it already; m/s: a bus in town with its halts, used until this one has shown its own pace */
export const ASIDE = 48, AT = 14, PACE = 5.2;
/** Between two parts of a line that leave the map and come back */
const GAP = 4000;
/** ms without a look at the bus after which nobody can say when it passed a stop */
const BLIND = 30000;

/** Every place where the line runs past a spot: how far along (as one number over all its parts), how near, and whether the spot lies on the right as one rides */
export function passes(paths, x, y) {
  const out = []; let from = 0;
  for (const P of paths) {
    let best = null; for (let i = 1; i < P.p.length; i++) {
      const a = P.p[i - 1], b = P.p[i], ux = b[0] - a[0], uy = b[1] - a[1], l = Math.hypot(ux, uy) || 1, t = clamp(((x - a[0]) * ux + (y - a[1]) * uy) / (l * l)), d = Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t);
      if (d > ASIDE) { if (best) out.push(best); best = null; continue; } const right = ux * (y - a[1]) - uy * (x - a[0]) < 0, c = d + (right ? 0 : 14); if (!best || c < best.c) best = { k: from + P.s[i - 1] + l * t, d, c };
    } if (best) out.push(best); from += P.len + GAP;
  } return out;
}

/** The stops of one direction with their places along the line. all: lines.json; dir: a direction of Transit; geo: to board coordinates. Null when the data do not have it */
export function lineOf(all, ref, dir, geo, own) {
  const ids = dir.stops.map((i) => own[i]?.[0]).filter(Boolean), near = all?.lines.filter((l) => l.ref === ref).map((l) => { const have = new Set(l.s.map((i) => all.stops[i][0])); let k = -1, n = 0; for (const id of ids) { const j = l.s.findIndex((i, q) => q > k && all.stops[i][0] === id); if (j >= 0) { k = j; n++; } } return { l, n, extra: Math.abs(own.reduce((a, s) => a + have.has(s[0]), 0) - ids.length) }; }).sort((a, b) => b.n - a.n || a.extra - b.extra)[0]; if (!near || (ids.length && near.n < ids.length * 0.6)) return null;
  const S = near.l.s.map((i) => { const [id, ka, en, lon, lat, metro] = all.stops[i], [x, y] = geo.toBoard(lon, lat); return { id, ka, en, metro: !!metro, x, y, k: null, on: false }; }), paths = dir.paths;
  // The best places in their order: a line may run along the same street twice, so each stop has several, and they must follow each other
  const C = S.map((s) => [...passes(paths, s.x, s.y), { k: null, c: 60 }]), T = C.map((c) => c.map(() => null)); C.forEach((c, i) => c.forEach((q, j) => { let best = { v: i ? 1e9 : 0, from: -1, k: -1 }; if (i) C[i - 1].forEach((p, h) => { const o = T[i - 1][h], k = o.k; if (q.k != null && q.k <= k) return; if (o.v < best.v) best = { v: o.v, from: h, k }; }); T[i][j] = { v: best.v + q.c, from: best.from, k: q.k ?? best.k }; }));
  for (let i = S.length - 1, j = i >= 0 ? T[i].reduce((a, t, h) => (t.v < T[i][a].v ? h : a), 0) : 0; i >= 0; i--) { S[i].k = C[i][j].k; S[i].on = S[i].k != null; j = T[i][j].from; }
  // Stops off the map get a place between their neighbours, so that the order tells what is behind and what is ahead
  const parts = []; let at = 0; for (const P of paths) { parts.push([at, at + P.len]); at += P.len + GAP; } const seat = (k) => parts.find(([a, b]) => k >= a - 1 && k <= b + 1);
  for (let i = 0; i < S.length; ) { if (S[i].on) { i++; continue; } let j = i; while (j < S.length && !S[j].on) j++; const p = S[i - 1], q = S[j], n = j - i, a = p ? (q && seat(p.k) === seat(q.k) ? p.k : seat(p.k)[1] + 1) : (q ? seat(q.k)[0] - GAP * 0.4 : 0), b = q ? (p && seat(p.k) === seat(q.k) ? q.k : seat(q.k)[0] - 1) : a + GAP * 0.4; for (let m = 0; m < n; m++) S[i + m].k = a + ((b - a) * (m + 1)) / (n + 1); i = j; }
  // metres from each stop to the next: along the line where it is on the map, else the straight way and a third more
  S.forEach((s, i) => { const o = S[i + 1]; s.next = !o ? 0 : s.on && o.on && seat(s.k) === seat(o.k) ? o.k - s.k : Math.hypot(o.x - s.x, o.y - s.y) * 1.32; }); return { ref, to: { ka: near.l.to[0], en: near.l.to[1], metro: !!near.l.to[2] }, stops: S, parts, paths };
}
/** A place on one part of the line as one number over all of them */
export const along = (line, path, s) => { const i = line.paths.indexOf(path); return i < 0 ? null : line.parts[i][0] + s; };

export class Trip {
  /** log: when each stop was passed during this ride */
  constructor(line) { this.line = line; this.n = line.stops.length; this.next = 0; this.at = -1; this.log = new Array(this.n).fill(null); this.first = -1; this.k = null; this.pace = PACE; this.gone = 0; this.took = 0; this.fresh = true; }
  get last() { return this.n - 1; }
  /** All stops behind it, or standing at the last one */
  get over() { return this.next >= this.n || this.at === this.last || !!this.lap; }
  get left() { return Math.max(this.n - this.next, 0); }
  /** The bus stands beside its line, as at a terminus: the stop it stands at, if there is one near */
  beside(x, y, far = 95) { const { stops: S } = this.line; let b = -1, m = far; for (let i = this.first < 0 ? 0 : Math.max(this.next - 1, 0); i < S.length; i++) { const d = Math.hypot(S[i].x - x, S[i].y - y); if (d < m - 1) { m = d; b = i; } } return b; }
  /** A report behind the last one does not bring a passed stop back. On a round the first stops come again after the last: then the way is done. Anything else that lasts was a wrong guess before */
  behind(next, now) { if (this.next >= this.n - 3 && next < this.n / 2) { this.lap = true; return this.n; } if (this.next - next < 3) return this.next; this.back ??= now; if (now - this.back < 20000) return this.next; this.back = null; this.log.fill(null, next); this.first = Math.min(this.first, next); return next; }
  /** k: place along the line (null: beside it), x, y: where it is, still: it stands, now: ms, id: the next stop by the report. True when something to be shown has changed */
  step(k, x, y, still, now, id = null) {
    if (this.lap) return false; this.x = x; this.y = y;
    const { stops: S } = this.line; let next = this.next, at = -1;
    if (k != null) { next = S.findIndex((s, i) => s.k > k + (i === this.at ? -AT * 2 : 0)); if (next < 0) next = this.n; if (this.first >= 0 && next < this.next) next = this.behind(next, now); else this.back = null; if (!this.lap) for (const i of [next, next - 1]) if (S[i]?.on && Math.abs(S[i].k - k) < (still ? 45 : AT)) { at = i; break; } if (at >= 0) next = at; }
    else { const b = this.beside(x, y); if (b >= 0) next = at = b; else if (id) { const i = S.findIndex((s, j) => s.id === id && j >= this.next - 1); if (i >= 0) next = i; } }
    const was = this.next, on = this.at, seen = this.t != null && now - this.t < BLIND && next - was < 2; /* stops that went by unseen, while the page slept or the bus was silent, get no minute: nobody knows it */ if (this.first < 0) this.first = next; else if (seen) for (let i = was; i < next; i++) this.log[i] ??= now; if (seen && at >= 0 && this.first >= 0 && at > this.first) this.log[at] ??= now;
    if (k != null && this.k != null && k > this.k && k - this.k < 400 && now > this.t) { this.gone += k - this.k; this.took += (now - this.t) / 1000; if (this.took > 60) this.pace = clamp((this.gone / this.took) * 0.6 + PACE * 0.4, 2.4, 11); } this.k = k; this.t = now; this.next = next; this.at = at; const c = this.fresh || was !== next || on !== at; this.fresh = false; return c;
  }
  /** Metres to a stop ahead */
  far(i = this.next) { const { stops: S } = this.line; if (i >= this.n) return 0; if (i === this.at) return 0; const a = S[this.next], p = this.at >= 0 ? this.next : -1; let d = 0; if (p < 0) { const o = S[this.next - 1]; d = this.k != null && a.on && a.k - this.k < GAP * 0.5 ? Math.max(a.k - this.k, 0) : this.x != null ? Math.min(Math.hypot(a.x - this.x, a.y - this.y) * 1.32, o?.next || 1e9) : (o?.next || 0) * 0.5; } for (let j = this.next; j < i; j++) d += S[j].next; return d; }
  /** How far it has come between the stop behind and the next one, 0 to 1 */
  get part() { const { stops: S } = this.line, a = S[this.next - 1], b = S[this.next]; if (this.at >= 0 || !b) return 1; if (!a) return 0.5; if (this.k != null && b.k > a.k) return clamp((this.k - a.k) / (b.k - a.k)); return this.x == null ? 0.5 : clamp(1 - this.far() / Math.max(a.next, 1)); }
  /** Seconds to a stop ahead, a guess from the distance and this bus's own pace */
  eta(i) { return this.far(i) / this.pace; }
}
