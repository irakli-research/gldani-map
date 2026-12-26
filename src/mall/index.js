// The buildings by the mall, by the name of their form (pipeline/models.py), and how high each of them is at a spot of its plan.
import { mall, annex, store, DECK } from './mall.js';
import { restaurant, restaurantTop, discA, discB, DISCS, shops, SHOP_TOP, tall, tallTop, drum, drumTop } from './row.js';
import { mega, megawest, megaTop, wingTop } from './mega.js';

export const MALLS = { mall, annex, store, restaurant, discA, discB, shops, tall, drum, mega, megawest };
export const MALL_TOP = { mall: () => DECK + 1, annex: () => 6.8, store: () => 9.6, restaurant: restaurantTop, discA: () => DISCS.discA.z, discB: () => DISCS.discB.z, shops: () => SHOP_TOP, tall: tallTop, drum: drumTop, mega: megaTop, megawest: wingTop };
/** Lamps of theirs that light the ground: x, y, height, reach, strength, warmth (above 2: under a roof, throws no shadows) */
export const MALL_LAMPS = {
  annex: [[-22.8, -52.6, 5.1, 17, 0.8, 0.7], [-14.6, -40.2, 5.1, 17, 0.8, 0.7], [-6.4, -45, 5.1, 17, 0.8, 0.7], [0.4, -38.4, 5.1, 17, 0.8, 0.7], [-23, -61, 2.4, 9, 0.5, 0.5]], mall: [[-3.5, -52, 4, 12, 0.8, 2.6], [-8.5, -56.5, 3.4, 9, 0.5, 2.6]], store: [[-41, -80, 2.8, 10, 0.5, 0.2], [-47.5, -90.5, 2.8, 10, 0.5, 0.2]],
  restaurant: [[3, -16.6, 2.6, 9, 0.6, 0.85], [-6, -4, 2.6, 8, 0.4, 0.85]], discA: [[6.5, 25, 5.2, 12, 1, 2.2]], discB: [[13, 31.4, 6.2, 12, 1, 2.2]], shops: [[15.6, 47, 2.6, 8, 0.5, 0.25], [20.4, 55.4, 2.6, 8, 0.5, 0.25]], tall: [[27.6, 60, 2.8, 9, 0.5, 0.3], [33, 66, 2.8, 9, 0.5, 0.3]], drum: [[36.6, 71, 2.4, 7, 0.5, 0.6]],
  mega: [[9.6, 171.2, 3.9, 14, 1.15, 0.15], [-5, 174.2, 3.6, 12, 0.85, 0.15], [12.2, 158, 3.6, 12, 0.75, 0.2]], megawest: [[-17.4, 175.4, 3, 8, 0.4, 0.3]],
};
