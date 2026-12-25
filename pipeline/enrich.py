"""Folds the researched facts (gldani-data: buildings.json, transport.json) into public/data, keyed by the board's own indices."""
import gzip, json, os, re, sys
import numpy as np
from common import *
SRC = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data'); OUT = os.path.join(HERE, '..', 'public', 'data')
b = gzip.open(f'{OUT}/gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little'); G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
D = json.load(open(f'{SRC}/buildings.json')); B = D['buildings']; out = {}; r1 = lambda p: [round(float(v), 1) for v in to_board(*p)]
for i, (o, rel) in enumerate(zip(G['b_osm'], G['b_rel'])):
    q = B.get(('r' if rel else 'w') + str(o))
    if not q: continue
    e = {k: q[k] for k in ('series', 'series_c', 'y0', 'y1', 'y_c', 'wall', 'wall_c', 'stairs', 'stairs_c', 'flats', 'flats_c', 'floors_c', 'doors_c', 'era', 'roof', 'colour', 'roof_colour', 'wall_osm') if k in q}
    if q.get('doors'): e['doors'] = [r1(p['at'] if isinstance(p, dict) else p) for p in q['doors']]
    if q.get('arches'): e['arches'] = [[*[r1(p) for p in a['line']], a.get('w', 4)] for a in q['arches']]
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
P = []
for q in json.load(open(f'{SRC}/places.json'))['places']:
    x, y = r1(q['at'])
    if not pip(FR, x, y): continue
    e = {k: q[k] for k in ('cat', 'sub', 'ka', 'en', 'web', 'fb', 'phone', 'hours', 'addr', 'operator', 'brand', 'wheelchair', 'level', 'cuisine', 'checked', 'grades', 'religion', 'denomination', 'sport') if q.get(k) not in (None, '')}
    if e.get('brand') in (e.get('ka'), e.get('en')): e.pop('brand', None)
    if e.get('en') in KA: e['ka'] = KA[e['en']]
    e.update(id=q['id'], x=x, y=y); src = q.get('src') or []
    if src and src != ['osm']: e['src'] = src
    if q.get('pos_c'): e['pos_c'] = q['pos_c']
    m = name(q.get('md')) if q.get('md') else next((m['ka'] for m in S['md'] if pip(m['ring'], x, y)), None)
    if m: e['md'] = m
    P.append(e)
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
dump('photos', keep); dump('sources', {k: v for k, v in reword(json.load(open(f'{SRC}/sources.json'))).items() if k != 'user_photos'})
def ring(o): return [r1(q) for q in (o[:-1] if len(o) > 2 and o[0] == o[-1] else o)]
CF = f'{SRC}/construction.json'; CP = []
for q in reword(json.load(open(CF)))['projects'] if os.path.exists(CF) else []:
    if not q.get('at'): continue
    q['x'], q['y'] = r1(q.pop('at')); q['ka'], q['en'] = q.pop('name_ka', None) or q.get('name_en'), q.pop('name_en', None); q['b'] = [idx[k] for k in q.pop('buildings', None) or [] if k in idx]
    if not pip(FR, q['x'], q['y']): continue
    if q.get('outline'): q['ring'] = ring(q.pop('outline'))
    CP.append({k: v for k, v in q.items() if v not in (None, '', [])})
dump('construction', dict(projects=CP))
GJ = json.load(open(f'{SRC}/street_objects.geojson'))['features']; K = []
for f in GJ:
    if f['properties']['layer'] == 'kiosk': c = f['geometry']['coordinates']; c = c if f['geometry']['type'] == 'Point' else np.mean(c[0][:-1], 0); K.append(r1(c)) if pip(FR, *r1(c)) and f['geometry']['type'] == 'Point' else None
dump('objects', dict(kiosk=K))
