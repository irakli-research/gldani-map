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
//   '#0' '#1' ...  the same for one single wall, by its number in the outline of the building
//   attic  metres of wall that stand above the usual parapet; crown paints them too
//   rows  [first floor, last floor, bays or number of a paint, side]: floors that differ, counted from below or, if negative, from above; the side may be '#n' too
//   bal  [colour of the balconies, share of open ones]; below 0 the open ones have bars instead of a parapet
//   fr  window frames, crown  paint of the upper edge (8: with a drawing, 9: pairs of raised diamonds on the panels of an old block), top  'teeth', 'crown' or 'plain', shops  whether the ground floor is made of shops
//   roof  'gable', 'hip' or 'flat', rise  its height, bay  width of a bay in metres
//   nb  how many bays a single wall has, by '#0' '#1' ..., where that does not follow from their width
//   lay  rows of windows, where a tall storey has two of them; the number of storeys stays in the data
//   stilts  metres over the ground where the walls begin: what stands below is a piece of its own (src/rows/stilts.js)
//   the letter e is the low window of a stair
//   the letter n is an open recess with bars along its edge: the paint is that of its back, its frame has the colour of the wall; open: 1  no loggia is glazed

/** Stair houses on the roofs of two blocks whose roofs bear words (src/rows/roofwords.js), where the satellite picture of October 2025 has them: middle on the board. All others stand over the entrances by rule */
export const HUTS = {
  293014952: [[-368.9, -310], [-368.9, -293.4], [-368.9, -271], [-368.9, -254.4]],
  1213876319: [[270.6, -442], [270.6, -458.8], [275.8, -481.7], [275.8, -504.5], [280.4, -527.6], [280.4, -550.2], [285, -573.3], [285, -589.6]] };

export const LOOKS = {
  // Kerchi street, after panoramas of August 2023: the block of white, orange and grey by the crossing, the house with the flat brown roof, the long old house on the bank, the nine-storey block with the high ground floor
  1213804802: { s: 'modern', c: '#dcdbd6', a: '#bf6247', b: '#a3a5a6', d: '#7d7f81', bay: 2.9, '#0': '=x3 w3 x3', '#1': '=x1', '#2': '=x1 b1 b1', '#3': '=x1 b1', '#4': '=w3 x3 b3 b3 W3', '#5': '=W2 x2 b1 b1 b1 x1', '#6': '=b1 b0', '#7': '=b0 b0 W0', '#8': '=W0 b0 b0 x1 b1 b1 x1 w2 W2', bal: ['#d3d2cd', -0.97], fr: 'dark', top: 'plain' },
  // the white block of eleven storeys on two dark ones farther north and the white wing behind it
  1341952890: { s: 'modern', c: '#dfdeda', a: '#4b4b4d', bay: 2.85, '#1': '=b0 b0 T0 n0 n0 T0 T0 b0 b0 T0 T0 n0 n0 T0', '#0': '=x0 w0 b0 b0 w0 x0', '#2': '=x0 w0 b0 b0 w0 x0', '#3': '=T0 b0 b0 T0 T0 n0 n0 T0 T0 b0 b0 T0', rows: [[0, 0, '=h1 h1 x1 h1 h1 x1 h1 h1 h1 x1 h1 h1 h1 x1', '#1'], [1, 1, '=W1 x1 T1 W1 x1 T1 T1 W1 x1 T1 T1 W1 x1 T1', '#1'], [0, 1, 'x1 w1', '#0'], [0, 1, 'x1 w1', '#2'], [0, 1, 'w1 x1', '#3']], bal: ['#35373a', -0.97], fr: 'white', shops: false, top: 'plain' },
  1341952889: { s: 'modern', c: '#dcdbd6', a: '#8c8b88', bay: 3, long: 'w0 b0 b0 w0', end: 'w0 x0 w0', rows: [[0, 0, 1]], bal: ['#35373a', -0.95], fr: 'white', shops: false, top: 'plain' },
  1343481803: { s: 'plaster', c: '#c3ae90', r: '#5f6a63', long: 'w0 x0 w0', end: 'w0', shops: false, roof: 'flat' },
  18429983: { s: 'plaster', c: '#c9bfa8', r: '#8f8d84', long: 'r0', end: 'w0 x0', shops: false, roof: 'flat' },
  // by the gate of the cemetery in the north-west, and a new hall in the west (pipeline/missing.txt): only their roofs are known, walls and windows are assumed
  1907: { s: 'plaster', c: '#bfbbb0', long: 'w0 x0 w0', end: 'x0 w0', shops: false },
  1901: { s: 'plaster', c: '#c4bdae', long: 'x0 w0 x0', end: 'x0', shops: false }, 1902: { s: 'plaster', c: '#b9b4a6', long: 'x0 w0 x0', end: 'x0', shops: false },
  1904: { s: 'plaster', c: '#c9c1ae', long: 'x0', end: 'w0', shops: false }, 1905: { s: 'plaster', c: '#b4b2aa', long: 'x0 w0', end: 'x0', shops: false }, 1906: { s: 'plaster', c: '#cfc7b4', long: 'x0 w0', end: 'x0 w0', shops: false },
  // built between June 2024 and October 2025 (pipeline/missing.txt): only their roofs are known, but the first, by the way into the park round the small lake, has walls of sand-coloured stone on a photograph
  1914: { s: 'plaster', c: '#8b8a86', long: 'x0', end: 'x0', shops: false, roof: 'flat', top: 'plain' }, 1342982955: { s: 'plaster', c: '#b3b0a6', long: 'x0 w0 x0', end: 'x0', shops: false, roof: 'flat' }, 1968: { s: 'plaster', c: '#a9a59a', long: 'x0 w0', end: 'x0', shops: false, roof: 'flat' }, // 1914 has its walls in src/rows/whitehouse.js
  1910: { s: 'plaster', c: '#ab9270', long: 'x0 w0 x0', end: 'x0', shops: false, roof: 'flat' },
  1911: { s: 'plaster', c: '#b9b6ad', long: 'x0 w0 x0 x0', end: 'x0 w0 x0', shops: false }, 1915: { s: 'plaster', c: '#b7b3a8', long: 'x0 w0 x0', end: 'x0', shops: false },
  1918: { s: 'plaster', c: '#c2c4c0', long: 'x0 w0 x0', end: 'x0 w0', shops: false }, 1920: { s: 'plaster', c: '#a89a8a', long: 'x0', end: 'x0', shops: false },
  1943: { s: 'plaster', c: '#b9b9b2', long: 'x0', end: 'x0', shops: false }, 1944: { s: 'plaster', c: '#b5b5ae', long: 'x0', end: 'x0', shops: false },
  1952: { s: 'plaster', c: '#bdb8ac', long: 'w0 x0 w0', end: 'x0 w0', shops: false }, 1962: { s: 'plaster', c: '#a9acab', long: 'w0 w0 x0', end: 'x0 w0 x0', shops: false, roof: 'flat' },
  1963: { s: 'plaster', c: '#b0b0aa', long: 'x0', end: 'x0', shops: false }, 1964: { s: 'plaster', c: '#b0b0aa', long: 'x0', end: 'x0', shops: false }, 1966: { s: 'plaster', c: '#c6c5bf', long: 'x0', end: 'x0', shops: false },
  // from residents' photographs
  127758204: { s: 'castle', c: '#a49b8c' },
  127758101: { s: 'lattice', c: '#aaa092' },
  1344868318: { s: 'house', c: '#e6e3da', r: '#8d9194' },
  1344868316: { s: 'house', c: '#b7b0a2', r: '#85827c' },
  64941800: { s: 'castle' },
  // The upper street of the seventh microdistrict and the blocks beside it
  127758095: { s: 'castle', c: '#e0d8ca', a: '#c3b5a0', '-x': 'x7 w7 w7 b7 w7 s7', '+y': 'b7 x7 b7', long: 'b7 w7 s7 w7 b7 w7', end: 'x7 w7 x7', bal: ['#cbbfac', 0.45] }, // no. 121
  64941982: { s: 'castle', c: '#d3c5ae', '-x': 'x0 g0 w0 v0 v0 w0', '+y': 'w0 s0 s0 w0', bal: ['#d3c7b2', 0.12] }, // no. 47
  127758187: { s: 'castle', c: '#b7ab98', end: 'x0 s0 x0' }, // no. 134
  184258797: { s: 'castle', c: '#b2a693', end: 'x0 s0 x0' }, // no. 161
  79864197: { s: 'castle', c: '#b9ad9a' }, // no. 107
  1344882995: { s: 'house', c: '#cfccc4', r: '#7d4550' },
  1344882998: { s: 'house', c: '#cdbfa6', r: '#8f6a60' },
  1343570479: { s: 'garage', c: '#b9bcba', long: 'x0', end: 'x0', r: '#8b8f8d' },
  1343570480: { s: 'garage', c: '#a2a6a4', r: '#8b8f8d' },
  1343570481: { s: 'plaster', c: '#b8a790', long: 'x0', end: 'x0', roof: 'flat', shops: false },
  // Khizanishvili street, west side, from the south
  1342983202: { s: 'modern', c: '#d8cbb6', a: '#6d6e68', '+x': 'b7 w7', '-x': 'b7 w7', '+y': '=x0 x1 x1 x0', '-y': '=x0 x1 x1 x0', bal: ['#47585a', -0.95], fr: 'dark', top: 'plain', shops: false }, // no. 116
  1073373812: { s: 'modern', c: '#969693', a: '#4a4f5a', '-x': '=w1 g1 w1 w0 g0 w0 w1 g1 w1 w0 g0 w0', long: 'w0 g0 w1 g1', end: 'w0 x0', rows: [[0, 0, 'h1']], fr: 'white', top: 'plain' },
  1073373813: { s: 'paint', c: '#a5a099', long: 'x0', end: 'x0 w0', roof: 'flat', shops: false, fr: 'dark' },
  1073317716: { s: 'plaster', c: '#a89c8d', '-x': '=x0', long: 'w0 x0', end: 'w0 x0', roof: 'flat', shops: false, fr: 'white', top: 'plain' }, 1073317718: { s: 'house', c: '#b9ac98', r: '#97806f' }, 1073317717: { s: 'house', c: '#b3a694', r: '#a4705c' },
  1073317720: { s: 'plaster', c: '#8f8a82', '-x': '=x0', long: 'w0 x0', end: 'x0', roof: 'flat', shops: false, fr: 'dark', top: 'plain' }, 1073317719: { s: 'plaster', c: '#a99e8d', '-x': 'h0', long: 'x0 w0', end: 'x0', roof: 'flat', fr: 'dark' },
  1346065239: { s: 'clad', c: '#cfd1d0', a: '#3f5690', long: 'c0 x0 c0', end: 'x0', crown: 1, fr: 'white' },
  878896615: { s: 'modern', c: '#e6e4de', a: '#cd978d', b: '#a3a6a8', long: 'b1 x0 w1 b1 w2 w0', end: 'x0', bal: ['#e6e4de', 0.9], fr: 'white', top: 'plain' }, // no. 4
  377885354: { s: 'castle', c: '#cbb490', a: '#77533a', b: '#ab8b66', long: 'w5 g5 w5', end: 'w5 x5 w5', bal: ['#d8ccb4', 0.3], top: 'plain' }, // no. 48
  377885355: { s: 'castle', c: '#dcd5c2', a: '#60989e', b: '#ddd2ad', long: 'x6 w1 s6 w1', end: 'w1 x1 s1 w1', bal: ['#cfd8d2', 0.4], crown: 8, top: 'plain' }, // no. 50
  293014467: { s: 'stone', c: '#d9cdb2', a: '#82a5c0', long: 'T0 x0 T0 c1', end: 'c1 c1 x0', fr: 'white' },
  // Blocks above Khizanishvili street, west side
  258887995: { s: 'white', c: '#dddad2', bal: ['#e6e3dc', 0.85] }, // no. 24B
  476042080: { s: 'frame16', c: '#d9cdb9', end: 'x0 s0 x0', '#0': '=P0 P0 x0 w0 s0 l0 w0 x0 P0 P0 x0 w0 s0 l0 w0 P0', nb: { '#0': 16 } }, // no. 35
  184345341: { s: 'frame16', c: '#dacfbc', end: 'x0 s0 x0', '#1': '=P0 P0 x0 x0 x0', nb: { '#1': 5 }, rows: [[0, 1, 'x0']], stilts: 6.2 }, // no. 37
  184345339: { s: 'frame16', c: '#d6cab6', rows: [[0, 1, 'x0']], stilts: 6.2 }, // no. 36
  184345343: { s: 'white', c: '#b3a793', bal: ['#d0cbbf', 0.55], '#1': '=w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 w0 w0 s0 x0 x0 x0 w0', nb: { '#1': 34 } }, // no. 46
  836413557: { s: 'castle', c: '#bca477', '#0': '=w0 w0 w0 s0 w0 w0 s0 w0 x0 x0 w0', nb: { '#0': 11 } }, // no. 47a
  293014456: { s: 'castle', c: '#ab9d88', bal: ['#a0968a', 0.6], end: 'x0 s0 s0 x0', top: 'plain' }, // no. 90
  293014463: { s: 'tower', c: '#a99e8e', d: '#8c7a6d', r: '#4c4b4b', '+x': '=x0 w0 P0 P0 w0 x0', '+y': 'P0', '-x': '=x0 w0 P0 P0 w0 x0', '-y': '=P0 P0 w0 s0 l0 P0 P0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3 }, // no. 102, after photographs of 2025
  293014464: { s: 'tower', c: '#aea392', d: '#8c7a6d', r: '#4c4b4b', '+x': '=x0 w0 P0 P0 w0 x0', '+y': 'P0', '-x': '=x0 w0 P0 P0 w0 x0', '-y': '=P0 P0 w0 s0 l0 P0 P0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3 }, // no. 104, after photographs of 2025
  293014460: { s: 'tower', c: '#a69b8b', d: '#8c7a6d', r: '#4c4b4b', '+x': '=x0 w0 P0 P0 w0 x0', '+y': 'P0', '-x': '=x0 w0 P0 P0 w0 x0', '-y': '=P0 P0 w0 s0 l0 P0 P0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3 }, // no. 103, after photographs of 2025
  187776660: { s: 'frame16', c: '#b9b3a8', top: 'crown', '+x': 'P0' }, // no. 113
  293014454: { s: 'white', c: '#bfccd6', a: '#8ba0b5', '#2': '=x0 w0 s0 w0 W0 W0 w0 s0 w0 x0', end: 'P4 P4 P4 P4', nb: { '#0': 10, '#2': 10 }, long: '=x0 s0 b0 s0 W0 W0 s0 b0 s0 x0', bal: ['#dbe0e2', 0.6] }, // no. 107, after an aerial photograph of 1987 and two from roofs; its north side as on no. 81
  293014465: { s: 'white', c: '#e2d8c6', a: '#a87f47', b: '#c3a064', '#1': 'x0 b0 w0 w0 t2 w0 w0 b0 x0', nb: { '#1': 9 }, bal: ['#c2a26c', 0.4], crown: 1, r: '#454648' }, // no. 106
  293014466: { s: 'plaster', c: '#dfdfd3', r: '#474849', '#3': 'x0', long: 'x0 T0 T0 T0 T0 T0 T0 T0 x0', '#0': 'x0', end: '=x0 s0 x0 x0 s0', fr: 'white', shops: false }, // its long side to the south hangs on it: src/rows/whitehouse.js
  188511479: { s: 'white', c: '#bfd6da', a: '#e0ddd2', bay: 3.4, nb: { '#10': 2 }, '#10': '=b0 b0', '#11': '=x0 w0 w0 b0 w0 b0 x0 w0 b0', '#13': '=w0 x0 b0 b0 w0 b0 w0 x0 b0 x0 b0 w0', '#15': '=b0 w0 b0 w0 w0', '#18': '=w0 w0 b0 x0', long: 'w0 b0 w0 x0 b0 w0', end: 'x0 w0 x0', bal: ['#8fa2b6', 0.75], crown: 1 }, // no. 6, after a photograph of autumn 2025
  188462634: { s: 'castle', c: '#ebe7df', a: '#cba65a', d: '#cddce6', bay: 3.3, '#0': '=x0 w0 w0 t1 w0 x0 b0 w0 t1', '#2': '=x0 w0 w0 b0', '#3': '=b0 b0 w0 b0 b0 w0 w0 b0 b0 t1 w0', '#5': '=w0 w0 b0 b0', long: 'w0 b0 w0 t1 w0 b0 w0 w0', bal: ['#c4d0d8', 0.7], crown: 3, attic: 0.6, top: 'plain' }, // no. 1
  64959553: { s: 'white', c: '#dfc0bc', a: '#a56d66', b: '#c3d0da', '#1': '=w0 w0 x0 w0 s1 w0 g0 w0 g0 w0 w0 s1 w0 x0 x0 x0', '#3': '=x0 w0 w0 b0 w0 s0 w0 b0 w0', '#2': '=g2 g2 w0', '#0': '=w0 x0 w0', bal: ['#c9d3da', 0.3], top: 'plain' }, // no. 2
  184877842: { s: 'lattice', c: '#bdb1a0', r: '#4b4e55', '+y': 'b0 w0 t0 w0 b0 w0 w0', bal: ['#a9a29a', 0.7] }, // no. 7
  188462635: { s: 'tower', c: '#a3666e', b: '#d9cdb8', d: '#d3cabb', '#1': 'b2', '#2': '=b2 b2 b2 b2', '#3': 'b2', '#4': 'b2', '#5': '=w0 b0 w0', '#6': 'b2', '#7': 'b2', '#8': '=w0 b0 w0', '#9': 'b2', '#10': 'b2', '#0': 'b2', '#11': '=w0 b0 w0', nb: { '#0': 1, '#1': 1, '#2': 4, '#3': 1, '#4': 1, '#5': 3, '#6': 1, '#7': 1, '#8': 3, '#9': 1, '#10': 1, '#11': 3 }, rows: [[-1, -1, '=s3 b3 s3 s3', '#5'], [-1, -1, '=s3 b3 s3 s3', '#8'], [-1, -1, '=s3 b3 s3 s3', '#11']], bal: ['#dccfbd', 0.8], attic: 1.5, crown: 3, top: 'plain' }, // no. 3, its north and west side after a news photograph of May 2022, the others taken as alike
  188462633: { s: 'tower', c: '#b5924f', b: '#d9d3c4', long: 'w0 b2 w0', end: 'b2 w0', r: '#4b4e55', bal: ['#7a3d39', 0.9] }, // no. 5
  // Round Gldani park, after aerial photographs that were only looked at (README)
  58415566: { s: 'white', c: '#d3cfc7', r: '#4b4e55', a: '#a4968a', bay: 2.81, '-y': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 s0 s0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 s0 s0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', '+x': 's4 s4 g4 s4', bal: ['#b9b0a2', 0.72], top: 'plain' },
  184922774: { s: 'white', c: '#d4d1cb', r: '#4b4e55', '-y': '=x0 g0 g0 x0 x0 x0 g0 g0 x0', bal: ['#bdb5a9', 0.6], top: 'plain' },
  183316629: { s: 'castle', c: '#cfcabf', r: '#4b4e55', '-y': 'g0 b0 b0 g0', '+x': 's0 w0 b0 b0 w0 w0', '-x': 'w0 b0 w0 s0', '+y': 'g0 b0 b0 g0', bal: ['#c3bfb6', 0.62], top: 'plain' },
  18429978: { r: '#54565c' },
  // Khizanishvili street, east side
  1243562147: { s: 'clad', c: '#90b0c5', long: 'c0', end: 'c0', fr: 'white' },
  1346061300: { s: 'brick', c: '#9a6248', long: 'r0', end: 'r0', fr: 'dark' },
  1346061299: { s: 'paint', c: '#c2c1bb', end: 'w0 w0', long: 'x0', roof: 'flat', fr: 'dark' },
  1346061297: { s: 'paint', c: '#b2aea8', end: 'w0 w0', long: 'x0', roof: 'flat', fr: 'dark' },
  459007199: { s: 'stone', c: '#cab493', a: '#3a3d40', b: '#a68f6b', long: 'x0 v0 x0 x0 v0 x0 x0', end: 'x0 v0 x0', rows: [[0, 1, 'c1']], fr: 'dark', shops: false }, // Gldani Mall
  190556309: { s: 'paint', c: '#d5d6d6', a: '#3c3f44', b: '#a0476a', long: 'r0', end: 'r0', rows: [[0, 0, 'c1'], [1, 1, 'r2 r1 r1 r1']], fr: 'dark' }, // Eurasia
  // Vekua street, west side
  1211300098: { s: 'paint', c: '#dcd6c8', b: '#4a4744', long: 'T0 x0 T0', end: 'T0 x0', roof: 'flat', crown: 2, fr: 'dark' },
  // Vekua street, east side: the row of shops
  1073350060: { s: 'clad', c: '#5a5048', '-x': 'x0 r0 x0', long: 'x0 r0 x0', fr: 'white' },
  1073350048: { s: 'plaster', c: '#c4b195', long: 'w0 w0 x0', end: 'w0 w0 x0', top: 'plain', shops: false },
  1073350050: { s: 'plaster', c: '#d6cebd', a: '#a48d79', b: '#8f7967', long: 's0 w0 s0', '-x': 'x5', shops: false, lay: 8, rows: [[0, 0, 'r0', '#0'], [2, 2, 'r0', '#0'], [4, 4, 'r0', '#0'], [6, 6, 'r0', '#0'], [0, 0, 'r0', '#1'], [2, 2, 'r0', '#1'], [4, 4, 'r0', '#1'], [6, 6, 'r0', '#1'], [0, 0, 'r0', '#2'], [2, 2, 'r0', '#2'], [4, 4, 'r0', '#2'], [6, 6, 'r0', '#2']], nb: { '#0': 48, '#1': 12, '#2': 48 } }, // its south front on a view of 2009: tall storeys, each with a ribbon of glass and a row of small windows above
  1213848262: { s: 'plaster', c: '#cbb791', '-x': 'W0 x0', '-y': 'x0 q0 x0', '+y': 'x0 q0 x0' },
  1343882022: { s: 'clad', c: '#4a4d50', a: '#95322d', b: '#c9ac49', d: '#3b845f', '-x': 'h1 h2 h0 h3 h0', shops: false },
  // Blocks above Vekua street and round the microdistricts on that side
  880304573: { s: 'modern', c: '#d0bfaf', a: '#8d8078', '-x': '=x0 x0 x0 v0 x0 x0', '+x': 'b1 w0 w0 b1', '-y': 'b1 w1 b1', '+y': 'b1 w1 b1', bal: ['#d9d6d0', 0.8], top: 'plain' },
  880304575: { s: 'modern', c: '#e0d8c9', a: '#e8e5de', '-x': 'b1 w0 b1', '+x': 'b1 w0 b1', '-y': 'x0 x0 v0 x0 x0', '+y': 'b1 w0 w0', bal: ['#eae8e3', 1], top: 'plain' },
  830709657: { s: 'modern', c: '#dfddd3', a: '#66696d', '-x': '=x0 x0 x0 x0 w1 x1 x1 x1 x1 x0', '+x': 'b0 w0 b0', '-y': 'w0 b0 w0', '+y': 'b0 w0 w0 b0', bal: ['#e4e2dc', 0.8], top: 'plain' }, // no. 6
  291880327: { s: 'white', c: '#c6b392', bal: ['#c9c0ac', 0.5], '#3': '=x0 x0 s0 b0 s0 W0 W0 s0 b0 s0 W0 W0 s0 b0 s0 W0 W0 s0 W0 s0 b0 s0 W0 W0 s0 b0 s0 W0 W0 s0 b0 x0', nb: { '#3': 32 } }, // no. 9
  291903385: { s: 'frame16', c: '#a8a59c', end: 'x0 w0 x0', '#3': '=w0 x0 x0 x0', nb: { '#3': 4 } }, // no. 11
  291892362: { s: 'frame16', c: '#c9bfae', a: '#93655a', b: '#a09a8d', d: '#cfc5ab', '-x': 'g0 x3 s3 x3', '+x': 'x3 s3 x3 g0', long: 'w1 g0 w2 w1 g0 g0 w2 g0 w1 l0 w2 g0 w2', rows: [[1, 'w2 g0 w1 g0 l0 g0 w1 w2 g0 w2 g0 g0 w1'], [3, 'g0 w1 w1 w1 g0 w2 g0 g0 w2 g0 w1 l0 g0'], [5, 'w1 g0 g0 l0 w1 w1 g0 g0 w2 w2 g0 w2 g0'], [6, 'w1 w2 w2 w2 g0 g0 g0 w2 g0 w2 w2 l0 w1'], [8, 'g0 w1 w1 w1 g0 g0 w2 w2 w2 g0 g0 w2 g0'], [10, 'w2 g0 w1 w2 g0 l0 g0 w1 g0 w1 g0 w2 w2'], [12, 'g0 w2 g0 w1 w1 g0 w2 g0 l0 g0 w2 w1 g0'], [14, 'w1 g0 w2 g0 g0 w1 g0 w2 w2 g0 g0 g0 w1']].flatMap(([f, v]) => ['-y', '+y'].map((s) => [f, f, v, s])) }, // no. 12, after street photographs of its south side
  1075028652: { s: 'white', c: '#c2b090', bal: ['#bab3a4', 0.6], fr: 'white' }, // no. 23ბ
  291892355: { s: 'white', c: '#bfae8f', bal: ['#bab3a4', 0.6] }, // no. 23ა
  836413579: { '#0': '=x0 s0 s0 s0 W0 W0 s0 s0 s0 W0 W0 s0 s0 s0 W0 W0 s0 s0 s0 W0 W0 s0 s0 s0 W0 W0 s0 s0 s0 x0', nb: { '#0': 30 } }, // no. 64: no balcony on the south side
  836413576: { c: '#dcd6c6', '#1': '=x0 s0 s0 s0 W0 W0 s0 s0 s0 W0 W0 s0 s0 s0 x0', nb: { '#1': 15 } },
  291892369: { '#0': '=b0 w0 w0', '#1': 'x0', '#2': 'u0', '#3': 'x0', '#4': '=w0 w0 b0', '#5': '=x0 W0 b0 W0 x0', '#6': '=b0 w0 w0', '#7': 'x0', '#8': 'G3', '#9': 'x0', '#10': '=w0 w0 b0', '#11': '=x0 W0 b0 W0 x0', d: '#c3b9a4', nb: { '#0': 3, '#1': 1, '#2': 1, '#3': 1, '#4': 3, '#5': 5, '#6': 3, '#7': 1, '#8': 1, '#9': 1, '#10': 3, '#11': 5 } },
  291892366: { s: 'white', c: '#cfc2a8', '#0': '=b0 w0 w0', '#2': 'u0', '#4': '=w0 b0 b0 w0 u0 w0 b0 b0 w0 u0 w0 b0 b0 w0 u0 w0 b0 b0 w0', '#6': 'u0', '#8': '=w0 w0 b0', nb: { '#0': 3, '#4': 19, '#8': 3 }, bal: ['#bab3a4', 0.6] }, // no. 23, its east side after an aerial news photograph
  291892360: { '#0': '=b0 w0 w0', '#2': 'u0', '#4': '=w0 b0 b0 w0', '#6': 'u0', '#8': '=w0 b0 b0 w0', '#10': 'u0', '#12': '=w0 b0 b0 w0', '#14': 'u0', '#16': '=w0 w0 b0', nb: { '#0': 3, '#4': 4, '#8': 4, '#12': 4, '#16': 3 }, bal: ['#b9b09a', 0.6] }, // no. 14, the same
  190556207: { s: 'plaster', c: '#b9a78c', a: '#cab896', long: 's0 w0 s0', end: 's0 x0 s0', rows: [[0, 1, 1]] },
  292573635: { s: 'white', c: '#d09a88', a: '#b4b994', b: '#c98d72', d: '#cf9697', '#11': '=b0 s0 b0 b0 s0', '#1': '=x3 s1 b1', '#8': '=x1 b0 x0 b0 w0', '#10': '=w0 b0', long: 'w0 b0 w0 s0 w1 b1', end: 'w0 s1', nb: { '#11': 5, '#1': 3, '#8': 5, '#10': 2 }, bal: ['#dfd6c6', 0.75],
    rows: [[0, 2, '=b1 s1 b1 b1 s2', '#11'], [3, 4, '=b2 s2 b2 b2 s2', '#11'], [0, 1, '=x3 s2 b2', '#1'], [2, 4, '=x1 s2 b1', '#1'], [5, 5, '=x1 s1 b1', '#1'], [0, 1, '=x0 b0 x0 b1 w1', '#8'], [6, 7, '=x1 b0 x1 b0 w0', '#8'], [0, 2, '=w1 b1', '#10'], [0, 2, 1]] }, // no. 68ა, painted in fields: two views from the air
  292573634: { s: 'lattice', c: '#cbc7be', '#7': '=x0 w0 b0 w0 x0', bal: ['#7d6553', 0.45] }, // no. 68ბ
  292573632: { s: 'frame16', c: '#b3aa9b', '#3': '=P0 P0 P0 P0 P0 P0 P0 P0 P0 P0 P0 P0', nb: { '#3': 12 } }, // no. 77, its east side after an evening photograph from the architecture biennial of 2018, looked at only
  292623959: { s: 'tower', c: '#b1a493', d: '#8c7a6d', r: '#4c4b4b', '+x': '=P0 P0 w0 s0 l0 P0 P0', '+y': '=x0 w0 P0 P0 w0 x0', '-x': '=P0 P0 w0 s0 l0 P0 P0', '-y': '=x0 w0 P0 P0 w0 x0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3 }, // no. 87, after photographs of 2025, its east side after the one from block 10
  292573644: { s: 'tower', c: '#a79c8e', d: '#8c7a6d', r: '#4c4b4b', '+x': '=x0 w0 P0 P0 w0 x0', '+y': '=P0 P0 w0 s0 l0 P0 P0', '-x': '=x0 w0 P0 P0 w0 x0', '-y': 'P0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3, open: 1 }, // no. 88, after photographs of 2025
  292623972: { s: 'tower', c: '#ada08f', d: '#8c7a6d', r: '#4c4b4b', '+x': '=P0 P0 w0 s0 l0 P0 P0', '+y': '=x0 w0 P0 P0 w0 x0', '-x': '=P0 P0 w0 s0 l0 P0 P0', '-y': '=x0 w0 P0 P0 w0 x0', rows: [[-1, -1, 'x0 s0 x0 w0 x0']], attic: 0.7, crown: 3 }, // no. 86, after photographs of 2025, its east side after the one from block 10
  // block 23 of the eighth microdistrict, garden side and east end after photographs of 2018 ("8-23-VI" by Medium, photographs Benjamin Wells, divisare.com), looked at only: cream panels, a ribbed upper band, the end of the ground floor painted
  // round the yard of the eighth microdistrict where a house of boards stood at the architecture biennial of 2018 (photographs shown by stefanrusu.net, looked at only): the long stepped block (its side to the yard: window, balcony, window,
  // balcony on every section, a balcony across every recess, blank returns), the block west of the yard, the tower, nos. 9 and 11, the low house with the yellow walls. The other sides are assumed
  79864178: { s: 'castle', c: '#dfd0b2', a: '#cfa47f', d: '#cbbda2', top: 'plain', fr: 'white', '#0': '=x0 w0 w0', '#1': 'x0', '#2': 'G3', '#3': 'x0', '#4': '=w0 b0 w0 w0 b0 w0', '#5': 'x0', '#6': 'G3', '#7': 'x0', '#8': '=w0 b0 w0 w0 b0 w0', '#9': 'x0', '#10': 'G3', '#11': 'x0', '#12': '=w0 b0 w0 w0 b0 w0', '#13': 'x0', '#14': 'G3', '#15': 'x0', '#16': '=w0 b0 w0 w0 b0 w0', '#17': 'x0', '#18': 'G3', '#19': 'x0', '#20': '=w0 b0 w0 w0 b0 w0', '#21': 'x0', '#22': 'G3', '#23': 'x0', '#24': '=w0 w0 b0', '#25': 'x0', '#51': '=b0 b0 b0', nb: { '#0': 3, '#2': 1, '#4': 6, '#6': 1, '#8': 6, '#10': 1, '#12': 6, '#14': 1, '#16': 6, '#18': 1, '#20': 6, '#22': 1, '#24': 3, '#51': 3 }, rows: [[0, 0, '=w0 h0 h0 h0 w0 x0', '#4'], [0, 0, '=w0 h0 h0 h0 w0 x0', '#8'], [0, 0, '=w0 x0 w0 w1 x1 x1', '#20']] },
  188558029: { s: 'white', c: '#cfc9bd', a: '#bda98e', crown: 1, '#19': '=w0 b0 w0 b0 w0 b0 w0 b0 w0', '#20': 'x0', '#21': '=x0 t0 w0 b0 x0 w0 t0 w0 W0 x0', '#22': '=b0 w0 w0 b0', nb: { '#19': 9, '#21': 10, '#22': 4 } },
  58414582: { s: 'white', c: '#cabda8', a: '#b3987a', crown: 1, bal: ['#aebaa4', 0.6] }, 58414584: { s: 'white', c: '#c8baa4', a: '#b0967a', crown: 1, bal: ['#b9c0b2', 0.6] }, // nos. 11 and 9
  // the yard of blocks 10, 79ბ and 85, after a photograph from a balcony of block 10 in a graduation project of 2026 (TU Delft, repository.tudelft.nl), looked at only
  // walls on the aerial photograph of 1981 (National Archive of Georgia, in D. Gogishvili's chapter on Gldani of 2024), looked at only; what was built on since then goes by rule
  836413558: { '#0': '=x0 w0 w0 s0 w0 w0 s0 w0 w0 x0 x0', nb: { '#0': 11 } }, // no. 47, the side of the stairs: no balconies
  293014953: { '#3': '=s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0', nb: { '#3': 13 } }, // no. 109ბ, seen from 12 to 31 m, the rest repeats (photographs of 2025)
  293014457: { '#4': '=s0 b0 x0 s0 b0 s0 w0 x0', nb: { '#4': 8 } }, // no. 109ა
  293014934: { c: '#cdc0a6', r: '#454a50', '#0': '=g0 w0 w0 g0', '#3': '=x0 b0 b0 w0 b0 w0 x0', nb: { '#0': 4, '#3': 7 } }, // no. 112, its south and east after an aerial news photograph of March 2025
  293014952: { c: '#cfbc9c', '#0': '=g0 g0 x0', '#1': '=x0 w0 w0 t0 w0 x0 b0 w0 t0 w0 b0 w0 w0 b0 w0 t0 w0 b0 x0 w0 t0 w0 w0 x0', nb: { '#0': 3, '#1': 24 } }, // no. 110ა, the south half of its east wall on the same photograph, the north half taken as its mirror
  1342982957: { s: 'modern', c: '#95877c', a: '#d9d4cb', r: '#4b433c', '#0': '=b1 w1', '#1': '=w1 b1 b1', '#2': '=b1 b1 w0', '#3': '=s1 x1 s1 x1 x1 x1', '#4': '=b1 w0 b1 s0 b1 w1 s0 b1 w1', nb: { '#4': 9 }, bal: ['#55585a', -0.9], fr: 'white', shops: false, top: 'plain' }, // the wedge-shaped block beside 111: its south-east wall on two news photographs of 2025, the south wall from above, the others assumed
  293014955: { c: '#d2c9b6', r: '#4a4e53', '#0': '=g0 w0 w0 w0', '#3': '=x0 x0 b0 s0 w0 w0 b0 s0 w0 w0 b0 s0 w0 w0 b0 s0 x0 x0', nb: { '#0': 4, '#3': 18 } }, // no. 111, the same photograph
  // microdistrict VIII by the square, walls on an aerial news photograph of April 2025, looked at only; the sides turned away from it go by rule
  127758184: { bal: ['#b3a99c', 0.5], '#11': '=s0 s0 t0 s0 b0 s0 t0 w0 b0 w0 w0 b0 w0', '#17': '=b0 s0 b0 b0 s0', '#19': '=w0 b0 w0 w0 b0 w0 t0 w0 b0 w0 w0 b0 w0', '#21': '=t0 s0 b0 s0 t0 s0 s0 x0', '#22': '=g0 b0 g0', nb: { '#11': 13, '#17': 5, '#19': 13, '#21': 8, '#22': 3 } }, // no. 29
  127758130: { bal: ['#aaa79c', 0.5], '#11': '=s0 b0 s0 b0 b0', '#13': '=b0 b0 s0 b0 s0 b0 s0', '#15': '=s0 b0 w0', '#19': '=b0 s0 b0 b0 s0 b0', '#21': '=b0 b0 s0 b0 s0 b0 s0 b0 s0 s0', nb: { '#11': 5, '#13': 7, '#15': 3, '#19': 6, '#21': 10 } }, // no. 27
  127758142: { bal: ['#b8ac9c', 0.4], '#1': '=w0 b0 x0 w0 w0 b0 w0 w0 x0', '#2': '=s0 q0 s0', nb: { '#1': 9, '#2': 3 } }, // no. 28
  79864213: { s: 'white', c: '#cbb396', a: '#8f9a5a', b: '#86563c', '#2': '=x0 b0 e0 s0 b0 b0 s0 e0 b0 x0', '#3': '=b0 b0 s0', nb: { '#2': 10, '#3': 3 }, bal: ['#8d8a6c', 0.55], top: 'plain' }, // no. 30
  79864210: { s: 'white', c: '#cdb99f', '#1': '=b0 b0 s0', nb: { '#1': 3 }, bal: ['#9a8b7c', 0.8], top: 'plain' }, // no. 32
  79864212: { bal: ['#a89a8a', 0.6], '#2': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', nb: { '#2': 12 } }, // no. 33, its north half taken as the mirror of the south one
  79864199: { '#2': '=s0 s0 s0 s0 w0', nb: { '#2': 5 } }, // no. 31
  // microdistrict III by the new towers, walls on an aerial news photograph of November 2025, looked at only; the west side of 3ბ and the east one of 3ა are of one kind and were each taken over to the other block
  292695074: { bal: ['#8f9086', 0.5], r: '#55585a', '#0': '=x0 x0 s0 b0 w0 w0 s0 b0 s0 w0 s0 b0 s0 s0 w0 s0 b0 s0 w0 s0 b0 s0 w0 b0', '#2': '=s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0', '#3': '=g0 g0', nb: { '#0': 24, '#2': 28, '#3': 2 } }, // no. 3ბ
  292695076: { '#0': '=s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0 s0 w0 w0 s0', nb: { '#0': 28 } }, // no. 3ა
  292573645: { '#3': '=x0 x0 w0 w0 s0', nb: { '#3': 5 } }, // no. 71
  292573637: { s: 'castle', c: '#c9bcad', bay: 2.93, '+y': 's0 W0 W0 s0 e0', end: 'x0 w0 x0', fr: 'white', bal: ['#b7ad9f', 0.6], top: 'plain' }, // no. 85: the yard side has no balconies
  292623967: { s: 'lattice', c: '#bdb2a4', '#0': '=x0 b0 w0 w0', '#2': '=t0 w0 w0 b0 w0 w0 b0 w0 t0', '#5': '=b0 w0 b0', '#14': '=b0 s0 s0 w0 b0 s0 s0 b0', '#6': '=x0 b0 w0 x0 b0 x0 b0 w0 b0 x0', nb: { '#2': 9, '#5': 3, '#6': 10, '#14': 8 }, bal: ['#a8a097', 0.5] }, // no. 79ბ
  3888060: { s: 'plaster', c: '#d3bd9e', r: '#4b4c4e', bay: 3.05, '+x': 'W0', '-x': 'W0', long: 'W0', end: 's0 x0 s0', roof: 'flat', fr: 'white', shops: false, top: 'plain' }, // no. 10ა
  292623969: { s: 'white', c: '#a6bdce', a: '#d2a48f', '#1': '=x0 w0 s0 w0 W0 W0 w0 s0 w0 x0', long: '=x0 s0 b0 s0 W0 W0 s0 b0 s0 x0', nb: { '#1': 10, '#3': 10 }, end: 'P4 P4 P4 P4', bal: ['#d6a692', 0.8] }, // no. 81, its north side after a news photograph of May 2022
  64963784: { s: 'plaster', c: '#dccfb2', r: '#8f98a6', roof: 'gable', rise: 2.3, fr: 'white', shops: false },
  1343585559: { s: 'clad', c: '#d3d2d0', r: '#8f98a6', '-x': 'c0', '-y': 'x0', long: 'w0', end: 'x0', roof: 'flat', shops: false },
  292623957: { s: 'white', c: '#e8dccb', bay: 2.5, '+y': '=g0 g0', nb: { '#1': 2 }, '-x': '=x0 x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0', bal: ['#a65547', 0.88], attic: 0.9, top: 'plain' }, // no. 80
  292623965: { s: 'castle', c: '#e8ddd0', a: '#bd6560', '#12': '=x0 w0 b0 w0 x0', bal: ['#bd7f7a', 0.8], crown: 1, attic: 1.6, top: 'plain' }, // no. 79ა
  292623956: { s: 'castle', c: '#b9ad98', top: 'plain' }, // no. 84
  292623974: { s: 'castle', c: '#d2cdc4', end: 'x0 w0 x0', bal: ['#c9c2b6', 0.4], top: 'plain' }, // no. 83
  292677724: { s: 'white', c: '#c2b9a9', bal: ['#85807a', 0.55], end: 'x0 s0 x0' }, // no. 13
  1213878416: { s: 'castle', c: '#b9ae9c', a: '#b5765a', bay: 2.75, '#8': '=b0 s0 e0 s0 b0 w0 w0 b0 s0 e0 s0 b0 w0 w0 b0 s0 e0 s0 b0 w0 w0 b0 s0 e0 s0 b0 w0', '#10': '=w0 b0 s0 b0 b0 P0 P0 x0 x0', '#6': 'w0 w0 b0 s0 e0 s0 b0', '+x': 'w0 b0 w0 w0 b0 w0 w0', end: 'x0 w0 x0', bal: ['#8d9a94', 0.75], crown: 9, top: 'plain' }, // the wall to the west after a photograph from the roof of a tower, autumn 2025
  184910617: { s: 'lattice', c: '#c9bfae', '#1': '=' + 'w0 b0 w0 b0 t0 '.repeat(6).trim(), '#6': '=b0 x0 b0 x0', '#7': '=x0 w0 w0 t0 w0 b0 w0 ' + 't0 w0 b0 w0 b0 '.repeat(5).trim(), nb: { '#1': 30, '#6': 4, '#7': 32 }, end: 'x0 s0 b0', bal: ['#a39c90', 0.5], top: 'plain' },
  // Jabidze street by the way into the fifth microdistrict: new blocks of ten to thirteen storeys, a cream house of five, a glass shop. How they are painted
  // was noted by eye from street pictures that may only be looked at; the walls behind and the bays are typical, not counted
  1343585606: { s: 'modern', c: '#e2dfd8', a: '#a57f64', '-y': '=w1 w0 b0 w0 b0 w0 w0 b0 w0 w1 w1 b0 x0 x0', '+y': '=x0 w0 b0 w1 b0 w0 w0 b0 w1 b0 w0 x0', '+x': '=b0 w1 w1 b0', '-x': '=b0 w0 x0 b0', bal: ['#56544f', -1], fr: 'dark', shops: false, top: 'plain' },
  1343585608: { s: 'modern', c: '#e2dfd8', a: '#a0795f', '+x': '=b0 w1 w1 b0', '-y': '=w0 x0 b0 w0 w1', '+y': '=w1 b0 w0 b0 w0', '-x': '=b1 w1 b1', bal: ['#56544f', -1], fr: 'dark', shops: false, top: 'plain', rows: [[0, 0, 1], [7, -2, '=w1 w1 w1 b0', '+x'], [-1, -1, 1]] },
  106: { s: 'modern', c: '#e2dfd8', a: '#a0795f', '-y': '=w0 x0 w0', '-x': '=b1 w0 b0', '+y': '=w0 b0 w0', '+x': 'x0', bal: ['#56544f', -1], fr: 'dark', shops: false, top: 'plain', rows: [[0, 0, 1], [-1, -1, 1]] },
  1344782685: { s: 'modern', c: '#e4e2dc', a: '#8b847a', '-x': '=b1 T0 b1 T0 b1 T0', '+y': '=T0 b1 T0 b1', '-y': '=b1 T0 x0 b1', '+x': '=b1 T0 x1 T0 b1', bal: ['#4c4b49', -1], fr: 'white', shops: false, top: 'plain', rows: [[0, 0, 'W1'], [1, 1, 'W1'], [0, 0, 'h1', '-x']] },
  104: { s: 'plaster', c: '#8f887e', long: 'T0 x0 T0 W0', end: 'T0 x0 W0', roof: 'flat', shops: false }, 105: { s: 'plaster', c: '#8f887e', long: 'T0 W0 x0', end: 'W0 T0', roof: 'flat', shops: false }, 1344782686: { s: 'plaster', c: '#958e84', long: 'x0 T0 W0', end: 'W0 T0', roof: 'flat', shops: false },
  1343585605: { s: 'plaster', c: '#c9b796', a: '#6f635b', bay: 2.4, '#0': '=x0 x0 s0', '#1': 'x0', '#2': 'x0', '#3': 'x0', '#4': 's0', '#5': '=W0 x1 W0', '#6': 'x0', '#7': '=W0 x1 W0 x1 W0 s0', fr: 'dark', roof: 'flat', shops: false },
  1343585607: { s: 'clad', c: '#dcdcd7', long: 'c0', end: 'c0', roof: 'flat', fr: 'dark' },
  18438306: { s: 'plaster', c: '#b9b0a1', a: '#d3cec3', long: 'w0', end: 'x0 w0 x0', roof: 'flat', shops: false }, // no. 21ა, a kindergarten once, now flats: two storeys
  // Ketskhoveli street, the corner with the covered market: two storeys of stone, the white pharmacy behind, glass over a yellow shop across the lane
  184912530: { s: 'stone', c: '#c6b49a', long: 'T0 T0 x0', end: 'T0 x0', roof: 'flat', rows: [[0, 0, 'h0']] }, 1343585632: { s: 'clad', c: '#e8e6e1', long: 'r0', end: 'r0', roof: 'flat', rows: [[0, 0, 'x0 W0']] },
  1343585594: { s: 'clad', c: '#aaa69e', long: 'c0', end: '=x0 c0 c0', roof: 'flat', fr: 'dark', rows: [[0, 0, 'h0']] },
  // Blocks that the map had as houses of a storey or two. Their colours and the strips of balconies were noted by eye from satellite pictures of June 2022 and
  // October 2025, which show the walls at a slant; windows, bays and everything near the ground are typical, not counted
  1247791910: { s: 'modern', c: '#d0c8b1', a: '#b59b74', b: '#8e8d89', bay: 2.8, long: 'b2 b2 w0 x1 w0', end: 'x0 x1 x1 w0', bal: ['#66655f', -1], fr: 'dark', shops: false, top: 'plain' },
  1334576194: { s: 'unfinished', c: '#b3aea2', bay: 3.2, long: 'f0 f0 l0', end: 'x0 f0 x0', shops: false, top: 'plain' }, 1334576195: { s: 'unfinished', c: '#b3aea2', bay: 3.2, long: 'f0 f0 l0', end: 'x0 f0 x0', shops: false, top: 'plain' },
  1334576196: { s: 'modern', c: '#c6cbcc', a: '#85898b', bay: 2.6, long: 'b1 w0 b1 w1', end: '=w0 w0 w0', bal: ['#75797b', 0.98], fr: 'dark', shops: false, top: 'plain' },
  880304569: { s: 'modern', c: '#cdc9bf', a: '#81796f', bay: 2.7, long: 'n1 w0 b1 w0', end: '=x0 w0 x0', bal: ['#59544e', -1], fr: 'dark', shops: false, top: 'plain' }, 1351917866: { s: 'modern', c: '#cdc9bf', a: '#81796f', bay: 2.7, long: 'n1 w0 b1 w0', end: '=x0 w0 x0', bal: ['#59544e', -1], fr: 'dark', shops: false, top: 'plain' },
  1351917865: { s: 'modern', c: '#c4beb2', a: '#8d857a', bay: 2.7, long: 'w0 w0 n1 b1 n1 w0', end: '=x0 w0 x0', bal: ['#59544e', -1], fr: 'dark', shops: false, top: 'plain' },
  1062295686: { s: 'modern', c: '#a5a69f', a: '#8d6d58', bay: 2.6, long: 'w0 n0 x0 n0', end: '=x0 w0 x0 w0', bal: ['#55605c', -1], fr: 'dark', shops: false, top: 'plain' },
  836413563: { s: 'plaster', c: '#d9d1c0', long: 'x0 g0 w0 l0 w0 x0', end: 'x0 l0 w0 x0', bal: ['#c5bca9', 0.4], shops: false }, // no. 42ბ
// the estate on Teimuraz Bochorishvili street after a news photograph of December 2019 from the east, looked at only: red panels in white frames with an open stair between them, yellow walls set back, dark eaves; the sides to the west and the yard are assumed to be alike. Behind it the white tower with orange balconies and the grey and red one
  1073373827: { s: 'modern', c: '#c9ac68', a: '#a04d3b', b: '#e3e0da', d: '#47473d', '#2': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#6': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#10': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#13': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#17': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#20': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#32': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#35': '=x2 b1 x1 q1 n3 q1 x1 b1 x2', '#12': '=n1 b1 x2 x0', '#4': '=n0 n0 x0 n0 n0', '#8': '=n0 n0 x0 n0', '#15': '=n0 n0 x0 n0 n0', '#19': '=n0 n0 x0', '#23': '=n0 n0 x0 n0 n0', '#26': '=n0 n0 x0 n0', '#28': '=n0 n0 x0 n0 n0', '#30': '=n0 n0 x0 n0 n0', long: 'x0', end: 'x0', nb: { '#2': 9, '#6': 9, '#10': 9, '#13': 9, '#17': 9, '#20': 9, '#32': 9, '#35': 9, '#4': 5, '#8': 4, '#15': 5, '#19': 3, '#23': 5, '#26': 4, '#28': 5, '#30': 5, '#12': 4 }, rows: [[-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#2'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#6'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#10'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#13'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#17'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#20'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#32'], [-1, -1, '=x0 w0 w0 x0 n3 x0 w0 w0 x0', '#35']], bal: ['#e6e3dd', 0.95], crown: 3, fr: 'dark', shops: false, top: 'plain' },
  1102210876: { s: 'modern', c: '#dcdad5', a: '#d2623c', '#4': '=b1 x0 W0 x0 b0 x0', '#5': '=b0 n1 n1 n1 b1 x0 b0 w0 b0 x0 b1 n1 n1 b0', '#2': '=w0 b0', '#3': '=b0 x0 b0', '#1': '=W0 W0 x1 b0 b0 x1 W0 W0', '#6': '=x0 b0 W0 x0 b1', '#0': '=w0 b0', '#7': '=b0 x0 b0', nb: { '#4': 6, '#5': 14, '#1': 8, '#6': 5 }, bal: ['#cf6a45', -0.9], fr: 'white', shops: false, top: 'plain' },
  1099734100: { s: 'modern', c: '#a9a49d', a: '#a5422f', b: '#6b6a68', '#0': '=x0 b0 b1 b0 x0 b0', '#1': '=x0 b0 b1 b0 x0 b0 b1 b0 x0', long: 'x0 b0 b1 b0 x0', end: 'x0 b0 b1 b0 x0', rows: [[0, 0, 2]], bal: ['#8f8b85', -0.6], fr: 'white', shops: false, top: 'plain' },
  // west fronts after two photographs of the square beside them of April and May 2026, looked at only: the house of orange and cream, the brown and yellow one, the long front of block 22; their other sides are as before or assumed
  1342982832: { s: 'modern', c: '#dbc9a0', a: '#b87c58', b: '#a8a39a', bay: 2.9, '#0': '=x0 w0 w0 x0', '#1': '=b0 W1 w1 x1', '#2': 'x1', '#3': '=w1 w1 W1 b1 b1 W1 w1 w1', '#4': 'x1', '#5': '=w1 b1 w1 w1', '#6': '=x0 w0 w0 x0', '#7': 'b1 w0 b1 x0', rows: [[0, 0, '=w0 w0 w0 w0 w0 w0 w0 w0', '-x'], [-2, -1, '=w0 W0 b0 b0 b0 b0 W0 w0', '#3']], bal: ['#57504b', -0.9], fr: 'white', shops: false, top: 'plain' },
  1342982833: { s: 'modern', c: '#94705a', a: '#cbb887', b: '#7a5a48', bay: 2.9, '#0': 'b1', '#1': 'x0', '#2': '=x0 x0 x0', '#3': 'x1', '#4': '=T1 b1', '#5': '=T0 T0 b1 v0 v0 v0 b1', '#6': '=x0', '#7': 'x0', '#8': '=x0 x0 x0', '#9': 'x0', '#11': '=b1 v0 v0 v0 b1 T0 T0', rows: [[0, 0, '=w1 w1 w1 w1 w1 w1 w1', '-x']], bal: ['#57504b', -0.9], fr: 'white', shops: false, top: 'plain' },
  184920674: { '#5': '=b0 s0 s0', '#7': '=t0 s0 b0 b0 s0 b0 x0', nb: { '#5': 3, '#7': 7 } },
  1343856472: { s: 'modern', c: '#e4e3df', a: '#744440', b: '#a5afb5', bay: 2.5, long: 'b2 x0 b1 x0', end: '=x0 b2 x1 b2 x0', bal: ['#74706c', -1], crown: 1, fr: 'dark', shops: false, top: 'plain' },
  1213880793: { s: 'modern', c: '#c9c4b9', a: '#a0907e', long: 'x0 b1 b1 x0', end: 'x0 w0 b1', bal: ['#837b70', 0.5], fr: 'white', shops: false },
  476042085: { s: 'modern', c: '#d9d0c0', a: '#bdb5a7', long: 'x0 w0 g1 w0 x0', end: 'x0 w0 l1 w0 x0', bal: ['#c9c0b1', 0.4], fr: 'white', shops: false },
  1213808184: { s: 'modern', c: '#dedbd3', a: '#8f9799', b: '#c0988a', bay: 2.8, long: 'x0 b1 b1 x0 b2', end: 'x0 b1 x0', bal: ['#6f7779', 0.8], fr: 'dark', shops: false, top: 'plain' },
  1342983193: { s: 'modern', c: '#b3b4b1', a: '#dedcd6', b: '#6c6f71', bay: 2.8, long: 'b1 w0 b1 w2', end: 'w1 b2 w1', bal: ['#dbd9d2', 0.9], fr: 'dark', shops: false, top: 'plain' },
  1213609613: { s: 'modern', c: '#dcd8cc', a: '#a9b4ad', bay: 2.8, long: 'b0 w1 b0 x0', end: 'b0 w1 b0', bal: ['#e8e5dc', 0.6], fr: 'white', shops: false, top: 'plain' }, // no. 39
  1343856471: { s: 'plaster', c: '#d2ae89', a: '#94999b', long: 'w0', end: 'x0', roof: 'flat', shops: false, fr: 'dark', rows: [[-1, -1, 'r1']] },
  1343481648: { s: 'plaster', c: '#cfa08c', r: '#96504a', long: 's0', end: 's0', roof: 'gable', rise: 2.2, shops: false, fr: 'white' },
  1222606911: { s: 'modern', c: '#c4c4be', a: '#cdc2aa', b: '#75797b', bay: 2.7, long: 'w0 b2 b2 w0 x1', end: 'w0 b2 w0', bal: ['#70777a', 0.9], fr: 'dark', shops: false, top: 'plain' }, // no. 2ა
  1342983373: { s: 'modern', c: '#c9c1b2', a: '#935e4e', bay: 2.7, long: 'b0 w1 w1 b0', end: 'w0 b1 w0', bal: ['#5d5a54', -1], fr: 'dark', shops: false, top: 'plain' },
  1073373829: { s: 'modern', c: '#d3c4a0', a: '#bdaf90', long: 'b0 b0 w0', end: 'b0 w0 b0', bal: ['#dbcfb2', 0.7], fr: 'white', shops: false }, // no. 21
  1073373831: { s: 'modern', c: '#d1cec6', a: '#b48f82', bay: 2.8, long: 'b0 w0 b1 w0', end: 'b0 w1 b0', bal: ['#dcdad4', 0.7], fr: 'dark', shops: false, top: 'plain' },
  1343570510: { s: 'unfinished', c: '#a5a099', bay: 3, long: 'f0 f0 l0', end: 'f0 x0 f0', shops: false, top: 'plain' }, 1344880873: { s: 'unfinished', c: '#a29b91', bay: 3.4, long: 'f0', end: 'f0', shops: false, top: 'plain' },
  1212682382: { s: 'school', c: '#e3e1da', a: '#c8ad80', b: '#9fb0b5', long: 'w0 x1 w0 w0 x2 w0', end: 'w0 x0 w0', fr: 'white', top: 'plain', shops: false }, // no. 15, a kindergarten by its playground
  1243550639: { s: 'plaster', c: '#c3b8a4', long: 'w0 b0', end: 'x0 w0', roof: 'flat', shops: false }, 1243550643: { s: 'plaster', c: '#bfaa94', long: 'w0', end: 'x0 w0', roof: 'flat', shops: false },
  1073373825: { s: 'plaster', c: '#d3ccba', r: '#5c8b71', long: 'w0', end: 'x0 w0', roof: 'gable', rise: 2.6, shops: false }, 127758124: { s: 'plaster', c: '#d5c8ab', long: 'h0 x0', end: 'x0', roof: 'flat' }, 1336513869: { s: 'plaster', c: '#b9b1a3', long: 'w0 x0', end: 'x0', roof: 'flat', shops: false },
  1343585586: { s: 'plaster', c: '#beae92', long: 'x0', end: 'x0', roof: 'flat', shops: false },
  1343585585: { s: 'garage', c: '#97605a', long: 'x0', end: 'x0' },
  1343585565: { s: 'garage', c: '#b5aa96', end: 'x0' },
  // four towers of one design (Monolit-1); numbers of the walls as in rounds.js, round: the stacks of balconies. Colours and shape of 26b and 26g after photographs, looked at only
  184269584: { s: 'mono', c: '#965649', a: '#d9d5cc', long: 'w0', end: 'w0', round: 'o1', '#10': 'l4', '#20': 'l4', open: true, top: 'plain' }, // no. 26b: plain red walls, pale round stacks
  184269599: { s: 'mono', c: '#dadbdc', a: '#a4584d', b: '#a7b089', d: '#d3c8b4', long: 'w0', end: 'w0', round: 'o1', '#4': 'w3', '#16': 'w3', '#6': 'w3', '#18': 'w3', '#8': 'l2', '#20': 'l2', '#9': 'w0 x0', '#21': 'w0 x0', '#1': 'l4', '#13': 'l4', fr: 'white', top: 'plain' }, // no. 26g: round stacks with red bands
  184910613: { s: 'castle', c: '#e6ddd0', bal: ['#2f5290', 0.88], '#1': '=b0 s0 s0 b0 s0 s0 b0 s0 s0 b0', '#3': 'x0', '#4': 's0', '#6': 'b0', '#15': 'x0', end: 'x0 s0 x0', top: 'plain' }, // no. 2
  184910614: { s: 'castle', c: '#d0d0a2', bal: ['#e2e0d8', 0.85], '#5': '=b0 b0 s0 s0 x0', '#6': 's0 b0', '#8': '=w0 b0 s0 w0 b0 s0 w0 b0 s0 w0', top: 'plain' }, // no. 1
  184910615: { s: 'castle', c: '#c6b09c', bal: ['#b7a294', 0.5], top: 'plain' }, // no. 4
  184273637: { s: 'castle', c: '#cfc1a4', bal: ['#bfb193', 0.35], top: 'plain' }, // no. 5
  // Beside the church on Khizanishvili street
  1342982799: { r: '#7b4b43' },
  1342982800: { r: '#7b4b43' },
  // Jabidze street, from Vekua street to the baths
  179238311: { s: 'plaster', c: '#c3bbb4', a: '#b09c8d', b: '#a2917f', long: 'w0 b1 w0 w0 l1 w0', end: 'x0 s0 w0 x0', bal: ['#b7afa6', 0.45], shops: false }, // no. 7
  64951035: { s: 'plaster', c: '#cbb7a4', a: '#b09883', long: 'w0 b0 w0 w0 b1 w0', end: 's0 x0 s0', bal: ['#bfae9c', 0.5] },
  64951041: { s: 'plaster', c: '#c6baa8', a: '#ab9680', long: 'w0 b1 w0 w0 b0 w0', end: 'x0 s0 x0', bal: ['#b9ab98', 0.5] },
  64941940: { s: 'plaster', c: '#d0c1a5', a: '#b59d84', long: 'w0 b0 w1 w0 b1 w0', end: 'x0 s0 x0', bal: ['#c3b395', 0.55] },
  79812498: { s: 'plaster', c: '#bbb2a3', a: '#ab9a86', long: 'w0 w0 b1 w0 b0 w0', end: 'x0 s0 w0 x0', bal: ['#aba292', 0.5] },
  184342106: { s: 'lattice', c: '#d3cfc4', a: '#b9b3a6', long: 'w0 b0 w0 t0 w0 b0', end: 'x0 b0 x0 x0', bal: ['#c6c1b5', 0.55] },
  208561344: { s: 'plaster', c: '#b8afa1', a: '#a59683', long: 'w0 b0 w0 b1 w0 w0', end: 'x0 s0 x0', bal: ['#a9a093', 0.5], shops: false },
  184259766: { s: 'plaster', c: '#c9b799', a: '#b09b7e', long: 'w0 b0 w0 w0 b0 w0', end: 'x0 s0 x0', bal: ['#bba98b', 0.5] },
  127758075: { s: 'lattice', c: '#c9c0ae', a: '#b0a48f', long: 'w0 w0 t0 w0 b0 w0', end: 'x0 s0 x0', bal: ['#b4aa98', 0.6], top: 'teeth' },
  933972521: { s: 'modern', c: '#e3e1dc', a: '#9a4a49', b: '#54575a', '+y': 'b0 w1 w0 b1', '-y': 'b0 w1 w0 b1', end: 'w0 b0 w2', bal: ['#4a4e51', -0.9], rows: [[0, 0, 'x1 c1 w0 x2']], fr: 'dark', top: 'plain', shops: false },
  1343570444: { s: 'paint', c: '#d8d6cf', long: 'x0 q0 x0', end: 'x0', fr: 'white', shops: false },
  1343570445: { s: 'paint', c: '#dad8d1', long: 'x0 q0 x0', end: 'x0', fr: 'white', shops: false },
  142380848: { s: 'paint', c: '#6c7072', long: 'x0 x0 q0', end: 'x0 q0 x0', fr: 'dark', top: 'plain', shops: false },
  142380708: { s: 'paint', c: '#dcdad4', long: 'x0 q0', end: 'x0', fr: 'white' },
  587716965: { s: 'paint', c: '#c9c1b1', long: 'x0 x0 q0 x0 x0', end: 'x0', fr: 'white', top: 'plain', shops: false },
  1343570489: { s: 'paint', c: '#c6b592', long: 'x0 q0 x0', end: 'x0 q0 x0', fr: 'white', top: 'plain', shops: false },
  // Behind the street along the lake side
  1038902513: { s: 'house', c: '#a49e93', r: '#a3a5a2', roof: 'gable' },
  1038902512: { s: 'house', c: '#d0c5a8', roof: 'flat' },
  // Vekua street between the 4th and the 7th microdistrict
  1343570410: { s: 'paint', c: '#cfcdc6', long: 'x0 q0 x0', end: 'x0', fr: 'white', top: 'plain', shops: false },
  1343570426: { s: 'garage', c: '#bcb9b0' },
  1343570414: { s: 'brick', c: '#a98672', long: 'x0 s0', end: 'x0', shops: false },
  1343570420: { s: 'paint', c: '#d8d6cf', long: 'x0 w0 x0', end: 'w0 x0', fr: 'white', top: 'plain', shops: false },
  1343570421: { s: 'paint', c: '#c9c1b0', long: 'x0 w0 x0', end: 'x0', fr: 'white', top: 'plain', shops: false },
  1345760215: { s: 'garage', c: '#7c5142', r: '#7f8c98' },
  // Khergiani and Moreti streets in the 4th microdistrict
  1342982816: { s: 'modern', c: '#e0d3b8', a: '#86625b', '+x': '=b0 b1 w0 s0 b0 s1 b0 b0 v1 b0 b0 w0', '-x': '=b0 x0 b0 b0 x0 b0 b0 x0 b0 b0 v1 x1', '+y': 'w0 b0 w0 w0 b0', '-y': 'b0 w0 v1 w0 b0', bal: ['#55585a', -0.98], shops: false, fr: 'dark', top: 'plain' },
  1342982812: { s: 'modern', c: '#cdb98a', r: '#56645e', '-x': 'b0 x0 w0 b0 x0', long: 'b0 w0 w0 b0', end: 'w0 b0 w0', rows: [[0, 0, 'x0', '-x']], bal: ['#3a3c3e', -0.9], shops: false, top: 'plain' },
  1342982814: { s: 'modern', c: '#b9afa0', '+x': 'W0 x0', '-x': 'w0 b0 w0', '+y': 'b0 w0', '-y': 'w0 x0 w0', bal: ['#cfc6b4', 0.7], shops: false, fr: 'white', top: 'plain' },
  1342982815: { s: 'modern', c: '#b9afa0', '-x': 'b0 w0 b0', '+x': 'w0 b0', '+y': 'w0 b0 w0', '-y': 's0 x0 x0 x0', bal: ['#cfc6b4', 0.7], shops: false, fr: 'white', top: 'plain' },
  1213785769: { s: 'modern', c: '#dedbd5', a: '#a98a7b', b: '#b9bcc0', '-x': 'w1 b0 b0 x1 w0', '+y': 'x1 w0 w1 w0 x1', '+x': 'w1 b0 w0', '-y': 'x2', rows: [[0, 0, 'x2 s2 x2', '+y']], bal: ['#232527', -0.95], shops: false, fr: 'dark', top: 'plain' },
  1342982881: { s: 'modern', c: '#d9d8d4', a: '#a58273', b: '#a9adb0', '-x': 'x1 b1 x1 b1 x1 b1', '+x': 'x1 b0 w0 x1 b0', '+y': 'w0 b0 w0 x1', '-y': 'x0 x0 x2 s2 x2 x2 x2', bal: ['#232527', -0.95], shops: false, fr: 'dark', top: 'plain' },
  1343481659: { s: 'unfinished', c: '#c4b395', long: 'b0', end: 'b0', bal: ['#d3c4a6', 1], shops: false, top: 'plain' }, // a tower in building in June 2024
  188511474: { s: 'lattice', c: '#d9c9b4', '-x': '=x0 w0 w0 w0 t0 w0 b0 b0 w0 x0', '-y': 'x0 s0 x0 x0', '+y': 'x0 s0 x0' },
  188511475: { s: 'white', c: '#d6c7b5', a: '#b9a895', '-x': '=b0 x0 b0', long: 'w0 b0 w0 w0 b0 w0', bal: ['#b9aa98', 0.75] },
  184877844: { s: 'white', c: '#cbb9a6', a: '#aa9b8d', '-x': 'x1 s0 x1 x0', '+y': 'w0 s0 w0 w0 w0 x1', '-y': 'w0 b0 w0 b0 s0 w0', bal: ['#c2b3a2', 0.75] },
  293014948: { s: 'white', c: '#b3a995', a: '#5f9a98', b: '#a0634f', long: 'w0 b0 w0 b0 w0 w0', bal: ['#a39c8d', 0.6] },
  293014949: { s: 'white', c: '#cfc2a8', long: 'w0 w0 b0 w0 s0 w0', bal: ['#c9bda4', 0.7] },
  // Blocks of the second row, seen from the two avenues over roofs and between trees: the walls that face the street are noted, the others follow them
  64941808: { s: 'tower', c: '#cfc3ae', a: '#a9705c', '-y': 'g4 w4 s0 w0 s0 w0', long: 'w4 s0 w4 w0 s0 g4', bal: ['#c9bda8', 0.25] }, // no. 3
  64941807: { s: 'tower', c: '#c6b294', a: '#a9705c', '-y': 'w0 s0 l0 w4 b0 s0', long: 'w4 s0 w4 w0 s0 g4', bal: ['#bfae93', 0.3] }, // no. 1
  64941802: { s: 'castle', c: '#b5a892', a: '#d2c7b2', '-y': '=w0 x0 x0 x0', long: 'w4 s0 w4 g0', end: 'x0 s0 x0', bal: ['#c8bca6', 0.3] }, // no. 5a
  377885364: { s: 'castle', c: '#dcd5c2', a: '#60989e', b: '#ddd2ad', '+y': 'w0 w0 s0', '+x': 'w1 x1 w1', long: 'x6 w1 s6 w1', end: 'w1 x1 s1 w1', bal: ['#cfd8d2', 0.4], crown: 8, top: 'plain' }, // no. 52
  377885360: { s: 'castle', c: '#d9cdb8', a: '#b5694f', long: 'w4 b4 w4 w4 g4 s4', end: 'g4 w4 w4 g4', '#2': '=l0 l0 l0 l0', '#3': '=x0 w0 w0 x0 s0 w0 w0 x0 w0 w0 x0 w0 w0 x0 s0 w0 w0 x0 w0 w0 x0 w0 w0 x0 s0 w0 w0 x0 w0 w0 x0 w0 w0 x0 s0 w0 w0', nb: { '#2': 4, '#3': 37 }, bal: ['#d9cdb8', 0.5] }, // no. 54: two open loggias fill the west end (photograph of about 1980)
  291880326: { s: 'tower', c: '#cfc3ae', a: '#8d6a55', '-x': 's0 x0 w0 x0 s0 w0', '-y': '=x0 w0 P0 P0 w0 x0', long: 'w0 b0 s0 b0 w0 s0', bal: ['#a58f78', -0.4] }, // no. 10
  291880315: { s: 'castle', c: '#d5cab3', a: '#b5917f', '+x': '=w1 x1 w1', '-y': '=w1 b1 w1 w1 b1 w1 b1 w1 x0 x0', long: 'w1 w1 b1 w1', end: 'x0 s0 x0', bal: ['#d5cab3', 0.35], top: 'plain' }, // no. 1, microdistrict 6
  878896617: { s: 'modern', c: '#b3593c', a: '#e2dfd8', '+x': 'b0 w0 w0 b0 w1 w1', '-x': '=x1 x0 x1 x1', long: 'b1 w1 w0 b1 w1 w1', end: 'w1 b0 w0', bal: ['#4b4a4c', -0.95], fr: 'white', top: 'plain' }, // no. 2
  878896616: { s: 'modern', c: '#dfddd7', a: '#bd7156', '-y': 'w1 b1 w1 b1 w0 w1', long: 'w0 b0 w1 b0 w0 w0', end: 'w0 b0 w0', bal: ['#8c98a2', 0.9], fr: 'white', top: 'plain' }, // no. 2a
  // The block behind the three cream towers by the theatre: one corner of it seen in August 2023, the rest assumed; and the low hall of pale sheet beside the ice rink
  1073373821: { s: 'modern', c: '#d3c3ac', a: '#7b4a40', long: 's0 l0 w0 l0', end: 'w0 s0 l0', bal: ['#d8ccb8', 0.5], fr: 'white', top: 'plain', shops: false }, 1342983194: { s: 'plaster', c: '#a9b9bf', a: '#8fa2aa', '-y': '=v0 x0 v0 x0 v0 x0 v0 x0', long: 'x0', end: 'x0', shops: false, roof: 'flat', top: 'plain' },
  1293354823: { s: 'mono', c: '#b3a596', long: 'w0 b0 w0 w0', end: 'w0 b0', bal: ['#cbc0b0', 0.6], rows: [[-1, -1, 1]], a: '#5d564f', fr: 'dark' }, // no. 108
  // Round the church of the Holy Archangels, after a photograph on the page of its parish (looked at only)
  1293354822: { s: 'shop', c: '#bdb6aa', a: '#583a36', r: '#d3d6d8', bay: 3.6, '#0': '=x1 r0 r0 r0 x1 r0 r0 x1 r0 x1 x0', long: 'x0 W0', end: 'x0', rows: [[0, 0, '=x1 h0 h0 h0 x1 h0 h0 x1 h0 x1 h0', '+x']], roof: 'flat', fr: 'dark', top: 'plain' },
  403834051: { s: 'plaster', c: '#a7a6b1', a: '#d5c5a3', r: '#8b9093', '-y': 'W0', '#5': 'x1', long: 'W0', end: 'x0 w0', roof: 'flat', shops: false, fr: 'white', top: 'plain' },
  1213609611: { s: 'plaster', c: '#c3c5c1', '-y': '=w0 b0', '+x': 'w0 x0', long: 'w0', end: 'w0', bal: ['#bdbbb2', -0.8], fr: 'white', shops: false, top: 'plain' },
  1071336227: { s: 'modern', c: '#dddcd8', a: '#9a9c9e', long: 'w0 b0 b0 w0', end: 'b0 w0', bal: ['#4c4f53', -0.95], crown: 1, fr: 'dark', top: 'plain' },
  // School no. 6 on Tianeti highway, after a photograph on its page in the state's register (looked at only): a dark frame round a beige field
  74156612: { s: 'school', c: '#4b3a42', a: '#b3947f', '#4': '=x0 x0 w1 s1 w1 w1 w1 w1 w1 w1 w1 w1 w1', '#3': '=x0 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 x0', '#1': '=x1 w1 w1 w1 w1 w1 w1 w1 w1 w1 w1 x0', '#0': '=w1 w1 w1 w1 w1 w1 w1 w1 x0', '#2': '=x0 s1 x0', '#5': '=x0 s1 x0', attic: 2.1, fr: 'white', top: 'plain', shops: false },
  // New housing estates by the metro and beside the avenues, after dated photographs of their building progress on korter.ge, 2019 to 2026 (looked at only)
  836413581: { s: 'modern', c: '#e3e0d8', a: '#85706a', bay: 1.92, '#0': '=x0 b0 x1 b0 x1 x0', '#1': '=w0 x0 w0 x0 x0 w0 x0 x0', '#2': '=x0 b0 x1 b0 b0 x1 b0 b0 x0', '#3': '=x0 s0 s0', '#4': '=w0 x0 x1 b0 x1 b0 b0 x1 b0 x1', '#5': '=x1 b0 x1 b0 b0 x1 b0 b0 x1 b0', '#6': '=b0 x1 b0 b0 x1 b0 b0 x1 b0 b0 x1 x0', '#7': '=x0 s0 x0', '#8': '=x0 b0 b0 x1 b0 b0 x1 b0 b0 x1 b0 b0 b0 x0', '#9': '=x0 b0 x1 b0 b0 x1 b0 x0', bal: ['#a3a4a3', -0.99], fr: 'white', shops: true, top: 'plain' },
  1061630100: { s: 'modern', c: '#dddcd6', a: '#8f9294', bay: 2.06, '#0': '=x1 s1 x1 x1 s1', '#1': '=x0 x0', '#2': '=s1 x1 s1', '#3': '=x0 x0 x0 x0 b0 b0 x0 b0 b0 x0 x0 x0', '#5': '=x0 x0 x0 b0 b0 x0 b0 b0 x0 x0', bal: ['#7d8287', -0.99], fr: 'dark', top: 'plain' },
  1061630101: { s: 'modern', c: '#dddcd6', a: '#8f9294', bay: 2.06, '#0': '=x0 x0 b0 b0 x0 b0 b0 x0 x0', '#2': '=x0 x0 b0 b0 x0 b0 b0 x0 x0', '#3': '=x0 x0 x0 x0 x0 x1 s1 x0', bal: ['#7d8287', -0.99], fr: 'dark', top: 'plain' },
  1061630102: { s: 'modern', c: '#b59c88', a: '#dedcd6', bay: 2.8, '#0': '=x1 w1 x1', '#1': '=b0 b0 b0 b0 x1 b0 b0 b0', '#2': '=b0 b0 x1 b0 b0 b0', '#3': '=b0 b0 b0 b0 x1 b0 b0 b0', bal: ['#dbd9d3', 1], fr: 'dark', top: 'plain' },
  1061630103: { s: 'modern', c: '#b59c88', a: '#dedcd6', bay: 2.8, '#0': '=b0 b0 b0 b0 x1 b0 b0 b0', '#1': '=b0 b0 b0 x1 b0 b0', '#2': '=b0 b0 b0 x1 b0 b0 b0 b0', '#3': '=x1 w1 x1', bal: ['#dbd9d3', 1], fr: 'dark', top: 'plain' },
  1061630104: { s: 'modern', c: '#b59c88', a: '#dedcd6', bay: 2.8, long: 'b0 b0 b0 x1', '#0': '=b0 b0 b0', '#2': '=x1 b0 b0 b0', '#4': '=x1 w0', '#6': '=x1 w0', '#8': '=b0 b0 x1 b0 b0 b0', bal: ['#d3d2cf', 1], fr: 'dark', top: 'plain' },
  1061630105: { s: 'modern', c: '#b59c88', a: '#dedcd6', bay: 2.8, long: 'b0 b0 b0 x1', '#0': '=b0 b0 b0', '#2': '=x1 b0 b0 b0', '#4': '=x1 w0', '#6': '=x1 w0', '#8': '=b0 b0 x1 b0 b0 b0', bal: ['#d3d2cf', 1], fr: 'dark', top: 'plain' },
  1061630099: { s: 'modern', c: '#b4b2ad', a: '#5c5250', bay: 2.35, '#0': '=x1 b0 w0 x0 b0 x1 w0 b0 x1 b0 w0', '#1': '=x0 w0 b0 x0 w0 b0 x1', '#2': '=x1 b0 x1 w0 b0 x1 b0 w0 x1 b0 w0 b0 x1 b0 w0 b0 x0 w0', '#3': '=x0 w0 b0 x1 b0 w0 x1 b0 x1 b0 w0 b0 x1 b0 w0 x1', '#4': '=x1 b0 x1 b0 x1 b0 b0 s0', '#5': '=x1 x0 w0 b0 b0 x1 s0 x0 w0', bal: ['#4c5a56', 0.99], fr: 'dark', shops: false, top: 'plain' },
  1241141581: { s: 'modern', c: '#b4b2ad', a: '#5c5250', bay: 2.35, long: '=w0 b0 x0 s0 b0 x1 b0 w0 b0 x1 w0 b0 w0 x1 b0 w0 b0 x1 w0 b0 w0', end: '=x0 w0 b0 x1 b0 w0 x0', bal: ['#4c5a56', 0.99], fr: 'dark', shops: false, top: 'plain' },
  1342255651: { s: 'modern', c: '#b4b2ad', a: '#5c5250', bay: 2.7, long: 'w0 b0 x1', end: 'x0', bal: ['#4c5a56', 0.99], fr: 'dark', roof: 'flat', shops: false, top: 'plain' },
  1222606916: { s: 'modern', c: '#dcd7cb', a: '#c2ab88', b: '#6d6a66', bay: 2.45, long: '=b1 w0 b1 w0 b1 w0 b1 w0 b1 b2 b2 b1 w0 b1 w0 b1 w0 b1 w0 b1', end: '=x0 x0 b0 b1 b0 b1 x0 x0', bal: ['#dedad0', 0.98], fr: 'dark', shops: false, top: 'plain' },
  // The same source: Mirax Garden (two slabs with brown and blue strips), the two buildings on Khergiani street and a frame beside them, a palace-like block on Khizanishvili street and the frame behind it,
  // a tower between the blocks of the seventh microdistrict, two frames and a white building by the metro, a tower on its southern edge
  1293354819: { s: 'modern', c: '#dedcd7', a: '#80675b', b: '#5b87a0', d: '#74797e', bay: 2.1, '#0': '=b1 w3 x0 b2 b2 x1 b3 b3 b1 b1', '#1': '=x1 s1 b3 b3 x1 b2 b2 x0 w3 b1', '#2': '=x0 x0 x0 x0 x2 x2 x0 x0 x0 x0', '#3': '=b1 x0 w3', '#4': 'x2', '#5': '=x2 b0 w3 w0 w3', '#6': '=w1 w3 w0 w3 w0 b0 x2', '#7': 'x2', '#8': '=w3 x0 b1', '#9': '=x0 x0 x0 x0 x2 x2 x0 x0 x0 x0', bal: ['#54585b', -0.99], fr: 'dark', shops: false, top: 'plain' },
  1293354820: { s: 'modern', c: '#dedcd7', a: '#80675b', b: '#5b87a0', d: '#74797e', bay: 2.07, '#0': 'x0', '#1': 'x2', '#2': '=x2 x2 x0 x0', '#3': '=x0 b3 b3 b3 b3 b2 w3 w0 w3 c3 c3 w3 w0 w3 b2 b3 b3 b3 b3 x0', '#4': '=x0 x0 x2 x2', '#5': 'x2', '#6': 'x0', '#7': '=x0 b3 b3 b3 x2 x2 b0 w3 w3 w3 x3 x3 w3 w3 w3 b0 x2 x2 b3 b3 b3 x0',
    rows: [[-4, -1, '=x0 b3 b3 b3 x2 x2 b0 b1 b1 b1 b1 b1 b1 b1 b1 b0 x2 x2 b3 b3 b3 x0', '-y'], [-5, -1, '=x0 b3 b3 b3 b3 b2 b1 b1 w1 w1 w1 w1 b1 b1 b2 b3 b3 b3 b3 x0', '+y'], [0, 1, '=x0 b3 b3 b3 b3 b2 w3 w0 w3 w3 w3 w3 w0 w3 b2 b3 b3 b3 b3 x0', '+y']], bal: ['#54585b', -0.99], fr: 'dark', shops: false, top: 'plain' },
  1342982880: { s: 'modern', c: '#dcdedd', a: '#83665a', b: '#5a6163', d: '#a9a8a4', bay: 1.45, '#4': '=x1 b2 b2 b2 b2 x1 x0 v2 x0 b2 b2 b2 b2 x1 b2 b2 b2 x1 b2 b2 b2 x3 b2 b2 b2 x1', '#2': 'w2', '#3': 'x1', '#5': '=x1 b2 b2 b2 b2 x1', '#6': '=x1 b2 b2 b2 b2 x1', '#0': '=n2', '#7': '=x1 x2 x0 x0 x0 x0 v2 x0 x0 x0 x0 x0 x0', nb: { '#0': 6 }, rows: [[-1, -1, '=x2 x2 x2 x2 w2 x2', '#0']], long: 'w2 x2', end: 'w2 x2', bal: ['#4b5052', -0.99], fr: 'white', crown: 2, shops: false, top: 'plain' }, // Khergiani 21; the wall to the south-east with its frames (src/rows/newfronts.js) after a photograph of autumn 2025
  1342982874: { s: 'modern', c: '#dcdfe0', a: '#ad6048', b: '#6f757a', '-y': '=x0 x0 x0', '+x': '=l0 l1 l1 l0', '-x': '=l0 l1 l1 l0', '+y': 'x0', bal: ['#5d6469', 0.9], crown: 2, attic: 1, r: '#55585b', shops: false, top: 'plain' }, // finished walls on photographs of autumn 2025; the side to the hill is assumed
  1342982875: { s: 'modern', c: '#dcdfe0', a: '#ad6048', b: '#6f757a', '+x': '=l1 l0', '-x': '=l1 l0', '+y': '=x0 s0 x2 x0', '-y': 'x0', bal: ['#5d6469', 0.9], crown: 2, attic: 1, r: '#55585b', shops: false, top: 'plain' },
  64953814: { s: 'unfinished', c: '#c3bbb5', a: '#a6a49f', bay: 2.5, '-x': '=n1 n1 n1 n1', '-y': '=v0 x0 b0 v0 x0 x0 b0 b0', '+y': '=b1 x0 v0 b1 x0 v0 x1 x1', '+x': '=x0 v0 b0 x0 v0 b0 x0 x0', bal: ['#a69c8c', -0.99], fr: 'dark', shops: false, top: 'plain' },
  1342982831: { s: 'modern', c: '#73777b', a: '#8f9190', b: '#5f6367', bay: 3.18, '#10': '=b2 b2 b2 b2 w0 w0 w0 b2 b2 b2 b2 b2 w0 w0', '#3': '=x0 x0 x0 w0 b2 b2 w0 x0 x0', long: 'w0 b2', end: 'x0 w0', rows: [[1, 2, 'r1', '+x'], [0, 0, 'h2', '+x']], bal: ['#8f9190', -0.99], fr: 'dark', shops: true, top: 'plain' }, // the frame of 2024, its later cladding only seen in part
  1343570513: { s: 'modern', c: '#e3e2de', a: '#80604f', b: '#70767a', bay: 2.2, '-x': '=x0 T0 b0 b1 w0 x1 b0', '+y': '=x2 w2 x1 x2 w2 x1 b2 x0', '-y': 'x0', '+x': '=w0 b2 x0 w0 b2 w0', '#4': '=w2 b2 w2', '#0': 'x0', bal: ['#44474a', -0.99], fr: 'dark', shops: false, top: 'plain' },
  1222606914: { s: 'modern', c: '#bebbb4', a: '#a3a29e', b: '#5a6064', bay: 3.44, '#2': '=l0 l0 l0 l0 l0 l0 l0 x1 l0', '#0': '=l0 x1 l0 l0 l0 l0 l0 l0 l0', '#1': '=x0 l0 x0 x0 l0 x0', '#3': '=x0 l0 x0 x0 l0 x0', fr: 'dark', shops: false, top: 'plain' },
  // More of them after the same source, each from one to six dated photographs, 2019 to December 2026; sides that no photograph shows repeat those that one does
  1343585558: { s: 'modern', c: '#e3e4e6', a: '#a45c46', b: '#4b4d52', bay: 2.44, '+x': '=x0 n1 n1 n1 w0 w0 n1 x0 n1 w0 w0 n1 w0 w0 n1 w1 b0 x0 b0 x1', '-x': '=x0 b0 w0 w0 n2 n2 x0 w0 b0 w0 n1 w0 b0 w0 w0 n2 n2 w0 b0 n1', '+y': '=w1 w1 x1 w1 x1 b0', '-y': '=b0 x1 w1 x1 w1 w1', rows: [[-7, -1, '=x0 n1 n1 n1 w0 w0 n1 n1 n1 n1 n1 w1 n1 w1 w1 n1 w1 x0 n1 x1', '+x'], [-3, -1, '=x1 n1 n1 x1 n2 n2 x0 n1 n1 n1 x1 n1 n1 n1 n1 n2 n2 n1 n1 x1', '-x']], bal: ['#64666a', -1], fr: 'dark', shops: false, top: 'plain' }, // no. 119
  1342262600: { s: 'modern', c: '#d6d6d3', a: '#26282c', bay: 2.29, '-y': '=n0 n0 n0 x1 n0 n0 x1 n0 n0 x1 x1 n0 n0 x1 n0 n0 x1 n0 n0', '-x': '=x0 x0 x0 x0 x0 x0 v0 n0 x0', '+x': 'x0 n0 n0 x0 w0', '+y': 'x0 w0 n0 n0 w0', bal: ['#ffffff', -1], crown: 1, fr: 'dark', shops: false, top: 'plain' },
  74168491: { s: 'modern', c: '#74777c', a: '#8c5a4a', b: '#5d6064', d: '#2f3235', bay: 2.5, '-x': '=b2 b2 w1 w1 n3 n3 w1 n2 n2 w1 x2 w1 n3 x2 n1 w1 x2 n1 w1 n2 n2 w1 x2 w1', '+x': '=w1 x2 w1 n2 n2 w1 n1 x2 w1 n1 x2 n3 w1 x2 w1 n2 n2 w1 n3 n3 w1 w1 b2 b2', end: '=x1 w1 x0 n0 n0 x0 w1 x1', bal: ['#54575b', -1], fr: 'white', shops: false, top: 'plain' }, // Khergiani 13
  1073373824: { s: 'modern', c: '#d9dad9', a: '#b0694d', b: '#6d7177', bay: 2.27, '+x': '=w1 x1 b0 w2 n0 x0 n0 n0 n0 x0 n0 w2 b0 x1 w1', '-x': '=w1 x1 b0 w2 n0 x0 n0 n0 n0 x0 n0 w2 b0 x1 w1', '-y': '=x0 x0 x0 n0 x1 x1 x1 x1 x1', '+y': '=x1 x1 x1 x1 x1 n0 x0 x0 x0', bal: ['#e2e2df', 1], fr: 'white', shops: false, top: 'plain' },
  1241987476: { s: 'modern', c: '#d9d4c8', a: '#36363a', b: '#7a6e64', bay: 1.73, '#1': '=x0 x0 b0 x1 b0 b0 T1 T1 b0 b0 x1 b0 x0 x0', '#2': '=n0 T0', '#3': 'x1', '#4': '=b0 b0', '#5': 'x0', '#6': 'T0', '#7': 'x2', '#8': 'x0', '#9': 'x1', '#10': 'x0', '#11': 'x2', '#12': '=b0 b0 T0 n0 n0', bal: ['#6f6d68', -1], fr: 'white', shops: false, top: 'plain' }, // no. 30a
  1344782687: { s: 'modern', c: '#6a6e74', a: '#aa6047', bay: 2.9, '+y': '=w1 b0 b0 x1 b0 b0 b0 w1 n0 x0', '-y': '=w1 b0 b0 x1 b0 b0 b0 w1 n0 x0', '-x': '=x0 x0 n1 x1 x1 x0', '+x': '=x0 x1 x1 n1 x0 x0', bal: ['#4b4d51', -1], fr: 'white', shops: false, top: 'plain' }, // Shulenburgi 6
  184922358: { s: 'unfinished', c: '#c6c5c3', a: '#77797c', bay: 3.9, '+y': '=n1 n1 n1 n1 n1 n1', '-y': 'w0 x0', '+x': 'x0 w0', '-x': 'x0 w0', rows: [[0, 0, '=c0 c0 f0 f0 c0 c0', '+y']], bal: ['#8f8475', -1], fr: 'white', shops: false, top: 'plain' }, // Leselidze 7
  1343862658: { s: 'modern', c: '#7f7f80', a: '#a36450', b: '#3b3d40', d: '#dcdcd8', bay: 2.44, '+y': '=x1 n2 b2 b2 b2 n2 x1', '-y': '=x1 n2 b2 b2 b2 n2 x1', '+x': 'x3', '-x': 'x3', bal: ['#8a5848', 1], fr: 'dark', shops: false, top: 'plain' },
  1351917867: { s: 'modern', c: '#6b7874', a: '#b06a48', b: '#dfe0e2', bay: 2.26, '+y': '=w1 n0 x1 n0 w2 n0 w2 n0 w2 w2 n0 w2 n0 x1 n0 w1', '-y': '=w1 n0 x1 n0 w2 n0 w2 n0 w2 w2 n0 w2 n0 x1 n0 w1', '+x': '=x1 x1 w1 x1 n0 n0 x1 w1 x1 x1', '-x': 'x1', rows: [[0, 0, 'f0', '+y']], bal: ['#55605c', -1], fr: 'dark', shops: false, top: 'plain' },
  827199308: { s: 'unfinished', c: '#a9a6a1', bay: 3.2, long: 'f0', end: 'f0', shops: false, top: 'plain' }, // a bare frame in February 2025
  1344782683: { s: 'modern', c: '#dcdee2', a: '#8f5746', bay: 2.5, '#9': '=W0 W0 x1 T1 b0 b0 n1 x0 x0 w1 x1 x0 n0 W1 W1 x1', '#8': '=w0 w0 x0 w0 b1 b1', '#6': '=w1 n0 w1 w1 x0 n0 w0 w1 n0 w1 w1 x0 w1', '#10': '=b0 w1 T1 b0 x1 n0', '#11': '=x1 s1 x1', '#12': '=x1 n0 x1 T0 x0 w1', '#13': '=x1 s1 x1', '#0': '=x0 w1 b0 w1', '#1': 'x1', '#2': '=n0 x0', '#3': 'x1', '#4': '=b0 b0', '#5': 'x1', '#7': '=n0 n0', bal: ['#625754', -1], fr: 'dark', shops: false, top: 'plain' },
  1344782682: { s: 'brick', c: '#d3cbb8', a: '#8e8f8b', bay: 1.61, '#5': '=T0 x0 T0 n1 n1 T0 v0 T0 x0 T0 v0 n1 n1 T0 x0 T0 v0 T0 n1 T0 x0 v0 b0 b0', '#4': '=x0 T0 v0 x0 T0 v0 x0 T1 T1 b0 b0 x0', '#3': '=T0 v0 n1 n1 T0 v0 T0 b0', '#2': '=x0 v0 x0', '#1': '=T0 x0 T0 n1 T0 v0 x0 T0 n1 T0 v0 T0 x0 n1 T0 v0', '#0': '=b0 b0 T0 x0 T0 v0 T0 b0 b0', rows: [[-5, -5, 1, '#4'], [-5, -5, 1, '#3'], [-5, -5, 1, '#0']], bal: ['#73726b', -1], fr: 'white', shops: false, top: 'plain' }, // Mtsvane 1
  64963299: { s: 'modern', c: '#d8cfb6', a: '#8f5c49', b: '#8b8c8a', bay: 2.33, '#6': '=b0 w1 w1 x1 b0 b0', '#4': '=v1 x1', '#0': '=b1 x0 w0 n2 w0 x0 b1', '+x': 'x1 v1 x1', '#7': '=x0 w0 x0 x0 w0 x0', rows: [[0, 0, '=f0 x0 c0 c0 c0 x0', '+y'], [-1, -1, '=c0 w1 w1 x1 c0 c0', '+y']], bal: ['#5c5a54', -1], fr: 'dark', shops: false, top: 'plain' }, // no. 8a
  1214014824: { s: 'modern', c: '#dcd3bf', a: '#85888b', bay: 2, '#0': 'x0', '#1': 'x0', '#2': '=w1 b1 b1 w1 v1 v1', '#3': '=x0 b0 b0 w0 x0 w0', '#4': '=x0 n1 n1 x0 x0', '#5': 'x0', '#6': '=w0 b0 x1 b0 w0 w0', '#7': '=b1 x1 b1 w0 x0 w0', rows: [[0, 5, '=w1 b1 b1 w0 v1 v1', '#2'], [-4, -1, '=x0 b0 b0 w1 x1 w1', '#3'], [-4, -1, 1, '-y']], bal: ['#6b6962', -1], fr: 'white', shops: false, top: 'plain' }, // two towers side by side, the eastern one is 103
  103: { s: 'modern', c: '#dcd3bf', a: '#85888b', bay: 2, '-y': '=w0 b0 x1 b0 w0 w0 b1 x1 b1 w0 w0 b0 x1 b0 w0', '+y': '=w0 x0 w0 b0 b0 x0 v1 v1 w0 b0 b0 w0 x0 x1', '+x': '=x0 x0 n1 n1 x0 x0 x0 x0 x0', '-x': 'x1', rows: [[-4, -1, 1, '-y'], [-4, -1, '=w1 x1 w1 b1 b1 x0 v1 v1 w0 b0 b0 w0 x0 x1', '+y']], bal: ['#6b6962', -1], fr: 'white', shops: false, top: 'plain' },
  1343862648: { s: 'plaster', c: '#a9a59b', r: '#a3a49d', long: 'x0', end: 'x0', shops: true, top: 'plain', roof: 'flat' }, 1343862649: { s: 'plaster', c: '#b3aea2', r: '#c2c4c0', long: 'x0', end: 'x0', shops: true, top: 'plain', roof: 'flat' }, 1343862650: { s: 'plaster', c: '#a59f92', r: '#a7aaa6', long: 'x0', end: 'x0', shops: true, top: 'plain', roof: 'flat' }, // low stores of the open market, their roofs on satellite pictures of October 2025
  1343862662: { s: 'unfinished', c: '#8c7f7f', a: '#8a8b87', b: '#95614f', d: '#b9b3a7', bay: 2.7, '+x': '=n1 w2 w2 w0 x0 n2 n2', '+y': '=n2 w0 T0 x2 T0 n1 n1 w2 T0 x2 T0 n1 n1 w2 T0 x2 T0 n1 w2 w0', '-x': '=n1 x1 w2 w2 w2 x2 x2', '-y': '=w0 w2 n1 T0 x2 T0 n1 n1 w2 T0 x2 T0 n1 n1 w2 T0 x2 T0 w0 n1', rows: [[0, 1, 'c3', '+x'], [0, 1, 'c3', '+y'], [0, 1, 'x3', '-x'], [0, 1, 'x3', '-y']], bal: ['#6a6b6b', -1], fr: 'dark', shops: false, top: 'plain' }, // Bochorishvili 3a, brickwork open in December 2026
  1343856407: { s: 'modern', c: '#c2b8a6', a: '#8a5f4c', b: '#2a2d33', bay: 2.9, '-x': '=w0 n0 x1 x1 x2 x2', '-y': '=b0 b0 s0 b0 x0 b0 b0', '+y': 'x0', '+x': '=w0 b0 s0 b0 b0 w0', bal: ['#55534f', -1], fr: 'dark', shops: false, top: 'plain' }, // Naneishvili 21
  1343862661: { s: 'unfinished', c: '#a9a69f', bay: 3.6, long: 'f0', end: 'f0', shops: false, top: 'plain' }, // Bochorishvili 37, two storeys of a frame in December 2026
  101: { s: 'unfinished', c: '#b7b6b3', bay: 2.73, '#3': '=s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0', '#1': '=s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0 b0 s0', '#0': '=x0 s0 b0 b0 x0', '#2': '=x0 b0 b0 s0 x0', bal: ['#8f8475', -0.99], shops: false, top: 'plain' },
  102: { s: 'unfinished', c: '#bab0aa', a: '#93999c', bay: 2.05, '#0': '=b0 b0 b0 s1 b0 b0 b0 b0 s1 b0 b0 b0 b0', '#2': '=b0 b0 b0 s1 b0 b0 b0 b0 s1 b0 b0 b0 b0', '#1': 'x0 w0 b0 b0 w0 x0', '#3': 'x0 w0 b0 b0 w0 x0', rows: [[0, 0, 'f0']], bal: ['#8d8a85', -0.99], shops: false, top: 'plain' },
  1531870236: { s: 'modern', c: '#cbccca', a: '#7b8083', long: 'w0 T0', end: 'w0 T0', bay: 2.6, fr: 'dark', shops: false, top: 'plain' }, // the finished one of the three towers in building by the metro
  1531870237: { s: 'unfinished', c: '#a29e97', bay: 3, long: 'f0 f0 f0 l0', end: 'f0 l0 f0', shops: false, top: 'plain' },
  1531870238: { s: 'unfinished', c: '#aba8a2', bay: 3, long: 'f0 f0 l0 f0', end: 'f0 l0 f0', shops: false, top: 'plain' },
  187417652: { s: 'mono', c: '#c98f84', a: '#e6decd', long: 's0 w0 s0', end: 's0 w0', round: 'o1', '#7': 'l4', '#17': 'l4', open: true, fr: 'white', top: 'plain' }, // no. 18
  187417656: { s: 'mono', c: '#d5c1a6', a: '#e6decd', long: 's0 w0 s0', end: 's0 w0', round: 'o1', '#7': 'l4', '#17': 'l4', open: true, fr: 'white', top: 'plain' }, // no. 17; paint of its stacks is assumed
  // Seen only from the air (James Emery, 4 May 2013, CC BY 2.0, see tones.js): tall blocks of the Soviet years, and the colour of the schools
  64963302: { s: 'tower' }, // no. 6
  292695072: { s: 'frame16', c: '#aea495', a: '#a98f7c', '+y': 'P0', '-x': '=x1 w1 P0 P0', top: 'crown', crown: 1, attic: 0.7 }, // no. 5
  476042083: { s: 'tower', long: 'w0 w0 l0 w0 w0 s0', end: 'x0 w0 x0' }, // no. 39
  476042086: { s: 'tower', long: 'w0 w0 l0 w0 w0 s0', end: 'x0 w0 x0' }, // no. 32
  // Akhmeteli street, after panoramas of August 2023: orange-brown render, on the long sides a window, the lattice of a stair, a pipe, two wide windows and the same again the other way round
  836413577: { c: '#c49a78', r: '#55524d', '#1': '=x0 x0 w0 s0 w0 W0 W0 w0 s0 w0 x0 x0', '#3': '=b0 w0 w0 s0 w0 b0 b0 w0 s0 w0 w0 b0', '#0': '=b0 w0 w0 x0 b0', '#2': '=b0 w0 x0 w0 b0', nb: { '#0': 5, '#1': 12, '#2': 5, '#3': 12 }, bal: ['#b9ab98', 0.5], shops: false, top: 'plain' }, // no. 62
  1061630094: { c: '#c39c7c' }, 1061630093: { c: '#dddad3', rows: [[0, 1, 'x0']], shops: false }, 1241140819: { '#1': '=x0 x0 s0 x0', nb: { '#1': 4 } }, // no. 60; no. 7, whose two lowest storeys are a piece of their own (src/rows/akhmeteli.js); no. 4, its end to the street
  // tower 70 and the two behind it after a photograph of summer 2014 taken by the garages west of the church (futurearchitectureplatform.org, looked at only): bands of windows between thin upright fins, a high blank top; north and east sides assumed
  1061630092: { s: 'frame16', c: '#cdc1ad', a: '#c9bda9', '#0': '=l0 x0 x0 x0 x0', '#1': '=P7 P7 P7 P7 P7 P7 P7 P7 P7 P7 P7 P7', '#2': '=x0 x0 x0 x0 l0', '#3': '=P7 P7 P7 P7 P7 P7 P7 P7 P7 P7 P7 P7', nb: { '#0': 5, '#1': 12, '#2': 5, '#3': 12 }, attic: 1.5, top: 'plain' }, // no. 70
  377885353: { s: 'tower', c: '#cfc2ac', '+x': '=P0 P0 w0 s0 l0 P0 P0', '+y': '=x0 w0 P0 P0 w0 x0', '-x': '=P0 P0 w0 s0 l0 P0 P0', '-y': '=x0 w0 P0 P0 w0 x0', rows: [[-1, -1, 'P0', '-x']], top: 'plain' }, // no. 69
  377885357: { s: 'tower', c: '#d1c4af', '+x': '=P0 P0 w0 s0 l0 P0 P0', '+y': '=x0 w0 P0 P0 w0 x0', '-x': '=P0 P0 w0 s0 l0 P0 P0', '-y': '=x0 w0 P0 P0 w0 x0', rows: [[-1, -1, 'P0', '-x']], top: 'plain' }, // no. 68
  184342111: { s: 'white' }, // no. 17
  // Old blocks on the same photographs: only the walls that they show; a block without a style here keeps the one of its series
  1213876319: { bay: 3.5, '-x': '=x0 w0 w0 t0 w0 b0 w0 t0 w0 b0 w0 w0 b0 w0', bal: ['#a39c91', 0.7] },
  292573627: { bay: 2.68, '#2': '=b0 b0 b0 b0 b0 t0 w0 x0 b0 b0', rows: [[0, 3, '=b0 b0 x0 w0 w0 t0 w0 x0 b0 b0', '#2']], bal: ['#8d9aa3', 0.8] },
  292573646: { bay: 3.3, '#0': '=x0 x0 w0 b0 w0' },
  188511481: { s: 'castle', bay: 3.35, nb: { '#6': 2 }, '#6': '=b0 b0', '#7': '=x0 w0 w0 t0 w0 x0 b0 w0 t0', '#9': '=w0 b0 w0 w0 b0 w0 t0', '#2': '=x0 x0 x0 w0 b0', long: 'w0 b0 w0 w0 b0 w0 t0', end: 'x0 w0 x0', bal: ['#a5a59c', 0.6], top: 'plain' },
  292695079: { bay: 3.47, '#2': '=w0 b0 w0 w0 w0 b0 w0 w0 w0 b0 w0 w0 w0 w0 w0 b0 w0 w0 w0 b0 w0 b0 w0 b0 w0 x0 x0', bal: ['#8f9391', 0.6] },
  292695073: { s: 'castle', bay: 3.24, '#1': '=t0 w0 b0 x0 b0 x0 w0 b0 x0', long: 'w0 b0 w0 t0 w0 b0', end: 'x0 w0 x0', bal: ['#9a9d9b', 0.6], top: 'plain' },
  292695071: { bay: 3.5, '#1': 'b0 w0 b0 w0 w0', bal: ['#9a958c', 0.5] },
  291902151: { bay: 3.35, '#2': 'w0 t0 w0 b0 w0 w0 b0', bal: ['#a8a296', 0.7] },
  184914284: { s: 'castle', bay: 3.1, '#1': '=b0 s0 e0 s0 b0 w0 w0 b0 s0 e0 s0 b0', '#3': '=x0 b0 b0 s0 e0 w0 P0 x0', long: 'w0 w0 b0 s0 e0 s0 b0', end: 'x0 w0 x0', bal: ['#9aa09f', 0.7], crown: 9, top: 'plain' },
  // New houses above the third microdistrict, after photographs taken from the roof of a tower in autumn 2025: the walls to the west and north; the others are assumed to be alike
  1213880790: { s: 'modern', c: '#c8b48c', a: '#694c41', b: '#777e81', d: '#4a525a', bay: 0.9, '#13': '=x0 x0 T0 b0 b0 b0 b0 x2 x2 x2 b0 b0 b0 b0 T0 x1 T1 x1 T1 x1', '#1': '=b1 b1 b1 x1 x1', '-x': 'b0 b0 x0', '+y': 'x0 x0 T0 b0 b0 b0 b0 x2 x2 x2 b0 b0 b0 b0 T0 x0', '-y': 'x1 x1 T1 b1 b1 b1 b1 T1 x1 x2 x2', '+x': '=x1 T1 x1 b1 b1 b1 b1 x2 x2 x2 b0 b0 b0 b0 T0 x0 T0 x0 x0', bal: ['#3b3e41', -0.95], fr: 'dark', crown: 3, attic: 0.5, shops: false, top: 'plain' },
  1213880792: { s: 'modern', c: '#cfcdc4', a: '#7d3a3c', b: '#8f8d88', bay: 1.1, '-x': '=b1 b1 x0 w0 x0 x0 w0 x0 x1 w1 x1 x1 x1 b1 b1 x0 w0 x0 w0 x0', '+x': '=x0 w0 x0 w0 x0 b1 b1 x1 x1 x1 w1 x1 x0 w0 x0 x0 w0 x0 b1 b1', end: '=x0 w0 x0 w0 x0 x1 x1 b1 b1 x1 w1 x1 x1', bal: ['#2f5474', 0.9], fr: 'white', crown: 1, shops: false, top: 'plain' },
  1241987474: { s: 'modern', c: '#cbc4b8', a: '#3b2e30', b: '#8f8f8c', d: '#aeb2b1', bay: 1.5, '#0': '=x0 b0 b0 x0 w0 x0 b0 x0', '#2': '=x0 w0 x1 l1 l1 x0', '#4': '=w0 n1 n1 w0 x0 x0', '#6': '=w0 b0 b0 x0', '#7': '=x3 x3 x3 x3 x3 x3 x3 x3 x3 T3 l3 l3 T3 x3 x3 x3 x3', long: 'w0 b0 b0 w0 x0', end: 'w0 b0 b0 x0', bal: ['#8a8d8d', -0.9], open: 1, fr: 'dark', shops: false, top: 'plain' },
  ...Object.fromEntries([1047831034, 1047831035].map((w) => [w, { s: 'modern', c: '#dedbd3', a: '#b9b6ae', b: '#9aa5a8', bay: 1.1, '+y': '=x0 x0 x0 v0 x0 s0 x0 x0 s0 x0 v0 x0 x0 x0', '-y': '=x0 x0 x0 v0 x0 s0 x0 x0 s0 x0 v0 x0 x0 x0', long: '=x0 w0 x0 b0 b0 b0 b0 w0 x0 x0 w0 n1 w0 w0 n1 w0 x0 x0 w0 b0 b0 b0 b0 x0 w0 x0', bal: ['#bcc0c0', 0.9], fr: 'dark', crown: 2, attic: 0.4, shops: false, top: 'plain' }])), // two towers; the third, lower one has its own line
  1343856405: { s: 'modern', c: '#dedbd3', a: '#b9b6ae', b: '#9aa5a8', r: '#4c4f52', bay: 1.1, '-y': 'x0', '-x': '=n1 n1 n1 n1 n1', '+x': '=x0 w0 x0 n1 w0 w0 n1 x0 w0 x0', '+y': 'x0', nb: { '#1': 10, '#3': 5 }, fr: 'dark', crown: 2, attic: 0.4, shops: false, top: 'plain' }, // the low one: blank to the south, recesses between pale frames to the street (the photograph of blocks 3ა and 3ბ); the rest assumed
  1213880794: { s: 'modern' }, 1344782681: { s: 'modern' }, 1059813834: { s: 'modern' }, 1247791913: { s: 'modern' }, // not there yet in 2013
  1061630095: { c: '#dfd6c6' },
  1062295687: { r: '#93281f' }, 1062295688: { r: '#93281f' }, 1062295689: { r: '#93281f' }, // the long market halls east of the station: red and dark red sheet roofs
  933972519: { c: '#d3d1c6', r: '#cbcac0' }, // light, blue-grey and red roofs in the north and the west
  // Heights corrected by the lean of the walls on satellite pictures of June 2022 (looked at only): colours, rows of windows and roofs as they can be seen there from above, the rest assumed
  1342982958: { s: 'white', c: '#dcd8ce', a: '#bdb8ac', r: '#38584f', bay: 2.6, '+x': '=w0 w0 w0 s1 w0 w0 w0', '-x': '=w0 w0 w0 s1 w0 w0 w0', '+y': 'w0 x0 w0', '-y': 'w0 x0 w0', shops: false }, // green sheet roof
  1222949317: { s: 'white', c: '#d9d0bd', a: '#c5baa4', r: '#b9b8b0', roof: 'flat', '+x': 'b0', '-x': 'w0 s1', end: 'x0', bal: ['#ddd5c5', 0.6], shops: false }, 1222949318: { s: 'white', c: '#e0dacd', a: '#cbc3b2', r: '#77736a', roof: 'flat', '+x': '=x0 s0 x0', '-x': 'x0', long: 'b0 w0 w0 b0', bal: ['#ddd6c8', 0.5], shops: false },
  293014458: { s: 'lattice', c: '#c9bda8', a: '#a59987', r: '#77736b', '#2': '=x0 w0 s0 w0 W0 W0 w0 s0 w0 x0', long: '=x0 s0 b0 s0 W0 W0 s0 b0 s0 x0', nb: { '#0': 10, '#2': 10 }, end: 'P4 P4 P4 P4', bal: ['#b9ae9b', 0.5], shops: false },
  291892350: { s: 'modern', c: '#c8bfae', a: '#a1917f', b: '#6f6a63', r: '#756f66', long: 'b0 w1 b0 w0', end: 'w0 b1', bal: ['#c9bba3', 0.7], fr: 'dark' },
  64953025: { s: 'plaster', c: '#cfc5b3', a: '#b7ab97', r: '#716e68', long: 'w0 b0 w0', end: 'x0 s0 x0', bal: ['#c2b7a4', 0.55], shops: false },
  1343570512: { s: 'plaster', c: '#c6b496', a: '#ae9a7d', r: '#75695a', bay: 2.8, long: 'w0', end: 'w0 x0 w0', shops: false },
  190556229: { s: 'plaster', c: '#a89878', a: '#93836a', r: '#6d6f70', long: 'w0', end: 'w0 x0', shops: false, top: 'plain' },
  1213880789: { s: 'modern', c: '#d3d2ca', a: '#5f5e59', r: '#8f897d', bay: 3, long: 'w0 w0 g0', end: 'w0', rows: [[-1, -1, 'g0 g0 x0']], roof: 'flat', fr: 'dark', shops: false, top: 'plain' },
  933972520: { c: '#d8d2c4', r: '#75695a', roof: 'flat' }, 1344782700: { c: '#d9d5cb', r: '#7d7870', roof: 'flat' }, 1343585614: { c: '#d3c4ab', r: '#73464a', roof: 'gable' },
  // Low houses between the blocks: roofs after the same pictures
  // long house of brick by the church behind the bridge building, red-brown sheet (photograph from above, 2025)
  1342982799: { s: 'brick', c: '#9a6f5c', r: '#6d4a45', roof: 'gable', rise: 2.4, shops: false }, 1342982800: { s: 'brick', c: '#9a6f5c', r: '#6d4a45', roof: 'gable', rise: 2.4, shops: false },
  64953050: { c: '#dbdad4', r: '#a9b0b1', roof: 'hip', rise: 2.6 }, 1222949314: { c: '#dbdad4', r: '#a7b2b3', roof: 'hip', rise: 2.6 }, 64959615: { r: '#a8b0b0', roof: 'hip', rise: 2.4 }, 292677735: { r: '#7c4640', roof: 'hip', rise: 1.8 }, 1342983059: { s: 'plaster', c: '#d8cebd', r: '#8c403f', roof: 'hip', rise: 2.4, long: 'w0', end: 'w0' }, 113: { s: 'plaster', c: '#b3b5b8', r: '#555c62', roof: 'hip', rise: 1.5, long: 's0', end: 's0' },
  1343585604: { r: '#8f9a9b' }, 184922356: { r: '#a3a7a2' }, 184920671: { r: '#a6aca8' }, 539351003: { r: '#716b62' }, 1342982890: { r: '#a7aaa7' }, 1342982888: { r: '#a7aaa7' }, 174896712: { r: '#716c63' }, 127758162: { r: '#6f6961' }, 1343570460: { r: '#a5aaa5' }, 174962474: { r: '#8d8b86' }, 1342982923: { r: '#6f7c7c' },
  291892365: { r: '#85857f' }, 79860328: { r: '#8a998f' }, 1342983086: { r: '#857d70' }, 1342983108: { r: '#7d584c' }, 292677730: { r: '#85827a' }, 292677728: { r: '#9ea69e' }, 1343594202: { r: '#6d665c' }, 1241984437: { r: '#634340' }, 377885348: { r: '#4a5157' }, 79864209: { r: '#949b8f' },
  1241987473: { r: '#70483f' }, 880304572: { r: '#7d8a94' }, 1073373844: { r: '#98999a' }, 1222606913: { r: '#b3b3ac' }, 1342262628: { r: '#a19a8d' }, 1241987470: { c: '#dedbd3', r: '#55595c' }, // the last six outside the microdistricts
  // round the works of rows/workyards.js, after satellite pictures of 2025 (looked at only)
  1343570490: { c: '#c9c7be', r: '#ced2cf' }, 1344881031: { r: '#8a453e', roof: 'hip', rise: 1.5 }, 1344881032: { r: '#8a453e', roof: 'hip', rise: 1.5 }, 1344881033: { r: '#8a453e', roof: 'hip', rise: 1.6 }, 1344881034: { c: '#d8d6cd', r: '#c9c8c2', roof: 'flat' }, 1344881036: { c: '#9d9484', r: '#8d887d' },
  1342496843: { c: '#c8c6bd', r: '#a5a69f', roof: 'flat' }, 1342496840: { r: '#c6c6bc', roof: 'flat' }, 1342496841: { r: '#c6c6bc', roof: 'flat' }, 1342496845: { r: '#c2c5bf', roof: 'flat' }, 1342496846: { r: '#b9c5c2', roof: 'gable', rise: 1.2 }, 1343513977: { c: '#cfccc2', r: '#aab4b2', roof: 'hip', rise: 2.4 },
  1343516979: { c: '#d3d0c6', r: '#c9cecb', roof: 'flat' }, 1059584664: { c: '#cbc8be', r: '#bcc4c0', roof: 'flat' },
  // more of the photographs from the tower roof (autumn 2025), views to the east, the south and the west: only walls they show, the other walls of each block go by the rule of its series; sides of the towers that look away are taken as on towers 102 to 104
  58415812: { s: 'tower', c: '#b0a392', d: '#8c7a6d', r: '#4c4b4b', '#0': '=w0 P0 P0 x0 w0', '#1': '=P0 P0 s0 w0 P0 P0', '#2': '=w0 x0 P0 P0 w0', '#3': 'P0', rows: [[-1, -1, '=w0 s0 s0 x0 w0', '#0'], [-1, -1, '=s0 s0 s0 x0 s0 s0', '#1'], [-1, -1, 'x0 s0 x0 w0 x0', '#2'], [-1, -1, 'x0 s0 x0 w0 x0', '#3']], nb: { '#0': 5, '#1': 6, '#2': 5 }, attic: 0.7, crown: 3 }, // no. 12, fifth microdistrict
  184272565: { s: 'tower', c: '#aba091', d: '#8c7a6d', r: '#4c4b4b', '#0': 'P0', '#3': '=w0 P0 P0 x0 w0', '#1': '=w0 x0 P0 P0 w0', '#2': '=P0 P0 w0 s0 l0 P0 P0', rows: [[-1, -1, '=s0 l0 l0 l0 l0 s0', '#0'], [-1, -1, '=w0 s0 s0 x0 w0', '#3'], [-1, -1, 'x0 s0 x0 w0 x0', '#1'], [-1, -1, 'x0 s0 x0 w0 x0', '#2']], nb: { '#1': 5, '#2': 7, '#3': 5 }, attic: 0.7, crown: 3 }, // no. 25
  291903384: { s: 'tower', c: '#aca294', a: '#c9c5bd', d: '#8c7a6d', r: '#4c4b4b', '#2': '=P0 P0 w1 s1 l1 P0 P0', '#0': 'P0', '#1': '=x0 w0 P0 P0 w0 x0', '#3': '=x0 w0 P0 P0 w0 x0', rows: [[-1, -1, '=l0 l0 l0 g0 g0 g0 g0', '#2']], nb: { '#2': 7 }, attic: 0.7, crown: 3 }, // no. 13, first microdistrict
  184915793: { '#0': '=b0 w0 b0 w0', '#2': '=b0 w0 b0 x0 b0 w0 b0 x0', '#4': '=w0 w0 b0 x0', '#11': '=w0 b0 b0 w0 x0 b0 w0 b0 w0 x0 b0 w0 w0 b0 b0 w0 b0 x0', nb: { '#0': 4, '#2': 8, '#4': 4, '#11': 18 }, bal: ['#a39a8c', 0.55] }, // no. 7, fifth
  292677731: { '#2': '=w0 w0 w0 w0 b0 b0 w0 e0 w0 w0 w0 w0 w0 b0 b0 w0 e0 w0 w0 w0 w0 w0 b0 b0 w0 w0 e0 w0 x0 x0', '#3': '=P0 P0 P0 P0', nb: { '#2': 30, '#3': 4 }, bal: ['#a7a096', 0.6] }, // no. 13ა, third
  292677729: { '#9': '=b0 w0 w0 x0', '#1': '=t0 w0 b0 x0 b0 w0 b0 x0 x0', nb: { '#9': 4, '#1': 9 }, bal: ['#8f8d86', 0.55] }, // no. 14
  292695075: { '#2': '=w0 w0 b0 w0 b0 w0 b0 w0 b0 ' + 'b0 w0 b0 w0 b0 '.repeat(9).trim(), nb: { '#2': 54 }, bal: ['#8d8a82', 0.6] }, // no. 1
  292695077: { '#2': '=w0 w0 b0 w0 b0 w0 b0 w0 b0 b0 w0 b0 w0 b0 w0 b0 w0 w0', nb: { '#2': 18 }, bal: ['#8d8a82', 0.7] }, // no. 2
  74168473: { '#1': '=b0 w0 w0 b0 w0 w0 b0 x0', '#2': '=w0 b0 w0 x0 x0', nb: { '#1': 8, '#2': 5 }, bal: ['#8a7c62', 0.6] }, // no. 32, sixth
  64220094: { '#0': '=b0 w0 w0 b0 w0 w0 b0 x0', '#1': '=w0 b0 w0 w0 b0', nb: { '#0': 8, '#1': 5 }, bal: ['#b3b0a8', 0.5] },
  293014954: { '#6': '=b0 x0 w0 b0 x0 b0 w0 x0 b0', '#8': '=b0 w0 x0 b0 b0 w0 b0 x0 b0', '#13': '=w0 x0 b0 x0', nb: { '#6': 9, '#8': 9, '#13': 4 }, bal: ['#d3cfc6', 0.5] }, // no. 92ბ, fourth
  293014942: { '#7': '=b0 w0 x0 b0 w0 b0 w0 x0 b0 b0 w0 b0 w0 x0 b0 w0 b0 w0 b0 x0 w0 b0', nb: { '#7': 22 }, bal: ['#cfc9bd', 0.5] }, // no. 97
  // the eastern edge of microdistrict III, after a view from the hill of July 2017 by Gaga.vaa (Wikimedia Commons, "Gldani,1st MD", CC BY-SA 4.0): the long castles with their stairs in two small windows a floor, and the white slabs behind them
  291902156: { s: 'castle', a: '#c9b48f', b: '#e6dfd0', '#0': '=x0 x0 g0 g0 w0 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2', '#3': '=w0 q2 q2 w0', nb: { '#0': 36, '#3': 4 }, bal: ['#8f8b83', 0.6] },
  291902153: { s: 'castle', a: '#cdb98f', b: '#e9e4d8', '#6': '=w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0', '#8': '=w0 b2 q2 e1 q2 b2 x0', '#9': 'x0', '#10': '=g0 g0 g0 g0', '#11': '=x0 x0 x0 w0 q2 e1 q2 b2 x0', '#12': 'x0', '#13': '=w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 x0', nb: { '#6': 14, '#8': 7, '#10': 4, '#11': 9, '#13': 14 }, bal: ['#a7a094', 0.65] },
  61638334: { s: 'castle', a: '#cfbd95', b: '#ebe6da', '#0': '=x0 x0 g0 g0 w0 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0 w0 b2 q2 e1 q2 b2 w0', nb: { '#0': 30 }, bal: ['#d5cfc2', 0.6] },
  291902158: { s: 'castle' }, 61638336: { s: 'castle' },
  291902160: { '#0': '=x0 w0 x0 w0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 x0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 w0 w0', '#3': '=b0 x0 b0 x0', nb: { '#0': 27, '#3': 4 }, bal: ['#6f6a63', 0.6] },
  291902151: { '#0': '=x0 w0 x0 w0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 x0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 w0 w0', '#3': '=b0 x0 b0 x0', nb: { '#0': 27, '#3': 4 }, bal: ['#85807a', 0.6] },
  291902162: { '#0': '=x0 w0 x0 w0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 x0 b0 w0 x0 b0 w0 x0 b0 w0 x0 b0 w0 w0', '#3': '=b0 x0 b0 x0', nb: { '#0': 27, '#3': 4 }, bal: ['#85807a', 0.6] },
  291902154: { '#0': '=x0 w0 b0 w0 x0', '#3': '=b0 x0 w0 w0 x0 x0 w0 b0 x0 w0 b0 b0 w0 w0 w0 b0 x0', nb: { '#0': 5, '#3': 17 }, bal: ['#9a958c', 0.6] },
  292695081: { s: 'frame16', c: '#aea495', a: '#a98f7c', '+y': 'P0', '-x': '=x1 w1 P0 P0', '+x': '=P0 P0 w1 x1', top: 'crown', crown: 1, attic: 0.7 }, // no. 8, like no. 5
  // the south sides of nine blocks, after a view through a long lens from the hills in the south (Flickr photo 10039878723, 2013; looked at only)
  291880316: { '#3': '=w0 g0 l0 l0 g0 w0 w0 g0 l0 l0 g0 w0', nb: { '#3': 12 } }, // tower 7 in I
  64941801: { '#1': '=w0 g0 l0 l0 g0 w0 w0 g0 l0 l0 g0 w0', nb: { '#1': 12 } }, 64941803: { '#1': '=w0 g0 l0 l0 g0 w0 w0 g0 l0 l0 g0 w0', nb: { '#1': 12 } }, // towers 2 and 4ა in VIII
  291880320: { '#3': '=x0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 s0 b0 s0 w0 w0 s0 b0 w0 x0', nb: { '#3': 20 } }, // no. 3A
  291892378: { '#11': '=w0 b0 w0 w0 w0', nb: { '#11': 5 } }, // no. 17
  184922357: { '#4': '=w0 b0 x0 b0 w0 b0 x0 x0', nb: { '#4': 8 } }, // no. 24
  292695080: { s: 'lattice', '#1': '=t0 w0 b0 w0 w0 b0 w0 t0 w0 b0 w0 w0 b0 w0 t0 w0 b0 w0 w0 b0 w0 t0 w0 b0 b0 w0 w0 w0 w0 x0', nb: { '#1': 30 } }, // no. 9 in III
  127758116: { s: 'lattice', '#9': '=w0 t0 w0 b0 w0 w0 b0 w0 t0 w0 b0 w0 w0 b0 w0', nb: { '#9': 15 } }, // no. 7 in VII
  292573630: { '#3': '=w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 b0 w0', nb: { '#3': 61 } }, // no. 72
  // blocks of microdistrict a after an aerial news photograph, looked at only: ends of the long blocks, and the plain sides of the short ones
  836413573: { '#4': '=x0 w0 b0 w0 x0', '#5': '=b0 w0 w0', '#7': '=x0 t0 w0 b0 x0 b0 x0 w0 t0 w0 b0 x0 b0 x0 w0 t0 w0 b0 x0 b0 x0 w0 t0 w0 b0 x0 b0 x0 w0 t0 w0 b0 b0 x0 w0 t0', '#9': '=w0 w0 b0', '#10': '=x0 w0 x0 b0 x0 x0', nb: { '#4': 5, '#5': 3, '#7': 36, '#9': 3, '#10': 6 } }, 836413570: { '#8': '=x0 w0 b0 w0 x0', '#13': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', '#9': '=b0 w0 w0', '#17': '=w0 w0 b0', nb: { '#8': 5, '#13': 27, '#9': 3, '#17': 3 } }, 836413568: { '#8': '=x0 w0 b0 w0 x0', '#13': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', '#9': '=b0 w0 w0', '#17': '=w0 w0 b0', nb: { '#8': 5, '#13': 20, '#9': 3, '#17': 3 } }, // nos. 59, 28, 29A
  836413572: { '#0': '=x0 x0 w0 w0 w0 g0 g0 w0 w0 w0 x0', '#1': '=P0 P0 P0 P0', nb: { '#0': 11, '#1': 4 } }, 836413571: { '#0': '=x0 x0 w0 w0 w0 g0 g0 w0 w0 w0 x0', nb: { '#0': 11 } }, // nos. 27 and 27A
  79864202: { '#2': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', nb: { '#2': 12 } }, 79864205: { '#2': '=w0 w0 x0 w0 w0', nb: { '#2': 5 } }, // nos. 25 and 26 in VIII, their east sides on an aerial news photograph, the lower storeys of 26
  291892384: { '#0': '=b0 w0 w0', '#2': '=x0 w0 b0 b0 w0 b0 x0 b0 w0 b0 b0 w0 x0 w0 b0 b0 w0 b0 x0 b0 w0 b0 b0 w0 x0 w0 b0 b0 w0 b0 x0', '#4': '=w0 w0 b0', nb: { '#0': 3, '#2': 31, '#4': 3 }, bal: ['#b9ad94', 0.55] }, // no. 20 in I, its south-east part on a news photograph of the square beside it, the rest repeats
  // walls on an openly licensed view of 2009 from the Chronicle of Georgia (Jelger Groeneveld, CC BY 2.0, README), laid flat and read by eye; walls turned away from it, hidden ones and the stairs between the sections go by rule
  258888111: { '#4': '=x0 w0 b0 w0 x0', nb: { '#4': 5 } }, 377885352: { '#19': '=x0 w0 b0 w0 x0', nb: { '#19': 5 } }, // ends of 24b in a and 53
  63954761: { '#1': '=x0 x0 w0 w0 w0 w0 w0 w0 w0 w0 x0', nb: { '#1': 11 } }, // no. 30
  293014939: { '#0': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', nb: { '#0': 12 } }, 293014944: { '#0': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', nb: { '#0': 12 } }, 293014455: { '#0': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', nb: { '#0': 12 } }, // nos. 94, 93, 89
  836413561: { '#8': '=x0 w0 b0 w0 x0', '#13': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', '#9': '=b0 w0 w0', '#17': '=w0 w0 b0', nb: { '#8': 5, '#13': 20, '#9': 3, '#17': 3 } }, // no. 40
  836413565: { '#8': '=x0 w0 b0 w0 x0', '#13': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', '#9': '=b0 w0 w0', '#17': '=w0 w0 b0', nb: { '#8': 5, '#13': 34, '#9': 3, '#17': 3 } }, // the long stepped block of five sections beside it
  476042082: { '#0': '=b0 w0 w0', '#4': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', nb: { '#0': 3, '#4': 20 } }, // no. 41
  64953055: { '#3': '=b0 w0 w0', '#5': '=w0 b0 w0 x0', '#9': '=x0 w0 b0 w0 x0', nb: { '#3': 3, '#5': 4, '#9': 5 } },
  58414611: { '#1': '=w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 b0 w0 w0 w0', nb: { '#1': 56 } }, // no. 27
  293014935: { '#1': '=w0 w0 w0 w0 w0 w0 b0 w0 w0 w0 b0 w0 w0 b0 w0 w0 w0 w0 b0 w0 w0 w0 w0 w0 w0 w0', nb: { '#1': 26 } }, 293014950: { '#0': '=x0 w0 w0 x0 x0', nb: { '#0': 5 } }, // nos. 96a and 101
  291892375: { '#3': '=P0 P0 P0 P0 P0 P0 P0 P0 P0 P0 P0 P0 P0', nb: { '#3': 13 } }, // no. 15: closed loggias from edge to edge
  79812743: { '#16': '=l0', '#4': '=l0', nb: { '#16': 18, '#4': 4 }, bal: ['#cdc4b2', 0.8] }, // the long house of five storeys west of the district: loggias of six metres between thin piers
  // microdistrict a and the second one from a roof, a newspaper photograph of February 1979 kept by pastvu.com, looked at only: every window of these walls can be counted; loggias that stood open then are drawn closed. 31 and 38 are of one kind with 26 and take its south side as assumed
  476042084: { '#0': '=x0 x0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 s0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 w0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 x0', '#2': '=w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0', nb: { '#0': 51, '#2': 56 } }, 476042081: { '#0': '=x0 x0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 s0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 w0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 x0', '#2': '=w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0', nb: { '#0': 51, '#2': 56 } }, 184345344: { '#0': '=x0 x0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 s0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 w0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 x0', '#2': '=w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 w0 w0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0 W0 w0 w0 w0 W0', nb: { '#0': 51, '#2': 56 } }, // nos. 26, 31, 38
  1059813835: { '#3': '=x0 x0 s0 b0 s0 w0 w0 s0 b0 s0 x0 x0', '#2': '=P0 P0 P0 P0', nb: { '#3': 12, '#2': 4 } }, // no. 25A
  377885362: { '#2': '=x0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 w0 s0 b0 s0 w0 x0', '#3': '=P0 P0 P0 P0', nb: { '#2': 21, '#3': 4 } }, // no. 55
  1061630088: { '#2': '=x0 b0 b0 x0', '#3': '=b0 b0 s0 b0 b0', nb: { '#2': 4, '#3': 5 }, bal: ['#cfc8ba', 0.6] }, // no. 58: wide balconies on both sides of the corner
  // its neighbours, from a picture of about 1980 in a book on the architecture of Georgia kept by pastvu.com, looked at only: the first is seen whole, of 56 the north end of the west side; the rest of 56 and all of 57 are of one kind with them, assumed
  350014206: { '#3': '=b0 b0 x0', '#0': '=b0 b0 s0 b0 b0', nb: { '#3': 3, '#0': 5 }, bal: ['#cfc8ba', 0.6] },
  377885349: { '#3': '=x0 b0 b0 s0 s0 b0 b0 x0', nb: { '#3': 8 }, bal: ['#cfc8ba', 0.6] }, 377885350: { '#3': '=x0 b0 b0 s0 s0 b0 b0 x0', nb: { '#3': 8 }, bal: ['#cfc8ba', 0.6] }, // nos. 56 and 57
  // from the roof of no. 35, a photograph of June 2009 on afterthesoviets.wordpress.com, looked at only: also the north side of 26 (31 and 38 as of one kind with it) and the east sides of 59, 29A and 27 above; 28, 40, 41 and the long one beside 40 have the same sections
  836413580: { '#5': '=x0 w0 w0', '#7': '=t0 w0 b0 x0 b0 x0 w0 t0 w0 b0 x0 b0 x0 w0', '#10': '=w0 w0 b0', nb: { '#5': 3, '#7': 14, '#10': 3 } }, // no. 67
  836413556: { '#13': '=b0 w0 w0', '#15': '=u0 u0', '#17': '=w0 b0 x0 b0 x0 w0', '#19': '=u0 u0', '#21': '=w0 b0 x0 b0 x0 w0 u0 w0 b0 x0 b0 x0 w0', '#23': '=u0 u0', '#25': '=w0 w0 b0', nb: { '#13': 3, '#15': 2, '#17': 6, '#19': 2, '#21': 13, '#23': 2, '#25': 3 } }, // no. 33: the south end is seen, the rest is of one kind with 59
};
