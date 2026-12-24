"""Print duration, level, noise floor, spectrum and event onsets for raw or finished files.  look.py [-v] files..."""
import sys, glob, os, dsp
from dsp import *
v = '-v' in sys.argv
for a in [a for a in sys.argv[1:] if a != '-v']:
    for p in sorted(glob.glob(a if os.path.isabs(a) else os.path.join(dsp.RAW, a))):
        try: x = load(p)
        except Exception as e: print(p, 'ERR', str(e)[-120:]); continue
        e = envelope(x, .02)[::n(.01)]; o = onsets(x)
        print(f"{os.path.basename(p)[:58]:58s} {len(x)/SR:6.2f}s pk{db(peak(x)):6.1f} rms{db(rms(x)):6.1f} floor{db(np.percentile(e,8)):6.1f} cen{centroid(x):6.0f} ev{len(o)}")
        if v: print('    ', ' '.join(f'{t:.2f}:{db(q):.0f}' for t, q in o[:34])); print('     bands', bands(x))
