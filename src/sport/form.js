// What stands on and around a pitch: tall chain-link fence with an open door, goals with nets, hoops on steel frames, rows of seats, floodlights.
// Built twice: near (round tubes, every rail) and far (flat sheets on which the same fence is drawn). Heights follow the ground.
import { Kit } from '../world/kit.js';
import { border, fence, into, masts, out } from './place.js';
import { hash } from '../util.js';
import { finish } from '../porches/ahead.js';

export const S = { steel: 1, link: 2, net: 3, seat: 4, board: 5, ring: 6, stone: 7, lamp: 8, white: 9, far: 10, row: 11, dark: 12, cord: 13, turf: 14, cloth: 15, glass: 16 };
const GREEN = ['#1c5236', '#1f4a38', '#24382f', '#205c3a'], WHITE = '#e9eae6', BLUE = '#1c5fb4', ORANGE = '#dc5a22', DARK = '#23262a';
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Bar with a square section between two points, w wide and h high; ends open */
export function bar(k, a, b, w, h, col, m) {
  const d = unit(sub(b, a)), r = Math.abs(d[2]) > 0.95 ? [1, 0, 0] : unit([d[1], -d[0], 0]), u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]], P = (p, i, j) => [0, 1, 2].map((e) => p[e] + (r[e] * i * w + u[e] * j * h) / 2), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let q = 0; q < 4; q++) { const [i, j] = C[q], [s, t] = C[(q + 1) % 4]; const n = unit([0, 1, 2].map((e) => r[e] * (i + s) + u[e] * (j + t))); k.quad(P(a, i, j), P(b, i, j), P(b, s, t), P(a, s, t), col, m, undefined, n); }
}
const sheet = (k, a, b, c, d, col, m, uv) => k.quad(a, b, c, d, col, m, uv);
const metres = (a, b, c, d) => { const L = Math.hypot(...sub(b, a)), H = Math.hypot(...sub(d, a)), M = Math.hypot(...sub(c, b)); return [[0, 0], [L, 0], [L, M], [0, H]]; };

/** All of one pitch, in metres from its middle; near: with every tube. gz: height of the ground, D: distance to the next street, built(x, y): a building is there, free(x, y): nothing is */
export function build(p, near, at) { return finish(steps(p, near, at)); }
/** The same in pieces: a job that can be put down after every stretch of fence, pair of goals, row of seats and mast (see porches/ahead.js) */
export function* steps(p, near, { gz, D, built, free }) {
  const k = new Kit(), z0 = gz(p.x, p.y), at = (u, v, z = 0) => { const [x, y] = out(p, u, v); return [x - p.x, y - p.y, gz(x, y) - z0 + z]; }, loc = ([x, y], z) => [x - p.x, y - p.y, gz(x, y) - z0 + z], green = GREEN[Math.floor(hash(p.i * 11 + 3) * 4)], tube = (P, r, col, m) => (near ? k.tube(P, r, 7, col, m) : P.slice(1).forEach((q, i) => bar(k, P[i], q, r * 1.8, r * 1.8, col, m)));
  const runs = p.tall || p.rail ? fence(p, D, built) : [];
  // ---- fence
  if (p.tall) for (const r of runs) {
    const H = p.tall, T = p.plinth, end = !runs.some((q) => q !== r && !q.hid && Math.hypot(q.a[0] - r.b[0], q.a[1] - r.b[1]) < 0.1); if (r.hid) continue;
    const a = r.a, b = r.b, dir = [(b[0] - a[0]) / r.l, (b[1] - a[1]) / r.l], n = [-dir[1], dir[0]], mid = (s) => [a[0] + dir[0] * s, a[1] + dir[1] * s], gap = r.door ? 1.4 : 0;
    if (T) { const w = 0.12, A = mid(gap), q = (P, s, z) => { const v = loc(P, z); return [v[0] + n[0] * s, v[1] + n[1] * s, v[2]]; }; sheet(k, q(A, -w, -0.4), q(b, -w, -0.4), q(b, -w, T), q(A, -w, T), '#a8a49a', S.stone, metres(q(A, -w, -0.4), q(b, -w, -0.4), q(b, -w, T), q(A, -w, T))); sheet(k, q(b, w, -0.4), q(A, w, -0.4), q(A, w, T), q(b, w, T), '#a8a49a', S.stone); sheet(k, q(A, -w, T), q(b, -w, T), q(b, w, T), q(A, w, T), '#b0aca2', S.stone); }
    const post = (P, h, w = 0.075) => (p.plinth ? bar(k, loc(P, -0.1), loc(P, h), w, w, green, S.steel) : k.tube([loc(P, -0.1), loc(P, h)], w / 2, 8, green, S.steel)), Z = [T + 0.14, H / 2, H - 0.04], rails = near ? (A, B, zs) => { for (const z of zs) bar(k, loc(A, z), loc(B, z), 0.045, 0.045, green, S.steel); } : () => 0;
    const net = (A, B, lo, hi, s0, code) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]), i = k.v; sheet(k, loc(A, lo), loc(B, lo), loc(B, hi), loc(A, hi), green, code, code === S.far ? [[s0, lo], [s0 + L / r.l, lo], [s0 + L / r.l, hi], [s0, hi]] : [[s0 * r.l, lo], [s0 * r.l + L, lo], [s0 * r.l + L, hi], [s0 * r.l, hi]]); for (let e = i; e < k.v; e++) k.n[e * 4 + 3] = H * 10; };
    if (near) { post(a, H + 0.03, 0.08); if (end) post(b, H + 0.03, 0.08); }
    if (!r.door) { rails(a, b, Z); net(a, b, T, H, r.i, near ? S.link : S.far); }
    else { const c = mid(gap); rails(c, b, Z); rails(a, c, [2.15, H - 0.04]); net(c, b, T, H, r.i + gap / r.l, near ? S.link : S.far); net(a, c, 2.15, H, r.i, near ? S.link : S.far); if (near) post(c, H, 0.06); // the door stands open, turned outwards
      const w = 1.28, t = 1.35 + 0.5 * hash(p.i * 5 + 1), o = [dir[0] * Math.cos(t) + n[0] * -Math.sin(t), dir[1] * Math.cos(t) + n[1] * -Math.sin(t)], e = [a[0] + o[0] * w, a[1] + o[1] * w]; const A = loc(a, 0), E = loc(e, 0), g = A[2]; if (near) { for (const z of [0.12, 1.05, 2.08]) bar(k, [A[0], A[1], g + z], [E[0], E[1], g + z], 0.04, 0.04, green, S.steel); bar(k, [E[0], E[1], g + 0.1], [E[0], E[1], g + 2.1], 0.04, 0.04, green, S.steel); } sheet(k, [A[0], A[1], g + 0.12], [E[0], E[1], g + 0.12], [E[0], E[1], g + 2.08], [A[0], A[1], g + 2.08], green, S.link, [[0, 0], [w, 0], [w, 1.96], [0, 1.96]]); }
    yield;
  } else for (const r of runs) if (!r.hid && !r.door) { const w = p.k === 'lime' ? '#d9dbd6' : '#c9ccc8'; bar(k, loc(r.a, -0.1), loc(r.a, p.rail), 0.06, 0.06, w, S.steel); for (const z of [p.rail, p.rail / 2]) bar(k, loc(r.a, z), loc(r.b, z), 0.05, 0.05, w, S.steel); }
  // ---- goals
  if (p.goals) { const [w, h, dep] = p.goals, e = p.L / 2 - (p.L < 50 ? 1.05 : p.L < 80 ? 1.6 : 1.6), r = w > 6 ? 0.06 : 0.045; for (const s of [-1, 1]) {
    const G = (x, y, z) => { const g = at(s * e, 0)[2], q = out(p, s * (e + x), y); return [q[0] - p.x, q[1] - p.y, g + z]; }, d1 = dep * (w > 6 ? 0.55 : 0.38); for (const y of [-w / 2, w / 2]) { const g = at(s * e, y)[2] - at(s * e, 0)[2]; tube([G(0, y, Math.min(g, 0) - 0.05), G(0, y, h)], r, WHITE, S.white); tube([G(0, y, 0.03), G(dep, y, 0.03), G(d1, y, h - 0.02), G(0, y, h - 0.02)], r * 0.55, WHITE, S.white); } tube([G(0, -w / 2 - r, h), G(0, w / 2 + r, h)], r, WHITE, S.white); tube([G(dep, -w / 2, 0.03), G(dep, w / 2, 0.03)], r * 0.55, WHITE, S.white); tube([G(d1, -w / 2, h - 0.02), G(d1, w / 2, h - 0.02)], r * 0.4, WHITE, S.white);
    if (p.k === 'hard') continue; const N = (a, b, c, d) => sheet(k, a, b, c, d, WHITE, S.net, metres(a, b, c, d)); const sag = 0.06; N(G(dep, -w / 2, 0.03), G(dep, w / 2, 0.03), G(d1 + sag, w / 2, h - 0.03), G(d1 + sag, -w / 2, h - 0.03)); N(G(d1, -w / 2, h - 0.03), G(d1, w / 2, h - 0.03), G(0, w / 2, h - 0.03), G(0, -w / 2, h - 0.03)); for (const y of [-w / 2, w / 2]) N(G(0, y, 0.03), G(dep, y, 0.03), G(d1, y, h - 0.03), G(0, y, h - 0.03));
  } }
  yield;
  // ---- hoops: x along the way the ring looks, from the board's face
  const hoop = (u, v, tx, ty, back, two) => { const g = at(u, v)[2], q = (x, y, z) => { const c = out(p, u + tx * x - ty * y, v + ty * x + tx * y); return [c[0] - p.x, c[1] - p.y, g + z]; }, col = two ? '#1d3a2e' : green; // back: from the board to the posts
    if (two) { for (const y of [-0.95, 0.95]) { const f = q(-back, y, 0); bar(k, [f[0], f[1], f[2] - 0.15], q(-back, y, 3.96), 0.12, 0.12, col, S.steel); bar(k, q(-back - 0.06, y, 3.9), q(-0.05, y, 3.9), 0.1, 0.1, col, S.steel); if (near) { bar(k, q(-back, y, 3.05), q(-0.05, y, 3.05), 0.06, 0.06, col, S.steel); bar(k, q(-0.05, y, 2.9), q(-0.05, y, 3.95), 0.06, 0.06, col, S.steel); } } bar(k, q(-back, -0.95, 3.9), q(-back, 0.95, 3.9), 0.1, 0.1, col, S.steel); if (near) bar(k, q(-0.05, -0.95, 3.9), q(-0.05, 0.95, 3.9), 0.06, 0.06, col, S.steel); }
    else { bar(k, q(-back, 0, -0.15), q(-back, 0, 3.75), 0.13, 0.13, col, S.steel); bar(k, q(-back, 0, 3.6), q(-0.05, 0, 3.6), 0.08, 0.08, col, S.steel); if (near) bar(k, q(-back, 0, 2.6), q(-0.05, 0, 3.3), 0.06, 0.06, col, S.steel); }
    const [w, h, lo] = two ? [1.8, 1.05, 2.9] : [1.5, 0.95, 2.9]; sheet(k, q(0, w / 2, lo), q(0, -w / 2, lo), q(0, -w / 2, lo + h), q(0, w / 2, lo + h), '#eef0f0', S.board); const e = 0.03; for (const [a, b] of [[q(0, w / 2, lo), q(0, -w / 2, lo)], [q(0, w / 2, lo + h), q(0, -w / 2, lo + h)], [q(0, w / 2, lo), q(0, w / 2, lo + h)], [q(0, -w / 2, lo), q(0, -w / 2, lo + h)]]) bar(k, a, b, e * 1.6, e * 1.6, '#1c1f22', S.dark);
    const R = 0.225, n = near ? 16 : 7, ring = (r, z) => Array.from({ length: n + 1 }, (_, i) => q(0.15 + R + Math.cos((i / n) * 6.28319) * r, Math.sin((i / n) * 6.28319) * r, z)); if (near) k.tube(ring(R + 0.01, 3.05), 0.011, 5, '#d8451c', S.ring); else ring(R, 3.05).slice(1).forEach((b, i, A) => bar(k, i ? A[i - 1] : ring(R, 3.05)[0], b, 0.025, 0.025, '#d8451c', S.ring)); bar(k, q(0, 0, 3.03), q(0.17, 0, 3.05), 0.14, 0.03, '#d8451c', S.ring);
    const A = ring(R, 3.04), B = ring(R * 0.62, 2.62); for (let i = 0; i < n; i++) sheet(k, B[i], B[i + 1], A[i + 1], A[i], WHITE, S.cord, [[i * 0.09, 0], [i * 0.09 + 0.09, 0], [i * 0.09 + 0.09, 0.42], [i * 0.09, 0.42]]); };
  if (p.hoops === 'ends') { const bd = p.k === 'hard' ? 0.6 : border(p.W), e = p.L / 2 - bd - 0.975, back = p.L / 2 - 0.22 - e, two = p.k === 'court' || p.k === 'cream'; for (const s of [-1, 1]) hoop(s * e, 0, -s, 0, back, two); }
  else if (p.hoops === 'sides') for (const s of [-1, 1]) hoop(0, s * (p.W / 2 - 0.95), 0, -s, 0.8, false);
  else if (p.hoops === 'one') hoop(0, -(p.W / 2 - 0.9), 0, 1, 0.75, false);
  yield;
  // ---- net across the middle, for tennis and volleyball
  if (p.net) { const hi = p.k === 'sand' ? 2.43 : 1.0, lo = p.k === 'sand' ? 1.43 : 0.05, w = p.k === 'sand' ? 4.6 : Math.min(6.4, p.W / 2 - 0.5); for (const s of [-1, 1]) tube([at(0, s * w, -0.1), at(0, s * w, hi + 0.06)], 0.045, p.k === 'sand' ? '#c9ccc8' : green, S.steel); const a = at(0, -w, lo), b = at(0, w, lo), c = at(0, w, hi), d = at(0, -w, hi); sheet(k, a, b, c, d, '#2b2f2e', S.net, metres(a, b, c, d)); bar(k, d, c, 0.012, 0.07, WHITE, S.white); if (p.k === 'sand') bar(k, a, b, 0.012, 0.07, WHITE, S.white); }
  // ---- seats: three rows, blue and orange in turn, outside a long side where there is room
  for (const [u0, n, rows, s, blue] of stands(p, free)) for (let r = 0; r < rows; r++) { const v = s * (p.W / 2 + 1.25 + r * 0.82), g = at(u0, v)[2]; const q = (u, y, z) => { const c = at(u, v + s * y); return [c[0], c[1], g + z]; }, W = n * 0.52, a = u0 - W / 2; bar(k, q(a, 0, 0.36), q(a + W, 0, 0.36), 0.05, 0.05, DARK, S.dark); for (let i = 0; i <= n; i += near ? 2 : n) { const u = Math.min(a + i * 0.52, a + W); bar(k, [q(u, 0, 0)[0], q(u, 0, 0)[1], at(u, v)[2] - 0.05], q(u, 0, 0.36), 0.05, 0.05, DARK, S.dark); }
    if (!near) { const uv = (h) => [[0, r], [n, r], [n, r + h], [0, r + h]]; sheet(k, q(a, -0.2, 0.42), q(a + W, -0.2, 0.42), q(a + W, 0.2, 0.42), q(a, 0.2, 0.42), blue ? '#ffffff' : '#000000', S.row, uv(0.4)); sheet(k, q(a, 0.19, 0.42), q(a + W, 0.19, 0.42), q(a + W, 0.24, 0.72), q(a, 0.24, 0.72), blue ? '#ffffff' : '#000000', S.row, uv(0.4)); continue; }
    for (let i = 0; i < n; i++) { const c = a + (i + 0.5) * 0.52, col = blue || (i + r) % 2 ? BLUE : ORANGE, X = [-0.215, -0.13, 0, 0.13, 0.215], dip = [0.045, 0.012, 0, 0.012, 0.045], prof = [[-0.21, 0.405], [-0.19, 0.43], [0.1, 0.415], [0.185, 0.45], [0.225, 0.6], [0.245, 0.74]]; for (let i1 = 0; i1 + 1 < X.length; i1++) for (let j = 0; j + 1 < prof.length; j++) { const V = (x, y) => { const [d, z] = prof[y], b = y > 3; return q(c + X[x] * (y === 5 ? 0.86 : 1), d - (b ? dip[x] : 0), z + (b ? (y === 5 ? -dip[x] * 0.9 : 0) : dip[x])); }; k.quad(V(i1, j), V(i1 + 1, j), V(i1 + 1, j + 1), V(i1, j + 1), col, S.seat); } bar(k, q(c, 0, 0.36), q(c, 0, 0.42), 0.16, 0.16, DARK, S.dark); } yield; }
  // ---- floodlights
  for (const [u, v, a, h] of masts(p)) { const g = at(u, v), T = (x, y, z) => { const q = p.a + a, c = Math.cos(q), s = Math.sin(q); return [g[0] + x * c - y * s, g[1] + x * s + y * c, g[2] + z]; }; if (near) k.tube([T(0, 0, -0.2), T(0, 0, h)], (t) => (h > 9 ? 0.11 : 0.07) * (1 - 0.35 * t), 9, h > 9 ? '#8d9296' : '#2a2e33', S.steel); else bar(k, T(0, 0, -0.2), T(0, 0, h), h > 9 ? 0.16 : 0.11, h > 9 ? 0.16 : 0.11, h > 9 ? '#8d9296' : '#2a2e33', S.steel);
    const n = h > 12 ? 4 : 2, w = n * 0.5; bar(k, T(0, -w / 2, h - 0.05), T(0, w / 2, h - 0.05), 0.06, 0.06, DARK, S.dark); for (let i = 0; i < n; i++) { const y = (i - (n - 1) / 2) * 0.62, X = 0.17, ca = 0.82, sa = 0.57, V = (x, dy, z) => T(0.12 + x * ca - z * sa * -1, y + dy, h + 0.12 - x * sa * -0.55 + z * ca); const A = [[-X, -0.2], [X, -0.2], [X, 0.2], [-X, 0.2]], lo = A.map(([x, d]) => V(x, d, -0.04)), hi = A.map(([x, d]) => V(x, d, 0.04)); k.quad(lo[3], lo[2], lo[1], lo[0], '#f2f5f8', S.lamp); k.quad(...hi, DARK, S.dark); for (let e = 0; e < 4; e++) k.quad(lo[e], lo[(e + 1) % 4], hi[(e + 1) % 4], hi[e], DARK, S.dark); } yield; }
  return { k, runs, z0 };
}

/** Where seats fit: [place along the side, seats in a row, rows, side, all blue]. The blue courts have them after the photograph, one large pitch after a satellite picture */
export function stands(p, free) {
  if (p.bare) return []; if (p.k === 'court') { const best = [1, -1].map((s) => { let rows = 0; for (let r = 0; r < 3; r++) { const v = s * (p.W / 2 + 1.25 + r * 0.82); let ok = true; for (let u = -5.4; u <= 5.4; u += 0.6) if (Math.abs(u) > 0.9 && !free(...out(p, u, v + s * 0.35))) ok = false; if (!ok) break; rows++; } return [rows, s]; }).sort((a, b) => b[0] - a[0])[0]; return best[0] ? [[-3.2, 7, best[0], best[1], false], [3.2, 7, best[0], best[1], false]] : []; }
  if (p.field && !p.id && p.k === 'dark') { const s = into(p, p.x, p.y - 20)[1] < 0 ? -1 : 1; return [[-3.4, 12, 3, s, true], [3.4, 12, 3, s, true]]; } return [];
}

/** The two table-tennis tables, in metres from their middle */
export function tables([, , x, y], gz) { const k = new Kit(), g = gz(x, y); for (const s of [-1, 1]) { const u = s * 1.95; k.box(u - 0.7625, -1.37, 0.72, u + 0.7625, 1.37, 0.76, '#1f4f7c', S.steel); for (const [a, b] of [[-0.6, -1.1], [0.6, -1.1], [-0.6, 1.1], [0.6, 1.1]]) k.box(u + a - 0.04, b - 0.04, -0.2, u + a + 0.04, b + 0.04, 0.72, '#8d9296', S.steel, 'ud'); k.box(u - 0.84, -0.008, 0.76, u + 0.84, 0.008, 0.9, '#c9ccc8', S.steel); for (const [a, b, c, d] of [[-0.7625, -1.37, -0.74, 1.37], [0.74, -1.37, 0.7625, 1.37], [-0.7625, -1.37, 0.7625, -1.35], [-0.7625, 1.35, 0.7625, 1.37], [-0.004, -1.37, 0.004, 1.37]]) k.quad([u + a, b, 0.763], [u + c, b, 0.763], [u + c, d, 0.763], [u + a, d, 0.763], WHITE, S.white); } return { k, x, y, z: g }; }
