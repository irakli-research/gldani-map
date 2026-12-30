"""Trees of the yards that the canopy map does not have yet: fills the patches of groves.py round houses, streets, pitches and the trees that stand there already.
Writes public/data/yards.bin.gz in the form of the trees in streets.bin.gz; src/data.js puts the two together. Run after streets.py, lanes.py and own.py."""
import collections, gzip, json, math
import numpy as np, shapely
from scipy.spatial import cKDTree
from shapely.geometry import Polygon
from shapely.strtree import STRtree
from common import *
from groves import BARE, GROVES, KEPT
import shore

OUT = f'{HERE}/../public/data'
def read(f): b = gzip.open(f'{OUT}/{f}').read(); n = int.from_bytes(b[:4], 'little'); return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
# letters of src/banks/plants.js: number of the kind, share of the height that the crown is wide to one side, factor by which src/world/trees.js makes this kind taller
KIND = dict(B=(0, .36, 1.5), P=(1, .13, 1.25), N=(2, .3, 1.5), C=(3, .11, 1.6), S=(5, .62, 1), E=(6, .5, 1), L=(7, .42, 1.2), D=(8, .33, 1), F=(4, .42, 1.2))
G, S = read('gldani.bin.gz'), read('streets.bin.gz'); NAMES = json.load(open(f'{OUT}/streets.json'))['surf']
def rings(xy, rn, count, scale, at):
    r = k = 0; out = []
    for c in count:
        R = []
        for _ in range(c): m = int(rn[r]); R.append(xy[k * 2:(k + m) * 2].reshape(-1, 2) * scale + at); r += 1; k += m
        out.append(R)
    return out
houses = [Polygon(R[0], R[1:]).buffer(0) for R in rings(G['b_xy'].astype(float), G['b_rn'], G['b_rings'], .1, 0)]
hard = [Polygon(R[0], R[1:]).buffer(0) for R, c in zip(rings(S['s_xy'].astype(float), S['s_rn'], S['s_r'], 1 / 16, np.array([X0, Y0])), S['s_c']) if NAMES[c] not in ('dirt', 'trail') and len(R[0]) > 2]
def flat(r): x, y, a, l, w = r[2:7]; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); return Polygon([(x + c * u * l / 2 - s * v * w / 2, y + s * u * l / 2 + c * v * w / 2) for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
pitch = [flat(r) for r in json.load(open(f'{OUT}/sport.json'))['rects']]
gates = np.array([g[:2] for e in json.load(open(f'{OUT}/blocks.json'))['b'].values() for g in e.get('gates', [])])
H, R_, Q = STRtree(houses), STRtree(hard), STRtree(pitch); old = np.column_stack([S['v_xy'].reshape(-1, 2) / 16 + (X0, Y0), S['v_h'] / 10, S['v_k']]); old = old[(old[:, 2] > 2.6) & ~np.isin(old[:, 3], (5, 6))]; T, D = cKDTree(old[:, :2]), cKDTree(gates)

def fill():
    out = []; cell = collections.defaultdict(list); n0 = 0
    for m, (name, L) in enumerate(GROVES.items()):
        for q, e in enumerate(L):
            x0, y0, x1, y1, gap, kinds, h0, h1 = e if len(e) > 5 else (*e[:4], *KEPT[e[4]])
            rng = np.random.default_rng(1000 * m + q + 7); row = gap * .87; J, I = np.arange(max(1, round((y1 - y0) / row))), np.arange(max(1, round((x1 - x0) / gap)))
            for j in J:
                for i in I:
                    n0 += 1; u = rng.random(6); x = x0 + (i + .25 + .5 * (j % 2) + (u[0] - .5) * .7) * (x1 - x0) / len(I); y = y0 + (j + .5 + (u[1] - .5) * .7) * (y1 - y0) / len(J); k = kinds[int(u[2] * len(kinds))]; h = h0 + (h1 - h0) * u[3]
                    if any(a < x < c and b < y < d for a, b, c, d in BARE): continue
                    if T.query((x, y))[0] < gap * .72 or D.query((x, y))[0] < 3.2: continue
                    if any((x - a) ** 2 + (y - b) ** 2 < (gap * .7) ** 2 for di in (-1, 0, 1) for dj in (-1, 0, 1) for a, b in cell[int(x // 8) + di, int(y // 8) + dj]): continue
                    p = shapely.Point(x, y); wall = 1.2 if h < 7 else 2.1
                    if len(H.query(p, 'dwithin', wall)) or len(R_.query(p, 'dwithin', .45)) or len(Q.query(p, 'dwithin', .9)): continue
                    cell[int(x // 8), int(y // 8)].append((x, y)); kd, share, up = KIND[k]; out.append((x, y, kd, h / up, h * share * (.88 + .24 * u[4]) / (1 if k in 'SE' else 1.22)))
    return np.array(out), n0

PARKING = [(246.5, 1012), (307.3, 1012), (309.9, 1014), (325.4, 1064), (323.6, 1066), (262, 1066), (259, 1071.6), (246.5, 1071.6)]  # buses by the public service hall (LOT in src/hall/place.js)
NAME = (781.4, 674.75, 6.5, 1.2)  # the name written on the grass (SIGN in src/dogs/place.js): middle, half length, half width
def gardens(there):
    """Trees in the gardens of the private houses and on the land outside the microdistricts: middle and half width of each crown, read from the picture of June 2024 (gardens.npz); kind and height are assumed from the width"""
    q = np.load(f'{HERE}/gardens.npz'); P = q['xy'] / 8 + (X0, Y0); r = q['r'] / 20; N = cKDTree(there[:, :2]); u = np.random.default_rng(11).random((len(P), 3)); out = []
    free = (T.query(P)[0] > r * .95) & (N.query(P)[0] > r * .95) & (D.query(P)[0] > 3.2); pts = shapely.points(P)
    def near(tree, d): bad = np.zeros(len(P), bool); bad[tree.query(pts, 'dwithin', d)[0]] = True; return bad
    free &= ~near(H, .5) & ~near(R_, .4) & ~near(Q, .9) & ~(near(H, 1.1) & (r > 2.2)); free &= ~np.any([(P[:, 0] > a) & (P[:, 1] > b) & (P[:, 0] < c) & (P[:, 1] < d) for a, b, c, d in BARE], 0)
    free &= ~shapely.contains_xy(shapely.union_all([Polygon(l['ring']).buffer(3) for l in json.load(open(f'{OUT}/gldani.json'))['lakes']]), P[:, 0], P[:, 1])  # dark water looks like a crown
    free &= ~shapely.contains_xy(Polygon(PARKING).buffer(1), P[:, 0], P[:, 1]) & ~((abs(P[:, 0] - NAME[0]) < NAME[2] + 1.2 * r) & (abs(P[:, 1] - NAME[1]) < NAME[3] + 1.2 * r))
    for (x, y), w, (a, b, c) in zip(P[free], r[free], u[free]):
        k = 'S' if w < 1.35 else 'F' if w < 2.4 + a or a < .45 else 'N' if a > .97 else 'C' if a > .955 and w < 3 else 'B'; kd, share, up = KIND[k]; h = min(max(w / share * (.85 + .4 * b), 1 if k == 'S' else 2.8), dict(S=2.4, F=7, B=11, N=12, C=10)[k]); out.append((x, y, kd, h / up, w * (1.02 + .16 * c)))
    return np.array(out)

if __name__ == '__main__':
    t, n = fill(); g = gardens(t); print('gardens', len(g)); t = np.r_[t, g]; off = shore.bare(t); print('taken off the shores of the Big Lake', int(off.sum())); c = shore.conifers(*KIND['C'][1:], KIND['C'][0]); c = np.delete(c, np.unique(H.query(shapely.points(c[:, :2]), 'dwithin', .8)[0]), 0); t = np.r_[t[~off], c]
    old = shore.bare(S['v_xy'].reshape(-1, 2) / 16 + (X0, Y0)) & (S['v_h'] > 0)  # those of the canopy map get no height: the numbers of all others stay
    if old.any(): print('and of the canopy map', int(old.sum())); pack(f'{OUT}/streets.bin.gz', {**S, 'v_h': np.where(old, 0, S['v_h']).astype('u1')})
    t = t[np.lexsort((t[:, 0], t[:, 1] // 60))]
    print('spots', n, 'trees', len(t), collections.Counter(t[:, 2].astype(int).tolist()), 'bytes', pack(f'{OUT}/yards.bin.gz', dict(v_xy=np.round((t[:, :2] - (X0, Y0)) * 16).astype('u2'), v_k=t[:, 2].astype('u1'), v_h=np.round(t[:, 3] * 10).astype('u1'), v_r=np.round(t[:, 4] * 10).astype('u1'))))
