"""Shared frame, projection and OSM helpers for the Gldani pipeline.

Board coordinates: metres, origin at UTM 38N (485500, 4627800), rotated 32.74 deg so that +y runs
along Gldani's own street grid (towards the lakes) and +x points to the south-east.
"""
import gzip, json, math, os
import numpy as np
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, MultiPolygon, box
from shapely.ops import polygonize, unary_union

HERE = os.path.dirname(os.path.abspath(__file__))
RAW, WORK = os.path.join(HERE, 'raw'), os.path.join(HERE, 'work')
os.makedirs(WORK, exist_ok=True)

ORIGIN = (485500.0, 4627800.0)
BEARING = 32.74                       # bearing of board +y, degrees clockwise from north
_c, _s = math.cos(math.radians(BEARING)), math.sin(math.radians(BEARING))
_fwd = Transformer.from_crs(4326, 32638, always_xy=True)
_inv = Transformer.from_crs(32638, 4326, always_xy=True)

# The approved frame: ten microdistricts at the centre, both lakes and Bertubani.
FRAME = [(-1000, -1760), (110, -1760), (110, -1480), (1290, -625), (1290, 2130), (-1000, 2130)]
BOARD = Polygon(FRAME)
X0, Y0, X1, Y1 = -1000, -1760, 1290, 2130
EXCLUDED = ('Mukhiani', 'Giorgits', 'Gldanula', 'Patara Gldani')

def to_board(lon, lat):
    e, n = _fwd.transform(np.asarray(lon), np.asarray(lat))
    dx, dy = e - ORIGIN[0], n - ORIGIN[1]
    return dx * _c - dy * _s, dx * _s + dy * _c

def to_lonlat(x, y):
    x, y = np.asarray(x, float), np.asarray(y, float)
    return _inv.transform(ORIGIN[0] + x * _c + y * _s, ORIGIN[1] - x * _s + y * _c)

def load(name):
    with open(os.path.join(RAW, name + '.json')) as f:
        return json.load(f)

def line(geom):
    return np.c_[to_board([p['lon'] for p in geom], [p['lat'] for p in geom])]

def poly(e):
    """Board-space (multi)polygon of an OSM way or multipolygon relation."""
    if 'geometry' in e:
        c = line(e['geometry'])
        return Polygon(c).buffer(0) if len(c) > 3 else Polygon()
    def rings(role):
        ls = [LineString(line(m['geometry'])) for m in e.get('members', [])
              if m.get('geometry') and len(m['geometry']) > 1 and (m.get('role') or 'outer') == role]
        return unary_union(list(polygonize(unary_union(ls)))) if ls else Polygon()
    return rings('outer').difference(rings('inner')).buffer(0)

def parts(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']

ROAD_W = dict(motorway=14, trunk=14, primary=14, secondary=11, tertiary=9, primary_link=6, secondary_link=6, trunk_link=6,
              tertiary_link=6, residential=6, unclassified=6, living_street=5.5, service=4, pedestrian=5, track=3,
              footway=1.8, path=1.2, steps=2, cycleway=2, construction=6)
def road_width(t):
    try: return max(3.0, float(str(t['width']).split()[0]))
    except (KeyError, ValueError): pass
    try: return max(ROAD_W.get(t['highway'], 4), float(t['lanes']) * 3.4)
    except (KeyError, ValueError): return ROAD_W.get(t['highway'], 4)

def park_side(c):
    """The side of a lane on which cars are parked: 1 left of its direction, -1 right. The same side of the world for lanes that go on in the same direction"""
    x, y = c[-1][0] - c[0][0], c[-1][1] - c[0][1]; return 1 if -y * .6 + x * .8 > 0 else -1

def pack(path, sect):
    head, blob = [], b''
    for n, a in sect.items():
        a = np.asarray(a); b = a.tobytes(); head.append([n, a.dtype.str[1:], len(blob), a.size]); blob += b + b'\0' * (-len(b) % 4)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); raw = len(h).to_bytes(4, 'little') + h + blob; open(path, 'wb').write(gzip.compress(raw, 9, mtime=0)); return len(raw), os.path.getsize(path)

def shapes(G):
    """Outer ring of every building and every road line in the packed data, in board metres."""
    from shapely.geometry import LineString
    xy, first, R = G['b_xy'].reshape(-1, 2) * .1, np.r_[0, np.cumsum(G['b_rings'].astype(int))], G['r_xy'].reshape(-1, 2) * .1; at, on = np.r_[0, np.cumsum(G['b_rn'].astype(int))], np.r_[0, np.cumsum(G['r_n'].astype(int))]
    return [xy[at[k]:at[k + 1]] for k in first[:-1]], [LineString(R[a:b]) for a, b in zip(on, on[1:])]
