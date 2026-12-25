// Car bodies as smooth surfaces. A body is described by a few curves along its length (metres, +x is forward, +y the left side);
// a cross-section is worked out at every station, wheel arches are cut out of its lower edge.
import { clamp, lerp, smooth } from '../util.js';

/** Smooth curve through points that never swings past them */
export function curve(P) {
  const n = P.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = P[i + 1][0] - P[i][0]; d[i] = (P[i + 1][1] - P[i][1]) / h[i]; }
  for (let i = 0; i < n; i++) m[i] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]);
  return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const t = (x - P[i][0]) / h[i], a = t * t, b = a * t; return (2 * b - 3 * a + 1) * P[i][1] + (b - 2 * a + t) * h[i] * m[i] + (3 * a - 2 * b) * P[i + 1][1] + (b - a) * h[i] * m[i + 1]; };
}
/** top: middle of the silhouette; belt: shoulder; wide: half width; sill: lower edge; wheels: x of the axles; r: tyre, R: arch
 *  screen, back: [foot, head] of the front and rear window, bow: how far their middle stands out; nose, tail: rounding of the ends in plan */
export const BODY = {
  sedan: {
    top: [[-2.31, 0.8], [-2.27, 0.93], [-2.18, 1.0], [-1.95, 1.045], [-1.66, 1.07], [-1.3, 1.255], [-1.0, 1.375], [-0.7, 1.435], [-0.3, 1.455], [0.05, 1.435], [0.34, 1.37], [0.7, 1.175], [1.04, 0.985], [1.4, 0.925], [1.8, 0.85], [2.08, 0.77], [2.24, 0.68], [2.31, 0.58]],
    belt: [[-2.31, 0.78], [-2.2, 0.93], [-1.6, 0.965], [-0.6, 0.945], [0.4, 0.915], [1.0, 0.89], [1.6, 0.83], [2.05, 0.715], [2.31, 0.55]], wide: [[-2.31, 0.66], [-2.27, 0.75], [-2.15, 0.825], [-1.85, 0.868], [-1.3, 0.893], [-0.3, 0.9], [0.8, 0.897], [1.35, 0.888], [1.85, 0.845], [2.1, 0.79], [2.25, 0.7], [2.31, 0.6]],
    sill: [[-2.31, 0.42], [-2.22, 0.31], [-1.9, 0.235], [-1, 0.2], [1.1, 0.19], [1.85, 0.2], [2.2, 0.23], [2.31, 0.3]], wheels: [1.38, -1.32], r: 0.322, R: 0.372, lean: 0.36, edge: 0.115, screen: [1.04, 0.32], back: [-1.68, -1.02], bow: [0.17, 0.14], nose: 0.2, tail: 0.13, doors: [0.83, -0.14, -1.05], rear: 'boot',
  },
  hatch: {
    top: [[-2.08, 0.72], [-2.05, 0.92], [-1.98, 1.08], [-1.84, 1.26], [-1.66, 1.41], [-1.4, 1.475], [-0.9, 1.5], [-0.3, 1.505], [0.1, 1.47], [0.36, 1.405], [0.7, 1.215], [1.04, 1.02], [1.4, 0.955], [1.7, 0.885], [1.93, 0.79], [2.04, 0.69], [2.1, 0.58]],
    belt: [[-2.08, 0.7], [-2.02, 0.9], [-1.7, 0.985], [-0.8, 0.965], [0.4, 0.935], [1.0, 0.91], [1.5, 0.85], [1.88, 0.73], [2.1, 0.55]], wide: [[-2.08, 0.68], [-2.04, 0.77], [-1.9, 0.835], [-1.6, 0.872], [-1.2, 0.888], [-0.2, 0.892], [0.8, 0.888], [1.25, 0.878], [1.65, 0.84], [1.9, 0.78], [2.04, 0.69], [2.1, 0.58]],
    sill: [[-2.08, 0.4], [-2.0, 0.3], [-1.7, 0.235], [-1, 0.2], [1.1, 0.19], [1.7, 0.2], [2.0, 0.23], [2.1, 0.3]], wheels: [1.28, -1.3], r: 0.315, R: 0.365, lean: 0.33, edge: 0.12, screen: [1.05, 0.34], back: [-1.99, -1.67], bow: [0.17, 0.09], nose: 0.2, tail: 0.1, doors: [0.82, -0.12, -1.02], rear: 'hatch',
  },
  suv: {
    top: [[-2.29, 0.85], [-2.26, 1.05], [-2.2, 1.25], [-2.08, 1.48], [-1.93, 1.62], [-1.65, 1.68], [-0.9, 1.715], [-0.2, 1.71], [0.15, 1.67], [0.4, 1.6], [0.72, 1.4], [1.06, 1.185], [1.4, 1.13], [1.85, 1.065], [2.12, 0.98], [2.26, 0.86], [2.33, 0.7]],
    belt: [[-2.29, 0.83], [-2.2, 1.06], [-1.8, 1.14], [-0.8, 1.115], [0.4, 1.09], [1.05, 1.075], [1.7, 1.01], [2.12, 0.9], [2.33, 0.67]], wide: [[-2.29, 0.72], [-2.25, 0.82], [-2.1, 0.885], [-1.8, 0.92], [-1.2, 0.94], [-0.2, 0.94], [0.9, 0.938], [1.4, 0.93], [1.9, 0.885], [2.15, 0.82], [2.27, 0.74], [2.33, 0.64]],
    sill: [[-2.29, 0.52], [-2.18, 0.4], [-1.8, 0.33], [-1, 0.285], [1.1, 0.28], [1.9, 0.29], [2.2, 0.33], [2.33, 0.42]], wheels: [1.4, -1.32], r: 0.365, R: 0.425, lean: 0.27, edge: 0.125, screen: [1.07, 0.38], back: [-2.21, -1.95], bow: [0.18, 0.08], nose: 0.18, tail: 0.1, doors: [0.82, -0.12, -1.06], rear: 'hatch', clad: 0.1,
  },
  // electric saloon and crossover: low bonnet, no grille, one arch of glass from the windscreen to the tail
  ev: {
    top: [[-2.35, 0.8], [-2.31, 0.96], [-2.22, 1.035], [-2.0, 1.075], [-1.74, 1.105], [-1.35, 1.25], [-0.95, 1.365], [-0.5, 1.43], [-0.1, 1.443], [0.3, 1.405], [0.66, 1.27], [1.0, 1.07], [1.26, 0.925], [1.6, 0.845], [1.92, 0.765], [2.16, 0.68], [2.29, 0.595], [2.35, 0.5]],
    belt: [[-2.35, 0.78], [-2.2, 0.965], [-1.6, 0.985], [-0.6, 0.95], [0.4, 0.91], [1.1, 0.865], [1.7, 0.79], [2.1, 0.67], [2.35, 0.47]], wide: [[-2.35, 0.68], [-2.31, 0.77], [-2.18, 0.85], [-1.85, 0.905], [-1.3, 0.924], [-0.3, 0.92], [0.8, 0.918], [1.45, 0.916], [1.9, 0.87], [2.14, 0.8], [2.29, 0.7], [2.35, 0.6]],
    sill: [[-2.35, 0.4], [-2.25, 0.3], [-1.9, 0.215], [-1, 0.175], [1.1, 0.165], [1.9, 0.185], [2.2, 0.215], [2.35, 0.28]], wheels: [1.49, -1.39], r: 0.335, R: 0.378, lean: 0.38, edge: 0.13, screen: [1.24, 0.4], back: [-1.74, -0.82], bow: [0.2, 0.16], nose: 0.27, tail: 0.16, doors: [0.9, -0.16, -1.1], rear: 'boot', handles: true, ev: true, fin: true, plateF: 0.29, plateR: 0.72,
  },
  evx: {
    top: [[-2.38, 0.9], [-2.34, 1.05], [-2.25, 1.125], [-2.08, 1.185], [-1.8, 1.335], [-1.4, 1.485], [-0.95, 1.58], [-0.4, 1.622], [0.05, 1.615], [0.42, 1.54], [0.78, 1.365], [1.08, 1.17], [1.3, 1.045], [1.62, 0.965], [1.95, 0.88], [2.2, 0.775], [2.32, 0.67], [2.38, 0.55]],
    belt: [[-2.38, 0.88], [-2.22, 1.055], [-1.6, 1.095], [-0.6, 1.055], [0.4, 1.015], [1.1, 0.975], [1.7, 0.9], [2.12, 0.765], [2.38, 0.52]], wide: [[-2.38, 0.7], [-2.34, 0.79], [-2.2, 0.875], [-1.85, 0.938], [-1.3, 0.96], [-0.3, 0.955], [0.8, 0.952], [1.45, 0.95], [1.92, 0.9], [2.16, 0.83], [2.32, 0.72], [2.38, 0.62]],
    sill: [[-2.38, 0.46], [-2.28, 0.36], [-1.9, 0.27], [-1, 0.225], [1.1, 0.215], [1.9, 0.235], [2.22, 0.265], [2.38, 0.34]], wheels: [1.52, -1.37], r: 0.358, R: 0.404, lean: 0.36, edge: 0.13, screen: [1.28, 0.44], back: [-2.1, -1.12], bow: [0.2, 0.15], nose: 0.27, tail: 0.15, doors: [0.92, -0.16, -1.12], rear: 'hatch', handles: true, ev: true, fin: true, plateF: 0.33, plateR: 0.74,
  },
  pickup: {
    top: [[-2.66, 0.92], [-2.63, 1.07], [-2.54, 1.115], [-1.3, 1.13], [-1.06, 1.14], [-0.98, 1.3], [-0.88, 1.6], [-0.76, 1.735], [-0.5, 1.785], [0.0, 1.79], [0.36, 1.755], [0.62, 1.66], [0.96, 1.42], [1.3, 1.175], [1.7, 1.12], [2.2, 1.055], [2.48, 0.96], [2.61, 0.83], [2.66, 0.68]],
    belt: [[-2.66, 0.9], [-2.5, 1.08], [-0.95, 1.105], [0.4, 1.09], [1.3, 1.07], [2.1, 0.99], [2.46, 0.88], [2.66, 0.65]], wide: [[-2.66, 0.82], [-2.62, 0.88], [-2.45, 0.92], [-1.4, 0.93], [-0.2, 0.93], [1.0, 0.93], [1.7, 0.925], [2.2, 0.885], [2.46, 0.82], [2.6, 0.74], [2.66, 0.64]],
    sill: [[-2.66, 0.55], [-2.52, 0.45], [-2.1, 0.39], [-1, 0.36], [1.1, 0.35], [2.2, 0.36], [2.5, 0.4], [2.66, 0.48]], wheels: [1.71, -1.49], r: 0.39, R: 0.455, lean: 0.24, edge: 0.12, screen: [1.31, 0.6], back: [-1.04, -0.82], bow: [0.18, 0.04], nose: 0.18, tail: 0.05, doors: [1.06, 0.06, -0.84], rear: 'gate', clad: 0.1, bed: -1.1,
  },
};
// a taxi is a white saloon with a lit sign on its roof
BODY.taxi = { ...BODY.sedan, more: (H, S, B, fine) => { const p = S.crown(-0.32, 0); if (fine) H.blob([p[0], 0, p[2] + 0.075], [0.075, 0.2, 0.07], ['#ffc21a', PART.lamp], 3.4, [0, 4, 6, 8][fine]).blob([p[0], 0, p[2] + 0.01], [0.09, 0.22, 0.012], TRIM, 4, 4); } };

/** Panel van and minibus: a short bonnet, a sloping windscreen, a tall box behind */
function van({ L, W, H, wb, front, panes, col }) {
  const f = L / 2, w = W / 2, a = f - front, s = f - 0.92; return { draw: 'drawVan', col, panes, r: 0.35, R: 0.415, tyre: 0.22, wheels: [a, a - wb], lean: 0.085, edge: 0.17, flat: 0.5, clad: 0.3, screen: [s, s - 0.82], back: [-9, -8], bow: [0.2, 0], nose: 0.17, tail: 0.02, doors: [s - 0.12, s - 1.18, s - 2.42], rear: 'doors', mirror: 'van', fin: true, plateF: 0.5, plateR: 0.62,
    top: [[-f, H - 0.3], [-f + 0.02, H - 0.16], [-f + 0.09, H - 0.06], [-f + 0.3, H - 0.015], [-f + 0.9, H], [s - 1.6, H - 0.005], [s - 1.32, H - 0.07], [s - 1.05, H - 0.24 - (H - 2.35) * 0.3], [s - 0.82, 2.08], [s - 0.4, 1.72], [s, 1.37], [s + 0.26, 1.27], [f - 0.3, 1.13], [f - 0.12, 1.02], [f - 0.03, 0.9], [f, 0.8]],
    belt: [[-f, 1.24], [s - 1.0, 1.24], [s - 0.1, 1.2], [s + 0.4, 1.1], [f - 0.18, 0.93], [f, 0.74]], wide: [[-f, w - 0.07], [-f + 0.03, w - 0.03], [-f + 0.15, w - 0.005], [-f + 0.5, w], [s - 0.6, w], [s + 0.1, w - 0.02], [f - 0.45, w - 0.075], [f - 0.18, w - 0.15], [f - 0.05, w - 0.24], [f, w - 0.32]], sill: [[-f, 0.46], [-f + 0.25, 0.36], [a - wb, 0.31], [a, 0.27], [f - 0.2, 0.27], [f, 0.34]] };
}
/** City bus or one half of an articulated one. H: height without what stands on the roof */
function bus({ L, W, H, axles, doors, nose = true, tail = true, belt = 0.98, ...o }) {
  const h = L / 2, w = W / 2, top = [], wide = []; top.push(...(tail ? [[-h, H - 0.2], [-h + 0.025, H - 0.1], [-h + 0.09, H - 0.035], [-h + 0.3, H]] : [[-h, H], [-h + 0.3, H]]), ...(nose ? [[h - 0.45, H], [h - 0.16, H - 0.03], [h - 0.045, H - 0.1], [h, H - 0.22]] : [[h - 0.3, H], [h, H]])); wide.push(...(tail ? [[-h, w - 0.12], [-h + 0.025, w - 0.055], [-h + 0.1, w - 0.012], [-h + 0.35, w]] : [[-h, w], [-h + 0.3, w]]), ...(nose ? [[h - 0.6, w], [h - 0.25, w - 0.015], [h - 0.09, w - 0.06], [h - 0.02, w - 0.13], [h, w - 0.19]] : [[h - 0.3, w], [h, w]]));
  return { draw: 'drawBus', W: Math.round(L * 32) * 4, L, H, half: w, bus: true, nose: nose ? 0.16 : 0, tail: tail ? 0.05 : 0, ends: [nose, tail], doors: doors, line: belt, top, wide, belt: [[-h, belt], [h, belt]], sill: [[-h, tail ? 0.42 : 0.32], [-h + 0.8, 0.32], [h - 0.6, 0.29], [h, nose ? 0.33 : 0.29]], wheels: axles, r: 0.478, R: 0.565, tyre: 0.3, lean: 0.03, edge: 0.17, flat: 1, bow: [0, 0], mirror: 'bus', handles: true, fin: true, right: 1, plateF: 0.42, plateR: 0.62, ...o };
}
const GREEN = '#17785a', DARK = '#0e4a37';
export const BUS = {
  man18a: bus({ L: 9.55, W: 2.55, H: 3.02, axles: [2.0, -3.2], doors: [[4.02, 1.2], [-0.9, 1.25]], tail: false, col: GREEN, white: true, packs: [[-3.6, 1.7, 0.34]] }), man18b: bus({ L: 7.15, W: 2.55, H: 3.02, axles: [0.17], doors: [[2.3, 1.25], [-1.7, 1.25]], nose: false, col: GREEN, white: true, packs: [[-0.6, 1.0, 0.16]] }),
  bmc12: bus({ L: 12.09, W: 2.55, H: 3.08, axles: [3.205, -2.645], doors: [[4.7, 1.2], [0.3, 1.25], [-4.05, 1.2]], col: DARK, packs: [[-3.6, 2.6, 0.3]] }), man12: bus({ L: 11.98, W: 2.5, H: 3.02, axles: [3.215, -2.66], doors: [[4.65, 1.2], [0.2, 1.25], [-4.1, 1.2]], col: DARK, packs: [[-3.2, 3.0, 0.3]] }),
  isuzu8: bus({ L: 8.01, W: 2.435, H: 2.98, axles: [2.05, -2.209], doors: [[3.02, 0.95], [-0.35, 1.1]], belt: 1.08, col: '#1a7a5c', white: true, packs: [[-1.6, 0.6, 0.2]], r: 0.42, R: 0.5 }),
  transit: van({ L: 6.704, W: 2.06, H: 2.78, wb: 3.75, front: 1.02, panes: true, col: '#4f6f8c' }), van: van({ L: 5.6, W: 1.98, H: 2.42, wb: 3.3, front: 0.95 }),
};

/** The body as functions: a point on it for a station x and a row, and the lines the drawing on it needs */
export function shape(B) {
  const top = curve(B.top), belt = curve(B.belt), wide = curve(B.wide), sill = curve(B.sill), X0 = B.top[0][0], X1 = B.top.at(-1)[0], [f0, f1] = B.screen || [9, 8], [b0, b1] = B.back || [-9, -8];
  const plan = (x, y, crown) => { // how the ends and the windows bow
    const w = wide(x) || 1, q = Math.min(Math.abs(y) / w, 1); let X = x - B.nose * q * q * smooth(X1 - 1.0, X1, x) + B.tail * q * q * smooth(X0 + 0.9, X0, x); if (crown) { const e = Math.min(Math.abs(y) / 0.62, 1.25) ** 2; X -= B.bow[0] * e * smooth(f1 - 0.45, (f0 + f1) / 2, x) * smooth(f0 + 0.42, f0 - 0.02, x); X += B.bow[1] * e * smooth(b1 + 0.4, (b0 + b1) / 2, x) * smooth(b0 - 0.3, b0 + 0.05, x); } return X; };
  const flank = (x, z) => { if (B.flat === 1) return wide(x) * (0.982 + 0.018 * smooth(0, 0.35, (z - sill(x)) / Math.max(belt(x) - sill(x), 0.05))); const s = sill(x), b = belt(x), t = clamp((z - s) / Math.max(b - s, 0.05)), w = wide(x); let y = w * (0.925 + 0.075 * smooth(0, 0.42, t) - 0.045 * smooth(0.62, 1, t) ** 1.5); y -= 0.012 * Math.exp(-(((t - 0.36) / 0.13) ** 2)) * smooth(B.wheels[1] + 0.35, B.wheels[1] + 0.7, x) * smooth(B.wheels[0] - 0.35, B.wheels[0] - 0.7, x); for (const a of B.wheels) { const d = Math.hypot(x - a, z - B.r) - B.R; y += 0.014 * Math.exp(-((Math.max(d, 0) / 0.11) ** 2)) + 0.007 * Math.exp(-((d / 0.022) ** 2)); } return y; };
  const low = (x) => { for (const a of B.wheels) { const d = Math.abs(x - a); if (d < B.R - 1e-4) return Math.max(sill(x), B.r + Math.sqrt(B.R * B.R - d * d)); } return sill(x); };
  /** House of glass above the shoulder: foot, end of the straight side, end of the rounded edge, height there */
  const cabin = (x) => { const zs = belt(x), zc = Math.max(top(x), zs + 0.012), h = zc - zs, y0 = flank(x, zs) - 0.028 * smooth(0.02, 0.2, h) - 0.012, cr = Math.min(0.055, h * 0.42), ze = zc - cr, r = clamp((ze - zs) * 0.6, 0.004, B.edge), y1 = y0 - B.lean * Math.max(ze - r - zs, 0) * smooth(0.0, 0.25, h), y2 = y1 - B.lean * r * 0.6 - r * 1.15; return { zs, zc, h, y0, y1, y2, z1: Math.max(ze - r, zs + 0.004), ze, cr, r }; };
  /** Point on the side window plane: t 0 at the shoulder, 1 where the roof edge begins */
  const side = (x, t, s = 1) => { const c = cabin(x), z = lerp(c.zs + 0.006, c.z1, t), y = lerp(c.y0, c.y1, t); return [plan(x, y, 1), s * y, z]; };
  /** Point on the upper face: q -1 to 1 from edge to edge */
  const crown = (x, q) => { const c = cabin(x), y = c.y2 * q; return [plan(x, y, 1), y, c.ze + c.cr * (1 - q * q)]; };
  return { B, X0, X1, top, belt, wide, sill, flank, low, cabin, side, crown, plan };
}

const SIDE = [0, 0.03, 0.09, 0.2, 0.33, 0.46, 0.6, 0.73, 0.85, 0.94, 1], LITE = [0, 0.12, 0.6, 0.8, 1], FAR = [0, 0.6, 1];
/** Half cross-section from the lower edge to the middle of the roof; `fine` 0 to 3 */
function section(S, x, fine) {
  const c = S.cabin(x), zb = Math.min(S.low(x), c.zs - 0.015), P = [], n = fine > 1; for (const t of n ? SIDE : fine ? LITE : FAR) { const m = Math.max(c.zs - 0.25, zb + 0.004), z = t < 0.6 ? lerp(zb, m, t / 0.6) : lerp(m, c.zs, (t - 0.6) / 0.4), y = S.flank(x, z); P.push([lerp(S.plan(x, y), S.plan(x, y, 1), clamp((z - c.zs) / (S.B.ev ? 0.13 : 0.25) + 1)), y - (t === 0 ? 0.004 : 0), z]); } // just under the belt the wings follow the bow of the windows
  for (const t of n ? [0, 0.3, 0.65, 1] : fine ? [0, 1] : [0.96]) P.push(S.side(x, t)); const a = [c.y1, c.z1], m = [c.y1 - S.B.lean * c.r * 0.6, c.ze], b = [c.y2, c.ze + 0.0]; for (const t of n ? [0.2, 0.4, 0.6, 0.8, 1] : fine ? [0.5, 1] : [1]) { const u = 1 - t, y = u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], z = u * u * a[1] + 2 * u * t * m[1] + t * t * b[1]; P.push([S.plan(x, y, 1), y, z]); }
  for (const q of n ? [0.86, 0.66, 0.44, 0.22, 0] : fine ? [0.5, 0] : [0]) P.push(S.crown(x, q)); return P;
}
/** Stations: closer together where the outline turns quickly and round the wheels */
function stations(S, fine) {
  const { B, X0, X1 } = S, step = [1.2, 0.4, 0.1, 0.052][fine] * (B.coarse || 1), X = new Set(), put = (x) => x > X0 + 0.004 && x < X1 - 0.004 && X.add(+x.toFixed(4)); for (let x = X0 + step * 0.6; x < X1; x += step) put(x); const near = fine > 1 ? [0.012, 0.03, 0.06, 0.1, 0.15, 0.21] : fine ? [0.04, 0.14, 0.3] : [0.12]; for (const d of near) { put(X0 + d); put(X1 - d); }
  const A = []; for (const a of B.wheels) { if (a < X0 || a > X1) continue; const n = [2, 6, 10, 18][fine]; for (let i = 0; i <= n; i++) A.push(a + Math.cos((i / n) * Math.PI) * (B.R - 0.0002)); A.push(a + B.R + 0.004, a - B.R - 0.004); } const gap = [0.2, 0.08, 0.03, 0.016][fine], L = [...X].filter((x) => A.every((a) => Math.abs(a - x) > gap)); for (const p of [...(B.screen || []), ...(B.back || [])]) if (p > X0 && p < X1 && A.every((a) => Math.abs(a - p) > gap)) L.push(p);
  return [X0, ...L, ...A, X1].sort((a, b) => a - b).filter((x, i, a) => !i || x - a[i - 1] > 0.0015);
}

/** Collects triangles, joins equal points and gives each corner a normal that is smooth up to a crease */
export class Hull {
  constructor() { this.P = []; this.C = []; this.U = []; this.F = []; }
  pt(p, c, u) { this.P.push(p[0], p[1], p[2]); this.C.push(c); this.U.push(u ? u[0] : 0, u ? u[1] : 0); return this.C.length - 1; }
  quad(a, b, c, d) { this.F.push([a, b, c], [a, c, d]); }
  /** rows x columns of points; flip turns it inside out */
  grid(G, c, flip, uv) { const I = G.map((r, i) => r.map((p, j) => this.pt(p, c, uv && uv(i, j)))); for (let i = 0; i + 1 < I.length; i++) for (let j = 0; j + 1 < I[0].length; j++) flip ? this.quad(I[i][j], I[i][j + 1], I[i + 1][j + 1], I[i + 1][j]) : this.quad(I[i][j], I[i + 1][j], I[i + 1][j + 1], I[i][j + 1]); return this; }
  /** Rounded block: half sizes a, b, c about a point, e: how round (2 = ellipsoid, 6 = nearly a box) */
  blob([x, y, z], [a, b, c], col, e = 3, n = 8, turn = 0) { const s = (v) => Math.sign(v) * Math.abs(v) ** (2 / e), k = Math.cos(turn), q = Math.sin(turn), G = []; for (let i = 0; i <= n; i++) { const v = -Math.PI / 2 + (i / n) * Math.PI, r = []; for (let j = 0; j <= n * 2; j++) { const u = (j / n) * Math.PI, X = a * s(Math.cos(v)) * s(Math.cos(u)), Y = b * s(Math.cos(v)) * s(Math.sin(u)); r.push([x + X * k - Y * q, y + X * q + Y * k, z + c * s(Math.sin(v))]); } G.push(r); } return this.grid(G, col, true); }
  /** Ring turned about an axle that lies across: profile [[radius, y]...] */
  turned([x, y, z], prof, n, col, s = 1, uv) { return this.grid(prof.map(([r, w]) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * 2 * Math.PI; return [x + Math.cos(a) * r, y + s * w, z + Math.sin(a) * r]; })), col, s > 0, uv && ((i, j) => uv(prof[i][0], (j / n) * 2 * Math.PI))); }
  tube(path, r, n, col) { const N = path.length, d = (a, b) => { const v = b.map((q, i) => q - a[i]), l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, G = path.map((p, i) => { const t = d(path[Math.max(i - 1, 0)], path[Math.min(i + 1, N - 1)]), up = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], a = d([0, 0, 0], [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]), b = [t[1] * a[2] - t[2] * a[1], t[2] * a[0] - t[0] * a[2], t[0] * a[1] - t[1] * a[0]]; return Array.from({ length: n + 1 }, (_, j) => { const q = (j / n) * 2 * Math.PI; return p.map((v, k) => v + r * (a[k] * Math.cos(q) + b[k] * Math.sin(q))); }); }); return this.grid(G, col, true); }
  plate(a, b, c, d, col, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) { const i = [a, b, c, d].map((p, k) => this.pt(p, col, uv[k])); this.quad(...i); return this; }
  /** Ready arrays: position, normal, colour and part, texture point */
  done(crease = 0.55) {
    const { P, C, U, F } = this, nf = F.length, nv = C.length, N = new Float64Array(nf * 3), L = new Float64Array(nf), id = new Int32Array(nv), ids = new Map(), q = (v) => Math.round(v * 5e3) + 65536;
    for (let i = 0; i < nv; i++) { const k = (q(P[i * 3]) * 131072 + q(P[i * 3 + 1])) * 131072 + q(P[i * 3 + 2]); let o = ids.get(k); if (o === undefined) ids.set(k, (o = ids.size)); id[i] = o; }
    const first = new Int32Array(ids.size + 1); for (let i = 0; i < nf; i++) { const a = F[i][0] * 3, b = F[i][1] * 3, c = F[i][2] * 3, e0 = P[b] - P[a], e1 = P[b + 1] - P[a + 1], e2 = P[b + 2] - P[a + 2], f0 = P[c] - P[a], f1 = P[c + 1] - P[a + 1], f2 = P[c + 2] - P[a + 2], x = e1 * f2 - e2 * f1, y = e2 * f0 - e0 * f2, z = e0 * f1 - e1 * f0, l = Math.sqrt(x * x + y * y + z * z); if (!(l > 1e-10)) continue; N[i * 3] = x; N[i * 3 + 1] = y; N[i * 3 + 2] = z; L[i] = l; for (const v of F[i]) first[id[v] + 1]++; }
    for (let i = 0; i < ids.size; i++) first[i + 1] += first[i]; const fill = first.slice(), near = new Int32Array(first[ids.size]); for (let i = 0; i < nf; i++) if (L[i]) for (const v of F[i]) near[fill[id[v]]++] = i;
    // corners that share a point and a normal become one vertex
    const pos = [], nor = [], col = [], uv = [], idx = [], head = new Int32Array(nv).fill(-1), next = [], hex = new Map(), rgb = (h) => hex.get(h) || hex.set(h, [1, 3, 5].map((s) => parseInt(h.slice(s, s + 2), 16))).get(h);
    for (let i = 0; i < nf; i++) if (L[i]) for (const v of F[i]) {
      let x = 0, y = 0, z = 0; for (let k = first[id[v]]; k < first[id[v] + 1]; k++) { const j = near[k]; if (N[i * 3] * N[j * 3] + N[i * 3 + 1] * N[j * 3 + 1] + N[i * 3 + 2] * N[j * 3 + 2] > crease * L[i] * L[j]) { x += N[j * 3]; y += N[j * 3 + 1]; z += N[j * 3 + 2]; } }
      const l = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); x = Math.round(x * l); y = Math.round(y * l); z = Math.round(z * l); let o = head[v]; while (o >= 0 && (nor[o * 4] !== x || nor[o * 4 + 1] !== y || nor[o * 4 + 2] !== z)) o = next[o];
      if (o < 0) { o = next.length; next.push(head[v]); head[v] = o; pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); nor.push(x, y, z, 0); const c = C[v], w = rgb(c[0]); col.push(w[0], w[1], w[2], c[1]); uv.push(U[v * 2], U[v * 2 + 1]); } idx.push(o);
    }
    return { pos: new Float32Array(pos), nor: new Int8Array(nor), col: new Uint8Array(col), uv: new Float32Array(uv), idx: pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx) };
  }
}

/** What a corner belongs to: the drawn body, plain trim, rubber, a rim, a number plate, mirror glass, bright metal */
export const PART = { body: 0, trim: 1, rubber: 2, rim: 3, plate: 4, glass: 5, metal: 6, tint: 7, sign: 8, lamp: 9 };
export const TRIM = ['#0d0e0f', PART.trim]; const WELL = ['#050505', PART.rubber], TYRE = ['#1a1a1b', PART.rubber];

export function wheel(H, x, y, r, w, fine) {
  const s = Math.sign(y), o = [x, y, r], n = [8, 14, 18, 30][fine]; H.turned(o, fine > 2 ? [[r * 0.67, -0.012], [r * 0.7, 0.004], [r * 0.8, 0.012], [r * 0.93, 0.004], [r * 0.985, -0.022], [r, -0.05], [r, -w + 0.05], [r * 0.985, -w + 0.022], [r * 0.9, -w]] : fine > 1 ? [[r * 0.67, -0.004], [r * 0.93, 0.006], [r, -0.04], [r, -w]] : fine ? [[r * 0.67, 0], [r * 0.98, 0], [r, -w]] : [[r * 0.67, 0], [r, 0]], n, TYRE, s);
  const uv = (q, a) => [Math.cos(a) * q / (r * 0.7) * 0.5 + 0.5, Math.sin(a) * q / (r * 0.7) * 0.5 + 0.5]; H.turned(o, fine > 2 ? [[0.0001, -0.008], [r * 0.12, -0.01], [r * 0.3, -0.024], [r * 0.5, -0.03], [r * 0.63, -0.022], [r * 0.655, -0.004], [r * 0.685, -0.006]] : fine > 1 ? [[0.0001, -0.012], [r * 0.4, -0.02], [r * 0.685, -0.006]] : [[0.0001, -0.006], [r * 0.685, -0.004]], n, ['#ffffff', PART.rim], s, uv);
}
/** Whole car. fine: 0 far, 1 middle, 2 and 3 near */
export function build(B, fine = 3) {
  const S = shape(B), H = new Hull(), X = stations(S, fine), body = [B.col || '#ffffff', PART.body], R = X.map((x) => section(S, x, fine)), n = R[0].length;
  for (const s of [1, -1]) { // each half of the body
    const G = R.map((r) => r.map(([x, y, z]) => [x, y * s, z])); H.grid(G, body, s > 0);
    for (const [k, d] of [[0, -1], [X.length - 1, 1]]) { const Q = R[k], q = fine > 1 ? [1, 0.75, 0.5, 0.25, 0] : [1, 0]; H.grid(Q.map((p) => q.map((f) => [S.plan(X[k], p[1] * f) + (p[0] - S.plan(X[k], p[1])) * f * f, p[1] * f * s, p[2]])), body, (d > 0) !== (s > 0)); }
    if (fine) H.grid(X.map((x, i) => { const [px, y, z] = R[i][0], arch = z > S.sill(x) + 0.02; return arch ? [[px, y * s, z], [px, (y - 0.27) * s, z], [px, (y - 0.271) * s, 0.2], [px, 0, 0.2]] : [[px, y * s, z], [px, (y - 0.27) * s, z - 0.01], [px, (y - 0.271) * s, z - 0.01], [px, 0, z - 0.01]]; }), WELL, s < 0);
    for (const a of B.wheels) wheel(H, a, s * (S.flank(a, B.r + B.R + 0.02) - 0.012), B.r, B.tyre || 0.205, fine);
    if (!fine || B.mirror) continue; const m = S.side(B.screen[0] - 0.24, 0.12, s); // mirror on a short arm
    { H.blob([m[0] + 0.01, m[1] + s * 0.125, m[2] + 0.075], [0.075, 0.105, 0.068], B.ev ? TRIM : ['#ffffff', PART.tint], 3.2, [0, 3, 6, 10][fine], s * 0.12); if (fine > 1) H.blob([m[0] + 0.02, m[1] + s * 0.03, m[2] + 0.03], [0.04, 0.06, 0.022], TRIM, 3, 4); if (fine > 1) H.blob([m[0] - 0.052, m[1] + s * 0.128, m[2] + 0.077], [0.018, 0.088, 0.054], ['#8a9299', PART.glass], 4, 5, s * 0.12); }
    if (fine > 2 && B.doors && !B.handles) for (const x of [B.doors[1] + 0.13, B.doors[2] + 0.17]) { const z = S.belt(x) - 0.095; H.blob([S.plan(x, 0.9), s * (S.flank(x, z) + 0.012), z], [0.085, 0.013, 0.0135], ['#ffffff', PART.tint], 3.4, 6); }
  }
  if (fine) { const ok = B.ends || [true, true], z = [B.plateF ?? S.sill(S.X1) + 0.13, B.plateR ?? (B.rear === 'boot' ? 0.72 : 0.78)]; for (const [x, k, d] of [[S.X1 + 0.014, 0, 1], [S.X0 - 0.014, 1, -1]]) if (ok[k]) H.plate([x, -0.26 * d, z[k]], [x, 0.26 * d, z[k]], [x, 0.26 * d, z[k] + 0.112], [x, -0.26 * d, z[k] + 0.112], ['#ffffff', PART.plate]);
    if (fine > 2 && !B.fin) { const f = S.crown(-0.95, 0); H.blob([f[0], 0, f[2] + 0.012], [0.09, 0.016, 0.034], ['#ffffff', PART.tint], 2.4, 7); for (const s of [0.52, -0.08]) { const a = S.crown(S.B.screen[0] - 0.02, s), b = S.crown(S.B.screen[0] - 0.13, s - 0.62); H.tube([[a[0], a[1], a[2] + 0.012], [b[0], b[1], b[2] + 0.014]], 0.007, 4, TRIM); } }
  } if (B.more) B.more(H, S, B, fine); else if (B.mirror) extras(H, S, B, fine); return H.done();
}

/** What stands out from a van or a bus: mirrors, wipers, destination signs, units on the roof */
function extras(H, S, B, fine) {
  const tint = [B.col || '#ffffff', PART.tint], n = [0, 3, 6, 9][fine];
  if (B.mirror === 'van') { if (fine) for (const s of [1, -1]) { const m = S.side(B.screen[0] - 0.36, 0.06, s); H.blob([m[0] + 0.02, m[1] + s * 0.17, m[2] + 0.13], [0.075, 0.1, 0.17], TRIM, 4, n, s * 0.1); H.blob([m[0] + 0.03, m[1] + s * 0.05, m[2] - 0.0], [0.05, 0.09, 0.035], TRIM, 3, 4); if (fine > 1) H.blob([m[0] - 0.052, m[1] + s * 0.17, m[2] + 0.13], [0.012, 0.08, 0.145], ['#8a9299', PART.glass], 5, 5, s * 0.1); } if (fine > 1) for (const s of [0.55, -0.05]) { const a = S.crown(B.screen[0] - 0.03, s), b = S.crown(B.screen[0] - 0.2, s - 0.62); H.tube([[a[0], a[1], a[2] + 0.016], [b[0], b[1], b[2] + 0.018]], 0.009, 4, TRIM); } if (B.panes) { const a = S.crown(B.screen[1] + 0.12, 0), b = S.crown(B.screen[1] - 0.04, 0); H.plate([a[0] + 0.03, -0.5, a[2] - 0.0], [a[0] + 0.03, 0.5, a[2] - 0.0], [b[0] + 0.03, 0.5, b[2] + 0.02], [b[0] + 0.03, -0.5, b[2] + 0.02], ['#050505', PART.sign]); } return; }
  const h = B.L / 2, w = B.half, Z = B.H, [nose, tail] = B.ends;
  for (const [a, b, z] of B.packs) { const p = [[w * 0.8, Z - 0.06], [w * 0.8, Z + z * 0.45], [w * 0.74, Z + z * 0.86], [w * 0.6, Z + z], [0, Z + z * 1.05]], X = [[a, 0.3], [a + 0.1, 0.8], [a + 0.35, 1], [b - 0.7, 1], [b - 0.2, 0.75], [b, 0.25]]; for (const s of [1, -1]) H.grid(X.map(([x, k]) => p.map(([y, q]) => [x, y * s, Z - 0.06 + (q - Z + 0.06) * k])), [B.white ? '#e4e6e4' : B.col, PART.tint], s > 0); if (fine) for (const s of [1, -1]) H.plate([a + 0.4, s * (w * 0.8 + 0.004), Z + 0.02], [b - 0.75, s * (w * 0.8 + 0.004), Z + 0.02], [b - 0.75, s * (w * 0.8 + 0.004), Z + z * 0.42], [a + 0.4, s * (w * 0.8 + 0.004), Z + z * 0.42], TRIM); }
  if (nose) { const at = (y, z, d = 0.012) => [S.plan(S.X1, Math.abs(y)) + d, y, z], q = fine > 1 ? 6 : 2; for (let i = 0; i < q; i++) { const u = i / q, v = (i + 1) / q, a = lerp(-w * 0.78, w * 0.78, u), b = lerp(-w * 0.78, w * 0.78, v); H.plate(at(a, Z - 0.44), at(b, Z - 0.44), at(b, Z - 0.19), at(a, Z - 0.19), ['#050505', PART.sign], [[u, 0], [v, 0], [v, 1], [u, 1]]); }
    if (fine) { for (const s of [1, -1]) { const y = s * (w + 0.2); H.tube([[h - 0.22, s * (w - 0.1), Z - 0.1], [h + 0.06, s * (w + 0.06), Z - 0.06], [h + 0.2, y, Z - 0.14], [h + 0.22, y, Z - 0.34]], 0.032, fine > 1 ? 8 : 4, TRIM); H.blob([h + 0.2, y, Z - 0.62], [0.06, 0.115, 0.27], TRIM, 4, n, s * 0.2); if (fine > 1) H.blob([h + 0.142, y - s * 0.012, Z - 0.62], [0.012, 0.09, 0.235], ['#8a9299', PART.glass], 5, 5, s * 0.2); } }
    if (fine > 1) for (const s of [1, -1]) { H.tube([at(s * 0.42, B.line + 0.03, 0.014), at(s * 0.36, B.line + 0.3, 0.03), at(s * 0.32, B.line + 0.54, 0.024)], 0.011, 4, TRIM); H.tube([at(s * 0.62, B.line + 0.2, 0.018), at(s * 0.3, B.line + 0.56, 0.02), at(s * 0.04, B.line + 0.86, 0.018)], 0.009, 4, TRIM); } }
  { const x = (nose ? h - 1.9 : h - 1.2) - 0.1, y = -w - 0.004; H.plate([x - 1.55, y, Z - 0.57], [x, y, Z - 0.57], [x, y, Z - 0.37], [x - 1.55, y, Z - 0.37], ['#050505', PART.sign]); } if (tail) H.plate([-h - 0.012, 0.28, Z - 0.5], [-h - 0.012, -0.28, Z - 0.5], [-h - 0.012, -0.28, Z - 0.24], [-h - 0.012, 0.28, Z - 0.24], ['#050505', PART.sign], [[0, 0], [0.26, 0], [0.26, 1], [0, 1]]);
}
