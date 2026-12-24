"""Summer greenness (NDVI, 10 m) of the board from the clearest recent Sentinel-2 image."""
import json, urllib.request, sys, time
import numpy as np, rasterio
from rasterio.windows import from_bounds
from rasterio.warp import transform_bounds
from scipy.ndimage import map_coordinates
from pyproj import Transformer
from common import *
get = lambda u, d=None: json.load(urllib.request.urlopen(urllib.request.Request(u, data=json.dumps(d).encode() if d else None, headers={'Content-Type': 'application/json'}), timeout=30))
if __name__ == '__main__':
    t = time.time(); f = get('https://planetarycomputer.microsoft.com/api/stac/v1/search', dict(collections=['sentinel-2-l2a'], bbox=[44.80, 41.78, 44.86, 41.83], datetime='2025-05-15/2026-07-20', limit=100, query={'eo:cloud_cover': {'lt': 6}}))['features']
    f = [x for x in f if x['properties']['datetime'][5:7] in ('05', '06', '07')]; f.sort(key=lambda x: (x['properties']['datetime'][:4] != '2026', x['properties']['eo:cloud_cover'])); s = f[0]; tok = get('https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-2-l2a')['token']; print(len(f), 'clear scenes; using', s['id'], s['properties']['datetime'][:10], s['properties']['eo:cloud_cover'])
    B = {}
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_TIMEOUT='30'):
        for b in ('B04', 'B08'):
            with rasterio.open('/vsicurl/' + s['assets'][b]['href'] + '?' + tok) as r:
                w = from_bounds(*transform_bounds('EPSG:4326', r.crs, 44.785, 41.77, 44.87, 41.84), r.transform).round_offsets().round_lengths(); B[b] = np.maximum(r.read(1, window=w).astype('f4') - 1000, 1); A, crs = r.window_transform(w), r.crs
    nd = (B['B08'] - B['B04']) / (B['B08'] + B['B04']); gx, gy = np.meshgrid(np.arange(X0, X1 + 1, 10.), np.arange(Y0, Y1 + 1, 10.)); x, y = Transformer.from_crs(4326, crs, always_xy=True).transform(*to_lonlat(gx, gy)); v = map_coordinates(nd, [(y - A.f) / A.e - .5, (x - A.c) / A.a - .5], order=1, mode='nearest')
    np.savez_compressed(f'{WORK}/ndvi.npz', v=v.astype('f4'), date=s['properties']['datetime'][:10]); print('NDVI percentiles', np.percentile(v, [2, 25, 50, 75, 98]).round(2), v.shape, round(time.time() - t, 1), 's')
