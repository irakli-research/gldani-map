"""Reference runoff solver (CPU) and its tests. The browser version in src/sim/hydro.js implements the same scheme.

Local-inertial shallow water equations on a staggered grid: Bates, Horritt & Fewtrell (2010) J. Hydrol. 387, 33-45,
with the q-centred stabilisation of de Almeida et al. (2012) Water Resour. Res. 48, W05528.
"""
import numpy as np
from numba import njit, prange
G, THETA, HMIN = 9.81, .8, 1e-5

@njit(inline='always')
def lim(hf):
    """Flow limit: thin sheets on asphalt may run supercritical, but streams settle near Froude 1 (Grant 1997, Water Resour. Res. 33)."""
    t = min(max((hf - .3) / .7, 0.), 1.); return (2.5 - 1.3 * t * t * (3 - 2 * t)) * hf * np.sqrt(G * hf)

@njit(parallel=True, fastmath=False, cache=True)
def fluxes(h, z, n, qx, qy, nx_, ny_, dt, dx):
    H, W = h.shape; cap = (.6 * dx / dt) ** 2 / G                      # deeper than this, waves would outrun the time step
    for r in prange(H):
        for c in range(W + 1):
            if c == 0 or c == W: nx_[r, c] = 0.; continue
            a, b = c - 1, c; ea, eb = z[r, a] + h[r, a], z[r, b] + h[r, b]; hf = max(ea, eb) - max(z[r, a], z[r, b])
            if hf <= HMIN: nx_[r, c] = 0.; continue
            q = qx[r, c]; qc = THETA * q + (1 - THETA) * .5 * (qx[r, c - 1] + qx[r, c + 1]); v = .25 * (qy[r, a] + qy[r, b] + qy[r + 1, a] + qy[r + 1, b]); nn = .5 * (n[r, a] + n[r, b])
            f = (qc - G * min(hf, cap) * dt * (eb - ea) / dx) / (1 + G * dt * nn * nn * np.sqrt(q * q + v * v) / hf ** (7 / 3)); don = h[r, a] if f > 0 else h[r, b]
            m = min(lim(hf), .5 * don * dx / dt); nx_[r, c] = min(max(f, -m), m)
    for r in prange(H + 1):
        for c in range(W):
            if r == 0 or r == H: ny_[r, c] = 0.; continue
            a, b = r - 1, r; ea, eb = z[a, c] + h[a, c], z[b, c] + h[b, c]; hf = max(ea, eb) - max(z[a, c], z[b, c])
            if hf <= HMIN: ny_[r, c] = 0.; continue
            q = qy[r, c]; qc = THETA * q + (1 - THETA) * .5 * (qy[r - 1, c] + qy[r + 1, c]); v = .25 * (qx[a, c] + qx[b, c] + qx[a, c + 1] + qx[b, c + 1]); nn = .5 * (n[a, c] + n[b, c])
            f = (qc - G * min(hf, cap) * dt * (eb - ea) / dx) / (1 + G * dt * nn * nn * np.sqrt(q * q + v * v) / hf ** (7 / 3)); don = h[a, c] if f > 0 else h[b, c]
            m = min(lim(hf), .5 * don * dx / dt); ny_[r, c] = min(max(f, -m), m)

@njit(parallel=True, cache=True)
def update(h, qx, qy, R, src, drain, dt, dx, hm, vm):
    """Moves water between cells. R caps each cell's total outflow at the water it holds, so no water is ever invented.
    Returns (water drained by gullies, water that left through the open edge), in metres x cells."""
    H, W = h.shape; dr = 0.; out = 0.; k = dt / dx
    for r in prange(H):
        for c in range(W):
            o = k * (max(qx[r, c + 1], 0) + max(-qx[r, c], 0) + max(qy[r + 1, c], 0) + max(-qy[r, c], 0)); R[r, c] = min(1., h[r, c] / o) if o > 0 else 1.
    for r in prange(H):
        for c in range(W):
            a = qx[r, c]; b = qx[r, c + 1]; d = qy[r, c]; e = qy[r + 1, c]
            if c > 0: a *= R[r, c - 1] if a > 0 else R[r, c]
            if c < W - 1: b *= R[r, c] if b > 0 else R[r, c + 1]
            if r > 0: d *= R[r - 1, c] if d > 0 else R[r, c]
            if r < H - 1: e *= R[r, c] if e > 0 else R[r + 1, c]
            v = max(h[r, c] + k * (a - b + d - e), 0.) + src[r, c]; g = min(v, drain[r, c] * dt); v -= g; dr += g
            if r == 0 or c == 0 or r == H - 1 or c == W - 1: out += v; v = 0.
            h0 = h[r, c]; h[r, c] = v
            if v > hm[r, c]: hm[r, c] = v
            if v > .02:
                s = np.hypot(.5 * (a + b), .5 * (d + e)) / max(v, h0)
                if s > vm[r, c]: vm[r, c] = s
    return dr, out

def scs(P, cn):
    S = 25400. / cn - 254.; e = np.maximum(P - .2 * S, 0); return e * e / (P + .8 * S)          # mm

def chicago(t, D, P, n=.63, r=.4):
    """Cumulative depth of a design storm whose every sub-duration has the same return period (depth ~ t^(1-n))."""
    t = np.clip(t, 0, D); tp = r * D; return np.where(t <= tp, r * P * (1 - (np.maximum(tp - t, 0) / tp) ** (1 - n)), r * P + (1 - r) * P * (np.maximum(t - tp, 0) / (D - tp)) ** (1 - n))

class Model:
    def __init__(s, z, n, dx):
        s.z, s.n, s.dx = np.asarray(z, 'f8'), np.asarray(n, 'f8'), dx; H, W = s.z.shape; s.h = np.zeros((H, W)); s.qx, s.qy, s.nx, s.ny = np.zeros((H, W + 1)), np.zeros((H + 1, W)), np.zeros((H, W + 1)), np.zeros((H + 1, W)); s.hm, s.vm = np.zeros((H, W)), np.zeros((H, W)); s.none, s.R = np.zeros((H, W)), np.ones((H, W)); s.drained = s.left = 0.
    def step(s, dt, src=None, drain=None):
        fluxes(s.h, s.z, s.n, s.qx, s.qy, s.nx, s.ny, dt, s.dx); s.qx, s.nx, s.qy, s.ny = s.nx, s.qx, s.ny, s.qy
        a, b = update(s.h, s.qx, s.qy, s.R, s.none if src is None else src, s.none if drain is None else drain, dt, s.dx, s.hm, s.vm); s.drained += a; s.left += b

def tests():
    res = {}
    # 1. still water over rough ground must stay still
    rng = np.random.default_rng(0); z = rng.uniform(0, 1, (40, 40)); m = Model(z, np.full(z.shape, .03), 5); m.h[1:-1, 1:-1] = 1.5 - z[1:-1, 1:-1]; m.z[0] = m.z[-1] = m.z[:, 0] = m.z[:, -1] = 9
    for _ in range(2000): m.step(.5)
    res['still water, max speed m/s'] = float(max(np.abs(m.qx).max(), np.abs(m.qy).max()))
    # 2. steady rain on a plane: exact kinematic-wave hydrograph (rise, plateau, recession)
    for S, n in ((.03, .016), (.10, .016), (.03, .045), (.005, .035)):
        L, dx, P, D = 400., 5., 60 / 3.6e6, 2400.; N = int(L / dx); z = np.tile((np.arange(N + 1)[::-1]) * dx * S, (3, 1)); z = np.vstack([z[:1] + 9, z, z[:1] + 9]); m = Model(z, np.full(z.shape, n), dx); dt, al, t = .5, S ** .5 / n, 0.; qn, qa, T = [], [], []
        src = np.zeros(z.shape); src[1:-1, :-1] = P * dt; tc = (L / (al * P ** (2 / 3))) ** .6
        while t < D + 1800:
            m.step(dt, src if t < D else None); t += dt
            if int(t / dt) % 20 == 0:
                if t <= D: e = al * (P * min(t, tc)) ** (5 / 3)
                else:
                    lo, hi = 0., P * L
                    for _ in range(50): e = (lo + hi) / 2; lo, hi = (e, hi) if e / P + 5 / 3 * al ** .6 * e ** .4 * (t - D) < L else (lo, e)
                qn.append(m.qx[2, -2]); qa.append(e); T.append(t)
        qn, qa = np.array(qn), np.array(qa); res[f'rain on plane S={S} n={n}: rms error % of peak'] = float(np.sqrt(((qn - qa) ** 2).mean()) / (P * L) * 100); res[f'   plateau flow error %'] = res.get('   plateau flow error %', []) + [round(float((qn[np.argmin(abs(np.array(T) - D + 60))] / (P * L) - 1) * 100), 2)]
    # 3. flood wave over a flat plane (Hunter et al. 2005): exact non-breaking solution
    u, n, dx = .6, .03, 10.; N = 400; z = np.zeros((5, N)); z[0] = z[-1] = 9; m = Model(z, np.full(z.shape, n), dx); t, dt = 0., 1.; ex = lambda x, t: (7 / 3 * n * n * u * u * np.maximum(u * t - x, 0)) ** (3 / 7)
    while t < 5400: m.h[1:-1, 0] = m.h[1:-1, 1] = ex(0, t); m.step(dt); m.h[1:-1, 1] = ex(0, t + dt); t += dt
    x = (np.arange(N) - 1) * dx; a = ex(x, t); s = a > .05; res['flood wave: rms depth error cm (depth %.2f m)' % a.max()] = float(np.sqrt(((m.h[2] - a)[s] ** 2).mean()) * 100)
    return res
if __name__ == '__main__':
    for k, v in tests().items(): print(f'{k}: {v if isinstance(v, list) else round(v, 4)}')
