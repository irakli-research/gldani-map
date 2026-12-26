// What the dogs do all day: they wander and sniff, sit, lie down, scratch, watch the street and the buses, and play. They bark at night only, and seldom.
import { clamp } from '../util.js';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), rnd = (a = 0, b = 1) => a + Math.random() * (b - a), pick = (L) => { let v = Math.random() * L.reduce((a, q) => a + q[1], 0); for (const [n, w] of L) if ((v -= w) < 0) return n; return L[0][0]; };
/** What each of them likes: weights of quiet doings, and how ready it is to play */
const NATURE = {
  shepherd: { calm: { sit: 3, lie: 4, look: 2, wander: 1.5, sniff: 1, scratch: 0.5 }, voice: 0.8, play: 0.15, run: 4.4 }, street: { calm: { sit: 2, lie: 1, look: 2, wander: 2.5, sniff: 3, scratch: 1 }, voice: 0.8, play: 1, run: 4.6 },
  pied: { calm: { sit: 2, lie: 1, look: 1.5, wander: 3, sniff: 2, scratch: 0.6 }, voice: 1, play: 1, run: 4.5 }, fox: { calm: { sit: 2.5, lie: 1.5, look: 2, wander: 2.5, sniff: 2.5, scratch: 1 }, voice: 1.6, play: 0.7, run: 3.6 },
};

export class Pack {
  /** dogs: [{ b, body }]; area: ring the dogs keep to; posts: [x, y, r] things in the way; bend: where they pass from one part of it to the other; lap: the round of a chase */
  constructor(dogs, area, posts, bend, lap) { Object.assign(this, { dogs, area, posts, bend, lap }); this.next = 5; this.game = null; this.bus = 0; this.night = false; this.hush = rnd(20, 70); for (const g of dogs) { g.n = NATURE[g.b.id]; g.act = null; g.barks = 0; g.say = 0; } }
  /** Nearest edge: how far, and which way is inwards */
  edge(x, y) { const R = this.area, E = { d: 1e9 }; let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, ay] = R[i], [bx, by] = R[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; const ux = bx - ax, uy = by - ay, t = clamp(((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy)), px = x - ax - ux * t, py = y - ay - uy * t, d = Math.hypot(px, py); if (d < E.d) Object.assign(E, { d, x: px / (d || 1), y: py / (d || 1) }); } if (!c) { E.x = -E.x; E.y = -E.y; } E.in = c; return E; }
  inside(x, y, m = 0) { const e = this.edge(x, y); return e.in && e.d >= m; }
  free(x, y, m = 0.5) { return this.inside(x, y, m) && this.posts.every(([a, b, r]) => Math.hypot(x - a, y - b) > r + m); }
  spot(me, near, far = 1e9) { const R = this.area, xs = R.map((p) => p[0]), ys = R.map((p) => p[1]); for (let i = 0; i < 60; i++) { const x = rnd(Math.min(...xs), Math.max(...xs)), y = rnd(Math.min(...ys), Math.max(...ys)); if (!this.free(x, y, 0.55)) continue; if (this.dogs.some((g) => g !== me && Math.hypot(g.body.x - x, g.body.y - y) < 1.4)) continue; const d = near ? Math.hypot(near.x - x, near.y - y) : 0; if (d < far) return { x, y }; } return { x: this.bend[0], y: this.bend[1] }; }
  /** Is the straight way to a place inside the area? */
  clear(ax, ay, bx, by) { for (let i = 1; i < 8; i++) if (!this.inside(ax + ((bx - ax) * i) / 8, ay + ((by - ay) * i) / 8)) return false; return true; }

  /** Bark n times, if it is night and the last bark is long past; the sound is made by whoever listens on `heard` */
  bark(g, n = 1) { if (!this.night || this.hush > 0) return; this.hush = rnd(100, 300); g.barks = Math.max(g.barks, n); g.gap ||= 0.01; }
  speak(g, dt) { const W = g.body.want; g.say = Math.max(g.say - dt, 0); if (g.barks > 0 && (g.gap -= dt) <= 0) { g.barks--; g.gap = g.barks ? rnd(0.3, 0.52) / Math.sqrt(g.b.voice) : 0; g.say = 0.15 / Math.sqrt(g.b.voice); g.body.kick = 1; this.heard?.(g); } W.jaw = g.say > 0 ? 0.58 : 0; }

  /** Heads for a place; true once there */
  go(g, x, y, speed, stop = 0.45) {
    const B = g.body, W = B.want; if (this.edge(B.x, B.y).in && !this.clear(B.x, B.y, x, y)) { [x, y] = this.bend; stop = 0; } const dx = x - B.x, dy = y - B.y, D = Math.hypot(dx, dy) || 1e-3; if (D < stop) { W.v = 0; W.turn = 0; return true; } let ux = dx / D, uy = dy / D; const see = 0.8 + B.v * 0.55, push = (a, b, r, k) => { const px = a - B.x, py = b - B.y, f = px * ux + py * uy, s = px * uy - py * ux, l = Math.hypot(px, py); if (f < -0.1 || f > see + r || Math.abs(s) > r + 0.5 || l > D + r) return; const w = k * (1 - Math.abs(s) / (r + 0.5)) * (1.15 - f / (see + r)), q = s >= 0 ? 1 : -1; ux += -uy * q * w; uy += ux * q * w; };
    for (const [a, b, r] of this.posts) push(a, b, r, 1.5); for (const o of this.dogs) if (o !== g && o !== g.act?.prey) push(o.body.x, o.body.y, 0.42 * o.b.s, 1.1); const ah = Math.min(see, D), hx = B.x + Math.cos(B.a) * ah, hy = B.y + Math.sin(B.a) * ah; const E = this.edge(hx, hy); if (!E.in || E.d < 0.25) { const k = E.in ? 0.5 : 0.9; ux += E.x * k; uy += E.y * k; }
    const e = wrap(Math.atan2(uy, ux) - B.a), sharp = Math.abs(e), slow = clamp(D / (speed * 0.45 + 0.2)); W.turn = clamp(e * 5, -1, 1) * (speed > 2.5 ? 4.6 : 3.2); W.v = sharp > 1.5 ? (B.v > 1 ? 0.7 : 0.25) : speed * (1 - 0.6 * clamp(sharp / 1.5)) * Math.max(slow, 0.25); return false;
  }
  face(g, x, y) { const B = g.body, e = wrap(Math.atan2(y - B.y, x - B.x) - B.a); B.want.v = 0; B.want.turn = Math.abs(e) > 0.18 ? clamp(e * 4, -2.6, 2.6) : 0; return Math.abs(e) < 0.3; }
  /** Head towards a point at height h over the ground */
  look(g, x, y, h, k = 1) { const B = g.body, W = B.want, H = B.J.head, z = H ? H[2] : 0.5; W.yaw = clamp(wrap(Math.atan2(y - B.y, x - B.x) - B.a), -1.45, 1.45) * k; W.head = clamp(Math.atan2(h - z, Math.max(Math.hypot(x - B.x, y - B.y), 0.4)), -0.7, 0.75) * k; }
  calmly(g) { Object.assign(g.body.want, { v: 0, turn: 0, sit: 0, lie: 0, bow: 0, neck: 0.72, head: 0, yaw: 0, roll: 0, tail: g.b.id === 'fox' ? 0.8 : 0.4, wag: 0.12, ears: 0, scratch: 0, tongue: g.tired > 0 ? 1 : 0 }); }

  begin(g, name, o = {}) { g.act = { name, t: 0, until: { sit: rnd(7, 16), lie: rnd(14, 34), look: rnd(2.5, 6), wander: 14, sniff: rnd(6, 12), scratch: rnd(3, 5), bark: rnd(2.5, 4), greet: 5 }[name] ?? 99, ...o }; }
  /** A quiet doing, one step of it */
  quiet(g, dt, eye) {
    const A = g.act, B = g.body, W = B.want; this.calmly(g); A.t += dt; const gaze = () => { if (!A.eyeT || (A.eyeT -= dt) <= 0) { A.eyeT = rnd(1.2, 4); const near = eye && Math.hypot(eye[0] - B.x, eye[1] - B.y) < 16; A.gaze = near && Math.random() < 0.45 ? 'eye' : Math.random() < 0.4 ? pick(this.dogs.filter((o) => o !== g).map((o) => [o, 1])) : { a: B.a + rnd(-1.1, 1.1), h: rnd(0.1, 0.9) }; A.tilt = Math.random() < 0.25 && A.gaze === 'eye' ? rnd(0.18, 0.35) * (Math.random() < 0.5 ? -1 : 1) : 0; } const q = A.gaze; if (q === 'eye') { this.look(g, eye[0], eye[1], eye[2]); W.ears = 1; W.roll = A.tilt; W.wag = 0.5; } else if (q.body) this.look(g, q.body.x, q.body.y, 0.5 * q.b.s); else this.look(g, B.x + Math.cos(q.a) * 9, B.y + Math.sin(q.a) * 9, q.h); };
    if (A.name === 'sit') { W.sit = 1; W.neck = 0.95; gaze(); W.wag *= 0.6; } else if (A.name === 'lie') { W.lie = 1; W.neck = 0.75; if ((A.t % 13) > 7 && !g.tired) { W.neck = 0.02; W.head = -0.12; W.yaw = 0.15; W.ears = -0.3; W.wag = 0; } else gaze(); } else if (A.name === 'look') { if (A.at) { this.look(g, ...A.at, 1.4); W.neck = 0.85; W.ears = 1; } else gaze(); }
    else if (A.name === 'wander') { A.to ||= this.spot(g); W.neck = 0.6; W.tail = 0.6; W.wag = 0.3; if (this.go(g, A.to.x, A.to.y, A.trot ??= Math.random() < 0.3 ? 1.9 : rnd(0.75, 1.05))) A.t = 99; } else if (A.name === 'sniff') { A.to ||= this.spot(g, B, 3.2); W.neck = -0.72 + Math.sin(A.t * 2.3) * 0.05; W.head = -0.95; W.yaw = Math.sin(A.t * 1.7) * 0.35; W.wag = 0.25; W.tail = 0.5; if (this.go(g, A.to.x, A.to.y, 0.5, 0.3) && Math.random() < dt * 0.9) A.to = this.spot(g, B, 2.6); }
    else if (A.name === 'scratch') { W.sit = 1; W.neck = 0.85; W.roll = -0.4; W.yaw = -0.3; W.scratch = A.t > 0.9 && A.t < A.until - 0.8 ? 1 : 0; W.ears = -0.4; } else if (A.name === 'bark') { const to = A.at || [B.x + Math.cos(A.a ??= B.a + rnd(-0.8, 0.8)) * 9, B.y + Math.sin(A.a) * 9]; const ok = this.face(g, ...to); this.look(g, to[0], to[1], 1); W.neck = 0.85; W.ears = 1; W.tail = 0.95; W.wag = 0.3; if (ok && !A.done) { A.done = true; this.bark(g, 2 + Math.floor(rnd(0, 3))); } }
    else if (A.name === 'greet' && eye) { this.face(g, eye[0], eye[1]); this.look(g, eye[0], eye[1], Math.min(eye[2], 2.5)); W.ears = 1; W.tail = 1; W.wag = 1; if (A.t > 0.5 && !A.done) { A.done = true; this.bark(g, 2); } if (A.t > 2) { W.sit = 1; W.roll = 0.32; } }
    if (A.t > A.until) g.act = null;
  }

  /** A game: come close, bow, chase, change places, rest */
  play(dt) {
    const G = this.game, { a, b } = G; G.t += dt; for (const g of [a, b]) { this.calmly(g); Object.assign(g.body.want, { tail: 0.9, wag: 0.8, ears: 0.6 }); } const A = a.body, B = b.body;
    if (G.phase === 'come') { const near = this.go(a, B.x + Math.cos(B.a) * 1.5, B.y + Math.sin(B.a) * 1.5, 2, 0.5) || dist(A, B) < 1.5; this.face(b, A.x, A.y); this.look(b, A.x, A.y, 0.5); if (near || G.t > 7) { G.phase = 'bow'; G.t = 0; } }
    else if (G.phase === 'bow') { this.face(a, B.x, B.y); this.look(a, B.x, B.y, 0.5); this.face(b, A.x, A.y); this.look(b, A.x, A.y, 0.35); if (G.t > 0.35) A.want.bow = 1; A.want.wag = 1; if (G.t > 0.8 && !G.said) { G.said = true; this.bark(a, 2); } if (G.t > 1.3 && G.t < 2.1) B.want.bow = 1; if (G.t > 2.3) { G.phase = 'chase'; G.t = 0; G.said = false; G.i = 0; G.way = Math.random() < 0.5 ? 1 : -1; G.ph = this.lap.reduce((q, p, i) => (Math.hypot(p[0] - A.x, p[1] - A.y) < Math.hypot(this.lap[q][0] - A.x, this.lap[q][1] - A.y) ? i : q), 0); G.rounds--; G.for = rnd(5, 9); } }
    else if (G.phase === 'chase') {
      const n = this.lap.length, at = () => this.lap[((G.ph % n) + n) % n]; let [x, y] = at(); if (Math.hypot(x - A.x, y - A.y) < 1.5) { G.ph += G.way; [x, y] = at(); if (Math.random() < 0.05) G.way *= -1; } const gap = dist(A, B); this.go(a, x, y, a.n.run * clamp(1.25 - gap * 0.11, 0.62, 1), 0.2); b.act = { prey: a }; this.go(b, A.x - Math.cos(A.a) * 0.7, A.y - Math.sin(A.a) * 0.7, b.n.run * 1.05, 0.55); b.act = null; for (const g of [a, b]) Object.assign(g.body.want, { neck: 0.42, tail: 0.75, ears: -0.35, tongue: 0.6 }); this.look(b, A.x, A.y, 0.5, 0.8); if (Math.random() < dt * 0.2) this.bark(b, 1);
      if (G.t > G.for || gap > 9) { if (G.rounds > 0) { G.a = b; G.b = a; G.phase = 'bow'; G.t = 0; } else G.phase = 'over'; }
    } else { for (const g of [a, b]) { g.tired = rnd(14, 24); this.begin(g, Math.random() < 0.6 ? 'lie' : 'sit'); } this.game = null; this.next = rnd(10, 22); }
  }
  /** eye: the camera; cars: passing buses; hour: in Tbilisi */
  step(dt, eye, cars = [], hour = 14) {
    this.night = hour >= 22 || hour < 6; this.hush -= dt; const now = () => this.night && this.hush < 0 && !this.dogs.some((g) => g.act?.name === 'bark'), one = () => pick(this.dogs.filter((o) => o !== this.game?.a && o !== this.game?.b).map((o) => [o, o.n.voice]));
    if (this.game) this.play(dt); else if ((this.next -= dt) < 0) { const L = this.dogs.filter((g) => !(g.tired > 6)); const a = pick(L.map((g) => [g, g.n.play])), b = pick(L.filter((g) => g !== a).map((g) => [g, g.n.play])); if (a && b) { a.act = b.act = null; this.game = { a, b, phase: 'come', t: 0, rounds: 2 }; } }
    this.bus -= dt; if (this.bus < 0) for (const v of cars) if (Math.hypot(v.x - this.bend[0], v.y - this.bend[1]) < 17) { this.bus = rnd(25, 60); this.begin(one(), now() ? 'bark' : 'look', { at: [v.x, v.y] }); break; }
    if (now()) this.begin(one(), 'bark');
    for (const g of this.dogs) { g.tired = Math.max((g.tired || 0) - dt, 0); if (g !== this.game?.a && g !== this.game?.b) { if (!g.act) this.begin(g, pick(Object.entries(g.n.calm))); this.quiet(g, dt, eye); } this.speak(g, dt); g.body.step(dt); }
    // bodies do not pass through each other, posts or the edge
    const move = (B, x, y) => { B.x += x; B.y += y; }; for (const g of this.dogs) { const B = g.body; for (const o of this.dogs) if (o !== g) { const C = o.body, d = dist(B, C), m = 0.36 * (g.b.s + o.b.s); if (d < m && d > 1e-3) { const k = ((m - d) / d) * Math.min(dt * 6, 0.5); move(B, (B.x - C.x) * k, (B.y - C.y) * k); } } for (const [x, y, r] of this.posts) { const d = Math.hypot(B.x - x, B.y - y), m = r + 0.24 * g.b.s; if (d < m && d > 1e-3) move(B, ((B.x - x) / d) * (m - d) * 0.4, ((B.y - y) / d) * (m - d) * 0.4); } const E = this.edge(B.x, B.y); if (!E.in) move(B, E.x * dt * 1.5, E.y * dt * 1.5); }
  }
}
