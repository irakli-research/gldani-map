// What the camera sees of its own drone: the two front arms, their motors and the turning propellers. In the axes of the camera: x right, y up, z back, metres.
const TILT = (24 * Math.PI) / 180, C = Math.cos(TILT), S = Math.sin(TILT);
/** From the drone (x right, y ahead, z up) to its camera, which is fixed looking up a little, so that it looks ahead when the drone leans into its flight */
export const seen = ([x, y, z]) => [x, z * C - y * S, -(y * C + z * S)];
/** Middle of the right motor, height of its propeller, how far a blade reaches, number of blades */
export const MOTOR = [0.138, 0.113, -0.046], PROP = -0.02, REACH = 0.066, BLADES = 3;
/** What a face is made of */
export const M = { carbon: 0, bell: 1, ring: 2, steel: 3, screw: 4 };

export function build() {
  const pos = [], nor = [], mat = [], idx = [], put = (p, n, m) => { pos.push(...seen(p)); nor.push(...seen(n)); mat.push(p[0], p[1], p[2], m); return pos.length / 3 - 1; };
  const quad = (a, b, c, d, n, m) => { const [i, j, k, l] = [a, b, c, d].map((p) => put(p, n, m)); idx.push(i, j, k, i, k, l); };
  /** A round piece on an upright axis: profile [[radius, height], ...] from the bottom up */
  const turned = (cx, cy, profile, m, n = 36) => { for (let k = 0; k + 1 < profile.length; k++) { const [r0, z0] = profile[k], [r1, z1] = profile[k + 1], l = Math.hypot(r1 - r0, z1 - z0) || 1, nr = (z1 - z0) / l, nz = (r0 - r1) / l; for (let i = 0; i < n; i++) { const v = [i, i + 1].map((j) => [Math.cos((j / n) * 2 * Math.PI), Math.sin((j / n) * 2 * Math.PI)]), at = ([c, s], r, z) => put([cx + c * r, cy + s * r, z], [c * nr, s * nr, nz], m), a = at(v[0], r0, z0), b = at(v[1], r0, z0), c = at(v[1], r1, z1), d = at(v[0], r1, z1); idx.push(a, b, c, a, c, d); } } };
  for (const s of [-1, 1]) {
    const [mx, my, mz] = [s * MOTOR[0], MOTOR[1], MOTOR[2]], a = [s * 0.018, 0], d = [mx - a[0], my - a[1]], L = Math.hypot(...d), u = [d[0] / L, d[1] / L], w = [-u[1], u[0]], top = mz + 0.0025, low = mz - 0.0035, cut = 0.0012;
    // the arm: 6 mm of carbon with broken edges, a little wider under the motor
    const wide = [[-0.01, 0.0085], [0.5, 0.0072], [0.86, 0.0078], [0.93, 0.0135], [1.0, 0.0155], [1.07, 0.0135], [1.11, 0.006]], at = (t, e, z) => [a[0] + d[0] * t + w[0] * e, a[1] + d[1] * t + w[1] * e, z];
    for (let i = 0; i + 1 < wide.length; i++) { const [t0, w0] = wide[i], [t1, w1] = wide[i + 1]; quad(at(t0, -w0 + cut, top), at(t1, -w1 + cut, top), at(t1, w1 - cut, top), at(t0, w0 - cut, top), [0, 0, 1], M.carbon); for (const e of [-1, 1]) { const n = [w[0] * e, w[1] * e, 0], h = Math.SQRT1_2; quad(at(t0, e * (w0 - cut), top), at(t1, e * (w1 - cut), top), at(t1, e * w1, top - cut), at(t0, e * w0, top - cut), [n[0] * h, n[1] * h, h], M.carbon); quad(at(t0, e * w0, top - cut), at(t1, e * w1, top - cut), at(t1, e * w1, low), at(t0, e * w0, low), n, M.carbon); } }
    // the motor: base, bell with a coloured ring, shaft and the nut that holds the propeller
    turned(mx, my, [[0.0125, top], [0.0138, top + 0.001], [0.0138, top + 0.0035], [0.0122, top + 0.0042]], M.steel); turned(mx, my, [[0.0122, top + 0.0042], [0.0142, top + 0.0046], [0.0142, top + 0.0128]], M.bell); turned(mx, my, [[0.0142, top + 0.0128], [0.01445, top + 0.0131], [0.01445, top + 0.0147], [0.0138, top + 0.0153]], M.ring); turned(mx, my, [[0.0138, top + 0.0153], [0.0106, top + 0.0178], [0.0052, top + 0.0184], [0.0052, PROP - 0.0025], [0.0068, PROP - 0.0025], [0.0068, PROP + 0.0032], [0.0045, PROP + 0.0036]], M.bell); turned(mx, my, [[0.0042, PROP + 0.0036], [0.0042, PROP + 0.0078], [0.0024, PROP + 0.0088], [0, PROP + 0.0089]], M.steel, 6);
    for (const [t, e] of [[0.955, 0.0095], [0.955, -0.0095], [0.2, 0], [0.42, 0]]) { const p = at(t, e, 0); turned(p[0], p[1], [[0.0021, top], [0.0021, top + 0.0011], [0.0012, top + 0.0014], [0, top + 0.0010]], M.screw, 10); }
  }
  // the propellers: a square each, the picture of the turning blades is worked out in it
  const dp = [], du = [], di = []; for (const s of [-1, 1]) { const o = dp.length / 3, r = REACH * 1.04; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { dp.push(...seen([s * MOTOR[0] + i * r, MOTOR[1] + j * r, PROP])); du.push(i * 1.04, j * 1.04, s); } di.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  return { pos: new Float32Array(pos), nor: new Float32Array(nor), mat: new Float32Array(mat), idx: new Uint16Array(idx), disc: { pos: new Float32Array(dp), at: new Float32Array(du), idx: new Uint16Array(di) } };
}
