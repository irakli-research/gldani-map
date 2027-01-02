// Rows of shops along the two avenues, after street photographs: whole buildings by their names in pipeline/models.py, and boards and shop windows
// that hang on ordinary buildings, by their number in OpenStreetMap: [x, y, z, turn, hung(page, (ground) => kits)], in axes along the wall.
import { angelyard } from './angelyard.js';
import { theatre, theatreTop } from './theatre.js';
import { blueglass, blueTop } from './blueglass.js';
import { sporthall, sportHallTop } from './sporthall.js';
import { hallyard, longHallTop, longhall, paleTop, palehall } from './bigroofs.js';
import { courthouse, twin, twinTop, yardHouseTop } from './courts.js';
import { redpavilion } from './redpavilion.js';
import { bluevault, redawning, universam, universamTop, vaultTop } from './universam.js';
import { longwall, whiteyard } from './whitehouse.js';
import { KIOSK, WALL, blockwall, blueRoofTop, blueroof, endwall, frameTowerTop, frametower, guitarkiosk } from './bend.js';
import { archangel, archangelTop, parish, parishTop } from './archangel.js';
import { SPOT, metroisles } from './metroisles.js';
import { STRIPS, browncube, browncubeTop, glassfoot, karaoke, karaokeTop, amberFrameTop, limeboard, orangeframes, planted, towerfins, pubgarden, zoorow, zoorowTop } from './akhmeteli.js';
import { YARD, police, policeTop, policeyard } from './police.js';
import { FS, VEIL_FS } from '../solo/look.js';
import { cafes, cafesTop, cornershop, cornerShopTop, diamondrow, diamondTop, glassrow, glassTop, gymhouse, gymTop, whiterow, whiteRowTop } from './cafes.js';
import { backs, goods } from './bazaar.js';
import { climb, crestTop, crestshops } from './crest.js';
import { vetTop, vetclinic } from './vetclinic.js';
import { corner, cornerTop, gable, gableTop, lowshop, lowTop, orange, orangeTop, purple, purpleTop, round, roundTop, shed, shedTop, stripes, stripesTop } from './crossing.js';
import { cornerpharmacy, gasyard, greenTop, greenhall, pharmacyTop } from './greenhall.js';
import { blackTop as flatsTop, blackwhite, caryard, cornerTop as whiteCornerTop, cornerwhite, endgarden, ivywall, oilTop, oilkiosk, playbank, silverTop, silvershed, stoneTop, stoneshop, tyreTop, tyreshop } from './hilleast.js';
import { blueCornerTop, bluecorner, dormers, dormersTop, glasspass, longBoardTop, longboard, passTop } from './isletrow.js';
import { bankboard, carwash, creamfence, fuelTop, fuelroof, layerwall, oldTop, oldhouse, washTop } from './hillside.js';
import { blockshops, cakeTop, cakeshop, clinicwall, darkkiosk, greyporch, parkedge } from './jabidze.js';
import { LAKEPARK } from './lakepark.js';
import { ROOFWORDS } from './roofwords.js';
import { blockfence, brickTowerTop, bricktower, carservice, frameHouseTop, framehouse, gablesTop, glassHallTop, glasshall, hotelTop, lakehotel, lakewall, serviceTop, twogables } from './lakeroad.js';
import { loggias, loggiasTop, plaza, plazaTop } from './plaza.js';
import { petTop, petshop } from './petshop.js';
import { redTerraceTop, redterrace } from './redterrace.js';
import { SIGNS } from './roadsigns.js';
import { TOWERS, WINGED, creamtower, creamtowerTop, loggiablock, loggiablockTop, rinkhouse, rinkhouseTop, stripeblock, stripeblockTop, winged, wingedTop } from './estate.js';
import { lowterrace, portal, portalTop, slabhouse, slabTop, terraceTop, violetband, violetTop } from './planes.js';
import { stilts36, stilts37 } from './stilts.js';
import { ANGEL, CAFES, CREST, CROSSING, EAST, FUN, HILLS, JABIDZE, LAKE, MARKET, NORTH, PARK, PLANES, PLAZA, SKY, SOUTH, TEMKA, UPPER, WEST, WHITE } from './sheet.js';
import { autofront, malledge, southcorner } from './southend.js';
import { amberhall, bluefuel, cornerFuelTop, cornerfuel, hallTop, marketfronts, numberhall, plankyhall, podium, rosyhall, sixhalls, southsigns } from './southeast.js';
import { clinicyard, lionTop, lionbank, mintTop, mintbar, ochreTop, ochreclinic, partsTop, partsrow } from './southshops.js';
import { bowTower2Top, bowTowerTop, bowtower, bowtower2 } from './southtowers.js';
import { southstalls } from './market.js';
import { foodTop, foodhouse, houseTop, roundhouse } from './markethouses.js';
import { northstalls } from './marketnorth.js';
import { office21, officeTop, porch21, porchTop, skyplaza, skyTop } from './sky.js';
import { TOPS, blockkiosk, brickhouse, creamwall, finhall, gardenwall, gateshed, lanesigns, screens, slabhut, leanhouse, ownbakery, redhouse, sheds, slathouse, tyrehut } from './upper.js';
import { bays, baysTop, bentrow, bentTop, blackfront, blackTop, burnt, burntTop, clinic, clinicTop, dentist, dentistTop, drum, drumTop, lowshops, lowTop as lowsTop, tealcorner, tealTop } from './vekuaeast.js';
import { bakery, bakeryTop, bowglass, bowTop, grill, grillTop, leaning, leaningTop, longyellow, longYellowTop, partyrow, partyTop, redlong, redlongTop, redrow, redrowTop, ribsTop, whitedental, dentalTop, woodribs, yellowrow, yellowTop } from './vekuanorth.js';
import { curtainTop, curtainhouse, ovenTop, ovenrow, redblue, stallTop, stallrow, yardline } from './kets.js';
import { boardhut, filmfence, muralTop, muralbox, pharmacyTop as plotTop, playyard, plotpharmacy, slategarage, slatTop, slatpavilion, temkabread, yardTop, yardshops } from './temka.js';
import { fuelCornerTop, fuelShopTop, fuelbits, fuelcorner, fuelshop, redFramesTop, redframes } from './southwest.js';
import { breadTop, breadkiosk, bridgefoot, greyTop as greyLowTop, greylow, pinkTop, pinkrow } from './bridgerow.js';
import { bluetools, toolsTop, yellowTop as hubTop, yellowframe } from './khizshops.js';
import { bankRowTop, bankrow, fashionTop, fashionbay, glassHeadTop, glasshead, lantern, lanternTop, redPiersTop, redpiers, stoneRowTop, stonerow, whiteBowTop, whitebow } from './pillarrow.js';
import { branch, branchTop, brownhouse, brownTop, longhouse, longTop, pawnhouse, pawnTop, salons, salonTop } from './west.js';
import { libreboard, sparboard, stepboard } from './chainboards.js';
import { cheapmarket, khergieast, khergilane, khergiwest, overTop, overfloor, sheetterrace, terraceRoof, towershops } from './khergiani.js';
import { beigeTop, beigewall, blockTop, blockhouse, clinkerTop, clinkermarket, garageTop, moretieast, moretisouth, moretiwest, redgarage, redkiosk, tinTop, tinroofshop } from './moreti.js';
import { parkeast } from './gparkeast.js';
import { skatepark } from './gparkskate.js';
import { hallsTop, photoTop, photorow, redband } from './vekuashops.js';
import { bumpTop, bumpercars, castle, castleTop, roundTop as roundHouseTop, yellowround } from './funcastle.js';
import { roundTower, roundTowerTop } from './estates.js';
import { redportals, redportalsTop } from './newfronts.js';
import { tiledbow, tiledBowTop } from './tiledbow.js';
import { garageRoof, solumgarage, solumhouse, solumTop } from './solum.js';
import { flaremarket, flareTop } from './flaremarket.js';
import { banners, canopyTop, gascanopy, gasshop, shopTop } from './gasshop.js';
import { school6 } from './schools.js';
import { funeast } from './funeast.js';
import { funmid } from './funmid.js';
import { funwest } from './funwest.js';
import { grove, kartway, shopback, stalls } from './fungrove.js';
import { drumTop as pavilionTop, drumroof, parkwest } from './gparkwest.js';
import { PLAY, TOP101, garden101, yard101 } from './garden101.js';
import { SPOT35, garden35, top35, yard35 } from './garden35.js';
import { SCHOOLS, school, schoolTop } from './schoolhouses.js';
import { courtTop, courtyard, greenshed, markethall, containers, marketTop, greenShedTop } from './bridgeyard.js';
import { LORRIES } from './bridgeyardplace.js';
import { KERCHI, kerchi, kerchiTop } from './kerchi.js';
import { AIRFORMS, fromair, fromairTop } from './fromair.js';
import { NORTHFORMS, STRETCH, north, northTop, northedge } from './kerchinorth.js';
import { SIDEFORMS, SOUTH as KERCHIEND, STALLS, WALLS, kerchisouth, kerchistalls, kerchiwalls, side, sideTop } from './kerchiside.js';
import { HANGAR, LARGE, hangar, hangarTop, large, largeTop } from './largehouses.js';
import { YARDFORMS, yard as workyard, yardTop as workyardTop } from './workyards.js';
import { MIDFORMS, mid as midhouse, midTop } from './midhouses.js';
import { CORNERFORMS, corner as cornerhouse, cornerTop as cornerhouseTop, glasscorner, glasscornerTop, turfmall, turfmallTop, roundcorner, roundcornerTop } from './cornerhouses.js';
import { LOTS, deserted, floorTop, lot, whiteTop, whiteroof } from './yardbits.js';
import { greenMallTop, greenmall, hallOpen, hallTopAt, metrohall, sheetway, wayOpen, wayTop } from './metrohall.js';
import { openmarket } from './openmarket.js';
import { awningrow, greenRowTop, greenstalls, leanTop, longStallTop, longstalls, wideTop, widehouse } from './stallrows.js';
import { washHutTop, washNorthTop, washSouthTop, washhut, washnorth, washsouth, washyard } from './washlot.js';
import { HIPPED, hiphouse, hipTop } from './hiphouses.js';
import { hexTop, hexgarden } from './hexgarden.js';
import { KINDERS, kinder, kinderTop } from './kinders.js';
import { PLACES } from './squares.js';
import { end26, end28, end29, end62, end63 } from './blockends.js';
import { long25, long25Top } from './microtwo.js';
import { MARYWALL, marychurch, marychurchTop, marygate, marygateTop, marywall } from './stmary.js';
import { VPARK, vpark } from './vpark.js';
import { whiteNorth, whiteNorthTop, whiteSouth, whiteSouthTop } from './white.js';

/** open: height one can walk under, by place in the axes of the model */
const of = (page, make, top, open) => ({ make, top, open, FS, VEIL_FS, paint: page.paint });
export const ROWS = {
  desertedfloor: of(TEMKA, deserted, floorTop), lanewhite: of(TEMKA, whiteroof, whiteTop), ...Object.fromEntries(YARDFORMS.map((f) => [f, of(TEMKA, workyard(f), workyardTop(f))])), ...Object.fromEntries(MIDFORMS.map((f) => [f, of(TEMKA, midhouse(f), midTop(f))])), ...Object.fromEntries(SIDEFORMS.map((f) => [f, of(TEMKA, side(f), sideTop(f))])), ...Object.fromEntries(AIRFORMS.map((f) => [f, of(TEMKA, fromair(f), fromairTop(f))])), ...Object.fromEntries(NORTHFORMS.map((f) => [f, of(TEMKA, north(f), northTop(f))])), ...Object.fromEntries(CORNERFORMS.map((f) => [f, of(TEMKA, cornerhouse(f), cornerhouseTop(f))])),
  turfmall: of(TEMKA, turfmall, turfmallTop), glasscorner: of(TEMKA, glasscorner, glasscornerTop), roundcorner: of(TEMKA, roundcorner, roundcornerTop), marychurch: of(TEMKA, marychurch, marychurchTop), marygate: of(TEMKA, marygate, marygateTop), long25: of(TEMKA, long25, long25Top), sporthall: of(TEMKA, sporthall, sportHallTop), servicehouse: of(TEMKA, twin, twinTop), courthouse: of(TEMKA, courthouse, yardHouseTop), longhall: of(TEMKA, longhall, longHallTop), palehall: of(TEMKA, palehall, paleTop), ...Object.fromEntries(Object.keys(KERCHI).map((f) => [f, of(TEMKA, kerchi(f), kerchiTop(f))])), ...Object.fromEntries([...Object.keys(LARGE).map((f) => [f, of(TEMKA, large(f), largeTop(f))]), ...HANGAR.map((f) => [f, of(TEMKA, hangar(f), hangarTop(f))])]), washsouth: of(TEMKA, washsouth, washSouthTop), washnorth: of(TEMKA, washnorth, washNorthTop), washhut: of(TEMKA, washhut, washHutTop), universam: of(MARKET, universam, universamTop), bluevault: of(MARKET, bluevault, vaultTop),
  whitesouth: of(WHITE, whiteSouth, whiteSouthTop), whitenorth: of(WHITE, whiteNorth, whiteNorthTop), pawnhouse: of(WEST, pawnhouse, pawnTop), brownhouse: of(WEST, brownhouse, brownTop), longhouse: of(WEST, longhouse, longTop), salons: of(WEST, salons, salonTop), branch: of(WEST, branch, branchTop),
  corner: of(CROSSING, corner, cornerTop), purple: of(CROSSING, purple, purpleTop), orange: of(CROSSING, orange, orangeTop), lowshop: of(CROSSING, lowshop, lowTop), onehall: of(CROSSING, gable, gableTop), oneround: of(CROSSING, round, roundTop), stripes: of(CROSSING, stripes, stripesTop), oldshed: of(CROSSING, shed, shedTop),
  bowcorner: of(EAST, drum, drumTop), dentist: of(EAST, dentist, dentistTop), burnt: of(EAST, burnt, burntTop), blackfront: of(EAST, blackfront, blackTop), bays: of(EAST, bays, baysTop), lowshops: of(EAST, lowshops, lowsTop), tealcorner: of(EAST, tealcorner, tealTop), bentrow: of(EAST, bentrow, bentTop), clinic: of(EAST, clinic, clinicTop), glasspass: of(WHITE, glasspass, passTop), longboard: of(WHITE, longboard, longBoardTop), bluecorner: of(WHITE, bluecorner, blueCornerTop), dormers: of(WHITE, dormers, dormersTop),
  plaza: of(PLAZA, plaza, plazaTop), loggias: of(PLAZA, loggias, loggiasTop),
  cornershop: of(CAFES, cornershop, cornerShopTop), whiterow: of(CAFES, whiterow, whiteRowTop), diamondrow: of(CAFES, diamondrow, diamondTop), gymhouse: of(CAFES, gymhouse, gymTop), cafes: of(CAFES, cafes, cafesTop), glassrow: of(CAFES, glassrow, glassTop),
  whitedental: of(NORTH, whitedental, dentalTop), grill: of(NORTH, grill, grillTop), yellowrow: of(NORTH, yellowrow, yellowTop), bakery: of(NORTH, bakery, bakeryTop), bowglass: of(NORTH, bowglass, bowTop), longyellow: of(NORTH, longyellow, longYellowTop),
  woodribs: of(NORTH, woodribs, ribsTop), redrow: of(NORTH, redrow, redrowTop), redlong: of(NORTH, redlong, redlongTop), leaning: of(NORTH, leaning, leaningTop), partyrow: of(NORTH, partyrow, partyTop),
  lowterrace: of(PLANES, lowterrace, terraceTop), violetband: of(PLANES, violetband, violetTop), slabhouse: of(PLANES, slabhouse, slabTop), whiteportal: of(PLANES, portal, portalTop),
  skyplaza: of(SKY, skyplaza, skyTop), office21: of(SKY, office21, officeTop), porch21: of(SKY, porch21, porchTop), pinkrow: of(SKY, pinkrow, pinkTop), breadkiosk: of(SKY, breadkiosk, breadTop), greylow: of(SKY, greylow, greyLowTop), frametower: of(SKY, frametower, frameTowerTop), blueroof: of(SKY, blueroof, blueRoofTop), police: of(SKY, police, policeTop), yellowframe: of(SKY, yellowframe, hubTop), bluetools: of(SKY, bluetools, toolsTop),
  flaremarket: of(JABIDZE, flaremarket, flareTop), greenhall: of(JABIDZE, greenhall, greenTop), cornerpharmacy: of(JABIDZE, cornerpharmacy, pharmacyTop), cakeshop: of(JABIDZE, cakeshop, cakeTop), gasshop: of(JABIDZE, gasshop, shopTop), gascanopy: of(JABIDZE, gascanopy, canopyTop),
  bricktower: of(LAKE, bricktower, brickTowerTop), twogables: of(LAKE, twogables, gablesTop), glasshall: of(LAKE, glasshall, glassHallTop), framehouse: of(LAKE, framehouse, frameHouseTop), lakehotel: of(LAKE, lakehotel, hotelTop), carservice: of(LAKE, carservice, serviceTop),
  fuelroof: of(HILLS, fuelroof, fuelTop), oldhouse: of(HILLS, oldhouse, oldTop), carwash: of(HILLS, carwash, washTop), blackwhite: of(HILLS, blackwhite, flatsTop), cornerwhite: of(HILLS, cornerwhite, whiteCornerTop), stoneshop: of(HILLS, stoneshop, stoneTop), oilkiosk: of(HILLS, oilkiosk, oilTop), silvershed: of(HILLS, silvershed, silverTop), tyreshop: of(HILLS, tyreshop, tyreTop),
  ovenrow: of(HILLS, ovenrow, ovenTop), stallrow: of(HILLS, stallrow, stallTop), curtainhouse: of(HILLS, curtainhouse, curtainTop),
  courtyard: of(SOUTH, courtyard, courtTop), markethall: of(SOUTH, markethall, marketTop), greenshed: of(SOUTH, greenshed, greenShedTop), redpiers: of(SOUTH, redpiers, redPiersTop), fashionbay: of(SOUTH, fashionbay, fashionTop), stonerow: of(SOUTH, stonerow, stoneRowTop), bankrow: of(SOUTH, bankrow, bankRowTop), glasshead: of(SOUTH, glasshead, glassHeadTop), lantern: of(SOUTH, lantern, lanternTop), whitebow: of(SOUTH, whitebow, whiteBowTop),
  ...Object.fromEntries(Object.keys(TOWERS).map((f) => [f, of(SOUTH, creamtower(f), creamtowerTop(f))])), ...Object.fromEntries(Object.keys(WINGED).map((f) => [f, of(SOUTH, winged(f), wingedTop(f))])), stripeblock: of(SOUTH, stripeblock, stripeblockTop), loggiablock: of(SOUTH, loggiablock, loggiablockTop), rinkhouse: of(SOUTH, rinkhouse, rinkhouseTop),
  bowtower: of(SOUTH, bowtower, bowTowerTop), bowtower2: of(SOUTH, bowtower2, bowTower2Top), fuelcorner: of(SOUTH, fuelcorner, fuelCornerTop), fuelshop: of(SOUTH, fuelshop, fuelShopTop), redframes: of(SOUTH, redframes, redFramesTop),
  mintbar: of(SOUTH, mintbar, mintTop), partsrow: of(SOUTH, partsrow, partsTop), lionbank: of(SOUTH, lionbank, lionTop), ochreclinic: of(SOUTH, ochreclinic, ochreTop), cornerfuel: of(SOUTH, cornerfuel, cornerFuelTop),
  ...Object.fromEntries(Object.entries({ rosyhall, plankyhall, amberhall, numberhall, sixhalls }).map(([f, make]) => [f, of(SOUTH, make, hallTop)])),
  roundhouse: of(MARKET, roundhouse, houseTop), metrohall: of(MARKET, metrohall, hallTopAt, hallOpen), sheetway: of(MARKET, sheetway, wayTop, wayOpen), greenmall: of(MARKET, greenmall, greenMallTop), longstalls: of(MARKET, longstalls, longStallTop), greenstalls: of(MARKET, greenstalls, greenRowTop), awningrow: of(MARKET, awningrow, leanTop), widehouse: of(MARKET, widehouse, wideTop), foodhouse: of(MARKET, foodhouse, foodTop), drumroof: of(PARK, drumroof, pavilionTop),
  orangeframes: of(MARKET, orangeframes, amberFrameTop), zoorow: of(MARKET, zoorow, zoorowTop), karaoke: of(MARKET, karaoke, karaokeTop), browncube: of(MARKET, browncube, browncubeTop),
  theatre: of(SOUTH, theatre, theatreTop), roundTower: of(SOUTH, roundTower, roundTowerTop), tiledbow: of(SOUTH, tiledbow, tiledBowTop), solumhouse: of(UPPER, solumhouse, solumTop), solumgarage: of(UPPER, solumgarage, garageRoof),
  archangel: of(ANGEL, archangel, archangelTop), parish: of(ANGEL, parish, parishTop), blueglass: of(ANGEL, blueglass, blueTop),
  castle: of(FUN, castle, castleTop), yellowround: of(FUN, yellowround, roundHouseTop), bumpercars: of(FUN, bumpercars, bumpTop), photorow: of(FUN, photorow, photoTop), redband: of(FUN, redband, hallsTop),
  redterrace: of(NORTH, redterrace, redTerraceTop), petshop: of(NORTH, petshop, petTop), crestshops: of(CREST, crestshops, crestTop), vetclinic: of(CREST, vetclinic, vetTop),
  clinkermarket: of(TEMKA, clinkermarket, clinkerTop), tinroofshop: of(TEMKA, tinroofshop, tinTop), blockhouse: of(TEMKA, blockhouse, blockTop), redgarage: of(TEMKA, redgarage, garageTop), beigewall: of(TEMKA, beigewall, beigeTop),
  sheetterrace: of(CREST, sheetterrace, terraceRoof), overfloor: of(CREST, overfloor, overTop),
  yardshops: of(TEMKA, yardshops, yardTop), plotpharmacy: of(TEMKA, plotpharmacy, plotTop), slatpavilion: of(TEMKA, slatpavilion, slatTop), hexgarden: of(TEMKA, hexgarden, hexTop), garden101: of(TEMKA, garden101, TOP101), garden35: of(TEMKA, garden35, top35), ...Object.fromEntries(Object.entries(SCHOOLS).map(([f, q]) => [f, of(TEMKA, school(f), schoolTop(q))])), ...Object.fromEntries(Object.entries(HIPPED).map(([f, q]) => [f, of(TEMKA, hiphouse(f), hipTop(q))])), ...Object.fromEntries(Object.entries(KINDERS).map(([f, q]) => [f, of(TEMKA, kinder(f), kinderTop(q))])), muralbox: of(TEMKA, muralbox, muralTop),
  ...Object.fromEntries(Object.entries({ redhouse, slathouse, blockkiosk, finhall, tyrehut, sheds, leanhouse, brickhouse }).map(([f, make]) => [f, of(UPPER, make, TOPS[f])])) };
// Garden walls and the bakery on the upper street stand between houses of the map: they come with the house behind them.
/** Loose pieces, by the building they belong to: place on the board, turn, form and, where they reach further than the building, how far from their own place */
export const HUNG = {
  // the red pavilion before block 23 of the eighth microdistrict
  79864178: [[63.6, 680, 95, 0, of(HILLS, redpavilion), 24]],
  // boards of supermarkets over fronts made by rule
  1243550647: [[-481.586, -1721.26, 22.15, -0.4311, of(MARKET, stepboard), 8]], 22435624: [[112.002, -1358.028, 29.32, 0.5646, of(MARKET, libreboard), 8]], 1060260776: [[55.481, -1419.614, 27.12, 2.988, of(MARKET, sparboard), 8]],
  // home-made rooms in steel frames at the ends of old blocks
  836413575: [[-646.3, -1327.6, 41.3, -0.0454, of(TEMKA, end63), 30]], 836413577: [[-629.2, -1364.5, 37.6, -0.0544, of(TEMKA, end62), 30]], 836413569: [[-497.7, -1013.6, 49.4, 0.0165, of(TEMKA, end29), 30]],
  476042084: [[-408.3, -1053, 46.8, -1.5872, of(TEMKA, end26), 26]], 64963307: [[-287.1, 166.9, 92.4, 1.5783, of(TEMKA, end28), 28]],
  // a new house in the third microdistrict
  1342982880: [[-418.3, 150.7, 95, 1.6627, of(CREST, redportals, redportalsTop), 36]],
  // the street along the lake side
  1344880851: [[340, 1100, 100, 0, of(LAKE, lakewall), 36]], 1344880849: [[250, 1090, 100, 0, of(LAKE, blockfence), 32]],
  // Akhmeteli street
  1061630092: [[-475.1, -1367, 37, 0, of(MARKET, towerfins), 46]], 1061630093: [[-315.5, -1380.05, 33, 0, of(MARKET, glassfoot), 30]], 377885357: [[-361.4, -1374.05, 34, 0.0692, of(MARKET, limeboard), 30]], 377885353: [[-396.6, -1379.6, 35, 0, of(MARKET, pubgarden), 18]],
  // Vekua street between the 4th and the 7th microdistrict
  587716967: [[284, 545, 90, 0, of(HILLS, creamfence), 50]], 2529135: [[284, 700, 90, 0, of(HILLS, layerwall), 66]], 1342982779: [[284, 860, 90, 0, of(HILLS, bankboard), 18]], 1343570468: [[306, 722, 90, -Math.PI / 2, of(HILLS, ivywall), 32]],
  184259766: [[310, 570, 90, 0, of(HILLS, playbank), 73]], 1343570410: [[309, 608, 90, 0, of(HILLS, caryard), 20]], 127758204: [[345, 1045, 90, 0, of(HILLS, endgarden), 34]],
  // Ketskhoveli street
  1343594247: [[239.5, -148.2, 68, 0, of(HILLS, redblue), 40]], 1343585587: [[290, -60, 68, 0, of(HILLS, yardline), 74]],
  // both sides of the footbridge over Khizanishvili street, west pavement
  184345341: [[-133.3, -910, 44, Math.PI / 2, of(SKY, bridgefoot), 48], [-167.1, -851.05, 50.5, 0, of(TEMKA, stilts37), 24]], 184345339: [[-190.3, -811.1, 50.42, 0, of(TEMKA, stilts36), 16]],
  // the south end of Khizanishvili street
  1073295581: [[-137, -1424, 25, Math.PI / 2, of(SOUTH, fuelbits), 34]],
  1073317716: [[-138.2, -1681.6, 14, -2.053, of(SOUTH, autofront), 32], [-171.1, -1689.3, 17, 0, of(SOUTH, clinicyard), 70]], 1073373813: [[-125, -1640, 14, 0, of(SOUTH, malledge), 62]], 1073317720: [[-170, -1740, 10, 0, of(SOUTH, southcorner), 34]],
  1346061300: [[-118.6, -1414.9, 24, -Math.PI / 2, of(SOUTH, marketfronts), 72]], 1346065238: [[-130, -1580, 10, 0, of(SOUTH, southsigns), 170]], 1342983202: [[-207, -1736, 12, 1.1931, of(SOUTH, podium), 52], [-195, -1741, 10, 0, of(SOUTH, bluefuel), 34]],
  // the market street of the sixth microdistrict
  1343862653: [[112, -1162, 36, Math.PI, of(MARKET, southstalls), 66]], 1343856423: [[120, -1150, 38, 0, of(MARKET, northstalls), 58]],
  // the awning beside the self-service store of the third microdistrict
  292573627: [[188.6, -421.9, 60.5, Math.PI, of(MARKET, redawning), 8]],
  // Gldani park
  58415566: [[-140, 150, 84, 0, of(PARK, skatepark), 66], [-75, 140, 83, 0, of(PARK, parkeast), 62]], 184877842: [[-190, 125, 84, 0, of(PARK, parkwest), 82]],
  // schools
  74156612: [[-925, 440, 96, 0, of(PARK, school6), 40]],
  // the amusement park between the avenues
  1293354822: [[150, 270, 79, 0, of(ANGEL, angelyard), 48]],
  190556286: [[-35, -145, 66, 0, of(FUN, funwest), 60], [-5, -168, 66, 0, of(FUN, funmid), 44], [26, -135, 66, 0, of(FUN, funeast), 84], [-50, -212, 66, 0, of(FUN, grove), 64], [-3, -69, 66, 0, of(FUN, kartway), 22], [-21.6, -145.9, 66, 0, of(FUN, stalls), 14], [-44, -222, 66, 0, of(FUN, shopback), 34]],
  // Kurdadze street
  1342982935: [[-240.4, -143.6, 80, Math.PI, of(TEMKA, temkabread), 16]], 1342982933: [[-210.6, -145.2, 80, Math.PI, of(TEMKA, filmfence), 48]], 1342982930: [[-298.6, -143.2, 80, Math.PI, of(TEMKA, playyard), 56]],
  293014948: [[-378.4, -138.9, 80, Math.PI, of(TEMKA, slategarage), 14]], 293014466: [[-134.2, -147.2, 74, Math.PI, of(TEMKA, boardhut), 12], [-115.2, -184.4, 74.7, 1.582, of(SKY, endwall), 28], [-169.1, -185.1, 74.7, 0.013, of(SKY, longwall), 58], [-168.6, -205.2, 73, 0, of(SKY, whiteyard), 32]],
  // Moreti street
  1213785770: [[-405, 0, 80, 0, of(TEMKA, moretiwest), 48]], 1342982814: [[-395, 0, 80, 0, of(TEMKA, moretieast), 70]], 1342982816: [[-410, -105, 80, 0, of(TEMKA, moretisouth), 42], [-446, -116, 80, 0, of(CREST, towershops), 30]], 1342982810: [[-408, -136, 80, 0, of(TEMKA, redkiosk), 8]],
  // Khergiani street and the lane between the two
  1343499109: [[-460, -45, 80, 0, of(CREST, khergiwest), 114]], 1342982812: [[-462, -146, 80, 0, of(CREST, cheapmarket), 20]], 188511474: [[-448, -20, 80, 0, of(CREST, khergieast), 86]], 1213785769: [[-420, 41, 80, 0, of(CREST, khergilane), 54]],
  // the side street that climbs by the footbridge over Vekua street, and the way behind the row; day: only by day and in dry weather
  1075028634: [[0, -900, 44, 0, of(CREST, climb), 34]], 1075028632: [[0, -900, 44, 0, of(CREST, backs), 122], [0, -900, 44, 0, { ...of(CREST, goods), day: true }, 108]],
  // Jabidze street
  1343570512: [[640, 408.5, 100, 0, of(JABIDZE, clinicwall), 116]], 64941940: [[424, 404, 100, 0, of(JABIDZE, parkedge), 162]], 208561344: [[614, 412.6, 100, 0, of(JABIDZE, greyporch), 22]], 179238311: [[351.2, 412.6, 100, 0, of(JABIDZE, blockshops), 70]],
  142380848: [[328, 388.6, 100, Math.PI, of(JABIDZE, darkkiosk), 22]], 587716965: [[280, 400, 100, 0, of(JABIDZE, gasyard), 72], [263.6, 461.54, 0, -0.028, of(JABIDZE, banners), 26]],
  127758095: [[560, 1050, 100, 0, of(UPPER, screens), 62], [600, 1072.4, 100, 0, of(UPPER, lanesigns), 155]], 1343570518: [[717, 1067.4, 100, 0, of(UPPER, slabhut), 14]],
  1344882998: [[584.15, 1089, 99.62, 0.01, of(UPPER, gateshed)]], 1344883001: [[613, 1088.4, 99.35, 0, of(UPPER, gardenwall)]], 1038881820: [[633.6, 1088.5, 99.3, 0, of(UPPER, creamwall)]], 1038881821: [[650.7, 1087.9, 99.2, 0, of(UPPER, ownbakery)]] };
/** Pieces that belong to no building, in the order of HUNG: the road signs of the avenues, then the wall and fences on the bend of Khizanishvili street, the lawn and the street before the police building, the play grounds of the long park in the fifth microdistrict, the yards of two kindergartens, the new squares between the blocks */
export const LOOSE = [...SIGNS, [...WALL, SKY, blockwall, 100], [...KIOSK, SKY, guitarkiosk, 82], [...SPOT, SOUTH, metroisles, 26], ...STRIPS.map(([x, y, far], i) => [x, y, MARKET, planted(i), far]), [...LORRIES, SOUTH, containers, 48], [...LORRIES, TEMKA, washyard, 64], [-42, -465, TEMKA, hallyard, 34], [170, -1205, MARKET, openmarket, 78], [...VPARK, TEMKA, vpark, 96], [...PLAY, TEMKA, yard101, 32], [...SPOT35, TEMKA, yard35, 26], ...[...PLACES, ...LAKEPARK, ...ROOFWORDS].map(([x, y, make, far]) => [x, y, TEMKA, make, far]), ...Object.entries(LOTS).map(([n, { o, far }]) => [...o, TEMKA, lot(n), far]), [KERCHIEND[0], KERCHIEND[1], TEMKA, kerchisouth, KERCHIEND[2]], ...STRETCH.map(([o], i) => [o[0], o[1], TEMKA, northedge(i), o[2]]), [WALLS[0], WALLS[1], TEMKA, kerchiwalls, WALLS[2]], [STALLS[0], STALLS[1], TEMKA, kerchistalls, STALLS[2]], [MARYWALL[0], MARYWALL[1], TEMKA, marywall, MARYWALL[2]], [...YARD, SKY, policeyard, 72]].map(([x, y, page, make, far]) => [x, y, 0, 0, of(page, make), far]);
