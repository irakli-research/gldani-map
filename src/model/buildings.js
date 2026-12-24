// Turns footprints + heights into drawn buildings: shaded faces and matching ink lines.
import { BufferGeometry, BufferAttribute, DataTexture, RGBAFormat, FloatType, ShapeUtils, Vector2 } from 'three';
import { hash, clamp } from '../util.js';

export const KIND = { other: 0, block: 1, house: 2, garage: 3, school: 4, kindergarten: 5, church: 6, shop: 7, works: 8, health: 9, public: 10, canopy: 11, site: 12, plant: 13 };
export const FACE = { wall: 0, roof: 1, pitch: 2, coping: 3, boxWall: 4, boxTop: 5, cone: 6 };
const ADD = [0.5, 1.5, 0.3, 0.2, 0.8, 0.6, 0, 0.6, 0.5, 0.8, 0.6, 0.3, 0.5, 0.2]; // height that is not storeys: plinth and parapet

export function buildBuildings({ bin: b, ground, num, st, bname }) {
  const ranges = [], N = b.b_kind.length, pos = [], nor = [], uv = [], ids = [], face = [], idx = [], lp = [], li = [], list = [];
  const TW = 256, TH = Math.ceil((N * 2) / TW), info = new Float32Array(TW * TH * 4);
  let id = 0;

  // ---- drawing primitives
  const vert = (x, y, z, n, u, w, len, f) => { pos.push(x, y, z); nor.push(n[0], n[1], n[2]); uv.push(u, w, len); face.push(f); ids.push(id); return pos.length / 3 - 1; };
  const quad = (a, c, d, e, n, f, us = [0, 1, 1, 0], vs = [0, 0, 1, 1], len = 0) => {
    const i = vert(...a, n, us[0], vs[0], len, f); vert(...c, n, us[1], vs[1], len, f); vert(...d, n, us[2], vs[2], len, f); vert(...e, n, us[3], vs[3], len, f);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  };
  const tri = (a, c, d, f) => {
    const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, m = n.map((q) => q / l);
    const i = vert(...a, m, a[0], a[1], 0, f); vert(...c, m, c[0], c[1], 0, f); vert(...d, m, d[0], d[1], 0, f); idx.push(i, i + 1, i + 2);
  };
  const ln = (a, c, w) => { lp.push(...a, ...c); li.push(id, w, id, w); };
  const next = (r, i) => r[(i + 1) % r.length], prev = (r, i) => r[(i + r.length - 1) % r.length];
  const ringLine = (r, z, w) => r.forEach((p, i) => { const q = next(r, i); ln([p[0], p[1], z], [q[0], q[1], z], w); });
  const walls = (r, z1, z2, zg, f = FACE.wall) => r.forEach((p, i) => {
    const q = next(r, i), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    if (L > 0.05) quad([p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z2], [p[0], p[1], z2], [dy / L, -dx / L, 0], f, [0, L, L, 0], [z1 - zg, z1 - zg, z2 - zg, z2 - zg], L);
  });
  const cap = (rings, z, f) => {
    const V = (r) => r.map((p) => new Vector2(p[0], p[1])), i0 = pos.length / 3;
    for (const p of rings.flat()) vert(p[0], p[1], z, [0, 0, 1], p[0], p[1], 0, f);
    for (const t of ShapeUtils.triangulateShape(V(rings[0]), rings.slice(1).map(V))) idx.push(i0 + t[0], i0 + t[1], i0 + t[2]);
  };
  const corners = (r, z1, z2, w) => r.forEach((p, i) => { // a vertical line wherever the wall really turns
    const a = prev(r, i), c = next(r, i), ux = p[0] - a[0], uy = p[1] - a[1], wx = c[0] - p[0], wy = c[1] - p[1];
    if (Math.abs((ux * wy - uy * wx) / (Math.hypot(ux, uy) * Math.hypot(wx, wy) || 1)) > 0.28) ln([p[0], p[1], z1], [p[0], p[1], z2], w);
  });
  const inset = (r, d) => r.map((p, i) => { // mitred offset; positive moves into the building
    const a = prev(r, i), c = next(r, i), l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1;
    const n1 = [-(p[1] - a[1]) / l1, (p[0] - a[0]) / l1], n2 = [-(c[1] - p[1]) / l2, (c[0] - p[0]) / l2], k = d / Math.max(1 + n1[0] * n2[0] + n1[1] * n2[1], 0.35);
    return [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
  });
  const box = (x, y, z, ax, l, w, h, wt = 0.6) => {
    const c = Math.cos(ax), s = Math.sin(ax), r = [[-l, -w], [l, -w], [l, w], [-l, w]].map(([a, e]) => [x + (a * c - e * s) / 2, y + (a * s + e * c) / 2]);
    walls(r, z, z + h, z, FACE.boxWall); cap([r], z + h, FACE.boxTop); ringLine(r, z + h, wt); corners(r, z, z + h, wt);
  };
  const gon = (x, y, r, n) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 6.28318), y + r * Math.sin((i / n) * 6.28318)]);
  const drum = (x, y, z, r, h) => { const c = gon(x, y, r, 8); walls(c, z, z + h, z, FACE.boxWall); cap([c], z + h, FACE.boxTop); ringLine(c, z + h, 0.5); corners(c, z, z + h, 0.3); };

  // ---- roof types
  const pitched = (R, zt, hip, s, area, ax) => {
    const E = inset(R, -0.45), l0 = Math.hypot(E[1][0] - E[0][0], E[1][1] - E[0][1]), l1 = Math.hypot(E[2][0] - E[1][0], E[2][1] - E[1][1]);
    const P = l0 >= l1 ? E : [E[1], E[2], E[3], E[0]], long = Math.max(l0, l1), wide = Math.min(l0, l1), rise = clamp(wide * 0.23, 0.7, 3), z = zt - 0.05;
    const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], t = hip ? Math.min(wide / 2, long / 2 - 0.05) / long : 0.0001, A = m(P[0], P[3], 0.5), B = m(P[1], P[2], 0.5);
    const a = [...m(A, B, t), z + rise], c = [...m(A, B, 1 - t), z + rise], q = P.map((p) => [p[0], p[1], z]), end = hip ? FACE.pitch : FACE.boxWall;
    tri(q[0], q[1], c, FACE.pitch); tri(q[0], c, a, FACE.pitch); tri(q[2], q[3], a, FACE.pitch); tri(q[2], a, c, FACE.pitch); tri(q[1], q[2], c, end); tri(q[3], q[0], a, end);
    ringLine(P, z, 0.9); ln(a, c, 0.9); ln(q[0], a, 0.7); ln(q[3], a, 0.7); ln(q[1], c, 0.7); ln(q[2], c, 0.7);
    if (s > 0.55 && area > 60) box(a[0] + (c[0] - a[0]) * 0.72, a[1] + (c[1] - a[1]) * 0.72, z + rise * 0.5, ax, 0.8, 0.8, rise * 0.5 + 0.9, 0.5);
    return z + rise;
  };
  const church = (rings, zt, area, cx, cy, ax) => { // Georgian type: body, crossing, drum and conical dome
    const w = clamp(Math.sqrt(area) * 0.52, 5, 15), base = zt + w * 0.23, zc = zt + w * 1.14, za = zc + w * 0.62, d = gon(cx, cy, w * 0.36, 12), c = gon(cx, cy, w * 0.41, 12);
    cap(rings, zt, FACE.roof); ringLine(rings[0], zt, 1); box(cx, cy, zt, ax, w * 1.5, w * 1.5, w * 0.23, 0.8); walls(d, base, zc, base, FACE.boxWall); corners(d, base, zc, 0.35); ringLine(c, zc, 0.9);
    c.forEach((p, i) => { const q = next(c, i); tri([p[0], p[1], zc], [q[0], q[1], zc], [cx, cy, za], FACE.cone); if (i % 2 === 0) ln([p[0], p[1], zc], [cx, cy, za], 0.4); });
    ln([cx, cy, za], [cx, cy, za + 1.8], 1); ln([cx - 0.5, cy, za + 1.2], [cx + 0.5, cy, za + 1.2], 1); return za;
  };
  const flat = (rings, zt, kind, F, area, cx, cy, ax) => { // parapet with coping, then what stands on the roof
    const R = rings[0], pw = area > 500 ? 0.5 : 0.38, dn = 0.9, inn = rings.map((q) => inset(q, pw)), zr = zt - dn, used = [];
    rings.forEach((q, j) => {
      const w = inn[j];
      q.forEach((p, i) => {
        const e = next(q, i), f = w[i], g = next(w, i), dx = g[0] - f[0], dy = g[1] - f[1], L = Math.hypot(dx, dy) || 1;
        quad([p[0], p[1], zt], [e[0], e[1], zt], [g[0], g[1], zt], [f[0], f[1], zt], [0, 0, 1], FACE.coping);
        quad([g[0], g[1], zr], [f[0], f[1], zr], [f[0], f[1], zt], [g[0], g[1], zt], [-dy / L, dx / L, 0], FACE.boxWall, [0, L, L, 0], [0, 0, dn, dn], L);
      });
      ringLine(q, zt, 1); ringLine(w, zt, 0.55); ringLine(w, zr, 0.35);
    });
    cap(inn, zr, FACE.roof);
    const free = (x, y, m) => inRing(inn[0], x, y) && !inn.slice(1).some((q) => inRing(q, x, y)) && !used.some((u) => Math.hypot(u[0] - x, u[1] - y) < m);
    if (kind === KIND.block && F >= 5) R.forEach((p, i) => { // a stair or lift house over every section (about 21 m of facade)
      const q = next(R, i), L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 13) return;
      const d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], a = Math.atan2(d[1], d[0]), ns = Math.max(1, Math.round(L / 21)), lift = F >= 9;
      for (let j = 0; j < ns; j++) {
        const t = ((j + 0.5) / ns) * L, x = p[0] + d[0] * t - d[1] * 5.9, y = p[1] + d[1] * t + d[0] * 5.9;
        if (!free(x, y, 10) || ![[3, 2], [-3, 2], [3, -2], [-3, -2]].every(([e, f]) => inRing(inn[0], x + d[0] * e - d[1] * f, y + d[1] * e + d[0] * f))) continue;
        used.push([x, y]); box(x, y, zr, a, lift ? 5 : 2.6, lift ? 3.6 : 2.2, lift ? 3 : 1.7, 0.75);
        for (const o of [5.2, -5.4]) if (free(x + d[0] * o, y + d[1] * o, 2)) box(x + d[0] * o, y + d[1] * o, zr, a, 1.1, 0.8, 1.5, 0.45);
        if (hash(id * 31 + j + i * 7) > 0.72 && free(x + d[0] * 7.6, y + d[1] * 7.6, 3)) drum(x + d[0] * 7.6, y + d[1] * 7.6, zr, 1, 1.9);
      }
    });
    else for (let j = 0, n = clamp(Math.round(area / 380), 1, 9); j < n * 3 && used.length < n; j++) { // ventilation units
      const e = hash(id * 97 + j * 13), g = hash(id * 53 + j * 29), p = R[(j * 3) % R.length], x = p[0] + (cx - p[0]) * (0.25 + e * 0.9), y = p[1] + (cy - p[1]) * (0.25 + g * 0.9);
      if (free(x, y, 7) && free(x + 2, y + 2, 5) && free(x - 2, y - 2, 5)) { used.push([x, y]); box(x, y, zr, ax, 1.6 + e * 3, 1.4 + g * 2, 0.9 + e * 0.9, 0.6); }
    }
  };

  // ---- every building
  for (let r = 0, k = 0; id < N; id++) {
    const rings = []; ranges[id] = idx.length;
    for (let j = 0; j < b.b_rings[id]; j++, r++) { const o = []; for (let i = 0; i < b.b_rn[r]; i++, k++) o.push([b.b_xy[k * 2] / 10, b.b_xy[k * 2 + 1] / 10]); rings.push(o); }
    const R = rings[0], kind = b.b_kind[id], roof = b.b_roof[id], F = b.b_floors[id], s = hash(id), zb = b.b_base[id] / 10 - 0.4, zt = b.b_top[id] / 10, zg = R.reduce((a, p) => a + ground(p[0], p[1]), 0) / R.length, h = Math.max(zt - zg, 1.5);
    let area = 0, cx = 0, cy = 0, best = 0, ax = 0, top = zt;
    R.forEach((p, i) => { const q = next(R, i), c = p[0] * q[1] - q[0] * p[1], l = Math.hypot(q[0] - p[0], q[1] - p[1]); area += c / 2; cx += (p[0] + q[0]) * c; cy += (p[1] + q[1]) * c; if (l > best) { best = l; ax = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    cx /= 6 * area; cy /= 6 * area;
    info.set([zb, zg, h, F, kind, b.b_md[id], s, Math.max((h - ADD[kind]) / Math.max(F, 1), 2.2)], id * 8);
    if (kind === KIND.canopy) {
      walls(R, zt - 0.45, zt, zg); cap(rings, zt, FACE.roof); ringLine(R, zt, 0.8); ringLine(R, zt - 0.45, 0.5);
      R.forEach((p, i) => { if (R.length < 9 || i % 3 === 0) ln([p[0], p[1], zb], [p[0], p[1], zt - 0.45], 0.5); });
    } else {
      for (const q of rings) { walls(q, zb, zt, zg); corners(q, zb, zt, 1); ringLine(q, Math.max(zg, zb + 0.4), 0.45); }
      if ((roof === 1 || roof === 2) && R.length === 4) top = pitched(R, zt, roof === 2, s, area, ax);
      else if (roof === 3) top = church(rings, zt, area, cx, cy, ax);
      else if (area < 130 || kind === KIND.garage || kind === KIND.site || kind === KIND.plant) { cap(rings, zt, FACE.roof); for (const q of rings) ringLine(q, zt, 1); }
      else flat(rings, zt, kind, F, area, cx, cy, ax);
    }
    const xs = R.map((p) => p[0]), ys = R.map((p) => p[1]), [ka, en] = (st[b.b_st[id]] || '|').split('|');
    list.push({ id, rings, kind, md: b.b_md[id], floors: F, h, zg, zt, top, area, cx, cy, ax, src: b.b_src[id], osm: b.b_osm[id], rel: !!b.b_rel[id], num: num[b.b_num[id]], st: ka, stEn: en, name: bname[id] || null, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] });
  }

  const attr = (A, a, n, norm) => new BufferAttribute(new A(a), n, norm), g = new BufferGeometry(), l = new BufferGeometry();
  g.setAttribute('position', attr(Float32Array, pos, 3)); g.setAttribute('aN', attr(Int8Array, nor.map((q) => Math.round(q * 127)), 3, true)); g.setAttribute('aUv', attr(Float32Array, uv, 3)); g.setAttribute('aId', attr(Float32Array, ids, 1)); g.setAttribute('aFace', attr(Float32Array, face, 1)); g.setIndex(idx);
  l.setAttribute('position', attr(Float32Array, lp, 3)); l.setAttribute('aL', attr(Float32Array, li, 2));
  const tex = new DataTexture(info, TW, TH, RGBAFormat, FloatType); tex.needsUpdate = true;
  ranges.push(idx.length); return { ranges, mesh: g, lines: l, info: tex, tw: TW, list, grid: makeGrid(list), count: N };
}

function inRing(r, x, y) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}

/** Uniform grid over footprints, for picking and for cutting sections. */
function makeGrid(list, D = 40) {
  const m = new Map(), key = (i, j) => i * 4096 + j, at = (x) => Math.floor((x + 4000) / D);
  for (const b of list) for (let i = at(b.bb[0]); i <= at(b.bb[2]); i++) for (let j = at(b.bb[1]); j <= at(b.bb[3]); j++) { const k = key(i, j); m.has(k) ? m.get(k).push(b) : m.set(k, [b]); }
  const near = (x, y) => m.get(key(at(x), at(y))) || [], inside = (b, x, y) => x >= b.bb[0] && x <= b.bb[2] && y >= b.bb[1] && y <= b.bb[3] && b.rings.reduce((c, r) => c !== inRing(r, x, y), false);
  return { at: (x, y) => near(x, y).find((b) => inside(b, x, y)) || null, near };
}
