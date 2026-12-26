"""Builds public/data/rider.bin.gz and rider-*.webp: the person on the bicycle, with finely shaped hands in fingerless gloves.

Same sources and same call as people.py:  python3 -I pipeline/rider.py DATA SYSTEM SHIRTS PANTS OUT
Two outfits share one body: a jacket for the cold half of the year, a T-shirt with bare arms for the warm one.
"""
import importlib.util, os, sys
import numpy as np
from PIL import Image, ImageFilter

_s = importlib.util.spec_from_file_location('people', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people.py')); P = importlib.util.module_from_spec(_s); _s.loader.exec_module(P)
KEEP, SYS, SHIRTS, OUT = P.KEEP, P.SYS, P.SHIRTS, P.OUT
SKIN, COAT, JEANS, SHOE, TEE, HEAD, GLOVE = 0, 1, 2, 3, 5, 9, 10
HEM, CUFF = .80, .047                                                                           # the glove ends at this part of the first finger bone, and so far behind the wrist


def finer(X, W, faces):
    """One step of Catmull-Clark: points X, weights W, faces of four (corners, texture values). Texture values are halved face by face"""
    n = len(X); edge, rim, F = {}, {}, []
    for k, (c, _) in enumerate(faces):
        for i in range(4): edge.setdefault(tuple(sorted((c[i], c[(i + 1) % 4]))), []).append(k)
    E = {e: n + i for i, e in enumerate(edge)}; m = n + len(E); C = np.array([c for c, _ in faces]); A = np.concatenate([X, W], 1); mid = A[C].mean(1); half = np.array([(A[a] + A[b]) / 2 for a, b in edge])
    out = np.zeros((m + len(faces), A.shape[1])); out[m:] = mid; out[n:m] = [h if len(L) != 2 else (h + mid[L].mean(0)) / 2 for h, L in zip(half, edge.values())]
    fs, fn, es, en, bs, bn = (np.zeros((n, 1 if q else A.shape[1])) for q in (0, 1) * 3)
    for c, a in zip(C, mid): fs[c] += a; fn[c] += 1
    for (a, b), L, h in zip(edge, edge.values(), half):
        for v in (a, b):
            es[v] += h; en[v] += 1
            if len(L) != 2: bs[v] += h; bn[v] += 1
    k = np.maximum(en, 1); inner = (fs / np.maximum(fn, 1) + 2 * es / k + (k - 3) * A) / k; out[:n] = np.where(bn > 0, np.where(bn == 2, (bs / np.maximum(bn, 1) + A) / 2, A), np.where(en > 0, inner, A))
    for i, (c, t) in enumerate(faces):
        t = np.asarray(t); o = t.mean(0); h = [(t[j] + t[(j + 1) % 4]) / 2 for j in range(4)]; e = [E[tuple(sorted((c[j], c[(j + 1) % 4])))] for j in range(4)]
        for j in range(4): F.append(([c[j], e[j], m + i, e[j - 1]], [t[j], h[j], o, h[j - 1]]))
    return out[:, :3], out[:, 3:], F


def normals(X, F):
    C = np.array([c for c, _ in F]); f = np.cross(X[C[:, 2]] - X[C[:, 0]], X[C[:, 3]] - X[C[:, 1]]); N = np.zeros_like(X)
    for j in range(4): np.add.at(N, C[:, j], f)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)


def hand(X, N, W, J, E, s):
    """For the points of one arm: metres past the hem of the glove, side (palm 0, back 1), place on the back of the hand, nail, nearness to a finger joint"""
    j = lambda n: J[f'{n}.{s}']; unit = lambda v: v / np.linalg.norm(v); wr, k2, k3, k5 = j('wrist'), j('finger2-1'), j('finger3-1'), j('finger5-1'); f = unit((k2 + k3 + k5) / 3 - wr); a = unit(k2 - k5); up = unit(np.cross(f, a)); up *= np.sign(up @ np.array([0, 1, 0])) or 1; a = np.cross(up, f)
    if a @ (k2 - k5) < 0: a = -a
    past = np.full(len(X), -.03); nail = np.zeros(len(X)); near = np.zeros(len(X)); bone = lambda n: W[:, KEEP.index(f'{n}.{s}')]
    for i in range(1, 6):
        q = [j(f'finger{i}-{k}') for k in (1, 2, 3)] + [E[f'finger{i}-3.{s}']]; own = sum(bone(f'finger{i}-{k}') for k in (1, 2, 3)) > .5; b = 1 if i == 1 else 0; u = unit(q[b + 1] - q[b]); d = (X - q[b]) @ u - np.linalg.norm(q[b + 1] - q[b]) * (.62 if i == 1 else HEM); tip = own & (bone(f'finger{i}-3') + bone(f'finger{i}-2') * (i != 1) > .5); d = np.where(tip, np.maximum(d, .012), d); past = np.where(own, np.maximum(past, d), past)
        for k in (1, 2): near = np.maximum(near, own * np.exp(-(np.linalg.norm(X - q[k], axis=1) / .0125) ** 4))
        v = unit(q[3] - q[2]); L = np.linalg.norm(q[3] - q[2]); D = X - q[2]; t = D @ v / L; back = N[own].mean(0) if False else (unit(np.cross(v, unit(q[1] - q[0]) + 1e-6)) if i == 1 else up); side = np.cross(v, unit(back - v * (back @ v))); nail = np.maximum(nail, own * (t > .42) * (N @ unit(back - v * (back @ v)) > .45) * (np.abs(D @ side) < .0062))
    w = unit(j('wrist') - j('lowerarm01')); c = -(X - wr) @ w - CUFF; arm = c > -.03; past = np.where(arm, np.maximum(past, c), past); far = (sum(bone(n) for n in ('upperarm01', 'lowerarm01')) > .5); past = np.where(far, .03, past)
    return past, np.clip((N @ up) * .5 + .5, 0, 1), np.stack([(X - wr) @ a, (X - wr) @ f], 1), nail, near


class Parts(P.Mesh):
    """A mesh that also keeps four values a point, and which outfit a triangle belongs to: 0 always, 1 cold, 2 warm"""
    def __init__(self): super().__init__(); self.V, self.G = [], []

    def more(self, X, T, W, faces, kind, wear, V=None):
        a, b = self.n, len(self.F); self.add(X, T, W, faces, kind); self.G += [wear] * (len(self.F) - b); seen, L = set(), []
        for c, t in faces:
            for p, q in zip(c, t):
                if (p, q) not in seen: seen.add((p, q)); L.append(p)
        self.V += [V[p] for p in L] if V is not None else [np.zeros(3)] * (self.n - a)


def main():
    S, M = P.weights(); mac = 'macrodetails'; X, T, F = P.body('male', [(f'{mac}/caucasian-male-young', 1), (f'{mac}/universal-male-young-averagemuscle-averageweight', 1), (f'{mac}/proportions/male-young-averagemuscle-averageweight-idealproportions', .5)], 1.80)
    J = {n: X[S['joints'][f'{n}____head']].mean(0) for n in KEEP if not n.startswith(('hair', 'toe'))}; E = {n: X[S['joints'][f'{n}____tail']].mean(0) for n in J}
    for s in 'LR':
        for D, e in ((J, 'head'), (E, 'tail')): D[f'toe.{s}'] = np.mean([X[S['joints'][f'toe{k}{"-1" if e == "head" else "-2"}.{s}____{e}']].mean(0) for k in range(1, 6)], 0)
    B = [f[:2] for f in F if f[2] == 'body' and len(f[0]) == 4]; own = lambda s, names: M[:, [i for i, n in enumerate(KEEP) if n.endswith('.' + s) and n.startswith(names)]].sum(1); A = P.Atlas(3072, 2048); m = Parts(); tone = lambda a: np.clip(a * np.array([1.02, .99, .95]), 0, 255)
    c = f'{SYS}/clothes/male_casualsuit05/male_casualsuit05'; im = Image.open(f'{c}_diffuse.png').convert('RGB'); box = (742, 1160, 906, 1240); im.paste(im.crop(box).filter(ImageFilter.GaussianBlur(26)), box); suit = A.put(im, (0, 0, 1, 1), (0, 0, 2048, 2048), f'{c}_normal.png', f'{c}_ao.png')     # no maker's patch on the back
    # arms and hands
    skin = f'{SYS}/skins/young_caucasian_male2/young_lightskinned_male_diffuse2.png'; pic = Image.open(skin); u1 = A.put(pic, (.35, .795, .775, 1), (2056, 0, 1008, 486), tint=tone); L = {s: [f for f in B if np.mean(own(s, ('upperarm', 'lowerarm', 'wrist', 'finger'))[f[0]]) > .5] for s in 'LR'}; arms = [f for s in 'LR' for f in L[s]]; q = np.array([T[t] for f in arms for t in f[1]]); on = (q[:, 1] < .205) & (q[:, 0] > .35) & (q[:, 0] < .775); r = q[~on]; b2 = (max(r[:, 0].min() - .004, 0), max(1 - r[:, 1].max() - .004, 0), min(r[:, 0].max() + .004, 1), min(1 - r[:, 1].min() + .004, 1)); print('arm skin', np.round(b2, 3)); u2 = A.put(pic, b2, (2056, 500, 1008, 560), tint=tone)
    for s in 'LR':
        ids = sorted({i for f in L[s] for i in f[0]}); to = {i: k for k, i in enumerate(ids)}; UV = lambda f: [(u1 if all(.35 < T[t][0] < .775 and T[t][1] < .205 for t in f[1]) else u2)(T[t][None])[0] for t in f[1]]; Y, W, G = finer(X[ids], M[ids], [([to[i] for i in f[0]], UV(f)) for f in L[s]]); N = normals(Y, G); N *= np.sign((N * (Y - Y.mean(0))).sum()); past, side, at, nail, near = hand(Y, N, W, J, E, s)
        # points that share a corner and a texture value are one: number the values
        tab, val = {}, []; num = lambda t: tab.setdefault(tuple(np.round(t, 6)), len(tab)); H = [(c_, [num(t) for t in t_]) for c_, t_ in G]; val = np.array(sorted(tab, key=tab.get)); V = np.stack([nail, np.clip((past + .02) / .04, 0, 1), near], 1)
        # skin well under the glove is never seen
        see = [f for f in H if past[f[0]].max() > -.004]; bare = [f for f in see if past[f[0]].min() > .022 and (W[f[0]][:, [KEEP.index(f'{n}.{s}') for n in ('upperarm01', 'lowerarm01', 'lowerarm02')]].sum(1).mean() > .5)]; k = {id(f) for f in bare}; m.more(Y, val, W, [f for f in see if id(f) not in k], SKIN, 0, V); m.more(Y, val, W, bare, SKIN, 2, V)
        # the glove: a second surface, thicker on the palm, rolled at the hem
        t = .0011 + .0009 * np.clip(1 - side * 2, 0, 1) + .0009 * np.exp(-((past + .0014) / .0013) ** 2); shell = [f for f in G if past[f[0]].min() < .003]; pts = np.stack([at[:, 0] / .2 + .5, at[:, 1] / .3 + .4], 1); flat = [(c_, c_) for c_, _ in shell]; m.more(Y + N * t[:, None], np.clip(pts, 0, 1), W, flat, GLOVE, 0, np.stack([side, np.clip((past + .02) / .04, 0, 1), near], 1))
        print(s, 'skin', len(see), 'glove', len(shell), 'reach', past.min().round(3), past.max().round(3), 'nails', int(nail.sum()))
    # clothes
    def wear(path, kind, when, u, pick, grow=0., fine=True):
        k = P.Cloth(path); Y = k.fit(X, grow); F = [f[:2] for f in k.F if pick(k, Y, f)]
        if fine: # rounder folds and hems than the garment's own few points give
            ids = sorted({i for f in F for i in f[0]}); to = {i: j for j, i in enumerate(ids)}; tab = {}; num = lambda t: tab.setdefault(tuple(np.round(t, 6)), len(tab)); four = lambda a: list(a) + list(a[-1:]) * (4 - len(a)); Y, W, F = finer(Y[ids], k.carry(M)[ids], [([to[i] for i in four(c_)], u(k.T[four(t_)])) for c_, t_ in F]); F = [(c_, [num(t) for t in t_]) for c_, t_ in F]; m.more(Y, np.array(sorted(tab, key=tab.get)), W, F, kind, when)
        else: m.more(Y, u(k.T), k.carry(M), F, kind, when)
        return k
    low = lambda k, Y, f: 1 - np.mean([k.T[t][1] for t in f[1]]) > .55 and np.mean([k.T[t][0] for t in f[1]]) < .6 and Y[f[0]][:, 1].max() < 1.12
    wear(f'{c}.mhclo', JEANS, 0, suit, low); wear(f'{c}.mhclo', COAT, 1, suit, lambda k, Y, f: not low(k, Y, f))
    d = f'{SHIRTS}/clothes/toigo_basic_tucked_t-shirt/'; tee = A.put(f'{d}T-shirt_basic.png', (0, 0, 1, 1), (2056, 1070, 480, 480), tint=lambda a: np.clip(a * np.array([.82, .92, .98]), 0, 255)); wear(f'{d}toigo_basic_tucked_t-shirt.mhclo', TEE, 2, tee, lambda k, Y, f: True, .2)
    d = f'{SYS}/clothes/shoes05/shoes05'; shoe = A.put(f'{d}_diffuse.png', (0, 0, 1, 1), (2544, 1070, 480, 480)); wear(f'{d}.mhclo', SHOE, 0, shoe, lambda k, Y, f: max(Y[i, 1] for i in f[0]) < .14, fine=False)
    # head and helmet: only their shadow is ever drawn
    hd = [f for f in B if np.mean(M[f[0]][:, [KEEP.index(n) for n in ('head', 'jaw', 'neck01')]].sum(1)) > .5]; m.more(X, u2(T), M, hd[::3], HEAD, 0); o = J['head'] + np.array([0, .115, .02]); R, Q, w = [], [], np.zeros((9 * 24, len(KEEP))); w[:, KEEP.index('head')] = 1
    for i in range(9):
        for j in range(24): a, b = i / 8 * 1.62, j / 24 * 2 * np.pi; R.append(o + np.array([.098 * np.sin(a) * np.cos(b), .118 * np.cos(a), .135 * np.sin(a) * np.sin(b)]))
    m.more(np.array(R), np.zeros((9 * 24, 2)), w, [([i * 24 + j, i * 24 + (j + 1) % 24, i * 24 + 24 + (j + 1) % 24, i * 24 + 24 + j],) * 2 for i in range(8) for j in range(24)], HEAD, 0)
    r = m.done(); K, FT = r['K'], r['F']; solid = np.isin(K, (SKIN, COAT, JEANS, SHOE)); ao = P.shade(r['P'], r['N'], FT, solid); ao = np.where(np.isin(K, (SKIN, GLOVE)), .45 + .55 * ao, ao); G = np.array(m.G); order = np.argsort(G, kind='stable'); FT = FT[order]; cut = [int((G == k).sum()) for k in range(3)]; V = np.clip(np.array(m.V), 0, 1)
    fix = lambda D: P.swap(np.array([D.get(n, D['neck01']) for n in KEEP])); lo = np.array([-1, -1, -.05]); print(len(K), 'points', len(FT), 'triangles', cut, {int(k): int((K == k).sum()) for k in np.unique(K)}, r['P'].min(0).round(2), r['P'].max(0).round(2))
    items = [('pos', 'u2', np.clip(np.round((r['P'] - lo) / 2 * 65535), 0, 65535)), ('nor', 'i1', np.round(np.concatenate([r['N'], ao[:, None]], 1) * 127)), ('uv', 'u2', np.clip(r['U'], 0, 1) * 65535), ('bi', 'u1', r['bi']), ('bw', 'u1', r['bw']), ('kind', 'u1', np.concatenate([K[:, None], np.round(V * 255)], 1)), ('idx', 'u4', FT), ('cut', 'u4', np.array(cut) * 3), ('joint', 'f4', fix(J)), ('tail', 'f4', fix(E))]
    b = P.pack(items); open(f'{OUT}/rider.bin.gz', 'wb').write(b); A.im.convert('RGB').save(f'{OUT}/rider.webp', quality=84, method=6); A.nm.resize((1536, 1024), Image.LANCZOS).save(f'{OUT}/rider-n.webp', quality=86, method=6); print(len(b) // 1024, 'KB', [os.path.getsize(f'{OUT}/{f}') // 1024 for f in ('rider.webp', 'rider-n.webp')])


if __name__ == '__main__': main()
