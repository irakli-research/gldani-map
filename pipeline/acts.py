"""Builds public/data/acts.bin.gz: how the two people at the wooden house stand, talk, sit, eat, drink and work, taken from motion capture recordings and set onto their bodies.

The recordings are those of the Carnegie Mellon University Graphics Lab (mocap.cs.cmu.edu, funded by NSF EIA-0196217, free to use), in the BVH form made by
B. Hahne. Get the files named in ACTS, then run:  python3 -I pipeline/acts.py FOLDER people.bin.gz OUT   (after couple.py)
Every act is a row of poses in the form that src/people/rig.js takes: hips, chest, head, hands with elbows, feet with knees, seen from the spot where the person is. Feet that stand are held still.
"""
import glob, gzip, json, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from scipy.ndimage import gaussian_filter1d
from scipy.spatial.transform import Rotation as R
import importlib.util
_s = importlib.util.spec_from_file_location('motion', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'motion.py')); _a = sys.argv; sys.argv = ['motion']; motion = importlib.util.module_from_spec(_s); _s.loader.exec_module(motion); sys.argv = _a

C = np.array([[-1., 0, 0], [0, 0, 1], [0, 1, 0]]); FPS = 20; WIDE = 53
BONES = ['root', 'spine05', 'spine03', 'spine01', 'neck01', 'head', 'jaw'] + [f'{n}{s}' for s in 'LR' for n in ['eye', 'lid', 'clav', 'arm', 'fore', 'twist', 'hand'] + [f'f{f}{k}' for f in range(1, 6) for k in range(1, 4)] + ['leg', 'shin', 'foot', 'toe']] + ['hairB', 'hairL', 'hairR']; AT = {n: i for i, n in enumerate(BONES)}
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def bodies(path):
    """Joints of the two of them, out of what couple.py made"""
    b = gzip.open(path).read(); n = int.from_bytes(b[:4], 'little'); H = json.loads(b[4:4 + n]); return {k[0].upper(): np.frombuffer(b, np.float32, l, 4 + n + o).reshape(-1, 3).astype(float) for k, t, o, l in H if k.endswith('_joint')}


def euler(p, r, y): return R.from_rotvec(np.stack([0 * y, 0 * y, y], -1)) * R.from_rotvec(np.stack([-p, 0 * p, 0 * p], -1)) * R.from_rotvec(np.stack([0 * r, r, 0 * r], -1))
def angles(q):
    """Turns taken apart as rig.js puts them together: about the upright, then the nod, then the tilt"""
    m = q.as_matrix(); return np.stack([-np.arcsin(np.clip(m[..., 2, 1], -1, 1)), np.arctan2(-m[..., 2, 0], m[..., 2, 2]), np.arctan2(-m[..., 0, 1], m[..., 1, 1])], -1)
def carry(a, h, b, k):
    F = lambda u, w: (lambda x: (lambda z: np.stack([x, z, np.cross(x, z)], -1))(unit(w - x * (w * x).sum(-1, keepdims=True))))(unit(u)); return R.from_matrix(F(np.broadcast_to(b, np.broadcast(b, a).shape), np.broadcast_to(k, np.broadcast(b, a).shape)) @ np.swapaxes(F(np.broadcast_to(a, np.broadcast(b, a).shape), np.broadcast_to(h, np.broadcast(b, a).shape)), -1, -2))


def steady(x, on, soft):
    """Holds x at its mean while `on`; eases in and out over `soft` samples"""
    y = x.copy(); n = len(x); k = gaussian_filter1d(on.astype(float), soft, mode='nearest'); i = 0; keep = np.full(x.shape, np.nan)
    while i < n:
        if not on[i]: i += 1; continue
        j = i
        while j < n and on[j]: j += 1
        keep[i:j] = np.median(x[i:j], 0); i = j
    ok = np.where(on)[0]
    if not len(ok): return y
    near = ok[np.abs(np.arange(n)[:, None] - ok[None]).argmin(1)] if n < 6000 else ok[np.clip(np.searchsorted(ok, np.arange(n)), 0, len(ok) - 1)]; k = np.where(on, 1., np.clip(1 - np.abs(np.arange(n) - near) / (3. * soft), 0, 1)); k = k * k * (3 - 2 * k); return y * (1 - k[:, None]) + keep[near] * k[:, None]


def act(file, J, t0=0, t1=None, turn=None, feet=True, speed=1.0, soft=.045, flip=False):
    """One recording on the body with the joints J. turn: direction that counts as forward, radians (none: where the hips point on the whole); flip: left and right change places"""
    N, G, P, dt = motion.read(glob.glob(f'{SRC}/**/{file}.bvh', recursive=True)[0]); at = {n: i for i, n in enumerate(N)}; c = R.from_matrix(C); P = P @ C.T; f = 1 / dt; a, b = 1 + int(t0 * f), len(P) if t1 is None else min(1 + int(t1 * f), len(P)); K = np.arange(a, b); g = lambda n: c * G[at[n]] * G[at[n]][0].inv() * c.inv(); rest = P[0]; ank = lambda s: P[1:, at[s + 'Foot'], 2]; low = np.percentile(np.minimum(ank('Left'), ank('Right')), 6)
    size = lambda *q: sum(np.linalg.norm(rest[at[x]] - rest[at[y]]) for x, y in zip(q, q[1:])); mm = np.eye(3); j = lambda n: J[AT[n]]; far = lambda *q: sum(np.linalg.norm(j(x) - j(y)) for x, y in zip(q, q[1:]))
    leg = far('legL', 'shinL', 'footL') / size('LeftUpLeg', 'LeftLeg', 'LeftFoot'); arm = far('armL', 'foreL', 'handL') / size('LeftArm', 'LeftForeArm', 'LeftHand')
    X = {n: P[K, at[n]] for n in N if n in ('Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand')}; Q = {n: g(n)[K] for n in ('Hips', 'Spine1', 'Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot')}
    if flip:
        M = np.diag([-1., 1, 1]); other = lambda n: n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right'); X = {other(n): v @ M for n, v in X.items()}; Q = {other(n): R.from_matrix(M @ q.as_matrix() @ M) for n, q in Q.items()}
    smooth = lambda v: gaussian_filter1d(v, soft * f, axis=0, mode='nearest')
    def even(q): v = q.as_quat(); s = np.sign(np.cumprod(np.r_[1, np.where((v[1:] * v[:-1]).sum(1) < 0, -1, 1)])); v = smooth(v * s[:, None]); return R.from_quat(v / np.linalg.norm(v, axis=1, keepdims=True))
    X = {n: smooth(v) for n, v in X.items()}; Q = {n: even(q) for n, q in Q.items()}; hips = (X['LeftUpLeg'] + X['RightUpLeg']) / 2; y = Q['Hips'].apply([0, 1, 0]).mean(0); face = math.atan2(-y[0], y[1]) if turn is None else turn; W = R.from_rotvec([0, 0, -face]); X = {n: W.apply(v) for n, v in X.items()}; Q = {n: W * q for n, q in Q.items()}; hips = W.apply(hips); base = np.r_[np.median(hips[:, :2], 0), low]; sole = j('footL')[2]
    hip = (hips - base) * leg + [0, 0, sole]; hq = Q['Hips']; S = angles(hq.inv() * Q['Spine1']); H = angles(Q['Spine1'].inv() * Q['Head']); part = lambda A, k: euler(A[:, 0] * k[0], A[:, 1] * k[1], A[:, 2] * k[2])
    # the chain of the body as rig.js hangs it, up to the shoulders
    mid = (j('legL') + j('legR')) / 2; mid[0] = 0; pos, q = hip - hq.apply(mid - j('root')), hq; where = 'root'
    for n, k in (('spine05', .36), ('spine03', .34), ('spine01', .30)): pos = pos + q.apply(j(n) - j(where)); q = q * part(S, (k, k, k)); where = n
    out = [hip, hq.as_quat(), S, H]; axis = lambda v, a: R.from_rotvec(np.asarray(v) * np.asarray(a)[:, None])
    for s, side, k in (('L', 'Left', -1), ('R', 'Right', 1)):
        A, E, V = X[side + 'Arm'], X[side + 'ForeArm'], X[side + 'Hand']; v = (V - A) * arm; S0 = pos + q.apply(j('arm' + s) - j('spine01')); to = S0 + v
        for _ in range(4):
            t = q.inv().apply(unit(to - S0)); d = np.maximum(np.linalg.norm(to - S0, axis=1) / far('arm' + s, 'fore' + s, 'hand' + s) - .75, 0); lift = np.clip((t[:, 2] + .35) * .42, 0, .5) + d * .25 * np.maximum(t[:, 2], 0); fwd = np.clip(t[:, 1] * .3, -.12, .32) + d * np.maximum(t[:, 1], 0) * .5; cl = q * axis([0, 0, 1], k * fwd) * axis([0, 1, 0], -k * lift); sh = pos + q.apply(j('clav' + s) - j('spine01')) + cl.apply(j('arm' + s) - j('clav' + s)); to = sh + v
        u = unit(V - A); e = E - A; e = e - u * (e * u).sum(1, keepdims=True); rest_ = unit(hq.apply([k * .45, -1, 0])); l = np.linalg.norm(e, axis=1) * arm; w = np.clip((l - .035) / .05, 0, 1) * np.where(((unit(e) * rest_).sum(1) < -.1) & (l < .11), 0, 1); w = gaussian_filter1d(w, .06 * f)[:, None]; pole = unit(gaussian_filter1d(unit(e) * w + (1 - w) * rest_, .04 * f, axis=0)); f3, h0 = j('f31' + s) - j('hand' + s), j('f21' + s) - j('f51' + s); f3 = unit(f3); n0 = unit(np.cross(f3, h0)); n0 = -n0 if s == 'R' else n0; hand = Q[side + 'Hand'] * carry(f3, n0, np.array([k, 0, 0.]), np.array([0, 0, -1.])); out += [to, hand.as_quat(), pole]
    for s, side, k in (('L', 'Left', -1), ('R', 'Right', 1)):
        A, E, V = X[side + 'UpLeg'], X[side + 'Leg'], X[side + 'Foot']; to = hip - hq.apply(mid - j('root')) + hq.apply(j('leg' + s) - j('root')) + (V - A) * leg; qf = Q[side + 'Foot']; u = unit(V - A); e = E - A; e = e - u * (e * u).sum(1, keepdims=True); w = np.clip(np.linalg.norm(e, axis=1) / (.04 / leg), 0, 1)[:, None]; fw = hq.apply([k * .12, 1, 0]); pole = unit(unit(e) * w + (1 - w) * fw); qv = qf.as_quat(); qv *= np.sign((qv * qv[:1]).sum(1, keepdims=True))
        if feet:
            sp = np.linalg.norm(np.gradient(to, dt, axis=0), axis=1); on = (gaussian_filter1d(sp, .05 * f) < .16) & (to[:, 2] < sole + .055); to = steady(to, on, int(.07 * f)); flat = angles(R.from_quat(qv)); flat[on, 0] *= .25; flat[on, 1] *= .25; qv2 = euler(*flat.T).as_quat(); qv2 *= np.sign((qv2 * qv).sum(1, keepdims=True)); qv = np.where(on[:, None], qv2, qv); qv = steady(qv, on, int(.07 * f)); qv /= np.linalg.norm(qv, axis=1, keepdims=True); to[on, 2] = sole; to[:, 2] = np.maximum(gaussian_filter1d(to[:, 2], .03 * f), sole)
        out += [to, qv, pole]
    D = np.concatenate(out, 1); n = int((len(D) - 1) * dt * FPS / speed); T = np.arange(n + 1) / FPS * speed * f; i = np.minimum(T.astype(int), len(D) - 2); u = (T - i)[:, None]; D = D[i] * (1 - u) + D[i + 1] * u
    for c0 in QUATS: v = D[:, c0:c0 + 4]; s = np.cumprod(np.r_[1, np.where((v[1:] * v[:-1]).sum(1) < 0, -1, 1)]); D[:, c0:c0 + 4] = v * s[:, None] / np.linalg.norm(v, axis=1, keepdims=True)
    return D


QUATS = [3, 16, 26, 36, 46]                                                                     # hips, hands, feet; each row: hip 3, turn 4, chest 3, head 3, then place 3, turn 4, joint between 3 for L, R, l, r
def calmer(D, J, k):
    """Someone who talks with the whole room, as if to one person who stands close: the hands stay before the body and go only k of the way"""
    up = J[AT['armL']][2]; far = np.linalg.norm(J[AT['armL']] - J[AT['foreL']]) + np.linalg.norm(J[AT['foreL']] - J[AT['handL']])
    for c, s in ((13, -1), (23, 1)):
        P = D[:, c:c + 3]; m = P.mean(0); home = np.array([s * .205, .25, up - .30]) + [0, 0, 0]; v = (P - m) * k; l = np.linalg.norm(v, axis=1, keepdims=True); v *= (.17 * np.tanh(l / .17) / np.maximum(l, 1e-6)); D[:, c:c + 3] = home + v; f = np.array([-s * .35, .9, .12]); p = np.array([-s * .75, -.1, .35]); h = J[AT['f31' + 'LR'[s > 0]]] - J[AT['hand' + 'LR'[s > 0]]]; a = J[AT['f21' + 'LR'[s > 0]]] - J[AT['f51' + 'LR'[s > 0]]]; n = unit(np.cross(unit(h), a)); n = -n if s > 0 else n
        q = R.from_quat(D[:, c + 3:c + 7]); r = carry(h, n, f, p); w = (q * r.inv()).as_rotvec(); w0 = np.linalg.norm(w, axis=1, keepdims=True); w = w * (.55 * np.tanh(w0 * .45 / .55) / np.maximum(w0, 1e-6)); D[:, c + 3:c + 7] = (R.from_rotvec(gaussian_filter1d(w, 1.5, axis=0)) * r).as_quat(); D[:, c + 7:c + 10] = unit(np.array([s * .5, -.75, -.55]) + D[:, c + 7:c + 10] * .25)
        v = D[:, c + 3:c + 7]; g = np.cumprod(np.r_[1, np.where((v[1:] * v[:-1]).sum(1) < 0, -1, 1)]); D[:, c + 3:c + 7] = v * g[:, None]
    return D


def loop(D, over=.6):
    """Joins the end to the beginning"""
    m = int(over * FPS); n = len(D) - m; k = np.linspace(0, 1, m + 2)[1:-1, None]; k = k * k * (3 - 2 * k); H = D[:m].copy(); T = D[n:].copy()
    for c0 in QUATS: T[:, c0:c0 + 4] *= np.sign((T[:, c0:c0 + 4] * H[:, c0:c0 + 4]).sum(1, keepdims=True))
    D = D[:n].copy(); D[:m] = T * (1 - k) + H * k
    for c0 in QUATS: D[:m, c0:c0 + 4] /= np.linalg.norm(D[:m, c0:c0 + 4], axis=1, keepdims=True)
    return D


SCALE = np.full(WIDE, 8192.)                                                                # a turn or a length of 4 at most
# who, name: recording, from, to, more. Rows that go round
ACTS = {('M', 'wait'): ('113_21', 0, 11.2, {}), ('W', 'wait'): ('77_02', 0, 7.8, dict(flip=True)), ('M', 'tell'): ('19_08', 2.3, 17.2, dict(calm=.42)), ('W', 'tell'): ('19_08', 2.3, 17.2, dict(flip=True, calm=.38)), ('M', 'hear'): ('77_02', 0, 7.8, {}), ('W', 'hear'): ('113_21', 0, 11.2, dict(flip=True)),
        ('M', 'sit'): ('18_12', 0, 10.2, {}), ('W', 'sit'): ('13_06', 16.6, 23.8, {})}
WALK = {'M': '07_02', 'W': '104_02'}


def stride(file, J, n=40):
    """One double step on a straight line, from the left heel down to the left heel down, as rows that go round, and what the feet do on the way: how far they are, how high, how far tipped"""
    D0 = act(file, J, feet=False, soft=.02); v = np.gradient(gaussian_filter1d(D0[:, :2], 6, axis=0), axis=0); v /= np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6); f = gaussian_filter1d(((D0[:, 33:35] - D0[:, :2]) * v).sum(1), 1.); top = [i for i in range(3, len(f) - 3) if f[i] == f[i - 3:i + 4].max() and f[i] > .1]; best = None
    for a, b in zip(top, top[1:]):
        go = D0[b, :2] - D0[a, :2]
        if not 16 <= b - a <= 34 or np.linalg.norm(go) < .8: continue
        d = go / np.linalg.norm(go); turn = R.from_rotvec([0, 0, -math.atan2(-d[0], d[1])]); D = D0.copy()
        for c0 in (0, 13, 23, 33, 43): D[:, c0:c0 + 3] = turn.apply(D[:, c0:c0 + 3])
        for c0 in (20, 30, 40, 50): D[:, c0:c0 + 3] = turn.apply(D[:, c0:c0 + 3])
        for c0 in QUATS: D[:, c0:c0 + 4] = (turn * R.from_quat(D[:, c0:c0 + 4])).as_quat(); s = np.cumprod(np.r_[1, np.where((D[1:, c0:c0 + 4] * D[:-1, c0:c0 + 4]).sum(1) < 0, -1, 1)]); D[:, c0:c0 + 4] *= s[:, None]
        A, B = D[a].copy(), D[b].copy()
        for c0 in (0, 13, 23, 33, 43): A[c0:c0 + 2] -= D[a, :2]; B[c0:c0 + 2] -= D[b, :2]
        e = np.abs(A - B).sum() + 8 * abs(R.from_quat(D[a:b, 3:7]).as_euler('ZXY')[:, 0].mean())
        if best is None or e < best[0]: best = (e, a, b, D)
    _, a, b, D = best
    u = np.linspace(a, b, n + 1); i = np.minimum(u.astype(int), len(D) - 2); w = (u - i)[:, None]; E = D[i] * (1 - w) + D[i + 1] * w; long = E[-1, 1] - E[0, 1]; k = np.linspace(0, 1, n + 1); mean = E[:, :2].copy(); mean[:, 1] = E[0, 1] + long * k; mean[:, 1] += (E[:, 1] - mean[:, 1]).mean(); mean[:, 0] = np.linspace(E[0, 0], E[-1, 0], n + 1); mean[:, 0] += (E[:, 0] - mean[:, 0]).mean(); foot = {}
    for s, c0, o in (('l', 33, 0), ('r', 43, n // 2)):
        pitch = -R.from_quat(E[:, c0 + 3:c0 + 7]).as_euler('ZXY')[:, 1]; way = E[:n, c0 + 1]; way = np.r_[way, way + long]; foot[s] = [np.roll(E[:n, c0 + 2], -o), np.roll(pitch[:n], -o), way[o:o + n + 1]]
    for c0 in (0, 13, 23, 33, 43): E[:, c0:c0 + 2] -= mean
    off = E[-1] - E[0]; E = E - off * (k[:, None] - .5); E = E[:n]; h = n // 2; m = (E[0, [33, 34]] + E[0, [43, 44]] + E[h, [33, 34]] + E[h, [43, 44]]) / 4  # the middle between the feet when a heel comes down
    for c0 in (0, 13, 23, 33, 43): E[:, c0:c0 + 2] -= m
    high = (foot['l'][0] + foot['r'][0]) / 2; tip = (foot['l'][1] + foot['r'][1]) / 2; way = (foot['l'][2] - foot['l'][2][0] + foot['r'][2] - foot['r'][2][0]) / 2; print(file, 'a double step of %.2f m in %.2f s' % (long, (b - a) / FPS), 'heights', high.round(2)[::4], 'tips', tip.round(2)[::4], 'way', (way / long).round(2)[::4]); return E, np.stack([high - J[AT['footL']][2], tip, way[:n] / long], 1), long


def settle(file, J, t0, t1, n=32):
    """How one sits down or stands up: the way of the hips back and down (0 to 1), and how far hips, chest and head nod beyond what lies between beginning and end"""
    D = act(file, J, t0, t1); g = lambda c: gaussian_filter1d(c, 1.2, mode='nearest'); nod = lambda q: angles(R.from_quat(q))[:, 0]; k = np.linspace(0, 1, len(D)); u = np.linspace(0, len(D) - 1, n); at = lambda v: np.interp(u, np.arange(len(D)), v); d = D[-1, :2] - D[0, :2]; way = ((D[:, :2] - D[0, :2]) @ d) / (d @ d); down = (D[:, 2] - D[0, 2]) / (D[-1, 2] - D[0, 2]); m = np.clip(down, 0, 1); extra = lambda v: v - (v[0] + (v[-1] - v[0]) * m)
    C = np.stack([at(g(way)), at(g(down)), at(g(extra(nod(D[:, 3:7])))), at(g(extra(D[:, 7]))), at(g(extra(D[:, 10])))], 1); C[0, :2] = 0; C[-1, :2] = 1; C[[0, -1], 2:] = 0; print(file, 'way', C[::4, 0].round(2), 'down', C[::4, 1].round(2), 'hips', C[::4, 2].round(2), 'chest', C[::4, 3].round(2), 'head', C[::4, 4].round(2)); return C


def rows(D): return np.clip(np.round(D * SCALE[:D.shape[1]]), -32768, 32767).astype(np.int16)


if __name__ == '__main__':
    SRC, BODY, OUT = sys.argv[1:4]; J = bodies(BODY); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    if len(sys.argv) > 4: a = json.loads(sys.argv[4]); items = [(a['who'] + '_try', act(a['file'], J[a['who']], a.get('t0', 0), a.get('t1'), a.get('turn'), a.get('feet', True), a.get('speed', 1.), flip=a.get('flip', False)))]
    else:
        make = lambda f, w, a, b, calm=0, **o: calmer(act(f, J[w], a, b, **o), J[w], calm) if calm else act(f, J[w], a, b, **o); items = [(f'{w}_{n}', loop(make(f, w, a, b, **o))) for (w, n), (f, a, b, o) in ACTS.items()]
        for w in 'MW': E, F, long = stride(WALK[w], J[w]); items += [(f'{w}_walk', E), (f'{w}_step', F)]
        items += [('A_down', settle('113_15', J['M'], .75, 2.95)), ('A_up', settle('113_15', J['M'], 4.35, 6.05))]
    head, blob, off = [], [], 0
    for n, D in items: b = rows(D).tobytes(); head.append([n, 'i2', off, D.size]); b += b'\0' * (-len(b) % 4); blob.append(b); off += len(b); print(n, D.shape, 'hip %.2f to %.2f' % (D[:, 2].min(), D[:, 2].max()))
    h = json.dumps(head).encode(); h += b' ' * (-len(h) % 4); b = gzip.compress(len(h).to_bytes(4, 'little') + h + b''.join(blob), 9, mtime=0); open(OUT, 'wb').write(b); print(len(b) // 1024, 'KB')
