"""Ground layers for the analysis panel (public/data/layers/*.json) and the list of plan zones: city plan, mapped land use, land cover,
hazards, slope and soil. Everything is moved to board coordinates, cut to the frame and only as fine as its source.

A layer is {classes: [{code, ka, en, color, ha, …}], shapes: [[class, ring, hole, …]] or grid: {o, u, v, rows}, note_ka, note_en, src}.
Rings are flat lists of half metres. Grid rows hold one letter per cell (a = class 0, a dot = nothing); o is the corner of the first cell,
u and v are the steps to the next column and row."""
import json, os
import numpy as np
from shapely.geometry import Point, Polygon, shape
import shapely
from shapely.prepared import prep
from common import *
SRC = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data'); OUT = os.path.join(HERE, '..', 'public', 'data', 'layers')

# colour and, where the source is in English only, the use in Georgian. Warm = apartment blocks may be built, yellow = houses, green = open land.
ZONE = {
    'sz6': ('#dc7850', 'მაღალი სიმჭიდროვის კორპუსები'), 'sz5': ('#e69a5e', 'საშუალო სიმჭიდროვის კორპუსები'), 'sz3': ('#efb777', 'საშუალო სიმჭიდროვის საცხოვრებელი'), 'sz': ('#c2543a', 'ნებისმიერი საცხოვრებელი'),
    'ssz': ('#a4508f', 'მჭიდრო შერეული გამოყენება'), 'ssz1': ('#c07bb0', 'საშუალო სიმჭიდროვის შერეული გამოყენება'), 'ssz2': ('#85306f', 'მაღალი სიმჭიდროვის შერეული გამოყენება'), 'ssz3': ('#dcb6d3', 'დაბალი შერეული განაშენიანება, 15 მეტრამდე'),
    'sz1': ('#f1e2a0', 'ცალკე მდგომი სახლები, დაბალი სიმჭიდროვე'), 'sz2': ('#e6cc72', 'სახლები სხვა გამოყენებასთან ერთად, დაბალი სიმჭიდროვე'), 'rz1': ('#a4d18b', 'ბაღი, ბულვარი, სკვერი, გაზონი'), 'rz2': ('#72b26b', 'პარკი, ღია სათამაშო მოედანი'), 'rec': ('#bcd9a3', 'ღია მწვანე მიწა'), 'forest': ('#3f7d4e', 'ბუნებრივი ან გაშენებული ტყე'),
    'ind1': ('#9992a9', 'წარმოება'), 'ind2': ('#776f88', 'წარმოება, ნარჩენები'), 'spec1': ('#6b9bcf', 'განათლება, მეცნიერება, ჯანდაცვა, საქალაქო სამსახურები'), 'spec2': ('#8b9ea8', 'სასაფლაო'), 'tz2': ('#aaa9a2', 'სატრანსპორტო მომსახურება'), 'bypass': ('#8a8478', 'მშენებარე რკინიგზა'), 'san': ('#c6cfbd', 'დამცავი სანიტარიული არეალი'), 'water': ('#58a3cb', 'ტბა')}
USE = dict(residential='#e8c27e', industrial='#968fa6', commercial='#c77fae', retail='#a8518e', garages='#a89d92', allotments='#cdd07a', orchard='#a9bf5c', meadow='#cfe09c', greenfield='#f0dd8c', brownfield='#7d7488', construction='#ff9c2b', education='#6b9bcf', health='#d05a5a', cemetery='#8b9ea8', religious='#b592d0', public='#7f86c9', prison='#5e5a66', railway='#8a8478', utility='#6f7f86', landfill='#7a6a55', parking='#b9b8b3', wood='#4a8850', scrub='#8b9f5a', grassland='#bdd58c', grass='#a4d18b', heath='#c3b981', wetland='#58a599', water='#58a3cb', rock='#b0a99f', park='#72b26b', sport='#4fb3a0')
HAZ = dict(risk_low='#a7c99b', risk_medium='#ecc25c', risk_high='#cd5735')
COVER = dict(water='#58a3cb', trees='#4a8850', flooded='#58a599', wetland='#58a599', crops='#d9c36a', built='#cf7f5a', bare='#c2b49b', range='#bdd58c', grass='#bdd58c', shrub='#8b9f5a')
SLOPE = ['#e9efe0', '#cfd9a6', '#e3bd62', '#cf7a3c', '#8e2f2a']
SOIL = dict(LV='#c08a4e', CM='#86593a')

def board(g): return shapely.transform(g, lambda c: np.stack(to_board(c[:, 0], c[:, 1]), 1))
def rings(p): return [[int(round(v * 2)) for q in r.coords[:-1] for v in q] for r in (p.exterior, *p.interiors) if Polygon(r).area > 30]
def polys(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'Polygon' and p.area > 30]
def load_geo(name): return json.load(open(f'{SRC}/{name}.geojson'))
def cut(f): g = shape(f['geometry']).buffer(0); return board(g).buffer(0).intersection(BOARD)
def grid(g, rows):
    """The part of a longitude-latitude grid that the frame needs, with its corner and steps on the board"""
    lo, la, dx, dy, C, R = g['lon0'], g['lat0'], g['dlon'], g['dlat'], g['cols'], g['rows']; x, y = to_board(lo + dx * (np.arange(C) + .5)[None, :].repeat(R, 0), la + dy * (np.arange(R) + .5)[:, None].repeat(C, 1))
    P = prep(BOARD); ok = np.array([[X0 - 40 < a < X1 + 40 and Y0 - 40 < b < Y1 + 40 and P.contains(Point(a, b)) for a, b in zip(p, q)] for p, q in zip(x, y)]); j, i = np.where(ok); r0, r1, c0, c1 = j.min(), j.max() + 1, i.min(), i.max() + 1
    at = lambda c, r: np.array([float(v) for v in to_board(lo + dx * c, la + dy * r)]); o = at(c0, r0); u = (at(c1, r0) - o) / (c1 - c0); v = (at(c0, r1) - o) / (r1 - r0); err = np.abs(o + u * (c1 - c0) + v * (r1 - r0) - at(c1, r1)).max(); assert err < 3, err
    cell = abs(u[0] * v[1] - u[1] * v[0]) / 1e4; n = lambda a: round(float(a), 4); return dict(o=[n(q) for q in o], u=[n(q) for q in u], v=[n(q) for q in v]), [''.join(chr(97 + int(q)) if k and q != '.' else '.' for q, k in zip(row[c0:c1], m[c0:c1])) for row, m in zip(rows[r0:r1], ok[r0:r1])], cell
def ha(rows, cell, n): t = ''.join(rows); return [round(t.count(chr(97 + i)) * float(cell), 1) for i in range(n)]
def save(name, o):
    p = f'{OUT}/{name}.json'; json.dump(o, open(p, 'w'), ensure_ascii=False, separators=(',', ':')); print(name, os.path.getsize(p) // 1024, 'KB', [(c['code'], c.get('ha')) for c in o['classes']])

def shapes(feats, meta, tol=.8):
    """Polygons of one map as classes and shapes, neighbours of one class kept apart, largest area first in the legend"""
    by = {}
    for f in feats:
        for p in polys(cut(f)): by.setdefault(f['properties']['code'], []).append(p)
    codes = sorted(by, key=lambda c: -sum(p.area for p in by[c])); return [dict(code=c, ha=round(sum(p.area for p in by[c]) / 1e4, 1), **meta(c)) for c in codes], [[i, *rings(q)] for i, c in enumerate(codes) for p in by[c] for q in polys(p.simplify(tol))]

def zones():
    z = load_geo('zoning')['features']; return {c: {k: v for k, v in dict(mark=p['mark'], ka=p['ka'], en=p['en'], use_ka=ZONE[c][1], use_en=p['use_en'], k2=p.get('k2'), blocks=p['blocks'], color=ZONE[c][0]).items() if v is not None} for c, p in {f['properties']['code']: f['properties'] for f in z}.items()}

def main():
    os.makedirs(OUT, exist_ok=True); note = lambda o: {k: o[k].replace(' წერტილი არეალის გარეთაა.', '').replace(' A dot is outside the area.', '') for k in ('note_ka', 'note_en') if k in o}
    Z = load_geo('zoning'); D = zones(); C, S = shapes(Z['features'], lambda c: D[c]); save('zoning', dict(classes=C, shapes=S, src=['genplan'], **note(Z)))
    L = load_geo('landuse'); C, S = shapes(L['features'], lambda c: dict(ka=L['classes'][c]['ka'], en=L['classes'][c]['en'], color=USE[c])); save('landuse', dict(classes=C, shapes=S, src=['osm'], **note(L)))
    G = load_geo('geology'); F = lambda layer: [f for f in G['features'] if f['properties']['layer'] == layer]; info = {f['properties']['code']: f['properties'] for f in G['features']}; C, S = shapes(F('hazard'), lambda c: dict(ka=info[c]['ka'], en=info[c]['en'], use_ka=info[c]['note_ka'], use_en=info[c]['note_en'], color=HAZ[c]), 2); order = sorted(range(len(C)), key=lambda i: list(HAZ).index(C[i]['code']))
    over = [rings(q) for f in F('plan_hazard') for p in polys(cut(f)) for q in polys(p.simplify(1.5))]; rock = [rings(q) for f in F('surface') for p in polys(cut(f)) for q in polys(p.simplify(1))]; marks = []
    for f in F('marks'):
        x, y = (round(float(v), 1) for v in to_board(*f['geometry']['coordinates']))
        if BOARD.contains(Point(x, y)): marks.append(dict(x=x, y=y, code=f['properties']['code'], ka=f['properties']['ka'], en=f['properties']['en']))
    b = info['pg']; save('hazard', dict(classes=[C[i] for i in order], shapes=[[order.index(s[0]), *s[1:]] for s in S], over=over, rock=rock, marks=marks, bedrock={k: b[k] for k in ('ka', 'en', 'age', 'lith', 'note_ka', 'note_en')}, src=['genplan_19', 'genplan', 'osm'], **note(G)))
    A = json.load(open(f'{SRC}/soil.geojson')); feats = [f for f in A['features'] if polys(cut(f))]; V = ('clay_pct', 'sand_pct', 'silt_pct', 'ph', 'carbon_g_kg'); C, _ = shapes(feats, lambda c: dict(ka=next(f['properties']['ka'] for f in feats if f['properties']['code'] == c), en=next(f['properties']['en'] for f in feats if f['properties']['code'] == c), color=SOIL[c])); codes = [c['code'] for c in C]
    save('soil', dict(classes=C, shapes=[[codes.index(f['properties']['code']), *rings(p)] for f in feats for p in polys(cut(f))], values=[[f['properties'].get(k) for k in V] for f in feats for p in polys(cut(f))], src=['soilgrids'], **note(A)))
    K = json.load(open(f'{SRC}/landcover.json')); lay = {q['id']: q for q in K['layers']}; views = []; g = None
    for k in ('io_2017', 'io_2023', 'esa_2021'): q = lay[k]; g, rows, cell = grid(K['grid'], q['data']); views.append(dict(id=k, year=q['year'], src=q['src'], rows=rows, classes=[dict(code=c['code'], ka=c['ka'], en=c['en'], color=COVER[c['code']], ha=h) for c, h in zip(q['classes'], ha(rows, cell, len(q['classes'])))]))
    a, z = views[0]['rows'], views[1]['rows']; built = chr(97 + [c['code'] for c in views[0]['classes']].index('built')); new = [''.join('.' if q == '.' else 'a' if q == built and p != built else 'b' if q == built else '.' for p, q in zip(r, s)) for r, s in zip(a, z)]; h = ha(new, cell, 2)
    views.insert(2, dict(id='new', src=['io_lulc'], rows=new, classes=[dict(code='new', ka='აშენდა 2017 წლის შემდეგ', en='Built since 2017', color='#d2452e', ha=h[0]), dict(code='old', ka='უკვე აშენებული იყო', en='Already built', color='#b9b3a8', ha=h[1])])); print([(c['code'], c['ha']) for q in views for c in q['classes']])
    save('cover', dict(classes=[], grid=g, views=views, **note(K)))
    P = json.load(open(f'{SRC}/slope.json')); g, rows, cell = grid(P['grid'], P['data']); save('slope', dict(classes=[dict(code=c['code'], ka=c['ka'], en=c['en'], color=k, ha=h) for c, k, h in zip(P['classes'], SLOPE, ha(rows, cell, 5))], grid=dict(**g, rows=rows), src=P['src'], **note(P)))

if __name__ == '__main__': main()
