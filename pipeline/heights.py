"""Floors and heights for every building, with provenance.

1 = counted floors in OpenStreetMap, 2 = estimated by matching footprint shape and satellite height, 3 = typical for its type.
The estimator is a nearest-neighbour match trained on buildings whose floors are known; its error is measured by leave-one-out.
"""
import pickle, re
import numpy as np
from shapely.geometry import Polygon
from shapely.strtree import STRtree
from common import *

def levels(t):
    m = re.match(r'\s*(\d+(\.\d+)?)', t.get('building:levels', '')); return float(m[1]) if m and float(m[1]) > 0 else None

def satellite():
    G = pickle.load(open(f'{RAW}/globfp.pkl', 'rb')); ps, hs = [], []
    for pts, prt, r in G:
        q = np.array(pts[:prt[1]] if len(prt) > 1 else pts)
        if len(q) < 4: continue
        p = Polygon(np.c_[to_board(q[:, 0], q[:, 1])]).buffer(0)
        if p.area > 4: ps.append(p); hs.append(r['Height'])
    return ps, np.array(hs)

def features(polys):
    ps, hs = satellite(); tree = STRtree(ps); F = []
    for p in polys:
        ov = hh = 0
        for i in tree.query(p):
            a = p.intersection(ps[i]).area
            if a > 0: ov += a; hh += a * hs[i]
        m = p.minimum_rotated_rectangle; c = np.array(m.exterior.coords) if m.geom_type == 'Polygon' else np.zeros((5, 2)); l = np.hypot(*np.diff(c, axis=0).T)
        L, W = max(l[0], l[1]), max(min(l[0], l[1]), .5)
        F.append((hh / ov if ov > .25 * p.area else np.nan, p.area, L, W, p.centroid.x, p.centroid.y))
    return np.array(F)

def design(F, big):
    h = np.where(np.isnan(F[:, 0]), np.nanmedian(F[:, 0]), F[:, 0])
    return np.c_[np.log(h) * 2.2, np.log(F[:, 1]) * .9, np.log(F[:, 2]) * .9, np.log(F[:, 3]) * 1.3, F[:, 4] / 1100, F[:, 5] / 1100, big * 3.0]

def knn(Xt, yt, X, k=5, skip=False):
    out = np.empty(len(X))
    for i, x in enumerate(X):
        d = np.sqrt(((Xt - x) ** 2).sum(1)); j = np.argsort(d)[skip:k + skip]; w = 1 / (d[j] + .15)
        o = np.argsort(yt[j]); cw = np.cumsum(w[o]); out[i] = yt[j][o][np.searchsorted(cw, cw[-1] / 2)]
    return out

def estimate(tags, polys):
    F = features(polys); lv = np.array([levels(t) or np.nan for t in tags]); big = np.array([t['building'] in ('apartments', 'residential') and p.area > 150 for t, p in zip(tags, polys)], float)
    known = ~np.isnan(lv) & (lv < 30); X = design(F, big); cv = knn(X[known], lv[known], X[known], skip=True); e = cv - lv[known]; b = big[known] > 0
    st = dict(known=int(known.sum()), blocks_mae=float(np.abs(e[b]).mean()), blocks_within1=float((np.abs(e[b]) <= 1).mean()), low_mae=float(np.abs(e[~b]).mean()), low_within1=float((np.abs(e[~b]) <= 1).mean()))
    est = np.full(len(X), np.nan); est[~known] = knn(X[known], lv[known], X[~known]); return lv, est, F, st
