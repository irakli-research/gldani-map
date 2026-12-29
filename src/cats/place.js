// Where the cats go: the lane, the garden, the deck and the room behind it. What stands in the way, how high the ground is,
// the ways from one spot to another, and the places a cat likes.
import { clamp, smooth } from '../util.js';
import { TRACK, BOARDS, PICKETS, MOUND, END, TRUNK, TROUGH, POLE, rise } from '../lane/place.js';
import { TABLE, TOP, TREE, FIRE, STUMPS, BED, FENCE } from '../yard/place.js';
import { floorAt } from '../people/walk.js';
import { FLOOR_AT as F } from '../world/own.js';

const seg = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)); return Math.hypot(ax + dx * t - x, ay + dy * t - y); };
const yAt = (L, x) => { let i = 1; while (i < L.length - 1 && L[i][0] < x) i++; const a = L[i - 1], b = L[i]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };

/** The climbing tree on the deck, the bowls beside it (house axes) and the ball in the garden */
export const TREEHOUSE = { x: 4.55, y: -0.78, basket: [4.55, -0.98, 0.5], top: [4.55, -0.56, 1.04] }, BOWLS = [[3.45, -0.42, 'food'], [3.86, -0.42, 'water'], [3.05, -0.42, 'food']], BALL = [1.0, -8.9];
/** Loose earth, where a hole is soon dug */
export const EARTHY = [[-6.0, -12.6], [2.9, -13.6], [-4.6, -14.9], [5.4, -10.4], [4.3, -14.2]];

/** Squares one can walk on, and the shortest way over them */
export class Grid {
  constructor(x0, y0, x1, y1, cell, free) { this.x0 = x0; this.y0 = y0; this.c = cell; const nx = (this.nx = Math.ceil((x1 - x0) / cell)), ny = (this.ny = Math.ceil((y1 - y0) / cell)); this.ok = new Uint8Array(nx * ny); this.free = free; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.ok[j * nx + i] = free(x0 + (i + 0.5) * cell, y0 + (j + 0.5) * cell) ? 1 : 0; this.D = new Float32Array(nx * ny); this.P = new Int32Array(nx * ny); }
  cell(x, y) { const i = Math.floor((x - this.x0) / this.c), j = Math.floor((y - this.y0) / this.c); return i < 0 || j < 0 || i >= this.nx || j >= this.ny ? -1 : j * this.nx + i; }
  is(x, y) { const k = this.cell(x, y); return k >= 0 && this.ok[k] === 1; }
  mid(k) { return [this.x0 + ((k % this.nx) + 0.5) * this.c, this.y0 + (Math.floor(k / this.nx) + 0.5) * this.c]; }
  /** The nearest square that is free */
  near(x, y, R = 12) { const k = this.cell(x, y); if (k >= 0 && this.ok[k]) return k; let best = -1, bd = 1e9; const i0 = Math.floor((x - this.x0) / this.c), j0 = Math.floor((y - this.y0) / this.c); for (let j = Math.max(j0 - R, 0); j <= Math.min(j0 + R, this.ny - 1); j++) for (let i = Math.max(i0 - R, 0); i <= Math.min(i0 + R, this.nx - 1); i++) { const q = j * this.nx + i, d = (i - i0) ** 2 + (j - j0) ** 2; if (this.ok[q] && d < bd) { bd = d; best = q; } } return best; }
  clear(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / (this.c * 0.45)); for (let i = 1; i < n; i++) if (!this.is(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n)) return false; return true; }
  /** Corners of the way from a to b, b last; null when there is none */
  way(a, b) {
    const s = this.near(...a), g = this.near(...b); if (s < 0 || g < 0) return null; if (this.clear(a, b)) return [b]; const { nx, ny, ok, D, P } = this, gx = g % nx, gy = Math.floor(g / nx), h = (k) => { const x = Math.abs((k % nx) - gx), y = Math.abs(Math.floor(k / nx) - gy); return Math.max(x, y) + 0.414 * Math.min(x, y); }, H = [], K = []; D.fill(Infinity); D[s] = 0; P[s] = -1;
    const push = (k, f) => { let i = H.length; H.push(f); K.push(k); while (i) { const p = (i - 1) >> 1; if (H[p] <= f) break; H[i] = H[p]; K[i] = K[p]; i = p; } H[i] = f; K[i] = k; }, pop = () => { const r = K[0], f = H.pop(), k = K.pop(), n = H.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && H[c + 1] < H[c]) c++; if (H[c] >= f) break; H[i] = H[c]; K[i] = K[c]; i = c; } H[i] = f; K[i] = k; } return r; }; push(s, h(s)); const shut = new Uint8Array(nx * ny); let found = false;
    while (H.length) { const k = pop(); if (shut[k]) continue; shut[k] = 1; if (k === g) { found = true; break; } const x = k % nx, y = Math.floor(k / nx); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { if (!i && !j) continue; const u = x + i, v = y + j; if (u < 0 || v < 0 || u >= nx || v >= ny) continue; const q = v * nx + u; if (!ok[q] || (i && j && !(ok[y * nx + u] && ok[v * nx + x]))) continue; const d = D[k] + (i && j ? 1.414 : 1); if (d < D[q]) { D[q] = d; P[q] = k; push(q, d + h(q)); } } }
    if (!found) return null; const L = [b]; for (let k = P[g]; k >= 0; k = P[k]) L.push(this.mid(k)); L.reverse(); const out = []; let at = a; for (let i = 0; i < L.length; ) { let j = i; for (let m = L.length - 1; m > i; m--) if (this.clear(at, L[m])) { j = m; break; } out.push(L[j]); at = L[j]; i = j + 1; } return out;
  }
}

export class Place {
  /** m: where the house stands; gz: height of the ground */
  constructor(m, gz) {
    this.m = m; this.gz = (x, y) => gz(x, y) + rise(x, y); const c = (this.c = Math.cos(m.a)), s = (this.s = Math.sin(m.a)), W = (x, y) => this.out(x, y); void c; void s;
    this.round = [[...W(...TREE), 0.3], [...W(...FIRE), 0.52], ...STUMPS.map(([x, y, , r]) => [...W(x, y), r + 0.1]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [...W(TABLE[0] + i * (TOP.x - 0.06), TABLE[1] + j * (TOP.y - 0.08)), 0.13]), ...[-1, 1].map((k) => [...W(TABLE[0] + k * 1.02, TABLE[1] + 0.2), 0.32]), [...W(0.2, -7.55), 0.55], [...W(5.2, -7.2), 0.55], [...W(-7.2, -7.1), 0.75], [...W(-1.2, -4.85), 0.3], [...W(-4.2, -13), 0.18], [...W(TREEHOUSE.x, TREEHOUSE.y), 0.36], ...BOWLS.map(([x, y]) => [...W(x, y), 0.13]), [...POLE, 0.25], [839.1, 762.5, 0.62], [838.35, 762.4, 0.5], [...TROUGH, 0.55], ...[0, 0.25, 0.5, 0.75, 1].map((t) => [...[0, 1].map((e) => TRUNK[0][e] + (TRUNK[1][e] - TRUNK[0][e]) * t), TRUNK[2]])];
    this.out2 = new Grid(803.6, 754, 868.4, 781.6, 0.2, (x, y) => this.free(x, y)); const box = [[-3.72, 1.4, -1.62, 2.52], [-1.05, 1.05, 0.2, 1.8], [0.55, 1.5, 1.4, 2.3], [-1, 2.4, 0.07, 3], [-3.6, 0.3, -1.7, 0.75], [-1.15, 3, 1.65, 4]]; this.room = new Grid(-3.9, 0.42, 4.0, 5.3, 0.12, (x, y) => !box.some(([a, b, c2, d]) => x > a - 0.07 && x < c2 + 0.07 && y > b - 0.07 && y < d + 0.07));
    // the gap of the door, from the deck into the room
    this.gap = { out: W(0.2, -0.5), sill: W(0.19, 0.1), in: W(-0.02, 0.86) };
    const L = (x, y, z, from, o) => ({ x: W(x, y)[0], y: W(x, y)[1], z: m.z + z, from: W(...from), a: m.a + (o?.a ?? 0), ...o }), T = TREEHOUSE, trunk = [0, 1].map((e) => (TRUNK[0][e] + TRUNK[1][e]) / 2);
    /** Places above the floor: how to get there, what they are good for */
    this.perch = { sofa: L(-2.65, 1.88, F + 0.405, [-2.65, 1.2], { room: true, nap: 3, a: -0.3 }), pouf: L(0.97, 1.9, F + 0.42, [0.97, 1.3], { room: true, nap: 2, a: 1.2 }), basket: L(...T.basket.slice(0, 2), F + T.basket[2], [4.0, -1.35], { nap: 4, a: 2.4, snug: true }), top: L(...T.top.slice(0, 2), F + T.top[2], [4.55, -1.35], { nap: 1, sit: 3, a: -1.4 }), table: L(TABLE[0] + 0.05, TABLE[1] - 0.45, TOP.z + this.lawn(...TABLE), [TABLE[0] + 0.9, TABLE[1] - 1.0], { sit: 2, a: -0.4, meal: true }), stump: L(STUMPS[5][0], STUMPS[5][1], STUMPS[5][2] + this.lawn(STUMPS[5][0], STUMPS[5][1]), [STUMPS[5][0] + 0.3, STUMPS[5][1] + 0.75], { sit: 1, a: 1.4 }), trunk: { x: trunk[0], y: trunk[1], z: this.gz(...trunk) + TRUNK[2] * 1.92, from: [trunk[0] - 0.9, trunk[1] + 0.7], a: -1.65, nap: 2, sit: 2 }, trough: { x: TROUGH[0], y: TROUGH[1] - 0.05, z: this.gz(...TROUGH) + 0.46, from: [TROUGH[0] - 0.95, TROUGH[1] - 0.25], a: 0.4, sit: 1, nap: 1 } }; for (const n in this.perch) this.perch[n].id = n;
    const N = (x, y, o) => ({ p: W(x, y), a: m.a + (o?.a ?? 0), ...o }), S = (s2, t = 0) => { const { p, u } = TRACK.at(s2); return { p: [p[0] - u[1] * t, p[1] + u[0] * t], a: 0.9 * s2 }; };
    this.naps = [N(-4.7, -1.3, { a: 0.6, dry: 1 }), N(2.2, -0.62, { a: 2.2, dry: 1 }), N(-1.6, -9.2), N(2.6, -11.0, { a: 1.9 }), N(4.0, -8.6, { a: 2.8 }), S(16, 0), S(33, 0.1), S(43, 2.0), N(0.35, 2.68, { room: true, a: 2.9 }), N(2.7, 1.2, { room: true, a: -0.6 }), N(-1.35, 1.25, { room: true, a: 0.8 })]; this.look = [N(-0.6, -1.9), N(1.6, -2.0), N(-3.0, -5.0), N(3.6, -6.0), S(6), S(12, 1.4), S(24, -1.2), S(29, 1.2), S(38, 0), N(3.0, 0.62, { room: true, a: -1.57 }), N(-0.9, 0.66, { room: true, a: -1.57 })];
    this.soil = EARTHY.map((p) => W(...p)); this.soil.push(TRACK.at(27).p.map((v, i) => v + (i ? 1.8 : 0))); this.bowls = BOWLS.map(([x, y, kind]) => ({ kind, p: W(x, y), from: W(x, y - 0.235), a: m.a + Math.PI / 2 })); this.ball = W(...BALL); this.post = { from: W(T.x - 0.47, T.y + 0.02), a: m.a };
  }
  out(x, y) { return [this.m.x + x * this.c - y * this.s, this.m.y + x * this.s + y * this.c]; }
  in(x, y) { x -= this.m.x; y -= this.m.y; return [x * this.c + y * this.s, -x * this.s + y * this.c]; }
  lawn(x, y) { return this.gz(...this.out(x, y)) - this.m.z; }
  /** Height of what one walks on: lane, lawn, steps, deck, floor */
  level(x, y) { const [u, v] = this.in(x, y); if (v < -4.36 || u < -6.7 || u > 6.5 || v > 8.4 || (v < -2.4 && (u < -5.4 || u > 3.2))) return this.gz(x, y); return this.m.z + floorAt(u, v, (a, b) => this.lawn(a, b)); }
  inside(x, y) { const [u, v] = this.in(x, y); return v > 0.12 && v < 8.4 && Math.abs(u) < 5.6; }
  /** May a cat be here? Out of doors */
  free(x, y) {
    const [u, v] = this.in(x, y), deck = u > -6.5 && u < 6.3 && v > -2.42 && v < -0.24, garden = u > -6.95 && u < 6.9 && v > -16.3 && v < -2.3 && !(v > -4.5 && (u < -5.3 || u > 3.1)); let lane = false; if (x > 804.4 && x < 857) { const t = yAt(TRACK.L, x), top = x < 819.4 ? t + 2.7 : x < 838.55 ? yAt(BOARDS.L, x) - 0.32 : x < 841.3 ? 761.6 : x < 854.4 ? yAt(PICKETS.L, x) - 0.3 : 767; lane = y > t - 1.75 - 0.9 * smooth(843.5, 848, x) && y < top; }
    if (!(deck || garden || lane)) return false; if (seg(x, y, ...END) < 0.3 || seg(x, y, PICKETS.L[0], [848.5, 764.48]) < 0.3 || seg(x, y, [848.5, 764.48], PICKETS.L.at(-1)) < 0.3 || seg(x, y, MOUND.at(-2), PICKETS.L[0]) < 0.3) return false; for (let i = 1; i < FENCE.length; i++) if (seg(u, v, FENCE[i - 1], FENCE[i]) < 0.24) return false; if (u > BED.x0 - 0.14 && u < BED.x1 + 0.14 && v > BED.y0 - 0.14 && v < BED.y1 + 0.14) return false; return this.round.every(([p, q, r]) => Math.hypot(x - p, y - q) > r + 0.06);
  }
  /** The way from a to b, each on the floor out of doors or in the room: [[x, y, mark]] or null; 'wait' marks the door */
  way(a, b) {
    const ra = this.inside(...a), rb = this.inside(...b), O = (p, q) => this.out2.way(p, q), R = (p, q) => this.room.way(this.in(...p), this.in(...q))?.map((v) => this.out(...v)), g = this.gap; if (!ra && !rb) return O(a, b); if (ra && rb) return R(a, b); const one = ra ? R(a, g.in) : O(a, g.out), two = ra ? O(g.out, b) : R(g.in, b); if (!one || !two) return null; const door = ra ? [g.in, g.sill, g.out] : [g.out, g.sill, g.in]; return [...one.slice(0, -1), [...door[0], 'wait'], [...door[1], 'gap'], [...door[2], 'gap'], ...two];
  }
  /** Somewhere on open ground, at a distance from a place */
  spot(x, y, r0, r1, rnd = Math.random) { for (let i = 0; i < 40; i++) { const a = rnd() * 6.2832, r = r0 + rnd() * (r1 - r0), p = [x + Math.cos(a) * r, y + Math.sin(a) * r]; if (!this.inside(...p) && this.out2.is(...p)) return p; } return null; }
}
