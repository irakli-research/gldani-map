// The street before the police building and its lawn, x -8 to 104, y -42 to 40: island in the middle, lamps, trees, paving, parked cars.
// Read off street photographs of June 2024 (KartaView, CC BY-SA 4.0), whose cameras were worked out together: good to about a metre. The street of the photographs is turned
// by some four degrees against its kerbs on the map; here everything stands in the same distance from the kerb as there. Assumed: the eastern end of the island, one lamp
// of the south side, trees behind others; which cars stand there is made up.
/** Edges of the island at x between the two carriageways, south and north */
const SOUTH = (x) => -24.3 + 0.0875 * (x - 57), NORTH = (x) => -20.9 + 0.083 * (x - 57);
/** Its outline, counter-clockwise: in the west it widens to a triangle between the crossings, in the east it leans towards Vekua street */
export const ISLAND = [[-6.4, -31.6], [0, -31.9], [6.5, -31.4], [11, -30.6], [16, SOUTH(16)], [36, SOUTH(36)], [57, SOUTH(57)], [76, SOUTH(76)], [96, SOUTH(96)], [99, -21.9], [103.2, -18.9], [102.6, -18.3], [97, NORTH(97)], [76, NORTH(76)], [57, NORTH(57)], [36, NORTH(36)], [16, NORTH(16)], [4, -24.6], [-2.4, -24.9], [-5.6, -27], [-7.6, -30.4]];
/** Line of the green fence of the park along the south pavement, its opening for cars, how it goes on */
export const FENCES = [[[81, -32], [57, -34.2], [42.4, -35.6]], [[39.4, -35.7], [23, -38.3], [0, -40], [-3.4, -40.7]]];
/** Slim black lamps: [x, y, where the arm points] */
const SLIM = 0.09;
export const LAMPS = [[68.3, -13.6, SLIM - Math.PI / 2], [31.8, -16.4, SLIM - Math.PI / 2], [55, -32, SLIM + Math.PI / 2], [81.4, -29.6, SLIM + Math.PI / 2], [28, -34.5, SLIM + Math.PI / 2], [3.6, -36.8, SLIM + Math.PI / 2]];
export const LAMPED = [[71, -15, 74.5, -11], [22, -37, 26, -33], [57, -2.5, 60.5, 1.5]];
/** Iron balls along the edge of the island where people cross */
export const BALLS = [[-1.6, -25.4], [0, -25.3], [1.6, -25.2], [3.2, -25.1], [4.8, -25], [6.4, -25], [8, -24.9], [-4.9, -27.2], [-5.9, -28.7]];
export const TREES = [
  // on the lawn: two spruces by the flags, bushes round the stone with the names, conifers and leafy trees behind them
  [35.3, -5.5, 'D', 6.3, 0.34], [37.5, -4.8, 'D', 5.4, 0.34], [28.6, -4.4, 'F', 2.9, 0.5], [25, -1.4, 'F', 2.6, 0.5], [40.4, -4.6, 'F', 2, 0.5], [19.2, -8.8, 'S', 1.1], [21.4, -9.2, 'S', 1], [17, -8.2, 'S', 1.2], [23.6, -9.6, 'S', 0.9],
  [17.4, 1.2, 'F', 7.4], [21.6, 3.6, 'F', 7], [15.6, -4.4, 'F', 6.4], [23.4, 8.2, 'F', 7.8], [19.8, 9.6, 'D', 8.4], [22.6, 14.6, 'D', 9], [24.8, 21.4, 'F', 7], [28.6, 24.6, 'D', 7.6], [35, 24.4, 'F', 6.4], [42.6, 22.8, 'F', 6], [13.4, -10.6, 'F', 5.6], [9.6, -12.6, 'F', 5.2],
  // on the grass across the drive: blue-green junipers, limes
  [63.9, -10.5, 'D', 3.8, 0.42], [62.9, -5.9, 'D', 4, 0.42], [69.5, -10.6, 'F', 3.9, 0.46], [69, -4.2, 'F', 5, 0.44], [75.2, -7.4, 'F', 4.8, 0.44], [80, -9, 'F', 4.2, 0.44],
  // behind the fence of the park
  [34.6, -38.8, 'F', 6.4, 0.44], [30.6, -38.6, 'F', 7.8, 0.4], [25.4, -40.2, 'F', 8.4, 0.4], [20.6, -41.4, 'F', 9, 0.4], [15.6, -42, 'F', 7.6], [10.4, -42.4, 'F', 7], [5.4, -42.8, 'F', 8.2], [0.6, -43.2, 'F', 7.6], [-3.6, -44, 'F', 6.4], [47.4, -37.6, 'F', 5.4], [52.6, -37, 'F', 5.8], [59.6, -36.4, 'F', 5], [66, -35.6, 'F', 6.6], [72.6, -35, 'F', 5.4],
  // tall conifers on the slope across Khizanishvili street
  [-16.4, 10.4, 'D', 17, 0.3], [-18.6, -0.6, 'D', 14, 0.32], [-24.6, 7, 'D', 18, 0.3], [-14.6, 16, 'D', 13, 0.32],
];
export const BARE = [[36, -15.6, 42.5, -6], [-9, -33, 12, -23], [24, -8, 45, 6], [38, -44, 45, -34]];
/** No car by rule: those on the north kerb stand along the island instead */
export const CLEAR = [[55, -12, 59.6, -4], [4, -32, 100, -22]];
export const SURFACES = [
  ['lawn', [[5.7, -17.1], [55.4, -13.2], [59.2, 0], [63, 13.6], [31, 28.2], [9.4, 0], [2.6, -13.4], [3.4, -16]]],
  ['slabs', [[36.8, -7.4], [41, -7.4], [43.4, -3], [41.6, 0.4], [38.6, 3], [33.4, -2.4], [26.4, 4.4], [24.4, 2.4], [32.6, -5.4]]],
  ['lawn', [[61.2, -12.5], [82, -10.7], [83.8, -4], [66, -1.4], [64.2, -2]]],
  // the way into the park through the gate, across the pavement
  ['asphalt', [[38.6, -33], [46.2, -32.3], [43, -35.6], [43.6, -44], [40, -44.4], [39.2, -35.8]]],
];
/** Cars along the island: [kind, x, side, colour] */
const ROW = [['sedan', 77, -1, '#a9adb0'], ['sedan', 60.6, -1, '#353a42'], ['van', 52, -1, '#e8e8e5'], ['van', 43.6, -1, '#9aa0a5'], ['van', 36.4, -1, '#e4e2dc'], ['van', 28.8, -1, '#8c3a34'], ['van', 20.8, -1, '#cdbf9c'], ['suv', 85.2, -1, '#6f757a'],
  ['van', 87.4, 1, '#ecece9'], ['hatch', 80, 1, '#2b323c'], ['van', 69.4, 1, '#a8322e'], ['van', 61.6, 1, '#eeeeeb'], ['sedan', 54, 1, '#1f2226'], ['van', 45, 1, '#ebebe8'], ['suv', 37.4, 1, '#8d9296'], ['van', 28.6, 1, '#e6e6e3'], ['hatch', 20.2, 1, '#7c2f2c']];
export const PARKED = ROW.map(([kind, x, s, col], i) => [kind, x, s < 0 ? SOUTH(x) - 1.5 : NORTH(x) + 1.1, (s < 0 ? Math.PI : 0) + 0.085 + 0.02 * Math.sin(i * 2.3), col]);
