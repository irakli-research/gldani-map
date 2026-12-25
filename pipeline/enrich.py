"""Folds the researched facts (gldani-data: buildings.json, transport.json) into public/data, keyed by the board's own indices."""
import gzip, json, os, sys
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
