"""Where the names of streets lie. Writes public/data/names.json.

Joins the named pieces of road from OpenStreetMap into lines a name can follow without a sharp turn. Needs raw/all.json from fetch.py.
{"names": [[Georgian, English, class], ...], "lines": [[name, width, [x, y, dx, dy, ...]], ...]}, decimetres; class 0 main street ... 3 lane.
"""
import collections
from common import *

OUT = os.path.join(HERE, '..', 'public', 'data', 'names.json')
CLASS = dict(trunk=0, primary=0, motorway=0, secondary=1, tertiary=2, primary_link=2, secondary_link=2, trunk_link=2, tertiary_link=2, residential=3, unclassified=3, living_street=3, service=3, pedestrian=3)
KA = {'Niko Ketskhoveli Street': 'ნიკო კეცხოველის ქუჩა', 'giorgi odishvili street': 'გიორგი ოდიშვილის ქუჩა', 'ალეკსი გობრონიძის ქუჩა': 'ალექსი გობრონიძის ქუჩა'}; EN = {'გიორგი ოდიშვილის ქუჩა': 'Giorgi Odishvili Street'}  # named only in English, or misspelt
TURN, LEAST = math.cos(math.radians(48)), 38.          # sharpest corner a name may run round; shortest line worth a name, metres
key = lambda p: (round(p[0], 1), round(p[1], 1))

by, best = collections.defaultdict(list), {}
for e in load('all')['elements']:
    t = e.get('tags', {}); h = t.get('highway')
    if h not in CLASS or 'name' not in t or 'geometry' not in e or t.get('area') == 'yes' or t.get('tunnel') or t.get('indoor') == 'yes': continue
    ka = t.get('name:ka') or t['name']; ka = KA.get(ka, ka); g = LineString(line(e['geometry'])).intersection(BOARD); best[ka] = min(best.get(ka, (9, '')), (CLASS[h], t.get('name:en', '')), key=lambda q: (q[0], not q[1]))
    w = float(t['lanes']) * 3.3 + .6 if t.get('lanes', '').isdigit() else road_width(t)
    for s in [g] if g.geom_type == 'LineString' else getattr(g, 'geoms', []):
        if s.geom_type == 'LineString' and s.length > 1: by[ka].append((np.array(s.coords), w))

def joined(L):
    """Joins pieces end to end, at every meeting point the two that go on most nearly straight"""
    L = [[c, w * np.hypot(*np.diff(c, axis=0).T).sum()] for c, w in L]
    while True:
        at = collections.defaultdict(list)
        for i, (c, _) in enumerate(L):
            for end in (0, -1): at[key(c[end])].append((i, end))
        pairs = []
        for q in at.values():
            for a in range(len(q)):
                for b in range(a + 1, len(q)):
                    (i, ei), (j, ej) = q[a], q[b]
                    if i == j: continue
                    u, v = (L[i][0][ei] - L[i][0][1 if ei == 0 else -2]), (L[j][0][1 if ej == 0 else -2] - L[j][0][ej]); k = u @ v / (np.hypot(*u) * np.hypot(*v) + 1e-9)
                    if k > TURN: pairs.append((k, i, ei, j, ej))
        if not pairs: return L
        _, i, ei, j, ej = max(pairs); a = L[i][0] if ei == -1 else L[i][0][::-1]; b = L[j][0] if ej == 0 else L[j][0][::-1]
        L[i] = [np.r_[a, b[1:]], L[i][1] + L[j][1]]; L.pop(j)

names, lines = [], []
for ka, L in sorted(by.items(), key=lambda q: (best[q[0]][0], q[0])):
    J = [(LineString(c), a) for c, a in joined(L)]; J = [(g, a) for g, a in J if g.length > LEAST] or [max(J, key=lambda q: q[0].length)]
    if J[0][0].length < 24: continue
    names.append([ka, best[ka][1].replace('Davit A', 'David A') or EN.get(ka, ''), best[ka][0]])
    for g, a in sorted(J, key=lambda q: -q[0].length):
        c = np.rint(np.array(g.simplify(.35).coords) * 10).astype(int); d = np.r_[c[:1], np.diff(c, axis=0)]; lines.append([len(names) - 1, round(a / g.length * 10), d.ravel().tolist()])
json.dump(dict(names=names, lines=lines), open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(names), 'names', len(lines), 'lines', round(sum(LineString(np.cumsum(np.array(l[2]).reshape(-1, 2), 0)).length for l in lines) / 1e4, 1), 'km', os.path.getsize(OUT), 'bytes')
