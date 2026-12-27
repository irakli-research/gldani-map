// Round the church of the Holy Archangels, x 95 to 210, y 228 to 292: paving, path, lawn, fences, trees and the forecourt of the shops across the street.
// Read off one photograph from a roof to the south on the page of the parish (looked at only) whose camera was worked out; the fence towards the south and east is that of the map data.
const HALF = Math.PI / 2;
/** Where the wall towards the street leaves the gable of the long house, and the turn of the axes that run from there along the street towards the south */
export const GATE = [147.4, 267.6, -2.022], STONE = [149.6, 243];
/** A place at the wall on the board: x metres along it towards the south, y into the yard */
export const inYard = (x, y) => { const c = Math.cos(GATE[2]), s = Math.sin(GATE[2]); return [GATE[0] + x * c - y * s, GATE[1] + x * s + y * c]; };
export const TREES = [
  // the bed before the shop of the parish: two clipped cypresses, oleanders, low green; a young tree behind the wall by the gate
  [173.6, 288.55, 'C', 3.1, 0.17], [170.6, 288.85, 'C', 3.4, 0.17], [167.2, 289.15, 'E', 2, 0.5], [175.4, 288.4, 'E', 1.2, 0.6], [178.4, 288.15, 'E', 1.7, 0.42], [180, 287.95, 'E', 1, 0.6], [142.6, 246.4, 'F', 4.6, 0.34], [141.2, 244.6, 'E', 1.8, 0.5]];
export const BARE = [[131, 228, 187, 292]];
export const LAMPS = [], LAMPED = [];
/** Cars and a small lorry before the shops */
export const CARS = [[121.4, 255.6, 0.42], [124.6, 262.2, 0.5], [128.4, 269.4, 0.44], [131.8, 276.8, 0.52]];
export const AWAY = [[134, 238, 207, 288.5]], OPEN = [[108, 230, 142, 286]], FRONT = [];
/** The fence of thin bars on the other sides of the yard */
export const BARS = [[[134.4, 232.6], [185.6, 238.4], [206.8, 285.2], [204.9, 286.2], [194.5, 286.8], [182.4, 287.3]]];
export const SURFACES = [['lawn', [[134.4, 232.6], [185.6, 238.4], [206.8, 285.2], [204.9, 286.2], [182.4, 287], [176, 279], [152.6, 265], [147.4, 267.4], [138, 247.6]]],
  ['#b7b3a8', [[144.6, 258.4], [146.8, 262.4], [147.6, 267.4], [152.3, 265.2], [159, 278.4], [167.6, 281.9], [181.7, 280.7], [182, 284.8], [188, 284.5], [191.5, 267.7], [182, 261.6], [166.4, 251.7], [155, 251.5], [147.2, 252.6], [143.4, 252.4], [142.2, 253.8]]], ['#b7b3a8', [[137.6, 233.4], [139.2, 232.8], [142.6, 240.4], [147.8, 252.4], [145.4, 253.2], [141, 241.6]]],
  // the bed; the forecourt of the shops
  ['earth', [[165.4, 288.4], [182, 286.7], [182.2, 288.3], [165.8, 289.9]]], ['#a5a199', [[109.4, 250], [127.6, 285.6], [134.6, 283.2], [116.6, 246.2]]]];
