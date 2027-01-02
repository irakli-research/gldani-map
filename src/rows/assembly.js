// A large building put together from parts that differ in height: each part is an outline seen from above with its own floor, storeys, colours and roof, and says for each of its walls
// what stands in it. Windows that would lie inside another part are left out, so a passage may simply run into a house.
import { S } from './kit.js';
import { deck } from './hexgarden.js';

const PLINTH = '#958f84', SILL = '#c4c1b8', GLASS = ['#79858a', '#69757a', '#848f92'], STEP = '#a7a399', FRAME = '#e4e3dd';
const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [p, q] = R[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
const paler = (c) => '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * 0.9 + 26)).toString(16).padStart(2, '0')).join('');
/** Top of the walls of a part */
export const topOf = (p) => p.z + p.n * (p.s ?? 3.3) + (p.up ?? 0.8);
/** Height above `zero` at x, y: the highest part there */
export const heights = (q) => (x, y) => { let h = 0.4; for (const p of q.parts) if (inside(p.ring, x, y)) h = Math.max(h, topOf(p) - q.zero + (p.hips ? Math.max(0, ...p.hips.map(([a, b, c, d, r = p.pitch]) => r * Math.min(1, Math.max(0, Math.min(x - a, c - x, y - b, d - y) / (Math.min(c - a, d - b) / 2))))) : 0)); return h; };
export const rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
/** One pane of glass and a sill: the shader draws its frames, so that hundreds of them stay light */
const sash = (k, a, z0, b, z1, n, tint) => { k.glaze(a, z0, b, z1, -0.02, n, 1, tint, S.glass); k.box(a - 0.05, -0.1, z0 - 0.06, b + 0.05, 0, z0, SILL, S.metal, 'ld'); };
/** Hipped roof over a rectangle, its ridge along the longer side; T: height of the walls, h: of the ridge over them */
export function hip(k, [a, b, c, d], T, h, col, e = 0.45) {
  const X0 = a - e, Y0 = b - e, X1 = c + e, Y1 = d + e, w = X1 - X0, l = Y1 - Y0, r = Math.min(w, l) / 2, s = Math.hypot(r, h), A = [X0, Y0, T], B = [X1, Y0, T], C = [X1, Y1, T], D = [X0, Y1, T], face = (p, q, u, v, L) => k.quad(p, q, u, v, col, S.slat, [[0, 0], [L, 0], [L - r, s], [r, s]]);
  const m = w > l ? [X0 + r, (Y0 + Y1) / 2, T + h] : [(X0 + X1) / 2, Y0 + r, T + h], n = w > l ? [X1 - r, (Y0 + Y1) / 2, T + h] : [(X0 + X1) / 2, Y1 - r, T + h]; if (w > l) { face(A, B, n, m, w); face(C, D, m, n, w); face(B, C, n, n, l); face(D, A, m, m, l); } else { face(B, C, n, m, l); face(D, A, m, n, l); face(A, B, m, m, w); face(C, D, n, n, w); } k.quad(D, C, B, A, '#8b8880', S.plaster);
}
/** Entrance: terrace with steps before the wall, a slab on posts, glass doors; u: its middle on the wall, w: width, d: depth */
function porch(k, { u, w, d = 3.2, doors = 3, col = '#d6d3ca' }, f, foot) {
  const a = u - w / 2, b = u + w / 2, e = k.here(u, -d - 1), n = Math.max(1, Math.min(9, Math.ceil((f - e) / 0.16))); k.box(a, -d, foot, b, 0, f, STEP, S.concrete, 'ld'); for (let i = 1; i < n; i++) k.box(a + 0.4, -d - 0.32 * i, foot, b - 0.4, -d - 0.32 * (i - 1), f - 0.16 * i, STEP, S.concrete, 'ld');
  k.box(a - 0.2, -d - 0.2, f + 3.05, b + 0.2, 0, f + 3.3, col, S.plaster, 'l'); const m = Math.max(2, Math.round(w / 4) + 1); for (let i = 0; i < m; i++) { const x = a + 0.35 + ((w - 0.7) * i) / (m - 1); k.box(x - 0.15, -d + 0.15, f, x + 0.15, -d + 0.45, f + 3.05, col, S.plaster, 'ud'); }
  for (let i = 0; i < doors; i++) { const x = u + (i - (doors - 1) / 2) * 2.6; k.window(x - 0.95, f, x + 0.95, f + 2.6, -0.03, { n: 2, sub: 0.8, col: FRAME, glass: GLASS[1] }); }
}
/** What stands in a wall. w: rooms, a window every three metres in each storey; v: narrower ones, two metres apart; g: one row of tall windows high up, as in a sports hall; s: stairs, windows between the storeys; c: one window in the middle of each storey; r: bands of glass from end to end, as in works and institutes; x: nothing */
const EVERY = { w: [3, 2.15], v: [2.05, 1.45], g: [2.1, 1.5], s: [99, 1.7], c: [99, 1.5], r: [6, 0] };
function wall(k, q, p, i) {
  const { ring: R, z, n, s = 3.3 } = p, A = R[i], B = R[(i + 1) % R.length], T = topOf(p), L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], at = (u, d = 0.4) => [A[0] + t[0] * u + t[1] * d, A[1] + t[1] * u - t[0] * d], other = q.parts.filter((o) => o !== p), covered = (u, h) => other.some((o) => h < topOf(o) - 0.25 && inside(o.ring, ...at(u)));
  const say = p.sides?.[i] ?? 'x', runs = typeof say === 'string' ? [[say, L]] : say, rest = L - runs.reduce((a, r) => a + r[1], 0), pale = paler(p.wall), porches = (q.porches ?? []).filter((o) => q.parts[o.part] === p && o.edge === i), low = p.low ?? p.wall; k.wall(A, B); if (!p.open) k.sheet(0, q.zero - 0.7, L, z, 0, p.base ?? PLINTH, S.concrete);
  let u = 0; runs.forEach(([kind, len, o = {}], j) => {
    const l = len || rest, a = u, b = u + l; u = b; k.sheet(a, z, b, z + s, 0, o.low ?? (o.c ?? low), p.mat ?? S.plaster); k.sheet(a, z + s, b, T, 0, o.c ?? p.wall, p.mat ?? S.plaster); if (j) k.box(a - 0.03, -0.012, z, a + 0.03, 0, T - 0.2, '#7d776c', S.concrete, 'lud'); if (kind === 'x') return;
    const [step, wide] = EVERY[kind], m = 'wvgr'.includes(kind) ? Math.max(1, Math.floor((l + 0.35) / step)) : 1, gap = l / m, w = wide || gap - 0.16;
    for (let c = 0; c < m; c++) for (let f = 0; f < (kind === 'g' ? 1 : kind === 's' ? n - 1 : n); f++) {
      const x = a + (c + 0.5) * gap, z0 = kind === 'g' ? z + s * n - 2.9 : z + f * s + (kind === 's' ? s / 2 + 0.9 : 0.85), z1 = kind === 'g' ? z0 + 2.3 : kind === 'r' ? z0 + s - 1.55 : z0 + 1.85, g = k.here(x, -0.3) + 0.2, lo = Math.max(z0, g); if (z1 - lo < 0.6 || covered(x - w / 2, lo) || covered(x + w / 2, lo)) continue;
      if (!f && kind !== 'g' && porches.some((e) => Math.abs(x - e.u) < e.w / 2 + 0.2)) continue; sash(k, x - w / 2, lo, x + w / 2, z1, w > 3 ? Math.round(w / 1.3) : w > 2 ? 3 : 2, GLASS[(c * 5 + f * 3 + i) % 3]);
    }
  });
  if (!p.hips) k.box(0, -0.06, T - 0.22, L, 0, T, p.rim ?? pale, S.concrete, 'l'); if (L > 12) for (const x of [0.4, L - 0.4]) if (!covered(x, T - 1)) k.pole(x, -0.09, Math.max(z - 0.3, k.here(x, -0.1)), T - 0.1, 0.06, 0.06, 5, '#b3b1aa', S.metal);
  for (const e of porches) porch(k, e, z, q.zero - 0.7); k.at();
}
export function assemble(k, q) {
  q.parts.forEach((p, j) => {
    const T = topOf(p), R = p.ring; R.forEach((_, i) => wall(k, q, p, i)); if (p.open) { const [a, b, c, d] = R.map(([x, y]) => [x, y, p.z]); k.quad(d, c, b, a, p.wall, S.plaster); }
    if (p.hips) { for (const h of p.hips) hip(k, h, T, h[4] ?? p.pitch, p.roof); return; }
    deck(k, R, T, p.roof, p.hole && [...p.hole].reverse()); for (const [a, b, c, d, col] of p.strips ?? []) k.flat([[a, b], [c, b], [c, d], [a, d]], T - 0.29, col, S.roof);
    if (p.hole) { const H = p.hole, n = H.length; H.forEach((a, i) => { const b = H[(i + 1) % n], L = k.wall(b, a), w = Math.floor(L / 3); k.sheet(0, q.zero - 0.7, L, p.z, 0, PLINTH, S.concrete); k.sheet(0, p.z, L, T, 0, p.wall, S.plaster); k.box(0, 0, T - 0.32, L, 0.24, T, paler(p.wall), S.concrete, 'd'); for (let c = 0; c < w; c++) for (let f = 0; f < p.n; f++) { const x = ((c + 0.5) * L) / w, z0 = Math.max(p.z + f * (p.s ?? 3.3) + 0.85, k.here(x, -0.3) + 0.2), z1 = p.z + f * (p.s ?? 3.3) + 2.7; if (z1 - z0 > 0.6) sash(k, x - 1.05, z0, x + 1.05, z1, 3, GLASS[(c + f) % 3]); } k.at(); }); }
    const xs = R.map((a) => a[0]), ys = R.map((a) => a[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), along = y1 - y0 > x1 - x0, l = along ? y1 - y0 : x1 - x0, w = along ? x1 - x0 : y1 - y0, m = Math.floor(l / 9), spot = (u, v) => (along ? [x0 + v, y0 + u] : [x0 + u, y0 + v]), free = (x, y) => [-1.2, 1.2].every((e) => inside(R, x + e, y) && inside(R, x, y + e)) && !(p.hole && inside(p.hole, x, y)) && !q.parts.some((o) => o !== p && topOf(o) > T && inside(o.ring, x, y));
    for (let c = 0; c < m; c++) { const [x, y] = spot(((c + 0.5) * l) / m + ((c * 7 + j) % 3) - 1, w * (0.35 + 0.1 * ((c * 3 + j) % 4))); if (free(x, y)) k.pole(x, y, T - 0.4, T + 0.3, 0.12, 0.12, 6, '#565450', S.metal); }
    for (const [x, y, col = '#a5a29a'] of p.hatches ?? []) { k.box(x - 1.1, y - 0.8, T - 0.4, x + 1.1, y + 0.8, T + 0.75, col, S.concrete, 'd'); k.box(x - 1.25, y - 0.95, T + 0.75, x + 1.25, y + 0.95, T + 0.85, paler(col), S.metal); }
  });
  q.more?.(k); return { k };
}
