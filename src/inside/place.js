// Shops whose windows are of real glass: where their panes are and what lies behind them. Shared by the model of the house, by the panes, by the rooms and by whoever works there.
// A shop: form (the model it belongs to), zero (height above the sea at which that model stands), panes, rooms, crew, hours. All places in the axes of the model:
// x along the front, y into the house, heights above the sea of the map.

/** Madart: floors, the underside of the upper storey, the end of the ground floor (it stands back under the upper storey at the north end and at the back) */
export const MADART = { L: 28.6, D: 14.7, F: 55.68, LOW: 58.6, UP: 59.2, TOP: 63.7, N: 1.3, B: 12.5, DOOR: [3.36, 5.06], BACK: [11.4, 16.4], SIDE: 6.2, Y: 0.16 };
const M = MADART, lamps = (n) => Array.from({ length: n }, (_, i) => i);
/** The upper windows: from, to, number of panes */
export const UPPER = [[0.95, 7.95, 4], [9.5, 18.3, 5]], SILL = 59.95, HEAD = 62.8;
/** Dark piers between the panes of the front */
export const PIERS = [M.N + 0.24, 5.3, 7.4, 12.2, 17, 21.8, 27.9];

/**
 * pane: [x0, y0, x1, y1, z0, z1, number of panes, room behind it]. Seen from outside x0, y0 is on the left.
 * room: x0, y0, x1, y1, z0 (floor), z1 (ceiling), make (name of its maker in rooms.js), lit: which hours its lamps burn, crew: who is there
 */
const IN = Math.PI / 2, OUT = -IN;
/** Tables by the windows of the bakery: middle, chairs, turn */
export const TABLES = [[19.4, 2.3, 2, 0.2], [21.9, 2.9, 3, 1.1], [24.6, 2.1, 2, -0.2], [26.7, 3.1, 2, 0.5]], SEAT = 0.68;
const seat = (i, j) => { const [x, y, n, a] = TABLES[i], t = a + (j * Math.PI * 2) / n; return [x + Math.cos(t) * SEAT, y + Math.sin(t) * SEAT, t + Math.PI, j % 2 ? 'sit1' : 'sit', 60]; };
/**
 * Who is in a room: [what they are, body, [[x, y, way they look, movement, seconds]...]], one after another round and round. Ways between two places are straight; 0 seconds: only passed by.
 * till, serve, knead: at the till, reaching for something, hands on a table. Those who sell are there while the shop is open, bakers while their room is lit, guests by the hour (the first ones first)
 */
const BAKERY = [
  ['staff', 'w8', [[16.95, 8.98, OUT, 'till', 16], [16.95, 8.98, OUT, 'talk', 9], [18.3, 9.5, IN, 'serve', 7], [17.6, 8.98, OUT, 'serve', 6]]],
  ['staff', 'w6', [[20.1, 8.98, OUT, 'serve', 9], [21.6, 9.5, IN, 'serve', 7], [20.9, 8.98, OUT, 'talk1', 11], [22.4, 8.98, OUT, 'wait', 8]]],
  ['staff', 'w1', [[24, 9.12, IN, 'serve', 9], [26.9, 8.98, OUT, 'serve', 7], [25.4, 9.12, IN, 'serve', 8], [25.2, 8.98, OUT, 'wait1', 9]]],
  ['staff', 'w8', [[5.4, 9.2, IN, 'serve', 9], [7.6, 9.2, IN, 'serve', 8], [11.2, 6.05, OUT, 'knead', 12], [9.5, 9.2, IN, 'serve', 6]]],
  ['guest', 'A', [[16.95, 7.08, IN, 'talk1', 20], [17.6, 6.9, IN, 'wait', 12]]],
  ['guest', 'B', [seat(1, 0)]], ['guest', 'A', [seat(1, 1)]],
  ['guest', 'A', [[9.7, 4.2, IN, 'wait', 11], [14.2, 4.2, 0, 'wait', 0], [20.3, 7.08, IN, 'talk1', 15], [23.4, 7.1, IN, 'wait1', 9], [14.2, 6, 0, 'wait', 0], [13.6, 4.2, 0, 'wait', 0], [12.2, 4.2, IN, 'wait1', 8]]],
  ['guest', 'B', [[3.7, 9.15, IN, 'wait1', 14], [8.7, 9.15, IN, 'wait', 9]]],
  ['guest', 'B', [seat(3, 0)]], ['guest', 'B', [[22.6, 7.05, IN, 'talk', 18], [25.2, 7.1, IN, 'wait', 10]]], ['guest', 'A', [seat(0, 1)]],
], KITCHEN = [
  ['baker', 'w6', [[2.3, 3.1, OUT, 'knead', 30], [3.0, 3.1, OUT, 'serve', 9]]],
  ['baker', 'w1', [[5.3, 3.1, OUT, 'serve', 14], [5.8, 4.78, IN, 'knead', 16]]],
  ['baker', 'w8', [[10.6, 3.1, OUT, 'knead', 24], [11.2, 4.78, IN, 'serve', 9], [13.2, 3.1, OUT, 'knead', 18]]],
  ['baker', 'w6', [[16.1, 3.1, OUT, 'serve', 16], [16.7, 4.78, IN, 'knead', 14]]],
  ['baker', 'w1', [[5.7, 6.45, OUT, 'knead', 20], [4.1, 8.35, IN, 'serve', 8], [11.6, 8.55, IN, 'serve', 7], [8.4, 6.45, OUT, 'knead', 15]]],
];
export const SHOPS = [{
  form: 'yellowframe', zero: 60, hours: [8.5, 22.5], make: 'madart',
  panes: [
    [M.N, M.Y, M.DOOR[0], M.Y, M.F, M.LOW - 0.28, 1, 0], [M.DOOR[0], M.Y, M.DOOR[1], M.Y, M.F, M.LOW - 0.28, 2, 0], [M.DOOR[1], M.Y, M.L, M.Y, M.F, M.LOW - 0.28, 14, 0],
    [M.N, M.SIDE, M.N, M.Y, M.F, M.LOW - 0.1, 4, 0], [M.L, M.Y, M.L, M.SIDE, M.F, M.LOW - 0.1, 4, 0], [M.BACK[1], M.B, M.BACK[0], M.B, M.F, M.LOW - 0.1, 4, 0],
    ...UPPER.map(([a, b, n]) => [a, -0.32, b, -0.32, SILL, HEAD, n, 1]),
  ],
  rooms: [{ x0: M.N + 0.06, y0: 0.2, x1: M.L - 0.06, y1: M.B - 0.06, z0: M.F, z1: M.LOW - 0.06, make: 'bakery', lit: [8, 23], crew: BAKERY }, { x0: 0.35, y0: -0.28, x1: M.L - 0.35, y1: M.D - 0.3, z0: M.UP + 0.02, z1: 63.3, make: 'kitchen', lit: [6, 21], crew: KITCHEN }],
}];
/** Lamplight that falls through the panes onto the pavement at night: places from the middle of the model on the board, height, reach, strength, warmth (above 2: under a roof) */
export const SHOP_LAMPS = { yellowframe: [...lamps(5).map((i) => [-1.7, -3.6 - i * 5.4, 2.1, 8.5, 0.42, 2.35]), ...lamps(3).map((i) => [13.4, -9 - i * 5.4, 2.4, 7, 0.3, 2.5]), [3.6, 0.1, 2.4, 7, 0.3, 2.5]] };
/** Daylight under the upper storey where it stands over: rectangles of the board and parts of sixteen of the sky */
export const SHOP_LIGHT = [[-94.6, -536, -90.8, -505.4, 7], [-107, -508.6, -90.8, -505.4, 7]];
