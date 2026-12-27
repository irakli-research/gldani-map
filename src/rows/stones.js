// Walls of natural stone, drawn on the sheet of the street and laid on the walls in metres: flat stones of many shapes without order, and squared slabs in courses.
import { S } from './kit.js';

/** Number from 0 to 1, always in the same order */
const dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Flat stones of many shapes laid without order, W by H metres. a, b: how wide and high a stone is; gap: half a joint; joint, tone, line: colours */
export const rubble = ({ W, H, a: A, b: C, gap = 0.009, seed = 4711, joint, tone, line }) => (c, w, h) => {
  const r = dice(seed), nx = Math.ceil(W / A) + 2, ny = Math.ceil(H / C) + 2, G = Array.from({ length: ny }, (_, j) => Array.from({ length: nx }, (_, i) => [(i - 0.5 + (j % 2) * 0.5 + 0.86 * (r() - 0.5)) * A, (j - 0.5 + 0.86 * (r() - 0.5)) * C]));
  c.fillStyle = joint; c.fillRect(-2, -2, w + 4, h + 4);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [x, y] = G[j][i]; let P = [[x - 1, y - 1], [x + 1, y - 1], [x + 1, y + 1], [x - 1, y + 1]];
    for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const o = G[j + q]?.[i + p]; if (!o || (!p && !q)) continue; const dx = o[0] - x, dy = o[1] - y, l = Math.hypot(dx, dy), m = l / 2 - gap, f = ([u, v]) => ((u - x) * dx + (v - y) * dy) / l - m, N = []; P.forEach((s, e) => { const t = P[(e + 1) % P.length], d0 = f(s), d1 = f(t); if (d0 <= 0) N.push(s); if (d0 * d1 < 0) { const g = d0 / (d0 - d1); N.push([s[0] + (t[0] - s[0]) * g, s[1] + (t[1] - s[1]) * g]); } }); P = N; }
    if (P.length < 3) continue; const at = P.map(([u, v]) => [(u / W) * w, (v / H) * h]); c.fillStyle = tone[Math.floor(r() * tone.length)]; c.beginPath(); at.forEach((p) => c.lineTo(...p)); c.closePath(); c.fill(); c.strokeStyle = line; c.lineWidth = 1.2; c.stroke();
    for (let e = 0; e < 5; e++) { const [p, q] = [at[Math.floor(r() * at.length)], [(x / W) * w, (y / H) * h]], t = 0.25 + 0.5 * r(); c.fillStyle = r() < 0.5 ? 'rgba(255,248,226,.16)' : 'rgba(84,76,60,.13)'; c.beginPath(); c.ellipse(q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t, 7 + 9 * r(), 3 + 4 * r(), r() * 3, 0, 7); c.fill(); } }
};
/** Squared slabs of tuff in courses of uneven height, W by H metres. low, high: heights of the courses; tone: colours, the first ones more often */
export const ashlar = ({ W, H, low = 0.2, high = 0.44, seed = 97, joint, tone, line }) => (c, w, h) => {
  const r = dice(seed), k = w / W, box = (x, z, a, b) => {
    c.fillStyle = tone[Math.floor(r() ** 1.35 * tone.length)]; c.fillRect(x * k + 0.6, z * k + 0.6, a * k - 1.2, b * k - 1.2);
    for (let i = 0; i < 4; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,248,226,.13)' : 'rgba(88,78,58,.12)'; c.beginPath(); c.ellipse((x + a * r()) * k, (z + b * r()) * k, (0.05 + a * 0.3 * r()) * k, (0.02 + b * 0.22 * r()) * k, r() * 0.6 - 0.3, 0, 7); c.fill(); }
    c.fillStyle = line; c.fillRect(x * k, (z + b) * k - 1.4, a * k, 1.4); if (r() < 0.5) c.fillRect((x + a) * k - 1.2, z * k, 1.2, b * k);
  };
  c.fillStyle = joint; c.fillRect(-2, -2, w + 4, h + 4);
  for (let z = 0; z < H;) { const b = low + (high - low) * r(); for (let x = -0.4 * r(); x < W;) { const a = 0.26 + 0.62 * r() * r() + 0.2 * r(); if (b > 0.36 && r() < 0.24) { const t = b * (0.4 + 0.2 * r()); box(x, z, a, t); box(x, z + t, a, b - t); } else box(x, z, a, b); x += a; } z += b; }
};
/** A drawing with its key on the sheet, its size in metres and in pixels to the metre */
export const drawn = (name, px, make, o) => ({ name, W: o.W, H: o.H, px, draw: make(o) });
/** Wall of drawn stone in the plane y between x0 and x1, from z0 up to z1 at the left and z2 at the right end. from: corner of the drawing [m, m]; up: the drawing stands upright, its long side along the height */
export function stone(k, D, x0, z0, x1, z1, y, { z2 = z1, from = [0, 0], up = false, flip = false } = {}) {
  const { W, H } = D, o = k.page.room(D.name, W * D.px, H * D.px, D.draw), [u0, v0] = o[0], [u1, v1] = o[2], uv = (x, z) => { let [a, b] = up ? [z - z0, x - x0] : [x - x0, z - z0]; a = Math.min((a + from[0]) / W, 1); b = Math.min((b + from[1]) / H, 1); if (flip) b = 1 - b; return [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b]; };
  return k.quad([x0, y, z0], [x1, y, z0], [x1, y, z2], [x0, y, z1], '#ffffff', S.picture, [uv(x0, z0), uv(x1, z0), uv(x1, z2), uv(x0, z1)]);
}
/** Longer wall of drawn stone: the drawing goes on as in a mirror. from: metres into the drawing; base: height of its lower edge; cuts: openings [x0, z0, x1, z1]; top(x): upper edge, straight between the knots */
export function masonry(k, D, x0, z0, x1, z1, y, { from = 0, base = z0, cuts = [], top = null, knots = [] } = {}) {
  const { W, H } = D, o = k.page.room(D.name, W * D.px, H * D.px, D.draw), [u0, v0] = o[0], [u1, v1] = o[2], T = top ?? (() => z1), X = new Set([x0, x1, ...knots, ...cuts.flatMap((c) => [c[0], c[2]])]); for (let i = Math.ceil((from + 1e-6) / W); i * W - from < x1 - x0 - 1e-6; i++) X.add(x0 + i * W - from);
  const xs = [...X].filter((x) => x >= x0 && x <= x1).sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i++) { const [a, b] = [xs[i], xs[i + 1]]; if (b - a < 1e-4) continue; const n = Math.floor(((a + b) / 2 - x0 + from) / W), U = (x) => { const t = (x - x0 + from) / W - n; return u0 + (u1 - u0) * Math.min(Math.max(n % 2 ? 1 - t : t, 0), 1); }, V = (z) => v0 + (v1 - v0) * Math.min(Math.max((z - base) / H, 0), 1);
    const put = (l, r, m, s) => { if (Math.max(m - l, s - r) > 1e-4) k.quad([a, y, l], [b, y, r], [b, y, s], [a, y, m], '#ffffff', S.picture, [[U(a), V(l)], [U(b), V(r)], [U(b), V(s)], [U(a), V(m)]]); }; let z = z0;
    for (const c of cuts.filter((c) => c[0] < b - 1e-4 && c[2] > a + 1e-4).sort((p, q) => p[1] - q[1])) { if (c[1] > z) put(z, z, c[1], c[1]); z = c[3]; } put(z, z, T(a), T(b)); }
}
