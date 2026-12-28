// A flag as a piece of cloth: a grid of points with the weight of linen, held together by threads that do not stretch, shear easily and hardly resist a fold.
// The wind presses on every piece of it by the angle it meets it at and drags along it; gravity does the rest. So nothing here says what a flag does in a calm or in a storm:
// it hangs down its pole in folds, lifts, flies and snaps because the forces on it say so.
// Method: small steps of fixed length, one round over the threads in each (Macklin and others, "Small steps in physics simulation", 2019).
import { AIR_KG } from './wind.js';
import { hash } from '../util.js';

/** Pieces along the fly and along the hoist; length of a step in seconds */
export const NX = 21, NY = 14, PX = NX + 1, PY = NY + 1, STEP = 1 / 240;
/** Weight of the cloth, dry and wet through (kg/m2) */
const DRY = 0.17, WET = 0.31, G = 9.81;
/** Pressure for the angle the wind meets the cloth at, drag along it */
const PRESS = 1.35, DRAG = 0.055;
/** How strongly a thread is put right in one step: along and across the weave, on the slant, over two pieces (stiffness against folds) */
const WEAVE = 1, SLANT = 0.14, FOLD = 0.03;
/** Threads: ends, length, how far each end is moved to put it right; the end on the rope stays. In the order from the pole outwards, so that the hold of the pole runs through the whole cloth in one round */
const threads = (w, h) => {
  const A = [], L = [], K = [], M = [], a = w / NX, b = h / NY, at = (i, j) => j * PX + i, put = (p, q, l, k) => { const rope = p % PX === 0; A.push(p * 3, q * 3); L.push(l); K.push(rope ? 0 : k / 2); M.push(rope ? k : k / 2); }, d = Math.hypot(a, b);
  for (let i = 0; i < PX; i++) for (let j = 0; j < PY; j++) {
    if (i) put(at(i - 1, j), at(i, j), a, WEAVE); if (i && j) put(at(i, j - 1), at(i, j), b, WEAVE);
    if (i && j) { put(at(i - 1, j - 1), at(i, j), d, SLANT); put(at(i - 1, j), at(i, j - 1), d, SLANT); }
    if (i > 1) put(at(i - 2, j), at(i, j), 2 * a, FOLD); if (i && j > 1) put(at(i, j - 2), at(i, j), 2 * b, FOLD);
  }
  return { A: Uint16Array.from(A), L: Float64Array.from(L), K: Float64Array.from(K), M: Float64Array.from(M) };
};
/** Waves that eddies behind the pole send down the cloth: length in shares of the fly, slant, strength, pace */
const WAVES = [[0.95, 1.1, 0.27, 1], [0.58, -1.8, 0.2, 1.13], [0.34, 2.7, 0.11, 0.94]];

export class Cloth {
  /** x, y: foot of the pole, r: its radius at the flag, z: height of the upper edge, poles: others within reach, flat list of x, y, r */
  constructor({ x, y, z, r, w, h, poles = [], seed = 1 }) {
    this.x = x; this.y = y; this.z = z; this.r = r + 0.012; this.w = w; this.h = h; this.n = PX * PY; this.p = new Float64Array(this.n * 3); this.v = new Float64Array(this.n * 3); this.q = new Float64Array(this.n * 3); this.f = new Float64Array(this.n * 3);
    Object.assign(this, threads(w, h)); this.poles = Float64Array.from([x, y, this.r, ...poles]); this.reach = new Float64Array(this.n * 2); this.ph = WAVES.map((_, i) => 6.283 * hash(seed * 7 + i)); this.seed = seed; this.left = 0; this.turn = null; this.k = Float64Array.from({ length: 6 }, (_, i) => hash(seed * 31 + i));
    for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const k = j * PX + i; this.reach[k * 2] = ((i * w) / NX) * 1.004; this.reach[k * 2 + 1] = Math.hypot((i * w) / NX, (j * h) / NY) * 1.004; }
  }
  /** Lays the cloth out where the wind of a speed would about hold it; a = direction */
  lay(a, speed) {
    this.turn = a; const e = Math.min(speed / 6, 1), c = Math.cos(a), s = Math.sin(a), up = 1.35 * (1 - e) ** 1.2, { w, h, r } = this;
    for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const k = (j * PX + i) * 3, u = (i * w) / NX, m = (0.05 + 0.03 * j / NY) * Math.min(i / 4, 1), o = m * Math.sin(i * 1.15 + j * 0.25 + this.seed), l = r + u * Math.cos(up) * 0.97; this.p[k] = this.x + c * l - s * o; this.p[k + 1] = this.y + s * l + c * o; this.p[k + 2] = this.z - (j * h) / NY - u * Math.sin(up) * 0.95; }
    this.v.fill(0); return this;
  }
  /** Moves on by dt seconds. speed, a: the wind at this moment and where it blows to; soak: 0 dry, 1 wet through */
  move(dt, speed, a, soak = 0) {
    if (this.turn == null) this.lay(a, speed); this.left = Math.min(this.left + dt, 0.05); // after a long pause the cloth goes on from where it was
    let d = a - this.turn; d -= Math.round(d / 6.28318530718) * 6.28318530718; this.turn += d * (1 - Math.exp(-dt * (0.15 + speed * 0.22))); // the rings on the rope slip round the pole after the pull of the cloth
    while (this.left >= STEP) { this.left -= STEP; this.step(speed, a, soak); }
  }
  step(U, a, soak) {
    const { p, v, q, f, n, A, L, K, M, w, h, k: R } = this, H = STEP, area = (w * h) / (NX * NY), kg = DRY + (WET - DRY) * soak, m = kg * area, cx = Math.cos(a), cy = Math.sin(a), ph = this.ph;
    // ---- the air: eddies that travel down the cloth at well under half the speed of the wind, stronger towards the free end
    for (let i = 0; i < 3; i++) ph[i] += ((6.283 * 0.4 * U) / (WAVES[i][0] * w)) * WAVES[i][3] * H * (0.85 + 0.3 * R[i]); const [w0, w1, w2] = WAVES, k0 = 6.283 / (w0[0] * w), k1 = 6.283 / (w1[0] * w), k2 = 6.283 / (w2[0] * w);
    f.fill(0);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const o = (j * PX + i) * 3, b = o + 3, c = o + PX * 3, d = c + 3; // corners
      const ex = p[d] - p[o], ey = p[d + 1] - p[o + 1], ez = p[d + 2] - p[o + 2], gx = p[c] - p[b], gy = p[c + 1] - p[b + 1], gz = p[c + 2] - p[b + 2]; let nx = ey * gz - ez * gy, ny = ez * gx - ex * gz, nz = ex * gy - ey * gx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-12; nx /= l; ny /= l; nz /= l;
      const X = (p[o] + p[d]) * 0.5 - this.x, Y = (p[o + 1] + p[d + 1]) * 0.5 - this.y, s = X * cx + Y * cy, t = (j + 0.5) / NY, g = 0.45 + 0.55 * Math.min(Math.max(s / w, 0), 1), e = U * g * (w0[2] * Math.sin(k0 * s - ph[0] + w0[1] * t) + w1[2] * Math.sin(k1 * s - ph[1] + w1[1] * t) + w2[2] * Math.sin(k2 * s - ph[2] + w2[1] * t));
      const rx = U * cx - cy * e - (v[o] + v[b] + v[c] + v[d]) * 0.25, ry = U * cy + cx * e - (v[o + 1] + v[b + 1] + v[c + 1] + v[d + 1]) * 0.25, rz = 0.2 * e - (v[o + 2] + v[b + 2] + v[c + 2] + v[d + 2]) * 0.25, r = Math.sqrt(rx * rx + ry * ry + rz * rz), vn = rx * nx + ry * ny + rz * nz;
      const S = 0.5 * AIR_KG * l * 0.5 * r * 0.25, P = (S * (PRESS - DRAG) * vn) / (1 + ((S * 4 * PRESS) / m) * H), D = S * DRAG, fx = P * nx + D * rx, fy = P * ny + D * ry, fz = P * nz + D * rz; // l / 2: the piece as it is now, folded pieces catch less
      f[o] += fx; f[b] += fx; f[c] += fx; f[d] += fx; f[o + 1] += fy; f[b + 1] += fy; f[c + 1] += fy; f[d + 1] += fy; f[o + 2] += fz; f[b + 2] += fz; f[c + 2] += fz; f[d + 2] += fz;
    }
    // ---- where it would fly to. Points on an edge carry half a piece, so they weigh half
    const keep = 1 - 0.25 * H; for (let j = 0; j < PY; j++) for (let i = 0; i < PX; i++) { const o = (j * PX + i) * 3, im = ((i === NX || !i ? 2 : 1) * (j === NY || !j ? 2 : 1)) / m; q[o] = p[o]; q[o + 1] = p[o + 1]; q[o + 2] = p[o + 2]; if (!i) continue; p[o] += (v[o] = v[o] * keep + f[o] * im * H) * H; p[o + 1] += (v[o + 1] = v[o + 1] * keep + f[o + 1] * im * H) * H; p[o + 2] += (v[o + 2] = (v[o + 2] - G * H) * keep + f[o + 2] * im * H) * H; }
    // ---- the edge on the rope
    { const x = this.x + Math.cos(this.turn) * this.r, y = this.y + Math.sin(this.turn) * this.r; for (let j = 0; j < PY; j++) { const o = j * PX * 3; p[o] = x; p[o + 1] = y; p[o + 2] = this.z - (j * h) / NY; } }
    // ---- threads
    for (let i = 0, e = L.length; i < e; i++) { const o = A[i * 2], b = A[i * 2 + 1], x = p[b] - p[o], y = p[b + 1] - p[o + 1], z = p[b + 2] - p[o + 2], k = 1 - L[i] / Math.sqrt(x * x + y * y + z * z + 1e-18), s = K[i] * k, t = M[i] * k; p[o] += x * s; p[o + 1] += y * s; p[o + 2] += z * s; p[b] -= x * t; p[b + 1] -= y * t; p[b + 2] -= z * t; }
    // ---- no point gets further from the pole than the cloth is long, and none into a pole
    const T = this.reach, Q = this.poles, top = this.z + 0.6; for (let j = 0; j < PY; j++) { const row = j * PX * 3, X = p[row], Y = p[row + 1], Z = p[row + 2], Z0 = p[2]; for (let i = 1; i < PX; i++) {
      const o = row + i * 3, e = (row / 3 + i) * 2; let x = p[o] - X, y = p[o + 1] - Y, z = p[o + 2] - Z, l = x * x + y * y + z * z, r = T[e]; if (l > r * r) { l = r / Math.sqrt(l); p[o] = X + x * l; p[o + 1] = Y + y * l; p[o + 2] = Z + z * l; }
      x = p[o] - X; y = p[o + 1] - Y; z = p[o + 2] - Z0; l = x * x + y * y + z * z; r = T[e + 1]; if (l > r * r) { l = r / Math.sqrt(l); p[o] = X + x * l; p[o + 1] = Y + y * l; p[o + 2] = Z0 + z * l; }
      if (p[o + 2] < top) for (let j = 0; j < Q.length; j += 3) { const dx = p[o] - Q[j], dy = p[o + 1] - Q[j + 1], g = dx * dx + dy * dy, s = Q[j + 2]; if (g < s * s) { const k = s / (Math.sqrt(g) + 1e-9); p[o] = Q[j] + dx * k; p[o + 1] = Q[j + 1] + dy * k; } }
    } }
    const inv = 1 / H; for (let i = 0; i < n * 3; i++) v[i] = (p[i] - q[i]) * inv;
  }
}
