"""WHAT THE CROWD DOES: the scores. Each one says how many people join in, when, with which words and for how long."""
import numpy as np
from scipy import signal
from stands import Stand, SR, clap, stamp, whistle, level, BEAT

CLIPS = {}
def clip(name, seed, loop=False):
    def w(f): CLIPS[name] = (f, seed, loop); return f
    return w


TONE = signal.firwin2(255, [0, 1000, 2000, 3000, 4000, 6000, 8000, SR / 2], [10 ** (v / 20) for v in (0, 0, 2, 4, 6, 9, 11, 11)], fs=SR)   # the microphone hangs in front of them, not behind: brighter


def finish(x, loop=False, fade=.6, start=.004, hp=170):
    """off the bottom (phones cannot play it and it only sounds like wind), the top opened, a soft ceiling, a clean end"""
    b = signal.butter(2, hp, 'high', fs=SR, output='sos'); m = len(TONE) // 2
    x = signal.fftconvolve(np.concatenate([x[-m:], x, x[:m]]) if loop else np.pad(x, m), TONE, 'valid')
    if loop: x = signal.sosfilt(b, np.concatenate([x, x]))[len(x):]
    else:
        x = signal.sosfilt(b, x); n = int(fade * SR); x[-n:] *= .5 + .5 * np.cos(np.linspace(0, np.pi, n)); m = int(start * SR); x[:m] *= np.linspace(0, 1, m)
    r = np.sqrt(np.mean(np.sort(np.abs(x))[-len(x) // 3:] ** 2)); x = x / r * .30; return np.tanh(x * .95) / .95


JOY = dict(yeah=.34, aah=.27, woo=.22, hey=.05, scream=.07, go=.05)
CLOSE = dict(yeah=.36, go=.2, woo=.24, hey=.12, aah=.08)

def front(s, B, n, v, start=None, stay=(1.6, 4.6), words=CLOSE, lev=((0, 1), (1, 1)), **k):
    """the rows right by the microphone: few enough to be heard one by one, and together about as loud as everybody behind them. Several hundred people
    who are all equally loud add up to a hiss again, only one with a mouth: without these rows a roar measured like two hundred of them (heads() in measure.py)"""
    return s.people(B, n, words, start, stay, gap=(.12, .7), lev=[(t, a * v) for t, a in lev], near=9, far=17, spread=3, top=3, **k)

def td(B, rng):
    """a touchdown: everybody at once, louder for a second, then hoarse, then hands and whistles"""
    s = Stand(rng, 6.6); L = ((0, .95), (.35, 1.35), (1.0, 1.3), (1.9, .92), (3.1, .66), (4.6, .45), (6.6, .32))
    s.people(B, 480, JOY, (.14, .5), (1.0, 3.8), first=dict(yeah=.5, aah=.36, scream=.08, woo=.06), lev=L, wave=(4, .07)).people(B, 80, dict(woo=.5, yeah=.35, hey=.15), (1.4, 4.7, 0), (.3, 1.8), lev=L, wave=(3, .06))
    front(s, B, 14, 1.85, (.2, .5), (2.2, 5.2), lev=L, first=dict(yeah=.7, aah=.2, woo=.1))
    s.hands(300, (.7, 3.2), (1.8, 4.6), .8, lev=((0, 1), (4, 1), (6.6, .6))).whistles(12, (.4, 5.2), .5, near=34); return finish(s.mix(), fade=1.3)
clip('td1', 21)(td); clip('td2', 22)(td)


@clip('roar', 31, True)
def roar(B, rng):
    """a runner is loose: a roar that can go on as long as the play does. The page turns it up as he gets closer"""
    s = Stand(rng, 5.6, near=9, wrap=True); s.people(B, 400, dict(aah=.36, yeah=.28, go=.14, woo=.11, scream=.08, hey=.03), None, (1.2, 4.2), gap=(.1, .6), wave=(3.2, .08), top=.95); front(s, B, 12, 1.75, wave=(2.2, .06)).hands(40, None, (1.5, 4.), .5).whistles(5, None, .4, near=45); return finish(s.mix(), True)


def big(B, rng):
    """a big play: a sudden roar that lets go after two seconds"""
    s = Stand(rng, 4.1); L = ((0, .95), (.4, 1.25), (1.1, 1.), (2.2, .58), (4.1, .28))
    s.people(B, 330, JOY, (.17, .45), (.5, 2.1), first=dict(yeah=.52, aah=.32, woo=.09, scream=.07), lev=L, wave=(4, .06)).people(B, 40, dict(woo=.6, yeah=.4), (1., 3.2), (.2, .9), lev=L)
    front(s, B, 11, 1.6, (.2, .45), (1., 3.), lev=L, first=dict(yeah=.7, aah=.2, woo=.1))
    s.hands(230, (.6, 1.8), (1.1, 2.9), .8, lev=((0, 1), (2.4, 1), (4.1, .5))).whistles(7, (.4, 2.9), .45, near=36); return finish(s.mix(), fade=1.1)
clip('big1', 41)(big); clip('big2', 48)(big)


def cheer(B, rng):
    """a first down, a good gain: a short cheer and hands"""
    s = Stand(rng, 2.7); L = ((0, .95), (.4, 1.1), (1.2, .58), (2.7, .28))
    s.people(B, 130, dict(yeah=.5, woo=.28, hey=.1, aah=.12), (.2, .45), (.2, 1.), first=dict(yeah=.62, aah=.18, woo=.2), lev=L, wave=(5, .05))
    front(s, B, 7, .62, (.24, .45), (.5, 1.6), lev=L, first=dict(yeah=.7, woo=.3)).hands(210, (.3, .9), (.8, 2.), 1., lev=((0, 1), (1.4, 1), (2.7, .45))).whistles(4, (.3, 1.9), .4, near=38); return finish(s.mix(), fade=.9)
clip('cheer1', 51)(cheer); clip('cheer2', 52)(cheer); clip('cheer3', 53)(cheer)


def ooh(B, rng):
    """the ball is in the air a long time"""
    s = Stand(rng, 2.5, near=6); s.people(B, 150, dict(ooh=.86, ohh=.05, go=.09), (.26, .45), (.9, 1.9), gap=(.05, .2), lev=((0, .6), (1.6, 1), (2.5, 1)), spread=6); front(s, B, 9, 1.7, (.3, .45), (.9, 1.9), dict(ooh=1), lev=((0, .6), (1.6, 1), (2.5, 1))); return finish(s.mix(), fade=.45)
clip('ooh1', 61)(ooh); clip('ooh2', 62)(ooh)


def aww(B, rng):
    """it went wrong: everybody lets his breath go"""
    s = Stand(rng, 2.4, near=6); s.people(B, 150, dict(aww=.72, ohh=.28), (.24, .4), (.1, .9), gap=(.3, .8), first=dict(aww=.82, ohh=.18), lev=((0, 1), (.8, .9), (1.6, .45), (2.4, .25)), quit=.6, spread=6)
    front(s, B, 9, 1.7, (.26, .4), (.1, .9), dict(aww=.7, ohh=.3), lev=((0, 1), (.8, .9), (1.6, .45), (2.4, .25)), quit=.6); return finish(s.mix(), fade=.7)
clip('aww1', 71)(aww); clip('aww2', 72)(aww)


def ohh(B, rng):
    """a big hit"""
    s = Stand(rng, 1.6, near=6); s.people(B, 150, dict(ohh=.85, ooh=.08, aww=.07), (.15, .36), (.05, .25), lev=((0, 1), (1, .7), (1.6, .4)), quit=.85, spread=6)
    front(s, B, 9, 1.35, (.17, .32), (.05, .25), dict(ohh=1), quit=.85).people(B, 18, dict(woo=.5, yeah=.5), (.5, .9, 0), (.1, .3), near=14, lev=((0, .6), (1.6, .45)), spread=3).hands(40, (.55, .9), (.4, .9), .6); return finish(s.mix(), fade=.7)
clip('ohh1', 86)(ohh); clip('ohh2', 82)(ohh)


@clip('boo', 91)
def boo(B, rng):
    s = Stand(rng, 3.2, near=6); s.people(B, 160, dict(boo=.93, aww=.07), (0., 1.0, 0), (.6, 1.6), gap=(.15, .5), lev=((0, .8), (.9, 1), (2.1, .85), (3.2, .4)))
    front(s, B, 9, 1.2, (.1, .9, 0), (.6, 1.6), dict(boo=1), lev=((0, .8), (.9, 1), (2.1, .85), (3.2, .4))).whistles(7, (.4, 2.4), .4, near=40); return finish(s.mix(), fade=1.)


@clip('wall', 101, True)
def wall(B, rng):
    """third down, the visitors at the line: everybody makes noise. The page builds it up until the snap"""
    s = Stand(rng, 5.7, near=9, wrap=True); s.people(B, 440, dict(aah=.4, ohh=.12, hey=.14, woo=.14, boo=.06, yeah=.08, scream=.06), None, (1.2, 4.6), gap=(.1, .6), wave=(4, .09), top=.95); front(s, B, 13, 1.65, words=dict(hey=.3, aah=.24, yeah=.12, woo=.16, go=.06, boo=.12), wave=(2.4, .07)).hands(150, None, (2., 5.), .8).whistles(12, None, .5, near=36); return finish(s.mix(), True)


def chant(B, rng, bars=1):
    """DE - FENSE, (stamp stamp): a block of a few hundred, half a second a beat, nobody quite together"""
    bar = BEAT * 4; s = Stand(rng, bar + .8, near=9, far=95)
    for _ in range(230):
        d = s.seat(); u = rng.random(); sex = 'm' if u < .62 else 'f' if u < .94 else 'k'; L = B['defense'][sex]; me = np.exp(rng.normal(0, .02)); x = L[rng.integers(len(L))]; m = int(len(x) / me)
        s.put(np.interp(np.arange(m) * me, np.arange(len(x)), x) / 3000., .06 + rng.normal(0, .045) - d / 343 * .55, d, 10 ** (rng.normal(0, 4) / 20))
        if rng.random() < .75:
            o = rng.normal(0, .028) - d / 343 * .55; hand = rng.random() < .62; c = clap(rng) if hand else stamp(rng)
            for b in (2, 2.5): s.put(c, .06 + b * BEAT + o + rng.normal(0, .012), d, (4.2 if hand else 4.6) * 10 ** (rng.normal(0, 3) / 20))
    return finish(s.mix(), fade=.7)
clip('defense1', 111)(chant); clip('defense2', 112)(chant)


def murmur(B, rng):
    """between plays: people talk, somebody claps, a shout far off. Used now and then, never round and round"""
    s = Stand(rng, 4.2, near=8, far=60); F = ((0, .0), (1.0, 1), (3.0, 1), (4.2, .15))
    s.people(B, 85, dict(talk=1), (-.8, 3.3, 0), (.6, 3.2), gap=(.2, 1.2), lev=F, spread=5).people(B, 3, dict(hey=.4, woo=.4, yeah=.2), (.8, 3.2, 0), (.05, .1), near=48, lev=((0, 1.5), (4.2, 1.5))).hands(7, (.3, 2.6), (.5, 1.4), .5, near=20, lev=F); return finish(s.mix(), fade=1.4, start=.5, hp=190)
clip('murmur1', 121)(murmur); clip('murmur2', 122)(murmur)


def claps(B, rng):
    """hands dying out"""
    s = Stand(rng, 3.0); s.hands(230, (-.3, .5), (.7, 2.9), 1., lev=((0, .9), (.6, 1), (3.0, .5))).people(B, 9, dict(woo=.55, yeah=.45), (.1, 1.8, 0), (.05, .2), lev=((0, .8), (3.0, .5))).whistles(2, (.3, 1.6), .35, near=45); return finish(s.mix(), fade=1.)
clip('claps1', 131)(claps)


# ── ONE PERSON, CLOSE BY ── the page strews these over a cheer, somewhere left or right, a little higher or lower, so that no two cheers are the same
NEAR = [('yeah', 'm', 3), ('yeah', 'f', 8), ('woo', 'm', 5), ('woo', 'f', 2), ('hey', 'm', 4)]
def single(kind, sex, i, n):
    def f(B, rng):
        L = [x for x in B[kind][sex] if .45 * SR < len(x) < 1.0 * SR]; x = L[(i * 7) % len(L)] / 3000.; s = Stand(rng, len(x) / SR + .28); s.put(x, 0, 17., 1.); return finish(s.mix(wet=(.12, .3)), fade=.3)
    return clip(n, 140 + i)(f)
for k, (a, b, i) in enumerate(NEAR): single(a, b, i, f'near{k + 1}')
def pipe(kind, n):
    def f(B, rng): x = whistle(rng, kind=kind); s = Stand(rng, len(x) / SR + .28); s.put(x, 0, 26., 1.); return finish(s.mix(wet=(.12, .4)), fade=.3)
    return clip(n, 160 + kind)(f)
for k in range(3): pipe(k, f'pipe{k + 1}')


def render(B, name):
    f, seed, loop = CLIPS[name]; return f(B, np.random.default_rng(seed)), loop
