// Road signs of Khizanishvili and Vekua streets, where drivers see them: on wires across the street before each junction, on the poles of the lamps and of the
// traffic lights, on posts of their own; and three large billboards. Read off street photographs of June 2024 (KartaView, CC BY-SA 4.0): what each sign says,
// its place (from two to fifteen photographs each) and its height. Assumed: the far ends of the wires, which trees hide on the photographs, the back of the
// signs and the pictures on the billboards, which are made up. North of the metro and on the side streets no photograph was looked through, so none stand there.
import { opener } from './parts.js';
import { S } from './kit.js';
import { CREST, EAST, FUN, SKY, WHITE } from './sheet.js';

const BLUE = '#1f5fae', WHITE_ = '#e9ecee', BLACK = '#1b1d1f', RED = '#c22f33', AMBER = '#e3a21d', GREY = '#8d9397', POLE = '#1a1c1d', WIRE = '#33373a', ORANGE = '#e8953a', SKY_ = '#2f86c9';
/** The layers of a sign, one before the other, so that none lies in the plane of the next */
const FACE = 0.02, STEP = 0.012;
const ring = (r, n = 20, x = 0, z = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos((i * 2 * Math.PI) / n) * r, z + Math.sin((i * 2 * Math.PI) / n) * r]);
/** Drawing on a sign whose middle is at x, z of the axes: flat pieces, layer by layer */
class Face {
  constructor(k, x, z) { this.k = k; this.x = x; this.z = z; }
  put(P, col, layer = 1) { this.k.poly(P.map(([a, b]) => [this.x + a, this.z + b]), -FACE - layer * STEP, col, S.plain); return this; }
  /** The sheet of metal itself */
  sheet(P, col) { this.k.plate(P.map(([a, b]) => [this.x + a, this.z + b]), 0, FACE, col, S.plain); return this.back(P); }
  back(P) { this.k.poly(P.map(([a, b]) => [this.x + a, this.z + b]), 0.004, GREY, S.metal); return this; }
  bar(a, b, w, col, layer = 1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / L) * w * 0.5, ((b[0] - a[0]) / L) * w * 0.5]; return this.put([[a[0] + n[0], a[1] + n[1]], [a[0] - n[0], a[1] - n[1]], [b[0] - n[0], b[1] - n[1]], [b[0] + n[0], b[1] + n[1]]], col, layer); }
  line(P, w, col, layer = 1) { for (let i = 0; i + 1 < P.length; i++) this.bar(P[i], P[i + 1], w, col, layer); return this; }
  /** Arrow from a to b with a head h long */
  arrow(a, b, w, h, col, layer = 1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], c = [b[0] - d[0] * h, b[1] - d[1] * h], s = h * 0.62; this.bar(a, [c[0] + d[0] * 0.01, c[1] + d[1] * 0.01], w, col, layer); return this.put([[c[0] - d[1] * s, c[1] + d[0] * s], [c[0] + d[1] * s, c[1] - d[0] * s], b], col, layer); }
  /** Broken line between two lanes */
  dashes(x, z0, z1, n) { const h = (z1 - z0) / (n * 2 - 1); for (let i = 0; i < n; i++) this.put([[x - 0.015, z0 + i * 2 * h], [x + 0.015, z0 + i * 2 * h], [x + 0.015, z0 + (i * 2 + 1) * h], [x - 0.015, z0 + (i * 2 + 1) * h]], WHITE_, 2); return this; }
}
const square = (a, b = a, c = 0.03) => [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]];
/** Digits as a sign writer paints them, in a field 1 wide and 2 high about the middle */
const DIGITS = { 5: [[[0.42, 0.9], [-0.36, 0.9], [-0.42, 0.12], [0, 0.26], [0.36, 0.08], [0.46, -0.32], [0.34, -0.74], [0, -0.92], [-0.44, -0.74]]], 0: [[[0, 0.92], [0.34, 0.68], [0.46, 0], [0.34, -0.68], [0, -0.92], [-0.34, -0.68], [-0.46, 0], [-0.34, 0.68], [0, 0.92]]] };
const number = (f, t, size, layer) => { const w = size * 1.18; [...t].forEach((c, i) => { const x = (i - (t.length - 1) / 2) * w; for (const L of DIGITS[c]) f.line(L.map(([a, b]) => [x + a * size, b * size]), size * 0.33, BLACK, layer); }); return f; };
const lane = (f) => f.sheet(square(0.33), WHITE_).put(square(0.315, 0.315, 0.028), BLUE), W = 0.062, H = 0.15;
const disc = (f, col, rim = WHITE_) => f.sheet(ring(0.32), rim).put(ring(0.3), col), ban = (f) => f.sheet(ring(0.32), RED).put(ring(0.245), WHITE_);
/** What stands on the signs; each draws one with its middle at x, z */
const KIND = {
  up: (f) => lane(f).arrow([0, -0.25], [0, 0.25], W, H, WHITE_, 2).dashes(-0.21, -0.26, 0.24, 5).dashes(0.21, -0.26, 0.24, 5),
  upleft: (f) => { lane(f).arrow([0.07, -0.25], [0.07, 0.25], W, H, WHITE_, 2).line([[0.07, -0.2], [0.07, -0.02], [-0.06, -0.02]], W, WHITE_, 2).arrow([0, -0.02], [-0.22, -0.02], W, H * 0.9, WHITE_, 2); f.dashes(0.23, -0.26, 0.24, 5); f.dashes(-0.21, -0.27, -0.13, 2); },
  upright: (f) => { lane(f).arrow([-0.07, -0.25], [-0.07, 0.25], W, H, WHITE_, 2).arrow([-0.07, -0.02], [0.22, -0.02], W, H * 0.9, WHITE_, 2); f.dashes(-0.23, -0.26, 0.24, 5); f.dashes(0.21, -0.27, -0.13, 2); },
  right: (f) => { lane(f).line([[-0.06, -0.25], [-0.06, 0.08]], W, WHITE_, 2).arrow([-0.09, 0.08], [0.23, 0.08], W, H, WHITE_, 2); f.dashes(-0.22, -0.26, 0.24, 5); f.dashes(0.14, -0.27, -0.09, 2); },
  /** One lane towards the driver for buses, one ahead */
  bus: (f) => { lane(f).bar([0.0, -0.27], [0.0, 0.27], 0.022, WHITE_, 2).arrow([0.16, -0.24], [0.16, 0.25], 0.055, 0.14, WHITE_, 2).arrow([-0.16, 0.0], [-0.16, -0.25], 0.055, 0.13, WHITE_, 2).put([[-0.27, 0.06], [-0.05, 0.06], [-0.05, 0.25], [-0.27, 0.25]], WHITE_, 2).put([[-0.245, 0.14], [-0.075, 0.14], [-0.075, 0.21], [-0.245, 0.21]], BLUE, 3); for (const x of [-0.22, -0.1]) f.put(ring(0.028, 8, x, 0.055), WHITE_, 2); },
  cycle: (f) => { disc(f, BLUE); for (const x of [-0.115, 0.115]) f.line(ring(0.075, 10, x, -0.06).concat([[x + 0.075, -0.06]]), 0.022, WHITE_, 2); f.line([[-0.115, -0.06], [-0.05, 0.07], [0.07, 0.07], [0.0, -0.06], [-0.115, -0.06]], 0.022, WHITE_, 2).line([[0.0, -0.06], [-0.065, 0.11]], 0.022, WHITE_, 2).line([[0.115, -0.06], [0.055, 0.12], [0.1, 0.13]], 0.022, WHITE_, 2).bar([-0.1, 0.112], [-0.03, 0.112], 0.022, WHITE_, 2); },
  /** The plate under it: this lane */
  below: (f) => f.sheet(square(0.27, 0.14, 0.02), BLACK).put(square(0.255, 0.125, 0.02), WHITE_).put([[-0.13, 0.05], [0, -0.09], [0.13, 0.05]], BLACK, 2).put([[-0.045, 0.045], [0.045, 0.045], [0.045, 0.1], [-0.045, 0.1]], BLACK, 2),
  main: (f) => { const D = (r) => [[0, -r], [r, 0], [0, r], [-r, 0]]; f.sheet(D(0.42), BLACK).put(D(0.4), WHITE_).put(D(0.27), AMBER, 2); },
  fifty: (f) => number(ban(f), '50', 0.135, 3),
  /** White and yellow signs that say a camera watches; their words as bars */
  eye: (f) => {
    f.sheet(square(0.3, 0.43), BLUE).put(square(0.283, 0.413), WHITE_).put([[-0.236, 0.134], [0.079, 0.29], [0.186, 0.287], [0.193, 0.203], [-0.036, 0.075], [-0.093, 0.15]], BLUE, 2).put([[-0.236, 0.125], [-0.19, 0.14], [-0.185, 0.045]], BLUE, 2).put([[-0.179, 0.133], [-0.093, 0.138], [-0.043, 0.062], [-0.043, 0.0], [-0.143, -0.004]], BLUE, 2).put([[-0.145, 0.1], [-0.1, 0.1], [-0.078, 0.035], [-0.125, 0.035]], WHITE_, 3).put([[-0.029, 0.036], [-0.022, 0.0], [0.19, 0.125], [0.19, 0.16]], BLUE, 2);
    f.put([[-0.007, -0.03], [0.093, -0.13], [0.1, -0.165], [0.186, -0.165], [0.186, -0.09], [0.11, -0.075], [0.05, -0.015]], BLUE, 2).put([[0.107, -0.012], [0.13, -0.055], [0.186, -0.06], [0.186, -0.005]], BLUE, 2); for (const [x0, x1, z] of [[-0.23, -0.05, -0.235], [-0.02, 0.23, -0.235], [-0.23, -0.09, -0.32], [-0.06, 0.23, -0.32]]) f.bar([x0, z], [x1, z], 0.042, BLUE, 2);
  },
  watch: (f) => {
    f.sheet(square(0.3, 0.46), WHITE_).put([[-0.3, 0.273], [0.3, 0.273], [0.3, 0.43], [0.27, 0.46], [-0.27, 0.46], [-0.3, 0.43]], ORANGE).put([[-0.27, -0.46], [0.27, -0.46], [0.3, -0.43], [0.3, -0.328], [-0.3, -0.328], [-0.3, -0.43]], ORANGE).put([[-0.3, -0.328], [0.3, -0.328], [0.3, -0.176], [-0.3, -0.176]], BLACK).put(ring(0.1, 14, 0.15, 0.27), WHITE_, 2).put(ring(0.086, 14, 0.15, 0.27), SKY_, 3);
    f.put([[-0.245, 0.21], [-0.23, 0.14], [-0.105, -0.02], [-0.085, 0.095], [0.107, 0.072], [0.112, 0.13], [-0.165, 0.224]], SKY_).put([[-0.065, 0.06], [-0.06, -0.022], [0.04, -0.03], [0.062, 0.052]], SKY_).put(ring(0.022, 8, 0, 0.017), WHITE_, 2).put([[-0.28, 0.024], [-0.272, -0.12], [-0.245, -0.067], [-0.072, -0.11], [-0.072, -0.035], [-0.245, -0.008]], SKY_);
    for (const [x0, x1, z, w, c] of [[-0.24, 0.26, -0.215, 0.03, ORANGE], [0.03, 0.26, -0.285, 0.045, ORANGE], [0.06, 0.26, -0.368, 0.022, BLACK], [0.06, 0.26, -0.42, 0.04, BLACK]]) f.bar([x0, z], [x1, z], w, c, 2);
  },
  ahead: (f) => disc(f, BLUE).arrow([0, -0.22], [0, 0.23], W, H, WHITE_, 2), turns: (f) => disc(f, BLUE).arrow([-0.06, -0.21], [-0.06, 0.22], W, H, WHITE_, 2).arrow([-0.06, -0.05], [0.2, -0.05], W, H * 0.85, WHITE_, 2),
  fork: (f) => disc(f, BLUE).arrow([-0.03, 0.15], [-0.23, -0.1], 0.055, 0.12, WHITE_, 2).arrow([0.03, 0.15], [0.23, -0.1], 0.055, 0.12, WHITE_, 2), pass: (f) => disc(f, BLUE).arrow([0.17, 0.17], [-0.17, -0.17], W, H * 1.15, WHITE_, 2),
  nostop: (f) => { disc(f, RED, RED).put(ring(0.235), BLUE, 2); f.bar([-0.18, -0.18], [0.18, 0.18], 0.05, RED, 3).bar([-0.18, 0.18], [0.18, -0.18], 0.05, RED, 3); },
  noleft: (f) => { ban(f).line([[0.08, -0.15], [0.08, 0.06], [-0.02, 0.06]], 0.055, BLACK, 2).arrow([0, 0.06], [-0.17, 0.06], 0.055, 0.12, BLACK, 2).bar([-0.19, 0.19], [0.19, -0.19], 0.05, RED, 3); },
  /** Stripes that point up, and stripes that lean to the left */
  chevron: (f) => { f.sheet(square(0.24, 0.56, 0.01), WHITE_); for (let i = -1; i < 2; i++) { const z = i * 0.37; f.put([[-0.24, z - 0.17], [0, z + 0.0], [0.24, z - 0.17], [0.24, z - 0.0], [0, z + 0.17], [-0.24, z - 0.0]], RED); } },
  lean: (f) => { f.sheet(square(0.24, 0.6, 0.01), WHITE_); for (let i = -2; i < 2; i++) { const z = i * 0.29 + 0.08; f.put([[-0.24, z - 0.12], [0.24, z + 0.08], [0.24, z + 0.22], [-0.24, z + 0.02]], RED); } },
  goods: (f) => { lane(f).line([[-0.11, -0.02], [-0.11, 0.24], [0.02, 0.24], [0.07, 0.2], [0.07, 0.13], [0.02, 0.09], [-0.11, 0.09]], 0.055, WHITE_, 2).put([[-0.22, -0.2], [0.06, -0.2], [0.06, -0.08], [-0.22, -0.08]], WHITE_, 2).put([[0.08, -0.2], [0.21, -0.2], [0.21, -0.14], [0.17, -0.1], [0.08, -0.1]], WHITE_, 2); for (const x of [-0.14, 0.13]) f.put(ring(0.034, 8, x, -0.21), WHITE_, 2); },
  wheelchair: (f) => { lane(f).put(ring(0.045, 8, -0.05, 0.21), WHITE_, 2).line([[-0.05, 0.14], [-0.04, -0.03], [0.1, -0.03], [0.16, -0.18]], 0.05, WHITE_, 2).line([[-0.05, 0.07], [0.07, 0.07]], 0.04, WHITE_, 2).line([[-0.09, 0.03], [-0.16, -0.06], [-0.13, -0.18], [-0.02, -0.22], [0.07, -0.14]], 0.035, WHITE_, 2); },
  /** Steel case on the mast of a traffic light */
  case: (f) => f.k.box(f.x - 0.2, -0.24, f.z - 0.34, f.x + 0.2, 0, f.z + 0.34, '#d5d9da', S.metal),
  /** Give way; people cross here; one lane turns left, lorries and vans turn right */
  yield: (f) => f.sheet([[0, -0.42], [0.44, 0.34], [-0.44, 0.34]], RED).put([[0, -0.27], [0.32, 0.27], [-0.32, 0.27]], WHITE_, 2),
  zebra: (f) => { lane(f).put([[-0.26, -0.22], [0.26, -0.22], [0, 0.25]], WHITE_, 2).put(ring(0.032, 8, 0.0, 0.1), BLACK, 3).line([[0.0, 0.06], [-0.01, -0.05], [-0.07, -0.16]], 0.04, BLACK, 3).line([[-0.01, -0.05], [0.06, -0.16]], 0.04, BLACK, 3).line([[-0.06, -0.01], [0.0, 0.05], [0.06, -0.02]], 0.028, BLACK, 3); },
  sides: (f) => { f.sheet(square(0.33, 0.29), WHITE_).put(square(0.315, 0.275, 0.028), BLUE).bar([-0.29, 0], [0.29, 0], 0.02, WHITE_, 2).arrow([0.24, 0.14], [-0.25, 0.14], 0.05, 0.12, WHITE_, 2).arrow([0.02, -0.14], [0.26, -0.14], 0.05, 0.12, WHITE_, 2).put([[-0.26, -0.2], [-0.02, -0.2], [-0.02, -0.12], [-0.07, -0.07], [-0.26, -0.07]], WHITE_, 2); for (const x of [-0.2, -0.08]) f.put(ring(0.03, 8, x, -0.21), WHITE_, 3); },
  small: (f) => { f.sheet(square(0.27, 0.15, 0.02), WHITE_); for (const z of [-0.06, 0.0, 0.06]) f.put([[-0.2, z - 0.012], [0.2, z - 0.012], [0.2, z + 0.012], [-0.2, z + 0.012]], GREY); },
};

/** Heading of the driver who reads them: north on Vekua street, south on Khizanishvili street */
const N = 0, E_ = Math.PI;
/** Signs on wires across the street: [heading, [[sign, x, y, height]...] from left to right, left end, right end]; an end: [x, y, height of the upper wire, own pole] */
const SPANS = {
  vekuaSouth: [[-0.33, [['bus', -34.2, -1437.3, 5.9], ['up', -30.8, -1438.4, 5.8], ['upright', -28, -1439.3, 5.9], ['right', -25.5, -1440.1, 6.2], ['main', -22.4, -1441.2, 6.8]], [-38.4, -1435.8, 7.1, 1], [-20.2, -1442, 7.5, 1]],
    [N, [['bus', -20.2, -1351.2, 5.6], ['up', -16.2, -1351.2, 5.4], ['up', -13.7, -1351.2, 5.6], ['cycle', -11.5, -1351.2, 5.8], ['main', -10.55, -1351.2, 6.1]], [-24.6, -1351.3, 7, 1], [-9.8, -1351.3, 7.1]],
    [N, [['bus', -19.2, -1293.2, 5.4], ['cycle', -10.95, -1293.2, 5.6], ['main', -10.05, -1293.2, 5.9]], [-22.2, -1293.3, 7, 1], [-9.5, -1293.2, 7]]],
  vekuaNorth: [[N, [['bus', -16.3, -990.5, 5.5], ['up', -12.2, -990.5, 5.3], ['upright', -8.9, -990.5, 5.4], ['cycle', -7.55, -990.5, 5.7], ['main', -6.75, -990.5, 6]], [-19.6, -990.6, 7, 1], [-6.2, -990.5, 7]],
    [N, [['upleft', -12.5, -823, 6.1], ['up', -9.2, -823, 5.9]], [-17.3, -823.1, 7, 1], [-5.1, -823, 7]], [N, [['bus', -15.5, -753, 5.6], ['up', -11.8, -753, 5.3], ['upright', -8.8, -753, 5.4], ['main', -5.5, -753, 6]], [-18.6, -753.1, 7, 1], [-4.7, -753, 7]]],
  vekuaTop: [[N, [['upleft', -7.7, -576.6, 6.1], ['up', -3.7, -576.6, 5.8], ['cycle', -2.5, -576.6, 5.9], ['main', -1.6, -576.6, 6.2]], [-14.6, -576.7, 7.1, 1], [-1, -576.7, 7.1]], [N, [['bus', -12.4, -514.6, 6]], [-15.4, -514.7, 7, 1], [-0.6, -514.6, 7]],
    [N, [['upleft', -4.5, -281.3, 5.9], ['up', -1.7, -281.3, 5.7], ['cycle', 0.75, -281.3, 5.8, 1], ['main', 1.65, -281.3, 6]], [-11.4, -281.4, 7, 1], [2.4, -281.3, 7]], [-0.37, [['bus', 13.7, -199.7, 5.7], ['up', 16.8, -200.9, 5.3], ['upright', 19.6, -202, 5.3], ['main', 22.5, -203.1, 5.6]], [10.6, -198.5, 7, 1], [25.3, -204.2, 7, 1]]],
  khizSouth: [[E_, [['bus', -126.4, -1455.8, 5.7], ['up', -129.3, -1457.2, 5.6], ['up', -132.2, -1458.3, 5.6], ['main', -135.4, -1459, 6]], [-123.9, -1452.2, 7], [-136.6, -1459, 7]], [E_, [['up', -126.4, -1351.5, 5.8], ['upright', -130.3, -1351.5, 5.7], ['cycle', -132.65, -1351.5, 5.9], ['main', -133.5, -1351.5, 6.2]], [-121.6, -1347.1, 7.1], [-134.4, -1351.5, 7, 1]],
    [E_, [['upleft', -125.2, -1141, 5.6], ['upright', -127.5, -1141, 5.6]], [-119.1, -1140, 7], [-132, -1141, 5.62]], [E_, [['bus', -123.7, -1295.3, 5.5], ['up', -127.2, -1295.3, 5.4], ['up', -130.3, -1295.3, 5.5], ['cycle', -132.3, -1295.3, 5.8], ['main', -133.2, -1295.3, 6.1]], [-120.8, -1295.4, 7, 1], [-134, -1295.4, 7.1, 1]]],
  khizMid: [[E_, [['bus', -120.2, -1050.7, 5.8]], [-117.6, -1051.4, 7], [-130.6, -1047.1, 7]], [E_, [['upleft', -122.7, -960.4, 5.7], ['up', -125.9, -960.4, 5.6], ['cycle', -127.65, -960.4, 5.8], ['main', -128.5, -960.4, 6.1]], [-117.2, -960.6, 7, 1], [-129.2, -957.1, 7.1]],
    [E_, [['up', -119.3, -736.4, 5.6], ['up', -122.3, -736.4, 5.6], ['cycle', -124.9, -736.4, 5.8], ['main', -125.8, -736.4, 6.1]], [-114.6, -736.5, 7, 1], [-126.5, -736.5, 7]]],
  khizNorth: [[E_, [['up', -119.4, -640, 5.4], ['upright', -122.1, -640, 5.3], ['cycle', -124.2, -640, 5.6], ['main', -125, -640, 5.9]], [-113.8, -640.2, 7, 1], [-125.6, -640, 7]], [E_, [['upleft', -118.1, -520.1, 5.8], ['up', -121.1, -520.1, 6], ['cycle', -123, -520.1, 6], ['main', -123.75, -520.1, 6.4]], [-112.4, -520.2, 7.1, 1], [-124.4, -520, 7.2]]],
  khizTop: [[2.5, [['bus', -98.7, -205.5, 5], ['upleft', -101.7, -203.1, 4.5], ['up', -103.9, -201.6, 4.4], ['cycle', -106, -200, 4.2], ['main', -106.6, -199.55, 4.25]], [-95.5, -207.9, 7, 1], [-111.8, -199.9, 3.7, 1]],
    [2.56, [['up', -61.65, -115.15, 5.53], ['upright', -63.6, -113.5, 5.38], ['cycle', -65.1, -112.65, 5.46], ['main', -65.95, -112.35, 5.66]], [-54.7, -119.6, 7, 1], [-68.9, -110.4, 7, 1]], [2.65, [['bus', -31.4, -65, 6]], [-25.3, -68.2, 7.4, 1], [-40.5, -60.2, 7.4, 1]]],
};
/** Signs on the poles of lamps and traffic lights: [heading, x and y of the pole, [[sign, height]...]] */
const POLES = {
  policeStreet: [[1.66, 3.6, -36.8, [['zebra', 2.7]]], [1.66, 28, -34.5, [['eye', 3.2]]]],
  vekuaSouth: [[N, -9.8, -1351.3, [['watch', 3]]], [N, -7.9, -1173, [['main', 3.5], ['turns', 2.75]]], [N, -7.6, -1147.2, [['cycle', 3.6, 1]]], [N, -6.9, -1087, [['watch', 3.2]]]],
  vekuaNorth: [[N, -6.2, -990.5, [['fifty', 2.9]]], [N, -5.7, -926, [['eye', 3.2]]], [N, -5.2, -792, [['case', 5]]], [N, -5.9, -883.6, [['cycle', 4, 1]]], [N, -5.2, -853, [['watch', 3.1]]], [N, -5.1, -823, [['eye', 3]]], [N, -4.7, -753, [['fifty', 2.9]]]],
  vekuaTop: [[N, -0.8, -609.5, [['watch', 3.75], ['fifty', 2.95]]], [N, -1, -576.7, [['eye', 3.1]]], [N, -0.6, -514.6, [['fifty', 3.1]]], [N, -0.4, -484, [['watch', 3.2]]], [N, 2.4, -281.3, [['eye', 3.1]]]],
  khizSouth: [[E_, -121.6, -1347.1, [['watch', 3.7]]], [E_, -134.4, -1351.5, [['eye', 3.3]]], [E_, -134, -1295.4, [['eye', 3.3]]], [E_, -122.9, -1420.5, [['eye', 3.2]]], [E_, -135, -1381.4, [['case', 5.1]]]],
  khizMid: [[E_, -130.6, -1047, [['fifty', 2.8]]], [E_, -130.4, -1020, [['eye', 3.1]]], [E_, -126.9, -763, [['case', 5.3]]], [E_, -126.6, -804.8, [['fifty', 2.9]]], [E_, -126.5, -736.5, [['eye', 3.1]]], [E_, -126.3, -702.7, [['watch', 3.85], ['fifty', 3.05]]]],
  khizTop: [[2.65, -33.7, -49.6, [['fifty', 2.55]]], [2.65, -47.8, -77, [['watch', 3.2]]], [2.65, -85.5, -152, [['fifty', 2.55]]], [2.74, -98, -178.4, [['watch', 3.2]]], [2.84, -109.8, -206.1, [['eye', 3.1]]], [2.95, -121, -237.6, [['case', 5]]]],
  khizNorth: [[E_, -125, -610, [['watch', 3.1]]], [E_, -124.7, -580, [['fifty', 2.8]]], [E_, -124.4, -520, [['eye', 3.1]]], [E_, -123.7, -287.5, [['watch', 3.1]]], [E_, -122.6, -262.6, [['fifty', 2.8]]]],
};
/** Signs on the booms of the traffic lights: [heading, x and y of the mast, [[sign, metres from the mast towards the middle of the street, height]...]] */
const BOOMS = { vekuaNorth: [[N, -6.2, -1049.2, [['up', 3.35, 6.42], ['up', 5.2, 6.46], ['main', 0, 4.6]]]], khizSouth: [[E_, -132, -1141, [['cycle', 1.3, 5.75], ['main', 0.62, 5.95], ['eye', 0, 4]]]], khizMid: [[E_, -132, -1024.2, [['up', 4.35, 6.44], ['upleft', 5.06, 6.46]]]] };
/** Signs on posts of their own: [heading, x, y, [[sign, height]...]] */
const POSTS = {
  vekuaSouth: [[0.4, -13, -1404.5, [['fork', 2.75], ['chevron', 1.75]]], [0.1, -12.8, -1382.6, [['main', 3.15], ['ahead', 2.4]]], [0.6, -15.6, -1421.2, [['nostop', 3.1], ['small', 2.6]]], [0.3, 1, -1409.4, [['nostop', 4.2]]], [0.5, -86.6, -1546.2, [['fork', 2.75], ['chevron', 1.75]]]],
  vekuaTop: [[N, -17.9, -546.3, [['pass', 2.75], ['lean', 1.75]]], [N, 2.7, -392.2, [['wheelchair', 2.7], ['small', 2.2]]]],
  policeStreet: [[1.66, 4, -31.2, [['yield', 3.55], ['sides', 2.35], ['zebra', 1.75]]]],
  khizSouth: [[E_, -121.4, -1354.3, [['goods', 2.7], ['small', 2.2]]]], khizMid: [[E_, -113.3, -764, [['noleft', 2.8]]]],
};
/** Large billboards on a black pole: [x and y of both ends of the board, its foot and top above the ground, where the pole stands (share of the width), what is on it] */
const roofs = (p) => { p.rect(0, 0, 1, 1, '#2f79b5'); for (const [x, y, w, c] of [[0.4, 0.5, 0.2, '#e6e2d4'], [0.62, 0.28, 0.2, '#efeadc'], [0.55, 0.62, 0.16, '#d8b25c'], [0.76, 0.5, 0.15, '#e6e2d4']]) p.poly([[x, y], [x + w / 2, y - 0.12], [x + w, y], [x + w / 2, y + 0.12]], c).poly([[x, y], [x + w / 2, y + 0.12], [x + w / 2, y + 0.24], [x, y + 0.12]], '#9fb0b8').poly([[x + w, y], [x + w / 2, y + 0.12], [x + w / 2, y + 0.24], [x + w, y + 0.12]], '#c5ced2'); p.print(0.06, 0.14, 0.28, 0.5, 6, '#dfe9ef'); };
const table = (p) => { p.rect(0, 0, 1, 1, '#c02d2c').rect(0, 0, 0.32, 1, '#d8b98a').rect(0.68, 0, 0.32, 1, '#6e2420'); p.disc(0.15, 0.68, 0.24, '#e0a14b').disc(0.15, 0.68, 0.18, '#c9562f'); for (const [x, y] of [[0.76, 0.3], [0.88, 0.42], [0.79, 0.66], [0.92, 0.75]]) p.disc(x, y, 0.13, '#a5362c'); p.print(0.38, 0.2, 0.24, 0.42, 4, '#f3e6dc'); };
const hillside = (p) => { p.fade(0, 0, 1, 0.55, '#8fa3ab', '#b9b59f').poly([[0, 0.5], [0.25, 0.32], [0.5, 0.46], [0.8, 0.3], [1, 0.42], [1, 1], [0, 1]], '#55604f').rect(0, 0.78, 1, 0.22, '#2f3a3d').print(0.06, 0.84, 0.5, 0.12, 2, '#cfd4cf'); };
const BOARDS = { vekuaSouth: [[-22.3, -1338.2, -16.5, -1336.7, 4.9, 7.8, -0.04, 'roofs', roofs], [-20.6, -1425.8, -15, -1428.4, 5.8, 8.6, 0.5, 'table', table]], khizSouth: [[-119.2, -1353.2, -125.1, -1353.2, 7.1, 10.2, 0.08, 'hillside', hillside]] };

/** Half of the height of a sign, for the wires */
const HALF = { cycle: 0.32, main: 0.41 };
const make = (page, part, X, Y) => (ground) => {
  const k = opener(page, 0)(ground), o = [...k.o], g = (x, y) => k.ground(x - X, y - Y), axes = (x, y, a, d = 0) => k.at0(o, x - X + Math.sin(a) * d, y - Y - Math.cos(a) * d, a), draw = (kind, z) => KIND[kind](new Face(k, 0, z)), mast = (x, y, top) => { k.o = [...o]; const z = g(x, y); k.pole(x - X, y - Y, z - 0.3, z + 0.9, 0.12, 0.1, 8, POLE, S.metal).pole(x - X, y - Y, z + 0.9, z + top, 0.075, 0.06, 8, POLE, S.metal); };
  for (const [a, list, left, right] of SPANS[part] || []) {
    // the signs hang at one height above the middle of the street, whatever the pavements do
    const mid = list[list.length >> 1], z = g(mid[1], mid[2]), up = [], low = [], end = ([x, y, h, own]) => { if (own) mast(x, y, h + 0.35); const t = own ? g(x, y) + h : g(x, y) + h; up.push([x - X, y - Y, t]); low.push([x - X, y - Y, t - 0.6]); };
    end(left); for (const [kind, x, y, h, bare] of list) { axes(x, y, a, 0.02); draw(kind, z + h); if (kind === 'cycle' && !bare) draw('below', z + h - 0.48); const r = HALF[kind] ?? 0.33; up.push([x - X, y - Y, z + h + r]); low.push([x - X, y - Y, z + h - r * 0.8]); } end(right);
    k.o = [...o]; for (const L of [up, low]) k.tube(L, 0.011, 3, WIRE, S.metal);
  }
  for (const [a, x, y, list] of POLES[part] || []) { const z = g(x, y); axes(x, y, a, 0.11); for (const [kind, h] of list) draw(kind, z + h); }
  for (const [a, x, y, list] of BOOMS[part] || []) { const z = g(x, y); for (const [kind, d, h] of list) { axes(x - Math.cos(a) * d, y - Math.sin(a) * d, a, d ? 0.07 : 0.12); draw(kind, z + h); if (kind === 'cycle') draw('below', z + h - 0.48); } }
  for (const [a, x, y, list] of POSTS[part] || []) { const z = g(x, y); k.o = [...o]; k.pole(x - X, y - Y, z - 0.2, z + list[0][1] + 0.25, 0.03, 0.03, 6, GREY, S.metal); axes(x, y, a, 0.05); for (const [kind, h] of list) draw(kind, z + h); }
  for (const [x0, y0, x1, y1, lo, hi, at, name, art] of BOARDS[part] || []) {
    const w = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), q = [x0 + (x1 - x0) * at, y0 + (y1 - y0) * at], z = g(...q); axes(x0, y0, a); k.board(0, z + lo, w, z + hi, 0, { g: '#33373a', d: 0.16, px: 60, edge: '#25282b', name, draw: art }); k.box(-0.06, 0, z + lo - 0.06, w + 0.06, 0.22, z + hi + 0.06, '#2a2d30', S.metal, 'r'); k.box(at * w - 0.15, 0.2, z - 0.3, at * w + 0.15, 0.5, z + hi + 0.2, POLE, S.metal, 'd');
    for (const e of [0.3, 0.7]) { k.tube([[w * e, 0.1, z + hi], [w * e, -0.7, z + hi + 0.35]], 0.025, 4, POLE, S.metal); k.box(w * e - 0.14, -0.82, z + hi + 0.28, w * e + 0.14, -0.6, z + hi + 0.42, '#26282a', S.metal); }
  }
  k.o = [...o]; return { k };
};
const part = (page, name, x, y, far) => [x, y, page, make(page, name, x, y), far];
/** The pieces: place on the board, sheet, form, how far they reach from their own place */
export const SIGNS = [part(EAST, 'vekuaSouth', -16, -1265, 295), part(CREST, 'vekuaNorth', -10, -901, 160), part(CREST, 'vekuaTop', -2, -405, 215), part(WHITE, 'khizSouth', -128, -1300, 170), part(SKY, 'khizMid', -124, -875, 185), part(SKY, 'khizNorth', -122, -450, 195), part(FUN, 'khizTop', -78, -150, 115), part(SKY, 'policeStreet', 14, -33, 16)];
