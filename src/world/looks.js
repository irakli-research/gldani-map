// How single buildings look, noted by eye from street photographs. Colours, bays, balconies and roof edges only: what a building
// is and how high it is stays in the data. Photographs: KartaView contributors, June 2024, CC BY-SA 4.0 (kartaview.org); none is kept here.
// A building that is not in this list has a front that is typical for its series (facade.js), not one that was seen.
//
// By OpenStreetMap way:
//   s  style (STYLE in facade.js), c  colour of the walls, r  of the roof, a b d  first, second and third paint
//   '+x' '-x' '+y' '-y'  bays of the walls that face that way on the board, long and end  of the other walls: a letter for what
//      stands in the bay (SIGN in facade.js) and the number of its paint: 0 the wall, 1 2 3 = a b d, 4 bands of a between the
//      windows, 5 squares of stone in shades of a and b, 6 panels of a with a drawing in b, 7 a between pale upright fins.
//      "=" in front lays the row of bays once over the whole wall, else it is repeated
//   rows  [first floor, last floor, bays or number of a paint, side]: floors that differ, counted from below or, if negative, from above
//   bal  [colour of the balconies, share of open ones]; below 0 the open ones have bars instead of a parapet
//   fr  window frames, crown  paint of the upper edge (8: with a drawing), top  'teeth', 'crown' or 'plain', shops  whether the ground floor is made of shops
//   roof  'gable' or 'flat', rise  its height, bay  width of a bay in metres

export const LOOKS = {
  // from residents' photographs
  127758204: { s: 'castle', c: '#a49b8c' },
  127758101: { s: 'lattice', c: '#aaa092' },
  1344868318: { s: 'house', c: '#e6e3da', r: '#8d9194' },
  1344868316: { s: 'house', c: '#b7b0a2', r: '#85827c' },
  2529135: { s: 'plaster', c: '#b3a184' },
  64941800: { s: 'castle' },
  // Khizanishvili street, west side, from the south
  1342983202: { s: 'modern', c: '#ddd2bd', a: '#72766f', long: 'b7 w7', end: 'b7 w7', bal: ['#2f4a4c', -0.9], fr: 'dark', top: 'plain' }, // no. 116
  878896619: { s: 'clad', c: '#b98d5d', long: 'x0 c0 x0', end: 'x0' },
  1073296890: { s: 'clad', c: '#d8dad9', long: 'c0 c0 x0', fr: 'dark' },
  1073296881: { s: 'paint', c: '#b8b2a6', a: '#9a362f', b: '#c7a546', '+x': 'h1 h2 h1', crown: 1, shops: false },
  1073296880: { s: 'paint', c: '#a3d0bb', a: '#5b4133', '+x': 'r0 r0 x0', fr: 'brown' },
  1073296879: { s: 'modern', c: '#a6a49f', a: '#e4e2dc', long: 'b0 w0 x0 b0 w0', end: 'b0 x0', bal: ['#dedcd6', 1], fr: 'white', rows: [[1, 1, 'r0 r0 w0']], top: 'plain' }, // no. 8
  1073296878: { s: 'modern', c: '#b7b7b4', a: '#e4e2dc', long: 'b1 w0 b1 x0', end: 'x0 b1 x0', bal: ['#e9e8e3', 1], fr: 'white', rows: [[1, 1, 'r0 r0 w0']], top: 'plain' },
  1073291700: { s: 'modern', c: '#d9d7d2', a: '#ae685c', b: '#a5a6a5', d: '#d5c4a1', '+x': 'b1 w0 b1 x0', '-x': 'b1 w0 w2 b1', '+y': 'x2', '-y': 'x2', bal: ['#e4e2dc', 0.95], fr: 'white', rows: [[1, 2, 'T3', '+x']], top: 'plain' },
  878896615: { s: 'modern', c: '#dedcd6', a: '#ae685c', b: '#a3a6a8', long: 'b1 x0 w1 b1 w2 w0', end: 'x0', bal: ['#e6e4de', 0.9], fr: 'white', top: 'plain' }, // no. 4
  377885363: { s: 'paint', c: '#d6d0c3', a: '#874039', long: 'r0 r0 x0', crown: 1 },
  1073291696: { s: 'clad', c: '#aeb1b3', '+x': 'T0 T0 x0 T0', fr: 'dark' },
  1073291697: { s: 'clad', c: '#b4b7b9', '+x': 'r0 r0 r0 x0', fr: 'white' },
  377885354: { s: 'castle', c: '#cbb490', a: '#77533a', b: '#ab8b66', long: 'w5 g5 w5', end: 'w5 x5 w5', bal: ['#d8ccb4', 0.3], top: 'plain' }, // no. 48
  1346061301: { s: 'paint', c: '#c5b291', a: '#3a322b', b: '#953d37', '+x': 'u1 r1 r1', fr: 'brown' },
  377885355: { s: 'castle', c: '#dcd5c2', a: '#60989e', b: '#ddd2ad', long: 'x6 w1 s6 w1', end: 'w1 x1 s1 w1', bal: ['#cfd8d2', 0.4], crown: 8, top: 'plain' }, // no. 50
  377885358: { s: 'clad', c: '#b3b6b9', '+x': 'x0 w0 x0 T0 x0 w0', fr: 'dark' },
  1073291694: { s: 'paint', c: '#dad6cc', '+x': 'r0 r0 r0 x0', fr: 'white' },
  1073291695: { s: 'paint', c: '#dedad0', '+x': 'r0 r0 r0 x0', fr: 'white' },
  377885351: { s: 'paint', c: '#8b8378', a: '#325599', b: '#4a4540', '+x': 'r0', rows: [[0, 0, 'h1', '+x'], [2, 2, 'u2', '+x']], fr: 'brown' },
  1073291691: { s: 'brick', c: '#8d4f40', long: 'r0 r0 x0', fr: 'brown' },
  1066980485: { s: 'paint', c: '#e0d6c0', a: '#6bab4b', long: 'c0 x1 c0', end: 'c0 x1' },
  1342983122: { s: 'paint', c: '#dbd0b8', a: '#6bab4b', long: 'x0', end: 'x0', rows: [[0, 0, 'h1 h1 x0']], roof: 'gable', rise: 2.8, r: '#c6cacc', shops: false },
  1342983121: { s: 'paint', c: '#dcdad4', a: '#34363a', b: '#a5a6a4', '+x': 'u1 c0 c0', '+y': 'x2', '-y': 'x2', fr: 'dark' },
  1344369877: { s: 'plaster', c: '#b9b3a6', a: '#b34e79', b: '#3e7aa7', d: '#764836', '+x': 'h1 h2 h0 h3 h0', shops: false },
  1344369880: { s: 'plaster', c: '#8f8c84', long: 'x0 s0 x0', end: 'x0' },
  293014467: { s: 'stone', c: '#d9cdb2', a: '#82a5c0', long: 'T0 x0 T0 c1', end: 'c1 c1 x0', fr: 'white' },
  1344369892: { s: 'clad', c: '#364f93', long: 'c0', end: 'c0', fr: 'dark' },
  // Blocks above Khizanishvili street, west side
  258887995: { s: 'white', c: '#dddad2', bal: ['#e6e3dc', 0.85] }, // no. 24B
  476042080: { s: 'frame16', c: '#d9cdb9', end: 'x0 s0 x0' }, // no. 35
  184345341: { s: 'frame16', c: '#dacfbc', end: 'x0 s0 x0' }, // no. 37
  184345339: { s: 'frame16', c: '#d6cab6' }, // no. 36
  184345343: { s: 'white', c: '#b3a793', bal: ['#d0cbbf', 0.55] }, // no. 46
  836413557: { s: 'castle', c: '#b5a78f' }, // no. 47a
  293014456: { s: 'castle', c: '#ab9d88', bal: ['#a0968a', 0.6], end: 'x0 s0 s0 x0' }, // no. 90
  293014463: { s: 'tower', c: '#b8a98f' }, // no. 102
  293014464: { s: 'tower', c: '#c7b697' }, // no. 104
  293014460: { s: 'tower', c: '#b5a790' }, // no. 103
  187776660: { s: 'frame16', c: '#c9bda9', top: 'crown' }, // no. 113
  293014454: { s: 'white', c: '#c6ced1', a: '#9cb2c3', end: 'w4 w4', long: 'w0 s0 w0 w0 b0 s0', bal: ['#dbe0e2', 0.6] }, // no. 107
  293014465: { s: 'white', c: '#dfd2ab', a: '#b6915b', long: 'w0 w0 t1 w0 b0 w0', bal: ['#e5d7b0', 0.8], crown: 1 }, // no. 106
  293014466: { s: 'plaster', c: '#d9d4c1', long: 'T0 T0 T0 x0', end: '=x0 s0 x0 x0 s0', fr: 'white', shops: false },
  1342982959: { s: 'paint', c: '#dfd1b1', a: '#4d7b9f', long: 'q0 r0 q0', end: 'q0 x0', crown: 1 },
  1342982960: { s: 'modern', c: '#e6e4e0', a: '#a86651', b: '#2f3034', long: 'b0 w1 b2 b2', end: 'b2 w1 b0', bal: ['#7f8b91', -0.95], rows: [[0, 1, 'c2']], fr: 'dark', top: 'plain', shops: false },
  188511479: { s: 'white', c: '#cdd8d1', bal: ['#e3e7e3', 0.7] }, // no. 6
  188462634: { s: 'castle', c: '#dfdacc', a: '#c6a75d', d: '#ebe8e0', long: 'w0 b0 w0 t1 w0 b0 w0 w0', bal: ['#e9e5da', 0.8], crown: 3 }, // no. 1
  64959553: { s: 'white', c: '#d7a7a3', a: '#b5c1ca', long: 'w0 s0 w0 b0 w0 w0', end: 'w4 w4', bal: ['#918b87', 0.5] }, // no. 2
  184877842: { s: 'castle', c: '#b3a690' }, // no. 7
  188462635: { s: 'tower', c: '#c8938d', b: '#e4dac2', d: '#ebe8e0', long: 'w0 b2 w0', end: 'b2 w0', bal: ['#e7ddc6', 1], crown: 3 }, // no. 3
  188462633: { s: 'tower', c: '#c39e59', b: '#e6deca', long: 'w0 b2 w0', end: 'b2 w0', bal: ['#955b47', 0.9] }, // no. 5
  // Khizanishvili street, east side
  1243562147: { s: 'clad', c: '#90b0c5', long: 'c0', end: 'c0', fr: 'white' },
  1346061300: { s: 'brick', c: '#845141', long: 'r0', end: 'r0', fr: 'dark' },
  1346061299: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  1346061297: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  1346061296: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  1346061298: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  1346061295: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  1346061294: { s: 'paint', c: '#c8b490', end: 'x0 T0 x0', long: 'x0', roof: 'gable', rise: 3.1, r: '#4b4a49', fr: 'dark' },
  187777188: { s: 'paint', c: '#c3ae8b', long: 'T0 x0', fr: 'dark' },
  459007199: { s: 'stone', c: '#cab493', a: '#3a3d40', b: '#a68f6b', long: 'x0 v0 x0 x0 v0 x0 x0', end: 'x0 v0 x0', rows: [[0, 1, 'c1']], fr: 'dark', shops: false }, // Gldani Mall
  190556309: { s: 'paint', c: '#d5d6d6', a: '#3c3f44', b: '#a0476a', long: 'r0', end: 'r0', rows: [[0, 0, 'c1'], [1, 1, 'r2 r1 r1 r1']], fr: 'dark' }, // Eurasia
  1073291684: { s: 'stone', c: '#d1bb98', b: '#3b3e42', long: 'x0', end: 'x0', rows: [[0, 0, 'c2']], fr: 'dark', shops: false },
  1066980479: { s: 'brick', c: '#803f39', long: 'T0 x0', fr: 'dark' },
  1066980480: { s: 'brick', c: '#bfa481', b: '#803f39', long: 'T0 x0 T0 T0 x2', end: 'T0 x0', fr: 'dark' }, // Sky Plaza
  1342982809: { s: 'clad', c: '#2a2c2f', a: '#c7a25c', long: 'c0', end: 'c0', crown: 1, fr: 'dark' },
  // Vekua street, west side
  187777187: { s: 'clad', c: '#8d9296', long: 'r0 x0' },
  1071332746: { s: 'paint', c: '#d9d6cf', long: 'T0 T0 x0', end: 'T0 x0', fr: 'white' },
  1071332747: { s: 'paint', c: '#c6bda9', long: 'c0 c0 x0', end: 'c0 x0', fr: 'dark' },
  1071332748: { s: 'paint', c: '#cbc3b0', long: 'c0 c0 x0', end: 'c0 x0', fr: 'dark' },
  1071332751: { s: 'paint', c: '#c2b8a3', long: 'c0 x0', end: 'c0 x0', fr: 'dark' },
  58426266: { s: 'paint', c: '#d6c9a8', long: 'T0 x0 T0 x0', end: 'T0 x0', fr: 'dark' },
  190556274: { s: 'paint', c: '#dfddd6', long: 'w0 W0' },
  1073291662: { s: 'paint', c: '#d9d7d0', long: 'W0 x0 w0' },
  1346027561: { s: 'paint', c: '#c9c6c0', a: '#95322d', long: 'W0 x0', crown: 1 },
  190556328: { s: 'clad', c: '#34373a', long: 'c0', end: 'c0', fr: 'dark' },
  1075028642: { s: 'plaza', c: '#8b3440', a: '#2b3350', b: '#ae667b', d: '#24212a', '+x': 'x0 x0 x0 x0 x0 c0 c0 x0 x0 x0', '-y': '=x0 x1 x1 x1 x1 x1', rows: [[0, 0, 'c1', '+x'], [0, 0, 'c1', '-y'], [-1, -1, 'c3']], fr: 'dark' }, // Gldani Plaza
  1346027560: { s: 'clad', c: '#3a3d42', long: 'x0', end: 'x0' },
  1211300098: { s: 'paint', c: '#dcd6c8', b: '#4a4744', long: 'T0 x0 T0', end: 'T0 x0', roof: 'flat', crown: 2, fr: 'dark' },
  533144885: { s: 'paint', c: '#eceae4', a: '#496d97', long: 'r0 r0 x0', end: 'r0', crown: 1, fr: 'white' }, // 
  // Vekua street, east side: the row of shops
  1073350055: { s: 'clad', c: '#b1b3b4', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350057: { s: 'clad', c: '#a9acae', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350058: { s: 'clad', c: '#b6b8b9', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350059: { s: 'clad', c: '#b0b2b3', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350060: { s: 'clad', c: '#aaadaf', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350054: { s: 'clad', c: '#b3b5b6', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350053: { s: 'clad', c: '#a4a7a9', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350052: { s: 'clad', c: '#b5b3ae', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350051: { s: 'clad', c: '#b9babb', '-x': 'r0 r0 x0', long: 'r0 r0 x0', fr: 'white' },
  1073350050: { s: 'plaster', c: '#cfc7b4', long: 'w0 w0 x0' },
  1073350067: { s: 'clad', c: '#3c3f42', '-x': 'c0 x0', fr: 'dark' },
  1073350068: { s: 'clad', c: '#a59f93', '-x': 'x0 x0 x0 r0', bay: 3 },
  1073350069: { s: 'plaster', c: '#ad8b70', long: 'W0 x0' },
  1073350070: { s: 'paint', c: '#caa06e', a: '#6f7f8c', b: '#965045', '-x': 'c1 c1 x2', '-y': 'x0 c1', fr: 'dark' },
  1075028623: { s: 'paint', c: '#e3e1dc', a: '#2f3236', long: 'T0 x0 T0', end: 'T0 x0', rows: [[0, 0, 1]], fr: 'dark' },
  1075028624: { s: 'plaster', c: '#b3a48c', '-x': 'W0 W0 x0', fr: 'brown' },
  1075028625: { s: 'plaster', c: '#a08f84', '-x': 'x0 q0 x0 x0', '-y': 'x0', '+y': 'x0' },
  1075028628: { s: 'clad', c: '#b9bcbe', '-x': 'c0 r0', fr: 'white' },
  1075028629: { s: 'plaster', c: '#b58e76', '-x': 'q0 x0 q0 x0 x0', fr: 'dark' },
  1075028630: { s: 'clad', c: '#4a3a30', a: '#24262a', b: '#845c40', '-x': 'k2 k2 c1 k2', '-y': 'k2 c1', '+y': 'k2 c1', fr: 'dark' },
  1075028631: { s: 'plaster', c: '#aa6554', '-x': 'T0', fr: 'white' },
  1075028632: { s: 'plaster', c: '#a66252', '-x': 'T0', fr: 'white' },
  1075028634: { s: 'plaster', c: '#ab6a57', '-x': 'T0', fr: 'white' },
  1075028633: { s: 'clad', c: '#3f4a48', '-x': 'c0', fr: 'dark' },
  1213848261: { s: 'clad', c: '#c9ccce', a: '#b55882', '-x': 'r0 r0 x0', fr: 'white' },
  1213848262: { s: 'plaster', c: '#cbb791', '-x': 'W0 x0', '-y': 'x0 q0 x0', '+y': 'x0 q0 x0' },
  1343882022: { s: 'clad', c: '#4a4d50', a: '#95322d', b: '#c9ac49', d: '#3b845f', '-x': 'h1 h2 h0 h3 h0', shops: false },
  184340089: { s: 'paint', c: '#e4e2dd', a: '#95322d', long: 'c0 x0', end: 'c0 x0', crown: 1 },
  184342105: { s: 'plaster', c: '#a99a80', b: '#3a3632', long: 'W0 x0', crown: 2 },
  // Blocks above Vekua street and round the microdistricts on that side
  292052830: { s: 'paint', c: '#cab594', a: '#b3afa6', long: 'r0', end: 'r0', rows: [[0, 2, 1]], fr: 'brown' },
  1075028636: { s: 'plaster', c: '#c7c9c8', long: 'W0 w0 W0 W0', end: 'W0' }, // no. 2ა
  880304573: { s: 'modern', c: '#d0bfaf', a: '#8d8078', '-x': '=x0 x0 x0 v0 x0 x0', '+x': 'b1 w0 w0 b1', '-y': 'b1 w1 b1', '+y': 'b1 w1 b1', bal: ['#d9d6d0', 0.8], top: 'plain' },
  880304575: { s: 'modern', c: '#e0d8c9', a: '#e8e5de', '-x': 'b1 w0 b1', '+x': 'b1 w0 b1', '-y': 'x0 x0 v0 x0 x0', '+y': 'b1 w0 w0', bal: ['#eae8e3', 1], top: 'plain' },
  830709657: { s: 'modern', c: '#dfddd7', a: '#5d6272', '-x': 'b0 w0 b0', '+x': 'b0 w0 b0', '-y': '=x0 x0 x0 x1 x1', '+y': 'b0 w0 w1 b0', bal: ['#e4e2dc', 0.8], top: 'plain' }, // no. 6
  291880327: { s: 'white', c: '#c6b392', bal: ['#c9c0ac', 0.5] }, // no. 9
  291903385: { s: 'frame16', c: '#a8a59c', end: 'x0 w0 x0' }, // no. 11
  291892362: { s: 'frame16', c: '#cdc0aa' }, // no. 12
  1075028652: { s: 'white', c: '#c2b090', bal: ['#bab3a4', 0.6], fr: 'white' }, // no. 23ბ
  291892355: { s: 'white', c: '#bfae8f', bal: ['#bab3a4', 0.6] }, // no. 23ა
  291892366: { s: 'white', c: '#c0b092', bal: ['#bab3a4', 0.6] }, // no. 23
  190556207: { s: 'plaster', c: '#b9a78c', a: '#cab896', long: 's0 w0 s0', end: 's0 x0 s0', rows: [[0, 1, 1]] },
  292573635: { s: 'white', c: '#d29f8c', a: '#b0b088', long: 'w0 b0 w0 s0 w1 b1', end: 'w0 s1', rows: [[0, 2, 1]], bal: ['#dfccac', 0.75] }, // no. 68ა
  292573634: { s: 'lattice', c: '#cbc7be', bal: ['#7d6553', 0.45] }, // no. 68ბ
  292573632: { s: 'frame16', c: '#bcb19d' }, // no. 77
  292623959: { s: 'tower', c: '#c0ae90' }, // no. 87
  292573644: { s: 'tower', c: '#b9a68a' }, // no. 88
  292623972: { s: 'tower', c: '#bcab8e' }, // no. 86
  292623969: { s: 'white', c: '#a6bdce', a: '#d2a48f', long: 'w0 s0 w0 b0 w0 w0 s0', end: 'w4 w4', bal: ['#d6a692', 0.8] }, // no. 81
  292623957: { s: 'white', c: '#dacda7', bal: ['#8d4f43', 0.85] }, // no. 80
  292623965: { s: 'castle', c: '#cccca0' }, // no. 79ა
  292623956: { s: 'castle', c: '#b9ad98' }, // no. 84
  292623974: { s: 'castle', c: '#b6aa95' }, // no. 83
  292677724: { s: 'white', c: '#b5a88f', bal: ['#8c7a68', 0.3] }, // no. 13
  1343585558: { s: 'modern', c: '#e4e4e1', a: '#4b4d52', b: '#9c594c', long: 'b0 w0 l1 w0 w0', end: 'x0', rows: [[-3, -1, 2, '+x'], [-3, -1, 2, '-x']], crown: 2, bal: ['#e0dfdb', 0.5], top: 'plain' }, // no. 119
  184269584: { s: 'mono', c: '#965649', a: '#e0dcd3', long: 'w0 l1 w0', end: 'w0 l1' }, // no. 26b
  184269599: { s: 'mono', c: '#965649', a: '#e0dcd3', long: 'w0 l1 w0', end: 'w0 l1' }, // no. 26g
  184910613: { s: 'castle', c: '#d9cca8', bal: ['#3c4f78', 0.85], end: 'x0 s0 x0' }, // no. 2
  184910614: { s: 'castle', c: '#b6cab2', bal: ['#d0d5cc', 0.6] }, // no. 1
  184910615: { s: 'castle', c: '#cbbd9e' }, // no. 4
  184273637: { s: 'castle', c: '#d2ccbf' }, // no. 5
  // Beside the church on Khizanishvili street
  1342982799: { r: '#7b4b43' },
  1342982800: { r: '#7b4b43' },
};
