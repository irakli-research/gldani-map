// The shopping centre with Carrefour, building 42 between Khizanishvili and Vekua streets, after four photographs taken in different years; the shops and
// posters are those of November 2023. Metres to the right along the front, metres behind it, height above the floor. Outline from the map data; heights and
// everything on the roof and at the back are assumed after a satellite picture.
import { Block, S } from './block.js';
import { MARKET } from './ground.js';

const { L, D } = MARKET;
/** Top, height of the slanted edge along the roof, where the slanted plane meets the floor, the wall under the roof, end of its ceiling */
export const TOP = 7.6, EDGE = 1.05, LEAN = 3.8, WALL = 3.6, CEIL = 5.6;
const FIN = 1.45, lean = (z) => LEAN * (1 - z / TOP);
const C = { clad: '#83593b', wall: '#94694a', ceil: '#7a5439', blue: '#1b3a9b', red: '#cc1f24', green: '#0f7a4a', plain: '#1f7dae', white: '#e6e7e3', cream: '#dcd2b0', steel: '#c3c6c6', dark: '#202225', pane: '#5d6a66' };
/** The higher hall in the middle of the roof */
export const LOFT = { x0: 8, x1: 62, y0: 21.6, y1: 54.6, z0: 10.5, z1: 11 };
/** Box frames round the doors: from, to, colour, height */
const DOORS = [[6.1, 15, C.green, 4.75], [32.2, 39.9, C.blue, 4.95], [66.4, 73.6, C.red, 5.05]];
const POSTERS = [['offer', 15.5, 20], ['dining', 20.2, 26], ['depot', 26.2, 31.9], ['drive', 41, 45.2], ['saloon', 45.5, 50.6], ['living', 50.9, 56], ['crazy', 56.3, 61.6]];

/** Frame round a door in the plane of the wall: it stands out by d and its face slopes inwards */
function frame(k, x0, x1, z1, y, d, col, p = 1.65, h = 1.3) {
  const f = y - d, g = f + 0.42, z = z1 - h, q = (...a) => k.quad(...a, col, S.gloss); q([x0, f, -0.1], [x0 + p, g, -0.1], [x0 + p, g, z], [x0, f, z1]); q([x1 - p, g, -0.1], [x1, f, -0.1], [x1, f, z1], [x1 - p, g, z]); q([x0 + p, g, z], [x1 - p, g, z], [x1, f, z1], [x0, f, z1]);
  q([x0, y, -0.1], [x0, f, -0.1], [x0, f, z1], [x0, y, z1]); q([x1, f, -0.1], [x1, y, -0.1], [x1, y, z1], [x1, f, z1]); q([x0, f, z1], [x1, f, z1], [x1, y, z1], [x0, y, z1]); k.deep(1); q([x0 + p, g, -0.1], [x0 + p, y, -0.1], [x0 + p, y, z], [x0 + p, g, z]); q([x1 - p, y, -0.1], [x1 - p, g, -0.1], [x1 - p, g, z], [x1 - p, y, z]); q([x0 + p, y, z], [x1 - p, y, z], [x1 - p, g, z], [x0 + p, g, z]); k.deep(0);
}

export function market(ground) {
  const k = new Block(ground);
  // ---- the slanted frame: edge of the roof, ends, ceiling
  k.at(); const zi = TOP - EDGE, yi = lean(zi), R = L - FIN; k.quad([FIN, yi, zi], [R, yi, zi], [L, 0, TOP], [0, 0, TOP], C.clad, S.clad, [[FIN, zi], [R, zi], [L, TOP], [0, TOP]]);
  for (const [a, b] of [[0, FIN], [L, R]]) { const P = [[a, lean(-0.3), -0.3], [b, lean(-0.3), -0.3], [b, yi, zi], [a, 0, TOP]], U = [[a, -0.3], [b, -0.3], [b, zi], [a, TOP]]; a < b ? k.quad(...P, C.clad, S.clad, U) : k.quad(P[1], P[0], P[3], P[2], C.clad, S.clad, [U[1], U[0], U[3], U[2]]); k.deep(1); const y0 = lean(0.4); k.quad([b, yi, zi], [b, WALL, CEIL], [b, WALL, 0.38], [b, y0, 0.4], C.wall, S.clad, [[yi, zi], [WALL, CEIL], [WALL, 0.4], [y0, 0.4]]); k.deep(0); }
  k.deep(1); k.quad([FIN, yi, zi], [FIN, WALL, CEIL], [R, WALL, CEIL], [R, yi, zi], C.ceil, S.clad, [[0, FIN], [3.2, FIN], [3.2, R], [0, R]]); for (let x = 5; x < L; x += 8.1) k.quad([x, 1.9, 6.075], [x, 2.2, 5.975], [x + 0.3, 2.2, 5.975], [x + 0.3, 1.9, 6.075], '#ffffff', S.lamp);
  k.quad([0.9, 0.5, 0.02], [L - 0.9, 0.5, 0.02], [L - 0.9, WALL, 0.02], [0.9, WALL, 0.02], '#9a948a', S.pave);
  // ---- the wall under the roof: panes at both ends and beside the entrance, posters between
  const hole = (a, b, z0, z1) => [[a, z0], [b, z0], [b, z1], [a, z1]], cut = [hole(1.9, 6.1, 0.12, 4.7), hole(39.9, 40.8, 0.12, 4.3), hole(73.6, 79.9, 0.12, 4.7), ...DOORS.map(([a, b, , h]) => hole(a + 0.4, b - 0.4, 0, h - 0.6))]; k.poly([[FIN, -0.3], [R, -0.3], [R, CEIL], [FIN, CEIL]], WALL, C.wall, S.clad, cut); k.deep(0);
  k.glaze(1.9, 0.12, 6.1, 4.7, WALL + 0.16, 3, 2, C.pane, S.clear); k.glaze(39.9, 0.12, 40.8, 4.3, WALL + 0.16, 1, 2, C.pane, S.clear); k.glaze(73.6, 0.12, 79.9, 4.7, WALL + 0.16, 4, 2, C.dark, S.shop); for (const [n, a, b] of POSTERS) k.poster(n, a, 1.2, b, 4.15, WALL - 0.02); k.box(61.9, WALL - 0.08, 1.2, 66.2, WALL, 4.15, C.plain, S.gloss); k.poster('flyer', 75.2, 0.25, 77.1, 1.75, WALL + 0.12); k.poster('flyer', 77.6, 0.25, 79.5, 1.75, WALL + 0.12);
  for (const [a, b, col, h] of DOORS) { frame(k, a, b, h, WALL, 2, col); const x0 = a + 1.65, x1 = b - 1.65, w = x1 - x0, z = h - 1.3; k.glaze(x0, 0.05, x1, z, WALL + 0.16, Math.round(w / 1.15), 1, C.dark, S.shop); for (const f of [0.27, 0.73]) k.box(x0 + w * f - 0.05, WALL + 0.06, 0, x0 + w * f + 0.05, WALL + 0.17, z, C.dark, S.metal); k.box(x0, WALL + 0.02, 2.5, x1, WALL + 0.17, 2.64, C.dark, S.metal); k.sign('paper', x0 + w * 0.27 - 0.55, 1.3, WALL + 0.12, '#ffffff', { m: S.picture }); k.sign('paper', x0 + w * 0.73 + 0.16, 1.35, WALL + 0.12, '#ffffff', { m: S.picture }); }
  { const [a, b] = DOORS[1]; k.quad([b - 1.32, WALL - 1.735, 1.9], [b - 0.42, WALL - 1.94, 1.9], [b - 0.42, WALL - 1.94, 2.45], [b - 1.32, WALL - 1.735, 2.45], '#2f66b8', S.gloss); void a; }
  for (let i = 0; i < 5; i++) trolley(k, 31.1 - i * 0.24, 2.75); k.box(29, 2.55, 0.05, 30, 3.4, 1.05, '#b08c66', S.slat);
  // ---- signs on the roof
  k.lattice(24, 48.6, TOP - 0.1, TOP + 5.1, 1, 1.05, 1.75, 5); { const y = 0.95, z = TOP + 2.55; k.sign('carrefour', 24.1, z + 0.1, y, '#1d47a8'); k.sign('archRed', 35.2, z - 0.1, y, '#d02a3c'); k.sign('archBlue', 35.2, z - 0.1, y - 0.02, '#1d47a8'); k.sign('karpuri', 38.9, z - 0.35, y, '#1d47a8'); k.sign('market', 26.6, TOP + 0.35, y, '#d0232f'); k.sign('marketi', 39, TOP + 0.15, y, '#d0232f'); }
  k.rack(3.6, 17.6, TOP, 1.5, 1.05); k.sign('embaKa', 3.8, TOP + 0.25, 0.95, '#eef3ec'); k.sign('embaBox', 9.6, TOP + 0.1, 0.95, '#2f9a55', { k: 1.05 }); k.sign('embaEn', 11.7, TOP + 0.4, 0.95, '#8ec63f');
  k.rack(50.6, 63.6, TOP, 1.5, 1.05); k.sign('pharmaKa', 50.8, TOP + 0.62, 0.95, '#f0b51d'); k.sign('aptiaqi', 51.1, TOP + 0.02, 0.95, '#f2f3ef', { k: 0.85 }); k.sign('cross', 55.9, TOP + 0.35, 0.95, '#cfe3f2', { k: 0.95 }); k.sign('pharmaEn', 57.6, TOP + 0.78, 0.95, '#f0b51d'); k.sign('pharmacy', 60.6, TOP + 0.12, 0.95, '#f2f3ef');
  k.rack(65.3, 69.9, TOP, 1.9, 1.05); k.rack(73.1, 78.7, TOP, 1.9, 1.05); k.sign('batut', 65.4, TOP + 0.3, 0.95, '#d3201f'); k.sign('tsentri', 73.2, TOP + 0.3, 0.95, '#d3201f'); for (const x of [70.3, 72.7]) k.tube([[x, 1.05, TOP - 0.3], [x, 1.05, TOP + 2.7]], 0.04, 4, C.steel, S.metal); k.sign('roo', 70.1, TOP + 0.55, 0.95, '#eef0ee', { k: 0.95, thick: 0.05 });
  for (const x of [65.9, 67.6, 69.3, 73.6, 75, 76.4, 77.8]) { k.tube([[x, 0.4, TOP + 0.05], [x, -0.25, TOP + 0.35]], 0.03, 4, C.dark, S.metal); k.box(x - 0.16, -0.4, TOP + 0.28, x + 0.16, -0.2, TOP + 0.5, '#4d5052', S.metal); }
  // ---- walls to the streets: panels in white, cream, yellow and orange under a white edge, on a low footing
  const side = (len, near) => { const out = near ? [[lean(-3), -3], [len, -3], [len, TOP - 0.12], [lean(TOP - 0.12), TOP - 0.12]] : [[0, -3], [len - lean(-3), -3], [len - lean(TOP - 0.12), TOP - 0.12], [0, TOP - 0.12]]; k.poly(out, 0, '#ffffff', S.side); const a = near ? lean(0.35) : 0, b = near ? len : len - lean(0.35); k.box(a, -0.07, -3, b, 0, 0.3, '#a5a298', S.concrete, 'd'); };
  k.wall([L, 0], [L, D]); side(D, true); k.box(0.02, -0.1, TOP - 0.22, D, 0.25, TOP + 0.04, C.white, S.metal);
  { const fr = (a, b, z0, z1) => { for (const [x0, y0, x1, y1] of [[a, z0, b, z0 + 0.1], [a, z1 - 0.1, b, z1], [a, z0, a + 0.1, z1], [b - 0.1, z0, b, z1]]) k.box(x0, -0.2, y0, x1, -0.03, y1, C.dark, S.metal); }; fr(4.1, 10.9, 1.7, 4.9); k.poster('night', 11.1, 1.5, 18.1, 5, -0.05); fr(32.6, 40, 1.5, 4.9); k.poster('crazy', 24.9, 1.4, 31.6, 5.1, -0.05); k.poster('night', 56.4, 1.5, 63.2, 5, -0.05);
    k.box(18.6, -0.12, 0.05, 23.9, -0.01, 5.05, C.dark, S.metal); k.glaze(18.7, 0.1, 23.8, 4.95, -0.14, 5, 2, C.pane, S.clear); for (const x of [18.9, 20.9, 22.7]) k.poster('flyer', x, 0.3, x + 1.05, 1.75, -0.15); for (const x of [6, 9, 13, 16, 26.5, 30, 34.5, 38]) k.box(x - 0.12, -0.45, 5.25, x + 0.12, -0.05, 5.4, C.dark, S.metal);
    const [a, b, z, d, g] = [46.2, 53, 7, 1.35, '#d11f22'], x0 = 48.6, x1 = 50.6; k.poly([[a, -1], [b, -1], [b, z], [a, z]], -d, g, S.gloss, [[[x0, -0.9], [x1, -0.9], [x1, 2.55], [x0, 2.55]], [[x0 - 0.5, 3.1], [x1 + 0.5, 3.1], [x1 + 0.5, 4.1], [x0 - 0.5, 4.1]]]); k.box(a, -d, -1, b, 0, z, g, S.gloss, 'rd'); k.glaze(x0, -0.9, x1, 2.55, -d + 0.3, 2, 1, C.pane, S.clear); k.glaze(x0 - 0.5, 3.1, x1 + 0.5, 4.1, -d + 0.25, 3, 1, C.pane, S.clear); k.deep(1).box(x0, -d, 2.55, x1, -d + 0.3, 3.1, g, S.gloss, 'r').deep(0); k.box(x0 - 0.3, -d - 0.9, 0.02 - 0.9, x1 + 0.3, -d, 0.12, '#9b9890', S.concrete, 'd'); }
  k.wall([0, D], [0, 0]); side(D, false); k.box(0, -0.1, TOP - 0.22, D - 0.02, 0.25, TOP + 0.04, C.white, S.metal);
  k.wall([L, D], [0, D]); k.sheet(0, -3, L, TOP - 0.12, 0, C.cream, S.long); k.box(-0.05, -0.1, TOP - 0.22, L + 0.05, 0.25, TOP + 0.04, C.white, S.metal); for (const x of [12, 25, 44]) { const h = ground(L - x, D + 0.5); k.box(x - 1.9, -0.07, h - 0.2, x + 1.9, 0, h + 3.1 > TOP - 0.5 ? TOP - 0.5 : h + 3.1, '#8b9095', S.slat); }
  // ---- roofs
  k.at(); const Z = TOP - 0.16; k.flat([[0, 0.02], [L, 0.02], [L, LOFT.y0], [0, LOFT.y0]], Z, '#dfe1e0', S.rib); k.flat([[0, LOFT.y0], [LOFT.x0, LOFT.y0], [LOFT.x0, D - 8], [0, D - 8]], Z, '#dfe1e0', S.rib); k.flat([[LOFT.x1, LOFT.y0], [L, LOFT.y0], [L, 46], [LOFT.x1, 46]], Z, '#dfe1e0', S.rib); k.flat([[LOFT.x1, 46], [L, 46], [L, D - 8], [LOFT.x1, D - 8]], Z, '#b9835c', S.sheet); k.flat([[LOFT.x0, LOFT.y1], [LOFT.x1, LOFT.y1], [LOFT.x1, D - 8], [LOFT.x0, D - 8]], Z, '#a7a39a', S.roof); k.flat([[0, D - 8], [64, D - 8], [64, D], [0, D]], Z + 0.02, '#b9764c', S.sheet); k.flat([[64, D - 8], [L, D - 8], [L, D], [64, D]], Z + 0.02, '#a9adae', S.rib); k.box(0, D - 8.15, Z, L, D - 7.85, Z + 0.35, C.white, S.metal, 'd');
  { const { x0, x1, y0, y1, z0, z1 } = LOFT, m = 26.4, o = 0.35, hang = (a, b, col, s) => k.quad([a, y0 - o, z0 - 0.01], [b, y0 - o, z0 - 0.01], [b, y1 + o, z1], [a, y1 + o, z1], col, s, [[a, 0], [b, 0], [b, y1 - y0], [a, y1 - y0]]); k.sheet(x0 + 0.8, Z, x1, z0, y0, '#dcdedd', S.tall); k.sheet(x0, Z, x0 + 0.8, z0, y0, '#c9622b', S.gloss); k.side(y0, Z, y1, z0, x0, '#c9622b', S.tall); k.side(y0, Z, y1, z0, x1, '#dcdedd', S.tall); k.sheet(x0, Z, x1, z1, y1, '#d3d5d3', S.tall); hang(x0 - o, m, '#e3e5e4', S.rib); hang(m, x1 + o, '#c49a72', S.sheet); k.box(x0 - o, y0 - o - 0.06, z0 - 0.2, x1 + o, y0 - o, z0 + 0.05, C.white, S.metal); }
  for (const [x, y, w, d, h, f] of [[5, 30, 2.6, 1.5, 1.5, 2], [66, 27, 3.4, 1.8, 1.7, 3], [72, 34, 2.4, 1.4, 1.4, 2], [68, 39, 1.6, 1.3, 1.3, 1], [22, 14, 1.6, 1.2, 1.2, 1], [55, 12.5, 2.2, 1.4, 1.4, 2]]) k.unit(x, y, Z, w, d, h, 0, f); k.at(); k.duct([[66, 28.6], [66, 36]], Z, 0.6, 0.5); k.at(); k.box(4, 23, Z, 7.4, 26.6, Z + 1.9, '#8d9ea6', S.long, 'd');
  yard(k); k.at(); return { k, g: null };
}

/** A shopping trolley, pushed into the next */
function trolley(k, x, y) { k.at(x, y, 0.03, -0.15); const c = '#8d9296', r = 0.012; for (const z of [0.52, 0.78, 1]) k.tube([[0, -0.26, z], [0.8, -0.2, z], [0.8, 0.2, z], [0, 0.26, z], [0, -0.26, z]], r, 3, c, S.metal); for (const t of [0, 0.2, 0.4, 0.6, 0.8]) for (const s of [-1, 1]) k.tube([[t, s * (0.26 - t * 0.075), 0.52], [t, s * (0.26 - t * 0.075), 1]], r * 0.8, 3, c, S.metal); k.tube([[-0.12, -0.27, 1.05], [-0.12, 0.27, 1.05]], 0.02, 5, '#b7202c', S.metal); for (const s of [-1, 1]) k.tube([[0, s * 0.24, 0.52], [0.1, s * 0.24, 0.12], [0.85, s * 0.2, 0.12]], r * 1.3, 3, c, S.metal); k.at(); }

/** Places in the car park, in the axes of the building */
export const LOTLAMPS = [[18.88, -15.1], [40.12, -15.1], [61.36, -15.1], [29.5, -31.2], [56.05, -31.2]];
export const BOOTH = [89.2, -13.2], GATE = [84, -20.4], STAIR = { v: -9.5, w: 1.7, u0: -6.4, u1: -0.7 };
/** Kerbs painted black and white */
export const STONES = [[[84.3, 2], [84.3, -9.4]], [[88.3, 3.5], [88.3, -9.6]], [[-0.15, -1.2], [-0.15, -8.4]], [[-0.15, -10.6], [-0.15, -27]]];
const RAISED = 0.02;

/** What stands in the car park: lamps with two arms, the booth and the barrier at the way in, signs, the stairs down from the street */
function yard(k) {
  const g = k.ground, box = (...a) => k.box(...a);
  for (const [x, y] of LOTLAMPS) k.lamp(x, y); k.at();
  // booth: white panels, red arrows below, a cooling unit on its roof
  { const [x, y] = BOOTH, z = g(x, y) + 0.12; k.at(x, y, z, 0.05); box(-1.55, -1.1, -0.4, 1.55, 1.1, 0, '#8f8c84', S.concrete, 'd'); box(-1.35, -0.95, 0, 1.35, 0.95, 2.55, '#e9eae7', S.metal, 'd'); box(-1.42, -1.02, 2.5, 1.42, 1.02, 2.62, '#b7a893', S.metal);
    for (const [x0, n] of [[-1.28, 'brand'], [-0.32, 'notice'], [0.62, 'brand']]) if (n) { const w = 0.66, uv = k.tile(n); k.quad([x0, -0.975, 0.95], [x0 + w, -0.975, 0.95], [x0 + w, -0.975, 2.35], [x0, -0.975, 2.35], '#ffffff', S.picture, uv); } k.sign('park', -1.2, 1.35, -0.985, '#ffffff', { m: S.picture, k: 0.7 }); for (const s of [-1.3, 0.05]) { const uv = k.tile('chevron'); k.quad([s, -0.975, 0.05], [s + 1.25, -0.975, 0.05], [s + 1.25, -0.975, 0.85], [s, -0.975, 0.85], '#ffffff', S.picture, uv); }
    { const uv = k.tile('chevron'); for (const s of [-1, 1]) k.quad([s * 1.375, s * -0.85, 0.05], [s * 1.375, s * 0.85, 0.05], [s * 1.375, s * 0.85, 0.85], [s * 1.375, s * -0.85, 0.85], '#ffffff', S.picture, uv); k.quad([-1.38, 0.7, 1.05], [-1.38, -0.7, 1.05], [-1.38, -0.7, 2.2], [-1.38, 0.7, 2.2], '#26292d', S.clear, [[0, 0], [1, 0], [1, 1], [0, 1]]); } box(0.1, -0.5, 2.62, 1, 0.2, 3.25, '#e3e3dd', S.metal, 'd'); k.tube([[1, -0.1, 2.9], [1.45, -0.1, 3], [1.5, -0.1, 2.2], [1.42, -0.1, 0.5]], 0.05, 5, '#d5d4cd', S.metal); }
  // barrier with its posts, the round sign
  { const [x, y] = GATE, z = g(x, y); k.at(x, y, z, Math.PI / 2 + 0.06); box(-0.2, -0.19, -0.1, 0.2, 0.19, 1.08, '#2b3436', S.metal, 'd'); box(-0.24, -0.23, 1.05, 0.24, 0.23, 1.14, '#20272a', S.metal); for (let i = 0; i < 9; i++) box(0.1 + i * 0.42, -0.26, 0.98, 0.1 + (i + 1) * 0.42, -0.21, 1.07, i % 2 ? '#d5311f' : '#efefea', S.metal); for (const [a, b] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { k.post(a, b, -0.1, 0.92, 0.05, '#17191b'); for (const h of [0.55, 0.78]) k.post(a, b, h, h + 0.09, 0.053, '#d99a1f'); } for (const a of [-0.55, 0.55]) k.tube([[a, -0.55, 0.35], [a, 0.55, 0.35]], 0.035, 5, '#17191b', S.metal);
    k.at(x - 0.5, y - 0.2, z, Math.PI / 2 + 0.1); k.post(0, 0.4, -0.1, 3.1, 0.045, '#17191b'); k.sign('enter', -0.55, 1.95, 0.34, '#ffffff', { m: S.picture, k: 1.1 }); k.quad([-0.5, 0.355, 2], [0.5, 0.355, 2], [0.5, 0.355, 3], [-0.5, 0.355, 3], '#23272b', S.picture, k.tile('enter')); }
  for (const [x, y] of [[86.6, -21.2], [87.4, -10.6], [83.6, -23]]) { k.at(x, y, g(x, y)); k.pole(0, 0, 0, 0.04, 0.16, 0.12, 10, '#d9541e', S.plain); k.pole(0, 0, 0.03, 0.95, 0.05, 0.035, 8, '#e0561d', S.plain); k.pole(0, 0, 0.62, 0.7, 0.045, 0.044, 8, '#f0efe9', S.plain); k.pole(0, 0, 0.78, 0.86, 0.042, 0.041, 8, '#f0efe9', S.plain); }
  { const [x, y] = [82.2, -4.4]; k.at(x, y, g(x, y)); k.post(0, 0, -0.1, 3, 0.035, '#8d9194'); k.sign('park', -0.36, 2.25, -0.05, '#ffffff', { m: S.picture }); k.quad([0.36, -0.03, 2.25], [-0.36, -0.03, 2.25], [-0.36, -0.03, 2.97], [0.36, -0.03, 2.97], '#8d9194', S.metal); }
  // painted kerbs
  for (const [a, b] of STONES) { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)), p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], w = Math.atan2(b[1] - a[1], b[0] - a[0]), l = Math.hypot(b[0] - a[0], b[1] - a[1]) / n; for (let i = 0; i < n; i++) { const q = p(i / n), z = Math.max(g(...q), g(...p((i + 1) / n))); k.at(q[0], q[1], z, w); box(0.01, -0.14, -0.4, l - 0.01, 0.14, 0.24 + RAISED, i % 2 ? '#d8d7d0' : '#232425', S.concrete, 'd'); } }
  // stairs from the pavement of the street down to the cars, between two low walls
  { const { v, w, u0, u1 } = STAIR, z0 = g(u0, v), z1 = g(u1 + 0.4, v), n = Math.max(4, Math.round((z0 - z1) / 0.16)), t = (u1 - u0) / n, h = (z0 - z1) / n; k.at(); for (let i = 0; i < n; i++) { const z = z0 - h * i + 0.03; box(u0 + t * i, v - w / 2, z - 1.4, u0 + t * (i + 1) + 0.03, v + w / 2, z, '#a29e94', S.concrete, 'dl'); } for (const s of [-1, 1]) { const y = v + s * (w / 2 + 0.14); for (const o of [-0.13, 0.13]) k.quad([u0 - 0.2, y + o, z0 - 1.6], [u1 + 0.3, y + o, z1 - 1.2], [u1 + 0.3, y + o, z1 + 0.35], [u0 - 0.2, y + o, z0 + 0.4], '#aaa69b', S.concrete); k.quad([u0 - 0.2, y - 0.13, z0 + 0.4], [u1 + 0.3, y - 0.13, z1 + 0.35], [u1 + 0.3, y + 0.13, z1 + 0.35], [u0 - 0.2, y + 0.13, z0 + 0.4], '#b0aca1', S.concrete); k.quad([u1 + 0.3, y - 0.13, z1 - 1.2], [u1 + 0.3, y + 0.13, z1 - 1.2], [u1 + 0.3, y + 0.13, z1 + 0.35], [u1 + 0.3, y - 0.13, z1 + 0.35], '#aaa69b', S.concrete); } }
}

/** Open under the front edge of the roof, as far as light on the ground is concerned */
export const marketTop = (x, y) => (y < WALL - 0.2 ? 0 : x > LOFT.x0 && x < LOFT.x1 && y > LOFT.y0 && y < LOFT.y1 ? 10.9 : TOP);
