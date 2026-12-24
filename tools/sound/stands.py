"""THE STANDS. Puts hundreds of single people (voice.py) in their seats: each has his own distance to the microphone, his own moment
to join in, his own number of shouts and breaths between them. Then the hands, the whistles and the echo of a stadium.

There is no noise in here that plays the part of a crowd: every sound is one person shouting, clapping, whistling or stamping.
"""
import os, pickle, tempfile
import numpy as np
from scipy import signal
import voice

SR = 24000
TMP = os.environ.get('GFL_SND_TMP') or os.path.join(tempfile.gettempdir(), 'gfl-sound')
COUNT = dict(yeah=150, woo=110, aah=170, hey=70, go=40, ooh=100, aww=120, ohh=100, boo=120, talk=90, scream=50, defense=80)
BEAT = .60


SEX = lambda i: 'm' if i % 50 < 31 else 'f' if i % 50 < 47 else 'k'      # about six men in ten, one child in seventeen


def one(job):
    kind, i = job; rng = np.random.default_rng([7, sum(map(ord, kind)), i]); sex = SEX(i)
    if kind == 'defense': x = voice.defense(rng, SR, BEAT, voice.person(rng, sex))
    elif kind == 'scream':                # high and hard, women and children
        p = voice.person(rng, 'f' if i % 5 else 'k'); f0 = min(1500., p['f0'] * rng.uniform(1.9, 2.9)); d = rng.uniform(.5, 1.5)
        x = voice.shout(rng, SR, d, f0, [(0, .8), (.15, 1), (.7, rng.uniform(.96, 1.08)), (1, rng.uniform(.6, .95))], [(0, 'eh'), (.2, 'aa'), (1, 'ae')], vt=p['vt'], tilt=rng.uniform(.5, .9), breath=.16, gravel=rng.uniform(0, .5), attack=.04, release=.15, wobble=.03)
    else: x = voice.word(rng, SR, kind, voice.person(rng, sex))
    return np.round(x * 3000).clip(-32767, 32767).astype(np.int16)


def bank(procs=4):
    """every shout, made once and kept in a temporary folder: {word: {m: [...], f: [...], k: [...]}}"""
    import hashlib
    os.makedirs(TMP, exist_ok=True); src = open(voice.__file__, 'rb').read() + repr((SR, COUNT, BEAT)).encode()
    f = os.path.join(TMP, 'bank-' + hashlib.md5(src).hexdigest()[:10] + '.pkl')
    if os.path.exists(f): return pickle.load(open(f, 'rb'))
    from multiprocessing import Pool
    jobs = [(k, i) for k, n in COUNT.items() for i in range(n)]
    with Pool(procs) as p: xs = p.map(one, jobs, chunksize=8)
    B = {k: dict(m=[], f=[], k=[]) for k in COUNT}
    for (k, i), x in zip(jobs, xs): B[k]['f' if k == 'scream' else SEX(i)].append(x)
    pickle.dump(B, open(f, 'wb')); return B


# ── THE ECHO ────────────────────────────────────────────────────────────────────────────────────────────────────────
def echo(rng, rt=1.6, pre=.02, far=(.24, .33, .47, .58)):
    """a stadium answers: a few hard walls (the stand opposite comes back after a third of a second), then many short reflections thinning
    out over rt seconds, the highs gone first"""
    n = int(SR * (rt * 1.15 + .1)); out = np.zeros(n); t = np.arange(n) / SR
    for lo, hi, r in ((150, 500, rt * 1.1), (500, 1400, rt), (1400, 3400, rt * .72), (3400, 11000, rt * .42)):
        k = np.zeros(n); at = pre
        while at < n / SR - .01:          # single reflections, further apart at first
            k[int(at * SR)] += rng.choice([-1, 1]) * rng.uniform(.5, 1); at += rng.exponential(1 / (160 + 1500 * min(1, at / .35)))
        k *= 10 ** (-3 * t / r) * np.clip(t / .05, .25, 1); out += signal.sosfilt(signal.butter(2, [lo, min(hi, .47 * SR)], 'band', fs=SR, output='sos'), k)
    out /= np.sqrt(np.sum(out ** 2))
    for a in far:
        i = int((a + rng.uniform(-.02, .02)) * SR); b = signal.firwin(41, 2600, fs=SR) * rng.uniform(.10, .2); out[i:i + 41] += b[:max(0, min(41, n - i))]
    return out


def air(x, d):
    """what is left of the highs after d metres of air and other people's heads"""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(X * 10 ** (-(.10 * (f / 8000) ** 1.6 * d + .6 * (f / 8000) * (d > 12) * 4) / 20), len(x))


ECHO = {}


class Stand:
    """a microphone at the edge of the stand; people sit in rings around it. A ring twice as far holds more people and each one is quieter.
    wrap: a clip that bites its own tail, to be played round and round without a seam"""
    RINGS = (9, 14, 22, 34, 52, 80, 120, 170)

    def __init__(s, rng, dur, near=6.5, far=165, wrap=False):
        s.rng, s.dur, s.n, s.near, s.far, s.wrap = rng, dur, int(round(dur * SR)), near, far, wrap; s.tr = [np.zeros(s.n) for _ in s.RINGS]; s.count = 0

    def seat(s, near=None, far=None):
        a = (near or s.near) ** 2; b = (far or s.far) ** 2; return np.sqrt(s.rng.random() * (b - a) + a)

    def put(s, x, t, d, v=1.):
        """one sound, t seconds in, d metres away"""
        k = min(int(np.searchsorted(s.RINGS, d)), len(s.tr) - 1); i = int((t + d / 343.) * SR); x = x * (v * 10 / d); s.count += 1; tr = s.tr[k]
        if s.wrap:
            i %= s.n
            while len(x): m = min(len(x), s.n - i); tr[i:i + m] += x[:m]; x = x[m:]; i = 0
            return
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), s.n - i)
        if m > 0: tr[i:i + m] += x[:m]

    def mix(s, wet=(.03, .34), rt=1.4):
        """the rings through the air and the echo: far seats are more echo than voice"""
        out = np.zeros(s.n)
        if rt not in ECHO: ECHO[rt] = echo(np.random.default_rng(11), rt)
        for k, (d, x) in enumerate(zip(s.RINGS, s.tr)):
            if not x.any(): continue
            y = air(x, d); w = wet[0] + (wet[1] - wet[0]) * k / (len(s.RINGS) - 1); z = signal.fftconvolve(y, ECHO[rt])
            if s.wrap: q = np.zeros(s.n); [q.__iadd__(np.pad(z[a:a + s.n], (0, s.n - len(z[a:a + s.n])))) for a in range(0, len(z), s.n)]; z = q
            out += y * (1 - .35 * w) + z[:s.n] * w * 1.5
        return out

    # who does what
    def people(s, B, n, words, start, stay, gap=(.12, .5), first=None, lev=((0, 1), (1, 1)), near=None, far=None, spread=5., quit=0., wave=None, top=2.2):
        """n people. wave (how many a second, how far apart in seconds): they set each other off, so most join in little bursts; top: nobody is louder than this.
         words {word: weight}, first what he shouts first, start (middle, spread) of the moment he joins
        (a second number of 1 or more, or a third number: any moment between the two), stay how many seconds
        he keeps at it, lev how loud everybody is as time goes by"""
        r = s.rng; W = list(words); P = np.array([words[w] for w in W], float); P /= P.sum(); F = None
        if first: F = list(first); FP = np.array([first[w] for w in F], float); FP /= FP.sum()
        W1 = np.sort(r.uniform(0, s.dur, max(1, int(wave[0] * s.dur)))) if wave else None
        for _ in range(n):
            u = r.random(); sex = 'm' if u < .62 else 'f' if u < .94 else 'k'; d = s.seat(near, far); v = min(top * d / 10, 10 ** (r.normal(0, spread) / 20)); me = np.exp(r.normal(0, .045))
            t = r.uniform(0, s.dur) if start is None else start[0] * np.exp(r.normal(0, start[1])) if len(start) == 2 and start[1] < 1 else r.uniform(start[0], start[1]); end = t + r.uniform(*stay); k = 0
            if W1 is not None and r.random() < .72: t0 = t; t = W1[np.argmin(np.abs(W1 - t))] + r.normal(0, wave[1]); end += t - t0
            while t < end and (s.wrap or t < s.dur):
                w = r.choice(F, p=FP) if F and not k else r.choice(W, p=P); L = B[w][sex] or B[w]['f']; x = L[r.integers(len(L))]; m = int(len(x) / me); x = np.interp(np.arange(m) * me, np.arange(len(x)), x) / 3000.
                s.put(x, t, d, v * level(t, lev) * r.uniform(.7, 1.1)); t += m / SR + r.uniform(*gap); k += 1
                if quit and r.random() < quit: break
        return s

    def hands(s, n, start, stay, v=1., rate=(3., 5.2), lev=((0, 1), (1, 1)), near=None, far=None, beat=None):
        """n people clapping, everybody at his own speed (or on the beat)"""
        r = s.rng
        for _ in range(n):
            d = s.seat(near, far); c = clap(r); a = 3.4 * min(1.5 * d / 10, v * 10 ** (r.normal(0, 4) / 20)); dt = 1 / r.uniform(*rate); t = r.uniform(0, s.dur) if start is None else r.uniform(*start); end = t + r.uniform(*stay)
            while t < end and (s.wrap or t < s.dur): s.put(c * r.uniform(.75, 1.05), t, d, a * level(t, lev)); t += dt * r.normal(1, .045)
        return s

    def whistles(s, n, start, v=1., near=30, far=None):
        r = s.rng
        for _ in range(n): s.put(whistle(r), r.uniform(0, s.dur) if start is None else r.uniform(*start), s.seat(near, far), 3. * v * 10 ** (r.normal(0, 3) / 20))
        return s


# ── HANDS, WHISTLES, FEET ───────────────────────────────────────────────────────────────────────────────────────────
def clap(rng, sr=SR):
    """two hands: a small pocket of air rings for a few thousandths of a second. Cupped hands are lower, flat ones sharper"""
    n = int(.045 * sr); t = np.arange(n) / sr; f = np.exp(rng.uniform(np.log(700), np.log(2400))); x = np.zeros(n)
    for a, b, q in ((1, 1, rng.uniform(.0018, .0042)), (rng.uniform(1.7, 2.4), .7, .0019), (rng.uniform(3.0, 4.2), .45, .0012)):
        if f * a < .45 * sr: x += b * np.exp(-t / q) * np.sin(2 * np.pi * f * a * t + rng.uniform(0, 6.3))
    c = rng.standard_normal(n) * np.exp(-t / rng.uniform(.0012, .003)); x = x + .7 * signal.sosfilt(signal.butter(2, [900, min(9500, .47 * sr)], 'band', fs=sr, output='sos'), c)
    x *= np.clip(t / .0004, 0, 1) * np.clip((n / sr - t) / .006, 0, 1); return x / np.abs(x).max()


def whistle(rng, sr=SR, kind=None):
    """two fingers in the mouth"""
    kind = kind if kind is not None else rng.integers(0, 4); f = rng.uniform(1750, 2900); U = rng.uniform
    seg = [[(.16 + U(0, .1), .72, 1.18), (.05, 0, 0), (.34 + U(0, .25), 1.2, .62)], [(.45 + U(0, .5), .8, 1.05)], [(.11, .9, 1.1), (.06, 0, 0), (.13, .9, 1.12), (.06, 0, 0), (.3, .95, .8)], [(.3, .7, 1.15), (.35 + U(0, .3), 1.15, 1.1)]][kind]
    F, A = [], []
    for d, a, b in seg:
        n = int(d * sr); u = np.linspace(0, 1, n); F.append(f * (a + (b - a) * (u * u * (3 - 2 * u))) if a else np.full(n, f)); e = np.clip(u * d / .02, 0, 1) * np.clip((1 - u) * d / .035, 0, 1); A.append(e if a else np.zeros(n))
    F = np.concatenate(F); A = np.concatenate(A); n = len(F); F = F * (1 + .006 * voice.slow_noise(rng, n, sr * .02)); ph = 2 * np.pi * np.cumsum(F) / sr
    x = np.sin(ph) + .07 * np.sin(2 * ph) + .03 * np.sin(3 * ph) * (F.max() * 3 < .46 * sr); nz = rng.standard_normal(n); nz = signal.sosfilt(signal.butter(1, [f * .7, min(f * 1.6, .46 * sr)], 'band', fs=sr, output='sos'), nz)
    return (x * (1 + .15 * voice.slow_noise(rng, n, sr * .012)) + .12 * nz) * A


def stamp(rng, sr=SR):
    """a foot on an aluminium bench floor: a dull knock and a rattle, nothing deep"""
    n = int(.11 * sr); t = np.arange(n) / sr; x = np.zeros(n)
    for f, q, a in ((U := rng.uniform)(210, 330), .02, 1.), (U(420, 640), .013, .7), (U(900, 1500), .007, .35), (U(1800, 2700), .005, .2):
        x += a * np.exp(-t / q) * np.sin(2 * np.pi * f * t + U(0, 6.3))
    return x * np.clip(t / .001, 0, 1) * np.clip((n / sr - t) / .02, 0, 1)


def level(t, pts):
    return float(np.interp(t, [p[0] for p in pts], [p[1] for p in pts]))
