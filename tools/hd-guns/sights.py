"""node tools/hd-props/run.mjs tools/hd-guns/sights.py [gun ...]     Can he aim with the hand's guns? Rays from the eye past the rear sight to the front post: the post must be met first, and beside and above it the view must be free."""
import os, sys; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'hd-weapon')]
import bpy, held; from mathutils import Vector; from mathutils.bvhtree import BVHTree
from shape import V
# rear and front (y, f) and the eye's way behind the rear sight, as TAKE in src/weapon/longModel.ts; half width of the front post; how far beside it the view must be free
AT = dict(mp5=((49, 72), (49, 416), 165, .85, 4), akms=((47.6, 222), (43, 586), 300, .9, 1.9), aks74u=((57, 170), (57, 411), 300, .9, 1.5), skorpion=((21, 45), (21, 188.5), 300, .8, 1.05), uzi=((48.6, 24), (48.6, 350), 160, .95, 4), p1=((14.4, 19), (14.4, 197), 310, 1.25, 1.8))
bad = 0
for g in sys.argv[sys.argv.index('--') + 1:] or AT:
    bpy.ops.wm.read_factory_settings(use_empty=True); (ry, rf), (fy, ff), eye, hw, free = AT[g]; T = []
    for part, l in held.HELD[g]().items():
        if part in ('mag', 'round'): continue
        for o in l: T.append((part, o, BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons])))
    e = V(0, ry + (ry - fy) / (ff - rf) * eye, rf - eye); hit = lambda x, y: min(((h[3], part, held.size(o)) for part, o, b in T for h in [b.ray_cast(e, (V(x, y, ff) - e).normalized())] if h[0]), default=None, key=lambda q: q[0]); dist = (V(0, fy, ff) - e).length
    for what, x, y, post in (('post', 0, fy - .5, 1), ('post, lower', 0, fy - 2, 1), ('left of it', -free, fy - .8, 0), ('right of it', free, fy - .8, 0), ('above it', 0, fy + 1.2, 0)):
        h = hit(x, y); ok = (h and h[0] > dist - 9) if post else not h or h[0] > dist - 9; bad += not ok; print('SIGHT', g, what, 'ok' if ok else 'BLOCKED', '' if ok or not h else f'{h[1]} at f {rf - eye + h[0]:.0f}, solid ' + ' '.join(f'{q:.1f}' for q in h[2]))
print('SIGHTS', 'all free' if not bad else f'{bad} blocked')
