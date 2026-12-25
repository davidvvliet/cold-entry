"""Stage 1, needs the GPU: HDG=dir blender -b -P bake.py -- [set ...]      builds the guns of a set, unwraps them on one 2K sheet, bakes what paint.py needs.
held_<gun> instead of a set: that gun for the player's own hands (held.py), in parts, on a 4K sheet of its own."""
import sys, os; H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H0, os.path.join(H0, '..', 'hd-weapon')]
import bpy, json, bakery; from bakery import *; from guns import GUNS, FRAME
from kinds import KINDS, EDGE, SETS, ORDER
OUT = os.environ['HDG']; os.makedirs(OUT, exist_ok=True); A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for s in A or SETS:
    bpy.ops.wm.read_factory_settings(use_empty=True); t0 = time.time(); bakery.sc = bpy.context.scene; P = []; PX = 2048; L = SETS.get(s) or []; held = s.startswith('held_')
    if held: import held as H; PX = int(os.environ.get('PX', H.SHEET)); D = H.HELD[s[5:]](); L = [f'{s}_{k}' for k in D]
    for g in L:
        o = together(g, *(D[g.rsplit('_', 1)[1]] if held else GUNS[g]())); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
        # (triangles from the start: the middle of a warped four-sided face can lie under its own surface)
        # what no eye can reach is thrown away: a face goes when none of 28 points on it sees daylight: a long triangle may show in a port with only a sliver of itself
        t = tree_of([o]); dead = []
        for p in o.data.polygons:
            n = p.normal; h = [d for d in DIRS if d.dot(n) > .1]; a, b, c = (p.center.lerp(o.data.vertices[i].co, .97) for i in p.vertices)
            if all(t.ray_cast((a * i + b * j + c * (6 - i - j)) / 6 + n * .02, d, 1200)[0] is not None for i in range(7) for j in range(7 - i) for d in h): dead.append(p.index)
        bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[bm.faces[i] for i in dead], context='FACES'); print(g, 'hidden faces', len(dead), 'triangles', len(bm.faces)); bm.to_mesh(o.data); bm.free()
        mesh_ready(o, 34 if held else 40); P.append(o)
    for o in P: unwrap(o, seen(o, tree_of([o])))
    for i, o in enumerate(P): own(o, ORDER.index(s[5:] if held else o.name)); o.location = V(0, 1500 * i, 0)
    pack(P, PX)
    a3 = sum(p.area for o in P for p in o.data.polygons); ua = 0
    for o in P:
        L = o.data.uv_layers['uv'].data
        for p in o.data.polygons: q = [L[i].uv for i in p.loop_indices]; ua += abs((q[1] - q[0]).cross(q[2] - q[0])) / 2
    ppm = (ua / a3) ** .5 * PX * 1000; print(s, 'texels per metre %.0f, sheet used %.2f' % (ppm, ua)); json.dump(dict(ppm=round(ppm)), open(f'{OUT}/{s}.json', 'w'))
    for o in P: k = o.location.copy(); o.location = (0, 0, 0); o['up'] = k.y
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{s}.blend')
    for o in P: o.location.y = o['up']
    bake({s: joined(P)}, {s: PX}, OUT, EDGE, KINDS); print(s, 'done %.0f s' % (time.time() - t0), flush=True)
