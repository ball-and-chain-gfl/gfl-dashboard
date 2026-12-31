"""THE CROWD FROM REAL RECORDINGS (12-25, Bryan: no more voices made by a computer).   python tools/sound/real.py FOLDER [--samples DIR]

FOLDER holds five recordings from archive.org, all marked CC0 there; they are not kept in the repository, only the short cuts made of them:
  cheers3.wav  SSE_Library_CROWDS   SPORT/CRWDSprt_Football cheers; huge excited crowd responds_CS_USC
  unhappy.wav  SSE_Library_CROWDS   SPORT/CRWDSprt_Unhappy baseball crowd_CS_USC
  grunts.wav   SSE_Library_SPORTS   FIELD/SPRTField_Football grunts and hits on field; bits &_CS_USC
  rising.wav   Red_Library_Crowds_Sports     R08-38-Cheering Crowd at Sporting Event
  waiting.wav  GOLD_TAPE_28_29_30_Crowds     G28-18-Noisy Expectant Sports Crowd
Every cut comes out as loud as the clip it takes the place of (its loudest .4 s, weighted the way an ear does), so the levels in v6-sound.js
stay what they were. A cheer also rises and falls like the one before it ('as'), a groan keeps its own course. The ball in the air is a crowd on its
way up that crests at TOP seconds and stays there: the game lets it go when the ball really comes down. The boo and the two groans come from the
unhappy crowd and nothing else does: the "ohh" of a big hit is a short burst out of a cheer, because it is heard on good plays too.
Still made by us, because none of the five has them: the claps, the whistles in the stands and the field itself (field.py).
"""
import hashlib, os, re, subprocess, sys
import numpy as np
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from make import encode, tick, DOCS, OUT, TICK, LEAD, GAP, WRAP
SR = 24000
# name: (recording, from, seconds, shape: 'as' = the course of the old clip, 'own' = its own, 'loop' = goes round, 'rise' = climbs to TOP and stays, fade in, fade out)
CLIPS = {
    'cheer1': ('cheers3', 18.25, 2.7, 'as'), 'cheer2': ('cheers3', 14.9, 2.7, 'as'), 'cheer3': ('cheers3', 27.1, 2.7, 'as'),
    'td1': ('cheers3', 5.9, 6.6, 'as'), 'td2': ('cheers3', 11.2, 6.6, 'as'), 'big1': ('cheers3', 7.6, 4.1, 'as'), 'big2': ('cheers3', 13.7, 4.1, 'as'),
    'roar': ('cheers3', 84.0, 5.6, 'loop'), 'wall': ('rising', 24.0, 5.7, 'loop'),
    'aww1': ('unhappy', .55, 2.4, 'own', (.15, .09), .9), 'aww2': ('unhappy', 6.55, 2.4, 'own', (.15, .09), .9),
    'ohh1': ('cheers3', 6.3, 1.6, 'as'), 'ohh2': ('cheers3', 9.6, 1.6, 'as'), 'boo': ('unhappy', 3.3, 3.2, 'own', .35, .9),
    'ooh1': ('cheers3', 2.2, 4.6, 'rise', .25, .25), 'ooh2': ('cheers3', 95.0, 4.6, 'rise', .25, .25),
    'murmur1': ('waiting', 10.0, 4.2, 'own', .9, 1.2), 'murmur2': ('waiting', 19.2, 4.2, 'own', .9, 1.2),
}
# a hundred thousand people far away are a hiss on a phone: nearer ones, from the second recording, stand in front of them
TOP = 3.3   # v6-sound.js counts back from here (TOP)
CLIMB = {'ooh2': [(0, -12), (1, -8), (2, -5), (2.8, -2), (3.3, 0)]}   # the second rise is people getting excited (rising.wav, 16 to 20 s) in front of a big crowd: they get brighter by themselves but hardly louder, so its course is given here, in dB
TRIM = {'cheer2': -.8, 'ohh1': -1.1, 'ohh2': -.7, 'ooh1': -.7, 'ooh2': -.4}   # dB the packing adds to these, taken off again
NEAR = {'cheer1': 5.0, 'cheer2': 24.0, 'cheer3': 12.0, 'ohh1': 17.4, 'ohh2': 36.9, 'ooh2': 16.0, 'td1': 33.0, 'td2': 41.5, 'big1': 50.5, 'big2': 60.0, 'roar': 70.0}
SHEETS = {'cheers': (['cheer1', 'cheer2', 'cheer3', 'claps1'], 28), 'groans': (['aww1', 'aww2', 'ohh1', 'ohh2'], 28), 'roar': (['roar'], 28), 'touchdown': (['td1', 'td2'], 30),
          'big': (['big1', 'big2'], 28), 'air': (['ooh1', 'ooh2', 'boo'], 28), 'wall': (['wall'], 28), 'near': (['pipe1', 'pipe2', 'pipe3'], 32), 'quiet': (['murmur1', 'murmur2'], 22)}
# five different blows, at the instant each is loudest. What rings is left out: 26.3, 62 and 120.7 s are sticks at 1600 Hz, 36.2 and 86.3 s (one and the same) hold a note at 1140 Hz.
HITS = [16.785, 26.711, 35.487, 41.140, 45.037]
HSR = 32000; HL = .26
FALL = ([0, .018, .07, .14, .26], [0, 0, -12, -18, -30])   # seconds, dB: no moment of a hit is louder than this, so whatever comes after the blow (the next man, a second knock) stays under it


def read(f, sr): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)


def loud(x, sr, s=.4):
    """the loudest .4 s (or s), weighted like an ear (BS.1770: the lows off, the highs up)"""
    y = signal.sosfilt(signal.butter(2, 60, 'high', fs=sr, output='sos'), x); y = y + .58 * signal.sosfilt(signal.butter(1, 1500, 'high', fs=sr, output='sos'), y)
    n = min(len(y), int(s * sr)); return float(np.sqrt(np.convolve(y * y, np.ones(n) / n, 'valid').max()))


def env(x, sr, s): w = signal.windows.hann(int(s * sr) | 1); return np.sqrt(np.maximum(1e-12, signal.fftconvolve(x * x, w / w.sum(), 'same')))


def fades(x, sr, a, b):
    x = x.copy(); n = 0 if isinstance(a, tuple) else int(a * sr); m = int(b * sr)
    if isinstance(a, tuple): h = int(a[0] * sr); x[:h] = 0; r = int(a[1] * sr); x[h:h + r] *= np.sin(np.linspace(0, np.pi / 2, r)) ** 2; n = 0
    if n: x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    if m: x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x


def before(n):
    """the clip as it is in the game today, out of its sheet"""
    f, at, d = OLD[n]
    if f not in SEEN: x = read(os.path.join(PREV, f), SR); k = np.abs(x[:int(.2 * SR)]); SEEN[f] = (x, int(np.argmax(k > k.max() * .5)))
    x, t0 = SEEN[f]; return x[t0 + int(at * SR):t0 + int((at + d) * SR)]


def cut(n, D):
    y, p = whole(n, D); g = 10 ** (TRIM.get(n, 0) / 20); return y * g, p * g


def whole(n, D):
    f, a, d, how, *fd = CLIPS[n]; x = read(os.path.join(D, f + '.wav'), SR) if f not in RAW else RAW[f]; RAW[f] = x; i, k = int(a * SR), int(d * SR); was = before(n)
    hp = signal.butter(2, 130, 'high', fs=SR, output='sos')
    if n in NEAR: q = signal.sosfiltfilt(hp, RAW.setdefault('rising', read(os.path.join(D, 'rising.wav'), SR))[int(NEAR[n] * SR):][:len(x[i:i + k + SR])]); z = x[i:i + k + SR]; x = np.concatenate([x[:i], z / (env(z, SR, .6) + 1e-9) + 1.0 * q[:len(z)] / (env(q[:len(z)], SR, .6) + 1e-9)])
    if how == 'loop': w = int(.7 * SR); y = signal.sosfiltfilt(hp, x[i:i + k + w]); r = np.linspace(0, 1, w); y[:w] = y[:w] * np.sqrt(r) + y[k:k + w] * np.sqrt(1 - r); y = y[:k]; y = y / env(np.tile(y, 3), SR, 1.5)[k:2 * k]
    elif how == 'rise':
        y = signal.sosfiltfilt(hp, x[i:i + k]); t = np.arange(k) / SR; e = env(y, SR, .4); top = int(TOP * SR); peak = e[top - int(.35 * SR):top].max(); y[:] = y / e * np.where(t < TOP, np.minimum(e, peak), peak) if n not in CLIMB else y / e * 10 ** (np.interp(t, *zip(*CLIMB[n])) / 20)
        y = fades(y, SR, *fd); y = y * loud(was, SR) / loud(y[:top], SR); p = np.abs(y).max(); return (np.tanh(y / .97) * .97 if p > .97 else y), p
    else:
        y = signal.sosfiltfilt(hp, x[i:i + k])
        if how == 'as': e = env(was, SR, .3); y = y / (env(y, SR, .6) + 1e-9) * np.interp(np.linspace(0, 1, k), np.linspace(0, 1, len(e)), e); y = fades(y, SR, .03, .12)
        else: y = fades(y, SR, *fd)
    y = y * loud(was, SR) / loud(y, SR); p = np.abs(y).max(); return (np.tanh(y / .97) * .97 if p > .97 else y), p


def blow(x, at):
    """one hit: from just before the instant it is loudest, held under FALL, as loud as the others. Says so when it is not one blow"""
    q = lambda i, k: env(x[i - 800:i + k + 800], HSR, .01)[800:-800]; a = int((at - .012) * HSR); s = a + int(np.argmax(env(x[a - 800:a + 1760], HSR, .004)[800:-800])) - int(.008 * HSR); k = int(HL * HSR); y = x[s:s + k]; e = q(s, k); t = np.arange(k) / HSR
    y = fades(y * np.minimum(1, e[:int(.016 * HSR)].max() * 10 ** (np.interp(t, *FALL) / 20) / e), HSR, .003, .09); L = 10 * np.log10((y[:k // 320 * 320].reshape(-1, 320) ** 2).mean(1) + 1e-12)
    if L.argmax() > 2 or L[7:].max() > L.max() - 9: raise SystemExit(f'the hit at {at} is not one blow: loudest at {L.argmax() * 10} ms, {L[7:].max() - L.max():.0f} dB after 70 ms')
    return y / loud(y, HSR, .05)


def main():
    global OLD, PREV, SEEN, RAW
    a = sys.argv[1:]; samples = a[a.index('--samples') + 1] if '--samples' in a else None; D = a[0]; SEEN, RAW = {}, {}
    PREV = os.path.join(HERE, 'made'); js = os.path.join(DOCS, 'v6-sound.js'); t = open(js, encoding='utf8', newline='').read(); m0, m1 = '/*CUTS*/', '/*END CUTS*/'; was = open(os.path.join(PREV, 'cuts.txt'), encoding='utf8').read()
    OLD = {c.split(':')[0]: (f, int(c.split(':')[1]) / 1000, int(c.split(':')[2]) / 1000) for f, v in re.findall(r"'([\w.]+)\?\w+':'([^']+)'", was) for c in v.split()}
    got = {}
    for n in CLIPS: got[n], p = cut(n, D); print(f'{n:8s} {len(got[n]) / SR:.1f} s, peak {p:.2f}')
    for n in ('claps1', 'pipe1', 'pipe2', 'pipe3'): got[n] = before(n)
    cuts = [l for l in was.strip().strip('{}').strip().split('\n') if "'field.mp3" in l]; cuts = [cuts[0].strip().rstrip(',')]; cuts[0] = '    ' + cuts[0]
    def sheet(s, names, sr, kb, ext):
        x = np.zeros(int(LEAD * sr)); tk = tick(sr); i = int(TICK * sr); x[i:i + len(tk)] = tk; row = []
        for n in names:
            y = got[n]; loop = CLIPS.get(n, ('', 0, 0, ''))[3] == 'loop'; at = len(x) / sr
            if loop: k = int(WRAP * sr); y = np.concatenate([y[-k:], y, y[:k]]); at += WRAP
            row.append(f'{n}:{round((at - TICK) * 1000)}:{round(len(got[n]) / sr * 1000)}' + (':1' if loop else '')); x = np.concatenate([x, y, np.zeros(int(GAP * sr))])
        f = os.path.join(OUT, s + ext); encode(x, sr, kb, f); cuts.append(f"    '{s}{ext}?{hashlib.sha1(open(f, 'rb').read()).hexdigest()[:6]}':'" + ' '.join(row) + "'")
    for s, (names, kb) in SHEETS.items(): sheet(s, names, SR, kb, '.mp3' if s == 'near' else '.m4a')
    g = read(os.path.join(D, 'grunts.wav'), HSR); hp = signal.butter(2, 90, 'high', fs=HSR, output='sos'); g = signal.sosfiltfilt(hp, g); y = [blow(g, at) for at in HITS]; k = .92 / max(np.abs(v).max() for v in y); hn = [f'real{i + 1}' for i in range(len(y))]; got.update(zip(hn, [v * k for v in y]))   # equally loud, the sharpest one as high as it goes
    sheet('pads', hn, HSR, 48, '.mp3')
    print('all together', round(sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) / 1024), 'KB'); a0 = t.index(m0) + len(m0); open(js, 'w', encoding='utf8', newline='').write(t[:a0] + '{\n' + ',\n'.join(cuts) + ' }' + t[t.index(m1):])
    if samples:
        os.makedirs(samples, exist_ok=True)
        for n in list(CLIPS) + hn: sr = HSR if n in hn else SR; encode(np.concatenate([got[n], np.zeros(int(.1 * sr))]), sr, 64, os.path.join(samples, n + '.mp3')); (n in CLIPS) and encode(np.concatenate([before(n), np.zeros(int(.1 * sr))]), sr, 64, os.path.join(samples, n + '-was.mp3'))


if __name__ == '__main__': main()
