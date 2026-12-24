"""NUMBERS AND PICTURES, because nobody who made this can hear it. Every clip next to plain noise with the same tone and the same
rise and fall: a crowd is made of people, so it must not measure or look like that noise.

python measure.py file.wav [file.wav ...] [--png sheet.png]
"""
import sys, wave
import numpy as np
from scipy import signal


def read(f):
    if not f.endswith('.wav'):
        import subprocess
        r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip(); sr = int(r)
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-'], capture_output=True).stdout; return np.frombuffer(b, np.float32).astype(float), sr
    w = wave.open(f); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768; return x.reshape(-1, w.getnchannels()).mean(1), w.getframerate()


def octaves(x, sr, bands=(125, 250, 500, 1000, 2000, 4000, 8000)):
    P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / sr); return np.array([10 * np.log10(P[(f >= c / 2 ** .5) & (f < c * 2 ** .5)].sum() / P.sum() + 1e-9) for c in bands])


def noise_like(x, sr, seed=1):
    """plain noise with the same tone and the same loudness over time: what the old crowd was made of"""
    X = np.abs(np.fft.rfft(x)); k = max(3, len(X) // 400); S = np.convolve(X, np.ones(k) / k, 'same'); n = np.fft.irfft(S * np.exp(2j * np.pi * np.random.default_rng(seed).random(len(X))), len(x)); e = env(x, sr, .25); m = env(n, sr, .25)
    n = n * e / (m + 1e-9); return n * np.sqrt(np.mean(x ** 2) / np.mean(n ** 2))


def env(x, sr, s):
    w = signal.windows.hann(int(s * sr) | 1); return np.sqrt(np.maximum(1e-12, signal.fftconvolve(x * x, w / w.sum(), 'same')))


def grain(x, sr):
    """how much of the sound sits in its loudest one percent of moments-and-pitches. Plain noise always gives 5 to 6 percent; single voices, claps and
    whistles stick out of a crowd, so a crowd gives more"""
    f, t, Z = signal.stft(x, sr, nperseg=int(.043 * sr), noverlap=int(.022 * sr)); P = np.abs(Z) ** 2; P = P[(f > 250) & (f < 6000)]; b = signal.fftconvolve(P, np.ones((23, 15)) / 345, 'same')
    loud = P.sum(0) > .02 * P.sum(0).max(); Q = (P / (b + 1e-12))[:, loud].ravel(); Q = np.sort(Q)[::-1]; return 100 * Q[:max(1, len(Q) // 100)].sum() / Q.sum()


def heads(x, sr):
    """HOW MANY PEOPLE DOES IT SOUND LIKE: the share of the sound, 300 to 4000 Hz, that sits in lines which last (the overtones of single voices), 8 dB and
    more over what is round them. Counted with people who are all equally loud: 10 of them give 54 percent, 30 give 14, 100 give 3, noise 0.1. So
    a big crowd in which nobody stands out is a hiss to the ear; keep every clip above 6, and what comes out of the page above 4"""
    from scipy.ndimage import median_filter
    n = int(.09 * sr); f, t, Z = signal.stft(x, sr, nperseg=n, noverlap=n * 3 // 4); P = np.abs(Z) ** 2; P = P[(f > 300) & (f < 4000)]; r = P / (median_filter(P, (2 * int(round(130 / f[1])) + 1, 1)) + 1e-15)
    lasts = np.minimum(np.minimum(r[:, 2:], r[:, 1:-1]), r[:, :-2]) > 7; loud = P.sum(0)[1:-1] > P.sum(0).max() * .04; q = P[:, 1:-1]; return 100 * (q * lasts)[:, loud].sum() / q[:, loud].sum()


def alive(x, sr):
    """how much each octave moves by itself from one twentieth of a second to the next (dB); noise only shivers"""
    out = []
    for c in (500, 1000, 2000):
        y = signal.sosfiltfilt(signal.butter(3, [c / 2 ** .5, c * 2 ** .5], 'band', fs=sr, output='sos'), x); n = int(.05 * sr); m = len(y) // n; e = 10 * np.log10(np.mean(y[:m * n].reshape(m, n) ** 2, 1) + 1e-12); g = e > e.max() - 25; d = e - np.convolve(np.pad(e, 6, 'edge'), np.ones(13) / 13, 'valid'); out.append(np.std(d[g]))
    return float(np.mean(out))


def onsets(x, sr):
    """how many separate beginnings a second stand out, counted in six bands"""
    k = 0
    for lo, hi in ((300, 500), (500, 800), (800, 1300), (1300, 2100), (2100, 3400), (3400, 6000)):
        y = np.abs(signal.hilbert(signal.sosfiltfilt(signal.butter(3, [lo, hi], 'band', fs=sr, output='sos'), x))); y = signal.sosfiltfilt(signal.butter(2, 30, fs=sr, output='sos'), y)[::sr // 200]; y = 20 * np.log10(np.maximum(y, y.max() * 1e-3))
        r = y[8:] - y[:-8]; p, _ = signal.find_peaks(r, height=6, distance=10); k += np.sum(y[p + 8] > y.max() - 20)
    return k / (len(x) / sr)


def shape(x, sr):
    """seconds to the peak, seconds from the peak until it is 10 dB quieter"""
    e = 20 * np.log10(env(x, sr, .2)); p = int(np.argmax(e)); q = np.nonzero(e[p:] < e[p] - 10)[0]; return p / sr, (q[0] / sr if len(q) else float('nan'))


def row(name, x, sr):
    n = noise_like(x, sr); o = octaves(x, sr); P = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / sr); mid = 100 * P[(f >= 300) & (f <= 3000)].sum() / P.sum(); a, b = shape(x, sr); i = np.argsort(P)[::-1]
    return f"{name:<10}{len(x)/sr:5.1f}s peak {20*np.log10(np.abs(x).max()+1e-9):6.1f} rms {20*np.log10(np.sqrt(np.mean(x**2))+1e-9):6.1f} | " + ' '.join('%5.1f' % v for v in o - o.max()) + f" | 300-3000 {mid:3.0f}% | heads {heads(x, sr):4.1f}% | grain {grain(x, sr):4.1f} (noise {grain(n, sr):3.1f}) | moves {alive(x, sr):3.1f} dB ({alive(n, sr):3.1f}) | onsets {onsets(x, sr):4.1f}/s ({onsets(n, sr):3.1f}) | peak at {a:3.1f}s, -10 dB after {b:3.1f}s"


def picture(items, out, top=8000, w=520, h=230):
    """time across, pitch up, loudness as light: every sound above, plain noise like it below"""
    from PIL import Image, ImageDraw
    cols = 3; rows = (len(items) + cols - 1) // cols; I = Image.new('RGB', (cols * w, rows * (2 * h + 34)), (14, 14, 18)); d = ImageDraw.Draw(I); R = np.array([(0, 0, 4), (40, 11, 84), (101, 21, 110), (159, 42, 99), (212, 72, 66), (245, 125, 21), (250, 193, 39), (252, 255, 164)], float)
    for k, (name, x, sr) in enumerate(items):
        X, Y = (k % cols) * w, (k // cols) * (2 * h + 34); d.text((X + 6, Y + 3), f'{name}  {len(x)/sr:.1f} s   above: the sound, below: plain noise of the same tone', fill=(230, 230, 230)); ref = None
        for j, y in enumerate((x, noise_like(x, sr))):
            f, t, Z = signal.stft(y, sr, nperseg=int(.04 * sr), noverlap=int(.03 * sr)); P = 20 * np.log10(np.abs(Z[f <= top]) + 1e-9); ref = P.max() if ref is None else ref; u = np.clip((P - ref + 62) / 62, 0, 1)[::-1] * (len(R) - 1); a = np.minimum(u.astype(int), len(R) - 2)
            C = (R[a] + (R[a + 1] - R[a]) * (u - a)[..., None]).astype(np.uint8); I.paste(Image.fromarray(C).resize((w - 6, h - 4), Image.BILINEAR), (X + 3, Y + 18 + j * h))
    I.save(out)


if __name__ == '__main__':
    a = sys.argv[1:]; png = None
    if '--png' in a: i = a.index('--png'); png = a[i + 1]; del a[i:i + 2]
    print('octaves:   125 250 500 1k 2k 4k 8k, dB under the loudest one'); its = []
    for f in a:
        x, sr = read(f); name = f.replace('\\', '/').split('/')[-1].rsplit('.', 1)[0]; print(row(name, x, sr)); its.append((name, x, sr))
    if png: picture(its, png)
