"""Puts a recorded voice into the guided tour (src/tour). The tour is read as text until this has been run for a language.

    python3 pipeline/voice.py lines ka            the lines to read out, each with the name its recording must have
    python3 pipeline/voice.py join  ka FOLDER     public/tour/ka-chapter.mp3 and public/data/tour-ka.json

FOLDER holds one recording for each line, named chapter.beat.line with any ending ffmpeg can read, such as a.field.0.m4a. Quiet at both ends is cut
off and all lines are brought to the same loudness. Afterwards add the language to VOICED in src/tour/script.js.
"""
import array, json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RATE = 24000                          # samples a second of the finished sound
FIRST, LINE, BEAT = 0.25, 0.42, 0.75  # seconds of quiet before the first line, after a line and after a beat


def script(lang):
    """[(chapter, beat, [line])] in the order of the tour"""
    code = "import('./src/tour/script.js').then(({SCRIPT,shown})=>console.log(JSON.stringify(Object.entries(SCRIPT).map(([c,B])=>[c,Object.entries(B).map(([b,t])=>[b,t.%s.map(shown)])]))))" % lang
    return json.loads(subprocess.run(['node', '-e', code], cwd=ROOT, capture_output=True, text=True, check=True).stdout)


def pcm(file):
    """A recording without the quiet round it, at an even loudness"""
    cut = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04'; f = f'aresample={RATE},{cut},areverse,{cut},areverse,loudnorm=I=-17:TP=-2:LRA=9,aresample={RATE}'
    a = array.array('h'); a.frombytes(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(file), '-af', f, '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout); return a


def join(lang, folder):
    """One file of sound for each chapter, and a table of when each of its lines begins and ends"""
    S = script(lang); F = {p.stem: p for p in Path(folder).iterdir()}; missing = [k for c, B in S for b, L in B for n in range(len(L)) if (k := f'{c}.{b}.{n}') not in F]
    if missing: sys.exit('No recording of ' + ', '.join(missing))
    quiet = lambda s: array.array('h', bytes(2 * int(RATE * s))); out = ROOT / 'public' / 'tour'; out.mkdir(exist_ok=True); table = {}
    for c, beats in S:
        sound = quiet(FIRST); table[c] = {}
        for b, lines in beats:
            T = table[c][b] = []
            for n in range(len(lines)):
                t0 = len(sound) / RATE; sound += pcm(F[f'{c}.{b}.{n}']); T.append([round(t0, 2), round(len(sound) / RATE, 2)]); sound += quiet(LINE if n < len(lines) - 1 else BEAT)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', str(out / f'{lang}-{c}.mp3')], input=sound.tobytes(), check=True); print(c, round(len(sound) / RATE, 1), 's')
    (ROOT / 'public' / 'data' / f'tour-{lang}.json').write_text(json.dumps(table, separators=(',', ':')))


if __name__ == '__main__':
    what, *a = sys.argv[1:] or ['']
    if what == 'lines' and len(a) == 1: print('\n'.join(f'{c}.{b}.{n}\t{t}' for c, B in script(a[0]) for b, L in B for n, t in enumerate(L)))
    elif what == 'join' and len(a) == 2: join(*a)
    else: sys.exit(__doc__)
