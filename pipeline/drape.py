"""Cloth that hangs: garments of the MakeHuman community are cut close to the body; here they are made as wide and long as wanted and let fall over it, once standing and once sitting with bent arms.
Used by couple.py. Points are in metres: right, forward, up."""
import math
import numba as nb
import numpy as np
import scipy.sparse as sp
from scipy.spatial import cKDTree


def spin(axis, a):
    x, y, z = axis / np.linalg.norm(axis); c, s, t = math.cos(a), math.sin(a), 1 - math.cos(a); return np.array([[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]])


PARENT = {'spine05': 'root', 'spine03': 'spine05', 'spine01': 'spine03', 'neck01': 'spine01', 'head': 'neck01'}
for s in 'LR':
    PARENT.update({f'clavicle.{s}': 'spine01', f'upperarm01.{s}': f'clavicle.{s}', f'upperarm02.{s}': f'upperarm01.{s}', f'lowerarm01.{s}': f'upperarm02.{s}', f'lowerarm02.{s}': f'lowerarm01.{s}', f'wrist.{s}': f'lowerarm02.{s}', f'upperleg01.{s}': 'root', f'lowerleg01.{s}': f'upperleg01.{s}', f'foot.{s}': f'lowerleg01.{s}', f'toe.{s}': f'foot.{s}'})


def pose(keep, J, sit):
    """Matrices of the bones. sit: 0 standing with the arms down, 1 sitting with the hands in front"""
    R, P = {'root': np.eye(3)}, {'root': J[keep.index('root')]}; at = lambda n: J[keep.index(n)]
    def turn(n):
        s = n[-1]; side = -1 if s == 'L' else 1                                                # right is +x
        if n.startswith('upperarm01'):
            a, b, c = at(n), at(f'lowerarm01.{s}'), at(f'wrist.{s}'); v = (b - a) / np.linalg.norm(b - a); now = math.atan2(abs(v[0]), -v[2]); return spin(np.array([1., 0, 0]), math.radians(26) * sit) @ spin(np.array([0, 1., 0]), side * (now - math.radians(13 - 3 * sit)))
        if n.startswith('lowerarm01'):
            a, b, c = at(f'upperarm01.{s}'), at(n), at(f'wrist.{s}'); h = np.cross(b - a, c - b); return spin(h, math.radians(4 + 72 * sit))
        if n.startswith('upperleg'): return spin(np.array([0, 1., 0]), side * math.radians(-3 * sit)) @ spin(np.array([1., 0, 0]), math.radians(84) * sit)
        if n.startswith('lowerleg'): return spin(np.array([1., 0, 0]), -math.radians(86) * sit)
        if n == 'spine03': return spin(np.array([1., 0, 0]), -math.radians(9) * sit)
        return np.eye(3)
    def get(n):
        if n not in R:
            p = PARENT.get(n) or ('head' if n[:4] in ('jaw', 'eye.', 'orbi', 'hair') else f'wrist.{n[-1]}' if n.startswith('finger') else 'root'); get(p); R[n] = R[p] @ turn(n); P[n] = P[p] + R[p] @ (at(n) - at(p))
        return R[n], P[n]
    out = np.zeros((len(keep), 3, 4))
    for i, n in enumerate(keep): r, p = get(n); out[i, :, :3] = r; out[i, :, 3] = p - r @ J[i]
    return out


def bend(A, X, W): B = np.tensordot(W, A, 1); return np.einsum('nij,nj->ni', B[:, :, :3], X) + B[:, :, 3]
def unbend(A, X, W): B = np.tensordot(W, A, 1); return np.linalg.solve(B[:, :, :3], (X - B[:, :, 3])[..., None])[..., 0]


@nb.njit(cache=True, fastmath=True)
def relax(X, w, E, L, k, times):
    """Edges back to their lengths; a thread gives way when pushed together but not when pulled"""
    for _ in range(times):
        for e in range(len(E)):
            a, b = E[e, 0], E[e, 1]; s = w[a] + w[b]
            if s == 0: continue
            dx, dy, dz = X[b, 0] - X[a, 0], X[b, 1] - X[a, 1], X[b, 2] - X[a, 2]; l = math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9; f = (l - L[e]) / l / s * (k[e] if l > L[e] else k[e] * .55); X[a, 0] += dx * f * w[a]; X[a, 1] += dy * f * w[a]; X[a, 2] += dz * f * w[a]; X[b, 0] -= dx * f * w[b]; X[b, 1] -= dy * f * w[b]; X[b, 2] -= dz * f * w[b]


def threads(F, n):
    """Edges, diagonals and the pairs across an edge"""
    E, D = {}, []
    for f in F:
        for i in range(4): a, b = f[i], f[(i + 1) % 4]; E.setdefault((min(a, b), max(a, b)), []).append(f)
        D += [(f[0], f[2]), (f[1], f[3])]
    far = {}
    for (a, b), L in E.items():
        for f in L: i = list(f).index(a); j = (i + 2) % 4; o = f[(i + 1) % 4] if f[(i + 1) % 4] != b else f[(i - 1) % 4]; far.setdefault((a, b), []).append(o)
    near = {}
    for a, b in E: near.setdefault(a, []).append(b); near.setdefault(b, []).append(a)
    quads = {}
    for i, f in enumerate(F):
        for a in f: quads.setdefault(a, set()).add(i)
    long = [(p, q) for v, L in near.items() if len(L) == 4 for x, p in enumerate(L) for q in L[x + 1:] if not any(p in F[i] and q in F[i] for i in quads[v])]; edge = [e for e, L in E.items() if len(L) == 1]
    return np.array(list(E)), np.array(D), np.array(long), np.array(edge)


def hang(keep, J, X, W, F, body, body2, BN, BW, wide, tall, pin, thick, stiff=None, weight=.35, soft=.25, steps=(260, 260), seed=1):
    """X, W, F: points, bone shares and quads of a garment as it is cut; body, body2, BN, BW: points of what lies under it, standing and sitting, their normals and bone shares; wide, tall: how much wider and longer each point's cloth is; pin: 0 free to 1 held; thick: how far it stays off the skin; stiff: 1 where a ribbed band keeps its shape.
    Gives the garment in the shape of the mesh, twice: hung standing and hung sitting"""
    rnd = np.random.default_rng(seed); E, D, B, rim = threads(F, len(X)); bone = W.argmax(1); down = np.zeros((len(keep), 3)); nxt = {'upperarm01': 'lowerarm01', 'upperarm02': 'lowerarm01', 'lowerarm01': 'wrist', 'lowerarm02': 'wrist', 'upperleg01': 'lowerleg01', 'lowerleg01': 'foot', 'clavicle': 'upperarm01'}
    for i, n in enumerate(keep): b = nxt.get(n.split('.')[0]); v = J[keep.index(f'{b}.{n[-1]}')] - J[i] if b and not n.startswith('clav') else np.array([0, 0, -1.]); down[i] = v / max(np.linalg.norm(v), 1e-9)
    axis = W @ down; axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    def lengths(E, slack=1.): v = X[E[:, 1]] - X[E[:, 0]]; a = axis[E].mean(1); a /= np.linalg.norm(a, axis=1, keepdims=True); l = (v * a).sum(1); p = np.linalg.norm(v - a * l[:, None], axis=1); return np.hypot(l * tall[E].mean(1), p * wide[E].mean(1)) * slack
    stiff = np.zeros(len(X)) if stiff is None else stiff; edge = np.zeros(len(X), bool); edge[rim] = True; nb_ = sp.coo_matrix((np.ones(len(E)), E.T), shape=(len(X),) * 2).tocsr(); nb_ = nb_ + nb_.T; r_ = sp.coo_matrix((np.ones(len(rim)), rim.T), shape=(len(X),) * 2).tocsr(); r_ = r_ + r_.T; own = sp.diags(edge.astype(float)); nb_ = sp.diags(1 - edge.astype(float)) @ nb_ + own @ r_; nb_ = sp.diags(1 / np.maximum(np.asarray(nb_.sum(1)).ravel(), 1)) @ nb_
    allE = np.concatenate([E, D, B]); L = np.concatenate([lengths(E), lengths(D), lengths(B)]); k = np.concatenate([np.full(len(E), 1.), np.full(len(D), .35), soft * .35 + .5 * stiff[B].mean(1)]); o = rnd.permutation(len(allE)); allE, L, k = allE[o], L[o], k[o]; w = 1 - np.clip(pin, 0, 1); w[w < .02] = 0; out = []
    A = pose(keep, J, 0); Q = bend(A, X, W) ; Q = Q + rnd.normal(0, .0006, Q.shape); V = np.zeros_like(Q); h = 1 / 110
    def solid(A, q): B_ = np.tensordot(BW, A, 1); P = np.einsum('nij,nj->ni', B_[:, :, :3], body * (1 - q) + body2 * q) + B_[:, :, 3]; n = np.einsum('nij,nj->ni', B_[:, :, :3], BN); return P, n / np.linalg.norm(n, axis=1, keepdims=True), cKDTree(P)
    P, N, T = solid(A, 0); held = bend(A, X, W)
    for phase, m in enumerate(steps):
        for s in range(m):
            if phase == 1 and s < 120:
                q = .5 - .5 * math.cos((s + 1) / 120 * math.pi); A2 = pose(keep, J, q); Q += bend(A2, X, W) - held; held = bend(A2, X, W); A = A2; P, N, T = solid(A, q)
            V = V * (.97 if s < m - 60 else .85); V[:, 2] -= 9.8 * h * weight; O = Q; Q = Q + V * h; g = pin[:, None] ** 2; Q = Q * (1 - g) + held * g
            for r in range(3):
                relax(Q, np.maximum(w, .02), allE, L, k, 9); d, j = T.query(Q, 4, workers=2); n = N[j]; gap = ((Q[:, None] - P[j]) * n).sum(2); c = 1 / (d + 1e-3) ** 2; c = c / c.sum(1, keepdims=True); n = (n * c[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); gap = (gap * c).sum(1); push = np.clip(thick - gap, 0, .02) * (d[:, 0] < .09); Q = Q + n * push[:, None]
                if r == 2: touch = push > 0; t = Q - O; t -= n * (t * n).sum(1, keepdims=True); Q[touch] -= t[touch] * .55
            V = np.clip((Q - O) / h, -2.5, 2.5)
        for r in range(24):                                                                     # knitwear has no sharp creases: small wrinkles go, bands lie smooth, and what sank into the body comes out again
            for g in (.5, -.52 * (1 - stiff[:, None]) + .1 * stiff[:, None]): Q = Q + (nb_ @ Q - Q) * g * w[:, None] ** .5 * (1 if r < 8 else np.minimum(stiff[:, None] + .0, 1))
            d, j = T.query(Q, 4, workers=2); n = N[j]; gap = ((Q[:, None] - P[j]) * n).sum(2); c = 1 / (d + 1e-3) ** 2; c = c / c.sum(1, keepdims=True); n = (n * c[..., None]).sum(1); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-6); Q = Q + n * (np.clip(thick - (gap * c).sum(1), 0, .02) * (d[:, 0] < .09))[:, None]
        out.append(unbend(A, Q, W))
    return out[0], out[1], rim


def hem(F, T, rim, X, N, deep=.011, thick=.0035):
    """A turned-in edge, so that cloth does not end as thin as paper. F: faces with their corners in the pattern; gives the added points as (old point, way in) and the added faces"""
    where = {}
    for c, t in F:
        for i in range(4): where[(c[i], c[(i + 1) % 4])] = (t[i], t[(i + 1) % 4])
    ids = {}; new, faces = [], []
    def twin(v, j): ids.setdefault((v, j), len(new)) if (v, j) in ids else (ids.__setitem__((v, j), len(new)), new.append((v, j))); return ids[v, j]
    way = {}
    for c, _ in F:
        m = X[list(c)].mean(0)
        for v in c: way.setdefault(v, []).append(m - X[v])
    for a, b in rim:
        if (a, b) not in where: a, b = b, a
        ta, tb = where[a, b]; p, q = [twin(v, 0) for v in (a, b)]; r, s = [twin(v, 1) for v in (a, b)]; n = len(X); faces += [([b, a, n + p, n + q], [tb, ta, ta, tb]), ([n + q, n + p, n + r, n + s], [tb, ta, ta, tb])]
    def place(X, N):
        o = []
        for v, j in new: d = np.mean(way[v], 0); d /= max(np.linalg.norm(d), 1e-9); o.append(X[v] - N[v] * thick + d * (deep * j - .001 * (1 - j)))
        return np.array(o)
    return [v for v, _ in new], faces, place
