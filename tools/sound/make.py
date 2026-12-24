"""MAKES EVERY SOUND FILE OF THE GAME.   python tools/sound/make.py [name ...]

Renders the crowd (crowd.py) and the field (field.py), lays them out on a few sheets, packs the sheets small in docs/season-mode/snd/ and
writes the list of cuts into docs/season-mode/v6-sound.js (between the two CUTS marks). With names, only those clips are made again.
--samples DIR also writes every clip by itself as an mp3, to be played one by one.

The hits are an mp3 (short, sharp, every browser reads it). The crowd is m4a: at this size an mp3 tears holes in the highs of a crowd (41 percent
of what is above 6 kHz at 32 kbit/s, 7 percent as m4a at 28), and that is the watery sound of cheap crowds. Single voices and whistles are an mp3
again: ffmpeg's m4a never finishes with a pure tone.

Every sheet begins with a tick. The page looks for it after unpacking, because every browser adds a different bit of silence in front. The letters
after the file's name in the list change with the file: a phone that kept yesterday's file never cuts it with today's list.
"""
import hashlib, os, subprocess, sys
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__)); DOCS = os.path.join(HERE, '..', '..', 'docs', 'season-mode'); OUT = os.path.join(DOCS, 'snd')
SHEETS = {   # name: (clips, sample rate, kbit/s)
    'field': (None, 32000, 48),
    'cheers': (['cheer1', 'cheer2', 'cheer3', 'claps1'], 24000, 28),
    'groans': (['aww1', 'aww2', 'ohh1', 'ohh2'], 24000, 28),
    'roar': (['roar'], 24000, 28),
    'touchdown': (['td1', 'td2'], 24000, 30),
    'big': (['big1', 'big2'], 24000, 28),
    'air': (['ooh1', 'ooh2', 'boo'], 24000, 28),
    'wall': (['wall', 'defense1'], 24000, 28),
    'near': ([f'near{i}' for i in range(1, 6)] + [f'pipe{i}' for i in range(1, 4)], 24000, 32),
    'quiet': (['murmur1', 'murmur2'], 24000, 22),
}
EXT = lambda s: 'mp3' if s in ('field', 'near') else 'm4a'
TICK, LEAD, GAP, WRAP = .05, .22, .06, .07


def tick(sr): n = int(.0015 * sr); return .85 * np.hanning(n + 2)[1:-1] * np.where(np.arange(n) % 4 < 2, 1, -1)


def encode(x, sr, kbps, f):
    w = f + '.wav'; wavfile.write(w, sr, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    how = ['-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-id3v2_version', '0', '-write_id3v1', '0'] if f.endswith('.mp3') else ['-c:a', 'aac', '-b:a', f'{kbps}k', '-aac_coder', 'twoloop', '-movflags', '+faststart']
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-ac', '1', *how, '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', f], check=True); os.remove(w)


def main():
    a = sys.argv[1:]; samples = None
    if '--samples' in a: i = a.index('--samples'); samples = a[i + 1]; del a[i:i + 2]
    import crowd, field, stands
    keep = os.path.join(stands.TMP, 'clips'); os.makedirs(keep, exist_ok=True); os.makedirs(OUT, exist_ok=True); B = None; got = {}
    for n in list(crowd.CLIPS) + list(field.SND):
        f = os.path.join(keep, n + '.npy')
        if n not in a and a and os.path.exists(f): got[n] = np.load(f); continue
        if n in field.SND: x = field.render(n)
        else:
            if B is None: B = stands.bank()
            x = crowd.render(B, n)[0]
        got[n] = x.astype(np.float32); np.save(f, got[n]); print('made', n, f'{len(x) / (field.SR if n in field.SND else stands.SR):.2f} s', flush=True)
    cuts, total = [], 0
    for s, (names, sr, kbps) in SHEETS.items():
        names = names or list(field.SND); x = np.zeros(int(LEAD * sr)); t = tick(sr); i = int(TICK * sr); x[i:i + len(t)] = t; row = []
        for n in names:
            y = got[n]; loop = n in crowd.CLIPS and crowd.CLIPS[n][2]; at = len(x) / sr
            if loop: k = int(WRAP * sr); y = np.concatenate([y[-k:], y, y[:k]]); at += WRAP
            row.append(f'{n}:{round((at - TICK) * 1000)}:{round(len(got[n]) / sr * 1000)}' + (':1' if loop else '')); x = np.concatenate([x, y, np.zeros(int(GAP * sr))])
        f = os.path.join(OUT, s + '.' + EXT(s)); encode(x, sr, kbps, f); size = os.path.getsize(f); total += size; v = hashlib.sha1(open(f, 'rb').read()).hexdigest()[:6]; cuts.append(f"    '{s}.{EXT(s)}?{v}':'" + ' '.join(row) + "'"); print(f'{s}.{EXT(s)} {len(x) / sr:.1f} s {size / 1024:.0f} KB')
    print(f'all together {total / 1024:.0f} KB')
    js = os.path.join(DOCS, 'v6-sound.js'); t = open(js, encoding='utf8', newline='').read(); m0, m1 = '/*CUTS*/', '/*END CUTS*/'
    if m0 in t: a0 = t.index(m0) + len(m0); b0 = t.index(m1); open(js, 'w', encoding='utf8', newline='').write(t[:a0] + '{\n' + ',\n'.join(cuts) + ' }' + t[b0:])
    if samples:
        os.makedirs(samples, exist_ok=True)
        for n, x in got.items(): sr = field.SR if n in field.SND else stands.SR; loop = n in crowd.CLIPS and crowd.CLIPS[n][2]; encode(np.concatenate([x, x]) if loop else np.concatenate([x, np.zeros(int(.1 * sr))]), sr, 64, os.path.join(samples, n + '.mp3'))


if __name__ == '__main__': main()
