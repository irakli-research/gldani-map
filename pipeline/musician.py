"""Builds public/data/musician.bin.gz and musician.webp: the man with the guitar in the lit room (src/inside/musician.js).

Same sources as crowd.py, and the pack hair01; all of it CC0:  python3 -I pipeline/musician.py DATA SYSTEM SHIRTS PANTS OUT PACKS
Unlike the passers-by he keeps all the bones of his fingers, so that they can press strings.
"""
import os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
if os.environ.get('PYLIB'): sys.path.append(os.environ['PYLIB'])
import people as pp
pp.KEEP += ['upperarm02.L', 'upperarm02.R']
import crowd as cr

cr.BONES = list(cr.FULL); cr.at.clear(); cr.at.update({b: i for i, b in enumerate(cr.BONES)}); cr.SIZE = 2048
_weights = pp.weights


def weights():
    """Bones that only long hair has sit in the neck here"""
    S, M = _weights()
    for n in ('hairB', 'hairL', 'hairR'):
        for e in ('head', 'tail'): S['joints'].setdefault(f'{n}____{e}', S['joints'][f'neck01____{e}'])
    return S, M


pp.weights = weights


class Man(cr.Person):
    def fingers(self, X, W, S, grip=None): return X                                            # left straight: the page bends them

    def dress(self, Y, T, W, L, kind, size, **o):
        """Everything twice as fine as on the passers-by. Hair: swept up, blue on its picture says how grey a strand is; skin: a cord round the neck and a full beard in layers"""
        size = (size[0] * 2, size[1] * 2)
        if kind == cr.HAIR:
            P = cr.swap(Y); brow = o.get('brow'); put = self.A.put; box = self.box(T, L); loc = self.on_(T, box)
            if not brow: P = self.swept(P); Y = cr.swap(P)

            def grey(a):
                if brow: a[..., 2] = 0; return put(a)
                v, m = self.spread(loc, L, P, *size); d = v - self.skull; side = np.abs(np.degrees(np.arctan2(d[..., 0], d[..., 1]))); up = v[..., 2] - self.eye[2]; f = cr.noise(v * [1, 1, .25], 900, 5); k = np.where(m, .16 + .55 * cr.step(.085, .02, up) + .16 * cr.step(60, 30, side) * cr.step(.05, .09, up), .3); a[..., 2] = 255 * np.clip(k + 1.3 * (f - .5), 0, 1); return put(a)
            self.A.put = grey
            try: return super().dress(Y, T, W, L, kind, size, **o)
            finally: del self.A.put
        if kind != cr.SKIN: return super().dress(Y, T, W, L, kind, size, **o)
        P = cr.swap(Y); put = self.A.put; loc = self.on_(T, self.box(T, L)); n0 = self.j('neck01')

        def cord(a):
            v, m = self.spread(loc, L, P, *size); d = v - n0; x = np.abs(d[..., 0]) - .034 - .42 * (d[..., 2] + .045); k = np.clip(1.7 - np.abs(x) / .0014, 0, 1) * m * (d[..., 1] > 0) * (d[..., 2] > -.16) * (d[..., 2] < .06); a[..., :3] = a[..., :3] * (1 - k[..., None]) + 22 * k[..., None]; return put(a)
        self.A.put = cord
        try: r = super().dress(Y, T, W, L, kind, size, **o)
        finally: del self.A.put
        self.whiskers(P, T, W, L); return r

    def box(self, T, L): t = np.array([T[q] for f in L for q in f[1]]); return np.array([max(t[:, 0].min() - .004, 0), max(1 - t[:, 1].max() - .004, 0), min(t[:, 0].max() + .004, 1), min(1 - t[:, 1].min() + .004, 1)])

    def on_(self, T, b): return (np.stack([T[:, 0], 1 - T[:, 1]], 1) - b[:2]) / (b[2:] - b[:2])

    def spread(self, loc, L, P, w, h):
        F = [t for f, q in L for t in ([(f[0], q[0]), (f[1], q[1]), (f[2], q[2])], *([[(f[0], q[0]), (f[2], q[2]), (f[3], q[3])]] if len(f) == 4 else []))]; e = [i for t in F for i in t]; return cr.raster(loc[[b for _, b in e]], np.arange(len(e)).reshape(-1, 3), P[[a for a, _ in e]], w, h)

    def swept(self, P):
        """Short hair, brushed up and back from the forehead, in tufts"""
        d = P - self.skull; up = cr.step(.062, .115, P[:, 2] - self.eye[2]); front = cr.step(-.06, .06, d[:, 1]); t = cr.noise(P * [1, .35, 1], 55, 2); k = up * (.35 + .65 * front) * (.55 + .9 * t); n = d / np.linalg.norm(d, axis=1, keepdims=True); return P + n * (.003 + .016 * k)[:, None] + np.stack([k * 0, -.004 * k, .009 * k], 1)

    def grows(self, v):
        """How thickly the beard grows at points of the face (0 to 1), and how long (metres)"""
        z = self.eye[2] - v[..., 2]; d = v - self.skull; a = np.abs(np.degrees(np.arctan2(d[..., 0], d[..., 1]))); x = np.abs(v[..., 0]); s = cr.step; top = np.interp(a, [0, 14, 34, 62, 78, 92], [.049, .052, .073, .058, .026, -.004]); lips = ((x / .027) ** 2 + ((z - .0735) / .0080) ** 2) < 1
        k = s(top - .002, top + .010, z) * s(.160, .125, z) * s(98, 86, a); lip = s(.0480, .0530, z - x * .10) * s(.0700, .0660, z - x * .16) * s(.036, .030, x) * (a < 60); chin = s(.078, .100, z) * s(48, 12, a); return np.maximum(k, lip) * ~lips, .0075 + .006 * s(.06, .09, z) + .021 * chin - .002 * lip * (z < .07)

    def whiskers(self, P, T, W, L, N=12, size=(400, 300)):
        """A full beard: copies of the skin it grows on, each a little farther out and thinner than the one below"""
        g, long = self.grows(P); high = P[:, 2] > self.j('neck01')[2]; L = [f for f in L if all(high[i] for i in f[0]) and max(g[i] for i in f[0]) > .03]
        if not L: return
        t = np.array([(f[0][0], f[0][k], f[0][k + 1]) for f in L for k in range(1, len(f[0]) - 1)]); n = np.zeros_like(P); fn = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); [np.add.at(n, t[:, j], fn) for j in range(3)]; n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        if (n[t[:, 0]] * (P[t[:, 0]] - self.skull)).sum(1).mean() < 0: n = -n
        if len(L) < 150: size = (160, 120)
        print('beard on', len(L), 'faces'); loc = self.on_(T, self.box(T, L)); v, m = self.spread(loc, L, P, *size); k, _ = self.grows(v); hair = .5 * cr.noise(v, 1300, 9) + .5 * cr.noise(v, 620, 4); lo, hi = np.percentile(hair[m], [2, 98]); hair = np.clip((hair - lo) / (hi - lo), 0, 1); w = n * .75 + [0, .10, -.80]; w /= np.linalg.norm(w, axis=1, keepdims=True)
        for i in range(N):
            r = (i + .4) / N
            if i % 3 == 0: thr = .06 + .80 * r ** 1.3 + (1 - k) * .75; a = np.zeros((size[1], size[0], 4)); l = 50 + 46 * hair + 30 * r; a[..., 0] = a[..., 1] = l; a[..., 2] = 255 * np.clip((hair - .93) * 6, 0, .5); a[..., 3] = 255 * np.clip(.5 + (hair - thr) * 5, 0, 1) * m; page = self.A.put(a)
            Q = P + (n * (1 - r) + w * r) * (long * (.35 + .65 * np.clip(g, 0, 1)) * r)[:, None]; self.add(cr.swap(Q), np.clip(loc, 0, .9999) + [page, 0], W, L, cr.HAIR)

    def done(self):
        R = self.m.done(); self.im, where = self.A.lay(); i = np.floor(R['U'][:, 0]).astype(int); U = ((R['U'] - np.stack([i, i * 0], 1)) * (where[i, 2:] - 1) + where[i, :2] + .5) / cr.SIZE
        ao = pp.shade(R['P'], R['N'], R['F'], R['K'] != cr.HAIR); lo = np.array([-1, -1, -.05]); print(len(R['P']), 'points', len(R['F']), 'triangles; sheet used to', self.A.end, {int(k): int((R['K'] == k).sum()) for k in np.unique(R['K'])})
        return [('pos', 'u2', np.clip(np.round((R['P'] - lo) / 2 * 65535), 0, 65535)), ('nor', 'i1', np.round(np.concatenate([R['N'], ao[:, None]], 1) * 127)), ('uv', 'u2', np.clip(U, 0, 1) * 65535), ('bi', 'u1', R['bi']), ('bw', 'u1', R['bw']), ('kind', 'u1', R['K']), ('idx', 'u2', R['F']), ('joint', 'f4', self.J), ('tail', 'f4', self.E)]


HE = dict(sex='male', tall=1.79, bare=True, skin=cr.skin('middleage', 'male'), shape=cr.shape('male', young=.72, old=.28, fat=.16, more=[('nose/nose-hump-incr', .4), ('nose/nose-scale-horiz-incr', .35), ('nose/nose-point-width-incr', .3), ('head/head-scale-horiz-incr', .3), ('head/head-oval', .3)]), beard=(.92, .88), iris=(66, 44, 28),
          wear=[cr.jeans('male_casualsuit02'), cr.top(cr.TEE, push=.006, form=cr.loose), cr.shoes('shoes05')], hair=[cr.hair('short04', (300, 300)), cr.brows('eyebrow012')])

if __name__ == '__main__':
    m = Man('musician', HE); b = pp.pack(m.done()); open(f'{cr.OUT}/musician.bin.gz', 'wb').write(b); im = Image.fromarray(m.im); im.save(f'{cr.OUT}/musician.webp', quality=86, method=6, exact=True, alpha_quality=84); print(len(b) // 1024, 'KB', os.path.getsize(f'{cr.OUT}/musician.webp') // 1024, 'KB')
