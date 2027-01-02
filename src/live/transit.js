// Live buses and minibuses. Reads a small relay (see /proxy) that asks TTC once for all visitors. The relay tells every open map the
// positions over one connection; only if that cannot be had does the map ask for them again and again.
// Only vehicles the feed reports are ever drawn. Without a feed there are none: people here plan their way by this map.
import { berth, onLot } from '../hall/place.js';

const NEAR = 30; // m; a standing vehicle this close to a stop of its route is at that stop. In the live feed standing ones are 10 m away in the median
const POLL = 9000, STALE = 60000, TOP = 16.7, ROLL = 12000, DEAF = 25000, AGAIN = 6e5; // ms between requests; ms after which old positions are taken off the map; m/s, 60 km/h; ms over which a vehicle whose report is late slows down; ms of silence after which the connection counts as broken; ms until a refused connection is tried again

/** Position along a route line and the way it points there */
class Path {
  constructor(line) { this.p = line; this.s = [0]; for (let i = 1; i < line.length; i++) this.s.push(this.s[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); this.len = this.s.at(-1); }
  at(s) { s = Math.min(Math.max(s, 0), this.len); let a = 0, b = this.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; this.s[m] <= s ? (a = m) : (b = m); } const f = (s - this.s[a]) / (this.s[b] - this.s[a] || 1), p = this.p[a], q = this.p[b]; return { x: p[0] + (q[0] - p[0]) * f, y: p[1] + (q[1] - p[1]) * f, a: Math.atan2(q[1] - p[1], q[0] - p[0]) }; }
  /** Closest point. `near`: do not slip back from there or skip to a later pass of the same street; `h`: travel direction, which tells the two sides of a street apart */
  nearest(x, y, near = null, h = null) {
    let best = { c: 1e9, d: 1e9, s: 0 };
    for (let i = 1; i < this.p.length; i++) {
      const a = this.p[i - 1], b = this.p[i], ux = b[0] - a[0], uy = b[1] - a[1], l = ux * ux + uy * uy || 1, t = Math.min(Math.max(((x - a[0]) * ux + (y - a[1]) * uy) / l, 0), 1);
      const d = Math.hypot(x - a[0] - ux * t, y - a[1] - uy * t), s = this.s[i - 1] + Math.sqrt(l) * t, against = h != null && ux * Math.cos(h) + uy * Math.sin(h) < 0, c = d + (near == null ? 0 : s < near - 15 ? 40 : s > near + 900 ? 25 : 0) + (against ? 200 : 0);
      if (c < best.c) best = { c, d, s, against };
    }
    return best;
  }
}

export class Transit {
  constructor(data, geo, url) {
    this.data = data; this.geo = geo; this.url = (url || '').replace(/\/$/, ''); this.state = this.url ? 'connecting' : 'off'; this.v = new Map(); this.away = new Map(); /* those that a route of the map sends beyond its edge: only a ride in one of them asks for these */ this.updated = 0; this.cb = () => {};
    this.at = new Map(data.stops.filter((s) => s[0]).map((s) => [s[0], s])); this.routes = new Map(); const last = (r) => data.stops[r.stops.at(-1)]?.[1] || ''; for (const r of data.routes.map((r) => (r.b ? r : { ...r, b: last(r) }))) { const q = this.routes.get(r.ref) || { ref: r.ref, mini: !!r.mini, dirs: [] }; q.dirs.push({ ...r, paths: r.line.map((l) => new Path(l)) }); this.routes.set(r.ref, q); }
  }
  get list() { return [...this.routes.values()].sort((a, b) => a.mini - b.mini || a.ref - b.ref); }
  start() {
    if (!this.url) return; this.listen(); document.addEventListener('visibilitychange', () => {
      if (document.hidden) return this.hush(); if (Date.now() - this.updated > STALE) { this.v.clear(); if (this.state === 'live') this.state = 'connecting'; this.cb(); } this.listen();
    });
  }
  /** One connection while the map is looked at. It comes back by itself, not all maps at the same moment; where it is refused the map asks by itself for a while */
  listen(Socket = globalThis.WebSocket) {
    this.hush(); if (globalThis.document?.hidden) return; if (!Socket || Date.now() < (this.alone || 0)) return this.ask(); let met = false, ws; const over = () => { if (ws !== this.ws) return; this.hush(); if (!met) { this.alone = Date.now() + AGAIN; return this.ask(); } this.fail(); this.timer = setTimeout(() => this.listen(Socket), 1500 + Math.random() * 6000); };
    const deaf = () => { clearTimeout(this.timer); this.timer = setTimeout(over, DEAF); }; try { ws = this.ws = new Socket(`${this.url.replace(/^http/, 'ws')}/live`); } catch { met = false; this.ws = ws = null; return over(); } deaf();
    ws.onmessage = (e) => { if (ws !== this.ws) return; met = true; deaf(); let j = null; try { j = JSON.parse(e.data); } catch { /* not for us */ } if (j?.vehicles) this.take(j); else this.fail(); }; ws.onclose = over;
  }
  hush() { clearTimeout(this.timer); const ws = this.ws; this.ws = null; ws?.close(); }
  async ask() { const mine = (this.turn = {}); await this.poll(); if (mine !== this.turn || this.ws || document.hidden) return; clearTimeout(this.timer); this.timer = setTimeout(() => this.listen(), POLL); }
  async poll() {
    let j; try { const r = await fetch(`${this.url}/vehicles`, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); j = await r.json(); this.take(j); } catch { this.fail(); }
  }
  take(j) {
    const now = performance.now(), seen = new Set();
    for (const q of j.vehicles || []) { const [x, y] = this.geo.toBoard(q.lon, q.lat), route = this.routes.get(String(q.route)); if (!route) continue; if (!this.data.inside(x, y)) { if (q.id != null) this.beyond(q, x, y, now); continue; } const id = q.id ?? this.match(route.ref, q.dir, x, y, seen, now); seen.add(id); this.fix(id, route, x, y, q, now); }
    for (const id of this.v.keys()) if (!seen.has(id)) this.v.delete(id); for (const [id, o] of this.away) if (o.poll !== now) this.away.delete(id); this.updated = j.t || Date.now(); this.state = this.v.size ? 'live' : 'quiet'; this.cb();
  }
  /** No answer: the last positions stand for a minute, then they are taken off */
  fail() { this.state = this.updated && Date.now() - this.updated < STALE ? 'live' : 'error'; if (this.state === 'error') { this.v.clear(); this.away.clear(); } this.cb(); }
  beyond(q, x, y, now) { const o = this.away.get(q.id), same = o && o.x === x && o.y === y && o.head === (q.heading ?? null); this.away.set(q.id, { x, y, next: q.next, way: q.dir, head: q.heading ?? null, still: q.heading == null, seen: same ? o.seen : now, poll: now }); }
  /** The feed may not name vehicles; then the nearest one last seen on the same route and direction is taken to be the same */
  match(ref, dir, x, y, seen, now) { let best = null, d = 650; for (const v of this.v.values()) { if (v.ref !== ref || v.way !== dir || seen.has(v.id)) continue; const p = v.path ? v.path.at(v.s1) : { x: v.x1, y: v.y1 }, r = Math.hypot(p.x - x, p.y - y); if (r < d) { d = r; best = v.id; } } void now; return best ?? `${ref}#${(this.serial = (this.serial || 0) + 1)}`; }
  fix(id, route, x, y, q, now) {
    const o = this.v.get(id), head = q.heading ?? null; if (o && o.rx === x && o.ry === y && o.head === head) return; // TTC repeats a position until the vehicle reports again
    const cur = o ? this.place(o, now) : null, h = head != null ? ((90 - head + this.geo.bearing) * Math.PI) / 180 : null; let best = null;
    for (const d of route.dirs) for (const p of d.paths) { const n = p.nearest(x, y, o?.path === p ? o.s1 : null, h); n.c += o?.path && o.path !== p ? 12 : 0; if (!best || n.c < best.c - 2) best = { ...n, path: p, dir: d }; }
    const aside = head == null && best && (best.d > 12 || best.s < 1 || best.s > best.path.len - 1); // standing beside its line or past its end, as at a terminus: shown where it reports itself
    // On the bus parking there is no line to follow. One that stands there gets a free bay near its report: TTC gives the same spot for all of them
    const lot = onLot(x, y, 4) && (head == null || best?.d > 8), bay = lot && head == null ? berth(x, y, new Set([...this.v.values()].filter((q) => q.bay && q.id !== id).map((q) => q.bay.id))) : null;
    const on = best && best.d < 45 && !best.against && !aside && !lot, v = { id, ref: route.ref, mini: route.mini, dir: on || (aside && best.d < 45 && !o) ? best.dir : (o?.dir ?? route.dirs[0]), next: q.next, way: q.dir, rx: x, ry: y, head, seen: now, t0: now, live: true, still: head == null, stop: null, bay }; let far; // TTC gives no heading for a vehicle that stands
    if (v.still && !bay) { let m = NEAR; this.data.stops.forEach((s, i) => { const r = s[5].includes(route.ref) ? Math.hypot(s[3] - x, s[4] - y) : 1e9; if (r < m) { m = r; v.stop = i; } }); }
    let stop = 0; const wait = Math.max(POLL * 1.05, Math.min(o ? now - o.seen : 0, 36000)); // this vehicle's own time between reports
    if (on) {
      v.path = best.path; v.s1 = v.s0 = v.rep = best.s; const st = this.at.get(q.next), n = st && best.path.nearest(st[3], st[4], best.s); stop = n && n.d < 45 && n.s >= best.s - 15 ? n.s : best.path.len;
      if (cur) {
        const from = o.path === best.path ? cur.s : best.path.nearest(cur.x, cur.y, null, h).s, gap = best.s - from;
        if (gap > -250 && gap < 900) {
          const speed = o.path === best.path ? Math.min((best.s - o.rep) / ((now - o.seen) / 1000), TOP) : 0;
          v.s0 = from; v.s1 = Math.max(best.s, from); if (gap < 0 && speed > 1) v.s1 = Math.max(from, Math.min(best.s + (speed * wait * 0.7) / 1000, stop)); // drawn ahead of the real one: slow down, do not stop
        }
      }
      far = v.s1 - v.s0;
    } else { Object.assign(v, { x0: cur?.x ?? x, y0: cur?.y ?? y, x1: bay?.x ?? x, y1: bay?.y ?? y, h: bay ? Math.PI : h ?? cur?.a ?? (best?.d < 60 ? best.path.at(best.s).a : 0) }); far = Math.hypot(v.x1 - v.x0, v.y1 - v.y0); }
    // Glide for as long as this vehicle takes between reports, and never faster than traffic; bridge a late report by rolling on, at most to the next stop
    v.t1 = now + Math.max(wait, (far / TOP) * 1000); if (on) v.roll = v.still ? 0 : Math.min((far / (v.t1 - now)) * ROLL, Math.max(stop - v.s1, 0));
    this.v.set(id, v);
  }
  place(v, now) { const f = Math.min(Math.max((now - v.t0) / (v.t1 - v.t0), 0), 1); if (v.path) { const w = (v.s1 - v.s0) / (v.t1 - v.t0), s = v.s0 + (v.s1 - v.s0) * f + (now > v.t1 && v.roll > 0 ? v.roll * (1 - Math.exp((-w * (now - v.t1)) / v.roll)) : 0); return { ...v.path.at(s), s }; } return { x: v.x0 + (v.x1 - v.x0) * f, y: v.y0 + (v.y1 - v.y0) * f, a: v.h }; }
  /** Vehicles to draw now, with ground height */
  now(t, ground) { const out = []; for (const v of this.v.values()) { const p = this.place(v, t); out.push({ ...p, path: v.path, next: v.next, still: v.still, bay: v.bay, z: ground(p.x, p.y), id: v.id, ref: v.ref, mini: v.mini, dir: v.dir, stop: this.standing(v, t) ? v.stop : null }); } return out; }
  /** Reported as standing, and drawn as arrived */
  standing(v, t) { return v.still && (t >= v.t1 || (v.path ? v.s1 - v.s0 : Math.hypot(v.x1 - v.x0, v.y1 - v.y0)) < 5); }
  async arrivals(stop) { if (!this.url || !stop) return null; const r = await fetch(`${this.url}/stops/${encodeURIComponent(stop)}`, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error(r.status); return r.json(); }
}
