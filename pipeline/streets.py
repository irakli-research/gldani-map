"""Real street surfaces and street furniture for the 3D view. Writes public/data/streets.bin.gz and streets.json.

Mapped in OpenStreetMap: road lines, lanes, bus and cycle lanes, crossings, signals, entrances, benches, bins, playgrounds, fences.
Drawn by rule from them: kerbs, pavements, lane marks, lamp posts, bollards, parked cars, plot walls. streets.json says which is which.
"""
import collections, gzip, json, math, re
import numpy as np
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from shapely import STRtree, make_valid
from shapely.geometry import LineString, MultiLineString, MultiPolygon, Point, Polygon, box
from shapely.ops import linemerge, substring, unary_union
from shapely.prepared import prep
from common import *
from models import OPENINGS, OWN, clear

OUT = os.path.join(HERE, '..', 'public', 'data'); rng = np.random.default_rng(11)

def read(path):
    b = gzip.open(path).read(); n = int.from_bytes(b[:4], 'little')
    return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
G = read(f'{OUT}/gldani.bin.gz'); S = json.load(open(f'{OUT}/gldani.json')); osm = [e for e in load('all')['elements'] if 'geometry' in e]; nodes = load('nodes')['elements']
bp = prep(BOARD); NX, NY = S['meta']['nx'], S['meta']['ny']; ndvi = G['ndvi'].reshape(NY, NX) / 255.; ndw = np.load(f'{WORK}/ndviw.npz')['v']
at = lambda a, x, y: map_coordinates(a, [(np.asarray(y, float) - Y0) / 10, (np.asarray(x, float) - X0) / 10], order=1, mode='nearest')

# ---- buildings as already published, so indices match
B, k, r = [], 0, 0
for i, n in enumerate(G['b_rings']):
    q = []
    for _ in range(n): q.append(G['b_xy'].reshape(-1, 2)[k:k + G['b_rn'][r]] / 10.); k += G['b_rn'][r]; r += 1
    p = Polygon(q[0], q[1:]).buffer(0); B.append(p if p.geom_type == 'Polygon' else max(p.geoms, key=lambda s: s.area))
KIND, FLOORS, BMD = G['b_kind'], G['b_floors'], G['b_md']; solid = [p for p, q in zip(B, KIND) if q != 11]; bt = STRtree(B); passage = unary_union([box(*o) for o in OPENINGS]); built = unary_union(solid).difference(passage); builtp = built.buffer(.35).difference(passage)
md = unary_union([Polygon(m['ring']).buffer(0) for m in S['md']]); urban = md.buffer(70); urbanp = prep(urban)
lakes = unary_union([Polygon(l['ring']).buffer(0) for l in S['lakes']])

def cut(g, d=80.):
    """Splits a large polygon into small tiles, which keeps every later overlay test local"""
    out = []
    for p in parts(g):
        b = p.bounds
        if max(b[2] - b[0], b[3] - b[1]) < 1.5 * d: out.append(p); continue
        for x in np.arange(b[0], b[2], d):
            for y in np.arange(b[1], b[3], d): out += parts(p.intersection(box(x, y, x + d, y + d)))
    return out

# ---- roads
RC = ['trunk primary motorway', 'secondary', 'tertiary primary_link secondary_link trunk_link tertiary_link', 'residential unclassified living_street', 'service', 'pedestrian', 'track', 'footway cycleway', 'steps', 'path']; rc = {q: i for i, s in enumerate(RC) for q in s.split()}
under = lambda e: e['tags'].get('tunnel') == 'building_passage' and e['tags']['highway'] not in ('steps', 'service') and e['tags'].get('level') in (None, '0') and passage.contains(LineString(line(e['geometry'])).centroid)
LOOSE = ('unpaved', 'ground', 'gravel', 'dirt', 'grass', 'fine_gravel', 'pebblestone', 'compacted', 'sand', 'rock', 'dirt/sand'); roads = []
for e in osm:
    t = e['tags']; h = t.get('highway')
    if h not in rc or t.get('area') == 'yes' or t.get('tunnel') in ('yes', 'building_passage') and not under(e) or t.get('indoor') == 'yes': continue
    g = LineString(line(e['geometry'])); c = rc[h]
    if not bp.intersects(g) or g.length < 1: continue
    w = road_width(t); lanes = int(re.match(r'\d+', t.get('lanes', '0') or '0')[0]) if t.get('lanes') else 0
    if c < 3 and lanes: w = lanes * 3.3 + .6
    lane = c == 3 and lanes == 1 and (h == 'living_street' or t.get('surface') in LOOSE)      # one car wide, no paint
    if c == 3: w = 3.8 if lane else max(w, 6.2)
    if c == 4: w = 3.4 if t.get('service') == 'driveway' else 4.6 if urbanp.intersects(g) else 3.8
    roads.append(dict(g=g, c=c, w=w, t=t, lanes=lanes, one=t.get('oneway') == 'yes', bus=t.get('busway:left') == 'opposite_lane', cyc=t.get('cycleway:right') in ('lane', 'yes', 'track'), paved=t.get('surface') not in LOOSE, bridge=t.get('bridge') == 'yes'))
buf = lambda g, w: g.buffer(w / 2, quad_segs=6, join_style='round', cap_style='round')
fillet = lambda g, r: g.buffer(r, quad_segs=5).buffer(-r, quad_segs=5)
car = [q for q in roads if q['c'] < 4]; main = fillet(unary_union([buf(q['g'], q['w']) for q in car if q['c'] < 3 or q['paved']]), 5.).difference(builtp).buffer(0)
main = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 14]) for p in parts(main)])
dirt = unary_union([buf(q['g'], q['w']) for q in roads if (q['c'] in (3, 4, 6) and not q['paved']) or q['c'] == 6]).difference(main)
serv = fillet(unary_union([buf(q['g'], q['w']) for q in roads if q['c'] == 4 and q['paved']]), 2.2).difference(builtp).difference(main)
park = unary_union([p for e in osm if e['tags'].get('amenity') == 'parking' and e['tags'].get('parking') != 'underground' for p in parts(poly(e))]).difference(main).difference(builtp)
walk_src = unary_union([buf(q['g'], q['w'] + (.3 if q['c'] == 7 else 0)) for q in roads if q['c'] in (5, 7) and q['paved']] + [p for e in osm if e['tags'].get('highway') in ('pedestrian', 'footway') and e['tags'].get('area') == 'yes' for p in parts(poly(e))])
near_main = unary_union([buf(q['g'], q['w'] + 2 * (3.4 if q['c'] < 3 else 2.2)) for q in car if (q['c'] < 3 or q['paved']) and not q['bridge'] and (q['c'] < 3 or urbanp.intersects(q['g']))])
hard = unary_union([main, serv, park]); side = fillet(near_main, 3.).difference(hard).difference(builtp).difference(lakes); side = side.buffer(-.35).buffer(.35)
walk = walk_src.difference(unary_union([hard, side])).difference(builtp); trail = unary_union([buf(q['g'], 1.3) for q in roads if q['c'] in (7, 9) and not q['paved'] or q['c'] == 9]).difference(unary_union([hard, side, walk, dirt])).difference(builtp)
cyc = unary_union([q['g'].offset_curve(-(q['w'] / 2 - .95)).buffer(.75, cap_style='flat') for q in car if q['cyc']]).intersection(main); busl = unary_union([q['g'].offset_curve(q['w'] / 2 - 1.95).buffer(1.65, cap_style='flat') for q in car if q['bus']]).intersection(main)
SURF = [('dirt', dirt), ('trail', trail), ('walk', walk), ('parking', park), ('service', serv), ('sidewalk', side), ('road', main), ('buslane', busl), ('cycle', cyc)]

pc, pr, prn, pv = [], [], [], []
TS = 160.
for ci, (name, g) in enumerate(SURF):
    g = make_valid(g).intersection(BOARD); n0 = len(pc)
    for p in parts(g) if g.geom_type == 'Polygon' else [q for s in g.geoms for q in (parts(s) if s.geom_type in ('Polygon', 'MultiPolygon') else [])]:
        b = p.bounds
        for i in range(int((b[0] - X0) // TS), int((b[2] - X0) // TS) + 1):
            for j in range(int((b[1] - Y0) // TS), int((b[3] - Y0) // TS) + 1):
                q = p.intersection(box(X0 + i * TS, Y0 + j * TS, X0 + (i + 1) * TS, Y0 + (j + 1) * TS))
                for s in parts(q) if q.geom_type != 'GeometryCollection' else [z for z in q.geoms if z.geom_type == 'Polygon']:
                    s = s.simplify(.05)
                    if s.area < .4: continue
                    rs = [s.exterior, *[h for h in s.interiors if Polygon(h).area > .2]]; pc.append(ci); pr.append(len(rs))
                    for o in rs: c = np.array(o.coords)[:-1]; prn.append(len(c)); pv.append(c)
    print(name, 'pieces', len(pc) - n0, 'area', round(g.area))

# ---- lines: kerbs and paint
L = []; add = lambda kind, g: [L.append((kind, np.array(s.simplify(.06).coords))) for s in ([g] if g.geom_type == 'LineString' else getattr(g, 'geoms', [])) if s.geom_type == 'LineString' and s.length > .6]
KERB, SOLID, DASH, YELLOW, STOP = range(5)
inner = BOARD.buffer(-.5); mouth = serv.buffer(.25)                      # kerbs drop where a driveway joins
kg = main.boundary.intersection(inner).intersection(side.buffer(.3)).difference(mouth); add(KERB, linemerge(kg) if kg.geom_type == 'MultiLineString' else kg)
cnt = collections.Counter()
for q in car:
    for p in (q['g'].coords[0], q['g'].coords[-1]): cnt[(round(p[0], 1), round(p[1], 1))] += 1
    for p in list(q['g'].coords)[1:-1]: cnt[(round(p[0], 1), round(p[1], 1))] += 2
junc = [p for p, n in cnt.items() if n >= 3]; big = unary_union([Point(p).buffer(9.5) for p in junc]) if junc else Polygon(); crossings = unary_union([LineString([(x - math.cos(a) * 3, y - math.sin(a) * 3), (x + math.cos(a) * 3, y + math.sin(a) * 3)]).buffer(w / 2 + .5, cap_style='flat') for x, y, a, w in S['cross']]); keep = unary_union([big, crossings])
for q in car:
    if q['bridge'] and q['c'] > 2: continue
    g, w, n = q['g'], q['w'], q['lanes']; put = lambda kind, off: add(kind, g.offset_curve(off).intersection(inner).difference(keep)) if abs(off) > .01 else add(kind, g.intersection(inner).difference(keep))
    if q['bus']:                                                       # a double yellow line keeps the bus lane against the traffic apart
        put(YELLOW, w / 2 - 3.65 - .13); put(YELLOW, w / 2 - 3.65 + .13); put(DASH, ((w / 2 - 3.65) - (w / 2 - 1.8)) / 2 if q['cyc'] else -1.825)
        if q['cyc']: put(SOLID, -(w / 2 - 1.8))
    elif q['c'] < 3 and n >= 2:
        lw = (w - .6) / n; two = not q['one']
        for i in range(1, n):
            off = -(w - .6) / 2 + i * lw
            if two and n % 2 == 0 and i == n // 2: put(SOLID, off - .0)
            else: put(DASH, off)
    elif q['c'] == 3 and w >= 6.2 and q['paved'] and not q['one'] and urbanp.intersects(g): put(DASH, -.75 * park_side(g.coords))
for x, y, a, w in S['signals']:
    for s in (1, -1): px, py = x - math.cos(a) * 3.6 * s, y - math.sin(a) * 3.6 * s; nx, ny = -math.sin(a) * s, math.cos(a) * s; L.append((STOP, np.array([[px - nx * (w / 2 - .4), py - ny * (w / 2 - .4)], [px - nx * .3, py - ny * .3]])))
ln, lk, lv = [], [], []
for kd, c in L: lk.append(kd); ln.append(len(c)); lv.append(c)
print('lines', collections.Counter(lk))

# ---- furniture
P = collections.defaultdict(list); hardp, mainp, servp, sidep, builtpp = prep(hard), prep(main), prep(serv), prep(side), prep(builtp); crossp = prep(crossings)
for q in car:                                                          # bollards between the bus lane and the other lanes
    if not q['bus']: continue
    s = q['g'].offset_curve(q['w'] / 2 - 3.65).difference(keep)
    for u in getattr(s, 'geoms', [s]):
        for d in np.arange(1, u.length, 2.1): p = u.interpolate(d); P['bollard'].append((p.x, p.y, 0))
# pedestrian railings at the kerb of the two main streets, along the shops
MAIN = ('Ilia Vekua Street', 'Omar Khizanishvili Street'); shopz = unary_union([p.buffer(16) for p, k in zip(B, KIND) if k == 7]); halts = unary_union([Point(x[3], x[4]).buffer(13) for x in S['stops']]); rails = 0
for q in car:
    if (q['t'].get('name:en') or '') not in MAIN or q['bridge']: continue
    for sg in (1, -1):
        g = q['g'].offset_curve(sg * (q['w'] / 2 + .45)).intersection(inner).intersection(shopz).difference(keep).difference(serv.buffer(1.6)).difference(halts).difference(main).difference(builtp)
        for u in getattr(g, 'geoms', [g]):
            if u.geom_type != 'LineString' or u.length < 6: continue
            for d in np.arange(0, u.length - 2, 2.): a, b = u.interpolate(d), u.interpolate(d + 2); P['rail'].append((a.x, a.y, math.atan2(b.y - a.y, b.x - a.x))); rails += 1
print('rails', rails)
lamp_pts = []
def lampline(g, off, gap, h, both=False):
    d, sgn = gap * .4, 1
    while d < g.length:
        a, b = g.interpolate(max(d - 1, 0)), g.interpolate(min(d + 1, g.length)); t = math.atan2(b.y - a.y, b.x - a.x); p = g.interpolate(d)
        for sg in ((1, -1) if both else (sgn,)):
            o = off
            for _ in range(5):
                x, y = p.x - math.sin(t) * o * sg, p.y + math.cos(t) * o * sg; pt = Point(x, y)
                if not hardp.intersects(pt): break
                o += .8
            if bp.contains(pt) and not hardp.intersects(pt.buffer(.25)) and not builtpp.intersects(pt.buffer(.5)) and not passage.intersects(pt.buffer(1)) and all((x - u) ** 2 + (y - v) ** 2 > 196 for u, v in lamp_pts[-60:]): lamp_pts.append((x, y)); P['lamp'].append((x, y, t - sg * math.pi / 2, h))
        sgn = -sgn; d += gap
for q in sorted(car, key=lambda q: q['c']):
    if q['c'] < 3: lampline(q['g'], q['w'] / 2 + .7, 30, 9.5)
    elif q['paved']: lampline(q['g'], q['w'] / 2 + .7, 36, 8)
for q in roads:
    if q['c'] == 4 and q['paved'] and urbanp.intersects(q['g']): lampline(q['g'], q['w'] / 2 + .8, 44, 6.5)
greens = unary_union([p for e in osm if e['tags'].get('leisure') in ('park', 'garden') for p in parts(poly(e))]); gp = prep(greens)
for q in roads:
    if q['c'] in (5, 7) and gp.intersects(q['g']): 
        for s in getattr(q['g'].intersection(greens), 'geoms', [q['g'].intersection(greens)]):
            if s.geom_type == 'LineString' and s.length > 16: lampline(s, q['w'] / 2 + .6, 21, 3.6)
for n in nodes:
    t = n['tags']; x, y = map(float, to_board(n['lon'], n['lat']))
    if not bp.contains(Point(x, y)): continue
    f = {'bench': 'bench', 'waste_basket': 'bin', 'waste_disposal': 'dumpster', 'recycling': 'dumpster', 'drinking_water': 'tap', 'payment_terminal': 'terminal', 'atm': 'terminal'}.get(t.get('amenity')) or {'gate': 'gate', 'lift_gate': 'liftgate', 'swing_gate': 'liftgate'}.get(t.get('barrier')) or ('swing' if t.get('leisure') == 'playground' else 'gym' if t.get('leisure') == 'fitness_station' else None)
    if f: P[f].append((x, y, float(n['tags'].get('direction', 'x')) if re.fullmatch(r'\d+', t.get('direction', '')) else rng.uniform(0, 6.28)))
for e in osm:
    lz = e['tags'].get('leisure')
    if lz in ('playground', 'fitness_station'):
        for p in parts(poly(e)):
            if bp.contains(p.centroid) and p.area > 20: c = p.representative_point(); P['swing' if lz == 'playground' else 'gym'].append((c.x, c.y, rng.uniform(0, 3.14)))
# entrances snapped to walls
ent = collections.defaultdict(list)
for n in nodes:
    e = n['tags'].get('entrance')
    if e not in ('main', 'staircase', 'yes'): continue
    x, y = map(float, to_board(n['lon'], n['lat'])); q = Point(x, y)
    if not bp.contains(q): continue
    j = int(bt.nearest(q)); 
    if B[j].exterior.distance(q) < 1.5 and KIND[j] in (1, 0, 7, 10): ent[j].append((round(x, 1), round(y, 1)))
print('entrances on', len(ent), 'buildings,', sum(map(len, ent.values())))

# parked cars
cars = []; cell = {}
def put_car(x, y, a, c=0, rng=rng):
    q = Point(x, y); 
    if not bp.contains(q): return
    body = Polygon([(x + math.cos(a) * u - math.sin(a) * v, y + math.sin(a) * u + math.cos(a) * v) for u, v in ((-2.3, -1), (2.3, -1), (2.3, 1), (-2.3, 1))])
    if builtpp.intersects(body) or crossp.intersects(body): return
    key = (int(x // 6), int(y // 6))
    if any((x - u) ** 2 + (y - v) ** 2 < d2 for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v, d2 in cell.get((key[0] + i, key[1] + j), ())): return
    cell.setdefault(key, []).append((x, y, 5.4)); cars.append((x, y, a + (math.pi if rng.random() < .5 else 0), c))
jp = prep(unary_union([Point(p).buffer(7) for p in junc]))
for p in parts(park.intersection(BOARD)):
    if p.area < 60: continue
    m = np.array(p.minimum_rotated_rectangle.exterior.coords); l = np.hypot(*np.diff(m, axis=0).T); i = int(l[1] > l[0]); d = (m[i + 1] - m[i]) / l[i]; o = m[i]; e = (m[i + 2] - m[i + 1]) / l[i + 1 if i == 0 else 0]; pp = prep(p.buffer(-.9)); ang = math.atan2(e[1], e[0]); rows = [2.6] if l[1 - i] < 12 else [v for b in np.arange(0, l[1 - i], 16.5) for v in (b + 2.7, b + 8.0 + 5.2 - .1)]
    for v in rows:
        for u in np.arange(1.6, l[i] - 1.2, 2.65):
            x, y = o + d * u + e * v
            if pp.contains(Point(x, y)) and rng.random() < .68: put_car(x, y, ang + rng.normal(0, .025))
npark = len(cars)
for q in roads:
    if q['c'] not in (3, 4) or not q['paved'] or q['g'].length < 14: continue
    g, dens = q['g'], .42 if urbanp.intersects(q['g']) else .12
    for sg in (1, -1) if q['c'] == 3 else (1,):
        d = 4.
        while d < g.length - 4:
            a, b = g.interpolate(d - 1), g.interpolate(d + 1); t = math.atan2(b.y - a.y, b.x - a.x); p = g.interpolate(d); o = (q['w'] / 2 + (-.75 if q['c'] == 3 else .75)) * sg; x, y = p.x - math.sin(t) * o, p.y + math.cos(t) * o
            if rng.random() < dens and not jp.intersects(Point(p.x, p.y)): put_car(x, y, t + rng.normal(0, .03), q['c'])
            d += 5.4 + rng.exponential(1.2)
# lanes with houses: cars stand on one side only, so that two cars can meet on the other. A generator of its own, so that nothing further down changes
own = np.random.default_rng(11); lane_cars = {i for i, c in enumerate(cars) if i >= npark and c[3] == 3}; cars = [c for i, c in enumerate(cars) if i not in lane_cars]; cell = {}
for x, y, *_ in cars: cell.setdefault((int(x // 6), int(y // 6)), []).append((x, y, 5.4))
for q in roads:
    if q['c'] != 3 or not q['paved'] or q['g'].length < 14: continue
    g, dens, d, sg = q['g'], .66 if urbanp.intersects(q['g']) else .2, 4., park_side(q['g'].coords)
    while d < g.length - 4:
        a, b = g.interpolate(d - 1), g.interpolate(d + 1); t = math.atan2(b.y - a.y, b.x - a.x); p = g.interpolate(d); o = (q['w'] / 2 - .75) * sg; x, y = p.x - math.sin(t) * o, p.y + math.cos(t) * o
        if own.random() < dens and not jp.intersects(Point(p.x, p.y)): put_car(x, y, t + own.normal(0, .03), 3, own)
        d += 5.4 + own.exponential(1.)
print('cars', npark, len(cars))

# walls around private plots: along lanes with houses, open at drives, corners and buildings
walls = []; hs = [i for i, q in enumerate(KIND) if q == 2]; ht = STRtree([B[i] for i in hs]); tiles = [z for g in (main.buffer(.35), serv.buffer(.35), dirt.buffer(.35), walk.buffer(.35), *[p.buffer(.6) for p in solid]) for z in cut(g)]; wt = STRtree(tiles)
for q in roads:
    if q['c'] not in (3, 4) or q['g'].length < 16 or urbanp.contains(q['g'].centroid) and md.contains(q['g'].centroid): continue
    for sg in (1, -1):
        c = q['g'].offset_curve(sg * (q['w'] / 2 + (1.5 if q['c'] == 3 else .9)))
        for s in getattr(c, 'geoms', [c]):
            if s.length < 8: continue
            d = 0.
            while d < s.length - 3:
                n = min(float(rng.uniform(9, 19)), s.length - d); u = substring(s, d, d + n - .02); mid = u.interpolate(.5, normalized=True); d += n
                if not bp.contains(mid) or not len(ht.query(mid.buffer(24), predicate='intersects')): continue
                hit = wt.query(u, predicate='intersects'); f = u.difference(unary_union([tiles[i] for i in hit])) if len(hit) else u
                for z in getattr(f, 'geoms', [f]):
                    if z.geom_type == 'LineString' and z.length > 3: walls.append((int(rng.choice([0, 0, 0, 1, 1, 2])), np.array(z.simplify(.15).coords)))
nrule = len(walls)
for e in osm:
    b = e['tags'].get('barrier')
    if b not in ('wall', 'fence', 'retaining_wall'): continue
    g = LineString(line(e['geometry'])).intersection(BOARD)
    for s in getattr(g, 'geoms', [g]):
        if s.geom_type == 'LineString' and s.length > 2: walls.append(({'fence': 3, 'retaining_wall': 4}.get(b, 0), np.array(s.simplify(.15).coords)))
print('walls by rule', nrule, 'mapped', len(walls) - nrule)

# ---- trees: trunks moved off roads and walls; species from height, winter greenness and place
xy = G['t_xy'].reshape(-1, 2) / 10.; h, rad = G['t_h'] / 10., G['t_r'] / 10.; nt = S['meta']['trees']; keepi = np.ones(len(xy), bool); blocked = unary_union([hard, dirt.buffer(-.4), built.buffer(.7)]); geo = cut(blocked, 60.); bl = STRtree(geo); edge = [LineString(c.coords[i:i + 2]) for p in parts(blocked) for c in [p.exterior, *p.interiors] for i in range(len(c.coords) - 1)]; et = STRtree(edge); xy = xy.copy()
import shapely
pts = shapely.points(xy); hit = bl.query(pts, predicate='within'); moved = dropped = 0
for i, j in zip(*hit):
    s = edge[int(et.nearest(pts[i]))]; q = s.interpolate(s.project(pts[i])); d = pts[i].distance(q)
    if d > 2.8: keepi[i] = False; dropped += 1; continue
    f = (d + .45) / max(d, .05); nxy = xy[i] + (np.array([q.x, q.y]) - xy[i]) * f
    if len(bl.query(Point(nxy), predicate='intersects')): keepi[i] = False; dropped += 1
    else: xy[i] = nxy; moved += 1
for m in (m for m in OWN.values() if clear(m)): keepi &= ~shapely.contains(Polygon(clear(m)), shapely.points(xy))
wg, sg_ = at(ndw, xy[:, 0], xy[:, 1]), at(ndvi, xy[:, 0], xy[:, 1]); u = rng.random(len(xy)); inmd = shapely.contains(md, shapely.points(xy)); kind = np.zeros(len(xy), 'u1')
ever = (wg > .47) & (u < .8) | (wg > .38) & (u < .32) | (u < .07); v = rng.random(len(xy)); tall = h > 8.5
kind[:] = np.where(ever, np.where(v < .62, 2, 3), np.where(tall & (v < .22) & inmd, 1, np.where((h < 5.5) & ~inmd, 4, 0))); kind[nt:] = np.where(ever[nt:], 6, 5); kind[(kind == 3) & (h > 15)] = 2
o = keepi; print('trees kept', int(o[:nt].sum()), 'shrubs', int(o[nt:].sum()), 'moved', moved, 'dropped', dropped, 'kinds', collections.Counter(kind[o].tolist()))
tk = np.nonzero(o)[0]; tile = ((xy[tk, 1] - Y0) // 130).astype(int) * 64 + ((xy[tk, 0] - X0) // 130).astype(int); tk = tk[np.lexsort((kind[tk], tile))]

# ---- write
q16 = lambda a: np.round((np.asarray(a, float).reshape(-1, 2) - (X0, Y0)) * 16).clip(0, 65535).astype('u2')
ang = lambda a: np.round((np.asarray(a, float) % (2 * math.pi)) / (2 * math.pi) * 65535).astype('u2')
sect = dict(s_c=np.array(pc, 'u1'), s_r=np.array(pr, 'u2'), s_rn=np.array(prn, 'u2'), s_xy=q16(np.concatenate(pv)), l_k=np.array(lk, 'u1'), l_n=np.array(ln, 'u2'), l_xy=q16(np.concatenate(lv)), c_xy=q16([c[:2] for c in cars]), c_a=ang([c[2] for c in cars]),
            w_k=np.array([w[0] for w in walls], 'u1'), w_n=np.array([len(w[1]) for w in walls], 'u2'), w_xy=q16(np.concatenate([w[1] for w in walls])), v_xy=q16(xy[tk]), v_h=np.round(h[tk] * 10).astype('u1'), v_r=np.round(rad[tk] * 10).astype('u1'), v_k=kind[tk])
fk = sorted(P); fi = [(i, *p[:3], p[3] if len(p) > 3 else 0) for i, n in enumerate(fk) for p in P[n]]; sect['f_k'] = np.array([f[0] for f in fi], 'u1'); sect['f_xy'] = q16([f[1:3] for f in fi]); sect['f_a'] = ang([f[3] for f in fi]); sect['f_h'] = np.round(np.array([f[4] for f in fi]) * 10).astype('u1')
print({n: len(P[n]) for n in fk}); print('streets.bin', pack(f'{OUT}/streets.bin.gz', sect))
json.dump(dict(surf=[s[0] for s in SURF], lines=['kerb', 'solid', 'dash', 'yellow', 'stop'], furn=fk, entr={str(i): v for i, v in ent.items()}, rule=dict(lamps='by rule', cars='by rule', walls=nrule, bollards='bus lanes mapped in OpenStreetMap', rails='by rule, along the shops of Vekua and Khizanishvili streets'), osm=load('all')['osm3s']['timestamp_osm_base']), open(f'{OUT}/streets.json', 'w'), separators=(',', ':'), ensure_ascii=False)
