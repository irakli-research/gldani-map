"""Surroundings of the board: far terrain, satellite colour for two seasons, plain massing of neighbouring buildings, power lines.

Writes public/data/context.{bin.gz,json} and public/data/ctx-{near,far}-{summer,winter}.webp, all in board coordinates.
"""
import json, sys, urllib.request
import numpy as np, rasterio
from PIL import Image
from pyproj import Transformer
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter as gf, map_coordinates
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point
from shapely.prepared import prep
from common import *

OUT = os.path.join(HERE, '..', 'public', 'data')
NEAR = (-4900, -4900, 5180, 5180, 30)       # x0, y0, x1, y1, cell
FAR = (-20000, -20000, 20160, 20160, 180)
GDAL = dict(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='60', GDAL_HTTP_MAX_RETRY='4', GDAL_HTTP_RETRY_DELAY='2')
PC = 'https://planetarycomputer.microsoft.com/api/'

def get(u, d=None):
    q = urllib.request.Request(u, data=json.dumps(d).encode() if d else None, headers={'Content-Type': 'application/json'})
    return json.load(urllib.request.urlopen(q, timeout=60))

def grid(x0, y0, x1, y1, d):
    return np.meshgrid(np.arange(x0, x1 + 1, d, float), np.arange(y0, y1 + 1, d, float))

def dem():
    """NASADEM + ALOS mosaics over the wide window; two tiles each side of 45 degrees east are not needed out to 20 km."""
    out = {}
    lon, lat = to_lonlat(*np.array([[-20500, -20500, 20500, 20500], [-20500, 20500, -20500, 20500]], float))
    box_ = (lon.min() - .01, lat.min() - .01, lon.max() + .01, lat.max() + .01)
    for c, tile in (('alos-dem', 'https://ai4edataeuwest.blob.core.windows.net/alos-dem/AW3D30_global/ALPSMLC30_N0{}E0{}_DSM.tif'),
                    ('nasadem', 'https://nasademeuwest.blob.core.windows.net/nasadem-cog/v001/NASADEM_HGT_n{}e0{}.tif')):
        tok = get(PC + f'sas/v1/token/{c}')['token']; parts_ = []
        for la in (41, 42):
            for lo in (44, 45):
                try:
                    with rasterio.Env(**GDAL), rasterio.open('/vsicurl/' + tile.format(la, lo) + '?' + tok) as s:
                        b = s.bounds; w = (max(box_[0], b.left), max(box_[1], b.bottom), min(box_[2], b.right), min(box_[3], b.top))
                        if w[0] >= w[2] or w[1] >= w[3]: continue
                        win = from_bounds(*w, s.transform).round_offsets().round_lengths(); parts_.append((s.read(1, window=win).astype('f4'), s.window_transform(win)))
                except rasterio.errors.RasterioIOError as e: print('skip', c, la, lo, str(e)[:80])
        out[c] = parts_
    return out

def sample(parts_, X, Y):
    lon, lat = to_lonlat(X, Y); z = np.full(X.shape, np.nan, 'f4')
    for a, t in parts_:
        r, c = (lat - t.f) / t.e - .5, (lon - t.c) / t.a - .5
        ok = (r > -.6) & (c > -.6) & (r < a.shape[0] - .4) & (c < a.shape[1] - .4)
        z[ok] = map_coordinates(a, [r[ok], c[ok]], order=1, mode='nearest')
    return z

def board_dem():
    import gzip
    b = gzip.open(f'{OUT}/gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little')
    for name, t, off, ln in json.loads(b[4:4 + n]):
        if name == 'z': d = np.frombuffer(b, '<' + t, ln, 4 + n + off).reshape(390, 230); return np.cumsum(d.astype('i4'), 1) * .01
    raise KeyError('z')

def terrain():
    Zb = board_dem(); D = dem(); res = {}
    ex, ey = np.arange(X0, X1 + 1, 10.), np.arange(Y0, Y1 + 1, 10.)
    edge = np.array([p for a, b in zip(FRAME, FRAME[1:] + FRAME[:1]) for p in zip(np.linspace(a[0], b[0], 120), np.linspace(a[1], b[1], 120))])
    for name, g in (('near', NEAR), ('far', FAR)):
        X, Y = grid(*g); a, n = sample(D['alos-dem'], X, Y), sample(D['nasadem'], X, Y); m = np.nanmedian(a - n); z = np.where(np.isnan(n), a - m, np.where(np.isnan(a), n, (a - m + n) / 2)) - 440.
        z = gf(np.where(np.isnan(z), np.nanmedian(z), z), 1.0 if name == 'near' else .5)
        zi = lambda x, y: map_coordinates(Zb, [np.clip((y - Y0) / 10, 0, 389), np.clip((x - X0) / 10, 0, 229)], order=1)
        ez = zi(edge[:, 0], edge[:, 1]); own = map_coordinates(z, [(edge[:, 1] - g[1]) / g[4], (edge[:, 0] - g[0]) / g[4]], order=1)
        d, i = cKDTree(edge).query(np.c_[X.ravel(), Y.ravel()], k=6); w = 1 / (d + 5) ** 2; off = ((ez - own)[i] * w).sum(1) / w.sum(1)
        z += (off * np.exp(-d[:, 0] / 260)).reshape(z.shape)
        from matplotlib.path import Path
        ins = Path(FRAME).contains_points(np.c_[X.ravel(), Y.ravel()]).reshape(z.shape); z[ins] = zi(X[ins], Y[ins])
        res[name] = np.round(z * 10).astype('i2'); print(name, z.shape, 'z', z.min().round(), z.max().round())
    return res

def scene(months, cloud, prefer=None):
    f = get(PC + 'stac/v1/search', dict(collections=['sentinel-2-l2a'], bbox=[44.66, 41.70, 45.0, 41.92], datetime='2024-05-01/2026-12-20', limit=250, query={'eo:cloud_cover': {'lt': cloud}, 's2:mgrs_tile': {'eq': '38TMM'}}))['features']
    f = [x for x in f if x['properties']['datetime'][5:7] in months]
    if not f:
        f = get(PC + 'stac/v1/search', dict(collections=['sentinel-2-l2a'], bbox=[44.80, 41.78, 44.86, 41.83], datetime='2024-05-01/2026-12-20', limit=250, query={'eo:cloud_cover': {'lt': cloud}}))['features']; f = [x for x in f if x['properties']['datetime'][5:7] in months]
    f.sort(key=lambda x: (x['properties'].get('s2:nodata_pixel_percentage', 0) > 5, x['properties'].get('s2:snow_ice_percentage', 0) > 6, x['properties']['eo:cloud_cover'])); return f

def colour():
    tok = get(PC + 'sas/v1/token/sentinel-2-l2a')['token']; dates = {}
    for season, months, cloud in (('summer', ('06', '07'), 4), ('winter', ('12', '01'), 12)):
        s = scene(months, cloud)[0]; dates[season] = s['properties']['datetime'][:10]; print(season, s['id'], dates[season], round(s['properties']['eo:cloud_cover'], 2), 'snow', s['properties'].get('s2:snow_ice_percentage'))
        with rasterio.Env(**GDAL), rasterio.open('/vsicurl/' + s['assets']['visual']['href'] + '?' + tok) as r:
            for name, half, px, q in (('near', 5040, 1260, 82), ('far', 20080, 1004, 78)):
                cx, cy = 140., 140.; h = half; e = np.linspace(-h, h, px, endpoint=False) + h / px; X, Y = np.meshgrid(cx + e, cy - e); lo, la = to_lonlat(X, Y); x, y = Transformer.from_crs(4326, r.crs, always_xy=True).transform(lo, la)
                step = 1 if name == 'near' else 3
                win = from_bounds(x.min() - 60, y.min() - 60, x.max() + 60, y.max() + 60, r.transform).round_offsets().round_lengths()
                a = r.read(window=win, out_shape=(3, int(win.height / step), int(win.width / step)), boundless=True, fill_value=0, resampling=rasterio.enums.Resampling.average).astype('f4'); t = r.window_transform(win); kx, ky = a.shape[2] / win.width, a.shape[1] / win.height
                img = np.stack([map_coordinates(c, [((y - t.f) / t.e) * ky - .5, ((x - t.c) / t.a) * kx - .5], order=1, mode='nearest') for c in a], -1)
                Image.fromarray(np.clip(img, 0, 255).astype('u1')).save(f'{OUT}/ctx-{name}-{season}.webp', quality=q, method=6); print(' ', name, season, os.path.getsize(f'{OUT}/ctx-{name}-{season}.webp') // 1024, 'KB; empty', float((img.sum(-1) < 3).mean()))
    return dates

def massing():
    bp = prep(BOARD.buffer(-1)); rows = []
    for e in load('all')['elements']:
        t = e['tags']
        if 'building' not in t: continue
        for p in parts(poly(e)):
            c = p.centroid
            if bp.contains(c) or p.area < 30: continue
            m = np.array(p.minimum_rotated_rectangle.exterior.coords); l = np.hypot(*np.diff(m, axis=0).T); k = int(l[1] > l[0]); d = m[k + 1] - m[k]; fill = min(1., p.area / max(l[0] * l[1], 1)) ** .5
            try: f = float(t.get('building:levels', '').split(';')[0])
            except ValueError: f = 9 if t['building'] == 'apartments' and p.area > 350 else 2 if p.area < 400 else 2.5
            kind = 1 if t['building'] in ('apartments', 'residential') and f >= 5 else 2 if p.area < 360 else 0
            rows.append((c.x, c.y, l[k] * fill, l[1 - k] * fill, np.arctan2(d[1], d[0]), min(f, 30) * 3 + .5, kind))
    a = np.array(rows); print('neighbouring buildings', len(a)); return a

def power():
    T = [n for n in load('nodes')['elements'] if n['tags'].get('power') in ('tower', 'pole')]; pts = {(round(n['lon'], 6), round(n['lat'], 6)): i for i, n in enumerate(T)}; xy = np.c_[to_board([n['lon'] for n in T], [n['lat'] for n in T])]
    lines = []
    for e in load('all')['elements']:
        if e['tags'].get('power') in ('line', 'minor_line') and 'geometry' in e: q = [pts.get((round(p['lon'], 6), round(p['lat'], 6)), -1) for p in e['geometry']]; lines.append(dict(t=[i for i in q if i >= 0], v=int(str(e['tags'].get('voltage', '0')).split(';')[0] or 0)))
    return [[round(float(x), 1), round(float(y), 1), 1 if n['tags']['power'] == 'pole' else 0] for (x, y), n in zip(xy, T)], [l for l in lines if len(l['t']) > 1]

if __name__ == '__main__':
    T = terrain(); m = massing(); towers, lines = power(); dates = colour()
    q = lambda v, k, t: np.round(np.asarray(v) * k).astype(t)
    sect = dict(near=np.diff(T['near'].astype('i4'), axis=1, prepend=0).astype('i2'), far=np.diff(T['far'].astype('i4'), axis=1, prepend=0).astype('i2'), m_xy=q(m[:, :2], 2, 'i2'), m_lw=q(m[:, 2:4], 5, 'u2'), m_a=q(m[:, 4], 1000, 'i2'), m_h=q(m[:, 5], 2, 'u1'), m_k=m[:, 6].astype('u1'))
    print('context.bin', pack(f'{OUT}/context.bin.gz', sect))
    json.dump(dict(near=dict(zip(('x0', 'y0', 'x1', 'y1', 'd'), NEAR), nx=T['near'].shape[1], ny=T['near'].shape[0]), far=dict(zip(('x0', 'y0', 'x1', 'y1', 'd'), FAR), nx=T['far'].shape[1], ny=T['far'].shape[0]), tex=dict(c=[140, 140], near=5040, far=20080), dates=dates, towers=towers, lines=lines), open(f'{OUT}/context.json', 'w'), separators=(',', ':'))
