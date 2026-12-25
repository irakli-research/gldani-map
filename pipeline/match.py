"""Moves a route line that was drawn roughly along the streets onto the road lines of OpenStreetMap."""
import heapq, math
import numpy as np
from shapely.geometry import LineString, Point

CARS = 'trunk primary secondary tertiary residential unclassified living_street primary_link secondary_link tertiary_link trunk_link service'.split()

def graph(ways):
    """ways: [(points, tags)] in board metres. Returns node positions and directed edges."""
    at, pos, adj = {}, [], []
    def node(p):
        k = (round(p[0], 1), round(p[1], 1))
        if k not in at: at[k] = len(pos); pos.append((float(p[0]), float(p[1]))); adj.append([])
        return at[k]
    for c, t in ways:
        both = t.get('oneway') != 'yes' or 'opposite_lane' in (t.get('busway:left'), t.get('busway')) or t.get('lanes:backward', '0') != '0' or t.get('oneway:bus') == 'no' or t.get('oneway:psv') == 'no'
        for a, b in zip(c, c[1:]):
            i, j, L = node(a), node(b), math.dist(a, b)
            adj[i].append((j, L))
            if both and t.get('junction') != 'roundabout': adj[j].append((i, L))
    return np.array(pos), adj

def follow(line, G, off=7., step=350.):
    """The way through the graph that stays closest to `line`, or None when nothing fits. Every few hundred metres it may pass
    any road near the line, so a wrong carriageway at one spot does not decide the rest."""
    pos, adj = G; g = LineString(line); near = {}; ends = lambda s: 40 if s in (0, g.length) else 4
    def pull(i):
        if i not in near: near[i] = g.distance(Point(pos[i]))
        return near[i]
    def gate(s):
        p = g.interpolate(s); d = np.hypot(*(pos - (p.x, p.y)).T); k = np.nonzero(d < 60 + (s in (0, g.length)) * 60)[0]; return {int(i): ends(s) * (d[i] / off) ** 2 for i in k}
    cuts = np.linspace(0, g.length, max(2, round(g.length / step) + 1)); cost, legs = gate(0), []
    for s in cuts[1:]:
        goal = gate(s); best, prev, q = dict(cost), {}, [(c, i) for i, c in cost.items()]; heapq.heapify(q)
        while q:
            c, i = heapq.heappop(q)
            if c > best[i]: continue
            for j, L in adj[i]:
                e = (pull(i) + pull(j)) / 2
                if e > 60: continue
                n = c + L * (1 + (e / off) ** 2)
                if n < best.get(j, 1e18): best[j] = n; prev[j] = i; heapq.heappush(q, (n, j))
        cost = {i: best[i] + c for i, c in goal.items() if i in best}; legs.append(prev)
        if not cost: return None
    out = [min(cost, key=cost.get)]
    for prev in legs[::-1]:
        while out[-1] in prev: out.append(prev[out[-1]])
    out = out[::-1]; i = 1                                          # drop there-and-back spurs
    while i + 1 < len(out):
        if out[i - 1] == out[i + 1]: del out[i:i + 2]; i = max(i - 1, 1)
        else: i += 1
    road = [tuple(pos[k]) for k in out]; h = LineString(road); far = [h.distance(Point(p)) > 14 for p in line]   # a turning loop off the roads stays as drawn
    a = far.index(False) if False in far else 0; b = far[::-1].index(False) if False in far else 0
    return [tuple(p) for p in line[:a]] + road + [tuple(p) for p in line[len(line) - b:]]
