// Trial of the WebGPU foundation (branch webgpu-trial, not part of the map).
// Turns the shapes that the render traces (src/path/scene.js: walls, roofs, balconies, ground, cars, crowns) into plain triangles,
// cut into squares of the district so that a picture needs about as many draw calls as the map does.
import { WIDE } from '../path/scene.js';

const ROW = Math.floor(WIDE / 3), EVER = new Set([2, 3, 6, 8]);
/** A ball of 20 triangles for the crowns; round to the light through its normals */
const BALL = (() => {
  const t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((p) => { const l = Math.hypot(...p) * 0.9; return p.map((q) => q / l); });
  return [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => f.map((i) => v[i]));
})();

/** s: what makeScene returns. cells: squares along each side. Returns the pieces, each with positions, normals (bytes) and colours (bytes) */
export function pieces(s, cells = 14) {
  const A = s.shapes, at = (i) => (Math.floor(i / ROW) * WIDE + (i % ROW) * 3) * 4; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < s.n; i++) { const o = at(i), x = A[o], y = A[o + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const cell = (x, y) => Math.min(cells - 1, Math.max(0, Math.floor(((x - x0) / (x1 - x0 + 1)) * cells))) + cells * Math.min(cells - 1, Math.max(0, Math.floor(((y - y0) / (y1 - y0 + 1)) * cells)));
  const tris = (k) => (k < 4 ? 1 : k === 4 ? 12 : BALL.length), count = new Uint32Array(cells * cells); let total = 0;
  for (let i = 0; i < s.n; i++) { const o = at(i), t = tris(A[o + 3]); count[cell(A[o], A[o + 1])] += t; total += t; }
  const P = [], N = [], C = [], used = new Uint32Array(cells * cells);
  for (let c = 0; c < count.length; c++) { P.push(new Float32Array(count[c] * 9)); N.push(new Int8Array(count[c] * 12)); C.push(new Uint8Array(count[c] * 12)); }
  const tri = (c, a, b, d, r, g, bl, round) => {
    const p = P[c], n = N[c], col = C[c], q = used[c]++, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(nx, ny, nz) || 1; nx = Math.round((nx / l) * 127); ny = Math.round((ny / l) * 127); nz = Math.round((nz / l) * 127);
    p.set(a, q * 9); p.set(b, q * 9 + 3); p.set(d, q * 9 + 6); for (let v = 0; v < 3; v++) { const o = q * 12 + v * 4; if (round) { const m = round[v]; n[o] = m[0]; n[o + 1] = m[1]; n[o + 2] = m[2]; } else { n[o] = nx; n[o + 1] = ny; n[o + 2] = nz; } col[o] = r; col[o + 1] = g; col[o + 2] = bl; col[o + 3] = 255; }
  };
  const BOX = [[0, 1, 3], [0, 3, 2], [4, 6, 7], [4, 7, 5], [0, 4, 5], [0, 5, 1], [2, 3, 7], [2, 7, 6], [0, 2, 6], [0, 6, 4], [1, 5, 7], [1, 7, 3]];
  for (let i = 0; i < s.n; i++) {
    const o = at(i), k = A[o + 3], c = cell(A[o], A[o + 1]), a = [A[o], A[o + 1], A[o + 2]];
    if (k < 4) {
      let r, g, b; if (k === 3) { const h = ((Math.sin(a[0] * 0.013) * Math.cos(a[1] * 0.017) + 1) / 2) * 16; r = 92 + h; g = 98 + h; b = 80 + h * 0.7; } else { const v = A[o + 7]; r = Math.floor(v / 65536); g = Math.floor(v / 256) % 256; b = v % 256; }
      tri(c, a, [a[0] + A[o + 4], a[1] + A[o + 5], a[2] + A[o + 6]], [a[0] + A[o + 8], a[1] + A[o + 9], a[2] + A[o + 10]], r, g, b);
    } else if (k === 4) {
      const hx = A[o + 4], hy = A[o + 5], hz = A[o + 6], v = A[o + 7], co = A[o + 8], si = A[o + 9], r = Math.floor(v / 65536), g = Math.floor(v / 256) % 256, b = v % 256, q = [];
      for (let j = 0; j < 8; j++) { const u = j & 1 ? hx : -hx, w = j & 2 ? hy : -hy, z = j & 4 ? hz : -hz; q.push([a[0] + u * co - w * si, a[1] + u * si + w * co, a[2] + z]); }
      for (const [e, f, h] of BOX) tri(c, q[e], q[h], q[f], r, g, b);
    } else {
      const R = A[o + 4], H = A[o + 5], h = A[o + 8], ev = EVER.has(A[o + 11]), t = 0.8 + 0.4 * h, r = (ev ? 38 : 62) * t, g = (ev ? 62 : 92) * t, b = (ev ? 40 : 38) * t;
      for (const f of BALL) tri(c, ...f.map((e) => [a[0] + e[0] * R, a[1] + e[1] * R, a[2] + e[2] * H]), r, g, b, f.map((e) => { const m = [e[0] / R, e[1] / R, e[2] / H], l = Math.hypot(...m); return m.map((q) => Math.round((q / l) * 127)); }));
    }
  }
  const list = []; for (let c = 0; c < count.length; c++) if (count[c]) list.push({ p: P[c], n: N[c], c: C[c] });
  return { list, triangles: total, box: [x0, y0, x1, y1] };
}
