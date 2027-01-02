// Shapes of the footbridges: decks on girders, columns in pairs with heads, stairs with landings, railings, the boards along the side,
// the ways through the building with the courtyard and its paved yard.
import { ShapeUtils, Vector2 } from 'three';
import { Build } from '../bridge/form.js';
import { DEEP, DOORS, HOUSE, PARTS, RAIL, at, columns, len, out, run } from './place.js';

/** Surfaces, the last byte of the vertex colour */
export const S = { concrete: 0, deck: 1, rail: 2, dark: 3, grey: 4, metal: 5, hall: 6, plaster: 7, lamp: 8, paving: 9, red: 10, step: 11 };
const CONC = '#9a9486', PALE = '#a8a294', SHADE = '#857f73', IRON = '#4c463f', DECK = '#77736b', STOUT = '#c2baa8', BOARD = { dark: ['#1b1d1f', -0.9, 1.75], grey: ['#5b636b', -0.72, 2.3], red: ['#7e2f2a', -0.6, 1.7] };

/** Solid parts, small parts for close by, and the sheets of the railings. ground(x, y): height of the ground; hole: outline of the courtyard */
export function build(ground, hole) {
  const k = new Build(), near = new Build(), veil = new Build(), all = [k, near, veil];
  /** A bar that runs along the strip and may slope: from u0 to u1, v0 to v1, lower and upper edge at both ends */
  const bar = (u0, u1, v0, v1, b0, t0, b1, t1, col, m = S.concrete, skip = '', a = [0.9, 0.5, 0.8]) => {
    if (!skip.includes('u')) k.air(a[0]).quad([u0, v0, t0], [u1, v0, t1], [u1, v1, t1], [u0, v1, t0], col, m); if (!skip.includes('d')) k.air(a[1]).quad([u0, v1, b0], [u1, v1, b1], [u1, v0, b1], [u0, v0, b0], col, m); k.air(a[2]);
    if (!skip.includes('r')) k.quad([u0, v0, b0], [u1, v0, b1], [u1, v0, t1], [u0, v0, t0], col, m); if (!skip.includes('l')) k.quad([u1, v1, b1], [u0, v1, b0], [u0, v1, t0], [u1, v1, t1], col, m); if (!skip.includes('s')) k.quad([u0, v1, b0], [u0, v0, b0], [u0, v0, t0], [u0, v1, t0], col, m); if (!skip.includes('e')) k.quad([u1, v0, b1], [u1, v1, b1], [u1, v1, t1], [u1, v0, t1], col, m);
  };
  /** A railing from [u, v, z] to [u, v, z]; its sheet carries the bars, posts and rails as they look from afar */
  const rail = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.35) return; const n = Math.max(Math.round(L / 2.4), 1), P = (t, h) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + h]; veil.quad(P(0, 0.04), P(1, 0.04), P(1, RAIL), P(0, RAIL), IRON, S.rail, [[0, 0], [L, 0], [L, 1], [0, 1]]);
    for (const [h, r] of [[RAIL, 0.032], [0.12, 0.018]]) near.air(1).tube([P(0, h), P(1, h)], r, 5, IRON, S.metal); for (let i = 0; i <= n; i++) near.tube([P(i / n, -0.05), P(i / n, RAIL)], 0.024, 4, IRON, S.metal);
  };
  /** Treads along a strip whose bends are R; steps rise towards the higher end */
  const treads = (R, n, w, col, m = S.step) => { const total = Math.abs(R[0][1] - R.at(-1)[1]); for (let i = 1; i < R.length; i++) { const [u0, z0] = R[i - 1], [u1, z1] = R[i], c = Math.max(Math.round((n * Math.abs(z1 - z0)) / total), 1), d = (z1 - z0) / c, t = (u1 - u0) / c; for (let j = 0; j < c; j++) { const a = u0 + j * t, z = z0 + (j + 1) * d; k.air(0.95).quad([a, -w, z], [a + t, -w, z], [a + t, w, z], [a, w, z], col, m); if (d) k.air(0.7).quad([a, -w, Math.min(z, z - d)], [a, w, Math.min(z, z - d)], [a, w, Math.max(z, z - d)], [a, -w, Math.max(z, z - d)], SHADE); } } };

  for (const p of PARTS) {
    const L = len(p), a = Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]), h = p.w / 2, R = run(p), z = (u) => at(p, u); for (const q of all) q.at(p.a[0], p.a[1], 0, a);
    if (p.k === 'deck') {
      const [z0, z1] = p.z; bar(0, L, -h, h, z0 - 0.3, z0, z1 - 0.3, z1, CONC, S.concrete, 'u', [0.95, 0.4, 0.85]); if (p.steps) treads(R, p.steps, h - 0.02, PALE); else k.air(0.95).quad([0, -h + 0.02, z0 + 0.012], [L, -h + 0.02, z1 + 0.012], [L, h - 0.02, z1 + 0.012], [0, h - 0.02, z0 + 0.012], DECK, S.deck);
      const [lo, hi] = p.bent ? [0.27, 0.06] : [0.42, 0.14]; for (const s of [-1, 1]) { const v0 = s > 0 ? h - 0.16 : -h - 0.06, v1 = v0 + 0.22; bar(0, L, v0, v1, z0 - lo, z0 + hi, z1 - lo, z1 + hi, PALE); rail([0, s * (h - 0.05), z0 + hi - 0.04], [L, s * (h - 0.05), z1 + hi - 0.04]); } // the raised edge that the railing stands on
      const [gv, gw] = p.bent?.girders ?? [h > 2 ? h - 0.95 : h - 0.5, 0.24]; for (const v of h > 2 && !p.bent ? [-gv, 0, gv] : [-gv, gv]) bar(0, L, v - gw, v + gw, z0 - DEEP, z0 - 0.3, z1 - DEEP, z1 - 0.3, SHADE, S.concrete, 'u', [0.4, 0.34, 0.5]);
      for (const [i, q] of [[0, p.start], [1, p.end]]) if (q) { const u = i ? L - 0.05 : 0.05, [w, o] = q; rail([u, -h + 0.05, p.z[i] + 0.1], [u, o - w / 2, p.z[i] + 0.1]); rail([u, o + w / 2, p.z[i] + 0.1], [u, h - 0.05, p.z[i] + 0.1]); }
      for (const [u0, u1, s, tall] of p.screen || []) { const v = s * (h - 0.05) - s * 0.05, q = (u, e) => [u, v, z(u) + e], P = [q(u0, 0.16), q(u1, 0.16), q(u1, 0.16 + tall), q(u0, 0.16 + tall)], uv = P.map((a) => [a[0], a[2]]); k.air(0.95).quad(...P, '#b4b5b0', S.grey, uv); k.quad(P[1], P[0], P[3], P[2], '#b4b5b0', S.grey, [uv[1], uv[0], uv[3], uv[2]]); }
      for (const [u0, u1, s, kind] of p.board || []) { // sheets along the side, with the arms of their lamps
        const [col, lo, hi] = BOARD[kind], v = s * (h + 0.2), zb = z0 + lo, zt = z0 + hi, y0 = Math.min(v, v - s * 0.09), y1 = y0 + 0.09, m = S[kind], uv = [[u0, zb], [u1, zb], [u1, zt], [u0, zt]]; k.quad([u0, v, zb], [u1, v, zb], [u1, v, zt], [u0, v, zt], col, m, uv); k.quad([u0, v - s * 0.09, zb], [u1, v - s * 0.09, zb], [u1, v - s * 0.09, zt], [u0, v - s * 0.09, zt], '#4d5054', S.metal);
        k.air(0.9); k.box(u0 - 0.05, y0 - 0.02, zt, u1 + 0.05, y1 + 0.02, zt + 0.07, '#2c2e30', S.metal); k.box(u0 - 0.05, y0 - 0.02, zb - 0.07, u1 + 0.05, y1 + 0.02, zb, '#2c2e30', S.metal); for (const u of [u0, u1]) k.box(u - 0.05, y0 - 0.02, zb, u + 0.05, y1 + 0.02, zt, '#2c2e30', S.metal, 'ud');
        for (let i = 0; i < 5; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / 5; near.air(1).tube([[u, v - s * 0.05, zt], [u, v + s * 0.75, zt + 0.95]], 0.022, 4, '#3a3a3a', S.metal); near.box(u - 0.14, v + s * 0.75 - 0.09, zt + 0.88, u + 0.14, v + s * 0.75 + 0.09, zt + 1, '#55585a', S.metal); k.tube([[u, v - s * 0.12, z0 - 0.3], [u, v - s * 0.12, zt - 0.05]], 0.035, 4, '#3a3a3a', S.metal); }
      }
    } else if (p.k === 'stair') {
      treads(R, p.n, h - 0.16, PALE); for (let i = 1; i < R.length; i++) { const [u0, a0] = R[i - 1], [u1, a1] = R[i]; k.air(0.45).quad([u0, h, a0 - 0.36], [u1, h, a1 - 0.36], [u1, -h, a1 - 0.36], [u0, -h, a0 - 0.36], SHADE, S.concrete); for (const s of [-1, 1]) { const v0 = s > 0 ? h - 0.18 : -h; bar(u0, u1, v0, v0 + 0.18, a0 - 0.4, a0 + 0.2, a1 - 0.4, a1 + 0.2, CONC, S.concrete, i > 1 ? 's' : ''); rail([u0, s * (h - 0.09), a0 + 0.18], [u1, s * (h - 0.09), a1 + 0.18]); } }
      for (let i = 1; i + 1 < R.length; i += 2) { const u = (R[i][0] + R[i + 1][0]) / 2, zt = R[i][1] - 0.36; for (const s of h > 1.4 ? [-1, 1] : [0]) { const v = s * (h - 0.6), g = ground(...out(p, u, v)); if (zt - g > 0.9) { k.air(0.7).box(u - 0.2, v - 0.2, g - 0.5, u + 0.2, v + 0.2, zt - 0.25, CONC, S.concrete, 'du'); } } if (zt - ground(...out(p, u, 0)) > 0.9) bar(u - 0.24, u + 0.24, -h + 0.15, h - 0.15, zt - 0.26, zt, zt - 0.26, zt, SHADE); }
      { const g = Math.min(ground(...out(p, L, h)), ground(...out(p, L, -h))) - 0.6; bar(L - 0.7, L + 0.15, -h, h, g, R.at(-1)[1] + 0.02, g, R.at(-1)[1] + 0.02, PALE); }
    } else if (p.k === 'earth') {
      const g = (u, v) => ground(...out(p, u, v)) - 0.5, lo = Math.min(g(0, h), g(0, -h), g(L, h), g(L, -h)); if (p.steps) treads(R, p.steps, h - 0.15, PALE); else k.air(0.95).quad([0, -h, z(0)], [L, -h, z(L)], [L, h, z(L)], [0, h, z(0)], PALE, S.paving);
      for (const s of [-1, 1]) { const v0 = s > 0 ? h - 0.2 : -h; bar(0, L, v0, v0 + 0.2, lo, z(0) + 0.16, lo, z(L) + 0.16, CONC, S.concrete, 'd'); rail([0, s * (h - 0.1), z(0) + 0.14], [L, s * (h - 0.1), z(L) + 0.14]); } if (z(L) > z(0) || !p.steps) bar(L - 0.2, L + (p.steps ? 1.6 : 0), -h, h, lo, z(L) - (p.steps ? 0.3 : 0.02), lo, z(L) - (p.steps ? 0.3 : 0.02), CONC, S.concrete, 'd');
    } else if (p.k === 'room') {
      const top = Math.max(...p.z) + (p.tall ?? HOUSE.tall), W = '#cbc4b4'; treads(R, 13, h, '#8b867c', S.paving); for (const s of [-1, 1]) k.air(0.42, 1).quad([0, s * h, Math.min(...p.z) - 0.2], [L, s * h, Math.min(...p.z) - 0.2], [L, s * h, top], [0, s * h, top], W, S.plaster); k.air(0.36, 1).quad([0, -h, top], [L, -h, top], [L, h, top], [0, h, top], '#b9b3a6', S.plaster); for (let i = 0; i < 4; i++) { const u = (L * (i + 0.5)) / 4; k.box(u - 0.6, -0.09, top - 0.06, u + 0.6, 0.09, top - 0.01, '#fff4dc', S.lamp); }
    }
  }
  for (const q of all) q.at();
  /** A round shaft; the shader reads the second pair of numbers of a corner as openness to the sky and light of the gallery, not as a place on the tube */
  const shaft = (...a) => { const i = k.u.length; k.tube(...a); for (let j = i; j < k.u.length; j += 2) [k.u[j], k.u[j + 1]] = k.w; };
  for (const c of columns()) { // a thick round shaft with a square head, and the beam across that the girders lie on; or a thicker one, wide at its foot, right under a heavy beam
    const g = ground(c.x, c.y) - 0.5, r = c.slim ? 0.3 : 0.5; k.at(c.x, c.y, 0, c.a).air(0.75); if (c.stout) { const F = [[-0.5, 1.18], [0, 1.18], [0.08, 1.15], [0.22, 1.095], [0.45, 1.055], [0.85, 1.025], [1.3, 1], [c.z1 - g - 0.45, 0.955]]; shaft(F.map(([e]) => [0, 0, g + 0.5 + e]), (t) => c.r * F[Math.round(t * (F.length - 1))][1], 22, STOUT, S.concrete); continue; } shaft([[0, 0, g], [0, 0, c.z1 - 0.45]], (t) => r * (1.08 - 0.2 * t), 14, CONC, S.concrete); const b = r * 0.95, t = r * 1.42, z0 = c.z1 - 0.62, z1 = c.z1 - 0.1; for (let i = 0; i < 4; i++) { const A = [[-1, -1], [1, -1], [1, 1], [-1, 1]], [p, q] = [A[i], A[(i + 1) % 4]]; k.quad([p[0] * b, p[1] * b, z0], [q[0] * b, q[1] * b, z0], [q[0] * t, q[1] * t, z1], [p[0] * t, p[1] * t, z1], CONC, S.concrete); } k.box(-t, -t, z1, t, t, c.z1, CONC, S.concrete);
  } k.at();
  for (const p of PARTS) for (const u of p.cols || []) {
    const h = p.w / 2, z = at(p, u) - DEEP; k.at(p.a[0], p.a[1], 0, Math.atan2(p.b[1] - p.a[1], p.b[0] - p.a[0]));
    if (p.bent) { // its lower edges are cut off a little
      const [a, d, w] = p.bent.beam, c = 0.09, O = [[-a, z], [-a, z - d + c], [-a + c, z - d], [a - c, z - d], [a, z - d + c], [a, z]]; for (let i = 0; i + 1 < O.length; i++) { const [[e, f], [m, n]] = [O[i], O[i + 1]]; k.air([0.72, 0.5, 0.42, 0.5, 0.72][i]).quad([u + e, w, f], [u + e, -w, f], [u + m, -w, n], [u + m, w, n], STOUT, S.concrete); }
      k.air(0.5).quad([u - a, -w, z], [u + a, -w, z], [u + a, w, z], [u - a, w, z], SHADE, S.concrete); k.air(0.9); for (const s of [-1, 1]) { const E = [[-a, z - d + c], [a, z - d + c], [a, z], [-a, z]], B = [[-a + c, z - d], [a - c, z - d], [a, z - d + c], [-a, z - d + c]]; for (const Q of [E, B]) { const P = Q.map(([e, f]) => [u + e, s * w, f]); k.quad(...(s < 0 ? P : P.reverse()), '#d3ccbd', S.concrete); } }
      continue;
    }
    bar(u - 0.5, u + 0.5, -h + 0.25, h - 0.25, z - 0.5, z, z - 0.5, z, SHADE, S.concrete, 'u', [0.5, 0.45, 0.7]);
  } k.at();
  // the building with the courtyard: ways in and out, the paved yard one storey up
  const { x0, x1, west, east, half, tall, yard } = HOUSE, up = Math.max(...PARTS.find((p) => p.k === 'room').z);
  for (const [x, y, z, [c, d], deep, w] of [[x0, west.y, up, [-1, 0], 0, half], [west.x, west.y, yard, [1, 0], 0, half], [east.x, east.y, yard, [-1, 0], 0, half], [x1, east.y, up, [1, 0], 0, half], [-101.3, -897.9, 48.6, [-1, 0], 0, 2.1], ...DOORS]) { // deep: 0 for a way that one sees and walks through
    const box = (...a) => k.box(...a, S.concrete); k.at(x, y, 0, Math.atan2(d, c)).air(0.8); if (deep) k.quad([0.05, -w, z], [0.05, w, z], [0.05, w, z + tall], [0.05, -w, z + tall], '#' + [w * 40, tall * 40, deep * 10].map((q) => Math.round(q).toString(16).padStart(2, '0')).join(''), S.hall, [[-w, 0], [w, 0], [w, tall], [-w, tall]], [1, 0, 0]);
    k.air(0.85); for (const s of [-1, 1]) box(-0.05, Math.min(s * w, s * (w + 0.4)), z - 0.3, 0.38, Math.max(s * w, s * (w + 0.4)), z + tall + 0.35, PALE); box(-0.05, -w, z + tall, 0.38, w, z + tall + 0.35, PALE); box(-0.05, -w - 0.5, z + tall + 0.35, 1.05, w + 0.5, z + tall + 0.5, CONC);
  } k.at();
  if (hole) { const V = hole.map((p) => new Vector2(p[0], p[1])), i0 = k.v; k.air(0.7); for (const [x, y] of hole) k.vert([x, y, yard], [0, 0, 1], '#726e67', S.deck, 0.9, 0); for (const t of ShapeUtils.triangulateShape(V, [])) k.i.push(i0 + t[0], i0 + t[1], i0 + t[2]); }
  return { k, near, veil };
}
