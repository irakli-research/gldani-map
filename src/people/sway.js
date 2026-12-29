// Long hair that swings. Every lock is a line of points: near the root it goes with the head, further down it hangs like a pendulum, keeps its length and slides off head, neck, shoulders and arms.
import { turn, sub, add } from './math.js';
import { at } from './rig.js';

export const K = 16;
/** What the hair lies on: bones at both ends, radius */
const SOLID = [['neck01', 'head', 0.052, 0], ['spine03', 'spine01', 0.125, 0.06], ['armL', 'armR', 0.062, 0.0], ['armL', 'foreL', 0.05, 0], ['armR', 'foreR', 0.05, 0], ['foreL', 'handL', 0.036, 0], ['foreR', 'handR', 0.036, 0]];
const STEP = 1 / 45;

export class Sway {
  /** lines: n x K points of the hair at rest (metres, as the mesh); rig: whose head it is */
  constructor(lines, rig) {
    const n = (this.n = lines.length / 3 / K), J = rig.J, h = J[at.head]; this.rig = rig; this.rest = Float32Array.from(lines); this.mid = [h[0], h[1] + 0.012, h[2] + 0.095]; this.x = new Float32Array(lines.length); this.o = new Float32Array(lines.length); this.len = new Float32Array(n * K); this.two = new Float32Array(n * K); this.k = new Float32Array(n * K); this.c = new Float32Array(n * K); this.low = new Float32Array(n * K); this.free = new Float32Array(n * K * (SOLID.length + 1));
    for (let l = 0; l < n; l++) { let s = 0; for (let i = 0; i < K; i++) { const a = (l * K + i) * 3; if (i > 1) this.two[l * K + i] = 0.93 * Math.hypot(lines[a] - lines[a - 6], lines[a + 1] - lines[a - 5], lines[a + 2] - lines[a - 4]); if (i) { const d = Math.hypot(lines[a] - lines[a - 3], lines[a + 1] - lines[a - 2], lines[a + 2] - lines[a - 1]); this.len[l * K + i] = d; s += d; } const low = Math.min(Math.max((this.mid[2] - 0.05 - lines[a + 2]) / 0.13, 0), 1); this.low[l * K + i] = low * low * (3 - 2 * low); const w = Math.max(s - 0.05, 0.004), k = 9.8 / w; this.k[l * K + i] = i < 2 ? 1e5 : Math.min(k, 4000); this.c[l * K + i] = 2 * 0.42 * Math.sqrt(k); } }
    // the lines were laid with the arms hanging
    const R0 = J.slice(); for (const [s, k] of [['L', -1], ['R', 1]]) { const l = (a, b) => Math.hypot(...sub(J[at[a + s]], J[at[b + s]])), d = [k * 0.225, 0, -0.974]; R0[at['fore' + s]] = add(R0[at['arm' + s]], d, l('arm', 'fore')); R0[at['hand' + s]] = add(R0[at['fore' + s]], d, l('fore', 'hand')); }
    // where a line lies closer to the body than the rounded shapes used here, those give way
    for (let q = 0; q < SOLID.length; q++) { const [a, b, r, low] = SOLID[q], A = R0[at[a]], B = R0[at[b]]; for (let i = 0; i < n * K; i++) this.free[i * (SOLID.length + 1) + q] = Math.min(r, Math.max(dist(lines, i * 3, A, B, low) - 0.002, 0)); }
    for (let i = 0; i < n * K; i++) this.free[i * (SOLID.length + 1) + SOLID.length] = Math.min(1, Math.max(this.skull(lines, i * 3, this.mid, null) - 0.02, 0)); this.ends = new Float64Array(SOLID.length * 7); this.fresh = true;
  }
  /** How far out a point is from the middle of the head, 1 on the skull */
  skull(P, i, c, q) { let v = [P[i] - c[0], P[i + 1] - c[1], P[i + 2] - c[2]]; if (q) v = turn(q, v); return Math.hypot(v[0] / 0.078, v[1] / 0.098, v[2] / 0.108); }
  /** Time stands still: only the roots go with the head */
  pin(G) { const { x, n } = this; for (let l = 0; l < n; l++) for (let a = l * K * 3, j = 0; j < 6; j++) x[a + j] = G[a + j]; }
  /** wind: how hard the air blows on it, in m/s2, as a vector in the axes of the house; bed: height of what one lies on at a place; far: nobody can see it swing */
  step(dt, t, wind, bed, far) {
    const { rig, n, x, o, rest, len, two, k, c, free } = this, Q = rig.Q[at.head], P = rig.P[at.head], J = rig.J[at.head], N = n * K, S = SOLID.length + 1, [qx, qy, qz, qw] = Q;
    const r00 = 1 - 2 * (qy * qy + qz * qz), r01 = 2 * (qx * qy - qz * qw), r02 = 2 * (qx * qz + qy * qw), r10 = 2 * (qx * qy + qz * qw), r11 = 1 - 2 * (qx * qx + qz * qz), r12 = 2 * (qy * qz - qx * qw), r20 = 2 * (qx * qz - qy * qw), r21 = 2 * (qy * qz + qx * qw), r22 = 1 - 2 * (qx * qx + qy * qy), G = (this.goal ??= new Float32Array(N * 3));
    for (let i = 0; i < N * 3; i += 3) { const a = rest[i] - J[0], b = rest[i + 1] - J[1], d = rest[i + 2] - J[2]; G[i] = P[0] + r00 * a + r01 * b + r02 * d; G[i + 1] = P[1] + r10 * a + r11 * b + r12 * d; G[i + 2] = P[2] + r20 * a + r21 * b + r22 * d; }
    // what lies on the shoulders and hangs before them stays with the chest when the head turns
    { const B = rig.P[at.spine01], C = rig.J[at.spine01], [bx, by, bz, bw] = rig.Q[at.spine01], w = this.low, m00 = 1 - 2 * (by * by + bz * bz), m01 = 2 * (bx * by - bz * bw), m02 = 2 * (bx * bz + by * bw), m10 = 2 * (bx * by + bz * bw), m11 = 1 - 2 * (bx * bx + bz * bz), m12 = 2 * (by * bz - bx * bw), m20 = 2 * (bx * bz - by * bw), m21 = 2 * (by * bz + bx * bw), m22 = 1 - 2 * (bx * bx + by * by); for (let e = 0, i = 0; e < N; e++, i += 3) { const u = w[e] * 0.85; if (!u) continue; const a = rest[i] - C[0], b = rest[i + 1] - C[1], d = rest[i + 2] - C[2]; G[i] += (B[0] + m00 * a + m01 * b + m02 * d - G[i]) * u; G[i + 1] += (B[1] + m10 * a + m11 * b + m12 * d - G[i + 1]) * u; G[i + 2] += (B[2] + m20 * a + m21 * b + m22 * d - G[i + 2]) * u; } }
    if (far) { x.set(G); o.set(G); this.fresh = true; this.hub = add(P, turn(Q, sub(this.mid, J))); return x; }
    let jump = 0; if (!this.fresh) { const a = (this.n >> 1) * K * 3; jump = Math.hypot(G[a] - this.g0[0], G[a + 1] - this.g0[1], G[a + 2] - this.g0[2]); } this.g0 = [G[(this.n >> 1) * K * 3], G[(this.n >> 1) * K * 3 + 1], G[(this.n >> 1) * K * 3 + 2]];
    let steps, h; if (this.fresh || jump > 0.35) { x.set(G); o.set(G); steps = 60; h = 1 / 60; this.h = h; this.fresh = false; this.calm = 1; } else { if (dt < 1e-4) { this.pin(G); return x; } steps = Math.ceil(dt / STEP - 0.01); h = dt / steps; }
    // weight of the hair, less the pull along the way it hangs at rest, which bends nothing
    const g = 9.8, gx = r22 * r02 * g, gy = r22 * r12 * g, gz = (r22 * r22 - 1) * g, hc = add(P, turn(Q, sub(this.mid, J))), [cx, cy, cz] = hc, E = this.ends; for (let q = 0; q < SOLID.length; q++) { const A = rig.P[at[SOLID[q][0]]], B = rig.P[at[SOLID[q][1]]], e = q * 7; for (let j = 0; j < 3; j++) { E[e + j] = A[j]; E[e + 3 + j] = B[j] - A[j]; } E[e + 6] = 1 / (E[e + 3] ** 2 + E[e + 4] ** 2 + E[e + 5] ** 2); }
    // the skull as an egg: into its own axes, each scaled to one
    const m00 = r00 / 0.078, m01 = r10 / 0.078, m02 = r20 / 0.078, m10 = r01 / 0.098, m11 = r11 / 0.098, m12 = r21 / 0.098, m20 = r02 / 0.108, m21 = r12 / 0.108, m22 = r22 / 0.108, keep = (this.calm ? 0.2 : 1) * (bed ? Math.exp(-h * 9) : 1), wx = wind ? wind[0] : 0, wy = wind ? wind[1] : 0, wz = wind ? wind[2] : 0;
    for (let s = 0; s < steps; s++) {
      const rate = keep / this.h; this.h = h;
      for (let l = 0; l < n; l++) {
        const gust = wind ? (0.5 + 0.5 * Math.sin(t * 1.7 + l * 0.37) * Math.sin(t * 0.61 + l * 0.11)) / K : 0;
        for (let i = 0, e = l * K, a = e * 3; i < K; i++, e++, a += 3) {
          if (i < 2) { x[a] = o[a] = G[a]; x[a + 1] = o[a + 1] = G[a + 1]; x[a + 2] = o[a + 2] = G[a + 2]; continue; }
          const kk = k[e], den = h / (1 + c[e] * h + kk * h * h), w = gust * i, p0 = x[a], p1 = x[a + 1], p2 = x[a + 2];
          let X = p0 + ((p0 - o[a]) * rate + h * (gx + wx * w + kk * (G[a] - p0))) * den, Y = p1 + ((p1 - o[a + 1]) * rate + h * (gy + wy * w + kk * (G[a + 1] - p1))) * den, Z = p2 + ((p2 - o[a + 2]) * rate + h * (gz + wz * w + kk * (G[a + 2] - p2))) * den, O = p0, V = p1, W = p2;
          // off the body
          for (let q = 0, f = e * S; q < S - 1; q++, f++) {
            if (q > 0 && i < 5) break; const R = free[f]; if (R <= 0) continue; const j = q * 7, ax = X - E[j], ay = Y - E[j + 1], az = Z - E[j + 2], d0 = E[j + 3], d1 = E[j + 4], d2 = E[j + 5]; let u = (ax * d0 + ay * d1 + az * d2) * E[j + 6]; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = ax - d0 * u, ey = ay - d1 * u, ez = az - d2 * u, m = ex * ex + ey * ey + ez * ez;
            if (m < R * R && m > 1e-9) { const f2 = R / Math.sqrt(m) - 1; X += ex * f2; Y += ey * f2; Z += ez * f2; O += (X - O) * 0.12; V += (Y - V) * 0.12; W += (Z - W) * 0.12; }
          }
          { const u = X - cx, v = Y - cy, w = Z - cz, a0 = m00 * u + m01 * v + m02 * w, a1 = m10 * u + m11 * v + m12 * w, a2 = m20 * u + m21 * v + m22 * w, m = a0 * a0 + a1 * a1 + a2 * a2, R = free[e * S + S - 1]; if (m < R * R && m > 1e-6) { const f = R / Math.sqrt(m) - 1; X += u * f; Y += v * f; Z += w * f; } }
          if (bed) { const z = bed(X, Y); if (Z < z) { Z = z; O += (X - O) * 0.6; V += (Y - V) * 0.6; W += (Z - W) * 0.6; } }
          // it does not fold sharply
          if (i > 2) { const b = a - 6, dx = X - x[b], dy = Y - x[b + 1], dz = Z - x[b + 2], d = dx * dx + dy * dy + dz * dz, w = two[e]; if (d < w * w && d > 1e-9) { const f = (w / Math.sqrt(d) - 1) * 0.6; X += dx * f; Y += dy * f; Z += dz * f; } }
          // its length stays
          const b = a - 3, dx = X - x[b], dy = Y - x[b + 1], dz = Z - x[b + 2], f = len[e] / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6) - 1; X += dx * f; Y += dy * f; Z += dz * f; if (i > 2) { x[b] -= dx * f * 0.12; x[b + 1] -= dy * f * 0.12; x[b + 2] -= dz * f * 0.12; }
          x[a] = X; x[a + 1] = Y; x[a + 2] = Z; o[a] = O; o[a + 1] = V; o[a + 2] = W;
        }
      }
    }
    this.calm = 0; this.hub = hc; return x;
  }
}
/** Distance from point i of P to the line from A to B */
function dist(P, i, A, B) { const D = sub(B, A), a = [P[i] - A[0], P[i + 1] - A[1], P[i + 2] - A[2]]; let u = (a[0] * D[0] + a[1] * D[1] + a[2] * D[2]) / (D[0] * D[0] + D[1] * D[1] + D[2] * D[2]); u = u < 0 ? 0 : u > 1 ? 1 : u; return Math.hypot(a[0] - D[0] * u, a[1] - D[1] * u, a[2] - D[2] * u); }
