// What stands in the new squares, after news photographs of them: benches of light slats on black frames, benches that swing under a slatted roof, pergolas, pavilions,
// play towers with slides, frames to hang from, small machines for exercise, table tennis, low fences. Forms are simplified; colours differ from square to square.
import { S } from './kit.js';
import { arc, plateau, wall } from './gparkbits.js';
import { shelter, swings as chains } from './vpark.js';

const BLACK = '#26292b', SLAT = '#ad8c55', STEEL = '#8b9092', Q = Math.PI / 2;
/** Draws in axes of its own: x, y, height, turn */
const own = (k, x, y, z, a, draw) => { const o = [...k.o]; k.at(x, y, z, a); draw(); k.o = o; };
const rod = (k, a, b, r, col, n = 4) => k.tube([a, b], r, n, col, S.metal);
/** Flat piece that is seen from above and from below */
const both = (k, P, up, low, m = S.metal, t = 0.05) => { k.quad(...P, up, m); k.quad(...[...P].reverse().map(([x, y, z]) => [x, y, z - t]), low, m); };

/** Who sits on it looks towards -y */
export function bench(k, x, y, z, a) {
  own(k, x, y, z, a, () => {
    for (const s of [-0.84, 0.78]) { k.box(s, -0.27, -0.15, s + 0.06, 0.24, 0.42, BLACK, S.metal, 'd'); k.box(s, 0.16, 0.42, s + 0.06, 0.24, 0.86, BLACK, S.metal, 'd'); }
    for (let i = 0; i < 4; i++) k.box(-0.95, -0.27 + i * 0.115, 0.42, 0.95, -0.17 + i * 0.115, 0.46, SLAT, S.plaster); for (const h of [0.54, 0.7]) k.box(-0.95, 0.12, h, 0.95, 0.16, h + 0.12, SLAT, S.plaster);
  });
}
export const bin = (k, x, y, z) => { k.pole(x, y, z - 0.1, z + 0.78, 0.2, 0.22, 7, '#2f4540', S.metal); k.pole(x, y, z + 0.78, z + 0.84, 0.24, 0.2, 7, BLACK, S.metal); };
/** Long low bench beside a court, in red and blue */
export const long = (k, x, y, z, a, { l }) => own(k, x, y, z, a, () => { for (let i = 0; i <= 3; i++) { const u = -l / 2 + 0.2 + (i * (l - 0.4)) / 3; k.box(u - 0.03, -0.2, -0.15, u + 0.03, 0.2, 0.42, BLACK, S.metal, 'd'); } k.box(-l / 2, -0.24, 0.42, l / 2, -0.02, 0.47, '#8d4038', S.plaster); k.box(-l / 2, 0.02, 0.42, l / 2, 0.24, 0.47, '#3a6390', S.plaster); });
/** Bench on rods under a slatted roof on two crossed pairs of legs */
export function hang(k, x, y, z, a) {
  own(k, x, y, z, a, () => {
    for (const s of [-1.15, 1.15]) { k.beam([s, -0.85, -0.15], [s, 0.45, 2.3], 0.08, 0.1, BLACK, S.metal); k.beam([s, 0.85, -0.15], [s, -0.45, 2.1], 0.08, 0.1, BLACK, S.metal); k.beam([s, -1.05, 2.12], [s, 1.05, 2.5], 0.08, 0.08, BLACK, S.metal); }
    k.beam([-1.15, 0, 2.2], [1.15, 0, 2.2], 0.08, 0.08, BLACK, S.metal); for (let i = 0; i < 8; i++) { const v = -1.02 + i * 0.28, h = 2.18 + (v + 1.05) * 0.181; k.box(-1.4, v, h, 1.4, v + 0.14, h + 0.045, SLAT, S.plaster); }
    for (const s of [-0.8, 0.8]) { rod(k, [s, 0, 2.2], [s, -0.2, 0.5], 0.012, STEEL, 3); rod(k, [s, 0, 2.2], [s, 0.24, 0.9], 0.012, STEEL, 3); } for (let i = 0; i < 3; i++) k.box(-0.85, -0.25 + i * 0.15, 0.44, 0.85, -0.13 + i * 0.15, 0.48, SLAT, S.plaster); for (const h of [0.58, 0.76]) k.box(-0.85, 0.2, h, 0.85, 0.24, h + 0.12, SLAT, S.plaster);
  });
}
/** Sloping roof of slats on black posts, benches on three sides under it */
export function pergola(k, x, y, z, a, { l, d, h }) {
  own(k, x, y, z, a, () => {
    const top = (v) => h + (v / d) * 0.5; for (const s of [-1, 0, 1]) for (const t of [-1, 1]) k.box(s * (l / 2 - 0.3) - 0.05, t * (d / 2 - 0.4) - 0.05, -0.3, s * (l / 2 - 0.3) + 0.05, t * (d / 2 - 0.4) + 0.05, top(t * (d / 2 - 0.4)), BLACK, S.metal, 'du');
    for (const s of [-1, 0, 1]) k.beam([s * (l / 2 - 0.3), -d / 2, top(-d / 2) + 0.05], [s * (l / 2 - 0.3), d / 2, top(d / 2) + 0.05], 0.08, 0.1, BLACK, S.metal); const n = Math.round(d / 0.28); for (let i = 0; i < n; i++) { const v = -d / 2 + (i * d) / n; k.box(-l / 2, v, top(v) + 0.1, l / 2, v + 0.15, top(v) + 0.145, SLAT, S.plaster); }
  }); const c = Math.cos(a), s = Math.sin(a), at = (u, v, t) => bench(k, x + u * c - v * s, y + u * s + v * c, z, a + t); at(-1.2, d / 2 - 0.8, 0); at(1.2, d / 2 - 0.8, 0); at(-l / 2 + 0.8, -0.4, Q); at(l / 2 - 0.8, -0.4, -Q);
}
/** Long arbour over a way: dark frames three metres apart, laths along it, vines on top that hang over the edges */
export function arbour(k, x, y, z, a, { l, d, h }) {
  const lift = (u) => k.ground(x + u * Math.cos(a), y + u * Math.sin(a)) - z;
  own(k, x, y, z, a, () => {
    const n = Math.round(l / 3.1); let q = Math.round(Math.abs(x) * 7) + 11; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, G = ['#4d6632', '#5b7539', '#425a2b', '#6b8445'];
    for (let i = 0; i <= n; i++) { const u = -l / 2 + (i * l) / n, g = lift(u); for (const s of [-1, 1]) k.box(u - 0.05, s * (d / 2 - 0.1) - 0.05, g - 0.3, u + 0.05, s * (d / 2 - 0.1) + 0.05, g + h, BLACK, S.metal, 'du'); k.box(u - 0.04, -d / 2 - 0.25, g + h, u + 0.04, d / 2 + 0.25, g + h + 0.1, BLACK, S.metal); }
    for (let i = 0; i < n; i++) { const a0 = -l / 2 + (i * l) / n, b0 = a0 + l / n, p = lift(a0) + h, t = lift(b0) + h; for (let j = 0; j < 7; j++) k.beam([a0, -d / 2 + 0.1 + (j * (d - 0.2)) / 6, p + 0.13], [b0, -d / 2 + 0.1 + (j * (d - 0.2)) / 6, t + 0.13], 0.05, 0.06, SLAT, S.plaster); }
    for (let i = 0; i < l * 34; i++) { const u = (r() - 0.5) * l, e = r(), v = (e * 2 - 1) * (d / 2 + 0.35), w = 0.1 + 0.13 * r(), t = r() * 6.28, edge = Math.abs(v) > d / 2 - 0.1, c = lift(u) + h + (edge ? 0.22 - 0.75 * r() ** 2 : 0.16 + 0.22 * r()), A = Math.cos(t) * w, B = Math.sin(t) * w, k0 = edge ? 0.8 * w : 0.25 * w, P = [[u - A, v - B, c - k0], [u + B, v - A, c], [u + A, v + B, c + k0], [u - B, v + A, c]]; k.quad(...P, G[i % 4], S.metal); k.quad(...[...P].reverse(), G[(i + 2) % 4], S.metal); }
  });
}
/** Hipped roof of metal sheets on posts; lattice: upright slats round three sides */
export function hip(k, x, y, z, a, { l, d, h, col, post, lattice }) {
  own(k, x, y, z, a, () => { shelter(k, 0, 0, 0, l, d, h, col, post); if (!lattice) return; const put = (u, v) => k.box(u - 0.05, v - 0.05, -0.1, u + 0.05, v + 0.05, h, '#8d6236', S.plaster, 'du'); for (let u = -l / 2 + 0.3; u < l / 2; u += 0.3) { put(u, d / 2 - 0.08); if (Math.abs(u) > 1) put(u, -d / 2 + 0.08); } for (const s of [-1, 1]) for (let v = -d / 2 + 0.3; v < d / 2; v += 0.3) put(s * (l / 2 - 0.08), v); });
}
/** Roof of one slope over a paved place with tables and benches */
export function shade(k, x, y, z, a, { l, d, h, col }) {
  own(k, x, y, z, a, () => {
    const top = (u) => h + (u / l) * 0.5, e = l / 2, f = d / 2; both(k, [[-e, -f, top(-e)], [e, -f, top(e)], [e, f, top(e)], [-e, f, top(-e)]], col, '#8c8f8a', S.slat, 0.08); for (const s of [-1, 1]) k.box(-e, s * f - 0.04, top(-e) - 0.12, e, s * f + 0.04, top(-e) - 0.02, BLACK, S.metal);
    for (const u of [-e + 0.4, e - 0.4]) for (let i = 0; i < 4; i++) { const v = -f + 0.5 + (i * (d - 1)) / 3; k.box(u - 0.06, v - 0.06, -0.4, u + 0.06, v + 0.06, top(u) - 0.05, '#4a5250', S.metal, 'du'); } k.box(-e + 0.3, -f + 0.2, -0.4, e - 0.3, f - 0.2, 0.06, '#a9a59b', S.plaster, 'd');
    for (const v of [-f + 2.6, 0, f - 2.6]) { k.box(-0.9, v - 0.38, 0.72, 0.9, v + 0.38, 0.77, SLAT, S.plaster); for (const s of [-0.6, 0.6]) k.box(s - 0.05, v - 0.3, 0.05, s + 0.05, v + 0.3, 0.72, BLACK, S.metal, 'du'); for (const t of [-0.75, 0.75]) { k.box(-0.9, v + t - 0.15, 0.42, 0.9, v + t + 0.15, 0.47, SLAT, S.plaster); for (const s of [-0.6, 0.6]) k.box(s - 0.04, v + t - 0.12, 0.05, s + 0.04, v + t + 0.12, 0.42, BLACK, S.metal, 'du'); } }
  });
}
/** Flat roof on posts, seen from both sides */
export const roof = (k, x, y, z, a, { l, d, h, col }) => own(k, x, y, z, a, () => { k.box(-l / 2, -d / 2, h, l / 2, d / 2, h + 0.12, col, S.slat); for (const s of [-1, 0, 1]) for (const t of [-1, 1]) k.box(s * (l / 2 - 0.2) - 0.06, t * (d / 2 - 0.2) - 0.06, -0.3, s * (l / 2 - 0.2) + 0.06, t * (d / 2 - 0.2) + 0.06, h, BLACK, S.metal, 'du'); });
/** Round roof on six posts, seats round its rim */
export function cap(k, x, y, z, a, { r, h, col, seats }) {
  own(k, x, y, z, a, () => {
    const n = 12, P = arc(0, 0, r, 0, 2 * Math.PI, n), T = arc(0, 0, r * 0.06, 0, 2 * Math.PI, n), up = h + r * 0.2; for (let i = 0; i < n; i++) { both(k, [[...P[i], h], [...P[i + 1], h], [...T[i + 1], up], [...T[i], up]], col, '#6d6a62'); k.quad([...P[i], h - 0.1], [...P[i + 1], h - 0.1], [...P[i + 1], h], [...P[i], h], col, S.metal); }
    for (let i = 0; i < 6; i++) { const t = i * 1.0472 + 0.26, u = Math.cos(t) * (r - 0.4), v = Math.sin(t) * (r - 0.4); k.pole(u, v, -0.3, h + 0.06, 0.045, 0.045, 5, BLACK, S.metal); if (seats && i % 3 !== 1) for (const e of [-0.24, 0.24]) k.box(u * 0.86 + e - 0.2, v * 0.86 - 0.2, -0.1, u * 0.86 + e + 0.2, v * 0.86 + 0.2, 0.45, '#8f7a58', S.plaster, 'd'); } if (!seats) wall(k, arc(0, 0, r * 0.5, 0, 2 * Math.PI, 10).slice(0, -1).reverse(), 0.4, () => 0.38, () => 0.45, { right: SLAT, left: SLAT, top: SLAT, closed: true });
  });
}
/** Four slopes round an open middle on eight posts, seats below */
export function frame(k, x, y, z, a, { l, d, h, col }) {
  own(k, x, y, z, a, () => {
    const O = [[-l / 2, -d / 2], [l / 2, -d / 2], [l / 2, d / 2], [-l / 2, d / 2]], T = O.map(([u, v]) => [u * 0.42, v * 0.42]); O.forEach((p, i) => { const j = (i + 1) % 4; both(k, [[...p, h], [...O[j], h], [...T[j], h + 0.55], [...T[i], h + 0.55]], col, '#6a3a32'); for (const [u, v] of [p, [(p[0] + O[j][0]) / 2, (p[1] + O[j][1]) / 2]]) k.box(u * 0.92 - 0.07, v * 0.92 - 0.07, -0.3, u * 0.92 + 0.07, v * 0.92 + 0.07, h + 0.08, col, S.metal, 'du'); });
  }); for (const [u, t] of [[-l / 2 + 0.9, Q], [l / 2 - 0.9, -Q]]) for (const v of [-1.1, 1.1]) bench(k, x + u, y + v, z, t);
}
/** One tower: four posts, a floor at p, sides, a pointed roof */
function tower(k, x, y, p, h, { post, wall: side, roof: hat }, open = '') {
  const w = 0.68; for (const s of [-w, w]) for (const t of [-w, w]) k.box(x + s - 0.05, y + t - 0.05, -0.25, x + s + 0.05, y + t + 0.05, h, post, S.metal, 'd'); k.box(x - w, y - w, p - 0.08, x + w, y + w, p, BLACK, S.metal);
  for (const [e, u0, v0, u1, v1] of [['s', -w, -w, w, -w + 0.05], ['n', -w, w - 0.05, w, w], ['w', -w, -w, -w + 0.05, w], ['e', w - 0.05, -w, w, w]]) if (!open.includes(e)) k.box(x + u0, y + v0, p + 0.05, x + u1, y + v1, p + 0.78, side, S.metal);
  const C = [[-0.92, -0.92], [0.92, -0.92], [0.92, 0.92], [-0.92, 0.92]]; C.forEach((q, i) => both(k, [[x + q[0], y + q[1], h], [x + C[(i + 1) % 4][0], y + C[(i + 1) % 4][1], h], [x + 0.02, y, h + 0.85], [x - 0.02, y, h + 0.85]], hat, hat));
}
/** Slide from u0, v0 at the height p for l metres in the direction t, with raised edges */
function chute(k, u, v, p, l, t, col) { const c = Math.cos(t), s = Math.sin(t), at = (f, e, h) => [u + c * f * l - s * e, v + s * f * l + c * e, h]; for (const [f, g, a, b] of [[0, 0.86, p, 0.32], [0.86, 1, 0.32, 0.26]]) { both(k, [at(f, -0.28, a), at(g, -0.28, b), at(g, 0.28, b), at(f, 0.28, a)], col, col); for (const e of [-0.28, 0.28]) k.beam(at(f, e, a + 0.09), at(g, e, b + 0.09), 0.04, 0.2, col, S.metal); } }
/** Two towers with a bridge between them, a slide from each, a ladder, a climbing net */
export function castle(k, x, y, z, a, o) {
  own(k, x, y, z, a, () => {
    tower(k, -1.7, 0, 1.2, 2.75, o, 'ew'); tower(k, 1.7, 0, 1.55, 3.15, { ...o, roof: o.wall === o.roof ? o.second : o.roof }, 'ws'); both(k, [[-1.02, -0.45, 1.2], [1.02, -0.45, 1.55], [1.02, 0.45, 1.55], [-1.02, 0.45, 1.2]], SLAT, BLACK, S.plaster, 0.07); for (const e of [-0.5, 0.5]) for (const h of [0.4, 0.75]) rod(k, [-1.02, e, 1.2 + h], [1.02, e, 1.55 + h], 0.025, o.post);
    chute(k, 1.7, -0.7, 1.55, 3.1, -Q, o.chute); chute(k, -1.9, 0.7, 1.2, 2.5, Q, o.second); for (const e of [-0.28, 0.28]) k.beam([-3.1, e, -0.1], [-2.4, e, 1.95], 0.05, 0.05, o.post, S.metal); for (let i = 1; i < 6; i++) k.box(-3.1 + i * 0.115, -0.28, i * 0.24, -3.04 + i * 0.115, 0.28, i * 0.24 + 0.04, STEEL, S.metal);
    for (let i = 0; i < 4; i++) rod(k, [2.4, -0.6 + i * 0.4, 1.55], [3.4, -0.6 + i * 0.4, -0.05], 0.02, o.second, 3); for (let i = 1; i < 5; i++) rod(k, [2.4 + i * 0.2, -0.6, 1.55 - i * 0.32], [2.4 + i * 0.2, 0.6, 1.55 - i * 0.32], 0.02, o.second, 3);
  });
}
export const swings = (k, x, y, z, a, { col }) => chains(k, x, y, z, a, col, 3.2);
/** Small beast on a spring */
export const rider = (k, x, y, z, a, { col }) => own(k, x, y, z, a, () => { k.pole(0, 0, -0.1, 0.42, 0.09, 0.09, 6, STEEL, S.metal); k.box(-0.42, -0.05, 0.42, 0.36, 0.05, 0.82, col, S.plaster); k.box(0.2, -0.05, 0.82, 0.44, 0.05, 1.05, col, S.plaster); k.box(-0.22, -0.16, 0.66, 0.1, 0.16, 0.7, BLACK, S.plaster); rod(k, [0.24, -0.24, 0.84], [0.24, 0.24, 0.84], 0.02, STEEL, 4); });
export const seesaw = (k, x, y, z, a, { col }) => own(k, x, y, z, a, () => { k.box(-0.08, -0.2, -0.1, 0.08, 0.2, 0.55, BLACK, S.metal, 'd'); k.beam([-1.7, 0, 0.25], [1.7, 0, 0.98], 0.09, 0.09, col, S.metal); for (const [e, h] of [[-1.55, 0.34], [1.55, 1.02]]) k.box(e - 0.18, -0.16, h, e + 0.18, 0.16, h + 0.06, BLACK, S.plaster); });
/** Frames to hang from: dark posts with red joints and yellow caps, a ladder overhead; low: a lower set with two pairs of bars beside it */
export function bars(k, x, y, z, a, { post = '#2f3a3d', joint = '#7f3a34', cap: tip = '#b89a3d', low = true } = {}) {
  const pin = (u, v, h) => { k.pole(u, v, -0.25, h, 0.05, 0.05, 6, post, S.metal); k.pole(u, v, h, h + 0.05, 0.055, 0.03, 6, tip, S.metal); }, bar = (p, q) => { rod(k, p, q, 0.02, post, 4); for (const [u, v, h] of [p, q]) k.pole(u, v, h - 0.05, h + 0.05, 0.062, 0.062, 6, joint, S.metal); };
  own(k, x, y, z, a, () => {
    for (const u of [0, 1.9, 3.8]) for (const v of [-0.75, 0.75]) pin(u, v, u ? 2.6 : 3); for (const v of [-0.75, 0.75]) { bar([0, v, 2.4], [1.9, v, 2.4]); bar([1.9, v, 2.4], [3.8, v, 2.4]); } for (const u of [0, 3.8]) bar([u, -0.75, 2.4], [u, 0.75, 2.4]); for (let i = 1; i < 6; i++) rod(k, [i * 0.32, -0.75, 2.4], [i * 0.32, 0.75, 2.4], 0.018, post, 4); for (let i = 1; i < 6; i++) rod(k, [0, -0.75, i * 0.4], [0, 0.75, i * 0.4], 0.018, post, 4);
    if (low) { for (const u of [-3.6, -2.2]) for (const v of [-0.9, -0.3, 0.6, 1.2]) pin(u, v, 1.3); for (const v of [-0.9, -0.3, 0.6, 1.2]) bar([-3.6, v, 1.2], [-2.2, v, 1.2]); k.beam([-1.5, 1.6, 0.3], [-0.2, 1.6, 0.8], 0.34, 0.05, BLACK, S.plaster); k.box(-0.9, 1.55, -0.1, -0.8, 1.65, 0.5, post, S.metal, 'd'); }
  });
}
/** Play tower of six posts: a pointed roof over the higher floor, a yellow and a green slide, a spiral one, a tunnel between the floors */
export const helter = (k, x, y, z, a, { roof: O = '#c4552f', turn: V = O, pipe = ['#4f9a4c', '#b5562f'], slides = true } = {}) => own(k, x, y, z, a, () => {
  const P = '#4b5257', B = '#3f6f9a', w = 0.75; for (const [u, h] of [[-w, 3.1], [w, 3.1], [-3.3, 2.3], [-4.8, 2.3]]) for (const v of [-w, w]) { k.pole(u, v, -0.2, h, 0.06, 0.06, 6, P, S.metal); for (const e of [1.1, 1.7]) k.pole(u, v, e, e + 0.07, 0.075, 0.075, 6, '#c9a13c', S.metal); }
  for (const [u0, u1, h] of [[-w, w, 1.5], [-4.8, -3.3, 1.1]]) k.box(u0, -w, h - 0.08, u1, w, h, BLACK, S.metal); const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [u * 1.05, v * 1.05]); C.forEach((p, i) => { const q = C[(i + 1) % 4]; both(k, [[...p, 2.95], [...q, 2.95], [...q, 3.2], [...p, 3.2]], O, O); both(k, [[...p, 3.2], [...q, 3.2], [q[0] * 0.3, q[1] * 0.3, 3.75], [p[0] * 0.3, p[1] * 0.3, 3.75]], O, '#8f4a30'); both(k, [[p[0] * 0.3, p[1] * 0.3, 3.75], [q[0] * 0.3, q[1] * 0.3, 3.75], [0.02, 0.01, 4.1], [-0.02, 0.01, 4.1]], O, O); });
  const T = arc(0, 0, 0.42, 0, 6.2832, 10), tube = (u0, u1, col) => { for (let i = 0; i < 10; i++) { const [p, q] = [T[i], T[i + 1]], f = (u, e, lift) => [u, e[0], e[1] + 1.72 + lift]; both(k, [f(u0, p, 0), f(u1, p, 0), f(u1, q, 0), f(u0, q, 0)], col, col); } }; tube(-2, -0.75, pipe[0]); tube(-3.3, -2, pipe[1]);
  const bars = (p, q, h, col) => { for (const e of [0.12, 0.72]) rod(k, [...p, h + e], [...q, h + e], 0.022, col); for (let i = 1; i < 6; i++) { const c = [p[0] + ((q[0] - p[0]) * i) / 6, p[1] + ((q[1] - p[1]) * i) / 6]; rod(k, [...c, h + 0.12], [...c, h + 0.72], 0.014, col, 3); } }; bars([-w, w], [w, w], 1.5, B); bars([-4.8, w], [-3.3, w], 1.1, B); bars([-4.8, -w], [-4.8, w], 1.1, B); bars([w, -w], [w, -0.2], 1.5, O);
  if (slides) { chute(k, 0, -w, 1.5, 2.9, -Q, '#c9a532'); chute(k, -4.05, -w, 1.1, 2.3, -Q, '#4f9a4c'); } else { bars([-w, -w], [w, -w], 1.5, B); bars([-4.8, -w], [-3.3, -w], 1.1, B); }
  const s = (t, r) => { const v = 2.3 + t * 4.9; return [1.75 + Math.cos(v) * r, 0.9 + Math.sin(v) * r, 1.5 - t * 1.3]; }, n = 14; for (let i = 0; i < n; i++) { const [t, e] = [i / n, (i + 1) / n]; both(k, [s(t, 0.3), s(t, 0.95), s(e, 0.95), s(e, 0.3)], V, V); for (const r of [0.3, 0.95]) { const [p, q] = [s(t, r), s(e, r)]; both(k, [p, q, [q[0], q[1], q[2] + 0.3], [p[0], p[1], p[2] + 0.3]], V, V); } } k.pole(1.75, 0.9, -0.1, 1.8, 0.06, 0.06, 6, P, S.metal);
  for (let i = 1; i < 6; i++) k.box(-4.8 - i * 0.12, -0.3, 1.1 - i * 0.2, -4.72 - i * 0.12, 0.3, 1.14 - i * 0.2, STEEL, S.metal); for (const e of [-0.3, 0.3]) k.beam([-5.5, e, -0.1], [-4.8, e, 1.5], 0.05, 0.05, B, S.metal);
});
/** Three cages of black posts with red boards, a tube of red and yellow between two of them, a slide, steps, and a green beam with swings on a pair of legs (photograph of May 2025) */
export const cages = (k, x, y, z, a) => own(k, x, y, z, a, () => {
  const R = '#b8432a', G = '#2f6b47', cage = (u, w, h) => { for (const s of [-w, w]) for (const t of [-w, w]) k.box(u + s - 0.06, t - 0.06, -0.3, u + s + 0.06, t + 0.06, h, BLACK, S.metal, 'du'); k.box(u - w, -w, 1.2, u + w, w, 1.28, '#4a4d4f', S.metal); for (const s of [-w, w]) { k.box(u - w, s - 0.05, h - 0.1, u + w, s + 0.05, h, BLACK, S.metal); k.box(u + s - 0.05, -w, h - 0.1, u + s + 0.05, w, h, BLACK, S.metal); } };
  cage(-0.9, 0.6, 2.75); cage(0.9, 0.7, 3.1); cage(3.5, 0.6, 2.75); for (const [u, w] of [[-0.9, 0.6], [0.9, 0.7], [3.5, 0.6]]) for (const s of [-w, w]) k.box(u - w + 0.07, s - 0.025, 1.3, u + w - 0.07, s + 0.025, 2.1, R, S.plaster);
  k.box(1.57, -0.5, 1.3, 1.63, 0.5, 2.3, R, S.plaster); k.box(2.84, -0.5, 1.3, 2.9, 0.5, 2.3, '#c9a226', S.plaster); k.tube([[1.6, 0, 1.78], [2.87, 0, 1.78]], 0.42, 9, '#b33a26', S.plaster);
  chute(k, -0.9, 0.6, 1.25, 2.6, Q, '#3a3d40'); for (const s of [-0.42, 0.42]) { k.beam([4.1, s, 1.25], [6, s, 0], 0.06, 0.14, BLACK, S.metal); rod(k, [4.1, s, 2.15], [6, s, 0.9], 0.03, G); rod(k, [6, s, -0.1], [6, s, 0.9], 0.03, G); } for (let i = 0; i < 6; i++) k.box(4.25 + i * 0.3, -0.42, 1.08 - i * 0.2, 4.5 + i * 0.3, 0.42, 1.12 - i * 0.2, '#4a4d4f', S.metal);
  k.beam([-4.3, 0, 2.3], [-1.5, 0, 2.3], 0.1, 0.12, G, S.metal); for (const s of [-1, 1]) k.beam([-4.3, s * 0.7, -0.1], [-4.3, s * 0.06, 2.4], 0.11, 0.11, BLACK, S.metal); for (const h of [0.5, 1.1]) k.beam([-4.3, -0.72 + h * 0.27, h], [-4.3, 0.72 - h * 0.27, h], 0.07, 0.09, BLACK, S.metal);
  for (const u of [-3.6, -2.3]) { for (const s of [-0.22, 0.22]) rod(k, [u + s, 0, 2.25], [u + s, 0, 0.5], 0.012, STEEL, 3); k.box(u - 0.24, -0.1, 0.46, u + 0.24, 0.1, 0.5, BLACK, S.plaster); }
});
/** Two seesaws that cross on one blue stand, yellow seats with grips at their ends */
export const crossed = (k, x, y, z, a) => own(k, x, y, z, a, () => {
  for (const s of [-0.55, 0.55]) k.pole(s, 0, -0.2, 0.55, 0.07, 0.07, 6, '#3768a0', S.metal); k.beam([-0.55, 0, 0.42], [0.55, 0, 0.42], 0.1, 0.1, '#3768a0', S.metal);
  for (const [t, up] of [[0.42, 0.34], [-0.42, -0.3]]) { const c = Math.cos(t) * 1.75, d = Math.sin(t) * 1.75, e = up * 0.9; k.beam([-c, -d, 0.55 - e], [c, d, 0.55 + e], 0.1, 0.1, '#59636a', S.metal); for (const s of [-1, 1]) { const h = 0.6 + s * e; k.box(s * c - 0.17, s * d - 0.14, h, s * c + 0.17, s * d + 0.14, h + 0.09, '#c9a92c', S.plaster); k.box(s * c * 0.86 - 0.04, s * d * 0.86 - 0.14, h, s * c * 0.86 + 0.04, s * d * 0.86 + 0.14, h + 0.34, '#c9a92c', S.plaster); } }
});
/** Ladders overhead of orange tube with rounded shoulders on dark posts, a net and a rope ladder below */
export const crawl = (k, x, y, z, a) => own(k, x, y, z, a, () => {
  const O = '#c0703c', P = '#33424a', X = [-2.7, -0.9, 0.9, 2.7], t = (p, q, r = 0.032) => rod(k, p, q, r, O, 5);
  for (const u of X) for (const s of [-1, 1]) { k.pole(u, s * 1.7, -0.2, 2, 0.05, 0.05, 6, P, S.metal); t([u, s * 1.7, 2], [u, s * 1.55, 2.3]); t([u, s * 1.55, 2.3], [u, s * 1.1, 2.45]); t([u, s * 1.1, 2.45], [u, 0, 2.52]); }
  for (const s of [-1, 1]) { t([-2.7, s * 1.7, 1.95], [2.7, s * 1.7, 1.95]); t([-2.7, s * 1.1, 2.45], [2.7, s * 1.1, 2.45]); t([-2.7, s * 0.35, 2.5], [2.7, s * 0.35, 2.5]); for (let i = 1; i < 15; i++) if (i % 5) t([-2.7 + i * 0.36, s * 0.35, 2.5], [-2.7 + i * 0.36, s * 1.1, 2.45], 0.018); }
  for (let i = 1; i < 6; i++) rod(k, [-2.7 + i * 0.3, 1.7, 0.1], [-2.7 + i * 0.3, 1.7, 1.95], 0.012, P, 3); for (let i = 1; i < 6; i++) rod(k, [-2.7, 1.7, i * 0.33], [-0.9, 1.7, i * 0.33], 0.012, P, 3); for (let i = 1; i < 7; i++) rod(k, [2.7, -0.35, i * 0.34], [2.7, 0.35, i * 0.34], 0.02, '#a04536', 4); for (const e of [-0.35, 0.35]) rod(k, [2.7, e, 0], [2.7, e, 2.5], 0.02, '#a04536', 4);
});
/** Machine to exercise on: a post with two arms, foot plates and grips */
export function trainer(k, x, y, z, a, { col = '#b89a3d' } = {}) { own(k, x, y, z, a, () => { k.pole(0, 0, -0.2, 1.5, 0.06, 0.05, 6, BLACK, S.metal); for (const s of [-1, 1]) { rod(k, [0, s * 0.1, 1.05], [0.55 * s, s * 0.32, 0.3], 0.03, col); k.box(0.55 * s - 0.17, s * 0.32 - 0.07, 0.24, 0.55 * s + 0.17, s * 0.32 + 0.07, 0.29, BLACK, S.plaster); rod(k, [0, s * 0.1, 1.05], [-0.35 * s, s * 0.32, 1.65], 0.025, col); } rod(k, [0, -0.32, 1.35], [0, 0.32, 1.35], 0.025, col); }); }
export const pong = (k, x, y, z, a) => own(k, x, y, z, a, () => { k.box(-1.37, -0.76, 0.7, 1.37, 0.76, 0.76, '#2f3f52', S.plaster); for (const s of [-0.95, 0.95]) k.box(s - 0.07, -0.55, -0.15, s + 0.07, 0.55, 0.7, '#8d8f8d', S.plaster, 'du'); k.box(-0.012, -0.8, 0.76, 0.012, 0.8, 0.91, '#c9ccca', S.metal, 'd'); });
/** Round basin with a low rim, dry: whether water runs is not known */
export function fountain(k, x, y, z) { wall(k, arc(x, y, 4.7, 0, 2 * Math.PI, 20).slice(0, -1).reverse(), 0.36, () => z - 0.4, () => z + 0.38, { right: '#a8a29a', left: '#8f8b86', top: '#b3ada4', closed: true }); wall(k, arc(x, y, 1.3, 0, 2 * Math.PI, 12).slice(0, -1).reverse(), 0.2, () => z - 0.2, () => z + 0.5, { right: '#a8a29a', left: '#8f8b86', top: '#b3ada4', closed: true }); plateau(k, x, y, 1.2, z + 0.4, '#8a857d', S.plaster, 12); for (let i = 0; i < 6; i++) k.pole(x + Math.cos(i * 1.0472) * 0.7, y + Math.sin(i * 1.0472) * 0.7, z + 0.38, z + 0.58, 0.03, 0.02, 5, STEEL, S.metal); }
export const ledge = (k, x, y, z, a, { l }) => own(k, x, y, z, a, () => { k.box(-l / 2, -0.28, -0.3, l / 2, 0.28, 0.42, '#a29d94', S.plaster, 'd'); k.box(-l / 2, -0.29, 0.38, l / 2, -0.24, 0.43, STEEL, S.metal); });
/** Low white wall bent round a green half circle; s: 1 or -1, which way round */
export const terrace = (k, x, y, z, a, { s }) => { const P = [[-12, 4.5], [-12, -3.6], [-6.2, -3.6], [-4.6, -0.6], [-2, 1.9], [1, 2.8], [4, 2.2], [6.6, -0.4], [8, -3.6], [10.2, -4], [10.2, 4.6]].map(([u, v]) => [x + u * s, y + v]); wall(k, P, 0.28, () => z - 1.1, () => z + 0.45, { right: '#c9c6bd', left: '#c9c6bd', top: '#d3d0c7' }); };
/** Low building with a flat roof */
export const hut = (k, x, y, z, a, { l, d, h }) => own(k, x, y, z, a, () => { k.box(-l / 2 + 0.3, -d / 2 + 0.3, -1, l / 2 - 0.3, d / 2 - 0.3, h - 0.2, '#a49c8e', S.plaster, 'du'); k.box(-l / 2, -d / 2, h - 0.2, l / 2, d / 2, h, '#a7a298', S.plaster); });
/** Runs along the ground in pieces of two metres: draw(u0, z0, u1, z1) in axes that start at the piece */
function run(k, x, y, a, l, draw) { const n = Math.max(1, Math.round(l / 2)), c = Math.cos(a), s = Math.sin(a), w = l / n; for (let i = 0; i < n; i++) { const e = -l / 2 + i * w, g = (q) => k.ground(x + c * q, y + s * q), z = g(e), r = g(e + w) - z; own(k, x + c * e, y + s * e, z, a, () => draw(w, r, i === n - 1)); } }
/** Low black fence of upright bars */
export const rail = (k, x, y, z, a, { l }) => run(k, x, y, a, l, (w, r, last) => { for (const u of last ? [0, w] : [0]) k.box(u - 0.03, -0.03, -0.2, u + 0.03, 0.03, 0.72 + (u ? r : 0), BLACK, S.metal, 'd'); for (const h of [0.14, 0.64]) k.beam([0, 0, h], [w, 0, h + r], 0.04, 0.04, BLACK, S.metal); for (let i = 1; i < 8; i++) { const u = (i * w) / 8, b = (r * i) / 8; k.quad([u - 0.012, 0, 0.14 + b], [u + 0.012, 0, 0.14 + b], [u + 0.012, 0, 0.64 + b], [u - 0.012, 0, 0.64 + b], BLACK, S.metal); k.quad([u + 0.012, 0, 0.14 + b], [u - 0.012, 0, 0.14 + b], [u - 0.012, 0, 0.64 + b], [u + 0.012, 0, 0.64 + b], BLACK, S.metal); } });
/** Low green fence with rods spread like a fan */
export const fan = (k, x, y, z, a, { l }) => run(k, x, y, a, l, (w, r, last) => { const G = '#2f5a41'; for (const u of last ? [0, w] : [0]) k.box(u - 0.035, -0.035, -0.2, u + 0.035, 0.035, 0.86 + (u ? r : 0), G, S.metal, 'd'); for (const h of [0.12, 0.74]) k.beam([0, 0, h], [w, 0, h + r], 0.045, 0.045, G, S.metal); for (let i = 0; i < 7; i++) { const t = (Math.PI * (i + 0.5)) / 7, u = w / 2 + (Math.cos(t) * w) / 2.15, h = 0.12 + Math.min(0.62, Math.sin(t) * 0.75); rod(k, [w / 2, 0, 0.14 + r / 2], [u, 0, h + (r * u) / w], 0.01, G, 3); } });
/** High dark net beside a court, thin enough to look through: posts and wires only */
export const net = (k, x, y, z, a, { l, h }) => own(k, x, y, z, a, () => { const n = Math.round(l / 3.8); for (let i = 0; i <= n; i++) k.pole((-l / 2) + (i * l) / n, 0, -0.3, h, 0.035, 0.035, 5, BLACK, S.metal); for (let i = 0; i <= 6; i++) rod(k, [-l / 2, 0, 0.1 + (i * (h - 0.15)) / 6], [l / 2, 0, 0.1 + (i * (h - 0.15)) / 6], 0.008, BLACK, 3); });
/** Fence of arches on a low wall, both follow the ground: posts, a rail, in every piece three rods that spring from its lower corners; birds: the wall is painted blue, with birds on it, on the side to the street */
export const arches = (k, x, y, z, a, { l, low = 0.4, birds = false }) => { let j = Math.round(Math.abs(x) * 3); run(k, x, y, a, l, (w, r, last) => {
  const t = 0.11, col = '#8f8b84', h = low + 0.95, q = (p, c, m = S.plaster) => k.quad(...p, c, m); q([[0, t, -0.5], [w, t, r - 0.5], [w, t, low + r], [0, t, low]].reverse(), col); q([[0, -t, low], [w, -t, low + r], [w, t, low + r], [0, t, low]], '#9b978f');
  if (birds) { k.board(0, r / 2 - 0.35, w, r / 2 + low - 0.02, -t, { g: '#2f86b4', d: 0.004, paint: true, name: `birds${j++ % 4}`, draw: (p) => { const s = (j * 7) % 5; for (let i = 0; i < 4; i++) { const u = 0.14 + 0.24 * i, v = 0.24 + 0.13 * ((i * 3 + s) % 4), c = ['#1d2b3a', '#c8503a', '#e0b23c', '#e9e6dc', '#7b2f3c'][(i + s) % 5]; p.disc(u, v, 0.07, c); p.disc(u + 0.035, v - 0.07, 0.045, c); p.disc(u - 0.05, v - 0.05, 0.05, c); p.disc(u - 0.075, v + 0.04, 0.03, c); } } }); q([[0, -t + 0.004, -0.5], [w, -t + 0.004, r - 0.5], [w, -t + 0.004, low + r], [0, -t + 0.004, low]], '#2f86b4'); } else q([[0, -t, -0.5], [w, -t, r - 0.5], [w, -t, low + r], [0, -t, low]], col);
  for (const u of last ? [0, w] : [0]) k.box(u - 0.035, -0.035, low + (u ? r : 0) - 0.05, u + 0.035, 0.035, h + 0.06 + (u ? r : 0), BLACK, S.metal, 'd'); for (const e of [low + 0.08, h]) k.beam([0, 0, e], [w, 0, e + r], 0.045, 0.045, BLACK, S.metal);
  for (const s of [0, 1]) for (const R of [0.55, 0.95, 1.4]) { const P = []; for (let i = 0; i <= 5; i++) { const g = (Math.PI / 2) * (i / 5), u = Math.cos(g) * R * (w / 2), e = low + 0.08 + Math.sin(g) * Math.min(0.85, R * 0.72); if (u <= w) P.push([s ? w - u : u, 0, e + (r * (s ? w - u : u)) / w]); } if (P.length > 1) k.tube(P, 0.011, 3, BLACK, S.metal); }
}); };
/** Orange bar across a way in, between two posts */
export const boom = (k, x, y, z, a) => own(k, x, y, z, a, () => { for (const s of [-1.9, 1.9]) k.box(s - 0.06, -0.06, -0.2, s + 0.06, 0.06, 1, '#c9772a', S.metal, 'd'); for (const h of [0.45, 0.9]) k.box(-1.9, -0.04, h, 1.9, 0.04, h + 0.08, '#c9772a', S.metal); });
