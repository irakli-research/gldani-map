// The metal garages of the yards, after a photograph of a row in Gldani that was looked at only: put together in the nineties from what was at hand, rusty and out of line. Every garage stands a little further
// forward or back than its neighbour, under a sheet that hangs over by a different length at each corner; its gate is of waves of tin, of flat sheet in a frame of angle iron, of painted bars with a sheet behind them,
// an open cage of bars, or of pieces of anything. About one in eight has walls of blocks: those with a slab for a roof (garages.js). Which garage is how is by rule. Their surfaces are drawn in ironGL.js.
import { hash } from '../util.js';
import { packed } from './garages.js';

/** Rows that the map calls garages but that have shops in them: they keep plain walls, so that no eave or post stands in a shop front */
export const TRADING = new Set([1241146697, 1342982671, 1342982692, 1342982915, 1342982917, 1343594195, 292623960]);
/** What a piece is, in ironGL.js too */
export const PIECE = { waves: 0, flat: 1, bars: 2, cage: 3, mixed: 4, blocks: 5, steel: 6, under: 7, roof: -1 };
const T = PIECE, total = (L) => L.reduce((s, q) => s + q[1], 0), draw = (L) => { const all = total(L); return (h) => { let t = h * all; for (const [v, n] of L) if ((t -= n) < 0) return v; return L[0][0]; }; };
const GATE = draw([[T.waves, 21], [T.flat, 21], [T.bars, 23], [T.cage, 20], [T.mixed, 15]]);
const SKIN = draw([['#6b4b3a', 13], ['#7a5642', 9], ['#5b4338', 8], ['#8b8f8d', 12], ['#a0a39f', 10], ['#b7b6ac', 7], ['#c3c1b6', 5], ['#9c884e', 5], ['#8c8349', 4], ['#637b68', 5], ['#6d8473', 4], ['#6d8190', 4], ['#5e7285', 3], ['#7c4334', 6], ['#74777a', 5]]); // bare rust, zinc, dirty white, ochre, green, blue, red lead, grey
const BARS = draw([['#a08d4e', 9], ['#8f8549', 5], ['#6b4b3a', 9], ['#667a68', 4], ['#8b8f8d', 4], ['#6d8190', 2], ['#7c4334', 2]]); // most painted ones on the photograph are ochre
const STEEL = draw([['#5f4436', 12], ['#6f4d3a', 8], ['#9a874c', 5], ['#5d6f60', 3], ['#77797a', 3]]), BLOCK = draw([['#9d968a', 3], ['#8f887e', 3], ['#a89f91', 2]]);

/** Which way four corners face */
const across = ([a, b, c, d]) => { const u = c.map((v, i) => v - a[i]), w = d.map((v, i) => v - b[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
/**
 * One garage. r: from roofs() in garages.js, id: of the building, zb: foot of the walls, piece: what takes one quad:
 * piece([x, y, z] four times, counter-clockwise from the lower left, normal, kind, colour in one number, [u, height above the ground] of the corners, width, height, number from 0 to 1); of a roof only as far as the colour
 */
export function garage(r, id, zb, piece) {
  const N = r.ring.length, [c, s] = r.dir, own = (k) => hash(id * 173 + r.key * 37 + k * 7.31), skin = (k) => packed(SKIN(own(k))), steel = packed(STEEL(own(1))), block = packed(BLOCK(hash(id * 7 + 1)));
  for (const m of r.walls) {
    const p = r.ring[m], q = r.ring[(m + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.05) continue; const t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o = [t[1], -t[0]], foot = Math.min(zb, r.g - 0.4), front = r.door && (o[1] * c - o[0] * s) * r.door > 0.85 && L > 1.7;
    const at = (u, v, z) => [p[0] + t[0] * u + o[0] * v, p[1] + t[1] * u + o[1] * v, z], roof = (u) => p[2] + ((q[2] - p[2]) * u) / L, dev = (k, by) => (own(k) - 0.5) * 2 * by;
    /** An upright sheet from u0, v0 to u1, v1; z: heights of the four corners */
    const sheet = (u0, v0, u1, v1, z, kind, colour, seed) => { const w = Math.hypot(u1 - u0, v1 - v0), d = [(t[0] * (u1 - u0) + o[0] * (v1 - v0)) / w, (t[1] * (u1 - u0) + o[1] * (v1 - v0)) / w]; piece(at(u0, v0, z[0]), at(u1, v1, z[1]), at(u1, v1, z[2]), at(u0, v0, z[3]), [d[1], -d[0], 0], kind, colour, [[0, z[0] - r.g], [w, z[1] - r.g], [w, z[2] - r.g], [0, z[3] - r.g]], w, Math.max(z[2], z[3]) - r.g, seed); };
    if (!front) { const kind = r.tin ? (own(20 + m) < 0.72 ? T.waves : T.mixed) : T.blocks; sheet(0, 0, L, 0, [foot, foot, roof(L), roof(0)], kind, r.tin ? skin(30 + m) : block, own(40 + m)); continue; }
    const h = own(2), back = !r.tin ? 0.02 : h < 0.3 ? 0.03 : h < 0.78 ? 0.08 + 0.6 * (h - 0.3) : 0.4 + 1.6 * (h - 0.78), z0 = r.g, clear = Math.min(roof(0), roof(L)) - z0; // how far the wall stands back under its roof
    // the wall round the gate
    sheet(0, -back, L, -back, [foot, foot, roof(L), roof(0)], r.tin ? (own(3) < 0.6 ? T.waves : T.mixed) : T.blocks, r.tin ? skin(4) : block, own(5));
    if (back > 0.05) { sheet(0, 0, 0, -back, [foot, foot, roof(0), roof(0)], T.waves, skin(6), own(7)); sheet(L, -back, L, 0, [foot, foot, roof(L), roof(L)], T.waves, skin(8), own(9)); }
    // the gate: two leaves that hang a little askew, now and then one that no longer shuts; a narrow garage has one
    const kind = r.tin ? GATE(own(10)) : own(10) < 0.5 ? T.flat : T.waves, wide = Math.min(L - 0.24, 2.4 + 0.45 * own(11)), top = Math.min(clear - 0.12, 1.98 + 0.4 * own(12)), a = Math.max(0.1, Math.min(L - wide - 0.1, (L - wide) / 2 + dev(13, 0.16))), whole = kind === T.cage && own(14) < 0.6, colour = kind === T.bars ? packed(BARS(own(15))) : skin(15), v = 0.05 - back;
    const leaf = (u0, u1, k, turn, open) => { const near = v + open, sag = turn * (0.09 * own(k) ** 2 - 0.01), z = (e, by, way) => z0 + e - sag * way + dev(k + by, 0.03); sheet(u0, turn > 0 ? v : near, u1, turn > 0 ? near : v, [z(0.09, 0, 0), z(0.09, 1, 1), z(top, 2, 1), z(top, 3, 0)], kind, own(k + 4) < 0.14 && kind !== T.bars ? skin(k + 5) : colour, own(k + 6)); }; // it sinks away from its hinges
    if (whole || wide < 2) leaf(a, a + wide, 50, 1, 0); else { const x = own(16), gap = x < 0.1 ? 0.1 + 2 * x : 0.03 * own(17), mid = a + wide * (0.5 + dev(18, 0.04)); leaf(a, mid - 0.012, 60, 1, own(19) < 0.5 ? gap : 0.01); leaf(mid + 0.012, a + wide, 70, -1, own(19) < 0.5 ? 0.01 : gap); }
    if (!r.tin) { sheet(a - 0.12, v - 0.01, a + wide + 0.12, v - 0.01, [z0 + top + 0.04, z0 + top + 0.04, z0 + top + 0.2, z0 + top + 0.2], T.steel, steel, own(21)); } // an iron beam over the gate
    else { // posts and a rail of angle iron, none of them quite upright; some stand up above the roof
      const e = 0.035, post = (u, k) => { const lean = dev(k, 0.05), out = dev(k + 1, 0.04), tall = own(k + 2) < 0.4 ? 0.12 + 0.75 * own(k + 3) : -0.06, zt = roof(Math.min(Math.max(u, 0), L)) + tall, x = [[-e, 0.1], [e, 0.1], [e, 0.02], [-e, 0.02]]; for (let i = 0; i < (tall > 0 ? 4 : 3); i++) { const [[u0, v0], [u1, v1]] = [x[(i + 3) % 4], x[i]], w = Math.hypot(u1 - u0, v1 - v0), d = [(t[0] * (u1 - u0) + o[0] * (v1 - v0)) / w, (t[1] * (u1 - u0) + o[1] * (v1 - v0)) / w]; piece(at(u + u0, v0, z0 - 0.3), at(u + u1, v1, z0 - 0.3), at(u + u1 + lean, v1 + out, zt), at(u + u0 + lean, v0 + out, zt), [d[1], -d[0], 0], T.steel, steel, [[0, -0.3], [w, -0.3], [w, zt - z0], [0, zt - z0]], w, zt - z0, own(k + 4)); } };
      post(0.04, 80); if (r.last ? true : own(22) < 0.35) post(L - 0.05, 90);
      const zr = z0 + top + 0.02, tilt = dev(23, 0.05); sheet(0.05, v + 0.035, L - 0.05, v + 0.035, [zr, zr + tilt, zr + tilt + 0.07, zr + 0.07], T.steel, steel, own(24)); piece(at(0.05, v, zr), at(L - 0.05, v, zr + tilt), at(L - 0.05, v + 0.035, zr + tilt), at(0.05, v + 0.035, zr), [0, 0, -1], T.under, steel, [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], L, 0.1, 0);
    }
    // the edge of the roof: sheets that end where they end, each corner at its own length and height
    const n = r.tin && own(25) < 0.7 ? 2 : 1, cut = n === 2 ? [0, L * (0.35 + 0.3 * own(26)), L] : [0, L], tin = r.paint ?? packed(r.colour), thick = r.tin ? 0.035 : 0.13;
    for (let i = 0; i < n; i++) {
      const u0 = cut[i], u1 = cut[i + 1], by = r.tin ? [0.06 + 0.46 * own(100 + i * 4), 0.06 + 0.46 * own(101 + i * 4)] : [0.22, 0.22], down = r.tin ? [0.22 * own(102 + i * 4) ** 2 - 0.02, 0.22 * own(103 + i * 4) ** 2 - 0.02] : [0, 0], lift = i ? 0.012 : 0, A = at(u0, 0, roof(u0) + lift), B = at(u1, 0, roof(u1) + lift), C = at(u1, by[1], roof(u1) + lift - down[1]), D = at(u0, by[0], roof(u0) + lift - down[0]), low = ([x, y, z]) => [x, y, z - thick];
      piece(A, D, C, B, r.n, T.roof, tin); // drawn as the roof, so that its waves run on
      piece(low(D), low(C), C, D, [o[0], o[1], 0], r.tin ? T.steel : T.blocks, tin, [[0, 1], [u1 - u0, 1], [u1 - u0, 1 + thick], [0, 1 + thick]], u1 - u0, 9, own(28));
      const U = [low(at(u0, -back, roof(u0))), low(at(u1, -back, roof(u1))), low(C), low(D)]; piece(...U, across(U), T.under, steel, [[u0, 0], [u1, 0], [u1, back + by[1]], [u0, back + by[0]]], L, 1, own(29));
    }
  }
  for (const [m, low] of r.sides) { const p = r.ring[m], q = r.ring[(m + 1) % N], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, z = low - 0.35; if (Math.max(p[2], q[2]) > z) piece([p[0], p[1], Math.min(z, p[2] - 0.01)], [q[0], q[1], Math.min(z, q[2] - 0.01)], q, p, [(q[1] - p[1]) / L, (p[0] - q[0]) / L, 0], r.tin ? T.waves : T.blocks, r.tin ? skin(110 + m) : block, [[0, z - r.g], [L, z - r.g], [L, q[2] - r.g], [0, p[2] - r.g]], L, p[2] - r.g, own(120 + m)); }
}
