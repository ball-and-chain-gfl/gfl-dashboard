"""MAKES THE FIELD'S SOUNDS.   python tools/sound/make.py [name ...]

Renders the field (field.py), lays it out on one sheet, packs the sheet small as docs/season-mode/snd/field.mp3 and writes that one line of the list
of cuts in docs/season-mode/v6-sound.js (between the two CUTS marks). With names, only those clips are made again. --samples DIR also writes every
clip by itself as an mp3, to be played one by one.

THE CROWD AND THE HITS ARE NOT MADE HERE ANY MORE: real.py cuts them from real recordings (12-25), and this file never writes one of theirs. The
made crowd (crowd.py, stands.py) is only kept to look things up in; what real.py still takes from it lies in made/.

The field is an mp3 (short, sharp, every browser reads it). The crowd is m4a: at this size an mp3 tears holes in the highs of a crowd (41 percent
of what is above 6 kHz at 32 kbit/s, 7 percent as m4a at 28), and that is the watery sound of cheap crowds. Whistles are an mp3 again: ffmpeg's m4a
never finishes with a pure tone.

Every sheet begins with a tick. The page looks for it after unpacking, because every browser adds a different bit of silence in front. The letters
after the file's name in the list change with the file: a phone that kept yesterday's file never cuts it with today's list.
"""
import hashlib, os, re, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.join(HERE, '..', '..', 'docs', 'season-mode'); OUT = os.path.join(DOCS, 'snd')
FIELD, RATE, KBPS = 'field.mp3', 32000, 48
TICK, LEAD, GAP, WRAP = .05, .22, .06, .07


def tick(sr): n = int(.0015 * sr); return .85 * np.hanning(n + 2)[1:-1] * np.where(np.arange(n) % 4 < 2, 1, -1)


def encode(x, sr, kbps, f):
    w = f + '.wav'; wavfile.write(w, sr, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    how = ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-id3v2_version', '0', '-write_id3v1', '0'] if f.endswith('.mp3') else ['-c:a', 'aac', '-b:a', f'{kbps}k', '-aac_coder', 'twoloop', '-movflags', '+faststart']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', *how, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', f], check=True); os.remove(w)


def main():
    a = sys.argv[1:]; samples = None
    if '--samples' in a: i = a.index('--samples'); samples = a[i + 1]; del a[i:i + 2]
    import field
    keep = os.path.join(tempfile.gettempdir(), 'gfl-field-clips'); os.makedirs(keep, exist_ok=True); os.makedirs(OUT, exist_ok=True); got = {}
    if [n for n in a if n not in field.SND]: raise SystemExit('not a sound of the field: ' + ' '.join(n for n in a if n not in field.SND))
    for n in field.SND:
        f = os.path.join(keep, n + '.npy')
        if n not in a and a and os.path.exists(f): got[n] = np.load(f); continue
        got[n] = field.render(n).astype(np.float32); np.save(f, got[n]); print('made', n, f'{len(got[n]) / field.SR:.2f} s', flush=True)
    x = np.zeros(int(LEAD * RATE)); t = tick(RATE); i = int(TICK * RATE); x[i:i + len(t)] = t; row = []
    for n, y in got.items(): row.append(f'{n}:{round((len(x) / RATE - TICK) * 1000)}:{round(len(y) / RATE * 1000)}'); x = np.concatenate([x, y, np.zeros(int(GAP * RATE))])
    f = os.path.join(OUT, FIELD); encode(x, RATE, KBPS, f); v = hashlib.sha1(open(f, 'rb').read()).hexdigest()[:6]; print(f'{FIELD} {len(x) / RATE:.1f} s {os.path.getsize(f) / 1024:.0f} KB')
    js = os.path.join(DOCS, 'v6-sound.js'); t = open(js, encoding='utf8', newline='').read(); t, k = re.subn(r"'field\.mp3\?\w+':'[^']*'", f"'{FIELD}?{v}':'" + ' '.join(row) + "'", t)
    if k != 1: raise SystemExit('the field is not in the list of cuts')
    open(js, 'w', encoding='utf8', newline='').write(t)
    if samples:
        os.makedirs(samples, exist_ok=True)
        for n, x in got.items(): encode(np.concatenate([x, np.zeros(int(.1 * field.SR))]), field.SR, 64, os.path.join(samples, n + '.mp3'))


if __name__ == '__main__': main()
