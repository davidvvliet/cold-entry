"""Packs the .npz parts into public/models/people.bin. Run with any python that has numpy: pack.py <raw folder> <out folder>"""
import sys, os, json, glob
import numpy as np
raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); blob = bytearray(); head = {'outfits': {}, 'heads': {}}
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o
for f in sorted(glob.glob(raw + '/*.npz')):
    z = np.load(f); m = json.loads(str(z['meta'])); g = {}
    for k in m['groups']:
        P = z[k + '_pos']; lo = P.min(0); sc = np.maximum(P.max(0) - lo, 1e-6); w = np.round(z[k + '_sw'] * 255).astype(int); w[:, 0] += 255 - w.sum(1)
        uv = np.clip(z[k + '_uv'], 0, 1)
        g[k] = dict(n=len(P), i=len(z[k + '_idx']) * 3, lo=lo.round(5).tolist(), sc=sc.round(5).tolist(), pos=put(np.round((P - lo) / sc * 65535).astype(np.uint16)), uv=put(np.round(uv * 65535).astype(np.uint16)), nor=put(np.round(np.clip(z[k + '_nor'], -1, 1) * 127).astype(np.int8)), si=put(z[k + '_si'].astype(np.uint8)), sw=put(w.astype(np.uint8)), idx=put(z[k + '_idx'].astype(np.uint16)))
    e = dict(rig=m['rig'], groups=g)
    if m['kind'] == 'outfit': e['heads'] = m['heads']; head['outfits'][m['name']] = e
    else: head['heads'][m['name']] = e
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(out + '/people.bin', 'wb').write(np.uint32(len(h)).tobytes() + h + bytes(blob)); print('people.bin', os.path.getsize(out + '/people.bin') // 1024, 'KB', len(head['outfits']), 'outfits', len(head['heads']), 'heads')
