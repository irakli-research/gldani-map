// The long park of the fifth microdistrict, x 313 to 492, y 90 to 144, and the yard of the kindergarten with the round hall: paths, rubber, bare ground.
// Read by eye off satellite pictures of June 2022 and June 2024 (looked at only; nothing of them is kept here), good to about a metre; what crowns hide is assumed.
import { curve, disc, lane } from './gparkplace.js';
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], way = (P, w = 1.7) => ['slabs', lane(P, -w / 2, w / 2)], bend = (P, w = 1.7) => way(curve(P, 3), w), RUBBER = '#5a5350', BLUE = '#3d4678';
/** The straight ways between the rubber grounds in the west, then the bent ones under the trees */
const STRAIGHT = [[[326.3, 112.6], [326.3, 129.2]], [[314.6, 112.6], [349, 113]], [[331.6, 113], [336.6, 119.4]], [[461.4, 93.6], [461.4, 107.4]]];
const BENT = [[[331.4, 113.2], [334.6, 108.6], [340, 103.4], [345.4, 98.4], [348.4, 93.4]], [[351, 129.4], [356.6, 124.6], [360.6, 119.6], [363.4, 114.6]], [[384.8, 104.4], [390.4, 99.4], [394, 94]], [[404.6, 115.6], [408.6, 109.6], [414.4, 104]], [[419, 119.4], [424, 116.6], [428.4, 115.4]], [[423.6, 109.6], [427.4, 105], [432.4, 100.8]], [[442, 129.4], [446, 123.6], [451.4, 117], [455, 113]], [[447.6, 101.4], [452.8, 105], [455.6, 111.4]], [[449.4, 100.4], [455.6, 96.4], [462, 93.6]]];
const along = (P) => curve(P, 2).map(([x, y]) => [x - 1.3, y - 1.3, x + 1.3, y + 1.3]);
/** Where the map has a car park and trees and ways are: no cars there */
export const CLEAR = [[413, 131, 431, 144], [439.4, 131, 464.8, 144], [480, 131, 492, 144]];
/** No crown stands on the rubber, in the round place or on the ways */
export const BARE = [[315, 101.6, 333, 127], [335, 100.6, 350.6, 119.4], [390.4, 91, 398, 100], [413.4, 92, 430, 105], [433, 98.4, 451, 103.8], [387, 220, 420, 240], [473, 97, 484, 108], [439.8, 130, 443.4, 144], [461, 130, 464.6, 144], ...BENT.flatMap(along)];
export const SURFACES = [
  // cars stand on trodden earth between the trees, not on asphalt
  ['lawn', box(413.6, 131, 491.6, 143.9)], ['earth', box(428.6, 132.6, 440, 143.9)], ['earth', box(464.4, 132.6, 487, 143.9)],
  [RUBBER, box(315.7, 114, 325.1, 126.4)], [BLUE, disc(320.6, 118.8, 4.1, 3.4)], [RUBBER, box(315.7, 101.8, 325.1, 111.4)], [BLUE, disc(320.4, 106.4, 4.2, 3.2)], [RUBBER, box(327.6, 114.2, 333, 129)], [RUBBER, [[335.6, 114.4], [347, 114.4], [347, 119], [339, 119]]], [RUBBER, [[337.4, 111.4], [349.4, 111.4], [350.4, 101], [346.4, 101], [340, 106]]], ['#4f8fb8', disc(346.2, 106.2, 3.4)],
  ...STRAIGHT.map((P) => way(P)), ...BENT.map((P) => bend(P)), ['slabs', [[343.6, 93.4], [351, 93.4], [350.4, 98.6], [346, 99.4]]], ['slabs', box(390.6, 92.6, 397.4, 98.8)], ['earth', disc(418.6, 101.4, 5.6, 4.2)], bend([[434, 100.6], [429, 99], [422, 95.4], [416, 92.4]], 2.2), ['slabs', [[431.6, 98.6], [450.6, 98.6], [448, 102.6], [432, 102.4]]], way([[441.6, 143.8], [441.6, 129.8]], 2.6), way([[462.8, 143.8], [462.8, 129.8]], 2.6), ['#8f4f4a', disc(439.6, 105.4, 2.7)],
  ['earth', disc(457.6, 113.2, 4.6, 2.2)], ['earth', disc(372, 116, 2.4, 2.8)], ['earth', disc(392.6, 129, 5, 1.7)], ['earth', disc(466.8, 101.2, 2.6, 3.2)], ['slabs', [[465, 93.4], [482, 94.6], [485.6, 98.8], [474, 98.6]]], ['slabs', disc(478.6, 102.6, 5, 5.2)], ['earth', disc(478.6, 102.8, 3.1, 3.4)], ['earth', disc(358, 106, 2, 3.2)],
  // the paved yard before the kindergarten, trodden earth round its other sides
  ['earth', [[346, 288], [360, 288], [362, 276], [361, 266], [366, 260], [366, 240], [360, 232], [361, 222], [352, 214], [345, 226], [350, 244], [346, 262]]], ['earth', [[366, 213], [392, 211], [412, 212], [413, 231], [400, 226], [388, 219], [377, 214]]],
  ['concrete', [[387.4, 239], [385.4, 229.6], [389.4, 219.6], [396, 221.6], [420.4, 236.4], [418.6, 241.4]]],
];
