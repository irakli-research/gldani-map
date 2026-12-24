// The site plan: land, streets, kerbs, crossings, pitches. Pure vector geometry, redrawn for every view at screen resolution.
import { BufferGeometry, BufferAttribute, ShapeUtils, Vector2, InstancedBufferGeometry, InstancedBufferAttribute } from 'three';
import { hex, hash, clamp } from '../util.js';

const F32 = (a, n) => new BufferAttribute(new Float32Array(a), n);
export const LAND = { yard: '#ecebe3', garden: '#e2ead5', grassland: '#e3ebd4', industrial: '#e6e7e8', commercial: '#efebe7', bare: '#ebe4d8', campus: '#eeecde', scrub: '#d9e5ca', wood: '#cbdebe', park: '#d2e7c2', cemetery: '#dae3d2', wetland: '#d2e3de', parking: '#e3e6e9', playground: '#f4e8cf', pitch: '#cbe2cc', water: '#bcd8e6' };
const PATTERN = new Set(['garden', 'scrub', 'wood', 'cemetery']);

/** Polyline -> strip with mitred bends and round joins and caps. aDir is an offset direction, so one mesh serves any width. */
export function ribbon(lines, round = true) {
  const p = [], d = [], q = [], ix = [];
  for (const { pts, w } of lines) {
    let s = 0, last = 0; const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(i - 1, 0)], b = pts[i], c = pts[Math.min(i + 1, n - 1)]; if (i) s += Math.hypot(b[0] - a[0], b[1] - a[1]);
      const u = i ? unit(a, b) : unit(b, c), v = i < n - 1 ? unit(b, c) : u, k = 1 / Math.max(1 + u[0] * v[0] + u[1] * v[1], 0.45), m = [-(u[1] + v[1]) * k, (u[0] + v[0]) * k];
      const j = p.length / 2; p.push(b[0], b[1], b[0], b[1]); d.push(m[0], m[1], -m[0], -m[1]); q.push(w / 2, s, w / 2, s); if (i) ix.push(last, last + 1, j, last + 1, j + 1, j); last = j;
      if (round && (i === 0 || i === n - 1 || u[0] * v[0] + u[1] * v[1] < 0.96)) { const o = p.length / 2; p.push(b[0], b[1]); d.push(0, 0); q.push(w / 2, s); for (let t = 0; t < 12; t++) { p.push(b[0], b[1]); d.push(Math.cos((t / 12) * 6.2832), Math.sin((t / 12) * 6.2832)); q.push(w / 2, s); ix.push(o, o + 1 + t, o + 1 + ((t + 1) % 12)); } }
    }
  }
  const g = new BufferGeometry(); g.setAttribute('position', F32(p, 2)); g.setAttribute('aDir', F32(d, 2)); g.setAttribute('aInfo', F32(q, 2)); g.setIndex(ix); return g;
}
const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
const pairs = (a) => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2] / 10, a[i * 2 + 1] / 10]);
function fill(polys) { // [{rings, col, pat}]
  const p = [], c = [], ix = [];
  for (const { rings, col, pat } of polys) { const o = p.length / 2, V = (r) => r.map((q) => new Vector2(q[0], q[1])); for (const q of rings.flat()) { p.push(q[0], q[1]); c.push(...col, pat ? 1 : 0); } for (const t of ShapeUtils.triangulateShape(V(rings[0]), rings.slice(1).map(V))) ix.push(o + t[0], o + t[1], o + t[2]); }
  const g = new BufferGeometry(); g.setAttribute('position', F32(p, 2)); g.setAttribute('aCol', F32(c, 4)); g.setIndex(ix); return g;
}
export const polygon = (ring, col = [1, 1, 1]) => fill([{ rings: [ring], col }]);

export function buildPlan(d, palette) {
  const b = d.bin, areas = [], edges = { pitch: [], water: [], parking: [], park: [] }, roads = Array.from({ length: 10 }, () => []);
  for (let i = 0, r = 0, k = 0; i < b.a_class.length; i++) {
    const rings = [], name = d.areas[b.a_class[i]];
    for (let j = 0; j < b.a_rings[i]; j++, r++) { const o = []; for (let n = 0; n < b.a_rn[r]; n++, k++) o.push([b.a_xy[k * 2] / 10, b.a_xy[k * 2 + 1] / 10]); rings.push(o); }
    areas.push({ rings, col: hex(LAND[name]), pat: PATTERN.has(name) }); const e = name === 'playground' ? 'pitch' : name; if (edges[e]) for (const q of rings) edges[e].push({ pts: [...q, q[0]], w: 0 });
  }
  for (let i = 0, k = 0; i < b.r_class.length; i++) { const o = []; for (let n = 0; n < b.r_n[i]; n++, k++) o.push([b.r_xy[k * 2] / 10, b.r_xy[k * 2 + 1] / 10]); roads[b.r_class[i] & 15].push({ pts: o, w: b.r_w[i] / 10, lit: !!(b.r_class[i] & 32), bridge: !!(b.r_class[i] & 16) }); }
  const zebra = []; for (const [x, y, a, w] of d.cross) { const c = Math.cos(a), s = Math.sin(a), n = Math.max(3, Math.round(w / 0.95)); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n - 0.5) * (w - 0.5), q = [x - s * t, y + c * t]; zebra.push({ pts: [[q[0] - c * 1.5, q[1] - s * 1.5], [q[0] + c * 1.5, q[1] + s * 1.5]], w: 0.45 }); } }
  const grid = [[d.meta.x0, d.meta.y0], [d.meta.x1, d.meta.y0], [d.meta.x1, d.meta.y1], [d.meta.x0, d.meta.y1]];
  return { areas: fill(areas), board: polygon(grid, hex('#f3f3ee')), roads: roads.map((r) => ribbon(r)), raw: roads, center: ribbon([...roads[0], ...roads[1]].map((q) => ({ pts: q.pts, w: 0 })), false), tints: d.md.map((m, i) => polygon(m.ring, hex(palette[i + 1]).map((v) => 0.42 + v * 0.6))), bounds: d.md.map((m) => ribbon([{ pts: [...m.ring, m.ring[0]], w: 0 }], false)), zebra: ribbon(zebra, false), edges: Object.fromEntries(Object.entries(edges).map(([k, v]) => [k, ribbon(v, false)])), streams: ribbon(d.streams.map((s) => ({ pts: pairs(s), w: 2.6 }))), fences: ribbon(d.fences.map((s) => ({ pts: pairs(s), w: 0 })), false) };
}

export function buildTerrain({ z, D, ground, frame, meta: { nx, ny, x0, y0 }, zmin }) {
  const p = new Float32Array(nx * ny * 3), n = new Float32Array(nx * ny * 3), ix = new Uint32Array((nx - 1) * (ny - 1) * 6), at = (i, j) => z[clamp(j, 0, ny - 1) * nx + clamp(i, 0, nx - 1)];
  for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 3) { const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * D), dy = (at(i, j + 1) - at(i, j - 1)) / (2 * D), l = Math.hypot(dx, dy, 1); p.set([x0 + i * D, y0 + j * D, at(i, j)], k); n.set([-dx / l, -dy / l, 1 / l], k); }
  for (let j = 0, k = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ix.set([a, a + 1, a + nx + 1, a, a + nx + 1, a + nx], k); k += 6; }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(p, 3)); g.setAttribute('normal', new BufferAttribute(n, 3)); g.setIndex(new BufferAttribute(ix, 1));
  const sp = [], sn = [], su = [], si = [], base = zmin - 24; let u = 0; // cut faces of the model
  frame.forEach((a, k) => { const b = frame[(k + 1) % frame.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.ceil(L / 10), nr = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L, 0], o = sp.length / 3; for (let i = 0; i <= m; i++) { const x = a[0] + ((b[0] - a[0]) * i) / m, y = a[1] + ((b[1] - a[1]) * i) / m, h = ground(x, y) + 0.05; sp.push(x, y, h, x, y, base); sn.push(...nr, ...nr); su.push(u + (L * i) / m, 0, u + (L * i) / m, h - base); if (i) { const q = o + i * 2; si.push(q - 2, q - 1, q, q - 1, q + 1, q); } } u += L; });
  const s = new BufferGeometry(); s.setAttribute('position', F32(sp, 3)); s.setAttribute('normal', F32(sn, 3)); s.setAttribute('aUv', F32(su, 2)); s.setIndex(si);
  const pa = new BufferGeometry(), R = 9000; pa.setAttribute('position', F32([-R, -R, base, R, -R, base, R, R, base, -R, R, base], 3)); pa.setAttribute('normal', F32([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); pa.setIndex([0, 1, 2, 0, 2, 3]);
  return { mesh: g, skirt: s, paper: pa, base };
}

export function buildTrees({ bin: b, ground, meta }, shrubs = true) {
  const N = shrubs ? b.t_h.length : meta.trees, a = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { const x = b.t_xy[i * 2] / 10, y = b.t_xy[i * 2 + 1] / 10, h = b.t_h[i] / 10, r = b.t_r[i] / 10; a.set([x, y, ground(x, y) + Math.max(h - r, r * 0.72), r], i * 4); }
  const g = new InstancedBufferGeometry(); g.setAttribute('position', F32([-1, -1, 1, -1, 1, 1, -1, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aT', new InstancedBufferAttribute(a, 4)); g.instanceCount = N; return g;
}

/** Street lamps, signals, bus shelters and trunk lines: the thin furniture of a drawing. Lamps follow main streets by rule. */
export function buildStreetLife({ ground, stops, signals, inside }, roads) {
  const p = [], w = [], lamps = [], ln = (a, b, q) => { p.push(...a, ...b); w.push(q, q); };
  roads.slice(0, 4).forEach((rs, c) => { for (const { pts, w: rw, lit } of rs) { let next = 14, s = 0, side = 1; const gap = c < 2 ? 34 : lit ? 32 : 46; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], u = unit(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next < s + L) { const t = next - s, o = rw / 2 + 1, x = a[0] + u[0] * t - u[1] * o * side, y = a[1] + u[1] * t + u[0] * o * side; next += gap; if (!inside(x, y)) continue; const z = ground(x, y), h = c < 2 ? 9 : 7.2, ex = x + u[1] * side * 2, ey = y - u[0] * side * 2; ln([x, y, z], [x, y, z + h], 1); ln([x, y, z + h], [ex, ey, z + h + 0.6], 0.8); ln([ex, ey, z + h + 0.6], [ex + u[1] * side * 0.7, ey - u[0] * side * 0.7, z + h + 0.6], 1); lamps.push(ex, ey, z + h + 0.4, c < 2 ? 1 : 0.7); side = -side; } s += L; } } });
  for (const [x, y, a, rw] of signals) for (const s of [1, -1]) { const c = Math.cos(a), n = Math.sin(a), qx = x - n * (rw / 2 + 0.7) * s + c * 2 * s, qy = y + c * (rw / 2 + 0.7) * s + n * 2 * s; if (!inside(qx, qy)) continue; const z = ground(qx, qy); ln([qx, qy, z], [qx, qy, z + 5.4], 1); ln([qx, qy, z + 5.4], [qx + n * s * 3, qy - c * s * 3, z + 5.4], 0.8); for (const e of [-0.18, 0.18]) ln([qx + e, qy, z + 2.6], [qx + e, qy, z + 3.6], 1); }
  for (const [, , , x, y, , sh] of stops) { const z = ground(x, y); if (sh) { const a = hash(x) * 0.01 + 0.57, c = Math.cos(a), s = Math.sin(a), r = [[-2, -0.8], [2, -0.8], [2, 0.8], [-2, 0.8]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]); r.forEach((q, i) => { const e = r[(i + 1) % 4]; ln([q[0], q[1], z + 2.5], [e[0], e[1], z + 2.5], 1); ln([q[0], q[1], z], [q[0], q[1], z + 2.5], 0.8); }); } else ln([x, y, z], [x, y, z + 3], 1); }
  const g = new BufferGeometry(); g.setAttribute('position', F32(p, 3)); g.setAttribute('aW', F32(w, 1)); return { lines: g, lamps: new Float32Array(lamps) };
}
