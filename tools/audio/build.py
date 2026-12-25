"""Build public/snd and src/audio/manifest.json from the recipes.   build.py [name-regex ...]
Every variation of a sound is brought to the same K-weighted loudness, stored hot, and played back at the level the catalogue asks for."""
import sys, os, re, json, zlib, math, importlib, wave
from concurrent.futures import ProcessPoolExecutor
import numpy as np, dsp, cuts
from dsp import *
from catalog import C
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
OUT, MAN = ROOT + '/public/snd', ROOT + '/src/audio/manifest.json'
WAVS = {'gun_supp', 'gun_supp_pop', 'gun_supp_locked', 'gun_supp_worn', 'gun_dry'}   # PCM: no codec pre-echo on the sharpest transients
SEAM = .12
RECIPES = {}
def recipe(*names):
    def d(f):
        for x in names: RECIPES[x] = f
        return f
    return d

def placeholder(name):
    lo = {'amb': 90, 'music': 60}.get(C[name]['bus'], 300)
    if C[name].get('loop'): return [loop(noise(6, lo, lo * 6) * .2, 1)]
    return [noise(.18, lo * R(.7, 1.4), 3500) * decay(.18, .16) for _ in range(3)]

def write_wav(x, p):
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        d = np.random.default_rng(1).uniform(-.5, .5, len(x)) + np.random.default_rng(2).uniform(-.5, .5, len(x))
        w.writeframes(np.clip(np.round(x * 32767 + d * .5), -32768, 32767).astype('<i2').tobytes())

def quiet_seam(path, N):
    """The codec's own noise differs between the two copies of the seam: jump where they agree best."""
    x = load(path, stereo=True); lo, hi = n(.05), min(n(.19), len(x) - N - 9); d = np.abs(x[lo:hi + 8] - x[lo + N:hi + 8 + N]).max(1)
    return (lo + int(np.argmin(np.convolve(d, np.ones(8), 'valid')))+ 4) / SR

def build(name):
    d = C[name]; cuts.USED.clear(); dsp.seed(zlib.crc32(name.encode())); f = RECIPES.get(name)
    try: vs = f(name) if f else placeholder(name)
    except Exception as e:
        import traceback; return name, None, 'FAILED ' + traceback.format_exc(limit=-3)
    is_loop = d.get('loop'); L = []
    for v in vs:
        v = np.asarray(v, float); v = v - (v.mean(0) if is_loop else 0)
        L.append(v)
    if is_loop:   # one level per bed: average, not the loudest moment
        lk = [db(rms(conv(v if v.ndim == 1 else v.mean(1), dsp._KW))) for v in L]
    else: lk = [loud(v) for v in L]
    # the loudness every variation can reach with a little limiting
    room = [k - db(peak(v)) for k, v in zip(lk, L)]
    target = min(-1.2 + r + (4.5 if d['bus'] in ('foley', 'sfx', 'voice') and not is_loop else 1.5) for r in room)
    target = min(target, -8 if not is_loop else -14)
    files, info = [], []
    stereo_ok = d['bus'] in ('amb', 'music')
    for i, (v, k) in enumerate(zip(L, lk)):
        v = v * lin(target - k)
        if peak(v) > lin(-1): v = limit(v, -1)
        if v.ndim == 2 and not stereo_ok: v = v.mean(1)
        fn = f'{name}_{i+1}' if len(L) > 1 else name
        if is_loop:
            m = n(SEAM); assert len(v) > 3 * m
            v = np.concatenate([v[-m:], v, v[:m]])      # real audio on both sides of the seam: codec delay cannot open a gap
            files.append(fn + '.mp3'); encode(v, f'{OUT}/{fn}.mp3', d.get('kbps', 128 if v.ndim == 2 else 80))
        elif name in WAVS: files.append(fn + '.wav'); write_wav(v, f'{OUT}/{fn}.wav')
        else: files.append(fn + '.mp3'); encode(v, f'{OUT}/{fn}.mp3', d.get('kbps', 112 if d['bus'] in ('gun', 'sfx') else 88 if v.ndim == 1 else 128))
        info.append((len(v) / SR, peak(v)))
    e = dict(files=files, gain=round(lin(d['lk'] - target), 4), bus=d['bus'], ref=d['ref'], max=d['max'])
    for k in ('duck', 'pv', 'gv', 'wet', 'poly', 'lazy'):
        if k in d: e[k] = d[k]
    if is_loop:
        a = quiet_seam(f'{OUT}/{files[0]}', len(L[0])); e['loop'] = True; e['ls'] = round(a, 6); e['le'] = round(a + len(L[0]) / SR, 6)
    sz = sum(os.path.getsize(f'{OUT}/{f}') for f in files)
    e['_src'] = sorted(cuts.USED)
    return name, e, f"{name:22s} x{len(files):2d} {'PLACEHOLDER ' if not f else ''}{sum(a for a, _ in info):6.1f}s {sz/1024:6.0f}KB spread before levelling {max(lk)-min(lk):4.1f} dB"

def main():
    pats = sys.argv[1:]; os.makedirs(OUT, exist_ok=True)
    names = [x for x in C if not pats or any(re.fullmatch(p, x) for p in pats)]
    man = json.load(open(MAN)) if os.path.exists(MAN) else {}
    bad = 0
    with ProcessPoolExecutor(2) as ex:
        for name, e, msg in ex.map(build, names):
            print(msg, flush=True)
            if e is None: bad += 1; continue
            for f in man.get(name, {}).get('files', []):
                if f not in e['files'] and os.path.exists(f'{OUT}/{f}'): os.remove(f'{OUT}/{f}')
            man[name] = e
    man = {k: man[k] for k in C if k in man}
    SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'used.json')   # which recording went into which sound
    src = json.load(open(SRC)) if os.path.exists(SRC) else {}
    for k, v in man.items():
        if '_src' in v: src[k] = v.pop('_src')
    json.dump({k: src[k] for k in C if k in src}, open(SRC, 'w'), indent=0)
    with open(MAN, 'w') as fh: fh.write('{\n' + ',\n'.join(f' {json.dumps(k)}: {json.dumps(v)}' for k, v in man.items()) + '\n}\n')
    keep = {f for v in man.values() for f in v['files']}
    for f in os.listdir(OUT):
        if f not in keep: os.remove(f'{OUT}/{f}')
    tot = sum(os.path.getsize(f'{OUT}/{f}') for f in keep)
    print(f'{len(man)} sounds, {len(keep)} files, {tot/1e6:.2f} MB, {bad} failed'); sys.exit(bad > 0)

for m in ('r_gun', 'r_foley', 'r_world', 'r_amb', 'r_train', 'r_voice', 'r_opera', 'r_music', 'r_score'):
    if os.path.exists(os.path.join(os.path.dirname(__file__), m + '.py')):
        RECIPES.update(importlib.import_module(m).RECIPES)
if __name__ == '__main__': main()
