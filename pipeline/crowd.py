"""Builds public/data/crowd-cold.bin.gz, crowd-warm.bin.gz and crowd-*.webp: the people on the streets, in winter and in summer clothes.

Bodies, skins, hair and most clothes come from the MakeHuman community: CC0, except the hooded jacket, the long open coat and the knitted sweater (CC BY, see
sources.json). Quilted jackets, hats, scarves, bags and the skirts' folds are made here. Fetch what people.py names and the packs hats01, dress01, skirts01, suits01
and shirts02, then run:  python3 -I pipeline/crowd.py DATA SYSTEM SHIRTS PANTS OUT PACKS [name ...]     (needs meshoptimizer; PYLIB may name its folder)
"""
import math, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if os.environ.get('PYLIB'): sys.path.append(os.environ['PYLIB'])
PACKS, ONLY = sys.argv[6], sys.argv[7:]
import people as pp
from people import DATA, SYS, SHIRTS, PANTS, OUT, Cloth, Mesh, body, island, pack, shade, swap
import ctypes as ct
import meshoptimizer as mo
from meshoptimizer._loader import lib

lib.meshopt_simplifyWithAttributes.argtypes = [ct.c_void_p, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_void_p, ct.c_size_t, ct.c_float, ct.c_uint, ct.c_void_p]; lib.meshopt_simplifyWithAttributes.restype = ct.c_size_t

FULL = list(pp.KEEP)
BONES = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head'] + [f'{n}.{s}' for s in 'LR' for n in ('clavicle', 'upperarm01', 'lowerarm01', 'wrist', 'upperleg01', 'lowerleg01', 'foot', 'toe')]
at = {b: i for i, b in enumerate(BONES)}
SKIN, TOP, LOW, SHOE, EYE, HAIR, GEAR, INNER, BAG, PRINT = range(10)                          # what a surface is; the page gives TOP, LOW, HAIR, GEAR, INNER and BAG their colours
mac, C, ex = 'macrodetails', f'{SYS}/clothes', 'expression/units/caucasian'
SIZE = 1024
rng = np.random.default_rng(5)


def noise(p, f, seed=0):
    """Smooth noise at points p, f knots a metre"""
    q = p * f + seed * 7.13; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); o = 0
    h = lambda a: (np.sin(a[..., 0] * 127.1 + a[..., 1] * 311.7 + a[..., 2] * 74.7) * 43758.5453) % 1
    for k in range(8):
        d = np.array([k & 1, k >> 1 & 1, k >> 2]); o = o + h(i + d) * np.prod(np.where(d, t, 1 - t), -1)
    return o


def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


class Sheet:
    """The picture of one person. Skin, shoes and eyes keep their colours; what gets its colour later holds light and dark in red and the slope of the cloth in green and blue"""
    def __init__(self): self.a = []

    def put(self, a): self.a.append(np.clip(a, 0, 255).astype(np.uint8)); return len(self.a) - 1

    def lay(self):
        """Lays the pictures into the sheet, the big ones first, each into the free corner that fits it best. Returns the whole and where each one is"""
        im = np.zeros((SIZE, SIZE, 4), np.uint8); im[...] = (128, 128, 128, 255); at_, free, end = [None] * len(self.a), [(0, 0, SIZE + 3, SIZE + 3)], 0
        for i in sorted(range(len(self.a)), key=lambda i: -max(self.a[i].shape[:2]) * 1000 - min(self.a[i].shape[:2])):
            h, w = self.a[i].shape[0] + 3, self.a[i].shape[1] + 3; fit = [(min(W - w, H - h), y, x) for x, y, W, H in free if W >= w and H >= h]
            if not fit: raise SystemExit(f'no room on the sheet: {[a.shape[:2] for a in self.a]}')
            _, y, x = min(fit); at_[i] = (x, y, w - 3, h - 3); im[y:y + h - 3, x:x + w - 3] = self.a[i]; end = max(end, y + h); new = []
            for X, Y, W, H in free:
                if x >= X + W or x + w <= X or y >= Y + H or y + h <= Y: new.append((X, Y, W, H)); continue
                if x > X: new.append((X, Y, x - X, H))
                if x + w < X + W: new.append((x + w, Y, X + W - x - w, H))
                if y > Y: new.append((X, Y, W, y - Y))
                if y + h < Y + H: new.append((X, y + h, W, Y + H - y - h))
            free = [r for r in new if not any(o != r and o[0] <= r[0] and o[1] <= r[1] and o[0] + o[2] >= r[0] + r[2] and o[1] + o[3] >= r[1] + r[3] for o in new)]
        self.end = end; return im, np.array(at_)


def crop(path, box, w, h, mode): im = Image.open(path) if isinstance(path, str) else path; W, H = im.size; return np.asarray(im.convert(mode).crop([round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)]).resize((w, h), Image.LANCZOS)).astype(float)


def raster(uv, F, V, w, h):
    """Values V of the corners spread over the picture: for every pixel of the garment the value there"""
    o, m = np.zeros((h, w, V.shape[1])), np.zeros((h, w), bool); q = uv * [w, h] - .5
    for f in F:
        a, b, c = q[f]; x0, y0 = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 2, [w, h]); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; e = 1.3 / max(math.sqrt(abs(d)), 1); on = (u > -e) & (v > -e) & (u + v < 1 + e)
        o[Y[on], X[on]] = (1 - u - v)[on][:, None] * V[f[0]] + u[on][:, None] * V[f[1]] + v[on][:, None] * V[f[2]]; m[Y[on], X[on]] = True
    return o, m


def slope(hgt, pos, m):
    """Slope of a height in metres over the cloth, along the picture's two directions"""
    g = lambda a, k: (np.roll(a, -1, k) - np.roll(a, 1, k)) / 2; lu = np.maximum(np.linalg.norm(g(pos, 1), axis=-1), 1e-4); lv = np.maximum(np.linalg.norm(g(pos, 0), axis=-1), 1e-4); ok = m & np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1); return np.where(ok, -g(hgt, 1) / lu, 0), np.where(ok, -g(hgt, 0) / lv, 0)


def cloth(d, nx, ny): return np.stack([np.clip(d, 0, 1) * 255, 127.5 + np.clip(nx, -1, 1) * 127, 127.5 + np.clip(ny, -1, 1) * 127, np.full(d.shape, 255.)], -1)


# ---- cloths made here: position on the body (right, forward, up), how much it is a sleeve and how far along it -> light and dark, height
def quilt(p, arm, along, J, gap=.062, zip=True, puff=.010):
    s = np.where(arm > .5, along, p[..., 2]) / gap; w = np.abs(np.sin(np.pi * s)) ** .55; n = noise(p * [1, 1, .55], 34) * .6 + noise(p, 70, 2) * .4; h = w * puff + (n - .5) * .010 * w; d = .5 * (.66 + .30 * w + .16 * (n - .5))
    if zip: k = np.exp(-(p[..., 0] / .006) ** 2) * (p[..., 1] > 0) * (arm < .5); d = d * (1 - .55 * k); h = h - .006 * k
    return d, h


def wool(p, arm, along, J, front=.0, **k):
    n = noise(p, 420) * .5 + noise(p, 900, 1) * .5; f = noise(p * [1, 1, .35], 16, 3); d = .5 * (.86 + .22 * (n - .5) + .20 * (f - .5)); h = (f - .5) * .016 + (n - .5) * .0004; g = np.exp(-((p[..., 0] - .055) / .0035) ** 2) * (p[..., 1] > 0) * (arm < .5); return d * (1 - .5 * g), h - .004 * g


def rib(p, arm, along, J, around=None, n=64, **k):
    a = np.arctan2(p[..., 0], p[..., 1]) * n / 2 if around is None else around; w = .5 + .5 * np.cos(a * 2); return .5 * (.70 + .32 * w + .1 * (noise(p, 300) - .5)), w * .0025


def plain(p, arm, along, J, **k): f = noise(p * [1, 1, .5], 14, 4); return .5 * (.94 + .16 * (f - .5)), (f - .5) * .006


class Person:
    def __init__(self, id, s):
        self.id, self.s, self.m, self.A = id, s, Mesh(), Sheet(); pp.KEEP[:] = FULL; S, W60 = pp.weights(); X, self.T, self.F = body(s['sex'], s['shape'], s['tall']); X = self.fingers(X, W60, S); pp.KEEP[:] = BONES; self.S, self.M = pp.weights(); self.X = X
        at_ = lambda n, e: X[S['joints'][f'{n}____{e}']].mean(0) if n[:4] != 'toe.' else np.mean([X[S['joints'][f'toe{k}{"-1" if e == "head" else "-2"}{n[3:]}____{e}']].mean(0) for k in range(1, 6)], 0)
        self.J = swap(np.array([at_(n, 'head') for n in BONES])); self.E = swap(np.array([at_(n, 'tail') for n in BONES])); self.P = swap(X); self.skin_v = sorted({c for f in self.F if f[2] == 'body' for c in f[0]}); eye = [X[S['joints'][f'eye.{k}____head']].mean(0) for k in 'LR']; self.eye = swap(np.array(eye)).mean(0); self.skull = self.eye + pp.CROWN * (s['tall'] / 1.7) ** .3
        self.hide, self.rim, self.cover = set(), set(), []; self.clothes(); self.body_(); self.extras()

    def j(self, n): return self.J[at[n]]

    def fingers(self, X, W, S, grip=(.22, .20, .24, .28, .32)):
        full = [q.get('side') for k, q in self.s.get('gear', []) if k == 'bag']
        P = swap(X); K = pp.KEEP; jt = lambda n, e='head': swap(X[S['joints'][f'{n}____{e}']].mean(0)[None])[0]; out = P * W[:, [i for i, n in enumerate(K) if n[:6] != 'finger']].sum(1)[:, None]
        rot = lambda ax, t: (lambda a, K_: np.eye(3) + math.sin(t) * K_ + (1 - math.cos(t)) * K_ @ K_)(ax, np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]])); un = lambda v: v / np.linalg.norm(v)
        for s in 'LR':
            f = un(jt(f'finger3-1.{s}') - jt(f'wrist.{s}')); a = jt(f'finger2-1.{s}') - jt(f'finger5-1.{s}'); n = un(np.cross(f, a)); n = -n if s == 'R' else n; side = un(np.cross(f, n))
            for i in range(1, 6):
                R, t = np.eye(3), np.zeros(3); th = un(jt(f'finger1-3.{s}', 'tail') - jt(f'finger1-1.{s}')); ax = un(np.cross(th, un(n * .9 + side * (.55 if s == 'L' else -.55)))) if i == 1 else side
                for k in range(1, 4): c = jt(f'finger{i}-{k}.{s}'); r = rot(ax, (grip[i - 1] + (.26 if s in full else 0)) * ([.35, .55, .7] if i == 1 else [1.25, 1.5, 1.])[k - 1]); t = t + R @ (c - r @ c); R = R @ r; w = W[:, K.index(f'finger{i}-{k}.{s}')]; out += (P @ R.T + t) * w[:, None]
        return swap(out)

    def add(self, Y, uv, W, faces, kind): self.m.add(Y, uv, W, faces, kind)

    def dress(self, Y, T, W, L, kind, size, tex=None, relief=None, made=None, alpha=False, tint=None, **o):
        """Y: points (MakeHuman's axes), T: texture points, L: faces. Paints the garment on the sheet and adds it"""
        t = np.array([T[q] for f in L for q in f[1]]); box = np.array([max(t[:, 0].min() - .004, 0), max(1 - t[:, 1].max() - .004, 0), min(t[:, 0].max() + .004, 1), min(1 - t[:, 1].min() + .004, 1)]); w, h = size; k = box[2:] - box[:2]; loc = (np.stack([T[:, 0], 1 - T[:, 1]], 1) - box[:2]) / k
        if made:
            P = swap(Y); idx, V, U, F = {}, [], [], []; arm = W[:, [at[f'{n}.{s}'] for n in ('upperarm01', 'lowerarm01', 'wrist') for s in 'LR']].sum(1)
            for c, q in L:
                r = []
                for a, b in zip(c, q):
                    if (a, b) not in idx: idx[a, b] = len(V); V.append([*P[a], arm[a]]); U.append(loc[b])
                    r.append(idx[a, b])
                F += [r[:3]] + ([[r[0], r[2], r[3]]] if len(r) == 4 else [])
            v, m = raster(np.array(U), np.array(F), np.array(V), w, h); p = v[..., :3]; side = np.where(p[..., 0] < 0, 0, 1); S0 = np.array([self.j('upperarm01.L'), self.j('upperarm01.R')]); D = np.array([self.j('wrist.L') - S0[0], self.j('wrist.R') - S0[1]]); D /= np.linalg.norm(D, axis=1, keepdims=True); along = ((p - S0[side]) * D[side]).sum(-1); d, hh = made(p, v[..., 3], along, self.J, **o); nx, ny = slope(hh, p, m)
            for _ in range(6): g = lambda a: np.where(m, a, np.max([np.roll(a, s, x) for s in (1, -1) for x in (0, 1)], 0)); d2 = g(np.where(m, d, 0)); m2 = m | np.any([np.roll(m, s, x) for s in (1, -1) for x in (0, 1)], 0); d, m = np.where(m, d, d2), m2
            a = cloth(np.where(m, d, .5), nx, ny)
        elif kind in (TOP, LOW, INNER, GEAR, BAG):
            c = crop(tex, box, w, h, 'RGBA'); l = c[..., :3] @ [.3, .59, .11]; hit = np.zeros((h, w), bool); q = (loc[[i for f in L for i in f[1]]] * [w - 1, h - 1]).astype(int); hit[q[:, 1], q[:, 0]] = True; mean = np.median(l[hit]) + 2; d = .5 * np.clip(l / mean, 0, 2) ** o.get('gamma', .9)
            if relief: r = crop(relief, box, w, h, 'RGB'); nx, ny = (r[..., 0] / 127.5 - 1) * o.get('deep', 1.4), (1 - r[..., 1] / 127.5) * o.get('deep', 1.4)
            else: b = np.asarray(Image.fromarray(np.clip(d * 255, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(float) / 255; nx, ny = (np.roll(b, 1, 1) - np.roll(b, -1, 1)) * 2.2, (np.roll(b, 1, 0) - np.roll(b, -1, 0)) * 2.2
            a = cloth(d, nx, ny)
        else:
            a = crop(tex, box, w, h, 'RGBA') if alpha else np.dstack([crop(tex, box, w, h, 'RGB'), np.full((h, w), 255.)])
            if tint: a[..., :3] = tint(a[..., :3])
            if kind == SKIN and self.s.get('beard'): a[..., :3] = self.shaved(a[..., :3], swap(Y), loc, L, w, h, *self.s['beard'])
            if alpha: m = a[..., 3:] / 255; f = lambda q: np.stack([np.asarray(Image.fromarray(np.clip(q[..., i], 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5))).astype(float) for i in range(q.shape[-1])], -1); n, dn = f(a[..., :3] * m), f(m * 255) / 255; a[..., :3] = a[..., :3] * m + np.where(dn > .02, n / np.maximum(dn, .02), 60) * (1 - m)
        if kind == HAIR and not o.get('brow'): l = a[..., :3] @ [.3, .59, .11]; m = a[..., 3] > 128; l = np.clip(l / (np.median(l[m]) + 3), 0, 2) * 100; a[..., :3] = l[..., None]
        self.add(Y, np.clip(loc, 0, .9999) + [self.A.put(a), 0], W, L, kind); return Y

    def shaved(self, c, P, loc, L, w, h, stubble, lip=0.):
        """The shadow of a beard of two or three days on the skin's picture, and a moustache (lip)"""
        F = [t for f, q in L if P[list(f), 2].min() > self.j('neck01')[2] for t in ([(f[0], q[0]), (f[1], q[1]), (f[2], q[2])], *([[(f[0], q[0]), (f[2], q[2]), (f[3], q[3])]] if len(f) == 4 else []))]; at_ = [e for t in F for e in t]; v, m = raster(loc[[b for _, b in at_]], np.arange(len(at_)).reshape(-1, 3), P[[a for a, _ in at_]], w, h)
        if not m.any(): return c
        z = self.eye[2] - v[..., 2]; d = v - self.skull; a = np.abs(np.degrees(np.arctan2(d[..., 0], d[..., 1]))); f = noise(v, 260, 3); x = np.abs(v[..., 0]); top = np.interp(a, [0, 14, 34, 62, 78, 92], [.047, .049, .074, .060, .030, .000]); mouth = ((x / .029) ** 2 + ((z - .0735) / .0085) ** 2) < 1
        k = step(top - .003, top + .010, z) * step(.165, .118, z) * step(100, 86, a) * stubble * (.62 + .76 * f) * ~mouth; k = np.maximum(k, lip * step(.0475, .0515, z - x * .10) * step(.0665, .0625, z - x * .16) * step(.036, .029, x) * (a < 60) * (.8 + .4 * f)); k = np.clip(k * m, 0, .92)[..., None]
        return c * (1 - k) + np.array([44, 38, 36]) * k

    def skirt(self, W, P):
        z, x = P[:, 2], P[:, 0]; zh, zk = self.j('upperleg01.L')[2], self.j('lowerleg01.L')[2]; a = step(zh + .10, zh - .16, z) * .82; low = step(zk + .16, zk - .22, z) * .5; r = step(-.13, .13, x); O = np.zeros_like(W); O[:, at['root']] = 1 - a
        for s, k in (('L', 1 - r), ('R', r)): O[:, at[f'upperleg01.{s}']] = a * k * (1 - low); O[:, at[f'lowerleg01.{s}']] = a * k * low
        t = step(zh + .06, zh + .16, z)[:, None]; return W * t + O * (1 - t)

    def clothes(self):
        for path, q in self.s['wear']:
            q = dict(q); c = Cloth(path); Y = c.fit(self.X, q.pop('grow', 0)); W = c.carry(self.M); W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); L = [f[:2] for f in c.F]; T = c.T
            if not q.pop('bare', False): self.hide |= set(c.hide)
            L += self.gaps(L)
            push, keep, soft, form = q.pop('push', 0), q.pop('keep', None), q.pop('soft', 0), q.pop('form', None)
            tri = np.array([[f[0][0], f[0][k], f[0][k + 1]] for f in L for k in range(1, len(f[0]) - 1)])
            def normals(Y): n = np.zeros_like(Y); fn = np.cross(Y[tri[:, 1]] - Y[tri[:, 0]], Y[tri[:, 2]] - Y[tri[:, 0]]); [np.add.at(n, tri[:, j], fn) for j in range(3)]; key = np.round(Y * 2e4).astype(int); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel(); s = np.zeros((inv.max() + 1, 3)); np.add.at(s, inv, n); n = s[inv]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
            if soft:                                                                           # thick cloth has no small folds: the shape is evened out
                e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
                for _ in range(soft): s, n = np.zeros_like(Y), np.zeros(len(Y)); np.add.at(s, e[:, 0], Y[e[:, 1]]); np.add.at(n, e[:, 0], 1); Y = Y + (s / np.maximum(n, 1)[:, None] - Y) * .5 * (n > 0)[:, None]
            if push: P = swap(Y); k = push(P, W, self) if callable(push) else push; Y = Y + normals(Y) * np.reshape(k, (-1, 1) if np.ndim(k) else ())
            if keep: P = swap(Y); L = [f for f in L if keep(P[f[0]], np.array([[T[t][0], 1 - T[t][1]] for t in f[1]]), self)]
            if form: P = swap(Y); Q = form(P.copy(), self); far = np.linalg.norm(Q - P, axis=1) > .02; W[far] = self.M[self.skin_v][cKDTree(self.P[self.skin_v]).query(Q[far], 4)[1]].mean(1) if far.any() else 0; Y = swap(Q)
            if q.pop('hips', False): k = step(self.j('root')[2] + .10, self.j('root')[2] - .02, swap(Y)[:, 2])[:, None] * (W[:, [at[f'{n}.{s}'] for n in ('lowerarm01', 'wrist') for s in 'LR']].sum(1) < .3)[:, None]; O = np.zeros_like(W); O[:, at['root']] = 1; W = W * (1 - k) + O * k      # a hem that hangs from the belly and does not go with the legs
            if q.pop('skirt', False): P = swap(Y); z, hem = self.P[:, 2], P[:, 2].min(); W = self.skirt(W, P); self.hide |= set(np.flatnonzero((z > hem + .09) & (z < self.j('root')[2] + .04) & (self.M[:, [at[f'{n}.{s}'] for n in ('clavicle', 'upperarm01', 'lowerarm01', 'wrist') for s in 'LR']].sum(1) < .02)))
            self.under(swap(Y), L)
            if q.pop('flat', False): Y, T, W, L = self.two(Y, W, L)
            Y = self.dress(Y, T, W, L, q.pop('kind'), q.pop('size'), **q); self.cover.append(swap(Y[sorted({i for f in L for i in f[0]})]))

    def gaps(self, L):
        """The faces that close holes of three to six edges, which some garments have by mistake"""
        E, t = {}, {}
        for c, q in L:
            for i, a in enumerate(c): b = c[(i + 1) % len(c)]; E[a, b] = 1; t[a] = q[i]
        go = {b: a for a, b in E if (b, a) not in E}; o = []
        while go:
            a, b = go.popitem(); r = [a, b]
            while r[-1] in go and r[-1] != a: r.append(go.pop(r[-1]))
            if r[-1] == a and len(r) <= 7: r = r[:-1]; o += [((r[0], r[k], r[k + 1]), (t[r[0]], t[r[k]], t[r[k + 1]])) for k in range(1, len(r) - 1)]
        return o

    def under(self, P, L):
        """Skin that lies right beneath a garment is left out, but not near its edges, so that no skin comes through and none is missing at the hem"""
        if not hasattr(self, 'ring'):
            Q = self.P; F = [f[0] for f in self.F if f[2] == 'body']; N = np.zeros_like(Q); self.ring = {}
            for f in F:
                v = np.cross(Q[f[1]] - Q[f[0]], Q[f[2]] - Q[f[0]])
                for i in f: N[i] += v; self.ring.setdefault(i, set()).update(f)
            self.nor = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); self.out = 1 if ((Q - Q[self.skin_v].mean(0)) * self.nor)[self.skin_v].sum(1).mean() > 0 else -1
        S = np.concatenate([np.array([P[f[0]] * (1 - a) * (1 - b) + P[f[1]] * a * (1 - b) + P[f[2]] * a * b + P[f[-1]] * (1 - a) * b for a in np.linspace(0, 1, 6) for b in np.linspace(0, 1, 6)]) for f, _ in L]); t, V = cKDTree(S), self.skin_v; hit = set()
        for i, c in zip(V, t.query_ball_point(self.P[V] + self.nor[V] * self.out * .008, .042)):
            if c: d = S[c] - self.P[i]; a = d @ self.nor[i] * self.out; side = np.linalg.norm(d - a[:, None] * self.nor[i] * self.out, axis=1); hit |= {i} if ((side < .011) & (a > -.022)).any() else set()
        self.rim |= hit
        for _ in range(2): hit = {i for i in hit if self.ring[i] <= hit}
        self.hide |= hit; left = {i for i in V if i not in self.hide}
        while left:                                                                            # patches of skin that nothing leads to are covered too
            a = [left.pop()]
            for i in a: n = self.ring[i] & left; left -= n; a += n
            if len(a) < 130 and self.P[a, 2].max() < self.j('neck01')[2] - .06 and self.P[a, 2].min() > .12: self.hide |= set(a)

    def two(self, Y, W, L):
        """New texture points for a garment whose own are in shreds: seen from the front and from behind, side by side"""
        P = swap(Y); lo, hi = P.min(0), P.max(0); n = np.zeros_like(P)
        for f, _ in L: a, b, c = P[f[0]], P[f[1]], P[f[2]]; v = np.cross(b - a, c - a); n[list(f)] += v
        _, inv = np.unique(np.round(P * 3e3).astype(int), axis=0, return_inverse=True); inv = inv.ravel(); s = np.zeros((inv.max() + 1, 3)); np.add.at(s, inv, n); n = s[inv]; u, v = (P[:, 0] - lo[0]) / (hi[0] - lo[0]) * .49, 1 - (P[:, 2] - lo[2]) / (hi[2] - lo[2]); T = np.concatenate([np.stack([u, 1 - v], 1), np.stack([u + .51, 1 - v], 1)]); one = np.unique(inv, return_index=True)[1][inv]
        return Y, T, W, [(tuple(one[list(f)]), tuple(np.array(one[list(f)]) + (0 if n[list(f), 1].mean() > -1e-9 else len(P)))) for f, _ in L if len(set(one[list(f)])) == len(f)]

    def body_(self):
        s = self.s; tex = f'{SYS}/skins/{s["skin"]}'; B = [f[:2] for f in self.F if f[2] == 'body' and not all(i in self.hide for i in f[0])]; T = self.T; bare = s.get('bare', False)
        for keep in ((.24, .63, .45, .84), (.74, .85, .95, 1), (0, .35, .16, .47)): u = {id(f) for f in island(B, T, keep)}; B = [f for f in B if id(f) not in u]      # the inside of the mouth
        X = self.X; rim = [i for i in self.rim if i not in self.hide]
        if s.get('teen') and rim: P = self.P.copy(); P[rim] -= self.nor[rim] * self.out * .009; X = swap(P)                                               # what is left of the skin beneath the hems lies deeper, so that it does not show through them
        for keep, size in (((.638, .165, 1, .87), (330, 640)), ((.35, .795, .775, 1), (190, 92)), ((0, 0, .78, 1), (300, 384) if bare else (100, 128))):
            L = island(B, T, keep)
            if L: self.dress(X, T, self.M, L, SKIN, size, tex=tex, tint=s.get('tone')); u = {id(f) for f in L}; B = [f for f in B if id(f) not in u]
        m = np.zeros((64, 64, 4)); y, x = np.mgrid[:64, :64]; r = np.hypot(x - 31.5, y - 31.5) / 32 * 2.2; iris = np.array(s.get('iris', (84, 58, 38)))[None, None] * (.7 + .5 * np.sin(np.arctan2(y - 31.5, x - 31.5) * 17)[..., None] ** 2); a = np.where(r[..., None] < .52, iris, [206, 198, 192] - 60 * np.clip(r[..., None] - .8, 0, 1)); a = np.where((r[..., None] < .56) & (r[..., None] > .46), a * .5, a); m[..., :3] = np.where(r[..., None] < .2, 8, a); m[..., 3] = 255; pic = self.A.put(m)
        for k, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
            c = sorted({i for f in self.F if f[2] == g for i in f[0]}); o = self.S['joints'][f'eye.{k}____head']; r = np.percentile(np.linalg.norm(self.X[c] - self.X[o].mean(0), axis=1), 60); e = Mesh(); pp.ball(self.X, o, r, None, 'head', e); self.add(np.array(e.P), np.clip(np.array(e.U), 0, .9999) + [pic, 0], np.array(e.W), [((a, b, c), (a, b, c)) for a, b, c in e.F], EYE)
        for path, q in s.get('hair', []):
            q = dict(q); c = Cloth(path); Y = c.fit(self.X, q.pop('grow', 0)); W = c.carry(self.M); L = [f[:2] for f in c.F]
            if q.pop('under', False): P = swap(Y); D = P - self.skull; e = np.degrees(np.arcsin(D[:, 2] / np.linalg.norm(D, axis=1))); a = np.abs(np.degrees(np.arctan2(D[:, 0], D[:, 1]))); up = e > np.interp(a, [0, 25, 48, 66, 84, 100, 125, 180], s['brim']) + 3; L = [f for f in L if not all(up[i] for i in f[0])]
            W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
            if q.pop('fall', False): P = swap(Y); k = step(self.j('neck01')[2] + .02, self.j('neck01')[2] - .14, P[:, 2])[:, None]; O = np.zeros_like(W); O[:, at['spine01']] = 1; W = W * (1 - k) + O * k   # long hair lies on the back
            self.dress(Y, c.T, W, L, HAIR, q.pop('size'), alpha=True, **q)

    # ---- things made here
    def surface(self, pts, uv, F, W, kind, size, made, **o):
        """pts: (right, forward, up); uv from 0 to 1, from the top left"""
        self.dress(swap(np.array(pts)), np.stack([uv[:, 0], 1 - uv[:, 1]], 1), W, [(tuple(f), tuple(f)) for f in F], kind, size, made=made, **o)

    def on(self, bone, n, **mix): W = np.zeros((n, len(BONES))); W[:, at[bone]] = 1; return W

    def grid(self, f, n, m, close=True): u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m)); P = np.array([f(a, b) for a, b in zip(u.ravel(), v.ravel())]); F = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(m - 1) for i in range(n - 1)]; return P, np.stack([u.ravel() * .98 + .01, v.ravel() * .98 + .01], 1), F

    def head(self, a, e, out=0):
        """Where the head's skin is in a direction from the middle of the skull"""
        if not hasattr(self, 'tree'): Q = self.P[[i for i in self.skin_v]]; Q = Q[Q[:, 2] > self.skull[2] - .16]; D = Q - self.skull; self.R = np.linalg.norm(D, axis=1); self.tree = cKDTree(D / self.R[:, None])
        d = np.array([math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)]); dd, i = self.tree.query(d, 6); w = 1 / (dd + .02); return self.skull + d * ((self.R[i] * w).sum() / w.sum() + out)

    def extras(self):
        s = self.s; h = s['tall'] / 1.7
        for kind, q in s.get('gear', []): getattr(self, 'gear_' + kind)(h, **q)

    def gear_beanie(self, h, kind=GEAR, pom=False, out=.020, cuff=True):
        B = self.s['brim']; line = lambda a: math.radians(np.interp(abs(math.degrees(a)), [0, 25, 48, 66, 84, 100, 125, 180], B))
        def f(u, v): a = (u - .5) * 2 * math.pi; e0 = line(a); e = e0 + (math.pi / 2 - e0) * max(v - .1, 0) / .9 if v > .1 else e0 + .02 * (1 - v / .1); p = self.head(a, min(e, 1.5707), out * (.55 + .6 * math.sin(math.pi * min(v * .8 + .1, 1))) + (.004 if .1 < v < .32 and cuff else 0)); p[2] += .018 * h * step(.55, 1, v) - (.012 if v < .1 else 0); return p
        P, uv, F = self.grid(f, 33, 15); self.surface(P, uv, F, self.on('head', len(P)), kind, (256, 90), rib, n=46)
        if pom: c = self.head(0, 1.5707, out + .045 * h); P, uv, F = self.grid(lambda u, v: c + .034 * (1 + .12 * math.sin(u * 40) * math.sin(v * 31)) * np.array([math.sin(math.pi * v) * math.cos(2 * math.pi * u), math.sin(math.pi * v) * math.sin(2 * math.pi * u), -math.cos(math.pi * v)]), 13, 8); self.surface(P, uv, F, self.on('head', len(P)), kind, (32, 24), wool)

    def gear_cap(self, h):
        """A flat cap"""
        def f(u, v): a = (u - .5) * 2 * math.pi; e0 = math.radians(np.interp(abs(math.degrees(a)), [0, 60, 100, 180], [30, 20, 6, -4])); e = e0 + (math.pi / 2 - e0) * v; p = self.head(a, min(e, 1.5707), .010 + .020 * math.sin(math.pi * min(v * 1.2, 1)) ** .7); k = step(.25, 1, v); p[2] = p[2] * (1 - .5 * k) + (self.head(0, 1.5707, .012)[2] - .006 + .03 * math.cos(a) * (1 - v) * 0) * .5 * k; p[1] += .022 * k * math.cos(a); return p
        P, uv, F = self.grid(f, 29, 10); self.surface(P, uv, F, self.on('head', len(P)), GEAR, (128, 80), wool)
        def g(u, v): a = (u - .5) * 1.9; b = self.head(a, math.radians(29), .012); o = .055 * math.cos(a * .82) ** .8 * min(v * 2, 1 if v <= .5 else 2 - v * 2 + 0); return b + np.array([math.sin(a) * .25, 1, -.30]) * o + np.array([0, 0, (.004 if v < .5 else -.004)])
        P, uv, F = self.grid(g, 13, 7); self.surface(P, uv, F, self.on('head', len(P)), GEAR, (48, 24), wool)

    def gear_kerchief(self, h):
        """A headscarf tied under the chin"""
        low = self.j('neck01')[2] - .01
        def f(u, v):
            a = (u - .5) * 2 * math.pi; d = abs(math.degrees(a)); e0 = math.radians(np.interp(d, [0, 25, 45, 58, 66, 74, 100, 180], [40, 36, 22, -8, -40, -58, -52, -44])); e = e0 + (math.pi / 2 - e0) * v; p = self.head(a, min(e, 1.5707), .016 + .014 * math.sin(math.pi * min(v + .15, 1)) + .012 * step(80, 140, d) * (1 - v)); return p
        P, uv, F = self.grid(f, 41, 16)
        for _ in range(2):
            Q = P.reshape(16, 41, 3); R = Q.copy(); R[1:-1] = (Q[1:-1] * 2 + Q[2:] + Q[:-2]) / 4; R[:, 1:-1] = (R[:, 1:-1] * 2 + R[:, 2:] + R[:, :-2]) / 4; P = R.reshape(-1, 3)
        self.surface(P, uv, F, self.on('head', len(P)), PRINT if self.s.get('flower') else GEAR, (160, 110), plain)
        c = self.head(0, math.radians(-62), .018); P, uv, F = self.grid(lambda u, v: c + np.array([.022 * math.sin(math.pi * v) * math.cos(2 * math.pi * u) * (1 + .8 * abs(math.cos(2 * math.pi * u))), .014 * math.sin(math.pi * v) * math.sin(2 * math.pi * u), -.018 * math.cos(math.pi * v) - .02 * abs(math.cos(2 * math.pi * u))]), 13, 6); self.surface(P, uv, F, self.on('head', len(P)), GEAR, (32, 20), plain)

    def gear_scarf(self, h, end=True, r=.034):
        c = (self.j('neck01') + self.j('head')) / 2 + [0, .006, -.030 * h]; Q = np.concatenate(self.cover + [self.P[self.skin_v]]); Q = Q[np.abs(Q[:, 2] - c[2]) < .045]; a0 = np.arctan2(Q[:, 0] - c[0], Q[:, 1] - c[1]); d0 = np.hypot(Q[:, 0] - c[0], Q[:, 1] - c[1]); reach = lambda a: np.percentile(d0[(np.abs(np.angle(np.exp(1j * (a0 - a)))) < .35) & (d0 < .13 * h)], 75)
        R = np.array([reach(a) for a in np.linspace(-math.pi, math.pi, 24, endpoint=False)]); R = (R + np.roll(R, 1) + np.roll(R, -1)) / 3
        def f(u, v): a = (u - .5) * 2 * math.pi; b = 2 * math.pi * v; q = R[int(round(u * 24)) % 24] + r * .35; w = 1 + .16 * math.sin(a * 5 + 1) + .1 * math.sin(a * 9 + b * 2); x = q + r * .62 * w * math.cos(b); return c + np.array([math.sin(a) * x, math.cos(a) * x, r * 1.15 * w * math.sin(b) - .020 * math.cos(a) + .006 * math.sin(3 * a)])
        P, uv, F = self.grid(f, 33, 11); W = self.on('spine01', len(P)) * .45 + self.on('neck01', len(P)) * .55; self.surface(P, uv, F, W, GEAR, (256, 60), rib, n=48)
        if end:
            Q = np.concatenate(self.cover); x0 = .045 * h; top = c[2] - .02
            def g(u, v): z = top - .30 * h * v; x = x0 + (u - .5) * .10 * h * (.8 + .2 * v); k = (np.abs(Q[:, 0] - x) < .035) & (np.abs(Q[:, 2] - z) < .035); y = Q[k, 1].max() if k.any() else c[1] + .1; return np.array([x, y + .014 + .006 * math.sin(u * 9 + v * 5), z])
            P, uv, F = self.grid(g, 6, 9); P[:, 1] = np.convolve(np.pad(P[:, 1].reshape(9, 6).mean(1), 1, 'edge'), [.25, .5, .25], 'valid').repeat(6) * .8 + P[:, 1] * .2; self.surface(P, uv, F, self.on('spine01', len(P)), GEAR, (40, 96), wool)

    def box(self, c, d, bone, size=(96, 96), n=9, e=.35, kind=BAG, top=1., made=plain, hang=False):
        """A soft box: middle, half sizes, how round the edges are, how wide it is at the top"""
        def f(u, v): a = 2 * math.pi * u; b = math.pi * (v - .5); p = lambda x: math.copysign(abs(x) ** e, x); z = p(math.sin(b)); k = p(math.cos(b)) if abs(b) < 1.5707 else 0; t = 1 + (top - 1) * (z + 1) / 2; return np.array(c) + np.array([p(math.cos(a)) * k * d[0] * t, p(math.sin(a)) * k * d[1] * t, z * d[2]])
        P, uv, F = self.grid(f, 17, n); self.surface(P, uv, F, self.on(bone, len(P)), kind, size, made)

    def strip(self, L, w, bone, across=(1, 0, 0), kind=BAG, n=3):
        L = np.array(L, float); a = np.array(across, float); P = np.array([p + a * w * (k - .5) for p in L for k in (0, 1)]); m = len(L); uv = np.array([[k * .9 + .05, i / (m - 1) * .96 + .02] for i in range(m) for k in (0, 1)]); F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(m - 1)]; W = self.on(bone, len(P)) if isinstance(bone, str) else bone(P); self.surface(P, uv, F, W, kind, (12, 48), plain)

    def gear_backpack(self, h, big=1.):
        Q = np.concatenate(self.cover); s = self.j('spine01'); zt = self.j('upperarm01.L')[2] + .02 * h; back = Q[(np.abs(Q[:, 0]) < .12) & (Q[:, 2] > zt - .42 * h) & (Q[:, 2] < zt - .05)][:, 1].min(); H, w, d = .205 * h * big, .145 * h * big, .075 * h * big; c = np.array([0, back - d * .92, zt - H - .015]); self.box(c, (w, d, H), 'spine01', (128, 110), 11, .42, made=lambda *a, **k: plain(*a)); self.box(c + [0, -d * .95, -H * .38], (w * .74, d * .42, H * .46), 'spine01', (64, 48), 7, .45)
        for x in (-.105 * h, .105 * h):
            q = Q[np.abs(Q[:, 0] - x) < .03]; mid = np.array([self.j('spine01')[1], zt - .17 * h]); L = []
            for t in np.linspace(2.75, -1.05, 15): u = np.array([math.cos(t), math.sin(t)]); g = q[:, 1:] - mid; al = g @ u; off = np.abs(g @ [-u[1], u[0]]); k = off < .035; L.append([x * (1 + .12 * math.sin(max(min((t + 1) / 3.7, 1), 0) * 3.1)), *(mid + u * ((np.percentile(al[k], 98) if k.any() else .1) + .010))])
            self.strip(L, .042 * h, lambda P: self.near(P))

    def near(self, P):
        """Moves with the cloth beneath it"""
        Q = np.array(self.m.P); K = np.array(self.m.K); ok = (K == TOP) | (K == INNER) | (K == PRINT); _, i = cKDTree(swap(Q[ok])).query(P, 4); return np.array(self.m.W)[ok][i].mean(1)

    def gear_bag(self, h, side='R', plastic=False):
        """Hangs from the hand; the page keeps it upright"""
        g = self.palm(side); d = (.135, .055, .165) if plastic else (.145, .055, .10); drop = .13 if plastic else .10; n0 = self.m.n
        for y in (-.02, .02): self.strip([[g[0] + (.0) , g[1] + t * d[1] * 0 + y * abs(t), g[2] - drop * abs(t) ** 1.6] + np.array([0, t * d[0] * .72, 0]) for t in np.linspace(-1, 1, 9)], .018 if plastic else .014, f'wrist.{side}', (1, 0, 0))
        def f(u, v): a = 2 * math.pi * u; p = lambda x, e: math.copysign(abs(x) ** e, x); z = -v; k = 1 if .02 < v < .98 else .0; t = (.86 + .14 * step(0, .5, v)) * (1 + (.05 * math.sin(a * 5 + v * 9) if plastic else 0)); return np.array([g[0] + p(math.sin(a), .6) * d[1] * k * t * (.35 + .65 * step(0, .45, v)), g[1] + p(math.cos(a), .5) * d[0] * k * t, g[2] - drop + z * d[2] * 2])
        P, uv, F = self.grid(f, 19, 9); self.surface(P, uv, F, self.on(f'wrist.{side}', len(P)), BAG, (110, 96), wool if plastic else plain); self.hang = getattr(self, 'hang', []) + [(n0, self.m.n, side)]

    def palm(self, s): W = self.M[:, at[f'wrist.{s}']]; q = self.P[(W > .9)]; e = self.j(f'wrist.{s}'); d = np.linalg.norm(q - e, axis=1); return e + (q[(d > .06) & (d < .12)].mean(0) - e) * 1.0

    def done(self):
        R = self.m.done(); self.im, where = self.A.lay(); i = np.floor(R['U'][:, 0]).astype(int); R['U'] = ((R['U'] - np.stack([i, i * 0], 1)) * (where[i, 2:] - 1) + where[i, :2] + .5) / SIZE; solid = R['K'] != HAIR; R['ao'] = shade(R['P'], R['N'], R['F'], solid); K2 = np.zeros(len(R['P']))
        for a, b, s in getattr(self, 'hang', []): K2[a:b] = 1 if s == 'L' else 2
        _, one, inv = np.unique(np.concatenate([np.round(R['P'] * 4e3).astype(int), R['K'][:, None]], 1), axis=0, return_index=True, return_inverse=True); P = R['P'][one][inv.ravel()].astype(np.float32); F = R['F'].astype(np.uint32).ravel(); A = np.concatenate([R['N'], R['U'] * 2, R['K'][:, None] * 4.], 1).astype(np.float32); w = np.array([.35, .35, .35, .5, .5, 4], np.float32); L = []
        for n, err in ((9000, .02), (2000, .06), (460, .25)):
            o = np.zeros_like(F); k = mo.simplify_with_attributes(o, F, P, A, w * (1 if n > 1000 else .4), target_index_count=n * 3, target_error=err, options=0 if n > 5000 else 40); L.append(o[:k].reshape(-1, 3).copy())
            if n < 1000 and k < n * 1.9: o = np.zeros_like(F); k = mo.simplify_with_attributes(o, F, P, A, w * .4, target_index_count=int(n * 2.2) * 3, target_error=err, options=40); L[-1] = o[:k].reshape(-1, 3).copy()
            if n < 1000 and k > n * 4.5:
                for more in (1, 1.6, 2.4, 3.4):
                    o = np.zeros_like(F); k = mo.simplify_sloppy(o, F, P, target_index_count=int(n * more) * 3, target_error=.5)
                    if k > n * 2.2: break
                L[-1] = o[:k].reshape(-1, 3).copy()
        use = np.unique(np.concatenate([q.ravel() for q in L])); new = np.zeros(len(P), int); new[use] = np.arange(len(use)); q = lambda a, lo: np.clip(np.round((a - lo) / 2 * 65535), 0, 65535); lo = np.array([-1, -1, -.05]); print(self.id, len(use), 'points', [len(x) for x in L], 'triangles; sheet used to', self.A.end)
        return [('pos', 'u2', q(R['P'][use], lo)), ('nor', 'i1', np.round(np.concatenate([R['N'], R['ao'][:, None]], 1)[use] * 127)), ('uv', 'u2', np.clip(R['U'][use], 0, 1) * 65535), ('bi', 'u1', R['bi'][use]), ('bw', 'u1', R['bw'][use]), ('kind', 'u1', np.stack([R['K'], K2], 1)[use])] + [(f'idx{i}', 'u2', new[x]) for i, x in enumerate(L)] + [('joint', 'f4', self.J), ('tail', 'f4', self.E), ('grip', 'f4', [self.palm(k) for k in 'LR'])]


# ---- who they are
def shape(sex, young=0, old=0, child=0, baby=0, fat=0, thin=0, strong=0, more=()):
    """Mixes the ages (25, 90, about 10 and 1) and the weight"""
    o = []
    for age, k in (('young', young), ('old', old), ('child', child), ('baby', baby)):
        if k: o.append((f'{mac}/caucasian-{sex}-{age}', k)); m = f'{mac}/universal-{sex}-{age}-'; avg = 1 - fat - thin; o += [(m + 'averagemuscle-averageweight', k * avg)] + ([(m + 'averagemuscle-maxweight', k * fat)] if fat else []) + ([(m + 'averagemuscle-minweight', k * thin)] if thin else [])
    return o + list(more)


A_ = lambda d: f'{PACKS}/{d}'
SW, HOOD, DUSTER, KNIT = f'{SHIRTS}/clothes/toigo_fisherman_sweater/toigo_fisherman_sweater.mhclo', A_('shirts02/clothes/elvs_hooded_sweat_jacket1/elvs_hooded_sweat_jacket1.mhclo'), A_('shirts02/clothes/mindfront_cardigan_long_open_front/mindfront_cardigan_long_open_front.mhclo'), A_('shirts02/clothes/mindfront_knitted_sweater_01')
WOOLP, CARGO = f'{PANTS}/clothes/toigo_wool_pants/toigo_wool_pants.mhclo', f'{PANTS}/clothes/cortu_cargo_pants'
suit = lambda n: (f'{C}/{n}/{n}.mhclo', dict(tex=f'{C}/{n}/{n}_diffuse.png', relief=f'{C}/{n}/{n}_normal.png'))
low = lambda P, t, me: P[:, 2].max() < me.j('spine05')[2] + .10 and np.abs(P[:, 0]).max() < .30 and not (np.abs(P[:, 0]).min() > .21 * me.s['tall'] / 1.7 and P[:, 2].min() > me.j('upperleg01.L')[2] - .06)
def jeans(n, **k): p, q = suit(n); return (p, dict(kind=LOW, size=(300, 330), keep=low, bare=True, **q) | k)
def shoes(n, below=.13, **k): return (f'{C}/{n}/{n}.mhclo', dict(kind=SHOE, size=(150, 150), tex=f'{C}/{n}/{n}_diffuse.png', keep=lambda P, t, me: P[:, 2].max() < below) | k)
def hair(n, size=(200, 200), **k): return (f'{SYS}/hair/{n}/{n}.mhclo', dict(size=size, tex=f'{SYS}/hair/{n}/{n}_diffuse.png') | k)
def brows(n): return (f'{SYS}/eyebrows/{n}/{n}.mhclo', dict(size=(96, 48), tex=f'{SYS}/eyebrows/{n}/{n}.png', brow=True))
def thick(d, hem=.0): return lambda P, W, me: d * (1 - .75 * step(me.j('neck01')[2] - .05, me.j('neck01')[2] + .02, P[:, 2])) + hem * step(me.j('root')[2] + .05, me.j('root')[2] - .12, P[:, 2])
puffer = lambda d=.024, **k: (SW, dict(kind=TOP, size=(420, 420), made=quilt, grow=.5, push=thick(d, .008), soft=4) | k)
hooded = lambda d=.016, **k: (HOOD, dict(kind=TOP, flat=True, size=(560, 300), made=quilt, grow=.4, push=thick(d), soft=2) | k)
CAP_ = [27, 26, 20, 8, -4, -8, -14, -18]                                                       # how low a knitted hat sits
lids = lambda k: [('eyes/l-eye-height2-incr', k), ('eyes/r-eye-height2-incr', k)]
S_ = 'caucasian_'
skin = lambda age, sex, n='': f'{age}_caucasian_{sex}{n}/{age}_lightskinned_{sex}_diffuse{n}.png'

COLD = {
    'c1': dict(sex='male', tall=1.79, skin=skin('young', 'male'), shape=shape('male', young=1, more=[('chin/chin-prominent-incr', .4), ('nose/nose-hump-incr', .5)]), brim=CAP_, wear=[hooded(), jeans('male_casualsuit02'), shoes('shoes06')], hair=[hair('short04', under=True), brows('eyebrow006')], gear=[('beanie', {})]),
    'c2': dict(sex='male', tall=1.75, skin=skin('middleage', 'male'), shape=shape('male', young=.62, old=.38, fat=.42, more=[('nose/nose-hump-incr', .8), ('head/head-fat-incr', .4)]), wear=[(suit('male_casualsuit05')[0], dict(kind=TOP, size=(420, 420), grow=.3, push=.006, keep=lambda P, t, me: not low(P, t, me), **suit('male_casualsuit05')[1])), jeans('male_casualsuit05', size=(280, 300)), shoes('shoes01')], hair=[hair('short04'), brows('eyebrow012')], gear=[('scarf', dict(end=False))]),
    'c3': dict(sex='male', tall=1.70, skin=skin('old', 'male'), shape=shape('male', young=.3, old=.7, fat=.12, more=[('nose/nose-hump-incr', .9)]), wear=[puffer(.018, made=wool, soft=6, push=thick(.018, .02)), (WOOLP, dict(kind=LOW, size=(300, 300), grow=.2, tex=f'{PANTS}/clothes/toigo_wool_pants/Pants_wool.png')), shoes('shoes04')], hair=[hair('short04'), brows('eyebrow010')], gear=[('cap', {}), ('scarf', dict(end=False, r=.028))]),
    'c4': dict(sex='male', tall=1.71, skin=skin('young', 'male', '2'), shape=shape('male', young=.8, child=.2, thin=.45), wear=[hooded(.006, made=plain, soft=0), (CARGO + '/cortu_cargo_pants.mhclo', dict(kind=LOW, size=(300, 300), tex=CARGO + '/cargo_pants_diff.png', relief=CARGO + '/cargo_pants_norm.png')), shoes('shoes05')], hair=[hair('short03'), brows('eyebrow006')], gear=[('backpack', {})]),
    'c5': dict(sex='female', tall=1.67, skin=skin('young', 'female'), shape=shape('female', young=1, thin=.35, more=lids(.3)), wear=[(KNIT + '/mindfront_knitted_sweater_01.mhclo', dict(kind=INNER, size=(200, 200), tex=KNIT + '/Knitted_Sweater_01.png', relief=KNIT + '/Knitted_Sweater_01_NRM.png', keep=lambda P, t, me: np.abs(P[:, 0]).max() < .15 or P[:, 2].min() > me.j('neck01')[2] - .03)), (DUSTER, dict(kind=TOP, size=(420, 420), made=wool, grow=.4, push=thick(.010), soft=2, bare=True)), jeans('female_casualsuit01', size=(260, 300)), shoes('shoes03')], hair=[hair('long01', (230, 230), fall=True), brows('eyebrow001')], gear=[('scarf', {}), ('bag', dict(side='R'))]),
    'c6': dict(sex='female', tall=1.63, skin=skin('middleage', 'female'), shape=shape('female', young=.6, old=.4, fat=.45), wear=[puffer(.022, soft=5), jeans('female_casualsuit01', size=(260, 300)), shoes('shoes02')], hair=[hair('bob01', (230, 230)), brows('eyebrow002')], gear=[('scarf', dict(end=False)), ('bag', dict(side='R'))]),
    'c7': dict(sex='female', tall=1.57, skin=skin('old', 'female'), shape=shape('female', young=.25, old=.75, fat=.3), wear=[puffer(.018, made=wool, soft=6, push=thick(.020, .015)), (A_('skirts01/clothes/toigo_long_full_skirt/toigo_long_full_skirt.mhclo'), dict(kind=LOW, size=(300, 260), made=wool, skirt=True, bare=True)), shoes('shoes03', .4)], hair=[brows('eyebrow002')], gear=[('kerchief', {}), ('bag', dict(side='L', plastic=True))]),
    'c8': dict(sex='female', tall=1.70, skin=skin('young', 'female', '2'), shape=shape('female', young=1, more=lids(.3) + [('nose/nose-hump-incr', .4)]), brim=CAP_, wear=[puffer(.026, soft=4), (suit('female_sportsuit01')[0], dict(kind=LOW, size=(260, 280), keep=low, bare=True, **suit('female_sportsuit01')[1])), shoes('shoes05')], hair=[hair('long01', (230, 230), under=True, fall=True), brows('eyebrow001')], gear=[('beanie', dict(pom=True))]),
    'c9': dict(sex='male', tall=1.32, skin=skin('young', 'male', '2'), shape=shape('male', child=.85, baby=.15), brim=CAP_, wear=[hooded(.014), jeans('male_casualsuit02'), shoes('shoes06')], hair=[hair('short03', under=True), brows('eyebrow003')], gear=[('beanie', {}), ('backpack', dict(big=1.05))]),
    'c10': dict(sex='female', tall=1.20, skin=skin('young', 'female', '2'), shape=shape('female', child=.72, baby=.28, more=lids(.3)), brim=CAP_, wear=[puffer(.018, soft=3), (suit('female_sportsuit01')[0], dict(kind=LOW, size=(260, 280), keep=low, bare=True, **suit('female_sportsuit01')[1])), shoes('shoes05')], hair=[hair('braid01', (230, 230), under=True, fall=True), brows('eyebrow003')], gear=[('beanie', dict(pom=True)), ('scarf', dict(end=False, r=.028))]),
}
TEE, TEEF, POLO = f'{SHIRTS}/clothes/elvs_crude_t-shirt_male/elvs_crude_t-shirt_male.mhclo', f'{SHIRTS}/clothes/joepal_crude_t-shirt_female/joepal_crude_t-shirt_female.mhclo', f'{SHIRTS}/clothes/namuhekam_male_polo_shirt/namuhekam_male_polo_shirt.mhclo'
top = lambda path, kind=TOP, size=(330, 330), **k: (path, dict(kind=kind, size=size, made=plain, push=.003) | k)
wools = (WOOLP, dict(kind=LOW, size=(300, 300), grow=.2, tex=f'{PANTS}/clothes/toigo_wool_pants/Pants_wool.png'))
gown = lambda n, size=(420, 420), **k: (A_(f'dress01/clothes/{n}/{n}.mhclo'), dict(kind=TOP, size=size, made=plain, skirt=True, bare=True) | k)
long_ = lambda size=(300, 260), **k: (A_('skirts01/clothes/toigo_long_full_skirt/toigo_long_full_skirt.mhclo'), dict(kind=LOW, size=size, made=plain, skirt=True, bare=True) | k)
knee = lambda P, t, me: P[:, 2].min() > me.j('lowerleg01.L')[2] - .07
WARM = {
    'w1': dict(sex='male', tall=1.80, bare=True, skin=skin('young', 'male', '3') if os.path.exists(f'{SYS}/skins/{skin("young", "male", "3")}') else skin('young', 'male'), shape=shape('male', young=1, more=[('nose/nose-hump-incr', .4)]), wear=[top(TEE), jeans('male_casualsuit02'), shoes('shoes05')], hair=[hair('short02'), brows('eyebrow006')]),
    'w2': dict(sex='male', tall=1.74, bare=True, skin=skin('middleage', 'male'), shape=shape('male', young=.55, old=.45, fat=.6, more=[('nose/nose-hump-incr', .7), ('head/head-fat-incr', .5)]), wear=[wools, top(POLO, push=.006), shoes('shoes01')], hair=[hair('short04'), brows('eyebrow012')]),
    'w3': dict(sex='male', tall=1.69, bare=True, skin=skin('old', 'male'), shape=shape('male', young=.3, old=.7, fat=.15, more=[('nose/nose-hump-incr', .9)]), wear=[wools, (suit('male_casualsuit03')[0], dict(kind=TOP, size=(400, 400), grow=.2, push=.005, keep=lambda P, t, me: not low(P, t, me), **suit('male_casualsuit03')[1])), shoes('shoes04')], hair=[hair('short04'), brows('eyebrow010')], gear=[('cap', {})]),
    'w4': dict(sex='male', tall=1.70, bare=True, skin=skin('young', 'male', '2'), shape=shape('male', young=.8, child=.2, thin=.5), wear=[(CARGO + '/cortu_cargo_pants.mhclo', dict(kind=LOW, size=(300, 230), tex=CARGO + '/cargo_pants_diff.png', relief=CARGO + '/cargo_pants_norm.png', keep=knee, bare=True, push=.004)), top(TEE, push=.007), shoes('shoes06')], hair=[hair('short03'), brows('eyebrow006')]),
    'w5': dict(sex='female', tall=1.68, bare=True, skin=skin('young', 'female'), shape=shape('female', young=1, thin=.3, more=lids(.3)), wear=[gown('toigo_camisole_dress_with_full_skirt'), shoes('shoes03', .1, bare=True)], hair=[hair('long01', (230, 230), fall=True), brows('eyebrow001')]),
    'w6': dict(sex='female', tall=1.63, bare=True, skin=skin('middleage', 'female'), shape=shape('female', young=.6, old=.4, fat=.45), wear=[long_(), top(TEEF, push=.005), shoes('shoes02', .1, bare=True)], hair=[hair('bob01', (230, 230)), brows('eyebrow002')], gear=[('bag', dict(side='R'))]),
    'w7': dict(sex='female', tall=1.56, bare=True, skin=skin('old', 'female'), shape=shape('female', young=.25, old=.75, fat=.35), wear=[gown('aethelraed_flapper_dress', kind=PRINT), shoes('shoes03', .1, bare=True)], hair=[hair('short01', (200, 200)), brows('eyebrow002')], gear=[('kerchief', {}), ('bag', dict(side='L', plastic=True))]),
    'w8': dict(sex='female', tall=1.70, bare=True, skin=skin('young', 'female', '2'), shape=shape('female', young=1, more=lids(.3) + [('nose/nose-hump-incr', .4)]), wear=[jeans('female_casualsuit01', size=(260, 300)), top(TEEF, push=.004), shoes('shoes05')], hair=[hair('ponytail01', (230, 230)), brows('eyebrow001')]),
    'w9': dict(sex='male', tall=1.31, bare=True, skin=skin('young', 'male', '2'), shape=shape('male', child=.85, baby=.15), wear=[(CARGO + '/cortu_cargo_pants.mhclo', dict(kind=LOW, size=(260, 200), made=wool, keep=knee, bare=True, push=.004)), top(TEE, push=.007), shoes('shoes06')], hair=[hair('short03'), brows('eyebrow003')]),
    'w10': dict(sex='female', tall=1.21, bare=True, skin=skin('young', 'female', '2'), shape=shape('female', child=.72, baby=.28, more=lids(.3)), wear=[gown('toigo_shift_dress', size=(330, 330)), shoes('shoes05', .1, bare=True)], hair=[hair('braid01', (230, 230)), brows('eyebrow003')]),
    'w11': dict(sex='female', tall=1.66, bare=True, skin=skin('middleage', 'female'), shape=shape('female', young=.8, old=.2, more=lids(.2)), wear=[(suit('female_elegantsuit01')[0], dict(kind=INNER, size=(420, 420), **suit('female_elegantsuit01')[1])), shoes('shoes03', .1, bare=True)], hair=[hair('bob02', (230, 230)), brows('eyebrow001')], gear=[('bag', dict(side='R'))]),
}


# ---- teenagers at play on the pitches: about 14 to 16 years old, in training clothes, with nothing on their backs
def stripe(side=.0, w=.011, cuff=0):
    """Plain cloth with one light band down the outside of the sleeves and of the legs"""
    def f(p, arm, along, J, **k):
        d, h = plain(p, arm, along, J); on = np.zeros(d.shape)
        for a, b, out, limb in (('upperarm01', 'wrist', (0, 0, 1), arm > .4), ('upperleg01', 'foot', (1, 0, 0), (arm < .4) & (p[..., 2] < J[at['root']][2] + .05))):
            for s, k_ in (('L', -1), ('R', 1)): A, B = J[at[f'{a}.{s}']], J[at[f'{b}.{s}']]; t = np.clip(((p - A) @ (B - A)) / ((B - A) @ (B - A)), -.4, 1.2); r = p - A - t[..., None] * (B - A); o = np.array(out) * (k_ if out[0] else 1); on = np.maximum(on, limb * (np.sign(p[..., 0]) == k_) * (r @ o > .015) * np.clip((w - np.abs(r[..., 1] - side)) / .0022 + .5, 0, 1))
        return d * (1 - on) + on * .97, h
    return f


def loose(P, me, out=.012):
    """A shirt worn over the shorts: its lower part is drawn down over the hips, clear of what is worn beneath"""
    top_, hem, Q = me.j('root')[2] + .10, me.j('upperleg01.L')[2] - .035, np.concatenate(me.cover + [me.P[me.skin_v]]); body_ = np.abs(P[:, 0]) < .24; z = P[:, 2]; t = np.clip((top_ - z) / max(top_ - z[body_].min(), 1e-3), 0, 1) * body_
    P[:, 2] = z = z - t * (z[body_].min() - hem); h = np.linspace(hem - .1, me.j('neck01')[2], 24); T = Q[np.abs(Q[:, 0]) < .1]; mid = np.array([np.mean([f(T[np.abs(T[:, 2] - q) < .03][:, 1]) for f in (np.min, np.max)]) for q in h]); mid = np.convolve(np.pad(mid, 2, 'edge'), np.ones(5) / 5, 'valid'); cy = np.interp(z, h, mid)     # the middle of the body at every height
    on = np.flatnonzero(t > 0); Q = Q[(Q[:, 2] < top_ + .05) & (Q[:, 2] > hem - .06) & (np.abs(Q[:, 0]) < .26)]; qy = Q[:, 1] - np.interp(Q[:, 2], h, mid); qa, qr = np.arctan2(Q[:, 0], qy), np.hypot(Q[:, 0], qy)
    for i in on: d = P[i, :2] - [0, cy[i]]; a, r = math.atan2(d[0], d[1]), math.hypot(*d); k = (np.abs(np.angle(np.exp(1j * (qa - a)))) < .16) & (np.abs(Q[:, 2] - z[i]) < .035); need = (qr[k].max() + out if k.any() else r) * min(t[i] * 4, 1) + r * (1 - min(t[i] * 4, 1)); P[i, :2] = [0, cy[i]] + d / max(r, 1e-6) * max(r, need)
    chest = me.j('spine01')[2] - .06; a, r = np.arctan2(P[:, 0], P[:, 1] - cy), np.hypot(P[:, 0], P[:, 1] - cy); torso = body_ & (np.abs(P[:, 0]) < abs(me.j('upperarm01.L')[0]) * 1.02)     # it hangs from the chest and does not follow the waist
    ring = lambda h, w, x: np.array([np.max(np.where((np.abs(np.angle(np.exp(1j * (a - q)))) < .22) & (np.abs(z - h) < w) & torso, r, 0)) for q in x]); x = np.linspace(-math.pi, math.pi, 33); U, D = np.interp(a, x, ring(chest, .05, x)), np.interp(a, x, ring(hem + .01, .04, x)); k = np.clip((chest - z) / (chest - hem), 0, 1); want = (U * (1 - k) + np.minimum(D, U * 1.12) * k) * .955; g = np.where(torso & (z < chest) & (U > 0) & (D > 0), np.maximum(want / np.maximum(r, 1e-6), 1), 1); P[:, 0] *= g; P[:, 1] = cy + (P[:, 1] - cy) * g
    return P


def vest(P, me): x = abs(me.j('upperarm01.L')[0]) + .004; P[:, 0] = np.clip(P[:, 0], -x, x); return loose(P, me)


belt = lambda P, t, me: P[:, 2].min() < me.j('root')[2] + .07                                   # the band of the shorts is under the shirt and left out
teen = lambda sex, thin=.45, more=(), y=.5, **k: shape(sex, young=y, child=1 - y, thin=thin, more=list(more), **k)
sweat = lambda made=plain, **k: (SW, dict(kind=TOP, size=(400, 400), made=made, grow=.15, push=.004, soft=5, form=loose) | k)
joggers = lambda made=plain, **k: (WOOLP, dict(kind=LOW, size=(300, 330), grow=.2, made=made, push=.004) | k)
TRUNKS = A_('pants03/clothes/mindfront_male_swimming_trunks_01')
shorts = lambda made=plain, **k: (TRUNKS + '/mindfront_male_swimming_trunks_01.mhclo', dict(kind=LOW, size=(300, 200), made=made, push=.006, bare=True, keep=belt) | k)
socks = lambda n, top=.30: shoes(n, top, bare=True, size=(170, 170))
SPORTY = suit('female_sportsuit01')
TEENS_COLD = {
    'k1': dict(sex='male', tall=1.74, skin=skin('young', 'male'), shape=teen('male', more=[('nose/nose-hump-incr', .3)]), wear=[joggers(), hooded(.004, made=plain, soft=3, grow=.1), shoes('shoes05')], hair=[hair('short02', grow=.35), brows('eyebrow006')]),
    'k2': dict(sex='male', tall=1.66, bare=True, skin=skin('young', 'male', '2'), shape=teen('male', .5, y=.42), wear=[shorts(), sweat(stripe()), socks('shoes06')], hair=[hair('short03'), brows('eyebrow003')]),
    'k3': dict(sex='male', tall=1.71, skin=skin('young', 'male', '2'), shape=teen('male', .25, more=[('head/head-fat-incr', .2)]), brim=CAP_, wear=[joggers(stripe(), keep=belt), sweat(stripe()), shoes('shoes05')], hair=[hair('short04', under=True), brows('eyebrow012')], gear=[('beanie', {})]),
    'k4': dict(sex='female', tall=1.63, skin=skin('young', 'female', '2'), shape=teen('female', .4, more=lids(.3), y=.55), wear=[(SPORTY[0], dict(kind=LOW, size=(260, 280), keep=low, bare=True, **SPORTY[1])), sweat(), shoes('shoes05')], hair=[hair('ponytail01', (230, 230)), brows('eyebrow001')]),
}
TEENS_WARM = {
    's1': dict(sex='male', tall=1.75, bare=True, skin=skin('young', 'male'), shape=teen('male', more=[('nose/nose-hump-incr', .3)]), wear=[shorts(), top(TEE, push=.006, form=loose), socks('shoes05')], hair=[hair('short02', grow=.35), brows('eyebrow006')]),
    's2': dict(sex='male', tall=1.66, bare=True, skin=skin('young', 'male', '2'), shape=teen('male', .5, y=.42), wear=[shorts(stripe()), top(TEE, push=.008, made=stripe(), form=loose), socks('shoes06')], hair=[hair('short03'), brows('eyebrow003')]),
    's3': dict(sex='male', tall=1.71, bare=True, skin=skin('young', 'male', '2'), shape=teen('male', .25), wear=[shorts(), top(TEE, push=.010, keep=lambda P, t, me: np.abs(P[:, 0]).min() < abs(me.j('upperarm01.L')[0]), form=vest, bare=True), socks('shoes05')], hair=[hair('short04'), brows('eyebrow012')]),
    's4': dict(sex='female', tall=1.63, bare=True, skin=skin('young', 'female', '2'), shape=teen('female', .4, more=lids(.3), y=.55), wear=[shorts(), top(TEEF, push=.006, form=loose), socks('shoes05')], hair=[hair('ponytail01', (230, 230)), brows('eyebrow001')]),
}


# ---- the men in black at the corner of Vekua and Jabidze streets (src/patrol): middle-aged, with big bellies, in black whatever the weather
SHIRT = A_('shirts02/clothes/elvs_male_shirt_untucked_bd1')
paunch = lambda k, young=.45, more=(): shape('male', young=young, old=1 - young, fat=.8, more=[('stomach/stomach-pregnant-incr', k), ('stomach/stomach-tone-decr', .8), ('neck/neck-double-incr', .7), ('head/head-fat-incr', .6), *more])
MEN = [
    dict(sex='male', tall=1.79, skin=skin('middleage', 'male'), shape=paunch(.62, more=[('nose/nose-hump-incr', .8), ('chin/chin-width-incr', .5)]), hair=[hair('short04'), brows('eyebrow012')], beard=(.42, .85)),
    dict(sex='male', tall=1.72, skin=skin('middleage', 'male'), shape=paunch(.80, .38, [('nose/nose-hump-incr', .5), ('head/head-round', .7)]), hair=[brows('eyebrow010')], beard=(.46,)),
    dict(sex='male', tall=1.76, skin=skin('middleage', 'male'), shape=paunch(.52, .55, [('nose/nose-hump-incr', 1.), ('head/head-square', .5)]), hair=[hair('short02'), brows('eyebrow006')], beard=(.50,)),
]
def longer(P, me):
    """The hem of a shirt that is worn over the trousers, drawn down by a hand's width"""
    a, body_ = me.j('root')[2] + .06, np.abs(P[:, 0]) < .27; lo = P[body_, 2].min(); t = np.clip((a - P[:, 2]) / (a - lo), 0, 1) * body_; c = np.median(P[body_ & (P[:, 2] < a), 1]); P[:, 2] -= t * .09; P[:, 0] *= 1 + .05 * t; P[:, 1] = c + (P[:, 1] - c) * (1 + .05 * t); return P
inky = lambda c: (c @ [.3, .59, .11])[..., None] * [.24, .24, .26] + 6                          # shoes of any colour, black
def hung(P, me):
    """A hood that hangs close to the neck instead of standing out over the shoulders"""
    k = step(me.j('neck01')[2] - .05, me.j('neck01')[2] + .02, P[:, 2]) * (np.abs(P[:, 0]) < .24); P[:, 0] *= 1 - .30 * k; P[:, 2] -= .012 * k; return P
long_shirt = lambda **k: (SHIRT + '/elvs_male_shirt_untucked_bd1.mhclo', dict(kind=TOP, size=(460, 460), tex=SHIRT + '/shirttietex1.png', push=.006, form=longer, hips=True) | k)
men = lambda n, wear, **k: {f'{n}{i + 1}': dict(m, wear=[wools, *wear(i), shoes('shoes01' if i != 1 else 'shoes04', tint=inky)], **{q: v(i) if callable(v) else v for q, v in k.items()}) for i, m in enumerate(MEN)}
MEN_HOT = men('h', lambda i: [top(POLO, push=.008)], bare=True)
MEN_MILD = men('m', lambda i: [long_shirt()])
MEN_COOL = men('j', lambda i: [(TEE, dict(kind=TOP, size=(120, 120), made=plain, push=.002, keep=lambda P, t, me: np.abs(P[:, 0]).max() < .13 and P[:, 2].min() > me.j('spine01')[2] - .02)), hooded(.006, made=plain, soft=1, form=hung)])
MEN_COLD = men('p', lambda i: [puffer(.020)], brim=CAP_, gear=lambda i: [('cap', {})] if i == 0 else [('beanie', {})])
for i in '13': MEN_COLD[f'p{i}']['hair'] = [(p, dict(q, under=True) if '/hair/' in p else q) for p, q in MEN_COLD[f'p{i}']['hair']]


def main():
    for name, who in (('cold', COLD), ('warm', WARM), ('teens-cold', TEENS_COLD), ('teens-warm', TEENS_WARM), ('men-hot', MEN_HOT), ('men-mild', MEN_MILD), ('men-cool', MEN_COOL), ('men-cold', MEN_COLD)):
        items = []
        for id, s in who.items():
            if ONLY and id not in ONLY: continue
            p = Person(id, {**s, 'teen': name.startswith('teens')}); items += [(f'{id}_{n}', t, a) for n, t, a in p.done()]; Image.fromarray(p.im).save(f'{OUT}/crowd-{id}.webp', quality=84, method=6, exact=True, alpha_quality=80)
        if items: b = pack(items); open(f'{OUT}/crowd-{name}.bin.gz', 'wb').write(b); print(name, len(b) // 1024, 'KB', sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT) if f.startswith('crowd-') and f.endswith('.webp')) // 1024, 'KB pictures')


if __name__ == '__main__': main()
