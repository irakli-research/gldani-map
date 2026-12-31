"""How far every building is on foot from the nearest stop, food shop, playground, pharmacy, school, kindergarten and cash machine: public/data/reach.json and reach.bin.gz.

The ground is a grid of 1 m cells, 900 m wider than the board on every side, so that a home at the edge finds the place beyond the edge that is really its nearest.
  Free to walk on: every way of OpenStreetMap that is not private (with its passages through buildings, stairs, footbridges and underground passages), a pavement along both sides
  of the main streets, and the open ground of the microdistricts, parks, lawns and car parks (half as dear again as a way, so that a path is kept to unless crossing the yard saves a third).
  Closed: buildings, water, walls and fences, plots of private houses, grounds of schools, kindergartens, works and building sites, slopes steeper than 60 %.
  The carriageway of a main street (primary, secondary, or four lanes and more) is crossed at its crossings only; one of two lanes without a divide also elsewhere, when that saves more than about 70 m.
From all places of a kind at once the shortest way spreads over the grid (Dijkstra, 16 directions). A block is measured from its entrances (doors.py): told are the entrance in the middle of the
order and the nearest and the farthest one. Any other building is measured from the point of its wall that lies nearest to a way. Lines are pulled straight afterwards wherever the straight line is
no dearer, and the metres are the length of that line. Heights are left out: a slope of 10 % makes a way 0.5 % longer.

Run last, after enrich.py, own.py and doors.py: python3 pipeline/reach.py [OpenStreetMap extract]. It has to be run again whenever a place, a stop, an entrance or a building changes; tests/reach.test.js tells."""
import gzip, json, math, os, sys
from collections import Counter
import numpy as np
from affine import Affine
from numba import njit
from rasterio.features import rasterize
from scipy.ndimage import distance_transform_edt, label, maximum_filter
from shapely import make_valid
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree

DATA = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data'); OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
MARGIN, STEEP, LAWN = 900, .6, 1.5
# What the lists had wrong. None: struck off; otherwise what to set right
FIX = {
    'ov:cb06fced-af48-42ca-9f5b-550a9b795cb7': None,                       # the supermarket in City Mall: closed (disused:shop in OpenStreetMap, checked 3 May 2026; not in the mall's own list of shops)
    'ov:1be0de63-4049-4fda-9576-4180ef7cfe82': None,                       # school 177 a second time, 95 m from the school itself: a business page
    'ov:49c4e430-3f11-4104-abc8-a04f3901c69f': dict(sub='supermarket'),    # a supermarket by its name
    'ov:1ba945b8-d01a-46e8-97b0-c39249bd10b0': dict(sub='honey'), 'ov:1becd3cd-5f15-450d-8e5d-9b4c3408843a': dict(sub='beer'), 'ov:82122f19-1314-4cdd-8fec-a87a16c6164d': dict(sub='confectionery'), 'ov:a62dd3b3-8acd-4c05-bb60-807bd1a2f027': dict(sub='ice_cream'),
    'n14293082601': dict(cat='grocery', sub='convenience'),                # a grocery of a chain that stood among the other shops
}
WHOLE = ('supermarket', 'convenience', 'grocery', 'marketplace')           # where one can buy food of every kind; a greengrocer, a butcher or a honey shop does not do
HOTEL = {1038881791}  # the models take it for a private house
LIVED = {18429981, 18438306, 1064558561, 1342982812, 1342982816, 1342982881}  # flats, though the models take them for something else

load = lambda n: json.load(open(f'{OUT}/{n}.json', encoding='utf-8'))
def save(n, o): open(f'{OUT}/{n}.json', 'w', encoding='utf-8').write(json.dumps(o, ensure_ascii=False, separators=(',', ':')))
def read(path): b = gzip.open(path).read(); n = int.from_bytes(b[:4], 'little'); return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
def mend(taught):
    """Sets the places right that FIX names, and marks the playgrounds on the ground of a school or a kindergarten: those are not for everyone"""
    P = load('places'); out = []
    for q in P['p']:
        if q['id'] in FIX:
            if FIX[q['id']] is None: continue
            q.update(FIX[q['id']])
        q.pop('yard', None)
        if q['cat'] == 'playground' and taught.contains(Point(q['x'], q['y'])): q['yard'] = 1
        out.append(q)
    P['p'] = out; save('places', P); return out

KINDS = {
    'shopd': lambda q: q['cat'] in ('grocery', 'market') and q['sub'] in WHOLE,
    'parkd': lambda q: q['cat'] == 'playground' and not q.get('yard'),
    **{c: (lambda q, c=c: q['cat'] == c) for c in ('pharmacy', 'school', 'kindergarten', 'atm')}}
TAGS = {'shopd': ('shop', WHOLE), 'parkd': ('leisure', ('playground',)), 'pharmacy': ('amenity', ('pharmacy',)), 'school': ('amenity', ('school',)), 'kindergarten': ('amenity', ('kindergarten',)), 'atm': ('amenity', ('atm',))}

@njit(cache=True)
def spread(cost, seeds, S):
    """Cheapest way from any of the seeds (cell, first metres) to every cell. S: 16 steps as dx, dy, length and the cells passed on the way. Returns the cost, the cell before and the seed.
    cost: what a metre counts, 0 where nobody walks. Where it is negative one may only arrive: from there no way leads back to open ground"""
    h, w = cost.shape; n = h * w; D = np.full(n, np.inf, np.float32); F = np.full(n, -1, np.int32); O = np.full(n, -1, np.int32); C = cost.ravel(); cap = 1 << 20; K = np.empty(cap, np.float32); V = np.empty(cap, np.int32); m = 0
    for t in range(len(seeds)):
        c = int(seeds[t, 0])
        if seeds[t, 1] >= D[c]: continue
        D[c] = seeds[t, 1]; O[c] = t; i = m; m += 1; K[i] = D[c]; V[i] = c
        while i and K[(i - 1) >> 1] > K[i]: p = (i - 1) >> 1; K[i], K[p] = K[p], K[i]; V[i], V[p] = V[p], V[i]; i = p
    while m:
        d = K[0]; c = V[0]; m -= 1; K[0] = K[m]; V[0] = V[m]; i = 0
        while True:
            l = 2 * i + 1
            if l >= m: break
            if l + 1 < m and K[l + 1] < K[l]: l += 1
            if K[l] >= K[i]: break
            K[i], K[l] = K[l], K[i]; V[i], V[l] = V[l], V[i]; i = l
        if d > D[c]: continue
        y, x = c // w, c % w
        for s in range(16):
            u, v = x + int(S[s, 0]), y + int(S[s, 1])
            if u < 1 or v < 1 or u >= w - 1 or v >= h - 1: continue
            q = v * w + u
            if C[q] == 0 or (C[c] < 0 and C[q] > 0): continue
            a, b = C[(y + int(S[s, 4])) * w + x + int(S[s, 3])], C[(y + int(S[s, 6])) * w + x + int(S[s, 5])]
            if a == 0 or b == 0 or (C[q] > 0 and (a < 0 or b < 0)): continue
            e = d + S[s, 2] * (abs(C[c]) + abs(C[q]) + abs(a) + abs(b)) * .25
            if e < D[q] - 1e-4:
                D[q] = e; F[q] = c; O[q] = O[c]
                if m >= cap: K = np.append(K, np.empty(cap, np.float32)); V = np.append(V, np.empty(cap, np.int32)); cap *= 2
                i = m; m += 1; K[i] = e; V[i] = q
                while i and K[(i - 1) >> 1] > K[i]: p = (i - 1) >> 1; K[i], K[p] = K[p], K[i]; V[i], V[p] = V[p], V[i]; i = p
    return D, F, O
STEPS = []
for dx in range(-2, 3):
    for dy in range(-2, 3):
        a, b = abs(dx), abs(dy)
        if (a, b) in ((1, 0), (0, 1)): STEPS.append((dx, dy, 1, dx, dy, dx, dy))
        elif (a, b) == (1, 1): STEPS.append((dx, dy, 2 ** .5, dx, 0, 0, dy))
        elif {a, b} == {1, 2}: sx, sy = (np.sign(dx), 0) if a == 2 else (0, np.sign(dy)); STEPS.append((dx, dy, 5 ** .5, sx, sy, np.sign(dx), np.sign(dy)))
STEPS = np.array(STEPS, float)
@njit(cache=True)
def line(C, x0, y0, x1, y1):
    """What it costs to go straight from one cell to another; infinite when something is in the way, or when the line leaves open ground again"""
    L = math.hypot(x1 - x0, y1 - y0); n = max(int(L * 2.5), 1); t = 0.; out = False
    for i in range(n + 1):
        fx, fy = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n; c = C[int(math.floor(fy + .5)), int(math.floor(fx + .5))]
        if c == 0 or (out and c < 0): return np.inf
        out = out or c > 0; t += abs(c) * (.5 if i == 0 or i == n else 1.)
    return t / n * L
@njit(cache=True)
def pull(C, X, Y):
    """Pulls a way over cells straight wherever that is no dearer. Returns which cells stay"""
    n = len(X); own = np.zeros(n)
    for i in range(1, n): # one step can graze the corner of a closed cell, which spread() has allowed: it must not make the rest of the way look endless
        d = line(C, X[i - 1], Y[i - 1], X[i], Y[i]); own[i] = own[i - 1] + (d if d < np.inf else math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) * (abs(C[Y[i - 1], X[i - 1]]) + abs(C[Y[i], X[i]])) / 2)
    keep = [0]; i = 0
    while i < n - 1:
        best = i + 1; step = 2; j = i + 2; miss = 0
        while j < n and miss < 6:
            if line(C, X[i], Y[i], X[j], Y[j]) <= (own[j] - own[i]) * 1.002 + .15: best = j; miss = 0
            else: miss += 1
            step = max(1, (j - i) // 8); j += step
        keep.append(best); i = best
    return np.array(keep)

def main(src, only=False):
    """only: stop when the ground and the entrances are known and hand them over (forecast.py)"""
    from common import FRAME, ORIGIN, road_width, to_board
    from models import OPENINGS
    E = json.load(open(src))['elements']; S = load('gldani'); G = read(f'{OUT}/gldani.bin.gz'); BL = load('blocks')['b']; frame = Polygon(FRAME)
    X0, Y0, X1, Y1 = -1000 - MARGIN, -1760 - MARGIN, 1290 + MARGIN, 2130 + MARGIN; W, HH = X1 - X0, Y1 - Y0; T = Affine(1, 0, X0, 0, 1, Y0); zone = box(X0, Y0, X1, Y1)
    XY = lambda g: np.c_[to_board([p['lon'] for p in g], [p['lat'] for p in g])]
    def shape(e):
        """An element as a line or an area on the board"""
        if 'lat' in e: return Point(*map(float, to_board(e['lon'], e['lat'])))
        if 'geometry' in e: c = XY(e['geometry']); return Polygon(c).buffer(0) if len(c) > 3 and (c[0] == c[-1]).all() else LineString(c) if len(c) > 1 else Point(c[0])
        R = {'outer': [], 'inner': []}
        for m in e.get('members', []):
            if len(m.get('geometry') or []) > 1: R['inner' if m.get('role') == 'inner' else 'outer'].append(LineString(XY(m['geometry'])))
        from shapely.ops import polygonize
        f = lambda L: unary_union(list(polygonize(unary_union(L)))) if L else Polygon(); return f(R['outer']).difference(f(R['inner'])).buffer(0)
    tags = [(e, e.get('tags') or {}) for e in E]; area = lambda ok: unary_union([g for e, t in tags if ok(t) and 'lat' not in e and (g := shape(e)).geom_type in ('Polygon', 'MultiPolygon') and g.intersects(zone)] or [Polygon()])
    private = lambda t: t.get('access') in ('private', 'no') and t.get('foot') not in ('yes', 'designated', 'permissive')
    taught = area(lambda t: t.get('landuse') == 'education' or t.get('amenity') in ('school', 'kindergarten', 'college') and 'building' not in t); P = mend(taught)

    # ---- the ground
    def burn(shapes, touched=True): shapes = [g for g in shapes if not g.is_empty]; return rasterize(((g, 1) for g in shapes), (HH, W), transform=T, all_touched=touched, dtype='uint8').astype(bool) if shapes else np.zeros((HH, W), bool)
    first, at, xy = np.r_[0, np.cumsum(G['b_rings'].astype(int))], np.r_[0, np.cumsum(G['b_rn'].astype(int))], G['b_xy'].reshape(-1, 2) * .1; kind = G['b_kind']
    rings = [[xy[at[k]:at[k + 1]] for k in range(a, b)] for a, b in zip(first, first[1:])]; B = [make_valid(Polygon(r[0], r[1:])) for r in rings]; md = unary_union([Polygon(m['ring']).buffer(0) for m in S['md']])
    far = [g for e, t in tags if 'building' in t and t['building'] != 'roof' and (g := shape(e)).geom_type in ('Polygon', 'MultiPolygon') and g.intersects(zone) and not frame.contains(g.representative_point())]
    solid = unary_union([g.buffer(-1) for g, k in zip(B, kind) if k != 11 and g.area > 60]); walls = STRtree(B)
    built = burn([g for g, k in zip(B, kind) if k != 11] + far) & ~burn([box(*o) for o in OPENINGS])
    ways, cars, big, cross, bridges = [], [], [], [], []
    for e, t in tags:
        h = t.get('highway')
        if not h or 'geometry' not in e or h in ('proposed', 'construction', 'motorway') or private(t) or t.get('foot') == 'no' or t.get('indoor') == 'yes': continue
        g = shape(e)
        if not g.intersects(zone) or t.get('tunnel') == 'yes' and h in ('service', 'track', 'residential'): continue  # drives into garages under the ground
        if g.geom_type != 'LineString':                                    # a ring is a way round something, unless it says that it is a square
            if t.get('area') == 'yes': ways.append((g, 0)); continue
            g = LineString(XY(e['geometry']))
        w = road_width(t); lanes = int(t['lanes'][0]) if t.get('lanes', '')[:1].isdigit() else 0; foot = h in ('footway', 'steps', 'path', 'pedestrian', 'cycleway', 'track')
        if not foot and (h.split('_')[0] in ('trunk', 'primary', 'secondary') or lanes >= 4): big.append((g, lanes * 3.3 + .6 if lanes else w, t.get('oneway') != 'yes' and lanes < 3 and h.split('_')[0] != 'trunk'))
        elif foot and (t.get('bridge') or t.get('tunnel') == 'yes'): bridges.append(g)
        elif t.get('footway') == 'crossing' or t.get('crossing'): cross.append(g)
        else:
            if not t.get('tunnel') and t.get('covered') in (None, 'no') and g.intersection(solid).length > 6: g = g.difference(solid)  # no word of a passage: the way does not lead through the house
            ways.append((g, w / 2))
    import re
    js = open(os.path.join(OUT, '..', '..', 'src', 'walkway', 'place.js'), encoding='utf-8').read(); R = re.search(r'export const ROUTES = (\[.*?\n\]);', js, re.S)[1]; lines = [json.loads(q) for q in re.findall(r'line: (\[\[.*?\]\])', R)]; bridges += [LineString(q) for q in lines]
    ends = [q[-1] for q, k in zip(lines, re.findall(r'\]\](, dead: 1)? \}', R)) if k]; mid = np.mean(ends, 0); bridges += [LineString([q, mid]) for q in ends]  # three of them end inside the building over the two streets: one walks on through it
    from math import cos, sin
    nodes = [(shape(e), t) for e, t in tags if 'lat' in e and t.get('highway') == 'crossing' and t.get('crossing') != 'no']; tr = STRtree([g for g, *_ in big]); BW = [w for _, w, _ in big]
    def over(p, reach):
        """Straight across the carriageways near a point: from kerb to kerb and on to the pavement"""
        out = []
        for i in tr.query(p.buffer(reach)):
            g = big[i][0]
            if g.distance(p) > reach: continue
            s = g.project(p); a, b = g.interpolate(max(s - 2, 0)), g.interpolate(min(s + 2, g.length)); q = g.interpolate(s); L = math.hypot(b.x - a.x, b.y - a.y) or 1; n = (-(b.y - a.y) / L, (b.x - a.x) / L); r = BW[i] / 2 + 3; out.append(LineString([(q.x - n[0] * r, q.y - n[1] * r), (q.x + n[0] * r, q.y + n[1] * r)]))
        return out
    for p, t in nodes: cross += over(p, 2)
    for x, y, a, w in S['cross']: cross += over(Point(x, y), 3)
    road = burn([g.buffer(w / 2) for g, w, _ in big]); calm = burn([g.buffer(w / 2) for g, w, k in big if k]) & ~burn([g.buffer(w / 2) for g, w, k in big if not k]); pave = burn([g.buffer(w / 2 + 3.2) for g, w, _ in big]) & ~road
    path = burn([g if not r else g.buffer(max(r, 1.1), cap_style='round') for g, r in ways]); crossing = burn([g.buffer(1.6) for g in cross]); lifted = burn([g.buffer(1.1) for g in bridges])
    shut = area(lambda t: t.get('landuse') in ('industrial', 'construction', 'allotments', 'orchard', 'farmland', 'farmyard', 'cemetery', 'military', 'railway', 'landfill', 'garages', 'quarry', 'greenfield', 'brownfield') or t.get('amenity') in ('prison', 'police', 'driver_training') or t.get('natural') in ('wetland', 'bare_rock') or private(t) and 'highway' not in t)
    houses = unary_union([g for g, k in zip(B, kind) if k == 2]).buffer(14).buffer(-5); sites = unary_union([g.buffer(6) for g, k in zip(B, kind) if k == 12])
    open_ = area(lambda t: t.get('leisure') in ('park', 'playground', 'pitch', 'garden', 'dog_park') and not private(t) or t.get('landuse') in ('grass', 'recreation_ground', 'retail', 'religious', 'flowerbed', 'meadow') or t.get('amenity') == 'parking' and not private(t) or t.get('place') == 'square')
    water = unary_union([area(lambda t: t.get('natural') == 'water' or t.get('waterway') == 'riverbank')] + [Polygon(l['ring']).buffer(0) for l in S['lakes']] + [shape(e).buffer(1) for e, t in tags if t.get('waterway') in ('river', 'stream') and 'geometry' in e and t.get('tunnel') is None])
    fence = [shape(e) for e, t in tags if (t.get('barrier') in ('fence', 'wall', 'retaining_wall', 'city_wall') or t.get('natural') == 'cliff') and 'geometry' in e]; fence = [g if g.geom_type == 'LineString' else g.boundary for g in fence]
    M = S['meta']; z = np.cumsum(G['z'].reshape(M['ny'], M['nx']).astype(np.int64), 1); z = ((z + 32768) % 65536 - 32768) * .01; gy, gx = np.gradient(z, 10.); steep = np.zeros((HH, W), bool); s = np.kron(np.hypot(gx, gy) > STEEP, np.ones((10, 10), bool)); a, b = -5 - 1760 - Y0, -5 - 1000 - X0; s = s[:HH - a, :W - b]; steep[a:a + s.shape[0], b:b + s.shape[1]] = s
    free = burn([md.buffer(25), open_], False) & ~burn([houses, sites, shut, taught, water], False) & ~burn(fence) & ~steep
    cost = np.zeros((HH, W), np.float32); cost[free] = LAWN; cost[burn([water]) | built] = 0; cost[path] = 1; cost[pave & ~built] = 1; cost[road] = 0; cost[calm] = 9; cost[crossing & (road | pave)] = 1; cost[lifted] = 1
    lab, n = label(cost > 0, np.ones((3, 3), int)); size = np.bincount(lab.ravel()); size[0] = 0; whole = lab == size.argmax(); print('ground', W, 'x', HH, 'free', round((cost > 0).mean(), 3), 'in one piece', round(whole.sum() / (cost > 0).sum(), 3)); cost[~whole] = 0
    # ground of one's own: from the door to the nearest way one walks over plots, works and ground that no map says anything about, round the houses; but it is no way through. A fence has a gate somewhere
    fenced = burn(fence); plots = burn([houses, sites, shut, taught], False) | steep; own = (cost == 0) & ~built & ~road & ~burn([water]) & (distance_transform_edt(~burn(B)) < 60); cost[own] = -2; cost[own & plots] = -4; cost[own & fenced] = -30
    edge = (cost > 0) & (cost < 5) & (maximum_filter((cost < 0).view('u1'), 3) > 0); yard = np.where(cost < 0, -cost, edge).astype('f4'); D0, F0, _ = spread(yard, np.c_[np.flatnonzero(edge), np.zeros(edge.sum())].astype(float), STEPS)
    off, (jy, jx) = distance_transform_edt(~((cost > 0) & (cost < 5)), return_indices=True); cell = lambda x, y: (int(min(max(math.floor(x - X0), 0), W - 1)), int(min(max(math.floor(y - Y0), 0), HH - 1)))
    def back(F, c):
        """The cells from one cell to where its way began"""
        o = [c]
        while F[o[-1]] >= 0: o.append(F[o[-1]])
        return np.array(o)
    def leg(x, y):
        """From a place to open ground: that cell, what it costs and the points between"""
        i, j = cell(x, y); c = j * W + i
        if cost[j, i] > 0 and cost[j, i] < 5: return c, 0., []
        if not np.isfinite(D0[c]): u, v, d = snap(x, y); return v * W + u, d, []
        q = back(F0, c); X, Y = q % W, q // W; k = pull(yard, X, Y) if len(q) > 1 else np.array([0]); return int(q[-1]), float(D0[c]), [(X[a] + X0 + .5, Y[a] + Y0 + .5) for a in k[:-1]]
    def snap(x, y): i, j = cell(x, y); v, u = int(jy[j, i]), int(jx[j, i]); return u, v, math.hypot(u + X0 + .5 - x, v + Y0 + .5 - y) if off[j, i] else 0.

    # ---- where from
    osm = G['b_osm']; start = []
    for i, g in enumerate(B):
        gates = [q for q in BL.get(str(i), {}).get('gates', []) if len(q) < 4]; r = g.exterior if g.geom_type == 'Polygon' else g.boundary; out = []
        def before(s, far):
            """A point of the wall and the first cell before it where somebody can stand"""
            w = r.interpolate(s); a, b = r.interpolate(max(s - .5, 0)), r.interpolate(min(s + .5, r.length)); L = math.hypot(b.x - a.x, b.y - a.y) or 1; n = ((b.y - a.y) / L, -(b.x - a.x) / L)
            if g.contains(Point(w.x + n[0] * .5, w.y + n[1] * .5)): n = (-n[0], -n[1])
            for f in far:
                u, v = cell(w.x + n[0] * f, w.y + n[1] * f)
                if cost[v, u] != 0: return w.x, w.y, v * W + u
            u, v, _ = snap(w.x + n[0] * 2, w.y + n[1] * 2); return w.x, w.y, v * W + u
        if gates: start.append([before(r.project(Point(q[0], q[1])), (2, 1, 3, 4)) for q in gates]); continue
        if r.length < 4: start.append([]); continue
        out = [before(s, (1.2, 2, 3)) for s in np.arange(0, r.length, 1.5)]; start.append([min(out, key=lambda q: D0[q[2]] if cost.flat[q[2]] < 0 else math.hypot(q[2] % W + X0 + .5 - q[0], q[2] // W + Y0 + .5 - q[1]) - 1.5)])

    if only: return dict(cost=cost, start=start, leg=leg, cell=cell, snap=snap, back=back, W=W, HH=HH, X0=X0, Y0=Y0, T=T, B=B, kind=kind, osm=osm, floors=G['b_floors'], built=built, water=water, taught=taught, fence=fence, path=path, road=road | pave, steep=np.hypot(gx, gy), near=burn, md=md, tags=tags, shape=shape, area=area, P=P, S=S, open=open_, shut=shut, houses=houses, sites=sites, frame=frame)

    # ---- where to
    TR = json.load(open(f'{DATA}/transport.json'))['stops']; lists, new, res = {}, {}, {}; home = lambda i: (kind[i] in (1, 2) or int(osm[i]) in LIVED) and int(osm[i]) not in HOTEL
    beyond = {k: [] for k in ('stop', *KINDS)}; seen = set()
    for ref, q in TR.items():
        x, y = map(float, to_board(*q['at']))
        if zone.contains(Point(x, y)) and ref.startswith('1:') and not any(s[0] == ref for s in S['stops']): beyond['stop'].append(dict(id=ref, x=x, y=y, ka=q.get('ka'), en=q.get('en'), routes=q.get('routes')))
    for e, t in tags:
        for k, (key, vals) in TAGS.items():
            if t.get(key) not in vals and not (k == 'shopd' and t.get('amenity') == 'marketplace') or any(q.startswith('disused:') and q.split(':')[1] in ('shop', 'amenity') for q in t): continue
            p = shape(e); p = p if p.geom_type == 'Point' else p.centroid
            if not zone.contains(p) or frame.contains(p) or k == 'parkd' and (taught.contains(p) or private(t)): continue
            beyond[k].append({a: b for a, b in dict(id=e['type'][0] + str(e['id']), x=p.x, y=p.y, ka=t.get('name:ka') or t.get('name'), en=t.get('name:en')).items() if b})
    lines, sect = Counter(), {}
    for k in ('stop', *KINDS):
        near = [dict(id=s[0], x=s[3], y=s[4]) for s in S['stops']] if k == 'stop' else [q for q in P if KINDS[k](q)]; L = [(q['id'], q['x'], q['y'], None) for q in near] + [(q['id'], q['x'], q['y'], q) for q in beyond[k]]
        # a place in a building is reached at the wall that lies nearest to it, where its mark stands on the map (App.prepare)
        def door(x, y):
            for i in walls.query(Point(x, y), 'intersects'):
                if kind[i] != 11 and B[i].area > 12: r = B[i].exterior if B[i].geom_type == 'Polygon' else B[i].boundary; q = r.interpolate(r.project(Point(x, y))); d = math.hypot(q.x - x, q.y - y) or 1; return q.x + (q.x - x) / d * .9, q.y + (q.y - y) / d * .9
            return x, y
        if k != 'stop': L = [(i, *door(x, y), q) for i, x, y, q in L]
        legs = [leg(x, y) for _, x, y, _ in L]; seeds = np.array([[c, d] for c, d, _ in legs], float); D, F, O = spread(cost, seeds, STEPS); N = len(B); who, m, lo, hi, cnt, xy_ = (np.full(N, 65535, 'u2'), np.full(N, 65535, 'u2'), np.zeros(N, 'u2'), np.zeros(N, 'u2'), np.zeros(N, 'u1'), [])
        for i in range(N):
            got = []
            for x, y, c in start[i]:
                if not np.isfinite(D[c]): u, v, _ = snap(x, y); c = v * W + u
                t = O[c]; q = back(F, c); X, Y = q % W, q // W; j = pull(cost, X, Y) if len(q) > 1 else np.array([0]); pts = np.r_[[[x, y]], np.c_[X[j] + X0 + .5, Y[j] + Y0 + .5], np.array([*legs[t][2][::-1], (L[t][1], L[t][2])])]; got.append((float(np.hypot(*np.diff(pts, axis=0).T).sum()), t, pts))
            if not got: continue
            got.sort(key=lambda q: q[0]); d, t, pts = got[(len(got) - 1) // 2]; who[i], m[i], lo[i], hi[i] = t, round(d), round(got[0][0]), round(got[-1][0])
            if k in ('stop', 'shopd', 'parkd') and home(i): cnt[i] = len(pts); xy_.append(pts)
        # the straight line may choose another place, also beyond the edge: those come along too
        c = np.array([Polygon(r[0]).centroid.coords[0] if len(r[0]) > 3 else r[0][0] for r in rings]); A = np.array([[q[1], q[2]] for q in L]); st = np.array([np.hypot(*(A - p).T).argmin() for p in c]); real = np.array([g.area > 12 for g in B]); use = sorted({int(t) for t in np.r_[who[real], st[real]] if t != 65535 and t >= len(near)}); order = [*range(len(near)), *use]; to = {t: n for n, t in enumerate(order)}
        lists[k] = [L[t][0] for t in order]; new.update({L[t][0]: {a: round(b, 1) if a in ('x', 'y') else b for a, b in L[t][3].items() if a != 'id' and b} | {'k': k} for t in use}); sect[k + '_i'] = np.array([to.get(int(t), 65535) for t in who], 'u2')
        for a, b in (('m', m), ('lo', lo), ('hi', hi)): sect[f'{k}_{a}'] = b
        if xy_: sect[k + '_n'] = cnt; sect[k + '_xy'] = np.round(np.concatenate(xy_) * 4).astype('i2')
        h = np.array([home(i) and real[i] for i in range(N)]); print(k, len(near), 'and beyond the edge', len(use), '| homes, metres on foot: median', np.median(m[h & (m < 65535)]), 'none', (m[h] == 65535).sum(), 'points', cnt.sum())
        if '--debug' in sys.argv: np.save(f'/tmp/reach_{k}.npy', D.reshape(HH, W)[::1])
    from common import pack
    of = lambda S: [i for i in range(len(B)) if int(osm[i]) in S]; save('reach', dict(lists=lists, beyond=new, lived=of(LIVED), hotel=of(HOTEL))); print(pack(f'{OUT}/reach.bin.gz', sect))
    if '--debug' in sys.argv: np.save('/tmp/reach_cost.npy', cost)

if __name__ == '__main__': main(next((a for a in sys.argv[1:] if not a.startswith('--')), f'{DATA}/raw/osm.json'))
