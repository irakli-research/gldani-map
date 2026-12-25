"""Makes base.json, what the weekly watch compares with: plan zones that allow blocks, special areas of the plan, known projects and earlier satellite finds.
  python base.py <folder with construction.json, zoning.geojson and buildings.json>"""
import base64, json, os, sys, zlib
import numpy as np
from pyproj import Transformer
from rasterio.features import rasterize
from rasterio.transform import from_origin
from shapely.geometry import Polygon, shape
from shapely.ops import transform, unary_union
from watch import SHAPE, WIN
SRC, HERE = sys.argv[1], os.path.dirname(os.path.abspath(__file__))
C, Z = (json.load(open(f'{SRC}/{n}')) for n in ('construction.json', 'zoning.geojson'))

def rings(geom, tolerance=1.5e-5):
    geom = geom.simplify(tolerance)
    for p in getattr(geom, 'geoms', [geom]):
        if p.geom_type == 'Polygon' and len(p.exterior.coords) > 3: yield [[[round(x, 5), round(y, 5)] for x, y in r.coords] for r in (p.exterior, *p.interiors)]

zones = [dict(code=q['code'], ka=q['ka'], en=q['en'], k2=q.get('k2'), rings=r) for f in Z['features'] if (q := f['properties']).get('blocks') for r in rings(shape(f['geometry']))]
areas = [dict(id=a.get('id', 'centre'), ka=a['ka'], en=a['en'], rings=r) for a in C['reserve'] + C['next_phase'] + [C['centre']] if a.get('outline') for r in rings(Polygon(a['outline']).buffer(0))]
known = [dict(id=q['id'], kind='project', ka=q['name_ka'], en=q.get('name_en'), at=q['at'], **({'ring': [[round(x, 5), round(y, 5)] for x, y in q['outline']]} if q.get('outline') else {})) for q in C['projects'] if q.get('at')]
known += [dict(id=q['id'], kind='satellite', at=q['at'], area_m2=q['area_m2']) for q in C['detections']]

def grid(shapes, **kw):
    cells = rasterize(shapes, SHAPE, transform=from_origin(WIN[0], WIN[3], 10, 10), **kw).astype(bool)
    return base64.b64encode(zlib.compress(np.packbits(cells).tobytes(), 9)).decode()

utm = lambda g: transform(Transformer.from_crs(4326, 32638, always_xy=True).transform, g)
B = json.load(open(f'{SRC}/buildings.json'))['buildings']; young = {k for k, b in B.items() if int(b.get('y1') or 0) >= 2024} | {k for q in C['projects'] for k in q.get('buildings', [])}
ways = {e['id']: e for e in json.load(open(f'{SRC}/raw/osm.json'))['elements'] if e['type'] == 'way' and len(e.get('geometry') or []) > 3}
foot = [utm(Polygon([(q['lon'], q['lat']) for q in ways[int(k[1:])]['geometry']]).buffer(0)) for k in B if k[0] == 'w' and k not in young and int(k[1:]) in ways]
inside = utm(unary_union([shape(f['geometry']).buffer(0) for f in Z['features']])).buffer(30).buffer(-30)
json.dump(dict(made=C['meta']['updated'], plan=dict(document=4508064, publication=116), zones=zones, areas=areas, known=known, inside=grid([inside]), roofs=grid([f for f in foot if f.area > 60], all_touched=True)), open(f'{HERE}/base.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(foot), 'roofs,', len(zones), 'zones,', len(areas), 'areas,', len(known), 'known places,', os.path.getsize(f'{HERE}/base.json') // 1024, 'kB')
