// Supermarkets of the chains as shops with real rooms: which fronts of src/shops get one, how far the hall reaches into its house, who works there.
// Their glass hangs before a closed wall. The wall stays as it is: when a hall is on show, its pane is punched through whatever was drawn behind it (HOLE in look.js).
import { HUNG } from '../rows/index.js';
import { hall } from '../shops/brands.js';
import { crowd, market, plan } from './market.js';

/** Metres that a hall reaches into the house at most, and that it needs at least; under a roof lower than HEAD nobody stands, a head would show above it */
const FAR = 14, LEAST = 3.2, HEAD = 1.95;
/** How far one can go from a spot straight into a house before its next outer wall */
export function deep(R, x, y, nx, ny) {
  let t = 1e9; for (let i = 0; i < R.length; i++) { const [ax, ay] = R[i], [bx, by] = R[(i + 1) % R.length], ex = bx - ax, ey = by - ay, q = nx * ey - ny * ex; if (Math.abs(q) < 1e-9) continue; const s = ((ax - x) * ey - (ay - y) * ex) / q, u = ((ax - x) * ny - (ay - y) * nx) / q; if (s > 0.4 && u >= -1e-6 && u <= 1 + 1e-6 && s < t) t = s; } return t;
}
/** The shop behind a front f of src/shops with its measures g, in the form of place.js; nothing where the house is too shallow */
export function behind(f, g) {
  if (!g.hall) return null; const I = g.inner / 2, c = Math.cos(f.a), s = Math.sin(f.a), D = Math.min(FAR, ...[-0.98, -0.5, 0, 0.5, 0.98].map((q) => deep(f.b.rings[0], f.x + c * I * q, f.y + s * I * q, -s, c))) - 0.35; if (D < LEAST) return null;
  const x0 = -I + 0.03, x1 = I - 0.03, y0 = 0.02, P = plan(x1 - x0, D - y0, g.dx - x0, f.seed), hours = [f.open, f.close];
  return { chain: true, zero: 0, hours, make: 'market', panes: [[-I, -0.03, I, -0.03, 0.04, g.zs - 0.01, g.n, 0]], rooms: [{ x0, y0, x1, y1: D, z0: 0.015, z1: Math.max(g.H - 0.04, g.zs + 0.1), make: 'market', lit: hours, hall: g.hall, plan: P, dx: g.dx - x0, crew: f.b.zr - f.z < HEAD ? [] : crowd(P, x1 - x0, D - y0, g.hall.staff, [x0, y0]) }] };
}
/**
 * Supermarkets in buildings with a model of their own: their glass is part of that model, so what is written down here is where it hangs.
 * number of the building: { ka: chain, hung: which of the pieces hung on an ordinary building, turn: degrees that the front is turned in the model, off: metres from the model's origin to the glass,
 * x: the hall from and to along the front, floor, top, dx: the door, G: panes [from, to, foot, top, wings, (nearer to the street by)], far: its depth where the outline has a notch, pale: light frames }
 * After photographs (sources in the README): which panes belong to the shop, door, boards. ASSUMED: width of the hall where the wall is closed, its depth, the floor behind a closed sill.
 */
export const OWN = {
  184340089: { ka: 'სპარი', turn: 0, off: -0.17, x: [6.6, 18.2], floor: 1.72, top: 4.35, dx: 15.1, G: [[7.2, 9.4, 1.95, 3.59, 2], [10, 11.4, 1.95, 3.59, 2], [12.5, 14.2, 2.1, 4.05, 2], [16.1, 17.7, 2.1, 4.05, 2]], pale: true },
  190556274: { ka: 'ნიკორა', turn: 0, off: -0.1, x: [16.85, 22.15], floor: 0, top: 3.4, dx: 19.5, far: 8.5, G: [[17.05, 21.95, -0.04, 3.05, 3]] },
  190556328: { ka: 'ლიბრე', turn: 0, off: -0.4, x: [23.9, 47.85], floor: 3.8, top: 8.4, dx: 36.7, G: [[24.06, 29.4, 3.64, 8.3, 4], [29.45, 38.6, 3.86, 8.3, 7], [38.65, 47.7, 4.01, 8.3, 7]] },
  1073291697: { ka: 'სპარი', turn: 0, off: 0, x: [14.6, 21], floor: 2.4, top: 5.1, dx: 18.3, G: [[15.2, 20.4, 2.6, 4.85, 5]] },
  1342982812: { ka: 'ლიბრე', hung: 'cheapmarket', turn: 244.9, off: 0.26, x: [-10.2, 7.7], floor: 0.98, top: 3.6, dx: -5.7, G: [[-9.64, -7.84, 1.09, 3.07, 2], [-3.64, -0.84, 1.09, 3.07, 3], [4.36, 7.16, 1.09, 3.07, 3]] },
  1342982960: { ka: 'ორი ნაბიჯი', turn: 0.5, off: -0.06, x: [-0.05, 9.1], floor: 0.5, top: 3.75, dx: 6.9, G: [[0, 8.6625, 0.55, 3.4, 6], [6.18, 7.62, 0.61, 2.47, 2, 0.13]] },
  190556275: { ka: 'ევროპროდუქტი', turn: 179.7, off: 7.72, x: [-0.3, 19.6], floor: 0.72, top: 3.9, dx: 9.2, G: [[-0.03, 6.36, 1.65, 3.4, 5], [8.29, 10.19, 0.8, 2.88, 2, 0.01], [13.07, 19.46, 1.65, 3.4, 5]], pale: true },
  1073350054: { ka: 'სპარი', turn: 0, off: -0.25, x: [14.8, 22.7], floor: -0.62, top: 2.9, dx: 17.5, G: [[14.95, 22.75, -0.75, 2.45, 6]] },
  1243550647: { ka: 'ორი ნაბიჯი', turn: -24.7, off: 12.61, x: [0.3, 7.9], floor: 0.5, top: 3.4, dx: 3.2, far: 7.5, G: [[0.63, 3.99, 0.55, 2.9, 2], [4.23, 7.59, 0.55, 2.9, 2]] },
  1060260776: { ka: 'სპარი', turn: 171.2, off: 10.37, x: [-4, 12.1], floor: 1.88, top: 4.7, dx: 3.1, G: [[-3.69, 0.01, 1.95, 4.3, 2], [0.25, 3.94, 1.95, 4.3, 2], [8.11, 11.81, 1.95, 4.3, 2]] },
  22435624: { ka: 'ლიბრე', turn: -10.3, off: 21.37, x: [22.9, 29.9], floor: 1.48, top: 4.2, dx: 25.5, G: [[23.13, 26.27, 1.55, 3.7, 2], [26.51, 29.65, 1.55, 3.7, 2]] },
  292052830: { ka: 'ორი ნაბიჯი', turn: 180, off: 21.23, x: [-13.6, -6.6], floor: 3.88, top: 7, dx: -10.1, G: [[-13.35, -6.85, 3.95, 6.7, 5]] },
  1342982816: { ka: 'ორი ნაბიჯი', hung: 'moretisouth', turn: 90, off: -3.75, x: [-22, -14.6], floor: 2.8, top: 6, dx: -18.3, G: [[-21.8, -14.8, 2.87, 5.62, 5]] },
  352513657: { ka: 'კარფური', turn: 0, off: -3.76, x: [26, 46], floor: 0.03, top: 5.3, dx: 36.05, G: [[33.85, 38.25, 0.05, 3.65, 4], [39.9, 40.8, 0.12, 4.3, 1]] },
  587716963: { ka: 'ფრესკო', turn: 0, off: 0.012, x: [42.6, 71.6], floor: 0.2, top: 4.4, dx: 46.7, G: [[42.9, 50.5, 0.3, 2.22, 8], [58, 71.3, 0.3, 2.22, 14]], bare: true },
};
/** The same as behind(), for a building b of that list; nothing where its model is not on the map */
export function own(b) {
  const o = OWN[b.osm]; if (!o) return null; const h = o.hung && (HUNG[b.osm] || []).find((q) => q[4].make.name === o.hung), P = o.hung ? h && { x: h[0], y: h[1], z: h[2], a: h[3] } : b.model; if (!P) return null;
  const a = P.a + (o.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), mx = (o.x[0] + o.x[1]) / 2, x = P.x + mx * c + o.off * s, y = P.y + mx * s - o.off * c, I = (o.x[1] - o.x[0]) / 2, D = o.far || Math.max(Math.min(FAR, ...[-0.95, -0.5, 0, 0.5, 0.95].map((q) => deep(b.rings[0], x + c * I * q - s * 0.3, y + s * I * q + c * 0.3, -s, c) + 0.3)) - 0.35, LEAST), M = hall({ cat: 'grocery', ka: o.ka }), x0 = -I + 0.03, x1 = I - 0.03, y0 = 0.02, seed = Math.abs(Math.sin(b.osm % 9973)), Q = plan(x1 - x0, D - y0, o.dx - mx - x0, seed), hours = [9, 23];
  const panes = o.G.map(([u, v, z, t, n, out = 0]) => [u - mx, -0.02 - out, v - mx, -0.02 - out, z - o.floor, t - o.floor, n, 0]), f = { b, own: true, p: { cat: 'grocery', ka: o.ka }, x, y, z: P.z + o.floor, a, w: I * 2, open: 9, close: 23, seed, m: { hall: M } };
  return { f, shop: { chain: true, zero: 0, hours, make: 'market', panes, rooms: [{ x0, y0, x1, y1: D, z0: 0.015, z1: o.top - o.floor, make: 'market', lit: hours, hall: M, plan: Q, dx: o.dx - mx - x0, frames: o.bare ? null : { P: panes, col: o.pale ? '#c9cccb' : '#1b1d1f' }, crew: crowd(Q, x1 - x0, D - y0, M.staff, [x0, y0]) }] } };
}
export { market };
