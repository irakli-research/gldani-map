"""Stairwell entrances of every apartment block, written into blocks.json as gates: [x, y, number of the stair, 1 for a back door].
The older list "doors" (from enrich.py) stays as it is: it shapes the walls, with the windows of a stairwell above each of them.

Where OpenStreetMap has the entrances they are taken as they are, with their numbers. Everywhere else they follow a rule learnt
from 86 neighbouring blocks with 436 mapped entrances: one stair for every 15.5 m of a slab (or as many as the block is known to
have), on the front that lies nearer to a way for cars, numbered from left to right; stepped and angled blocks with long sections
have a second door on the other side. On 57 of those blocks that have two fronts the rule names the right one 48 times (84 %).
Run after enrich.py and after own.py: python3 pipeline/doors.py [OpenStreetMap extract]"""
import gzip, json, math, os, sys
from collections import Counter, defaultdict
import numpy as np
from shapely.geometry import LineString, Point, Polygon
from shapely.strtree import STRtree
from common import *

SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data'), 'raw', 'osm.json')
OUT = os.path.join(HERE, '..', 'public', 'data')
CARS = {'service', 'residential', 'living_street', 'tertiary', 'secondary', 'primary', 'unclassified'}
STAIR, MARGIN = 15.5, 1.8
SKIP = {1343570518, 1343570473}                  # an unfinished frame; a block whose entrance is part of its own model
SEEN = {836413579: [(-647.2, -1257.3), (-632.3, -1257.3), (-617.7, -1257.3), (-597.8, -1257.3), (-583.6, -1257.3), (-569.2, -1257.3)], 188511475: [(-366.4, 42.7)], 1342982814: [(-412.2, -70.8)], 1342982815: [(-444.6, -70.6)], 1213785769: [(-424.1, 16)], 188511474: [(-446.7, -18.4), (-444.4, -32.5)], 58414582: [(-36.2, 625.0)], 58414583: [(-20.1, 584.1)], 58414584: [(14.4, 625.6)], 58414585: [(31.4, 586.1)], 64220094: [(706.8, 235.5)], 64220095: [(685.1, 276.2)], 64941941: [(492.8, 615.7)], 64941942: [(473.9, 654.2)], 64941943: [(440.6, 615.4)], 74168473: [(-388.1, 380.7)], 293014943: [(-322.4, -434.9)], 292573646: [(114.2, -436.1)], 292573627: [(180.8, -435.7)], 293014465: [(-172.6, -242.4)], 377885349: [(-270.4, -1271.2)], 836413564: [(-523.5, -662.6)]}  # doors seen on street photographs (KartaView contributors; Mapillary, mapilarria; CC BY-SA 4.0): the nearest one of the rule stands there. The short blocks with four corners have their screen of the stairs on photographs of 2018 and 2025 (58414582, 58414584, 64220094, 292573627, 293014465); at the others the stair house on the roof stands nearer to that side
TURNED = {836413579}                            # photographs show the stairs on the other front than enrich.py guessed: the windows over the doors go with them
WAYS = dict(I=1, II=2, III=3, IV=4, V=5, VI=6, VII=7, VIII=8, IX=9, X=10, XI=11, XII=12)

def corners(R, tol=6):
    """Outline without the points inside a straight wall"""
    R = [np.array(p, float) for p in R]; again = True
    while again and len(R) > 3:
        again = False
        for i in range(len(R)):
            u, v = R[i] - R[i - 1], R[(i + 1) % len(R)] - R[i]
            if np.hypot(*u) < .05 or np.hypot(*v) < .05 or abs(math.degrees(math.atan2(u[0] * v[1] - u[1] * v[0], u @ v))) < tol: R.pop(i); again = True; break
    return np.array(R)

class Wall:
    def __init__(w, a, b, P):
        w.a, w.b, w.L = a, b, float(np.hypot(*(b - a))); w.u = (b - a) / w.L; w.n = np.array([w.u[1], -w.u[0]]); w.line = LineString([a, b]); w.deep = float(np.median([w.through(P, t * w.L) for t in ([.5] if w.L < 6 else [.2, .4, .6, .8])]))
    def at(w, t): return w.a + w.u * t
    def through(w, P, t):
        """How far it is through the house from a spot of the wall"""
        q = w.at(t); g = LineString([q - w.n * .05, q - w.n * 400]).intersection(P); g = [s for s in getattr(g, 'geoms', [g]) if s.length > 0]
        return min(g, key=lambda s: s.distance(Point(q))).length if g else 0

def fronts(R):
    """The long sides of a block, each a run of walls between two ends; a point house has a front on every side"""
    P = Polygon(R); W = [Wall(R[i], R[(i + 1) % len(R)], P) for i in range(len(R))]; W = [w for w in W if w.L > .3]
    m = np.array(P.minimum_rotated_rectangle.exterior.coords); s = np.hypot(*np.diff(m, axis=0).T); L, B = max(s[:2]), min(s[:2]); thick = P.area / (P.length / 2) * 1.15
    if L < 30 and P.area / L / B > .6 or L < 1.7 * B and P.area / L / B > .6 and L < 45:
        k = max(W, key=lambda w: w.L); a0 = math.atan2(k.n[1], k.n[0]); by = defaultdict(list)
        for w in W: by[round((math.atan2(w.n[1], w.n[0]) - a0) / (math.pi / 2)) % 4].append(w)
        by = {k: c for k, c in by.items() if sum(w.L for w in c) > 6 and (L < 1.3 * B or k % 2 == 0)}; return list(by.values()), True
    end = [w.L > .62 * thick and (w.deep > max(22, thick * 1.6) and w.L < 30 or w.L > 5 and w.deep > w.L * 1.6 and w.deep > 16) for w in W]
    if not any(end): end[max(range(len(W)), key=lambda i: W[i].deep / W[i].L)] = True
    k = end.index(True); out, run = [], []
    for j in range(1, len(W) + 1):
        i = (k + j) % len(W)
        if not end[i]: run.append(W[i]); continue
        if sum(w.L for w in run) > 9: out.append(run)
        run = []
    return out or [[max(W, key=lambda w: w.L)]], False

def spots(front, n, free=lambda w, t: True):
    """n doors at equal shares of a front, each kept off the ends of its wall and off what must stay free"""
    S = [w for w in front if w.L > 3.8] or front; T = sum(w.L for w in S); out = []
    for k in range(n):
        t = (k + .5) / n * T
        for w in S:
            if t <= w.L or w is S[-1]: break
            t -= w.L
        lo, hi = min(MARGIN, w.L / 2), max(w.L - MARGIN, w.L / 2); t = min(max(t, lo), hi)
        for d in sorted(np.arange(-6, 6.1, .5), key=abs):
            if lo <= t + d <= hi and free(w, t + d): out.append((w, t + d)); break
    return out

class Town:
    def __init__(s, osm, rings, kinds, top):
        s.cars = [LineString(line(e['geometry'])) for e in osm if e.get('type') == 'way' and 'geometry' in e and e.get('tags', {}).get('highway') in CARS and len(e['geometry']) > 1]; s.tree = STRtree(s.cars)
        s.houses = [Polygon(r).buffer(0) for r in rings]; s.kinds, s.top = kinds, top; s.near = STRtree(s.houses)
    def car(s, p): g = Point(p); return s.cars[s.tree.nearest(g)].distance(g)
    def blocked(s, i, w, t, d=2.6):
        """Another house stands in front of the door"""
        q = w.at(t); g = LineString([q + w.n * .3, q + w.n * d]).buffer(.9); return any(j != i and s.kinds[j] not in (11, 12) and s.houses[j].intersects(g) for j in s.near.query(g))

def side(town, i, front, n):
    """What speaks against a front: the way from its doors to the nearest car, in metres, and doors that would open against a wall"""
    q = spots(front, max(n, 1)); n0 = np.mean([w.n * w.L for w in front], axis=0); shut = np.mean([town.blocked(i, w, t) for w, t in q]) if q else 1
    return float(np.mean([min(town.car(w.at(t) + w.n * 4), 40) for w, t in q])) + (2.2 * n0[0] / (np.hypot(*n0) or 1)) + 60 * shut

def stairs(e, floors, length, area, point):
    if e.get('stairs') and (point or length / e['stairs'] < 34): return e['stairs'] # a count that leaves more than that to one stair saw only some of them
    if point: return 1
    return max(1, round(length / (31 if floors <= 5 else 15.5 if floors <= 10 else 26)))

def doors(i, R, e, floors, town, seen=()):
    """[[x, y, number, back]] of one block by the rule. seen: the few entrances that are mapped; they decide on the front"""
    R = corners(R); F, point = fronts(R); P = Polygon(R); arch = [LineString(a[:2]).buffer(a[2] / 2 + 1.9) for a in e.get('arches', [])]; free = lambda w, t: not town.blocked(i, w, t) and not any(a.contains(Point(w.at(t))) for a in arch); out = []
    if point:
        f = min(F, key=lambda f: side(town, i, f, 1)); return [[*w.at(t), k + 1, 0] for k, (w, t) in enumerate(spots(f, stairs(e, floors, 0, 0, True), free))]
    is_seen = lambda f: any(w.line.distance(Point(q[:2])) < 1 for w in f for q in seen if not q[3])
    lens = [sum(w.L for w in f) for f in F]; total = P.area / 13; N = stairs(e, floors, max(total, max(lens)), P.area, False); done = []; got = []
    step = max(total, max(lens)) / N
    for f, L in sorted(zip(F, lens), key=lambda q: side(town, i, q[0], max(1, round(q[1] / step))) - (30 if q[1] > .7 * max(lens) else 0) - 200 * is_seen(q[0])):
        # stretches of this front whose stairs already have their door on the other side
        S = [(w, t) for w in f if w.L > 3.8 for t in np.arange(1, w.L, 2)]; mid = [w.at(t) - w.n * w.through(P, t) / 2 for w, t in S]; open_ = [not any(np.hypot(*(m - q)) < 5 for q in done) for m in mid]
        if np.mean(open_ or [0]) < .45: continue
        n = max(1, round(L * np.mean(open_) / step)); n = min(n, N - len(got)) if len(got) else min(n, N); 
        if n < 1: continue
        q = spots(f, n, free); got += [(w, t, f) for w, t in q]; done += mid
    got_n = [[*w.at(t), k + 1, 0] for k, (w, t, f) in enumerate(got)]; out += got_n
    if e.get('series') in ('P9-stepped', 'P9-angled') and step > 18 and P.area / max(lens) < 16: # through the house, if a wall that may have a door is there
        for k, (w, t, f) in enumerate(got):
            d = w.through(P, t); q = w.at(t) - w.n * d
            for g in F:
                for v in g:
                    s = (q - v.a) @ v.u
                    if g is not f and v.L > 3.8 and abs((q - v.a) @ v.n) < 1.5 and v.n @ w.n < -.8 and 0 < s < v.L:
                        s = min(max(s, min(MARGIN, v.L / 2)), max(v.L - MARGIN, v.L / 2))
                        if free(v, s): out.append([*v.at(s), k + 1, 1])
    return out

def mapped(osm, i, ring, town):
    """Entrances that OpenStreetMap has on the outline"""
    R = corners(ring); F, _ = fronts(R); g = LineString([*R, R[0]]); out = []
    for t, p in osm:
        if g.distance(Point(p)) > 1.5 or t['entrance'] not in ('main', 'yes', 'staircase', 'home'): continue
        r = t.get('ref', ''); f = min(range(len(F)), key=lambda k: min(w.line.distance(Point(p)) for w in F[k])); out.append([*p, WAYS.get(r) or (int(r) if r.isdigit() else 0), f])
    if not out: return None
    main = min({q[3] for q in out}, key=lambda k: side(town, i, F[k], len(out))); first = {q[2] for q in out if q[3] == main}
    return [[x, y, n, int(n > 0 and f != main and n in first)] for x, y, n, f in out]

def along(R, pts):
    """Doors from left to right, as somebody before the house sees them"""
    F, _ = fronts(corners(R)); at = lambda p: min((w.line.distance(Point(p)), f, k, float((np.array(p) - w.a) @ w.u)) for f, ws in enumerate(F) for k, w in enumerate(ws))[1:]
    return sorted(pts, key=at)

if __name__ == '__main__':
    b = gzip.open(f'{OUT}/gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little'); G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
    D = json.load(open(f'{OUT}/blocks.json')); osm = json.load(open(SRC))['elements']; rings, r, k = [], 0, 0
    for i in range(len(G['b_kind'])):
        for j in range(G['b_rings'][i]):
            m = G['b_rn'][r]; q = G['b_xy'][k * 2:(k + m) * 2].reshape(-1, 2) / 10; r += 1; k += m
            if not j: rings.append(q)
    town = Town(osm, rings, G['b_kind'], G['b_top']); nodes = [(e['tags'], np.array(to_board(e['lon'], e['lat']), float)) for e in osm if e.get('type') == 'node' and 'entrance' in e.get('tags', {})]; tree = STRtree([Point(p) for _, p in nodes]); C = Counter()
    for i, R in enumerate(rings):
        e = D['b'].get(str(i), {}); way = int(G['b_osm'][i])
        if G['b_kind'][i] != 1 or G['b_roof'][i] == 4 or way in SKIP: continue
        q = [nodes[j] for j in tree.query(Polygon(R).buffer(2))]; got = mapped(q, i, R, town) if q else None; known = bool(got)
        rule = doors(i, R, e, int(G['b_floors'][i]), town, got or ())
        if known and len({v[2] for v in got}) < .6 * len({v[2] for v in rule}): # only a few are mapped: these stay where they are, the rule adds the others
            for v in got: k = min(range(len(rule)), key=lambda j: math.hypot(rule[j][0] - v[0], rule[j][1] - v[1])); rule[k] = [v[0], v[1], rule[k][2], rule[k][3]]
            known, got = False, rule
        got = got or rule; was = e.get('doors') or []; dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])
        if any(min([dist(o, v) for v in got if not v[3]] or [99]) > 1.5 for o in was): # the wall already shows its stairs somewhere else: the entrances stand there
            more = [v[:2] for v in got if q and not v[3] and min(dist(o, v) for o in was) > 6]; got = [[*v, k + 1, 0] for k, v in enumerate(along(R, [o[:2] for o in was] + more))]
        if not got: print('no door', i, way); e.pop('gates', None); continue
        for x, y in SEEN.get(way, ()): v = min((v for v in got if not v[3]), key=lambda v: dist(v, (x, y))); v[:2] = x, y
        if way in TURNED: e['doors'] = [[round(float(v[0]), 1), round(float(v[1]), 1)] for v in got]
        e['gates'] = [[round(float(x), 1), round(float(y), 1), int(m), int(k)] if k else [round(float(x), 1), round(float(y), 1), int(m)] for x, y, m, k in got]; D['b'][str(i)] = e; C['mapped' if known else 'rule'] += 1; C['doors'] += len(got); C['back'] += sum(v[3] for v in got)
    json.dump(D, open(f'{OUT}/blocks.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(dict(C), os.path.getsize(f'{OUT}/blocks.json') // 1024, 'KB')
