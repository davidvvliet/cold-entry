"""Seams of the loops, as decoded from the shipped files: a click would show as a jump far above the normal sample-to-sample change, a bump as a level step.
jump = change across the seam / 99.9th percentile of all changes (must be < 1).  step = level of the 60 ms after minus before (dB), against the bed's own usual range."""
import json, os, sys
from dsp import *
D = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../public/snd')) + '/'; M = json.load(open(D + '../../src/audio/manifest.json')); bad = 0
for k, m in M.items():
    if not m.get('loop'): continue
    x = load(D + m['files'][0], stereo=True); a, b = round(m['ls'] * SR), round(m['le'] * SR); ok = len(x) >= b
    L = x[a:b]; dx = np.abs(np.diff(L, axis=0)).max(1); jump = np.abs(L[0] - L[-1]).max() / np.percentile(dx, 99.9)
    c = np.abs(np.convolve(L[:, 0], [1, -3, 3, -1], 'valid')); s = np.concatenate([L[-4:, 0], L[:4, 0]]); j3 = np.abs(np.convolve(s, [1, -3, 3, -1], 'valid')).max() / np.percentile(c, 99.9)
    w = n(.06); e = np.array([db(rms(L[i:i + w])) for i in range(0, len(L) - w, w)]); st = db(rms(L[:w])) - db(rms(L[-w:])); usual = np.percentile(np.abs(np.diff(e)), 97)
    tune = k in ('music_menu', 'music_bed_mid', 'gramophone_waltz', 'opera_storm', 'opera_ball', 'opera_change')   # these begin on a beat: a level step is the note
    good = ok and jump < 1 and j3 < 1.5 and (tune or abs(st) < max(usual, 1) * 1.5); bad += not good
    print(f"{'ok  ' if good else 'BAD '}{k:20s}{len(L)/SR:6.2f}s ch{'2' if np.abs(L[:,0]-L[:,1]).max()>.01 else '1'} jump{jump:5.2f} curv{j3:5.2f} step{st:5.1f} (usual {usual:4.1f}) range {np.percentile(e,95)-np.percentile(e,5):4.1f} dB pk{db(peak(L)):5.1f} c{centroid(L):5.0f} L<250{10*np.log10(np.abs(np.fft.rfft(L.mean(1)))[:int(250*len(L)/SR)].__pow__(2).sum()/(np.abs(np.fft.rfft(L.mean(1)))**2).sum()):6.1f}")
sys.exit(bad > 0)
