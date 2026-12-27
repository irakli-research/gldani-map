// Jabidze street from Vekua street to the baths: trees, lamps, parked cars, waste containers and paved ground, read off street photographs of June 2024
// (Mapillary, "mapilarria", CC BY-SA 4.0). Along the street they are good to about 5 m. The great planes on the south side stand closer than they could be
// told apart, so their row is evenly spaced; the shrubs between are set where a photograph shows green, without a place of their own.
const row = (xs, y, wave, make) => xs.map((x, i) => make(x + 0.6 * Math.sin(i * 2.7), y + wave * Math.sin(i * 1.9 + 0.7), i)), HALF = Math.PI / 2;
/** Young cypresses on the bank before the hall for car inspections, along Vekua street */
export const YOUNG = [[281.6, 426.2], [281.9, 429.4], [282.3, 436.2], [282.6, 440.6], [283, 445.4]];
/** What grows between the wall of the padel courts and the pavement, on an aerial photograph: young trees and shrubs, grown together */
export const HEDGE = [[285.9, 456.5, 'D', 4.2, 0.3], [286.6, 459.8, 'S', 2.1], [285.3, 461.6, 'D', 4.8, 0.32], [286.9, 463.6, 'S', 1.8], [285.6, 465.8, 'S', 2.4], [286.5, 468.4, 'D', 3.9, 0.32], [285.2, 470.6, 'S', 2], [286.7, 472.4, 'S', 1.7], [286.2, 453.8, 'S', 1.8], [234.3, 468.5, 'D', 6.5, 0.3], [241.6, 468, 'S', 2], [240.9, 471, 'S', 1.7]];
export const TREES = [
  ...YOUNG.map(([x, y], i) => [x, y, 'C', 4.4 + ((i * 7) % 5) * 0.55, 0.075]), ...HEDGE, [270.5, 395.6, 'B', 7.5], [283.6, 397.4, 'B', 5], [287, 396, 'S', 1.3],
  // North side, from the corner with Vekua street
  [332.2, 408.6, 'C', 8], [330.6, 409.4, 'C', 7], [320.5, 407.4, 'S', 1.6], [323.6, 407, 'S', 1.9], [326.4, 407.8, 'S', 1.5],
  [350.3, 407.4, 'B', 13], [354.6, 408.8, 'S', 1.7], [355, 413, 'B', 13.5], [362.5, 408.2, 'B', 12], [369.3, 410.6, 'S', 2.1], [376.2, 411.4, 'N', 14], [383.5, 412, 'N', 13], [387.8, 405.6, 'B', 14], [391.2, 411.2, 'S', 2.4], [394.8, 409.4, 'S', 2.3], [398.4, 410.8, 'S', 2.2], [402, 408, 'S', 2.1], [405.6, 408.6, 'S', 1.7], [396, 414, 'D', 13, 0.27], [404.5, 414.5, 'D', 12, 0.27],
  [424, 408.4, 'B', 11.5], [427.6, 410.6, 'S', 1.8], [430, 408.5, 'B', 12], [439, 408.2, 'B', 13], [446, 411.4, 'N', 11], [450.5, 414, 'N', 13], [457, 418.5, 'D', 14, 0.27], [463.5, 419, 'N', 12], [433, 415.5, 'B', 11], [443, 418.5, 'B', 12],
  [474.5, 408.7, 'B', 12], [479.6, 409.6, 'B', 16], [493, 410, 'B', 13.5], [505, 409.8, 'B', 14], [512.6, 410.4, 'B', 13.5], [521, 409.6, 'B', 12], [528.5, 410.2, 'B', 11.5],
  [543.5, 409.4, 'B', 12], [551, 409.8, 'B', 13], [558, 408, 'B', 16], [567.5, 408.2, 'S', 2.2], [571, 408.8, 'S', 2.6], [575.2, 407.6, 'S', 2.4], [575, 419.4, 'D', 14, 0.27], [587, 418, 'D', 12.5, 0.27], [583.5, 407.8, 'S', 1.3],
  [601.6, 409, 'B', 12], [606.6, 409.4, 'S', 2], [610.4, 409.2, 'S', 1.6], [613.8, 408.8, 'S', 2.1], [618, 408.6, 'B', 13.5], [627, 408.3, 'B', 14.5], [629.8, 409.4, 'B', 11.5],
  [640.6, 408.4, 'B', 11], [646, 409.6, 'D', 17, 0.27], [655.6, 406.2, 'S', 1.5], [661.2, 406, 'S', 1.2], [673, 407, 'D', 18, 0.27], [679.4, 406, 'S', 1.4], [685.2, 405.8, 'D', 17, 0.27], [696.6, 406.6, 'B', 4.6], [710, 405.6, 'D', 18, 0.27], [712.6, 407.4, 'S', 1.7], [719.8, 407.4, 'L', 5], [723.4, 405.6, 'D', 17, 0.27], [729.6, 406.4, 'S', 1.4], [739.6, 407.2, 'B', 4.2],
  // Dark conifers behind the garden wall
  [651, 413.4, 'N', 14], [659.5, 414, 'N', 15], [668, 413, 'N', 14], [678.4, 413.8, 'N', 15], [688.6, 413, 'N', 13], [716, 413.4, 'N', 14], [731.6, 414, 'N', 13], [739, 413, 'N', 14],
  // Two old pines on the round island before the cake shop
  [755.6, 405.2, 'N', 17], [758.8, 406.2, 'N', 16], [757.6, 403.6, 'N', 14],
  // South side: planes along the pavement, a row of shrubs behind
  ...row([350, 358.5, 367, 375.5, 384, 392.5, 401, 409.5, 418, 426.5, 435], 390.4, 0.5, (x, y, i) => [x, y, 'B', 15.5 + (i % 3)]), ...row([452, 461, 470, 480, 489, 498, 508, 517, 527, 537, 547, 557, 566, 576, 585], 390.6, 0.5, (x, y, i) => [x, y, 'B', 14 + ((i * 2) % 4)]),
  [603.4, 389.4, 'B', 8.5], [609.6, 388.6, 'B', 9], [621, 388, 'B', 11.5], [628.4, 387.4, 'B', 8], [634.4, 388.8, 'B', 8.5], [651.4, 388.8, 'B', 11], [658, 388.6, 'B', 11], [664, 389.4, 'B', 6.5], [694.6, 389.6, 'B', 9.5], [703, 389.2, 'B', 10.5], [712, 389, 'B', 11], [720.6, 388.6, 'B', 10.5], [729, 389, 'B', 11], [736.4, 389, 'B', 12],
  ...row([371, 380, 388, 397, 405, 414, 422, 431, 456, 465, 475, 484, 494, 503, 512, 522, 532, 542, 552, 562, 571, 581, 606, 615, 625, 632], 387.4, 0.5, (x, y, i) => [x, y, 'S', 1.7 + 0.3 * (i % 4)]),
];
/** Road, pavements and the strip before the wall: what the rule had planted there goes */
export const BARE = [[230, 402, 290, 424], [686, 385, 694, 389], [279, 424, 288.6, 475], [340, 388.4, 745, 404], [326, 403, 412, 412.5], [416, 403, 466, 411.5], [470, 403, 531, 411.6], [538, 403, 590, 410], [598, 403, 634, 411], [638, 403, 748, 409.6], [749, 400, 787, 410], [676, 411, 700, 418]];
/** Lengths of wall in the map that are not there: one along the kerb before the cake shop, one that the building stands on, one drawn beside the garden wall of src/rows/jabidze.js, the kerbs of the gas station by the padel courts */
export const GONE = [[225, 489.5, 282, 505], [752, 404, 768, 407], [753, 409, 827, 412.5], [646, 408, 742, 411.5]];
/** Zebra crossings over the mouths of side streets: [x, y, direction of the side street, width] */
export const CROSS = [[341.4, 408.4, 1.5708, 5], [414.4, 407.6, 1.5708, 5], [468.4, 407.4, 1.5708, 5]];
/** Old concrete lamp posts on the south kerb, the only side that has any */
export const LAMPS = [443, 470, 504, 552, 575, 623, 659, 688, 735].map((x) => [x, 392.5, HALF]);
export const LAMPED = [[325, 384, 746, 407], [252, 486, 270, 500]];
/** The parked row on the south kerb with its gaps before the side streets, faces to the east; five cars across the drive from the supermarket, made up */
export const CARS = [...Array.from({ length: 14 }, (_, i) => 354 + i * 5.9), 457, 463.2, 484, ...Array.from({ length: 14 }, (_, i) => 497 + i * 6), 603, 609.2, ...[660, 666.4, 673, 679.2, 686.4, 693, 699.6, 722].filter((x) => x !== 673)].filter((x) => x < 436 || (x > 450 && x < 586) || x > 600).map((x, i) => [x + 0.3 * Math.sin(i * 2.1), 394.5 + 0.12 * Math.sin(i * 2.3), 0.035 * Math.sin(i * 1.7)]).concat([[207.6, 351.6, 1.55], [210.5, 351.9, 1.6], [213.3, 351.5, -1.58], [218.9, 351.8, 1.57], [221.6, 351.4, -1.55]]);
export const BINS = [[403.4, 402.7, -HALF], [459, 402.7, -HALF], [499.4, 402.7, -HALF], [666, 402.7, -HALF]];
const strip = (kind, x0, x1, y0, y1) => [kind, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]], N = 403.6, OUT = 393;
/** What lies beside the kerbs: bare earth under the trees, grass by the garden wall with a paved way along it, slabs before the shops, the asphalt of the gas station */
export const SURFACES = [
  strip('slabs', 346, 396, 407, 418), ['earth', [[312, 404.6], [334.6, 404.3], [336.4, 407], [333, 412.4], [312, 412.6]]], strip('earth', 345.8, 354.8, N, 407), strip('earth', 368, 387, N, 406.4), strip('earth', 387, 410.4, N, 412),
  strip('earth', 417.4, 440, N, 410.6), strip('verge', 440, 465, N, 406.4), strip('earth', 471.6, 531, N, 411), strip('earth', 537.8, 562, N, 409.6), strip('verge', 562, 583.6, N, 409.4), strip('earth', 603, 629.8, N, 409.4),
  strip('verge', 638.4, 692, N, 406.6), strip('earth', 692, 698.6, N, 406.6), strip('slabs', 637.4, 700, 406.6, 408.3), ['asphalt', [[699.4, 403.5], [707.4, 403.5], [706.8, 418], [701, 418]]], strip('verge', 708, 741, N, 406.6), strip('slabs', 707, 747, 406.6, 408.3),
  strip('earth', 352, 438, 389.4, OUT), strip('earth', 449, 472, 389.4, OUT), strip('earth', 480.4, 588, 389.4, OUT), strip('earth', 603, 635, 389.4, OUT), strip('earth', 651, 667, 389.4, OUT), strip('earth', 692, 738, 389.4, OUT),
  ['earth', Array.from({ length: 14 }, (_, i) => [757.4 + 4.6 * Math.cos((i * Math.PI) / 7), 405 + 2.7 * Math.sin((i * Math.PI) / 7)])],
  strip('asphalt', 231, 279, 402.6, 424), strip('asphalt', 272.4, 279, 424, 447), strip('verge', 279, 288.4, 404, 449), strip('verge', 283, 288.4, 449, 475), strip('slabs', 283.4, 290, 454.2, 456), strip('asphalt', 242, 283, 473.6, 503),
  ['asphalt', [[201, 361.4], [229, 361], [277, 360.6], [277.4, 362.7], [229, 363.2], [201, 363.5]]], ['asphalt', [[204, 330], [223, 329.4], [224.4, 356.9], [205.4, 357.4]]],
];
/** The supermarket with the curled panels: machines mapped inside it stand behind its glass and have no body in the open */
export const INSIDE = [[200, 365.2, 278.5, 394]];
/** Its drive has no painted lines, and no kerb where the asphalt runs up to the raised pavement; no walls stand between it, its car park with the poles for flags and Vekua street */
export const UNLINED = [[186, 355, 284, 363]], FLUSH = [[200, 359, 279, 364]], AWAY = [[242, 336, 284.6, 374]];
