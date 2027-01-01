"""Turns the kinks of the streets into true curves. The map data draw a bend as a few straight pieces; a street in reality runs through it in an arc.

Every corner of a street's middle line that turns by 4 to 77 degrees gets the largest arc that stays within DEV of the corner, sharp corners up to SHARP. Everything that belongs to the street
moves with it in the same way, as if it lay on a sheet that is bent: surfaces, kerbs, paint, parked cars, lamps, walls, trees, lanes of the traffic, ways on foot.
So nothing tears and nothing has to be drawn again. Houses stay where they are, and streets stay out of them as before.
What was built by hand after photographs (src/rows, src/vekua, src/banks...) is hardly moved: the spots come from bends.json.

Run once, after streets.py, lanes.py, traffic.py, walks.py and yards.py; streets.json remembers it ("bends"), and a second run is refused. Then lite.mjs.
"""
import gzip, json, math, os, sys
import numpy as np
from scipy.spatial import cKDTree
from shapely import STRtree, make_valid
from shapely.geometry import LineString, Polygon
from shapely.ops import linemerge, unary_union
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data'); X0, Y0 = -1000, -1760
DEV, SHARP, CAREFUL, FADE, TOL = .75, 1.65, .18, 5., .11          # metres: an arc from its corner at most; the same close to what was built by hand; how the bending dies away beside the street; pieces from the true curve (the app draws arcs through the corners, src/world/curve.js)

def read(f):
    b = gzip.open(f'{OUT}/{f}').read(); n = int.from_bytes(b[:4], 'little'); return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
def pack(f, sect):
    head, blob = [], b''
    for n, a in sect.items(): a = np.asarray(a); b = a.tobytes(); head.append([n, a.dtype.str[1:], len(blob), a.size]); blob += b + b'\0' * (-len(b) % 4)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); open(f'{OUT}/{f}', 'wb').write(gzip.compress(len(h).to_bytes(4, 'little') + h + blob, 9, mtime=0)); return os.path.getsize(f'{OUT}/{f}')
q16 = lambda p: np.round((p - (X0, Y0)) * 16).clip(0, 65535).astype('u2'); un16 = lambda a: a.reshape(-1, 2) / 16. + (X0, Y0)
ramp = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))

def corners(G, hand, near):
    """Corners of the middle lines: place, directions before and after, length of the tangents, half width of what bends as a whole"""
    c, w, on, R = G['r_class'] & 15, G['r_w'] / 10., np.r_[0, np.cumsum(G['r_n'].astype(int))], G['r_xy'].reshape(-1, 2) / 10.; out = []; th, tn = cKDTree(hand), cKDTree(near)
    half = lambda k, v: v / 2 if k < 3 else max(v, 6.2) / 2 if k == 3 else 2.3 if k == 4 else v / 2
    for group in ((0, 1, 2), (3, 4, 6), (5, 7, 8, 9)):
        I = [i for i in range(len(c)) if c[i] in group]; L = [LineString(R[on[i]:on[i + 1]]) for i in I if on[i + 1] - on[i] > 1]; I = [i for i in I if on[i + 1] - on[i] > 1]; tree = STRtree(L); m = linemerge(L); m = list(getattr(m, 'geoms', [m]))
        for g in m:
            P = np.array(g.coords); P = P[np.r_[True, np.hypot(*np.diff(P, axis=0).T) > .15]]
            if len(P) < 3: continue
            D = np.diff(P, axis=0); S = np.hypot(*D.T); U = D / S[:, None]; turn = np.arctan2(U[:-1, 0] * U[1:, 1] - U[:-1, 1] * U[1:, 0], (U[:-1] * U[1:]).sum(1))
            for k, a in enumerate(turn):
                if not .07 < abs(a) < 1.35: continue
                V = P[k + 1]; mine = [I[j] for j in tree.query(LineString([V - .2, V + .2]).envelope)]; mine = [i for i in mine if np.min(np.hypot(*(R[on[i]:on[i + 1]] - V).T)) < .1]; hw = max([half(c[i], w[i]) for i in mine] or [2.]); kl = min([c[i] for i in mine] or [4])
                if th.query(V)[0] < 14 + hw: continue
                dev = (CAREFUL if tn.query(V)[0] < 14 + hw else DEV + (SHARP - DEV) * ramp((abs(a) - .35) / .6)) * (1 if group[0] < 5 else .7); T = min(S[k] / 2, S[k + 1] / 2, dev / math.tan(abs(a) / 4), 30.); out.append((*V, *U[k], *U[k + 1], a, T, hw + (4. if kl < 4 else 1.6 if kl == 4 else .8), 1.))
    return np.array(out)

def bend(C, p):
    """How far each point moves"""
    d = np.zeros_like(p); tree = cKDTree(p)
    hits = tree.query_ball_point(C[:, :2], C[:, 7] + 1 + (C[:, 8] + FADE) * 1.35)
    for q, I in zip(C, hits):
        if not I: continue
        I = np.array(I); V, u1, u2, a, T, keep, much = q[:2], q[2:4], q[4:6], q[6], q[7], q[8], q[9]; s, h = math.copysign(1, a), abs(a) / 2; R = T / math.tan(h); x = p[I] - V; b = u1 + u2; back = x @ b >= 0
        u = np.where(back[:, None], -u2, u1); n = np.where(back[:, None], s * np.array([-u2[1], u2[0]]), s * np.array([-u1[1], u1[0]]))   # on the far half the same picture in a mirror
        t, far = (x * n).sum(1), -(x * u).sum(1); tc = np.minimum(t, R - .5); f = (far - t * math.tan(h)) / np.maximum((R - tc) * math.tan(h), 1e-6); ok = (f < 1) & (f > -.2) & (np.abs(t) < keep + FADE)
        if not ok.any(): continue
        u, n, t, tc, f = u[ok], n[ok], t[ok], tc[ok], np.clip(f[ok], 0, 1); phi = h * (1 - f); to = (-T * u + R * n) + (R - tc)[:, None] * (-n * np.cos(phi)[:, None] + u * np.sin(phi)[:, None]); was = -((f * (R - tc) + tc) * math.tan(h))[:, None] * u + tc[:, None] * n
        d[I[ok]] += (to - was) * (much * (1 - ramp((np.abs(t) - keep) / FADE)))[:, None]
    return d

def chains(C, xy, n, ring, tol=TOL):
    """Lines or rings (n: corners of each) after bending, with more corners where the curve needs them"""
    P = np.asarray(xy, float); own = np.repeat(np.arange(len(n)), n); first = np.r_[0, np.cumsum(n)[:-1]]; nxt = np.arange(len(P)) + 1; last = first + n - 1; A, K = [], []
    nxt[last] = first if ring else -1; a = np.arange(len(P)); A0 = P; B0 = P[np.maximum(nxt, 0)]; live = nxt >= 0; A.append(A0); K.append(np.c_[a, np.zeros(len(a))])
    Sa, Sb, lo, hi, e = A0[live], B0[live], np.zeros(live.sum()), np.ones(live.sum()), a[live]
    close = cKDTree(C[:, :2])
    for depth in range(11):
        L = np.hypot(*(Sb - Sa).T); reach = close.query((Sa + Sb) / 2)[0] < L / 2 + 50; go = (L > .7) & reach; Sa, Sb, lo, hi, e, L = Sa[go], Sb[go], lo[go], hi[go], e[go], L[go]
        if not len(Sa): break
        da, db = bend(C, Sa), bend(C, Sb); need = np.zeros(len(Sa), bool)
        for f in np.linspace(0, 1, 9)[1:-1] if depth < 5 else (.25, .5, .75): m = Sa * (1 - f) + Sb * f; need |= np.hypot(*(bend(C, m) - da * (1 - f) - db * f).T) > tol
        Sa, Sb, lo, hi, e = Sa[need], Sb[need], lo[need], hi[need], e[need]; M, mid = (Sa + Sb) / 2, (lo + hi) / 2; A.append(M); K.append(np.c_[e, mid]); Sa, Sb, lo, hi, e = np.r_[Sa, M], np.r_[M, Sb], np.r_[lo, mid], np.r_[mid, hi], np.r_[e, e]
    A, K = np.concatenate(A), np.concatenate(K); o = np.lexsort((K[:, 1], K[:, 0])); A, K = A[o], K[o]; return A + bend(C, A), np.bincount(own[K[:, 0].astype(int)], minlength=len(n))

def polys(S, xy, n):
    at, q = np.r_[0, np.cumsum(n)], 0
    for r in S['s_r']: yield [xy[at[q + j]:at[q + j + 1]] for j in range(r)]; q += r

if __name__ == '__main__':
    J = json.load(open(f'{OUT}/streets.json')); dry = '--dry' in sys.argv
    if J.get('bends'): sys.exit('the streets are bent already')
    G, S, Y, W, K, D = read('gldani.bin.gz'), read('streets.bin.gz'), read('yards.bin.gz'), read('ways.bin.gz'), read('walks.bin.gz'), json.load(open(f'{OUT}/gldani.json')); Z = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bends.json')))
    near = np.array(Z['near'] + [q[:2] for q in D['cross']] + [q[:2] for q in D['signals']] + [[q[3], q[4]] for q in D['stops']]); C = corners(G, np.array(Z['hand']), near); print('corners', len(C), 'moved by', np.round(np.percentile(C[:, 7] * np.tan(np.abs(C[:, 6]) / 4), [10, 50, 90, 100]), 2))
    # houses: a street that would reach into one where it did not before keeps its corner there
    k = r = 0; B = []; bx = G['b_xy'].reshape(-1, 2) / 10.
    for i, m in enumerate(G['b_rings']):
        for j in range(m):
            if not j and G['b_kind'][i] != 11: B.append(Polygon(bx[k:k + G['b_rn'][r]]).buffer(0))
            k += G['b_rn'][r]; r += 1
    bt = STRtree(B); sxy = un16(S['s_xy']); sn = S['s_rn'].astype(int); hard = np.isin(S['s_c'], [J['surf'].index(q) for q in ('service', 'sidewalk', 'road')])
    def inside(xy, n):
        o = np.zeros(len(B)); 
        for h, R in zip(hard, polys(S, xy, n)):
            if not h: continue
            p = Polygon(R[0], R[1:]); p = p if p.is_valid else make_valid(p)
            for i in bt.query(p, predicate='intersects'): o[i] += p.intersection(B[i]).area
        return o
    was = inside(sxy, sn)
    for turn in range(4):
        nxy, nn = chains(C, sxy, sn, True); bad = np.nonzero(inside(nxy, nn) - was > .25)[0]; print('houses touched', len(bad), 'corners', len(nxy), 'from', len(sxy))
        if not len(bad): break
        from shapely.geometry import Point
        hit = np.array([min(B[i].distance(Point(c[:2])) for i in bad) < c[8] + c[7] + 2 for c in C]); C[hit, 9] *= .45 if turn < 2 else 0
    C = C[C[:, 9] > 0]
    # how the surfaces look afterwards
    ok = lambda xy, n: sum(not Polygon(R[0], R[1:]).is_valid for R in polys(S, xy, n)); print('surfaces not simple: before', ok(sxy, sn), 'after', ok(nxy, nn))
    S = dict(S); S['s_xy'], S['s_rn'] = q16(nxy).ravel(), nn.astype('u2')
    lx, ln = chains(C, un16(S['l_xy']), S['l_n'].astype(int), False); S['l_xy'], S['l_n'] = q16(lx).ravel(), ln.astype('u2'); wx, wn = chains(C, un16(S['w_xy']), S['w_n'].astype(int), False); S['w_xy'], S['w_n'] = q16(wx).ravel(), wn.astype('u2')
    def turned(xy, a, full): # things with a direction turn with the sheet
        p = un16(xy); r = a / 65535 * full; e = .5 * np.c_[np.cos(r), np.sin(r)]; f = p + e + bend(C, p + e) - (p - e + bend(C, p - e)); return q16(p + bend(C, p)).ravel(), np.round((np.arctan2(f[:, 1], f[:, 0]) % full) / full * 65535).astype('u2')
    S['c_xy'], S['c_a'] = turned(S['c_xy'], S['c_a'], 2 * math.pi); S['f_xy'], S['f_a'] = turned(S['f_xy'], S['f_a'], 2 * math.pi)
    move = lambda a: q16(un16(a) + bend(C, un16(a))).ravel(); S['v_xy'] = move(S['v_xy']); Y = {**Y, 'v_xy': move(Y['v_xy'])}
    ex, en = chains(C, un16(W['e_xy']), W['e_c'].astype(int), False, .05); W = {**W, 'e_xy': q16(ex).ravel(), 'e_c': en.astype('u2'), 'n_xy': move(W['n_xy'])}
    K = {**K, 'n_xy': move(K['n_xy']), 'e_xy': move(K['e_xy'])}; rx, rn = chains(C, G['r_xy'].reshape(-1, 2) / 10., G['r_n'].astype(int), False, .2); G = {**G, 'r_xy': np.round(rx * 10).astype('i2').ravel(), 'r_n': rn.astype('u2')}
    print('lines', len(lx), 'walls', len(wx), 'lanes', len(ex), 'streets', len(rx))
    if dry: np.save('/tmp/bent.npy', nxy); np.save('/tmp/bentn.npy', nn); np.save('/tmp/corners.npy', C); sys.exit()
    for f, q in (('streets.bin.gz', S), ('yards.bin.gz', Y), ('ways.bin.gz', W), ('walks.bin.gz', K), ('gldani.bin.gz', G)): b = os.path.getsize(f'{OUT}/{f}'); print(f, b, '->', pack(f, q))
    J['bends'] = len(C); json.dump(J, open(f'{OUT}/streets.json', 'w'), separators=(',', ':'), ensure_ascii=False)
