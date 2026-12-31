"""Turns the rendered portrait into a painting: flat strokes that follow the shapes (generalised Kuwahara filter along the local direction), drawn outlines, a wash of colour behind. Two pictures, so that the box can move them apart: OUT.webp and OUT-wash.webp. python paint.py IN.png OUT"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as at, sobel
im = np.asarray(Image.open(sys.argv[1]).convert('RGBA'), float) / 255; A = im[..., 3]; H, W = A.shape; rng = np.random.default_rng(7)
def noise(s, seed):
    r = np.random.default_rng(seed).random((H, W)); n = G(r, s); return (n - n.min()) / (n.max() - n.min())
hold = np.maximum(G(A, 12), 1e-3)[..., None]; C = im[..., :3] * A[..., None] + (G(im[..., :3] * A[..., None], (12, 12, 0)) / hold) * (1 - A[..., None])
def strokes(C, R, sharp, soft):
    L = C @ [.3, .59, .11]; gx, gy = sobel(G(L, 1.2), 1), sobel(G(L, 1.2), 0); E, F, K = G(gx * gx, soft), G(gx * gy, soft), G(gy * gy, soft); th = .5 * np.arctan2(2 * F, E - K) + np.pi / 2; an = np.sqrt((E - K) ** 2 + 4 * F * F) / (E + K + 1e-7); long, short = R * (1 + 1.3 * an), R / (1 + .9 * an)
    c, s = np.cos(th), np.sin(th); Y, X = np.mgrid[0:H, 0:W].astype(float); N = 8; M = np.zeros((N, H, W, 3)); Q = np.zeros((N, H, W)); D = np.zeros(N)
    for i in range(N):
        for rad in (.3, .62, .95):
            for da in (-.26, .0, .26):
                a = i * 2 * np.pi / N + da; u, v = np.cos(a) * rad * long, np.sin(a) * rad * short; p = [Y + u * s + v * c, X + u * c - v * s]; w = np.exp(-rad * rad * 1.2); D[i] += w
                P = np.stack([at(C[..., k], p, order=1, mode='nearest') for k in range(3)], -1); M[i] += P * w; Q[i] += (P * P).sum(-1) * w
    M /= D[:, None, None, None]; var = np.maximum(Q / D[:, None, None] - (M * M).sum(-1), 0); w = 1 / (1 + (var * 255) ** (sharp / 2)); return (M * w[..., None]).sum(0) / w.sum(0)[..., None]
P = strokes(C, 10, 8, 6); fine = strokes(C, 3.5, 8, 3)
# the face keeps finer strokes round eyes and lips, where there is most detail
L = C @ [.3, .59, .11]; det = G(np.hypot(sobel(L, 0), sobel(L, 1)), 9); det = np.clip((det / np.percentile(det, 93) - .35) / .6, 0, 1)[..., None]; P = P * (1 - det) + fine * det
P = P + .55 * (P - G(P, (14, 14, 0))); lum = P @ [.3, .59, .11]; P = lum[..., None] + (P - lum[..., None]) * 1.28
line = G(L, 1.1) - G(L, 2.4) * .98; line = np.clip(-(line - .002) * 34, 0, 1) * np.clip(noise(5, 3) * 2 - .25, .25, 1); P = P * (1 - .5 * line[..., None]) + np.array([.10, .05, .07]) * .5 * line[..., None]
P *= 1 + (noise(1.1, 5)[..., None] - .5) * .1
# a wash of teal and copper behind, laid with a wide brush
Y, X = np.mgrid[0:H, 0:W] / float(W); n1, n2 = noise(60, 11), noise(14, 12); st = at(noise(3, 13), [(Y * W * .25 + X * W * .97) % H, (X * W * .06 + Y * W * .02) % W], order=1); st = (st - st.min()) / np.ptp(st)
r = np.hypot(X - .52, (Y - .5) * .84); wash = np.clip((.5 - r + (n1 - .5) * .42 + (st - .5) * .3) * 5, 0, 1) * (.62 + .3 * n2); tone = np.clip((X - .5 + (n1 - .5) * .9) * 1.6 + .5, 0, 1)[..., None]; B = np.array([.05, .36, .38]) * (1 - tone) + np.array([.62, .26, .12]) * tone; B = B * (.75 + .6 * st[..., None])
edge = np.clip(G(A, 1.5) * 1.15 - .08, 0, 1); low = np.clip((1.19 - Y + (n2 - .5) * .16 + (st - .5) * .1) * 6, 0, 1); wide = np.clip(np.minimum(X, 1 - X) * 9, 0, 1) * np.clip(Y * 9, 0, 1)
def save(rgb, a, path): Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255).round().astype('uint8')).resize((640, round(640 * H / W)), Image.LANCZOS).save(path, quality=84, method=6); print(path)
save(P, edge * low, sys.argv[2] + '.webp'); save(B, wash * low * wide, sys.argv[2] + '-wash.webp')
