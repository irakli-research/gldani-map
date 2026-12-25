"""Weekly watch for new building sites around Gldani. Reads three open sources, compares them with base.json and with the last state, writes watch.json.

  satellite   Sentinel-2: ground that was opened (greenness falls, brightness rises) against the same weeks of the two years before
  osm         buildings and plots that OpenStreetMap marks as planned or under construction, and new tall buildings
  plan        a new version of the general land use plan of Tbilisi on matsne.gov.ge

  python watch.py state.json [--date 2026-12-25] [--only satellite,osm]

A satellite find is a change on the ground, not proof of a building. It is "new" at first and "lasting" once pictures
taken LASTING days later still show it. Changes on roofs that stood there before are left out.
A source that fails is reported in `sources` and keeps its last state; the run goes on."""
import argparse, base64, datetime as dt, json, os, re, time, traceback, urllib.parse, urllib.request, warnings, zlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np, rasterio
from pyproj import Transformer
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from shapely.geometry import Point, Polygon

os.environ.update(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY='3', GDAL_HTTP_RETRY_DELAY='2')
HERE = os.path.dirname(os.path.abspath(__file__))
BB = (44.785, 41.772, 44.868, 41.838)             # lon/lat box of the watch
WIN = (482000, 4624600, 489200, 4632200)          # the same in UTM 38N, metres
SHAPE = (760, 720)                                # 10 m pixels
DAYS, SCENES, MIN_AREA, NEAR, LASTING = 75, 6, 700, 60, 45     # season window, pictures per year, smallest find in m2, distance to a known place in m, days until a find counts as lasting
UA = {'User-Agent': 'gldani-map-watch/1.0'}
PC = 'https://planetarycomputer.microsoft.com/api'
UTM, LL = Transformer.from_crs(4326, 32638, always_xy=True).transform, Transformer.from_crs(32638, 4326, always_xy=True).transform


def get(url, data=None, headers=None, timeout=90):
    return urllib.request.urlopen(urllib.request.Request(url, data=data, headers={**UA, **(headers or {})}), timeout=timeout).read()


def scenes(collection, a, b, **query):
    body = dict(collections=[collection], bbox=BB, datetime=f'{a}/{b}', limit=200, **({'query': query} if query else {}))
    return json.loads(get(f'{PC}/stac/v1/search', json.dumps(body).encode(), {'Content-Type': 'application/json'}))['features']


def token(collection): return json.loads(get(f'{PC}/sas/v1/token/{collection}'))['token']


def read(url, order=0):
    with rasterio.open(url) as s:
        if s.crs.to_epsg() != 32638: raise ValueError(f'unexpected projection {s.crs}')
        return s.read(1, window=from_bounds(*WIN, s.transform), out_shape=SHAPE, boundless=True, fill_value=0, resampling=rasterio.enums.Resampling(order))


def windows(day):
    """The last DAYS days and the same days one and two years earlier."""
    return [(end - dt.timedelta(DAYS), end) for end in (day - dt.timedelta(365.25 * k) for k in range(3))]


def optical(day):
    sas, out, last = token('sentinel-2-l2a'), [], None
    def one(f):
        u = {b: f['assets'][b]['href'] + '?' + sas for b in ('B02', 'B03', 'B04', 'B08', 'SCL')}
        a = np.stack([read(u[b]) for b in ('B02', 'B03', 'B04', 'B08')]).astype('float32')
        if float(f['properties'].get('s2:processing_baseline', 0)) >= 4: a = np.maximum(a - 1000, 0)
        clear = np.isin(read(u['SCL']), (4, 5, 6, 7)) & (a[2] > 0)          # plants, bare ground, water, unclassified; no cloud, shadow or snow
        if clear.mean() < .35: return None
        bright = a[:3].mean(0); bright = bright / np.median(bright[clear])
        green = (a[3] - a[2]) / (a[3] + a[2] + 1)
        return f['properties']['datetime'][:10], np.where(clear, green, np.nan), np.where(clear, bright, np.nan)
    for a, b in windows(day):
        found = sorted(scenes('sentinel-2-l2a', a, b, **{'eo:cloud_cover': {'lt': 45}}), key=lambda f: f['properties']['eo:cloud_cover'])
        seen, pick = set(), []
        for f in found:                                                     # one picture per day
            if (d := f['properties']['datetime'][:10]) not in seen: seen.add(d); pick.append(f)
        with ThreadPoolExecutor(3) as ex: got = [g for g in ex.map(one, pick[:SCENES]) if g]
        if len(got) < 2: raise RuntimeError(f'only {len(got)} clear pictures between {a} and {b}')
        with warnings.catch_warnings(): warnings.simplefilter('ignore'); out.append([np.nanmedian(np.stack([g[i] for g in got]), 0) for i in (1, 2)])
        last = last or max(g[0] for g in got)
    (g0, b0), (g1, b1), (g2, b2) = out
    dg, db = np.fmin(g1, g2) - g0, b0 - np.fmax(b1, b2)                     # against the barer and brighter of the two earlier years
    return last, ((dg > .10) & (db > .30)) | ((db > .60) & (g0 < .15))


class Places:
    def __init__(self, base):
        utm = lambda ring: [UTM(*q) for q in ring]
        poly = lambda r: Polygon(utm(r[0]), [utm(h) for h in r[1:]]).buffer(0)
        self.zones, self.areas = [(poly(z['rings']), z) for z in base['zones']], [(poly(a['rings']), a) for a in base['areas']]
        self.known = [(Point(UTM(*k['at'])) if not k.get('ring') else poly([k['ring']]), k) for k in base['known']]

    def describe(self, lon, lat, radius=0):
        p = Point(UTM(lon, lat)); out = {}
        zone = next((z for g, z in self.zones if g.contains(p)), None)
        if zone: out |= dict(zone=zone['code'], zone_ka=zone['ka'], zone_en=zone['en'], k2=zone['k2'])
        out['blocks_allowed'] = bool(zone)
        if area := [a['id'] for g, a in self.areas if g.contains(p)]: out['areas'] = area
        near = sorted((g.distance(p), k['kind'] != 'project', k['id']) for g, k in self.known if g.distance(p) < NEAR + radius)
        if near: out['known'] = near[0][2]
        return out


def grid(text): return np.unpackbits(np.frombuffer(zlib.decompress(base64.b64decode(text)), 'uint8'))[:SHAPE[0] * SHAPE[1]].reshape(SHAPE).astype(bool)


def spots(mask, inside, roofs):
    mask = nd.binary_closing(nd.binary_opening(mask & inside, np.ones((2, 2))), np.ones((3, 3))); lab, n = nd.label(mask)
    for i in range(1, n + 1):
        r, c = np.where(lab == i)
        if len(r) * 100 < MIN_AREA or roofs[r, c].mean() >= .5: continue
        j = np.argmin((r - r.mean()) ** 2 + (c - c.mean()) ** 2)           # a pixel of the find itself, also for bent shapes
        yield *LL(WIN[0] + c[j] * 10 + 5, WIN[3] - r[j] * 10 - 5), len(r) * 100


def merge_spots(state, found, picture, today, places):
    for lon, lat, area in found:
        p = Point(UTM(lon, lat)); radius = (area / np.pi) ** .5
        hit = next((s for s in state if Point(UTM(*s['at'])).distance(p) < max(40, radius)), None)
        if hit:
            hit |= dict(last_seen=today, picture=max(picture, hit['picture']), area_m2=max(area, hit['area_m2']))
            if (dt.date.fromisoformat(picture) - dt.date.fromisoformat(hit['first_picture'])).days >= LASTING: hit['status'] = 'lasting'
        else: state.append(dict(id=f'sat_{today}_{lon:.4f}_{lat:.4f}', at=[round(lon, 5), round(lat, 5)], area_m2=area, status='new', first_seen=today, last_seen=today, first_picture=picture, picture=picture, **places.describe(lon, lat, radius)))


def osm(state, today, places, first):
    box = f'{BB[1]},{BB[0]},{BB[3]},{BB[2]}'
    q = f'[out:json][timeout:120][bbox:{box}];(nwr[building~"^(construction|proposed|planned)$"];nwr["construction:building"];nwr["proposed:building"];nwr["planned:building"];nwr[landuse=construction];way[building]["building:levels"~"^([89]|[1-9][0-9])$"];way[building=apartments];);out tags center;'
    hosts, got = ('overpass-api.de', 'overpass.private.coffee', 'maps.mail.ru/osm/tools/overpass'), None      # public copies of the same map; they are often busy
    for wait, host in [(w, h) for w in (5, 90, 5) for h in hosts]:
        try: got = json.loads(get(f'https://{host}/api/interpreter', urllib.parse.urlencode({'data': q}).encode(), timeout=150)); break
        except Exception as e: print(host, repr(e)[:120], flush=True); error = e; time.sleep(wait)
    if not got: raise error
    if got.get('remark'): raise RuntimeError(got['remark'][:200])
    if len(got['elements']) < 100: raise RuntimeError(f"only {len(got['elements'])} objects, the answer looks cut")
    now = {}
    for e in got['elements']:
        t, c = e['tags'], e.get('center') or e
        plan = any(t.get(k) in ('proposed', 'planned') for k in ('building', 'landuse')) or any(k.split(':')[0] in ('proposed', 'planned') for k in t if k.endswith(':building'))
        site = t.get('building') == 'construction' or t.get('landuse') == 'construction' or 'construction:building' in t
        lv = t.get('building:levels', ''); now[e['type'][0] + str(e['id'])] = dict(status='planned' if plan else 'building' if site else 'built', at=[round(c['lon'], 5), round(c['lat'], 5)], **({'floors': int(lv)} if lv.isdigit() else {}), **({'name': t['name']} if t.get('name') else {}))
    events, items = [], state.setdefault('items', {})
    for k, v in now.items():
        was = items.get(k)
        if was is None or was['status'] != v['status']: v |= dict(since=today, **(places.describe(*v['at']) if v['status'] != 'built' or not first else {}))
        else: v = {**was, **v}
        if not first and (was is None or was['status'] != v['status']): events.append(dict(date=today, source='osm', id=k, was=was and was['status'], now=v['status'], at=v['at'], **{q: v[q] for q in ('name', 'floors', 'known') if q in v}))
        now[k] = v
    if not first: events += [dict(date=today, source='osm', id=k, was=v['status'], now='removed', at=v['at']) for k, v in items.items() if k not in now]
    state['items'] = now
    return events


def plan(state, base, today):
    doc = base['plan']['document']; url = f'https://matsne.gov.ge/ka/document/view/{doc}'
    n = max(map(int, re.findall(r'publication=(\d+)', get(url).decode('utf8', 'replace'))), default=0)
    if not n: raise RuntimeError('no version list on the page')
    was = state.get('publication', base['plan']['publication']); state |= dict(publication=n, url=url, mapped_publication=base['plan']['publication'])
    return [dict(date=today, source='plan', was=was, now=n, url=url)] if n > was else []


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('state'); ap.add_argument('--date'); ap.add_argument('--only', default='satellite,osm,plan'); arg = ap.parse_args()
    day = dt.date.fromisoformat(arg.date) if arg.date else dt.datetime.now(dt.timezone.utc).date(); today = day.isoformat()
    base = json.load(open(f'{HERE}/base.json')); places = Places(base)
    old = json.load(open(arg.state)) if os.path.exists(arg.state) else {}
    out = dict(updated=today, sources=old.get('sources', {}), finds=old.get('finds', []), osm=old.get('osm', {}), plan=old.get('plan', {}), events=old.get('events', []))

    def imagery():
        picture, mask = optical(day); found = list(spots(mask, grid(base['inside']), grid(base['roofs'])))
        if len(found) > 150: raise RuntimeError(f'{len(found)} finds at once, the pictures are not comparable')
        merge_spots(out['finds'], found, picture, today, places); return [], dict(picture=picture, finds=len(found))
    jobs = dict(satellite=lambda: imagery(), osm=lambda: (osm(out['osm'], today, places, 'items' not in out['osm']), {}), plan=lambda: (plan(out['plan'], base, today), {}))
    failed = []
    for name in arg.only.split(','):
        try: events, note = jobs[name](); out['events'] += events; out['sources'][name] = dict(ok=True, checked=today, **note)
        except Exception as e:
            traceback.print_exc(); failed.append(name); out['sources'][name] = {**out['sources'].get(name, {}), 'ok': False, 'failed': today, 'error': f'{type(e).__name__}: {e}'[:200]}
    out['finds'].sort(key=lambda s: (s['first_seen'], s['area_m2']), reverse=True); out['events'] = out['events'][-500:]
    json.dump(out, open(arg.state, 'w'), ensure_ascii=False, separators=(',', ':'))
    fresh = [s for s in out['finds'] if s['first_seen'] == today and 'known' not in s]
    print(json.dumps(dict(date=today, sources=out['sources'], finds=len(out['finds']), fresh=len(fresh), fresh_where_blocks_allowed=[s for s in fresh if s['blocks_allowed']], events=out['events'][-20:]), ensure_ascii=False, indent=1))
    if len(failed) == len(arg.only.split(',')): raise SystemExit('every source failed')


if __name__ == '__main__': main()
