"""Shores of the Big Lake: open grass and reeds without trees, as those who live there say and the picture of October 2025 shows. Only the private place on the eastern shore has conifers.
What reads crowns from pictures or canopy heights takes the reeds and the dark wet grass for trees; yards.py takes everything within SHORE away and puts CONIFERS there instead."""
import numpy as np, shapely
from shapely.geometry import Polygon

# up to the canal road in the west, the gardens and works in the north, the first houses in the south and the walk of the private place in the east
SHORE = [(-480, 1600), (-485, 1770), (-484, 1850), (-440, 1950), (-385, 2010), (-325, 2052), (-300, 2050), (-296, 2014), (-196, 2016), (-190, 2044), (-60, 2044), (-55, 1995), (-52, 1950), (0, 1950), (2, 1990), (72, 1990), (75, 2002), (188, 2002), (192, 1997), (270, 1994), (270, 1955), (318, 1930), (318, 1893), (392, 1893), (392, 1808), (440, 1812), (440, 1885), (596, 1868), (602, 1812), (556, 1808), (560, 1700), (607, 1706), (607, 1672), (648, 1632),
         (658, 1613), (645, 1572), (678, 1569), (678, 1548), (640, 1540), (638, 1504), (600, 1498), (622, 1480), (616, 1450), (580, 1436), (562, 1398), (514, 1356), (480, 1338), (436, 1331), (415, 1326), (396, 1320), (344, 1314), (300, 1322), (262, 1325), (240, 1338), (150, 1352), (30, 1370), (-8, 1384), (-25, 1392), (-66, 1406), (-82, 1426), (-190, 1492), (-240, 1530), (-330, 1543), (-400, 1580)]
AREA = Polygon(SHORE)
def bare(P, more=0): return shapely.contains_xy(AREA.buffer(more) if more else AREA, P[:, 0], P[:, 1])

# hedges of slender conifers round the terrace: from, to, how many, height; then single ones by the paths: x, y, height. Places from the picture, heights are assumed
HEDGES = [((568.7, 1618.3), (586.7, 1629.6), 14, 8), ((591.7, 1625.8), (602.5, 1608.3), 12, 8), ((585.8, 1594), (603.3, 1602.5), 12, 8), ((576.4, 1597.4), (582.6, 1584.6), 5, 7),
          ((636.5, 1578), (653.5, 1611), 15, 7), ((643, 1567), (674, 1565.5), 11, 7)]  # the last two beside the pool
ALONE = [(593.5, 1555, 9), (595, 1556.8, 9.5), (597.4, 1558.6, 9), (599, 1561.8, 9.5), (600.4, 1565.8, 10), (604, 1577.5, 8), (607.4, 1576.6, 8.5), (616.7, 1611.7, 9), (618, 1616.8, 8.5),
         (604, 1474, 9), (602, 1466.5, 9), (600, 1468.2, 9), (598.4, 1465.4, 9), (596, 1478, 8), (592.2, 1468, 8.5), (612, 1454.5, 10), (607.4, 1452, 10), (604.4, 1456, 10), (602, 1454.4, 10), (600, 1449, 11), (592.4, 1455, 9), (593, 1442.6, 11), (589, 1442.4, 11)]
def conifers(share, up, kind):
    u = np.random.default_rng(23); L = [(x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1), h) for (x0, y0), (x1, y1), n, h in HEDGES for i in range(n)] + ALONE
    return np.array([(x, y, kind, h * s / up, h * s * share / 1.22 * (.95 + .2 * w)) for (x, y, h), (s, w) in zip(L, np.c_[u.uniform(.86, 1.1, len(L)), u.random(len(L))])])
