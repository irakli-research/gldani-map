// Khizanishvili street, west pavement by the footbridge: trees, lamps, waste containers and paving, read off street photographs of June 2024 (KartaView,
// CC BY-SA 4.0), good to about 1 m near the road and 3 m behind it.
export const TREES = [
  // a dark plum over the pavement on the north side of the bridge, pines above the billboards, thick green behind the shops
  [-134.9, -891.8, 'L', 9, 0.44], [-139.6, -882.6, 'N', 15, 0.38], [-140.4, -875.4, 'N', 16, 0.38], [-141.8, -868.4, 'N', 14.5, 0.38], [-146.4, -879, 'N', 15, 0.36],
  [-141.6, -951, 'B', 11, 0.5], [-142.4, -945.6, 'B', 12, 0.48], [-141.8, -937.4, 'B', 11.5, 0.5], [-142.2, -930.4, 'B', 12, 0.48], [-141.4, -924, 'B', 11, 0.5], [-141.2, -917.6, 'B', 10.5, 0.52], [-138.4, -911, 'B', 10, 0.52], [-137.6, -905.4, 'B', 9, 0.55], [-138.2, -957.6, 'B', 9, 0.55], [-142.6, -962.4, 'B', 12, 0.5],
];
/** Pavement and the shops themselves: no shrubs by rule */
export const BARE = [[-139.6, -957, -125, -904], [-133.4, -904, -125, -838], [-138.5, -887.5, -133, -864]];
/** Lamps 30 m apart along the kerb, their arms over the road */
export const LAMPED = [[-138, -1009, -125, -830]], LAMPS = [-987, -957, -926, -895.4, -866, -837].map((y) => [-129.2, y, 0]);
export const BINS = [[-130.1, -876.6, 0]];
/** The paving goes up to the shops and on under the bridge; behind the piers bare earth */
export const SURFACES = [['slabs', [[-130.4, -928.4], [-134.2, -928.4], [-136, -918], [-135.8, -910], [-133.4, -910], [-133.4, -888], [-130.4, -888]]], ['earth', [[-133.4, -908], [-137.4, -908], [-141, -901], [-141, -888], [-133.4, -888]]]];
