"""Contact sheet: blender -b --python sheet.py -- out.png "skin+cloth+cloth" "f:skin+cloth" ..."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
import bpy, math, mh
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
A = sys.argv[sys.argv.index('--') + 1:]; out = A[0]; items = A[1:]
sc.render.engine = 'BLENDER_WORKBENCH'; s = sc.display.shading; s.light = 'STUDIO'; s.color_type = 'TEXTURE'; s.show_cavity = True; s.show_specular_highlight = False
sc.render.resolution_x = 1600; sc.render.resolution_y = 620; sc.view_settings.view_transform = 'Standard'
def mat(tex, alpha=False):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(tex)
        b = nt.nodes['Principled BSDF']; nt.links.new(t.outputs[0], b.inputs[0]); nt.nodes.active = t
        if alpha: nt.links.new(t.outputs[1], b.inputs['Alpha'])
    return m
n = len(items)
for k, it in enumerate(items):
    parts = it.split('+'); sex = 'female' if parts[0].startswith('f:') else 'male'; skin = parts[0].split(':')[-1]
    v = mh.body(sex)
    bp = mh.body_piece(v, None); cl = [mh.cloth(p, v) for p in parts[1:]]
    dele = set().union(*[c.delete for c in cl]) if cl else set()
    bp.keep(lambda q: not all(i in dele for i in q))
    tx = [p for p in os.listdir(f'{mh.SRC}/packs/sys/skins/{skin}') if p.endswith('.png')]
    obs = [mh.make(bp, mat(f'{mh.SRC}/packs/sys/skins/{skin}/{tx[0]}'))] + [mh.make(c, mat(c.tex, c.alpha)) for c in cl]
    zmin = min(w.co.z for o in obs for w in o.data.vertices)
    for o in obs:
        o.location = ((k - (n - 1) / 2) * 1.12, 0, -zmin); print('PIECE', o.name, len(o.data.polygons), [round(d, 2) for d in o.dimensions])
    if k == 0:
        J, _ = mh.joints(v); print('ZMIN', zmin)
        for q in ('root', 'pelvis.L', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck03', 'head', 'clavicle.L', 'upperarm01.L', 'lowerarm01.L', 'wrist.L', 'finger3-1.L', 'finger3-3.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L', 'toe2-1.L'):
            print('J', q, [round(float(x), 4) for x in J[q + '____head']], [round(float(x), 4) for x in J[q + '____tail']])
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(n * 1.12, 4); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -10, 0.95); co.rotation_euler = (math.pi / 2, 0, 0)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
