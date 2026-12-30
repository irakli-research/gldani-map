"""Adds the buildings of the frame's south-eastern edge to the packed data: City Mall, the glass building and everything else by the metro that
OpenStreetMap counts to the neighbouring quarter, so that build.py had left it out (it no longer does). They go to the end of the list, so that every other
building keeps its number. Needs raw/all.json and raw/globfp.pkl (fetch.py osm heights); run again it changes nothing. Then own.py, streets.py, traffic.py, parked.mjs, walks.py."""
import gzip, json, re, sys
from pathlib import Path
from shapely.geometry import Point, Polygon
from shapely.prepared import prep
from shapely.strtree import STRtree
from common import *
import heights as H
from models import EDGE, height

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'public/data')
b = gzip.open(OUT / 'gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little')
G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off).copy() for k, t, off, ln in json.loads(b[4:4 + n])}; S = json.loads((OUT / 'gldani.json').read_text()); M = S['meta']
z = (np.cumsum(G['z'].reshape(M['ny'], M['nx']).astype(np.int64), 1) & 0xffff) * .01  # heights above the zero of the map, 10 m apart
def ground(p): x, y = np.clip((np.asarray(p)[:, 0] - X0) / 10, 0, M['nx'] - 1.001), np.clip((np.asarray(p)[:, 1] - Y0) / 10, 0, M['ny'] - 1.001); i, j = x.astype(int), y.astype(int); u, v = x - i, y - j; return (z[j, i] * (1 - u) + z[j, i + 1] * u) * (1 - v) + (z[j + 1, i] * (1 - u) + z[j + 1, i + 1] * u) * v

bp, have, A = prep(BOARD), set(G['b_osm'].tolist()), []
for e in load('all')['elements']:
    if 'building' not in e['tags'] or e['tags']['building'] in ('no', 'ruins') or 'geometry' not in e: continue
    p = poly(e)
    if p.is_empty or p.geom_type != 'Polygon' or p.area < 7 or not bp.contains(p.centroid): continue
    if not bp.contains(p) and e['id'] not in EDGE: p = max(parts(p.intersection(BOARD)), key=lambda q: q.area)
    A.append((e, p.simplify(.35 if p.area < 400 else .5)))
lv, est, F, _ = H.estimate([e['tags'] for e, _ in A], [p for _, p in A]); new = [i for i, (e, _) in enumerate(A) if e['id'] not in have]; key = lambda L, s: L.index(s) if s in L else L.append(s) or len(L) - 1
add = {k: [] for k in G if k.startswith('b_')}; first = len(G['b_osm'])
for i in new:
    (e, p), t = A[i], A[i][0]['tags']; k = kind(t, p, False); L, src = (lv[i], 1) if lv[i] == lv[i] else (est[i], 2)
    if k == 0 and p.area > 180 and L >= 5: k = 1
    if src == 2 and k in (3, 13, 11): L, src = 1, 3
    elif src == 2 and k == 2: L = min(max(L, 1), 3)
    elif src == 2 and k in (0, 7, 8, 12) and np.isnan(F[i, 0]): L, src = 1 if p.area < 150 else 2, 3
    if e['id'] in EDGE: k, L, src = [{'kind': k, 'floors': L, 'src': src, **EDGE[e['id']]}[q] for q in ('kind', 'floors', 'src')]
    r = np.array(p.exterior.coords)[:-1]; q = quad(p) if k == 2 else None; r = r if q is None else q; s = np.hypot(*np.diff(np.r_[r, r[:1]], axis=0).T); roof = 0 if q is None else 2 if max(s[0] + s[2], s[1] + s[3]) / min(s[0] + s[2], s[1] + s[3]) < 1.45 else 1
    if np.dot(r[:, 0], np.roll(r[:, 1], -1)) < np.dot(np.roll(r[:, 0], -1), r[:, 1]): r = r[::-1]
    g = ground(r); h = EDGE.get(e['id'], {}).get('h') or height(k, L, first=True); st = t.get('addr:place') or t.get('addr:street') or ''; en = t.get('addr:place:en') or t.get('addr:street:en') or ''
    for c, v in dict(b_rings=1, b_base=round(g.min() * 10), b_top=round((g.mean() + h) * 10), b_floors=int(L), b_kind=k, b_md=0, b_src=src, b_roof=roof, b_osm=e['id'], b_num=key(S['num'], t.get('addr:housenumber', '')[:12]), b_st=key(S['st'], st + '|' + en), b_rel=0, b_rn=len(r)).items(): add[c].append(v)
    add['b_xy'].extend(np.round(r * 10).ravel()); name = [t.get('name:ka') or t['name'], t.get('name:en', '')] if 'name' in t else EDGE.get(e['id'], {}).get('name')
    if name: S['bname'][str(first + len(add['b_osm']) - 1)] = name
for k, v in add.items(): G[k] = np.concatenate([G[k], np.array(v, G[k].dtype)])
# trees that would stand inside them
T = STRtree([A[i][1].buffer(.6) for i in new]); xy = G['t_xy'].reshape(-1, 2) * .1; print('trees', len(xy), 'at', xy.min(0), xy.max(0))
if new: hit = np.unique(T.query([Point(q) for q in xy], 'within')[0]); keep = np.setdiff1d(np.arange(len(xy)), hit); print('trees taken away', len(hit)); G['t_xy'], G['t_h'], G['t_r'] = G['t_xy'].reshape(-1, 2)[keep].ravel(), G['t_h'][keep], G['t_r'][keep]
B = json.loads((OUT / 'blocks.json').read_text()); B['b'].update({str(i): EDGE[w]['info'] for i, w in enumerate(G['b_osm'].tolist()) if 'info' in EDGE.get(w, {})})
if len(B['z']) < len(G['b_osm']):  # the plan zone of the new ones, one letter each, as in enrich.py
    import layers
    Z = json.loads((Path(layers.SRC) / 'zoning.geojson').read_text())['features']; ZP = [layers.board(layers.shape(f['geometry'])) for f in Z]; T = STRtree(ZP); ring, _ = shapes(G)
    for r in ring[len(B['z']):]: h = T.query(Polygon(r).buffer(0).representative_point(), 'within'); B['z'] += chr(97 + B['zones'].index(Z[h[0]]['properties']['code'])) if len(h) else '.'
(OUT / 'blocks.json').write_text(json.dumps(B, ensure_ascii=False, separators=(',', ':')))
S['meta']['height_src'] = {str(k): int(v) for k, v in zip(*np.unique(G['b_src'], return_counts=True))}
print('buildings', first, '+', len(new), 'kinds', dict(zip(*np.unique(add['b_kind'], return_counts=True))) if new else '')
pack(OUT / 'gldani.bin.gz', G); (OUT / 'gldani.json').write_text(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
