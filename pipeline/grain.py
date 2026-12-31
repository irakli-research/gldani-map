"""Grain of what is looked at from close by: asphalt, grass, soil, concrete, plaster, bark. Read from photographed materials of Poly Haven (CC0, polyhaven.com/license).
grain.py SRC: SRC holds NAME_d.jpg (colour) and NAME_n.jpg (normals, OpenGL) of 1024 pixels. Writes public/data/grain/N.webp, one grey picture for each material with four fields:
brightness against the mean of its surroundings, slope to the east, slope to the north, and how much greener than the mean. The colours themselves stay those of the map."""
import os, sys
import cv2, numpy as np

SRC, N = sys.argv[1], 1024; OUT = f'{os.path.dirname(os.path.abspath(__file__))}/../public/data/grain'
# name on Poly Haven, sigma of the surroundings in pixels, strength of the brightness, of the slope, of the green
SET = [('asphalt_02', 60, 1, 1, .4), ('leafy_grass', 90, 1.1, 1, 1), ('grass_path_3', 90, 1, 1, .5), ('granular_concrete', 80, 1.1, 1, .3), ('concrete_floor_02', 90, .9, 1, .3), ('tree_bark_03', 50, 1.2, 1, .2), ('pine_bark', 60, 1.1, 1, .3), ('forest_ground_04', 90, 1, 1, .4)]
def blur(a, s): return cv2.GaussianBlur(np.tile(a, (3, 3)), (0, 0), s)[N:2 * N, N:2 * N]  # the picture repeats, so its edges see the other side
def lin(a): a = a.astype('f4') / 255; return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); total = 0
    for i, (name, s, kb, ks, kg) in enumerate(SET):
        d, n = (cv2.imread(f'{SRC}/{name}_{c}.jpg') for c in 'dn'); assert d.shape == n.shape == (N, N, 3); c = lin(d); l = c @ np.array([.11, .59, .3], 'f4'); g = (c[..., 1] - c[..., 2]) / (l + .02); x, y = n[..., 2] / 127.5 - 1, n[..., 1] / 127.5 - 1
        if name == 'asphalt_02':  # its long cracks would show that the picture repeats: covered with asphalt from beside them
            m = cv2.dilate((blur(l, 3) < blur(l, 60) * .72).astype('u1'), np.ones((3, 3), 'u1')); m = cv2.dilate(cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), 'u1')), np.ones((23, 23), 'u1')); w = blur(m.astype('f4'), 4)
            for sh in (170, 330, 610):
                bad = np.roll(m, sh, 1); use = w * (1 - np.clip(blur(bad.astype('f4'), 4), 0, 1)); l, g, x, y = (a * (1 - use) + np.roll(a, sh, 1) * use for a in (l, g, x, y)); w = w * (1 - use) * (blur(((use < .5) & (m > 0)).astype('f4'), 2) > .02)
        r = np.clip(l / (blur(l, s) + 1e-3), 0, 4); r = 1 + (r - r.mean()) * kb; g = g - blur(g, s); f = [np.sqrt(np.clip(r, 0, 4)) / 2, .5 + .5 * (x - blur(x, s)) * ks, .5 + .5 * (y - blur(y, s)) * ks, .5 + g * kg * .5]
        a = np.vstack([np.hstack(f[:2]), np.hstack(f[2:])]); p = f'{OUT}/{i + 1}.webp'; cv2.imwrite(p, np.round(np.clip(a, 0, 1) * 255).astype('u1'), [cv2.IMWRITE_WEBP_QUALITY, 62]); total += os.path.getsize(p); print(i + 1, name, os.path.getsize(p), 'mean', f[0].mean().round(3), 'spread', f[0].std().round(3), (f[1].std()).round(3))
    print('bytes', total)
