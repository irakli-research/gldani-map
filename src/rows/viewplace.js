// Yards between the blocks whose trees can be told on a photograph: [x, y, kind, height, share of its width], kinds as in place.js.
// The yard of blocks 10, 79ბ and 85 after a photograph from a balcony of block 10 in a graduation project of 2026 (TU Delft, repository.tudelft.nl), looked at only: cedars, cypresses by the wall of 85, poplars before 79ბ.
// Where each tree stands follows from the camera of the photograph, solved on the corners of eight blocks, and is good to a few metres.
// The garden between block 21 and the long hall in the first microdistrict, after the news photograph of 2023 named in fromair.js: dark firs and pines by the chapel, low fruit trees and vines before the hall.
export const TREES = [
  [200.4, -701.3, 'D', 13, 0.42], [205.4, -707, 'D', 12, 0.44], [214.7, -716.3, 'N', 9, 0.5], [214.8, -710.6, 'N', 9, 0.5], [214, -704, 'N', 9.5, 0.5], [200.9, -686, 'D', 14, 0.42], [196, -678.6, 'N', 13, 0.44], [186, -684, 'D', 12, 0.5],
  ...[[222, -731], [228, -727], [234, -731.4], [240, -728.6], [246, -732], [251.6, -728], [257.4, -731.4], [263, -727.6], [268, -731]].map(([x, y], i) => [x, y, 'F', 3.6 + ((i * 5) % 4) * 0.4, 0.62]),
  [183, -293, 'D', 21, 0.4], [176, -299.5, 'D', 26, 0.34], [172, -285.4, 'D', 21, 0.38], [165, -299.6, 'D', 23, 0.34], [160, -291, 'P', 24, 0.16], [205, -299, 'D', 13, 0.5],
  [94, -341.6, 'C', 18, 0.15], [97.6, -341.2, 'C', 15, 0.16], [142, -341.8, 'C', 12, 0.16], [117, -341.4, 'N', 14, 0.34], [149, -341, 'N', 10, 0.4],
  [161, -274, 'P', 14, 0.28], [162, -268, 'P', 14, 0.28], [162.4, -257, 'P', 14.5, 0.28], [163, -251, 'P', 13.5, 0.28], [130, -322, 'P', 15, 0.2], [109, -323, 'P', 21, 0.2], [80, -336.5, 'P', 24, 0.24],
];
