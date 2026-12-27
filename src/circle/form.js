// The wall of the traffic circle, the bed of bare earth inside it and the pedestal.
import { Kit } from '../world/kit.js';
import { hash } from '../util.js';
import { AT, FOOT, HIGH, RING, WALL } from './place.js';

/** Surfaces, the last byte of the vertex colour */
export const S = { hand: 0, fruit: 1, wall: 2, earth: 3 };
export const COLOUR = { hand: '#dccfa9', fruit: '#76392f', wall: '#d3cab6', earth: '#6b5b49' };
/** Height of the earth at a distance r from the middle, above the top of the wall */
const bed = (r, a) => -0.13 + 0.1 * Math.max(0, 1 - r / RING) + 0.025 * Math.sin(a * 5 + r * 3) + 0.02 * Math.sin(a * 11 - r * 7);
/** gz(x, y): height of the ground. Gives the shape and the height at which the sculpture stands */
export function build(gz) {
  const k = new Kit(), n = 72, top = gz(AT.x, AT.y) + HIGH, dir = (i) => { const a = (i / n) * 2 * Math.PI; return [Math.cos(a), Math.sin(a), a]; }, ring = (r, z, m) => { for (let i = 0; i < n; i++) m(dir(i), dir(i + 1), r, z); };
  const at = ([c, s], r, z) => [AT.x + c * r, AT.y + s * r, z], wall = (p, q, r, z0, z1, col, m, out, o0, o1) => { const i = k.v; for (const [d, z, o] of [[p, z0, o0], [q, z0, o0], [q, z1, o1], [p, z1, o1]]) k.vert(at(d, r, z === null ? gz(AT.x + d[0] * r, AT.y + d[1] * r) - 0.08 : z), [d[0] * out, d[1] * out, 0], col, m, o, 0); k.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const flat = (p, q, r0, r1, z0, z1, col, m, o, up = [0, 0, 1]) => { const i = k.v, f = typeof up === 'function' ? up : () => up; for (const [d, r, z] of [[p, r0, z0], [q, r0, z0], [q, r1, z1], [p, r1, z1]]) k.vert(at(d, r, typeof z === 'function' ? z(r, d[2]) : z), f(d), col, m, o, 0); k.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let i = 0; i < n; i++) {
    const p = dir(i), q = dir(i + 1), b = 0.035, W = COLOUR.wall, slope = (s) => (d) => [d[0] * 0.7 * s, d[1] * 0.7 * s, 0.7];
    wall(p, q, RING, null, top - b, W, S.wall, 1, 0.55, 1); flat(p, q, RING, RING - b, top - b, top, W, S.wall, 1, slope(1)); flat(p, q, RING - b, RING - WALL + b, top, top, W, S.wall, 1); flat(p, q, RING - WALL + b, RING - WALL, top, top - b, W, S.wall, 1, slope(-1)); wall(p, q, RING - WALL, top - 0.3, top - b, W, S.wall, -1, 0.5, 1);
    const R = [RING - WALL + 0.02, 2.2, 1.6, 1.15, FOOT.r - 0.05]; for (let j = 0; j + 1 < R.length; j++) flat(p, q, R[j], R[j + 1], (r, a) => top + bed(r, a), (r, a) => top + bed(r, a), COLOUR.earth, S.earth, j === 3 ? 0.7 : 0.9);
    const e = top + FOOT.h - 0.12, w = 1 + 0.004 * Math.sin(p[2] * 3); wall(p, q, FOOT.r * w, top - 0.3, e - 0.03, COLOUR.wall, S.wall, 1, 0.55, 0.95); flat(p, q, FOOT.r * w, FOOT.r * w - 0.03, e - 0.03, e, COLOUR.wall, S.wall, 1, slope(1)); flat(p, q, FOOT.r * w - 0.03, 0, e, e, COLOUR.wall, S.wall, 0.8);
  }
  const v0 = k.v; for (let i = 0; i < 170; i++) { const a = hash(i * 3 + 1) * 6.283, r = 1.1 + hash(i * 7 + 2) * 1.6, s = 0.012 + 0.026 * hash(i * 5 + 3) ** 2, x = AT.x + Math.cos(a) * r, y = AT.y + Math.sin(a) * r, z = top + bed(r, a) - s * 0.4; k.at(x, y, z, a * 3).box(-s, -s * 0.8, 0, s, s * 0.8, s, COLOUR.earth, S.earth, 'd'); } k.at(); for (let i = v0; i < k.v; i++) k.u[i * 2] = 0.92; // clods
  return { k, z: top + FOOT.h - 0.12 };
}
/** The sculpture (src/circle/shape.js, packed by pipeline/pomegranate.mjs) on its pedestal; somebody who comes from the west faces it. b: { pos, nor, open, what, idx } */
export function carve(b, box, z) {
  const N = b.what.length, p = new Float32Array(N * 3), n = new Int8Array(N * 4), c = new Uint8Array(N * 4), u = new Float32Array(N * 2), rgb = ['hand', 'fruit'].map((k) => [1, 3, 5].map((i) => parseInt(COLOUR[k].slice(i, i + 2), 16))), at = (i, e) => box[0][e] + (b.pos[i * 3 + e] / 4095) * (box[1][e] - box[0][e]);
  for (let i = 0; i < N; i++) { p.set([AT.x + at(i, 1), AT.y - at(i, 0), z + at(i, 2)], i * 3); n.set([b.nor[i * 3 + 1], -b.nor[i * 3], b.nor[i * 3 + 2], 0], i * 4); c.set([...rgb[b.what[i]], b.what[i]], i * 4); u[i * 2] = b.open[i] / 255; } return { p, n, c, u, i: b.idx, v: N };
}
