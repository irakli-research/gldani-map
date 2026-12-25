"""Builds public/data/gldani.{bin.gz,json}: everything the drawing needs, in board coordinates."""
import collections, gzip, json, re, time
import numpy as np
from shapely.geometry import LineString, MultiLineString, Point
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep
from scipy.ndimage import gaussian_filter as gf, maximum_filter, map_coordinates
from common import *
import heights as H, terrain as T
from match import CARS, follow, graph
from models import BUILT, OWN, SHAPE, entry, footprint

t0 = time.time(); OUT = os.path.join(HERE, '..', 'public', 'data')
allj, relj = load('all'), load('rel'); STAMP = allj['osm3s']['timestamp_osm_base']
osm = [e for e in allj['elements'] if 'geometry' in e] + [e for e in relj['elements'] if e['tags'].get('type') != 'boundary']
nodes = load('nodes')['elements']; places = [e for e in relj['elements'] + allj['elements'] if e['tags'].get('place') and ('geometry' in e or 'members' in e)]
bp = prep(BOARD); dt = np.load(f'{WORK}/dtm10.npz'); Z, gx, gy = dt['z'], dt['xs'], dt['ys']; ZB = 440.0
elev = lambda p: map_coordinates(Z, [(np.asarray(p)[:, 1] - gy[0]) / 10, (np.asarray(p)[:, 0] - gx[0]) / 10], order=1, mode='nearest')
excl = unary_union([poly(e) for e in places if any(k in e['tags'].get('name:en', '') for k in EXCLUDED)]); ex = prep(excl)
sect, strings = {}, {}; num = lambda v, k, t: np.round(np.asarray(v, float) * k).astype(t)

# ---- microdistricts
MD = [('ა', 'A', '"ა"'), ('II', 'II', 'მე-2 '), ('IV', 'IV', 'მე-4 '), ('VI', 'VI', 'მე-6 '), ('VIII', 'VIII', 'მე-8 '), ('I', 'I', '1-ლი '), ('III', 'III', 'მე-3 '), ('IIIა', 'IIIa', 'მე-3ა '), ('V', 'V', 'მე-5 '), ('VII', 'VII', 'მე-7 ')]
md = [max((poly(e) for e in places if e['tags']['place'] == 'city_block' and k in e['tags'].get('name', '') and 'გლდანის' in e['tags']['name']), key=lambda p: p.area) for _, _, k in MD]
mdp = [prep(p) for p in md]; blocks = unary_union(md); bertu = max((poly(e) for e in places if e['tags'].get('name:en') == 'Bertubani'), key=lambda p: p.area)

# ---- buildings
def kind(t, p, inmd):
    b = t['building']; a = t.get('amenity', ''); s = t.get('shop', '')
    if b == 'construction' or 'construction' in t: return 12
    if b in ('church', 'chapel', 'cathedral') or a == 'place_of_worship': return 6
    if b == 'school' or a == 'school': return 4
    if b == 'kindergarten' or a == 'kindergarten': return 5
    if b in ('hospital', 'clinic') or a in ('hospital', 'clinic'): return 9
    if b in ('garage', 'garages', 'shed', 'hut'): return 3
    if b in ('storage_tank', 'service', 'transformer_tower') or t.get('power') or t.get('man_made') == 'storage_tank': return 13
    if b in ('roof', 'grandstand', 'carport'): return 11
    if b == 'apartments' or (b == 'residential' and p.area > 250): return 1
    if b in ('industrial', 'warehouse', 'manufacture', 'greenhouse'): return 8
    if b in ('commercial', 'retail', 'office', 'kiosk', 'supermarket', 'hotel') or s: return 7
    if b in ('public', 'sports_hall', 'sports_centre', 'civic') or a in ('theatre', 'police', 'community_centre') or t.get('leisure') or t.get('sport'): return 10
    if b in ('house', 'detached', 'semidetached_house', 'terrace', 'bungalow') or (b in ('yes', 'residential') and not inmd and 34 < p.area < 360): return 2
    return 3 if p.area < 34 else 0
B = []
for e in osm:
    if 'building' not in e['tags'] or e['tags']['building'] in ('no', 'ruins'): continue
    for p in [Polygon(footprint(OWN[e['id']]))] if e['id'] in OWN and OWN[e['id']]['form'] in SHAPE else parts(poly(e)):
        c = p.centroid
        if not bp.contains(c) or ex.contains(c): continue
        if not bp.contains(p): p = max(parts(p.intersection(BOARD)) or [Polygon()], key=lambda q: q.area)
        if p.area < 7: continue
        p = p.simplify(.35 if p.area < 400 else .5); d = next((i + 1 for i, m in enumerate(mdp) if m.contains(p.representative_point())), 0); B.append((e, e['tags'], p, d, 2 if OWN.get(e['id'], {}).get('form') == 'aframe' else kind(e['tags'], p, d > 0)))
lv, est, F, hstat = H.estimate([b[1] for b in B], [b[2] for b in B]); B = [(e, t, p, d, 1 if k == 0 and p.area > 180 and (lv[i] if lv[i] == lv[i] else est[i]) >= 5 else k) for i, (e, t, p, d, k) in enumerate(B)]; rows, rings, verts, nums, sts = [], [], [], [], []
snum, sst = {'': 0}, {'': 0}; key = lambda dct, s: dct.setdefault(s, len(dct)); src_n = collections.Counter()
def quad(p):
    r = p.simplify(.9); c = np.array(r.exterior.coords)[:-1]
    if len(c) != 4 or p.interiors or p.area / p.minimum_rotated_rectangle.area < .87: return None
    return c
for i, (e, t, p, d, k) in enumerate(B):
    L, src = (lv[i], 1) if not np.isnan(lv[i]) else (est[i], 2)
    if src == 2:
        if k in (3, 13, 11): L, src = 1, 3
        elif k == 4: L, src = 3, 3
        elif k == 5: L, src = 2, 3
        elif k == 6: L, src = 2, 3
        elif k == 2: L = min(max(L, 1), 3)
        elif k in (0, 7, 8) and np.isnan(F[i, 0]): L, src = 1 if p.area < 150 else 2, 3
    try: tag = float(re.match(r'[\d.]+', t.get('height', ''))[0])
    except TypeError: tag = None
    per, add = {1: (2.8 if L in (5, 8, 9, 14, 16, 17) else 3.0, 1.5), 2: (2.8, .3), 3: (2.4, .2), 4: (3.4, .8), 5: (3.3, .6), 6: (4.2, 0), 7: (3.6, .6), 8: (4.6, .5), 9: (3.4, .8), 10: (4.0, .6), 11: (4.0, .3), 12: (3.0, .5), 13: (2.8, .2)}.get(k, (3.1, .5))
    h = tag or L * per + add; own = OWN.get(e['id'])
    if tag: src = 1
    if own: h, L, src = own['h'], own['floors'], own.get('src', 4)
    if e['id'] in BUILT: k, L, src = 1, BUILT[e['id']], 5; h = L * 3 + 1.5
    r = [np.array(q.coords)[:-1] for q in [p.exterior, *p.interiors]]; z = elev(r[0]); q = None if own else quad(p) if k == 2 or (k == 0 and p.area < 260 and d == 0) else None; roof = 0
    if q is not None:
        r = [q]; s = np.hypot(*np.diff(np.r_[q, q[:1]], axis=0).T); a, b = (s[0] + s[2]) / 2, (s[1] + s[3]) / 2; roof = 2 if max(a, b) / min(a, b) < 1.45 else 1
    if k == 6 and p.area > 60: roof = 3
    if own: roof = 4
    if own and 'z' in own: h = own['z'] + ZB + own['h'] - z.mean()
    for j, q in enumerate(r):
        q = np.asarray(q); area2 = np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
        if (area2 > 0) != (j == 0): q = q[::-1]
        rings.append(len(q)); verts.append(q)
    st = t.get('addr:place') or t.get('addr:street') or ''; en = t.get('addr:place:en') or t.get('addr:street:en') or ''
    src_n[src] += 1; rows.append((len(r), round((z.min() - ZB) * 10), round((z.mean() - ZB + h) * 10), min(int(L), 255), k, d, src, roof, e['id'], key(snum, t.get('addr:housenumber', '')[:12]), key(sst, st + '|' + en), key(snum, '')))
R = list(zip(*rows)); sect['b_rings'], sect['b_base'], sect['b_top'] = np.array(R[0], 'u1'), np.array(R[1], 'u2'), np.array(R[2], 'u2')
for n, j in (('b_floors', 3), ('b_kind', 4), ('b_md', 5), ('b_src', 6), ('b_roof', 7)): sect[n] = np.array(R[j], 'u1')
sect['b_osm'], sect['b_num'], sect['b_st'] = np.array(R[8], 'u4'), np.array(R[9], 'u2'), np.array(R[10], 'u2'); sect['b_rel'] = np.array(['members' in b[0] for b in B], 'u1')
sect['b_rn'], sect['b_xy'] = np.array(rings, 'u2'), num(np.concatenate(verts), 10, 'i2'); strings['num'], strings['st'] = list(snum), list(sst)
strings['bname'] = {i: [t.get('name:ka') or KA.get(t['name'], t['name']), t.get('name:en', '')] for i, (e, t, *_) in enumerate(B) if 'name' in t}
strings['models'] = {i: entry(OWN[b[0]['id']]) for i, b in enumerate(B) if b[0]['id'] in OWN}; strings['bname'].update({i: OWN[B[i][0]['id']]['name'] for i in strings['models'] if 'name' in OWN[B[i][0]['id']]})
print('buildings', len(B), 'height source', dict(src_n), hstat, 'kinds', collections.Counter(b[4] for b in B), 'pitched', sum(r[7] in (1, 2) for r in rows))

# ---- ground areas (painted in this order)
AREA = [('yard', {'landuse': 'residential'}), ('garden', {'landuse': 'allotments orchard vineyard'}), ('grassland', {'natural': 'grassland heath', 'landuse': 'meadow grass farmland greenfield'}), ('industrial', {'landuse': 'industrial garages'}),
        ('commercial', {'landuse': 'commercial retail'}), ('bare', {'natural': 'bare_rock sand scree shingle beach mud', 'landuse': 'construction brownfield'}), ('campus', {'landuse': 'education religious', 'amenity': 'school kindergarten hospital'}),
        ('scrub', {'natural': 'scrub shrubbery'}), ('wood', {'natural': 'wood', 'landuse': 'forest'}), ('park', {'leisure': 'park garden'}), ('cemetery', {'landuse': 'cemetery'}), ('wetland', {'natural': 'wetland'}),
        ('parking', {'amenity': 'parking marketplace', 'area:highway': '*'}), ('playground', {'leisure': 'playground fitness_station dog_park'}), ('pitch', {'leisure': 'pitch track stadium'}), ('water', {'natural': 'water', 'leisure': 'swimming_pool'})]
ac, ar, arn, av = [], [], [], []; gnd = collections.defaultdict(list)
for ci, (name, rule) in enumerate(AREA):
    for e in osm:
        t = e['tags']
        if 'building' in t or t.get('place') or not any(t.get(k) and (v == '*' or t[k] in v.split()) for k, v in rule.items()): continue
        g = poly(e)
        if g.is_empty or not bp.intersects(g): continue
        for p in parts(g.intersection(BOARD).simplify(.6)):
            if p.area < 25: continue
            gnd[name].append(p); rs = [p.exterior, *p.interiors]; ac.append(ci); ar.append(len(rs))
            for q in rs: c = np.array(q.coords)[:-1]; arn.append(len(c)); av.append(c)
sect['a_class'], sect['a_rings'], sect['a_rn'], sect['a_xy'] = np.array(ac, 'u1'), np.array(ar, 'u2'), np.array(arn, 'u2'), num(np.concatenate(av), 10, 'i2'); strings['areas'] = [a[0] for a in AREA]
lakes = {n: max((poly(e) for e in osm if e['tags'].get('name') == n and 'geometry' in e), key=lambda p: p.area) for n in ('დიდი ტბა', 'პატარა ტბა')}

# ---- streets
RC = ['trunk primary motorway', 'secondary', 'tertiary primary_link secondary_link trunk_link tertiary_link', 'residential unclassified living_street', 'service', 'pedestrian', 'track', 'footway cycleway', 'steps', 'path']
rc = {k: i for i, s in enumerate(RC) for k in s.split()}; rcl, rw, rn, rv, names, lit = [], [], [], [], collections.defaultdict(list), []
for e in osm:
    t = e['tags']
    if t.get('highway') not in rc or 'geometry' not in e or t.get('area') == 'yes' or t.get('tunnel') in ('yes', 'building_passage') or t.get('indoor') == 'yes': continue
    g = LineString(line(e['geometry'])).intersection(BOARD)
    for s in ([g] if g.geom_type == 'LineString' else getattr(g, 'geoms', [])):
        if s.geom_type != 'LineString' or s.length < 3: continue
        s = s.simplify(.4); c = np.array(s.coords); rcl.append(rc[t['highway']] | (16 if t.get('bridge') == 'yes' else 0) | (32 if t.get('lit') == 'yes' else 0)); rw.append(round(road_width(t) * 10)); rn.append(len(c)); rv.append(c)
        if 'name' in t and rc[t['highway']] < 6: names[(t.get('name:ka') or KA.get(t['name'], t['name']), t.get('name:en', ''), min(rc[t['highway']], 3))].append(s)
sect['r_class'], sect['r_w'], sect['r_n'], sect['r_xy'] = np.array(rcl, 'u1'), np.array(rw, 'u1'), np.array(rn, 'u2'), num(np.concatenate(rv), 10, 'i2')
lab = []
for (ka, en, c), ls in names.items():
    m = linemerge(ls) if len(ls) > 1 else ls[0]
    for s in sorted([m] if m.geom_type == 'LineString' else m.geoms, key=lambda s: -s.length)[:2 if c < 3 else 1]:
        if s.length < (30 if c == 3 else 70): continue               # dead ends are short but have names people use
        for f in ((.5,) if s.length < 900 else (.25, .75)):
            a, b = s.interpolate(max(0, f * s.length - 35)), s.interpolate(min(s.length, f * s.length + 35)); q = s.interpolate(f * s.length); lab.append([ka, en, c, round(q.x, 1), round(q.y, 1), round(math.degrees(math.atan2(b.y - a.y, b.x - a.x)), 1), round(s.length)])
strings['streets'] = lab

def lines_of(pick, tol=.5):
    out = []
    for e in osm:
        if 'geometry' not in e or not pick(e['tags']): continue
        g = LineString(line(e['geometry'])).intersection(BOARD)
        out += [np.round(np.array(s.simplify(tol).coords) * 10).astype(int).ravel().tolist() for s in ([g] if g.geom_type == 'LineString' else getattr(g, 'geoms', [])) if s.geom_type == 'LineString' and s.length > 4]
    return out
strings['streams'] = lines_of(lambda t: t.get('waterway') in ('stream', 'river', 'drain', 'canal') and not t.get('tunnel')); strings['fences'] = lines_of(lambda t: t.get('barrier') in ('fence', 'wall', 'retaining_wall'))
from shapely.strtree import STRtree
rl = [LineString(v) for v in rv]; car = [i for i, c in enumerate(rcl) if (c & 15) < 5]; rt = STRtree([rl[i] for i in car]); cross, signals = [], []
for n in nodes:
    h = n['tags'].get('highway')
    if h not in ('crossing', 'traffic_signals'): continue
    q = Point(to_board(n['lon'], n['lat']))
    if not bp.contains(q): continue
    j = car[int(rt.nearest(q))]; l = rl[j]
    if l.distance(q) > 6: continue
    d = l.project(q); a, b = l.interpolate(max(d - 2, 0)), l.interpolate(min(d + 2, l.length)); rec = [round(q.x, 1), round(q.y, 1), round(math.atan2(b.y - a.y, b.x - a.x), 3), round(rw[j] / 10, 1)]
    if h == 'crossing': cross.append(rec)
    if h == 'traffic_signals' or n['tags'].get('crossing') == 'traffic_signals': signals.append(rec)
strings['cross'], strings['signals'] = cross, signals; print('streams', len(strings['streams']), 'fences', len(strings['fences']), 'crossings', len(cross), 'signals', len(signals))

# ---- trees: treetops in the 1 m canopy height map, plus mapped trees and rows
chm = np.concatenate([np.load(f'{RAW}/chm_{k}.npy') for k in range(8)]).astype('f4'); a, _, c0, _, e0, f0 = eval(open(f'{RAW}/chm.txt').read())
from pyproj import Transformer
m2l = Transformer.from_crs(3857, 4326, always_xy=True); sm = gf(chm, .9); pk = sm > 2.8; r_, c_ = np.nonzero(pk); lo, la = m2l.transform(c0 + (c_ + .5) * a, f0 + (r_ + .5) * e0); tx, ty = to_board(lo, la); th = sm[r_, c_]
from matplotlib.path import Path
inb = Path(FRAME).contains_points(np.c_[tx, ty]); tx, ty, th = tx[inb], ty[inb], th[inb]; ext = (X0, Y0, X1, Y1); D = 1.0
occ = T.raster([(b[2].buffer(.8), 1) for b in B] + [(p, 1) for p in lakes.values()], D, extent=ext).astype(bool) | T.raster([(LineString(v).buffer(w / 20 + .3), 1) for v, w, c in zip(rv, rw, rcl) if (c & 15) < 4], D, extent=ext).astype(bool)
ok = ~occ[np.clip((ty - Y0).round().astype(int), 0, occ.shape[0] - 1), np.clip((tx - X0).round().astype(int), 0, occ.shape[1] - 1)]; tx, ty, th = tx[ok], ty[ok], th[ok]
extra = [to_board(n['lon'], n['lat']) for n in nodes if n['tags'].get('natural') == 'tree']
for e in osm:
    if e['tags'].get('natural') == 'tree_row' and 'geometry' in e: s = LineString(line(e['geometry'])); extra += [(s.interpolate(k).x, s.interpolate(k).y) for k in np.arange(3, s.length, 6.5)]
from scipy.spatial import cKDTree
rad = np.clip(1.25 + .25 * th, 1.8, 4.8); rng = np.random.default_rng(7); keep = np.zeros(len(tx), bool); order = np.argsort(-(th + rng.uniform(0, 2.2, len(th)))); cell = {}
for i in order.tolist():                                           # greedy packing: tallest crowns first, spacing follows crown size
    x, y, q = tx[i], ty[i], rad[i] * 1.62; a_, b_ = int(x // 6), int(y // 6)
    if all((x - tx[k]) ** 2 + (y - ty[k]) ** 2 > q * q for u in (a_ - 1, a_, a_ + 1) for v in (b_ - 1, b_, b_ + 1) for k in cell.get((u, v), ())): keep[i] = True; cell.setdefault((a_, b_), []).append(i)
tr = None
tx, ty, th, rad = tx[keep], ty[keep], th[keep], rad[keep]; tr = cKDTree(np.c_[tx, ty]); add = np.array([p for p in extra if bp.contains(Point(p)) and tr.query(p)[0] > 4])
if len(add): tx, ty, th, rad = np.r_[tx, add[:, 0]], np.r_[ty, add[:, 1]], np.r_[th, np.full(len(add), 6.)], np.r_[rad, np.full(len(add), 2.3)]
# shrubs: the 1-2.8 m layer of the canopy map, plus mapped hedges; kept after the trees so small devices can skip them
lowm = (sm > 1.0) & (sm <= 2.8); r_, c_ = np.nonzero(lowm); lo, la = m2l.transform(c0 + (c_ + .5) * a, f0 + (r_ + .5) * e0); sx, sy = to_board(lo, la); shh = sm[r_, c_]; k = Path(FRAME).contains_points(np.c_[sx, sy]); sx, sy, shh = sx[k], sy[k], shh[k]
k = ~occ[np.clip((sy - Y0).round().astype(int), 0, occ.shape[0] - 1), np.clip((sx - X0).round().astype(int), 0, occ.shape[1] - 1)]; sx, sy, shh = sx[k], sy[k], shh[k]; hed = []
for e in osm:
    if e['tags'].get('barrier') == 'hedge' and 'geometry' in e: q = LineString(line(e['geometry'])); hed += [(q.interpolate(j).x, q.interpolate(j).y) for j in np.arange(.5, q.length, 1.3)]
near = cKDTree(np.c_[tx, ty]).query(np.c_[sx, sy])[0] > 2.6; sx, sy, shh = sx[near], sy[near], shh[near]; keep = np.zeros(len(sx), bool); cell = {}
for i in np.argsort(-(shh + rng.uniform(0, 1.5, len(shh)))).tolist():
    x, y = sx[i], sy[i]; a_, b_ = int(x // 3), int(y // 3)
    if all((x - sx[j]) ** 2 + (y - sy[j]) ** 2 > 10. for u in (a_ - 1, a_, a_ + 1) for v in (b_ - 1, b_, b_ + 1) for j in cell.get((u, v), ())): keep[i] = True; cell.setdefault((a_, b_), []).append(i)
hed = np.array([p for p in hed if bp.contains(Point(p))] or np.zeros((0, 2))); hx, hy = np.r_[sx[keep], hed[:, 0]], np.r_[sy[keep], hed[:, 1]]; hh = np.r_[shh[keep], np.full(len(hed), 1.5)]; print('shrubs', len(hx), 'of which hedge', len(hed))
o = np.lexsort((tx, (ty // 60))); nt = len(tx); sect['t_xy'], sect['t_h'], sect['t_r'] = num(np.r_[np.c_[tx, ty][o], np.c_[hx, hy]], 10, 'i2'), num(np.r_[np.clip(th[o], 2.8, 25), np.clip(hh, .8, 2.7)], 10, 'u1'), num(np.r_[rad[o], .55 + .33 * hh], 10, 'u1'); nd = np.load(f'{WORK}/ndvi.npz'); sect['ndvi'] = num(np.clip(nd['v'], 0, 1), 255, 'u1')
lon_, lat_ = to_lonlat(*np.meshgrid(np.arange(X0, X1, 2.), np.arange(Y0, Y1, 2.))); mx, my = Transformer.from_crs(4326, 3857, always_xy=True).transform(lon_, lat_); can = chm[((my - f0) / e0).astype(int), ((mx - c0) / a).astype(int)] > 2
np.savez_compressed(f'{WORK}/canopy2.npz', can=can); print('trees', len(tx), 'mapped extra', len(add))

# ---- terrain for the board (10 m, centimetres, row-delta coded)
ix, iy = (gx >= X0) & (gx <= X1), (gy >= Y0) & (gy <= Y1); z = num(Z[np.ix_(iy, ix)] - ZB, 100, 'i4'); dz = np.diff(z, axis=1, prepend=0).astype('i2'); sect['z'] = dz

# ---- transit
KA = {'Niko Ketskhoveli Street': 'ნიკო კეცხოველის ქუჩა'}  # stops that the map names only in English
ST = {n['id']: n for n in nodes if n['tags'].get('highway') == 'bus_stop' or n['tags'].get('public_transport') == 'platform'}; stops, sidx = [], {}
for i, n in ST.items():
    p = to_board(n['lon'], n['lat'])
    if bp.contains(Point(p)) and n['tags'].get('name'): t = n['tags']; sidx[i] = len(stops); stops.append([t.get('gtfs:stop_id', ''), t.get('name:ka') or KA.get(t['name'], t['name']), t.get('name:en', ''), round(float(p[0]), 1), round(float(p[1]), 1), [], int(t.get('shelter') == 'yes')])
def clip(pts, area):
    """Parts of a path inside `area`, in travel order. A plain intersection would also cut the path wherever it crosses itself."""
    out = []
    for a, b in zip(pts, pts[1:]):
        g = LineString([a, b]).intersection(area)
        for s in sorted((s for s in getattr(g, 'geoms', [g]) if s.geom_type == 'LineString' and s.length > 0), key=lambda s: Point(a).distance(Point(s.coords[0]))):
            c = [tuple(q) for q in s.coords]
            if out and math.dist(out[-1][-1], c[0]) < .01: out[-1] += c[1:]
            else: out.append(c)
    return out
routes, inner = [], BOARD.buffer(-2)
for e in load('routes')['elements']:
    t = e['tags']; ls = [LineString(line(m['geometry'])) for m in e['members'] if m['type'] == 'way' and m.get('geometry') and len(m['geometry']) > 1 and not m.get('role', '').startswith('platform')]
    if t['route'] == 'subway' or not ls: continue
    pts = []                                                       # follow members in order, flipping as needed
    for i, s in enumerate(ls):
        c = np.array(s.coords)
        if pts: c = c if np.hypot(*(c[0] - pts[-1])) <= np.hypot(*(c[-1] - pts[-1])) else c[::-1]
        elif len(ls) > 1: n0 = ls[1]; c = c if n0.distance(Point(c[-1])) <= n0.distance(Point(c[0])) else c[::-1]
        pts += list(c[1:] if pts and np.hypot(*(c[0] - pts[-1])) < 1 else c)
    segs = [np.array(LineString(q).simplify(.8).coords) for q in clip(pts, inner) if LineString(q).length > 40]
    ss = [sidx[m['ref']] for m in e['members'] if m['type'] == 'node' and m['ref'] in sidx]
    if not segs or sum(len(s) for s in segs) < 3: continue
    mini = 'მიკრო' in t['name']; j = len(routes)
    for k in ss:
        if t['ref'] not in stops[k][5]: stops[k][5].append(t['ref'])
    routes.append(dict(ref=t['ref'], mini=int(mini), a=t.get('from', ''), b=t.get('to', ''), stops=ss, line=[[[round(float(x), 1), round(float(y), 1)] for x, y in s] for s in segs]))
# Routes OpenStreetMap does not have yet, taken from TTC on 25 December 2026; skipped once OSM has them.
G = graph([(line(e['geometry']), e['tags']) for e in osm if e['tags'].get('highway') in CARS and 'geometry' in e]); known, byid = {r['ref'] for r in routes}, {s[0]: k for k, s in enumerate(stops) if s[0]}
for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ttc_routes.json'))):
    if r['ref'] in known: continue
    segs = [np.array(LineString(follow(q, G) or q).simplify(.4).coords) for q in clip([tuple(to_board(*p)) for p in r['line']], inner) if LineString(q).length > 40]
    ss = [byid[s[0]] for s in r['stops'] if s[0] in byid]
    for k in ss:
        if r['ref'] not in stops[k][5]: stops[k][5].append(r['ref'])
    routes.append(dict(ref=r['ref'], mini=r['mini'], a=r['a'], b=r['b'], stops=ss, line=[[[round(float(x), 1), round(float(y), 1)] for x, y in s] for s in segs]))
for s in stops: s[5].sort()
strings['stops'], strings['routes'] = stops, routes; refs = sorted({(r['ref'], r['mini']) for r in routes}); print('stops', len(stops), 'routes', len(refs), 'of which minibus', sum(m for _, m in refs))
metro = [[list(np.round(np.array(s.coords), 1).tolist()) for s in ([g] if g.geom_type == 'LineString' else g.geoms) if s.geom_type == 'LineString'] for e in osm if e['tags'].get('railway') == 'subway' and 'geometry' in e for g in [LineString(line(e['geometry'])).intersection(BOARD)] if not g.is_empty]
strings['metro'] = [s for q in metro for s in q]

# ---- places of daily life
CAT = [('school', 'amenity', 'school college university language_school'), ('kindergarten', 'amenity', 'kindergarten childcare'), ('health', 'amenity', 'hospital clinic doctors dentist'), ('health', 'healthcare', 'clinic doctor laboratory dentist hospital'), ('pharmacy', 'amenity', 'pharmacy'), ('grocery', 'shop', 'supermarket convenience greengrocer bakery butcher'), ('grocery', 'amenity', 'marketplace'), ('shop', 'shop', 'mall department_store clothes electronics hardware doityourself furniture houseware chemist beauty hairdresser books stationery toys pet mobile_phone shoes'),
       ('food', 'amenity', 'restaurant cafe fast_food bar pub'), ('service', 'amenity', 'bank post_office police fire_station townhall library community_centre'), ('service', 'office', 'government notary telecommunication energy_supplier'), ('worship', 'amenity', 'place_of_worship'), ('sport', 'leisure', 'sports_centre fitness_centre stadium swimming_pool sports_hall'), ('culture', 'amenity', 'theatre cinema arts_centre'), ('fuel', 'amenity', 'fuel charging_station'), ('water', 'amenity', 'drinking_water'), ('playground', 'leisure', 'playground')]
poi, seen = [], set()
for e in nodes + osm:
    t = e['tags']; c = next((c for c, k, v in CAT if t.get(k) in v.split()), None)
    if not c: continue
    if 'lon' in e: p = Point(to_board(e['lon'], e['lat']))
    else:
        g = poly(e)
        if g.is_empty: continue
        p = g.representative_point()
    if not bp.contains(p) or ex.contains(p): continue
    nm = t.get('name:ka') or t.get('name') or t.get('brand') or ''; k = (c, nm, round(p.x / 25), round(p.y / 25))
    if k in seen: continue
    seen.add(k); sub = t.get('amenity') or t.get('shop') or t.get('leisure') or t.get('healthcare') or t.get('office'); poi.append([c, round(p.x, 1), round(p.y, 1), nm, t.get('name:en', ''), sub, t.get('opening_hours', '')])
strings['poi'] = poi; print('places', collections.Counter(p[0] for p in poi), 'with hours', sum(bool(p[6]) for p in poi))

# ---- microdistrict figures
def figures(p, i):
    pp = prep(p); m = [j for j in range(len(B)) if (B[j][3] == i if i else pp.contains(B[j][2].representative_point()))]; ap = [j for j in m if B[j][4] == 1]; fl = np.array([rows[j][3] for j in ap]) if ap else np.array([0]); foot = sum(B[j][2].area for j in m); gfa = sum(B[j][2].area * rows[j][3] for j in m)
    M = Path(np.array(p.exterior.coords)).contains_points(np.c_[[g.ravel() for g in np.meshgrid(np.arange(X0, X1, 2.), np.arange(Y0, Y1, 2.))]].T).reshape(can.shape); inn = lambda c: sum(1 for q in poi if q[0] == c and pp.contains(Point(q[1], q[2]))); zz = elev(np.array(p.exterior.coords))
    return dict(ha=round(p.area / 1e4, 1), buildings=len(m), blocks=len(ap), floors=round(float(np.average(fl, weights=[B[j][2].area for j in ap])) if ap else 0, 1), top=int(fl.max()), far=round(gfa / p.area, 2), cover=round(foot / p.area * 100), green=round(float(can[M].mean()) * 100), trees=int(Path(np.array(p.exterior.coords)).contains_points(np.c_[tx, ty]).sum()), stops=sum(1 for s in stops if p.buffer(25).contains(Point(s[3], s[4]))), school=inn('school'), kindergarten=inn('kindergarten'), pharmacy=inn('pharmacy'), grocery=inn('grocery'), zmin=round(float(zz.min())), zmax=round(float(zz.max())))
xy = lambda p: [[round(x, 1), round(y, 1)] for x, y in p.simplify(1).exterior.coords[:-1]]
strings['md'] = [dict(ka=a, en=b, at=[round(v, 1) for v in p.representative_point().coords[0]], c=[round(p.centroid.x, 1), round(p.centroid.y, 1)], ring=xy(p), **figures(p, i + 1)) for i, ((a, b, _), p) in enumerate(zip(MD, md))]
strings['bertubani'] = dict(ring=xy(bertu.intersection(BOARD)), **figures(bertu, 0)); strings['frame'], strings['meta'] = FRAME, dict(osm=STAMP, bearing=BEARING, origin=ORIGIN, z0=ZB, heights=hstat, height_src=dict(src_n), trees=nt, ndvi=str(nd['date']), big=float(dt['big']), small=float(dt['small']), nx=int(ix.sum()), ny=int(iy.sum()), x0=X0, y0=Y0, x1=X1, y1=Y1)
strings['lakes'] = [dict(ka=n, en=en, level=round(float(dt[k]), 1), ha=round(p.area / 1e4, 1), at=[round(p.representative_point().x, 1), round(p.representative_point().y, 1)], ring=xy(p)) for (n, p), en, k in zip(lakes.items(), ('Didi Tba', 'Patara Tba'), ('big', 'small'))]
for m in strings['md']: print(m['ka'], {k: v for k, v in m.items() if k not in ('ring', 'at', 'c', 'ka', 'en')})

if __name__ == '__main__':
    print('bin', pack(f'{OUT}/gldani.bin.gz', sect)); open(f'{OUT}/gldani.json', 'w').write(re.sub('მიკრო[ -]რაიონ', 'მიკრორაიონ', json.dumps(strings, ensure_ascii=False, separators=(',', ':')))); print('json', os.path.getsize(f'{OUT}/gldani.json')); print(round(time.time() - t0, 1), 's')
