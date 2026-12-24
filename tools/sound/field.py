"""ON THE FIELD: shoulder pads, bodies on grass, hands on leather, a foot on the ball, cleats, the count, the whistle.

A HIT IS NOISE, NOT NOTES (12-24, Bryan: "a lot of the collisions sound like bamboo sticks being hit together"). A pad used to be a hard shell that was
struck and rang: seven clear notes, two or three times within ten milliseconds, and that is what small sticks do. A pad is a shell over foam on a
man, and nothing about him rings. So the football games lead with something soft and heavy (EA's Longshot team hit a cushion and took the click off it)
and put the shell under it as a short slap. They also never play one finished recording: they draw one piece from each of several small banks, a little
apart, so no two tackles are the same. Here the banks are thud, pad, gear, oof and clack; FX.hit in v6-sound.js puts them together.
Nothing here goes deep: no booms.
"""
import numpy as np
from scipy import signal
import voice

SR = 32000
SND = {}
def snd(name, seed):
    def w(f): SND[name] = (f, seed); return f
    return w


def T(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo, min(hi, .47 * SR)], 'band', fs=SR, output='sos'), x)
def put(out, x, t, v=1.):
    i = int(t * SR); m = min(len(x), len(out) - i)
    if m > 0: out[i:i + m] += x[:m] * v
    return out
def tail(x, r=.02): n = int(r * SR); x = x.copy(); x[-n:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, n)); return x


def ring(rng, modes, d=.09, strike=.0006):
    """something hard is struck: a very short knock sets its own notes ringing. modes [(Hz, seconds to die, loudness)]"""
    t = T(d); n = len(t); k = rng.standard_normal(max(2, int(strike * SR))) * np.hanning(max(2, int(strike * SR)) + 2)[1:-1]; k /= np.sqrt(np.sum(k ** 2)) + 1e-9; x = np.zeros(n)
    for f, q, a in modes:
        if f < .46 * SR: x += a * np.exp(-t / q) * np.sin(2 * np.pi * f * t + rng.uniform(-.6, .6))
    return signal.fftconvolve(x, k)[:n]


def body(rng, f=230, q=.022, v=1.):
    """the weight behind it: short, and high enough that a phone plays it"""
    t = T(.13); U = rng.uniform; f *= U(.92, 1.1); return v * np.clip(t / .0015, 0, 1) * sum(a * np.exp(-t / (q * r)) * np.sin(2 * np.pi * (f * m) * (t + .10 * q * (1 - np.exp(-t / q))) + U(0, 1)) for m, r, a in ((1, 1, 1.), (1.62, .75, .65), (2.55, .5, .42)))


def bits(rng, d, n, lo=1500, hi=6500, fall=2.5):
    """loose things: buckles, straps, blades of grass. n tiny ticks in d seconds, fewer and fewer"""
    out = np.zeros(int((d + .02) * SR))
    for _ in range(n):
        t = d * rng.beta(1, fall); m = int(rng.uniform(.0012, .005) * SR); g = rng.standard_normal(m) * np.exp(-np.arange(m) / (m * .28)); put(out, g, t, 10 ** (rng.normal(-3, 6) / 20) * (1 - .7 * t / d))
    return band(out, lo, hi)


def oof(rng, hard=.5):
    """the breath knocked out of somebody: more air than voice"""
    U = rng.uniform; d = U(.11, .17) + .06 * hard; return .33 * voice.shout(rng, SR, d, U(120, 185), [(0, 1.15), (.2, 1.05), (1, .7)], [(0, 'uh'), (.4, 'uh'), (1, 'oh')], vt=U(.93, 1.03), tilt=1.5, breath=.7, gravel=.7, attack=.008, release=.08, wobble=.03)


def norm(x, peak=.9): return x / np.abs(x).max() * peak


# ── CONTACT ──
def even(x, ms):
    """noise is lumpy: by chance its loudest moment comes late, and one blow sounds like two. This irons the lumps out, so the blow is where it should be"""
    k = int(ms * SR / 1000) | 1; w = np.hanning(k + 2)[1:-1]; e = np.sqrt(np.convolve(np.pad(x ** 2, k, 'reflect'), w / w.sum(), 'same')[k:-k]); return x / (e + .25 * np.sqrt(np.mean(x ** 2)))
def lay(rng, lo, hi, up, q, o=2):
    """one layer of a blow: noise between lo and hi Hz, up milliseconds to its loudest (rounded, so it does not click), q milliseconds to a third of it"""
    d = (up + q * 7) / 1000 + .004; n = int(d * SR); x = signal.sosfiltfilt(signal.butter(o, [lo, min(hi, .46 * SR)], 'band', fs=SR, output='sos'), rng.standard_normal(n + 2000))[1000:1000 + n]
    t = np.arange(n) / SR; k = max(1, int(up / 1000 * SR)); e = np.exp(-np.maximum(0, t - up / 1000) / (q / 1000)); e[:k] *= np.sin(np.pi / 2 * np.arange(k) / k) ** 2; return even(x, max(1.6, 1100 / lo)) * e
def push(rng, f, q):
    """the weight: three low pushes, out of tune with each other and falling at once, so there is no note in it"""
    t = np.arange(int(q * 6 / 1000 * SR)) / SR; o = 0
    for r, g in ((1, 1.), (1.37, .6), (1.83, .42)): F = f * r * rng.uniform(.93, 1.07) * (1 + .35 * np.exp(-t / .009)); o = o + g * np.sin(2 * np.pi * np.cumsum(F) / SR + rng.uniform(0, .5))
    return o * np.exp(-t / (q / 1000)) * np.clip(t / .0022, 0, 1)
def cloth(rng, d, n, lo=800, hi=3400):
    """jerseys, straps and buckles settling: soft grains, fewer and quieter"""
    o = np.zeros(int((d + .03) * SR))
    for _ in range(n): m = int(rng.uniform(.007, .022) * SR); u = d * rng.beta(1.1, 2.8); put(o, rng.standard_normal(m) * np.hanning(m), u, 10 ** (rng.normal(0, 3) / 20) * (1 - .75 * u / d))
    o = band(o, lo, hi); return o / (np.sqrt(np.mean(o ** 2)) + 1e-9)
def near(rng, x, wet=.15):
    """the turf and the men around give a little of it back, and that glues the layers together"""
    o = np.concatenate([x, np.zeros(int(.04 * SR))]); b = signal.sosfilt(signal.butter(1, 2400, 'low', fs=SR, output='sos'), o)
    for _ in range(5): t = rng.uniform(.006, .038); i = int(t * SR); o[i:] += b[:-i] * wet * np.exp(-t / .03) * rng.choice([-1, 1])
    return o
def done(x, r=.03):
    x = signal.sosfiltfilt(signal.butter(2, 125, 'high', fs=SR, output='sos'), x); x[:16] *= np.linspace(0, 1, 16); return tail(x, r)


def thud(rng):
    """two bodies meet: what every hit is made of"""
    U = rng.uniform; B = U(.92, 1.09); o = np.zeros(int(.17 * SR)); put(o, lay(rng, 165 * B, 560 * B, 2.2, 19), .001, .8); put(o, lay(rng, 340 * B, 1350 * B, 1.4, 12, 1), .001, .66); put(o, push(rng, U(185, 220), 16), .001, .34); return done(near(rng, np.tanh(o * .9)))
def pad(rng):
    """the shells close on each other: a short flat slap"""
    U = rng.uniform; B = U(.9, 1.1); o = np.zeros(int(.07 * SR)); put(o, lay(rng, 560 * B, 2900 * B, .9, 7.5, 1), .001, 1.); put(o, lay(rng, 1300 * B, 4300, .5, 5), U(.0015, .004), .3); return done(np.tanh(o * .9), .02)
def clack(rng):
    """two helmets, only in the biggest: hollow, and over at once"""
    U = rng.uniform; B = U(.92, 1.08); o = np.zeros(int(.07 * SR)); put(o, lay(rng, 700 * B, 1900 * B, .6, 7, 1), .001, 1.); put(o, lay(rng, 1900 * B, 4600, .4, 3.5), .001, .6); return done(np.tanh(o * .9), .02)
def gear(rng): return done(cloth(rng, .15, 34), .04)
for i in range(4): snd(f'thud{i+1}', 200 + i)(thud); snd(f'pad{i+1}', 210 + i)(pad)
for i in range(3): snd(f'gear{i+1}', 220 + i)(gear); snd(f'oof{i+1}', 225 + i)(lambda r: tail(oof(r, .9), .03))
for i in range(2): snd(f'clack{i+1}', 228 + i)(clack)


def fall(rng, v=.6, slide=0.):
    """a body lands on grass: soft weight, a second one as the rest of him comes down, the grass giving way"""
    U = rng.uniform; d = .24 + .1 * v + slide; o = np.zeros(int(d * SR)); put(o, lay(rng, 150, 460, 4., 28 + 14 * v), .001, .8); put(o, push(rng, U(155, 178), 22), .001, .32); put(o, lay(rng, 300, 1300, 2.5, 17, 1), .003, .32); put(o, lay(rng, 130, 540, 4, 22), U(.05, .085), .42)
    put(o, cloth(rng, d * .75, int(70 + 300 * slide + 40 * v), 1100, 4800), .004, .1 + .08 * slide); return done(near(rng, o, .1), .06)
snd('fall1', 230)(lambda r: fall(r)); snd('fall2', 231)(lambda r: fall(r, .8)); snd('fall3', 232)(lambda r: fall(r, .4)); snd('slide', 233)(lambda r: fall(r, .6, .22))


def stiff(rng):
    """the heel of a hand on a chest plate: one flat pop"""
    B = rng.uniform(.92, 1.08); o = np.zeros(int(.17 * SR)); put(o, lay(rng, 430 * B, 2000 * B, 1., 9, 1), .001, .85); put(o, lay(rng, 160, 560, 2.5, 18), .001, .5); put(o, cloth(rng, .08, 14), .01, .07); return done(near(rng, np.tanh(o)))
snd('stiff1', 240)(stiff); snd('stiff2', 241)(stiff)


def grab(rng):
    """a hand gets hold of a jersey: cloth pulled tight, thread by thread"""
    d = .13; t = T(d); out = band(rng.standard_normal(len(t)), 1300, 5200) * (np.clip(t / .012, 0, 1) * np.exp(-t / .05)); r = 210 + 160 * t / d; out *= .35 + .65 * np.clip(np.sin(2 * np.pi * np.cumsum(r * (1 + .3 * voice.slow_noise(rng, len(t), 200))) / SR), 0, 1) ** 2; put(out, body(rng, 330, .010), .002, .16); return tail(out, .03)
snd('grab1', 260)(grab); snd('grab2', 261)(grab)


def glove(rng, hard):
    """leather into hands: a soft pat, or a flat smack when it was thrown hard"""
    B = rng.uniform(.92, 1.1); o = np.zeros(int(.12 * SR))
    if hard: put(o, lay(rng, 560 * B, 2900 * B, .9, 6.5, 1), .001, 1.); put(o, lay(rng, 180, 600, 2.4, 13), .0015, .5)
    else: put(o, lay(rng, 380 * B, 1500 * B, 2.2, 7, 1), .001, 1.); put(o, lay(rng, 180, 560, 2.6, 12), .0015, .55)
    put(o, cloth(rng, .05, 8, 900, 3600), .01, .06); return done(o)
snd('soft1', 270)(lambda r: glove(r, 0)); snd('soft2', 271)(lambda r: glove(r, 0)); snd('smack1', 272)(lambda r: glove(r, 1)); snd('smack2', 273)(lambda r: glove(r, 1))


def swat(rng):
    """a hand slaps the ball out of the air: the slap, and the ball answers because it is full of air"""
    U = rng.uniform; out = np.zeros(int(.16 * SR)); put(out, lay(rng, 800 * U(.9, 1.1), 3600, .7, 5, 1), 0, .8); t = T(.12); f = 395 * U(.94, 1.06); put(out, np.exp(-t / .013) * np.sin(2 * np.pi * f * (t + .003 * np.exp(-t / .006))), .0008, .34); put(out, np.exp(-t / .008) * np.sin(2 * np.pi * f * 1.9 * t), .0008, .3); return tail(out, .04)
snd('swat1', 280)(swat); snd('swat2', 281)(swat)


def foot(rng, hard=.7):
    """a boot through the ball: leather on leather, and the ball's own short note, falling as it gets its shape back"""
    U = rng.uniform; out = np.zeros(int(.24 * SR)); t = T(.2); f = 330 * U(.95, 1.05) * (1 + .5 * np.exp(-t / .011)); put(out, np.exp(-t / .024) * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.clip(t / .0008, 0, 1), 0, .62); put(out, np.exp(-t / .013) * np.sin(2 * np.pi * np.cumsum(f * 2.1) / SR), 0, .5)
    put(out, ring(rng, [(900 * U(.9, 1.1), .005, .8), (1750, .0035, .9), (3000, .002, .6), (4700, .0013, .3)], strike=.0009), 0, 1. + .4 * hard); put(out, bits(rng, .05, 14, 1200, 5000), .004, .2); return tail(out, .05)
snd('foot1', 290)(foot); snd('foot2', 291)(foot)


def cleat(rng):
    """one stride at full speed: studs into grass"""
    out = np.zeros(int(.085 * SR)); put(out, body(rng, 260, .009), 0, .34); put(out, bits(rng, .045, 26, 1100, 5200, 2.2), .001, .8); put(out, bits(rng, .02, 9, 700, 2600, 1.4), .03, .35); return tail(out, .02)
for i in range(3): snd(f'step{i+1}', 300 + i)(cleat)


def snapped(rng):
    """the ball into the quarterback's hands, and the two lines closing: one ragged crunch of bodies, with a few pads in it that are nobody's in particular"""
    U = rng.uniform; o = np.zeros(int(.5 * SR)); put(o, norm(glove(rng, 0)), 0, .16); put(o, lay(rng, 150, 800, 24, 62, 1), .085, .34); put(o, cloth(rng, .3, 90), .08, .07)
    for _ in range(9): u = .075 + .25 * rng.beta(1.5, 2.4); k = U(.15, .42); put(o, norm(thud(rng)), u, k); put(o, norm(pad(rng)), u + U(0, .006), k * U(.15, .5))
    return done(np.tanh(o * .9), .09)
snd('line1', 310)(snapped); snd('line2', 311)(snapped)


def bark(rng, beats, who=0):
    """the count: short, hard and without words. beats [(when, how long, pitch, loudness)]"""
    p = dict(vt=(.98, 1.03, .95)[who], tilt=.55, breath=.14, gravel=.55); f0 = (205, 178, 226)[who]; out = np.zeros(int((beats[-1][0] + beats[-1][1] + .05) * SR))
    for t, d, f, v in beats:
        h = band(rng.standard_normal(int(.03 * SR)), 900, 5200) * np.hanning(int(.03 * SR)); put(out, h, t, .10 * v); put(out, voice.shout(rng, SR, d, f0 * f, [(0, .92), (.25, 1.06), (1, .84)], [(0, 'uh'), (.7, 'uh'), (1, 'eh')], attack=.012, release=.022, wobble=.012, **p), t + .012, v)
        k = band(rng.standard_normal(int(.006 * SR)) * np.exp(-np.arange(int(.006 * SR)) / 50), 1800, 8000); put(out, k, t + d + .03, .5 * v)
    return out
snd('hut1', 320)(lambda r: bark(r, [(0, .15, 1, 1)], 0)); snd('hut2', 321)(lambda r: bark(r, [(0, .12, 1, .9), (.21, .15, 1.05, 1)], 1)); snd('hut3', 322)(lambda r: bark(r, [(0, .14, 1.03, 1)], 2)); snd('set', 323)(lambda r: bark(r, [(0, .2, .9, .9)], 0))


def pea(rng, d, f=3050., rise=.035, fall=.05):
    """a referee's whistle with a ball in it. The ball runs round and covers the hole forty times a second: each time the note dips and gets quieter.
    It slides up as he blows and drops off as he stops"""
    t = T(d); n = len(t); spin = 41 * (1 + .07 * voice.slow_noise(rng, n, .06 * SR)) * np.clip(t / .05, .35, 1); ph = np.cumsum(spin) / SR; c = np.clip(np.cos(2 * np.pi * ph), 0, 1) ** 1.5
    bow = np.clip(t / rise, 0, 1) ** .6 * np.clip((d - t) / fall, 0, 1) ** .7; F = f * (.80 + .20 * bow) * (1 - .040 * c) * (1 + .002 * voice.slow_noise(rng, n, .01 * SR)); p = 2 * np.pi * np.cumsum(F) / SR
    a = np.clip(t / .012, 0, 1) * np.clip((d - t) / fall, 0, 1) * (1 - .52 * c) * (1 + .06 * voice.slow_noise(rng, n, .004 * SR)); x = np.sin(p) + .16 * np.sin(2 * p + .5) + .07 * np.sin(3 * p); w = band(rng.standard_normal(n), 2200, 5200) * .10
    return tail((x + w) * a, .01)
snd('whistle1', 330)(lambda r: pea(r, .36)); snd('whistle2', 331)(lambda r: pea(r, .30, 2960)); snd('whistle3', 332)(lambda r: pea(r, .78, 3020))


def render(name):
    f, seed = SND[name]; return norm(f(np.random.default_rng(seed)))
