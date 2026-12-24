"""ON THE FIELD: shoulder pads, helmets, bodies on grass, hands on leather, a foot on the ball, cleats, the count, the whistle.

A pad is a plastic shell over foam: when two of them meet it is not one bang but two or three hard clicks a few thousandths of a second apart,
the breath that gets knocked out, and the loose bits rattling after. Nothing here rings below 170 Hz: no booms.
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


def plastic(rng, big=0.):
    """one shell meeting another. Each time other places touch, so each time other notes"""
    U = rng.uniform; b = U(.88, 1.14) * (1 - .16 * big)
    return ring(rng, [(f * b * U(.93, 1.07), q * U(.7, 1.3) * (1 + .4 * big), a * U(.5, 1.1)) for f, q, a in ((860, .0085, .75), (1340, .0075, 1.), (1980, .0055, .95), (2750, .0042, .8), (3700, .003, .6), (5100, .002, .42), (7300, .0013, .25))])


def helmet(rng):
    """a helmet: a bigger, thinner shell. It says "clack" and is hollow"""
    U = rng.uniform; b = U(.92, 1.1); return ring(rng, [(f * b * U(.97, 1.03), q * U(.8, 1.2), a) for f, q, a in ((690, .014, .8), (1120, .012, 1.), (1730, .009, .85), (2640, .0065, .8), (3900, .004, .55), (5600, .0025, .3))], .12)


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


def pads(rng, v):
    """two men in shoulder pads run into each other. v 0-1 how hard"""
    U = rng.uniform; out = np.zeros(int((.2 + .2 * v) * SR)); t = .001
    for k in range(2 + (rng.random() < .35 + .6 * v)): put(out, plastic(rng, v), t, (1, U(.55, .95), U(.35, .7))[k] * (.55 + .45 * v)); t += U(.0032, .0095)
    if v > .75: put(out, helmet(rng), U(0, .006), .95)
    put(out, body(rng, 285 - 60 * v, .014 + .012 * v), .0012, .30 + .34 * v); put(out, bits(rng, .07 + .09 * v, int(10 + 22 * v)), .012, .16 + .1 * v)
    if v > .3: put(out, oof(rng, v), U(.018, .034), .10 + .13 * v)
    return tail(out, .05)
for i in range(3): snd(f'tap{i+1}', 200 + i)(lambda r: pads(r, .18)); snd(f'hit{i+1}', 210 + i)(lambda r: pads(r, .55)); snd(f'crack{i+1}', 220 + i)(lambda r: pads(r, 1.))


def fall(rng, v=.6, slide=0.):
    """a body lands on grass: soft weight, pads knocking on him, the grass giving way"""
    U = rng.uniform; d = .2 + .1 * v + slide; out = np.zeros(int(d * SR)); put(out, body(rng, 240, .021), .001, .55); put(out, body(rng, 330, .015), U(.03, .055), .32)
    put(out, plastic(rng) * .5, U(.004, .012), .52 + .2 * v); put(out, bits(rng, d * .8, int(60 + 260 * slide + 40 * v), 700, 4200, 1.6 if slide else 2.6), .004, .5); return tail(out, .06)
snd('fall1', 230)(lambda r: fall(r)); snd('fall2', 231)(lambda r: fall(r, .8)); snd('fall3', 232)(lambda r: fall(r, .4)); snd('slide', 233)(lambda r: fall(r, .6, .22))


def stiff(rng):
    """the heel of a hand on a chest plate: one flat pop"""
    out = np.zeros(int(.17 * SR)); U = rng.uniform; put(out, ring(rng, [(560 * U(.9, 1.1), .008, .7), (1050 * U(.9, 1.1), .007, 1.), (1750, .0045, .8), (2800, .003, .5)], strike=.0011), 0, .9); put(out, body(rng, 320, .010), 0, .2); put(out, bits(rng, .09, 16, 900, 4500), .01, .2); return tail(out, .04)
snd('stiff1', 240)(stiff); snd('stiff2', 241)(stiff)


def truck(rng):
    """straight through him: the crack, his breath, and a second knock as he goes under"""
    out = np.zeros(int(.42 * SR)); put(out, pads(rng, .9), 0, 1.); put(out, pads(rng, .35), rng.uniform(.075, .1), .55); put(out, oof(rng, 1), .05, .2); return tail(out, .06)
snd('truck1', 250)(truck); snd('truck2', 251)(truck)


def grab(rng):
    """a hand gets hold of a jersey: cloth pulled tight, thread by thread"""
    d = .13; t = T(d); out = band(rng.standard_normal(len(t)), 1300, 5200) * (np.clip(t / .012, 0, 1) * np.exp(-t / .05)); r = 210 + 160 * t / d; out *= .35 + .65 * np.clip(np.sin(2 * np.pi * np.cumsum(r * (1 + .3 * voice.slow_noise(rng, len(t), 200))) / SR), 0, 1) ** 2; put(out, body(rng, 330, .010), .002, .16); return tail(out, .03)
snd('grab1', 260)(grab); snd('grab2', 261)(grab)


def glove(rng, hard):
    """leather into hands: a soft pat, or a crisp smack when it was thrown hard"""
    U = rng.uniform; out = np.zeros(int(.12 * SR))
    if hard: put(out, ring(rng, [(610 * U(.9, 1.1), .008, .8), (1180 * U(.9, 1.1), .006, 1.), (2050 * U(.9, 1.1), .0035, .8), (3300, .0022, .5), (4900, .0014, .3)], strike=.0009), 0); put(out, ring(rng, [(900, .005, .7), (1700, .004, .6)], strike=.001), U(.006, .011), .5)
    else: put(out, ring(rng, [(520 * U(.9, 1.1), .008, .9), (960 * U(.9, 1.1), .006, 1.), (1700, .0035, .55), (2600, .002, .25)], strike=.0019), 0); put(out, bits(rng, .03, 8, 800, 3000), .003, .15)
    return tail(out, .03)
snd('soft1', 270)(lambda r: glove(r, 0)); snd('soft2', 271)(lambda r: glove(r, 0)); snd('smack1', 272)(lambda r: glove(r, 1)); snd('smack2', 273)(lambda r: glove(r, 1))


def swat(rng):
    """a hand slaps the ball out of the air: the slap, and the ball answers because it is full of air"""
    U = rng.uniform; out = np.zeros(int(.16 * SR)); put(out, ring(rng, [(1250 * U(.9, 1.1), .004, .9), (2300, .003, .8), (3800, .0018, .5)], strike=.0008), 0); t = T(.12); f = 395 * U(.94, 1.06); put(out, np.exp(-t / .013) * np.sin(2 * np.pi * f * (t + .003 * np.exp(-t / .006))), .0008, .34); put(out, np.exp(-t / .008) * np.sin(2 * np.pi * f * 1.9 * t), .0008, .3); return tail(out, .04)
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
    """the ball into the quarterback's hands, and the two lines coming together: a scatter of small pads, no single one"""
    U = rng.uniform; out = np.zeros(int(.42 * SR)); put(out, glove(rng, 0), 0, .35)
    for _ in range(9): put(out, pads(rng, U(.1, .3)), .075 + .26 * rng.beta(1.3, 2.4), U(.22, .6))
    return tail(out, .08)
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
