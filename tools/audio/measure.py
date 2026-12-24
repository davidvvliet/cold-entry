"""Numbers for the built sounds, one line per file.   measure.py name-regex [-e]   (-e: level every 10 ms)
on = ms to the first 10 % of peak, lk = K-weighted loudness, L<250 = share of energy under 250 Hz (dB), c0..c3 = spectral centroid of the first, second .. 40 ms, d20/d40 = ms to fall 20/40 dB."""
import sys, re, json, os
from dsp import *
D = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../public/snd')) + '/'
M = json.load(open(D + '../../src/audio/manifest.json')); pat = sys.argv[1]
for k, m in M.items():
    if not re.fullmatch(pat, k): continue
    for f in m['files']:
        x = load(D + f, stereo=False); e = envelope(x, .003)[::n(.001)]; p = e.max(); i = int(np.argmax(np.abs(x) > .1 * peak(x))); j = int(e.argmax())
        def fall(d):
            q = np.nonzero(e > p * lin(-d))[0]; return int(q[-1]) - j
        w = np.abs(np.fft.rfft(x)) ** 2; fr = np.fft.rfftfreq(len(x), 1 / SR); lo = 10 * np.log10(w[fr < 250].sum() / w.sum())
        cs = [centroid(x[i + n(.04 * a):i + n(.04 * (a + 1))]) for a in range(4) if i + n(.04 * (a + 1)) <= len(x)]
        print(f"{f:26s}{len(x)/SR:6.2f}s on{i/SR*1000:5.1f} pk{db(peak(x)):5.1f} lk{loud(x):6.1f} play{loud(x)+db(m['gain']):6.1f} L<250{lo:6.1f} d20 {fall(20):4d} d40 {fall(40):4d}  c " + ' '.join(f'{c:5.0f}' for c in cs))
        if '-e' in sys.argv: print('    ' + ' '.join(f'{db(v / p):.0f}' for v in e[::10][:60]))
