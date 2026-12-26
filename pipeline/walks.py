"""Builds public/data/walks.bin.gz: where people walk. Pavements along the streets, footways, steps, yards and crossings as one network, and in each stretch
two lines, one for each direction, that keep clear of buildings, walls, parked cars, trunks and posts. Run after streets.py."""
import collections, gzip, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw
from shapely import get_coordinates, make_valid
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import linemerge, unary_union
from shapely.prepared import prep
from shapely.strtree import STRtree
from common import *
from models import OPENINGS

OUT = os.path.join(HERE, '..', 'public', 'data')
def read(path): b = gzip.open(path).read(); n = int.from_bytes(b[:4], 'little'); return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
G, T, S = read(f'{OUT}/gldani.bin.gz'), read(f'{OUT}/streets.bin.gz'), json.load(open(f'{OUT}/gldani.json')); FURN = json.load(open(f'{OUT}/streets.json'))['furn']
osm = [e for e in load('all')['elements'] if 'geometry' in e]; inner = BOARD.buffer(-3); bp = prep(BOARD)
ring, _ = shapes(G); B = [Polygon(r).buffer(0) for r in ring]; passage = unary_union([box(*o) for o in OPENINGS]); built = unary_union([p for p, k in zip(B, G['b_kind']) if k != 11]).buffer(.3).difference(passage)
lakes = unary_union([Polygon(l['ring']).buffer(0) for l in S['lakes']]); urban = unary_union([Polygon(m['ring']).buffer(0) for m in S['md']]).buffer(70); urbanp = prep(urban)

# ---- streets and ways
RC = ['trunk primary motorway', 'secondary', 'tertiary primary_link secondary_link trunk_link tertiary_link', 'residential unclassified living_street', 'service', 'pedestrian', 'track', 'footway cycleway', 'steps', 'path']; rc = {q: i for i, s in enumerate(RC) for q in s.split()}
LOOSE = ('unpaved', 'ground', 'gravel', 'dirt', 'grass', 'fine_gravel', 'pebblestone', 'compacted', 'sand', 'rock', 'dirt/sand')
PAVE, SIDE, FOOT, YARD, STEPS, PATH, CROSS, HOP = range(8)                 # pavement of a main street, of a lane, footway, driveway between blocks, steps, trodden path or track, crossing, quiet street to walk over
main, way = [], []
for e in osm:
    t = e['tags']; h = t.get('highway')
    if h not in rc or t.get('area') == 'yes' or t.get('indoor') == 'yes' or t.get('access') in ('private', 'no') or t.get('foot') == 'no': continue
    g = LineString(line(e['geometry'])); c = rc[h]
    if not bp.intersects(g) or g.length < 1 or t.get('tunnel') in ('yes', 'building_passage') and not passage.contains(g.centroid): continue
    w = road_width(t); lanes = int(t['lanes'][0]) if t.get('lanes', '')[:1].isdigit() else 0
    if c < 3 and lanes: w = lanes * 3.3 + .6
    if c == 3: w = 3.8 if lanes == 1 and (h == 'living_street' or t.get('surface') in LOOSE) else max(w, 6.2)
    if c == 4: w = 3.4 if t.get('service') == 'driveway' else 4.6 if urbanp.intersects(g) else 3.8
    paved = t.get('surface') not in LOOSE
    if c < 3 or c == 3 and paved and urbanp.intersects(g): main.append((g, c, w)); continue
    if t.get('bridge') == 'yes' and c < 6: continue
    way.append((g, {3: YARD, 4: YARD, 5: FOOT, 6: PATH, 7: FOOT if paved else PATH, 8: STEPS, 9: PATH}[c], {3: w / 2 - .5, 4: w / 2 - .5, 5: w / 2 - .4}.get(c, max(w / 2 - .35, .3))))
off = lambda c: 1.75 if c < 3 else 1.15
U = unary_union([g.buffer(w / 2 + off(c), quad_segs=5) for g, c, w in main]); U = U.buffer(4, quad_segs=4).buffer(-4, quad_segs=4); U = unary_union([Polygon(p.exterior, [h for h in p.interiors if Polygon(h).area > 60]) for p in parts(U)])
wide = prep(unary_union([g.buffer(w / 2 + 2.6) for g, c, w in main if c < 3])); lines = []                                                    # (line, kind, half width, crossing)
flat = lambda g: [g] if g.geom_type == 'LineString' else [q for s in getattr(g, 'geoms', []) for q in flat(s)]
free = inner.difference(built).difference(lakes); pave = U.boundary.intersection(free)
for q in flat(linemerge(pave) if pave.geom_type == 'MultiLineString' else pave):
    if q.length > 5: lines.append((q.simplify(.15), None, 1.0, -1))
near = pave.buffer(1.9); shut = U.buffer(-.05)
for g, k, h in way:
    for q in flat(g.intersection(free).difference(shut)):
        for s in flat(q.difference(near)) if k in (FOOT, PATH) and q.intersection(near).length > .6 * q.length else [q]:   # a footway mapped along the pavement is the pavement
            if s.length > 1.5: lines.append((s, k, h, -1))
paveL = STRtree(pl := [q for q, k, *_ in lines if k is None])
def over(x, y, a, r):
    """Straight across a street from pavement to pavement"""
    n = (-math.sin(a), math.cos(a)); c = LineString([(x - n[0] * r, y - n[1] * r), (x + n[0] * r, y + n[1] * r)]).intersection(U); c = max(flat(c), key=lambda q: q.length, default=None)
    return c if c is not None and c.length < 2 * r - .5 and c.distance(Point(x, y)) < 1 else None
crossed = []
for i, (x, y, a, w) in enumerate(S['cross']):
    c = over(x, y, a, w / 2 + 9)
    if c is not None and inner.contains(c): lines.append((c, CROSS, 1.1, i)); crossed.append(c)
crossed = unary_union(crossed) if crossed else Polygon()
for g, c, w in main:                                                       # quiet streets are crossed anywhere
    if c != 3: continue
    for d in np.arange(24, g.length - 15, 62):
        p, q = g.interpolate(d - 1), g.interpolate(d + 1); m = g.interpolate(d); s = over(m.x, m.y, math.atan2(q.y - p.y, q.x - p.x), w / 2 + 3)
        if s is not None and not wide.intersects(s) and s.distance(crossed) > 25 and free.contains(s): lines.append((s, HOP, .5, -1))

# ---- one network
def ends(L): c = collections.Counter((round(p[0], 2), round(p[1], 2)) for q in L for p in (q.coords[0], q.coords[-1])); return [p for p, n in c.items() if n == 1]
for turn in range(3):                                                      # loose ends reach for what is near them
    net = flat(unary_union([q for q, *_ in lines])); tr = STRtree(net); more = []
    for p in ends(net):
        P = Point(p); best = None
        for i in tr.query(P.buffer(5.5)):
            q = net[i]
            if q.distance(P) < .02: continue
            m = q.interpolate(q.project(P)); s = LineString([p, (m.x, m.y)])
            if s.length > .02 and (best is None or s.length < best.length) and not s.crosses(built): best = s
        if best is not None: more.append((LineString([best.coords[0], tuple(np.array(best.coords[-1]) + (np.array(best.coords[-1]) - best.coords[0]) / best.length * .02)]), FOOT, .4, -1))
    if not more: break
    lines += more
src = STRtree([q for q, *_ in lines]); order = {CROSS: 0, HOP: 1, STEPS: 2, None: 3, FOOT: 4, YARD: 5, PATH: 6}; at_ = {}; nodes, E = [], []
def node(p):
    k = (round(p[0], 1), round(p[1], 1))
    if k not in at_: at_[k] = len(nodes); nodes.append(k)
    return at_[k]
for q in flat(unary_union([q for q, *_ in lines])):
    if q.length < .3 and False: continue
    m = q.interpolate(.5, normalized=True); c = [lines[i] for i in src.query(m.buffer(.06)) if lines[i][0].distance(m) < .06]; _, k, h, x = min(c, key=lambda l: order[l[1]]) if c else (0, FOOT, .4, -1)
    if k is None: k, h = (PAVE, 1.15) if wide.contains(m) else (SIDE, .7)
    E.append([node(q.coords[0]), node(q.coords[-1]), k, h, x, np.array(q.coords)])
def tidy(E):
    """Joins stretches that only go on from one another, drops bits that lead nowhere"""
    while True:
        deg = collections.defaultdict(list)
        for i, e in enumerate(E): deg[e[0]].append(i); deg[e[1]].append(i)
        gone, new = set(), []
        for n, L in deg.items():
            if len(L) == 1 and LineString(E[L[0]][5]).length < 5 and L[0] not in gone: gone.add(L[0]); continue
            if len(L) != 2 or L[0] == L[1] or L[0] in gone or L[1] in gone: continue
            a, b = E[L[0]], E[L[1]]
            if a[2] != b[2] or a[4] != b[4] or a[2] in (CROSS, HOP): continue
            P = a[5] if a[1] == n else a[5][::-1]; Q = b[5] if b[0] == n else b[5][::-1]; new.append([a[0] if a[1] == n else a[1], b[1] if b[0] == n else b[0], a[2], min(a[3], b[3]), a[4], np.concatenate([P, Q[1:]])]); gone |= set(L)
        E = [e for i, e in enumerate(E) if i not in gone and e[0] != e[1] or i not in gone and LineString(e[5]).length > 12] + new
        if not gone: return E
def shrink(E, least=.6):
    """Draws the two ends of a stretch of less than two feet together, so that everybody always has somewhere to walk to"""
    to = list(range(len(nodes)))
    def top(i):
        while to[i] != i: to[i] = to[to[i]]; i = to[i]
        return i
    for a, b, *_, c in E:
        if LineString(c).length < least: to[top(a)] = top(b)
    out = []
    for a, b, k, h, x, c in E:
        a, b = top(a), top(b)
        if LineString(c).length < least: continue
        c = c.copy(); c[0], c[-1] = nodes[a], nodes[b]
        if LineString(c).length >= least: out.append([a, b, k, h, x, c])
    return out
E = tidy(shrink(tidy(E))); group = list(range(len(nodes)))
def root(i):
    while group[i] != i: group[i] = group[group[i]]; i = group[i]
    return i
for a, b, *_ in E: group[root(a)] = root(b)
size = collections.Counter()
for e in E: size[root(e[0])] += LineString(e[5]).length
E = [e for e in E if size[root(e[0])] > 260]; home = [m for m in S['models'].values() if m['form'] == 'aframe'][0]; E = [e for e in E if LineString(e[5]).distance(Point(home['x'], home['y'])) > 30]   # nobody walks into a private yard

# ---- what stands in the way, on a grid of a quarter of a metre
Q = 4; W_, H_ = int((X1 - X0) * Q), int((Y1 - Y0) * Q); im = Image.new('L', (W_, H_)); dr = ImageDraw.Draw(im); px = lambda c: [((x - X0) * Q, (y - Y0) * Q) for x, y in c]; u16 = lambda a: a.reshape(-1, 2) / 16. + [X0, Y0]; pad = .28
def fill(g):
    for p in parts(g) if g.geom_type in ('Polygon', 'MultiPolygon') else []: dr.polygon(px(p.exterior.coords), fill=1); [dr.polygon(px(h.coords), fill=0) for h in p.interiors if Polygon(h).area > 4]
for p, k in zip(B, G['b_kind']):
    if k != 11: fill(p.buffer(pad + .1).difference(passage))
fill(lakes); cx, ca = u16(T['c_xy']), T['c_a'] / 65535 * 2 * math.pi
for (x, y), a in zip(cx, ca): c, s = math.cos(a), math.sin(a); dr.polygon(px([(x + u * c - v * s, y + u * s + v * c) for u, v in ((2.55, 1.2), (2.55, -1.2), (-2.55, -1.2), (-2.55, 1.2))]), fill=1)
v = 0; wx = u16(T['w_xy'])
for n in T['w_n']: dr.line(px(wx[v:v + n]), fill=1, width=3); v += n
R_ = {'lamp': .38, 'bollard': .3, 'dumpster': 1.0, 'terminal': .5, 'gate': 0, 'rail': 0, 'liftgate': 0}
for (x, y), k, a in zip(u16(T['f_xy']), T['f_k'], T['f_a'] / 65535 * 2 * math.pi):
    n = FURN[k]; r = R_.get(n, .6)
    if n == 'rail': dr.line(px([(x, y), (x + 2 * math.cos(a), y + 2 * math.sin(a))]), fill=1, width=2)
    elif r: dr.ellipse(px([(x - r, y - r), (x + r, y + r)]), fill=1)
for (x, y), k in zip(u16(T['v_xy']), T['v_k']):
    if k: dr.ellipse(px([(x - .4, y - .4), (x + .4, y + .4)]), fill=1)
O = np.asarray(im).astype(bool)
road = Image.new('L', (W_, H_)); dr = ImageDraw.Draw(road)
for g, c, w in main:
    for p in parts(g.buffer(w / 2 + .25, quad_segs=4)): dr.polygon(px(p.exterior.coords), fill=1)
RD = np.asarray(road).astype(bool)

STEP, REACH = 2.0, 2.0; cand = np.arange(-REACH, REACH + .01, .25); jump = (cand[:, None] - cand[None]) ** 2 * 2.2; tracks, cnt, hits, total = [], [], 0, 0
for e in E:
    L = LineString(e[5]); n = max(int(math.ceil(L.length / STEP)), 1) + 1; d = np.linspace(0, L.length, n); P = np.array([L.interpolate(q).coords[0] for q in d]); D = np.gradient(P, axis=0) if n > 1 else np.array([[1., 0]]); D /= np.maximum(np.hypot(*D.T), 1e-6)[:, None]; N = np.stack([D[:, 1], -D[:, 0]], 1); X = P[:, None] + N[:, None] * cand[None, :, None]
    ix, iy = np.clip(((X[..., 0] - X0) * Q).astype(int), 0, W_ - 1), np.clip(((X[..., 1] - Y0) * Q).astype(int), 0, H_ - 1); bad = O[iy, ix].astype(float) * 40 + (RD[iy, ix] * 25 if e[2] not in (CROSS, HOP) else 0); h = e[3]; pair = []
    for side in (1, -1):
        t = side * min(h * .62, 1.1); cost = bad + (cand - t) ** 2 * 1.3 + np.maximum(np.abs(cand) - max(h, .3) - .15, 0) ** 2 * 9; back = np.zeros((n, len(cand)), int); c = cost[0].copy()
        for i in range(1, n): m = c[:, None] + jump; back[i] = m.argmin(0); c = m.min(0) + cost[i]
        j = int(c.argmin()); o = [j]
        for i in range(n - 1, 0, -1): j = back[i][j]; o.append(j)
        o = np.array(o[::-1]); hits += (bad[np.arange(n), o] > 0).sum(); total += n; pair.append(np.round(cand[o] * 20).astype('i1'))
    tracks.append(np.stack(pair, 1)); cnt.append(n)
print('stretches', len(E), 'of', round(sum(LineString(e[5]).length for e in E) / 1000, 1), 'km', {n: round(sum(LineString(e[5]).length for e in E if e[2] == i) / 1000, 1) for i, n in enumerate(('pavement', 'side', 'footway', 'yard', 'steps', 'path', 'crossing', 'hop'))}, 'in the way', f'{hits / total:.1%}')

# ---- how lively each stretch is: shops, stops and the metro draw people. A choice, not a count
base = [1.0, .42, .55, .30, .35, .07, .0, .0]; shops = [Point(p[1], p[2]) for p in S['poi']]; stops = [Point(s[3], s[4]) for s in S['stops']]; q = np.array([[x[3], x[4]] for x in S['stops'] if 'ახმეტელი' in x[1] and 'მ/ს' in x[1]]); metro = [Point(q.mean(0))] if len(q) else []; st, sp = STRtree(shops), STRtree(stops); busy = []
for e in E:
    g = LineString(e[5]); n = sum(shops[i].distance(g) < 35 for i in st.query(g.buffer(35))); s = sum(stops[i].distance(g) < 40 for i in sp.query(g.buffer(40))); m = min([q.distance(g) for q in metro] or [999]); busy.append(min(base[e[2]] * (.55 + .16 * min(n, 7) + .22 * min(s, 3)) + (0 if e[2] in (CROSS, HOP, PATH) else .9 * max(0, 1 - m / 130)), 2.5))
# ---- where children play and teams run about
from shapely import maximum_inscribed_circle
xy, v, r, play = G['a_xy'].reshape(-1, 2) * .1, 0, 0, []
for c, k in zip(G['a_class'], G['a_rings']):
    n = int(G['a_rn'][r]); p = Polygon(xy[v:v + n]).buffer(0); v += int(G['a_rn'][r:r + k].astype(int).sum()); r += int(k)
    if S['areas'][c] in ('pitch', 'playground') and p.area > 60: q = maximum_inscribed_circle(p); play.append((*q.coords[0], min(q.length, 30), S['areas'][c] == 'pitch'))
for q in S['poi']:
    if q[0] == 'playground' and all(math.hypot(q[1] - p[0], q[2] - p[1]) > 25 for p in play): play.append((q[1], q[2], 5, 0))
print('places to play', len(play))
used = sorted({n for e in E for n in e[:2]}); new = {n: i for i, n in enumerate(used)}; q16 = lambda a: np.clip(np.round((np.asarray(a, float).reshape(-1, 2) - [X0, Y0]) * 16), 0, 65535).astype('u2'); lin = [np.array(LineString(e[5]).simplify(.08).coords) for e in E]
print(pack(f'{OUT}/walks.bin.gz', dict(n_xy=q16([nodes[n] for n in used]), e_n=np.array([[new[e[0]], new[e[1]]] for e in E], 'u2'), e_k=np.array([e[2] for e in E], 'u1'), e_b=np.round(np.array(busy) * 100).astype('u1'), e_x=np.array([e[4] if e[4] >= 0 else 65535 for e in E], 'u2'), e_c=np.array([len(c) for c in lin], 'u2'), e_xy=q16(np.concatenate(lin)), e_s=np.array(cnt, 'u2'), e_o=np.concatenate(tracks), p_xy=q16([p[:2] for p in play]), p_r=np.array([min(p[2] * 8, 255) for p in play], 'u1'), p_k=np.array([p[3] for p in play], 'u1'))))
