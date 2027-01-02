"""Builds public/data/sport.json: pitches and courts between the blocks, each as a rectangle in board coordinates with the kind of surface it has.
Outlines and, where recorded, the sport come from OpenStreetMap. The surface was looked up one by one on satellite pictures of several years.
Rectangles without an OpenStreetMap number are newer than its data and were placed by eye."""
import json, os
import numpy as np
from shapely.geometry import Polygon
from common import HERE, line, load

# ---- what each one is made of
KIND = {
    'court': [583737285, 1342983058, 1343594539, 1204729044, 1342982666, 1066991205],          # blue field, red keys, red border
    'duo': [1343570407],                                                          # two blues, no lines
    'cream': [1293005801],                                                        # pale yellow with a pinkish centre
    'rubber': [583737281, 583735174, 1241987469, 583735169],                      # orange centre, green border
    'clay': [587863877],                                                          # tennis
    'hard': [1343856477, 1075028635, 1075028648, 1343570418, 74156617],  # pale concrete
    'lime': [79812496, 583737292, 583737293, 1342983180, 74166225, 1342982921, 184910618, 182670667, 1342982694, 1204729047],
    'dark': [1342983201, 583737291, 583737282, 587860123, 1344782662, 58421232, 58421233, 1343570514, 583737290, 583737287, 291903386, 74166219, 583737289, 583735172, 583735171, 587862708, 1342982932, 1344778951, 1254690043, 188511477, 1343570500, 182668243, 151984064],
    'pale': [587716969, 1344887173, 188462636],                                   # worn grass
    'lawn': [58421231],                                                           # a full field of natural grass
}
KIND['lime'].remove(1204729047); KIND['dark'].append(1204729047)
GREEN = [1342983196, 583737279, 1073373816, 1243550652, 1342262616, 1348718726, 583737295, 583737294, 291892392, 79860180, 79860281, 184340087, 291902975, 1213880796, 1213880797, 1342982924, 79860282, 575065923, 583735170, 1342982913, 1344778984, 587862707, 1342982937, 1213880795, 583735178, 184912534, 1342982866, 1342982857, 187417650, 1343585617, 174968657, 79812497, 182674388, 587861326, 587861329, 79812494, 1342982762, 79812495]
ODD = {'loop': 1343594183, 'skate': [1066991203, 1066991204], 'play': 1204729048, 'tables': 1302815224, 'run': 1035827630, 'worn': 574426532, 'paved': 1343570516}
GONE = [583737296, 1344778980]  # built over by the larger fields below
kind = {i: k for k, v in KIND.items() for i in v} | {i: 'green' for i in GREEN}
odd = {i: k for k, v in ODD.items() for i in (v if isinstance(v, list) else [v])}

LINES = {1073373816, 1348718726, 583737290, 291902975, 1213880796, 1213880797, 583735170, 1213880795, 1342982857, 587861326, 1342982762}  # white lines are seen from above
FIELD = {58421231, 58421232, 58421233, 79812496, 1343570514, 583737292}         # marked like a football field, with boxes
HOOPS = {583735178, 1254690043, 587861329, 79812497, 79812495, 1293005801, 1075028635, 1075028648}  # basketball is named in the data
STRIPES = {79812496}
DIM = {1293005801, 587716969, 1344887173, 188462636, 58421231, 74156617, 1343856477, 1343570418, 1075028635, 1066991205}  # no floodlights
OPEN = {58421231, 58421232, 79812496, 58421233, 587716969, 1344887173, 188462636}  # no tall fence
BARE = {1066991205}  # neither fence nor seats of ours: aerial photographs show what stands round it, see src/rows/gparkwest.js

# ---- newer than the map data: x, y, turn of the long side in degrees, length, width
NEW = [
    ('lime', -448.5, -1191.5, -3, 56, 38.5, 'fsm'), ('dark', 752, -25, -1.5, 53, 35, 'fm'), ('hard', 716, -24, 88.5, 36.5, 14.6, ''), ('court', 362, -433, 90, 23.8, 14.5, ''),
    ('dark', -193, 890.5, 80, 30, 13.5, 'lm'), ('half', -198, 870.5, 170, 13.5, 7.5, ''), ('sand', -196.5, 951, 90, 23.8, 15.8, ''),
    ('green', -225.9, 1372.2, 16.4, 24.5, 14.4, ''),  # on the grass between the northern houses, October 2025
    ('dark', 400, -728.4, 90, 29, 14.6, 'm'),  # I, beside the square of blocks 19 and 19ა, October 2025
    ('hard', -920.95, 432.6, -79.1, 27, 12, 'b'),  # before school no. 6, after a photograph of it
]


def rect(ring):
    p = np.array(Polygon(ring).minimum_rotated_rectangle.exterior.coords)[:4]; c = p.mean(0); u, v = p[1] - p[0], p[2] - p[1]
    if np.hypot(*u) < np.hypot(*v): u, v = v, u
    a = np.degrees(np.arctan2(u[1], u[0])); a = (a + 90) % 180 - 90
    return [round(float(q), 2) for q in (*c, a, np.hypot(*u), np.hypot(*v))]


raw = {e['id']: e for e in load('all')['elements'] if 'geometry' in e}; out = []
for i, k in kind.items():
    f = ''.join(c for c, s in (('l', LINES), ('f', FIELD), ('b', HOOPS), ('s', STRIPES), ('o', OPEN | BARE), ('n', BARE)) if i in s) + ('m' if i not in DIM and k in ('lime', 'dark', 'green', 'rubber') else ''); out.append([i, k, *rect(line(raw[i]['geometry'])), f])
out += [[0, k, x, y, a, L, W, f] for k, x, y, a, L, W, f in NEW]
out = [r for r in out if r[2] > -1000]  # two lie past the edge of the detailed ground, see inside() in src/world/ground.js
for r in out:  # one stands across that edge: its west end is drawn 3.5 m shorter
    if r[0] == 583737282: r[2] = round(r[2] + 1.7, 2); r[3] = round(r[3] + 0.42, 2); r[5] = round(r[5] - 3.5, 2)
def mid(i): b = Polygon(line(raw[i]['geometry'])).bounds; return [round((b[0] + b[2]) / 2, 1), round((b[1] + b[3]) / 2, 1)]  # middle of the box round the outline
json.dump({'rects': out, 'odd': [[i, k, *mid(i)] for i, k in odd.items()], 'gone': [[i, *mid(i)] for i in GONE]}, open(os.path.join(HERE, '..', 'public', 'data', 'sport.json'), 'w'), separators=(',', ':'))
print(len(out), 'rectangles', len(odd), 'others')
