"""Pictures at half their size for phones and tablets, in public/data/half/. Run it after a picture in public/data/ has changed.

    python3 pipeline/half.py

Alpha is not transparency in these pictures but says what a spot is made of, so colour and alpha are made smaller one by one
and the colours under alpha 0 are kept.
"""
import glob
import os

from PIL import Image

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
os.makedirs(os.path.join(HERE, 'half'), exist_ok=True)
for path in sorted(glob.glob(os.path.join(HERE, '*.webp'))):
    im = Image.open(path)
    size = (im.width // 2, im.height // 2)
    half = Image.merge(im.mode, [c.resize(size, Image.BOX) for c in im.split()])
    half.save(os.path.join(HERE, 'half', os.path.basename(path)), quality=84, method=6, exact=True)
