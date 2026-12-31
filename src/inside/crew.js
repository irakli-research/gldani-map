// People behind the glass: those who sell, bake, choose and sit at the tables. They are made up. Each goes round a few places of the room (place.js) and does
// something at each. The bodies are those of the passers-by (src/crowd), in light clothes for those who work there, with movements for work and with the light of the room.
import { loadCrowd } from '../data.js';
import { Body } from '../crowd/body.js';
import { looks } from '../crowd/crowd.js';
import { Town, lively } from '../crowd/town.js';
import { COLD, WARM, moves } from '../crowd/who.js';
import { pic as file } from '../gfx/common.js';
import { clamp, hash } from '../util.js';
import { INDOOR, LATE } from './look.js';

const STAFF = ['w8', 'w6', 'w1'], GUESTS = { cold: { A: 'c4', B: 'c5' }, warm: { A: 'w2', B: 'w5' } };
/** At Madart those who sell wear yellow and a brown apron, those who bake white with a white cap and a pale apron, those in the workshop upstairs dark blue */
const DRESS = { staff: { top: ['#d9a22b', '#cf9a2a'], low: ['#17191d', '#22252b'], bag: '#1d1a19' }, baker: { hair: ['#e9e8e3'], top: ['#e6e5e0', '#dcdbd5'], low: ['#3a3d40', '#dcdbd5', '#22252b'], bag: '#cfcbc0' }, blue: { top: ['#24375f', '#1f2f52'], low: ['#1f2b47', '#22252b'], bag: '#24375f' },
  // the supermarkets, each chain in its colour
  green: { top: ['#2f7d4c', '#2a7045'], low: ['#1b1d21', '#22252b'], bag: '#24613c' }, royal: { top: ['#2a4fa8', '#264899'], low: ['#1b1d21', '#23262d'], bag: '#22408a' }, red: { top: ['#b92a34', '#a8262f'], low: ['#1b1d21', '#22252b'], bag: '#8e1f28' }, wine: { top: ['#5d1f42', '#521b3a'], low: ['#17181b', '#1f2125'], bag: '#17181b' } };
const at = (h, [a, b]) => h >= a && h < b;
export const work = (w) => ({ ...moves(w), till: ['stand', { stoop: 0.05, swing: ['till', 'tillup', 9, 0.4] }], serve: ['stand', { stoop: 0.10, swing: ['near', 'reach', 2, 0, 'R'] }], knead: ['stand', { stoop: 0.14, swing: ['dough', 'doughfar', 5, 0.12] }] });

export class Crew {
  /** u: the uniforms of look.js that say where the rooms are and how bright */
  constructor(w, u) { this.w = w; this.e = w.e; this.u = u; this.cast = {}; this.bodies = {}; this.list = []; this.rnd = Math.random; this.near = 1e9; }
  /** Fetches the bodies: those who work first, then guests in the clothes of the season */
  async load(season) {
    if (this.going) return this.going; const run = (async () => {
      const want = [...STAFF, ...Object.values(GUESTS[season])], m = await this.w.crowd.moving(), files = {};
      for (const id of want) { if (this.bodies[id]) continue; const set = id[0] === 'c' ? 'cold' : 'warm', M = await (files[set] ??= loadCrowd(set)), pic = await this.e.picture(file(`crowd-${id}`)); if (this.gone) { pic.dispose(); return; } const w = (set === 'cold' ? COLD : WARM)[id], B = new Body(this.e, M[id], pic, m, STAFF.includes(id) ? work(w) : moves(w), { light: INDOOR, u: this.u, order: LATE + 3 }); B.w = w; B.clear(); B.send(); this.bodies[id] = B; this.cast[id] = { moves: B.moves }; do await new Promise((r) => setTimeout(r, 30)); while (!this.e.quiet && !this.gone); if (this.gone) return; }
      for (const id in this.bodies) if (!want.includes(id)) { this.bodies[id].dispose(); delete this.bodies[id]; delete this.cast[id]; } this.season = season; this.stamp = null; this.e.dirty = true;
    })(); this.going = run; run.catch(() => { this.wait = performance.now() + 20000; }).finally(() => { this.going = null; }); return run;
  }
  dispose() { this.gone = true; for (const id in this.bodies) this.bodies[id].dispose(); this.bodies = {}; this.list = []; }
  hide() { if (!this.list.length && !this.shown) return; this.shown = false; this.list = []; this.stamp = null; for (const id in this.bodies) { this.bodies[id].clear(); this.bodies[id].send(); } this.near = 1e9; }
  /** Who is there at this hour in these rooms: [{ room, place: { x, y, z, a } of the model, zero, hours }] */
  fill(rooms, h) {
    this.list = []; rooms.forEach(({ key, room, place, zero, hours }) => {
      const c = Math.cos(place.a), s = Math.sin(place.a), G = room.crew.filter((q) => q[0] === 'guest').length, most = at(h, hours) ? Math.round(G * Math.min(lively(h) * 1.05, 1)) : 0; let g = 0;
      room.crew.forEach(([kind, body, stops], i) => {
        if (kind === 'guest' ? ++g > most : !at(h, kind === 'staff' || room.hall ? [hours[0] - 0.4, hours[1] + 0.3] : [room.lit[0] + 0.2, room.lit[1] - 0.6])) return; const id = GUESTS[this.season][body] || body, B = this.bodies[id]; if (!B) return;
        const n = key * 100 + i, look = looks({ ...B.w, ...(DRESS[kind] && { ...DRESS[kind], bag: [DRESS[kind].bag] }) }, 31 + n * 7); look[19] = DRESS[kind] ? 0 : 255; const S = stops.map(([x, y, a, move, sec]) => ({ x: place.x + x * c - y * s, y: place.y + x * s + y * c, a: a + place.a, move, sec })), k = Math.floor(hash(n * 3.3) * S.length), o = S[k];
        this.list.push({ id: n, body: id, x: o.x, y: o.y, z: place.z + room.z0 - zero + 0.012 + (o.move.startsWith('sit') ? 0.015 : 0), a: o.a, S, at: k, left: o.sec * hash(n * 5.1 + h), size: 0.97 + 0.06 * hash(n), look, v: 0, f: hash(n * 9.1), mix: 1 });
      });
    });
  }
  next(p) { p.at = (p.at + 1) % p.S.length; p.left = p.S[p.at].sec * (0.8 + 0.4 * this.rnd()); p.there = false; }
  step(dt) {
    for (const p of this.list) { const o = p.S[p.at], M = this.cast[p.body].moves, d = Math.hypot(o.x - p.x, o.y - p.y); if (!o.sec && d < 0.3) { this.next(p); continue; } if (d > 0.12 && !p.there) { const W = M.walk1 || M.walk0, v = Math.min(W.speed * p.size * 0.72, 0.35 + d); Town.prototype.steer.call(this, p, o.x, o.y, v, dt); Town.prototype.play.call(this, p, M.walk1 ? 'walk1' : 'walk0', Math.max(p.v, 0.2) / (W.speed * p.size), dt); if ((p.late = (p.late || 0) + dt) > 30) { p.x = o.x; p.y = o.y; } continue; }
      if (!p.there) { p.there = true; p.v = 0; p.late = 0; } const t = Math.atan2(Math.sin(o.a - p.a), Math.cos(o.a - p.a)); p.a += clamp(t, -3 * dt, 3 * dt); Town.prototype.play.call(this, p, M[o.move] ? o.move : 'wait', 1, dt); if (p.S.length > 1 && (p.left -= dt) <= 0) this.next(p); }
  }
  /** rooms: those that are on show */
  update(rooms, h, season, dt) {
    if ((!this.season || this.season !== season) && !this.going && performance.now() > (this.wait || 0)) this.load(season).catch(() => 0); if (!this.season) return; const stamp = `${rooms.map((r) => r.key)}|${this.season}|${Math.floor(h * 2)}`; if (stamp !== this.stamp) { const jump = this.stamp == null || Math.abs(h - this.h) > 0.7 || rooms.length !== this.rooms; if (jump) this.fill(rooms, h); else { const old = new Map(this.list.map((p) => [p.id, p])); this.fill(rooms, h); this.list = this.list.map((p) => old.get(p.id) || p); } this.rooms = rooms.length; this.stamp = stamp; } this.h = h;
    for (let q = dt; q > 1e-4; q -= 0.1) this.step(Math.min(q, 0.1)); const { bodies } = this, [ex, ey, ez] = this.w.eye, big = [6, 9, 14][Math.min(this.e.level | 0, 2)]; for (const id in bodies) bodies[id].clear(); let near = 1e9;
    for (const p of this.list) { if (p.m0 == null) Town.prototype.play.call(this, p, p.S[p.at].move, 0, 0); const D = Math.hypot(p.x - ex, p.y - ey, p.z + 1 - ez), l = D < big ? 0 : D < 60 ? 1 : 2; if (D < near) near = D; bodies[p.body].put(l, p.x, p.y, p.z, p.a - Math.PI / 2, l === 2 && p.k > 0.5 ? p.m1 : p.m0, p.m1, p.k, p.size, p.look); }
    for (const id in bodies) bodies[id].send(); this.near = near; this.shown = true;
  }
}
