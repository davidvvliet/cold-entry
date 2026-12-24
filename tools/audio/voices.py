"""Classify vocal events by pitch contour, voicing, length and attack.  voices.py files...
A substitute for listening: 'hm?' is short, closed-mouthed (low centroid) and rises; a shout is loud, bright and high."""
import sys, os, glob, dsp
from dsp import *
def f0track(x):
    W, H = n(.04), n(.01); out = []
    y = band(x, 60, 1200, 24)
    for i in range(0, len(y) - W, H):
        s = y[i:i + W]; s = s - s.mean(); e = (s ** 2).sum()
        F = np.fft.rfft(s * np.hanning(W), 4 * W); r = np.fft.irfft(np.abs(F) ** 2); w = np.fft.irfft(np.abs(np.fft.rfft(np.hanning(W), 4 * W)) ** 2)
        a, b = SR // 420, SR // 70; q = r[a:b] / (r[0] + 1e-12) / (w[a:b] / w[0]); k = int(np.argmax(q)); out.append((SR / (a + k), float(q[k]), 10 * np.log10(e / W + 1e-12)))
    return np.array(out)
def segs(x, thr=-24, gap=.16, mn=.09):
    """Whole utterances (start, end)."""
    e = envelope(x, .015)[::n(.005)]; fl = np.percentile(e, 12); th = max(np.percentile(e, 99.5) * lin(thr), fl * 3)
    on = e > th; o = []; i = 0
    while i < len(on):
        if on[i]:
            j = i; last = i
            while j < len(on) and j - last < gap / .005:
                if on[j]: last = j
                j += 1
            if (last - i) * .005 >= mn: o.append((max(0, i * .005 - .012), last * .005 + .03))
            i = j
        else: i += 1
    return o
if __name__ == '__main__':
    for a in sys.argv[1:]:
        for p in sorted(glob.glob(os.path.join(dsp.RAW, a))):
            x = load(p); print('==', os.path.basename(p))
            for t0, t1 in segs(x):
                s = x[n(t0):n(t1)]; f = f0track(s)
                if len(f) < 4: continue
                v = f[(f[:, 1] > .6) & (f[:, 2] > f[:, 2].max() - 20)]; e = envelope(s, .01); atk = np.argmax(e) / SR
                fa = np.median(v[:max(1, len(v) // 3), 0]) if len(v) else 0; fb = np.median(v[-max(1, len(v) // 3):, 0]) if len(v) else 0
                print(f'{t0:7.2f} {t1-t0:5.2f}s lk{loud(s):6.1f} voiced{len(v)/len(f):5.2f} f0 {fa:4.0f}>{fb:4.0f} cen{centroid(s):5.0f} atk{atk*1000:4.0f}ms')
