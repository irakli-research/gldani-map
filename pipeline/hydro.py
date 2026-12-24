"""Inputs of the runoff model: conditioned 5 m bed, land cover (curve number, roughness), storm drains, upstream inflows."""
import json, gzip
from affine import Affine
from scipy.ndimage import uniform_filter, map_coordinates, gaussian_filter as gf
from shapely.ops import unary_union
from common import *
import terrain as T, hydroprep as P

D = 5; HX0, HY0, HX1, HY1 = -1200, -1950, 1500, 2350; NX, NY = (HX1 - HX0) // D, (HY1 - HY0) // D
cx, cy = HX0 + D * (np.arange(NX) + .5), HY0 + D * (np.arange(NY) + .5)
# USDA TR-55 runoff curve numbers, hydrologic soil group D (SoilGrids: clay loam), average moisture; Manning n after Chow / HEC-RAS 2D
CLS = [('roof', 98, .020), ('paved', 98, .016), ('courtyard', 89, .035), ('yard', 84, .050), ('grass', 84, .045), ('wood', 79, .120), ('scrub', 77, .090), ('garden', 82, .060), ('bare', 94, .028), ('water', 100, .020), ('stream', 98, .035)]
IDX = {c[0]: i for i, c in enumerate(CLS)}

def rast(shapes, touched=False):
    from rasterio import features
    shapes = [(g, 1) for g in shapes if not g.is_empty]
    return features.rasterize(shapes, (NY, NX), transform=Affine(D, 0, HX0, 0, D, HY0), all_touched=touched).astype(bool) if shapes else np.zeros((NY, NX), bool)

def landcover(osm):
    A = lambda **r: [poly(e) for e in osm if 'building' not in e['tags'] and any(e['tags'].get(k.replace('__', ':')) in v.split() for k, v in r.items())]
    c = np.full((NY, NX), IDX['grass'], 'u1'); md = unary_union([poly(e) for e in osm if e['tags'].get('place') == 'city_block' and 'members' in e])
    for n, sh in (('yard', A(landuse='residential')), ('garden', A(landuse='allotments orchard vineyard')), ('courtyard', [md] + A(landuse='commercial retail industrial garages education', amenity='school kindergarten hospital')), ('bare', A(landuse='construction brownfield quarry', natural='bare_rock sand scree mud')),
                  ('scrub', A(natural='scrub shrubbery')), ('grass', A(leisure='park garden pitch', landuse='cemetery')), ('wood', A(natural='wood', landuse='forest'))): c[rast(sh)] = IDX[n]
    c[rast(A(amenity='parking', area__highway='residential service'))] = IDX['paved']
    road = [LineString(line(e['geometry'])).buffer(road_width(e['tags']) / 2) for e in osm if e['tags'].get('highway') in ROAD_W and 'geometry' in e and e['tags']['highway'] not in ('footway', 'path', 'steps', 'track', 'cycleway') and not e['tags'].get('tunnel')]
    rd = rast(road, True) & (uniform_filter(rast(road).astype(float), 3) > .12); c[rd] = IDX['paved']
    st = rast([LineString(line(e['geometry'])).buffer(3) for e in osm if e['tags'].get('waterway') in ('stream', 'river', 'drain') and 'geometry' in e and not e['tags'].get('tunnel')]); c[st & ~rd] = IDX['stream']
    c[rast(A(natural='water'))] = IDX['water']; b = rast([poly(e) for e in osm if e['tags'].get('building') not in (None, 'no', 'roof', 'construction')]); gap = rast([LineString(line(e['geometry'])).buffer(2.6) for e in osm if e['tags'].get('tunnel') == 'building_passage' and 'geometry' in e], True) & b; b &= ~gap   # archways through long blocks let water pass
    c[gap] = IDX['paved']; c[b] = IDX['roof']; return c, rd & ~b, b, md

def upstream(z5):
    """Catchments cut off by the model edge: area, curve number and time of concentration (Kirpich) at each entry point."""
    d = 20; xs, ys = np.arange(-2000, 5401, d), np.arange(-2200, 4601, d); X, Y = np.meshgrid(xs, ys); lon, lat = to_lonlat(X, Y); T.lon, T.lat = lon, lat
    a, n = T.sample('alos-dem'), T.sample('nasadem'); z = gf((a - np.median(a - n) + n) / 2, .9); q = np.load(f'{WORK}/dtm10.npz'); i = (X >= q['xs'][0]) & (X <= q['xs'][-1]) & (Y >= q['ys'][0]) & (Y <= q['ys'][-1])
    z[i] = map_coordinates(q['z'], [(Y[i] - q['ys'][0]) / 10, (X[i] - q['xs'][0]) / 10], order=1); osm = load('all')['elements']; z, _ = P.burn_streams(z, d, xs[0], ys[0], osm, depth=4, half=10)
    zf, rec, order = P.priority_flood(z); n = z.size; ins = ((X > HX0) & (X < HX1) & (Y > HY0) & (Y < HY1)).ravel(); acc = np.ones(n); far = np.zeros(n); top = zf.ravel().copy(); w = z.shape[1]
    for k in order[::-1]:
        r = rec[k]
        if r >= 0 and not ins[k]:
            acc[r] += acc[k] * (not ins[r]); L = far[k] + d * (1.41 if (abs(r - k) % w) not in (0, 1, w - 1) or abs(r - k) in (w - 1, w + 1) else 1)
            if not ins[r] and L > far[r]: far[r], top[r] = L, top[k]
    e = [(acc[k] * d * d / 1e6, k) for k in range(n) if not ins[k] and rec[k] >= 0 and ins[rec[k]] and acc[k] * d * d > 1.2e4]; e.sort(reverse=True); out = []
    for A_, k in e:
        x, y = X.ravel()[rec[k]], Y.ravel()[rec[k]]; j = next((o for o in out if np.hypot(o['x'] - x, o['y'] - y) < 90), None)
        if j: j['km2'] += A_; continue
        L = max(far[k], 60); S = max((top[k] - zf.ravel()[k]) / L, .01); out.append(dict(x=float(x), y=float(y), km2=float(A_), tc=float(.0195 * L ** .77 * S ** -.385), L=float(L), S=float(S)))
    for o in out:                                             # snap to the lowest bed cell nearby
        r, c = int((o['y'] - HY0) / D), int((o['x'] - HX0) / D); r0, r1, c0, c1 = max(r - 7, 2), min(r + 8, NY - 2), max(c - 7, 2), min(c + 8, NX - 2); s = z5[r0:r1, c0:c1]; m = np.unravel_index(np.argmin(s), s.shape); o['r'], o['c'] = int(r0 + m[0]), int(c0 + m[1])
    return out

if __name__ == '__main__':
    osm = [e for e in load('all')['elements'] if 'geometry' in e] + load('rel')['elements']; q = np.load(f'{WORK}/dtm10.npz'); CX, CY = np.meshgrid(cx, cy)
    z = map_coordinates(q['z'], [(CY - q['ys'][0]) / 10, (CX - q['xs'][0]) / 10], order=3, mode='nearest').astype('f8'); cls, road, bld, md = landcover(osm); lake = cls == IDX['water']
    for e in osm:
        if e['tags'].get('name') in ('დიდი ტბა', 'პატარა ტბა') and 'geometry' in e: z[rast([poly(e)])] = float(q['big' if 'დიდი' in e['tags']['name'] else 'small'])
    zb, _ = P.burn_streams(z, D, cx[0], cy[0], osm); zf, rec, order = P.priority_flood(zb, lake, eps=2e-4); bed = zf.copy(); bed[road] -= .15; bed[bld] += 3.0
    inflow = upstream(np.where(bld, 1e9, bed)); sew = rast([md.buffer(20)]) | rast([LineString(line(e['geometry'])).buffer(25) for e in osm if e['tags'].get('highway') in ('primary', 'secondary', 'tertiary') and 'geometry' in e]); gully = sew & road
    lift = float(sew.sum() / gully.sum()); print('cells', NX, NY, NX * NY, {CLS[i][0]: f'{(cls == i).mean() * 100:.1f}%' for i in range(len(CLS))}); print('pits filled >5 cm: %.1f%%' % ((zf - zb > .05).mean() * 100), 'sewered %.2f km2, gully factor %.1f' % (sew.sum() * 25 / 1e6, lift))
    for o in inflow: print('inflow %6.0f %6.0f  %.3f km2  tc %.0f min  slope %.2f' % (o['x'], o['y'], o['km2'], o['tc'], o['S']))
    print('total upstream km2', round(sum(o['km2'] for o in inflow), 2)); z0 = float(np.floor(bed.min())); zi = np.round((bed - z0) * 100).astype('i4'); assert zi.max() < 65535
    aux = np.zeros((NY, NX), 'u1'); aux[gully] = 1                    # bit 0: street gully; upper bits: inflow number + 1
    for i, o in enumerate(inflow):                                  # spread each entry over the 9 lowest cells around it
        r0, c0 = max(o['r'] - 3, 1), max(o['c'] - 3, 1); w = np.where(bld, 1e9, bed)[r0:min(r0 + 7, NY - 1), c0:min(c0 + 7, NX - 1)]; k = np.argsort(w, axis=None)[:9]; o['n'] = 0
        for a, b in zip(*np.unravel_index(k, w.shape)):
            if aux[r0 + a, c0 + b] < 2: aux[r0 + a, c0 + b] |= (i + 1) << 1; o['n'] += 1
    np.savez_compressed(f'{WORK}/hydro.npz', bed=np.round((bed - z0) * 100) / 100, cls=cls, aux=aux, lift=lift, inflow=json.dumps(inflow))
    out = os.path.join(HERE, '..', 'public', 'data'); print('bin', pack(f'{out}/hydro.bin.gz', dict(z=np.diff(zi, axis=1, prepend=0).astype('i2'), cls=cls, aux=aux)))
    json.dump(dict(d=D, x0=HX0, y0=HY0, nx=NX, ny=NY, z0=z0, lift=round(lift, 2), sewered=round(float(sew.sum() * 25 / 1e6), 3), classes=CLS, inflow=[dict(km2=round(o['km2'], 4), tc=round(o['tc'], 1), n=o['n']) for o in inflow]), open(f'{out}/hydro.json', 'w'), separators=(',', ':'))
