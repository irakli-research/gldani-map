// The ground around the shopping centre and the college between the two avenues, finer than the 10 m grid of the terrain: a level car park below the
// bank of the street, and the terrace of the college with its grass banks. Outlines are those of the map data, heights are assumed after photographs.
// Plain numbers only, so that the terrain can use it before anything is drawn.

/** Axes of a building: a spot (x, y) of the board as metres to the right along its front and metres behind the front */
export const axes = ({ x: ox, y: oy, a }) => { const c = Math.cos(a), s = Math.sin(a); return { to: (x, y) => [(x - ox) * c + (y - oy) * s, (y - oy) * c - (x - ox) * s], from: (u, v) => [ox + u * c - v * s, oy + u * s + v * c] }; };
/** Left end of the front, turn of the front, floor */
export const MARKET = { x: 63.6, y: 99.8, a: -0.4999, z: 72.75, L: 81.6, D: 66.2 };
/** Middle of the plan */
export const COLLEGE = { x: 152.4, y: 178.7, a: 1.0829, z: 77.9, hx: 27.15, hy: 20.5 };
/** Corner between the entrance and the hall; the bow of the front bulges by `out` over a chord from b0 to b1 */
export const POOL = { x: 226.1, y: 140.9, a: -1.6298, z: 74.6, W: 32.3, D: 56.2, b0: 3.1, b1: 30.2, out: 11.4 };
export const market = axes(MARKET), college = axes(COLLEGE), pool = axes(POOL);

const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
/** Distance to the edge of the terrace, a rectangle with round corners; negative on it */
export const terrace = (x, y) => { const [u, v] = college.to(x, y), r = 7, qx = Math.abs(u) - (COLLEGE.hx - 2.6 - r), qy = Math.abs(v) - (COLLEGE.hy - 2.6 - r); return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
/** Metres a bank of the terrace takes to fall by one */
export const FALL = 2.3;
/** Height of the ground at a spot; was: what the coarse terrain says there */
export function height(x, y, was) {
  let z = was; const { L, D, z: floor } = MARKET;
  { const [u, v] = market.to(x, y), low = 1 - smooth(-34, -28, v), a = mix(-5.2, -12, low), b = mix(-0.6, 22, low), lot = smooth(a, b, u) * (1 - smooth(L + 1.5, L + 9, u)) * smooth(-50, -41, v) * (1 - smooth(u > 0 && u < L ? 40 : -1, u > 0 && u < L ? 41 : 6, v)), under = v > 0 ? smooth(0, 1.2, Math.min(u, L - u, D - v)) : 0; z = mix(z, floor - 0.06 + 0.018 * Math.min(v, 0), Math.max(v > 0 && u > 0 && u < L ? 0 : lot, under)); }
  { const [u, v] = college.to(x, y), on = smooth(-40, -31, u) * (1 - smooth(33, 42, u)) * smooth(10, 15, v) * (1 - smooth(38, 46, v)); if (on > 0) z = mix(z, Math.min(z, COLLEGE.z - 0.85), on); } // the car park towards Khizanishvili street lies below the terrace
  { const d = terrace(x, y); if (d < 9) { const up = COLLEGE.z - 0.05, h = d <= 0 ? up : Math.min(Math.max(z, up - d / FALL), up + d / FALL), edge = 1 - smooth(6.5, 9, d); z = mix(z, h, edge); } }
  return z;
}
/** The part of the board with a fine grid, on lines of the coarse one, and its step */
export const PATCH = { x0: 30, y0: 30, x1: 200, y1: 230, D: 1.25 };
/** Whether the finer grid takes the place of a cell of the coarse one */
export const covered = ({ fine: f, D, meta: { x0, y0 } }, i, j) => x0 + i * D >= f.x0 && x0 + i * D < f.x1 && y0 + j * D >= f.y0 && y0 + j * D < f.y1;
