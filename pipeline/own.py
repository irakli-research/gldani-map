"""Writes the buildings of models.py that keep their footprint into the packed data, so that a new model needs no full rebuild (build.py does the same)."""
import gzip, json, sys
from pathlib import Path
import numpy as np
import shapely
from shapely.geometry import Polygon
from common import X0, Y0, pack, shapes
from models import ADDED, BLOCKS, COURTS, FLOORS, FRAMES, GONE, KIND, KNOWN, OWN, PLAY, RING, SHAPE, SITES, TOLD, block, court, entry, height, told, shore, storeys

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'public/data')

b = gzip.open(OUT / 'gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little')
G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off).copy() for k, t, off, ln in json.loads(b[4:4 + n])}; S = json.loads((OUT / 'gldani.json').read_text())
M = S['meta']; z = (np.cumsum(G['z'].reshape(M['ny'], M['nx']).astype(np.int64), 1) & 0xffff) * .01  # heights above the zero of the map, 10 m apart
def ground(p): x, y = np.clip((np.asarray(p)[:, 0] - X0) / 10, 0, M['nx'] - 1.001), np.clip((np.asarray(p)[:, 1] - Y0) / 10, 0, M['ny'] - 1.001); i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; return (z[j, i] * (1 - u) + z[j, i + 1] * u) * (1 - v) + (z[j + 1, i] * (1 - u) + z[j + 1, i + 1] * u) * v
B = json.loads((OUT / 'blocks.json').read_text())
for q in ADDED:  # at the end of the list, so that every other building keeps its number
    if q['id'] in G['b_osm']: continue
    g, r = ground(q['ring']), np.array(q['ring'])
    for k, v in dict(b_rings=1, b_base=round(g.min() * 10), b_top=round((g.min() + q['h']) * 10), b_floors=q['floors'], b_kind=q['kind'], b_md=q.get('md', 0), b_src=7, b_roof=0, b_osm=q['id'], b_num=S['num'].index(q.get('num', '')), b_st=S['st'].index(q.get('st', '|')), b_rel=0, b_rn=len(r), b_xy=np.rint(r * 10).astype(int).ravel()).items(): G[k] = np.concatenate([G[k], np.atleast_1d(v).astype(G[k].dtype)])
    B['z'] += '.'
for way, m in OWN.items():
    if m['form'] in SHAPE: continue
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_roof'][i] = 4; G['b_top'][i] = round((m['z'] + m['h']) * 10); G['b_floors'][i] = m['floors']; G['b_src'][i] = m.get('src', 4)
    S['models'][str(i)] = entry(m)
    if 'name' in m: S['bname'][str(i)] = m['name']
    print(way, i, m['form'])
S['poi'] = [q for q in S['poi'] if not (q[0] == 'playground' and any(np.hypot(q[1] - x, q[2] - y) < 3 for x, y in PLAY))]
first, start = (np.concatenate([[0], np.cumsum(G[k].astype(int))]) for k in ('b_rings', 'b_rn'))
for way, r in RING.items():
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); j = first[i]; assert G['b_rn'][j] == len(r), way  # the outer line only: a court inside stays as it is
    G['b_xy'][start[j] * 2:start[j + 1] * 2] = np.rint(np.array(r) * 10).astype(int).ravel()
for way in COURTS:
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); R = court(way); assert [int(n) for n in G['b_rn'][first[i]:first[i + 1]]] == [len(r) for r in R]
    for j, r in enumerate(R, first[i]): G['b_xy'][start[j] * 2:start[j + 1] * 2] = np.rint(np.array(r) * 10).astype(int).ravel()
ring, roads = shapes(G); inside = shapely.union_all([Polygon(r).buffer(.6) for r in [*RING.values(), *FRAMES, *(q['ring'] for q in ADDED)]] + [Polygon(o, [h]).buffer(.6) for o, h in map(court, COURTS)]); xy = G['t_xy'].reshape(-1, 2) * .1; keep = ~shapely.contains_xy(inside, xy[:, 0], xy[:, 1])  # no tree stands inside a house
G['t_xy'], G['t_h'], G['t_r'] = G['t_xy'].reshape(-1, 2)[keep].ravel(), G['t_h'][keep], G['t_r'][keep]; print('trees taken away', int((~keep).sum()))
for way, (F, H) in SITES.items(): i = int(np.flatnonzero(G['b_osm'] == way)[0]); g = ground(ring[i]).min(); G['b_kind'][i], G['b_floors'][i], G['b_src'][i], G['b_roof'][i], G['b_base'][i], G['b_top'][i] = 12, F, 7, 0, round(g * 10), round((g + H) * 10)
for way in GONE:
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); r = ring[i]; assert G['b_rings'][i] == 1; x, y = r.mean(0); j = first[i]; q = [(x - .1, y - .1), (x + .1, y - .1), (x + .1, y + .1), (x - .1, y + .1)]; G['b_xy'][start[j] * 2:start[j + 1] * 2] = np.rint(np.array(q[:3] + [(x + .1 - .2 * t / (len(r) - 3), y + .1) for t in range(1, len(r) - 2)]) * 10).astype(int).ravel()
    g = round(ground(r).min() * 10); G['b_kind'][i], G['b_floors'][i], G['b_roof'][i], G['b_base'][i], G['b_top'][i] = 0, 1, 0, g - 21, g - 20
new = lambda i: (TOLD.get(int(G['b_osm'][i]), {}).get('era') or B['b'].get(str(i), {}).get('era')) == 'post-Soviet'
if M.get('storey') != 3:  # once, see height() in models.py
    told_h = {w for w in FLOORS if storeys(w)[1]} | {q['id'] for q in ADDED}; n = 0
    for i in np.flatnonzero((G['b_kind'] == 1) & (G['b_roof'] != 4) & (G['b_floors'] > 4)):
        if int(G['b_osm'][i]) in told_h: continue
        F = int(G['b_floors'][i]); G['b_top'][i] += round((height(1, F, new(i)) - height(1, F, first=True)) * 10); n += 1
    M['storey'] = 3; print('blocks raised to storeys of three metres', n)
for way, F in BLOCKS.items():
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_top'][i] = round(int(G['b_top'][i]) + (0 if (G['b_kind'][i], G['b_floors'][i]) == (1, F) else height(1, F, new(i)) - height(int(G['b_kind'][i]), int(G['b_floors'][i]), new(i))) * 10)
    G['b_kind'][i], G['b_floors'][i], G['b_src'][i] = 1, F, 6 if way in KNOWN else 2; B['b'][str(i)] = {**B['b'].get(str(i), {}), **block(way, ring[i], roads)}
for way in FLOORS:
    (F, H), i = storeys(way), int(np.flatnonzero(G['b_osm'] == way)[0]); was = int(G['b_floors'][i]); G['b_top'][i] = int(G['b_base'][i]) + round(H * 10) if H else round(int(G['b_top'][i]) + (height(1, F, new(i)) - height(1, was, new(i))) * 10); G['b_floors'][i], G['b_src'][i] = F, 7
    q = B['b'].get(str(i), {}); n = q.get('flats_c') == 'estimated'
    if n: q['flats'] = round(q['flats'] * F / was)
    if q.get('people') and (n or not q.get('flats')): q['people'] = round(q['people'] * F / was / 10) * 10
for way in [*KIND, *SITES]:  # no housing block: nobody lives there and it has no stairs
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_kind'][i] = KIND.get(way, 12); q = B['b'].get(str(i), {})
    for k in ('series', 'series_c', 'flats', 'flats_c', 'people', 'stairs', 'stairs_c', 'doors', 'doors_c', 'gates'): q.pop(k, None)
area = np.array([abs(np.dot(r[:, 0], np.roll(r[:, 1], -1)) - np.dot(r[:, 1], np.roll(r[:, 0], -1))) / 2 for r in ring])
for k, m in enumerate(S['md']):
    a = G['b_md'] == k + 1; b_ = a & (G['b_kind'] == 1); fl = G['b_floors'][b_].astype(float)
    m.update(blocks=int(b_.sum()), floors=round(float(np.average(fl, weights=area[b_])), 1), top=int(fl.max()), far=round(float((area * G['b_floors'])[a].sum()) / m['ha'] / 1e4, 2))
S['meta']['height_src'] = {str(k): int(v) for k, v in zip(*np.unique(G['b_src'], return_counts=True))}
for l in S['lakes']:
    r = l['ring'] = shore(l['ka'], l['ring']); l['ha'] = round(abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, [*r[1:], r[0]]))) / 2e4, 1)
for way in TOLD: i = str(int(np.flatnonzero(G['b_osm'] == way)[0])); B['b'][i] = told(way, B['b'].get(i, {}))
# roofs of the small buildings: colour in fifteen bits plus one (0: by rule), form (roofs.txt)
G['b_tile'] = np.zeros(len(G['b_osm']), 'u2'); at = {int(w): i for i, w in enumerate(G['b_osm'])}
for l in [*(Path(__file__).parent / 'roofs.txt').read_text().splitlines(), *(f"{q['id']} {q['roof']} {q.get('form') or ('f' if Polygon(q['ring']).area < 70 else 'g')}" for q in ADDED if 'roof' in q)]:
    if l[0] == '#': continue
    way, colour, form = l.split(); i = at.get(int(way))
    if i is None or G['b_roof'][i] in (3, 4) or G['b_kind'][i] in (1, 4, 5, 12): continue
    r, g, b = (round(int(colour[k:k + 2], 16) / 255 * 31) for k in (0, 2, 4)); G['b_tile'][i] = 1 + r * 1024 + g * 32 + b
    if form in 'gshf': G['b_roof'][i] = {'g': 1, 'h': 2, 's': 5, 'f': 6}[form]
print('roofs read from the picture', int((G['b_tile'] > 0).sum()))
S['models'] = {i: m for i, m in S['models'].items() if G['b_roof'][int(i)] == 4}  # a building that is drawn by rule again loses its model
(OUT / 'blocks.json').write_text(json.dumps(B, ensure_ascii=False, separators=(',', ':')))
pack(OUT / 'gldani.bin.gz', G); (OUT / 'gldani.json').write_text(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
