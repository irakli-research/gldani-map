"""Hydrological terrain: burn mapped streams, fill false pits, find the catchment that drains into the board."""
import heapq, sys
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter as gf
from common import *
import terrain as T

def resample(z, xs, ys, nx, ny):
    d = xs[1] - xs[0]; X, Y = np.meshgrid(nx, ny)
    return map_coordinates(z, [(Y - ys[0]) / d, (X - xs[0]) / d], order=3, mode='nearest')

NB = [(-1, 0, 1.), (1, 0, 1.), (0, -1, 1.), (0, 1, 1.), (-1, -1, 1.41), (-1, 1, 1.41), (1, -1, 1.41), (1, 1, 1.41)]
def priority_flood(z, sinks=None, eps=1e-3):
    """Barnes et al. (2014) priority-flood with epsilon slope. Returns filled surface and D8 receiver index."""
    h, w = z.shape; out = z.astype('f8').copy(); rec = np.full(h * w, -1, 'i4'); done = np.zeros((h, w), bool); q = []; order = []
    for r in range(h):
        for c in ((0, w - 1) if 0 < r < h - 1 else range(w)): heapq.heappush(q, (out[r, c], r, c)); done[r, c] = True
    if sinks is not None:
        for r, c in zip(*np.nonzero(sinks)):
            if not done[r, c]: heapq.heappush(q, (out[r, c], r, c)); done[r, c] = True
    while q:
        v, r, c = heapq.heappop(q); order.append(r * w + c)
        for dr, dc, l in NB:
            a, b = r + dr, c + dc
            if 0 <= a < h and 0 <= b < w and not done[a, b]:
                done[a, b] = True; rec[a * w + b] = r * w + c
                if out[a, b] < v + eps * l: out[a, b] = v + eps * l
                heapq.heappush(q, (out[a, b], a, b))
    return out, rec, np.array(order)

def burn_streams(z, d, x0, y0, osm, depth=1.6, half=3.5):
    """Carve each mapped stream so its bed falls steadily downstream, including through culverts."""
    h, w = z.shape; z = z.copy(); n = 0
    for e in osm:
        t = e['tags']
        if t.get('waterway') not in ('stream', 'river', 'drain', 'ditch') or 'geometry' not in e: continue
        c = line(e['geometry']); seg = np.hypot(*np.diff(c, axis=0).T); L = np.r_[0, np.cumsum(seg)]
        if L[-1] < 12: continue
        s = np.arange(0, L[-1], d / 2); p = np.c_[np.interp(s, L, c[:, 0]), np.interp(s, L, c[:, 1])]
        f = map_coordinates(z, [(p[:, 1] - y0) / d, (p[:, 0] - x0) / d], order=1, mode='nearest')
        f = np.minimum.accumulate(gf(f, 6)) - depth
        for (x, y), v in zip(p, f):
            r0, r1 = int((y - half - y0) / d) , int((y + half - y0) / d) + 1; c0, c1 = int((x - half - x0) / d), int((x + half - x0) / d) + 1
            for r in range(max(r0, 0), min(r1 + 1, h)):
                for k in range(max(c0, 0), min(c1 + 1, w)):
                    if (x0 + k * d - x) ** 2 + (y0 + r * d - y) ** 2 <= max(half, d * .6) ** 2 and z[r, k] > v: z[r, k] = v; n += 1
    return z, n

if __name__ == '__main__':
    q = np.load(f'{WORK}/dtm10.npz'); z, xs, ys = q['z'], q['xs'], q['ys']; d = 10
    osm = load('all')['elements']; X, Y = np.meshgrid(xs, ys)
    zb, n = burn_streams(z, d, xs[0], ys[0], osm); lake = np.zeros(z.shape, bool)
    for e in osm:
        if e['tags'].get('name') in ('დიდი ტბა', 'პატარა ტბა') and 'geometry' in e: lake |= T.raster([(poly(e), 1)]).astype(bool)
    zf, rec, order = priority_flood(zb, lake)
    pit = zf - zb; print('burned cells', n, '| pits >0.3 m: %.1f%% of area, deepest %.1f m' % ((pit > .3).mean() * 100, pit.max()))
    acc = np.ones(z.size)
    for i in order[::-1]:
        if rec[i] >= 0: acc[rec[i]] += acc[i]
    from matplotlib.path import Path
    inb = Path(FRAME).contains_points(np.c_[X.ravel(), Y.ravel()])
    reach = inb.copy()                                  # cells whose flow path passes through the board
    for i in order:
        if rec[i] >= 0 and reach[rec[i]]: reach[i] = True
    R = reach.reshape(z.shape); yy, xx = np.nonzero(R); up = R & ~inb.reshape(z.shape)
    print('upstream area %.2f km2; catchment extent x %d..%d y %d..%d' % (up.sum() * d * d / 1e6, xs[xx.min()], xs[xx.max()], ys[yy.min()], ys[yy.max()]))
    lk = lake.ravel().copy()
    for i in order:
        if rec[i] >= 0 and lk[rec[i]]: lk[i] = True
    print('lakes catchment %.2f km2' % (lk.sum() * d * d / 1e6))
    np.savez_compressed(f'{WORK}/flow10.npz', acc=acc.reshape(z.shape).astype('f4'), reach=R, zf=zf.astype('f4'))
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    from matplotlib.colors import LightSource
    fig, ax = plt.subplots(figsize=(8, 11), dpi=80); ex = (xs[0], xs[-1], ys[0], ys[-1])
    ax.imshow(LightSource(315, 40).hillshade(z, vert_exag=2, dx=10, dy=10), cmap='gray', extent=ex, origin='lower')
    ax.imshow(np.ma.masked_where(~up, up), cmap='autumn', alpha=.25, extent=ex, origin='lower')
    ax.imshow(np.ma.masked_less(np.log10(acc.reshape(z.shape)), 2.3), cmap='Blues', vmin=1.5, vmax=4.3, extent=ex, origin='lower')
    for e in osm:
        if e['tags'].get('waterway') in ('stream', 'river') and 'geometry' in e: ax.plot(*line(e['geometry']).T, color='#0c6', lw=.8)
    ax.plot(*np.array(FRAME + FRAME[:1]).T, 'r', lw=1.6); ax.contour(X, Y, z, levels=np.arange(400, 1300, 10), colors='k', linewidths=.2); ax.set_xlim(ex[:2]); ax.set_ylim(ex[2:]); plt.tight_layout(); plt.savefig(f'{WORK}/flow.png')
