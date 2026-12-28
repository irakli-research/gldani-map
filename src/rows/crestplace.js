// The side street by the footbridge that climbs from Vekua street, and the way for people on foot behind the row of shops at y -913 to -1019: trees, bare ground,
// parked cars, surfaces, the crossing, and those who sell second-hand things behind the row. The climb, the walls and the stair follow street photographs of June
// 2024 (KartaView, CC BY-SA 4.0). No open photograph shows the way behind the row: that shops open on it and that people sell old things there is known
// from a resident; where each of them stands, and what lies before them, is made up.
const HALF = Math.PI / 2;
/** Old pines in the yard behind the painted wall, bare up to above the roofs (a sixth value: metres by which the crown is raised; the thick trunks, and a fourth beside the bridge, stand in vetclinic.js), others behind the red house, thick green behind the black shop, planes between the pavilion and the row */
export const TREES = [[5.45, -884.2, 'N', 11, 0.36, 3.6], [5.35, -886.35, 'N', 11.5, 0.35, 3.6], [5.55, -888.4, 'N', 11, 0.37, 3.6], [5.5, -879.75, 'N', 10.5, 0.34, 5], [8.9, -879.9, 'N', 10.5, 0.34, 3.8], [10.6, -877.6, 'N', 13.5, 0.34], [11.6, -870.6, 'N', 12.5, 0.34], [11, -864.3, 'N', 13, 0.36], [10.4, -852.4, 'N', 14, 0.42], [10.2, -847.6, 'N', 14, 0.4], [15.4, -876, 'N', 13, 0.34], [15.6, -884.4, 'B', 13, 0.42], [21, -886.4, 'B', 14, 0.44], [21, -877.4, 'B', 13, 0.44], [26.4, -889, 'B', 12.5, 0.44], [5.1, -909.5, 'B', 13, 0.4], [11, -920.6, 'B', 15, 0.42]];
export const BARE = [[-3.6, -892, 19.6, -866.5], [-3.6, -866.5, 10, -844], [9, -899.6, 20, -888], [-3.4, -911.8, 9, -899.6], [4.4, -1023.9, 12.4, -905.6], [-3.2, -1023.9, 4.6, -1019.3]];
export const LAMPS = [], LAMPED = [[-3.4, -911.8, 24, -893]], AWAY = [[-3.6, -912, 24, -866.5], [3.6, -1024, 14, -905]], OPEN = [[-3.4, -911.8, 24, -866.5], [3.6, -1024, 14, -905]], FRONT = [[8.6, -900, 21, -886]];
/** In the yard before the red house side by side with their backs to the street, before the black shop, and at the crest; none before the painted wall, so that its pictures are seen */
export const CARS = [[14.6, -897.7, 0.04], [26.4, -907.2, Math.PI + 0.03], [32.2, -907.4, Math.PI]];
export const BINS = [];
export const SURFACES = [
  ['asphalt', [[-3.7, -899], [3.4, -899], [3.4, -844.9], [-3.7, -844.9]]], ['slabs', [[8.6, -899.6], [19.6, -899.2], [19.6, -893.6], [11, -893.6], [8.6, -891.6]]],
  ['earth', [[3.86, -889.9], [6.9, -889.9], [6.9, -882.6], [3.86, -882.6]]], ['slabs', [[6.9, -892.4], [8.4, -892.4], [8.4, -882.6], [6.9, -882.6]]], ['slabs', [[6.3, -892.4], [6.9, -892.4], [6.9, -889.9], [6.3, -889.9]]],
  ['earth', [[-2.3, -911.3], [-2.4, -908.9], [0.4, -907.9], [4.8, -907], [8.6, -906.8], [8.4, -908.4], [5.2, -911.3]]], ['verge', [[-0.6, -910.4], [-0.8, -908.9], [1.6, -908.3], [4, -908], [2.6, -909.9]]],
  ['slabs', [[4.4, -913.4], [5, -911.3], [8, -908.3], [8.7, -908.1], [8.8, -918], [8.1, -921], [7.9, -1008], [7.3, -1018], [7.2, -1023.6], [3.9, -1023.6], [3.9, -996.8], [4.4, -995.6]]],
  ['earth', [[8.1, -921], [9.6, -919.4], [11.2, -921], [11, -1008], [10.2, -1018], [7.3, -1018], [7.9, -1008]]]];
/** Zebra crossings that are plain white and stand a little off their place in the map data: [x, y there, x, y, turn, width] */
export const PLAIN = [[-4.7, -904, -2.6, -903.6, 0.05, 7]];

/** The way behind the row, from the side street to the stair that leads down between the houses to Vekua street */
export const ROUTE = { line: [[8.1, -907.4], [6.9, -909.6], [6.6, -913.4], [6.3, -921], [6.1, -940], [6, -975], [5.8, -1000], [5.7, -1018.6], [5.3, -1020.2], [4.6, -1020.2], [-3.1, -1020.2], [-5.4, -1020.4]], busy: 1.5 };
/** Steps up beside the end wall of the row, and down through the gap: [x of the foot, x of the head, y from, y to, height of the foot, height of the head, steps, landing [x, x]] */
export const STAIRS = [{ x: [-2.9, 4.55], y: [-913.4, -911.45], z: [43.1, 46.05], n: 19, rest: [-1.6, -0.5], at: 4 }, { x: [-2.6, 4.5], y: [-1020.95, -1019.45], z: [38.65, 41.95], n: 20, rest: [3.3, 4.5], at: 20 }];
/** Bends of a stair: [x, height] */
export const bends = ({ x, z, n, rest, at }) => { const h = z[0] + ((z[1] - z[0]) * at) / n; return [[x[0], z[0]], [rest[0], h], [rest[1], h], [x[1], z[1]]]; };
/** Height of these steps at a spot, or null */
export const steps = (x, y) => { for (const s of STAIRS) if (y > s.y[0] && y < s.y[1] && x > s.x[0] && x < s.x[1]) { const B = bends(s), i = B.findIndex((b) => b[0] >= x), [a, b] = [B[i - 1], B[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); } return null; };

/** Those who sell: [y, kind of stand, sits]. They sit or stand between the trees with their backs to them and look at the shops. cloth: things on the ground; table; rack: clothes on a rail */
export const STALLS = [[-922.6, 'table', 1], [-930.7, 'cloth', 1], [-934.6, 'rack', 0], [-941.7, 'cloth', 1], [-946.4, 'cloth', 0], [-953.7, 'table', 1], [-958.2, 'cloth', 1], [-965.7, 'cloth', 1], [-970.2, 'rack', 0], [-977.8, 'cloth', 1], [-982.4, 'table', 0], [-989.6, 'cloth', 1], [-994.3, 'cloth', 1], [-1001.8, 'table', 1], [-1005.4, 'cloth', 0]].map(([y, kind, sits], i) => ({ x: 8.75 + 0.12 * Math.sin(i * 2.3), y, a: Math.PI, kind, sits, i }));
/** By day and in dry weather */
export const market = (hour, wet) => hour > 9 && hour < 18.5 && !(wet > 0.05);
/** Doors of the shops behind the row, for those who go in and out: [x, y] */
export const DOORS = [[5.5, -917.9], [5.5, -924.6], [5.4, -931.6], [5.4, -938.6], [5.1, -943.2], [5.1, -952.9], [5.1, -961.2], [5.1, -965.6], [5.1, -969.2], [5.1, -983.4], [5.1, -990.2], [4.6, -999.8], [4.6, -1008.6], [4.6, -1014.8]];
