// Loads the packed board data. Sections are typed arrays behind a JSON header, gzip-compressed.
import { smooth } from './util.js';
import { PATCH, height } from './vekua/ground.js';
import { shape } from './banks/place.js';
import { join, plant } from './banks/plants.js';
import { CROSSINGS } from './rows/avenueplace.js';
import { PARKING, broken, shift, tight, wide } from './rows/street.js';
const T = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, i4: Int32Array, u4: Uint32Array, f4: Float32Array };

async function gunzip(res) {
  const buf = await res.arrayBuffer(), b = new Uint8Array(buf);
  if (b[0] !== 0x1f || b[1] !== 0x8b) return buf; // some hosts decompress on the fly
  return new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export function unpack(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = {};
  for (const [name, type, off, len] of head) out[name] = new T[type](buf.slice(4 + n + off, 4 + n + off + len * T[type].BYTES_PER_ELEMENT));
  return out;
}
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };
/** Row-delta coded Int16 -> Float32 */
export function undelta(d, nx, k) {
  const out = new Float32Array(d.length);
  for (let i = 0; i < d.length; i += nx) for (let j = 0, v = 0; j < nx; j++) { v = (v + d[i + j]) & 0xffff; out[i + j] = v * k; }
  return out;
}

export async function loadBoard(base = './data/') {
  const [bin, s] = await Promise.all([get(base + 'gldani.bin.gz').then(gunzip).then(unpack), get(base + 'gldani.json').then((r) => r.json())]);
  const { nx, ny, x0, y0, z0 } = s.meta, z = undelta(bin.z, nx, 0.01), D = 10;
  for (const l of s.lakes) { l.ring = soften(soften(l.ring, 4), 2); shore(z, l.ring, l.level - z0, { nx, ny, x0, y0, D }); } level(z, bin, { nx, x0, y0, D }); const banks = shape(z, bin, { nx, ny, x0, y0, D }), fine = refine(z, bin, { nx, x0, y0, D }, s.models), { x0: X0, y0: Y0, x1: X1, y1: Y1, D: F0, nx: N, z: zf } = fine;
  /** ground height in metres above the board datum */
  const ground = (x, y) => {
    if (x > X0 && x < X1 && y > Y0 && y < Y1) { const u = (x - X0) / F0, v = (y - Y0) / F0, i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * N + i; return (zf[k] * (1 - a) + zf[k + 1] * a) * (1 - b) + (zf[k + N] * (1 - a) + zf[k + N + 1] * a) * b; }
    return banks.ground(x, y);
  };
  const F = s.frame, inside = (x, y) => pip(F, x, y);
  shift(s.stops, 3); return { ...s, signals: [...s.signals, ...CROSSINGS], bin, z, D, fine, banks, ground, inside, zmin: Math.min(...sample(z, 7)), zmax: Math.max(...sample(z, 7)), datum: z0 };
}
/** Ground that the satellite heights have too low, seen on the spot: metres to add, and where the rise begins, is whole, ends and is over, along x and along y */
const LOW = [
  { up: 1.6, x: [834, 858, 866, 908], y: [700, 745, 775, 825] }, // the end of ფოშის ჩიხი lies level and does not fall away
  { up: 4.7, x: [92, 150, 158, 170], y: [634, 654, 692, 706] }, // the garden above ხიზანიშვილის ქუჩა ends in a bank, and its paths go on over the street by a footbridge
];
function level(z, b, { nx, x0, y0, D }) {
  for (const { up, x: X, y: Y } of LOW) {
    const on = (E, v) => smooth(E[0], E[1], v) * (1 - smooth(E[2], E[3], v)), lift = (x, y) => up * on(X, x) * on(Y, y); for (let j = Math.ceil((Y[0] - y0) / D); y0 + j * D < Y[3]; j++) for (let i = Math.ceil((X[0] - x0) / D); x0 + i * D < X[3]; i++) z[j * nx + i] += lift(x0 + i * D, y0 + j * D);
    raise(b, lift);
  }
}
/** Moves the buildings with the ground under their middle; those with a model of their own (`own`) know their height */
function raise(b, lift, own = {}) { for (let i = 0, r = 0, k = 0; i < b.b_rings.length; i++) { let x = 0, y = 0; const n = b.b_rn[r]; for (let e = 0; e < n; e++) { x += b.b_xy[(k + e) * 2] / 10 / n; y += b.b_xy[(k + e) * 2 + 1] / 10 / n; } for (let e = 0; e < b.b_rings[i]; e++) k += b.b_rn[r++]; const h = Math.round(lift(x, y) * 10); b.b_base[i] += h; if (!own[i]) b.b_top[i] += h; } }
/** The part of the board whose banks and terraces are too small for the 10 m grid gets a finer one. Its edge follows the coarse grid */
function refine(z, b, { nx, x0, y0, D }, own) {
  const { x0: X0, y0: Y0, x1, y1, D: F } = PATCH, n = (x1 - X0) / F + 1, m = (y1 - Y0) / F + 1, f = new Float32Array(n * m), was = (x, y) => { const u = (x - x0) / D, v = (y - y0) / D, i = u | 0, j = v | 0, a = u - i, c = v - j, k = j * nx + i; return (z[k] * (1 - a) + z[k + 1] * a) * (1 - c) + (z[k + nx] * (1 - a) + z[k + nx + 1] * a) * c; };
  for (let j = 0, k = 0; j < m; j++) for (let i = 0; i < n; i++, k++) { const x = X0 + i * F, y = Y0 + j * F, w = was(x, y); f[k] = i && j && i < n - 1 && j < m - 1 ? height(x, y, w) : w; }
  raise(b, (x, y) => (x > X0 && x < x1 && y > Y0 && y < y1 ? height(x, y, was(x, y)) - was(x, y) : 0), own); for (let y = Y0; y <= y1; y += D) for (let x = X0; x <= x1; x += D) z[((y - y0) / D) * nx + (x - x0) / D] = f[((y - Y0) / F) * n + (x - X0) / F];
  return { x0: X0, y0: Y0, x1, y1, D: F, nx: n, ny: m, z: f };
}
/** Distance from a spot to the outline of a ring */
const edge = (R, x, y) => { let m = 1e9; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[j], ux = R[i][0] - a, uy = R[i][1] - b, k = Math.min(Math.max(((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy || 1), 0), 1); m = Math.min(m, Math.hypot(x - a - ux * k, y - b - uy * k)); } return m; };
/** Makes the terrain meet the water along the mapped outline and not along its own 10 m grid: banks rise from the outline, and the bed falls away from it as steeply */
/** A shore without the sharp corners of a mapped outline: each corner is cut off, at most so many metres from it */
export const soften = (R, most) => R.flatMap((p, i) => { const q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = Math.min(0.25, most / L); return [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], [q[0] - (q[0] - p[0]) * t, q[1] - (q[1] - p[1]) * t]]; });
function shore(z, R, w, { nx, ny, x0, y0, D }) {
  const X = R.map((p) => p[0]), Y = R.map((p) => p[1]), lim = (v, o, n) => Math.min(Math.max(Math.round((v - o) / D), 1), n - 2), i0 = lim(Math.min(...X) - 25, x0, nx), i1 = lim(Math.max(...X) + 25, x0, nx), j0 = lim(Math.min(...Y) - 25, y0, ny), j1 = lim(Math.max(...Y) + 25, y0, ny), S = new Map(), bed = [];
  // single spots of the bank that the height map has at the level of the water, though the land on both sides is higher: they looked like ravines
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (Math.abs(z[k] - w) < 0.03 && !pip(R, x0 + i * D, y0 + j * D)) for (const o of [1, nx]) if (z[k - o] > w + 1.2 && z[k + o] > w + 1.2) { z[k] = (z[k - o] + z[k + o]) / 2; break; } }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = x0 + i * D, y = y0 + j * D, k = j * nx + i, q = edge(R, x, y); if (pip(R, x, y)) bed.push([k, q]); else if (q < 15) { z[k] = w + Math.min(z[k] - w, 0.1 + q * 0.9); S.set(k, Math.max(z[k] - w, 0) / Math.max(q, 1)); } }
  for (const [k, q] of bed) { let m = 0; if (q < 15) for (const o of [-nx - 1, -nx, -nx + 1, -1, 1, nx - 1, nx, nx + 1]) m = Math.max(m, S.get(k + o) || 0); z[k] = Math.min(z[k], w - 0.35 - q * m); }
}
/** Meshes of the dogs (pipeline/dogs.mjs) */
export async function loadDogs(breeds, base = './data/') { const b = unpack(await gunzip(await get(base + 'dogs.bin.gz'))); return Object.fromEntries(breeds.map(({ id }) => [id, Object.fromEntries(['pos', 'nor', 'col', 'bi', 'bw', 'comb', 'kind', 'idx', 'solid'].map((k) => [k, k === 'solid' ? b[`${id}_solid`][0] : b[`${id}_${k}`]]))])); }
/** The cats (pipeline/cats.mjs): one mesh, and for each of them a coat of colour with the length of the hair in its fourth channel */
export async function loadCats(cats, base = './data/') { const b = unpack(await gunzip(await get(base + 'cats.bin.gz'))), n = b.fur.length, { pos, nor, bi, bw, comb, kind, idx } = b; return { pos, nor, bi, bw, comb, kind, idx, solid: b.solid[0], col: Object.fromEntries(cats.map(({ id }) => { const c = b['rgb_' + id], o = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = c[i * 3]; o[i * 4 + 1] = c[i * 3 + 1]; o[i * 4 + 2] = c[i * 3 + 2]; o[i * 4 + 3] = b.fur[i]; } return [id, o]; })) }; }
/** The two people at the wooden house: meshes, bones and hair (pipeline/couple.py), and how they move (pipeline/acts.py) */
export async function loadPeople(base = './data/') {
  const [b, a] = await Promise.all(['people', 'acts'].map((n) => get(`${base}${n}.bin.gz`).then(gunzip).then(unpack))), o = { w: { acts: {} }, m: { acts: {} } }; for (const k in b) o[k[0]][k.slice(2)] = b[k]; for (const k in a) for (const i of 'mw') if (k[0] === 'A' || k[0].toLowerCase() === i) o[i].acts[k.slice(2)] = a[k]; return o;
}
/** The person on the bicycle (pipeline/rider.py) */
export const loadRider = async (base = './data/') => unpack(await gunzip(await get(base + 'rider.bin.gz')));
/** Passers-by in clothes for the cold or the warm half of the year (pipeline/crowd.py), and the recorded movements (pipeline/motion.py) */
/** The man with the guitar in the studio (pipeline/musician.py) */
export const loadMusician = async (base = './data/') => unpack(await gunzip(await get(base + 'musician.bin.gz')));
export async function loadCrowd(name, base = './data/') { const b = unpack(await gunzip(await get(`${base}crowd-${name}.bin.gz`))), o = {}; for (const k in b) { const i = k.indexOf('_'); (o[k.slice(0, i)] ??= {})[k.slice(i + 1)] = b[k]; } return o; }
/** The monument on the traffic circle, fine and coarse (pipeline/pomegranate.mjs) */
export async function loadPomegranate(base = './data/') { const b = unpack(await gunzip(await get(base + 'pomegranate.bin.gz'))), sum = (a) => { for (let i = 3; i < a.length; i++) a[i] += a[i - 3]; return a; }; return ['near', 'far'].map((n) => ({ pos: sum(b[`${n}_pos`]), nor: b[`${n}_nor`], open: b[`${n}_open`], what: b[`${n}_what`], idx: sum(b[`${n}_idx`]) })); }
/** The network of ways on foot (pipeline/walks.py) */
export const loadWalks = async (base = './data/') => unpack(await gunzip(await get(base + 'walks.bin.gz')));
/** How far every building is on foot from the places nearest to it, and the ways there (pipeline/reach.py) */
export async function loadReach(base = './data/') { const [bin, s] = await Promise.all([get(base + 'reach.bin.gz').then(gunzip).then(unpack), get(base + 'reach.json').then((r) => r.json())]); return { ...s, bin }; }
export const loadMotion = async (base = './data/') => gunzip(await get(base + 'motion.bin.gz'));
/** Movements at football and basketball (pipeline/play.py), in the same form */
export const loadPlay = async (base = './data/') => gunzip(await get(base + 'play.bin.gz'));
const sample = (a, k) => a.filter((_, i) => i % k === 0);
/** Street surfaces, kerbs, paint, furniture, parked cars, plot walls and trees (pipeline/streets.py), and the network of driving lanes (pipeline/traffic.py) */
export async function loadStreets(board, base = './data/') {
  const [d, b, s, ways, y] = await Promise.all([board, get(base + 'streets.bin.gz').then(gunzip).then(unpack), get(base + 'streets.json').then((r) => r.json()), get(base + 'ways.bin.gz').then(gunzip).then(unpack), get(base + 'yards.bin.gz').then(gunzip).then(unpack)]), { x0, y0 } = d.meta; for (const k in y) b[k] = join(b[k], y[k]); // trees of the yards that the canopy map lacks (pipeline/yards.py)
  // parked cars that would stand in a driving lane are left out
  const off = new Set(ways.c_off), keep = Array.from(b.c_a.keys()).filter((i) => !off.has(i) && !tight(b.c_xy[i * 2] / 16 + x0, b.c_xy[i * 2 + 1] / 16 + y0)); b.c_xy = Uint16Array.from(keep.flatMap((i) => [b.c_xy[i * 2], b.c_xy[i * 2 + 1]])); b.c_a = Uint16Array.from(keep, (i) => b.c_a[i]);
  const xy = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 2) { o[i] = a[i] / 16 + x0; o[i + 1] = wide(o[i], a[i + 1] / 16 + y0); } return o; }, ang = (a) => Float32Array.from(a, (v) => (v / 65535) * Math.PI * 2);
  const l_xy = Float32Array.from([...xy(b.l_xy), ...PARKING.flat(2)]); b.l_n = b.l_n.constructor.from([...b.l_n, ...PARKING.map((p) => p.length)]); b.l_k = b.l_k.constructor.from([...b.l_k, ...PARKING.map(() => s.lines.indexOf('dash'))]); broken(l_xy, b.l_n, b.l_k, ['solid', 'dash'].map((n) => s.lines.indexOf(n)));
  return plant({ ...s, bin: b, ways, s_xy: xy(b.s_xy), l_xy, c_xy: xy(b.c_xy), c_a: ang(b.c_a), w_xy: xy(b.w_xy), v_xy: xy(b.v_xy), f_xy: xy(b.f_xy), f_a: ang(b.f_a) }, d);
}
/** Hills, neighbouring buildings and power lines outside the board (pipeline/context.py) */
export async function loadContext(base = './data/') {
  const [b, s] = await Promise.all([get(base + 'context.bin.gz').then(gunzip).then(unpack), get(base + 'context.json').then((r) => r.json())]);
  return { ...s, bin: b, zn: undeltaS(b.near, s.near.nx, 0.1), zf: undeltaS(b.far, s.far.nx, 0.1) };
}
function undeltaS(d, nx, k) { const o = new Float32Array(d.length); for (let i = 0; i < d.length; i += nx) for (let j = 0, v = 0; j < nx; j++) { v += d[i + j]; o[i + j] = v * k; } return o; }
export async function loadHydro(base = './data/') {
  const [bin, m] = await Promise.all([get(base + 'hydro.bin.gz').then(gunzip).then(unpack), get(base + 'hydro.json').then((r) => r.json())]);
  return { ...m, bed: undelta(bin.z, m.nx, 0.01), cls: bin.cls, aux: bin.aux };
}

export function pip(r, x, y) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [p, q] = r[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; }
  return c;
}

// Board <-> geographic coordinates (UTM 38N, rotated), accurate to centimetres over the board.
const D2R = Math.PI / 180, A = 6378137, E2 = 0.00669437999014, K0 = 0.9996, LON0 = 45 * D2R, EP2 = E2 / (1 - E2);
export function makeGeo({ origin: [E0, N0], bearing }) {
  const c = Math.cos(bearing * D2R), s = Math.sin(bearing * D2R);
  const fwd = (lon, lat) => {
    const p = lat * D2R, l = lon * D2R - LON0, sp = Math.sin(p), cp = Math.cos(p), t = Math.tan(p) ** 2, C = EP2 * cp * cp, a = l * cp, n = A / Math.sqrt(1 - E2 * sp * sp);
    const M = A * ((1 - E2 / 4 - (3 * E2 ** 2) / 64 - (5 * E2 ** 3) / 256) * p - ((3 * E2) / 8 + (3 * E2 ** 2) / 32 + (45 * E2 ** 3) / 1024) * Math.sin(2 * p) + ((15 * E2 ** 2) / 256 + (45 * E2 ** 3) / 1024) * Math.sin(4 * p) - ((35 * E2 ** 3) / 3072) * Math.sin(6 * p));
    return [500000 + K0 * n * (a + ((1 - t + C) * a ** 3) / 6 + ((5 - 18 * t + t * t + 72 * C - 58 * EP2) * a ** 5) / 120), K0 * (M + n * Math.tan(p) * ((a * a) / 2 + ((5 - t + 9 * C + 4 * C * C) * a ** 4) / 24 + ((61 - 58 * t + t * t + 600 * C - 330 * EP2) * a ** 6) / 720))];
  };
  return { toBoard(lon, lat) { const [e, n] = fwd(lon, lat), dx = e - E0, dy = n - N0; return [dx * c - dy * s, dx * s + dy * c]; }, bearing };
}
