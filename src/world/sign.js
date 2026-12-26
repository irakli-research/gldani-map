// The wooden name post at the mouth of ფოშის ჩიხი, shaped after the real one: a square timber, a cross-beam through it,
// and a board on two ropes with the name carved in and painted red. Local axes: x to the right as read from the street,
// y away from the reader, z up from the ground. Metres.
import * as THREE from 'three';
import { material, plain, HEAD, once, reach, tier } from '../gfx/common.js';
import { Kit, KIT_VS } from './kit.js';
import { hash } from '../util.js';

/** Where it stands: on the left as one turns in from the street, between the track and the plot wall. Turned 30 degrees to the right, towards people who come up the street */
export const PLACE = { x: 806.1, y: 762.1, a: -Math.PI / 2 - 0.05 + Math.PI / 6 };
const S = { post: 0, end: 1, soil: 2, stone: 3, leaf: 4, steel: 5, rope: 6, board: 7, face: 8 }; // from `rope` on it swings
const W = 0.17, H = 2.25, BEAM = { x0: -0.335, x1: 0.565, z0: 1.965, z1: 2.06, d: 0.09 }, B = { x0: 0.155, x1: 0.525, z0: 1.525, z1: 1.8, t: 0.028, r: 0.055 };

/** The letters as they are cut, outline first, then the holes. Units: 218 by 161 to the board, from its upper left corner */
export const LETTERS = (() => {
  const row = (dx, dy, L) => L.map((l) => l.map((r) => r.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); return [(x + dx) / 8 - 3, (y + dy) / 8 - 3]; })));
  return [
    ...row(0, 100, [
      ['178,150 188,108 215,84 250,76 290,82 330,88 370,80 405,79 440,96 466,130 469,180 464,260 458,330 466,415 442,444 395,470 345,466 292,441 258,415 250,378 280,362 312,362 300,350 215,340 188,328 176,300 179,220', '250,126 270,122 282,160 281,230 272,296 262,324 249,320 244,270 245,180', '360,130 384,125 392,170 390,236 380,266 362,240 356,186', '350,306 378,300 385,360 386,438 370,454 336,449 317,424 322,370 344,342'],
      ['552,140 574,97 612,78 652,83 692,101 738,88 778,93 816,116 836,152 834,300 832,466 772,466 776,300 778,160 765,128 745,125 732,142 724,205 722,371 664,373 661,250 660,160 645,128 628,122 617,142 613,222 612,463 545,465 547,300'],
      ['895,100 960,104 1040,100 1080,119 1102,160 1100,300 1098,438 1080,462 1010,486 950,470 926,440 922,340 930,288 960,262 1010,251 1034,244 1038,200 1035,142 1016,128 1001,150 988,202 940,206 929,160 911,121', '1000,279 1024,275 1035,302 1036,400 1028,440 1012,455 995,440 984,382 984,312'],
      ['1180,145 1200,113 1250,102 1270,106 1300,102 1340,116 1358,152 1358,300 1356,487 1296,490 1295,300 1296,172 1285,131 1268,119 1255,136 1250,182 1250,487 1188,489 1182,300'],
      ['1448,125 1500,118 1510,142 1512,300 1520,438 1535,465 1554,456 1565,420 1566,330 1571,281 1600,270 1616,302 1612,456 1590,475 1535,498 1480,475 1455,440 1452,300'],
    ]),
    ...row(200, 640, [
      ['212,135 234,96 278,72 312,62 350,78 391,106 403,132 400,180 375,200 322,209 345,232 380,250 401,276 402,330 396,456 338,458 331,400 325,340 300,295 276,273 268,320 270,458 222,460 215,350 210,240', '290,105 312,99 326,116 325,170 314,198 293,200 278,170 277,125'],
      ['480,112 500,90 560,72 602,80 641,101 660,132 658,300 656,456 608,460 600,350 594,180 579,111 562,93 550,121 546,220 545,456 492,458 482,350'],
      ['755,85 815,80 814,130 809,218 832,237 880,232 901,256 925,302 928,430 900,452 838,472 780,449 746,430 742,350 750,240', '838,259 857,263 864,320 860,430 835,448 816,434 810,340 818,281'],
      ['1008,132 1030,108 1085,92 1130,95 1171,111 1192,137 1190,300 1190,466 1135,468 1126,350 1118,200 1110,146 1098,126 1088,151 1084,250 1076,465 1018,468 1010,300'],
    ]),
  ];
})();

/** A squared timber with worn edges. to(a, b, t) puts a spot of the section at t along it into place */
function timber(k, to, len, w, d, col, seed, { c = 0.009, rows = 12, wob = 0.003, m = S.post, ends = [true, true] } = {}) {
  const a = w / 2, b = d / 2, P = [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]], O = to(0, 0, 0), dir = (q, r) => { const v = to(q, r, 0); return [v[0] - O[0], v[1] - O[1], v[2] - O[2]]; };
  const at = (i, r) => { const [x, y] = P[i % 8], t = (r / rows) * len, f = 1 + ((wob * 2) / w) * (Math.sin(t * 3.1 + seed + (i >> 1) * 1.7) + 0.6 * Math.sin(t * 7.3 + seed * 2.1 + i)); return to(x * f, y * f, t); };
  for (let i = 0; i < 8; i++) { const p = P[i], q = P[(i + 1) % 8], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = dir((q[1] - p[1]) / L, -(q[0] - p[0]) / L), face = (i >> 1) * 0.5 + seed, u = i & 1 ? [L / 2 + a, L / 2 + a + c] : [-L / 2, L / 2]; for (let r = 0; r < rows; r++) k.quad(at(i, r), at(i + 1, r), at(i + 1, r + 1), at(i, r + 1), col, m, [[face + u[0], (r / rows) * len], [face + u[1], (r / rows) * len], [face + u[1], ((r + 1) / rows) * len], [face + u[0], ((r + 1) / rows) * len]], n); }
  for (const [e, r] of [[0, 0], [1, rows]]) if (ends[e]) { const n = to(0, 0, e ? 1 : -1).map((v, i) => v - O[i]), o = k.vert(to(0, 0, (r / rows) * len), n, col, S.end, seed, 0), v = P.map((p, i) => k.vert(at(i, r), n, col, S.end, seed + p[0], p[1])); for (let i = 0; i < 8; i++) k.i.push(o, v[i], v[(i + 1) % 8]); }
}
/** Rope along a path, evenly laid so that the twist runs through; u around, v metres along */
function rope(k, pts, r = 0.0045, sides = 7, col = '#b08d58', step = 0.007) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), L = c.getLength(), n = Math.max(3, Math.round(L / step)), i0 = k.u.length; k.tube(Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n).toArray()), r, sides, col, S.rope); for (let i = i0 + 1; i < k.u.length; i += 2) k.u[i] *= L / n;
}
const knot = (k, x, y, z, r, turn = 0) => rope(k, Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * 6.28319, a = Math.sin(t) + 2 * Math.sin(2 * t), b = Math.cos(t) - 2 * Math.cos(2 * t), c = Math.cos(turn), s = Math.sin(turn); return [x + ((a * c - Math.sin(3 * t) * 1.4 * s) * r) / 3, y + ((a * s + Math.sin(3 * t) * 1.4 * c) * r) / 3, z + (b * r) / 2.6]; }), 0.0046, 7, '#a98650', 0.004);
/** Frayed end: loose yarns that fall from a knot. way: where they lean, x and y */
function frayed(k, x, y, z, way, len, n, seed) { for (let i = 0; i < n; i++) { const a = hash(seed + i * 3) * 6.283, q = 0.35 + 0.65 * hash(seed + i * 7), L = len * (0.65 + 0.5 * hash(seed + i * 11)), dx = way[0] + Math.cos(a) * 0.3 * q, dy = way[1] + Math.sin(a) * 0.18 * q, col = ['#b8965f', '#a5834e', '#c7a872'][i % 3]; k.tube([[x, y, z], [x + dx * L * 0.42, y + dy * L * 0.4, z - L * 0.12], [x + dx * L * 0.75, y + dy * L * 0.65, z - L * 0.5], [x + dx * L * 0.9, y + dy * L * 0.75, z - L]], (t) => 0.0017 - 0.0007 * t, 3, col, S.rope); } }
const stone = (k, x, y, z, r, seed) => { const N = 7, M = 4, col = ['#8d8a82', '#a29d92', '#77756f', '#b5afa2'][seed % 4], v = []; for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) { const a = (i / N) * 6.283 + seed, b = (j / M) * Math.PI - Math.PI / 2, f = 0.75 + 0.5 * hash(seed * 5 + (j % M) * 9 + (j % M ? i : 0)), n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; v.push(k.vert([x + n[0] * r * f, y + n[1] * r * f * 0.8, z + n[2] * r * f * 0.5], n, col, S.stone, x, y)); } for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = v[j * N + i], b = v[j * N + ((i + 1) % N)], c = v[(j + 1) * N + ((i + 1) % N)], d = v[(j + 1) * N + i]; k.i.push(a, b, c, a, c, d); } };

/** The post with everything on it. lay(x, y): height of the ground there above the foot */
export function form(lay = () => 0) {
  const k = new Kit(); timber(k, (a, b, t) => [a, b, t - 0.3], H + 0.3, W, W, '#a3714a', 0, { rows: 16, ends: [false, true] });
  const beam = (x0, x1, seed, ends) => timber(k, (a, b, t) => [x0 + t, a, (BEAM.z0 + BEAM.z1) / 2 - b], x1 - x0, BEAM.d, BEAM.z1 - BEAM.z0, '#cfa270', seed, { rows: 6, wob: 0.0012, c: 0.006, ends }); beam(BEAM.x0, -W / 2 + 0.01, 4, [true, false]); beam(W / 2 - 0.01, BEAM.x1, 8, [false, true]);

  // the board: rounded corners, a softened edge, the carved side towards the street
  { const { x0, x1, z0, z1, t, r } = B, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hw = (x1 - x0) / 2, hh = (z1 - z0) / 2, ring = (q) => { const o = []; for (const [sx, sz, a0] of [[1, -1, -1.5708], [1, 1, 0], [-1, 1, 1.5708], [-1, -1, 3.14159]]) for (let i = 0; i <= 6; i++) { const a = a0 + (i / 6) * 1.5708; o.push([cx + sx * (hw - r) + Math.cos(a) * (r - q), cz + sz * (hh - r) + Math.sin(a) * (r - q), Math.cos(a), Math.sin(a)]); } return o; }, e = 0.005, A = ring(e), O = ring(0), N = A.length, col = '#e8b67c', uv = (p) => [(p[0] - x0) / (x1 - x0), (z1 - p[1]) / (z1 - z0)];
    for (const [s, m] of [[-1, S.face], [1, S.board]]) { const c = k.vert([cx, (s * t) / 2, cz], [0, s, 0], col, m, ...(m === S.face ? [0.5, 0.5] : [20, cx])), v = A.map((p) => k.vert([p[0], (s * t) / 2, p[1]], [0, s, 0], col, m, ...(m === S.face ? uv(p) : [20 + p[1] - cz, p[0]]))); for (let i = 0; i < N; i++) k.i.push(c, v[i], v[(i + 1) % N]); }
    const rows = [[A, -t / 2, -0.8], [O, -t / 2 + e, -0.3], [O, t / 2 - e, 0.3], [A, t / 2, 0.8]].map(([R, y, ny]) => [...R, R[0]].map((p) => k.vert([p[0], y, p[1]], [p[2] * (1 - Math.abs(ny) * 0.5), ny, p[3] * (1 - Math.abs(ny) * 0.5)], col, S.board, 20.6 + p[1] - cz, p[0]))); for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) k.i.push(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]); }

  // two ropes, each from a screw eye under the beam to a hole in the board
  const zb = BEAM.z0, f = -B.t / 2 - 0.006, hole = B.z1 - 0.017, L = B.x0 + 0.054, R = B.x1 - 0.049; for (const x of [L, R]) { k.tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 6.28319; return [x + Math.sin(a) * 0.008, 0, zb - 0.012 + Math.cos(a) * 0.008]; }), 0.0016, 5, '#6d6a66', S.steel); k.tube([[x, 0, zb + 0.004], [x, 0, zb - 0.004]], 0.0018, 5, '#6d6a66', S.steel); }
  knot(k, L, -0.002, zb - 0.034, 0.013, 0.4); frayed(k, L + 0.007, -0.004, zb - 0.032, [0.42, -0.12], 0.07, 30, 3); rope(k, [[L - 0.003, 0.003, zb - 0.018], [L - 0.004, 0.002, zb - 0.05], [L - 0.005, 0.004, zb - 0.1], [L - 0.004, 0.012, B.z1 + 0.012], [L, B.t / 2 + 0.006, B.z1 - 0.002], [L, B.t / 2 + 0.003, hole], [L, 0, hole]]); rope(k, [[L + 0.004, -0.003, zb - 0.02], [L + 0.004, -0.005, zb - 0.06], [L + 0.005, -0.006, zb - 0.105], [L + 0.004, -0.012, B.z1 + 0.012], [L + 0.001, f - 0.002, B.z1 - 0.003], [L, f, hole + 0.002], [L, -0.003, hole]]); knot(k, L + 0.001, -0.003, B.z1 + 0.034, 0.0095, 1.1);
  knot(k, R, 0.001, zb - 0.036, 0.0145, 0.1); frayed(k, R + 0.008, -0.003, zb - 0.034, [0.62, -0.1], 0.062, 34, 41); rope(k, [[R, 0, zb - 0.02], [R + 0.001, -0.002, zb - 0.06], [R - 0.001, -0.005, zb - 0.1], [R, -0.012, B.z1 + 0.018], [R, f, B.z1 + 0.004]]); knot(k, R - 0.001, f - 0.003, B.z1 + 0.008, 0.0155, 0.25); rope(k, [[R, f + 0.002, B.z1 + 0.006], [R, 0, B.z1 + 0.006], [R, B.t / 2 + 0.006, B.z1 - 0.003], [R, B.t / 2 + 0.002, hole], [R, 0, hole], [R, f, hole], [R - 0.001, f - 0.004, B.z1 - 0.002]]);
  frayed(k, R + 0.002, f - 0.005, B.z1 + 0.004, [0.25, -0.02], 0.042, 22, 71); frayed(k, R - 0.006, f - 0.005, B.z1 + 0.006, [-0.75, -0.02], 0.034, 22, 97);

  // the foot: turned earth, stones, grass
  { const N = 22, r = [0.09, 0.2, 0.33, 0.47], h = [0.05, 0.036, 0.014, -0.03], v = r.map((q, j) => Array.from({ length: N }, (_, i) => { const a = (i / N) * 6.28319, s = j ? q * (0.85 + 0.35 * hash(i * 3 + 5) * (j / 3) + 0.12 * Math.sin(a * 2 + 1)) : q, x = Math.cos(a) * s, y = Math.sin(a) * s; return k.vert([x, y, lay(x, y) + h[j] + (hash(i * 7 + j * 31) - 0.5) * 0.016 * (j < 3 ? 1 : 0)], [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.94], '#6f5a43', S.soil, x, y); })); for (let j = 0; j < 3; j++) for (let i = 0; i < N; i++) { const n = (i + 1) % N; k.i.push(v[j][i], v[j + 1][i], v[j + 1][n], v[j][i], v[j + 1][n], v[j][n]); } }
  for (let i = 0; i < 30; i++) { const a = hash(i * 13 + 2) * 6.283, d = 0.16 + 0.55 * hash(i * 17 + 1), x = Math.cos(a) * d, y = Math.sin(a) * d; stone(k, x, y, lay(x, y) + (d < 0.35 ? 0.018 : 0.004), 0.012 + 0.03 * hash(i * 23) ** 2, i); }
  for (let t = 0; t < 26; t++) { const a = hash(t * 19 + 4) * 6.283, d = 0.3 + 0.5 * hash(t * 29 + 3), x0 = Math.cos(a) * d, y0 = Math.sin(a) * d, dry = hash(t * 5) > 0.62, z = lay(x0, y0) - 0.01; for (let i = 0; i < 11; i++) { const b = i * 2.4 + t, L = (dry ? 0.24 : 0.13) * (0.6 + 0.7 * hash(t * 31 + i)), l = 0.25 + 0.5 * hash(t + i * 13), c = Math.cos(b), s = Math.sin(b), w = 0.0022, x = x0 + c * 0.03, y = y0 + s * 0.03, col = dry ? ['#b39a63', '#a58a55', '#c2ab74'][i % 3] : ['#5d7a35', '#6d8a3e', '#4d6a2f'][i % 3], m = [x + c * L * l * 0.4, y + s * L * l * 0.4, z + L * 0.62], e = [x + c * L * l, y + s * L * l, z + L * 0.95]; k.quad([x - s * w, y + c * w, z], [x + s * w, y - c * w, z], [m[0] + s * w, m[1] - c * w, m[2]], [m[0] - s * w, m[1] + c * w, m[2]], col, S.leaf, undefined, [0, 0, 1]); k.quad([m[0] - s * w, m[1] + c * w, m[2]], [m[0] + s * w, m[1] - c * w, m[2]], [e[0], e[1], e[2]], [e[0], e[1], e[2]], col, S.leaf, undefined, [0, 0, 1]); } }
  return k;
}

/** What the carved side needs to know, one map: red = paint, green = how deep it is cut, blue = marks of the knife */
function carving(w) {
  const h = Math.round((w * 161) / 218), c = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = c.getContext('2d', { willReadFrequently: true }), q = w / 218, n = w * h; g.lineJoin = 'round'; g.lineCap = 'round';
  const trace = (l) => { g.beginPath(); for (const r of l) { r.forEach((p, i) => { const e = r[(i + 1) % r.length], x = ((p[0] + e[0]) / 2) * q, y = ((p[1] + e[1]) / 2) * q; i ? g.quadraticCurveTo(p[0] * q, p[1] * q, x, y) : g.moveTo(x, y); }); g.quadraticCurveTo(r[0][0] * q, r[0][1] * q, ((r[0][0] + r[1][0]) / 2) * q, ((r[0][1] + r[1][1]) / 2) * q); g.closePath(); } }, read = () => { const d = g.getImageData(0, 0, w, h).data, o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = d[i * 4]; return o; }, clear = () => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; };
  const blur = (a, r) => { for (let k = 0; k < 2; k++) for (const [N, M, sx, sy] of [[h, w, 1, w], [w, h, w, 1]]) { const o = new Float32Array(n); for (let j = 0; j < N; j++) { let s = 0; const at = (i) => a[j * sy + Math.min(Math.max(i, 0), M - 1) * sx]; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < M; i++) { o[j * sy + i * sx] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } a = o; } return a; };
  clear(); for (const l of LETTERS) { trace(l); g.fill('evenodd'); } const paint = read(); for (const l of LETTERS) { trace(l); g.lineWidth = 3.4 * q; g.stroke(); } const cut = blur(read(), Math.max(1, Math.round(w / 420)));
  clear(); g.lineWidth = 0.55 * q; LETTERS.forEach((l, j) => { const X = l[0].map((p) => p[0]), Y = l[0].map((p) => p[1]), b = [Math.min(...X) - 4, Math.min(...Y) - 4, Math.max(...X) + 4, Math.max(...Y) + 4], r = (i) => (hash(j * 41 + i * 7) - 0.5) * 3.2; [[0, 1, 2, 1], [2, 1, 2, 3], [2, 3, 0, 3], [0, 3, 0, 1]].forEach(([a, c, d, e], i) => { g.globalAlpha = 0.35 + 0.5 * hash(j * 3 + i); g.beginPath(); g.moveTo((b[a] + r(i)) * q, (b[c] + r(i + 4)) * q); g.lineTo((b[d] + r(i + 8)) * q, (b[e] + r(i + 12)) * q); g.stroke(); }); }); g.globalAlpha = 1; const marks = blur(read(), 1), d = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { d[i * 4] = paint[i]; d[i * 4 + 1] = cut[i]; d[i * 4 + 2] = marks[i]; d[i * 4 + 3] = 255; } c.width = c.height = 1;
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return once(t);
}

const VS = KIT_VS.replace('vec3 p = position,', `vec3 p = position; if (int(aCol.a+.5) >= ${S.rope}) { float h = ${BEAM.z0}-p.z, g = min(.010+.011*length(uWind),.15), r = (.6+.4*sin(uTime*.41))*g; p.y += h*r*(.65*sin(uTime*5.2)+.35*sin(uTime*6.3+1.)); p.x += h*r*.25*sin(uTime*4.4+2.); } vec3`);
const FS = /* glsl */ `in vec3 vP, vN, vL; in vec2 vUv; flat in vec4 vC, vB, vE; out vec4 o; uniform sampler2D uCarve;
/** Grain that runs round the knots, cracks along it. q: across and along in metres; every face has half a metre of its own */
vec3 wood(vec3 c, vec2 q, float knots, float soft, out float relief){
  float f = floor(q.x/.5+.5), x = q.x-f*.5, w = 0., dark = 0., halo = 0.; for (int i = 0; i < 6; i++) { float k = floor(q.y/.19)+float(i%3)-1., s = float(i/3), r = hash2(vec2(k+s*37.,f*3.1+s)); if (r > knots) continue; vec2 e = hash22(vec2(k*1.7+s*11.,f+5.)); float z = .004+.011*hash2(vec2(f+s,k*2.3)); vec2 d = (vec2(x,q.y)-vec2((e.x-.5)*.15,(k+e.y)*.19))*vec2(1.,.6)/z; float l = length(d); dark = max(dark,smoothstep(1.1,.65,l)); halo += exp(-l*l*.22); w += d.x*z*exp(-l*.55)*.8; }
  float u = x-w+f*.37, a = noise(vec2(u*5.3,q.y*.21+f*.13)).g, b = noise(vec2(u*15.,q.y*.55)).b, e = noise(vec2(u*1.9+.3,q.y*.10+f*.31)).r, l = fract(u*42.+a*1.6), fw = fwidth(u*42.);
  c *= mix((.66+.68*a)*(.84+.32*b), .90+.20*a, soft); c *= mix(1., mix(.84,.92,soft)+mix(.26,.12,soft)*smoothstep(0.,.55,l)*smoothstep(1.,.8,l), 1.-smoothstep(.25,.8,fw)); float crack = smoothstep(.020,.004,abs(e-.47))*smoothstep(.45,.62,noise(vec2(u*3.,q.y*.4+f)).g); c = mix(c, c*vec3(.62,.50,.40), clamp(halo,0.,1.)*.55); c = mix(c, vec3(.045,.024,.012), dark*.80); c *= 1.-.78*crack*(1.-soft*.8); relief = a*.5+b*.3-crack*1.2-dark*.3; return c; }
void main(){ int m = int(vC.a+.5); vec3 n = normalize(vN), v = normalize(vP-uCam), alb = srgb(vC.rgb); if (dot(n,v) > 0.) n = -n; float d = length(uCam-vP), rough = .78, near = 1.-smoothstep(8.,30.,d), h = 0., ao = mix(groundAO(vP.xy),1.,.4)*mix(.6,1.,smoothstep(-.05,.45,vL.z+n.z*.3)), sun = sunShadow(vP,n);
  if (m == ${S.post}) { alb = wood(alb,vUv,.62,.1,h); alb *= mix(vec3(.62,.60,.58),vec3(1.),smoothstep(0.,.28,vL.z+.06*(noise(vP.xy*.9+vL.z).g-.5))); } // darker where the damp of the ground climbs
  else if (m == ${S.board}) alb = wood(alb,vUv,.16,.6,h);
  else if (m == ${S.end}) { vec2 q = vUv-vec2(floor(vUv.x+.5),0.)+vec2(.02,.05); float r = length(q)*150.+noise(q*2.).g*2.; alb *= (.80+.30*smoothstep(.1,.7,fract(r))*(1.-smoothstep(.3,.9,fwidth(r)))+.1*noise(q*9.).b); alb *= 1.-.6*smoothstep(.05,.02,abs(fract(atan(q.y,q.x)*.8+.1)-.5))*smoothstep(.01,.03,length(q)); }
  else if (m == ${S.face}) { // cut letters: paint in the groove, bare pale wood on its slopes, traces of the knife around
    vec2 e = vec2(1.)/vec2(textureSize(uCarve,0)), w = vec2(${(B.x1 - B.x0).toFixed(3)},${(B.z1 - B.z0).toFixed(3)}); vec3 t = texture(uCarve,vUv).rgb; vec2 q = vec2(20.25-vUv.y*w.y,vUv.x*w.x+3.); alb = wood(alb,q,.05,.85,h); h *= .25*(1.-t.r); float g = noise(vUv*vec2(1.3,1.)).g, s = noise(vUv*vec2(5.,4.)).b; alb = mix(alb, srgb(vec3(.93,.74,.55))*(.85+.3*s), smoothstep(.08,.6,t.g)*(1.-t.r)*.8); alb *= 1.-.30*t.b;
    alb = mix(alb, srgb(vec3(.585,.075,.125))*(.62+.55*g+.25*s), smoothstep(.35,.62,t.r)); rough = mix(rough,.5,t.r); vec2 G = vec2(texture(uCarve,vUv+vec2(e.x,0.)).g-texture(uCarve,vUv-vec2(e.x,0.)).g, texture(uCarve,vUv+vec2(0.,e.y)).g-texture(uCarve,vUv-vec2(0.,e.y)).g)*.0034/(2.*e*w); vec3 T = normalize(cross(vec3(0.,0.,1.),n)), Z = cross(n,T); n = normalize(n+(T*G.x-Z*G.y)*(1.-smoothstep(4.,16.,d))); ao *= 1.-.30*t.g; }
  else if (m == ${S.rope}) { float a = vUv.x*3.+vUv.y*62., s = abs(fract(a)-.5)*2., fw = fwidth(a); alb *= mix(1., .45+.72*smoothstep(0.,.7,s), 1.-smoothstep(.4,1.2,fw))*(.8+.4*noise(vec2(vUv.x*3.,vUv.y*9.)).b); rough = .95; }
  else if (m == ${S.soil}) { alb *= (.55+.9*noise(vUv*1.1).g)*(.75+.5*noise(vUv*4.).b); rough = .97; ao *= .72+.28*smoothstep(.09,.24,length(vUv)); }
  else if (m == ${S.stone}) alb *= .7+.6*noise(vL.xy*3.+vL.z).b; else if (m == ${S.leaf}) { alb *= mix(vec3(1.2,.98,.72),vec3(1.),uSummer)*(.45+.55*smoothstep(0.,.1,vL.z)); n = normalize(n+vec3(0.,0.,1.5)); }
  else if (m == ${S.steel}) rough = .45;
  if (near > 0. && m != ${S.soil} && m != ${S.stone}) { vec3 X = dFdx(vP), Y = dFdy(vP), r1 = cross(Y,n), r2 = cross(n,X); float D = dot(X,r1), k = m == ${S.post} ? .0014 : m == ${S.board} || m == ${S.face} ? .0006 : 0.; vec3 g = sign(D)*(dFdx(h)*r1+dFdy(h)*r2)*k; n = normalize(abs(D)*n-g*near); }
  alb *= 1.-.25*uWet; alb = snowy(alb,n.z*step(float(m),${S.rope}.5),vP.xy,rough); vec3 c = shade(alb,n,vP,rough,0.,ao,sun); if (m == ${S.leaf}) c += alb*uSunCol*sun*.12; o = vec4(fog(c,vP),soft_); }`;

export class LaneSign {
  constructor(e, ground) {
    this.e = e; const { x, y, a } = PLACE, z = ground(x, y), c = Math.cos(a), s = Math.sin(a), k = form((u, v) => ground(x + u * c - v * s, y + u * s + v * c) - z), blank = new THREE.DataTexture(new Uint8Array(4), 1, 1); blank.needsUpdate = true; this.at = [x, y, z]; this.u = { uCarve: { value: blank } }; const o = { side: THREE.DoubleSide };
    this.m = e.add(k.geo([x, y, z + 1.1, 1.8], new Float32Array([x, y, z, a]), new Float32Array(4)), material(VS, FS, this.u, o), { depth: plain(HEAD + VS, 'precision mediump float; out vec4 o; void main(){ o = vec4(1.); }', e.depthUniforms(), o), maps: [true, true, false], order: 2 });
  }
  /** off: in past years. The carving is drawn when somebody first comes near */
  update(w) { const D = Math.hypot(...this.at.map((v, i) => v - w.eye[i])), on = !this.off && D < reach(320, 700); this.e.show(this.m, on); if (on && D < 90 && !this.cut) { this.cut = true; this.u.uCarve.value.dispose(); this.u.uCarve.value = carving(tier.fine ? 1024 : 640); } }
}

