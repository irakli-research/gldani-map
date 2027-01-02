"""Buildings with a model of their own (src/world/own.js): where they stand and the footprint the rest of the map sees.
A form without a SHAPE here keeps its footprint from OpenStreetMap. z: height of the model's zero, for models that span uneven ground."""
from pathlib import Path
import math

# osm way -> form, middle of the front (board metres), turn of the front, height, floors, year
# Finished blocks that the height data is too old for: floors as their developer gives them
BUILT = {1247791909: 12, 1343570509: 11}
# Apartment blocks that OpenStreetMap draws only as "building", so that the estimate from their neighbours took them for sheds. Floors after a resident
# (KNOWN) or from the satellite height, the roof with its stair houses and how far it leans off the footprint on satellite pictures.
BLOCKS = {292695074: 9, 292695076: 9, 58415566: 9, 63954761: 9, 64948363: 9, 64959540: 9, 292573628: 9, 292573640: 5, 292677722: 9, 293014461: 9, 293014465: 9, 377885349: 9, 377885350: 9, 377885361: 9, 377885362: 9,
          476042082: 9, 476042083: 16, 476042086: 16, 482731960: 5, 482731961: 5, 482731962: 5, 482731963: 5, 836413560: 9, 836413561: 9, 836413564: 9, 836413569: 9, 836413571: 9, 836413572: 9, 836413575: 9, 1061630094: 9, 1213808183: 9, 64941800: 16,
          1241141581: 11, 1342982880: 13, 74168491: 9, 1342982831: 11, 1343570513: 10, 1342262600: 12, 1222606914: 16, 1241987476: 10, 1344782687: 8, 1343862658: 11, 1351917867: 7, 64963299: 7, 1343856407: 8, 103: 17,
          1343585606: 10, 1343585608: 11, 106: 8, 1344782685: 13, 1343585605: 5,  # finished since the map was drawn (dated photographs of their building progress)
          293014943: 9, 293014955: 9, 292677729: 9, 293014457: 9,  # seen from an aeroplane, see FLOORS
          # a storey or two by the estimate, blocks on satellite pictures, see FLOORS
          1247791910: 12, 1334576196: 13, 880304569: 8, 1351917866: 8, 1351917865: 8, 1062295686: 7, 836413563: 8, 1073373827: 10, 1073373828: 5, 1342982832: 7, 1343856472: 10, 1213880793: 9, 476042085: 12, 1213808184: 12,
          1342983193: 13, 1213609613: 8, 64220094: 9, 64220095: 9,
          # three storeys by the estimate or one; found when every roof was measured by how far it leans off its footprint, see FLOORS
          293014458: 9, 291892350: 7, 64953025: 7, 79812743: 5, 63951669: 5, 1342982958: 8, 1222949317: 8, 1222949318: 8}
# Not a housing block, though the map or the estimate said so: a kindergarten of two storeys with its playground, low houses, sheds and shops
KIND = {1342982957: 1, 1342983167: 6, 1342982955: 0, 1243550631: 8, 1243550632: 8, 1222941793: 8, 1342262669: 8, 1351670782: 8, 190556271: 8, 1346220991: 8, 1222941787: 8, 1222949320: 7, 1243550647: 7, 1290564874: 7, 1290564873: 7, 293014459: 10, 1342982828: 3, 1343570452: 3, 74168653: 0,
        1243555448: 2, 1343525657: 2, 1343481683: 2, 480147873: 2, 1343499052: 2, 1343481615: 2, 1341905078: 2, 1342983005: 2, 1343499085: 2, 1343525663: 2, 1343481670: 2, 1343499159: 2, 1343481721: 7,
        1343513975: 10, 1344880941: 8, 58417456: 8, 58417499: 8, 1344880940: 8, 1213571358: 8, 1213571510: 8, 1343570511: 8, 1343570491: 8, 1342496844: 8, 1341905014: 7, 22435660: 7, 1073350046: 7, 1073350047: 7, 1343862653: 7, 1343862654: 7, 1343862655: 11, 1343862648: 7, 1343862649: 7, 1343862650: 7, 127758199: 4, 1213880789: 0, 1212682382: 5, 1342982884: 5, 3301155: 5, 3887389: 5, 1243550643: 0, 1222941796: 0, 1222941797: 0, 1073373825: 0, 1343585564: 0, 127758124: 0, 1336513869: 0}
KNOWN = {292695074, 292695076, 64941800}
# Still in building in December 2026 on the same photographs: storeys that stood and the height of the frame in metres
SITES = {1342982874: (12, 37.6), 1342982875: (12, 37.6), 64953814: (8, 26.2), 1239960545: (6, 21.0), 1061630106: (7, 23.0), 184922358: (4, 14.8), 1343862662: (7, 24.4), 1343862661: (2, 8.2),
         1343570510: (10, 30.5), 1334576194: (14, 43.5), 1334576195: (14, 43.5), 1344880873: (3, 9)}  # the second line on satellite pictures of October 2025
# Buildings that OpenStreetMap does not have yet, worked out from those photographs: a number of our own, outline (against the clock), kind, storeys, height
ADDED = [dict(id=101, ring=[(-910.5, -1285.7), (-922.3, -1275.5), (-947.7, -1307.7), (-935.9, -1317.9)], kind=12, floors=10, h=28.0),
         dict(id=102, ring=[(-858.2, -1262.4), (-831.5, -1262.4), (-831.5, -1238.4), (-858.2, -1238.4)], kind=12, floors=11, h=33.0),
         dict(id=103, ring=[(359, 63), (358, 82), (329.6, 81), (330, 61.8)], kind=1, floors=17, h=52.0),  # OpenStreetMap has it in one outline with the lower tower west of it, 1214014824
         # Jabidze street by the way into microdistrict 5: the two low wings of the tower 1344782685 and the lower, stepped part of 1343585608, each in one outline with the tower on the map
         dict(id=104, ring=[(693.5, 14.2), (681.4, 14.6), (681.1, 4.3), (693.4, 3.9)], kind=0, floors=3, h=11.4), dict(id=105, ring=[(712.4, 34.7), (698.7, 35), (698.7, 21.3), (712, 21)], kind=0, floors=3, h=11.4),
         dict(id=106, ring=[(621.4, 72.7), (607.7, 73.2), (608.4, 63.2), (614.7, 56.9), (621, 56.7)], kind=1, floors=8, h=25.5, md=9),
         dict(id=107, ring=[(8.1, -892.8), (12.6, -892.8), (12.6, -882), (8.1, -882)], kind=9, floors=1, h=4.8, md=6, num='77', st='ილია ვეკუას ქუჩა|Ilia Vekua Street'),  # the clinic for animals behind the painted wall by the footbridge over Vekua street, on photographs of June 2024 and December 2026; its depth is a guess
         dict(id=108, ring=[(365.8, -1194.4), (356.8, -1176.2), (345.5, -1181.8), (354.5, -1200)], kind=8, floors=1, h=6.0),  # workshop behind the lane off Khizanishvili street
         dict(id=109, ring=[(-858.6, 298), (-829.1, 303.5), (-831.8, 318), (-861.3, 312.5)], kind=10, floors=2, h=8.1),  # flat house of the training centre in the west
         dict(id=110, ring=[(183.2, -1387.7), (183.6, -1410.5), (195.3, -1399.1), (210.5, -1414.7), (213.6, -1412.6), (224.5, -1404), (228.3, -1398.4), (216, -1374.7), (206.9, -1379.8), (208.4, -1392.8)], kind=7, floors=2, h=12.8),  # white roof and glazed corner between the malls by the metro
         dict(id=112, ring=[(-774.2, -451.6), (-760.2, -448.7), (-763.5, -434.3), (-777.1, -437.3)], kind=2, floors=2, h=8.4),  # grey house on Kerchi street, on panoramas of August 2023 and satellite pictures
         dict(id=113, ring=[(-523.5, 222.3), (-514.3, 222.3), (-514.3, 236.3), (-523.5, 236.3)], kind=0, floors=1, h=4.4),  # house in the yard of school no. 132, new on the satellite pictures of 2026
         dict(id=111, ring=[(711.2, 635.2), (753.4, 636.5), (753.3, 641.9), (711.0, 640.6)], kind=3, floors=1, h=3.5, md=10)]  # garages along the yard side of the block 1343570509, on its developer's photograph
# small houses and sheds between the others (missing.txt)
def missing():
    for l in (Path(__file__).parent / 'missing.txt').read_text().splitlines():
        if l[0] != '#': n, k, m, c, *r = l.split(); c, form, F, h = c.split(':') if ':' in c else (c, None, 1, 3.1 if k == '2' else 3.4); yield dict(id=int(n), ring=[tuple(map(float, p.split(','))) for p in r], kind=int(k), md=int(m), floors=int(F), h=float(h), **({} if c == '-' else dict(roof=c)), **(dict(form=form) if form else {}))
ADDED += missing()
# Storeys counted on street photographs of June 2024 (KartaView), where the data said otherwise; with a second number: height in metres, worked out from two or more photographs
FLOORS = {1342983059: (2, 6.8), 1342982957: (8, 25.5),  # on an aerial news photograph of March 2025
          1341952890: (11, 36.5), 1341952889: (8, 27),  # on panoramas of August 2023
          1343481803: (2, 6.6), 1342983046: (1, 3.2), 1213880790: (14, 49), 1213880792: (10, 34), 1342982880: (14, 47.5), 1241987474: (12, 42), 1047831034: (16, 53.5), 1047831035: (18, 59.5), 1343856405: (11, 37.5),  # measured on photographs from the roof of a tower, autumn 2025
          1344881034: (2, 6.4), 1343516979: (2, 7.0), 1059584664: (2, 6.6), 587716965: (1, 4.9), 403834051: (2, 7.6), 188462634: (10, 37), 188462635: (16, 50), 293014466: (5, 23.7), 1343862647: (1, 3.2), 1343862648: (1, 3.0), 1343862649: (1, 3.1), 1343862650: (1, 3.4), 1343862652: (1, 2.5), 1343862651: (1, 2.2), 1343856423: (1, 3.2), 1213609611: (4, 13.6), 1073350049: (5, 17.2), 1342983202: (17, 54.4), 1073373812: (3, 13.2), 1073373813: (1, 5.7), 1073317720: (2, 9.3), 1342982816: (9, 28.5), 1342982812: (7, 25.2), 1342982814: (9, 28.2), 1342982815: (9, 28.2), 1342982881: (8, 25.6), 1343481659: (11, 40), 127758095: (9, 32.2), 64941982: (9, 32.4), 1344882995: (2, 6.8), 1073291700: 11, 190556207: 5, 74168491: (9, 30.0), 1342982831: (11, 36.0), 1343570513: (10, 32.0), 1342262600: (12, 36.5), 1222606914: (16, 50.0), 1073350048: (5, 18.8), 1073350050: (5, 20.0),
          # Jabidze street: nine storeys of 3 m and more, a kiosk that the map takes for a house of five
          179238311: (9, 31.0), 64951035: (9, 30.0), 64951041: (9, 30.0), 64941940: (9, 30.6), 79812498: (9, 30.6), 184342106: (9, 30.4), 208561344: (9, 31.0), 1343570512: (5, 17.2), 933972521: (9, 30.4), 142380848: (1, 3.6),
          74156612: (4, 13.6),  # school no. 6: four storeys on the photograph in the register of schools
          293014943: (9, 30), 293014955: (9, 30), 292677729: (9, 30), 293014457: (9, 30), 3888060: (2, 7.4),  # against the blocks around them on two photographs out of an aeroplane (James Emery, 4 May 2013, CC BY 2.0)
          # new houses, counted on dated photographs of their building progress
          1073373824: (12, 38), 1241987476: (10, 32), 1344782687: (8, 26), 1343862658: (11, 36), 1351917867: (7, 24.5), 64963299: (7, 23.5), 1343856407: (8, 26.5), 1343585558: (16, 48.5), 1344782683: (13, 41), 1344782682: (15, 47), 1214014824: (15, 46.5),
          1038902512: 2,  # behind the street along the lake side
          # measured on the satellite picture of June 2022 by the lean of the walls and by the shadow: blocks that were too low, low houses that were too high
          293014458: (9, 30.5), 291892350: (7, 26), 64953025: (7, 25.5), 79812743: (5, 20), 63951669: (5, 19.5), 
          190556229: (5, 22.5), 1213880789: (5, 16.5), 1241984437: (1, 4.2), 
          1342982958: (8, 28.5), 1222949317: (8, 28), 1222949318: (8, 28), 933972520: (2, 8.0), 1344782700: (2, 8.4), 1343585614: (2, 8.0),
          # microdistrict 5, counted by eye on street and satellite pictures: new blocks and houses that the map gave one or two storeys
          1343585606: (10, 32), 1343585608: (11, 35), 1344782685: (13, 42), 1343585605: (5, 18), 1344782686: (3, 11.4), 18438306: (2, 8.7), 106: (8, 25.5), 184912530: (2, 8.6), 1343585632: (2, 8.2), 1343585594: (3, 12.4), 1343585607: (2, 8), 1343585577: (1, 4), 1343585603: (1, 3.4),
          # Measured on satellite pictures of June 2022 and October 2025 (Esri World Imagery): the lean of the walls and the length of the shadow over the ground of this map,
          # both set by eighteen blocks whose height was known (three metres were added in December 2026, when those turned out to be higher, see height()). Good to about a storey in nine. First those that were too low here, then those that were too high
          1247791910: (12, 41.5), 1334576196: (13, 44.5), 880304569: (8, 28.5), 1351917866: (8, 28.5), 1351917865: (8, 28.5), 1062295686: (7, 27.5), 836413563: (8, 28), 1073373827: (10, 31.5), 1073373828: (5, 19), 1342982832: (7, 25.5),
          1343856472: (10, 35.5), 1213880793: (9, 32), 476042085: (12, 40.5), 1213808184: (12, 41.5), 1342983193: (13, 44.5), 1213609613: (8, 28), 64220094: (9, 30), 1343856471: (4, 14.5), 1343481648: (5, 18.5), 1071336227: (18, 60), 1222606911: (16, 53),
          64959615: (3, 10), 171202981: (4, 14), 171202982: (3, 12), 171202983: (3, 13), 171202978: (3, 13), 171203508: (3, 13), 171203506: (2, 10), 1244851417: (2, 8.5),
          64220095: (9, 30), 184342111: (9, 30), 1222606916: (12, 40.5), 1342983373: (8, 28), 1073373829: (10, 34.5), 1073373831: (10, 35.5), 292573640: (5, 19), 1212682382: (2, 8), 1243550639: (4, 12.5), 1243550643: (2, 7.5),
          1073373825: (3, 10), 127758124: (2, 7.5), 1336513869: (2, 7.5)}
# Lake shores that OpenStreetMap draws over the path beside them: from which corner to which, and the water's edge on satellite pictures between the two
SHORE = {'პატარა ტბა': ((-246.1, 860.8), (-436.2, 813.6), [(-272, 834.5), (-286, 820.5), (-297, 813.5), (-318, 812), (-345, 811.5), (-372, 812.5), (-400, 814), (-420, 814.5)])}

def storeys(way):
    """Storeys and, where it was worked out, the height in metres of a building in FLOORS"""
    f = FLOORS[way]; return f if isinstance(f, tuple) else (f, None)

def shore(name, ring):
    if name not in SHORE: return ring
    a, b, new = SHORE[name]; near = lambda p: min(range(len(ring)), key=lambda i: math.dist(ring[i], p)); i, j = near(a), near(b); ring = [*ring[i:], *ring[:i]]; return [ring[0], *([x, y] for x, y in new), *ring[(j - i) % len(ring):]]
# Facts on buildings at the south-eastern edge of the frame (edge.py), where the map says less than photographs do
SITE = lambda floors: dict(kind=12, floors=floors, src=7, info=dict(y0=2025, y1=2028, y_c='stated', project='gldani_inn', status='building'))  # what stood in the last photograph; more to come
EDGE = {587717099: dict(kind=7, floors=2, h=16.0, src=7), 1071336223: dict(kind=7, floors=1, h=6.6, src=7), 1073373811: dict(kind=7, floors=2, h=10.6, src=7), 1073373812: dict(kind=7, floors=3, h=10.2, src=7),
        79880116: dict(kind=7, floors=2, h=9.6, src=7), 878894508: dict(kind=7, floors=6, h=20.5, src=7), 1064558561: dict(kind=7, floors=9, h=33.0, src=7), 1064558560: dict(kind=7, floors=1, h=4.8, src=7),
        1064553116: dict(kind=11, floors=1, h=6.6, src=7), 1346027563: dict(kind=11, floors=1, h=7.6, src=7), 1531870236: SITE(23), 1531870237: SITE(28), 1531870238: SITE(22),
        # halls and shops of the market on Nozadze street
        1062295684: dict(kind=7), 1062295685: dict(kind=7), 1062295686: dict(kind=7, floors=2, h=8.5), 1062295687: dict(kind=7, floors=2, h=9.5), 1062295688: dict(kind=7, floors=2, h=9.5), 1062295689: dict(kind=7, floors=2, h=8.5),
        1062295690: dict(kind=7), 1351917867: dict(kind=7, floors=4)}
SPAN = dict(x=-6.0, y=-384.2, a=0.0, z=59.8)                                    # the building that crosses both avenues: three parts, one set of axes (src/bridge/form.js)
ROW = dict(x=-40.0, y=-1500.0, a=0.0, z=20.0)
WHITE = dict(x=-133.4, y=-1247.2, a=1.5708, z=34.5, src=7)                    # the white building opposite the shopping centre Eurasia: two parts, one set of axes (src/rows/white.js)
LOMISI = dict(x=-100.45, y=-315.55, a=-1.0555, z=63.5)  # the church beside Khizanishvili street and its bell tower share one set of axes (src/solo/church.js)
OWN = {1066991207: dict(form='drumroof', x=-133.7, y=110.8, a=0, z=83.4, h=3.7, floors=1),  # round pavilion in the park, after aerial photographs
       # the amusement park, after an aerial photograph: the castle, the round house, the hall for bumper cars
       190556296: dict(form='castle', x=17.6, y=-59.8, a=-.5166, z=69, h=11.2, floors=2), 190556241: dict(form='yellowround', x=-11.5, y=-152.8, a=0, z=66, h=5.3, floors=1), 190556232: dict(form='bumpercars', x=42.7, y=-95.3, a=-.4783, z=67.4, h=4.9, floors=1),
       # two shop buildings across Vekua street from its gate, after street photographs
       1061630098: dict(form='roundTower', x=-849.9, y=-1310.4, a=-1.0107, z=38, h=54.3, floors=16),  # tower with round corners by the metro
       1247791909: dict(form='tiledbow', x=273.1, y=-1275.4, a=.4572, z=22, h=40.9, floors=12, src=7),  # block round a courtyard on Nozadze street
       200270878: dict(form='theatre', x=-350.8, y=-1469.1, a=0, z=31, h=11.7, floors=3),  # Akhmeteli theatre
       # the bend of Khizanishvili street, after street photographs: a tower on a glass foot, the coffee house beside it
       1342982960: dict(form='frametower', x=-74.5, y=-111.2, a=1.5708, z=73, h=26.5, floors=8, src=7), 1342982959: dict(form='blueroof', x=-80.1, y=-126.1, a=1.189, z=72, h=7.3, floors=2, src=7),
       533144885: dict(form='police', x=40, y=5, a=0, z=75, h=10.6, floors=2, src=7),  # the police building on its lawn
       184269591: dict(form='hexgarden', x=385.6, y=250, a=0, z=78.6, h=9.6, floors=2, src=7),  # kindergarten no. 205, a round hall with three wings of six-sided rooms, after satellite pictures
       1342982884: dict(form='garden101', x=-335.7, y=127.4, a=0, z=90, h=7.3, floors=2, src=7), 1213609612: dict(form='garden35', x=465.6, y=-908.4, a=0, z=45, h=8.4, floors=2, src=7),  # kindergartens no. 101 and no. 35, after news photographs of their openings in 2021 and 2016
       18429982: dict(form='twinA', x=-423.7, y=-691.5, a=-0.0019, z=58.4, h=9.9, floors=2, src=2), 18429981: dict(form='twinB', x=-352.9, y=-36.4, a=1.5634, z=85.8, h=8.9, floors=2, src=2), 18429977: dict(form='twinC', x=-306.1, y=298.7, a=1.5727, z=94, h=8.5, floors=2, src=2),  # fifteen kindergartens of one design, two houses and two low passages (src/rows/kinders.js)
       18429980: dict(form='twinD', x=-216.0, y=12.2, a=1.567, z=84.5, h=8.5, floors=2, src=2), 18429979: dict(form='twinE', x=-293.2, y=-599.6, a=-0.0115, z=58.4, h=9.8, floors=2, src=2), 3893264: dict(form='twinF', x=-302.1, y=-267.2, a=1.5778, z=73.6, h=10.1, floors=2, src=2),
       18429974: dict(form='twinG', x=-34.4, y=871.1, a=1.5746, z=100.6, h=8.2, floors=2, src=2), 3301155: dict(form='twinH', x=1.1, y=465.9, a=1.5631, z=90.1, h=9.9, floors=2, src=2), 17174925: dict(form='twinI', x=542, y=-838.9, a=1.5803, z=45.3, h=8.6, floors=2, src=2),
       3887389: dict(form='twinJ', x=206.1, y=-596.3, a=1.5745, z=52.8, h=8.5, floors=2, src=2), 3889135: dict(form='twinK', x=348.9, y=-510.0, a=1.591, z=55.3, h=8.3, floors=2, src=2), 3888945: dict(form='twinL', x=475.1, y=-224.9, a=1.5965, z=63, h=9.0, floors=2, src=2),
       3876491: dict(form='twinM', x=705.6, y=571.9, a=1.5689, z=80.6, h=11.2, floors=2, src=2), 18437938: dict(form='twinN', x=617.9, y=817.1, a=1.5766, z=91, h=8.7, floors=2, src=2), 18438305: dict(form='twinO', x=329.8, y=-21.2, a=0.0074, z=69.9, h=7.9, floors=2, src=2),
       79864207: dict(form='bluehips', x=-129.8, y=647.8, a=-0.0111, z=103.5, h=10.6, floors=2, src=7), 79812739: dict(form='brickhips', x=-856.2, y=-354.0, a=0.1581, z=72.7, h=13.8, floors=3, src=7),
       184259818: dict(form='school132', x=-498.0, y=268.5, a=0.0028, z=97.1, h=18.2, floors=4, src=7), 184340090: dict(form='school167', x=-630.8, y=-730.4, a=0.0000, z=64.4, h=18.0, floors=4, src=7), 184914282: dict(form='school177', x=725.9, y=-78.9, a=1.5472, z=58.1, h=18.0, floors=4, src=7),  # schools: a main house of four storeys, a lower house, a passage (src/rows/schoolhouses.js)
       188512814: dict(form='school115', x=-396.7, y=475.8, a=-0.0014, z=103.1, h=16.8, floors=4, src=7), 188566145: dict(form='school191', x=799.2, y=231.2, a=-0.0056, z=70.8, h=16.4, floors=4, src=7), 291902974: dict(form='school39', x=547.7, y=-733.3, a=-0.0014, z=47.5, h=17.3, floors=4, src=7),
       1062628560: dict(form='school79', x=525.8, y=-1080.7, a=-0.0323, z=27.1, h=16.8, floors=4, src=7), 102845348: dict(form='school160', x=-670.4, y=-1066.2, a=-0.0180, z=49.1, h=17.7, floors=4, src=7), 51876198: dict(form='school136', x=-442.6, y=-1256.8, a=-0.0233, z=37.6, h=15.9, floors=4, src=7),
       1247772398: dict(form='school136w', x=-477.6, y=-1241.4, a=-0.0397, z=39.6, h=16.1, floors=4, src=7), 127758199: dict(form='school8m', x=-122.1, y=795.4, a=-0.0029, z=102.0, h=14.7, floors=3, src=7), 127758175: dict(form='schoolwhite', x=676.4, y=981.7, a=1.5720, z=96.6, h=16.1, floors=4, src=7), 3889134: dict(form='school173', x=600.1, y=-486.5, a=0.0149, z=52.7, h=19.4, floors=4, src=7),
       208569378: dict(form='blueglass', x=178.8, y=311, a=-.0629, z=80, h=7.9, floors=2),
       174965339: dict(form='archangel', x=168.43, y=263.68, a=.5236, z=79, h=14.9, floors=1), 190556313: dict(form='parish', x=150, y=270, a=0, z=79, h=5.9, floors=1),  # church of the Holy Archangels, after photographs of the parish
       184342105: dict(form='photorow', x=82.5, y=-118, a=-.0157, z=67, h=5.7, floors=1), 184340089: dict(form='redband', x=101.6, y=-120.3, a=-.0157, z=67, h=7, floors=2),
       1344868311: dict(form='aframe', x=855.9, y=779.4, a=-.1466, h=9.0, floors=2, year=2026),
       187776667: dict(SPAN, form='dkd', h=18.8, floors=3, src=7, name=['დკდ-ბრიჯი', 'DKD-Bridge']), 187776659: dict(SPAN, form='dkdwest', h=18.8, floors=3, src=7, name=['დკდ-ბრიჯი', 'DKD-Bridge']),
       1344868314: dict(form='shed', x=829.45, y=761.9, a=.0328, z=85.6, h=3.4, floors=1, src=7),  # a tin shed, after a photograph
       1343570518: dict(form='shell', x=650.0, y=1015.95, a=.0091, z=98.7, h=7.0, floors=2, src=6),  # two bare storeys, unfinished, lived in: described by a resident
       # by the metro: the mall and the row north of it, one set of axes (src/mall), heights above z after street photographs
       **{way: dict(ROW, form=form, h=h, floors=floors, src=7) for way, form, h, floors in (
           (587717099, 'mall', 15.0, 2), (1071336223, 'annex', 7.1, 1), (1073373811, 'store', 10.2, 2), (79880116, 'restaurant', 12.7, 2), (1064553116, 'discA', 10.9, 1), (1346027563, 'discB', 12.3, 1),
           (1064558560, 'shops', 9.0, 1), (1064558561, 'tall', 37.1, 9), (878894508, 'drum', 24.3, 6), (64218542, 'mega', 24.4, 4), (187777191, 'megawest', 24.4, 3))},  # the last two: sandstone at the metro, after a photograph
       1343882037: dict(form='hall', x=198.8, y=1057.9, a=0.0, z=100.28, h=19.3, floors=3, src=7),  # the Public Service Hall: axes and heights after two photographs and its shadow in a satellite picture (src/hall)
       352513657: dict(form='market', x=63.6, y=99.8, a=-.4999, z=72.75, h=10.9, floors=1, src=7),  # shopping centre with Carrefour (src/vekua): outline of the map data, heights and roof after four photographs and a satellite picture
       471661781: dict(form='college', x=152.4, y=178.7, a=1.0829, z=77.9, h=14.5, floors=2, src=7), 184272570: dict(form='pool', x=226.1, y=140.9, a=-1.6298, z=74.6, h=11.2, floors=2, src=7),  # the college behind it, the swimming pool across the street
       # behind the bridge building (src/rows/bridgeyard.js): the restaurant round its court, the shed beside it, the market hall
       79880121: dict(form='sporthall', x=-431, y=-1469.5, a=0, z=29, h=22.7, floors=3, src=7),  # the handball school, after satellite pictures (src/rows/sporthall.js)
       292573642: dict(form='universam', x=155.6, y=-418, a=0, z=60.4, h=5.5, floors=1, src=7),  # self-service store by the park of microdistrict III, after a photograph from a tower roof (src/rows/universam.js)
       # large buildings after satellite pictures (src/rows/bigroofs.js)
       2529134: dict(form='servicehouse', x=-67, y=-891, a=0, z=42.4, h=18, floors=3, src=7), 2529135: dict(form='courthouse', x=247.4, y=690.9, a=0, z=90, h=18.4, floors=4, src=7), 190556290: dict(form='longhall', x=-42, y=-465, a=0, z=61, h=8.4, floors=2, src=7), 878896618: dict(form='palehall', x=-195, y=-1622, a=0, z=22.4, h=8.7, floors=2, src=7),
       # works and institutes on Kerchi street, after satellite pictures (src/rows/kerchi.js)
       63951663: dict(form='liftedhall', x=-918.8, y=-1109.6, a=-0.4124, z=61.2, h=14.1, floors=2, src=7), 63954662: dict(form='bandworks', x=-876.4, y=-804.3, a=-0.4189, z=67.4, h=13.9, floors=2, src=7),
       63954664: dict(form='bandhouse', x=-898.4, y=-855.9, a=-0.4014, z=67.6, h=19.2, floors=5, src=7), 63954650: dict(form='towerends', x=-791.4, y=-894.7, a=1.1519, z=66, h=14.2, floors=4, src=7),
       63954668: dict(form='slopeworks', x=-1000, y=-1077.3, a=-0.3997, z=58.8, h=14.4, floors=3, src=7), 1222949316: dict(form='yardsheds', x=-900, y=-550, a=-0.2199, z=67.6, h=6.9, floors=1, src=7),
       # clinics, shop, sports house, workshops and hangars, after satellite pictures (src/rows/largehouses.js)
       190556251: dict(form='shopwest', x=-88, y=-819, a=0, z=43.6, h=9.1, floors=2, src=7), 1211300097: dict(form='clinicnorth', x=-42, y=-822, a=0, z=43.2, h=14.8, floors=4, src=7), 190556277: dict(form='clinicsouth', x=-43.5, y=-977.5, a=0, z=38.4, h=16.6, floors=4, src=7),
       74156620: dict(form='westlong', x=-836.3, y=418.6, a=0.185, z=95, h=11.1, floors=3, src=7), 79882087: dict(form='westshops', x=-747.6, y=-1729.6, a=-0.1134, z=21, h=9.5, floors=1, src=7), 1073373822: dict(form='rinkhouse', x=-304.5, y=-1599.9, a=0.1127, z=23.8, h=20, floors=5, src=7),
       1222941799: dict(form='hangarred', x=-907.7, y=-914, a=1.2427, z=67, h=7.2, floors=1, src=7), 1222941801: dict(form='hangarwhite', x=-886.8, y=-913.8, a=1.2305, z=67.8, h=7.2, floors=1, src=7),
       # car wash and kiosk on the lot by the long hall, after a photograph from a tower roof (src/rows/washlot.js)
       # the covered market by the metro, the canopy beside it, the house with green roofs, the rows of stalls east of them; tall: height of one step of a row that runs down a slope
       # works, workshops and the training centre in the west (src/rows/workyards.js), the deserted floor and the white roof between the market halls (yardbits.js)
       1222606915: dict(form='desertedfloor', x=-810, y=-1416.4, a=0.5781, z=37, h=4.3, floors=1, src=7), 187777189: dict(form='lanewhite', x=-80, y=-1420, a=0, z=26, h=8.3, floors=1, src=7),
       1213571358: dict(form='lanerow', x=330, y=-1210, a=0, z=23, h=9.0, floors=1, src=7, tall=5.2), 108: dict(form='laneshop', x=356, y=-1188, a=0, z=25, h=6.4, floors=1, src=7), 1213571510: dict(form='lanehall', x=380, y=-1200, a=0, z=24, h=6.0, floors=1, src=7, tall=5.2), 64941204: dict(form='sunhall', x=780, y=485, a=0, z=77, h=10.0, floors=2, src=7),
       1343570511: dict(form='suncold', x=778, y=565, a=0, z=78.4, h=8.1, floors=1, src=7, tall=7), 1343570491: dict(form='longgarages', x=808, y=490, a=0, z=76.5, h=5.8, floors=1, src=7, tall=4.4), 58417456: dict(form='farmlong', x=-405, y=1455, a=0, z=120.8, h=6.1, floors=1, src=7, tall=5.2),
       58417499: dict(form='farmhall', x=-255, y=1470, a=0, z=114, h=7.7, floors=1, src=7, tall=6), 1344880941: dict(form='farmwhite', x=-242, y=1450, a=0, z=114, h=7.3, floors=1, src=7, tall=5.6), 1341905014: dict(form='westmart', x=-973, y=775, a=0, z=103.6, h=8.0, floors=2, src=7),
       1342496844: dict(form='autoworks', x=-895, y=-1702, a=0, z=26.3, h=6.6, floors=1, src=7), 1343513975: dict(form='whitehall', x=-808, y=330, a=0, z=92.5, h=7.5, floors=1, src=7), 480147879: dict(form='redhips', x=-894.1, y=364.9, a=0.2098, z=95.4, h=14.1, floors=3, src=7),
       74156621: dict(form='oldlong', x=-863.1, y=271.2, a=1.7365, z=92.2, h=9.8, floors=2, src=7), 109: dict(form='flathouse', x=-858.6, y=298, a=0.1843, z=92.2, h=8.1, floors=2, src=7), 1073373843: dict(form='southhall', x=-618.1, y=-1608.5, a=-0.1021, z=25, h=5.0, floors=1, src=7),
       1344880940: dict(form='solarfive', x=-274.5, y=1469.8, a=0.7104, z=113.6, h=8.3, floors=2, src=7),
       # its north half (src/rows/kerchinorth.js)
       1241987475: dict(form='redchapel', x=182, y=-727, a=0, z=51.2, h=11.8, floors=1, src=7), 291892367: dict(form='framehall', x=250, y=-702, a=0, z=51.4, h=5.5, floors=1, src=7),
       1243550642: dict(form='roundvilla', x=-510, y=-1697, a=0, z=20.2, h=7.7, floors=2, src=7), 1243550641: dict(form='tinvilla', x=-521, y=-1692, a=0, z=20.5, h=5.6, floors=1, src=7), 1243550640: dict(form='redvilla', x=-510, y=-1678, a=0, z=21.3, h=9.9, floors=2, src=7),  # after an aerial photograph of 2023: src/rows/fromair.js
       1343516982: dict(form='ribshop', x=-976, y=705, a=0, z=103.1, h=3.6, floors=1, src=7), 1059584662: dict(form='pinkgable', x=-970, y=694, a=0, z=103, h=6.9, floors=1, src=7),
       1343481845: dict(form='quoinhouse', x=-806, y=-256, a=0, z=74.7, h=6.7, floors=2, src=7), 1343514071: dict(form='bandmarket', x=-834, y=-120, a=0, z=79.5, h=4.4, floors=1, src=7), 1343514083: dict(form='archhouse', x=-839, y=-35, a=0, z=82.1, h=9, floors=2, src=7), 769695713: dict(form='bakeryhouse', x=-847, y=13, a=0, z=83.6, h=8.3, floors=2, src=7),
       1341952883: dict(form='darkmarket', x=-866, y=100, a=0, z=86, h=4.7, floors=1, src=7), 1343514080: dict(form='humphouse', x=-905, y=64, a=0, z=83.9, h=7.6, floors=2, src=7), 1343513979: dict(form='garagegable', x=-924, y=160, a=0, z=85.6, h=6.5, floors=1, src=7), 1343513980: dict(form='beigethree', x=-911, y=141, a=0, z=85.7, h=9.9, floors=3, src=7),
       1343514032: dict(form='redgable', x=-858, y=67, a=0, z=85, h=9.1, floors=2, src=7), 1341905025: dict(form='tilecafe', x=-934, y=331, a=0, z=93, h=4.7, floors=1, src=7), 1341905080: dict(form='fourarches', x=-961, y=396, a=0, z=93.8, h=9.5, floors=2, src=7), 1341905028: dict(form='guardhouse', x=-943, y=389, a=0, z=94.8, h=2.9, floors=1, src=7),
       1341905038: dict(form='greencafe', x=-966, y=499, a=0, z=96.6, h=4.4, floors=1, src=7), 1342983014: dict(form='brickhip', x=-849, y=-247, a=0, z=75.3, h=8, floors=2, src=7), 1342983021: dict(form='ochrelong', x=-845, y=-224, a=0, z=76, h=7, floors=2, src=7), 1342982989: dict(form='rosehouse', x=-848, y=-213, a=0, z=76.4, h=6.6, floors=2, src=7),
       1343514086: dict(form='blockframe', x=-888, y=-80, a=0, z=81.1, h=6.6, floors=2, src=7), 1342983019: dict(form='rustcorner', x=-832, y=-275, a=0, z=74.3, h=3.2, floors=1, src=7), 1343514058: dict(form='lilaclow', x=-845, y=-79, a=0, z=80.9, h=5.1, floors=1, src=7), 1343514056: dict(form='lilacnext', x=-845, y=-69, a=0, z=81.2, h=4.1, floors=1, src=7),
       1343514017: dict(form='duskcorner', x=-875, y=149, a=0, z=87.5, h=3.3, floors=1, src=7), 1343514021: dict(form='greengate', x=-871, y=136, a=0, z=87, h=3.2, floors=1, src=7), 1343514035: dict(form='yellowgable', x=-860, y=84, a=0, z=85.6, h=8, floors=2, src=7), 1343481704: dict(form='orangegable', x=-779, y=-272, a=0, z=74.6, h=9.2, floors=2, src=7),
       1343481876: dict(form='sandgable', x=-803, y=-225, a=0, z=75.6, h=8.3, floors=1, src=7), 1343513993: dict(form='tilehip', x=-900, y=-2, a=0, z=82.6, h=7.2, floors=1, src=7), 1343517057: dict(form='rustgable', x=-937, y=511, a=0, z=98.5, h=6.7, floors=1, src=7), 1059502106: dict(form='greyhip', x=-938, y=532, a=0, z=98.6, h=5.9, floors=1, src=7),
       1343517054: dict(form='stonelow', x=-939, y=494, a=0, z=97.8, h=3.6, floors=1, src=7), 1235: dict(form='clothesshed', x=-881, y=197, a=0, z=88.9, h=2.9, floors=1, src=7),
       # both sides of Kerchi street, after panoramas of August 2023 (src/rows/kerchiside.js)
       1342983037: dict(form='slatshops', x=-751, y=-794, a=0, z=66.9, h=4.2, floors=1, src=7), 1222949297: dict(form='roundend', x=-778, y=-746, a=0, z=68.1, h=25.4, floors=7, src=7), 1342983047: dict(form='timbershop', x=-714, y=-885, a=0, z=61.2, h=4.2, floors=1, src=7),
       1343481726: dict(form='washhouse', x=-752, y=-563, a=0, z=71.6, h=10.7, floors=3, src=7), 1343481739: dict(form='pilasterhouse', x=-762, y=-517, a=0, z=71, h=7.3, floors=2, src=7), 1343481727: dict(form='greenshop', x=-762, y=-504, a=0, z=71.1, h=3.8, floors=1, src=7),
       112: dict(form='portalhouse', x=-768, y=-443, a=0, z=71.7, h=8.4, floors=2, src=7), 1343481722: dict(form='slatflats', x=-778, y=-395, a=0, z=71.8, h=10.6, floors=3, src=7), 1343481715: dict(form='whiteshed', x=-779, y=-354, a=0, z=72.6, h=4.4, floors=1, src=7),
       # middle-sized houses, the corners by the metro, the church of St Mary: src/rows/midhouses.js and cornerhouses.js
       1342982807: dict(form='fithall', x=-61, y=-518, a=0, z=54, h=6.7, floors=2, src=7), 1342982808: dict(form='bridgehall', x=-76, y=-560, a=0, z=52.4, h=6.5, floors=2, src=7), 190556271: dict(form='darkworks', x=-82, y=-725, a=0, z=46.7, h=4.3, floors=1, src=7),
       1342982954: dict(form='palecourt', x=-238, y=-469, a=0, z=63.7, h=4.4, floors=1, src=7), 293014459: dict(form='municipal', x=-182, y=-396, a=0, z=64.2, h=6.5, floors=2, src=7), 190556329: dict(form='treeside', x=-86, y=-975, a=0, z=39.9, h=6.4, floors=2, src=7),
       1066980481: dict(form='hipshop', x=-45, y=-1017, a=0, z=37.8, h=5.2, floors=1, src=7), 1342982801: dict(form='redpub', x=-36, y=-930, a=0, z=42, h=4.8, floors=1, src=7), 1222949320: dict(form='chemistrow', x=-770, y=-683, a=0, z=69.2, h=7.4, floors=2, src=7),
       1222941787: dict(form='slattedsheds', x=-968, y=-1065, a=0, z=61.8, h=4.7, floors=1, src=7), 1073295582: dict(form='shadeshops', x=-195, y=-1415, a=0, z=30.4, h=4.6, floors=1, src=7), 1344882950: dict(form='whiteschool', x=790, y=1480, a=0, z=106.3, h=11.8, floors=3, src=7),
       1222941779: dict(form='policehouse', x=-767, y=-1012, a=0, z=59.1, h=15.9, floors=4, src=7), 1290564874: dict(form='greywing', x=-954, y=-1636, a=0, z=30.1, h=6.7, floors=2, src=7), 1243550631: dict(form='carhall', x=-830, y=-1714, a=0, z=25, h=6.6, floors=1, src=7),
       1243550632: dict(form='whitelong', x=-845, y=-1749, a=0, z=24.8, h=5.4, floors=1, src=7), 74159530: dict(form='avenuerow', x=-805, y=-1734, a=0, z=24.1, h=3.7, floors=1, src=7), 1243550647: dict(form='duostore', x=-480, y=-1708, a=0, z=19.2, h=6.0, floors=1, src=7),
       376975516: dict(form='shoprow', x=-703, y=-1397, a=0, z=35.6, h=4.4, floors=1, src=7), 1222941793: dict(form='whiteworks', x=-935, y=-758, a=0, z=63.8, h=6.1, floors=1, src=7), 1342262669: dict(form='sandhall', x=-934, y=-784, a=0, z=63.8, h=6.1, floors=1, src=7),
       79814164: dict(form='greypatch', x=-978, y=-948, a=0, z=62.3, h=6, floors=2, src=7), 1222941796: dict(form='stripsheds', x=-911, y=-848, a=0, z=66.3, h=4.4, floors=1, src=7), 1222941808: dict(form='dimyard', x=-845, y=-955, a=0, z=66.2, h=4.3, floors=1, src=7), 1060260776: dict(form='archfront', x=54, y=-1430, a=0, z=22.8, h=13.1, floors=1, src=7),
       190556206: dict(form='checkhouse', x=-89, y=-1011, a=0, z=38.6, h=17.1, floors=1, src=7), 587716966: dict(form='avenueshops', x=204, y=440, a=0, z=83.6, h=8.3, floors=2, src=7), 587716964: dict(form='palepair', x=205, y=485, a=0, z=84.8, h=4.9, floors=1, src=7),
       79812501: dict(form='darksquare', x=221, y=587, a=0, z=87.7, h=7.5, floors=2, src=7), 291903454: dict(form='whitesquare', x=220, y=619, a=0, z=88.6, h=7.6, floors=2, src=7), 1343585544: dict(form='hippool', x=191, y=90, a=0, z=73.1, h=6.0, floors=1, src=7),
       1343585564: dict(form='flatshade', x=229, y=-22, a=0, z=70.5, h=4.5, floors=1, src=7), 1344782690: dict(form='whiteannex', x=751, y=11.5, a=0, z=62.9, h=3.9, floors=1, src=7), 1213572538: dict(form='brickline', x=833, y=-846, a=0, z=32, h=7.5, floors=2, src=7),
       1351670782: dict(form='glosshall', x=812, y=-852, a=0, z=31.2, h=7.8, floors=2, src=7), 58417498: dict(form='farmstripe', x=-490, y=1424, a=0, z=121.4, h=4.7, floors=1, src=7), 1344880869: dict(form='palegable', x=-104, y=1330, a=0, z=115.5, h=6.4, floors=1, src=7),
       184922360: dict(form='ovenhouse', x=145, y=372, a=0, z=83, h=5.4, floors=1, src=7), 1342982828: dict(form='shadegarages', x=-158, y=24, a=0, z=84.9, h=2.8, floors=1, src=7), 1343570452: dict(form='yardgarages', x=508, y=471, a=0, z=85, h=2.8, floors=1, src=7),
       1342982769: dict(form='whitecorner', x=-434, y=321, a=0, z=98.7, h=3.3, floors=1, src=7), 1342982891: dict(form='redend', x=-271, y=67, a=0, z=87.1, h=4.0, floors=1, src=7),
       1342983107: dict(form='patchwork', x=-528, y=-1058, a=0, z=49.1, h=4.0, floors=1, src=7), 74168653: dict(form='flatpair', x=-474, y=81, a=0, z=92.9, h=6.5, floors=2, src=7), 1343570468: dict(form='twohuts', x=329, y=714, a=0, z=95.2, h=3.8, floors=1, src=7),
       1243555448: dict(form='redhip', x=-987, y=-1274, a=0, z=44.8, h=9.0, floors=2, src=7), 1343525657: dict(form='orangehip', x=-685, y=1052, a=0, z=102.4, h=8.9, floors=2, src=7), 1343481683: dict(form='threeroofs', x=-528, y=-590, a=0, z=69.4, h=5.2, floors=1, src=7),
       480147873: dict(form='roadhip', x=-879, y=232, a=0, z=89.9, h=8.4, floors=2, src=7), 1343481721: dict(form='leaderhouse', x=-781, y=-374, a=0, z=72.2, h=12.9, floors=2, src=7), 1343499052: dict(form='ringhouse', x=-590, y=162, a=0, z=93.3, h=8.4, floors=2, src=7),
       1343481615: dict(form='twinhips', x=-528, y=-198, a=0, z=78.3, h=8.2, floors=2, src=7), 1341905078: dict(form='longhips', x=-981, y=470, a=0, z=93.6, h=8.0, floors=2, src=7), 1342983005: dict(form='whitecross', x=-971, y=-199, a=0, z=73.3, h=7.7, floors=2, src=7),
       1343499085: dict(form='bluehip', x=-563, y=-30, a=0, z=83.6, h=8.3, floors=2, src=7), 1343525663: dict(form='hedgehip', x=-681, y=1008, a=0, z=101.5, h=8.3, floors=2, src=7), 1343481670: dict(form='splithip', x=-483, y=-471, a=0, z=73.3, h=5.6, floors=1, src=7),
       1343499159: dict(form='halfgable', x=-491, y=24, a=0, z=88.8, h=8.1, floors=2, src=7), 1342262670: dict(form='gardenhouse', x=-986, y=-955, a=0, z=62.3, h=3.6, floors=1, src=7), 190581281: dict(form='newchurch', x=221, y=944, a=0, z=95.6, h=12.4, floors=1, src=7),
       1346220991: dict(form='ribhall', x=-780, y=1797, a=0, z=151.7, h=10.2, floors=1, src=7), 878897609: dict(form='pitchrow', x=45, y=-1756, a=0, z=13.2, h=6.4, floors=2, src=7), 1061630097: dict(form='longwhite', x=-756, y=-1212, a=0, z=49.3, h=7.9, floors=2, src=7),
       1073373830: dict(form='greygable', x=-646, y=-1597, a=0, z=26.2, h=10.1, floors=3, src=7), 1222606909: dict(form='dormerschool', x=-984, y=-1601, a=0, z=31.9, h=12.2, floors=3, src=7), 1343499031: dict(form='bareslab', x=-699, y=239, a=0, z=91.2, h=3.5, floors=1, src=7),
       1056696295: dict(form='happyshop', x=-17, y=-1517, a=0, z=21.2, h=5.5, floors=1, src=7), 190556275: dict(form='northbar', x=-49, y=-1054, a=0, z=36.4, h=11.3, floors=3, src=7), 1290564873: dict(form='bendcorner', x=-981, y=-1634, a=0, z=30.2, h=7.7, floors=2, src=7),
       1222606910: dict(form='roadwedge', x=-930, y=-1590, a=0, z=31.6, h=5.7, floors=1, src=7), 1252007319: dict(form='orangewedge', x=-717, y=-783, a=0, z=65.9, h=8.3, floors=2, src=7), 1062295690: dict(form='skyhouse', x=197, y=-1412, a=0, z=21.5, h=14.5, floors=3, src=7),
       1062295685: dict(form='bendpools', x=206, y=-1360, a=0, z=21.5, h=9.2, floors=2, src=7), 1062295684: dict(form='turfmall', x=196, y=-1376, a=0, z=21.6, h=17.8, floors=4, src=7), 110: dict(form='glasscorner', x=205, y=-1395, a=0, z=21.6, h=12.9, floors=2, src=7),
       878894509: dict(form='roundcorner', x=30, y=-1425, a=0, z=23.5, h=14.5, floors=3, src=7), 1073373834: dict(form='marychurch', x=-550.8, y=-1478.3, a=0.5819, z=30.3, h=33.2, floors=1, src=7), 1342983167: dict(form='marygate', x=-543.58, y=-1431.42, a=3.1219, z=32.3, h=19.2, floors=1, src=7), 74165192: dict(form='long25', x=-385, y=-1118, a=0, z=43.2, h=8.8, floors=2, src=7),
       22435660: dict(form='metrohall', x=0, y=-1340, a=0, z=28, h=6.8, floors=1, src=7), 1343862655: dict(form='sheetway', x=0, y=-1340, a=0, z=28, h=4.9, floors=1, src=7), 22435624: dict(form='greenmall', x=78.2, y=-1354, a=0.7444, z=25.6, h=11.4, floors=3, src=7),
       1073350047: dict(form='longstalls', x=120, y=-1260, a=0, z=30, h=10.2, floors=1, tall=3.4, src=7), 1343862653: dict(form='greenstalls', x=137, y=-1197, a=0, z=33.4, h=6.2, floors=1, tall=3.3, src=7), 1343862654: dict(form='awningrow', x=117, y=-1295, a=0, z=28.4, h=12.2, floors=1, tall=3.5, src=7), 1073350046: dict(form='widehouse', x=141, y=-1280, a=0, z=26.6, h=9.9, floors=3, src=7),
       1342982784: dict(form='washsouth', x=-105.1, y=-463.4, a=0, z=57.6, h=5, floors=1, src=7), 1342982783: dict(form='washnorth', x=-101.9, y=-450.9, a=0, z=58.2, h=5, floors=1, src=7), 1344369891: dict(form='washhut', x=-98.8, y=-476.8, a=0, z=56.6, h=3.7, floors=1, src=7),
       1343594184: dict(form='bluevault', x=127.4, y=-380.2, a=0, z=61, h=3.65, floors=1, src=7),  # barrel roof in the same park
       1343882023: dict(form='courtyard', x=-40, y=-340, a=0, z=60.2, h=6.5, floors=2, src=7), 1342982798: dict(form='greenshed', x=-45, y=-338, a=0, z=60.9, h=4.2, floors=1, src=7), 187776663: dict(form='markethall', x=-74, y=-346, a=0, z=62, h=3.4, floors=1, src=7),
       190556245: dict(LOMISI, form='church', h=13.9, floors=1, src=7), 1343882024: dict(LOMISI, form='belfry', h=20.4, floors=1, src=7),
       459007199: dict(form='gldanimall', x=-91.5, y=-1326.1, a=3.1176, z=30.5, h=26.1, floors=4, src=7),  # Gldani Mall: outline of the map data, heights after street photographs (src/solo/gldanimall.js)
       190556309: dict(form='eurasia', x=-65.6, y=-1252.9, a=3.14159, z=33.4, h=17.7, floors=4, src=7),  # Eurasia: outline of the map data, heights after three street photographs whose cameras were worked out (src/solo/eurasia.js)
       1073291673: dict(form='ramp', x=-115.7, y=-1297.95, a=0.0, z=31.45, h=3.3, floors=1, src=7), 1073291677: dict(form='louvre', x=-114.4, y=-1302.1, a=-1.5708, z=31.3, h=2.6, floors=1, src=7),  # way out of the car park under the mall, slatted hut beside it
       # west side of Khizanishvili street opposite the malls (src/rows): outlines of the map data, fronts measured on street photographs whose cameras were worked out
       1073291694: dict(WHITE, form='whitesouth', h=12.0, floors=3), 1073291695: dict(WHITE, form='whitenorth', h=16.2, floors=4),
       # z: 30 or 35 m and what the heights of the cameras were off the ground of the map there, so that doors stand on the pavement
       **{way: dict(form=form, x=x, y=y, a=1.5708, z={'pawnhouse': 30.3, 'brownhouse': 30.2, 'longhouse': 30.15}.get(form, 30.0), h=h, floors=floors, src=7) for way, form, x, y, h, floors in (
           (377885358, 'pawnhouse', -137.3, -1273.3, 11.0, 2), (1346061301, 'brownhouse', -139.7, -1297.3, 9.1, 2), (1073291697, 'longhouse', -137.3, -1335.4, 9.8, 2), (1073291696, 'salons', -137.4, -1359.0, 8.6, 2), (377885363, 'branch', -138.4, -1381.0, 5.6, 2))},
       **{way: dict(form=form, x=x, y=y, a=a, z=35.45 if y < -1155 else 35.0, h=h, floors=floors, src=7) for way, form, x, y, a, h, floors in (
           (377885351, 'corner', -133.2, -1181.3, 1.5708, 10.9, 3), (1073291691, 'purple', -143.8, -1162.7, 3.1416, 9.2, 2), (1073291692, 'orange', -154.4, -1161.0, 3.1416, 7.3, 1), (1346061302, 'lowshop', -134.0, -1191.7, 1.5708, 3.7, 1),
           (1342983122, 'onehall', -133.5, -1124.7, 1.5708, 13.8, 2), (1066980485, 'oneround', -133.5, -1141.3, 1.5708, 7.2, 1), (1342983121, 'stripes', -139.3, -1098.7, 1.5708, 17.4, 4), (1342983115, 'oldshed', -135.7, -1080.1, 1.5708, 8.9, 1))},
       # east side of Vekua street; z: what the heights of the cameras were off the ground of the map there, so that every shop stands on its pavement
       **{way: dict(form=form, x=x, y=y, a=-1.5708, z=z, h=h, floors=floors, src=7) for way, form, x, y, z, h, floors in (
           (1073350070, 'bowcorner', -6.0, -1164.5, 31.3, 15.8, 4), (1073350069, 'dentist', -6.0, -1175.2, 31.45, 12.8, 3), (1073350068, 'burnt', -6.1, -1185.0, 31.5, 16.4, 3), (1073350067, 'blackfront', -5.3, -1202.5, 31.4, 11.7, 2), (1073350051, 'bays', -5.3, -1225.9, 31.0, 12.3, 3),
           (1073350052, 'lowshops', -5.2, -1275.0, 30.5, 7.1, 2), (1073350053, 'tealcorner', -4.9, -1295.5, 30.25, 7.8, 2), (1073350054, 'bentrow', -4.1, -1303.7, 30.0, 7.3, 2), (1073350055, 'clinic', -1.8, -1338.6, 29.85, 5.8, 2))},
       # the same side north of the crossing by Gldani Plaza
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (1075028623, 'whitedental', -4.7, -1134.3, -1.5708, 30.95, 12.7, 2), (1075028641, 'grill', -1.5, -1148.6, 0, 30.95, 7.2, 1), (1075028624, 'yellowrow', -4.7, -1123.3, -1.5708, 30.8, 11, 2), (1075028625, 'bakery', -4.7, -1106.9, -1.5708, 30.5, 12.7, 2),
           (1075028628, 'bowglass', -3.7, -1093, -1.5708, 30.3, 15.6, 3), (1075028629, 'longyellow', -3.6, -1059.7, -1.5708, 30.1, 12.8, 2), (1075028630, 'woodribs', -2.9, -1024, -1.5708, 29.9, 16.8, 2), (1075028631, 'redrow', -3.9, -996.7, -1.5708, 30.25, 16.8, 2),
           (1075028632, 'redlong', -3.6, -940.8, -1.5708, 30.7, 17.9, 2), (1075028633, 'leaning', -3.3, -929.4, -1.5708, 30.85, 18.3, 2), (1075028634, 'partyrow', -3.2, -913.5, -1.5708, 30.85, 18.3, 2))},
       # west side of the same street
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (1075028642, 'plaza', -66.9, -1125.1, 0, 30.7, 25.7, 5), (1346027560, 'loggias', -20.8, -1071.2, 1.5708, 29.95, 25.1, 4),
           (190556274, 'cornershop', -48.1, -1273.6, 0, 30.65, 8.3, 2), (1073291662, 'whiterow', -25.6, -1268.9, 1.5708, 30.95, 7.3, 2), (1346027561, 'diamondrow', -25.4, -1249.4, 1.5708, 31.15, 8.4, 2),
           (58426266, 'gymhouse', -107.3, -1245.8, 0, 31.0, 16.4, 4), (1073291686, 'cafes', -30.7, -1207.9, 1.5708, 31.3, 9.7, 1), (190556328, 'glassrow', -29.6, -1189.2, 1.5708, 31.1, 10.4, 1))},
       # the shops behind the triangular island by the crossing at the metro (src/rows/isletrow.js)
       1073350056: dict(form='glasspass', x=7.7, y=-1359.3, a=-0.7959, z=30, h=6.4, floors=2, src=7), 1073350057: dict(form='longboard', x=12.4, y=-1364.1, a=-0.8071, z=30, h=5.4, floors=2, src=7),
       1073350058: dict(form='bluecorner', x=16.9, y=-1368.8, a=-0.7770, z=30, h=5.1, floors=2, src=7), 1073350059: dict(form='dormers', x=33.9, y=-1373, a=0, z=30, h=8.9, floors=2, src=7),
       # the start of Vekua street, west side: white corner shop, row between piers of travertine, glass front, eight-cornered tower (src/rows/pillarrow.js)
       1071332744: dict(form='whitebow', x=-96.9, y=-1523.4, a=0, z=20, h=12.9, floors=3, src=7), 1071332746: dict(form='redpiers', x=-71.2, y=-1510, a=1.1556, z=20, h=12.0, floors=2, src=7),
       1071332747: dict(form='fashionbay', x=-58.9, y=-1482.1, a=1.1738, z=20, h=13.1, floors=2, src=7), 1071332748: dict(form='stonerow', x=-49.3, y=-1459.2, a=1.1586, z=20, h=13, floors=2, src=7),
       1071332751: dict(form='bankrow', x=-36.9, y=-1429.1, a=1.1951, z=20, h=13.5, floors=2, src=7), 187777187: dict(form='glasshead', x=-29.8, y=-1411.1, a=1.2736, z=20, h=16.2, floors=2, src=7),
       1071332753: dict(form='lantern', x=-31, y=-1371.3, a=0, z=20, h=32.4, floors=6, src=7),
       # the supermarket in the yellow frame and the shop for tools south of the bridge building (src/rows/khizshops.js)
       1342982809: dict(form='yellowframe', x=-106.5, y=-506.4, a=-1.5708, z=60, h=4.4, floors=2, src=7), 1344369892: dict(form='bluetools', x=-128.5, y=-419.3, a=1.5708, z=60, h=8.8, floors=2, src=7),
       # Khizanishvili street, west side by the footbridge (src/rows/bridgerow.js)
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=1, src=7) for way, form, x, y, a, z, h in (
           (1344369877, 'pinkrow', -132.75, -953.75, 1.5398, 43, 4), (1344369878, 'breadkiosk', -133.8, -927.8, 1.543, 43.5, 3.4), (1344369880, 'greylow', -131.5, -859.2, 1.5493, 45.6, 5.4))},
       # Khizanishvili street, east side across from the market street
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (1066980478, 'lowterrace', -109.6, -1096.9, -1.5899, 30.0, 13, 1), (1066980479, 'violetband', -110.1, -1124.3, -1.5921, 30.15, 15.2, 2), (1073291684, 'slabhouse', -101.4, -1143.9, -1.577, 29.4, 23.6, 4), (1066980480, 'skyplaza', -108.5, -1043.4, -1.5914, 29.25, 22.3, 2), (1066980483, 'office21', -114.3, -981.9, -1.5469, 29.27, 31.8, 6), (1066980482, 'porch21', -113.9, -1009.2, -1.5466, 29.25, 20.2, 2),
           (1073291685, 'whiteportal', -111.7, -1195.8, -1.5708, 30.3, 10.6, 1))},
       # the upper street of the seventh microdistrict (src/rows/upper.js); z: 100 less what the heights of the cameras were off the ground of the map there
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (1344882996, 'redhouse', 567.6, 1088.85, .01, 99.62, 9.2, 2), (1344882999, 'slathouse', 602.0, 1089.1, -.019, 99.55, 9.2, 2), (1344887414, 'blockkiosk', 674.6, 1089.4, .01, 99.15, 3.9, 1), (1344887404, 'finhall', 682.2, 1091.8, .035, 99.1, 5.4, 1),
           (1344887405, 'tyrehut', 702.6, 1090.3, .06, 99.07, 4.7, 1), (1344887412, 'sheds', 718.3, 1088.8, .02, 99.05, 5.5, 1), (1344887408, 'leanhouse', 741.2, 1088.9, .1309, 99.03, 9.3, 2), (1344868268, 'brickhouse', 796.2, 1085.8, -2.664, 96.0, 16, 4))},
       # Jabidze street (src/rows/jabidze.js, src/rows/greenhall.js); z: the height of the map at which their own heights begin
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (587716963, 'flaremarket', 200, 365.4, -.0102, 81, 6.9, 1), (1342982789, 'greenhall', 272, 424, 1.5708, 82.4, 6.9, 1), (1342982774, 'cornerpharmacy', 311.5, 413, -.0135, 82.8, 8.4, 2), (1343570488, 'cakeshop', 754, 409.7, .0378, 76, 4.2, 1),
           (1342982786, 'gasshop', 267, 481.8, 3.1236, 84, 3.95, 1), (1342982785, 'gascanopy', 254.4, 488.4, -.0075, 84.3, 5.6, 1))},
       # the end of Vekua street and the street along the lake side (src/rows/lakeroad.js); heights are those of the map
       **{way: dict(form=form, x=x, y=y, a=a, z=100, h=h, floors=floors, src=7) for way, form, x, y, a, h, floors in (
           (1344880850, 'bricktower', 283.9, 1090.7, -.0199, 24.7, 7), (1344880851, 'twogables', 328.7, 1098.9, .034, 16.2, 3), (1344880852, 'glasshall', 346.3, 1100.2, 0, 11.1, 2),
           (1344880849, 'framehouse', 250.8, 1093.2, .0926, 12.1, 3), (1038881791, 'lakehotel', 185.1, 1112.3, .0875, 12.4, 2), (151984052, 'carservice', 184.0, 1091.3, .0423, 9.2, 2))},
       # Vekua street between the 4th and the 7th microdistrict (src/rows/hillside.js, src/rows/hilleast.js); heights are those of the map
       **{way: dict(form=form, x=x, y=y, a=a, z=90, h=h, floors=floors, src=7) for way, form, x, y, a, h, floors in (
           (587716968, 'fuelroof', 246, 537, 0, 3.1, 1), (291903387, 'oldhouse', 278, 562, 1.5708, 14.9, 5), (1342982778, 'carwash', 248.6, 836.3, 0, 11.5, 1), (1343570473, 'blackwhite', 305.7, 906.7, -1.5708, 19.4, 4),
           (1343570471, 'cornerwhite', 306.9, 811.5, -1.5708, 11.4, 3), (1343570472, 'stoneshop', 313.3, 951.5, -1.5708, 15.1, 2), (1345760214, 'oilkiosk', 321.2, 987.3, -1.5708, 12.4, 1), (1343570470, 'silvershed', 311.5, 773, -1.5708, 7.8, 1), (1343570467, 'tyreshop', 305.9, 707.6, -1.5708, 6.1, 1))},
       # Ketskhoveli street by its crossing in the 4th microdistrict (src/rows/kets.js)
       **{way: dict(form=form, x=x, y=y, a=a, z=68, h=h, floors=floors, src=7) for way, form, x, y, a, h, floors in (
           (1343594247, 'ovenrow', 283.5, -146.5, 3.14159, 4.8, 1), (1343594246, 'stallrow', 194.6, -149, 3.14159, 5.6, 1), (1343585587, 'curtainhouse', 297.1, -130.3, 0, 7.5, 2))},
       # Kurdadze street in the 4th microdistrict (src/rows/temka.js)
       **{way: dict(form=form, x=x, y=y, a=3.14159, z=z, h=h, floors=1, src=7) for way, form, x, y, z, h in (
           (1342982935, 'yardshops', -251, -144.8, 80, 5.0), (1342982934, 'plotpharmacy', -193.5, -146.3, 76, 6.6), (1342982929, 'slatpavilion', -330.9, -147.6, 80, 6.6), (1342982930, 'muralbox', -293.2, -143.7, 80, 5.6))},
       # by the footbridge over Vekua street: the red house beside the painted wall (src/rows/redterrace.js), the pavilion at the crest of the side street (src/rows/crest.js), the clinic for animals behind the wall (src/rows/vetclinic.js)
       **{way: dict(form=form, x=x, y=y, a=a, z=44, h=h, floors=1, src=7) for way, form, x, y, a, h in ((1345232960, 'redterrace', 3.6, -870.2, -1.5708, 5.7), (1345232961, 'crestshops', 23.4, -909.5, 3.0534, 5.8))},
       1213848261: dict(form='petshop', x=-1.75, y=-844.5, a=-1.5708, z=44, h=7.9, floors=2, src=7),  # the white house north of the red one (src/rows/petshop.js)
       107: dict(form='vetclinic', x=8.1, y=-882, a=-1.5708, z=44, h=4.75, floors=1, src=7, name=['ვეტ-ექსპრესი', 'Vet Express']),
       # Moreti and Khergiani streets in the 4th microdistrict (src/rows/moreti.js, khergiani.js)
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (1213785770, 'clinkermarket', -404, 6.7, 1.5708, 89, 8, 2), (1213785771, 'tinroofshop', -405.6, -7.9, 1.5708, 88, 5.4, 1), (1213785772, 'blockhouse', -406.5, -17.4, 1.5708, 88, 12, 3),
           (1342982813, 'redgarage', -406.5, -56.6, 1.5708, 85, 3.7, 1), (1342982810, 'beigewall', -407.8, -134, 3.14159, 82, 5, 1),
           (1343499112, 'sheetterrace', -469.7, -139.9, 1.3983, 80, 7.8, 2), (1343499109, 'overfloor', -459, -41.3, 1.5708, 84, 7, 2))},
       # Akhmeteli street (src/rows/akhmeteli.js), after panoramas of August 2023
       **{way: dict(form=form, x=x, y=y, a=0, z=z, h=h, floors=floors, src=7) for way, form, x, y, z, h, floors in (
           (1241140818, 'orangeframes', -598.9, -1435.4, 32, 30.8, 8), (1241146697, 'zoorow', -609.6, -1377.1, 35.5, 4, 1), (1061630091, 'karaoke', -420.7, -1377, 35, 9.8, 2), (1241140823, 'browncube', -479.8, -1423.3, 33, 8.4, 2))},
       # the estate behind the Akhmeteli Theatre (src/rows/estate.js), after panoramas of August 2023
       **{way: dict(form=form, x=x, y=y, a=0, z=z, h=h, floors=floors, src=7) for way, form, x, y, z, h, floors in (
           (1073373817, 'creamtower1', -328, -1549, 26.5, 49.4, 15), (1073373818, 'creamtower2', -353, -1516, 27.6, 49.7, 15), (1073373819, 'creamtower3', -319, -1484, 29.6, 49.3, 15),
           (1071336225, 'olivewings1', -325, -1624, 22.2, 37.8, 12), (1071336226, 'olivewings2', -369, -1648, 21, 37.8, 12), (1071336224, 'creamwings', -249, -1625, 22.9, 55.7, 17),
           (1073373815, 'stripeblock', -288, -1675, 19, 49.8, 15), (698780982, 'loggiablock', -385.5, -1582.7, 24, 46.7, 14))},
       # the south end of Khizanishvili street (src/rows/southtowers.js, southwest.js, southeast.js)
       **{way: dict(form=form, x=x, y=y, a=a, z=z, h=h, floors=floors, src=7) for way, form, x, y, a, z, h, floors in (
           (292052830, 'roundhouse', 25.6, -1189.8, 0, 34, 31.9, 9), (1075028636, 'foodhouse', 13.2, -1146.1, 0, 35, 16.7, 4),
           (1073296878, 'bowtower', -140.5, -1484.2, 1.5708, 25, 46.4, 12), (1073296879, 'bowtower2', -140.9, -1523, 1.5708, 25, 58.8, 15),
           (1073295583, 'fuelcorner', -137, -1424, 1.5708, 25, 14.4, 1), (1073295584, 'fuelshop', -140, -1412.9, 3.14159, 25, 8.7, 1), (1073291700, 'redframes', -140.8, -1449, 1.5708, 25, 39.4, 11),
           (1073296880, 'mintbar', -139.9, -1569.8, 1.5708, 20, 13, 2), (1073296881, 'partsrow', -137.9, -1608.7, 1.6233, 18, 9.2, 1), (1073296890, 'lionbank', -161.5, -1669, 1.2734, 15, 15, 2), (878896619, 'ochreclinic', -170.8, -1689.3, 1.1744, 17, 8.1, 1),
           (1346061296, 'rosyhall', -118.9, -1440.5, -1.5708, 24, 12.9, 2), (1346061298, 'plankyhall', -118.9, -1446.55, -1.5708, 24, 12.9, 2), (1346061295, 'amberhall', -118.9, -1452.95, -1.5708, 24, 12.9, 2), (1346061294, 'numberhall', -118.9, -1459.15, -1.5708, 24, 12.9, 2),
           (187777188, 'sixhalls', -119, -1465.45, -1.5708, 24, 12.9, 2), (229352828, 'cornerfuel', -123, -1561, 0, 20, 11, 1))},
       1343570509: dict(form='solumhouse', x=710.28, y=640.7, a=.031, z=83, h=36.8, floors=11, src=7, tall=35.1, name=['სოლუმ გლდანი 1', 'Solum Gldani 1']), 111: dict(form='solumgarage', x=710.28, y=640.7, a=.031, z=83, h=4.3, floors=1, src=7),  # src/rows/solum.js
       1154861741: dict(SPAN, form='dkdramp', h=9.4, floors=1, src=7, name=['დკდ-ბრიჯის პანდუსი', 'DKD-Bridge ramp'])}
# Outlines drawn anew, with as many corners as the map has: OpenStreetMap traced this one on its roof, which leans away from the foot in a satellite picture (src/hall/form.js, PLAN)
# playgrounds of the map data that stood in the wrong place and have a model of their own (src/rows/gparkeast.js)
PLAY = [(-169.9, 110.7), (3.1, -155.3)]
FRAMES = [[(-408.3, -1052.8), (-415.6, -1052.8), (-415.6, -1060), (-408.4, -1060)], [(-287.2, 166.5), (-276.5, 166.5), (-276.5, 181), (-287.2, 181)], [(-650.5, -1327.6), (-631.5, -1328.1), (-632, -1337.5), (-651, -1337)],
          [(-630, -1364.5), (-613.5, -1365.3), (-614, -1374), (-630, -1373)], [(-498.5, -1013.6), (-485, -1013.4), (-485, -1024), (-498.5, -1024)]]  # ground under the home-made rooms at the ends of blocks (src/rows/blockends.js): no tree there
RING = {836413575: [(-646.3, -1327.6), (-635.3, -1328.1), (-634, -1297.8), (-645, -1297.3)], 836413577: [(-629.2, -1364.5), (-614.5, -1365.3), (-612.7, -1335.2), (-627.5, -1334.4)], 836413569: [(-497.7, -1013.6), (-485.6, -1013.4), (-486.1, -980.3), (-498.2, -980.5)],  # blocks 63, 62 and 29 without the home-made rooms at their south ends (src/rows/blockends.js)
        1342982812: [(-468.5, -173), (-451.5, -174), (-436.9, -142.4), (-455.3, -131.4), (-471.5, -166)],  # longer to the south since 2023, on satellite pictures
        74165192: [(-419.4, -1108), (-419.4, -1136.1), (-403.6, -1136), (-403.6, -1122.6), (-358.5, -1122.4), (-358.5, -1102.6), (-411.9, -1102.6), (-411.9, -1108.1)],  # the long house 25B in the second microdistrict
        1073373834: [(-550.4, -1479.4), (-527.1, -1464.0), (-537.0, -1449.0), (-560.3, -1464.3)], 1342983167: [(-543.6, -1431.4), (-554.1, -1431.2), (-554.2, -1436.3), (-543.7, -1436.5)],  # church of St Mary and its gate house
        1341905038: [(-967.6, 489.9), (-961.9, 491), (-965, 507.1), (-970.6, 506)],  # one café with 1341905039
        1342983019: [(-833.6, -287.5), (-826.9, -285.4), (-828.5, -274.6), (-830.8, -263.7), (-837.5, -265.8), (-835.2, -276.6)],  # one with 1342982992, as their roof
        1343481803: [(-777.8, -419.8), (-764.4, -416.6), (-766.3, -408.2), (-779.4, -411.2)],  # one house with 1343481842
        1342982955: [(-155, -238), (-146.4, -238), (-146.4, -234.5), (-143.6, -234.5), (-143.6, -224), (-148, -224), (-148, -233.6), (-155, -233.6)],  # the roofs over its yard are gone: satellite picture of October 2025
        # a house in the west that has grown to twice its length: satellite picture of October 2025
        1343499022: [(-688.8, 261), (-670.9, 263.1), (-673.4, 283), (-675.6, 300.9), (-684, 299.8), (-691.4, 298.6)],
        # a new block on Mirakishvili street and the unfinished frame beside it: OpenStreetMap has both six metres too far west (satellite pictures of 2020 to 2025, a drone photograph with a known place)
        1343570509: [(710.3, 640.7), (753.2, 642.0), (752.8, 657.5), (709.8, 656.1)], 1343570510: [(755.0, 642.2), (790.1, 642.9), (790.4, 629.8), (808.2, 630.2), (807.9, 644.8), (805.1, 644.8), (804.8, 659.3), (754.7, 658.3)],
        # the block by 111 in microdistrict IV, which the map calls a building site: finished on an aerial news photograph of March 2025, its foot after satellite pictures of 2022 to 2026 from four sides
        1342982957: [(-413.8, -380.7), (-422, -386.6), (-421, -397), (-420.5, -406.5), (-402, -406.5)],
        # the covered market by the metro without the passage south of it, the canopy beside it, the long row of stalls with the gap where a tree stands: satellite pictures of 2025
        # works and workshops: outlines after satellite pictures of 2025 (src/rows/workyards.js)
        1243550632: [(-850.1, -1727.1), (-852.1, -1771), (-839.1, -1771.6), (-837.1, -1727.7)], 1351670782: [(823.1, -839), (803.6, -837.3), (801, -866), (820.5, -867.7)],
        1342982807: [(-51.9, -497.9), (-70.5, -497.9), (-70.5, -536.6), (-51.9, -536.6)], 1342982808: [(-86.3, -579.6), (-76, -579.6), (-65, -579.6), (-65, -568.6), (-54.7, -568.6), (-54.7, -561.8), (-65, -561.4), (-86.3, -561)],
        1060260776: [(43.3, -1417.9), (41.1, -1432.1), (40.6, -1446.8), (47.6, -1447.8), (48.9, -1438.3), (65, -1440.6), (66, -1433.5), (67.6, -1421.4)],
        1342983005: [(-986.6, -217.2), (-981.2, -217.75), (-979.4, -200.15), (-972.5, -198.7), (-966, -197.5), (-960, -196.4), (-962.3, -184), (-973.5, -186), (-984.3, -188), (-984.8, -199.6)],
        878897609: [(16.9, -1764.3), (45, -1759.5), (73, -1754.7), (70.7, -1741.4), (60, -1743.2), (61.3, -1751), (16, -1758.8)],
        190556271: [(-85.6, -702.6), (-85.8, -708.9), (-90.5, -709), (-90.8, -717), (-88.4, -717.1), (-89.4, -744.5), (-89.6, -749), (-75.2, -749.6), (-75.4, -744.9), (-74.9, -729.1), (-72.5, -729.2), (-71.9, -717.1), (-73.8, -717.6), (-73.5, -709.6), (-72.4, -708.8), (-72.2, -701.8), (-78.7, -701.6), (-82, -702.2)],
        1222941808: [(-844.0, -963.7), (-853.2, -963.4), (-853.5, -971.8), (-831.2, -971.0), (-831.2, -963.0), (-832.6, -963.0), (-832.0, -945.4), (-837.9, -945.2), (-837.6, -939.4), (-845.0, -939.0), (-845.3, -944.4), (-843.4, -944.5)],
        1213572538: [(832.7, -820.0), (831.1, -833.1), (829.5, -846.2), (826.2, -872.3), (834.4, -873.3), (837.7, -847.2), (840.9, -821.0)],
        1342982769: [(-422.3, 313.4), (-421.7, 320.4), (-435.2, 321.5), (-435.0, 331.3), (-443.6, 331.5), (-443.9, 315.0)],
        1343570468: [(322.5, 701.3), (334.3, 701.3), (332.6, 724.1), (322.5, 724.1)],
        1343481683: [(-538.2, -585.3), (-540.9, -596.0), (-528.9, -599.0), (-527.6, -593.8), (-519.2, -595.8), (-513.7, -582.2), (-527.3, -578.8), (-529.5, -587.5)],
        480147873: [(-874.1, 218.7), (-875.7, 223.2), (-872.5, 224.3), (-873.7, 227.7), (-866.0, 230.5), (-871.1, 245.0), (-878.8, 242.2), (-879.2, 243.2), (-891.8, 238.7), (-885.1, 219.9), (-882.3, 220.9), (-880.7, 216.3)],
        1222949320: [(-773.0, -700.8), (-772.4, -700.7), (-771.0, -709.8), (-759.2, -708.0), (-760.6, -698.9), (-761.1, -699.0), (-762.9, -687.6), (-761.9, -687.5), (-767.0, -654.4), (-780.8, -656.5), (-775.7, -689.6), (-774.7, -689.5)],
        1344880869: [(-95.0, 1316.7), (-92.4, 1331.9), (-96.8, 1332.6), (-95.2, 1341.6), (-112.5, 1344.5), (-114.6, 1332.2), (-116.7, 1319.9)],
        1222941787: [(-937.3, -1078.4), (-933.8, -1070.3), (-1000.2, -1042.5), (-1003.1, -1049.1)],
        1222941796: [(-907.5, -865.1), (-901.4, -833.8), (-916.5, -830.9), (-922.6, -862.2)],
        1222606910: [(-919.9, -1605), (-914.6, -1599.4), (-940.6, -1581), (-945.5, -1586.3)], 1344782690: [(736.4, 5.6), (766.2, 4.9), (766.5, 16.7), (736.7, 17.4)],
        1213571358: [(355, -1239), (317, -1172), (303.9, -1179.5), (342, -1246.4)], 1213571510: [(358.1, -1218.3), (407.8, -1195.6), (401.9, -1182.9), (352.3, -1205.6)], 58417456: [(-430.9, 1433.5), (-401.2, 1452), (-404.6, 1457.4), (-381.8, 1471.6), (-385.2, 1477), (-437.7, 1444.4)],
        1344880941: [(-221.8, 1466), (-226.5, 1470.6), (-248.7, 1456.2), (-260.7, 1442.2), (-250.5, 1433.5)], 1341905014: [(-985.3, 768.2), (-985, 762.7), (-984.6, 757.2), (-961.2, 758.7), (-963.3, 791.6), (-986.7, 790.1)],
        1343513975: [(-815.6, 305.2), (-789.1, 311.1), (-798.9, 355.5), (-813, 352.5), (-812.1, 348.5), (-824.6, 345.7)],
        22435660: [(33, -1360), (66, -1360), (66, -1355.4), (78.5, -1355.2), (91.3, -1341.2), (104.2, -1327.2), (98.3, -1320.3), (89, -1328), (87.2, -1323), (88, -1314), (101.6, -1314), (101.6, -1307), (105.4, -1306.8), (113.2, -1298.6), (109.6, -1294.6), (61, -1293.8), (12.4, -1293), (12.2, -1291.2), (6.4, -1291.2), (6.4, -1314.9), (6.4, -1338.6), (8.2, -1344.4), (27.7, -1364.4), (33, -1364.4)],
        1343862655: [(100, -1311.4), (101.8, -1313.5), (103.6, -1315.5), (105.4, -1317.6), (110.5, -1313.7), (115.5, -1309.9), (120.6, -1306), (118.3, -1303.7), (115.9, -1301.3), (113.6, -1299), (109.1, -1303.1), (104.5, -1307.3)], 1073350047: [(120.2, -1175.4), (120.2, -1259.8), (129.2, -1259.8), (126.9, -1249.8), (126.9, -1219.8), (120.5, -1219.6), (120.5, -1204.2), (131.4, -1204.2), (131.4, -1180.4), (127.2, -1180.4), (127.2, -1175.4)],
        1351917865: [(668, -1095.9), (699.8, -1051.1), (685.7, -1041.8), (654.7, -1086.2)],  # a wedge on the map, a long block on the satellite pictures
        1343585608: [(637.5, 72.2), (621.4, 72.7), (621, 56.7), (637, 56.1), (637.2, 64.2)], 1344782685: [(698.7, 35.1), (682, 35.5), (681.4, 14.6), (698.4, 14.2), (698.5, 21.3), (697.3, 21.3), (697.4, 28.2), (698.6, 28.2)],
        1342982809: [(-91.8, -506.4), (-106.5, -506.4), (-106.5, -535), (-91.8, -535)], 1344369892: [(-128.5, -419.3), (-128.5, -400.8), (-134.1, -400.8), (-134.1, -419.3)],  # as on the photographs
        1247791909: [(249.1, -1203.9), (234.35, -1211.65), (258.56, -1262.5), (262.8, -1269.2), (270.5, -1274.6), (282.07, -1271), (317.8, -1253.4), (292.1, -1199.7), (274.1, -1208.6), (290.4, -1243.7), (273.1, -1252.6)],  # its west side lies 3.6 m farther in on photographs
        1342982786: [(266.9, 475.2), (267, 481.8), (252.8, 482), (252.9, 485.4), (229.6, 485.8), (229.5, 475.8)],  # the shop of the gas station goes on to the west (aerial photograph)
        1343862647: [(131.7, -1170.4), (134.7, -1170.4), (137.8, -1170.4), (137.8, -1168.7), (137.8, -1167), (134.7, -1167), (131.7, -1167), (131.7, -1168.7)], 1343862652: [(154.6, -1170.4), (161, -1170.4), (161, -1168.2), (154.6, -1168.2)], 1343862651: [(162, -1169.6), (169, -1169.6), (169, -1166.9), (162, -1166.9)], 1343856423: [(113, -1147.4), (120.7, -1147.4), (120.8, -1132.9), (114.2, -1132.2)],
        190556290: [(-51.5, -484), (-28.5, -484), (-28.5, -447), (-26, -446.4), (-26, -434.4), (-45.6, -434.4), (-49, -438), (-49, -446.4), (-51.5, -446.4)],  # the long hall, as on the satellite pictures
        292052830: [(25.7, -1189.8), (32.1, -1189.8), (32.1, -1188.5), (39.9, -1188.5), (43.8, -1186.9), (45.4, -1183), (45.4, -1174.1), (43.7, -1170.2), (39.9, -1168.6), (31.6, -1168.6), (31.6, -1165.5), (25.6, -1165.5), (25.6, -1178)],  # store rooms behind the stalls of the market street
        587716963: [(200, 365.4), (278.5, 364.6), (278.7, 378.6), (251.7, 378.8), (251.9, 393.8), (200.4, 394.2)],  # ends before the gas station
        1344880850: [(283.9, 1090.7), (314.1, 1090.1), (314.4, 1105.1), (284.2, 1105.7)], 1344880852: [(346.3, 1100.2), (368.4, 1100.2), (368.4, 1121.7), (346.3, 1121.7)],  # as long as on the photographs
        174965339: [(164.54, 262.81), (167.83, 264.71), (168.43, 263.68), (181.42, 271.18), (177.07, 278.7), (164.08, 271.2), (164.68, 270.17), (161.39, 268.27)],
        184340089: [(101.6, -120.3), (119.9, -120.7), (120.2, -104.5), (101.9, -104.2)],  # stands out before its neighbour on Vekua street
        # Moreti street: as wide along the street as on the photographs
        1213785770: [(-413.4, 6.7), (-404, 6.7), (-404, 16.7), (-414, 16.7), (-414, 7.3), (-413.4, 7.3)], 1213785771: [(-412, -7.9), (-405.6, -7.9), (-405.6, 1.7), (-412, 1.7)],
        1213785772: [(-415.9, -17.4), (-406.5, -17.4), (-406.5, -8.2), (-415.9, -8.2)], 1342982813: [(-414.5, -56.6), (-406.5, -56.6), (-406.5, -46.8), (-414.5, -46.8)], 1342982810: [(-418, -144.3), (-407.8, -144.3), (-407.8, -134), (-418, -134)],
        # Khergiani street: the upper floor reaches out over the walk; the west end of the long block stands clear of the roadway
        1343499109: [(-459, -41.3), (-459, -26.7), (-469, -26.7), (-469, -34), (-475.1, -34), (-475.1, -41.3)],
        1342982880: [(-418.3, 150.7), (-421.5, 185.4), (-431.7, 184.4), (-431.5, 182.4), (-438.6, 182.4), (-438.4, 170), (-438.2, 158), (-437.4, 148.9)],  # new buildings on the plots of old ones, after the photographs of their building progress
        1342982874: [(-451.5, 186.8), (-432, 187.2), (-432.5, 213.6), (-452, 213.2)], 1342982875: [(-432.5, 213.6), (-432.7, 224.9), (-439, 224.8), (-445, 224.6), (-452.2, 224.5), (-452.1, 219), (-452, 213.2), (-442, 213.4)],
        1214014824: [(330, 60), (329.8, 70), (329.6, 80), (317, 79.5), (305, 79), (305.5, 69), (306, 59), (318, 59.5)], 1343862661: [(409, -1073.5), (389.5, -1083.7), (395.5, -1095.2), (415, -1085)],
        64953814: [(0.5, 94.3), (0.7, 113.5), (-20.5, 113.8), (-20.5, 94)], 1222606914: [(-798, -1655), (-819.9, -1632.8), (-834, -1647), (-812.3, -1669)],
        1342982815: [(-435.2, -86.4), (-433.2, -86.6), (-432.9, -82.7), (-430, -82.9), (-429.4, -75.8), (-439.2, -75), (-438.8, -71), (-450.2, -70.2), (-450.9, -78.8), (-452.6, -78.7), (-453, -86.7), (-448.1, -87.1), (-448.5, -92.6), (-435.8, -93.6)],
        # by the tower on Vekua street: a garage and a hut stand behind the wall, not on the pavement; the shop for tyres stands in the wall itself
        1345232960: [(3.6, -879.2), (9.4, -879.2), (9.4, -858.12), (3.6, -858.12)],  # with its covered terrace as far as the white house, as on the photographs
        1213848261: [(-1.75, -858), (1.7, -858), (5.15, -858), (5.15, -851.2), (5.15, -844.5), (1.7, -844.5), (-1.75, -844.5), (-1.75, -851.2)],  # a plain oblong; what the map has as its south wing is that terrace
        1343570467: [(305.9, 700.4), (313.8, 700.4), (313.8, 707.6), (305.9, 707.6)],
        1343570470: [(311.5, 773), (311.5, 760.5), (320.5, 760.5), (320.5, 773)], 1343570414: [(311, 730.4), (320, 730.4), (320, 735.6), (311, 735.6)],
        # the houses on the upper street are as wide as on the photographs
        1344882996: [(567.6, 1088.85), (584.1, 1089.0), (584.0, 1097.5), (567.5, 1097.3)], 1344887404: [(682.2, 1091.8), (699.3, 1092.4), (698.8, 1106.2), (681.7, 1105.6)], 1344868268: [(777.3, 1065.9), (790.4, 1072.7), (804.0, 1071.9), (796.2, 1085.8), (773.2, 1073.9)],
        # the shops on Ketskhoveli street stand a few metres further east than on the map
        1343594247: [(254.9, -146.5), (254.9, -163.2), (261.9, -163.2), (261.9, -151.5), (283.5, -151.5), (283.5, -146.5)], 1343594246: [(169, -156.8), (194.6, -156.8), (194.6, -149), (169, -149)],
        1343585587: [(297.1, -130.3), (305.7, -130.3), (305.7, -119.3), (297.1, -119.3)],
        # and the kiosks, the pharmacy and the painted box on Kurdadze street are smaller than on the map
        1342982935: [(-251, -144.8), (-272.4, -144.8), (-272.4, -148.2), (-251, -148.2)], 1342982934: [(-193.5, -146.3), (-204.4, -146.3), (-204.4, -164.3), (-193.5, -164.3)], 1342982930: [(-293.2, -143.7), (-298.6, -143.7), (-298.6, -150.7), (-293.2, -150.7)],
        1342982929: [(-330.9, -147.6), (-339.5, -147.6), (-339.5, -153.6), (-330.9, -153.6)],
        # no. 116: the tower stands on the back half of the outline, its low front is part of src/rows/southeast.js
        1342983202: [(-204.6, -1697.7), (-220.2, -1690.9), (-239.4, -1734.3), (-223.8, -1741.1)],
        # the canopy on the corner by City Mall reaches back to its shop
        229352828: [(-123.1, -1546.9), (-122.9, -1558.9), (-114.4, -1561.9), (-110.4, -1551.6)],
        # the shop of the filling station stands behind the pumps, not beside them
        1073317720: [(-170.4, -1744), (-161.2, -1748.8), (-154.6, -1736.3), (-163.8, -1731.5)], 1073317719: [(-163.9, -1731.4), (-152.5, -1737.3), (-148.1, -1729.1), (-159.5, -1723.2)],
        1073295584: [(-140, -1412.9), (-152.6, -1412.9), (-152.6, -1417), (-153.2, -1417), (-153.2, -1421.3), (-146, -1421.3), (-146, -1421), (-140, -1421)],
        1343882037: [(205.4, 1042.2), (220.5, 1060.6), (211.8, 1068.8), (198.8, 1057.9), (160.1, 1056.9), (160.2, 1040.8)],
        # on Vekua street the map divides three houses at other places than the photographs show
        1075028642: [(-28.2, -1064.3), (-35.9, -1064.4), (-66.2, -1064.1), (-66.9, -1124.8), (-23.1, -1125.1), (-22.4, -1071.4), (-25, -1071.4), (-28.2, -1071.3)], 1346027560: [(-20.8, -1048.6), (-28, -1048.6), (-28, -1071.2), (-20.8, -1071.2)],
        1075028628: [(3.1, -1105), (3, -1093), (-3.7, -1093), (-4.6, -1096.8), (-3.6, -1105)], 1075028627: [(3.2, -1105), (8.2, -1104.8), (8.2, -1101.2), (3.2, -1101.3)],
        1066980478: [(-110.1, -1124.2), (-87.1, -1124.2), (-86.6, -1097.3), (-109.6, -1096.9)], 1066980479: [(-110.5, -1142.8), (-99.2, -1142.8), (-98.9, -1124.3), (-110.1, -1124.3)],
        1073291685: [(-111.7, -1219.8), (-50.2, -1220), (-50.1, -1192.2), (-101.7, -1192), (-101.7, -1195.8), (-111.7, -1195.8)],
        1073291662: [(-30.8, -1263), (-31.1, -1268.8), (-25.6, -1268.9), (-25.5, -1249.5), (-32.6, -1249.4), (-32.9, -1253.8), (-36.3, -1253.8), (-36.5, -1262.5)], 1346027561: [(-32.4, -1249.3), (-25.4, -1249.4), (-25.2, -1227.9), (-32.1, -1227.8)]}
# Kindergartens of one design (src/rows/kinders.js): half the way between the middles of the two houses, middles of the two passages. Their outlines, with the court as a hole, follow from the place in OWN
# Torn down for the square between blocks 28 to 33 of the eighth microdistrict: two rows of garages and a hut that the satellite picture of October 2025 no longer shows.
# Every building keeps its number in the data, so these stay as specks 20 cm wide, two metres under the ground
GONE = (1341905039, 1342982992,  # parts of their neighbours on Kerchi street
        1343481842, 1343882036, 1342982672, 1038892996, 74156614,
        1342983156, 1342983110, 1038893001,  # a car park, a lawn, and a shop torn down between February and October 2025: satellite pictures
        1342983023,  # a small house by the way into the west, now under the slab of a new building: satellite picture of October 2025
        190556286,  # a house by the grove at the start of Khizanishvili street, now a lot of gravel: satellite picture of October 2025, photograph of that autumn
        1059584605, 1343499138, 1351663689, 1343864755, 1343864754, 1059584658, 1343585593, 1343570438, 1342982678, 1342982693, 1342982949, 1343570416,  # gardens, trees and parked cars: no roof on satellite pictures of 2022, June 2024 and October 2025
        1587127143, 1587127144, 1587127146, 1059502084, 1343585542, 1344778957, 1038881774, 1073491459,  # torn down between June 2024 and October 2025: the same pictures
        1222941797, 1342982983)  # the second half of the shed 1222941796 and the end of the wing of 1342983005: each stands as one
COURTS = {18429982: (15.5, -9.3, 8.7), 18429981: (15.5, -10.2, 10.2), 18429977: (15.5, -9.2, 9.6), 18429980: (15.5, -9.6, 9.2), 18429979: (15.5, -9.6, 10.4),
          3893264: (12.8, -10.4, 11), 18429974: (15.5, -10.2, 10), 3301155: (15.5, -9.2, 9.1), 17174925: (15.5, -10.8, 10.2), 3887389: (15.5, -9.8, 9.4),
          3889135: (15.5, -9.4, 9.4), 3888945: (15.5, -10.2, 10.2), 3876491: (15.5, -8.6, 8.8), 18437938: (15.5, -9.4, 9.2), 18438305: (15.5, -9.7, 10.4)}
def court(way):
    c, p, q = COURTS[way]; m = OWN[way]; L, W, H = 26.3, 6.4, 1.55; i, o = c - W, c + W; cs, sn = math.cos(m['a']), math.sin(m['a'])
    out = [(-L, -o), (L, -o), (L, -i), (q + H, -i), (q + H, i), (L, i), (L, o), (-L, o), (-L, i), (p - H, i), (p - H, -i), (-L, -i)]; hole = [(p + H, -i), (p + H, i), (q - H, i), (q - H, -i)]
    return [[(m['x'] + u * cs - v * sn, m['y'] + u * sn + v * cs) for u, v in r] for r in (out, hole)]
# Height of a building: metres per floor and what the roof adds, by kind (1 apartment block, 2 house, ...)
# A storey of the Soviet blocks is 3.0 m: sixty walls straightened on seven photographs from the roof of a tower (autumn 2025) give 2.97 to 3.03 m, and nine storeys on street photographs of 2024 came to
# 30 to 31 m. Below nine storeys lies a plinth of 0.8 m and above them the ribbed band of 2.2 m. New blocks have storeys of 3.2 to 3.3 m
# (new). build.py and edge.py write 2.8 m (first), own.py raises them once: only it knows how old a block is
def height(kind, floors, new=False, first=False):
    if kind == 1 and floors > 4: return floors * (2.8 if floors in (5, 8, 9, 14, 16, 17) else 3) + 1.5 if first else round(floors * 3.2 + 2 if new else floors * 3 + (3 if floors < 10 else 2), 1)
    per, add = {1: (3.0, 1.5), 2: (2.8, .3), 3: (2.4, .2), 4: (3.4, .8), 5: (3.3, .6), 6: (4.2, 0), 7: (3.6, .6), 8: (4.6, .5), 9: (3.4, .8), 10: (4.0, .6), 11: (4.0, .3), 12: (3.0, .5), 13: (2.8, .2)}.get(kind, (3.1, .5))
    return floors * per + add
# What people who know a building say, over what was estimated for it; None takes a value away
TOLD = {1343570518: dict(floors_c='told', people=None), 64941800: dict(series=None, series_c=None),
        1342982960: dict(series=None, series_c=None, y0=None, y1=None, y_c=None, wall=None, stairs=None, stairs_c=None, era='post-Soviet'),  # a new building on the photographs
        **{w: dict(series=None, series_c=None, y0=None, y1=None, y_c=None, wall=None, stairs=None, stairs_c=None, era='post-Soviet') for w in (1241141581, 1342982880, 74168491, 1342982831, 1343570513, 1342262600, 1222606914, 1073373824, 1241987476, 1344782687, 1343862658, 1351917867, 64963299, 1343856407, 1343585558, 1344782683, 1344782682, 1214014824, 103, 827199308,
                         1343585606, 1343585608, 106, 1344782685, 1343585605,
                         1247791910, 1334576196, 880304569, 1351917866, 1351917865, 1062295686, 1073373827, 1342982832, 1343856472, 1213880793, 1213808184, 1342983193, 1213609613, 291892350, 1342982958)},
        1343570509: dict(era='post-Soviet', floors_c='counted', flats=100, flats_c='documented', y0=2020, y1=2022, gates=None),  # its developer's page
        **{w: dict(series=None, series_c=None) for w in (836413563, 476042085, 1073373828)}}
TOLD[1334576196].update(doors=None, doors_c=None)  # its nearest road lies behind the neighbour's wall: doors.py finds the open side
SHAPE = {'aframe': [(-6.1, 0), (6.1, 0), (6.1, 1), (8.7, 1), (8.7, 7), (6.1, 7), (6.1, 9), (-6.1, 9)]}
CLEAR = {'aframe': [(-10.5, -16), (14, -16), (12.5, 13), (-9, 13)]}            # kept free of trees and shrubs

def place(m, ring): c, s = math.cos(m['a']), math.sin(m['a']); return [(m['x'] + u * c - v * s, m['y'] + u * s + v * c) for u, v in ring]
def footprint(m): return place(m, SHAPE[m['form']])
def clear(m): return place(m, CLEAR[m['form']]) if m['form'] in CLEAR else None
# Ways through under the building that crosses the avenues (board metres): there the streets go on
OPENINGS = [(-17.0, -391.0, 6.4, -357.0), (-130.3, -386.0, -100.3, -357.0)]
def told(way, e): return {k: v for k, v in {**e, **TOLD.get(way, {})}.items() if v is not None}
def entry(m): return {k: m[k] for k in ('form', 'x', 'y', 'a', 'z', 'year', 'tall') if k in m}
def block(way, ring, roads):
    """What the card and the facade know of a block of BLOCKS: series by its plan, one stair per 15.5 m (two in the short five-storey ones) with the doors towards the nearest road, flats and people as in blocks of the same height."""
    import numpy as np
    from shapely.geometry import Point, Polygon
    F, p = BLOCKS[way], Polygon(ring); c = np.array(p.minimum_rotated_rectangle.exterior.coords); s = np.hypot(*np.diff(c, axis=0).T); L, W = max(s[:2]), min(s[:2]); fill = p.area / L / W
    flats = round(p.area * F / (88 if F > 12 else 104)); e = dict(wall='concrete panel', flats=flats, flats_c='estimated', floors_c='told' if way in KNOWN else 'estimated', people=round(flats * (2.95 if F > 12 else 3.57) / 10) * 10)
    if F == 9: e.update(series='P9-stepped' if fill < .9 else 'P9-point' if L < 29 else 'P9-slab', series_c='probable')
    n = 1 if F == 9 and fill >= .9 and L < 29 else max(round(L / (31 if F == 5 else 15.5)), 1); e.update(stairs=n, stairs_c='estimated')
    if fill > .9:
        k = 0 if s[0] >= s[1] else 1; sides = [(c[k], c[k + 1]), (c[k + 2], c[(k + 3) % 4])]; far = lambda q: min(r.distance(Point((q[0] + q[1]) / 2)) for r in roads)
        a, b = min(sides, key=far); e.update(doors=[[round(float(v), 1) for v in a + (b - a) * (i + .5) / n] for i in range(n)], doors_c='estimated')
    return e
