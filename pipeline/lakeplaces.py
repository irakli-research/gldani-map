"""Where the things that the study of the Big Lake speaks of lie: streets, streams, roads and areas from OpenStreetMap,
springs, culverts and sampling points from the coordinates printed in the study, proposed pipes traced from its schemes.
Writes the keys `places` and `pipes` of public/data/lake.json.

  python lakeplaces.py"""
from shapely.geometry import Point
from shapely.ops import linemerge, nearest_points
from common import *

OUT = os.path.join(HERE, '..', 'public', 'data', 'lake.json')
u = lambda e, n: [round((e - ORIGIN[0]) * C - (n - ORIGIN[1]) * S), round((e - ORIGIN[0]) * S + (n - ORIGIN[1]) * C)]
C, S = math.cos(math.radians(BEARING)), math.sin(math.radians(BEARING))
OSM = {(e['type'], e['id']): e for e in load('osm')['elements']}
way = lambda i: line(OSM['way', i]['geometry'])
ints = lambda g, tol=3: [[round(x), round(y)] for x, y in LineString(g).simplify(tol).coords]


def named(name, x, y, r=2600):
    """Every street line of this name near a spot"""
    L = [LineString(line(e['geometry'])) for e in OSM.values() if e['type'] == 'way' and e.get('tags', {}).get('name') == name and 'highway' in e['tags'] and 'geometry' in e]; at = Point(x, y); L = [l for l in L if l.distance(at) < r]
    m = linemerge(L); return [ints(l.coords) for l in (m.geoms if m.geom_type == 'MultiLineString' else [m])]


# the schemes: pixels of figure 5.1.1 to UTM, from four points whose coordinates the study prints
PX = np.array([(282, 182), (336, 217), (435, 245), (551, 295), (298, 411)], float); EN = np.array([(486690, 4629938), (486933, 4629844), (487299, 4629685), (487744, 4629478), (486742, 4629011)], float)
A, res, *_ = np.linalg.lstsq(np.c_[PX, np.ones(5)], EN, rcond=None); print('scheme fits within', np.abs(np.c_[PX, np.ones(5)] @ A - EN).max().round(), 'm')
trace = lambda *p: [u(*(np.r_[q, 1] @ A)) for q in p]

if __name__ == '__main__':
    D = json.load(open(OUT)); ring = lambda e: ints(poly(e).exterior.coords)[:-1]; near = Point(150, 1700).buffer(5200); river = lambda ids, box: [ints(l.coords, 5) for l in parts2(unary_union([LineString(way(i)) for i in ids]).intersection(box))]
    def parts2(g): g = linemerge(g) if g.geom_type != 'LineString' else g; return list(getattr(g, 'geoms', [g]))
    trunk = [e['id'] for e in OSM.values() if e['type'] == 'way' and e.get('tags', {}).get('highway') == 'trunk' and 'geometry' in e and LineString(line(e['geometry'])).distance(Point(300, 2450)) < 1700]
    rail, cut, tun = [317930426, 317930429, 155177726], [317930429, 317930426], [155173113]
    P = {
        'lake': dict(ring=D['levels'][0]['ring']), 'small': dict(ring=ring(OSM['way', 20642261])), 'cemetery': dict(ring=ring(OSM['way', 58417168])),
        'village': dict(at=[round(float(v)) for v in to_board(44.8275451, 41.8239)], r=260), 'gldanula': dict(lines=river([482706071], Point(-1100, 1900).buffer(1500))), 'khevdzmara': dict(lines=river([62136731, 318094286, 1290835625], Point(2300, 1500).buffer(1900))),
        'bypass': dict(lines=river(trunk, Point(300, 2450).buffer(1900))), 'rail': dict(lines=river(rail, near)), 'portal': dict(at=ints(way(155173113))[0], r=60), 'railtunnel': dict(lines=river(tun, near)),
        'kula': dict(lines=named('კულა გლდანელის ქუჩა', -400, 2260)), 'khiz': dict(lines=named('ომარ ხიზანიშვილის ქუჩა', 900, 1900, 1500)),
        'n1': dict(at=u(487207, 4629546), r=26), 'n2': dict(at=u(487141, 4629719), r=26), 'n3': dict(at=u(487717, 4629389), r=26),
        'c1': dict(at=u(486690, 4629938), r=26), 'c2': dict(at=u(486933, 4629844), r=26), 'c3': dict(at=u(487299, 4629685), r=26), 'c4': dict(at=u(487744, 4629478), r=26),
        'mouth': dict(at=u(486742, 4629011), r=26), 'p1': dict(at=u(486761, 4628967), r=26), 'p2': dict(at=u(486355, 4629552), r=26), 'p3': dict(at=u(486239, 4629298), r=26),
        'intake': dict(at=u(486872, 4629694), r=40), 'culvert': dict(at=trace((295, 260))[0], r=26), 'tank': dict(at=trace((262, 311))[0], r=30), 'tank2': dict(at=trace((310, 401))[0], r=30),
        'dry': dict(lines=[[[770, 1700], [791, 1606], [806, 1500], [811, 1409]]]),
    }
    shore = lambda p: [round(v) for v in nearest_points(LineString(D['levels'][0]['ring']), Point(p))[0].coords[0]]
    D['places'] = P; X = [ints([u(*q) for q in ((485300, 4630650), (485850, 4630560), (486250, 4630150), (486750, 4629750), (487250, 4629300), (487700, 4628850))])]
    ditch = ints(way(64686305), 1.5); assert ditch[0][0] > ditch[-1][0] # the open channel as it is mapped, from the houses in the east to the shore
    channel = trace((851, 495), (765, 446), (726, 438), (640, 385), (590, 362), (535, 354), (488, 357), (470, 385), (442, 432)) + ditch[:-1] + [P['mouth']['at']]
    D['pipes'] = dict(tunnel=X, feed=[[P['intake']['at'], *(q := trace((266, 300), (252, 322))), shore(q[-1])]], storm=[trace((282, 182), (336, 217), (318, 246), (308, 240), (295, 260), (262, 311), (247, 332)), trace((435, 245), (400, 228), (336, 217))], channel=[channel], n4=[trace((551, 295), (540, 322), (532, 355))], spring=[trace((411, 276), (488, 357))])
    json.dump(D, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':')); print({k: v.get('at') or (len(v['ring']) if 'ring' in v else [len(l) for l in v['lines']]) for k, v in P.items()}); print(D['pipes'])
