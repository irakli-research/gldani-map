"""Builds public/data/people.bin.gz and people-*.webp: two people with clothes, hair and bones.

Base mesh, shapes, clothes and skins come from the MakeHuman community and are CC0. Fetch and unpack
  https://github.com/makehumancommunity/makehuman (makehuman/data) and the asset packs makehuman_system_assets, shirts01, pants01
from https://files.makehumancommunity.org/asset_packs/ , then run:  python3 -I pipeline/people.py DATA SYSTEM SHIRTS PANTS OUT
The curls are grown here, strand by strand.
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
LINE = [30, 30, 26, 12, 8, -10, -30, -36]                                                       # the hairline: angle up from the ears' level at 0, 25, 48, 66, 84, 100, 125 and 180 degrees from the front


def furry(P, C):
    """1 where hair grows on the head"""
    D = P - C; D /= np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9); a = np.abs(np.degrees(np.arctan2(D[:, 0], D[:, 1]))); e = np.degrees(np.arcsin(D[:, 2])); return np.clip((e - np.interp(a, [0, 25, 48, 66, 84, 100, 125, 180], LINE)) / 7 + .4, 0, 1) * (P[:, 2] > C[2] - .11)


def curls(P, N, F, K, C, rnd):
    """Long curls: the line each lock follows from the scalp over the head, the shoulders and the back. C: centre of the skull"""
    from scipy.spatial import cKDTree
    tree = cKDTree(P); head = (K == 0) & (P[:, 2] > C[2] - .12); out = []; n = 500
    i = np.arange(int(n * 2.4)) + .5; z = 1 - 2 * i / len(i); f = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.sin(f) * np.sqrt(1 - z * z), np.cos(f) * np.sqrt(1 - z * z), z], 1); H = P[head]; HN = N[head]; U = H - C; U /= np.linalg.norm(U, axis=1, keepdims=True); near = cKDTree(U)
    for d in D:
        a = abs(math.degrees(math.atan2(d[0], d[1]))); e = math.degrees(math.asin(d[2])); line = np.interp(a, [0, 25, 48, 66, 84, 100, 125, 180], LINE)      # hairline: angle up from the ears' level, by direction
        if e < line: continue
        w, j = near.query(d, 4); p = H[j].mean(0); m = HN[j].mean(0); m /= np.linalg.norm(m); side = np.sign(p[0] - .012) or 1.; layer = rnd.random(); front = np.clip(math.cos(math.radians(a)), 0, 1); top = np.clip(d[2], 0, 1)
        L = rnd.uniform(.40, .47) * (1 - .18 * (e < 0)); back = np.clip((a - 80) / 50, 0, 1); v = m * .28 + np.array([side * (.35 + .75 * front * (1 - .5 * top)) * (1 - back) + rnd.uniform(-.34, .34) * back, -.62 * front - .12, .05 * top]);     # parted in front, falling straight behind
        v /= np.linalg.norm(v); p = p - m * .002; path = [p]; st = .009
        for s in range(int(L / st)):
            q = s * st; v = v + np.array([0, 0, -1.]) * (.10 + .10 * min(q / .14, 1)); v /= np.linalg.norm(v); o = p; p = p + v * st; _, g = tree.query(p, 3); b = P[g].mean(0); m = N[g].mean(0); m /= max(np.linalg.norm(m), 1e-6); h = (p - b) @ m; want = .004 + (.004 + .015 * layer) * min(q / .07, 1) + .040 * layer * np.clip((C[2] + .055 - p[2]) / .13, 0, 1); inside = np.linalg.norm(p - b) < .09
            if inside: p = p + m * (want - h) * (.6 if h < want else .3 * np.clip((p[2] - C[2] + .10) / .10, 0, 1))   # pushed off the head, and kept close to it above the ears
            if p[1] > C[1] + .035 and C[2] - .17 < p[2] < C[2] + .055:                          # stays out of the face
                k = .076 + .012 * layer
                if abs(p[0]) < k: p[0] += (side * k - p[0]) * .35
            v = v * .35 + (p - o) / max(np.linalg.norm(p - o), 1e-6) * .65; v /= np.linalg.norm(v); path.append(p)
        Q = np.array(path)
        for _ in range(3): Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
        t = np.linspace(0, len(Q) - 1, 14); out.append(np.stack([np.interp(t, np.arange(len(Q)), Q[:, c]) for c in range(3)], 1))
    return np.array(out)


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


def person(sex, S, M, spec):
    X, T, F = body(sex, spec['shape'], spec['tall']); A = Atlas(); m = Mesh(); hide = set(); skin = f'{SYS}/skins/{spec["skin"]}'
    wear = [(Cloth(p), q) for p, q in spec['wear']]
    for c, _ in wear: hide |= set(c.hide)
    B = [f[:2] for f in F if f[2] == 'body' and not all(i in hide for i in f[0])]
    for keep, at in (((.638, .165, 1, .87), (0, 0, 536, 1024)), ((.35, .795, .775, 1), (544, 780, 512, 244)), ((.09, 0, .68, .27), (1064, 780, 340, 156)), ((.24, .63, .45, .84), (1064, 944, 80, 80)), ((.74, .85, .95, 1), (1152, 944, 80, 80)), ((0, .35, .16, .47), (1240, 944, 80, 80))):
        L = island(B, T, keep); u = A.put(skin, keep, at, tint=spec.get('tone')); m.add(X, u(T), M, L, 0); used = {id(f) for f in L}; B = [f for f in B if id(f) not in used]
    print(sex, 'body faces left out', len(B))
    for (c, q) in wear:
        Y = c.fit(X, q.get('grow', 0)); L = [f[:2] for f in c.F]
        if q.get('loose'): a, b, k = q['loose']; o = Y * [1, 0, 1] - [0, 0, X[S['joints']['root____head']].mean(0)[2]]; Y = Y + o / np.linalg.norm(o, axis=1, keepdims=True) * (np.clip((b - Y[:, 1]) / (b - a), 0, 1) * k)[:, None]  # hangs clear of the trousers
        if q.get('only'):                                                                      # part of a garment, by its place in the picture
            L = [f for f in L if all(q['only'][0] <= c.T[t][0] <= q['only'][2] and q['only'][1] <= 1 - c.T[t][1] <= q['only'][3] for t in f[1])]
        if q.get('waist'): L = [f for f in L if max(Y[i, 1] for i in f[0]) < q['waist']]        # the sleeves of the same suit stay out
        if q.get('below'): L = [f for f in L if max(Y[i, 1] for i in f[0]) < q['below']]        # no socks where trousers cover them
        t = np.array([c.T[t] for f in L for t in f[1]]); box = (max(t[:, 0].min() - .004, 0), max(1 - t[:, 1].max() - .004, 0), min(t[:, 0].max() + .004, 1), min(1 - t[:, 1].min() + .004, 1)); u = A.put(q['tex'], box, q['at'], q.get('relief'), q.get('crease'), q.get('tint'), q.get('alpha', False)); m.add(Y, u(c.T), c.carry(M), L, q['kind'])
    at = lambda n, e: X[S['joints'][f'{n}____{e}']].mean(0) if n[:4] != 'toe.' else np.mean([X[S['joints'][f'toe{k}{"-1" if e == "head" else "-2"}{n[3:]}____{e}']].mean(0) for k in range(1, 6)], 0)
    J, E = ({n: at(n, e) for n in KEEP if not n.startswith('hair')} for e in ('head', 'tail'))
    for s, g in (('L', 'helper-l-eye'), ('R', 'helper-r-eye')):
        c = sorted({i for f in F if f[2] == g for i in f[0]}); q = X[c]; o = S['joints'][f'eye.{s}____head']; r = np.linalg.norm(q - X[o].mean(0), axis=1); ball(X, o, np.percentile(r, 60), None, 'eye.' + s, m)
    R = m.done(); solid = np.isin(R['K'], (0, 1, 2, 3)); R['ao'] = shade(R['P'], R['N'], R['F'], solid); R['J'] = swap(np.array([J.get(n, J['neck01']) for n in KEEP])); R['E'] = swap(np.array([E.get(n, J['neck01']) for n in KEEP])); return R, A


def pack(items):
    head, blob, off = [], [], 0; T = {'f4': np.float32, 'u2': np.uint16, 'u1': np.uint8, 'i1': np.int8, 'u4': np.uint32}
    for n, t, a in items:
        b = np.ascontiguousarray(np.asarray(a), dtype=T[t]).tobytes(); head.append([n, t, off, int(np.asarray(a).size)]); b += b'\0' * (-len(b) % 4); blob.append(b); off += len(b)
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); return gzip.compress(len(h).to_bytes(4, 'little') + h + b''.join(blob), 9, mtime=0)


def main():
    S, M = weights(); c = f'{SYS}/clothes'; mac = 'macrodetails'; ex = 'expression/units/caucasian'; grey = lambda a: a @ np.array([[.3], [.59], [.11]])
    knit = lambda a: np.clip((grey(a) / 82) ** .8, 0, 1.25) * np.array([[[214, 196, 166]]]); black = lambda a: grey(a) * .5 * np.array([[[1.1, .95, .85]]])
    she = dict(tall=1.66, skin='young_caucasian_female2/young_lightskinned_female_diffuse2.png', shape=[(f'{mac}/caucasian-female-young', 1), (f'{mac}/universal-female-young-averagemuscle-averageweight', .55), (f'{mac}/universal-female-young-averagemuscle-minweight', .45), (f'{mac}/proportions/female-young-averagemuscle-averageweight-idealproportions', .6), (f'{ex}/mouth-corner-puller', .32), (f'{ex}/eyebrows-left-inner-up', .7), (f'{ex}/eyebrows-right-inner-up', .7), ('eyes/l-eye-height2-incr', .35), ('eyes/r-eye-height2-incr', .35)], wear=[
        (f'{SHIRTS}/clothes/toigo_fisherman_sweater/toigo_fisherman_sweater.mhclo', dict(kind=1, at=(544, 0, 620, 620), tex=f'{SHIRTS}/clothes/toigo_fisherman_sweater/shirt-knit.png', relief=f'{SHIRTS}/clothes/toigo_fisherman_sweater/shirt-knit-NORM.png', tint=knit, grow=.25, loose=(.95, 1.06, .011))),
        (f'{c}/female_casualsuit01/female_casualsuit01.mhclo', dict(kind=2, at=(1172, 0, 580, 620), waist=1.09, only=(0, .42, .78, 1), tex=f'{c}/female_casualsuit01/female_casualsuit01_diffuse.png', relief=f'{c}/female_casualsuit01/female_casualsuit01_normal.png', crease=f'{c}/female_casualsuit01/female_casualsuit01_ao.png')),
        (f'{c}/shoes05/shoes05.mhclo', dict(kind=3, below=.112, at=(1760, 0, 288, 288), tex=f'{c}/shoes05/shoes05_diffuse.png')),
        (f'{SYS}/eyebrows/eyebrow001/eyebrow001.mhclo', dict(kind=6, at=(1760, 296, 256, 128), tex=f'{SYS}/eyebrows/eyebrow001/eyebrow001.png', alpha=True)), (f'{SYS}/eyelashes/eyelashes02/eyelashes02.mhclo', dict(kind=8, at=(1760, 432, 256, 188), tex=f'{SYS}/eyelashes/eyelashes02/eyelashes02.png', alpha=True))])
    he = dict(tall=1.77, skin='young_caucasian_male2/young_lightskinned_male_diffuse2.png', shape=[(f'{mac}/caucasian-male-young', 1), (f'{mac}/universal-male-young-averagemuscle-averageweight', 1), (f'{mac}/proportions/male-young-averagemuscle-averageweight-idealproportions', .5), (f'{ex}/mouth-corner-puller', .32), (f'{ex}/eyebrows-left-inner-up', .7), (f'{ex}/eyebrows-right-inner-up', .7), ('eyes/l-eye-height2-incr', .15), ('eyes/r-eye-height2-incr', .15)], wear=[
        (f'{c}/male_casualsuit01/male_casualsuit01.mhclo', dict(kind=1, at=(544, 0, 772, 772), tex=f'{c}/male_casualsuit01/male_casualsuit01_diffuse.png', relief=f'{c}/male_casualsuit01/male_casualsuit01_normal.png', crease=f'{c}/male_casualsuit01/male_casualsuit01_ao.png')),
        (f'{c}/shoes02/shoes02.mhclo', dict(kind=3, below=.112, at=(1412, 780, 244, 244), tex=f'{c}/shoes02/shoes02_diffuse.png')),
        (f'{SYS}/hair/short01/short01.mhclo', dict(kind=7, at=(1324, 0, 724, 724), tex=f'{SYS}/hair/short01/short01_diffuse.png', alpha=True)),
        (f'{SYS}/eyebrows/eyebrow012/eyebrow012.mhclo', dict(kind=6, at=(1664, 732, 256, 128), tex=f'{SYS}/eyebrows/eyebrow012/eyebrow012.png', alpha=True))])
    items = []
    for id, sex, spec in (('w', 'female', she), ('m', 'male', he)):
        R, A = person(sex, S, M, spec); P = R['P']; q = lambda a, lo: np.clip(np.round((a - lo) / 2 * 65535), 0, 65535); lo = np.array([-1, -1, -.05])
        print(id, len(P), 'points', len(R['F']), 'triangles', P.min(0).round(3), P.max(0).round(3), {int(k): int((R['K'] == k).sum()) for k in np.unique(R['K'])})
        items += [(f'{id}_pos', 'u2', q(P, lo)), (f'{id}_nor', 'i1', np.round(np.concatenate([R['N'], R['ao'][:, None]], 1) * 127)), (f'{id}_uv', 'u2', np.clip(R['U'], 0, 1) * 65535), (f'{id}_bi', 'u1', R['bi']), (f'{id}_bw', 'u1', R['bw']), (f'{id}_kind', 'u1', np.stack([R['K'], furry(P, R['J'][[KEEP.index('eye.L'), KEEP.index('eye.R')]].mean(0) + CROWN) * 255 * (R['K'] == 0)], 1)), (f'{id}_idx', 'u2', R['F']), (f'{id}_joint', 'f4', R['J']), (f'{id}_tail', 'f4', R['E'])]
        if id == 'w':
            body_ = np.isin(R['K'], (0, 1)); eye = R['J'][[KEEP.index('eye.L'), KEEP.index('eye.R')]].mean(0); G = curls(P[body_], R['N'][body_], None, R['K'][body_], eye + CROWN, np.random.default_rng(7)); print('locks', G.shape, G.min((0, 1)).round(2), G.max((0, 1)).round(2)); items += [('w_locks', 'u2', q(G, lo)), ('w_air', 'i1', np.round(airy(G, P[body_]) * 127))]
        A.im.save(f'{OUT}/people-{id}.webp', quality=86, method=6, exact=True); A.nm.resize((1024, 512), Image.LANCZOS).save(f'{OUT}/people-{id}n.webp', quality=88, method=6)
    b = pack(items); open(f'{OUT}/people.bin.gz', 'wb').write(b); print(len(b) // 1024, 'KB', {f: os.path.getsize(f'{OUT}/{f}') // 1024 for f in sorted(os.listdir(OUT)) if f.startswith('people-')})


if __name__ == '__main__': main()
