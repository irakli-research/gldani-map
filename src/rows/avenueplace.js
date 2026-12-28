// Traffic lights of the two avenues and their lamps north of the footbridge, read off street photographs of June 2024 (KartaView, CC BY-SA 4.0). The lamps: one row about 30 m apart, on the
// east kerb of Vekua street and on the west kerb of Khizanishvili street. By rule they would stand on both sides. Good to about 1 m.
const VEKUA = [[-9.9, -1351.3], [-5.8, -883.6], [-5.2, -853], [-5.1, -823], [-4.7, -788.7], [-4.7, -753], [-4.1, -715.2], [-3.2, -679], [-1.6, -645.5], [-0.8, -609.5], [-1, -576.7], [-0.6, -545], [-0.6, -514.6], [-0.4, -484], [-0.5, -454], [2.3, -424.8], [2.4, -391.5], [1.8, -312.5], [2.4, -281.3]];
const KHIZANISHVILI = [[-126.6, -804.8], [-126.3, -770], [-126.5, -736.5], [-126.3, -702.7], [-125.8, -671], [-125.6, -640], [-125, -610], [-124.7, -580], [-124.7, -550.5], [-124.4, -520], [-124.1, -490.3], [-123.8, -460.5], [-123.6, -431], [-125.8, -342.6], [-126, -318.5], [-123.7, -287.5], [-122.6, -262.6]];
export const LAMPS = [...VEKUA, ...KHIZANISHVILI.map(([x, y]) => [x, y, 0])];
/** Where the lamps set by rule go; the lamps of the side streets stay */
export const LAMPED = [[-18.5, -905, 6, -265], [-128.5, -835, -111, -265]];
/** Crossings of Khizanishvili street that have lights on the photographs and none on the map: [x, y, heading of the street, its width] */
export const CROSSINGS = [[-68, -130.3, -2.055, 14], [-113.5, -242.1, -1.694, 14]];
/** Traffic lights of the two avenues, both one way: the crossing they belong to and the poles, [form in src/world/models.js, x, y]. A boom stands on the right
 *  and reaches over the lanes, a `boomleft` stands on the left past the crossing, a `stand` has no arm. Three left poles are assumed: (-25.7, -1385.4), (-18.3, -786.5), (-114.9, -919.6) */
export const LIGHTS = [
  [-18, -1387.8, ['stand', -11.9, -1391.4], ['stand', -25.7, -1385.4]], [-15.9, -1325.4, ['stand', -9.3, -1327.4], ['stand', -23.3, -1325]], [-12.6, -1046.1, ['boom', -6.2, -1049.2], ['stand', -18.9, -1037]], [-10.6, -788.9, ['boom', -5.2, -792], ['stand', -18.3, -786.5]],
  [-8.3, -661.3, ['boom', -2.2, -667.2]], [-7.6, -651.7, ['stand', -17.9, -648.5], ['boomleft', -15.2, -646]], [-7.2, -550, ['boom', -1.1, -552.4], ['stand', -14.8, -549.4]], [-0.1, -244.3, ['boom', 7.4, -248.7], ['stand', -5, -233.6]],
  [-131.9, -1404.3, ['stand', -135.6, -1387.7], ['stand', -122.8, -1405.5]], [-128.3, -1383.8, ['boom', -135, -1381.4], ['stand', -122, -1385.6]], [-128.2, -1325.5, ['stand', -135.6, -1324.5], ['boomleft', -121.1, -1327.3]], [-125.9, -1139.9, ['signal', -132, -1141], ['stand', -120.1, -1143]],
  [-123.7, -1027.9, ['boom', -132, -1024.2], ['boomleft', -118.1, -1035.5]], [-122.6, -917.2, ['stand', -128.9, -915.4], ['stand', -114.9, -919.6]], [-121.2, -764.8, ['boom', -126.9, -763], ['stand', -115.7, -767.5]], [-119.7, -549.8, ['boom', -126.1, -547.8], ['stand', -113, -553]],
  [-113.5, -242.1, ['boom', -121, -237.6], ['stand', -106.1, -245.4]], [-68, -130.3, ['boom', -73.7, -124.6], ['stand', -62.3, -136]],
  // by the island at the metro: for the cars that come from the east, and for those that turn off Vekua street
  [1.6, -1386.2, ['stand', 1.9, -1381.7], ['stand', 4.5, -1382.9]], [3.4, -1402, ['stand', 1, -1409.4], ['stand', 3.3, -1396.3]],
  // where the street before the police building meets Khizanishvili street: on the island and on the lamp of the south pavement, both face the cars that come from Vekua street
  [-9.5, -34.3, ['stand', 4.4, -31, -3.05], ['stand', 3.9, -37.1, -3.05]],
];
/** Whether a pole at x, y would stand on the lanes of a crossing other than its own, number i; crossings: [x, y, heading, width] */
export const onLanes = (S, i, px, py) => S.some(([x, y, a, w], j) => { if (j === i) return false; const c = Math.cos(a), s = Math.sin(a), u = (px - x) * c + (py - y) * s, v = (py - y) * c - (px - x) * s; return Math.abs(u) < 16 && Math.abs(v) < w / 2 - 0.2; });
