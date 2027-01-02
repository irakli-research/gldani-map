// The garden in the middle of the estate behind the Akhmeteli Theatre and the streets round it: a low wall with a black fence of arches, its south side painted blue with birds, a gate at the east tip, spruces, a
// brown pergola, a play ground; thujas and a shelter between two of the towers; cars along the kerbs. Read by eye off panoramas of 29 August 2023 (Mapillary, by akalongman, CC BY-SA 4.0). The fence, the blue wall,
// the gate, the firs along the street, the shelter and the rows of cars were seen there; the paths behind the fence, where exactly the play things stand and which cars they are is assumed.
import { curve, disc, lane } from './gparkplace.js';
const way = (P, w, col = 'slabs') => [col, lane(curve(P, 4), -w / 2, w / 2)];
/** The fence from the gate round by the north and west to the blue wall, then the blue wall, then the last piece to the gate */
const NORTH = [[-317.9, -1577], [-319.9, -1573.6], [-323.2, -1570.6], [-328, -1568.4], [-336.4, -1565.4], [-344.4, -1562], [-352.4, -1557.2], [-359.4, -1552], [-361.2, -1554], [-361.4, -1580], [-361.8, -1605]], BLUE = [[-361, -1606.9], [-357.4, -1610.2], [-353, -1607.8], [-340, -1601.8], [-327, -1595.8]], LAST = [[-327, -1595.8], [-321, -1592.6], [-318.6, -1588.6], [-317.6, -1583.4]];
const edge = (P, o) => P.slice(1).map((b, i) => { const a = P[i]; return ['arches', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), { l: Math.hypot(b[0] - a[0], b[1] - a[1]), ...o }]; });
const Q = Math.PI / 2;
export const SQUARE = ['theatre', -338, -1580, 62, [
  ...edge(NORTH, { low: 0.4 }), ...edge(BLUE, { low: 1.25, birds: true }), ...edge(LAST, { low: 0.55 }),
  ['castle', -339.6, -1578.6, 0.3, { post: '#6a3b2c', wall: '#8c3f2e', roof: '#7c3527', chute: '#2f6fae', second: '#b8983f' }], ['swings', -343, -1583.4, 0.3, { col: '#8c3f2e' }], ['rider', -334.4, -1582.4, 0.8, { col: '#c19a37' }], ['rider', -335.6, -1575.4, 2, { col: '#2f6fae' }],
  ['frame', -348, -1597.6, 0.43, { l: 7.4, d: 3.4, h: 2.7, col: '#54382b' }], ['roof', -346.4, -1541.6, -0.64, { l: 4.4, d: 3.8, h: 2.9, col: '#8a5a35' }], ['boom', -311.6, -1565, -0.35],
  ...[[-322.6, -1578.1, 0], [-326.4, -1578.1, 0], [-322.6, -1581.9, Math.PI], [-328, -1581.9, Math.PI], [-350, -1572, -Q], [-352.6, -1589, Q], [-352.6, -1594, Q]].map(([x, y, a]) => ['bench', x, y, a]), ['bin', -320.4, -1578.2], ['bin', -350.2, -1575]]];
export const SURFACES = [way([[-316.4, -1580], [-324, -1580], [-332, -1580]], 2.6), way([[-345.6, -1578], [-351, -1571], [-354.6, -1563], [-357, -1557.4]], 2), way([[-344, -1583.4], [-349, -1589], [-351, -1595], [-352, -1602]], 2), ['#5b3a33', disc(-338.6, -1580, 7.2)], ['slabs', disc(-325.4, -1586.4, 2.6)]];
export const TREES = [[-325.6, -1574.4, 'D', 8.6, 0.3], [-332.4, -1571.4, 'D', 7.4, 0.3], [-340.4, -1567.6, 'D', 8.2, 0.3], [-347.6, -1564, 'D', 9.2, 0.3], [-354.2, -1559.4, 'D', 7.6, 0.3], [-331.6, -1592, 'D', 7.8, 0.3], [-340, -1596.2, 'D', 9, 0.3], [-353.4, -1603, 'D', 6.8, 0.3], [-356.6, -1569, 'D', 8, 0.3], [-357.4, -1584, 'D', 8.8, 0.3],
  ...[[-343.2, -1557.2], [-345.2, -1555.8], [-347.2, -1554.4], [-349.1, -1552.9], [-350.9, -1551.4]].map(([x, y], i) => [x, y, 'C', 2.2 + 0.3 * ((i * 3) % 4), 0.2])];
export const BARE = [[-362, -1611, -318, -1550], [-352, -1558, -339, -1538]];
export const LAMPS = [[-345.4, -1560.4, Math.PI / 2 + 0.5], [-322.6, -1595.4, -1.1], [-311.6, -1590, Math.PI]];
/** Walls by rule that do not stand there: round the garden, across the way to the ice rink */
export const AWAY = [[-336, -1593, -310.5, -1558], [-312, -1579, -286, -1575.5], [-500, -1738, -452, -1708]];
const row = (n, x, y, dx, dy, a) => Array.from({ length: n }, (_, i) => [x + i * dx + 0.2 * Math.sin(i * 2.3), y + i * dy, a + 0.05 * Math.sin(i * 1.9) + (i % 3 === 1 ? Math.PI : 0)]);
/** In front of the shops in the towers, along both long walls of the ice rink, by the garden */
export const CARS = [...row(3, -326.6, -1562, -5.9, 2.1, 2.8), ...row(3, -302, -1577.9, 5.9, 0.67, 0.113), ...row(6, -299, -1601.1, 5.8, 0.66, 0.113), ...row(4, -349.4, -1609.4, 5.7, 2.6, 0.43)];
export const CLEAR = [[-361, -1600, -319, -1568]];
