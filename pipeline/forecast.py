"""How many people the unfinished blocks will bring, what schools they will need, and where one more square would serve the most families: public/data/forecast.json.

People of a site
  flats: as the developer or a sales page tells them; else the floor area (footprint x floors, or as told) divided by GROSS, the floor area behind one flat, measured on finished and announced blocks of Gldani.
  people: floor area / PER_HEAD. PER_HEAD is what Tbilisi really gained: floor area of residential buildings finished in 2015-2024 by the increase of its people between the censuses of 2014 and 2024.
  It has empty flats, flats that only change hands and flats let to newcomers in it. low: the worst years (2015-2018); high: every flat lived in as in the Tbilisi blocks of 2006-2014.
  A site whose floors nobody tells gets those of the new blocks around (quarter, middle, three quarters). A site of which not even the footprint is known is named, and counted with nothing.
Schools
  Pupils and first-grade places on 11 December 2026 for all 47 public schools of Gldani and Nadzaladevi; the rates per 100 people come from the same schools and the census of the two districts.
  A site belongs to the public school that is nearest on foot. No school publishes how many pupils it could take, so a school is called full only where the ministry shows no first-grade place left.
The next square
  From every home farther than NEAR metres on foot from a playground the ground is searched backwards; the open spot reached by the most families comes first, its families are taken off, and so on.
  Only OPEN ground counts: every open place that at least 350 families would gain was looked at on satellite pictures of 2023 and 2026, those with a building, a garden, garages, trees or a square of their own are left out. Who owns the ground is not known.
A new school
  The same search from homes farther than FAR metres on foot from a public school. It gives a neighbourhood, not a plot: how much open ground there is round it is told as well.
Kindergartens and buses
  The city's average, by people. No list says how many places a kindergarten has free or how full a bus is, so only what is added can be told.

Run after reach.py: python3 pipeline/forecast.py. tests/forecast.test.js tells when the data are old."""
import json, math, os, sys
import numpy as np
from numba import njit
from scipy.ndimage import distance_transform_edt, uniform_filter
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union
from common import to_board
import reach
from reach import DATA, OUT, STEPS, load, pull, save

# ---- how much floor there is behind a flat: footprint (m2), floors and flats of blocks whose flats are told by the developer
KNOWN = {'gldani_inn': [(1166, 28, 264), (1531, 34, 450), (1294, 23, 247), (1090, 9, 77)], 'passage_gldani': [(2836, 12, 304)], 'solum_gldani_1': [(664, 11, 100)]}
# ---- Tbilisi: finished residential floor area (Geostat, by type, m2) and people (censuses; 1 January, thousands)
DONE = {2015: 630664, 2016: 1325055, 2017: 1028302, 2018: 1008299, 2019: 1229739, 2020: 585423, 2021: 569119, 2022: 1672884, 2023: 2125848, 2024: 1950169, 2025: 1768848}
CENSUS = (1108717, 1331485); JAN = {2015: 1115700, 2019: 1177900, 2026: 1369400}
FULL = 33440 / 10831          # people per flat in Tbilisi blocks of 2006-2014, census of 2014: occupied flats only
FLOORS = (9, 12, 16)          # new blocks of Gldani since 2010 whose floors are known: quarter, middle, three quarters
PEOPLE2 = 209477 + 168728     # Gldani and Nadzaladevi, census of 2024: the schools are listed for the two together
KINDER = 60000 / 1335700      # children in the public kindergartens of Tbilisi by its people, 2025
RIDES = 437012 / .40 / 1266300; PEAK = .10; BUS = 97      # boardings a day by a person of Tbilisi (metro 2023, its share of all riders), share of the busiest hour (our assumption), riders in a full bus of 12 m
KIDS = 60000 / 190            # children in an average public kindergarten of Tbilisi
NEAR, SQUARES = 300, 8
FAR, AREAS = 800, 3           # ten minutes on foot
OPEN = [(-640, -832, 20), (-689, -676, 12), (-671, -767, 12), (598, -367, 14), (878, -290, 16), (897, -269, 8), (649, -222, 14), (-315, 518, 10), (714, 1046, 8), (634, 1051, 16), (1011, -213, 6), (-198, 545, 14), (-385, -799, 10)]   # x, y, metres round it

# ---- the sites. flats: told; area: floor area told; b: (footprint, floors) of its blocks, floors None when nobody tells them
SITES = {
    'gldani_inn': dict(flats=1038, src=['inn']), 'unity_mukhiani': dict(flats=531, src=['geoln']), 'm2_gobronidze': dict(flats=345, src=['m2_gobronidze']), 'gldani_by_index': dict(flats=184, src=['geoln']), 'verda_mukhiani': dict(flats=77, src=['ld_verda']),
    'archi_akhmeteli': dict(area=70000, src=['qeng']), 'solum_gldani_2': dict(area=5322.5, src=['solum2']),
    'city_center_gldani': dict(b=[(928, 10), (1224, 10), (1076, 10), (1076, 10)], guess='two', src=['loft_cc']),   # two of the four blocks are drawn on the map, the others are taken to be alike
    'crown_gldani': dict(b=[(1070, 7)]), 'mukhiani_se': dict(b=[(2682, 17)]), 'nozadze_3': dict(b=[(1469, 12), (603, 14), (611, 14)]), 'kerchi_n': dict(b=[(825, 11)]), 'md_a_n': dict(b=[(1224, 12)]), 'khergiani': dict(b=[(1162, 9), (630, 14)]),
    'khizanishvili': dict(b=[(663, 11)]), 'bochorishvili': dict(b=[(1758, 13)]), 'razmadze': dict(b=[(1156, 11)]), 'mirakishvili': dict(b=[(1045, 10)]), 'shulenburg': dict(b=[(471, 8)]), 'vekua_129': dict(b=[(446, 7)]), 'shengelia_3': dict(b=[(428, 13), (778, 10)]),
    'oni_3': dict(b=[(426, None)]), 'akhmeteli_e': dict(b=[(766, None)]), 'khevdzmari_e': dict(b=[(703, None)]), 'mukhiani_s': dict(b=[(1098, None), (935, None)]),
    'corner_gldani': None, 'khergiani_s': None, 'village': None, 'vartagava': None}  # how large they are, or whether they are homes at all, is not known

SRC = {
    'geostat_done': dict(title='Completed construction objects by type, Tbilisi, 2015 to 2025 (Geostat)', url='https://www.geostat.ge/en/modules/categories/621/information-about-permissions-granted-for-construction-and-completed-objects', licence='free use with the source named', attribution='National Statistics Office of Georgia (Geostat)'),
    'schools_places': dict(title='aimshobeli.ge: pupils and free places of the public schools, read on 11 December 2026', url='https://aimshobeli.ge/ka/education/districts/gldani-nadzaladevi', licence='facts cited'),
    'geoln': dict(title='Geoln: flats and floors of Unity Mukhiani and Gldani by Index', url='https://geoln.com/ru/georgia/tbilisi/unity-mukhiani', licence='facts cited'),
    'bm_kinder': dict(title='What has been done to develop Tbilisi kindergartens, City Hall report (BMG)', url='https://bm.ge/en/news/what-has-been-done-to-develop-tbilisi-kindergartens-city-hall-report', licence='facts cited'),
    'aiib_metro': dict(title='Tbilisi Metro Modernization Project, riders of the metro in 2023 (AIIB)', url='https://www.aiib.org/en/projects/details/2024/_download/Georgia/AIIB-APD-Final-P000889-Tbilisi-Metro-Modernization-Project.pdf', licence='facts cited'),
    'myc_tbilisi': dict(title='Tbilisi factsheet 2026 (MobiliseYourCity)', url='https://www.mobiliseyourcity.net/sites/default/files/2026-06/MobiliseYourCity_Factsheet%202026_TBILISI%20%28GEORGIA%29.pdf', licence='facts cited')}

def sources(): o = load('sources'); o.update(SRC); save('sources', o)

@njit(cache=True)
def walk(cost, seeds, far, S, D, M, F, seen):
    """Cheapest ways from the seeds (cell, metres) out to `far` metres: spread() of reach.py that also counts the metres. Fills D, M, F and returns the cells it came to"""
    h, w = cost.shape; C = cost.ravel(); cap = 1 << 18; K = np.empty(cap, np.float32); V = np.empty(cap, np.int32); m = 0; n = 0
    for t in range(len(seeds)):
        c = int(seeds[t, 0]); D[c] = seeds[t, 1]; M[c] = seeds[t, 1]; F[c] = -1; seen[n] = c; n += 1; K[m] = D[c]; V[m] = c; m += 1
    while m:
        d = K[0]; c = V[0]; m -= 1; K[0] = K[m]; V[0] = V[m]; i = 0
        while True:
            l = 2 * i + 1
            if l >= m: break
            if l + 1 < m and K[l + 1] < K[l]: l += 1
            if K[l] >= K[i]: break
            K[i], K[l] = K[l], K[i]; V[i], V[l] = V[l], V[i]; i = l
        if d > D[c]: continue
        y, x = c // w, c % w
        for s in range(16):
            u, v = x + int(S[s, 0]), y + int(S[s, 1])
            if u < 1 or v < 1 or u >= w - 1 or v >= h - 1: continue
            q = v * w + u; a, b = C[(y + int(S[s, 4])) * w + x + int(S[s, 3])], C[(y + int(S[s, 6])) * w + x + int(S[s, 5])]
            if C[q] <= 0 or a <= 0 or b <= 0: continue                       # on open ground only: what is one's own ground is no way through
            e = d + S[s, 2] * (abs(C[c]) + C[q] + a + b) * .25; g = M[c] + S[s, 2]
            if g > far or e >= D[q] - 1e-4: continue
            if D[q] == np.inf: seen[n] = q; n += 1
            D[q] = e; M[q] = g; F[q] = c
            if m >= cap: K = np.append(K, np.empty(cap, np.float32)); V = np.append(V, np.empty(cap, np.int32)); cap *= 2
            i = m; m += 1; K[i] = e; V[i] = q
            while i and K[(i - 1) >> 1] > K[i]: p = (i - 1) >> 1; K[i], K[p] = K[p], K[i]; V[i], V[p] = V[p], V[i]; i = p
    return seen[:n].copy()

def rates():
    """Every number the forecast rests on, worked out from the tables above"""
    each = {k: sum(a * f for a, f, _ in v) / sum(n for *_, n in v) for k, v in KNOWN.items()}; gross = sum(a * f for v in KNOWN.values() for a, f, _ in v) / sum(n for v in KNOWN.values() for *_, n in v)
    ten = sum(DONE[y] for y in range(2015, 2025)) / (CENSUS[1] - CENSUS[0]); slow = sum(DONE[y] for y in range(2015, 2019)) / (JAN[2019] - JAN[2015]); fast = sum(DONE[y] for y in range(2019, 2026)) / (JAN[2026] - JAN[2019])
    # a flat rule made without a complex, tried on that complex
    test = []
    for k, v in KNOWN.items():
        o = [q for j, p in KNOWN.items() if j != k for q in p]; g = sum(a * f for a, f, _ in o) / sum(n for *_, n in o); test.append(dict(id=k, told=sum(n for *_, n in v), found=round(sum(a * f for a, f, _ in v) / g)))
    return dict(gross=gross, lean=min(each.values()), wide=max(each.values()), head=ten, slow=slow, fast=fast, full=FULL, test=test)
def people(s, r):
    """Flats and people of a site: low, likely, high"""
    if s.get('flats'): a = s['flats'] * r['gross']; f = (s['flats'],) * 3; return f, (a / r['slow'], a / r['head'], s['flats'] * r['full']), 'told'
    A = (s['area'],) * 3 if s.get('area') else tuple(sum(a * (f or FLOORS[i]) for a, f in s['b']) for i in range(3)); f = (A[0] / r['wide'], A[1] / r['gross'], A[2] / r['lean'])
    return f, (A[0] / r['slow'], A[1] / r['head'], A[2] / r['gross'] * r['full']), 'area' if s.get('area') or all(q[1] for q in s['b']) else 'floors'

def main():
    r = rates(); print({k: round(v, 2) if not isinstance(v, list) else v for k, v in r.items()}); G = reach.main(f'{DATA}/raw/osm.json', only=True); cost, W, X0, Y0, B, kind, osm = (G[k] for k in ('cost', 'W', 'X0', 'Y0', 'B', 'kind', 'osm')); n = cost.size
    D, M, F, seen = np.full(n, np.inf, np.float32), np.zeros(n, np.float32), np.full(n, -1, np.int32), np.empty(n, np.int32)
    def go(seeds, far): q = walk(cost, np.array(seeds, float).reshape(-1, 2), far, STEPS, D, M, F, seen); m = M[q].copy(); D[q] = np.inf; return q, m
    def dist(seeds, ends, far):
        """Metres on foot from one spot to others, pulled straight as in reach.py; None beyond `far`"""
        q = walk(cost, np.array(seeds, float).reshape(-1, 2), far * 1.1, STEPS, D, M, F, seen); out = []
        for c, d in ends:
            if not np.isfinite(D[c]): out.append(None); continue
            p = [c]
            while F[p[-1]] >= 0: p.append(F[p[-1]])
            p = np.array(p); X, Y = p % W, p // W; k = pull(cost, X, Y) if len(p) > 1 else np.array([0]); out.append(float(np.hypot(np.diff(X[k]), np.diff(Y[k])).sum()) + d + M[p[-1]])
        D[q] = np.inf; return out
    import re
    app = {p['id']: p for p in load('construction')['projects']}; projects = {p['id']: p for p in json.load(open(f'{DATA}/construction.json'))['projects']}; live = [k for k, p in projects.items() if p['status'] == 'building']; assert set(live) == set(SITES), set(live) ^ set(SITES)

    # ---- schools: where they stand, how many pupils and places
    at = {}
    for e, t in G['tags']:
        m = re.search(r'№\s?(\d+)', t.get('name', '')) if t.get('amenity') == 'school' else None
        if m: g = G['shape'](e); c = g.representative_point(); at[int(m[1])] = (c.x, c.y, g)
    L = [q for q in json.load(open(f'{DATA}/forecast/schools.json')) if q['no'] in at and Point(at[q['no']][:2]).distance(Point(150, 200)) < 4600]; every = json.load(open(f'{DATA}/forecast/schools.json'))
    first = sum(s[2] - s[3] for q in every for s in q['seats']) / PEOPLE2; pupils = sum(q['pupils'] for q in every) / PEOPLE2; print('per 100 people: pupils', round(pupils * 100, 2), 'first graders', round(first * 100, 3), 'kindergarten', round(KINDER * 100, 2))
    schools = []
    for q in L:
        x, y, _ = at[q['no']]; c, d, _ = G['leg'](x, y); by = [0, 0]; free = [0, 0]
        for lang, turn, lim, left in q['seats']: k = 0 if turn == '1' else 1; by[k] += lim; free[k] += left
        schools.append(dict(no=q['no'], x=round(x, 1), y=round(y, 1), pupils=q['pupils'], seats=by, free=free, end=(c, d)))

    # ---- the sites
    sites = []; ends = [s['end'] for s in schools]
    for k, s in SITES.items():
        p, a = projects[k], app[k]; x, y = a['x'], a['y']; o = dict(id=k)
        if s is None: sites.append(o); continue
        f, h, how = people(s, r); c, d, _ = G['leg'](x, y); far = dist([(c, d)], ends, 3500); near = sorted((m, i) for i, m in enumerate(far) if m is not None)[:3]
        o.update(flats=[round(v) for v in f], people=[round(v) for v in h], how=how, end=p.get('finish'), told=p.get('finish_c') == 'stated', school=[[schools[i]['no'], round(m)] for m, i in near], cell=(c, d), **({'guess': s['guess']} if 'guess' in s else {})); sites.append(o)
    stops = [G['leg'](x, y)[:2] for x, y in [(q[3], q[4]) for q in G['S']['stops']] + [(q['x'], q['y']) for q in load('reach')['beyond'].values() if q['k'] == 'stop']]
    for o in sites:
        if 'cell' not in o: continue
        q = [m for m in dist([o['cell']], stops, 900) if m is not None]; o['stop'] = round(min(q)) if q else None
    for s in schools: Q = [o for o in sites if o.get('school') and o['school'][0][0] == s['no']]; s['more'] = [round(sum(o['people'][i] for o in Q) * first, 1) for i in range(3)]; s['all'] = [round(sum(o['people'][i] for o in Q) * pupils) for i in range(3)]; s['of'] = [o['id'] for o in Q]
    known = [o for o in sites if 'people' in o]; tot = lambda k, i: sum(o[k][i] for o in known); print('flats', [tot('flats', i) for i in range(3)], 'people', [tot('people', i) for i in range(3)])
    for o in sites: print(' ', o['id'], o.get('flats'), o.get('people'), o.get('how'), o.get('end'), o.get('school'))
    for s in schools: print(' ', s['no'], s['pupils'], s['seats'], s['free'], '+', s['more'], s['of'])

    # ---- the next square: homes that have none within NEAR metres on foot
    BL = load('blocks')['b']; R = reach.read(f'{OUT}/reach.bin.gz'); lists = load('reach'); cx = [g.representative_point() for g in B]; lived = lambda i: (kind[i] in (1, 2) or i in lists['lived']) and i not in lists['hotel'] and B[i].area > 12
    P = [q for q in G['P'] if reach.KINDS['parkd'](q)]; play = [(q['x'], q['y']) for q in P] + [(q['x'], q['y']) for q in lists['beyond'].values() if q['k'] == 'parkd']
    def fam(i): b = BL.get(str(i), {}); return 1 if kind[i] == 2 else b.get('flats') or max(1, round(B[i].area * max(int(G['floors'][i]), 1) / r['gross']))
    rising = {i for q in app.values() if q['id'] in SITES for i in q.get('b') or []}; H = []
    for i in range(len(B)):
        if not lived(i) or i in rising or not G['start'][i]: continue
        e = G['start'][i]; c = e[(len(e) - 1) // 2] if len(e) < 3 else e[len(e) // 2]; cell, d = (c[2], 0.)
        if not cost.flat[cell] > 0: cell, d, _ = G['leg'](c[0], c[1])
        H.append((cell, d, fam(i), int(R['parkd_m'][i]), i))
    pseeds = [G['leg'](*q)[:2] for q in play]
    for o in known:
        c, d = o['cell']; q, m = go([(c, d)], 1200); hit = [m[j] for j in (np.flatnonzero(q == e)[0] for e, _ in pseeds if (q == e).any())]; o['play'] = round(min(hit)) if hit else None
        H.append((c, d, o['flats'][1], o['play'] or 9999, o['id']))
    todo = [h for h in H if h[3] > NEAR]; all_ = sum(h[2] for h in H); print('families', all_, 'farther than', NEAR, 'm:', sum(h[2] for h in todo), 'homes', len(todo))
    # open ground where a square of about 20 x 20 m has room: at least 11 m from walls, off the ways, the car parks, the pitches and the plots of others, not steep
    tags = G['tags']; area = G['area']; burn = G['near']; md = G['md']
    keep = area(lambda t: t.get('amenity') == 'parking' or t.get('leisure') in ('pitch', 'playground', 'track', 'stadium', 'sports_centre', 'swimming_pool') or t.get('landuse') in ('retail', 'commercial', 'religious') or t.get('amenity') in ('place_of_worship', 'fuel', 'hospital', 'clinic', 'grave_yard') or t.get('landuse') == 'cemetery')
    works = unary_union([Polygon(q['ring']).buffer(4) for q in app.values() if q.get('ring') and q['status'] != 'done'] + [Point(q['x'], q['y']).buffer(30) for q in app.values() if q.get('x') is not None and not q.get('ring') and q['status'] != 'done']); s = np.kron(G['steep'] > .12, np.ones((10, 10), bool)); steep = np.zeros(cost.shape, bool); a, b = -5 - 1760 - Y0, -5 - 1000 - X0; s = s[:G['HH'] - a, :W - b]; steep[a:a + s.shape[0], b:b + s.shape[1]] = s
    ground = burn([md.buffer(25), G['open']], False) & (cost > 0) & ~G['road'] & ~steep & ~burn([keep, works, G['houses'], G['shut'], G['taught'], G['water'], G['sites']]) & ~burn([g.buffer(4) for g in G['fence']]) & burn([G['frame'].buffer(-15)], False)
    room = np.minimum(distance_transform_edt(ground & ~G['path']), distance_transform_edt(~G['built']) - 2); ok = room >= 9; ok &= distance_transform_edt(~burn([Point(q).buffer(1) for q in play])) > 60; print('ground for a square', int(ok.sum()), 'm2')
    v = reach.read(f'{OUT}/streets.bin.gz')['v_xy'].reshape(-1, 2) / 16 + (-1000 - X0, -1760 - Y0); trees = np.zeros(cost.shape, np.float32); np.add.at(trees, (v[:, 1].astype(int), v[:, 0].astype(int)), 1); trees = uniform_filter(trees, 21) * 441
    clear = ok.copy(); ok &= burn([Point(x, y).buffer(d) for x, y, d in OPEN])
    if '--debug' in sys.argv: np.savez('/tmp/fc.npz', cost=cost, ok=ok, room=room, ground=ground, H=np.array([(h[0], h[1], h[2], h[3]) for h in H], float), S=np.array([(s['end'][0], s['end'][1], s['no']) for s in schools], float), O=np.array([X0, Y0]), free=ground)
    serve = np.zeros(n, np.int32); mine = []
    for c, d, f, _, i in todo: q, m = go([(c, d)], NEAR); mine.append(q); serve[q] += f
    left = serve.copy(); squares = []; helped = set(); gone = np.zeros(len(todo), bool); cells = [set(q.tolist()) for q in mine]
    ends = [(h[0], h[1]) for h in H]
    while len(squares) < SQUARES:
        v = np.where(ok.ravel(), left, 0); best = v.max()
        if best < 100: break
        same = np.flatnonzero(v >= best * .985); c = int(same[np.argmax(room.ravel()[same])]); x, y = c % W + X0 + .5, c // W + Y0 + .5
        got = [j for j in range(len(todo)) if not gone[j] and c in cells[j]]; m = dist([(c, 0.)], ends, NEAR + 60); inn = [j for j, q in enumerate(m) if q is not None and q <= NEAR]; new = [j for j in inn if H[j][3] > NEAR]; ids = [H[j][4] for j in new]
        squares.append(dict(x=round(x, 1), y=round(y, 1), room=round(float(room.flat[c])), new=sum(H[j][2] for j in new), all=sum(H[j][2] for j in inn), coming=sum(H[j][2] for j in new if isinstance(H[j][4], str)), homes=[i for i in ids if not isinstance(i, str)], sites=[i for i in ids if isinstance(i, str)], far=round(np.average([min(H[j][3], 5000) for j in new], weights=[H[j][2] for j in new])))); print(squares[-1] | {'homes': len(squares[-1]['homes'])})
        for j in range(len(todo)):
            if not gone[j] and (c in cells[j]): gone[j] = True; left[mine[j]] -= todo[j][2]
        helped |= set(new)
    squares.sort(key=lambda q: -q['new']); together = sum(H[j][2] for j in helped); print('together', together)

    # ---- a new school: homes farther than FAR metres on foot from every public school
    q, m = go([s['end'] for s in schools], 9000); D[q] = m; way = np.array([D[h[0]] + h[1] for h in H]); D[q] = np.inf; lack = [h for h, w in zip(H, way) if w > FAR]; serve = np.zeros(n, np.int32); mine = []
    for c, d, f, _, i in lack: q, m = go([(c, d)], FAR); q = q[m <= FAR]; mine.append(q); serve[q] += f
    open_ = distance_transform_edt(ground & (trees < 2)); plots = [at[s['no']][2].area for s in schools if at[s['no']][2].area > 3000]; areas = []; land = burn([G['frame']], False) & (cost > 0) & ~G['road']; gone = np.zeros(len(lack), bool)
    while len(areas) < AREAS:
        v = np.where(land.ravel(), serve, 0); best = v.max()
        if best < 300: break
        top = np.flatnonzero(v >= best * .97); X, Y = top % W, top // W; c = int(top[np.argmin((X - np.median(X)) ** 2 + (Y - np.median(Y)) ** 2)]); x, y = c % W, c // W; got = [j for j in range(len(lack)) if not gone[j] and (mine[j] == c).any()]
        yy, xx = np.ogrid[:cost.shape[0], :W]; ring = (xx - x) ** 2 + (yy - y) ** 2 < 400 ** 2; ids = [lack[j][4] for j in got]; near = sorted((float(np.hypot(s['x'] - x - X0, s['y'] - y - Y0)), s['no']) for s in schools)[:3]
        areas.append(dict(x=round(x + X0 + .5, 1), y=round(y + Y0 + .5, 1), new=sum(lack[j][2] for j in got), coming=sum(lack[j][2] for j in got if isinstance(lack[j][4], str)), homes=[i for i in ids if not isinstance(i, str)], sites=[i for i in ids if isinstance(i, str)], open=round(float(np.where(ring, open_, 0).max()) * 2), near=[a for _, a in near])); print('school', areas[-1] | {'homes': len(ids)})
        for j in got: gone[j] = True; serve[mine[j]] -= lack[j][2]
    print('farther than', FAR, 'from a public school', sum(h[2] for h in lack), 'plots of schools', sorted(round(a) for a in plots))
    for o in sites: o.pop('cell', None)
    for s in schools: s.pop('end')
    out = dict(date='2026-12-31', schools_date='2026-12-11', rates=dict(gross=round(r['gross']), lean=round(r['lean']), wide=round(r['wide']), head=round(r['head'], 1), slow=round(r['slow'], 1), fast=round(r['fast'], 1), full=round(FULL, 2), first=round(first * 100, 2), pupils=round(pupils * 100, 1), kinder=round(KINDER * 100, 1)), test=r['test'], sites=sites, schools=schools, kids=[round(tot('people', i) * KINDER) for i in range(3)], ground=round(KIDS), rides=[round(tot('people', i) * RIDES * PEAK / 10) * 10 for i in range(3)], bus=BUS, areas=areas, school_far=FAR, lacking=sorted(h[4] for h in lack if not isinstance(h[4], str)), lack=sum(h[2] for h in lack), plot=round(float(np.median(plots)) / 1000) * 1000, near=NEAR, families=all_, far=sum(h[2] for h in todo), together=together, squares=squares); save('forecast', out); sources()

if __name__ == '__main__': main()
