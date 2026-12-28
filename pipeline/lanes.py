"""The paint of the bus lane and the bicycle lane of Vekua and Khizanishvili streets, and the one row of posts between the bus lane and the other lanes.

Which streets have such lanes is mapped in OpenStreetMap (gldani-data/raw/osm.json) and in the city's own map. How they are painted was read off some 360 street photographs
of June 2024 (KartaView, CC BY-SA 4.0) that were laid flat on the road: a double yellow line beside the bus lane, broken where cars turn across it; yellow arrows in the bus lane, which runs
against the other traffic; a yellow zigzag at its stops; two white lines beside the bicycle lane, and two rows of white blocks where cars cross it. The posts stand on
Khizanishvili street between the market halls and the petrol station and nowhere else on the photographs, which cover both streets south of the bend at y -230.
By rule: the exact place of most arrows. Not on the photographs, added so that the lane can be told: the word BUS.

Run after streets.py; can be run again at any time. Rewrites public/data/streets.bin.gz and streets.json in place."""
import collections, gzip, json, math, os
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import linemerge, substring, unary_union
from common import BOARD, BUS_TOO, HERE, X0, Y0, pack, to_board

OUT = os.path.join(HERE, '..', 'public', 'data'); OSM = os.environ.get('GLDANI_DATA', '/mnt/project-files/gldani-data') + '/raw/osm.json'
LINES = ['kerb', 'solid', 'dash', 'yellow', 'stop', 'gap', 'bike', 'block']; KERB, SOLID, DASH, YELLOW, GAP, BIKE, BLOCK = 0, 1, 2, 3, 5, 6, 7
BUS, CYCLE, PAIR = 3.65, 1.8, .17              # metres from the kerb to the double yellow line and to the outer white line; half the distance of the two yellow lines
POSTS = ((-126.6, -1413.), (-128.6, -1504.), 1.9); FLAT = box(-129.2, -1507., -126., -1405.)   # beside this stretch the map has the bus lane as a way of its own
KERBSIDE = [(-122.9, -1388.5), (-125.6, -1478.)]; PAVED = KERBSIDE + [(-121.5, -1478.), (-121.5, -1388.5)]   # there the kerb lies further out than the map has it: the railing of src/rows/place.js stands on it
SEEN = [(-121.6, -1082.5), (-122., -1191.), (-119., -822.), (-13.5, -753.)]   # tips of arrows on the photographs, to a metre or two along the street
CAR = {'trunk', 'primary', 'secondary', 'tertiary', 'primary_link', 'secondary_link', 'tertiary_link', 'residential', 'unclassified', 'living_street'}

def read(path):
    b = gzip.open(path).read(); n = int.from_bytes(b[:4], 'little'); return {k: np.frombuffer(b, '<' + t, ln, 4 + n + off) for k, t, off, ln in json.loads(b[4:4 + n])}
def parts(g): return [p for p in (g.geoms if hasattr(g, 'geoms') else [g]) if p.geom_type == 'LineString' and p.length > .6]

def ways():
    """Every way for cars: (id, tags, line on the board)"""
    el = json.load(open(OSM))['elements']; at = {e['id']: (e['lon'], e['lat']) for e in el if e['type'] == 'node'}; out = []
    for e in el:
        t = e.get('tags') or {}
        if e['type'] != 'way' or t.get('highway') not in CAR | {'service'} or t.get('area') == 'yes': continue
        c = [(g['lon'], g['lat']) for g in e['geometry']] if e.get('geometry') else [at[n] for n in e['nodes'] if n in at]
        if len(c) < 2: continue
        g = LineString(np.stack(to_board(*np.array(c).T), 1))
        if g.intersects(BOARD): out.append((e['id'], t, g))
    return out

def paint(cross):
    """Lines by kind, and marks: arrows and words as [x, y, heading], zigzags as points"""
    W = ways(); L = []; arrows, words, group = [], [], collections.defaultdict(list); ends = collections.defaultdict(list)
    for i, t, g in W:
        c = list(g.coords)
        for k, p in enumerate(c):
            for q in c[max(k - 1, 0):k] + c[k + 1:k + 2]: ends[(round(p[0], 1), round(p[1], 1))].append((i, t['highway'] == 'service', q))
        bus, cyc = t.get('busway:left') == 'opposite_lane' or i in BUS_TOO, t.get('cycleway:right') in ('lane', 'yes', 'track')
        if (bus or cyc) and t['highway'] in ('trunk', 'primary', 'secondary') and t.get('lanes'): group[(bus, cyc, int(t['lanes']) * 3.3 + .6)].append((i, g))
    zebra = unary_union([LineString([(x - math.cos(a) * 3, y - math.sin(a) * 3), (x + math.cos(a) * 3, y + math.sin(a) * 3)]).buffer(w / 2 + .5, cap_style='flat') for x, y, a, w in cross])
    on = {i for v in group.values() for i, _ in v}; lanes = []
    for (bus, cyc, w), v in group.items():
        for g in parts(linemerge([g for _, g in v], directed=True) if len(v) > 1 else v[0][1]):
            left, right = [], []                                      # stretches where another street opens on that side
            for p, q in zip(g.coords[:-1], g.coords[1:]):
                for n in (p, q):
                    for i, small, o in ends[(round(n[0], 1), round(n[1], 1))]:
                        if i in on: continue
                        s = ((q[0] - p[0]) * (o[1] - n[1]) - (q[1] - p[1]) * (o[0] - n[0])) / math.dist(p, q) / max(math.dist(n, o), .1)
                        if abs(s) > .4: (left if s > 0 else right).append(Point(n).buffer(4.5 if small else 9.5))
            left, right = unary_union(left), unary_union(right); put = lambda kind, off, where: [L.append((kind, np.array(p.simplify(.05).coords))) for p in parts(where(g.offset_curve(off).intersection(BOARD.buffer(-.5)).difference(zebra)))]
            if bus:
                for e in (-PAIR, PAIR): put(YELLOW, w / 2 - BUS + e, lambda l: l.difference(left)); put(GAP, w / 2 - BUS + e, lambda l: l.intersection(left))
                lanes.append((g.offset_curve(w / 2 - BUS / 2).intersection(BOARD.buffer(-4)), unary_union([left, zebra])))
            if cyc:
                for off in (CYCLE, CYCLE - .37): put(BIKE, off - w / 2, lambda l: l.difference(right))
                for off in (CYCLE - .2, .42): put(BLOCK, off - w / 2, lambda l: l.intersection(right))
    row = LineString(POSTS[:2]); L += [(YELLOW, np.array(row.offset_curve(e).coords)) for e in (-PAIR, PAIR)]; L.append((KERB, np.array(KERBSIDE)))
    lanes.append((row.offset_curve(1.5), Point(0, 0)))
    # where the street grows narrower after that first stretch the line runs on into the next one
    for w in (LineString(g.coords) for i, _, g in W if i in BUS_TOO):
        near = lambda p: math.dist(p, w.coords[-1]) < 7; tail = sorted((n for n, (k, a) in enumerate(L) if k == YELLOW and near(a[-1]) and LineString(a).length > 40 and w.buffer(8).contains(LineString(a))), key=lambda n: L[n][1][-1][0]); head = sorted((tuple(b[0]) for k, b in L if k == YELLOW and near(b[0])), key=lambda p: p[0])
        for n, to in zip(tail, head): g = LineString(L[n][1]); L[n] = (YELLOW, np.array(list(substring(g, 0, g.length - 14).coords) + [to]))
    # arrows and words: buses drive against the direction of the way, so along the reversed line. After each opening, then every 150 m
    for line, shut in lanes:
        for l in parts(line):
            l = l.reverse(); free = parts(l.difference(shut.buffer(2)))
            for s in free:
                spot = [s.project(Point(p)) for p in SEEN if s.distance(Point(p)) < 2.5]
                if not spot and s.length > 34: spot = [16.]
                while spot and s.length - spot[-1] > 170: spot.append(spot[-1] + 150)
                for d in spot:
                    p, q = s.interpolate(max(d - 1, 0)), s.interpolate(min(d + 1, s.length)); h = math.atan2(q.y - p.y, q.x - p.x); c = s.interpolate(d)
                    if all(math.dist((c.x, c.y), o[:2]) > 40 for o in arrows): arrows.append((c.x, c.y, h))
                    r = s.interpolate(min(d + 6, s.length))
                    if s.length > d + 11 and all(math.dist((r.x, r.y), o[:2]) > 110 for o in words): words.append((r.x, r.y, h))
    return L, arrows, words, lanes

def zigzags(stops, lanes):
    """Along the kerb at the stops of the bus lane, 1.4 m wide, 24 m long"""
    out = []
    for s in stops:
        p = Point(s[3], s[4]); l = min((q for g, _ in lanes for q in parts(g)), key=lambda q: q.distance(p))
        if l.distance(p) > 7: continue
        d = l.project(p); a, b = l.interpolate(d - .5), l.interpolate(d + .5); side = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x)
        if side < 0 or d < 13 or l.length - d < 13: continue        # the stop of the other direction, or no room
        z = []
        for k in range(9):
            t = d - 12 + 3 * k; c, e = l.interpolate(t - .3), l.interpolate(t + .3); n = math.dist((c.x, c.y), (e.x, e.y)); o = 1.35 if k % 2 == 0 else -.05; z.append((l.interpolate(t).x - (e.y - c.y) / n * o, l.interpolate(t).y + (e.x - c.x) / n * o))
        out.append(z)
    return out

def main():
    B = read(f'{OUT}/streets.bin.gz'); J = json.load(open(f'{OUT}/streets.json')); S = json.load(open(f'{OUT}/gldani.json')); new, arrows, words, lanes = paint(S['cross']); zig = zigzags(S['stops'], lanes)
    # lines: the old paint of these lanes goes, the rest stays as it is
    xy = B['l_xy'].reshape(-1, 2) / 16. + (X0, Y0); near = unary_union([LineString(c) for k, c in new if k in (BIKE, BLOCK)]).buffer(.6); under = unary_union([LineString(c) for k, c in new if k in (YELLOW, GAP)]).buffer(PAIR + .15); gone = unary_union([FLAT, Polygon(PAVED).buffer(-.2)]); old, o = [], 0
    for k, n in zip(B['l_k'], B['l_n']):
        c = xy[o:o + n]; o += n
        if k in (YELLOW, GAP, BIKE, BLOCK) or k == SOLID and near.contains(LineString(c)) or k == DASH and under.intersection(LineString(c)).length > .8 * LineString(c).length or k == KERB and n == 2 and np.abs(c - KERBSIDE).max() < .1: continue
        if k == KERB: old += [(KERB, np.array(p.coords)) for p in parts(LineString(c).difference(gone))] if gone.intersects(LineString(c)) else [(KERB, c)]
        else: old.append((int(k), c))
    rows = old + new; q16 = lambda a: np.round((np.asarray(a, float).reshape(-1, 2) - (X0, Y0)) * 16).clip(0, 65535).astype('u2')
    B['l_k'] = np.array([k for k, _ in rows], 'u1'); B['l_n'] = np.array([len(c) for _, c in rows], 'u2'); B['l_xy'] = q16(np.concatenate([c for _, c in rows]))
    # one asphalt from kerb to kerb beside the row of posts, where the rules had left a strip of pavement between two streets
    for kind, ring in (('road', np.array(FLAT.exterior.coords)[:-1]), ('sidewalk', PAVED)):
        c = q16(ring); k = J['surf'].index(kind); all_ = B['s_xy'].reshape(-1, 2)
        if not any((all_[i:i + 4] == c).all() for i in range(len(all_) - 3)): B |= dict(s_c=np.append(B['s_c'], np.uint8(k)), s_r=np.append(B['s_r'], np.uint16(1)), s_rn=np.append(B['s_rn'], np.uint16(4)), s_xy=np.concatenate([B['s_xy'], c.reshape(-1)]))
    # posts
    post = J['furn'].index('bollard'); keep = B['f_k'] != post; (x, a), (w, b), step = POSTS; n = int(math.hypot(x - w, a - b) / step) + 1; t = np.arange(n) * step / math.hypot(x - w, a - b)
    B['f_xy'] = np.concatenate([B['f_xy'].reshape(-1, 2)[keep], q16(np.c_[x + (w - x) * t, a + (b - a) * t])]).reshape(-1)
    for k, v in (('f_k', post), ('f_a', 0), ('f_h', 0)): B[k] = np.concatenate([B[k][keep], np.full(n, v, B[k].dtype)])
    print('posts', int((~keep).sum()), '->', n, collections.Counter(LINES[k] for k, _ in new), 'arrows', len(arrows), 'words', len(words), 'zigzags', len(zig), 'bin', pack(f'{OUT}/streets.bin.gz', B))
    r1 = lambda v: [round(float(q), 2) for q in v]; J['lines'] = LINES; J['marks'] = dict(arrow=[r1(v) for v in arrows], bus=[r1(v) for v in words], zigzag=[[r1(p) for p in z] for z in zig])
    J['rule'] |= dict(bollards='where street photographs of June 2024 show them (KartaView)', lanes='bus and bicycle lanes: OpenStreetMap; paint after the same photographs, exact place of most arrows by rule, the word BUS added')
    json.dump(J, open(f'{OUT}/streets.json', 'w'), separators=(',', ':'), ensure_ascii=False)
if __name__ == '__main__': main()
