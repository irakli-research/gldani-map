// Rows of shops along the two avenues, after street photographs: whole buildings by their names in pipeline/models.py, and boards and shop windows
// that hang on ordinary buildings, by their number in OpenStreetMap: [x, y, z, turn, hung(page, (ground) => kits)], in axes along the wall.
import { FS, VEIL_FS } from '../solo/look.js';
import { cafes, cafesTop, cornershop, cornerShopTop, diamondrow, diamondTop, glassrow, glassTop, gymhouse, gymTop, whiterow, whiteRowTop } from './cafes.js';
import { corner, cornerTop, gable, gableTop, lowshop, lowTop, orange, orangeTop, purple, purpleTop, round, roundTop, shed, shedTop, stripes, stripesTop } from './crossing.js';
import { loggias, loggiasTop, plaza, plazaTop } from './plaza.js';
import { lowterrace, portal, portalTop, slabhouse, slabTop, terraceTop, violetband, violetTop } from './planes.js';
import { CAFES, CROSSING, EAST, NORTH, PLANES, PLAZA, SKY, WEST, WHITE } from './sheet.js';
import { office21, officeTop, porch21, porchTop, skyplaza, skyTop } from './sky.js';
import { bays, baysTop, bentrow, bentTop, blackfront, blackTop, burnt, burntTop, clinic, clinicTop, dentist, dentistTop, drum, drumTop, lowshops, lowTop as lowsTop, tealcorner, tealTop } from './vekuaeast.js';
import { bakery, bakeryTop, bowglass, bowTop, grill, grillTop, leaning, leaningTop, longyellow, longYellowTop, partyrow, partyTop, redlong, redlongTop, redrow, redrowTop, ribsTop, whitedental, dentalTop, woodribs, yellowrow, yellowTop } from './vekuanorth.js';
import { branch, branchTop, brownhouse, brownTop, longhouse, longTop, pawnhouse, pawnTop, salons, salonTop } from './west.js';
import { whiteNorth, whiteNorthTop, whiteSouth, whiteSouthTop } from './white.js';

const of = (page, make, top) => ({ make, top, FS, VEIL_FS, paint: page.paint });
export const ROWS = {
  whitesouth: of(WHITE, whiteSouth, whiteSouthTop), whitenorth: of(WHITE, whiteNorth, whiteNorthTop), pawnhouse: of(WEST, pawnhouse, pawnTop), brownhouse: of(WEST, brownhouse, brownTop), longhouse: of(WEST, longhouse, longTop), salons: of(WEST, salons, salonTop), branch: of(WEST, branch, branchTop),
  corner: of(CROSSING, corner, cornerTop), purple: of(CROSSING, purple, purpleTop), orange: of(CROSSING, orange, orangeTop), lowshop: of(CROSSING, lowshop, lowTop), onehall: of(CROSSING, gable, gableTop), oneround: of(CROSSING, round, roundTop), stripes: of(CROSSING, stripes, stripesTop), oldshed: of(CROSSING, shed, shedTop),
  bowcorner: of(EAST, drum, drumTop), dentist: of(EAST, dentist, dentistTop), burnt: of(EAST, burnt, burntTop), blackfront: of(EAST, blackfront, blackTop), bays: of(EAST, bays, baysTop), lowshops: of(EAST, lowshops, lowsTop), tealcorner: of(EAST, tealcorner, tealTop), bentrow: of(EAST, bentrow, bentTop), clinic: of(EAST, clinic, clinicTop),
  plaza: of(PLAZA, plaza, plazaTop), loggias: of(PLAZA, loggias, loggiasTop),
  cornershop: of(CAFES, cornershop, cornerShopTop), whiterow: of(CAFES, whiterow, whiteRowTop), diamondrow: of(CAFES, diamondrow, diamondTop), gymhouse: of(CAFES, gymhouse, gymTop), cafes: of(CAFES, cafes, cafesTop), glassrow: of(CAFES, glassrow, glassTop),
  whitedental: of(NORTH, whitedental, dentalTop), grill: of(NORTH, grill, grillTop), yellowrow: of(NORTH, yellowrow, yellowTop), bakery: of(NORTH, bakery, bakeryTop), bowglass: of(NORTH, bowglass, bowTop), longyellow: of(NORTH, longyellow, longYellowTop),
  woodribs: of(NORTH, woodribs, ribsTop), redrow: of(NORTH, redrow, redrowTop), redlong: of(NORTH, redlong, redlongTop), leaning: of(NORTH, leaning, leaningTop), partyrow: of(NORTH, partyrow, partyTop),
  lowterrace: of(PLANES, lowterrace, terraceTop), violetband: of(PLANES, violetband, violetTop), slabhouse: of(PLANES, slabhouse, slabTop), whiteportal: of(PLANES, portal, portalTop),
  skyplaza: of(SKY, skyplaza, skyTop), office21: of(SKY, office21, officeTop), porch21: of(SKY, porch21, porchTop) };
export const HUNG = {}, hung = of;
