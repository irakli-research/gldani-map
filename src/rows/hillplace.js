// Vekua street north of the crossing with Jabidze street, and the street along the lake side at its end: trees, lamps, parked cars, waste containers and
// paved ground, read off street photographs of June 2024 (Mapillary, "mapilarria", CC BY-SA 4.0), good to about 2 m near the road and 5 m behind it.
const HALF = Math.PI / 2;
export const TREES = [
  // the lake side: two trees before the car service, a dark bush behind the retaining wall
  [212.3, 1088.7, 'B', 6.6, 0.42], [203, 1089.1, 'B', 5, 0.4],
];
export const BARE = [[176, 1084, 325, 1092], [325, 1084, 372, 1099]];
/** Walls and fences of the map that are not there, or that stand in the models of src/rows/lakeroad.js: all those that lie wholly in one of these */
export const AWAY = [[324, 1088, 367, 1103], [312, 1084, 321, 1102], [219, 1083, 226, 1104]];
export const LAMPS = [319.9, 288.3, 259.9, 228.5, 196.5, 169.5].map((x) => [x, 1088, -HALF]);
export const LAMPED = [[160, 1083, 353, 1090]];
/** Cars before the villa and the car service; which cars is made up */
export const CARS = [[237.6, 1087.9, 0.06], [217.2, 1088.4, 0.12], [207.6, 1087.6, 0.05], [195.4, 1088.6, 0.9], [191.8, 1088.8, 0.95], [188.4, 1088.9, 1], [180.2, 1085.9, 0.02], [309.4, 1088.7, 0.04], [317, 1093.6, 1.5]];
export const BINS = [[341.2, 1086.2, HALF], [222.4, 1086.3, HALF]];
const strip = (kind, x0, x1, y0, y1) => [kind, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]];
export const SURFACES = [
  strip('verge', 236, 275.6, 1088.9, 1090.7), strip('asphalt', 180, 222, 1088.4, 1093.6), strip('verge', 222, 236, 1088.9, 1091.4), strip('asphalt', 283.9, 325, 1088.4, 1092.4), strip('asphalt', 254, 258, 1088, 1093.2),
];
