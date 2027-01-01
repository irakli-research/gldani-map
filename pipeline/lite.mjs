// Packs the light map (src/lite): node pipeline/lite.mjs
// It builds the full district once in memory, exactly as the app does, and keeps what a plain white model of it needs: outlines and heights of the buildings,
// huts on the roofs, balconies as columns, the outer skin of the buildings that have a model of their own, street surfaces without needless corners, trees.
// Run it again after any change of buildings, streets or trees. Writes public/data/lite.bin.gz (loaded first) and lite-green.bin.gz (trees, loaded after it).
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { board, json, streets } from '../tests/node-data.js';
import { pip } from '../src/data.js';
import { buildBuildings, FACE } from '../src/world/buildings.js';
import { FORM } from '../src/world/own.js';
import { HUNG, LOOSE } from '../src/rows/index.js';
import { build as bridges } from '../src/walkway/form.js';
import { HOUSE, clear as tread, raise } from '../src/walkway/place.js';
import { build as circle } from '../src/circle/form.js';
import { clear as pave } from '../src/circle/place.js';
import { clear as park } from '../src/vekua/place.js';
import { clear as open } from '../src/solo/place.js';
import { avenue, kerbs } from '../src/rows/place.js';
import { tidy } from '../src/lane/place.js';
import { settle } from '../src/hall/place.js';
import { plain } from '../src/world/homes.js';
import { clear, pitches } from '../src/sport/place.js';
import { PADEL } from '../src/sport/padel.js';

const OUT = new URL('../public/data/', import.meta.url), d = await board(), st = await streets(d), blocks = json('blocks'), sport = json('sport');
settle(tidy(st)); avenue(kerbs(st)); plain(st, d); tread(st); raise(d.bin); pave(st); park(st); open(st); const fields = pitches(sport); clear(st, [...fields, PADEL]);
const B = buildBuildings(d, blocks, () => 99), b = d.bin, N = B.list.length, t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);
const NAMES = new Map([[Int8Array, 'i1'], [Uint8Array, 'u1'], [Int16Array, 'i2'], [Uint16Array, 'u2'], [Int32Array, 'i4'], [Uint32Array, 'u4'], [Float32Array, 'f4']]);
/** Typed arrays behind a JSON header, as src/data.js reads them. Every array begins at a multiple of four */
function pack(file, parts) {
  let off = 0; const head = [], body = []; for (const [k, a] of Object.entries(parts)) { head.push([k, NAMES.get(a.constructor), off, a.length]); const c = Buffer.from(a.buffer, a.byteOffset, a.byteLength), pad = (4 - (c.length % 4)) % 4; body.push(c, Buffer.alloc(pad)); off += c.length + pad; }
  const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length); const z = gzipSync(Buffer.concat([n, h, ...body]), { level: 9 }); writeFileSync(new URL(file, OUT), z);
  const size = head.map(([k, , o, l], i) => [k, gzipSync(body[i * 2], { level: 9 }).length]).sort((p, q) => q[1] - p[1]); say(file, (z.length / 1024).toFixed(0) + ' KB:', size.map(([k, v]) => `${k} ${(v / 1024).toFixed(0)}`).join(', '));
}
const dm = (v) => Math.round(v * 10), delta = (a) => { let l = 0; return Int16Array.from(a, (v) => { const o = v - l; l = v; return o; }); };
/** Differences from the value two places before, for lists of pairs */
const pairs = (a, k = 2) => Int16Array.from(a, (v, i) => v - (i >= k ? a[i - k] : 0));

// ---- ground: every second point of the grid, in decimetres, as differences of differences
const G = { x0: d.meta.x0, y0: d.meta.y0, D: 20, nx: 116, ny: 196 }, { x0, y0, x1, y1 } = d.meta, gz = (x, y) => d.ground(Math.min(Math.max(x, x0), x1 - 0.01), Math.min(Math.max(y, y0), y1 - 0.01));
const g = new Int16Array(G.nx * G.ny); for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) g[j * G.nx + i] = dm(gz(x0 + i * G.D, y0 + j * G.D));
// under a lake and close to it the ground lies exactly at the level of the water: the light map draws water on the ground, and its edge has to be the outline
for (const l of d.lakes) for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) { const x = x0 + i * G.D, y = y0 + j * G.D; if (pip(l.ring, x, y) || [0, 1, 2, 3, 4, 5, 6, 7].some((k) => pip(l.ring, x + Math.cos(k * 0.785) * G.D * 1.45, y + Math.sin(k * 0.785) * G.D * 1.45))) g[j * G.nx + i] = dm(l.level - d.meta.z0); }
const at = (i, j) => (i < 0 || j < 0 ? 0 : g[j * G.nx + i]), ground = new Int16Array(g.length); for (let j = 0; j < G.ny; j++) for (let i = 0; i < G.nx; i++) ground[j * G.nx + i] = at(i, j) - at(i - 1, j) - at(i, j - 1) + at(i - 1, j - 1);

// ---- street surfaces and green areas: fewer corners, none moved by more than a hand
const thin = (R, e) => { // Douglas-Peucker on a ring, from its two farthest corners
  if (R.length < 5) return R; let m = 0, far = 0; R.forEach((p, i) => { const q = Math.hypot(p[0] - R[0][0], p[1] - R[0][1]); if (q > m) { m = q; far = i; } }); const keep = new Uint8Array(R.length + 1), P = [...R, R[0]]; keep[0] = keep[far] = keep[R.length] = 1;
  const go = (i, j) => { let w = e, k = -1; const [ax, ay] = P[i], ux = P[j][0] - ax, uy = P[j][1] - ay, L = ux * ux + uy * uy || 1e-9; for (let n = i + 1; n < j; n++) { const t = Math.min(Math.max(((P[n][0] - ax) * ux + (P[n][1] - ay) * uy) / L, 0), 1), q = Math.hypot(P[n][0] - ax - ux * t, P[n][1] - ay - uy * t); if (q > w) { w = q; k = n; } } if (k > 0) { keep[k] = 1; go(i, k); go(k, j); } }; go(0, far); go(far, R.length); return R.filter((_, i) => keep[i]);
};
const size = (R) => Math.abs(R.reduce((s, p, i) => { const q = R[(i + 1) % R.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
const KIND = { green: 0, wood: 1, yard: 2, pitch: 3, play: 4, way: 5, parking: 6, side: 7, road: 8, bus: 9, cycle: 10, dirt: 11 }, polys = [];
const AREA = { garden: 'green', campus: 'green', scrub: 'wood', wood: 'wood', park: 'green', cemetery: 'green', wetland: 'wood', industrial: 'yard', commercial: 'yard', playground: 'play' }, SURF = { walk: 'way', parking: 'parking', service: 'parking', sidewalk: 'side', road: 'road', buslane: 'bus', cycle: 'cycle', dirt: 'dirt' };
const lay = (kind, rings, e, least) => { const q = rings.map((r) => thin(r, e)).filter((r, i) => r.length > 2 && size(r) > (i ? 3 : least)); if (q.length && size(rings[0]) > least) polys.push([KIND[kind], q]); };
for (let i = 0, r = 0, k = 0; i < b.a_class.length; i++) { const rings = []; for (let j = 0; j < b.a_rings[i]; j++, r++) { const o = []; for (let n = 0; n < b.a_rn[r]; n++, k++) o.push([b.a_xy[k * 2] / 10, b.a_xy[k * 2 + 1] / 10]); rings.push(o); } const kind = AREA[d.areas[b.a_class[i]]]; if (kind) lay(kind, rings, 0.4, 60); }
for (const p of [...fields, PADEL]) lay('pitch', [[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [p.x + (u * p.c * p.L - v * p.s * p.W) / 2, p.y + (u * p.s * p.L + v * p.c * p.W) / 2])], 0.1, 20);
{ const S = st.bin; for (let i = 0, r = 0, k = 0; i < S.s_c.length; i++) { const rings = []; for (let j = 0; j < S.s_r[i]; j++, r++) { const o = []; for (let n = 0; n < S.s_rn[r]; n++, k++) o.push([st.s_xy[k * 2], st.s_xy[k * 2 + 1]]); rings.push(o); } const kind = SURF[st.surf[S.s_c[i]]]; if (kind) lay(kind, rings, kind === 'road' || kind === 'side' ? 0.16 : 0.25, kind === 'dirt' ? 40 : 6); } }
polys.sort((p, q) => p[0] - q[0]); const rings = polys.flatMap((p) => p[1]), ring = rings.flat(); say('surfaces', polys.length, 'corners', ring.length);

// ---- buildings
const col = (f) => B.list.map(f), huts = [], roof = [], ROUND = (v, k) => Math.round(v / k);
/** Huts, stairs and machines on the roofs, read back from the solids: sixteen corners of walls, then four of the top */
{ const { P, CC } = B, F = (i) => CC[i * 4 + 2], id = (i) => CC[i * 4 + 3], X = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n = CC.length / 4; for (let i = 16; i + 3 < n; i++) { if (F(i) !== FACE.boxTop || F(i - 1) !== FACE.box || id(i - 16) !== id(i)) continue; const a = X(i), c = X(i + 1), e = X(i + 2), w = X(i - 16), h = a[2] - w[2], l = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.hypot(e[0] - c[0], e[1] - c[1]); i += 3; if (h < 0.4 || l * m < 1.2 || h > 40) continue; huts.push([id(i), dm((a[0] + e[0]) / 2), dm((a[1] + e[1]) / 2), dm(w[2]), dm(l), dm(m), dm(h), ROUND(Math.atan2(c[1] - a[1], c[0] - a[0]), Math.PI / 512)]); } }
{ const own = new Set(B.list.filter((q) => q.model).map((q) => q.id)), done = new Uint8Array(N); for (let i = 0; i < B.CC.length; i += 4) { const f = B.CC[i + 2], id = B.CC[i + 3]; if (f === FACE.pitch && !own.has(id)) done[id] = 1; } for (const q of B.list) { const f = b.b_roof[q.id]; roof.push(q.model ? 4 : f === 3 ? 3 : !done[q.id] || q.kind === 3 ? 0 : f || 2); } }
/** Balconies one above the other: number of the building, place on the wall, direction, width, style, first floor, how many */
const cols = new Map(); for (const [x, y, z, a, w, , fh, v, c, style, , id] of B.inst.balc) { const k = `${id},${dm(x)},${dm(y)}`, q = cols.get(k) || cols.set(k, { id, x, y, a, w, style, z: [] }).get(k); q.z.push(Math.round((z - B.list[id].zg - B.list[id].plinth) / B.list[id].fh)); }
const balc = []; for (const q of cols.values()) { q.z.sort((m, n) => m - n); for (let i = 0; i < q.z.length; ) { let j = i; while (j + 1 < q.z.length && q.z[j + 1] === q.z[j] + 1) j++; balc.push([q.id, dm(q.x - B.list[q.id].cx), dm(q.y - B.list[q.id].cy), ROUND(q.a, Math.PI / 128) & 255, dm(q.w), q.style === 6 ? 1 : 0, q.z[i], j - i + 1]); i = j + 1; } }
balc.sort((p, q) => p[0] - q[0]); const porch = B.inst.porch.map((p) => [dm(p.x), dm(p.y), dm(p.z), ROUND(p.a, Math.PI / 128) & 255, dm(p.half), dm(p.deep)]); say('huts', huts.length, 'columns of balconies', balc.length, 'entrances', porch.length);

// ---- buildings with a model of their own: what can be seen of them from outside, without the small things
const S = 240, VIEWS = [[0, 89]]; for (const [el, n] of [[12, 12], [38, 8], [62, 4]]) for (let i = 0; i < n; i++) VIEWS.push([(i * 360) / n + el, el]);
function skin(k, least = 1.3, whole = true) {
  const p = k.p, ix = k.i, n = ix.length / 3, c = [0, 1, 2].map((e) => { let lo = 1e9, hi = -1e9; for (let i = e; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); } return [(lo + hi) / 2, (hi - lo) / 2]; }), rad = Math.hypot(...c.map((q) => q[1])) || 1, area = new Float32Array(n);
  for (let t = 0; t < n; t++) { const [i, j, l] = [ix[t * 3] * 3, ix[t * 3 + 1] * 3, ix[t * 3 + 2] * 3], u = [0, 1, 2].map((e) => p[j + e] - p[i + e]), w = [0, 1, 2].map((e) => p[l + e] - p[i + e]), N3 = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]), long = Math.max(Math.hypot(...u), Math.hypot(...w), Math.hypot(...u.map((v, e) => v - w[e]))); area[t] = N3 / 2; if (N3 / long < 0.22) area[t] = Math.min(area[t], 0.1); } // a strip thinner than that is trim
  const keep = new Uint8Array(n), Z = new Float32Array(S * S), I = new Int32Array(S * S), Zk = new Float32Array(S * S);
  for (const [az, el] of VIEWS) {
    const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180, f = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)], r = [-Math.sin(a), Math.cos(a), 0], u = [-Math.cos(a) * Math.sin(e), -Math.sin(a) * Math.sin(e), Math.cos(e)], m = p.length / 3, V = new Float32Array(m * 3), s = (S / 2 - 1) / rad;
    for (let i = 0; i < m; i++) { const q = [p[i * 3] - c[0][0], p[i * 3 + 1] - c[1][0], p[i * 3 + 2] - c[2][0]], dot = (w) => q[0] * w[0] + q[1] * w[1] + q[2] * w[2]; V[i * 3] = S / 2 + dot(r) * s; V[i * 3 + 1] = S / 2 + dot(u) * s; V[i * 3 + 2] = dot(f); }
    const fill = (D, who, ok) => { D.fill(-1e9); who?.fill(-1); for (let t = 0; t < n; t++) { if (!ok(t)) continue; const A = ix[t * 3] * 3, C = ix[t * 3 + 1] * 3, E = ix[t * 3 + 2] * 3, ax = V[A], ay = V[A + 1], bx = V[C], by = V[C + 1], cx = V[E], cy = V[E + 1], w = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(w) < 1e-6) continue; const X0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), X1 = Math.min(S - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), Y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), Y1 = Math.min(S - 1, Math.floor(Math.max(ay, by, cy) - 0.5)); for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const px = x + 0.5, py = y + 0.5, l1 = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / w, l2 = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / w; if (l1 < 0 || l2 < 0 || l1 + l2 > 1) continue; const z = V[A + 2] * (1 - l1 - l2) + V[C + 2] * l1 + V[E + 2] * l2, o = y * S + x; if (z > D[o]) { D[o] = z; if (who) who[o] = t; } } } };
    fill(Z, I, () => true); const seen = new Uint8Array(n); for (const t of I) if (t >= 0) seen[t] = 1; for (let t = 0; t < n; t++) if (seen[t] && area[t] >= least) keep[t] = 1;
    if (!whole) continue; fill(Zk, null, (t) => keep[t]); for (let o = 0; o < S * S; o++) Zk[o] = I[o] >= 0 && Z[o] - Zk[o] > 1.2 ? 1 : 0; // a wall made of small pieces must not leave a hole; a railing may go
    for (let y = 2; y < S - 2; y++) for (let x = 2; x < S - 2; x++) { const o = y * S + x; if (!Zk[o] || area[I[o]] < 0.12) continue; let c = 0; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) c += Zk[o + v * S + u]; if (c > 20) keep[I[o]] = 1; }
  }
  return [...keep.keys()].filter((t) => keep[t]);
}
const M = { of: [], x: [], v: [], i: [], t: [], nv: [], ni: [] }; let all = 0;
/** Adds a model: number of its building, -1 for none; place and turn. Corners in units of 10 cm, each triangle with its tone: 0 white, 1 grey, 2 glass and dark */
function add(of, { x, y, z, a }, k, least, whole) {
  const T = skin(k, least, whole); if (!T.length) return; all += T.length; const at = new Map(), v = [], ids = [], tone = []; for (const t of T) { const q = [0, 1, 2].map((e) => k.i[t * 3 + e]); let y = 0; for (const i of q) { const o = i * 4; y += (k.c[o] * 0.3 + k.c[o + 1] * 0.59 + k.c[o + 2] * 0.11) / 765; } const up = Math.abs(k.n[q[0] * 4 + 2]) > 90; tone.push(up ? (y < 0.3 ? 1 : 0) : y < 0.27 ? 2 : y < 0.45 ? 1 : 0); for (const i of q) { const p = [0, 1, 2].map((e) => Math.round(k.p[i * 3 + e] * 10)), key = p.join(); let j = at.get(key); if (j == null) { at.set(key, (j = v.length / 3)); v.push(...p); } ids.push(j); } }
  M.of.push(of); M.x.push(x, y, z, a); M.nv.push(v.length / 3); M.ni.push(T.length); for (const e of [0, 1, 2]) { let l = 0; for (let i = e; i < v.length; i += 3) { M.v.push(v[i] - l); l = v[i]; } } let top = 0; for (const j of ids) { M.i.push(top - j); top = Math.max(top, j + 1); } M.t.push(...tone); // a number as its distance from the next new one
}
const put = (make, x, y, z, a) => { const c = Math.cos(a), s = Math.sin(a); return make((u, v) => d.ground(x + u * c - v * s, y + u * s + v * c) - z).k; };
for (const q of B.list) { if (q.model) { const { form, x, y, z, a } = q.model; add(q.id, q.model, put(FORM[form], x, y, z, a)); } for (const [x, y, z, a, hall] of HUNG[q.osm] || []) add(q.id, { x, y, z, a }, put(hall.make, x, y, z, a), 2, false); }
say('own models', M.of.length, 'triangles', all); const walk = bridges((x, y) => d.ground(x, y), B.list.find((q) => q.osm === HOUSE.osm)?.rings[1]), own = all; add(-1, { x: 0, y: 0, z: 0, a: 0 }, walk.k, 0.6); add(-1, { x: 0, y: 0, z: 0, a: 0 }, circle((x, y) => d.ground(x, y)).k, 0.1, false); for (const [x, y, z, a, hall] of LOOSE) add(-1, { x, y, z, a }, put(hall.make, x, y, z, a), 4, false); say('bridges and loose pieces', all - own);

pack('lite.bin.gz', {
  trees: Uint32Array.of(st.v_xy.length / 2), // as many as the full map has; those under three metres are only counted here
  ground, p_k: Uint8Array.from(polys, (p) => p[0]), p_r: Uint8Array.from(polys, (p) => p[1].length), p_n: Uint16Array.from(rings, (r) => r.length), p_x: delta(ring.map((p) => dm(p[0]))), p_y: delta(ring.map((p) => dm(p[1]))),
  b_rings: b.b_rings, b_rn: b.b_rn, b_x: delta(Array.from({ length: b.b_xy.length / 2 }, (_, i) => b.b_xy[i * 2])), b_y: delta(Array.from({ length: b.b_xy.length / 2 }, (_, i) => b.b_xy[i * 2 + 1])), b_osm: b.b_osm, b_kind: b.b_kind, b_md: b.b_md, b_floors: b.b_floors, b_src: b.b_src, b_num: b.b_num, b_st: b.b_st, b_rel: b.b_rel,
  b_form: Uint8Array.from(roof), b_style: Uint8Array.from(col((q) => q.style)), b_zg: Int16Array.from(col((q) => dm(q.zg))), b_h: Int16Array.from(col((q) => dm(q.h))), b_top: Int16Array.from(col((q) => dm(q.top - q.zt))), b_zr: Uint8Array.from(col((q) => dm(q.zt - (q.zr ?? q.zt)))), b_fh: Uint8Array.from(col((q) => Math.min(255, ROUND(q.fh || 3, 0.05)))),
  ...Object.fromEntries(['b', 'x', 'y', 'z', 'l', 'w', 'h', 'a'].map((k, i) => ['h_' + k, i < 4 ? delta(huts.map((q) => q[i])) : Int16Array.from(huts, (q) => q[i])])),
  ...Object.fromEntries(['b', 'x', 'y', 'a', 'w', 'k', 'f', 'n'].map((k, i) => ['l_' + k, i ? (i < 3 ? Int16Array : Uint8Array).from(balc, (q) => q[i]) : delta(balc.map((q) => q[0]))])),
  ...Object.fromEntries(['x', 'y', 'z', 'a', 'w', 'd'].map((k, i) => ['e_' + k, (i < 3 ? Int16Array : Uint8Array).from(porch, (q) => q[i])])),
  m_of: Int16Array.from(M.of), m_x: Float32Array.from(M.x), m_nv: Uint16Array.from(M.nv), m_ni: Uint16Array.from(M.ni), m_v: Int16Array.from(M.v), m_i: Int16Array.from(M.i), m_t: Uint8Array.from(M.t),
});

// ---- trees of three metres and more, by squares of 128 m, in half metres
{ const V = st.bin, Q = new Map(), side = 128; let n = 0; for (let i = 0; i < V.v_k.length; i++) { if (V.v_h[i] < 30) continue; const x = st.v_xy[i * 2], y = st.v_xy[i * 2 + 1]; if (x < x0 || x > x1 || y < y0 || y > y1 || !d.inside(x, y) || B.grid.at(x, y)) continue; const k = V.v_k[i], c = Math.floor((y - y0) / side) * 32 + Math.floor((x - x0) / side), kind = k === 1 ? 1 : k === 2 || k === 8 ? 2 : k === 3 ? 3 : 0; (Q.get(c) || Q.set(c, []).get(c)).push([Math.floor((((x - x0) % side) / side) * 256), Math.floor((((y - y0) % side) / side) * 256), kind * 64 + Math.min(63, ROUND(V.v_h[i] / 10, 0.5)), Math.min(255, V.v_r[i])]); n++; }
  const S4 = [...Q.keys()].sort((p, q) => p - q), T = []; for (const c of S4) T.push(...Q.get(c).sort((p, q) => p[1] - q[1])); let l = 0; const y4 = T.map((t) => { const o = (t[1] - l) & 255; l = t[1]; return o; }); say('trees', n); pack('lite-green.bin.gz', { c: Uint16Array.from(S4), n: Uint16Array.from(S4, (c) => Q.get(c).length), x: Uint8Array.from(T, (t) => t[0]), y: Uint8Array.from(y4), h: Uint8Array.from(T, (t) => t[2]), r: Uint8Array.from(T, (t) => Math.round(t[3] / 4)) }); }
