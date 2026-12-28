"""The network that cars drive on and people walk on. Writes public/data/ways.bin.gz.

Mapped in OpenStreetMap: streets, lanes, one-way streets, bus and cycle lanes, footpaths, steps, pavements, crossings.
Drawn by rule: a pavement on both sides of every street that streets.py gives one. Who drives and walks on it is made up in the app (src/traffic, src/crowd).
"""
import collections, math, re
import numpy as np
from shapely import STRtree
from shapely.geometry import LineString, Point
from shapely.prepared import prep
from common import *

OUT = os.path.join(HERE, '..', 'public', 'data'); bp = prep(BOARD); edge = BOARD.boundary
DRIVE = {'trunk': 0, 'primary': 0, 'motorway': 0, 'secondary': 1, 'tertiary': 2, 'primary_link': 2, 'secondary_link': 2, 'trunk_link': 2, 'tertiary_link': 2, 'residential': 3, 'unclassified': 3, 'living_street': 3}
LOOSE = ('unpaved', 'ground', 'gravel', 'dirt', 'grass', 'fine_gravel', 'pebblestone', 'compacted', 'sand', 'rock', 'dirt/sand')
ONE, BUS, CYC, SLIM, BRIDGE, LEFT, RIGHT = 1, 2, 4, 8, 16, 32, 64
key = lambda p: (round(p[0], 1), round(p[1], 1))

def inside(c):
    """Pieces of a line that lie on the board"""
    g = LineString(c)
    if bp.contains(g): return [np.array(c)]
    g = g.intersection(BOARD); return [np.array(p.coords) for p in getattr(g, 'geoms', [g]) if p.geom_type == 'LineString' and p.length > 2]

def network(lines):
    """Cuts lines (points, attributes) where they meet and joins them again where only two of the same kind meet. Returns nodes and edges (a, b, points, attributes)"""
    use = collections.Counter()
    for c, _ in lines:
        for i, p in enumerate(c): use[key(p)] += 1 if 0 < i < len(c) - 1 else 2
    ends = collections.Counter(); E = []
    for c, t in lines:
        i = 0
        for j in range(1, len(c)):
            if j == len(c) - 1 or use[key(c[j])] > 1: E.append([key(c[i]), key(c[j]), [tuple(p) for p in c[i:j + 1]], t]); i = j
    at = collections.defaultdict(list)
    for e in E: at[e[0]].append(e); at[e[1]].append(e)
    for n in list(at):
        L = at[n]
        if len(L) != 2 or L[0] is L[1] or L[0][3] != L[1][3] or edge.distance(Point(n)) < .5: continue
        a, b = L; one = a[3][-1] & ONE
        if a[1] == n and b[0] == n: pass
        elif b[1] == n and a[0] == n: a, b = b, a
        elif one: continue
        elif a[1] == n and b[1] == n: b[0], b[1] = b[1], b[0]; b[2].reverse()
        elif a[0] == n and b[0] == n: a[0], a[1] = a[1], a[0]; a[2].reverse()
        if a[0] == b[1]: continue
        a[2] += b[2][1:]; a[1] = b[1]; at[b[1]] = [a if e is b else e for e in at[b[1]]]; at[n] = []; b[2] = None
    E = [e for e in E if e[2]]; N = {}
    for e in E: e[0], e[1] = N.setdefault(e[0], len(N)), N.setdefault(e[1], len(N))
    return list(N), E

osm = [e for e in load('all')['elements'] if 'geometry' in e and e.get('tags')]; cars = []; feet = []
for e in osm:
    t = e['tags']; h = t.get('highway')
    if not h or t.get('area') == 'yes' or t.get('tunnel') == 'yes' or t.get('tunnel') and h not in DRIVE or t.get('indoor') == 'yes' or t.get('access') in ('no',): continue
    c = line(e['geometry'])
    if len(c) < 2 or not bp.intersects(LineString(c)): continue
    if h in DRIVE:
        k = DRIVE[h]; lanes = int(re.match(r'\d+', t['lanes'])[0]) if re.match(r'\d+', t.get('lanes', '')) else 0; w = road_width(t); slim = k == 3 and lanes == 1 and (h == 'living_street' or t.get('surface') in LOOSE)
        if k < 3 and lanes: w = lanes * 3.3 + .6
        if k == 3: w = 3.8 if slim else max(w, 6.2)
        one = t.get('oneway') in ('yes', '-1') or t.get('junction') in ('roundabout', 'circular')
        if t.get('oneway') == '-1': c = c[::-1]
        f = (ONE if one else 0) | (BUS if t.get('busway:left') == 'opposite_lane' or e['id'] in BUS_TOO else 0) | (CYC if t.get('cycleway:right') in ('lane', 'yes', 'track') else 0) | (SLIM if slim else 0) | (BRIDGE if t.get('bridge') == 'yes' else 0)
        if t.get('surface') in LOOSE and not slim: f |= SLIM
        if f & SLIM and not one: continue                                # one car wide, both ways: no way for through traffic
        cars += [(p, (k, round(w * 10), lanes, f)) for p in inside(c)]
N, E = network(cars); xy = np.array(N, float)

# dead ends are no way for a car that only passes through; what is left is one network in which every place can be reached from the edge of the board and left again
rim = {i for i, p in enumerate(N) if edge.distance(Point(p)) < .6}
while True:
    deg = collections.Counter(n for e in E for n in e[:2]); keep = [e for e in E if all(deg[n] > 1 or n in rim for n in e[:2]) and e[0] != e[1]]
    if len(keep) == len(E): break
    E = keep
def reach(start, fwd):
    out = collections.defaultdict(list)
    for a, b, _, t in E:
        if fwd or not t[3] & ONE: out[a].append(b)
        if not fwd or not t[3] & ONE: out[b].append(a)
    seen, todo = set(start), list(start)
    while todo:
        for m in out[todo.pop()]:
            if m not in seen: seen.add(m); todo.append(m)
    return seen
ok = reach(rim, True) & reach(rim, False); E = [e for e in E if e[0] in ok and e[1] in ok]
# junctions closer to each other than a car is long are one junction: its streets begin where they did, the piece between them is part of it
SHORT = 13.; g = {n: n for e in E for n in e[:2]}
def root(n):
    while g[n] != n: n = g[n]
    return n
for e in sorted(E, key=lambda e: LineString(e[2]).length):
    if LineString(e[2]).length < SHORT and not rim & set(e[:2]): g[root(e[0])] = root(e[1])
E = [[root(e[0]), root(e[1]), *e[2:]] for e in E if LineString(e[2]).length >= SHORT or rim & set(e[:2])]; E = [e for e in E if e[0] != e[1] or LineString(e[2]).length > 40]
used = sorted({n for e in E for n in e[:2]}); no = {n: i for i, n in enumerate(used)}
km = collections.Counter()
for e in E: km[e[3][0]] += LineString(e[2]).length / 1000
print('driving: nodes', len(used), 'edges', len(E), 'km', {k: round(v, 1) for k, v in sorted(km.items())}, 'gates', len([n for n in used if n in rim]))

# on which side of a lane with houses cars are parked (streets.py): the driving lanes keep to the other one. What stands in a driving lane all the same is taken off the street by the app
b = gzip.open(f'{OUT}/streets.bin.gz').read(); n = int.from_bytes(b[:4], 'little'); head = {r[0]: r[1:] for r in json.loads(b[4:4 + n])}; t, o, n_ = head['c_xy']; base = 4 + n
pc = np.frombuffer(b, '<' + t, n_, base + o).reshape(-1, 2) / 16. + [X0, Y0]; pt = STRtree([Point(p) for p in pc]); clash = set(); side = collections.Counter()
for e in E:
    k, w, _, f = e[3]; g = LineString(e[2]); w /= 10.; L = []
    for i in pt.query(g.buffer(w / 2 + .1), predicate='intersects'):
        d = g.project(Point(pc[i])); a, c = g.interpolate(max(d - .5, 0)), g.interpolate(d + .5); u = np.array([c.x - a.x, c.y - a.y]); u /= np.hypot(*u) or 1; L.append((i, float(-u[1] * (pc[i][0] - (a.x + c.x) / 2) + u[0] * (pc[i][1] - (a.y + c.y) / 2))))
    s = sum(1 if v > 0 else -1 for _, v in L); f |= 0 if not L or k != 3 else LEFT if s > 0 else RIGHT; e[3] = (*e[3][:3], f); side[f & 96] += 1
    clash |= {int(i) for i, v in L if k < 3 or f & SLIM or (v > 0) != (s > 0)}
print('parked: lanes with cars on no side, left, right', side[0], side[32], side[64], 'in the way', len(clash), 'of', len(pc))

u16 = lambda a: np.clip(np.round((np.asarray(a, float) - [X0, Y0]) * 16), 0, 65535).astype('<u2').ravel()
geo = [np.array(LineString(e[2]).simplify(.08).coords) for e in E]
sect = dict(n_xy=u16(xy[used]), n_rim=np.array([n in rim for n in used], 'u1'), e_n=np.array([[no[e[0]], no[e[1]]] for e in E], '<u2').ravel(), e_t=np.array([[e[3][0], min(e[3][1], 255), e[3][2], e[3][3]] for e in E], 'u1').ravel(), e_c=np.array([len(g) for g in geo], '<u2'), e_xy=np.concatenate([u16(g) for g in geo]), c_off=np.array(sorted(clash), '<u2'))
print('ways.bin.gz', pack(f'{OUT}/ways.bin.gz', sect))
