"""Builds public/data/people.bin.gz and people-*.webp: the two figures at the wooden house, made to be seen from close by.

Base mesh, shapes, clothes, teeth and skins come from the MakeHuman community and are CC0. Fetch and unpack
  https://github.com/makehumancommunity/makehuman (makehuman/data) and the asset packs makehuman_system_assets, shirts01, pants01
from https://files.makehumancommunity.org/asset_packs/ , each into a folder of its name in PACKS, then run
  python3 pipeline/couple.py DATA SYSTEM PACKS HEADS OUT
HEADS is an .npz with the shapes of the two heads: the points of the base mesh (m_X, w_X) and 478 numbered points on each face (m_L, w_L: lids, brows, lips, nose, chin). It is not kept here.
What is painted here is painted by rule on the CC0 skins: tone, pores, lines, stubble, brows. Hair grows here, hair by hair and lock by lock; cloth hangs by pipeline/drape.py.
"""
import json, math, os, sys
import numba as nb
import numpy as np
import scipy.sparse as sp
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import people as pp
import drape
from people import KEEP, Cloth, obj, pack, swap, target, weights
KEEP += ['upperarm02.L', 'upperarm02.R']                                                    # so that a turning arm does not wring the shoulder

DATA, SYS, PACKS, HEADS, OUT = sys.argv[1:6]
UNIT = 'expression/units/caucasian/'
# what a face can do; the order is that of FACE in src/people/face.js
MORPH = [('blink', [('eye-left-closure', 1), ('eye-right-closure', 1)]), ('jaw', [('mouth-open', 1)]), ('smile', [('mouth-corner-puller', 1), ('eye-left-slit', .25), ('eye-right-slit', .25)]), ('round', [('mouth-pursing', .7), ('mouth-protusion', .5)]),
         ('wide', [('mouth-retraction', 1)]), ('press', [('mouth-compression', 1)]), ('up', [('eyebrows-left-up', 1), ('eyebrows-right-up', 1)]), ('knit', [('eyebrows-left-down', 1), ('eyebrows-right-down', 1)]), ('squint', [('eye-left-slit', 1), ('eye-right-slit', 1)]), ('part', [('mouth-parling', 1)])]


# ---- surfaces
def refine(F, n, m):
    """One step of Catmull and Clark. F: [(corners, texture corners)]; n points, m texture points. Gives the matrices for points and texture points, and the new faces with the number of the old one"""
    edge, tedge, R, C, W, tr, tc, tw, G = {}, {}, [], [], [], [], [], [], []; near = [[] for _ in range(n)]
    for f, (c, t) in enumerate(F):
        k = len(c)
        for i in range(k):
            e = tuple(sorted((c[i], c[(i + 1) % k]))); edge.setdefault(e, []).append(f); u = tuple(sorted((t[i], t[(i + 1) % k]))); tedge.setdefault(u, len(tedge)); near[c[i]].append(f)
    ne, nf = len(edge), len(F); ei = {e: i for i, e in enumerate(edge)}; put = lambda r, c, w: (R.append(r), C.append(c), W.append(w)); ring, rim = [[] for _ in range(n)], [[] for _ in range(n)]
    for e, L in edge.items(): (ring[e[0]].append(e), ring[e[1]].append(e)); len(L) == 1 and (rim[e[0]].append(e), rim[e[1]].append(e))
    for f, (c, _) in enumerate(F):
        for a in c: put(n + ne + f, a, 1 / len(c))
    for e, L in edge.items():
        i = n + ei[e]
        if len(L) != 2: put(i, e[0], .5); put(i, e[1], .5); continue
        put(i, e[0], .25); put(i, e[1], .25)
        for f in L:
            for a in F[f][0]: put(i, a, .25 / len(F[f][0]))
    for v in range(n):
        if not near[v]: put(v, v, 1); continue
        if rim[v]:
            put(v, v, .75) if len(rim[v]) == 2 else put(v, v, 1)
            if len(rim[v]) == 2:
                for e in rim[v]: put(v, e[0] + e[1] - v, .125)
            continue
        k = len(ring[v]); put(v, v, (k - 3) / k)
        for f in near[v]:
            for a in F[f][0]: put(v, a, 1 / (k * len(near[v]) * len(F[f][0])))
        for e in ring[v]: put(v, e[0], 1 / k / k); put(v, e[1], 1 / k / k)
    S = sp.csr_matrix((W, (R, C)), shape=(n + ne + nf, n)); tn = m + len(tedge)
    for i in range(m): tr.append(i); tc.append(i); tw.append(1)
    for u, i in tedge.items(): tr += [m + i] * 2; tc += u; tw += [.5, .5]
    for f, (c, t) in enumerate(F):
        k = len(c)
        for b in t: tr.append(tn + f); tc.append(b); tw.append(1 / k)
        E = [n + ei[tuple(sorted((c[i], c[(i + 1) % k])))] for i in range(k)]; U = [m + tedge[tuple(sorted((t[i], t[(i + 1) % k])))] for i in range(k)]
        for i in range(k): G.append((([c[i], E[i], n + ne + f, E[i - 1]]), [t[i], U[i], tn + f, U[i - 1]], f))
    return S, sp.csr_matrix((tw, (tr, tc)), shape=(tn + nf, m)), G


def keep_size(S, n):
    """Rounding makes things smaller; this undoes it beforehand"""
    A = S[:n]; I = sp.identity(n, format='csr'); return I + (I - A) + (I - A) @ (I - A)


@nb.njit(cache=True, fastmath=True)
def raster(S, A, tri, atri, w, h):
    """Attributes A of triangles drawn at S (x, y in pixels, depth: larger is nearer)"""
    Z = np.full((h, w), -1e18); O = np.zeros((h, w, A.shape[1]), np.float32); I = np.full((h, w), -1, np.int32)
    for f in range(len(tri)):
        a, b, c = S[tri[f, 0]], S[tri[f, 1]], S[tri[f, 2]]; ar = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(ar) < 1e-9: continue
        x0 = max(int(np.floor(min(a[0], b[0], c[0]))), 0); x1 = min(int(np.ceil(max(a[0], b[0], c[0]))), w - 1); y0 = max(int(np.floor(min(a[1], b[1], c[1]))), 0); y1 = min(int(np.ceil(max(a[1], b[1], c[1]))), h - 1)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5; u = ((b[0] - px) * (c[1] - py) - (b[1] - py) * (c[0] - px)) / ar; v = ((c[0] - px) * (a[1] - py) - (c[1] - py) * (a[0] - px)) / ar; q = 1 - u - v
                if u < -1e-6 or v < -1e-6 or q < -1e-6: continue
                z = u * a[2] + v * b[2] + q * c[2]
                if z > Z[y, x]:
                    Z[y, x] = z; I[y, x] = f
                    for k in range(A.shape[1]): O[y, x, k] = u * A[atri[f, 0], k] + v * A[atri[f, 1], k] + q * A[atri[f, 2], k]
    return I, O, Z


def tris(F):
    T, U = [], []
    for c, t in F:
        for i in range(1, len(c) - 1): T.append([c[0], c[i], c[i + 1]]); U.append([t[0], t[i], t[i + 1]])
    return np.array(T), np.array(U)


def look_up(im, uv):
    """Colour of a picture at texture points (u to the right, v up)"""
    h, w = im.shape[:2]; q = [np.clip((1 - uv[..., 1]) * h - .5, 0, h - 1), np.clip(uv[..., 0] * w - .5, 0, w - 1)]; return np.stack([map_coordinates(im[..., c], q, order=1) for c in range(im.shape[2])], -1)


class Mesh:
    """Points with a place in a picture, bones, a kind, and what the face does to them"""
    def __init__(self): self.P, self.U, self.W, self.K, self.F, self.D, self.src, self.bent, self.n = [], [], [], [], [], [], [], [], 0

    def add(self, X, T, W, faces, kind, D=None, aux=0):
        idx, a, b = {}, [], []; F = []
        for c, t in faces:
            q = []
            for i, j in zip(c, t):
                if (i, j) not in idx: idx[i, j] = len(a); a.append(i); b.append(j)
                q.append(idx[i, j] + self.n)
            F += [[q[0], q[i], q[i + 1]] for i in range(1, len(q) - 1)]
        a, b = np.array(a), np.array(b); self.P.append(X[a]); self.U.append(T[b]); W = W[a]; self.W.append(np.asarray(W.todense()) if sp.issparse(W) else W); self.K.append(np.stack([np.full(len(a), kind), aux[a] if isinstance(aux, np.ndarray) else np.full(len(a), aux)], 1)); self.F.append(np.array(F)); self.D.append(np.zeros((len(MORPH), len(a), 3)) if D is None else D[:, a]); self.src.append(a); o = self.n; self.n += len(a); return o

    def done(self):
        P = swap(np.concatenate(self.P)); F = np.concatenate(self.F); K = np.concatenate(self.K); W = np.concatenate(self.W); key = np.concatenate([np.round(P * 4e4).astype(int), np.where(K[:, :1] == 6, 0, K[:, :1]).astype(int)], 1); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
        def normals(P):
            a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; fn = np.cross(b - a, c - a); N = np.zeros((inv.max() + 1, 3))
            for j in range(3): np.add.at(N, inv[F[:, j]], fn)
            N = N[inv]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        N = normals(P); D = np.concatenate(self.D, 1); D = np.stack([-D[..., 0], D[..., 2], D[..., 1]], -1); H = self.head; DN = np.array([normals(P + d)[:H] - N[:H] for d in D]); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        B = np.zeros_like(P); at = np.cumsum([0] + [len(p) for p in self.P])
        for i, d in self.bent: d = d[self.src[i]]; B[at[i]:at[i + 1]] = np.stack([-d[:, 0], d[:, 2], d[:, 1]], 1)
        return dict(P=P, N=N, U=np.concatenate(self.U), K=K, F=F, bi=o, bw=q, D=D[:, :H], DN=DN, B=B, BN=normals(P + B) - N)


# ---- the skin of the head as a picture. The base mesh gives the features little room in its picture, so the picture is drawn out from the middle of the face
FACE = np.array([.8575, .484]); SWELL = 2.3


def swell(T):
    d = T - FACE; r = np.linalg.norm(d, axis=1, keepdims=True) / .42; return d * SWELL / (1 + (SWELL - 1) * r)


class Paint:
    """The skin of the head texel by texel. p: millimetres from between the eyes, x to the person's left, y up, z forward"""
    def __init__(self, P, N, T, F, L, eye, ear, big, size=2048):
        Q = swell(T); tri, tt = tris(F); u = np.unique(tt); lo, hi = Q[u].min(0), Q[u].max(0); k = (1 - 12 / size) / (hi - lo).max(); self.o = lo - 6 / size / k; self.k = k; self.n = size; self.at = lambda T: np.stack([(swell(T)[:, 0] - self.o[0]) * k, 1 - (swell(T)[:, 1] - self.o[1]) * k], 1)
        mm = (P - eye) * 1000 / big; U = self.at(T) * size; S = np.zeros((len(U), 3)); S[:, :2] = U; self.id, A, _ = raster(S, np.concatenate([mm[tri].reshape(-1, 3), N[tri].reshape(-1, 3), T[tt].reshape(-1, 2), ear[tri].reshape(-1, 1)], 1), tt, np.arange(len(tri) * 3).reshape(-1, 3), size, size); self.m = self.id >= 0
        self.p = A[..., :3][self.m].astype(float); n = A[..., 3:6][self.m].astype(float); self.nn = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); self.uv = A[..., 6:8][self.m].astype(float); self.ear = A[..., 8][self.m].astype(float); self.L = (L - eye) * 1000 / big; self.near = distance_transform_edt(~self.m, return_distances=False, return_indices=True); self.rnd = np.random.default_rng(5)
        gx = np.linalg.norm(np.diff(A[..., :3], axis=1, append=0), axis=-1)[self.m]; self.mm = np.clip(np.where(gx < 3, gx, .3), .02, 3)                                                                       # millimetres to a texel
        g = self.rnd.random((96, 96, 96)); self.vol = [(q - q.mean()) / q.std() for q in (gaussian_filter(g, s, mode='wrap') for s in (.6, 1.2, 2.4))]

    def noise(self, mm, k=1):
        """Smooth random field over space with grains of about mm"""
        return map_coordinates(self.vol[k], (self.p / mm * 1.6 % 96).T, order=1, mode='grid-wrap')

    def spot(self, c, r, flat=(1, 1, 1)):
        """1 at a mark and falling off over r millimetres"""
        c = self.L[c] if np.isscalar(c) else np.asarray(c, float); return np.exp(-(((self.p - c) / flat) ** 2).sum(1) / 2 / r ** 2)

    def line(self, pts, w, z=12):
        """Nearness to a line drawn through points on the face, seen from the front; w: its half width in millimetres"""
        q = np.asarray([self.L[c] if np.isscalar(c) else c for c in pts], float); d = np.full(len(self.p), 1e9); g = np.zeros(len(self.p)); n = len(q) - 1
        for i in range(n):
            a, b = q[i], q[i + 1]; ab = b - a; t = np.clip(((self.p[:, :2] - a[:2]) @ ab[:2]) / max(ab[:2] @ ab[:2], 1e-9), 0, 1); e = np.linalg.norm(self.p[:, :2] - a[:2] - t[:, None] * ab[:2], axis=1); s = np.abs(self.p[:, 2] - a[2] - t * ab[2]); e = np.where(s < z + 6, e, 1e9); m = e < d; d[m] = e[m]; g[m] = (i + t[m]) / n
        return np.exp(-(d / w) ** 2), g

    def area(self, poly, soft, z0=-60):
        """Inside a shape drawn on the front of the face, with a soft edge"""
        from PIL import ImageDraw
        s = 8; im = Image.new('L', (200 * s, 240 * s)); q = [tuple(((self.L[c] if np.isscalar(c) else np.array(c, float))[:2] * [1, -1] + [100, 120]) * s) for c in poly]; ImageDraw.Draw(im).polygon(q, fill=255); a = gaussian_filter(np.asarray(im, float) / 255, soft * s); return map_coordinates(a, [(120 - self.p[:, 1]) * s, (self.p[:, 0] + 100) * s], order=1) * (self.p[:, 2] > z0)

    def full(self, v, fill=True):
        o = np.zeros((self.n, self.n) + v.shape[1:]); o[self.m] = v; return o[tuple(self.near)] if fill else o

    def blur(self, v, mm):
        """Smoothing over the picture; mm is about right in the middle of the face"""
        s = mm / .13; q = self.full(v); return np.stack([gaussian_filter(q[..., c], s) for c in range(v.shape[1])], -1)[self.m] if v.ndim > 1 else gaussian_filter(q, s)[self.m]


LIPS = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]; BROW = {-1: ([55, 65, 52, 53, 46], [107, 66, 105, 63, 70]), 1: ([285, 295, 282, 283, 276], [336, 296, 334, 293, 300])}
UNDER = {-1: [133, 155, 154, 153, 145, 144, 163, 7, 33], 1: [362, 382, 381, 380, 374, 373, 390, 249, 263]}; OVER = {-1: [133, 173, 157, 158, 159, 160, 161, 246, 33], 1: [362, 398, 384, 385, 386, 387, 388, 466, 263]}
rgb = lambda *c: np.array(c, float) / 255


CROWN = np.array([0, -14, -70.])


def crowned(p, line, soft=7., rough=0):
    """1 where hair grows on the head. line: height of the hairline over the ears' level, in degrees, by the angle from the front"""
    d = p - CROWN; d = d / np.linalg.norm(d, axis=1, keepdims=True); a = np.abs(np.degrees(np.arctan2(d[:, 0], d[:, 2]))); e = np.degrees(np.arcsin(d[:, 1])) + rough; return np.clip((e - np.interp(a, line[0], line[1])) / soft + .5, 0, 1)


def beard(p, L):
    """How thick a beard grows at a point (0 to 1), and how long the hairs are in millimetres"""
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]; mouth = np.abs(L[61] - L[291])[0] / 2; ym, chin = L[0][1], L[199][1]; turn = np.degrees(np.arctan2(x, z + 78))
    # upper edge: from the ear down across the cheek to the moustache; lower edge: under the jaw
    top = np.interp(turn, [0, 14, 20, 27, 40, 55, 68, 80, 90], [ym + 12, ym + 12, ym + 9, ym - 1, ym + 8, ym + 20, ym + 40, ym + 58, ym + 66]); low = np.interp(turn, [0, 40, 60, 75, 85], [chin - 30, chin - 26, chin - 2, chin + 24, chin + 44]); s = np.clip((top - y) / 7 + .5, 0, 1) * np.clip((y - low) / 14 + .3, 0, 1) * np.clip((96 - turn) / 8, 0, 1)
    goat = np.exp(-np.maximum(x - 17, 0) ** 2 / 2 / 8 ** 2) * (y < ym + 14); under = np.exp(-((x / 11) ** 2 + ((y - (L[17][1] - 6)) / 4.5) ** 2) ** 2 * .7) * .25; side = np.clip((x - mouth + 4) / 6, 0, 1) * np.clip((mouth + 13 - x) / 8, 0, 1) * np.exp(-((y - (L[17][1] - 4)) / 9) ** 2) * .35
    neck = np.clip((chin - 7 - y) / 8, 0, 1); d = s * (.56 + .44 * goat) * (1 - under) * (1 - side) * (1 - .85 * neck); return d, (4.2 + 6.0 * goat * np.clip((ym + 20 - y) / 30, .55, 1)) * (1 - .55 * neck) * np.clip(1.15 - turn / 160, .6, 1)


def skin(pa, base, who):
    """Colour (0 to 1, as a screen shows it) and relief of the head: height, shine, how much light comes through"""
    p, L = pa.p, pa.L; x, y, z = p.T; c0 = look_up(base, pa.uv) / 255; g0 = c0 @ [.3, .59, .11]; grain = g0 / np.maximum(pa.blur(g0, 2.2), .05); grain = np.clip(grain, .8, 1.15); he = who == 'm'
    tone = rgb(190, 142, 113) if he else rgb(212, 169, 145); C = np.tile(tone, (len(p), 1)); mix = lambda C, col, k: C * (1 - k[:, None]) + col * k[:, None]
    # broad colour: yellower brow, red cheeks, nose, ears and chin, brown and violet round the eyes
    C = mix(C, rgb(209, 163, 126) if he else rgb(226, 186, 158), .55 * np.clip(pa.spot(151, 26) + pa.spot(9, 16), 0, 1)); red = rgb(196, 118, 98) if he else rgb(222, 126, 112); ch = pa.spot(205, 13) + pa.spot(425, 13) + .7 * pa.spot(117, 11) + .7 * pa.spot(346, 11); C = mix(C, red, np.clip(ch, 0, 1) * (.26 if he else .42)); C = mix(C, red, np.clip(pa.spot(4, 8) + .8 * pa.spot(48, 6) + .8 * pa.spot(278, 6), 0, 1) * (.42 if he else .34)); C = mix(C, red, pa.spot(199, 9) * .22)
    ear = np.clip((pa.ear - .88) / .10, 0, 1); C = mix(C, rgb(205, 122, 100), ear * .24)
    for s in (-1, 1):
        lo, up = pa.line(UNDER[s], 5.5)[0], pa.line(OVER[s], 4.5)[0]; trough = pa.spot(230 if s < 0 else 450, 5.5, (1.6, .8, 1)); C = mix(C, rgb(160, 104, 92) if he else rgb(186, 126, 120), np.clip(lo * (.38 if he else .24) + up * (.50 if he else .42) + trough * (.32 if he else .14), 0, .8)); C = mix(C, rgb(196, 98, 88), np.clip(pa.line(UNDER[s], .8)[0] * .34 + pa.line(OVER[s], .6)[0] * .25, 0, 1))
    C *= (1 + (1 if he else .55) * (.030 * pa.noise(9, 2) + .024 * pa.noise(3.2) + .018 * pa.noise(1.2, 0)))[:, None]; C[:, 0] *= 1 + .012 * pa.noise(5); C *= grain[:, None] ** .8
    fr = np.clip(pa.noise(2.6, 0) - 2.35, 0, 1) * (.35 if he else .55); C = mix(C, rgb(140, 88, 66), fr)
    H = np.zeros(len(p)); G = np.full(len(p), .46)                                             # height in millimetres; shine
    # pores: cells of about .8 mm on nose, cheeks and brow, finer elsewhere
    big = np.clip(pa.spot(4, 14) + .8 * (pa.spot(50, 14) + pa.spot(280, 14)) + .5 * pa.spot(9, 20) + .35, 0, 1); seed = pa.rnd.random((int(5.2e4), 3)) * [170, 210, 150] + [-85, -125, -105]; t = cKDTree(p); _, near = t.query(seed, distance_upper_bound=1.2); near = near[near < len(p)]; d, _ = cKDTree(p[near]).query(p, distance_upper_bound=1.5); d = np.minimum(d, 1.5); pore = np.exp(-(d / .20) ** 2); H -= pore * .055 * big; C *= (1 - pore * .10 * big)[:, None]
    H += .022 * pa.noise(.9, 0) + .03 * pa.noise(2.4, 0)
    def crease(pts, w, deep, tint=.12, wob=1.2):
        nonlocal H, C
        q = np.array([L[c] if np.isscalar(c) else c for c in pts], float); k, g = pa.line(q, w); e = np.sin(np.pi * np.clip(g * .96 + .02, 0, 1)) ** .6 * (1 + .25 * pa.noise(wob * 3)); H -= k * deep * e; C = C * (1 - (k * tint * np.clip(e, 0, 1.2))[:, None] * [.8, 1, 1.05]); 
    for s, f in ((-1, 1), (1, -1)):
        nl = [[s * 19, L[48][1] + 4, L[48][2]], [s * 27, L[48][1] - 8, 8], [s * 33, L[61][1] + 8, 4], [s * 35, L[61][1] - 2, 1]]; crease(nl, 1.5, .34 if he else .10, .16 if he else .02); tr = L[UNDER[s]]; crease([tr[0] + [0, -4, 0], tr[2] + [0, -6.5, 0], tr[4] + [0, -8, 0], tr[6] + [s * 2, -7, -1]], 1.1, .20 if he else .12, .10); crease([tr[1] + [0, -2.8, 0], tr[3] + [0, -3.6, 0], tr[5] + [0, -3.4, 0], tr[7] + [0, -2, 0]], .7, .12, .08)
        ov = L[OVER[s]]; crease([ov[0] + [s, 3.2, 0], ov[2] + [0, 4.4, 0], ov[4] + [0, 4.6, 0], ov[6] + [0, 3.4, 0], ov[8] + [s * 3, 0, -2]], .75, .30, .20)
        for i, (a, b) in enumerate(((4, 7), (0, 8), (-4, 8), (-8, 6)) if he else ((1, 5), (-3, 5))): o = L[33 if s < 0 else 263]; crease([o + [s * 4, a * .5, -2], o + [s * (4 + b), a, -6], o + [s * (5 + b * 1.6), a * 1.6, -10]], .5, .13 if he else .05, .07 if he else .03)
    if he:
        for i, h in enumerate((24, 33.5, 43)): crease([[-40, h - 3, -4], [-22, h + 1.5, 9], [0, h - 1, 13], [22, h + 2, 9], [40, h - 2, -4]], .95, .13, .06, 2.5)
        crease([[-5, 6, 15], [-6, 14, 17], [-5, 21, 17]], .9, .14, .07); crease([[5, 6, 15], [6.5, 14, 17], [6, 20, 17]], .9, .11, .06)
    else: crease([[-30, 34, 6], [0, 31, 14], [30, 34.5, 6]], .8, .035, .015, 2.5)
    # lips
    lip = pa.area(LIPS, .55, -10); rim = pa.area(LIPS, 1.6, -10); lc = rgb(180, 106, 94) if he else rgb(190, 107, 105); C = mix(C, lc * (1 + .05 * pa.noise(2, 0))[:, None], lip * .82); ridge = np.sin((x + 1.4 * pa.noise(3)) * 5.2) * .5 + pa.noise(.8, 0) * .4; H += lip * (.05 * ridge - .02); G += lip * (.13 if he else .2); C *= (1 - .10 * np.clip(rim - lip, 0, 1))[:, None]; mid = pa.line([78, 81, 13, 311, 308], .8)[0]; C = mix(C, rgb(112, 48, 44), mid * .65)
    # shine: forehead, nose, chin more; cheeks and eyelids less
    G += .10 * np.clip(pa.spot(151, 26) + pa.spot(4, 11) + pa.spot(6, 9), 0, 1) - .05 * np.clip(pa.spot(205, 16) + pa.spot(425, 16), 0, 1) + (.05 * np.clip((y - 45) / 20, 0, 1) if he else 0) + .02 * pa.noise(4)
    # moles
    for (q, r, k) in ([((-24, 36, 9), .9, .55), ((17, -92, 14), .7, .35)] if he else [((41, -24, 6), 1.0, .85), ((-15, -47, 20), .6, .5), ((30, -46, 10), .55, .45), ((-38, -40, 7), .5, .4)]): d = np.linalg.norm((p - q) * [1, 1, .4], axis=1); m = np.clip(1.4 - d / r, 0, 1); C = mix(C, rgb(66, 38, 30), m * k); H += m * .12
    # brows: the shade between the hairs
    for s in (-1, 1): a, b = BROW[s]; m = pa.area(a + b[::-1], 1.0, -40); C = mix(C, rgb(52, 36, 30) if he else rgb(40, 27, 24), m * (.62 if he else .74))
    # hair of the head: for him cropped to the skin, thick at the sides and thin on top; for her the shade under the locks
    dots = np.clip(pa.noise(.42, 0) * .55 + .45, 0, 1.3)
    if he:
        side = crowned(p, HIS, 26, 7 * pa.noise(9, 2) + 4 * pa.noise(3)) * np.clip(1.15 - np.clip((np.degrees(np.arcsin(np.clip((y + 14) / np.linalg.norm(p - CROWN, axis=1), -1, 1))) - 42) / 26, 0, 1), .10, 1) * (1 - ear); C = mix(C, rgb(54, 48, 45), np.clip(side * (.50 + .30 * dots), 0, .82)); H += side * dots * .05; G -= .34 * side
        d, _ = beard(p, L); C = mix(C, rgb(58, 52, 50), np.clip(d * (.54 + .28 * dots), 0, .86) * (1 - lip) * (1 - ear)); H += d * dots * .03; G -= .08 * d; pa.dark = side; pa.beard = d
    else: m = crowned(p, (HERS[0], np.array(HERS[1]) + 9), 13, .8 * pa.noise(5, 2) + .8 * pa.noise(1.2)) * (1 - ear); m = m * np.clip(.93 + .10 * pa.noise(1.1, 0), 0, 1); C = mix(C, rgb(44, 32, 28), m * .95); G -= .44 * m
    thin = np.clip(ear + .5 * pa.spot(4, 7) + .5 * (pa.spot(48, 4) + pa.spot(278, 4)), 0, 1); return np.clip(C, 0, 1), np.stack([np.clip(.5 + H / 1.2, 0, 1), np.clip(G, 0, 1), thin], 1)


HERS = ([0, 15, 30, 42, 54, 66, 78, 92, 104, 125, 180], [47, 46, 42, 36, 27, 16, 4, -8, -20, -34, -40])
HIS = ([0, 36, 46, 54, 61, 66, 72, 100, 112, 130, 180], [84, 78, 64, 46, 22, 0, -50, -50, -18, -25, -29])


# ---- short hairs: brows, lashes, beard, stubble. Each: root, direction and length, bend, colour, and the point of the skin it stands on
def sown(P, N, F, dens, n, rnd):
    """n places on the surface, more where dens is high. Gives the places, the normals and the corners with their shares"""
    a, b, c = (P[F[:, i]] for i in range(3)); w = np.linalg.norm(np.cross(b - a, c - a), axis=1) * np.maximum(dens[F].mean(1), 0); f = rnd.choice(len(F), n, p=w / w.sum()); u, v = rnd.random((2, n)); m = u + v > 1; u[m], v[m] = 1 - u[m], 1 - v[m]; q = np.stack([1 - u - v, u, v], 1); at = lambda X: (X[F[f]] * q[..., None]).sum(1); M = at(N); return at(P), M / np.linalg.norm(M, axis=1, keepdims=True), F[f][np.arange(n), q.argmax(1)]


unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def short_hair(who, p, N, F, L, line, ear, rnd):
    """p in millimetres as in Paint, N, F: the skin of the head. line: points along the edge of a lid and the points of the skin there"""
    he = who == 'm'; R = []                                                                    # root, direction, length, bend, dark, grey, width, point
    def put(q, d, l, b, dark, grey, w, i): R.append(np.concatenate([q, unit(d), np.broadcast_to(l, (len(q),))[:, None], b, np.broadcast_to(dark, (len(q),))[:, None], np.broadcast_to(grey, (len(q),))[:, None], np.broadcast_to(w, (len(q),))[:, None], i[:, None]], 1))
    from matplotlib.path import Path
    for s in (-1, 1):                                                                          # brows: up at the inner end, outwards along the arch, down from the upper edge
        a, b = (np.array([L[i] for i in q])[:, :2] for q in BROW[s]); grow = 1.0 if he else .8; mid = (a + b) / 2; a = mid + (a - mid) * (1 + grow / 4); b = mid + (b - mid) * (1 + grow / 4); poly = Path(np.concatenate([a, b[::-1]])); d = np.array([poly.contains_point(q) for q in p[:, :2]]) * (p[:, 2] > -30.); d = np.where(d > 0, 1., 0.); q, n, i = sown(p, N, F, d + .12 * (np.min(np.linalg.norm(p[:, None, :2] - np.concatenate([a, b])[None], axis=2), 1) < 3) * (p[:, 2] > -30), 1150 if he else 1250, rnd)
        t = np.clip((np.abs(q[:, 0]) - np.abs(mid[0, 0])) / (np.abs(mid[-1, 0]) - np.abs(mid[0, 0])), 0, 1); up = np.array([np.interp(tt, np.linspace(0, 1, 5), a[:, 1]) for tt in t]), np.array([np.interp(tt, np.linspace(0, 1, 5), b[:, 1]) for tt in t]); h = np.clip((q[:, 1] - up[0]) / np.maximum(up[1] - up[0], 1), 0, 1); slope = np.gradient(mid[:, 1], mid[:, 0]); sl = np.interp(t, np.linspace(0, 1, 5), slope) * s
        dy = np.interp(t, [0, .15, .4, 1], [1.5, .75, .28, .0]) + sl * .9 - (h - .45) * np.interp(t, [0, .3, 1], [.1, .9, .7]); d = np.stack([np.full(len(q), s * 1.), dy, 0 * t], 1) + rnd.normal(0, .16, (len(q), 3)); d = d - n * (d * n).sum(1, keepdims=True); put(q, unit(d) + n * .16, rnd.uniform(5, 8.2, len(q)) * np.interp(t, [0, .2, .7, 1], [.8, 1, .95, .7]) * (1 if he else .92), -n * .28, rnd.uniform(.0, .5, len(q)) if he else rnd.uniform(0, .25, len(q)), (rnd.random(len(q)) < (.05 if he else 0)) * 1., .070, i)
    for s in (-1, 1):                                                                          # lashes along the edges of the lids
        for q, idx, upper in line[s]:
            m = (300 if upper else 120) if not he else (120 if upper else 55); t = np.sort(rnd.random(m)); k = np.linspace(0, 1, len(q)); r = np.stack([np.interp(t, k, q[:, c]) for c in range(3)], 1); j = idx[np.abs(k[None] - t[:, None]).argmin(1)]; fan = (t - .45) * 1.1 * s; v = np.stack([fan * .8, np.full(m, .02 if upper else -.55), np.full(m, 1.)], 1) + rnd.normal(0, .07, (m, 3)); l = np.interp(t, [0, .3, .8, 1], [.5, .85, 1, .7]) * ((7.6 if upper else 3.6) if not he else (6.0 if upper else 3.0)) * rnd.uniform(.75, 1.05, m); put(r, v, l, np.tile([0, .62 if upper else -.25, -.1], (m, 1)) * (1 if not he else .7), np.zeros(m), np.zeros(m), (.052 if upper else .042) if not he else (.056 if upper else .044), j)
    if he:
        d, l = beard(p, L); poly = Path(np.array([L[c][:2] for c in LIPS]) * [1, 1]); inside = poly.contains_points(p[:, :2]) & (p[:, 2] > -10); d = d * ~inside * (ear < .93); q, n, i = sown(p, N, F, d ** 1.1, 21000, rnd); ql = np.interp(np.arange(len(q)), np.arange(len(q)), l[i]); x, y = q[:, 0], q[:, 1]; lip = (y > L[0][1] - 6) & (np.abs(x) < 30)
        v = np.stack([x * .012, np.full(len(q), -1.), np.zeros(len(q))], 1); v[lip] = np.stack([np.sign(x[lip]) * (.35 + np.abs(x[lip]) / 22), -np.ones(lip.sum()) * .85, np.zeros(lip.sum())], 1); side = np.abs(x) > 40; v[side, 2] += .5; v += rnd.normal(0, .14, v.shape); v -= n * (v * n).sum(1, keepdims=True); chin = np.exp(-((x / 19) ** 2 + ((y - L[199][1]) / 17) ** 2)); grey = rnd.random(len(q)) < .07 + .62 * chin + .10 * np.clip((np.abs(x) - 30) / 30, 0, 1) * (y < L[61][1]); put(q, unit(v) + n * rnd.uniform(.18, .5, (len(q), 1)), ql * rnd.uniform(.6, 1.0, len(q)), unit(v) * .3 - n * .12, rnd.uniform(0, .6, len(q)), grey * rnd.uniform(.7, 1, len(q)), rnd.uniform(.070, .105, len(q)), i)
        side = crowned(p, HIS, 20); e = np.degrees(np.arcsin(np.clip((p[:, 1] + 14) / np.linalg.norm(p - CROWN, axis=1), -1, 1))); dens = side * np.clip(1.2 - np.clip((e - 40) / 26, 0, 1), .06, 1) * (ear < .93); q, n, i = sown(p, N, F, dens, 15000, rnd); v = np.stack([q[:, 0] * .004, -np.ones(len(q)), np.full(len(q), .35)], 1) + rnd.normal(0, .3, (len(q), 3)); v -= n * (v * n).sum(1, keepdims=True); put(q, unit(v) * .8 + n * .75, rnd.uniform(1.1, 2.3, len(q)) * np.clip(dens[i] + .3, .4, 1), -n * .1, rnd.uniform(0, .6, len(q)), (rnd.random(len(q)) < .10) * .45, .06, i)
    else:                                                                                      # her: fine hair that lies on the head under the locks, away from the parting, and the short ones along the edge
        d0 = p - CROWN; full = crowned(p, HERS, 9) * (ear < .4); q, n, i = sown(p, N, F, np.clip((full - .42) / .5, 0, 1) * (p[:, 1] > -30) * (1 + 1.6 * np.exp(-((p[:, 0] - 6) / 14) ** 2)), 15000, rnd); u = unit(q - CROWN); front = np.clip(u[:, 2], 0, 1); part = 8.7 - 3.4 * np.clip((q[:, 2] - CROWN[2]) / 69, 0, 1); side = np.sign(q[:, 0] - part); v = np.stack([side * (.45 + .75 * front), .05 * u[:, 1] - .25 - .2 * np.abs(u[:, 0]), -.60 * front - .12], 1) + rnd.normal(0, .10, (len(q), 3)); v = unit(v - n * (v * n).sum(1, keepdims=True)); edge = np.clip(1.6 - 1.6 * full[i], 0, 1); put(q, v + n * .10, rnd.uniform(16, 25, len(q)) * (1 - .55 * edge), v * 0 - n * .10, rnd.uniform(0, .35, len(q)), np.zeros(len(q)), rnd.uniform(.10, .18, len(q)) * (1 - .62 * edge), i)
    R = np.concatenate(R); R = R[rnd.permutation(len(R))]; return R


# ---- parts
def eyeball(c, r):
    """An eyeball as rows from the middle of the pupil outwards, with the cornea standing out a little"""
    P, T, F = [], [], []; rows, seg = 18, 32
    for i in range(rows + 1):
        a = (i / rows) ** 1.25 * 1.75; k = r + (r * .045 * max(1 - (a / .44) ** 2, 0) ** .8)
        for j in range(seg + 1): b = j / seg * 2 * math.pi; P.append(c + k * np.array([math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)])); T.append([.5 + a / 4 * math.cos(b), .5 + a / 4 * math.sin(b)])
    for i in range(rows):
        for j in range(seg): q = i * (seg + 1) + j; F.append(([q, q + seg + 1, q + seg + 2, q + 1],) * 2)
    return np.array(P), np.array(T), F


def one_bone(n, bone): w = np.zeros((n, len(KEEP))); w[:, KEEP.index(bone)] = 1; return w


class Sheet:
    """The second picture of a person: hands, neck, mouth, shoes and the colours of the clothes"""
    def __init__(self, w=2048, h=1024): self.s = (w, h); self.im = np.zeros((h, w, 3)) + .5; self.nm = np.zeros((h, w, 3)) + [.5, .5, .5]

    def put(self, box, at, draw):
        """box: part of the texture plane (0 to 1, from the top left); at: x, y, w, h here; draw(u, v) gives colours and relief for a grid. Returns the way from texture points to here"""
        x, y, w, h = at; u, v = np.meshgrid(box[0] + (np.arange(w) + .5) / w * (box[2] - box[0]), 1 - (box[1] + (np.arange(h) + .5) / h * (box[3] - box[1]))); c, n = draw(np.stack([u, v], -1)); self.im[y:y + h, x:x + w] = c
        if n is not None: self.nm[y:y + h, x:x + w] = n
        k = np.array([w / (box[2] - box[0]), h / (box[3] - box[1])]) / self.s; o = np.array([x, y]) / self.s - np.array(box[:2]) * k; return lambda T: np.stack([T[:, 0], 1 - T[:, 1]], 1) * k + o


# ---- long hair: the line each lock follows when all is still
def locks(P, N, skull, C, line, rnd, count=1700, K=16):
    """P, N: what the hair lies on (right, forward, up; metres); skull: which of it is the head; C: the middle of the skull"""
    tree = cKDTree(P); out = []; i = np.arange(count) + .5; z = 1 - 2 * i / count; f = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.sin(f) * np.sqrt(1 - z * z), np.cos(f) * np.sqrt(1 - z * z), z], 1); H, HN = P[skull], N[skull]; U = H - C; U /= np.linalg.norm(U, axis=1, keepdims=True); near = cKDTree(U)
    m = (np.abs(np.abs(P[:, 0]) - .12) < .02) & ~skull; top_y = P[m][np.argsort(P[m][:, 2])[-12:], 1].mean()        # where the shoulders are highest
    for d in D:
        d = d + rnd.normal(0, .02, 3); d /= np.linalg.norm(d); a = abs(math.degrees(math.atan2(d[0], d[1]))); e = math.degrees(math.asin(d[2]))
        if e < np.interp(a, *line) + 1: continue
        w, j = near.query(d, 6); p = H[j].mean(0); m = HN[j].mean(0); m /= np.linalg.norm(m); part = .009 - .003 * np.clip(p[1] / .08, 0, 1); side = np.sign(p[0] - part) or 1.; layer = rnd.random(); front = np.clip(math.cos(math.radians(a)), 0, 1); top = np.clip(d[2], 0, 1); edge = np.clip(1 - (e - np.interp(a, *line)) / 14, 0, 1)
        L = rnd.uniform(.34, .42) * (1 - .16 * (e < 0)) * (1 - .10 * front * edge); back = np.clip((a - 80) / 50, 0, 1); v = m * (.22 + .25 * (1 - edge)) + np.array([side * (.45 + .75 * front * (1 - .4 * top)) * (1 - back) + rnd.uniform(-.3, .3) * back, -.60 * front - .12, .05 * top]); v /= np.linalg.norm(v); p = p - m * .0015; path = [p]; st = .008; wide = rnd.normal(0, 1, 3) * [.10, .10, 0]; fore = np.clip((98 + rnd.uniform(-34, 34) - a) / 16, -1, 1); far = (.088 if fore > 0 else .085) + .058 * layer
        for s in range(int(L / st)):
            q = s * st; v = v + np.array([0, 0, -1.]) * (.07 + .10 * min(q / .14, 1)) + wide * .10 * np.clip(q / .15, 0, 1); v /= np.linalg.norm(v); o = p; p = p + v * st; _, g = tree.query(p, 3); b = P[g].mean(0); m = N[g].mean(0); m /= max(np.linalg.norm(m), 1e-6); h = (p - b) @ m
            want = .003 + (.004 + .012 * layer) * min(q / .06, 1) + .046 * layer ** 1.3 * np.clip((C[2] + .045 - p[2]) / .11, 0, 1); inside = np.linalg.norm(p - b) < .09
            if inside: p = p + m * (want - h) * (.6 if h < want else .3 * np.clip((p[2] - C[2] + .10) / .10, 0, 1))
            if p[1] > C[1] + .030 and C[2] - .20 < p[2] < C[2] + .060:                          # stays out of the face
                k = .073 + .016 * layer
                if abs(p[0]) < k: p[0] += (side * k - p[0]) * .35
            if p[2] < C[2] - .20 and p[1] > C[1] - .02 and abs(p[0]) < .055: p[0] += (side * .055 - p[0]) * .2
            low = np.clip((C[2] - .030 - p[2]) / .06, 0, 1)                                              # over the shoulder it falls to the front or to the back, not along the arm
            p[1] += fore * st * 1.1 * low * np.clip(1.25 - np.sign(fore) * (p[1] - top_y) / .055, 0, 1)
            if abs(p[0]) > far: p[0] += (np.sign(p[0]) * far - p[0]) * .45 * low
            v = v * .35 + unit(p - o) * .65; v /= np.linalg.norm(v); path.append(p)
        Q = np.array(path)
        for _ in range(4): Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
        s = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); t = np.linspace(0, 1, K) ** 1.12 * s[-1]; out.append(np.stack([np.interp(t, s, Q[:, c]) for c in range(3)], 1))
    G = np.array(out); return G[rnd.permutation(len(G))]


def drape_(name, *a, **k):
    """Cloth takes a minute to fall; what has not changed since the last run is taken from there"""
    import hashlib, tempfile
    h = hashlib.sha1(); [h.update(np.ascontiguousarray(x).tobytes() if isinstance(x, np.ndarray) else repr(x).encode()) for x in a + (sorted(k.items()), open(drape.__file__).read())]; p = os.path.join(tempfile.gettempdir(), f'drape-{name}-{h.hexdigest()[:12]}.npz')
    if not os.path.exists(p): np.savez(p, *drape.hang(KEEP, *a, **k))
    r = np.load(p); return r['arr_0'], r['arr_1'], r['arr_2']


def sweater(body, arm, collar=.03, band=.066, off=.006):
    """How a sweater is cut: much wider than who wears it, close at neck, cuffs and hem"""
    def cut(P, W):
        k = W[:, [i for i, n in enumerate(KEEP) if n.split('.')[0] in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist') or n.startswith('finger')]].sum(1); k = np.clip(k * 1.5 - .3, 0, 1); z = P[:, 2]; top, low = z.max(), z[k < .1].min(); out = np.abs(P[:, 0]); end = out.max(); cuff = np.clip((out - end + band) / .012, 0, 1) * (k > .9); edge = np.clip((low + band - z) / .012, 0, 1) * (k < .2); neck = np.clip(1 - (top - z) / collar, 0, 1) * (k < .1); near = np.clip(1 - (top - z) / .10, 0, 1) * (1 - k)
        wide = body * (1 - k) + arm * k; wide = wide + (1.0 - wide) * near; wide = wide * (1 - cuff) + 1.02 * cuff; wide = wide * (1 - edge) + 1.0 * edge; tall = 1 + (.05 * (1 - k) + .06 * k) * np.clip(np.where(k > .5, end - out - .07, z - low - .09) / .12, 0, 1); return wide, np.where(near > .3, 1.0, tall), np.maximum(np.clip(neck * 2, 0, 1), np.clip((out - end + .03) / .02, 0, 1) * (k > .9) * .55), np.full(len(P), off), np.maximum(np.maximum(cuff, edge), np.clip((collar + .006 - (top - z)) / .008, 0, 1) * (k < .1))
    return cut


def trousers(hip, knee, foot, off=.004):
    def cut(P, W): z = P[:, 2]; top, low = z.max(), z.min(); t = (z - low) / (top - low); return np.interp(t, [0, .5, .78, .93, 1], [foot, knee, hip, 1.04, 1.0]), np.full(len(P), 1.025), np.clip((t - .94) / .03, 0, 1), np.full(len(P), off), np.zeros(len(P))
    return cut


def tiger(uv, m):
    """Black lines that run like the stripes of a tiger over yellow knitwear, some of them filled with purple. uv: grid of pattern points; m: metres to one unit of it"""
    rnd = np.random.default_rng(21); p = uv * m; h, w = p.shape[:2]; px = (p[0, -1, 0] - p[0, 0, 0]) / w; field = lambda mm, seed: (lambda g: (g - g.mean()) / g.std())(gaussian_filter(np.random.default_rng(seed).normal(size=(h, w)), mm / 1000 / px)); x, y = p[..., 0], p[..., 1]
    a = field(62, 1) * 1.75 + field(26, 2) * .30; b = x * 25 + y * 6 + a;     g = np.maximum(np.hypot(*np.gradient(b, px)), 5); more = gaussian_filter(np.clip((23 - g) / 7, 0, 1), .006 / px); far = lambda b, g: np.abs((b % 1) - .5) / g * 1000; half = 3.3 + .9 * field(16, 3) + .45 * field(5, 4)      # millimetres to the middle of a line and its half width; where lines run far apart more of them grow in between
    line = np.clip(half - far(b, g) + .5, 0, 1) * np.clip((field(30, 5) + 1.35) / .25, 0, 1); two = half * 1.25 * more - far(2 * b, 2 * g) + .5 - 1.2 * (1 - more); line = np.maximum(line, np.clip(two, 0, 1)); k = np.round(b).astype(int); v = map_coordinates(gaussian_filter(np.random.default_rng(8).random((400, 200)), (0, .8)), [k % 400, (y - y.min()) / .034 + k % 7 * 11], order=1, mode='grid-wrap'); s = np.clip((v - .60) / .16, 0, 1); fill = np.clip(far(b, g) - (half + .5) * s - (500 / g) * (1 - s), 0, 1) * (more < .5); C = np.tile(rgb(192, 143, 34), (h, w, 1)); C = C * (1 - fill[..., None]) + rgb(143, 34, 104) * fill[..., None]; C = C * (1 - line[..., None]) + rgb(38, 30, 34) * line[..., None]; return C, None


def seams(faces, ct, colour, m, uv):
    """Plain cloth with the seams where its pieces meet"""
    from PIL import ImageDraw
    h, w = uv.shape[:2]; lo, hi = uv[-1, 0], uv[0, -1]; im = Image.new('L', (w, h)); d = ImageDraw.Draw(im); at = lambda t: ((t[0] - lo[0]) / (hi[0] - lo[0]) * w, (hi[1] - t[1]) / (hi[1] - lo[1]) * h); [d.polygon([at(ct[i]) for i in t], fill=255) for _, t in faces]; px = (hi[0] - lo[0]) * m / w * 1000; far = distance_transform_edt(np.asarray(im) > 0) * px; g = 1 - .30 * np.exp(-(far / 1.6) ** 2) - .13 * np.exp(-((far - 7) / 1.3) ** 2); rnd = np.random.default_rng(3).normal(size=(h, w)); worn = gaussian_filter(rnd, 14); worn /= worn.std(); return np.clip(colour * (g * (1 + .035 * worn))[..., None], 0, 1), None


# ---- what is on the skin
def placed(f, Xb, Tb, uv):
    """Where on the body each texel of a grid lies. f: faces with their corners in the picture; uv: the grid. Gives points, normals and which texels are covered"""
    h, w = uv.shape[:2]; lo, hi = uv[-1, 0], uv[0, -1]; tri, tt = tris(f); S = np.stack([(Tb[:, 0] - lo[0]) / (hi[0] - lo[0]) * (w - 1) + .5, (hi[1] - Tb[:, 1]) / (hi[1] - lo[1]) * (h - 1) + .5, np.zeros(len(Tb))], 1)
    n = np.zeros_like(Xb); fn = np.cross(Xb[tri[:, 1]] - Xb[tri[:, 0]], Xb[tri[:, 2]] - Xb[tri[:, 0]]); [np.add.at(n, tri[:, j], fn) for j in range(3)]; n = unit(n)
    I, A, _ = raster(S, np.concatenate([Xb[tri].reshape(-1, 3), n[tri].reshape(-1, 3)], 1), tt, np.arange(len(tri) * 3).reshape(-1, 3), w, h); return A[..., :3].astype(float), A[..., 3:].astype(float), I >= 0


def inside(poly, x, y, soft):
    """1 inside a shape, 0 outside, soft at the edge. All in millimetres"""
    from PIL import ImageDraw
    s = 8; im = Image.new('L', (120 * s, 120 * s)); ImageDraw.Draw(im).polygon([((a + 60) * s, (b + 60) * s) for a, b in poly], fill=255); a = gaussian_filter(np.asarray(im, float) / 255, soft * s); return map_coordinates(a, [(y + 60) * s, (x + 60) * s], order=1, mode='constant')


# the drawing on the back of his right hand, half of it: across the hand, towards the fingers; millimetres from its middle
WING = [[(5, 4), (12, 13), (37, 25), (35, 17), (30, 9), (11, 2.5)], [(10, .5), (31, 6.5), (27, -3.5), (22, -5), (10, -3)], [(4, 8), (6, 17), (9, 11.5), (12, 14.5), (8, 9), (5, 6)], [(2.2, -4), (7, -5.5), (12, -9), (9.5, -10.5), (15, -15), (10.5, -14.5), (12, -27), (8, -31), (3.4, -14)]]
LEAF = [[(0, 0), (9, 5), (26, 7), (44, 2), (55, -9), (38, -7), (22, -6), (10, -6)], [(6, 12), (17, 19), (34, 18), (47, 10), (33, 11), (19, 10)], [(-2, -12), (10, -12), (24, -15), (36, -23), (21, -24), (7, -20)]]


def inked(col, P, N, X, S):
    """The drawings on his skin: wings on the back of the right hand, grey leaves on the left forearm"""
    j = lambda n, e='head': X[S['joints'][f'{n}____{e}']].mean(0)
    for side, base, tip, a, b, shapes, ink, k in (('R', 'wrist.R', 'finger3-1.R', 'finger2-1.R', 'finger5-1.R', [q for w in WING for q in (w, [(-x, y) for x, y in w])], (54, 60, 60), .86), ('L', 'wrist.L', 'lowerarm01.L', 'finger2-1.L', 'finger5-1.L', LEAF, (96, 104, 104), .62)):
        o = j(base); y = j(tip) - o; far = np.linalg.norm(y); y /= far; x = j(a) - j(b); x -= y * (x @ y); x /= np.linalg.norm(x); n = np.cross(x, y); n = n if n[1] > 0 else -n; c = o + y * (.032 if side == 'R' else .055); d = P - c; u, v, z = (d @ x) * 1000, (d @ y) * 1000, (N @ n); m = (z > -.15) & (np.linalg.norm(d, axis=-1) < .08)
        if side == 'R': u = u * (1 + .25 * np.clip(1 - z, 0, 1)); g = np.max([inside(q, u, v, .35) for q in shapes], 0)
        else: g = np.max([inside(q, v - 10, u, .5) for q in shapes], 0) * (.75 + .25 * np.sin(v * 1.9 + u * .8))
        g = (g * m * k)[..., None]; col = col * (1 - g) + (col * .10 + rgb(*ink) * .90) * g
    return col


def sneaker(path):
    """White trainers with red edges, made out of the scan of a blue pair: its shapes and seams stay, its colours and marks go"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.uint8); import cv2
    hole = np.zeros(a.shape[:2], np.uint8); [cv2.ellipse(hole, c, r, t, 0, 360, 255, -1) for c, r, t in (((493, 835), (26, 16), -20), ((525, 425), (52, 22), -18), ((612, 888), (24, 18), 0))]; a = cv2.inpaint(a, hole, 5, cv2.INPAINT_TELEA).astype(float) / 255; g = a @ [.3, .59, .11]; sat = (a.max(-1) - a.min(-1)) / np.maximum(a.max(-1), .02); blue = np.clip((a[..., 2] - a[..., 0] * 1.25) / .06, 0, 1) * np.clip((sat - .3) / .2, 0, 1); blue = gaussian_filter(blue, 1.2); h, w = g.shape; y, x = np.mgrid[:h, :w]; fine = np.clip(g / np.maximum(gaussian_filter(g, 14), .04), .45, 1.35); white = rgb(226, 223, 215) * (.62 + .38 * fine)[..., None]; sole = (y < 290) & ~((y > 245) & (x > 295) & (x < 720)); cream = np.clip((g - .42) / .12, 0, 1) * (1 - blue); inner = (y > 245) & (y < 510) & (x > 285) & (x < 745); red = rgb(176, 28, 34) * (.55 + .45 * fine)[..., None]; sock = (x > 780) & (y > 865)
    C = white * blue[..., None] + (1 - blue)[..., None] * (red * cream[..., None] + (1 - cream)[..., None] * rgb(196, 190, 180) * (.45 + .55 * fine)[..., None]); C = np.where(inner[..., None], a * [.98, .97, .95], C); C = np.where(sock[..., None], g[..., None] * rgb(235, 233, 228) * 1.25, C); C = np.where(sole[..., None], rgb(178, 172, 162) * (.35 + .75 * fine)[..., None], C); return lambda uv: (np.clip(look_up(C, uv), 0, 1), None)


def band(P, c, a, n=48, slab=.005, off=.0006, reach=.06):
    """A closed line round a finger or a wrist, lying on the skin. c: the middle; a: along the limb"""
    a = a / np.linalg.norm(a); d = P - c; t = d @ a; q = d[(np.abs(t) < slab) & (np.linalg.norm(d, axis=1) < reach)]; e = np.cross(a, [.3, .2, 1.]); e /= np.linalg.norm(e); f = np.cross(a, e); an = np.arctan2(q @ f, q @ e); r = np.hypot(q @ f, q @ e); th = np.arange(n) / n * 2 * np.pi; R = np.array([(lambda m: np.quantile(r[m], .9) if m.any() else np.nan)(np.abs((an - x + np.pi) % (2 * np.pi) - np.pi) < np.pi / n * 2.5) for x in th]); ok = ~np.isnan(R); R = np.interp(th, th[ok], R[ok], period=2 * np.pi); R = gaussian_filter(R, 1.5, mode='wrap') + off; return c + np.cos(th)[:, None] * R[:, None] * e + np.sin(th)[:, None] * R[:, None] * f


def tube(line, r, n=8, flat=None, up=None):
    """A ring of the thickness r along a closed line"""
    m = len(line); T = unit(np.roll(line, -1, 0) - np.roll(line, 1, 0)); c = line.mean(0); out = unit(line - c); out = unit(out - T * (out * T).sum(1, keepdims=True)); B = np.cross(T, out); th = np.arange(n) / n * 2 * np.pi; w = r if flat is None else flat; P = (line[:, None] + out[:, None] * np.cos(th)[None, :, None] * r + B[:, None] * np.sin(th)[None, :, None] * w).reshape(-1, 3); F = [[i * n + j, ((i + 1) % m) * n + j, ((i + 1) % m) * n + (j + 1) % n, i * n + (j + 1) % n] for i in range(m) for j in range(n)]; return P, F


def ball(c, r, axes=np.eye(3), nu=8, nv=5):
    """A bead. r: half its size along the three axes"""
    P = [[0, 0, 1.]] + [[math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)] for a in (np.arange(1, nv) / nv * math.pi) for b in np.arange(nu) / nu * 2 * math.pi] + [[0, 0, -1.]]; P = c + (np.array(P) * r) @ axes; F = [[0, 1 + i, 1 + (i + 1) % nu, 0] for i in range(nu)] + [[1 + j * nu + i, 1 + (j + 1) * nu + i, 1 + (j + 1) * nu + (i + 1) % nu, 1 + j * nu + (i + 1) % nu] for j in range(nv - 2) for i in range(nu)] + [[len(P) - 1, 1 + (nv - 2) * nu + (i + 1) % nu, 1 + (nv - 2) * nu + i, len(P) - 1] for i in range(nu)]; return P, F


SILVER, BLACK, BEAD, PEARL, RED = range(5)
def worn(who, m, Xb, Mb, ear, X, S, hands):
    """Small things on the skin: hoops in the ears, a ring, a string of beads, a red thread"""
    j = lambda n, e='head': X[S['joints'][f'{n}____{e}']].mean(0); Mb = np.asarray(Mb.todense()) if sp.issparse(Mb) else Mb; P = Xb[hands]; W = Mb[hands]; T = cKDTree(P)
    def add(Q, F, look, w=None): _, i = T.query(Q.mean(0) if isinstance(w, str) else Q); w = np.tile(W[i], (len(Q), 1)) if isinstance(w, str) else W[i] if w is None else np.tile(w, (len(Q), 1)); m.add(Q, np.zeros((len(Q), 2)), w, [(tuple(f), tuple(f)) for f in F], 7, None, look)
    head = one_bone(1, 'head')
    for s, k, r in ((('L', 1, .0052),) if who == 'm' else (('L', 1, .0068), ('R', -1, .0068))):
        q = Xb[(ear > .5) & (Xb[:, 0] * k > 0)]; low = q[np.argsort(q[:, 1])[:14]].mean(0); d = unit(np.array([k * .75, 0, .65])); c = low + [0, .0036 - r, 0] - d * .0004; th = np.arange(28) / 28 * 2 * np.pi; add(*tube(c + np.sin(th)[:, None] * r * np.array([0, 1., 0]) + np.cos(th)[:, None] * r * d, .00075 if who == 'w' else .0009), SILVER, head)
    if who == 'm':
        a, b = j('finger4-1.R'), j('finger4-2.R'); c = a + (b - a) * .52; g = band(P, c, b - a, 40, .004, .0003, .02); add(*tube(g, .0007, 8, .0016), SILVER); o = j('wrist.R'); y = unit(j('finger3-1.R') - o); x = j('finger2-1.R') - j('finger5-1.R'); n = unit(np.cross(x, y)); n = n if n[1] > 0 else -n; t = unit(b - a); n = unit(n - t * (n @ t)); p = g[np.argmax((g - c) @ n)]; ax = np.stack([np.cross(n, t), t, n]); add(*tube(p + np.stack([np.cos(q) * .0046 * ax[0] + np.sin(q) * .0056 * ax[1] for q in np.arange(24) / 24 * 2 * np.pi]) + n * .0002, .0007), SILVER, 'one'); add(*ball(p + n * .0002, [.0044, .0054, .0014], ax, 16, 6), BLACK, 'one')
        a, b = j('lowerarm02.R'), j('wrist.R'); g = band(P, b - unit(b - a) * .004, b - a, 96, .006, .0012); le = np.linalg.norm(np.roll(g, -1, 0) - g, axis=1); s = np.concatenate([[0], np.cumsum(le)]); k = int(s[-1] / .0044) // 2 * 2; gg = np.concatenate([g, g[:1]])
        for i in range(k): add(*ball(np.array([np.interp((i + .5) / k * s[-1], s, gg[:, q]) for q in range(3)]), [.0022] * 3), BEAD if i % 2 else PEARL, 'one')
    else:
        a, b = j('lowerarm02.L'), j('wrist.L'); g = band(P, b - unit(b - a) * .002, b - a, 72, .006, .0006); add(*tube(g, .0009, 6), RED); add(*ball(g[10], [.0021, .0017, .0021]), RED, 'one')


# ---- the two of them
def figure(X, S, M, build, tall, eyes, long, flare):
    """Another build under the same head, and the head at its true size. build: shapes and how much of each, against the average one that the heads were made on; eyes: millimetres between the outer corners of the eyes; long: from the tip of the nose to the back of the head; flare: how far the ears are turned out, in radians.
    What lies behind the ears is drawn in to the given length. Gives the points and how much larger the head became"""
    D = np.zeros_like(X); mid = lambda n: X[S['joints'][f'{n}____head']].mean(0)
    for n, k in build: i, d = target(n); D[i] += d * k
    a, b = mid('neck01'), mid('head'); y = np.clip((X[:, 1] - a[1]) / (b[1] - a[1]), 0, 1); head = M[:, [i for i, n in enumerate(KEEP) if n[:4] in ('head', 'jaw', 'eye.', 'orbi')]].sum(1); free = np.ones(len(X), bool); free[[i for f in FACES for i in f]] = False; w = np.where(free, y * y * (3 - 2 * y), head); w[np.abs(X[:, 0]) > 1.3] = 0
    G = sp.coo_matrix((np.ones(len(EDGES)), EDGES.T), shape=(len(X),) * 2).tocsr(); G = G + G.T; deg = np.maximum(np.asarray(G.sum(1)).ravel(), 1)
    for _ in range(14): w = np.where(free, w, .4 * w + .6 * (G @ w) / deg)                       # an even way from the neck to the head
    now = tall / np.ptp(X[~free, 1]) * 1000; k = eyes / (EYE_GAP(X) * now); Y = b + (X - b) * k; e = (X[S['joints']['eye.L____head']].mean(0)[2]) * 0 + EYE_Z(X); z0 = b[2] + (e - b[2]) * k - 78 / now; back = Y[~free, 2].min(); front = Y[~free & (w > .9), 2].max(); want = front - long / now; f = (z0 - want) / max(z0 - back, 1e-6); print('head x%.3f, behind the ears x%.2f' % (k, f)); u = np.maximum(z0 - Y[:, 2], 0) / (z0 - back); Y[:, 2] = np.where(Y[:, 2] < z0, z0 - (z0 - back) * (u - (1 - f) * u * u * (3 - u) / 2), Y[:, 2])
    for side in 'lr':
        i, d = target(f'ears/{side}-ear-trans-up'); g = np.zeros(len(X)); g[i] = np.minimum(np.linalg.norm(d, axis=1) / .2, 1); q = np.where(g > .5)[0]; o = Y[q][np.argsort(-Y[q, 2])[:12]].mean(0); t = flare * (1 if side == 'l' else -1); v = Y - o; c, n = np.cos(t), np.sin(t); T = np.stack([v[:, 0] * c + v[:, 2] * n, v[:, 1], -v[:, 0] * n + v[:, 2] * c], 1) + o; Y = Y + (T - Y) * g[:, None]
    ring = (w > .3) & (w < .7) & ~free; return X + D * (1 - w)[:, None] + ((Y - X) + D[ring].mean(0) * [0, 1, 1]) * w[:, None], k


def skull(X, eye, ear, wide, mid, back):
    """Rounds the head behind the forehead and above the ears. X: metres, x to the left, y up, z forward; ear: how much of an ear a point is; wide: half the breadth of the skull; mid: how far its middle lies behind the eyes; back: from there to the back. The back of the neck goes in under it"""
    c = eye + [0, .030, -mid]; d = X - c; r = np.linalg.norm(d, axis=1); u = d / np.maximum(r, 1e-9)[:, None]; ax = np.where(u[:, 1] > 0, .087, .128), np.where(u[:, 2] > 0, mid + .009, back); want = 1 / np.sqrt((u[:, 0] / wide) ** 2 + (u[:, 1] / ax[0]) ** 2 + (u[:, 2] / ax[1]) ** 2)
    x, y, z = (X - eye).T; s = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); low = np.interp(z, [-.150, -.115], [-.125, .000]); w = s(low, low + np.interp(z, [-.150, -.115], [.095, .045]), y) * s(.004, -.050, z) * (1 - np.clip(ear * 3, 0, 1)) * (np.abs(x) < .12) * (y > -.14); m = np.abs(w * (want - r)); print('skull rounded by up to %.0f mm, on average %.0f' % (m.max() * 1000, m[w > .5].mean() * 1000)); return X + u * (w * (want - r))[:, None]


def carried(L, A, B, hull, near):
    """Marks that lay on A, now on B"""
    d, j = near.query(np.nan_to_num(L), 6); w = 1 / (d + 1e-3) ** 2; w /= w.sum(1, keepdims=True); return L + ((B - A)[hull[j]] * w[..., None]).sum(1)


def plain_edges(f, X, under):
    """Garments come with their edges folded in, two layers that would rub through each other. Takes away what is folded in (hem() of drape.py makes a clean edge) and closes small holes"""
    def rims(f):
        n = {}
        for i, (c, t) in enumerate(f):
            for k in range(len(c)): n.setdefault(tuple(sorted((c[k], c[(k + 1) % len(c)]))), []).append((i, c[k], c[(k + 1) % len(c)], t[k], t[(k + 1) % len(c)]))
        return [v[0] for v in n.values() if len(v) == 1]
    tree = cKDTree(under[0]); gone = 0
    def inner(c): m = X[list(c)].mean(0); d, j = tree.query(m, 12); return unit(np.cross(X[c[2]] - X[c[0]], X[c[-1]] - X[c[1]])) @ unit(under[2][j].mean(0)) < .30
    for _ in range(12):
        bad = {e[0] for e in rims(f) if inner(f[e[0]][0])}
        if not bad: break
        gone += len(bad); f = [q for i, q in enumerate(f) if i not in bad]
    way = {e[2]: (e[1], e[4], e[3]) for e in rims(f)}; seen = set(); shut = 0                      # round a hole the other way
    for s in list(way):
        ring = []; v = s
        while v in way and v not in seen: seen.add(v); ring.append((v, way[v][1])); v = way[v][0]
        if v == s and 3 <= len(ring) <= 10:
            while len(ring) > 4: a, b, c, d = ring[-1], ring[0], ring[1], ring[2] if len(ring) > 5 else None; q = [ring[-1], ring[0], ring[1], ring[2]]; f = f + [([v for v, _ in q], [t for _, t in q])]; ring = [ring[-1]] + ring[2:-1]
            f = f + [([v for v, _ in ring], [t for _, t in ring])]; shut += 1
    print('folded in and taken away', gone, 'faces, holes closed', shut); return f


def person(who, S, M, spec):
    H = np.load(HEADS); V, T, F = obj(f'{DATA}/3dobjs/base.obj'); L = H[who + '_L'].astype(float); X = H[who + '_X'].astype(float); body = [f[:2] for f in F if f[2] == 'body']; near = cKDTree(X[sorted({c for f in body for c in f[0]})]); hull0 = np.array(sorted({c for f in body for c in f[0]})); X0 = X; globals().update(FACES=[f[0] for f in body], EDGES=np.array([(p, q) for c, _ in body for p, q in zip(c, c[1:] + c[:1])]), EYE_GAP=lambda X: np.linalg.norm(L[263] - L[33]), EYE_Z=lambda X: (L[33] + L[263])[2] / 2); X, grown = figure(X, S, M, spec['build'], spec['tall'], *spec['head']); L = carried(L, X0, X, hull0, near); hull = sorted({c for f in F if f[2] == 'body' for c in f[0]}); lo = X[hull, 1].min(); s = spec['tall'] / (X[hull, 1].max() - lo); fit = lambda Y: (Y - [0, lo, 0]) * s; X = fit(X); L = fit(L); eye = (L[33] + L[263]) / 2; rnd = np.random.default_rng(11)
    ear = np.zeros(len(V))
    for k in 'lr': i, d = target(f'ears/{k}-ear-trans-up'); ear[i] = np.minimum(np.linalg.norm(d, axis=1) / .2, 1)
    X[hull] = skull(X[hull], eye, ear[hull], *spec['skull'])
    move = np.zeros((len(MORPH), len(V), 3))
    for k, (_, q) in enumerate(MORPH):
        for n, w in q: i, d = target(UNIT + n); move[k, i] += d * w * s
    m = Mesh(); sheet = Sheet(); hide = set(); wear = [(Cloth(p), q) for p, q in spec['wear']]
    for c, q in wear: hide |= set(c.hide) if q.get('hide', True) else set()
    islands = lambda c: 'head' if .635 < c[0] and .15 < c[1] < .83 else 'mouth' if c[0] > .75 and c[1] < .145 else 'eyes' if c[0] < .16 and .54 < c[1] < .64 else 'rest'
    kind = [islands(T[t].mean(0)) for _, t in body]; kind = ['none' if k == 'mouth' and np.linalg.norm(X[list(c)].mean(0) - L[13]) > .13 else k for k, (c, _) in zip(kind, body)]; seen = [k == 'head' or k == 'mouth' or (k == 'rest' and not all(i in hide for i in c)) for (c, _), k in zip(body, kind)]; FB = [f for f, a in zip(body, seen) if a]; kind = [k for k, a in zip(kind, seen) if a]
    R, RT, G = refine(FB, len(V), len(T)); Z = keep_size(R, len(V)); big = R @ Z; Xb = big @ X; Tb = RT @ T; Mb = R @ M; Db = np.array([big @ d for d in move]); base = np.asarray(Image.open(spec['skin']).convert('RGB')).astype(float)
    part = lambda n: [(c, t) for c, t, f in G if kind[f] == n]; FH = part('head'); tri, _ = tris(FH); n = np.zeros_like(Xb); fn = np.cross(Xb[tri[:, 1]] - Xb[tri[:, 0]], Xb[tri[:, 2]] - Xb[tri[:, 0]])
    for j in range(3): np.add.at(n, tri[:, j], fn)
    n = unit(n); pa = Paint(Xb, n, Tb, FH, L, eye, big @ ear, grown); C, relief = skin(pa, base, who); m.add(Xb, pa.at(Tb), Mb, FH, 0, Db)
    if '-look' in sys.argv: return pa, C, relief, Xb, FH, n
    # inside of the mouth, teeth, tongue
    wet = lambda uv: (np.clip(look_up(base, uv) / 255 * [.62, .40, .40], 0, 1), None); u = sheet.put((.75, .855, .935, .99), (1892, 0, 156, 156), wet); m.add(Xb, u(Tb), Mb, part('mouth'), 5, Db)
    for p, at, col in ((f'{SYS}/teeth/teeth_base/teeth_base.mhclo', (1764, 0, 128, 128), rgb(236, 226, 206)), (f'{SYS}/tongue/tongue01/tongue01.mhclo', (1764, 128, 128, 64), rgb(176, 92, 88))):
        c = Cloth(p); Y = c.fit(X); DY = np.array([c.fit(X + d) - Y for d in move]); im = np.asarray(Image.open([f'{os.path.dirname(p)}/{f}' for f in sorted(os.listdir(os.path.dirname(p))) if f.endswith('.png') and 'norm' not in f.lower()][0]).convert('RGB')).astype(float); t = np.array([c.T[t] for f in c.F for t in f[1]]); box = (max(t[:, 0].min(), 0), max(1 - t[:, 1].max(), 0), min(t[:, 0].max(), 1), min(1 - t[:, 1].min(), 1)); u = sheet.put(box, at, lambda uv: (np.clip(look_up(im, uv) / 255, 0, 1) * .6 + .4 * col * np.clip(look_up(im, uv).mean(-1, keepdims=True) / 200, 0, 1.1), None)); m.add(Y, u(c.T), c.carry(M), [f[:2] for f in c.F], 5, DY, 1 if 'teeth' in p else 0)
    # eyes
    balls = {}
    for a, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
        c = sorted({i for f in F if f[2] == g for i in f[0]}); q = X[c]; o = q[:, :].mean(0); rim = (q.max(0) + q.min(0)) / 2; r = (np.ptp(q[:, 0]) + np.ptp(q[:, 1])) / 4; o = np.array([rim[0], rim[1], q[:, 2].max() - r]); P, U, E = eyeball(o, r); balls[a] = (o, r);  m.add(P, U, one_bone(len(P), 'eye.' + a), E, 4)
    m.head = m.n; tone = spec['tone']; 
    def flesh(uv, even):
        """Hands and neck. even: how far the colours of the picture are levelled out"""
        a = look_up(base, uv) / 255; g = a @ [.3, .59, .11]; big = np.stack([gaussian_filter(a[..., c], 60) for c in range(3)], -1); fine = np.clip(g / np.maximum(gaussian_filter(g, 9), .05), .85, 1.12)[..., None]; return np.clip(tone * fine ** (.7 - .5 * even) * (big / np.median(a.reshape(-1, 3), 0)) ** (.25 * (1 - even)) * np.clip(a / np.maximum(big, .05), .6, 1.4) ** (.8 * (1 - even)), 0, 1), None
    base_of_neck = X[S['joints']['neck01____head']].mean(0)[1]; rest = part('rest'); boxes = (((.35, .80, .775, 1.), (0, 0, 1088, 512), 0), ((.20, .015, .565, .185), (1092, 0, 512, 240), 1))
    for box, at, even in boxes:
        f = [q for q in rest if all(box[0] <= Tb[t][0] <= box[2] and box[1] <= 1 - Tb[t][1] <= box[3] for t in q[1])]; u = sheet.put(box, at, lambda uv: (lambda a: (np.clip(inked(a, *placed(f, Xb, Tb, uv)[:2], X, S), 0, 1) if who == 'm' and not even else a, None))(flesh(uv, even)[0])); m.add(Xb, u(Tb), Mb, f if not even else [q for q in f if min(abs(Xb[i, 0]) for i in q[0]) > .3 or min(Xb[i, 1] for i in q[0]) > base_of_neck - .085 and max(abs(Xb[i, 0]) for i in q[0]) < .092], 6); ids = {id(q) for q in f}; rest = [q for q in rest if id(q) not in ids]
    print(who, 'faces of the body left out', len(rest)); hands = np.unique([i for q in part('rest') for i in q[0]]); hands = hands[np.abs(Xb[hands, 0]) > .3]; worn(who, m, Xb, Mb, big @ ear, X, S, hands)
    at = lambda n, e: X[S['joints'][f'{n}____{e}']].mean(0) if n[:4] != 'toe.' else np.mean([X[S['joints'][f'toe{k}{"-1" if e == "head" else "-2"}{n[3:]}____{e}']].mean(0) for k in range(1, 6)], 0)
    J, E = ({n: at(n, e) for n in KEEP if not n.startswith('hair')} for e in ('head', 'tail'))
    for a in 'LR': J['eye.' + a] = balls[a][0]
    J, E = (swap(np.array([q.get(n, J['neck01']) for n in KEEP])) for q in (J, E)); skin_ = np.concatenate([X, [X[list(c)].mean(0) for c, _ in body]]); share = np.concatenate([M, [M[list(c)].mean(0) for c, _ in body]]); tri_, _ = tris(body); bn = np.zeros_like(X); fn = np.cross(X[tri_[:, 1]] - X[tri_[:, 0]], X[tri_[:, 2]] - X[tri_[:, 0]])
    for j in range(3): np.add.at(bn, tri_[:, j], fn)
    bn = np.concatenate([unit(bn), unit(np.array([bn[list(c)].sum(0) for c, _ in body]))]); use = np.concatenate([np.isin(np.arange(len(X)), hull), np.ones(len(body), bool)]); under = [swap(skin_[use])] * 2 + [swap(bn[use]), share[use]]; cloth = {}
    for c, q in sorted(wear, key=lambda a: -a[1]['kind']):                                     # shoes, trousers, then what is worn over them
        Y = c.fit(X, q.get('grow', 0)); f = [g[:2] for g in c.F]; W = c.carry(M)
        if q.get('below'): f = [g for g in f if max(Y[i, 1] for i in g[0]) < q['below']]
        if q['kind'] == 1: f = plain_edges(f, swap(Y), under)
        RR, TT, g = refine(f, len(Y), len(c.T)); Y = RR @ (keep_size(RR, len(Y)) @ Y); W = RR @ W; ct = TT @ c.T; f = [a[:2] for a in g]; used = np.unique([i for a in f for i in a[0]]); no = np.full(len(Y), -1); no[used] = np.arange(len(used)); Y, W, f = Y[used], np.asarray(W)[used], [(tuple(no[list(a)]), b) for a, b in f]
        t = np.array([ct[t] for a in f for t in a[1]]); box = (t[:, 0].min(), 1 - t[:, 1].max(), t[:, 0].max(), 1 - t[:, 1].min()); uv = np.array([ct[b[1]] - ct[b[0]] for _, b in f] + [ct[b[3]] - ct[b[0]] for _, b in f]); le = np.array([Y[a[1]] - Y[a[0]] for a, _ in f] + [Y[a[3]] - Y[a[0]] for a, _ in f]); k = np.median(np.linalg.norm(le, axis=1) / np.maximum(np.linalg.norm(uv, axis=1), 1e-9)); u = sheet.put(box, q['at'], (lambda g: tiger(g, k)) if isinstance(q['draw'], str) else (lambda g: seams(f, ct, q['draw'], k, g)) if isinstance(q['draw'], np.ndarray) else q['draw']); D2, rib = None, q.get('aux', 0)
        if q.get('cut'):
            Q = swap(Y); wide, tall, pin, thick, rib = q['cut'](Q, W)
            if q['kind'] == 1:                                                                  # longer than it was cut, over the trousers; the hem goes along with them
                arm = W[:, [i for i, n in enumerate(KEEP) if n.split('.')[0] in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist') or n.startswith('finger')]].sum(1); body_ = np.clip(1 - 2 * arm, 0, 1); edge_ = {}
                for a, _ in f:
                    for i in range(4): e = tuple(sorted((a[i], a[(i + 1) % 4]))); edge_[e] = edge_.get(e, 0) + 1
                rim_ = np.unique([e for e, n in edge_.items() if n == 1]); low_ = Q[body_ > .9, 2].min(); pit = low_ + .55 * (Q[:, 2].max() - low_); rim_ = rim_[(body_[rim_] > .9) & (Q[rim_, 2] < pit)]; o_ = Q[rim_].mean(0); turn_ = lambda P: np.arctan2(P[:, 0] - o_[0], P[:, 1] - o_[1]); r_ = rim_[np.argsort(turn_(Q[rim_]))]; ends = np.interp(turn_(Q), turn_(Q[r_]), Q[r_, 2], period=2 * np.pi); t = np.clip((pit - Q[:, 2]) / (pit - ends), 0, 1) * body_; Q = Q.copy(); Q[:, 2] = Q[:, 2] * (1 - (t > 0)) + (t > 0) * (Q[:, 2] - t * (ends - q['hem'] - .012 * np.cos(turn_(Q)))); held = np.clip((q['hem'] + .05 - Q[:, 2]) / .02, 0, 1) * (body_ > .5); pin = np.maximum(pin, held * .62)
                U_ = under[0][(np.abs(under[0][:, 0]) < .26) & (under[0][:, 2] < pit) & (under[0][:, 2] > q['hem'] - .06) & (under[3] @ np.array([n.split('.')[0] in ('upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist') or n.startswith('finger') for n in KEEP]) < .1)]; around = lambda P: np.stack([np.sin(turn_(P)) * .18, np.cos(turn_(P)) * .18, P[:, 2]], 1); r_ = np.hypot(U_[:, 0] - o_[0], U_[:, 1] - o_[1]); d_, j_ = cKDTree(around(U_)).query(around(Q), 24); need = (np.where(d_ < .035, r_[j_], 0).max(1) + .009) * (body_ > .5) * (Q[:, 2] < pit); now_ = np.hypot(Q[:, 0] - o_[0], Q[:, 1] - o_[1]); Q[:, :2] = o_[:2] + (Q[:, :2] - o_[:2]) * np.maximum(need / np.maximum(now_, 1e-6), 1)[:, None]
                d_, j_ = cKDTree(legs[0]).query(Q, 16); a_ = (np.clip((q['hem'] + .20 - Q[:, 2]) / .10, 0, 1) * (body_ > .5))[:, None]; W = W * (1 - a_) + legs[1][j_].mean(1) * a_
            A, B, rim = drape_(who + str(q['kind']), J, Q, W, np.array([a for a, _ in f]), *under, wide, tall, pin, thick, rib, **q.get('how', {})); fa = np.array([a for a, _ in f])
            if q['kind'] == 1:                                                                  # in the hanging shape: where the hem slipped behind the trousers it comes out again, with what is next to it
                e_ = np.array(sorted(edge_)); G_ = sp.coo_matrix((np.ones(len(e_)), e_.T), shape=(len(A),) * 2).tocsr(); G_ = G_ + G_.T; n_ = np.maximum(np.asarray(G_.sum(1)).ravel(), 1); far = lambda P: np.hypot(P[:, 0] - o_[0], P[:, 1] - o_[1]); Z_, T_ = A, legs[2][0]
                r_ = rim_[np.argsort(turn_(Z_[rim_]))]; ends = np.interp(turn_(Z_), turn_(Z_[r_]), Z_[r_, 2], period=2 * np.pi); top_ = q['hem'] + .26; up_ = ends - q['hem'] - np.clip(ends - q['hem'], -.012, .010); Z_ = Z_.copy(); Z_[:, 2] -= up_ * np.clip((top_ - Z_[:, 2]) / (top_ - ends), 0, 1) * body_     # it may not ride up in front
                here = (body_ > .5) & (Z_[:, 2] < q['hem'] + .17); d_, j_ = cKDTree(around(T_)).query(around(Z_), 24); lack = np.clip(np.where(d_ < .017, far(T_)[j_], 0).max(1) + .0075 - far(Z_), 0, .05) * here; lack[(d_[:, 0] > .017)] = 0; more_ = lack
                for _ in range(8): more_ = np.maximum(lack, (G_ @ more_) / n_)
                Z_ = Z_.copy(); Z_[:, :2] = o_[:2] + (Z_[:, :2] - o_[:2]) * (1 + more_ / np.maximum(far(Z_), 1e-6))[:, None]; A = Z_; print(who, 'hem brought out by up to %.0f mm at %d points' % (more_.max() * 1000, (lack > 0).sum()))
            more, ff, place = drape.hem(f, ct, rim, A, None)
            sides, ways = [], []
            for Z_ in (A, B): nn = np.zeros_like(Z_); a_, b_ = Z_[fa[:, 2]] - Z_[fa[:, 0]], Z_[fa[:, 3]] - Z_[fa[:, 1]]; fn = np.cross(a_, b_) ; fn = -fn if q.get('out', 1) < 0 else fn; [np.add.at(nn, fa[:, j], fn) for j in range(4)]; nn = unit(nn); _, _, pl = drape.hem(f, ct, rim, Z_, nn); sides.append(np.concatenate([Z_, pl(Z_, nn)])); ways.append(np.concatenate([nn, nn[more]]))
            if q['kind'] == 2:                                                                  # for what hangs over them the trousers are one smooth surface, without what is folded in at the waist
                hip_ = A[:, 2] > np.quantile(A[:, 2], .72); r_ = np.hypot(A[:, 0], A[:, 1] - A[hip_, 1].mean()); _, j_ = cKDTree(A).query(A, 40); keep_ = ~hip_ | (r_ > r_[j_].max(1) - .009); n_ = unit(nn); n_ = unit((n_[j_] * keep_[j_][..., None]).sum(1) * [1, 1, .05]); n_ = np.where(hip_[:, None], n_, unit(nn)); under = [np.concatenate([a, b[keep_]]) for a, b in zip(under, (A, B, n_, W))]
            A, B = sides; back = lambda P: np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1)
            if q['kind'] == 2: legs = (A[:len(W)], W, sides, ways, len(m.P), len(m.bent))
            else:                                                                               # what is well under the hem lies closer to the body or is left out, so that it never shows through
                e = np.unique(rim); e = e[(np.abs(A[e, 0]) < .3) & (A[e, 2] < A[np.abs(A[:, 0]) < .2, 2].min() + .08)]; T_ = legs[2][0]; _, j_ = cKDTree(A[e][:, :2]).query(T_[:, :2], 3); up_ = T_[:, 2] - A[e][j_, 2].mean(1); gone = (up_ > .034)[m.src[legs[4]]]; s_ = sum(len(q) for q in m.P[:legs[4]]); m.F[legs[4]] = m.F[legs[4]][~gone[m.F[legs[4]] - s_].all(1)]; t = np.clip((up_ + .006) / .02, 0, 1); t = (t * t * (3 - 2 * t))[:, None] * -.016; a_, b_ = [back(p + n * t) for p, n in zip(legs[2], legs[3])]; m.P[legs[4]] = a_[m.src[legs[4]]]; m.bent[legs[5]] = (m.bent[legs[5]][0], b_ - a_)
            Y = back(A); D2 = back(B) - Y; W = np.concatenate([W, W[more]]); f = f + ff; rib = np.round(np.concatenate([rib, rib[more]]) * 255); cloth[q['kind']] = [k * (box[2] - box[0]) / (q['at'][2] / sheet.s[0]), k * (box[3] - box[1]) / (q['at'][3] / sheet.s[1])]; print(who, 'cloth', q['kind'], len(Y), 'points, a metre is', np.round(1 / k, 3), 'of the pattern')
        elif q['kind'] == 3: Q = swap(Y); fa = np.array([a for a, _ in f]); nn = np.zeros_like(Q); fn = np.cross(Q[fa[:, 2]] - Q[fa[:, 0]], Q[fa[:, 3]] - Q[fa[:, 1]]); [np.add.at(nn, fa[:, j], fn) for j in range(4)]; under = [np.concatenate([a, b]) for a, b in zip(under, (Q, Q, unit(nn), W))]
        m.add(Y, u(ct), W, f, q['kind'], None, rib); D2 is not None and m.bent.append((len(m.P) - 1, D2))
    r = m.done(); r['knit'] = np.array(cloth.get(1, [1, 1]) + cloth.get(2, [1, 1])); r['ball'] = balls['L'][1]; r['J'], r['E'] = J, E; solid = np.isin(r['K'][:, 0], (0, 1, 2, 3, 6)); r['ao'] = pp.shade(r['P'], r['N'], r['F'], solid)
    _, one_ = np.unique(np.concatenate([np.round(r['P'] * 4e4).astype(int), np.where(r['K'][:, :1] == 6, 0, r['K'][:, :1]).astype(int)], 1), axis=0, return_inverse=True); one_ = one_.ravel(); e_ = one_[np.concatenate([r['F'][:, [0, 1]], r['F'][:, [1, 2]], r['F'][:, [2, 0]]])]; G_ = sp.coo_matrix((np.ones(len(e_)), e_.T), shape=(one_.max() + 1,) * 2).tocsr(); G_ = G_ + G_.T; n_ = np.bincount(one_); a_ = np.bincount(one_, r['ao']) / n_; g_ = np.maximum(np.asarray(G_.sum(1)).ravel(), 1)
    for _ in range(4): a_ = a_ * .4 + .6 * (G_ @ a_) / g_                                      # the shade was found with few rays: evened out over the neighbours
    r['ao'] = a_[one_]
    for a in 'LR': c_, rad = balls[a]; near_ = (np.linalg.norm(r['P'] - swap(c_[None])[0], axis=1) < rad * 1.3) & (r['K'][:, 0] == 0); r['ao'][near_] = np.maximum(r['ao'][near_], .62)      # the edges of the lids are thin and wet, not dark
    # short hair stands on the points of the head, which come first in the mesh
    n0 = len(m.P[0]); ph = (m.P[0] - eye) * 1000 / grown; hn = r['N'][:n0]; hn = np.stack([-hn[:, 0], hn[:, 2], hn[:, 1]], 1); lm = (L - eye) * 1000 / grown; edge = {s: [] for s in (-1, 1)}; tr = cKDTree(ph)
    for s in (-1, 1):
        for idx, upper in ((OVER[s], True), (UNDER[s], False)): q = lm[idx]; k = np.linspace(0, len(q) - 1, 40); q = np.stack([np.interp(k, np.arange(len(q)), gaussian_filter(q[:, c], .5)) for c in range(3)], 1); _, j = tr.query(q); edge[s].append((ph[j] * .5 + q * .5, j, upper))
    r['hair'] = short_hair(who, ph, hn, m.F[0], lm, edge, (big @ ear)[m.src[0]], rnd); r['hair'][:, :3] = swap(r['hair'][:, :3] / 1000 * grown + eye); r['hair'][:, 3:6] = swap(r['hair'][:, 3:6]); r['hair'][:, 7:10] = swap(r['hair'][:, 7:10]); print(who, 'short hairs', len(r['hair']))
    if who == 'w':
        W = np.zeros((len(r['P']), len(KEEP))); [np.add.at(W, (np.arange(len(W)), r['bi'][:, k]), r['bw'][:, k] / 255) for k in range(4)]; A = drape.pose(KEEP, J, 0); r = dict(r, P=drape.bend(A, r['P'], W), N=unit(np.einsum('nij,nj->ni', np.tensordot(W, A, 1)[:, :, :3], r['N'])), out=r)       # the arms hang while the hair is laid
        q = np.isin(r['K'][:, 0], (0, 1, 6)); C0 = swap(eye[None] + np.array([0, -.014, -.070]) * grown)[0]
        g = locks((r['P'][q] - C0) / grown + C0, r['N'][q], (r['K'][q, 0] == 0) & (r['P'][q][:, 2] > C0[2] - .10), C0, HERS, np.random.default_rng(7)); g = (g - C0) * grown + C0; print('locks', g.shape, g.min((0, 1)).round(2), g.max((0, 1)).round(2)); air = pp.airy(g, r['P'][q]); r = r['out']; r['locks'] = g; r['air'] = air
    return r, pa, C, relief, sheet


def save(im, name, q): Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=q, method=6)


def looks():
    """What each of them is made of and wears"""
    c = f'{SYS}/clothes'; plain = lambda *col: lambda uv: (np.tile(rgb(*col), uv.shape[:2] + (1,)), None); pic = lambda p, k=1.: (lambda im: lambda uv: (look_up(im, uv) / 255 * k, None))(np.asarray(Image.open(p).convert('RGB')).astype(float))
    mac = 'macrodetails/universal-%s-young-%s'; prop = 'macrodetails/proportions/%s-young-averagemuscle-averageweight-idealproportions'; build = lambda sex, ideal, **k: [(mac % (sex, 'averagemuscle-averageweight'), -1), (prop % sex, ideal)] + [(mac % (sex, n.replace('_', '-')), w) for n, w in k.items()]
    slim = [('torso/torso-scale-horiz-decr', .35), ('torso/torso-vshape-decr', .3), ('torso/torso-scale-depth-decr', .5), ('measure/measure-shoulder-dist-decr', .35)] + [(f'armslegs/{k}-upperarm-{n}-decr', w) for k in 'lr' for n, w in (('muscle', .8), ('shoulder-muscle', .5))]
    he = dict(tall=1.77, skull=(.0725, .088, .100), build=build('male', .3, averagemuscle_averageweight=.35, minmuscle_averageweight=.65) + slim, head=(92, 226, .22), skin=f'{SYS}/skins/middleage_caucasian_male/middleage_lightskinned_male_diffuse.png', tone=rgb(190, 142, 113), wear=[(f'{PACKS}/shirts01/clothes/toigo_fisherman_sweater/toigo_fisherman_sweater.mhclo', dict(kind=1, at=(0, 512, 1016, 512), draw=plain(100, 95, 95), grow=.3, hem=.895, cut=sweater(1.22, 1.20))), (f'{PACKS}/pants01/clothes/toigo_wool_pants/toigo_wool_pants.mhclo', dict(kind=2, at=(1536, 512, 512, 512), draw=rgb(212, 203, 184), cut=trousers(1.06, 1.20, 1.42))), (f'{c}/shoes06/shoes06.mhclo', dict(kind=3, below=.112, at=(1024, 512, 512, 512), draw=sneaker(f'{c}/shoes06/shoes06_diffuse.png')))])
    she = dict(tall=1.66, skull=(.0715, .083, .090), build=build('female', .3, averagemuscle_averageweight=.2, minmuscle_averageweight=.45, minmuscle_minweight=.35), head=(88, 212, .1), skin=f'{SYS}/skins/young_caucasian_female2/young_lightskinned_female_diffuse2.png', tone=rgb(212, 169, 145), wear=[(f'{PACKS}/shirts01/clothes/toigo_fisherman_sweater/toigo_fisherman_sweater.mhclo', dict(kind=1, at=(0, 512, 1016, 512), draw='tiger', grow=.3, hem=.835, cut=sweater(1.22, 1.24))), (f'{PACKS}/pants01/clothes/toigo_wool_pants/toigo_wool_pants.mhclo', dict(kind=2, at=(1536, 512, 512, 512), draw=rgb(33, 31, 34), cut=trousers(1.08, 1.45, 1.95))), (f'{c}/shoes04/shoes04.mhclo', dict(kind=3, below=.112, at=(1024, 512, 512, 512), draw=pic(f'{c}/shoes04/shoes04_diffuse.png')))])
    return dict(m=he, w=she)


def main():
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as e: got = dict(zip('mw', e.map(one, 'mw')))
    b = pack([q for w in 'wm' for q in got[w]]); open(f'{OUT}/people.bin.gz', 'wb').write(b); print(len(b) // 1024, 'KB', {f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in sorted(os.listdir(OUT)) if f.startswith('people-')})


def one(id):
    r, pa, C, Q, sheet = person(id, *weights(), looks()[id]); P = r['P']; q = lambda a, lo: np.clip(np.round((a - lo) / 2 * 65535), 0, 65535); lo = np.array([-1, -1, -.05]); h = r['hair']; near_hair = cKDTree(h[:, :3]).query(h[:, :3], 40)[1]; by = lambda v, k: np.clip(np.round(v * k), 0, 255); K = r['K']
    print(id, len(P), 'points', len(r['F']), 'triangles', r['D'].shape, P.min(0).round(3), P.max(0).round(3), {int(k): int((K[:, 0] == k).sum()) for k in np.unique(K[:, 0])}, 'largest move %.1f mm' % (np.abs(r['D']).max() * 1000), flush=True)
    items = [('pos', 'u2', q(P, lo)), ('nor', 'i2', np.round(np.concatenate([r['N'], r['ao'][:, None]], 1) * 32767)), ('uv', 'u2', np.clip(r['U'], 0, 1) * 65535), ('bi', 'u1', r['bi']), ('bw', 'u1', r['bw']), ('kind', 'u1', K), ('idx', 'u4', r['F']), ('joint', 'f4', r['J']), ('ball', 'f4', [r['ball']]), ('knit', 'f4', r['knit']), ('bent', 'i2', np.round(np.clip(r['B'] / .2, -1, 1) * 32767)), ('benn', 'i1', np.round(np.clip(r['BN'] / 2, -1, 1) * 127)), ('tail', 'f4', r['E']), ('face', 'i2', np.round(r['D'] / .05 * 32767)), ('facn', 'i1', np.round(np.clip(r['DN'] / 2, -1, 1) * 127)),
             ('hpos', 'u2', np.concatenate([q(h[:, :3], lo), h[:, 13:14]], 1)), ('hdir', 'i1', np.concatenate([np.round(h[:, 3:6] * 127), np.round(127 * h[near_hair, 11].mean(1))[:, None]], 1)), ('hbend', 'i1', np.concatenate([np.round(np.clip(h[:, 7:10], -1, 1) * 127), 0 * h[:, :1]], 1)), ('hlook', 'u1', np.stack([by(h[:, 6], 10), by(h[:, 10], 255), by(h[:, 11], 255), by(h[:, 12], 1000)], 1))]
    if 'locks' in r: items += [('locks', 'u2', q(r['locks'], lo)), ('air', 'i1', np.round(r['air'] * 127))]
    save(pa.full(C), f'people-{id}', 88); save(pa.full(Q), f'people-{id}n', 90); save(sheet.im, f'people-{id}c', 86); save(sheet.nm, f'people-{id}cn', 88); return [(f'{id}_{n}', t, v) for n, t, v in items]


if __name__ == '__main__': main()
