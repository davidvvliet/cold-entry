#!/usr/bin/env python3
"""Rebuild public/tex and src/core/materials.json.  TEX_RAW=<raw dir> python3 build.py [module ...]
materials.json keeps entries of modules that were not rebuilt."""
import importlib, json, os, sys, time
import lib
MODULES = ['surfaces', 'office', 'extras', 'industrial', 'embassy', 'pen', 'castle', 'people', 'weapon', 'fx', 'checkin', 'blood', 'tv', 'train', 'opera', 'dam']
# photos loaded once and shared by several textures are recorded only against the first one; put that right here
ALSO = {'marble_floor_b': ['Marble012', 'Marble016'], 'door_steel_b': ['rusty_metal_sheet', 'rust_coarse_01'], 'pine_branch_b': ['fir_twig'], 'uniform_winter': ['hessian_380'],
        'gun_steel_worn': ['Metal046A'], 'suppressor_black': ['Metal046A'], 'waterline_concrete': ['concrete_moss'], **{k: ['rust_coarse_01'] for k in ('hull_black', 'hull_red', 'grating_floor', 'rivet_plate')}}
NOT = {'marble_floor': ['Marble016'], 'pen_concrete': ['rust_coarse_01']}
def fix(o):
    for k in set(o) & (set(ALSO) | set(NOT)): o[k] = [s for s in dict.fromkeys(o[k] + ALSO.get(k, [])) if s not in NOT.get(k, [])]
def dump(path, d): open(path, 'w', newline='\n').write('{\n' + ',\n'.join(f'  {json.dumps(k)}: {json.dumps(d[k])}' for k in sorted(d)) + '\n}\n')
def main():
    which = sys.argv[1:] or MODULES
    for m in which:
        t = time.time(); n = len(lib.MATERIALS); importlib.import_module(m).build(); print(f'{m}: {len(lib.MATERIALS) - n} textures, {time.time() - t:.0f}s', flush=True)
    mat = os.path.join(lib.ROOT, 'src', 'core', 'materials.json'); org = os.path.join(lib.HERE, 'origin.json')
    for path, new in ((mat, lib.MATERIALS), (org, lib.ORIGIN)):
        old = json.load(open(path)) if os.path.exists(path) else {}
        old.update(new)
        if path == org: fix(old)
        old = {k: v for k, v in old.items() if os.path.exists(f'{lib.OUT}/{k}.png')}; dump(path, old)
if __name__ == '__main__': main()
