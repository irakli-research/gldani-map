// The quarters of private houses. On satellite pictures and photographs their lanes have no kerbs, no pavement and no painted line: worn asphalt between
// the garden walls, with dust along both edges. The rule that gives every street of the district a kerb and a pavement does not hold there.
const CELL = 20, SPAN = 2, HOUSES = 8, FINE = 8;

/** Tells whether a place lies among private houses, away from the blocks and from every street that is more than a lane */
export function quarter(b, { x0, y0, x1, y1 }) {
  const nx = Math.ceil((x1 - x0) / CELL), ny = Math.ceil((y1 - y0) / CELL), houses = new Uint8Array(nx * ny), blocks = new Uint8Array(nx * ny), home = new Uint8Array(nx * ny), mx = Math.ceil((x1 - x0) / FINE), my = Math.ceil((y1 - y0) / FINE), main = new Uint8Array(mx * my);
  for (let i = 0, r = 0, k = 0; i < b.b_kind.length; i++) { const x = b.b_xy[k * 2] / 10, y = b.b_xy[k * 2 + 1] / 10; for (let j = 0; j < b.b_rings[i]; j++) k += b.b_rn[r++]; const u = Math.floor((x - x0) / CELL), v = Math.floor((y - y0) / CELL); if (u < 0 || v < 0 || u >= nx || v >= ny) continue; if (b.b_kind[i] === 2) houses[v * nx + u]++; else if (b.b_kind[i] === 1) blocks[v * nx + u]++; }
  for (let v = 0; v < ny; v++) for (let u = 0; u < nx; u++) { let h = 0, w = 0; for (let j = Math.max(0, v - SPAN); j <= Math.min(ny - 1, v + SPAN); j++) for (let i = Math.max(0, u - SPAN); i <= Math.min(nx - 1, u + SPAN); i++) { h += houses[j * nx + i]; w += blocks[j * nx + i]; } home[v * nx + u] = +(h >= HOUSES && !w); }
  for (let i = 0, k = 0; i < b.r_n.length; k += b.r_n[i++]) if ((b.r_class[i] & 15) < 3) for (let j = k; j < k + b.r_n[i] - 1; j++) { const [ax, ay, cx, cy] = [0, 1, 2, 3].map((q) => b.r_xy[j * 2 + q] / 10), n = Math.ceil(Math.hypot(cx - ax, cy - ay) / 4); for (let t = 0; t <= n; t++) { const u = Math.floor((ax + ((cx - ax) * t) / n - x0) / FINE), v = Math.floor((ay + ((cy - ay) * t) / n - y0) / FINE); for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) if (u + p >= 0 && v + q >= 0 && u + p < mx && v + q < my) main[(v + q) * mx + u + p] = 1; } }
  return (x, y) => { const u = Math.floor((x - x0) / CELL), v = Math.floor((y - y0) / CELL); return u >= 0 && v >= 0 && u < nx && v < ny && !!home[v * nx + u] && !main[Math.floor((y - y0) / FINE) * mx + Math.floor((x - x0) / FINE)]; };
}

/** The pieces of a line for which the test of the middle of every length says no; where: a list of [x, y] */
export function outside(P, at) {
  const out = []; let run = null; for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 12)), p = (t) => (t === 0 ? a : t === n ? b : [a[0] + ((b[0] - a[0]) * t) / n, a[1] + ((b[1] - a[1]) * t) / n]);
    for (let t = 0; t < n; t++) { const s = p(t), e = p(t + 1); if (at((s[0] + e[0]) / 2, (s[1] + e[1]) / 2)) { run = null; continue; } if (!run) out.push((run = [s])); else if (t) run.pop(); run.push(e); } }
  return out;
}

/** Takes the kerbs, painted lines and pavements out of those lanes and lists the lanes themselves in st.lanes */
export function plain(st, d) {
  const B = st.bin, at = quarter(d.bin, d.meta), xy = [], n = [], k = [], put = (P, kind) => { if (P.length < 2) return; for (const p of P) xy.push(p[0], p[1]); n.push(P.length); k.push(kind); };
  for (let i = 0, v = 0; i < B.l_n.length; v += B.l_n[i++]) { const P = Array.from({ length: B.l_n[i] }, (_, j) => [st.l_xy[(v + j) * 2], st.l_xy[(v + j) * 2 + 1]]); if (P.some((p) => at(p[0], p[1]))) for (const q of outside(P, at)) put(q, B.l_k[i]); else put(P, B.l_k[i]); }
  st.l_xy = Float32Array.from(xy); B.l_n = B.l_n.constructor.from(n); B.l_k = B.l_k.constructor.from(k);
  const side = st.surf.indexOf('sidewalk'), dirt = st.surf.indexOf('dirt'); B.s_c = B.s_c.slice(); for (let i = 0, q = 0, v = 0; i < B.s_c.length; i++) { let all = 0, in_ = 0; for (let j = 0; j < B.s_r[i]; j++, q++) for (let m = 0; m < B.s_rn[q]; m++, v++) if (!j) { all++; in_ += at(st.s_xy[v * 2], st.s_xy[v * 2 + 1]); } if (B.s_c[i] === side && in_ > 0.6 * all) B.s_c[i] = dirt; }
  st.lanes = []; const b = d.bin; for (let i = 0, v = 0; i < b.r_n.length; v += b.r_n[i++]) if ([3, 4].includes(b.r_class[i] & 15)) { const P = Array.from({ length: b.r_n[i] }, (_, j) => [b.r_xy[(v + j) * 2] / 10, b.r_xy[(v + j) * 2 + 1] / 10]); if (P.some((p) => at(p[0], p[1]))) for (const q of outside(P, (x, y) => !at(x, y))) st.lanes.push({ pts: q, w: b.r_w[i] / 10 + 0.5 }); }
  // the houses that the map data did not have (pipeline/missing.txt, numbers 1000 to 1999) push out the cars and lamps that stood there by rule
  const R = []; for (let i = 0, r = 0, v = 0; i < b.b_kind.length; i++) { const own = b.b_osm[i] >= 1000 && b.b_osm[i] < 2000 && Array.from({ length: b.b_rn[r] }, (_, j) => [b.b_xy[(v + j) * 2] / 10, b.b_xy[(v + j) * 2 + 1] / 10]); if (own) R.push(own); for (let j = 0; j < b.b_rings[i]; j++) v += b.b_rn[r++]; }
  const free = (x, y, m) => !R.some((r) => r.every((p, i) => { const q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / l > -m; }));
  const c = [...st.c_a.keys()].filter((i) => free(st.c_xy[i * 2], st.c_xy[i * 2 + 1], 1.4)), f = [...B.f_k.keys()].filter((i) => free(st.f_xy[i * 2], st.f_xy[i * 2 + 1], 0.4));
  if (c.length < st.c_a.length) { st.c_xy = Float32Array.from(c.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]])); st.c_a = Float32Array.from(c, (i) => st.c_a[i]); }
  if (f.length < B.f_k.length) { st.f_xy = Float32Array.from(f.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]])); st.f_a = Float32Array.from(f, (i) => st.f_a[i]); for (const q of ['f_k', 'f_h']) B[q] = B[q].constructor.from(f, (i) => B[q][i]); }
  return st;
}
