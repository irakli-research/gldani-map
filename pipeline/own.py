"""Writes the buildings of models.py that keep their footprint into the packed data, so that a new model needs no full rebuild (build.py does the same)."""
import gzip, json, sys
from pathlib import Path
import numpy as np
from common import pack
from models import OWN, SHAPE, TOLD, entry, told

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent.parent / 'public/data')

b = gzip.open(OUT / 'gldani.bin.gz').read(); n = int.from_bytes(b[:4], 'little')
G = {k: np.frombuffer(b, '<' + t, ln, 4 + n + off).copy() for k, t, off, ln in json.loads(b[4:4 + n])}; S = json.loads((OUT / 'gldani.json').read_text())
for way, m in OWN.items():
    if m['form'] in SHAPE: continue
    i = int(np.flatnonzero(G['b_osm'] == way)[0]); G['b_roof'][i] = 4; G['b_top'][i] = round((m['z'] + m['h']) * 10); G['b_floors'][i] = m['floors']; G['b_src'][i] = m.get('src', 4)
    S['models'][str(i)] = entry(m)
    if 'name' in m: S['bname'][str(i)] = m['name']
    print(way, i, m['form'])
B = json.loads((OUT / 'blocks.json').read_text())
for way in TOLD: i = str(int(np.flatnonzero(G['b_osm'] == way)[0])); B['b'][i] = told(way, B['b'].get(i, {}))
(OUT / 'blocks.json').write_text(json.dumps(B, ensure_ascii=False, separators=(',', ':')))
pack(OUT / 'gldani.bin.gz', G); (OUT / 'gldani.json').write_text(json.dumps(S, ensure_ascii=False, separators=(',', ':')))
