"""Folds the researched facts (gldani-data: buildings.json, transport.json) into public/data, keyed by the board's own indices."""
import gzip, json, os, re, sys
import numpy as np
from common import *
from models import BLOCKS, block, told
SRC = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data'); OUT = os.path.join(HERE, '..', 'public', 'data')
b = gzip.open(f'{OUT}/gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little'); G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
D = json.load(open(f'{SRC}/buildings.json')); B = D['buildings']; out = {}; r1 = lambda p: [round(float(v), 1) for v in to_board(*p)]
ring, roads = shapes(G)
for i, (o, rel) in enumerate(zip(G['b_osm'], G['b_rel'])):
    q = B.get(('r' if rel else 'w') + str(o))
    if not q: continue
    e = {k: q[k] for k in ('series', 'series_c', 'y0', 'y1', 'y_c', 'wall', 'wall_c', 'stairs', 'stairs_c', 'flats', 'flats_c', 'floors_c', 'doors_c', 'era', 'roof', 'colour', 'roof_colour', 'wall_osm', 'people', 'project', 'status') if k in q}
    if q.get('doors'): e['doors'] = [r1(p['at'] if isinstance(p, dict) else p) for p in q['doors']]
    if q.get('arches'): e['arches'] = [[*[r1(p) for p in a['line']], a.get('w', 4)] for a in q['arches']]
    if o in BLOCKS and not rel: e.update(block(int(o), ring[i], roads))
    e = told(int(o), e)
    if e: out[i] = e
series = {k: {q: v.get(q) for q in ('name', 'ka', 'floors', 'flats', 'architect', 'builder', 'structure', 'built', 'built_gldani', 'depth_m', 'stair_m', 'institute') if v.get(q)} for k, v in D['series'].items()}
json.dump(dict(series=series, b=out), open(f'{OUT}/blocks.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('blocks', len(out), os.path.getsize(f'{OUT}/blocks.json') // 1024, 'KB')
T = json.load(open(f'{SRC}/transport.json')); keep = ('from', 'to', 'model', 'models', 'model_c', 'fare', 'schedule', 'kind')
json.dump(dict(models=T['models'], routes={k: {q: v[q] for q in keep if q in v} for k, v in T['routes'].items()}, stops={k: {q: v[q] for q in ('shelter', 'board', 'bench') if q in v} for k, v in T['stops'].items() if v.get('in') and any(q in v for q in ('shelter', 'board', 'bench'))}, fares=T.get('fares'), metro=T.get('metro'), hours=T.get('hours')), open(f'{OUT}/transport.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('transport', os.path.getsize(f'{OUT}/transport.json') // 1024, 'KB')

# Places, district facts, photos and sources. Everything outside the frame (Mukhiani and the other neighbours) is left out.
from PIL import Image, ImageOps
S = json.load(open(f'{OUT}/gldani.json')); FR = S['frame']; MD = {'A': 'ა', 'IIIa': 'IIIა'}; MDS = [m['ka'] for m in S['md']]
def pip(r, x, y): return sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(r, r[1:] + r[:1])) % 2 == 1
def dump(name, o): p = f'{OUT}/{name}.json'; open(p, 'w').write(re.sub('მიკრო[ -]რაიონ', 'მიკრორაიონ', json.dumps(o, ensure_ascii=False, separators=(',', ':')))); print(name, os.path.getsize(p) // 1024, 'KB')
def name(k): return MD.get(k, k)
KA = {'177 Skola': '177-ე საჯარო სკოლა', 'Gimnaziis Servantesi Aia-GESS': 'სერვანტესის გიმნაზია აია-GESS'}  # names that the sources give only in Latin letters
idx = {('r' if rel else 'w') + str(o): i for i, (o, rel) in enumerate(zip(G['b_osm'], G['b_rel']))}
MOVED = {'n6259837785': (370.2, 689.3)}  # stands somewhere else than OpenStreetMap has it: the monument is in the middle of the traffic circle (photograph, satellite picture)
MOVED['n12445261489'] = (10.3, -887.4)  # the clinic for animals behind the painted wall by the footbridge over Vekua street, 7 m further from the street (photographs, 2024 and December 2026)
GONE = {'ov:bb910291-22da-4836-8867-38827c311961', 'ov:dabb80d3-4032-4da6-a546-8de3da386114', 'ov:0b1ae8ab-7702-43c7-ae7c-bfb41dd668d4'}  # business pages of places that OpenStreetMap already has: the trampoline hall and, twice, the swimming pool
GONE |= {'ov:a2f91a7a-5ef7-45d5-9b86-ec27edcac234', 'ov:249bb06b-9c67-43e7-a0d3-dd2c86402498', 'ov:1ef2ca61-4f97-44a0-9ec2-ccfc60cb0387'}  # only a business page put them at the Carrefour building; its front shows no such sign (photograph, November 2023)
GONE |= {'ov:c19b02d1-1941-43cc-99e3-d02ed99ce80c'}  # a business page of the amusement park, which OpenStreetMap already has
CALLED = {'w184340081': dict(ka='ვარდების რევოლუციის პარკი', en='Rose Revolution Park', also=['გლდანის პარკი', 'Gldani Park'])}  # the name cut into the sign over its gate (photograph of 2013); newer signs say Gldani Park
CALLED['n12445261489'] = dict(cat='vet', sub='veterinary', ka='ვეტ-ექსპრესი', en='Vet Express', addr='ილია ვეკუას ქუჩა 77', checked='2026-12-28')  # clinic and shop in one, as its signs and the number plate on its wall have it (photographs, December 2026)
MOVED['ov:6c669c33-c95f-45eb-b25b-1d3d33f23a6e'] = (6.1, -874.7)  # the restaurant in the red house beside that wall: its name board and the number plate 79 (street photographs of June 2024); its business page had number 70
CALLED['ov:6c669c33-c95f-45eb-b25b-1d3d33f23a6e'] = dict(addr='ილია ვეკუას ქუჩა 79', checked='2026-12-28')
MOVED['n12445261480'] = (1.7, -853)  # inside the white house north of it
CALLED['n12445261480'] = dict(ka='მაქსი', en='Maxi', checked='2024-06-18')  # shop for animals with a grooming salon, the board over its door (street photographs of June 2024)
CALLED['n12448648902'] = dict(en='Portal')  # the gas station by the padel courts: the sign on its roof in an aerial photograph of 2024 or later; OpenStreetMap still has the older name
GONE |= {'n12445261490'}  # the same clinic a second time, without a name
MORE = [dict(cat='sport', sub='sports_centre', ka='პადელ გლდანი', en='Padel Gldani', web='https://padelgldani.ge', hours='Mo-Su 08:00-02:00', addr='ილია ვეკუას ქუჩა 56', checked='2026-12-27', sport='padel', id='z:padel', x=263.6, y=461.5, src=['padel_site'], hs='padel_site', hc='2026-12-27')]  # not in the sources yet: from the club's own page
CLUB = {'padel_site': {'title': 'Padel Gldani, address, courts and hours, read 27 December 2026', 'url': 'https://padelgldani.ge/', 'licence': 'facts cited'}}
P = []
for q in json.load(open(f'{SRC}/places.json'))['places']:
    if q['id'] in GONE: continue
    x, y = MOVED.get(q['id']) or r1(q['at'])
    if not pip(FR, x, y): continue
    e = {k: q[k] for k in ('cat', 'sub', 'ka', 'en', 'web', 'fb', 'phone', 'hours', 'addr', 'operator', 'brand', 'wheelchair', 'level', 'cuisine', 'checked', 'grades', 'religion', 'denomination', 'sport') if q.get(k) not in (None, '')}
    if e.get('brand') in (e.get('ka'), e.get('en')): e.pop('brand', None)
    if e.get('en') in KA: e['ka'] = KA[e['en']]
    e.update(CALLED.get(q['id'], {})); e.update(id=q['id'], x=x, y=y); src = q.get('src') or []
    if src and src != ['osm']: e['src'] = src
    if q.get('pos_c'): e['pos_c'] = q['pos_c']
    if q.get('in'): e['in'] = q['in']                       # a shop in a shopping centre: the centre's id
    if q.get('hours') and q.get('hours_src', 'osm') != 'osm': e['hs'], e['hc'] = q['hours_src'], q['hours_checked']  # who says the hours, and when they were read
    m = name(q.get('md')) if q.get('md') else next((m['ka'] for m in S['md'] if pip(m['ring'], x, y)), None)
    if m: e['md'] = m
    P.append(e)
for q in MORE: m = next((m['ka'] for m in S['md'] if pip(m['ring'], q['x'], q['y'])), None); P.append({**q, **({'md': m} if m else {})})
dump('places', dict(p=P))
def reword(o):  # neutral wording for what open sources do not give
    if isinstance(o, dict): return {k: reword(v) for k, v in o.items()}
    if isinstance(o, list): return [reword(v) for v in o]
    if not isinstance(o, str): return o
    for a, b in (('რაიონების რიცხვები გამოქვეყნებულ მასალაში ვერ ვიპოვე', 'რაიონების რიცხვები ღია წყაროებში ჯერ არ ჩანს'), ('ზუსტი ადგილი გამოქვეყნებული ვერ ვიპოვე', 'ზუსტი ადგილი ღია წყაროებში ჯერ არ ჩანს'), ('exact place not found', 'the exact place is not in open sources yet'), (' (already used by the app)', '')): o = o.replace(a, b)
    return o
D2 = reword(json.load(open(f'{SRC}/district.json'))); D2['microdistricts'] = {name(k): v for k, v in D2['microdistricts'].items()}
for q in D2['projects']:
    if q.get('at'): q['x'], q['y'] = r1(q.pop('at'))
    q['b'] = [idx[k] for k in q.pop('buildings', []) if k in idx]
D2['projects'] = [q for q in D2['projects'] if 'x' not in q or pip(FR, q['x'], q['y'])]
for v in D2['microdistricts'].values(): v.pop('at', None)
for t in D2['timeline']:
    if t.get('md'): t['md'] = [name(k) for k in t['md']]
dump('district', D2)
PH = json.load(open(next(p for p in (f'{SRC}/photos.json', f'{SRC}/photos/photos.json') if os.path.exists(p))))['photos']; keep = []; os.makedirs(f'{OUT}/../photos', exist_ok=True)
for q in PH:
    if any(w in (q.get('ka') or '') for w in ('მუხიან', 'ზღვისუბ', 'გლდანულა')): continue
    if q.get('at'):
        q['x'], q['y'] = r1(q.pop('at'))
        if not pip(FR, q['x'], q['y']): q.pop('x'); q.pop('y')
    if q.get('file'):
        im = ImageOps.exif_transpose(Image.open(f"{SRC}/{q['file']}")).convert('RGB'); im.thumbnail((1280, 1280)); q['file'] = os.path.basename(q['file']).replace('.jpg', '.webp'); im.save(f"{OUT}/../photos/{q['file']}", quality=74, method=6); q['size'] = im.size
    q.pop('original', None); q['b'] = [idx[k] for k in q.pop('buildings', []) if k in idx]; keep.append(q)
AIR = {'emery_air': {'title': 'James Emery, two photographs of Gldani out of an aeroplane, 4 May 2013 (heights of blocks compared, wall colours of the blocks that no street photograph shows, colours of schools and large roofs)', 'url': 'https://www.flickr.com/photos/emeryjl/8848919545', 'licence': 'CC BY 2.0', 'attribution': 'James Emery, CC BY 2.0'}}
BARK = {'bark': {'title': 'BigSoundBank, barking dogs (sounds 0916 and 2954), Joseph Sardin', 'url': 'https://bigsoundbank.com/barking-dog-s0916.html', 'licence': 'CC0 1.0', 'attribution': 'Joseph Sardin, BigSoundBank.com'}, 'meow': {'title': 'BigSoundBank, cats (sounds 0436, 0494, 0817, 1473, 1881, 1885, 1886, 1887, 1889, 1890 and 1901), Joseph Sardin', 'url': 'https://bigsoundbank.com/meow-cat-1-s1889.html', 'licence': 'CC0 1.0', 'attribution': 'Joseph Sardin, BigSoundBank.com'}}
dump('photos', keep); dump('sources', {k: v for k, v in reword(json.load(open(f'{SRC}/sources.json'))).items() if k != 'user_photos'} | BARK | CLUB | AIR)
def ring(o): return [r1(q) for q in (o[:-1] if len(o) > 2 and o[0] == o[-1] else o)]
# What is being built, and where the city plan leaves room for more
import layers
CO = reword(json.load(open(f'{SRC}/construction.json'))); need = {k for q in CO['projects'] for k in q.get('buildings') or [] if k not in idx}; RAW_ = {}
for e in json.load(open(f'{SRC}/raw/osm.json'))['elements'] if need else []:
    if f"w{e['id']}" in need and e['type'] == 'way' and e.get('geometry'): RAW_[f"w{e['id']}"] = [[p['lon'], p['lat']] for p in e['geometry']]
CP = []; AR = []; SE = []; clean = lambda q: {k: v for k, v in q.items() if v not in (None, '', [], {})}
for q in CO['projects']:
    at = q.pop('at', None); q['out'] = bool(at) and not pip(FR, *r1(at))  # outside the frame a project is only a mark; without a place it is only in the list
    if at: q['x'], q['y'] = r1(at)
    if not at or q['out']:
        for k in ('outline', 'parts', 'buildings'): q.pop(k, None)
    q['apps'] = [[a.get('no'), a['date'], *re.fullmatch('(.)(P|B|PB)(.)', a['code']).groups()] for a in sorted(q.pop('applications', None) or [], key=lambda a: a['date'], reverse=True)]
    q['ka'], q['en'] = q.pop('name_ka', None) or q.get('name_en'), q.pop('name_en', None); W = q.pop('buildings', None) or []; q['b'] = [idx[k] for k in W if k in idx]; miss = [k for k in W if k not in idx and k in RAW_]
    if q.get('outline'): q['ring'] = ring(q.pop('outline'))
    P = [(p['ring'], p.get('floors') or q.get('floors')) for p in q.pop('parts', None) or []] + [(RAW_[k], None) for k in miss]; n = q.get('blocks') or []
    if len(n) == len(P) and all(m.get('flats') for m in n):  # which block is which is not published: the one with more flats on a floor gets the larger footprint
        for (g, _), m in zip(sorted(P, key=lambda p: -Polygon([to_board(*c) for c in p[0]]).area), sorted(n, key=lambda m: -m['flats'] / m['floors'])): P[[p[0] for p in P].index(g)] = (g, m['floors'])
        q['order_c'] = 'guess'
    q['parts'] = [clean(dict(ring=ring(g), floors=f)) for g, f in P]
    for k in ('in_frame', 'osm', 'zones', 'next_phase_area', 'plot_c', 'permit_app', 'permit_match', 'last_step_ka', 'last_step_en', 'work_near', 'cls'): q.pop(k, None)
    CP.append(clean(q))
def area(kind, q, i=0):
    """The part of a planning area that lies in the frame; whole says how much of it that is"""
    g = Polygon([to_board(*p) for p in q['outline']]).buffer(0); c = g.intersection(BOARD); c = [p for p in getattr(c, 'geoms', [c]) if p.geom_type == 'Polygon' and p.area > 400]
    if not c or (kind == 'room' and not BOARD.contains(g.centroid)): return
    c = max(c, key=lambda p: p.area); at = c.representative_point(); AR.append(clean(dict(id=q.get('id') or kind, kind=kind, x=round(at.x, 1), y=round(at.y, 1), ring=[[round(v, 1) for v in p] for p in c.simplify(.8).exterior.coords[:-1]], area_m2=q.get('area_m2') or round(g.area), inside=round(c.area / g.area, 2), **{k: q.get(k) for k in ('zone', 'k2', 'max_floor_area_m2', 'hazard_share', 'ka', 'en', 'note_ka', 'note_en', 'src')})))
for kind, L in (('room', CO['room']), ('reserve', CO['reserve']), ('next', CO['next_phase']), ('centre', [CO['centre']])):
    for q in L: area(kind, q)
for q in CO['detections']:
    x, y = r1(q['at'])
    if pip(FR, x, y): SE.append(clean(dict(id=q['id'], x=x, y=y, area_m2=q['area_m2'], year=q['seen'], tall='tall' in q['kind'], zone=q.get('zone'), blocks=q.get('blocks_allowed'), hazard_share=q.get('hazard_share'), src=q.get('src'))))
Z = layers.zones(); dump('construction', dict(updated=CO['meta']['updated'], projects=CP, areas=AR, seen=SE, zones=Z, limits_ka=CO['meta']['limits_ka'], limits_en=CO['meta']['limits_en'])); print(len(CP), 'projects', len(AR), 'areas', len(SE), 'seen')
# The plan zone of every building, one letter each
import math
from shapely import affinity
from shapely.geometry import Point, box
from shapely.ops import nearest_points, unary_union
from shapely.strtree import STRtree
ZF = json.load(open(f'{SRC}/zoning.geojson'))['features']; ZP = [layers.board(layers.shape(f['geometry'])) for f in ZF]; ZT = STRtree(ZP); K = list(Z); zc = []; XY = G['b_xy'].reshape(-1, 2) / 10; RN, BR = G['b_rn'].astype(int), G['b_rings'].astype(int); r = k = 0
for i in range(len(G['b_osm'])):
    m = RN[r]; h = ZT.query(Polygon(XY[k:k + m]).buffer(0).representative_point(), 'within'); k += RN[r:r + BR[i]].sum(); r += BR[i]; zc.append(chr(97 + K.index(ZF[h[0]]['properties']['code'])) if len(h) else '.')
BL = json.load(open(f'{OUT}/blocks.json')); BL['zones'], BL['z'] = K, ''.join(zc); json.dump(BL, open(f'{OUT}/blocks.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('zone known for', sum(c != '.' for c in zc), 'of', len(zc)); layers.main()
GJ = json.load(open(f'{SRC}/street_objects.geojson'))['features']; K = []
for f in GJ:
    if f['properties']['layer'] == 'kiosk': c = f['geometry']['coordinates']; c = c if f['geometry']['type'] == 'Point' else np.mean(c[0][:-1], 0); K.append(r1(c)) if pip(FR, *r1(c)) and f['geometry']['type'] == 'Point' else None
# A kiosk stands on the pavement: nearest place clear of asphalt, buildings and trees, with its window towards the road
sb = gzip.open(f'{OUT}/streets.bin.gz').read(); sn = int.from_bytes(sb[:4], 'little'); SB = {k: np.frombuffer(sb, '<' + t, ln, 4 + sn + off) for k, t, off, ln in json.loads(sb[4:4 + sn])}; SN = json.load(open(f'{OUT}/streets.json'))['surf']; sxy = lambda k: SB[k].reshape(-1, 2) / 16 + (X0, Y0)
def kiosk(p):
    near = box(p[0] - 30, p[1] - 30, p[0] + 30, p[1] + 30); hard = []; r = v = 0; xy = sxy('s_xy')
    for c, n in zip(SB['s_c'], SB['s_r'].astype(int)):
        rn = SB['s_rn'][r:r + n].astype(int); q = [xy[v + a:v + a + m] for a, m in zip(np.r_[0, np.cumsum(rn)[:-1]], rn)]; r += n; v += rn.sum()
        if SN[c] in ('road', 'buslane', 'parking', 'service', 'cycle') and (q[0].min(0) < np.array(p) + 30).all() and (q[0].max(0) > np.array(p) - 30).all(): hard.append(Polygon(q[0], q[1:]).buffer(0).intersection(near))
    hard = unary_union(hard); k = i = 0; built = []
    for b in range(len(G['b_rings'])):
        m = RN[k]; o = XY[i:i + m]; i += RN[k:k + BR[b]].sum(); k += BR[b]
        if abs(o.mean(0) - p).max() < 60: built.append(Polygon(o).buffer(.5))
    built = unary_union(built); tree = sxy('v_xy'); tree = [Point(t).buffer(.35) for t in tree[np.abs(tree - p).max(1) < 14]]; stop = unary_union([built, *tree]); best = None
    for dx, dy in sorted(((a / 2, b / 2) for a in range(-20, 21) for b in range(-20, 21)), key=lambda d: d[0] ** 2 + d[1] ** 2):
        c = Point(p[0] + dx, p[1] + dy)
        if hard.contains(c): continue
        e = nearest_points(hard, c)[0]; a = math.atan2(e.y - c.y, e.x - c.x); f = affinity.translate(affinity.rotate(box(-1.6, -2, 2.4, 2), a, (0, 0), use_radians=True), c.x, c.y)
        if not f.intersects(hard) and not f.intersects(stop): best = [round(c.x, 1), round(c.y, 1), round(a, 2)]; break
    return best
K = [q for q in map(kiosk, K) if q]; print(len(K), 'kiosks', K)
dump('objects', dict(kiosk=K))
import city, heritage, playgrounds; city.add(); heritage.add(); playgrounds.add()
