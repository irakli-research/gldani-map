"""Builds public/data/motion.bin.gz: how people walk, wait, talk and sit, taken from recordings of real people.

The recordings are those of the Carnegie Mellon University Graphics Lab (mocap.cs.cmu.edu, funded by NSF EIA-0196217, free to use), in the BVH form made by
B. Hahne. Get the files named in CLIPS, then run:  python3 -I pipeline/motion.py FOLDER OUT
Every clip becomes a loop of turns of 22 bones, relative to a person standing with straight arms held out to the sides.
"""
import glob, gzip, json, os, sys
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

SRC, OUT = sys.argv[1:3] if len(sys.argv) > 2 else ('', '')
MAP = [('root', 'Hips'), ('spine05', 'LowerBack'), ('spine03', 'Spine'), ('spine01', 'Spine1'), ('neck01', 'Neck1'), ('head', 'Head')]
for s, l in (('L', 'Left'), ('R', 'Right')): MAP += [(f'clavicle.{s}', f'{l}Shoulder'), (f'upperarm01.{s}', f'{l}Arm'), (f'lowerarm01.{s}', f'{l}ForeArm'), (f'wrist.{s}', f'{l}Hand'), (f'upperleg01.{s}', f'{l}UpLeg'), (f'lowerleg01.{s}', f'{l}Leg'), (f'foot.{s}', f'{l}Foot'), (f'toe.{s}', f'{l}ToeBase')]
C = np.array([[-1., 0, 0], [0, 0, 1], [0, 1, 0]])                                              # the recordings look along z with y up; here: right, forward, up
# name: file, kind; for people who stay where they are: seconds, and how much moving hands count
CLIPS = {
    'walk': ('07_02', 'gait'), 'stroll': ('91_10', 'gait'), 'brisk': ('91_17', 'gait'), 'easy': ('104_19', 'gait'), 'light': ('105_30', 'gait'), 'woman': ('105_29', 'gait'), 'old': ('91_21', 'gait'), 'slow': ('104_35', 'gait'), 'load': ('70_11', 'gait'), 'man': ('08_01', 'gait'), 'boy': ('105_22', 'gait'),
    'jog': ('35_22', 'gait'), 'run': ('09_01', 'gait'),
    'wait': ('40_10', 'still', 9, .4), 'wait2': ('40_11', 'still', 9, .4), 'stand': ('77_02', 'still', 6, .4), 'rest': ('113_21', 'still', 7, .3), 'talk': ('18_08', 'still', 9, 1.5), 'answer': ('19_08', 'still', 9, 1.), 'phone': ('80_25', 'still', 5, 1.), 'sit': ('18_12', 'still', 8, .3), 'sit2': ('14_30', 'still', 7, .3), 'sit3': ('13_04', 'still', 6, .3),
}


def read(path):
    names, par, off, chan, stack, end = [], [], [], [], [], False; L = open(path).read().split('\n'); i = 0
    while not L[i].startswith('MOTION'):
        p = L[i].split(); i += 1
        if not p: continue
        if p[0] in ('ROOT', 'JOINT'): names.append(p[1]); par.append(stack[-1] if stack else -1); stack.append(len(names) - 1); end = False
        elif p[0] == 'End': end = True; stack.append(-9)
        elif p[0] == 'OFFSET' and stack[-1] != -9: off.append([float(q) for q in p[1:4]])
        elif p[0] == 'CHANNELS': chan.append(p[2:])
        elif p[0] == '}': stack.pop()
    n = int(L[i + 1].split()[1]); dt = float(L[i + 2].split()[2]); D = np.array([[float(q) for q in r.split()] for r in L[i + 3:i + 3 + n] if r.strip()]); k = 0; G, P = [], []
    for j, c in enumerate(chan):
        t = np.tile(np.array(off[j]), (len(D), 1)); a = D[:, k:k + len(c)]; k += len(c)
        if len(c) == 6: t = a[:, :3]; a = a[:, 3:]; c = c[3:]
        q = R.from_euler(''.join(x[0] for x in c), a, degrees=True)
        if par[j] < 0: G.append(q); P.append(t)
        else: G.append(G[par[j]] * q); P.append(P[par[j]] + G[par[j]].apply(t))
    return names, G, np.stack(P, 1), dt


def turnz(a): return R.from_euler('z', a)


def clip(name, file, kind, t0=None, t1=None):
    N, G, P, dt = read(glob.glob(f'{SRC}/**/{file}.bvh', recursive=True)[0]); at = {n: i for i, n in enumerate(N)}; P = P @ C.T; c = R.from_matrix(C)
    leg = np.linalg.norm(P[0, at['LeftLeg']] - P[0, at['LeftUpLeg']]) + np.linalg.norm(P[0, at['LeftFoot']] - P[0, at['LeftLeg']]); P = P / leg; hip = P[:, at['Hips']].copy(); low = P[1:, [at['LeftFoot'], at['RightFoot']], 2].min(1); hip[:, 2] -= P[0, at['Hips'], 2] - P[0, at['LeftFoot'], 2] + np.percentile(low, 5); Q = np.stack([(c * G[at[b]] * G[at[b]][0].inv() * c.inv()).as_quat() for _, b in MAP], 1); foot = P[:, [at['LeftFoot'], at['RightFoot']]] - P[:, [at['Hips']]]
    if os.environ.get('T'): print(name, {b[:9]: (P[0, at[c]] - P[0, at[b]]).round(2).tolist() for b, c in (('LeftArm', 'LeftForeArm'), ('LeftForeArm', 'LeftHand'), ('LeftUpLeg', 'LeftLeg'), ('LeftLeg', 'LeftFoot'), ('LeftFoot', 'LeftToeBase'), ('Hips', 'Neck'))}, 'sitting', float(hip[1:, 2].min().round(2)))
    Q, hip, foot = Q[1:], hip[1:], foot[1:]; f = int(round(1 / dt)); n = len(Q); j = [i for i, (b, _) in enumerate(MAP)]; info = {}
    face = lambda q: np.unwrap(np.arctan2(*(R.from_quat(q).apply([0, 1, 0])[:, :2] * [-1, 1]).T))   # heading, 0 = forward
    if kind == 'gait':                                                                         # the most regular stride on a straight line
        yaw = face(Q[:, 0]); d = foot[:, 0] - foot[:, 1]; best = None
        for T in range(int(.55 * f), int(1.75 * f), 2):
            for a in range(int(.2 * f), n - T - int(.12 * f), max(3, f // 12)):
                if abs(yaw[a + T] - yaw[a]) > .10: continue
                v = hip[a + T] - hip[a]; L = np.hypot(*v[:2])
                if L < .5 * T / f: continue
                e = sum(np.abs(np.abs((Q[a + s] * Q[a + T + s]).sum(-1)) - 1).sum() for s in range(0, int(.12 * f), 3)) * 6 + abs(yaw[a:a + T].mean() - np.arctan2(-v[0], v[1])) * .15 + np.abs(yaw[a:a + T] - yaw[a:a + T].mean()).mean() * .1
                if best is None or e < best[0] - 1e-9: best = (e, a, T)
        if best is None: raise SystemExit(f'{name}: no stride found')
        e, a, T = best; v = hip[a + T] - hip[a]; h = np.arctan2(-v[0], v[1]); W = int(.12 * f); info = dict(speed=float(np.hypot(*v[:2]) / (T * dt)), err=round(float(e), 4)); m = max(16, int(round(T * dt * 30 / 2)) * 2)
        line = lambda i: hip[a, :2] + v[:2] * ((i - a) / T)[:, None]
    else:
        T, W, best = int(min(t0, n / f - 1.2) * f), f, None; hands = P[1:, [at['LeftHand'], at['RightHand']]] - P[1:, [at['Hips']]]
        for b in range(int(.3 * f), n - T - W, max(f // 8, 1)):                                 # where the end looks most like the start and the feet stay on the spot
            e = np.abs(np.abs((Q[b] * Q[b + T]).sum(-1)) - 1).sum() * 1.2 + hip[b:b + T].std(0)[:2].sum() * 6 + foot[b:b + T].std(0).sum() * 3 - hands[b:b + T].std(0).sum() * t1
            if name[:3] == 'sit' and hip[b:b + T, 2].max() > -.3: continue
            if best is None or e < best[0]: best = (e, b)
        a = best[1]; h = np.median(face(Q[a:a + T, 0])); info = dict(speed=0., err=round(float(best[0]), 4)); m = int(round(T * dt * 15)); line = lambda i: np.tile(hip[a:a + T, :2].mean(0), (len(i), 1))
    i = np.arange(a, a + T + W); q = Q[i].copy(); p = hip[i].copy(); p[:, :2] -= line(i); u = turnz(-h); p = u.apply(p)
    for b in range(len(MAP)): q[:, b] = (u * R.from_quat(q[:, b])).as_quat()
    k = np.arange(W) / W; k = k * k * (3 - 2 * k)                                                # the start is mixed with what follows the end, so the loop closes
    for s in range(W):
        o = q[T + s]; w = q[s]; o = np.where((o * w).sum(-1, keepdims=True) < 0, -o, o); r = o * (1 - k[s]) + w * k[s]; q[s] = r / np.linalg.norm(r, axis=-1, keepdims=True); p[s] = p[T + s] * (1 - k[s]) + p[s] * k[s]
    q, p = np.concatenate([q[:T], q[:1]]), np.concatenate([p[:T], p[:1]]); x = np.arange(m) * T / m; q = np.stack([Slerp(np.arange(T + 1), R.from_quat(q[:, b]))(x).as_quat() for b in range(len(MAP))], 1); p = np.stack([np.interp(x, np.arange(T + 1), p[:, e]) for e in range(3)], 1)
    info.update(name=name, frames=m, time=round(T * dt, 4)); print(name, file, info, 'hip', p.mean(0).round(3), p.std(0).round(3)); return info, q, p


def main():
    I, Q, P = [], [], []
    for n, s in CLIPS.items(): i, q, p = clip(n, *s); I.append(i); Q.append(q); P.append(p)
    head = json.dumps(dict(bones=[b for b, _ in MAP], clips=I)).encode(); head += b' ' * (-len(head) % 4); q = np.round(np.concatenate(Q) * 32767).astype('<i2').tobytes(); p = np.round(np.concatenate(P) * 8192).astype('<i2').tobytes(); b = gzip.compress(len(head).to_bytes(4, 'little') + head + q + p, 9, mtime=0); open(f'{OUT}/motion.bin.gz', 'wb').write(b); print(len(b) // 1024, 'KB', sum(i['frames'] for i in I), 'frames')


if __name__ == "__main__": main()
