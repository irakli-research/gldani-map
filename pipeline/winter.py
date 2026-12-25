"""Winter greenness (10 m) of the board: tells evergreen trees from bare ones. Uses the same clear January scene as context.py."""
import numpy as np, rasterio
from pyproj import Transformer
from rasterio.warp import transform_bounds
from rasterio.windows import from_bounds
from scipy.ndimage import map_coordinates
from common import *
from context import GDAL, PC, get, scene
if __name__ == '__main__':
    tok = get(PC + 'sas/v1/token/sentinel-2-l2a')['token']; best = None
    for s in scene(('12', '01'), 12)[:3]:
        B = {}
        with rasterio.Env(**GDAL):
            for b in ('B04', 'B08'):
                with rasterio.open('/vsicurl/' + s['assets'][b]['href'] + '?' + tok) as r:
                    w = from_bounds(*transform_bounds('EPSG:4326', r.crs, 44.785, 41.77, 44.87, 41.84), r.transform).round_offsets().round_lengths(); B[b] = np.maximum(r.read(1, window=w).astype('f4') - 1000, 1); A, crs = r.window_transform(w), r.crs
        nd = (B['B08'] - B['B04']) / (B['B08'] + B['B04']); gx, gy = np.meshgrid(np.arange(X0, X1 + 1, 10.), np.arange(Y0, Y1 + 1, 10.)); x, y = Transformer.from_crs(4326, crs, always_xy=True).transform(*to_lonlat(gx, gy))
        v = map_coordinates(nd, [(y - A.f) / A.e - .5, (x - A.c) / A.a - .5], order=1, mode='nearest'); print(s['id'][:26], np.percentile(v, [5, 25, 50, 75, 95]).round(2)); best = v if best is None else np.median([best, v], axis=0) if False else np.maximum(best, v)
    np.savez_compressed(f'{WORK}/ndviw.npz', v=best.astype('f4'))
