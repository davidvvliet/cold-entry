"""Stage 3: HDG=dir blender -b -P export.py -- [set ...]      triangles in the hand's frame, metres (guns.FRAME), for pack.mjs"""
import bpy, os, sys, json; H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H0, os.path.join(H0, '..', 'hd-weapon')]
import numpy as np; from guns import FRAME; from kinds import SETS
D = os.environ['HDG']; F = np.float32; A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for s in A or SETS:
    bpy.ops.wm.open_mainfile(filepath=f'{D}/{s}.blend')
    for g in SETS.get(s) or [o.name for o in bpy.data.objects if o.name.startswith(s + '_')]:
        me = bpy.data.objects[g].data; n = len(me.loops); me.calc_loop_triangles(); k, hf, hy = FRAME[g.split('_')[1] if g.startswith('held_') else g]; vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); P = np.empty(len(me.vertices) * 3, F); me.vertices.foreach_get('co', P); P = (P.reshape(-1, 3)[vi] + np.array([0, -hy, hf], F)) * k * .001
        N = np.array([l.vector[:] for l in me.corner_normals], F); U = np.empty(n * 2, F); me.uv_layers['uv'].data.foreach_get('uv', U); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('loops', T); M = np.concatenate([P, N, U.reshape(-1, 2)], 1)
        _, first, inv = np.unique(np.round(M * np.array([2e6] * 3 + [100] * 3 + [1e5] * 2)).astype(np.int64), axis=0, return_index=True, return_inverse=True); M = M[first].astype(F); I = inv.reshape(-1)[T].astype(np.uint32)
        open(f'{D}/{g}.raw', 'wb').write(np.array([len(M), len(I) // 3], np.uint32).tobytes() + M.tobytes() + I.tobytes()); print(g, len(M), 'vertices', len(I) // 3, 'triangles', P.min(0), P.max(0))
