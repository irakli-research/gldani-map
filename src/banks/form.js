// What the banks beside the avenues are made of: the ground close to the walls, finer than the grid of the terrain, the walls and the stairs.
import { Build } from '../bridge/form.js';
import { S } from '../walkway/form.js';
import { hash } from '../util.js';
import { BANKS, ROW, STEP, foot, form, share } from './place.js';

/** Thickness of a wall, how far it stands out of the earth behind it, half the width of a flight of stairs, height of its rails */
const THICK = 0.28, LIP = 0.08, HALF = 1.05, RAIL = 0.95, CONC = [176, 169, 152], IRON = '#56524c';

/** The part of a convex outline on one side of the line x = m + k (y - y0) */
function cut(R, y0, m, k, side) { const o = [], d = ([x, y]) => (x - m - k * (y - y0)) * side; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], a = d(p), b = d(q); if (a >= 0) o.push(p); if (a * b < 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; }

/** Ground of the cells that the grid of the terrain leaves out: positions, normals, triangles. At the foot of a wall it leaps, and the wall stands in the gap */
export function earth({ on, z, height, has, row, grid: { nx, ny, x0, y0, D } }) {
  const P = [], N = [], I = [], seen = new Map(), m = Math.round(D / ROW);
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = j * nx + i, q = on[c] - 1; if (q < 0) continue; const b = BANKS[q], X = x0 + i * D, Y = y0 + j * D;
    // where a neighbour is drawn on the grid, the edge follows it, so that no gap opens
    const edge = (x, y) => { const u = (x - X) / D, v = (y - Y) / D, l = (e, f) => !on[(j + f) * nx + i + e]; if ((u < 1e-6 && l(-1, 0)) || (u > 1 - 1e-6 && l(1, 0))) { const k = c + (u > 0.5 ? 1 : 0); return z[k] * (1 - v) + z[k + nx] * v; } if ((v < 1e-6 && l(0, -1)) || (v > 1 - 1e-6 && l(0, 1))) { const k = c + (v > 0.5 ? nx : 0); return z[k] * (1 - u) + z[k + 1] * u; } return null; };
    for (let r = 0; r < m; r++) {
      const ya = Y + r * ROW, yb = ya + ROW, R = row(ya + ROW / 2), { stair, deep } = has(q, R), fa = foot(b, ya), k = (foot(b, yb) - fa) / ROW, lines = [fa, ...(deep ? [fa + deep * b.s] : [])];
      const put = (x, y, low, tag) => { const e = edge(x, y), h = e ?? height(q, R, x, y, low), key = `${Math.round(x * 100)},${Math.round(y * 100)},${tag}`, old = seen.get(key); if (old != null) return old; const f = foot(b, y), s = 0.4, w = (u, v) => height(q, R, u, v, low), xa = low || (x - s - f) * b.s > 0 ? x - s : x, xb = low || (x + s - f) * b.s > 0 ? x + s : x, dx = (w(xb, y) - w(xa, y)) / Math.max(xb - xa, 1e-3), dy = (w(x + k * s, y + s) - w(x - k * s, y - s)) / (2 * s) - dx * k, l = Math.hypot(dx, dy, 1), n = P.length / 3; P.push(x, y, h); N.push(-dx / l, -dy / l, 1 / l); seen.set(key, n); return n; };
      for (let e = 0; e < m; e++) {
        const xa = X + e * ROW, xb = xa + ROW; let parts = [[[xa, ya], [xb, ya], [xb, yb], [xa, yb]]]; for (const l of lines) parts = parts.flatMap((p) => [cut(p, ya, l, k, 1), cut(p, ya, l, k, -1)].filter((o) => o.length > 2));
        for (const p of parts) { const cx = p.reduce((a, v) => a + v[0], 0) / p.length, cy = p.reduce((a, v) => a + v[1], 0) / p.length, t = (cx - fa - k * (cy - ya)) * b.s, low = t < 0 || t < deep, tag = low ? 'l' : stair ? `s${R}` : 'h', o = p.map(([x, y]) => put(x, y, low, tag)); for (let e = 1; e + 1 < o.length; e++) if (o[0] !== o[e] && o[e] !== o[e + 1] && o[0] !== o[e + 1]) I.push(o[0], o[e], o[e + 1]); }
      }
    }
  }
  return { P, N, I };
}

/** Walls, stairs and rails. Returns the solid parts, the rails for close by, and the sheets that stand for them from afar, as in walkway/form.js */
export function works({ height, has, row, nat }) {
  const k = new Build(), near = new Build(), veil = new Build(), shade = (v) => '#' + CONC.map((c) => Math.round(c * v).toString(16).padStart(2, '0')).join('');
  /** A piece of wall from a to b on the plan, w thick, whose foot and top may slope: heights at a and b */
  const wall = (a, b, w, [za, ta, zb, tb], col, m = S.concrete, patch = 0) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((b[1] - a[1]) / L) * (w / 2), ny = (-(b[0] - a[0]) / L) * (w / 2);
    for (const s of [1, -1]) { const p = [a[0] + nx * s, a[1] + ny * s], q = [b[0] + nx * s, b[1] + ny * s], uv = [[0.55, 0], [0.55, 0], [0.95, 0], [0.95, 0]], up = (e, t0, t1) => [...(e ? q : p), (e ? tb - zb : ta - za) * t1 + (e ? zb : za) + t0]; if (!patch) { k.quad([...p, za], [...q, zb], [...q, tb], [...p, ta], col, m, uv); continue; } k.quad([...p, za], [...q, zb], up(1, 0, 0.8), up(0, 0, 0.8), patch, m, uv); k.quad(up(0, 0, 0.8), up(1, 0, 0.8), [...q, tb], [...p, ta], col, m, [[0.9, 0], [0.9, 0], [0.95, 0], [0.95, 0]]); }
    k.air(1).quad([a[0] + nx, a[1] + ny, ta], [b[0] + nx, b[1] + ny, tb], [b[0] - nx, b[1] - ny, tb], [a[0] - nx, a[1] - ny, ta], col, m); k.air(0.75); for (const [p, z0, z1] of [[a, za, ta], [b, zb, tb]]) k.quad([p[0] + nx, p[1] + ny, z0], [p[0] - nx, p[1] - ny, z0], [p[0] - nx, p[1] - ny, z1], [p[0] + nx, p[1] + ny, z1], col, m);
  };
  BANKS.forEach((b, q) => {
    const at = (f, t) => f + b.s * t; for (let ya = b.y[0]; ya < b.y[1] - 0.01; ya += ROW) {
      const yb = ya + ROW, ym = ya + ROW / 2, r = row(ym), { stair, deep } = has(q, r), fa = foot(b, ya), fb = foot(b, yb), za = nat(fa, ya), zb = nat(fb, yb), ha = share(b, ya) * form(b, ya).wall, hb = share(b, yb) * form(b, yb).wall, h = hash(Math.round(ya * 7) + q * 131), c = shade(0.9 + 0.16 * h);
      if (!stair && !deep && Math.max(ha, hb) > 0.12) wall([at(fa, THICK / 2), ya], [at(fb, THICK / 2), yb], THICK, [za - 0.4, za + ha + LIP, zb - 0.4, zb + hb + LIP], c, S.concrete, hash(Math.round(ya * 11) + q) < 0.3 ? shade(0.74 + 0.4 * h) : 0);
      // the sides of a place dug into the slope
      if (deep) for (const [open, y, f, z, d] of [[!has(q, r - 1).deep, ya, fa, za, r - 1], [!has(q, r + 1).deep, yb, fb, zb, r + 1]]) if (open) for (let t = 0; t < deep; t += 2) { const top = (t) => height(q, d, at(f, t), y, false) + LIP; wall([at(f, t), y], [at(f, t + 2), y], 0.24, [z - 0.4, top(t), z - 0.4, top(t + 2)], c); }
      if (!stair) continue;
      const f = foot(b, ym), z = nat(f, ym), H = share(b, ym) * (form(b, ym).wall + form(b, ym).up), g = STEP[1] / STEP[0], step = shade(1.04), earth = (e, t) => height(q, r + e, at(f, t), ym + (e * ROW) / 2, false); let n = Math.max(Math.round(H / STEP[1]), 1); for (let i = 4; i < n; i++) if (z + (i + 1) * STEP[1] < Math.min(earth(1, i * STEP[0]), earth(-1, i * STEP[0])) - 0.05) { n = i; break; }
      for (let i = 0; i < n; i++) { const t0 = i * STEP[0], t1 = t0 + STEP[0] + (i === n - 1 ? 0.9 : 0), z0 = z + i * STEP[1], z1 = z0 + STEP[1], [y0, y1] = [ym - HALF, ym + HALF], P = (t, y, h) => [at(f, t), y, h]; k.air(0.7).quad(P(t0, y0, i ? z0 : z0 - 0.4), P(t0, y1, i ? z0 : z0 - 0.4), P(t0, y1, z1), P(t0, y0, z1), shade(0.86), S.step); k.air(0.95).quad(P(t0, y0, z1), P(t0, y1, z1), P(t1, y1, z1), P(t1, y0, z1), step, S.step); }
      // a cheek of concrete on either side as high as the earth beside it, and a rail
      const L = n * STEP[0] + 0.3, m = Math.max(Math.round(L / 1.5), 1), line = (t) => z + Math.min(t * g, n * STEP[1]); for (const e of [-1, 1]) { const y = ym + e * (HALF + 0.1), top = (t) => Math.max(line(t) + 0.2, earth(e, t) + 0.06), rail = (t) => Math.max(line(t) + 0.2 + RAIL, top(t) + 0.35); for (let i = 0; i < m; i++) { const [t0, t1] = [(L * i) / m, (L * (i + 1)) / m], A = [at(f, t0), y], B = [at(f, t1), y]; wall(A, B, 0.2, [line(t0) - 0.6, top(t0), line(t1) - 0.6, top(t1)], c); veil.quad([...A, top(t0)], [...B, top(t1)], [...B, rail(t1)], [...A, rail(t0)], IRON, S.rail, [[t0, 0.5], [t1, 0.5], [t1, 1], [t0, 1]]); for (const h of [0, 0.45]) near.air(1).tube([[...A, rail(t0) - h], [...B, rail(t1) - h]], h ? 0.014 : 0.022, 5, IRON, S.metal); near.tube([[...A, top(t0) - 0.05], [...A, rail(t0)]], 0.02, 4, IRON, S.metal); if (i === m - 1) near.tube([[...B, top(t1) - 0.05], [...B, rail(t1)]], 0.02, 4, IRON, S.metal); } }
    }
  }); return { k, near, veil };
}
