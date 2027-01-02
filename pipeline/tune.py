"""Builds src/inside/tune.js: when the strings sound in public/data/song.mp3 and how open the singer's mouth is, for the man with the guitar.

    ffmpeg -i public/data/song.mp3 -ac 1 -ar 22050 -f f32le /tmp/song.raw && python3 -I pipeline/tune.py /tmp/song.raw src/inside/tune.js
The pulse is followed through the whole song, as it is played by hand and not to a click. The voice is what moves between the strings: partials that neither hold their pitch nor strike at once.
"""
import sys
import numpy as np
from scipy.ndimage import gaussian_filter1d, median_filter
from scipy.signal import stft

SUNG = [(20.5, 82.3), (103.3, 182.)]                                                          # seconds with a voice; before, between and after the strings are alone
SR, PULSE = 22050, .2268                                                                      # seconds from string to string, found from the whole song
x = np.fromfile(sys.argv[1], 'f4'); LEN = len(x) / SR

# the pulse: the chain of moments that lie about PULSE apart and on the strongest attacks
H = 256; f, t, Z = stft(x, SR, nperseg=2048, noverlap=2048 - H); M = np.abs(Z); w = (f > 60) & (f < 7000); o = np.log1p(200 * np.maximum(M[w][:, 2:] - M[w][:, :-2], 0)).sum(0); o = np.maximum(o - gaussian_filter1d(o, 40), 0); o = gaussian_filter1d(o / o.std(), 1.5); t = t[1:-1]; hop = H / SR
T = PULSE / hop; d = np.arange(int(T * .9), int(T * 1.1) + 2); pen = -900 * np.log(d / T) ** 2; C, P = np.zeros(len(o)), np.full(len(o), -1)
for i in range(len(o)):
    j = i - d; v = np.where(j >= 0, C[np.maximum(j, 0)] + pen, -1e9); k = v.argmax(); C[i] = o[i] + max(v[k], 0)
    if v[k] > 0: P[i] = j[k]
end = len(o) - int(4 / hop); i = end + int(C[end:].argmax()); B = []
while i >= 0: B.append(t[i]); i = P[i]
B = np.array(B[::-1]); first = B[0] % PULSE; n = int(round((B[0] - first) / PULSE)); B = np.concatenate([first + np.arange(n) * PULSE, B]); B = np.append(B, np.arange(B[-1] + PULSE, LEN, PULSE)); B = gaussian_filter1d(B - np.arange(len(B)) * PULSE, 3) + np.arange(len(B)) * PULSE
q = np.round(B[::4] * 100).astype(int)                                                        # every fourth is kept, in hundredths of a second

# the voice, ten times a second, 0 to 9
H = 512; f, t, Z = stft(x, SR, nperseg=2048, noverlap=2048 - H); L = np.abs(Z)[(f > 330) & (f < 3500)]; steady = median_filter(L, size=(1, int(.9 * SR / H) | 1)); struck = median_filter(L, size=(17, 1)); v = gaussian_filter1d((np.maximum(L - 1.6 * steady, 0) * (L > 1.5 * struck)).sum(0), 1.2); u = np.arange(0, LEN, .1); v = np.interp(u, t, v)
phrase = gaussian_filter1d(v, 5); v = np.where((phrase > .038) & np.any([(u > a) & (u < b) for a, b in SUNG], 0), np.clip((v - .025) / .26, 0, 1) ** .6, 0); loud = gaussian_filter1d(v, 35)
print(len(B), 'pulses', len(v), 'tenths; sings', round(float((v > .1).mean()), 2), 'loudest', [round(float(a)) for a in u[np.flatnonzero(np.diff((loud > .38).astype(int)))]])
open(sys.argv[2], 'w').write(f"""// What is heard in public/data/song.mp3, written by pipeline/tune.py: its length, the moment of every fourth string (hundredths of a second), and ten times a second how open the singer's mouth is (0 to 9).
export const LONG = {LEN:.2f};
export const PULSES = [{','.join(map(str, q))}];
export const VOICE = '{''.join(str(int(round(a * 9))) for a in v)}';
""")
