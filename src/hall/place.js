// The ground around the Public Service Hall and the bus parking beside it. The marks of the parking were measured on a photograph taken
// between its bays; its northern edge, its lamps and the ways in and out are assumed. The car park follows a satellite picture.
// Board metres: x along Khizanishvili street to the east, y to the north.
import { hash } from '../util.js';

/** Edge of the pavement of Vekua street, along which the parking ends */
export const EDGE = (y) => 313.6 + (y - 1026) * 0.3096;
/** The bays: middle of each, all driven from east to west; between them islands with a painted outline */
export const BAYS = [1057.5, 1051.1, 1044.7, 1038.3, 1031.9, 1025.5, 1019.1], ISLES = [1060.7, 1054.3, 1047.9, 1041.5, 1035.1, 1028.7, 1022.3, 1015.9];
export const TIP = 260.2, HALT = 261.55, END = (y) => EDGE(y) - 8.5;
const IN = [1042, 1060], OUT = [248.5, 259], WEST = 246.5, NORTH = 1066, SOUTH = 1012;
export const LOT = [[WEST, SOUTH + 2], [WEST + 2, SOUTH], [EDGE(SOUTH) - 2, SOUTH], [EDGE(SOUTH + 2), SOUTH + 2], [EDGE(NORTH - 2), NORTH - 2], [EDGE(NORTH) - 2.4, NORTH], [262, NORTH], [OUT[1] + 0.8, 1067.4], [OUT[1], 1069.6], [OUT[1], 1071.6], [OUT[0], 1071.6], [WEST, 1069.4]];
/** Over the pavements: from Vekua street into the parking, and out to Khizanishvili street */
const OVER = [[[EDGE(IN[0]) - 0.3, IN[0]], [EDGE(IN[0]) + 3.9, IN[0] - 1.2], [EDGE(IN[1]) + 2.9, IN[1] + 1.6], [EDGE(IN[1]) - 0.3, IN[1]]], [[OUT[0], 1071.4], [OUT[1], 1071.4], [OUT[1] + 1, 1076.75], [OUT[0] - 1, 1076.7]]];

/** The car park round the hall, the forecourt, the path along the high end wall, the lawns */
const CARPARK = [[156.4, 1034.6], [158.4, 1030], [166.4, 1030], [166.9, 1024.4], [209.4, 1024.4], [210.6, 1031.2], [218.4, 1023], [229.6, 1023], [235.6, 1030.6], [238.2, 1040], [238, 1060], [235.4, 1071.6], [233.2, 1073], [232.6, 1076.4], [219.4, 1076.4], [219.9, 1073], [224.9, 1061.6], [221.6, 1058], [205, 1045], [160, 1043.5]];
const X0 = 182.3, X1 = 197.8, PAVE = 1071.8, FORE = [[X0, PAVE], [X0, 1055], [X1, 1055], [X1, PAVE]], PATH = [[213.1, PAVE], [215.9, PAVE], [224.9, 1062.6], [223.2, 1060.4]];
const LAWNS = [[[151.6, PAVE], [148, 1066.5], [148.4, 1061], [152.6, 1047.5], [160, 1047.5], [160, 1055], [X0, 1055], [X0, PAVE]], [[X1, PAVE], [X1, 1055], [214, 1055], [223.2, 1060.4], [213.1, PAVE]], [[215.9, PAVE], [224.9, 1062.6], [219.9, 1072.6]]];
/** Kerb stones set along edges */
const KERBS = [
  [[152, PAVE], [X0, PAVE], [X0, 1058.4]], [[X1, 1059.2], [X1, PAVE], [213.1, PAVE]], [[215.9, PAVE], [219.8, 1072.6], [224.9, 1061.9]],
  [[166.4, 1030], [166.9, 1024.4], [209.4, 1024.4], [210.6, 1031.2], [218.4, 1023], [229.6, 1023], [235.6, 1030.6], [238.2, 1040], [238, 1060], [235.4, 1071.4]],
  [[EDGE(IN[0]) - 0.2, IN[0] - 0.4], [EDGE(SOUTH + 2), SOUTH + 2], [EDGE(SOUTH) - 2, SOUTH], [WEST + 2, SOUTH], [WEST, SOUTH + 2], [WEST, 1069.4], [OUT[0], 1071.6]], [[OUT[1], 1071.6], [OUT[1], 1069.6], [OUT[1] + 0.8, 1067.4], [262, NORTH], [EDGE(NORTH) - 2.4, NORTH], [EDGE(NORTH - 2), NORTH - 2], [EDGE(IN[1]) - 0.2, IN[1] + 0.4]],
];

const RAD = Math.PI / 180;
/** Cars at the hall, laid out as in the satellite picture: x, y, heading. They are made up, like all parked cars here */
export const CARS = [
  ...[168.6, 171.4, 174.3, 180.1, 183, 185.8, 188.7, 191.6, 197.4, 200.3, 203.2, 206].map((x, i) => [x, 1026.9 + (hash(i * 7) - 0.5) * 0.7, 90 + (hash(i * 3) - 0.5) * 5]), ...[185.2, 190.6, 196, 202.4].map((x, i) => [x, 1036.9, (hash(i + 5) - 0.5) * 4]),
  ...[[216.4, 1036.2], [221, 1038.3], [223.9, 1039.7], [226.6, 1041.2]].map(([x, y]) => [x, y, 116]), ...[1036.2, 1039.4, 1042.3, 1048.3, 1051.2, 1055.6, 1058.6, 1064.6].map((y, i) => [235.1 - (y > 1060 ? 0.6 : 0), y, (hash(i * 9) - 0.5) * 6]), ...[219.4, 223, 226].map((x) => [x, 1026, 97]),
  [207.6, 1041.4, 129], [211, 1044.3, 129], [214.2, 1047.4, 129], [221.4, 1055.4, 129],
].map(([x, y, a]) => [x, y, a * RAD]);

const inside = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [ax, ay] = R[i], [bx, by] = R[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) c = !c; } return c; };
/** Is a place on the bus parking? `m` metres of tolerance to the west, where vehicles wait to leave */
export const onLot = (x, y, m = 0) => y > SOUTH - m && y < NORTH && x > WEST - m && x < EDGE(y) - 3;
/** Places for buses in the bays, by the front bumper: 14 m from one to the next */
export const BERTHS = BAYS.flatMap((y, b) => { const o = []; for (let x = HALT + 1; x + 13 < END(y); x += 14) o.push({ x, y, b, id: `${b}.${o.length}` }); return o; });
/** The free place nearest to where a standing vehicle reports itself. taken: ids of places in use */
export function berth(x, y, taken) { let best = null, d = 1e9; for (const q of BERTHS) { if (taken.has(q.id)) continue; const r = Math.hypot(q.x - x, q.y - y); if (r < d) { d = r; best = q; } } return best; }

/** Letters as strokes in a box one wide and one high; the words stand upright for someone who drives west into the bay */
const arc = (cx, cy, rx, ry, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + ((b - a) * i) / n) * RAD; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
const GLYPH = {
  B: [[[0, 0.06], [0, 0.94]], [[0.1, 1], [0.5, 1], ...arc(0.55, 0.76, 0.38, 0.24, 90, -90), [0.1, 0.52]], [[0.1, 0.52], [0.55, 0.52], ...arc(0.6, 0.26, 0.4, 0.26, 90, -90), [0.1, 0]]],
  U: [[[0, 1], [0, 0.36], ...arc(0.5, 0.36, 0.5, 0.36, 180, 360, 14), [1, 1]]], T: [[[0, 1], [1, 1]], [[0.5, 0.9], [0.5, 0]]],
  S: [[...arc(0.5, 0.76, 0.47, 0.24, 20, 180), ...arc(0.5, 0.76, 0.47, 0.25, 180, 262, 5), ...arc(0.5, 0.26, 0.5, 0.26, 82, -10, 7), ...arc(0.5, 0.26, 0.5, 0.26, -10, -160)]],
  O: [arc(0.5, 0.5, 0.5, 0.5, 80, -80, 14), arc(0.5, 0.5, 0.5, 0.5, 100, 260, 14)], P: [[[0, 0], [0, 0.94]], [[0.1, 1], [0.55, 1], ...arc(0.58, 0.73, 0.42, 0.27, 90, -90), [0.1, 0.46]]],
};
/** x: top edge of the word, y: its middle, h: height of the letters, w: width of one, s: from letter to letter */
const word = (t, x, y, h, w, s) => [...t].flatMap((c, i) => GLYPH[c].map((L) => L.map(([a, b]) => [x + (1 - b) * h, y + (i - (t.length - 1) / 2) * s - w / 2 + a * w])));

/** Yellow paint: lines round the islands, bars across the bays, words. [{ pts, w }] */
export function marks() {
  const o = [], r = 0.9; for (const y of ISLES) { const a = TIP + r, b = END(y) - r; o.push({ pts: [...arc(a, y, r, r, 90, 270, 14), ...arc(b, y, r, r, -90, 90, 14), [a, y + r]], w: 0.19 }); }
  for (const y of BAYS) { o.push({ pts: [[HALT, y - 2.22], [HALT, y + 2.22]], w: 0.58, flat: true }); for (const x of [263.75, END(y) - 9.4]) for (const pts of [...word('BUS', x, y, 1.72, 0.9, 1.22), ...word('STOP', x + 2.3, y, 1.72, 0.68, 0.92)]) o.push({ pts, w: 0.17 }); }
  return o;
}
/** Ground to lay down, in order: { ring, col, kind }. kind: 1 the parking, 2 the car park, 3 the forecourt, 0 grass */
export const SURFACES = [...LAWNS.map((ring) => ({ ring, col: '#68743f', kind: 0 })), { ring: CARPARK, col: '#aaa59a', kind: 2 }, { ring: PATH, col: '#b3aea2', kind: 2 }, { ring: FORE, col: '#8d8a84', kind: 3 }, { ring: LOT, col: '#acaaa4', kind: 1 }, ...OVER.map((ring) => ({ ring, col: '#a7a59f', kind: 1 }))];
/** Concrete poured in slabs: joints with the pale streaks beside them, brushed bays, stains. Alpha .465 tells the ground shader that it is cast */
export const CAST_FS = /* glsl */ `in vec4 vC; in vec2 vP; layout(location=0) out vec4 o; void main(){ int k = int(vC.a+.5); vec4 a = texture(uNoise,vP*.047), b = texture(uNoise,vP*.19+.3), f = texture(uNoise,vP*.83+.6);
  vec2 S = k == 1 ? vec2(5.15,4.95) : k == 2 ? vec2(6.,5.) : vec2(3.9,4.2), O = k == 1 ? vec2(261.4,1048.2) : k == 2 ? vec2(238.,1060.) : vec2(${X0},${PAVE}), q = (vP-O)/S, c_ = floor(q+.5), e = abs(q-c_)*S, id = floor(q); float h = fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), n = min(e.x,e.y);
  vec3 c = vC.rgb*(.92+.13*h)*(.93+.14*a.g)*(.96+.08*b.b); float joint = 1.-smoothstep(.012,.05,n), side = e.x < e.y ? vP.y : vP.x, along = texture(uNoise,vec2(side*.23,floor(dot(c_,vec2(3.,7.)))*.137)).g;
  if (k == 1) { float w = .07+.26*smoothstep(.35,.7,along), pale = (1.-smoothstep(w*.4,w,n+(f.r-.5)*.12))*smoothstep(.15,.45,along+.15); c = mix(c, vec3(.86,.85,.82), pale*.55); float y = abs(mod(vP.y-${BAYS[1]},6.4)-3.2)-2.2; if (vP.x > ${TIP + 1}) c *= 1.-.10*smoothstep(.55,.0,abs(y))*smoothstep(.35,.62,b.g); float spot = smoothstep(.72,.80,f.g)*smoothstep(.55,.7,b.r); c *= 1.-.16*spot; }
  else { float wet = smoothstep(.30,.80,a.b*.6+b.g*.4), oil = smoothstep(.55,.95,b.r)*smoothstep(.4,.8,f.g); c *= 1.-(k == 3 ? .20 : .12)*wet; c *= 1.-.16*oil; }
  c *= 1.-(k == 1 ? .20 : .32)*joint; o = vec4(c,.465); }`;

/** Openings in the kerb of the street: where cars and buses drive over the pavement */
const GAPS = [[219.6, 1074, 232.4, 1079], [OUT[0] - 0.9, 1074, OUT[1] + 0.9, 1079], [316, IN[0] - 0.8, 331, IN[1] + 1.2]];
function open(st) {
  const B = st.bin, xy = [], n = [], k = [], add = (L, q) => { if (L.length > 1) { xy.push(...L.flat()); n.push(L.length); k.push(q); } };
  for (let i = 0, v = 0; i < B.l_k.length; v += B.l_n[i++]) {
    let L = Array.from({ length: B.l_n[i] }, (_, j) => [st.l_xy[(v + j) * 2], st.l_xy[(v + j) * 2 + 1]]); if (B.l_k[i] !== 0) { add(L, B.l_k[i]); continue; }
    let now = [L[0]]; for (let j = 1; j < L.length; j++) { // the parts of each stretch that lie outside the openings
      const a = L[j - 1], b = L[j], d = [b[0] - a[0], b[1] - a[1]], at = (t) => [a[0] + d[0] * t, a[1] + d[1] * t]; let cut = null;
      for (const g of GAPS) { let t0 = 0, t1 = 1; for (const e of [0, 1]) { if (Math.abs(d[e]) < 1e-6) { if (a[e] < g[e] || a[e] > g[e + 2]) t1 = -1; continue; } const p = (g[e] - a[e]) / d[e], q = (g[e + 2] - a[e]) / d[e]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t1 - t0 > 1e-6) cut = [t0, t1]; }
      if (!cut) { now.push(b); continue; } if (cut[0] > 0) now.push(at(cut[0])); add(now, 0); now = [at(cut[1])]; if (cut[1] < 1) now.push(b);
    } add(now, 0);
  }
  st.l_xy = Float32Array.from(xy); B.l_n = Uint16Array.from(n); B.l_k = Uint8Array.from(k);
}
/** Takes the old guesses for this corner out of the street data and puts in what is there */
export function settle(st) {
  const B = st.bin, ours = (x, y, m = 0) => onLot(x, y, m) || (x > 156 && x < 239 && y > 1022 && y < PAVE), join = (a, b) => { const o = new a.constructor(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
  for (let i = 0; i < B.v_k.length; i++) if (ours(st.v_xy[i * 2], st.v_xy[i * 2 + 1], 1.5)) B.v_h[i] = 0;
  const keep = Array.from(st.c_a.keys()).filter((i) => !(st.c_xy[i * 2] > 156 && st.c_xy[i * 2] < 262 && st.c_xy[i * 2 + 1] > 1010 && st.c_xy[i * 2 + 1] < 1076)); st.c_xy = Float32Array.from([...keep.flatMap((i) => [st.c_xy[i * 2], st.c_xy[i * 2 + 1]]), ...CARS.flatMap((c) => [c[0], c[1]])]); st.c_a = Float32Array.from([...keep.map((i) => st.c_a[i]), ...CARS.map((c) => c[2])]);
  // plot walls that stood where cars now drive in
  for (let i = 0, v = 0; i < B.w_k.length; v += B.w_n[i++]) if (ours(st.w_xy[v * 2], st.w_xy[v * 2 + 1])) for (let k = v; k < v + B.w_n[i]; k++) { st.w_xy[k * 2] = -999; st.w_xy[k * 2 + 1] = -1759; }
  // lamps out of the way of cars, new ones round the parking; no posts in the middle of the street where buses turn in and out
  const lamp = st.furn.indexOf('lamp'), post = st.furn.indexOf('bollard'), put = (i, x, y, a) => { st.f_xy[i * 2] = x; st.f_xy[i * 2 + 1] = y; st.f_a[i] = a; }, gone = new Set();
  for (let i = 0; i < B.f_k.length; i++) {
    const x = st.f_xy[i * 2], y = st.f_xy[i * 2 + 1]; if (B.f_k[i] === lamp && ours(x, y)) x > 215 ? put(i, 238.9, 1053, Math.PI) : put(i, 210.4, 1024, Math.PI / 2); else if (B.f_k[i] === lamp && x > 320 && x < 327 && y > 1042 && y < 1060) put(i, EDGE(1062.6) + 0.5, 1062.6, 5.98);
    else if (B.f_k[i] === post && ((x > 318 && x < 332 && y > 1040 && y < 1060) || (y > 1078 && y < 1082 && x > 246 && x < 261))) gone.add(i);
  }
  const more = [[WEST - 0.5, 1027, 0], [WEST - 0.5, 1050, 0], [276, NORTH + 0.7, 4.71], [301, NORTH + 0.7, 4.71], [268, SOUTH - 0.7, 1.57], [293, SOUTH - 0.7, 1.57]], left = Array.from(B.f_k.keys()).filter((i) => !gone.has(i));
  st.f_xy = Float32Array.from([...left.flatMap((i) => [st.f_xy[i * 2], st.f_xy[i * 2 + 1]]), ...more.flatMap((m) => [m[0], m[1]])]); st.f_a = Float32Array.from([...left.map((i) => st.f_a[i]), ...more.map((m) => m[2])]); B.f_k = B.f_k.constructor.from([...left.map((i) => B.f_k[i]), ...more.map(() => lamp)]); B.f_h = B.f_h.constructor.from([...left.map((i) => B.f_h[i]), ...more.map(() => 95)]);
  open(st); st.l_xy = join(st.l_xy, KERBS.flat(2)); B.l_n = join(B.l_n, KERBS.map((k) => k.length)); B.l_k = join(B.l_k, KERBS.map(() => 0)); return st;
}
