"""Rainfall frequency for Tbilisi: GEV fitted with L-moments to annual maximum daily rain, gauge GG000037545. Prints the constants used in src/sim/storm.js."""
import collections, csv, math, os
import numpy as np
D = collections.defaultdict(dict)
for r in csv.reader(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'raw', 'ghcn_tbilisi.csv'))):
    if r[2] == 'PRCP' and (len(r) < 6 or r[5] == ''): D[int(r[1][:4])][r[1][4:]] = int(r[3]) / 10
x = np.sort([max(D[y].values()) for y in D if len(D[y]) >= 330]); n = len(x); i = np.arange(1, n + 1)
b0, b1, b2 = x.mean(), ((i - 1) / (n - 1) * x).mean(), ((i - 1) * (i - 2) / ((n - 1) * (n - 2)) * x).mean(); l2, l3 = 2 * b1 - b0, 6 * b2 - 6 * b1 + b0
c = 2 / (3 + l3 / l2) - math.log(2) / math.log(3); k = 7.859 * c + 2.9554 * c * c; a = l2 * k / ((1 - 2 ** -k) * math.gamma(1 + k)); loc = b0 - a * (1 - math.gamma(1 + k)) / k
print(f'{n} complete years; GEV loc {loc:.3f} scale {a:.3f} shape {k:.3f}')
for T in (2, 5, 10, 25, 50, 100, 300): print(f'{T:4d} years: {loc + a / k * (1 - (-math.log(1 - 1 / T)) ** k):6.1f} mm a day')
