"""What couple.py, crowd.py and rider.py share: bodies, clothes and skins of the MakeHuman community (CC0) read, shaped, dressed and packed for the page.

Fetch and unpack https://github.com/makehumancommunity/makehuman (makehuman/data) and the asset packs named in those files
from https://files.makehumancommunity.org/asset_packs/ . They are called with  DATA SYSTEM SHIRTS PANTS OUT  (couple.py: see there).
"""
import gzip, json, math, os, sys
import numpy as np
from PIL import Image, ImageFilter

DATA, SYS, SHIRTS, PANTS, OUT = sys.argv[1:6]
KEEP = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head', 'jaw']
for s in 'LR':
    KEEP += [f'{n}.{s}' for n in ('eye', 'orbicularis03', 'clavicle', 'upperarm01', 'lowerarm01', 'lowerarm02', 'wrist')] + [f'finger{f}-{k}.{s}' for f in range(1, 6) for k in (1, 2, 3)] + [f'{n}.{s}' for n in ('upperleg01', 'lowerleg01', 'foot', 'toe')]
KEEP += ['hairB', 'hairL', 'hairR']


def floats(path):
    with open(path, errors='replace') as f:
        for line in f:
            yield line.split()


def obj(path):
    """points, texture points, faces [(corners, texture corners, group)]"""
    V, T, F, g = [], [], [], ''
    for p in floats(path):
        if not p: continue
        if p[0] == 'v': V.append([float(q) for q in p[1:4]])
        elif p[0] == 'vt': T.append([float(q) for q in p[1:3]])
        elif p[0] == 'g': g = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]
            F.append(([int(q[0]) - 1 for q in c], [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c], g))
    return np.array(V), np.array(T or [[0, 0]]), F


def target(name):
    I, D = [], []
    for p in floats(os.path.join(DATA, 'targets', name + '.target')):
        if len(p) == 4 and p[0] != '#': I.append(int(p[0])); D.append([float(q) for q in p[1:]])
    return np.array(I, int), np.array(D).reshape(-1, 3)


class Cloth:
    """A garment fitted to the body: every point hangs on three points of the body"""
    def __init__(self, path):
        d, self.pins, self.hide, sec = os.path.dirname(path), [], [], ''
        self.scale = {}
        for p in floats(path):
            if not p or p[0].startswith('#'): continue
            if p[0] == 'verts': sec = 'v'; continue
            if p[0] == 'delete_verts': sec = 'd'; continue
            if p[0] in ('x_scale', 'y_scale', 'z_scale'): self.scale[p[0][0]] = (int(p[1]), int(p[2]), float(p[3])); continue
            if p[0] in ('l_shear_x', 'l_shear_y', 'l_shear_z'): self.scale[p[0][-1]] = (int(p[1]), int(p[2]), abs(float(p[3]) - float(p[4]))); continue      # the same, written as the two places
            if p[0] == 'obj_file': self.obj = os.path.join(d, p[1]); continue
            if p[0] == 'material': self.mat = os.path.join(d, p[1]); continue
            if sec == 'v' and p[0].lstrip('-').isdigit():
                self.pins.append((int(p[0]),) * 3 + (1., 0., 0., 0., 0., 0.) if len(p) == 1 else tuple(int(q) for q in p[:3]) + tuple(float(q) for q in p[3:9]))
            elif sec == 'd':
                q, i = p, 0
                while i < len(q):
                    if i + 2 < len(q) and q[i + 1] == '-': self.hide += range(int(q[i]), int(q[i + 2]) + 1); i += 3
                    elif q[i].isdigit(): self.hide.append(int(q[i])); i += 1
                    else: i += 1
        self.V, self.T, self.F = obj(self.obj)
        P = np.array(self.pins); self.i = P[:, :3].astype(int); self.w = P[:, 3:6]; self.d = P[:, 6:9]

    def fit(self, X, grow=0.):
        k = np.array([abs(X[self.scale[a][0], j] - X[self.scale[a][1], j]) / self.scale[a][2] if a in self.scale else 1. for j, a in enumerate('xyz')])
        return (X[self.i] * self.w[:, :, None]).sum(1) + self.d * k * (1 + grow)

    def carry(self, W):
        return (W[self.i] * self.w[:, :, None]).sum(1)


def weights():
    S = json.load(open(os.path.join(DATA, 'rigs/default.mhskel'))); W = json.load(open(os.path.join(DATA, 'rigs/default_weights.mhw')))['weights']; B = S['bones']
    def to(n):
        while n not in KEEP:
            if n.startswith('toe'): return 'toe.' + n[-1]
            n = B[n]['parent']
        return n
    M = np.zeros((19158, len(KEEP)))
    for n, L in W.items():
        k = KEEP.index(to(n))
        for i, w in L: M[i, k] += w
    s = M.sum(1, keepdims=True); M[s[:, 0] == 0, 0] = 1; M /= np.maximum(M.sum(1, keepdims=True), 1e-9)
    return S, M


def swap(P): return np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1)                                 # right, forward, up


def body(sex, parts, tall):
    V, T, F = obj(os.path.join(DATA, '3dobjs/base.obj')); X = V.copy()
    for n, k in parts:
        i, d = target(n); X[i] += d * k
    skin = sorted({c for f in F if f[2] == 'body' for c in f[0]}); lo, hi = X[skin, 1].min(), X[skin, 1].max(); s = tall / (hi - lo)
    X[:, 1] -= lo; X[:, [0, 2]] -= [0, X[skin, 2].mean() * 0]; return X * s, T, F


class Atlas:
    """One picture for all surfaces of a person, and a smaller one with their relief and creases"""
    def __init__(self, w=2048, h=1024):
        self.s = (w, h); self.im = Image.new('RGBA', (w, h), (128, 110, 100, 255)); self.nm = Image.new('RGB', (w, h), (128, 128, 255))

    def put(self, src, box, at, relief=None, crease=None, tint=None, alpha=False):
        """src: picture or colour; box: part of it (0-1, from the top left); at: x, y, width, height here. Returns the map from the picture's texture points"""
        x, y, w, h = at; im = src if isinstance(src, Image.Image) else Image.open(src); W, H = im.size; c = [round(box[0] * W), round(box[1] * H), round(box[2] * W), round(box[3] * H)]; pick = lambda i, m: i.convert(m).crop([round(q * k) for q, k in zip(box, i.size * 2)]).resize((w, h), Image.LANCZOS)
        a = np.asarray(pick(im, 'RGBA')).astype(float) if alpha else np.asarray(pick(im, 'RGB')).astype(float)
        if tint: a[..., :3] = tint(a[..., :3])
        if alpha:                                                                              # colour spreads under the clear parts, so edges stay clean
            m = a[..., 3:] / 255; b = a[..., :3] * m; big = lambda q, r: np.asarray(Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(float); n, dn = big(b, 5), big(np.repeat(m * 255, 3, 2), 5) / 255; f = np.where(dn > .02, n / np.maximum(dn, .02), b.sum((0, 1)) / max(m.sum(), 1)); a[..., :3] = a[..., :3] * m + f * (1 - m)
        self.im.paste(Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA'), (x, y))
        if relief or crease:
            n = np.asarray(pick(Image.open(relief), 'RGB')).copy() if relief else np.full((h, w, 3), (128, 128, 255), np.uint8); n[..., 2] = np.asarray(pick(Image.open(crease), 'L')) if crease else 255; self.nm.paste(Image.fromarray(n), (x, y))
        k = np.array([w / (box[2] - box[0]), h / (box[3] - box[1])]) / self.s; o = np.array([x, y]) / self.s - np.array(box[:2]) * k
        return lambda T: np.stack([T[:, 0], 1 - T[:, 1]], 1) * k + o


class Mesh:
    def __init__(self): self.P, self.U, self.W, self.K, self.F, self.n = [], [], [], [], [], 0

    def add(self, X, T, W, faces, kind):
        """faces: (corners, texture corners); points are split where the texture has a seam"""
        idx, P, U, B, F = {}, [], [], [], []
        for c, t in faces:
            q = []
            for a, b in zip(c, t):
                if (a, b) not in idx: idx[a, b] = len(P); P.append(X[a]); U.append(T[b]); B.append(W[a])
                q.append(idx[a, b] + self.n)
            F += [q[:3]] + ([[q[0], q[2], q[3]]] if len(q) == 4 else [])
        self.P += P; self.U += U; self.W += B; self.K += [kind] * len(P); self.F += F; self.n += len(P)

    def done(self):
        P, F = np.array(self.P), np.array(self.F); P = swap(P); K = np.array(self.K); key = np.round(P * 2e4).astype(int) * 1; key = np.concatenate([key, K[:, None]], 1); _, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
        a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; fn = np.cross(b - a, c - a); N = np.zeros((inv.max() + 1, 3))
        for j in range(3): np.add.at(N, inv[F[:, j]], fn)
        N = N[inv]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12); W = np.array(self.W); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w = w / w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
        return dict(P=P, N=N, U=np.array(self.U), K=K, F=F, bi=o, bw=q)


def shade(P, N, F, solid):
    """How much sky each point sees within a hand's breadth: 1 open, 0 closed"""
    s = .008; lo = P.min(0) - .2; n = np.ceil((P.max(0) + .2 - lo) / s).astype(int); G = np.zeros(n, bool); T = F[solid[F[:, 0]]]
    for u, v in [(a / 5, b / 5) for a in range(6) for b in range(6 - a)]:
        q = P[T[:, 0]] * (1 - u - v) + P[T[:, 1]] * u + P[T[:, 2]] * v; G[tuple(((q - lo) / s).astype(int).T)] = True
    i = np.arange(64) + .5; z = 1 - 2 * i / 64; f = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(f) * np.sqrt(1 - z * z), np.sin(f) * np.sqrt(1 - z * z), z], 1); hit, tot = np.zeros(len(P)), np.zeros(len(P))
    for d in D:
        c = N @ d; on = c > .1; free = np.ones(len(P))
        for t in np.arange(.02, .17, .01):
            q = P + N * .008 + d * t; free *= ~(G[tuple(((q - lo) / s).astype(int).T)] & (free > 0)) | (free == 0)
        hit += free * c * on; tot += c * on
    return hit / np.maximum(tot, 1e-6)


def island(faces, T, keep):
    """Faces whose texture lies inside the part of the picture that is kept"""
    return [f for f in faces if all(keep[0] <= T[t][0] <= keep[2] and keep[1] <= 1 - T[t][1] <= keep[3] for t in f[1])]


def ball(X, joint, r, W, bone, m):
    """An eyeball: rows from the pupil outwards"""
    c = X[joint].mean(0); P, T, F = [], [], []
    for i in range(11):
        for j in range(17): a, b = i / 10 * 2.2, j / 16 * 2 * math.pi; P.append(c + r * np.array([math.sin(a) * math.cos(b), math.sin(a) * math.sin(b), math.cos(a)])); T.append([.5 + .5 * a / 2.2 * math.cos(b), .5 + .5 * a / 2.2 * math.sin(b)])
    for i in range(10):
        for j in range(16): q = i * 17 + j; F.append(([q, q + 17, q + 18, q + 1],) * 2)
    w = np.zeros((len(P), len(KEEP))); w[:, KEEP.index(bone)] = 1; m.add(np.array(P), np.array(T), w, F, 4)


CROWN = np.array([0, -.075, .02])                                                               # the middle of the skull, seen from between the eyes


def airy(G, P):
    """For every point of the locks: the direction the light comes from and how much of it, through the other hair and past the body"""
    s = .012; Q = G.reshape(-1, 3); lo = np.minimum(Q.min(0), P.min(0)) - .2; n = np.ceil((np.maximum(Q.max(0), P.max(0)) + .2 - lo) / s).astype(int); H, B = np.zeros(n), np.zeros(n, bool); B[tuple(((P - lo) / s).astype(int).T)] = True
    f = np.linspace(0, 1, 5)[:, None, None, None]; np.add.at(H, tuple((((G[:, :-1] * (1 - f) + G[:, 1:] * f).reshape(-1, 3) - lo) / s).astype(int).T), .11)
    i = np.arange(48) + .5; z = 1 - 2 * i / 48; a = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z], 1); N, A = np.zeros_like(Q), np.zeros(len(Q))
    for d in D:
        t = np.ones(len(Q))
        for k in np.arange(1.5, 11): c = tuple(((Q + d * k * s - lo) / s).astype(int).T); t *= np.exp(-H[c]) * np.where(B[c], .05, 1)
        N += t[:, None] * d; A += t / 48
    return np.concatenate([N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9), (A / np.percentile(A, 97)).clip(0, 1)[:, None]], 1)


def pack(items):
    head, blob, off = [], [], 0; T = {'f4': np.float32, 'u2': np.uint16, 'u1': np.uint8, 'i1': np.int8, 'i2': np.int16, 'u4': np.uint32}
    for n, t, a in items:
        b = np.ascontiguousarray(np.asarray(a), dtype=T[t]).tobytes(); head.append([n, t, off, int(np.asarray(a).size)]); b += b'\0' * (-len(b) % 4); blob.append(b); off += len(b)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); return gzip.compress(len(h).to_bytes(4, 'little') + h + b''.join(blob), 9, mtime=0)
