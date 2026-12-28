// Plan of the covered market by the metro: where its roofs, posts, counters and sellers are. Shared by the model, by whoever walks through and by the crowd.
// Outlines and steps of the roofs after satellite pictures of 2024 and 2025. How high they are over the floor, that the hall is open between its posts, the long aisles and the
// islands of counters with the sellers in their middle follow two photographs taken inside, looked at only. Which goods lie where, and how many islands there are, is assumed.
// Places on the board, heights above the zero of the map; `V` turns y into that of the model, whose axes are counted from (0, -1340).
export const V = (y) => y + 1340, ZERO = 28;
const HALF = Math.PI / 2, box = (a, b, c, d) => [[a, V(b)], [c, V(b)], [c, V(d)], [a, V(d)]], slope = (y0, z0, y1, z1) => (_, y) => z0 + ((z1 - z0) * (y - V(y0))) / (y1 - y0), level = (z) => () => z, at = (P) => P.map(([x, y]) => [x, V(y)]);
export const WHITE = '#d3d5d2', LOW = 31.4, WEST_LOW = 32.2, NORTH_LOW = 33.9;
const ARM = 0.7155, arm = (x, y) => { const d = (x - 74) * Math.sin(ARM) - (y - V(-1342.4)) * Math.cos(ARM); return 33.1 - 0.045 * d; }, south = slope(-1342, 33.25, -1323, 34.75), NORTH = [-1318, 34.65, -1301, 34.3];
/** Roofs over the open hall: corners, height, colour, turn of the ribs. From the north to the south; what lies in front of a step is lower */
export const ROOFS = [
  // the great roof: its ridge at y -1318, a gutter five metres south of it, then the higher roof over the south half
  [box(12.5, -1318, 62, -1301), slope(...NORTH), WHITE], [box(62, -1318, 87.5, -1307), slope(...NORTH), WHITE], [box(16.1, -1323, 87.4, -1318), slope(-1323, 33.95, -1318, 34.65), WHITE],
  [box(16.1, -1342, 73, -1322.9), south, WHITE], [at([[73, -1338.4], [83.5, -1332.6], [83.5, -1322.9], [73, -1322.9]]), south, WHITE], [at([[83.5, -1332.6], [88.9, -1328.2], [87.4, -1322.9], [83.5, -1322.9]]), south, WHITE],
  [box(21.6, -1349.6, 74, -1341.9), slope(-1349.6, 32.45, -1342, 32.95), WHITE], [box(24.4, -1353.7, 66, -1349.5), slope(-1353.7, 32.05, -1349.6, 32.25), WHITE], [box(66, -1355.4, 74, -1349.5), slope(-1355.4, 32, -1349.6, 32.27), WHITE],
  // the strip along the row of shops, a pale crossing in it
  [box(6.2, -1337.2, 12.6, -1319.4), level(34.45), WHITE, HALF], [box(6.2, -1319.4, 12.6, -1318), level(34.4), '#9aa1a3', HALF], [box(6.2, -1318, 12.5, -1291), level(34.45), WHITE, HALF], [box(12.6, -1342, 16.1, -1317.9), level(34.35), WHITE, HALF], [box(22.5, -1301, 30, -1293.2), level(34.2), WHITE],
  // the arm to the north-east
  [at([[74, -1355.4], [79, -1355.6], [89, -1344.8], [74, -1342]]), arm, WHITE, ARM + HALF], [at([[89, -1344.8], [104.7, -1327.6], [98.2, -1319.9], [74, -1342]]), arm, WHITE, ARM + HALF]];
/** Sheets over closed shops, and the grey band that lies on the arm */
export const LEAN = [
  [box(94.6, -1301, 109.8, -1294), level(33.8), WHITE], [at([[101.6, -1307], [105.6, -1306.6], [113.4, -1298.4], [101.6, -1301]]), level(33.75), WHITE], [at([[101.6, -1301], [113.4, -1298.4], [109.8, -1294], [101.6, -1294.2]]), level(33.78), WHITE],
  [box(75.4, -1307, 101.8, -1301), slope(-1307, 33.5, -1301, 33.8), '#ccc6b8'], [box(87.5, -1314.2, 101.8, -1307), slope(-1314.2, 32.8, -1307, 33.3), '#8b979c'], [at([[83, -1334.5], [84.2, -1335.4], [98.8, -1321.7], [97.6, -1320.4]]), (x, y) => arm(x, y) + 0.3, '#a3a59d', ARM + HALF]];
/** Flat grey roofs over shops along the north side and in the south-west corner */
export const FLAT = [[box(12.6, -1301, 22.5, -1293.2), NORTH_LOW + 0.1, '#8d8e87'], [box(30, -1301, 75.2, -1294), NORTH_LOW, '#85867f'], [box(75.2, -1301, 94.6, -1294), NORTH_LOW, '#b0a184'], [box(62, -1307, 66.2, -1301), NORTH_LOW - 0.1, '#75776f'], [box(66.2, -1307, 75.4, -1301), NORTH_LOW - 0.05, '#8b8b83'],
  [box(33, -1360, 66, -1353.7), LOW, '#93958f'], [at([[8.2, -1344.4], [27.7, -1364.4], [33, -1364.4], [33, -1353.7], [24.4, -1353.7], [21.6, -1342], [12.6, -1342], [12.6, -1337.2], [6.4, -1337.2]]), WEST_LOW, '#8f8d84']];
export const within = (R, x, y) => { let c = false; for (let i = 0, j = R.length - 1; i < R.length; j = i++) { const [a, b] = R[i], [p, q] = R[j]; if (b > y !== q > y && x < ((p - a) * (y - b)) / (q - b) + a) c = !c; } return c; };
/** Height of the lowest open roof over a spot of the model, or null outside the hall */
export const roofOver = (x, y) => { let h = null; for (const [P, z] of ROOFS) if (within(P, x, y)) { const t = z(x, y); if (h === null || t < h) h = t; } return h; };
/** Height of the top above the zero of the model */
export const hallTopAt = (x, y) => { let h = 3.4; for (const L of [ROOFS, LEAN]) for (const [P, z] of L) if (within(P, x, y)) h = Math.max(h, z(x, y) - ZERO); for (const [P, z] of FLAT) if (within(P, x, y)) h = Math.max(h, z - ZERO + 0.25); return h; };

// ---- islands of counters: two rows back to back, 7.4 m long, the sellers between them
export const LONG = 7.4, DEEP = 1.45, STEP = 4.9; const COL = (i) => 18.3 + 9.8 * i, S45 = Math.SQRT1_2;
/** Rows of islands along x: middle line, first and last column, what is sold there (food, cloth) */
const ROWS = [[-1308.1, 0, 3, 'cloth'], [-1313, 0, 6, 'food'], [-1318, 0, 6, 'food'], [-1327.2, 0, 6, 'food'], [-1332.2, 0, 6, 'food'], [-1337.1, 0, 5, 'food'], [-1342, 1, 5, 'food'], [-1349.5, 2, 5, 'cloth']];
/** A spot of the arm: u along its middle line, v to the left of it */
export const inArm = (u, v) => [76.2 + (u - v) * S45, V(-1348.6) + (u + v) * S45];
/** Middle in the axes of the model, turn, goods, number */
export const ISLANDS = [...ROWS.flatMap(([y, a, b, sort]) => Array.from({ length: b - a + 1 }, (_, i) => [COL(a + i), V(y), 0, sort])), ...[-2.7, 2.7].flatMap((v) => [8.7, 18.5, 28.3].map((u) => [...inArm(u, v), Math.PI / 4, 'food']))].map((q, i) => [...q, i]);
/** Show-cases along the posts under the gutter: they look to the south on the main aisle */
export const CASES = { y: V(-1322.8), from: 17.2, to: 79, step: STEP, deep: 0.8 };
/** Lines of posts along x and how far they reach */
export const LINES = [[-1301.5, 13, 61], [-1308.1, 13, 86], [-1313, 13, 86], [-1318, 13, 86], [-1322.95, 13, 86], [-1327.2, 13, 86], [-1332.2, 13, 82], [-1337.1, 13, 73], [-1341.95, 22, 73], [-1349.55, 25, 73.5], [-1353.5, 25, 73.5]];
export const POSTS = LINES.flatMap(([y, a, b], line) => Array.from({ length: 15 }, (_, i) => 15.85 + STEP * i).filter((x) => x > a && x < b && roofOver(x, V(y) + 0.02) !== null).map((x) => [x, V(y), line]));
export const ARMPOSTS = [-5.7, -2.7, 2.7, 5.7].flatMap((v) => [1.1, 6.25, 11.15, 16.05, 20.95, 25.85, 30.75, 34.6].map((u) => [...inArm(u, v * (1 - Math.max(0, Math.abs(v) - 3) * 0.0026 * u)), u, v]));
/** Is a spot of the model taken by a counter? */
export const taken = (x, y) => { for (const [u, v, a] of ISLANDS) { const c = Math.cos(a), s = Math.sin(a), p = (x - u) * c + (y - v) * s, q = (y - v) * c - (x - u) * s; if (Math.abs(p) < LONG / 2 + 0.1 && Math.abs(q) < DEEP + 0.05) return true; } return y > CASES.y - 0.05 && y < CASES.y + CASES.deep + 0.1 && x > CASES.from && x < CASES.to && (x - CASES.from) % CASES.step < CASES.step - 1.1; };
/** Room to walk under the roof, above the zero of the model; null where one cannot */
export const hallOpen = (x, y) => { const h = roofOver(x, y); return h === null || y > V(-1292) /* the wall at the north end */ || taken(x, y) || FLAT.some(([P]) => within(P, x, y)) ? null : h - ZERO - 0.45; };
/** Whoever sells inside: place and the way they look; shown only to those who come within `near` metres */
const seller = (x, y, a, i) => ({ x, y: y - 1340, a, kind: 'table', sits: 0, near: 46, i: 500 + i });
export const INSIDE = [...ISLANDS.flatMap(([x, y, a, , i]) => [-1, 1].filter((s) => (i * 3 + (s > 0)) % 4 !== 1).map((s) => { const u = s * (1.1 + ((i * 7) % 5) * 0.3), v = s * 0.32, c = Math.cos(a), d = Math.sin(a); return seller(x + u * c - v * d, y + u * d + v * c, a + s * HALF, i * 2 + (s > 0)); })), ...Array.from({ length: 12 }, (_, i) => seller(CASES.from + CASES.step * i + 1.7, CASES.y + 1.25, -HALF, 200 + i))];
/** Lamps for the light on the floor at night: from the middle of the model, height, reach, strength */
export const MARKET_LAMPS = { metrohall: [...[-1305, -1315.5, -1325, -1334.6, -1345.6].flatMap((y) => [24, 42, 60].map((x) => [x, V(y), 3.6, 14, 0.34, 2.55])), [80, V(-1315.5), 3.6, 14, 0.34, 2.55], [80, V(-1327), 3.6, 14, 0.34, 2.55], ...[8, 22].map((u) => [...inArm(u, 0), 3.4, 13, 0.34, 2.55])] };
/** Daylight that comes in between the posts: rectangles of the board and parts of sixteen of the sky */
export const MARKET_LIGHT = [[6.2, -1355.4, 88.6, -1291], [74, -1355.6, 104.8, -1319.6], [99.8, -1317.8, 120.8, -1298.8]].map((g) => [...g, 10]);
