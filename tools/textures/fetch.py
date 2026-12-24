#!/usr/bin/env python3
"""Download the 1K CC0 sources, one at a time, into RAW/<id>/{color,ao,normal,height,opacity}.jpg.
Usage: python3 fetch.py [raw dir]   (default $TEX_RAW)"""
import json, os, sys, io, zipfile, subprocess
from sources import POLYHAVEN, AMBIENTCG, POLYHAVEN_MODEL_MAPS, CLEVELAND
RAW = sys.argv[1] if len(sys.argv) > 1 else os.environ['TEX_RAW']
UA = 'texture-fetch/1.0'

def get(url, out=None):
    r = subprocess.run(['curl', '-sfL', '-m', '180', '--max-filesize', '100000000', '--retry', '2', '-A', UA, url] + (['-o', out] if out else []), capture_output=True)
    if r.returncode: raise RuntimeError(f'curl {r.returncode} {url}')
    return r.stdout

def polyhaven(i):
    d = f'{RAW}/{i}'
    if os.path.exists(d + '/color.jpg'): return
    os.makedirs(d, exist_ok=True)
    f = json.loads(get(f'https://api.polyhaven.com/files/{i}'))
    for key, name in (('AO', 'ao'), ('nor_gl', 'normal'), ('Displacement', 'height'), ('Diffuse', 'color')):
        if key not in f:
            alt = [k for k in f if name == 'color' and k.lower().startswith(('col', 'diff'))]
            if not alt: continue
            key = alt[0]
        get(f[key]['1k']['jpg']['url'], f'{d}/{name}.jpg')

def ambientcg(i):
    d = f'{RAW}/{i}'
    if os.path.exists(d + '/color.jpg') or os.path.exists(d + '/color.png'): return
    os.makedirs(d, exist_ok=True)
    try: blob = get(f'https://ambientcg.com/get?file={i}_1K-JPG.zip')
    except RuntimeError: blob = get(f'https://ambientcg.com/get?file={i}_1K-PNG.zip')
    names = {'Color': 'color', 'AmbientOcclusion': 'ao', 'NormalGL': 'normal', 'Displacement': 'height', 'Opacity': 'opacity', 'Metalness': 'metal', 'Roughness': 'rough'}
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        for n in z.namelist():
            stem, ext = os.path.splitext(os.path.basename(n))
            k = stem.rsplit('_', 1)[-1]
            if k in names and ext in ('.jpg', '.png'):
                with open(f'{d}/{names[k]}{ext}', 'wb') as o: o.write(z.read(n))

def model_maps(t):
    out, model, col, alpha = t
    d = f'{RAW}/{out}'
    if os.path.exists(d + '/color.jpg'): return
    os.makedirs(d, exist_ok=True)
    f = json.loads(get(f'https://api.polyhaven.com/files/{model}'))
    get(f[alpha]['1k']['jpg']['url'], d + '/opacity.jpg')
    get(f[col]['1k']['jpg']['url'], d + '/color.jpg')

def cleveland(i):
    d = f'{RAW}/cma_{i}'
    if os.path.exists(d + '/color.jpg'): return
    os.makedirs(d, exist_ok=True)
    a = json.loads(get(f'https://openaccess-api.clevelandart.org/api/artworks/{i}'))['data']
    if a['share_license_status'] != 'CC0': raise RuntimeError('not CC0')
    get(a['images']['web']['url'], d + '/color.jpg')

if __name__ == '__main__':
    os.makedirs(RAW, exist_ok=True)
    for fn, ids in ((polyhaven, POLYHAVEN), (ambientcg, AMBIENTCG), (model_maps, POLYHAVEN_MODEL_MAPS), (cleveland, CLEVELAND)):
        for i in ids:
            try: fn(i); print('ok', i, flush=True)
            except Exception as e: print('FAIL', i, e, flush=True)
