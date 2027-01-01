// The light map as solids: reads the small pack (pipeline/lite.mjs) and builds from it the ground, what lies on it, the buildings with their roofs, and thin
// lines along their edges. Nothing here touches the screen, so the tests can run it. Lengths are metres; corners are kept in decimetres.
import earcut from 'three/src/extras/lib/earcut.js';
import { soften, unpack } from '../data.js';
import { FORM, tents } from '../world/roofs.js';
import { rounded } from '../world/rounds.js';
import { clamp, hash } from '../util.js';

/** What lies on the ground, from below upwards, as pipeline/lite.mjs numbers it; water comes last */
export const LAY = ['green', 'wood', 'yard', 'pitch', 'play', 'way', 'parking', 'side', 'road', 'bus', 'cycle', 'dirt', 'water'], WATER = 12;
/** Faces: a wall with windows, a roof, a pitched roof, a wall without windows, then the three tones of buildings that have a model of their own */
export const FACE = { wall: 0, roof: 1, pitch: 2, plain: 3, white: 4, grey: 5, dark: 6 }, CELL = 300;
const GROUND = { D: 20, nx: 116, ny: 196 }, next = (r, i) => r[(i + 1) % r.length], prev = (r, i) => r[(i + r.length - 1) % r.length];
const sum = (a) => { const o = new Int16Array(a.length); let v = 0; for (let i = 0; i < a.length; i++) o[i] = v += a[i]; return o; }; // steps wider than sixteen bits wrap round, and here back again
const inset = (r, d) => r.map((p, i) => { const a = prev(r, i), c = next(r, i), l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(c[1] - p[1]) / l2, (c[0] - p[0]) / l2], k = d / Math.max(1 + n1[0] * n2[0] + n1[1] * n2[1], 0.35); return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k]; });
/** Cuts an outline with holes into triangles: three numbers of corners each */
const cut = (rings) => { const v = [], h = []; for (const r of rings) { if (v.length) h.push(v.length / 2); for (const p of r) v.push(p[0], p[1]); } return earcut(v, h); };

/** The ground: heights every twenty metres, two triangles to a square */
export function terrain(bin, meta) {
  const { D, nx, ny } = GROUND, { x0, y0 } = meta, h = new Float32Array(nx * ny), row = new Int32Array(nx); for (let j = 0, k = 0; j < ny; j++) for (let i = 0, v = 0; i < nx; i++, k++) { v += bin.ground[k]; row[i] += v; h[k] = row[i] / 10; }
  const ground = (x, y) => { const u = clamp((x - x0) / D, 0, nx - 1.001), v = clamp((y - y0) / D, 0, ny - 1.001), i = u | 0, j = v | 0, a = u - i, c = v - j, k = j * nx + i, p = h[k], q = h[k + nx + 1]; return a > c ? p + a * (h[k + 1] - p) + c * (q - h[k + 1]) : p + c * (h[k + nx] - p) + a * (q - h[k + nx]); };
  return { h, D, nx, ny, x0, y0, ground };
}
/** Buildings as the cards, the search and the marks know them: the same numbers as in the full map */
export function list(bin, { num, st, bname }, blocks) {
  const X = sum(bin.b_x), Y = sum(bin.b_y), out = []; for (let id = 0, r = 0, k = 0; id < bin.b_kind.length; id++) {
    const rings = []; for (let j = 0; j < bin.b_rings[id]; j++, r++) { const o = []; for (let i = 0; i < bin.b_rn[r]; i++, k++) o.push([X[k] / 10, Y[k] / 10]); rings.push(o); } const arcs = rounded(bin.b_osm[id], 0.05); if (arcs?.ring) rings[0] = arcs.ring; const R = rings[0], zg = bin.b_zg[id] / 10, h = bin.b_h[id] / 10; let area = 0, cx = 0, cy = 0, best = 0, ax = 0, round = 0; R.forEach((p, i) => { const q = next(R, i), c = p[0] * q[1] - q[0] * p[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += c / 2; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; round += l; if (l > best) { best = l; ax = Math.atan2(q[1] - p[1], q[0] - p[0]); } }); cx /= 6 * area; cy /= 6 * area; const xs = R.map((p) => p[0]), ys = R.map((p) => p[1]), zt = zg + h, b = { id, rings, kind: bin.b_kind[id], md: bin.b_md[id], floors: bin.b_floors[id], h, zg, zt, top: zt + bin.b_top[id] / 10, src: bin.b_src[id], osm: bin.b_osm[id], rel: !!bin.b_rel[id], num: num[bin.b_num[id]], name: bname[id] || null, info: blocks?.b[id] || null, area, cx, cy, ax, style: bin.b_style[id], form: bin.b_form[id], fh: bin.b_fh[id] / 20, plinth: bin.b_kind[id] === 1 ? 0.8 : bin.b_kind[id] === 2 ? 0.3 : 0.25, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    [b.st, b.stEn] = (st[bin.b_st[id]] || '|').split('|'); if (bin.b_zr[id]) b.zr = zt - bin.b_zr[id] / 10; if (b.kind === 1) b.deep = (2.3 * Math.abs(area)) / round; out.push(b);
  } return out;
}
/** Which building stands at a spot */
export function makeGrid(list, D = 40) {
  const m = new Map(), key = (i, j) => i * 4096 + j, at = (x) => Math.floor((x + 4000) / D), into = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }; for (const b of list) for (let i = at(b.bb[0]); i <= at(b.bb[2]); i++) for (let j = at(b.bb[1]); j <= at(b.bb[3]); j++) { const k = key(i, j); m.has(k) ? m.get(k).push(b) : m.set(k, [b]); }
  const near = (x, y, r = 0) => { if (!r) return m.get(key(at(x), at(y))) || []; const o = new Set(); for (const i of new Set([at(x - r), at(x + r)])) for (const j of new Set([at(y - r), at(y + r)])) for (const b of m.get(key(i, j)) || []) o.add(b); return [...o]; }, inside = (b, x, y) => x >= b.bb[0] && x <= b.bb[2] && y >= b.bb[1] && y <= b.bb[3] && b.rings.reduce((c, r) => c !== into(r, x, y), false); return { at: (x, y) => near(x, y).find((b) => inside(b, x, y)) || null, near };
}

/** Corners and triangles that grow as they are written */
class Mesh {
  constructor(size, step) { this.step = step; this.a = new ArrayBuffer(size * step); this.s = new Int16Array(this.a); this.b = new Uint8Array(this.a); this.n = 0; this.x = new Uint32Array(size * 2); this.m = 0; }
  more() { const a = new ArrayBuffer(this.a.byteLength * 2); new Uint8Array(a).set(this.b); this.a = a; this.s = new Int16Array(a); this.b = new Uint8Array(a); }
  tri(i, j, k) { if (this.m + 3 > this.x.length) { const x = new Uint32Array(this.x.length * 2); x.set(this.x); this.x = x; } this.x[this.m++] = i; this.x[this.m++] = j; this.x[this.m++] = k; }
  get data() { return new Uint8Array(this.a, 0, this.n * this.step); } get index() { return this.x.subarray(0, this.m); }
}

/** Lays a flat shape on the ground: its triangles are cut along the squares of the ground and their diagonals, so that it lies on it everywhere. 8 bytes a corner: place, and the slope smoothed */
function drape(G, rings, out) {
  const T = cut(rings), P = rings.flat(), { D, x0, y0, ground } = G, half = (q, a, b, c) => { const o = []; for (let i = 0; i < q.length; i++) { const p = q[i], e = q[(i + 1) % q.length], u = a * p[0] + b * p[1] + c, v = a * e[0] + b * e[1] + c; if (u >= 0) o.push(p); if (u > 0 !== v > 0 && u !== v && u !== 0 && v !== 0) { const t = u / (u - v); o.push([p[0] + (e[0] - p[0]) * t, p[1] + (e[1] - p[1]) * t]); } } return o; };
  const put = (q) => { if (q.length < 3) return; if ((out.n + q.length) * 8 > out.a.byteLength) out.more(); const i0 = out.n; for (const [x, y] of q) { const o = out.n++ * 4; out.s[o] = Math.round(x * 10); out.s[o + 1] = Math.round(y * 10); out.s[o + 2] = Math.round(ground(x, y) * 10); const u = (ground(x - 14, y) - ground(x + 14, y)) / 28, v = (ground(x, y - 14) - ground(x, y + 14)) / 28, l = 127 / Math.hypot(u, v, 1); out.b[o * 2 + 6] = Math.round(u * l); out.b[o * 2 + 7] = Math.round(v * l); } for (let i = 2; i < q.length; i++) out.tri(i0, i0 + i - 1, i0 + i); };
  for (let t = 0; t < T.length; t += 3) {
    const q = [P[T[t]], P[T[t + 1]], P[T[t + 2]]].map(([x, y]) => [x, y]), lo = (e) => Math.min(q[0][e], q[1][e], q[2][e]), hi = (e) => Math.max(q[0][e], q[1][e], q[2][e]), i0 = Math.floor((lo(0) - x0) / D), i1 = Math.ceil((hi(0) - x0) / D), j0 = Math.floor((lo(1) - y0) / D), j1 = Math.ceil((hi(1) - y0) / D);
    for (let i = i0; i < i1; i++) { const X = x0 + i * D; let s = i1 - i0 > 1 ? half(half(q, 1, 0, -X), -1, 0, X + D) : q; if (s.length < 3) continue; for (let j = j0; j < j1; j++) { const Y = y0 + j * D, c = j1 - j0 > 1 ? half(half(s, 0, 1, -Y), 0, -1, Y + D) : s; if (c.length < 3) continue; const k = Y - X; put(half(c, 1, -1, k)); put(half(c, -1, 1, -k)); } }
  }
}
/** The ground inside the frame, then layer by layer what lies on it. Returns the mesh and where each part begins: [layer or -1, first, count] */
export function lay(G, bin, { frame, lakes }) {
  const out = new Mesh(3e5, 8), parts = [], part = (k, f) => { const a = out.m; f(); if (out.m > a) parts.push([k, a, out.m - a]); }; part(-1, () => drape(G, [frame], out)); const X = sum(bin.p_x), Y = sum(bin.p_y); let i = 0, r = 0, k = 0;
  for (let c = 0; c < WATER; c++) part(c, () => { for (; i < bin.p_k.length && bin.p_k[i] === c; i++) { const R = []; for (let j = 0; j < bin.p_r[i]; j++, r++) { const o = []; for (let n = 0; n < bin.p_n[r]; n++, k++) o.push([X[k] / 10, Y[k] / 10]); R.push(o); } drape(G, R, out); } });
  part(WATER, () => { for (const l of lakes) drape(G, [l.ring], out); }); return { mesh: out, parts };
}

/** All buildings as one mesh of 20 bytes a corner: place (3 short), face, -, direction (3 signed bytes), -, along the wall and its length (2 short), number, -; and the lines along their edges, 8 bytes a corner: place, number */
export function solids(G, bin, list, models) {
  const M = new Mesh(4e5, 20), E = new Mesh(4e5, 8), { ground } = G; let id = 0, face = 0;
  const vert = (x, y, z, n, u = 0, L = 0) => { if ((M.n + 1) * 20 > M.a.byteLength) M.more(); const o = M.n * 10, b = M.n * 20; M.s[o] = Math.round(x * 10); M.s[o + 1] = Math.round(y * 10); M.s[o + 2] = Math.round(z * 10); M.b[b + 6] = face; M.b[b + 8] = Math.round(n[0] * 127); M.b[b + 9] = Math.round(n[1] * 127); M.b[b + 10] = Math.round(n[2] * 127); M.s[o + 6] = Math.round(u * 10); M.s[o + 7] = Math.round(L * 10); M.s[o + 8] = id; return M.n++; };
  const line = (a, b) => { if ((E.n + 2) * 8 > E.a.byteLength) E.more(); for (const p of [a, b]) { const o = E.n++ * 4; E.s[o] = Math.round(p[0] * 10); E.s[o + 1] = Math.round(p[1] * 10); E.s[o + 2] = Math.round(p[2] * 10); E.s[o + 3] = id; } };
  const quad = (a, b, c, d, n, L = 0) => { const i = vert(...a, n, 0, L); vert(...b, n, L, L); vert(...c, n, L, L); vert(...d, n, 0, L); M.tri(i, i + 1, i + 2); M.tri(i, i + 2, i + 3); };
  const tri = (a, b, c) => { const u = [0, 1, 2].map((e) => b[e] - a[e]), w = [0, 1, 2].map((e) => c[e] - a[e]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, m = n.map((v) => v / l), i = vert(...a, m); vert(...b, m); vert(...c, m); M.tri(i, i + 1, i + 2); };
  const walls = (R, z0, z1, f, edges = true) => R.forEach((p, i) => { const q = next(R, i), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.05) return; face = f; quad([p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1], [dy / L, -dx / L, 0], L); if (!edges) return; line([p[0], p[1], z1], [q[0], q[1], z1]); const o = prev(R, i), ex = p[0] - o[0], ey = p[1] - o[1], l = Math.hypot(ex, ey) || 1; if ((ex * dx + ey * dy) / (l * L) < 0.88) line([p[0], p[1], z0], [p[0], p[1], z1]); });
  const cap = (rings, z, f) => { face = f; const i0 = M.n; for (const r of rings) for (const p of r) vert(p[0], p[1], z, [0, 0, 1]); const T = cut(rings); for (let i = 0; i < T.length; i += 3) M.tri(i0 + T[i], i0 + T[i + 1], i0 + T[i + 2]); };
  const box = (x, y, z, a, l, w, h) => { const c = Math.cos(a), s = Math.sin(a), R = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([p, q]) => [x + (p * c - q * s) / 2, y + (p * s + q * c) / 2]); walls(R, z, z + h, FACE.plain); cap([R], z + h, FACE.roof); };
  const tent = (R, z, rise, hip) => { const Q = inset(R, -0.5), long = Math.hypot(Q[1][0] - Q[0][0], Q[1][1] - Q[0][1]), wide = Math.hypot(Q[2][0] - Q[1][0], Q[2][1] - Q[1][1]), m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [t0, t1] = hip.map((h) => (h ? Math.min(wide / 2, long / 2 - 0.05) / long : 0.0001)), A = m(Q[0], Q[3], 0.5), B = m(Q[1], Q[2], 0.5), a = [...m(A, B, t0), z + rise], c = [...m(A, B, 1 - t1), z + rise], q = Q.map((p) => [p[0], p[1], z]); face = FACE.pitch; quad(q[0], q[1], c, a, slope(q[0], q[1], c)); quad(q[2], q[3], a, c, slope(q[2], q[3], a)); if (!hip[1]) face = FACE.plain; tri(q[1], q[2], c); face = hip[0] ? FACE.pitch : FACE.plain; tri(q[3], q[0], a); line(a, c); line(q[1], c); line(q[2], c); line(q[3], a); line(q[0], a); walls(Q, z - 0.3, z, FACE.plain, false); q.forEach((p, i) => line(p, next(q, i))); };
  const slope = (a, b, c) => { const u = [0, 1, 2].map((e) => b[e] - a[e]), w = [0, 1, 2].map((e) => c[e] - a[e]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1; return n.map((v) => v / l); };
  const gon = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 6.28318), y + r * Math.sin((i / n) * 6.28318)]);

  // what belongs to a building is written right after it, so a square of the map is one stretch of the mesh
  const H = new Map(), put = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v), hx = ['b', 'x', 'y', 'z'].map((k) => sum(bin[`h_${k}`])); for (let i = 0; i < bin.h_l.length; i++) put(H, hx[0][i], [hx[1][i] / 10, hx[2][i] / 10, hx[3][i] / 10, (bin.h_a[i] * Math.PI) / 512, bin.h_l[i] / 10, bin.h_w[i] / 10, bin.h_h[i] / 10]);
  const own = new Map(); for (let m = 0, v = 0, t = 0; m < bin.m_of.length; m++) { const nv = bin.m_nv[m], nt = bin.m_ni[m], xyz = [0, 1, 2].map((e) => { const o = new Float32Array(nv); let l = 0; for (let i = 0; i < nv; i++) o[i] = (l += bin.m_v[(v + e * nv + i)]) / 10; return o; }); put(own, bin.m_of[m], { at: bin.m_x.subarray(m * 4, m * 4 + 4), xyz, nt, t }); v += nv * 3; t += nt; }
  const model = ({ at: [x0, y0, z0, a], xyz: [X, Y, Z], nt, t }) => {
    const c = Math.cos(a), s = Math.sin(a), n = X.length, W = []; for (let i = 0; i < n; i++) W.push([x0 + X[i] * c - Y[i] * s, y0 + X[i] * s + Y[i] * c, z0 + Z[i]]); const seen = new Map(), edges = new Map(); let top = 0;
    for (let k = 0; k < nt; k++) {
      const I = [0, 1, 2].map((e) => { const j = top - bin.m_i[(t + k) * 3 + e]; top = Math.max(top, j + 1); return j; }), N = slope(W[I[0]], W[I[1]], W[I[2]]), q = N.map((v) => Math.round(v * 20)), tone = bin.m_t[t + k]; if (!q.some(Boolean)) continue; face = FACE.white + tone; const key = (q[0] + 32) * 262144 + (q[1] + 32) * 4096 + (q[2] + 32) * 64 + tone, V = I.map((i) => { const g = key * 65536 + i; let j = seen.get(g); if (j == null) seen.set(g, (j = vert(...W[i], N))); return j; }); M.tri(...V);
      if (tone < 2) for (let e = 0; e < 3; e++) { const i = I[e], j = I[(e + 1) % 3], g = i < j ? i * 65536 + j : j * 65536 + i, was = edges.get(g); if (!was) edges.set(g, [N, 1]); else { was[1]++; if (Math.abs(was[0][0] * N[0] + was[0][1] * N[1] + was[0][2] * N[2]) > 0.9) was[2] = true; } }
    }
    for (const [g, e] of edges) { if (e[2]) continue; const i = Math.floor(g / 65536), j = g % 65536, p = W[i], q = W[j]; if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > (e[1] > 1 ? 1.4 : 2.4)) line(p, q); }
  };

  const cell = (b) => Math.floor((b.cx + 1200) / CELL) * 64 + Math.floor((b.cy + 2000) / CELL), order = [...list].sort((a, b) => cell(a) - cell(b)), cells = []; let now = null;
  const close = () => { if (now) { now.n = M.m - now.i; now.e = E.n - now.l; cells.push(now); } };
  for (const b of order) {
    const k = cell(b); if (!now || now.k !== k) { close(); now = { k, i: M.m, l: E.n, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; } const { rings, kind, zt, area, form } = b, R = rings[0]; id = b.id; const z0 = Math.min(b.zg, ...R.map((p) => ground(p[0], p[1]))) - 1.2; [[b.bb[0], b.bb[2]], [b.bb[1], b.bb[3]], [z0, b.top + 4]].forEach(([p, q], e) => { now.lo[e] = Math.min(now.lo[e], p); now.hi[e] = Math.max(now.hi[e], q); });
    if (form === 4) { b.model = models[id]; for (const m of own.get(id) || []) model(m); continue; }
    if (kind === 11) { walls(R, zt - 0.5, zt, FACE.plain); cap(rings, zt, FACE.roof); for (let i = 0, n = Math.min(R.length, 8); i < n; i++) { const p = R[Math.floor((i * R.length) / n)], x = p[0] + (b.cx - p[0]) * 0.14, y = p[1] + (b.cy - p[1]) * 0.14; box(x, y, z0, b.ax, 0.3, 0.3, zt - 0.5 - z0); } continue; }
    for (const r of rings) walls(r, z0, zt, FACE.wall); const T = form === FORM.along || form === FORM.hip || form === FORM.across ? rings.length === 1 && tents(R, { ax: b.ax, form, s: hash(id) }) : null;
    if (T) for (const { ring, rise, hip } of T) tent(ring, zt - 0.05, rise, hip);
    else if (form === 3) { const w = clamp(Math.sqrt(area) * 0.52, 5, 15), base = zt + w * 0.23, zc = zt + w * 1.14, za = zc + w * 0.62; cap(rings, zt, FACE.roof); box(b.cx, b.cy, zt, b.ax, w * 1.5, w * 1.5, w * 0.23); walls(gon(b.cx, b.cy, w * 0.36, 16), base, zc, FACE.plain); const c = gon(b.cx, b.cy, w * 0.41, 16); face = FACE.pitch; c.forEach((p, i) => { const q = next(c, i); tri([p[0], p[1], zc], [q[0], q[1], zc], [b.cx, b.cy, za]); }); box(b.cx, b.cy, za - 0.2, b.ax, 0.25, 0.25, 2); }
    else if (b.zr != null) { const inn = rings.map((q) => inset(q, 0.34)); rings.forEach((q, j) => q.forEach((p, i) => { const e = next(q, i), f = inn[j][i], g = next(inn[j], i); face = FACE.plain; quad([...p, zt], [...e, zt], [...g, zt], [...f, zt], [0, 0, 1]); const dx = g[0] - f[0], dy = g[1] - f[1], L = Math.hypot(dx, dy) || 1; quad([...g, b.zr], [...f, b.zr], [...f, zt], [...g, zt], [-dy / L, dx / L, 0]); line([...f, zt], [...g, zt]); })); cap(inn, b.zr, FACE.roof); }
    else cap(rings, zt, form === 6 ? FACE.pitch : FACE.roof);
    for (const h of H.get(id) || []) box(h[0], h[1], h[2], h[3], h[4], h[5], h[6]); for (const m of own.get(id) || []) model(m);
  }
  close(); now = { k: -1, i: M.m, l: E.n, lo: null }; id = list.length; for (const m of own.get(-1) || []) model(m); close(); return { mesh: M, edges: E, cells };
}

/** Balconies and the roofs over the entrances as boxes: corner values for instances of 12 bytes: place (3 short), width and depth in decimetres, turn, height in decimetres, number */
export function balconies(bin, list) {
  const B = sum(bin.l_b), C = new Map(), cell = (b) => Math.floor((b.cx + 1200) / CELL) * 64 + Math.floor((b.cy + 2000) / CELL), add = (k, v) => (C.get(k) || C.set(k, []).get(k)).push(v);
  for (let i = 0; i < B.length; i++) { const b = list[B[i]], x = b.cx + bin.l_x[i] / 10, y = b.cy + bin.l_y[i] / 10; for (let f = 0; f < bin.l_n[i]; f++) add(cell(b), [x, y, b.zg + 0.8 + (bin.l_f[i] + f) * b.fh - 0.12, bin.l_w[i], bin.l_k[i] ? 13 : 11, bin.l_a[i], 11, b.id]); }
  const grid = makeGrid(list); for (let i = 0; i < bin.e_x.length; i++) { const x = bin.e_x[i] / 10, y = bin.e_y[i] / 10, a = (bin.e_a[i] * Math.PI) / 128, b = grid.at(x - Math.sin(a) * 0.6, y + Math.cos(a) * 0.6); if (b) add(cell(b), [x, y, bin.e_z[i] / 10 + 2.6, bin.e_w[i] * 2, Math.max(bin.e_d[i], 12), bin.e_a[i], 2, b.id]); }
  const n = [...C.values()].reduce((s, v) => s + v.length, 0), a = new ArrayBuffer(n * 12), S = new Int16Array(a), U = new Uint8Array(a), cells = []; let i = 0; for (const v of C.values()) { const c = { at: i, n: v.length, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; for (const q of v) { S.set([q[0] * 10, q[1] * 10, q[2] * 10].map(Math.round), i * 6); U.set([q[3], q[4], q[5], q[6]], i * 12 + 6); S[i * 6 + 5] = q[7]; for (let e = 0; e < 3; e++) { c.lo[e] = Math.min(c.lo[e], q[e] - 2); c.hi[e] = Math.max(c.hi[e], q[e] + 2); } i++; } cells.push(c); } return { data: new Uint8Array(a), cells, n };
}

/** Trees, 8 bytes each: place (3 short), height and radius in quarter metres; in squares of 256 m, first the round ones, then the conifers, each in an order without rule, so that the first few stand for all */
export function trees(bin, G) {
  const C = new Map(); for (let q = 0, i = 0; q < bin.c.length; q++) { const cx = bin.c[q] % 32, cy = bin.c[q] >> 5; for (let n = 0, y = 0; n < bin.n[q]; n++, i++) { y = (y + bin.y[i]) & 255; const x = G.x0 + (cx + (bin.x[i] + 0.5) / 256) * 128, v = G.y0 + (cy + (y + 0.5) / 256) * 128, kind = bin.h[i] >> 6, h = (bin.h[i] & 63) / 2, k = (cy >> 1) * 32 + (cx >> 1); (C.get(k) || C.set(k, [[], []]).get(k))[kind > 1 ? 1 : 0].push([x, v, h * (kind === 1 ? 1.15 : 1.2), kind === 1 ? Math.max(1.6, h * 0.14) : kind === 3 ? Math.max(1, h * 0.17) : clamp(bin.r[i] * 0.4, h * 0.24, Math.min(h * 0.42, 3.9)), hash(i)]); } }
  const n = bin.x.length, a = new ArrayBuffer(n * 8), S = new Int16Array(a), U = new Uint8Array(a), cells = []; let i = 0; for (const two of C.values()) { const c = { at: i, n: [two[0].length, two[1].length], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }; for (const L of two) for (const t of L.sort((p, q) => p[4] - q[4])) { const z = G.ground(t[0], t[1]); S.set([t[0] * 10, t[1] * 10, z * 10].map(Math.round), i * 4); U[i * 8 + 6] = Math.min(255, Math.round(t[2] * 4)); U[i * 8 + 7] = Math.min(255, Math.round(t[3] * 4)); [t[0], t[1], z].forEach((v, e) => { c.lo[e] = Math.min(c.lo[e], v - 4); c.hi[e] = Math.max(c.hi[e], v + (e === 2 ? t[2] : 4)); }); i++; } cells.push(c); } return { data: new Uint8Array(a), cells, n };
}

const gunzip = async (r) => { const b = await r.arrayBuffer(), u = new Uint8Array(b); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }, get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
/** The pack and the lists of the district; `green` is fetched on its own, after the first picture */
export async function load(blocks, base = './data/') {
  const [bin, s, B] = await Promise.all([get(base + 'lite.bin.gz').then(gunzip).then(unpack), get(base + 'gldani.json').then((r) => r.json()), blocks]); for (const l of s.lakes) l.ring = soften(soften(l.ring, 4), 2); const G = terrain(bin, s.meta), L = list(bin, s, B); return { s, bin, G, list: L };
}
export const green = async (base = './data/') => unpack(await gunzip(await get(base + 'lite-green.bin.gz')));
