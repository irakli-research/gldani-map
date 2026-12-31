// Shops whose windows are of real glass: where their panes are and what lies behind them. Shared by the model of the house, by the panes, by the rooms and by whoever works there.
// A shop: form (the model it belongs to), zero (height above the sea at which that model stands), panes, rooms, crew, hours. All places in the axes of the model:
// x along the front, y into the house, heights above the sea of the map.

/**
 * Madart, measured on photographs of the house itself (a night picture of its front fitted to the windows, two of the shop, one of the back): L, D: the upper storey;
 * F floor, LOW and UP the underside and the floor of the upper storey; N, S, B: ends of the ground floor to the north, to the south and at the back.
 * DOOR: the sliding door in the front, BACK: the glass at the back, WALL: the glass wall before the open kitchen, INNER: how deep shop and kitchen are, CEIL: tiles over the shop
 */
export const MADART = { L: 28.6, D: 14.7, F: 55.68, LOW: 58.6, UP: 59.2, TOP: 63.7, N: 1.3, S: 26.6, B: 12.5, DOOR: [9.93, 11.85], BACK: [8.55, 14.95], SIDE: 6.2, Y: 0.16, WALL: 17.3, INNER: 5.7, CEIL: 58.56 };
const M = MADART, lamps = (n) => Array.from({ length: n }, (_, i) => i);
/** The upper windows: from, to, number of panes */
export const UPPER = [[0.95, 9.75, 5], [11.76, 20.56, 5]], SILL = 59.95, HEAD = 62.8;
/** Dark piers of the front: from, to. The bays between them: from, to, number of panes, does the band with the pastries run along their foot */
export const PIERS = [[1.3, 1.95], [7.5, 8.25], [13.5, 14.25], [17.5, 18.25], [19.5, 20.2], [25.9, 26.6]], BAYS = [[1.35, 7.5, 3, 1], [8.25, 9.93, 1, 0], [9.93, 11.85, 2, 0], [11.85, 13.5, 1, 0], [14.25, 17.5, 2, 1], [18.25, 19.5, 1, 1], [20.2, 25.9, 3, 1]], BAND = 0.56;

/** What lies higher round it than the ground of the map: the bank of grass goes from TOP down to FOOT and SIDE farther at its south end, the yard from FLAT to END. g: height of the ground there */
export const ROUND = { TOP: -1.2, FOOT: -3, SIDE: 2.2, FLAT: 15.6, END: 24.5, STEPS: [9.35, 11.9] };
const soft = (t) => t * t * (3 - 2 * t), share = (t) => Math.min(Math.max(t, 0), 1);
export const bankTop = (u, v, g) => { const s = share(Math.max((ROUND.TOP - v) / (ROUND.TOP - ROUND.FOOT), (u - M.L) / ROUND.SIDE)); return M.F - 0.1 + (g + 0.15 - M.F) * (0.35 * s + 0.65 * soft(s)); };
export const yardTop = (u, v, g) => { const t = share((v - ROUND.FLAT) / (ROUND.END - ROUND.FLAT)); return M.F + (g + 0.03 - M.F) * (0.6 * t + 0.4 * soft(t)); };
/** Where a walker stands at x, y of the map: on the strip before the windows, the steps, the bank or in the yard, else on the ground g */
export function stand(x, y, g) {
  const u = -506.4 - y, v = x + 106.5, { TOP, FOOT, SIDE, END, STEPS } = ROUND; if (u < 0 || u > M.L + SIDE || v < FOOT || v > END) return g;
  if (v > 3) return u > M.L ? g : yardTop(u, v, g); if (v > TOP && u <= M.L) return M.F; if (u > STEPS[0] - 0.35 && u < STEPS[1] + 0.35) return M.F + (g - M.F) * share((TOP - v) / (TOP - FOOT)); return Math.max(g, bankTop(u, v, g));
}

/**
 * pane: [x0, y0, x1, y1, z0, z1, number of panes, room behind it]. Seen from outside x0, y0 is on the left.
 * room: x0, y0, x1, y1, z0 (floor), z1 (ceiling), make (name of its maker in rooms.js), lit: which hours its lamps burn, crew: who is there
 */
const IN = Math.PI / 2, OUT = -IN, N_ = Math.PI, S_ = 0;
/** Tables in the shop: middle, chairs, turn */
export const TABLES = [[3.3, 8.5, 2, 0.2], [6.1, 9.4, 3, 1.1], [13.75, 11.68, 2, 0]], SEAT = 0.68;
const seat = (i, j) => { const [x, y, n, a] = TABLES[i], t = a + (j * Math.PI * 2) / n; return [x + Math.cos(t) * SEAT, y + Math.sin(t) * SEAT, t + Math.PI, j % 2 ? 'sit1' : 'sit', 60]; };
/**
 * Who is in a room: [what they are, body, [[x, y, way they look, movement, seconds]...]], one after another round and round. Ways between two places are straight; 0 seconds: only passed by.
 * till, serve, knead: at the till, reaching for something, hands on a table. Those who sell are there while the shop is open, bakers while their room is lit, guests by the hour (the first ones first)
 */
const SHOP = [
  ['staff', 'w8', [[12.72, 3.9, N_, 'till', 18], [12.72, 3.9, N_, 'talk', 9]]],
  ['staff', 'w6', [[14.2, 4.05, OUT, 'serve', 8], [15.6, 4.05, OUT, 'talk1', 11], [15.6, 4.62, IN, 'serve', 9]]],
  ['staff', 'w1', [[12.95, 6.5, N_, 'serve', 9], [12.95, 8.2, N_, 'wait1', 8], [13.75, 8.2, S_, 'serve', 7], [12.95, 9.5, N_, 'serve', 8]]],
  ['guest', 'A', [[11.02, 3.6, S_, 'talk1', 22], [11.02, 4.2, S_, 'wait', 12]]],
  ['guest', 'A', [[10.95, 7.4, S_, 'wait', 14], [10.95, 8.7, S_, 'wait1', 10], [10.95, 6.4, S_, 'talk1', 9]]],
  ['guest', 'B', [[14.6, 2.12, IN, 'wait1', 13], [15.8, 2.12, IN, 'wait', 10]]],
  ['guest', 'B', [[5.0, 1.75, OUT, 'wait1', 13], [6.6, 1.75, OUT, 'wait', 9], [9.4, 3.4, S_, 'wait', 0], [10.6, 5.4, S_, 'talk', 9], [9.4, 3.4, N_, 'wait', 0]]],
  ['guest', 'B', [seat(1, 0)]], ['guest', 'A', [seat(1, 1)]], ['guest', 'A', [seat(2, 1)]], ['guest', 'B', [seat(0, 0)]],
  ['guest', 'A', [[9.2, 10.6, OUT, 'wait', 0], [9.2, 6.2, S_, 'wait', 6], [10.95, 9.7, S_, 'wait1', 9]]],
], KITCHEN = [
  ['baker', 'w1', [[21.4, 1.92, OUT, 'knead', 26], [22.6, 1.92, OUT, 'serve', 9]]],
  ['baker', 'w8', [[24.4, 1.92, OUT, 'knead', 22], [24.4, 2.5, IN, 'serve', 9]]],
  ['baker', 'w8', [[21.9, 4.35, IN, 'serve', 9], [23.1, 4.35, IN, 'wait', 6], [22.6, 4.25, OUT, 'knead', 18]]],
], WORKSHOP = [
  ['blue', 'w8', [[2.5, 2.3, OUT, 'knead', 24], [3.2, 2.3, OUT, 'serve', 9]]],
  ['blue', 'w1', [[8.1, 3.3, IN, 'knead', 18], [7.0, 3.3, OUT, 'serve', 12]]],
  ['blue', 'w8', [[17.6, 1.5, 0, 'serve', 12], [16.4, 3.3, IN, 'knead', 16]]],
  ['blue', 'w1', [[19.2, 2.35, OUT, 'knead', 22], [18.1, 2.35, OUT, 'talk1', 9]]],
  ['blue', 'w6', [[5.7, 6.45, OUT, 'knead', 20], [4.1, 8.35, IN, 'serve', 8], [11.6, 8.55, IN, 'serve', 7], [8.4, 6.45, OUT, 'knead', 15]]],
];
/** Opening of a glazed balcony in a bay 3.35 wide: from, foot, to, head, from the corner of the bay and the floor of the storey (as the wall shader draws them, src/world/facadeGL.js) */
export const HOLE = [0.28, 1.02, 3.07, 2.68];
/** The room of the man with the guitar: where his chair turns, the lamp (x, y, height over the floor), the microphone, the notebook and the key he presses, the screen; from the corner of the room's model, heights over the floor */
export const STUDIO = { chair: [1.5, 1.72], seat: 0.47, lamp: [2.82, 0.98, 1.5], desk: [0.2, 0.32, 0.96, 2.95, 0.765], notes: [0.80, 1.66], keys: [0.77, 1.22], screen: [0.5, 1.86, 1.12], bulb: 4.6, mic: [1.67, 1.42, 1.16] };
export const SHOPS = [{
  form: 'yellowframe', zero: 60, hours: [8.5, 22.5], make: 'madart',
  panes: [
    ...BAYS.map(([a, b, n]) => [a, M.Y, b, M.Y, M.F, M.LOW - 0.28, n, a > M.WALL ? 1 : 0]), [M.N, M.SIDE, M.N, M.Y, M.F, M.LOW - 0.1, 4, 0], [M.BACK[1], M.B, M.BACK[0], M.B, M.F, M.LOW - 0.1, 3, 0],
    ...UPPER.map(([a, b, n]) => [a, -0.32, b, -0.32, SILL, HEAD, n, 2]),
  ],
  rooms: [
    { x0: M.N + 0.06, y0: 0.2, x1: M.WALL, y1: M.B - 0.06, z0: M.F, z1: 58.86, make: 'bakery', lit: [8, 23], crew: SHOP },
    { x0: M.WALL + 0.06, y0: 0.2, x1: M.S - 0.06, y1: 6.9, z0: M.F, z1: M.CEIL, make: 'kitchen', lit: [7, 21.5], crew: KITCHEN },
    { x0: 0.35, y0: -0.28, x1: M.L - 0.35, y1: M.D - 0.3, z0: M.UP + 0.02, z1: 63.3, make: 'workshop', lit: [6, 23], crew: WORKSHOP }],
}, {
  // a lit room in a tower, made up: osm: the house, wall, bay, floor: which window; its glazing is left out of the wall (src/world/buildings.js), zero is the floor of its storey. home: lamps burn when it is dark
  osm: 64941945, wall: 2, bay: 0, floor: 4, zero: 0, home: true, hours: [0, 24], make: 'studio', hole: HOLE, panes: [[HOLE[0], 0.085, HOLE[2], 0.085, HOLE[1], HOLE[3], 4, 0]],
  rooms: [{ x0: 0.2, y0: 0.25, x1: 3.95, y1: 4.7, z0: 0.17, z1: 2.8, make: 'studio', lit: [0, 24], crew: [] }],
}];
/** Lamplight that falls through the panes onto the pavement at night: places from the middle of the model on the board, height, reach, strength, warmth (above 2: under a roof) */
export const SHOP_LAMPS = { yellowframe: [...lamps(5).map((i) => [-1.7, -3.6 - i * 5.4, 2.1, 8.5, i > 3 ? 0.25 : 0.42, 2.35]), ...lamps(3).map((i) => [13.4, -6.6 - i * 5.4, 2.4, 7, 0.3, 2.5]), [3.6, 0.1, 2.4, 7, 0.3, 2.5]] };
/** Daylight under the upper storey where it stands over: rectangles of the board and parts of sixteen of the sky */
export const SHOP_LIGHT = [[-94.6, -536, -90.8, -505.4, 7], [-107, -508.6, -90.8, -505.4, 7], [-107, -536, -90.8, -532.4, 7]];