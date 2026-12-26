"""Cuts the typefaces down to the letters the map uses: python fonts.py GoogleSans.ttf GoogleSansFlex.ttf  (needs fonttools and brotli)

Both come from https://github.com/google/fonts (ofl/googlesans, ofl/googlesansflex) under the SIL Open Font License, see public/fonts/OFL.txt.
"""
import io, os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'fonts'); span = lambda *r: [c for a, b in r for c in range(a, b + 1)]

def make(src, out, letters, axes, features):
    f = TTFont(src); o = subset.Options(); o.layout_features = features; o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]; o.hinting = False; o.notdef_outline = True
    s = subset.Subsetter(o); s.populate(unicodes=letters); s.subset(f); b = io.BytesIO(); f.save(b); b.seek(0)
    f = instancer.instantiateVariableFont(TTFont(b), axes); f.flavor = 'woff2'; f.save(os.path.join(OUT, out)); print(out, os.path.getsize(os.path.join(OUT, out)), len(f.getBestCmap()), 'letters')

sans, flex = sys.argv[1:3]
LATIN = span((0x20, 0x7e), (0xa0, 0xff), (0x2010, 0x2027), (0x2030, 0x203a), (0x2080, 0x2089), (0x2190, 0x2193)) + [0x131, 0x152, 0x153, 0x202f, 0x2009, 0x20ac, 0x20be, 0x2116, 0x2122, 0x2212, 0x2248, 0x2264, 0x2265, 0x2713]
make(sans, 'sans-ka.woff2', span((0x10d0, 0x10ff), (0x1c90, 0x1cbf)), dict(GRAD=0, opsz=18), ['kern', 'mark', 'mkmk', 'ccmp', 'locl'])
make(sans, 'sans.woff2', LATIN, dict(GRAD=0, opsz=18), ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'tnum', 'lnum', 'case', 'calt', 'frac', 'sups', 'subs'])
make(flex, 'figures.woff2', span((0x20, 0x7e)) + [0xa0, 0xb0, 0xb1, 0xb2, 0xd7, 0x2009, 0x2013, 0x202f, 0x2212, 0x2248, 0x20be], dict(ROND=0, slnt=0, wdth=100, opsz=72, wght=(200, 400)), ['kern', 'tnum', 'lnum', 'case'])
