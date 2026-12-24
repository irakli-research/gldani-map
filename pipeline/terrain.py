"""Bare-earth terrain (10 m) from ALOS AW3D30 + NASADEM, with rooftop bias removed under built-up areas."""
import os, numpy as np
from rasterio import features
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter as gf, map_coordinates, percentile_filter
from shapely.geometry import LineString
from common import *

D = 10
GX0, GY0, GX1, GY1 = -2000, -2200, 2400, 4000           # wide enough to hold the upstream catchment
xs, ys = np.arange(GX0, GX1 + 1, D), np.arange(GY0, GY1 + 1, D)
X, Y = np.meshgrid(xs, ys)
lon, lat = to_lonlat(X, Y)

def sample(name):
    q = np.load(f'{RAW}/{name}.npz'); a, _, c, _, e, f = q['t']
    return map_coordinates(q['z'], [(lat - f) / e - .5, (lon - c) / a - .5], order=3, mode='nearest')

def raster(shapes, d=D, fill=0, dtype='uint8', all_touched=False, extent=None):
    x0, y0, x1, y1 = extent or (GX0, GY0, GX1, GY1)
    w, h = int((x1 - x0) / d) + 1, int((y1 - y0) / d) + 1
    if not shapes: return np.full((h, w), fill, dtype)
    # rows run south->north, so rasterise with a negative pixel height
    from affine import Affine
    return features.rasterize(shapes, (h, w), fill=fill, transform=Affine(d, 0, x0 - d / 2, 0, d, y0 - d / 2), dtype=dtype, all_touched=all_touched)

if __name__ == '__main__':
    alos, nasa = sample('alos-dem'), sample('nasadem')
    alos -= np.median(alos - nasa)
    base = gf((alos + nasa) / 2, 1.6)
    osm = [e for e in load('all')['elements'] if 'geometry' in e] + load('rel')['elements']
    tall = [(p, 1) for e in osm if e['tags'].get('building') not in (None, 'garage', 'garages', 'house', 'detached', 'roof')
            for p in parts(poly(e)) if p.area > 180]
    cover = gf(raster(tall, all_touched=True).astype(float), 4)            # share of ground under large buildings
    trend = gf(nasa, 14)
    low = np.minimum(percentile_filter(alos - trend, 22, size=11), percentile_filter(nasa - trend, 30, size=9))
    ground = trend + gf(low, 3.5)
    ground += np.median((base - ground)[cover < .01]) * .35                # keep the join level with open land
    w = np.clip((cover - .03) / .14, 0, 1); w = gf(w * w * (3 - 2 * w), 3)
    z = base * (1 - w) + ground * w
    lakes = {}
    for e in osm:
        n = e['tags'].get('name')
        if n in ('დიდი ტბა', 'პატარა ტბა') and 'geometry' in e:
            p = poly(e); m = raster([(p, 1)]).astype(bool)
            lev = float(np.percentile(nasa[m], 25)); lakes[n] = lev
            ring = np.clip(1 - gf(raster([(p.buffer(25), 1)]).astype(float), 1.2), 0, 1)
            z = z * ring + np.maximum(z, lev + .6) * (1 - ring); z[m] = lev
    in_blocks = (X > -450) & (X < 700) & (Y > -1100) & (Y < 1000)
    r = lambda q: (q - gf(q, 8))[in_blocks].std()
    print('lake levels', lakes); print(f'roughness inside the blocks: before {r(base):.2f} m, after {r(z):.2f} m; mean lowering {np.mean((base - z)[w > .8]):.2f} m')
    print('ground at metro %.0f m, microdistrict VII %.0f m' % (z[int((-1471 - GY0) / D), int((-129 - GX0) / D)], z[int((750 - GY0) / D), int((550 - GX0) / D)]))
    np.savez_compressed(f'{WORK}/dtm10.npz', z=z.astype('f4'), xs=xs, ys=ys, big=lakes['დიდი ტბა'], small=lakes['პატარა ტბა'])
