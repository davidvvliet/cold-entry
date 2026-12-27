"""Cheap shape check (Workbench, seconds): blender -b -P clay.py -- out_prefix WxH gun yaw,pitch,dist[,fov,ty,tf,tx] ..."""
import sys, os; H0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H0)
import bpy; A = sys.argv[sys.argv.index('--') + 1:]; out, wh, which = A[:3]; W, H = map(int, wh.split('x')); bpy.ops.wm.read_factory_settings(use_empty=True)
from guns import *; sc = bpy.context.scene
if which.startswith('held:'):        # held:gun[:part=dx/dy/df,-part ...]   parts moved or left out
    import held; _, which, *how = which.split(':'); how = dict((h.split('=') + [''])[:2] for h in ','.join(how).split(',') if h); D = held.HELD[which](); parts = []
    for k, l in D.items():
        if '-' + k in how: [bpy.data.objects.remove(o) for o in l]; continue
        d = [float(q) for q in how[k].split('/')] if k in how else (0, 0, 0); parts += [warp(o, lambda x, y, f: (x + d[0], y + d[1], f + d[2])) for o in l]
else: parts = GUNS[which]()
bad = [(o.data.materials[0].name if o.data.materials else '?', open_edges(o)) for o in parts if open_edges(o)]; print('PARTS', len(parts), 'open', bad)
g = together(which, *parts); bm = bmesh.new(); bm.from_mesh(g.data); bmesh.ops.triangulate(bm, faces=bm.faces); print('TRIS', which, len(bm.faces)); shade(bm, 38); bm.to_mesh(g.data); bm.free(); g.modifiers.new('w', 'WEIGHTED_NORMAL').keep_sharp = True
C = dict(nickel=(.62,.61,.57), can=(.6,.57,.52), walnut=(.3,.14,.07), rubber=(.2,.08,.05), brass=(.7,.5,.2), hull=(.45,.05,.04), leather=(.2,.09,.05), bead=(.8,.6,.2), wood=(.55, .26, .09), wood2=(.42, .13, .06), bake=(.45, .16, .06), polyg=(.12,.12,.13), rib=(.08,.08,.09), beech=(.5,.28,.12), blue=(.13,.14,.17), alloy=(.11,.11,.12), plastic=(.08,.08,.085), smgmag=(.18,.19,.21), stamp=(.17,.17,.18), knurl=(.2,.2,.21), bake2=(.16, .05, .05), agmag=(.5, .17, .06), ribmag=(.3, .32, .36), magcap=(.3, .32, .36), under=(.05, .05, .05), carrier=(.6, .6, .62), cover=(.2, .2, .22), park=(.22, .22, .24), poly=(.1, .1, .11))
for m in bpy.data.materials: m.diffuse_color = (*C.get(m.name, (.26, .27, .29)), 1); m.metallic = .2; m.roughness = .4
exec(open(os.path.join(H0, '..', 'hd-weapon', 'studio.py')).read())
c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; c.clip_start = 1; c.clip_end = 9000
sc.render.engine = 'BLENDER_WORKBENCH'; sc.render.resolution_x, sc.render.resolution_y = W, H; s = sc.display.shading; s.light = 'STUDIO'; s.color_type = 'MATERIAL'; s.show_cavity = True; s.cavity_type = 'BOTH'; s.show_specular_highlight = True; s.background_type = 'VIEWPORT'; s.background_color = (.75, .75, .76); sc.display.render_aa = '8'; sc.view_settings.view_transform = 'Standard'
for i, v in enumerate(A[3:]): shot(sc, v, f'{out}_{i}.png')
