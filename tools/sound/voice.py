"""ONE PERSON SHOUTING. The crowd of GFL Seasons is built out of these (see crowd.py).

A voice is what a voice is: a throat that buzzes (a stack of harmonics on a pitch that rises, falls and wobbles), a mouth
in front of it that changes shape while he shouts (five resonances, moving from vowel to vowel), some breath, and in many
of the men a bit of gravel. No recording is used anywhere.

shout() returns one shout as samples, about 1.0 loud (RMS of its loud part).
"""
import numpy as np
from scipy import signal

# mouth shapes: the first five resonances (Hz) of a grown man who is shouting. Women and children have shorter throats: see vt
VOWEL = {
    'aa': (840, 1230, 2650, 3500, 4500), 'ae': (790, 1660, 2550, 3550, 4550), 'eh': (640, 1780, 2580, 3550, 4550),
    'uh': (720, 1230, 2550, 3450, 4450), 'oh': (540, 900, 2450, 3350, 4350), 'aw': (690, 1010, 2520, 3400, 4400),
    'oo': (390, 880, 2300, 3300, 4250), 'ee': (320, 2240, 2950, 3600, 4600), 'y': (290, 2180, 2850, 3550, 4550),
    'w': (330, 690, 2250, 3250, 4200), 'n': (290, 1350, 2350, 3300, 4300), 'er': (500, 1320, 1750, 3250, 4300),
}
WIDTH = np.array([95., 115., 170., 240., 300.])


def ease(t, pts):
    """points (time 0-1, value) joined by smooth curves"""
    x = np.array([p[0] for p in pts], float); y = np.array([p[1] for p in pts], float)
    i = np.clip(np.searchsorted(x, t, side='right') - 1, 0, len(x) - 2)
    u = np.clip((t - x[i]) / np.maximum(1e-9, x[i + 1] - x[i]), 0, 1); u = u * u * (3 - 2 * u)
    return y[i] + (y[i + 1] - y[i]) * u


def slow_noise(rng, n, step):
    """a random line that wanders: one new value every `step` points, smooth in between, about -1..1"""
    k = int(np.ceil(n / step)) + 3; v = rng.standard_normal(k) * .6
    x = np.arange(n) / step; i = x.astype(int); u = x - i; u = u * u * (3 - 2 * u)
    return v[i] * (1 - u) + v[i + 1] * u


def tract(f, F, B):
    """what the mouth does to a tone of f Hz: five resonances one after the other. f and the rows of F, B line up in time"""
    H = np.ones(f.shape, complex)
    for i in range(5):
        fi, bi = F[i], B[i]
        H *= (fi * fi + bi * bi / 4) / (fi * fi + bi * bi / 4 - f * f + 1j * f * bi)
    s = F[4] / 4500.                        # the tube goes on: the resonances above the fifth, one every 1000 Hz or so. Without them a voice is dull
    for i in range(5, 11):
        fi, bi = (500 + 1000 * i) * s, (180. + 90 * (i - 4)) * s
        H *= (fi * fi + bi * bi / 4) / (fi * fi + bi * bi / 4 - f * f + 1j * f * bi)
    return H


def shout(rng, sr, dur, f0, tune, mouth, vt=1.0, tilt=.8, breath=.12, gravel=0., attack=.05, release=.16, wobble=.02, shape=None):
    """dur seconds, f0 the pitch in Hz, tune [(0-1, times f0)], mouth [(0-1, vowel)], vt how short the throat is (1 a man,
    1.17 a woman, 1.35 a child), tilt how fast the harmonics fall away (lower is harsher), gravel 0-1"""
    n = int(dur * sr); dt = .004; m = int(np.ceil(dur / dt)) + 2; tc = np.arange(m) * dt; u = np.clip(tc / dur, 0, 1); t = np.arange(n) / sr
    f = f0 * ease(u, tune) * (1 + wobble * slow_noise(rng, m, .19 / dt) + .5 * wobble * np.sin(2 * np.pi * rng.uniform(4.2, 6.4) * tc + rng.uniform(0, 6.3)) * np.clip((u - .3) * 3, 0, 1))
    fa = np.interp(t, tc, f) * (1 + .006 * (1 + 2.2 * gravel) * slow_noise(rng, n, sr / rng.uniform(70, 130)))
    ph = 2 * np.pi * np.cumsum(fa) / sr
    F = np.stack([ease(u, [(a, VOWEL[v][i]) for a, v in mouth]) for i in range(5)]) * vt * rng.normal(1, .035, (5, 1)) * (1 + .018 * np.stack([slow_noise(rng, m, .12 / dt) for _ in range(5)]))
    F[0] = np.maximum(F[0], f * 1.03)      # a high shout opens the mouth until the first resonance sits on the pitch
    B = WIDTH[:, None] * vt * rng.uniform(1.0, 1.7) * np.ones((1, m))
    K = int(.46 * sr / max(60, f.min())); out = np.zeros(n); rot = np.exp(1j * ph); z = np.ones(n, complex); top = .46 * sr
    env = np.interp(t, tc, ease(u, shape)) if shape is not None else 1.0
    i0 = np.minimum((t / dt).astype(int), m - 2); u0 = t / dt - i0; v0 = 1 - u0
    for k in range(1, K + 1):
        z = z * rot
        fk = k * f
        if fk.min() > top: break
        g = k ** (-.5 * tilt) / np.sqrt(1 + (fk / 6000.) ** 2.2) * np.clip((top - fk) / (.05 * sr), 0, 1)
        C = tract(fk, F, B) * g; C = C[i0] * v0 + C[i0 + 1] * u0
        out += C.real * z.real - C.imag * z.imag
    if gravel:                              # every other beat of the throat lands harder, coming and going
        d = gravel * np.clip(.55 + .6 * slow_noise(rng, n, sr * .16), 0, 1); out *= (1 + d * np.cos(ph / 2 + rng.uniform(0, 6.3))) / (1 + .35 * d)
    r = np.sqrt(np.mean(out ** 2)) + 1e-9
    if breath:
        nz = rng.standard_normal(n) * (.4 + .6 * (.5 + .5 * np.cos(ph)) ** 2)
        out = out + breath * r * through(nz, sr, F * 1.03, B * 1.8, tc, hp=1200)
    a = np.clip(t / attack, 0, 1); a = a * a * (3 - 2 * a); b = np.clip((dur - t) / release, 0, 1); b = b * b * (3 - 2 * b)
    out *= a * b * env * (1 + .1 * slow_noise(rng, n, sr / 17.)) * (1 + .16 * slow_noise(rng, n, sr / 4.6))
    return norm(out)


def through(x, sr, F, B, tc, hp=0, nfft=512):
    """breath through the same mouth: noise shaped by the resonances as they move"""
    hop = nfft // 4; f, tt, Z = signal.stft(x, sr, nperseg=nfft, noverlap=nfft - hop, boundary='zeros', padded=True)
    H = np.empty(Z.shape)
    for j, s in enumerate(tt):
        i = min(len(tc) - 1, int(s / (tc[1] - tc[0]))); H[:, j] = np.abs(tract(f, F[:, i], B[:, i]))
    if hp: H *= (1 / (1 + (hp / np.maximum(f, 1)) ** 3))[:, None]
    _, y = signal.istft(Z * H, sr, nperseg=nfft, noverlap=nfft - hop); y = y[:len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-9)


def norm(x):
    """as loud as its own loud part says: 1.0"""
    w = max(1, len(x) // 24); e = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')); return x / (np.percentile(e, 80) + 1e-9)


# ── WHO IS IN THE STANDS ────────────────────────────────────────────────────────────────────────────────────────────
def person(rng, sex=None):
    """one of them: the length of his throat, the pitch of a normal shout, how harsh, how much gravel, how much breath"""
    r = rng.random() if sex is None else {'m': 0, 'f': .7, 'k': .99}[sex]
    if r < .62: return dict(sex='m', vt=rng.normal(1.0, .045), f0=np.exp(rng.normal(np.log(255), .2)), tilt=rng.uniform(.55, .95), gravel=rng.uniform(.25, .8) if rng.random() < .5 else 0., breath=rng.uniform(.08, .24))
    if r < .94: return dict(sex='f', vt=rng.normal(1.16, .04), f0=np.exp(rng.normal(np.log(430), .17)), tilt=rng.uniform(.7, 1.1), gravel=rng.uniform(.1, .35) if rng.random() < .25 else 0., breath=rng.uniform(.08, .22))
    return dict(sex='k', vt=rng.normal(1.33, .05), f0=np.exp(rng.normal(np.log(560), .16)), tilt=rng.uniform(.75, 1.15), gravel=0., breath=rng.uniform(.06, .16))


def word(rng, sr, kind, p=None, long=1.0):
    """one person, one shout. kind: yeah woo aah hey ooh aww ohh boo go talk"""
    p = p or person(rng); g = dict(vt=p['vt'], tilt=p['tilt'], breath=p['breath'], gravel=p['gravel']); f0 = p['f0']; U = rng.uniform; up = U(.92, 1.12)
    if kind == 'yeah':
        d = U(.55, 1.5) * long; return shout(rng, sr, d, f0 * up, [(0, .78), (min(.25, .12 / d), 1.04), (.6, U(.94, 1.02)), (1, U(.62, .85))], [(0, 'y'), (min(.3, .11 / d), 'ae'), (.6, 'ae'), (1, rng.choice(['uh', 'eh', 'aa']))], attack=.035, release=U(.12, .3), **g)
    if kind == 'woo':
        d = U(.6, 1.9) * long; hi = U(1.35, 1.95) if p['sex'] == 'm' else U(1.15, 1.6); g['gravel'] *= .3; g['tilt'] = U(.95, 1.4)
        return shout(rng, sr, d, f0 * hi, [(0, .55), (min(.4, .24 / d), 1), (.7, U(.95, 1.08)), (1, U(.5, 1.05))], [(0, 'w'), (min(.35, .16 / d), 'oo'), (1, 'oo')], attack=.07, release=U(.1, .25), wobble=.025, **g)
    if kind == 'aah':
        d = U(.8, 2.6) * long; v = rng.choice(['aa', 'aa', 'ae', 'uh', 'eh']); return shout(rng, sr, d, f0 * up * 1.06, [(0, .8), (.1, 1), (.75, U(.92, 1.06)), (1, U(.7, .92))], [(0, 'uh'), (.12, v), (1, rng.choice([v, 'uh']))], attack=U(.05, .12), release=U(.15, .35), wobble=.028, **g)
    if kind == 'hey':
        d = U(.35, .8) * long; return shout(rng, sr, d, f0 * up, [(0, .86), (.2, 1.05), (1, U(.7, .9))], [(0, 'eh'), (.45, 'eh'), (1, 'ee')], attack=.05, release=.14, **g)
    if kind == 'go':
        d = U(.45, 1.1) * long; return shout(rng, sr, d, f0 * up, [(0, .84), (.22, 1.05), (.7, .98), (1, .72)], [(0, 'oo'), (.12, 'oh'), (.7, 'oh'), (1, 'oo')], attack=.025, release=.18, **g)
    if kind == 'ooh':
        d = U(1.1, 2.1) * long; g['tilt'] += .2; return shout(rng, sr, d, f0 * U(.72, .86), [(0, .92), (.35, U(.98, 1.06)), (1, U(1.22, 1.5))], [(0, 'oh'), (.5, 'oh'), (1, 'oo')], attack=U(.16, .4), release=.12, shape=[(0, .45), (.6, .8), (1, 1)], **g)
    if kind == 'aww':
        d = U(.75, 1.6) * long; g['tilt'] += .1; return shout(rng, sr, d, f0 * U(.86, 1.02), [(0, .95), (.13, 1.06), (.55, .82), (1, U(.52, .68))], [(0, 'aa'), (.25, 'aw'), (1, 'oh')], attack=U(.05, .12), release=U(.25, .45), shape=[(0, .7), (.15, 1), (.6, .75), (1, .3)], **g)
    if kind == 'ohh':
        d = U(.34, .72) * long; return shout(rng, sr, d, f0 * U(.98, 1.2), [(0, .84), (.16, 1.1), (.5, .92), (1, .6)], [(0, 'aw'), (.3, 'oh'), (1, 'oh')], attack=.03, release=U(.14, .28), **g)
    if kind == 'boo':
        d = U(1.5, 2.8) * long; g['tilt'] += .22; g['gravel'] *= .5; return shout(rng, sr, d, f0 * U(.62, .78), [(0, .9), (.1, 1.02), (.7, .95), (1, U(.72, .84))], [(0, 'w'), (.07, 'oo'), (1, 'oo')], attack=.06, release=U(.25, .5), wobble=.014, **g)
    if kind == 'talk':                      # somebody talking, a few syllables, from far enough away that no word can be made out
        k = int(U(3, 9)); parts = []; g['breath'] = .08; g['gravel'] = 0; g['tilt'] = U(1.0, 1.4); base = f0 * U(.44, .62)
        for i in range(k):
            d = U(.09, .24); v0, v1 = rng.choice(['aa', 'eh', 'uh', 'oh', 'ee', 'er', 'ae', 'oo'], 2); parts.append(shout(rng, sr, d, base * U(.86, 1.16) * (1.08 - .2 * i / k), [(0, 1), (.5, U(.95, 1.08)), (1, .93)], [(0, v0), (.4, v0), (1, v1)], attack=.022, release=.05, **g) * U(.4, 1)); parts.append(np.zeros(int(sr * U(.01, .09))))
        return norm(np.concatenate(parts))
    raise ValueError(kind)


# ── THE CHANT ───────────────────────────────────────────────────────────────────────────────────────────────────────
def defense(rng, sr, beat, p=None):
    """one person's "DE-FENSE": the two halves on their beats, the s at the end left hissing"""
    p = p or person(rng); g = dict(vt=p['vt'], tilt=p['tilt'], breath=p['breath'], gravel=p['gravel']); f0 = p['f0'] * .84; U = rng.uniform
    n = int(sr * beat * 2.3); out = np.zeros(n)
    def add(x, t, v=1.):
        i = int(max(0, t) * sr); m = min(len(x), n - i)
        if m > 0: out[i:i + m] += x[:m] * v
    def hiss(d, lo, hi, a=.012, r=.05):
        x = rng.standard_normal(int(d * sr)); hi = min(hi, .47 * sr); x = signal.sosfilt(signal.butter(3, [lo, hi], 'band', fs=sr, output='sos'), x); t = np.arange(len(x)) / sr
        return norm(x * np.clip(t / a, 0, 1) * np.clip((d - t) / r, 0, 1))
    d1 = beat * U(.72, .86); add(hiss(.018, 2200, 5200, .002, .012), .0, .5)
    add(shout(rng, sr, d1, f0, [(0, .94), (.2, 1.05), (.8, 1), (1, .9)], [(0, 'n'), (.1, 'ee'), (1, 'ee')], attack=.018, release=.07, **g), .006)
    t2 = beat; add(hiss(.085, 1800, 9000, .03, .02), t2 - .075, .16)
    d2 = beat * U(.5, .62); add(shout(rng, sr, d2, f0 * .93, [(0, 1), (.25, 1.03), (1, .84)], [(0, 'eh'), (.6, 'eh'), (1, 'n')], attack=.02, release=.06, **g), t2)
    add(hiss(U(.16, .26), 4300, 10500, .03, .09), t2 + d2 - .02, .3)
    return norm(out)
