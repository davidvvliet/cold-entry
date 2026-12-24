"""python3 names.py <module>: texture names saved by a module, '!' appended when it is one image rather than a tile"""
import json, sys, os, re
H = os.path.dirname(os.path.abspath(__file__)); m = json.load(open(H + '/../../src/core/materials.json')); s = open(f'{H}/{sys.argv[1]}.py').read()
print(*[k + ('!' if 'fit' in v else '') for k, v in m.items() if re.search(rf"'{re.escape(k)}'", s)])
