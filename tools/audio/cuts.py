"""Access to the raw recordings by short name, remembering which ones each sound used (that list becomes docs/SOUNDS.md)."""
import glob, os, functools
from dsp import *
USED = set()

@functools.lru_cache(None)
def path(k):
    k = str(k)
    if k.isdigit(): return f'{RAW}/fsd/{k}.wav'
    if len(k) == 5 and k[1] == '_': return f'{RAW}/ff/{k}.wav'
    m = glob.glob(f'{RAW}/ia/*{k}*')
    if len(m) != 1: raise LookupError(f'{k}: {len(m)} matches {[os.path.basename(x) for x in m][:4]}')
    return m[0]

@functools.lru_cache(12)
def _whole(p, st): return load(p, stereo=st)

def raw(k, t0=0, t1=None, stereo=False):
    p = path(k); USED.add(os.path.relpath(p, RAW)); x = _whole(p, stereo)
    return np.array(x[n(t0):n(t1) if t1 is not None else None])

def ev(k, t0, sec, pre=.003, a=.0012, b=None, thr=-30):
    """One event: search the true onset near t0, start `pre` before it, keep sec seconds, fade out."""
    x = raw(k, max(0, t0 - .02), t0 + sec + .06); e = envelope(x, .0015); w = e[:n(.02 + min(sec, .12))]
    i = int(np.argmax(w > w.max() * lin(thr))); s = max(0, i - n(pre))
    return fade(x[s:s + n(sec)], a, b if b is not None else sec * .45)

def unit(x, d=0): return x * (lin(d) / max(peak(x), 1e-9))
def shape(x, t60, hold=0.0):
    """Impose an exponential decay after `hold` seconds: tightens a recorded hit."""
    t = np.maximum(0, np.arange(len(x)) / SR - hold); return x * 10 ** (-3 * t / t60)
def nb(sec, lo, hi, t60, a=.0004, slope=12): return unit(noise(sec, lo, hi, slope) * decay(sec, t60, a))
def gas(sec, hi=7000, mid=2600, low=700, th=.05, tm=.1, tl=.14, a=.0008):
    """Escaping propellant: the top closes first, so the hiss falls in pitch as it dies."""
    return unit(nb(sec, mid, hi, th, a) * .8 + nb(sec, low, mid, tm, a) + nb(sec, 180, low, tl, a * 2) * .9)
def grit(sec, rate, lo, hi, dens=.25, t=.004):
    """Falling debris: a thinning shower of tiny ticks."""
    y = np.zeros(n(sec) + n(.2)); tm = 0
    while True:
        tm += -np.log(max(R(0, 1), 1e-6)) / (rate * np.exp(-tm / (sec * dens)))
        if tm >= sec: break
        d = t * R(.4, 2); f = lo * (hi / lo) ** R(0, 1)
        k = noise(d * 2, f * .6, min(f * 1.7, 18000)) * decay(d * 2, d); y[n(tm):n(tm) + len(k)] += k * lin(R(-22, 0)) * np.exp(-tm / (sec * .5))
    return unit(y[:n(sec)])
def reg():
    R_ = {}
    def recipe(*names):
        def d(f):
            for x in names: R_[x] = f
            return f
        return d
    return R_, recipe
