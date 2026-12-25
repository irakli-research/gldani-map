"""Buildings with a model of their own (src/world/own.js): where they stand and the footprint the rest of the map sees.
A form without a SHAPE here keeps its footprint from OpenStreetMap. z: height of the model's zero, for models that span uneven ground."""
import math

# osm way -> form, middle of the front (board metres), turn of the front, height, floors, year
# Finished blocks that the height data is too old for: floors as their developer gives them
BUILT = {1247791909: 12, 1343570509: 11}
SPAN = dict(x=-6.0, y=-384.2, a=0.0, z=59.8)                                    # the building that crosses both avenues: three parts, one set of axes (src/bridge/form.js)
OWN = {1344868311: dict(form='aframe', x=855.9, y=779.4, a=-.1466, h=9.0, floors=2, year=2026),
       187776667: dict(SPAN, form='dkd', h=18.8, floors=3, src=7, name=['დკდ-ბრიჯი', 'DKD-Bridge']), 187776659: dict(SPAN, form='dkdwest', h=18.8, floors=3, src=7, name=['დკდ-ბრიჯი', 'DKD-Bridge']),
       1343570518: dict(form='shell', x=650.0, y=1015.95, a=.0091, z=98.7, h=7.0, floors=2, src=6),  # two bare storeys, unfinished, lived in: described by a resident
       1154861741: dict(SPAN, form='dkdramp', h=9.4, floors=1, src=7, name=['დკდ-ბრიჯის პანდუსი', 'DKD-Bridge ramp'])}
# What people who know a building say, over what was estimated for it; None takes a value away
TOLD = {1343570518: dict(floors_c='told', people=None)}
SHAPE = {'aframe': [(-6.1, 0), (6.1, 0), (6.1, 1), (8.7, 1), (8.7, 7), (6.1, 7), (6.1, 9), (-6.1, 9)]}
CLEAR = {'aframe': [(-10.5, -16), (14, -16), (12.5, 13), (-9, 13)]}            # kept free of trees and shrubs

def place(m, ring): c, s = math.cos(m['a']), math.sin(m['a']); return [(m['x'] + u * c - v * s, m['y'] + u * s + v * c) for u, v in ring]
def footprint(m): return place(m, SHAPE[m['form']])
def clear(m): return place(m, CLEAR[m['form']]) if m['form'] in CLEAR else None
# Ways through under the building that crosses the avenues (board metres): there the streets go on
OPENINGS = [(-17.0, -391.0, 6.4, -357.0), (-130.3, -386.0, -100.3, -357.0)]
def told(way, e): return {k: v for k, v in {**e, **TOLD.get(way, {})}.items() if v is not None}
def entry(m): return {k: m[k] for k in ('form', 'x', 'y', 'a', 'z', 'year') if k in m}
