"""The Big Lake measured from space, 1972-2026: its area in every clear Landsat picture, its shoreline in every year, and
how much of its surface was green in every month (Sentinel-2). Keeps the hand-made keys of public/data/lake.json.

  python lake.py          fetches the pictures once into raw/lake/, then measures

Area: the share of water in each pixel from the short-wave infrared (the near infrared before 1984), between the open
water of the lake and the dry land around it, so a pixel half covered counts half. Checked against the survey of
December 2023: 28.6 ha on the ground, 28.7 ha here. Good to about 1.5 ha, before 1984 (80 m pixels) to about 3 ha.
Shoreline: the line around the late-summer picture of a year that holds the area measured for that year."""
import collections, datetime as dt, glob, json, math, os, sys, urllib.request, warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from contourpy import contour_generator
from PIL import Image, ImageDraw
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject, transform_bounds
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from shapely.geometry import Polygon
from common import *

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='3', GDAL_HTTP_RETRY_DELAY='1', GDAL_HTTP_TIMEOUT='25')
warnings.simplefilter('ignore')
PC, UA, RAW = 'https://planetarycomputer.microsoft.com/api', {'User-Agent': 'gldani-map/1.0', 'Content-Type': 'application/json'}, os.path.join(HERE, 'raw', 'lake')
OUT, BB = os.path.join(HERE, '..', 'public', 'data', 'lake.json'), [44.825, 41.80, 44.85, 41.825]
KIND = {   # collection, bands, pixel, size of the window, clouds over the whole picture in %, years; AT: its upper left corner on the grid of the pictures
    'mss': ('landsat-c2-l1', dict(green='green', dark='nir09'), 60, (30, 32), 60, '1972-01-01/1983-12-31'),
    'tm': ('landsat-c2-l2', dict(green='green', dark='swir16', q='qa_pixel'), 30, (63, 60), 70, '1984-01-01/2026-12-31'),
    's2': ('sentinel-2-l2a', dict(red='B04', nir='B08', q='SCL'), 10, (190, 180), 40, '2016-01-01/2026-12-31')}
AT = {60: (485730, 4630110), 30: (485715, 4630095), 10: (485700, 4630100)}      # UTM 38N


def get(url, data=None): return json.load(urllib.request.urlopen(urllib.request.Request(url, json.dumps(data).encode() if data else None, UA), timeout=90))


def scenes(kind):
    c, _, _, _, cloud, span = KIND[kind]; url, body, out = f'{PC}/stac/v1/search', dict(collections=[c], bbox=BB, datetime=span, limit=250, query={'eo:cloud_cover': {'lt': cloud}}), []
    while url:
        r = get(url, body); out += r['features']; n = [l for l in r.get('links', []) if l['rel'] == 'next']; url = n[0]['href'] if n else None; body = n[0].get('body') if n else None
    return sorted(out, key=lambda f: f['properties']['datetime'])


def fetch(kind):
    c, bands, px, shp, _, _ = KIND[kind]; sas = get(f'{PC}/sas/v1/token/{c}')['token']; (W, N), T = AT[px], from_origin(*AT[px], px, px)
    def one(f):
        try:
            o = []
            for b in bands.values():
                with rasterio.open(f"/vsicurl/{f['assets'][b]['href']}?{sas}") as r:
                    w = from_bounds(*transform_bounds('EPSG:32638', r.crs, W - 200, N - shp[0] * px - 200, W + shp[1] * px + 200, N + 200), r.transform).round_offsets().round_lengths(); a = r.read(1, window=w, boundless=True, fill_value=0)
                    d = np.zeros(shp, a.dtype); reproject(a, d, src_transform=r.window_transform(w), src_crs=r.crs, dst_transform=T, dst_crs='EPSG:32638', resampling=Resampling.nearest); o.append(d)
            return f['properties']['datetime'][:10], float(f['properties'].get('s2:processing_baseline') or 0), o
        except Exception as e: print('  left out', f['id'], str(e)[:60])
    F = scenes(kind)
    with ThreadPoolExecutor(24) as ex: R = [r for r in ex.map(one, F) if r]
    np.savez_compressed(f'{RAW}/{kind}.npz', t=[r[0] for r in R], base=[r[1] for r in R], **{b: np.stack([r[2][i] for r in R]) for i, b in enumerate(bands)}); print(kind, len(R), 'of', len(F), 'pictures')


def cover(p, shp, px, ss=5):
    W, N = AT[px]
    im = Image.new('L', (shp[1] * ss, shp[0] * ss)); ImageDraw.Draw(im).polygon([((x - W) / px * ss, (N - y) / px * ss) for x, y in p.exterior.coords], fill=255); return np.asarray(im).reshape(shp[0], ss, shp[1], ss).mean((1, 3)) / 255


def water(kind, lake):
    """[(day, hectares, share of water per pixel)] of the pictures in which the lake is clear"""
    J, px, shp = np.load(f'{RAW}/{kind}.npz'), *KIND[kind][2:4]; core, reach, land = cover(lake.buffer(-60), shp, px) > .99, cover(lake.buffer(110), shp, px) > .01, (cover(lake.buffer(280), shp, px) > .99) & ~(cover(lake.buffer(130), shp, px) > .01); out = []
    for t, g, d, q in zip(J['t'], J['green'], J['dark'], J['q'] if 'q' in J else J['green']):
        d, g = d.astype('f4'), g.astype('f4')
        if kind == 'tm':                                                # filled, cloud, shadow, snow; every picture of the later Landsat 7 has gaps
            bad = (q == 0) | ((q & 0b111010) > 0) | (g == 0); d, g = np.maximum(d * .0000275 - .2, .001), np.maximum(g * .0000275 - .2, .001)
            if bad[core].mean() > .05 or bad[reach].mean() > .06 or np.median(g[land & ~bad]) > .3: continue
            wet, dry = np.median(d[core & ~bad]), np.median(d[land & ~bad]) * .9
            if wet > dry * .55: continue
        else:
            bad = np.zeros(shp, bool); wet, dry = np.percentile(d[core], 10), np.median(d[land])
            if (d == 0)[reach].mean() > .02 or dry < 1.9 * wet or np.percentile(g[land], 90) > 1.6 * np.median(g[land]): continue
        f = np.clip((dry - d) / (dry - wet), 0, 1); f[bad] = np.nan; lab, _ = nd.label((np.nan_to_num(f) > .5) & reach); n = np.bincount(lab[core], minlength=lab.max() + 1); n[0] = 0
        if not n.any(): continue
        m = nd.binary_dilation(lab == n.argmax()) & reach; out.append((str(t), float(np.nansum(np.where(m, f, 0)) * px * px / 1e4), np.where(m, f, 0)))
    return out


year = lambda s: (lambda d: d.year + (d.timetuple().tm_yday - 1) / 365.25)(dt.date.fromisoformat(s))


def clean(P):
    """Without the pictures that stand far from their neighbours in time: thin cloud, ice, stripes"""
    x, v, keep = np.array([year(p[0]) for p in P]), np.array([p[1] for p in P]), np.ones(len(P), bool)
    for _ in range(3):
        for i in range(len(P)): n = np.where(keep & (np.arange(len(P)) != i))[0]; n = n[np.argsort(abs(x[n] - x[i]))[:7]]; n = n[abs(x[n] - x[i]) < 1.7]; keep[i] = not len(n) or abs(v[i] - np.median(v[n])) < (4.6 if x[i] < 1984 else 3.6)
    return [p for p, k in zip(P, keep) if k]


def ring(field, px, ha):
    """The outline around the water that holds `ha` hectares"""
    (W, N), k = AT[px], 6 if px == 30 else 12; z = np.pad(nd.zoom(np.nan_to_num(field), k, order=1, grid_mode=True, mode='nearest'), 2); z = nd.gaussian_filter(z, k * .35); s = px / k; lo, hi, best = .1, .9, None
    for _ in range(18):
        t = (lo + hi) / 2; L = contour_generator(z=z).lines(t); p = Polygon(max(L, key=len)).buffer(0) if L else Polygon(); a = p.area * s * s / 1e4; best = p
        lo, hi = (t, hi) if a > ha else (lo, t)
    if best.geom_type != 'Polygon': best = max(best.geoms, key=lambda g: g.area)
    return Polygon([(W + (x - 1.5) * s, N - (y - 1.5) * s) for x, y in best.exterior.coords])


(E0, N0), B = ORIGIN, math.radians(BEARING); C, S = math.cos(B), math.sin(B)
def board(p, tol): return [[round(a) for a in ((x - E0) * C - (y - N0) * S, (x - E0) * S + (y - N0) * C)] for x, y in p.simplify(tol).exterior.coords[:-1]]


def green(lake):
    """Share of the open lake that looks like plants, per month: the median of its clear pictures"""
    J = np.load(f'{RAW}/s2.npz'); shp = KIND['s2'][3]; core = cover(lake.buffer(-25), shp, 10) > .99; M = collections.defaultdict(list)
    for t, base, r, n, q in zip(J['t'], J['base'], J['red'], J['nir'], J['q']):
        bad = np.isin(q, (0, 1, 3, 8, 9, 10, 11)); r, n = (np.maximum(a.astype('f4') - (1000 if base >= 4 else 0), 1) for a in (r, n))
        if bad[core].mean() < .08: ok = core & ~bad; M[str(t)[:7]].append(100 * float((((n - r) / (n + r) > .2) & (n > 600))[ok].mean()))
    return {str(y): [round(float(np.median(M[f'{y}-{m:02d}']))) if M[f'{y}-{m:02d}'] else None for m in range(1, 13)] for y in range(2016, 2027)}


if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    for k in KIND:
        if not os.path.exists(f'{RAW}/{k}.npz'): fetch(k)
    D = json.load(open(OUT)); X = lambda p: ((p[0] * C + p[1] * S) + E0, (-p[0] * S + p[1] * C) + N0); lake = Polygon([X(p) for p in D['levels'][0]['ring']])
    P = clean(sorted(water('mss', lake) + water('tm', lake), key=lambda p: p[0])); Y = collections.defaultdict(list)
    for p in P: Y[int(p[0][:4])].append(p)
    med = lambda L: round(float(np.median([p[1] for p in L])), 1) if L else None; years = {}
    for y, L in sorted(Y.items()):
        late, spring = [p for p in L if 7 <= int(p[0][5:7]) <= 10], [p for p in L if 2 <= int(p[0][5:7]) <= 5]; use = late or L; px = 60 if y < 1984 else 30
        years[y] = dict(ha=med(use), late=bool(late), spring=med(spring), n=len(L), ring=board(ring(np.nanmean([p[2] for p in use], 0), px, med(use)), 4 if px == 60 else 2.5))
    D['sat'] = dict(points=[[round(year(p[0]), 2), round(p[1], 1)] for p in P], years=years, green=green(lake)); json.dump(D, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(P), 'areas', {y: (q['ha'], q['spring'], q['n']) for y, q in years.items()}); print({y: g for y, g in D['sat']['green'].items()}); print(round(os.path.getsize(OUT) / 1024, 1), 'KB')
