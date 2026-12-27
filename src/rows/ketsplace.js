// Ketskhoveli street from Vekua street to the pavilion beyond the crossing: trees, lamps, waste containers, verges, read off street photographs of
// June 2024 (Mapillary, "mapilarria", CC BY-SA 4.0), good to about 2 m near the road and 5 m behind it.
const HALF = Math.PI / 2;
export const TREES = [
  // south side, from the west: a leaning ash and its neighbours, maples before the cream block, old trees by the stalls
  [70.6, -144.4, 'B', 13, 0.5], [78, -144.2, 'B', 11, 0.46], [86, -145, 'B', 10, 0.46], [104.5, -147.6, 'B', 7, 0.5], [109.5, -144.6, 'B', 11, 0.44], [116.4, -145.2, 'B', 12, 0.44], [123.6, -144.4, 'B', 12.5, 0.44], [131.5, -145.4, 'B', 11, 0.46],
  [141.9, -143.9, 'B', 12, 0.46], [149.2, -143.7, 'B', 9.5, 0.44], [155.6, -146.2, 'B', 6.5, 0.5], [162.3, -143.7, 'B', 11, 0.44], [170.7, -143.9, 'B', 15, 0.46], [178.6, -143.7, 'B', 9, 0.42], [167.6, -158.6, 'B', 12, 0.44], [184, -159, 'B', 13, 0.42], [192.5, -158.6, 'B', 12, 0.42],
  // between the side street and the crossing: a great leaning tree, dark trunks beside the pitch and behind the containers
  [206.4, -144, 'B', 15, 0.48], [212.8, -148.4, 'B', 9, 0.42], [219.6, -145, 'B', 12.5, 0.44], [226, -145.4, 'B', 13, 0.42], [230.6, -147, 'B', 13.5, 0.4], [234.6, -144.9, 'B', 14.5, 0.42], [237.6, -151.6, 'B', 12, 0.42], [241.6, -146.3, 'B', 11, 0.4],
  // behind the row with the bakery: two cypresses and cedars
  [263.6, -153.8, 'C', 15.5], [266.2, -154.4, 'C', 12.5], [269.4, -153.9, 'C', 13, 0.27], [274.8, -154, 'C', 14.5, 0.27], [280, -153.8, 'C', 12.5, 0.26],
  // before block 13 behind the pavement: a small spruce, then thick green
  [297.8, -149.6, 'N', 6.5, 0.4], [302.5, -150.8, 'B', 6.5, 0.5], [308, -150, 'B', 8, 0.5], [314, -149.6, 'B', 9.5, 0.48], [320.5, -149.8, 'B', 11, 0.46], [328, -149.4, 'B', 12, 0.46], [336, -149.4, 'B', 12, 0.46],
  // north side: the bank before the side street, two great planes, a pollarded one at the next side street, a spruce, a lime, thick shrubs, a cedar
  [70, -130.6, 'B', 11, 0.46], [78, -130.8, 'B', 12, 0.46], [86, -130.4, 'B', 11, 0.46], [102, -130.6, 'B', 8, 0.5], [109, -130.4, 'B', 10, 0.46], [115.5, -130.8, 'B', 11, 0.46], [122, -130.4, 'B', 12, 0.44], [128, -130.8, 'B', 11, 0.44],
  [146.6, -131.8, 'B', 17.5, 0.52], [150, -132.4, 'B', 17, 0.5], [156, -130.6, 'B', 9, 0.5], [162.5, -130.8, 'B', 8.5, 0.5], [169, -130.4, 'B', 9.5, 0.5], [176, -130.8, 'B', 9, 0.5], [184, -130.4, 'B', 11, 0.46], [191.6, -130.6, 'B', 14, 0.54],
  [206.6, -131.8, 'B', 10.5, 0.46], [213.8, -131.6, 'C', 12.5, 0.16], [217.6, -130.4, 'B', 6, 0.56], [222, -130.8, 'B', 6.5, 0.56], [226.2, -130.2, 'B', 5.6, 0.56], [233.4, -131.8, 'B', 10.5, 0.46], [256.6, -129.6, 'B', 8, 0.5], [262.4, -129.4, 'B', 9, 0.48],
  [268.6, -130, 'B', 8.5, 0.48], [275.2, -130, 'C', 13.5, 0.3], [281.4, -130.4, 'B', 9.5, 0.46],
  // round the pavilion: a small crown over its hedge, tall ones east of it
  [309, -127.6, 'B', 4.8, 0.6], [306.9, -131.2, 'B', 8, 0.44], [310.6, -126.6, 'B', 12, 0.46], [315, -128, 'B', 12.5, 0.46], [321.5, -128.6, 'B', 12, 0.48], [328.5, -128.2, 'B', 12.5, 0.48], [336, -128.4, 'B', 13, 0.48],
  // the side street behind it: walnuts and acacias on both sides, pines and a spruce behind the green fence
  ...Array.from({ length: 13 }, (_, i) => [283.3 + 0.5 * Math.sin(i * 2.7), -80 + i * 2.75, 'S', 2.7 + 0.5 * Math.sin(i * 1.7), 0.6]), [282.6, -74, 'B', 9, 0.5], [282.4, -65.5, 'B', 8.5, 0.5], [282.6, -57, 'B', 8, 0.5],
  [283.8, -96, 'B', 9, 0.5], [283.6, -104, 'B', 9.5, 0.5], [283.6, -88, 'B', 9, 0.5], [283.4, -112, 'B', 8.5, 0.5], [294.6, -112.4, 'B', 8.5, 0.46], [294.6, -104.6, 'B', 9, 0.46], [294.4, -96, 'B', 8.5, 0.46],
  [297.2, -75.8, 'N', 14, 0.42], [301.4, -73.4, 'N', 12.5, 0.42], [297, -68.6, 'B', 11, 0.46], [298.4, -62, 'N', 15.5, 0.34], [296.6, -56, 'B', 12, 0.46], [296.4, -40.6, 'B', 10, 0.46], [296.2, -33, 'B', 12, 0.46], [296, -24.6, 'B', 14, 0.42], [295.8, -18, 'B', 14.5, 0.42], [296, -10.4, 'B', 13, 0.44],
];
export const BARE = [[60, -148.8, 197, -141], [166, -157.4, 197, -141], [202, -154, 246, -141], [252, -157, 285, -141], [292, -152, 340, -141], [62, -134.4, 197.4, -128.6], [202.8, -134.4, 246.6, -128.4], [252.4, -134.4, 340, -126.8], [282, -118, 298, -4], [296.6, -130.8, 306.2, -118.8]];
/** On this side lamps stand on the south pavement only, about 30 m apart, their arms over the road */
export const LAMPS = [70.4, 100.5, 128.6, 156.7, 187.2, 214.7, 242.2, 272.7, 304, 334].map((x) => [x, -142.7, HALF]);
export const LAMPED = [[62, -147, 340, -131]];
export const AWAY = [], OPEN = [[62, -147, 340, -128]], TERMINALS = [], FRONT = [];
/** Cars along the side street behind the pavilion, where the photographs show a row of them; which cars is made up */
export const CARS = [-116.4, -110.8, -105.2, -99.6, -81.4, -75.6, -70, -64.2, -58.4, -40.4, -34.8, -23.6, -17.8].map((y, i) => [292.1 + 0.12 * Math.sin(i * 2.1), y, HALF + 0.03 * Math.sin(i * 3.7)]);
/** A row of waste containers on the kerb before the crossing */
export const BINS = [226.4, 228, 229.6, 231.2, 232.8].map((x) => [x, -142.6, HALF]);
const strip = (kind, x0, x1, y0, y1) => [kind, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]];
export const SURFACES = [
  strip('slabs', 157, 196.6, -149, -141.8), strip('earth', 98.4, 157, -143.9, -141.8), strip('verge', 184, 196.4, -143.9, -141.8), strip('earth', 203.4, 226, -143.9, -141.8), strip('earth', 234, 243.4, -146.4, -142),
  strip('asphalt', 253, 284, -146.5, -142.2), strip('verge', 98, 131.4, -133.6, -131.6), strip('verge', 153, 196.6, -133.8, -131.6), strip('verge', 203.4, 246, -133.9, -131.8), strip('verge', 253, 284, -134.2, -132.2), strip('asphalt', 290, 319, -134.4, -129.4),
  ['asphalt', [[284.6, -134], [292.6, -134], [293.2, -104], [293.3, -4], [286.2, -4], [286.2, -84], [285.4, -104]]],
];
/** Zebra crossings: over Ketskhoveli street before the bakery, over the mouth of the side street */
export const CROSS = [[259.5, -138, 0, 7.2], [200.1, -145, HALF, 5]];
