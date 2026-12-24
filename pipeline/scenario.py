"""Runs one design storm over the real terrain with the reference solver. Usage: scenario.py depth_mm duration_h [tail_h] [drain_mm_h]"""
import json, sys, time
import numpy as np
import hydro as H, solver as S
from common import WORK
def unit_flow(P_exc_mm, dt_min, km2, tc):
    """SCS triangular unit hydrograph; returns flow in m3/s at every step."""
    Tp = (dt_min / 2 + .6 * tc) / 60; qp = .208 * km2 / Tp; t = np.arange(0, 2.67 * Tp * 60 + dt_min, dt_min) / 60; uh = np.where(t <= Tp, qp * t / Tp, np.maximum(qp * (1 - (t - Tp) / (1.67 * Tp)), 0)); uh *= km2 * 1000 / max(uh.sum() * dt_min * 60, 1e-9); return np.convolve(P_exc_mm, uh)
def arf(km2, hours):
    """Areal reduction: a storm core is smaller than the catchment (Koutsoyiannis & Xanthopoulos 1999)."""
    return max(.25, 1 - .048 * km2 ** (.36 - .01 * np.log(km2)) / hours ** .35)
def run(P, D, tail=1., drain=10., dt=.4, cnup=82, verbose=True):
    q = np.load(f'{WORK}/hydro.npz'); z, cls, aux = q['bed'], q['cls'], q['aux']; inflow = json.loads(str(q['inflow'])); cn = np.array([c[1] for c in H.CLS], float)[cls]; n = np.array([c[2] for c in H.CLS])[cls]; m = S.Model(z, n, H.D); g = (aux & 1) * drain / 3.6e6 * float(q['lift']); idx = aux >> 1; T = (D + tail) * 3600
    mins = np.arange(0, T / 60 + 1); cum = S.chicago(mins / 60, D, P); exc = np.diff(S.scs(cum * arf(sum(o['km2'] for o in inflow), D), cnup), prepend=0); Q = [unit_flow(exc, 1, o['km2'], o['tc']) for o in inflow]; vin = 0.; t = 0.; t0 = time.time(); cells = z.size; A = H.D ** 2; rain = inf = 0.; prev = np.zeros(z.shape); k = 0
    while t < T:
        src = None
        if k % 10 == 0: e = S.scs(S.chicago((t + 10 * dt) / 3600, D, P), cn) / 1000; rate = (e - prev) / 10; prev = e
        src = rate.copy()
        for i, o in enumerate(inflow): v = Q[i][min(int(t / 60), len(Q[i]) - 1)] * dt; vin += v; src[idx == i + 1] += v / A / o['n']
        m.step(dt, src, g); t += dt; k += 1
    lake = cls == H.IDX['water']; W = lambda a: float(a.sum() * A); bal = dict(rain=P / 1000 * cells * A, runoff=W(prev), upstream=vin, drained=m.drained * A, left=m.left * A, lakes=W(m.h * lake), surface=W(m.h * ~lake)); err = (bal['runoff'] + vin - bal['drained'] - bal['left'] - bal['lakes'] - bal['surface']) / (bal['runoff'] + vin)
    if verbose: print({a: round(b) for a, b in bal.items()}, 'mass error %.4f%%' % (err * 100), 'max depth %.2f' % m.hm[~lake].max(), 'vmax %.1f' % m.vm.max(), 'street cells >15 cm %.1f%%' % ((m.hm > .15)[cls == 1].mean() * 100), round(time.time() - t0, 1), 's', flush=True)
    return m, cls, bal
if __name__ == '__main__':
    a = [float(v) for v in sys.argv[1:]]; m, cls, _ = run(*a); np.savez_compressed(f'{WORK}/storm_{int(a[0])}.npz', hm=m.hm.astype('f4'), vm=m.vm.astype('f4'), h=m.h.astype('f4'), qx=m.qx.astype('f4'))
