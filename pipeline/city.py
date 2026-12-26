"""Layers of the city's own map (ms.gov.ge/msmap, read 2026-12-26, gldani-data/city-maps): lanes and parking, restriction areas, public kindergartens, municipal offices.

Writes public/data/layers/street.json and limits.json, and renews the kindergartens and offices in places.json. Left out: the cable car project (Irakli, 2026-12-26), hazards, zoning and
next-phase areas, which the app already has from the official city plan, and tunnel portals, which the map gives without a name or a project. enrich.py calls add() near its end."""
import json, os
import numpy as np, shapely
from shapely.geometry import LineString, Polygon, shape
from common import HERE, to_board
SRC = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data') + '/city-maps'; OUT = os.path.join(HERE, '..', 'public', 'data'); NEVER = ('cable_car_planned', 'cable_car_limits')
FRAME = Polygon(json.load(open(f'{OUT}/gldani.json'))['frame'])
SOURCE = {'title': "Tbilisi City Hall's map (ms.gov.ge/msmap), layers offered with an official WMS link, read 2026-12-26", 'url': 'https://ms.gov.ge/msmap/', 'licence': 'no terms of reuse stated', 'attribution': 'Tbilisi City Hall, Municipal Services Development Agency'}

def board(g): return shapely.transform(g, lambda c: np.stack(to_board(c[:, 0], c[:, 1]), 1))
def read(name): return [(f['properties'], board(shape(f['geometry']))) for f in json.load(open(f'{SRC}/{name}.geojson', encoding='utf-8'))['features'] if f['properties']['layer'] not in NEVER]
def parts(g): return list(g.geoms) if hasattr(g, 'geoms') else [g]
def flat(c): return [int(round(v * 2)) for q in c for v in q[:2]]
def lines(g): return [p for p in parts(g.intersection(FRAME)) if p.geom_type == 'LineString' and p.length > 2]
def strip(p):  # a parking bay is drawn as its long axis and its width
    c = np.array(p.minimum_rotated_rectangle.exterior.coords); a, b = np.linalg.norm(c[1] - c[0]), np.linalg.norm(c[2] - c[1]); m = lambda i, j: (c[i] + c[j]) / 2
    return (LineString([m(0, 3), m(1, 2)]), b) if a > b else (LineString([m(0, 1), m(2, 3)]), a)

STREET = [  # drawn in this order, so what exists lies over what is planned
    ('bike_plan', '#3d9bff', 'ველობილიკების ქსელის გეგმა', 'Planned bicycle network', 'ქალაქის კონცეფცია, ჯერ არ არის აშენებული', "The city's concept, not built yet"),
    ('bus', '#ff4636', 'ავტობუსის ზოლი', 'Bus lane', None, None),
    ('bike', '#12c472', 'ველობილიკი', 'Bicycle lane', None, None),
    ('bike_now', '#b4e02c', 'ველობილიკი, კეთდება', 'Bicycle lane under way', 'ქალაქის რუკაზე „მიმდინარე“, თებერვალი 2025', "“In progress” on the city's map, February 2025"),
    ('park', '#ffab1f', 'მუნიციპალური ავტოსადგომი', 'Municipal parking', None, None),
    ('park_a', '#b06cf5', 'ზონალური ავტოსადგომი, A ზონა', 'Zonal parking, zone A', None, None)]
LIMITS = [
    ('river', '#3b8fb8', 'river_protection', 'მდინარის წყალდაცვითი არეალი', 'River protection area'), ('lake', '#5cb8c4', 'lake_protection', 'ტბის წყალდაცვითი ზონა', 'Lake protection zone'),
    ('railway', '#8a6d5a', 'railway_limits', 'რკინიგზის შეზღუდვა', 'Railway restriction area'), ('cemetery', '#8d7bb0', 'cemetery_limits', 'სასაფლაოს შეზღუდვა', 'Cemetery restriction area')]

def street():
    code = {q[0]: i for i, q in enumerate(STREET)}; L = []; km = [0.0] * len(STREET); n = [0] * len(STREET)
    for p, g in read('transport'):
        k = p['layer']; kind = p.get('kategoria')
        if k.startswith('parking'):
            if not g.intersects(FRAME): continue
            i = code['park_a' if k == 'parking_zonal' else 'park']; cars = int(p.get('manqanis_a') or 0); n[i] += cars
            for q in [o for o in parts(g) if o.length > 8]: l, w = strip(q); L.append([i, round(float(min(w, 5.5)), 1), flat(l.coords), p.get('parkirebis') or '', cars])
            continue
        c = {'bus_lanes': 'bus', 'bike_lanes': 'bike' if kind == 'დახაზული' else 'bike_now', 'bike_concept': None if kind == 'ველობილიკების არსებული ქსელი' else 'bike_plan'}.get(k)
        if not c: continue
        for l in lines(g): L.append([code[c], 3 if c == 'bus' else 2, flat(l.simplify(0.3).coords), p.get('quca') or '']); km[code[c]] += l.length / 1000
    C = [{k: v for k, v in dict(code=c, color=col, ka=ka, en=en, use_ka=uka, use_en=uen, km=round(km[i], 1) or None, cars=n[i] or None).items() if v is not None} for i, (c, col, ka, en, uka, uen) in enumerate(STREET)]
    return dict(classes=C, lines=sorted(L, key=lambda q: q[0]), src=['msmap'], note_ka='ზოლები ქალაქის რუკაზე 2025 წლის დასაწყისისაა, ავტოსადგომები 2026 წლის შემოდგომისა და დეკემბრის.', note_en="On the city's map the lanes are of early 2025, the parking bays of autumn and December 2026.")

def limits():
    P = read('planning'); C = []; S = []
    for i, (c, col, layer, ka, en) in enumerate(LIMITS):
        g = shapely.union_all([q.buffer(0) for p, q in P if p['layer'] == layer]).intersection(FRAME); C.append(dict(code=c, color=col, ka=ka, en=en, ha=round(g.area / 1e4, 1)))
        for q in parts(g):
            if q.geom_type == 'Polygon' and q.area > 30: q = q.simplify(0.5); S.append([i, *[flat(r.coords[:-1]) for r in (q.exterior, *q.interiors)]])
    return dict(classes=C, shapes=S, src=['msmap'], note_ka='ამ არეალებში მშენებლობას დამატებითი წესები ეხება. რუკას იურიდიული ძალა არ აქვს, ზუსტ საზღვარს მერია ადასტურებს.', note_en='Extra rules apply to building in these areas. The map has no legal force; City Hall confirms the exact limits.')

def places(P):
    """The city's list decides the number of a public kindergarten: where OpenStreetMap has another number at the same spot, the city's stays"""
    MD = json.load(open(f'{OUT}/gldani.json'))['md']; md = lambda x, y: next((m['ka'] for m in MD if Polygon(m['ring']).contains(shapely.Point(x, y))), None)
    P = [q for q in P if not q['id'].startswith('city-')]; pairs = []; K = []
    for p, g in read('services'):
        x, y = round(g.x, 1), round(g.y, 1); far = not FRAME.contains(g)
        if p['layer'] == 'kindergartens':
            if not far: K.append((p['dasaxeleba'].split()[-1], p['misamarti'], x, y))
        elif p['layer'] == 'gamgeoba' or not far:
            en = {'გლდანის რაიონის გამგეობა': 'Gldani district administration', 'გლდანის კენტი მიკრორაიონების საუბნო განყოფილება': 'Neighbourhood office, odd microdistricts of Gldani', 'გლდანის ლუწი მიკრორაიონების საუბნო განყოფილება': 'Neighbourhood office, even microdistricts of Gldani'}[p['saxelwodeb']]
            q = dict(cat='government', sub='municipal', ka=p['saxelwodeb'], en=en, addr=' '.join(p['misamarti'].split()), id=f"city-office-{len([1 for o in P if o['id'].startswith('city-')]) + 1}", x=x, y=y, src=['msmap'], checked='2026-12-26'); m = md(x, y); P.append(q | ({'md': m} if m else {}))
    old = [q for q in P if q['cat'] == 'kindergarten' and q['id'][0] in 'nwr']
    for i, (_, _, x, y) in enumerate(K):
        for q in old: pairs.append((np.hypot(q['x'] - x, q['y'] - y), i, q['id']))
    took = {}; used = set()
    for d, i, k in sorted(pairs):
        if d < 45 and i not in took and k not in used: took[i] = k; used.add(k)
    for i, (no, addr, x, y) in enumerate(K):
        q = next((q for q in P if q['id'] == took.get(i)), None); ka, en = f'{no} საჯარო ბაგა-ბაღი', f'Public Kindergarten {no}'
        if q:
            if no not in (q.get('ka') or ''): print('kindergarten', q.get('ka'), '->', ka); q['addr'] = addr
            q.update(ka=ka, en=en, src=list(dict.fromkeys([*(q.get('src') or ['osm']), 'msmap'])), checked='2026-12-26'); q.setdefault('addr', addr)
        else: m = md(x, y); P.append(dict(cat='kindergarten', sub='kindergarten', ka=ka, en=en, addr=addr, id=f'city-{no}', x=x, y=y, src=['msmap'], checked='2026-12-26') | ({'md': m} if m else {})); print('new', ka, addr)
    return P

def add():
    def save(n, o): t = json.dumps(o, ensure_ascii=False, separators=(',', ':')); assert 'საბაგირო' not in t or n == 'sources', n; open(f'{OUT}/{n}.json', 'w', encoding='utf-8').write(t); print(n, len(t) // 1024, 'KB')
    s = json.load(open(f'{OUT}/sources.json', encoding='utf-8')); s['msmap'] = SOURCE; S, L = street(), limits(); print([(c['en'], c.get('km') or c.get('cars')) for c in S['classes']], [(c['en'], c['ha']) for c in L['classes']])
    save('layers/street', S); save('layers/limits', L); save('places', dict(p=places(json.load(open(f'{OUT}/places.json', encoding='utf-8'))['p']))); save('sources', s)

if __name__ == '__main__': add()
