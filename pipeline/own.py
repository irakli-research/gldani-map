"""Writes the buildings of models.py that keep their footprint into the packed data, so that a new model needs no full rebuild (build.py does the same)."""
import gzip, json, sys
from pathlib import Path
import numpy as np
from common import pack, shapes
from models import BLOCKS, FLOORS, KNOWN, OWN, PLAY, RING, SHAPE, TOLD, block, entry, height, told, shore, storeys

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'public/data')

b = gzip.open(OUT / 'gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little')
G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off).copy() for k, t, off, ln in json.loads(b[4:4 + n])}; S = json.loads((OUT / 'gldani.json').read_text())
for way, m in OWN.items():
    if m['form'] in SHAPE: continue
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_roof'][i] = 4; G['b_top'][i] = round((m['z'] + m['h']) * 10); G['b_floors'][i] = m['floors']; G['b_src'][i] = m.get('src', 4)
    S['models'][str(i)] = entry(m)
    if 'name' in m: S['bname'][str(i)] = m['name']
    print(way, i, m['form'])
S['poi'] = [q for q in S['poi'] if not (q[0] == 'playground' and any(np.hypot(q[1] - x, q[2] - y) < 3 for x, y in PLAY))]
first, start = (np.concatenate([[0], np.cumsum(G[k].astype(int))]) for k in ('b_rings', 'b_rn'))
for way, r in RING.items():
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); j = first[i]; assert G['b_rings'][i] == 1 and G['b_rn'][j] == len(r); G['b_xy'][start[j] * 2:start[j + 1] * 2] = np.rint(np.array(r) * 10).astype(int).ravel()
B = json.loads((OUT / 'blocks.json').read_text()); ring, roads = shapes(G)
for way, F in BLOCKS.items():
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_top'][i] = round(int(G['b_top'][i]) + (height(1, F) - height(int(G['b_kind'][i]), int(G['b_floors'][i]))) * 10)
    G['b_kind'][i], G['b_floors'][i], G['b_src'][i] = 1, F, 6 if way in KNOWN else 2; B['b'][str(i)] = {**B['b'].get(str(i), {}), **block(way, ring[i], roads)}
for way in FLOORS:
    (F, H), i = storeys(way), int(np.flatnonzero(G['b_osm'] == way)[0]); was = int(G['b_floors'][i]); G['b_top'][i] = int(G['b_base'][i]) + round(H * 10) if H else round(int(G['b_top'][i]) + (height(1, F) - height(1, was)) * 10); G['b_floors'][i], G['b_src'][i] = F, 7
    q = B['b'].get(str(i), {}); n = q.get('flats_c') == 'estimated'
    if n: q['flats'] = round(q['flats'] * F / was)
    if q.get('people') and (n or not q.get('flats')): q['people'] = round(q['people'] * F / was / 10) * 10
area = np.array([abs(np.dot(r[:, 0], np.roll(r[:, 1], -1)) - np.dot(r[:, 1], np.roll(r[:, 0], -1))) / 2 for r in ring])
for k, m in enumerate(S['md']):
    a = G['b_md'] == k + 1; b_ = a & (G['b_kind'] == 1); fl = G['b_floors'][b_].astype(float)
    m.update(blocks=int(b_.sum()), floors=round(float(np.average(fl, weights=area[b_])), 1), top=int(fl.max()), far=round(float((area * G['b_floors'])[a].sum()) / m['ha'] / 1e4, 2))
S['meta']['height_src'] = {str(k): int(v) for k, v in zip(*np.unique(G['b_src'], return_counts=True))}
for l in S['lakes']:
    r = l['ring'] = shore(l['ka'], l['ring']); l['ha'] = round(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, [*r[1:], r[0]]))) / 2e4, 1)
for way in TOLD: i = str(int(np.flatnonzero(G['b_osm'] == way)[0])); B['b'][i] = told(way, B['b'].get(i, {}))
(OUT / 'blocks.json').write_text(json.dumps(B, ensure_ascii=False, separators=(',', ':')))
pack(OUT / 'gldani.bin.gz', G); (OUT / 'gldani.json').write_text(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
