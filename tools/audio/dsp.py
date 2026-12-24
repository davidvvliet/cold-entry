"""Small numpy-only DSP kit for the COLD ENTRY sound build. No scipy needed.
Audio is float64 arrays: mono (n,) or stereo (n,2). Everything works at SR."""
import os, subprocess, numpy as np

SR = 44100
FFMPEG = os.environ.get('FFMPEG', 'ffmpeg')
RAW = os.environ.get('AUDIO_RAW', '/tmp/audio-raw')


def _env():
    e = dict(os.environ)
    # macOS strips DYLD_* through protected binaries, so it is passed under another name.
    if e.get('FF_DYLD'):
        e['DYLD_LIBRARY_PATH'] = e['FF_DYLD']
    return e


def load(path, start=None, dur=None, stereo=False):
    if not os.path.isabs(path):
        path = os.path.join(RAW, path)
    ch = 2 if stereo else 1
    cmd = [FFMPEG, '-v', 'error', '-nostdin', '-i', path]
    if start is not None: cmd += ['-ss', str(start)]
    if dur is not None: cmd += ['-t', str(dur)]
    cmd += ['-map', '0:a:0', '-vn', '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-']
    r = subprocess.run(cmd, capture_output=True, env=_env())
    if r.returncode: raise RuntimeError(f'{path}: {r.stderr.decode()[:300]}')
    x = np.frombuffer(r.stdout, np.float32).astype(np.float64)
    return x.reshape(-1, 2) if stereo else x


def encode(x, out, kbps):
    x = np.asarray(x, np.float32)
    ch = 2 if x.ndim == 2 else 1
    cmd = [FFMPEG, '-v', 'error', '-nostdin', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-',
           '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-compression_level', '0', '-joint_stereo', '1', '-write_xing', '1', '-id3v2_version', '0', out]
    r = subprocess.run(cmd, input=x.tobytes(), capture_output=True, env=_env())
    if r.returncode: raise RuntimeError(r.stderr.decode()[:300])


# ---------- level ----------
def db(v): return 20 * np.log10(max(float(v), 1e-9))
def lin(d): return 10 ** (d / 20)
def peak(x): return float(np.abs(x).max()) if len(x) else 0.0
def rms(x): return float(np.sqrt(np.mean(np.square(x)))) if len(x) else 0.0
def norm(x, d=-1.0): return x * (lin(d) / max(peak(x), 1e-9))
def n(sec): return int(round(sec * SR))


def _smooth_edges(f, lo, hi, slope):
    """Magnitude response of a gentle band pass; slope in dB/oct."""
    g = np.ones_like(f); k = slope / 6.0206
    ff = np.maximum(f, 1e-3)
    if lo: g *= 1 / np.sqrt(1 + (lo / ff) ** (2 * k))
    if hi: g *= 1 / np.sqrt(1 + (ff / hi) ** (2 * k))
    return g


def _fft_filter(x, gfun):
    m = len(x); pad = min(n(.25), m + 1)
    N = 1 << int(np.ceil(np.log2(m + 2 * pad)))
    f = np.fft.rfftfreq(N, 1 / SR); g = gfun(f)
    if x.ndim == 2: return np.stack([_fft_filter(x[:, c], gfun) for c in range(2)], 1)
    return np.fft.irfft(np.fft.rfft(x, N) * g, N)[:m]


def minphase(gfun, N=1 << 15):
    """Minimum-phase impulse for a magnitude response, so transients never pre-ring."""
    f = np.fft.rfftfreq(N, 1 / SR); mag = np.maximum(gfun(f), 1e-5)
    c = np.fft.irfft(np.log(mag), N); w = np.zeros(N); w[0] = 1; w[1:N // 2] = 2; w[N // 2] = 1
    return np.fft.irfft(np.exp(np.fft.rfft(c * w)), N)


def conv(x, h):
    if x.ndim == 2:
        hh = h if h.ndim == 2 else np.stack([h, h], 1)
        return np.stack([conv(x[:, c], hh[:, c]) for c in range(2)], 1)
    L = len(x) + len(h) - 1; N = 1 << int(np.ceil(np.log2(L)))
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)[:L]


def band(x, lo=None, hi=None, slope=12):
    return conv(x, minphase(lambda f: _smooth_edges(f, lo, hi, slope)))[:len(x)]


def eq(x, *pts):
    """Bell EQ: (freq, gain dB, width in octaves)."""
    def g(f):
        d = np.zeros_like(f); lf = np.log2(np.maximum(f, 1))
        for fc, gd, w in pts: d += gd * np.exp(-.5 * ((lf - np.log2(fc)) / (w / 2)) ** 2)
        return 10 ** (d / 20)
    return conv(x, minphase(g))[:len(x)]


def tilt(x, d, pivot=1000):
    """Spectral tilt, dB per octave."""
    return conv(x, minphase(lambda f: 10 ** (np.clip(d * np.log2(np.maximum(f, 20) / pivot), -40, 24) / 20)))[:len(x)]


# ---------- time ----------
def fade(x, a=.002, b=.02):
    x = np.array(x, float); na, nb = min(n(a), len(x)), min(n(b), len(x))
    wa = .5 - .5 * np.cos(np.linspace(0, np.pi, na)); wb = .5 + .5 * np.cos(np.linspace(0, np.pi, nb))
    if x.ndim == 2: wa, wb = wa[:, None], wb[:, None]
    if na: x[:na] *= wa
    if nb: x[-nb:] *= wb
    return x


def resample(x, ratio):
    """Speed up by ratio (>1 = higher and shorter), band-limited then cubic."""
    if abs(ratio - 1) < 1e-4: return x
    if ratio > 1: x = band(x, hi=SR / 2 / ratio * .95, slope=48)
    if x.ndim == 2: return np.stack([resample(x[:, c], ratio) for c in range(2)], 1)
    t = np.arange(0, len(x) - 3, ratio); i = t.astype(int); f = t - i
    p = np.concatenate([[x[0]], x, [0, 0, 0]])
    a, b, c, d = p[i], p[i + 1], p[i + 2], p[i + 3]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))


def mix(*layers, length=None):
    """layers: (signal, start seconds, gain dB)"""
    layers = [(s, max(0, t), g) for s, t, g in layers]
    L = max(n(t) + len(s) for s, t, g in layers)
    if length: L = max(L, n(length))
    st = any(s.ndim == 2 for s, _, _ in layers)
    y = np.zeros((L, 2) if st else L)
    for s, t, g in layers:
        if st and s.ndim == 1: s = np.stack([s, s], 1)
        i = n(t); y[i:i + len(s)] += s * lin(g)
    return y


def envelope(x, win=.005):
    m = np.abs(x) if x.ndim == 1 else np.abs(x).max(1)
    w = max(1, n(win)); pad = np.pad(m, (w // 2, w - w // 2 - 1), mode='edge')
    c = np.cumsum(np.insert(pad ** 2, 0, 0)); return np.sqrt(np.maximum(c[w:] - c[:-w], 0) / w)


def onsets(x, thr=-26, gap=.12, pre=.004, floor_mult=4.0):
    """Start times (seconds) and peaks of separate events."""
    e = envelope(x, .004); hop = n(.001); e = e[::hop]
    pk = np.percentile(e, 99.9); fl = np.percentile(e, 15)
    th = max(pk * lin(thr), fl * floor_mult); out = []; quiet = int(gap / .001); last = -10 ** 9; on = False
    for i, v in enumerate(e):
        if v > th:
            if not on and i - last > quiet: out.append(i)
            on = True; last = i
        else: on = False
    return [(max(0, i * .001 - pre), float(e[i:i + 150].max())) for i in out]


def cut(x, t0, t1, a=.0015, b=.03): return fade(x[max(0, n(t0)):n(t1)], a, b)


def trim(x, thr=-46, pre=.0015, tail=-58, a=.001, b=.03):
    """Remove leading silence and the dead tail."""
    e = envelope(x, .002); pk = e.max(); i = np.argmax(e > pk * lin(thr))
    j = len(e) - np.argmax(e[::-1] > pk * lin(tail))
    return fade(x[max(0, i - n(pre)):min(len(x), j + n(.01))], a, b)


# ---------- noise ----------
def denoise(x, noise=None, amount=1.6, floor=-18, nfft=1024):
    """Spectral gate. noise: a slice of the recording holding only noise, else the quietest frames."""
    if x.ndim == 2: return np.stack([denoise(x[:, c], None if noise is None else noise[:, c], amount, floor, nfft) for c in range(2)], 1)
    h = nfft // 4; w = np.hanning(nfft + 1)[:-1]; p = np.pad(x, (nfft, nfft * 2))
    F = np.array([np.fft.rfft(p[i:i + nfft] * w) for i in range(0, len(p) - nfft, h)]); M = np.abs(F)
    if noise is not None and len(noise) > nfft:
        N = np.array([np.abs(np.fft.rfft(noise[i:i + nfft] * w)) for i in range(0, len(noise) - nfft, h)]).mean(0)
    else:
        q = M[4:-8] if len(M) > 20 else M; o = np.argsort(q.sum(1))[max(1, len(q) // 50):max(3, len(q) // 8)]; N = q[o].mean(0)
    N = np.convolve(np.pad(N, 2, mode='edge'), np.ones(5) / 5, 'valid')
    G = np.clip(1 - (amount * N / np.maximum(M, 1e-12)) ** 2, 0, 1) ** .5
    G = np.maximum(G, lin(floor))
    # smooth the mask over time (fast open, slow close) and frequency to avoid musical noise
    for i in range(1, len(G)): G[i] = np.maximum(G[i], G[i - 1] * .72)
    k = np.array([1, 2, 3, 2, 1]) / 9.; G = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 2, mode='edge'), k, 'valid'), 1, G)
    y = np.zeros(len(p)); s = np.zeros(len(p))
    for j, i in enumerate(range(0, len(p) - nfft, h)):
        y[i:i + nfft] += np.fft.irfft(F[j] * G[j], nfft) * w; s[i:i + nfft] += w * w
    return (y / np.maximum(s, 1e-6))[nfft:nfft + len(x)]


# ---------- synthesis ----------
_rng = np.random.default_rng(1984)
def seed(k): 
    global _rng; _rng = np.random.default_rng(k)
def R(a, b): return float(_rng.uniform(a, b))
def white(sec): return _rng.standard_normal(n(sec))
def tt(sec): return np.arange(n(sec)) / SR
def decay(sec, t60, a=.0004):
    t = tt(sec); return (1 - np.exp(-t / max(a, 1e-5))) * 10 ** (-3 * t / t60)
def noise(sec, lo=None, hi=None, slope=12): return band(white(sec), lo, hi, slope)
def pink(sec):
    m = n(sec); N = 1 << int(np.ceil(np.log2(m))); f = np.fft.rfftfreq(N, 1 / SR); F = np.fft.rfft(_rng.standard_normal(N))
    F *= np.sqrt(20 / np.maximum(f, 20)); y = np.fft.irfft(F, N)[:m]; return y / np.std(y)
def sweep(sec, f0, f1, tau):
    """Sine gliding exponentially from f0 to f1."""
    f = f1 + (f0 - f1) * np.exp(-tt(sec) / tau); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def modes(sec, freqs, t60s, gains, det=0.0):
    """Struck-object resonator bank: sum of decaying partials with random phase."""
    t = tt(sec); y = np.zeros(len(t))
    for f, d, g in zip(freqs, t60s, gains):
        y += g * np.sin(2 * np.pi * f * (1 + R(-det, det)) * t + R(0, 6.28)) * 10 ** (-3 * t / d)
    return y * (1 - np.exp(-t / .0003))
def slow_noise(sec, hz):
    """Smooth random control signal, zero mean, unit variance."""
    k = max(4, int(sec * hz) + 4); p = _rng.standard_normal(k); t = np.linspace(0, k - 3.001, n(sec)); i = t.astype(int); f = t - i
    f = f * f * (3 - 2 * f); return p[i] * (1 - f) + p[i + 1] * f


def sat(x, drive=1.0): return np.tanh(x * drive) / np.tanh(drive)


def limit(x, ceil=-1.0, rel=.06, look=.0015):
    """Look-ahead peak limiter."""
    c = lin(ceil); m = np.abs(x) if x.ndim == 1 else np.abs(x).max(1)
    need = np.minimum(1, c / np.maximum(m, 1e-9)); L = n(look); w = np.pad(need, (0, L), constant_values=1)
    from numpy.lib.stride_tricks import sliding_window_view as sw
    g = sw(w, L + 1).min(1); k = np.exp(-1 / (rel * SR)); out = np.empty_like(g); v = 1.
    for i, q in enumerate(g):
        v = q if q < v else 1 - (1 - v) * k if q >= 1 else min(q, 1 - (1 - v) * k)
        out[i] = v
    out = np.convolve(np.pad(out, (L, 0), mode='edge'), np.ones(L + 1) / (L + 1), 'valid')
    y = x * (out if x.ndim == 1 else out[:, None]); return np.clip(y, -c, c)


def room(x, t60=.3, wet=-18, pre=.004, hf=4000, sec=None, k=7):
    """A little baked-in air for sounds that would otherwise be sterile."""
    sec = sec or t60 * 1.2; r = np.random.default_rng(k).standard_normal(n(sec)); t = tt(sec)
    h = band(r, 150, hf, 6) * 10 ** (-3 * t / t60); h /= np.sqrt(np.sum(h ** 2))
    return mix((x, 0, 0), (conv(x, h), pre, wet))


def loop(x, xf=1.5):
    """Seamless loop: equal-power crossfade of the tail into the head."""
    k = n(xf); a = np.linspace(0, np.pi / 2, k); w = np.sin(a); v = np.cos(a)
    if x.ndim == 2: w, v = w[:, None], v[:, None]
    y = np.array(x[:len(x) - k], float); y[:k] = x[:k] * w + x[len(x) - k:] * v
    return y


def widen(x, ms=(11, 17), amount=.5):
    """Decorrelated stereo from mono, for ambience only."""
    if x.ndim == 2: return x
    r = np.random.default_rng(3); L = 2048; out = []
    for c in range(2):
        ph = np.convolve(r.uniform(-np.pi, np.pi, L // 2 + 1), np.ones(9) / 9, 'same') * amount * 2.2; ph[0] = ph[-1] = 0
        h = np.roll(np.fft.irfft(np.exp(1j * ph), L), L // 2) * np.hanning(L); out.append(conv(x, h)[L // 2:L // 2 + len(x)])
    return np.stack(out, 1)


# ---------- measuring ----------
def centroid(x):
    x = x if x.ndim == 1 else x.mean(1); w = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
    return float((w * f).sum() / max(w.sum(), 1e-20))
def bands(x, edges=(20, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000)):
    """Energy per band in dB relative to the total."""
    x = x if x.ndim == 1 else x.mean(1); w = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); s = w.sum()
    return [round(10 * np.log10(max(w[(f >= a) & (f < b)].sum() / s, 1e-9)), 1) for a, b in zip(edges, edges[1:])]
def loud(x, win=.05):
    """Loudest short-term K-weighted level (dB). A one-shot loudness that matches the ear better than peak."""
    k = conv(x if x.ndim == 1 else x.mean(1), _KW)[:len(x)]; return db(envelope(k, win).max())
_KW = minphase(lambda f: _smooth_edges(f, 60, None, 12) * 10 ** ((4 / (1 + (1500 / np.maximum(f, 1)) ** 2)) / 20))
