"""Builds public/data/play.bin.gz: how young people move at football, basketball and padel, taken from recordings of real people.

Same source and same form as motion.py: recordings of the Carnegie Mellon University Graphics Lab in the BVH form made by B. Hahne. Get the files named in
LOOPS and ONCE, then run:  python3 -I pipeline/play.py FOLDER OUT
A loop repeats: a dribble, a step to the side, a stance. The others happen once: a kick, a shot at the basket. Of those the way over the ground (path) and the
turning of the body (yaw) are kept apart, with the moment the ball leaves (hit), so that the player can be led to the ball. Forward is where the ball goes.
"""
import glob, gzip, json, os, sys
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import motion
from motion import C, MAP, read, turnz

SRC, OUT = motion.SRC, motion.OUT = sys.argv[1:3]
FPS = 30
# name: file, from and to in seconds, shortest and longest repeat, what it faces: 'way' where it goes, 'body' where the hips look; True: mirrored
LOOPS = {
    'bounce': ('06_12', 2.6, 7.4, .6, 1.0, 'body'), 'lead': ('06_05', 0, 9, .7, 1.4, 'way'), 'guard': ('76_04', .9, 2.6, .8, 1.5, 'body'), 'sideL': ('102_27', .3, 9, .4, 1.1, 'body', True), 'sideR': ('102_27', .3, 9, .4, 1.1, 'body'),
}
# runs of motion.py whose right arm bounces a ball as in the loop named
BOTH = {'jogball': ('35_22', 'bounce'), 'runball': ('09_01', 'bounce')}
# name: file, from, the moment the ball leaves, to, the part that sends it; jumper, layup and leap leave the ground
ONCE = {
    'strike': ('11_01', 2.75, 3.46, 4.15, 'RightFoot'), 'pass': ('10_06', 3.0, 3.48, 4.0, 'RightFoot'), 'push': ('10_03', .72, 1.18, 1.7, 'RightFoot'),
    # with a racket: a baseball swing serves as the forehand, a frisbee throw as the backhand, the end of a pitch as the smash, an underhand toss as the serve
    'fore': ('124_07', 8.1, 8.45, 9.2, 'Racket'), 'back': ('79_92', 2.92, 3.27, 3.95, 'Racket'), 'smash': ('124_01', 3.35, 3.68, 4.5, 'Racket'), 'serve': ('124_12', 11.15, 11.58, 12.15, 'Racket'),
    'jumper': ('06_15', 1.85, 2.83, 3.75, 'RightHand'), 'set': ('124_03', 3.45, 4.2, 5.1, 'RightHand'), 'layup': ('124_06', 2.35, 3.4, 4.35, 'RightHand'), 'leap': ('16_01', .6, 1.4, 2.6, None),
}


def load(file, mirror=False):
    """Turns of the bones, places of the hips and of all joints in lengths of the leg, 120 or so times a second"""
    N, G, P, dt = read(glob.glob(f'{SRC}/**/{file}.bvh', recursive=True)[0]); at = {n: i for i, n in enumerate(N)}; P = P @ C.T; c = R.from_matrix(C)
    leg = np.linalg.norm(P[0, at['LeftLeg']] - P[0, at['LeftUpLeg']]) + np.linalg.norm(P[0, at['LeftFoot']] - P[0, at['LeftLeg']]); P = P / leg; low = P[1:, [at['LeftFoot'], at['RightFoot']], 2].min(1); P[..., 2] -= np.percentile(low, 5); rest = P[0, at['Hips'], 2] - P[0, at['LeftFoot'], 2]
    Q = np.stack([(c * G[at[b]] * G[at[b]][0].inv() * c.inv()).as_quat() for _, b in MAP], 1)[1:]; P = P[1:]
    if mirror:                                                                                  # left becomes right
        s = {b: i for i, (b, _) in enumerate(MAP)}; Q = Q[:, [s[b.replace('.L', '.#').replace('.R', '.L').replace('.#', '.R')] for b, _ in MAP]] * [1, -1, -1, 1]; P = P[:, [at[n.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')] for n in N]] * [-1, 1, 1]
    return Q, P, at, dt, rest


def face(q): return np.unwrap(np.arctan2(*(R.from_quat(q).apply([0, 1, 0])[:, :2] * [-1, 1]).T))   # heading, 0 = forward


def lay(Q, hip, x, h, rest):
    """Moments x (in frames, whole or not) seen from heading h; hips at their height over a person standing"""
    k = np.arange(len(Q)); u = turnz(-h); q = np.stack([(u * Slerp(k, R.from_quat(Q[:, b]))(x)).as_quat() for b in range(len(MAP))], 1); p = u.apply(np.stack([np.interp(x, k, hip[:, e]) for e in range(3)], 1)); p[:, 2] -= rest; return q, p


def loop(name, file, t0, t1, lo, hi, look, mirror=False):
    Q, P, at, dt, rest = load(file, mirror); hip = P[:, at['Hips']]; f = 1 / dt; W = int(.10 * f); best = None; yaw = face(Q[:, 0])
    for T in range(int(lo * f), int(hi * f), 2):
        for a in range(int(t0 * f), min(len(Q), int(t1 * f)) - T - W, 3):
            e = sum(np.abs(np.abs((Q[a + s] * Q[a + T + s]).sum(-1)) - 1).sum() for s in range(0, W, 3)) * 6 + abs(yaw[a + T] - yaw[a]) * .4 + abs(hip[a + T, 2] - hip[a, 2])
            if best is None or e < best[0]: best = (e, a, T)
    e, a, T = best; v = hip[a + T] - hip[a]; h = np.arctan2(-v[0], v[1]) if look == 'way' else np.median(yaw[a:a + T]); i = np.arange(a, a + T + W + 1); q, p = Q[i].copy(), hip[i].copy(); p[:, :2] -= hip[a, :2] + v[:2] * ((i - a) / T)[:, None]; k = np.arange(W + 1) / W; k = k * k * (3 - 2 * k)
    for s in range(W + 1): o, w = q[T + s], q[s].copy(); o = np.where((o * w).sum(-1, keepdims=True) < 0, -o, o); r = o * (1 - k[s]) + w * k[s]; q[s] = r / np.linalg.norm(r, axis=-1, keepdims=True); p[s] = p[T + s] * (1 - k[s]) + p[s] * k[s]
    q[T], p[T] = q[0], p[0]; p[:T + 1, :2] -= p[:T, :2].mean(0); m = max(12, round(T * dt * FPS)); q, p = lay(q[:T + 1], p[:T + 1], np.arange(m) * T / m, h, rest)
    g = turnz(-h).apply(v)[:2] / (T * dt); hand = P[a:a + T, at['RightHand']]; info = dict(name=name, frames=m, time=round(T * dt, 4), speed=round(float(np.hypot(*g)), 4), go=[round(float(x), 3) for x in g], top=round(float(np.argmax(hand[:, 2]) / T), 3))
    if os.environ.get('T'): print('   hand', (hand[::max(T // 16, 1), 2] * .85).round(2).tolist())
    print(file, info, 'from', round(a * dt, 2), 'err', round(e, 3), 'hip', p.mean(0).round(3)); return info, q, p


def once(name, file, t0, hit, t1, by):
    Q, P, at, dt, rest = load(file); hip = P[:, at['Hips']]; f = 1 / dt
    if by == 'Racket': j = int(hit * f); h = 0.                                                # all four recordings send the thing along +y
    elif by:                                                                                   # the moment itself: where the foot is fastest, or the hand at its highest
        b = P[:, at[by.replace('Foot', 'ToeBase')]]; i = np.arange(int((hit - .15) * f), int((hit + .15) * f)); v = np.linalg.norm(b[i + 3] - b[i - 3], axis=1); j = i[np.argmax(v if 'Foot' in by else b[i, 2])]
        d = b[j + 4] - b[j - 4] if 'Foot' in by else (P[j, at['RightArm']] - P[j, at['LeftArm']])[[1, 0, 2]] * [-1, 1, 0]; h = np.arctan2(-d[0], d[1])
        if name == 'layup': d = hip[j] - hip[int(t0 * f)]; h = np.arctan2(-d[0], d[1])
        elif 'Hand' in by: j -= int(.04 * f); d = P[j, at[by]] - P[j, at['RightArm']]; h = np.arctan2(-d[0], d[1])
    else: j = int(np.argmax(hip[int(t0 * f):int(t1 * f), 2])) + int(t0 * f); h = face(Q[:, 0])[j]
    n = round((t1 - t0) * FPS); m = round((j * dt - t0) * FPS); x = np.clip(j + (np.arange(n) - m) / FPS * f, 0, len(Q) - 1); q, p = lay(Q, hip, x, h, rest); w = p[:, :2] - p[0, :2]; p[:, :2] = 0; y = np.interp(x, np.arange(len(Q)), np.convolve(np.pad(face(Q[:, 0]), 12, 'edge'), np.ones(25) / 25, 'valid')) - h; y -= 2 * np.pi * np.round(y[0] / 2 / np.pi)
    for i in range(n): q[i] = (turnz(-y[i]) * R.from_quat(q[i])).as_quat()                     # the turning of the whole body is kept apart too
    ground = np.interp(x, np.arange(len(P)), P[:, [at['LeftToeBase'], at['RightToeBase'], at['LeftFoot'], at['RightFoot']], 2].min(1)); info = dict(name=name, frames=n, time=round(n / FPS, 4), speed=0, once=1, air=int(name in ('jumper', 'layup', 'leap')), hit=m, path=[round(float(v), 3) for v in w.ravel()], yaw=[round(float(v), 3) for v in y])
    s = np.linalg.norm(np.diff(w, axis=0), axis=1) * FPS * .85; print(file, {k: v for k, v in info.items() if k not in ('path', 'yaw')}, 'yaw', y[[0, m, -1]].round(2), 'way', w[-1].round(2), 'pace', s[[0, m // 2, m - 1, -1]].round(1), 'lift', (ground.max() * .85).round(2)); return info, q, p


def both(name, file, arm, have):
    info, q, p = motion.clip(name, file, 'gait'); i2, q2, _ = have[arm]; n, m = len(q), len(q2); at = {b: i for i, (b, _) in enumerate(MAP)}; x = np.arange(n) * m / n; k = np.arange(m + 1); get = lambda a, b: Slerp(k, R.from_quat(np.concatenate([a[:, b], a[:1, b]])))(x); c = at['spine01']
    for b in ('clavicle.R', 'upperarm01.R', 'lowerarm01.R', 'wrist.R'): q[:, at[b]] = (R.from_quat(q[:, c]) * get(q2, c).inv() * get(q2, at[b])).as_quat()
    return dict(name=name, frames=n, time=info['time'], speed=round(info['speed'], 4), go=[0, round(info['speed'], 3)], top=i2['top'], air=1), q, p


def main():
    I, D, P, have = [], [], [], {}
    for f, L in ((loop, LOOPS), (once, ONCE), (lambda *a: both(*a, have), BOTH)):
        for n, s in L.items(): have[n] = i, q, p = f(n, *s); I.append(i); D.append(q); P.append(p)
    head = json.dumps(dict(bones=[b for b, _ in MAP], clips=I)).encode(); head += b' ' * (-len(head) % 4); q = np.round(np.concatenate(D) * 32767).astype('<i2').tobytes(); p = np.round(np.concatenate(P) * 8192).astype('<i2').tobytes(); b = gzip.compress(len(head).to_bytes(4, 'little') + head + q + p, 9, mtime=0); open(f'{OUT}/play.bin.gz', 'wb').write(b); print(len(b) // 1024, 'KB', sum(i['frames'] for i in I), 'frames')


if __name__ == '__main__': main()
