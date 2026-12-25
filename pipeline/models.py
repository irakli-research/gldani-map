"""Buildings with a model of their own (src/world/own.js): where they stand and the footprint the rest of the map sees."""
import math

# osm way -> form, middle of the front (board metres), turn of the front, height, floors, year
# Finished blocks that the height data is too old for: floors as their developer gives them
BUILT = {1247791909: 12, 1343570509: 11}
OWN = {1344868311: dict(form='aframe', x=855.9, y=779.4, a=-.1466, h=9.0, floors=2, year=2026, name=['A-ფორმის ხის სახლი', 'Wooden A-frame house'])}
SHAPE = {'aframe': [(-6.1, 0), (6.1, 0), (6.1, 1), (8.7, 1), (8.7, 7), (6.1, 7), (6.1, 9), (-6.1, 9)]}
CLEAR = {'aframe': [(-10.5, -16), (14, -16), (12.5, 13), (-9, 13)]}            # kept free of trees and shrubs

def place(m, ring): c, s = math.cos(m['a']), math.sin(m['a']); return [(m['x'] + u * c - v * s, m['y'] + u * s + v * c) for u, v in ring]
def footprint(m): return place(m, SHAPE[m['form']])
def clear(m): return place(m, CLEAR[m['form']])
