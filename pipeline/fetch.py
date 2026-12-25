"""Downloads every raw input into pipeline/raw. Run all, or name parts:  python fetch.py osm terrain canopy heights rain"""
import gzip, io, json, os, pickle, sys, urllib.parse, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
RAW = os.environ.get('RAW') or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw'); os.makedirs(RAW, exist_ok=True)
BB, UA = '41.7720,44.7880,41.8370,44.8680', {'User-Agent': 'gldani-map-build/1.0'}
def get(url, data=None, timeout=180): return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=timeout).read()

def osm():
    keys = 'building building:part highway railway waterway barrier power aerialway man_made landuse natural leisure amenity place shop tourism historic area:highway'.split()
    Q = dict(all=f'[out:json][timeout:180][bbox:{BB}];(' + ''.join(f'way["{k}"];' for k in keys) + ''.join(f'relation["{k}"];' for k in ('building', 'landuse', 'natural', 'leisure', 'amenity', 'place')) + ');out tags geom;',
             nodes=f'[out:json][timeout:120][bbox:{BB}];(' + ''.join(f'node["{k}"];' for k in 'amenity shop leisure natural highway public_transport railway tourism office historic man_made place power barrier healthcare craft entrance sport'.split()) + ');out body;',
             rel=f'[out:json][timeout:100][bbox:{BB}];(' + ''.join(f'relation["{k}"];' for k in ('building', 'landuse', 'natural', 'leisure', 'amenity', 'highway')) + 'relation["place"~"city_block|neighbourhood|quarter|village|suburb"];relation["type"="building"];);out geom;',
             routes='[out:json][timeout:180];relation["type"="route"]["route"~"bus|minibus|share_taxi|trolleybus|subway|tram"](41.7880,44.8060,41.8330,44.8480);out body geom;')
    for n, q in Q.items():
        b = get('https://overpass.kumi.systems/api/interpreter', urllib.parse.urlencode({'data': q}).encode()); json.loads(b); open(f'{RAW}/{n}.json', 'wb').write(b); print('osm', n, len(b))

def terrain():
    import numpy as np, rasterio
    from rasterio.windows import from_bounds
    for c, u in (('alos-dem', 'https://ai4edataeuwest.blob.core.windows.net/alos-dem/AW3D30_global/ALPSMLC30_N041E044_DSM.tif'), ('nasadem', 'https://nasademeuwest.blob.core.windows.net/nasadem-cog/v001/NASADEM_HGT_n41e044.tif')):
        tok = json.loads(get(f'https://planetarycomputer.microsoft.com/api/sas/v1/token/{c}'))['token']
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open('/vsicurl/' + u + '?' + tok) as s: w = from_bounds(44.76, 41.75, 44.90, 41.86, s.transform).round_offsets().round_lengths(); np.savez(f'{RAW}/{c}.npz', z=s.read(1, window=w).astype('f4'), t=np.array(list(s.window_transform(w))[:6])); print('terrain', c)

def canopy(parts=8):
    import numpy as np, rasterio
    from rasterio.warp import transform_bounds
    from rasterio.windows import Window, from_bounds
    u = '/vsicurl/https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm/120333331.tif'
    def one(k):
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_CHUNK_SIZE='4194304'), rasterio.open(u) as s:
            w = from_bounds(*transform_bounds('EPSG:4326', s.crs, 44.786, 41.768, 44.872, 41.838), s.transform).round_offsets().round_lengths(); h = int(np.ceil(w.height / parts)); r = int(w.row_off) + k * h; np.save(f'{RAW}/chm_{k}.npy', s.read(1, window=Window(w.col_off, r, w.width, min(h, int(w.row_off + w.height) - r))))
            if k == 0: open(f'{RAW}/chm.txt', 'w').write(repr(list(s.window_transform(w))[:6]))
        print('canopy', k + 1, 'of', parts)
    with ThreadPoolExecutor(parts) as p: list(p.map(one, range(parts)))

def heights():
    import shapefile
    f = next(x for x in json.loads(get('https://api.figshare.com/v2/articles/28890593/files?page_size=1000')) if x['name'].startswith('1606_')); z = zipfile.ZipFile(io.BytesIO(get(f['download_url'], timeout=600))); b = next(n for n in z.namelist() if n.endswith('.shp'))[:-4]
    s = shapefile.Reader(**{k: io.BytesIO(z.read(f'{b}.{k}')) for k in ('shp', 'shx', 'dbf')}); out = [(r.shape.points, list(r.shape.parts), r.record.as_dict()) for r in s.iterShapeRecords(bbox=(44.785, 41.770, 44.870, 41.840))]; pickle.dump(out, open(f'{RAW}/globfp.pkl', 'wb')); print('heights', len(out))

def rain(): b = get('https://noaa-ghcn-pds.s3.amazonaws.com/csv/by_station/GG000037545.csv'); open(f'{RAW}/ghcn_tbilisi.csv', 'wb').write(b); print('rain', len(b))

if __name__ == '__main__':
    for n in sys.argv[1:] or ('osm', 'terrain', 'canopy', 'heights', 'rain'): globals()[n]()
