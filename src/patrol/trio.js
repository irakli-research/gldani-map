// Three men in black at a corner: they stand about and talk, and now and then stop a man who passes by. One asks for his papers, one writes his details down,
// one searches him and takes his photo with a phone, then he may go. Everything is made up. This file knows what happens, patrol.js draws it.
import { Town } from '../crowd/town.js';
import { HOP } from '../crowd/walks.js';
import { clamp } from '../util.js';
import { LINES } from './text.js';

/** Where they stand, and where whoever is stopped has to stand: the southern pavement of Jabidze Street by the corner of Vekua Street, behind the kiosk */
export const SPOT = [314.1, 395.1], HOME = [[313.15, 393.0], [315.0, 392.9], [314.05, 391.55]], DUTY = [[313.3, 393.95], [314.95, 393.8], [314.15, 393.05]], REACH = [314.1, 394.42];
/** The movements they need: recording and what the arms do instead */
const o = { wide: 0.17 };
export const MOVES = { walk0: ['slow', o], wait: ['stand', o], back: ['wait', { arms: 'back', stoop: -0.2 }], hips: ['rest', { arms: 'hips', stoop: -0.05 }], talk: ['talk', o], listen: ['answer', o], take: ['stand', { ...o, arms: 'offer' }], write: ['wait', { arms: 'write', stoop: -0.1 }], snap: ['stand', { ...o, arms: 'snap' }], pat: ['stand', { arms: 'pat' }], low: ['stand', { arms: 'low', stoop: 0.3 }] };
const REST = ['back', 'hips', 'listen', 'wait'], FAR = 60, NEAR = 55, LETTERS = 24, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // metres from which somebody is led past, and the longest way he may have; letters a second

/** The way from a stretch (left at its end in direction dir) to the stretch `to`: { list: [{ w, dir }], len }, or null */
export function route(W, w, s, dir, to, most = 170) {
  const first = dir > 0 ? w.b : w.a, D = new Map([[first, { len: dir > 0 ? w.len - s : s, list: [] }]]), done = new Set([w]); let best = null;
  for (;;) {
    let n = -1, d = most; for (const [k, q] of D) if (!q.done && q.len < d) { d = q.len; n = k; } if (n < 0) return best; const q = D.get(n); q.done = true;
    for (const v of W.nodes[n].ways) { if (done.has(v) || v.k === HOP) continue; const e = { w: v, dir: v.a === n ? 1 : -1 }, len = q.len + v.len, end = v.a === n ? v.b : v.a, list = [...q.list, e]; if (v === to) return { list, len: q.len }; if (!D.has(end) || D.get(end).len > len) D.set(end, { len, list }); }
  }
}

export class Trio {
  /** cast: the moves of the three bodies, { 0: { moves }, 1: ..., 2: ... } */
  constructor(cast, rnd = Math.random) {
    this.rnd = rnd; this.cast = cast; this.men = HOME.map(([x, y], i) => ({ id: i, body: i, x, y, a: Math.PI / 2, v: 0, size: 1, f: rnd(), mix: 1, move: 'wait', goal: HOME[i], face: Math.PI / 2 }));
    this.rest = 4; this.chat = 0; this.said = null; this.told = {}; this.flash = 0; this.n = 0; this.who = null; this.lead = (p, dt) => this.led(p, dt); this.t = 0;
  }
  play(p, name, rate, dt) { Town.prototype.play.call(this, p, name, rate, dt); }
  face(p, a, dt, v = 3.2) { p.a = turn(p.a + clamp(turn(a - p.a), -v * dt, v * dt)); }
  /** Says one of the lines of a kind, never the same twice in a row. ms is counted from here */
  say(i, kind) { const L = LINES[kind]; let k = Math.floor(this.rnd() * L.length); if (k === this.told[kind]) k = (k + 1) % L.length; this.told[kind] = k; const line = L[k]; this.said = { man: this.men[i], line, kind, t: this.t, till: this.t + Math.max(line[0].length, line[1].length) / LETTERS + 1.9 }; return this.said.till - this.t; }
  /** How many letters of a line are out by now */
  letters() { return Math.floor((this.t - this.said.t) * LETTERS); }

  // ---- one stop
  /** Is there a man on his way past, near enough to be spoken to? */
  passer(T) {
    const q = this.at(T); if (!q) return null; for (const p of T.list) { if (p.act !== 'walk' || p.w !== q.w || p.checked || p.brolly || p.mate || !T.cast[p.body]?.man) continue; const d = (q.s - p.s) * p.dir; if (d > 1.2 && d < 5.5) return p; } return null;
  }
  at(T) { if (this.net !== T.W) { this.net = T.W; this.here = T.W.near(...SPOT, 6); } return this.here; }
  /** Sees to it that somebody comes by: a man who walks nearby anyway takes the way along this corner, and when the streets are empty one comes out of a door */
  call(T, door) {
    const { w, s } = this.at(T) || {}; if (!w) return false; const way = (v, q, dir) => (v === w ? ((s - q) * dir > 2 ? { list: null, len: Math.abs(s - q) } : null) : route(T.W, v, q, dir, w));
    const L = T.list.filter((p) => p.act === 'walk' && !p.route && !p.checked && !p.brolly && !p.mate && T.cast[p.body]?.man && Math.hypot(p.x - SPOT[0], p.y - SPOT[1]) < FAR).sort((a, b) => Math.hypot(a.x - SPOT[0], a.y - SPOT[1]) - Math.hypot(b.x - SPOT[0], b.y - SPOT[1]));
    for (const p of L.slice(0, 5)) { if (p.next) continue; const r = way(p.w, p.s, p.dir); if (!r || r.len > NEAR) continue; p.route = r.list; p.home = null; return true; }
    if (!door) return false; const E = T.eye || { x: 1e9, y: 1e9 }, D = T.doors.filter((d) => { const l = Math.hypot(d.x - SPOT[0], d.y - SPOT[1]); return l > 14 && l < 90 && Math.hypot(d.x - E.x, d.y - E.y) > 12; });
    D.sort((a, b) => Math.hypot(a.x - SPOT[0], a.y - SPOT[1]) - Math.hypot(b.x - SPOT[0], b.y - SPOT[1])); for (let k = 0; k < 6 && D.length; k++) { const d = D.splice(Math.floor(this.rnd() * Math.min(D.length, 5)), 1)[0], [r, dir] = [1, -1].map((e) => [way(d.w, d.s, e), e]).filter(([q]) => q).sort((a, b) => a[0].len - b[0].len)[0] || []; if (!r) continue; const b = T.who((c) => c.man); if (!b) return false; const p = T.add(b, d.x, d.y, d.a, { act: 'go', to: [d.w.at(d.s)], then: { w: d.w, s: d.s, dir, route: r.list } }); p.v = 0.3; p.brolly = false; p.gait = 'walk0'; return true; }
    return false;
  }
  begin(p) { this.who = p; Object.assign(p, { act: 'led', lead: this.lead, checked: true, route: null, next: null, pass: false, home: null }); this.civ = { move: 'wait', there: false, late: 0 }; this.act = this.stop(); this.wait = 0; this.n++; }
  /** What happens, step by step; what is yielded is how many seconds it takes. The order: papers, notes, search, photo, and off he goes */
  *stop() {
    const [A, B, C] = this.men, civ = this.civ; A.goal = DUTY[0]; A.move = 'talk'; for (const m of this.men) m.look = this.who; B.move = C.move = 'back'; yield this.say(0, 'stop'); while (!civ.there) yield 0.2; B.goal = DUTY[1]; C.goal = DUTY[2];
    yield this.say(0, 'check'); const s = this.say(0, 'id'); yield 0.9; civ.move = 'offer'; A.move = 'take'; civ.card = 1; yield Math.max(s - 0.9, 1.4); civ.card = 0; A.card = 1; civ.move = 'wait'; yield 0.8;
    B.move = 'write'; A.move = 'wait'; yield this.say(1, 'write'); yield 2.6; A.card = 0; B.move = 'hips';
    C.goal = REACH; C.move = 'wait'; const q = this.say(2, 'search'); yield 1.1; civ.move = 'out'; yield Math.max(q - 1.1, 1); for (let i = 0; i < 5; i++) { C.move = i % 2 ? 'low' : 'pat'; yield 0.95; } civ.move = 'wait'; C.move = 'wait'; C.goal = DUTY[2]; yield 1.7;
    C.move = 'snap'; yield this.say(2, 'photo') * 0.8; this.flash = 1; yield 1.5; C.move = 'back'; A.move = 'talk'; yield this.say(0, 'free') * 0.6;
  }
  /** Lets him go: he walks on along his way from where he stands */
  end(T) {
    const p = this.who; this.who = this.act = null; for (const m of this.men) { m.goal = HOME[m.id]; m.look = null; m.card = 0; m.move = 'wait'; } this.chat = 0; this.rest = 8 + this.rnd() * 10; this.empty = 0; if (!p || p.gone || p.act !== 'led') return;
    let b = 1e9; for (let s = 0; s <= p.w.len; s += 0.25) { const q = p.w.at(s), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < b) { b = d; p.s = s; } } Object.assign(p, { act: 'walk', lead: null, lat: 0 }); void T;
  }
  /** Moves whoever is stopped: called by the town in his turn */
  led(p, dt) {
    const c = this.civ, T = this.town, d = Math.hypot(SPOT[0] - p.x, SPOT[1] - p.y); if (!c.there && d > 0.14 && (c.late += dt) < 12) { const g = this.town.cast[p.body].moves[p.gait]; T.steer(p, ...SPOT, Math.min(g.speed * p.size, 0.25 + d * 0.9), dt); T.play(p, p.gait, Math.max(p.v, 0.2) / (g.speed * p.size), dt); return; }
    c.there = true; p.v = 0; const m = this.men[this.said?.kind === 'write' ? 1 : this.said?.kind === 'photo' || this.said?.kind === 'search' ? 2 : 0]; this.face(p, Math.atan2(m.y - p.y, m.x - p.x), dt); T.play(p, c.move, 1, dt);
  }

  step(dt, T) {
    this.t += dt; this.town = T; this.flash = Math.max(this.flash - dt * 5, 0); if (this.said && this.t > this.said.till) this.said = null;
    if (this.who && (this.who.gone || this.who.act !== 'led' || !T.list.includes(this.who))) { this.said = null; this.who = null; this.end(T); }
    if (this.act) { this.wait -= dt; while (this.act && this.wait <= 0) { const r = this.act.next(); if (r.done) this.end(T); else this.wait += Math.max(r.value, 0.02); } }
    else if ((this.rest -= dt) <= 0) { const p = this.passer(T); if (p) this.begin(p); else if ((this.ask = (this.ask ?? 0) - dt) <= 0) { this.ask = 2; this.empty = (this.empty || 0) + 2; if (this.call(T, this.empty > 4)) { this.ask = 25; this.empty = 0; } } }
    if (!this.act && (this.chat -= dt) <= 0) this.idle(); for (const m of this.men) this.man(m, dt, T);
  }
  /** Between two stops: they talk among themselves, or look at the street */
  idle() {
    const r = this.rnd, { men } = this; this.chat = 6 + r() * 9; const talk = r() < 0.68, k = Math.floor(r() * 3), used = new Set(); for (const m of men) { let v; do v = REST[Math.floor(r() * REST.length)]; while (used.has(v)); used.add(v); m.move = v; const o = men[m === men[k] ? (k + 1 + Math.floor(r() * 2)) % 3 : k]; m.face = talk ? Math.atan2(HOME[o.id][1] - HOME[m.id][1], HOME[o.id][0] - HOME[m.id][0]) : Math.PI / 2 + (r() - 0.5) * 1.5; } if (talk) men[k].move = 'talk';
  }
  man(m, dt, T) {
    const [x, y] = m.goal, d = Math.hypot(x - m.x, y - m.y); m.going = d > (m.going ? 0.07 : 0.2); if (m.going) { const g = this.cast[m.body].moves.walk0; T.steer(m, x, y, Math.min(g.speed, 0.2 + d * 1.4), dt); this.play(m, 'walk0', clamp(m.v, 0.25, 2) / g.speed, dt); return; }
    m.v = 0; this.face(m, m.look ? Math.atan2(m.look.y - m.y, m.look.x - m.x) : m.face, dt); this.play(m, m.move, 1, dt);
  }
}
