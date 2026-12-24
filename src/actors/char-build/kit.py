"""Geometry and image helpers for build.py."""
import bpy, math, os, random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import mh

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); TEX = ROOT + '/public/tex/'
_img = {}
def image(path, size=None):
    """float RGBA array, row 0 at the bottom (Blender order)."""
    k = (path, size)
    if k not in _img:
        im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = 'Non-Color'
        if size and im.size[0] > size: im.scale(size, max(1, round(size * im.size[1] / im.size[0])))
        a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); _img[k] = a.reshape(im.size[1], im.size[0], 4).copy(); bpy.data.images.remove(im)
    return _img[k]
def forget(): _img.clear()
def to_image(a, name):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=True, float_buffer=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.pack(); return im
def save(a, path):
    if a.shape[2] == 3: a = np.concatenate([a, np.ones(a.shape[:2] + (1,), a.dtype)], 2)
    im = to_image(np.clip(a, 0, 1), 'out'); im.filepath_raw = path; im.file_format = 'PNG'; im.save(); bpy.data.images.remove(im)
def sample(a, u, v):
    h, w = a.shape[:2]; return a[(np.floor(v * h).astype(int)) % h, (np.floor(u * w).astype(int)) % w]
def tex(name): return image(TEX + name + '.png')
def lum(a): return a[..., :3] @ np.array([.3, .59, .11], np.float32)

def recolor(src, spec, density):
    """spec: {'fab': texture in public/tex, 'mul': (r,g,b), 'g': how much of the garment's own shading to keep, 'sat': 0..}"""
    h, w = src.shape[:2]; out = src.copy()
    if spec.get('fab'):
        t = tex(spec['fab']); n = density / spec.get('size', 0.6); yy, xx = np.mgrid[0:h, 0:w]
        f = sample(t, xx / w * n, yy / h * n)[..., :3]; L = lum(src); m = np.median(L[L > 0.02]) if (L > 0.02).any() else 0.5
        out[..., :3] = f * np.clip(L / m, 0.25, 2.2)[..., None] ** spec.get('g', 0.6)
    if 'sat' in spec: L = lum(out)[..., None]; out[..., :3] = L + (out[..., :3] - L) * spec['sat']
    if 'gam' in spec: out[..., :3] = np.clip(out[..., :3], 0, 1) ** spec['gam']
    if 'mul' in spec: out[..., :3] *= np.array(spec['mul'], np.float32)
    if 'dirt' in spec:
        rng = np.random.default_rng(3); n = rng.random((24, 24)); yy, xx = np.mgrid[0:h, 0:w]; d = n[(yy * 24 // h), (xx * 24 // w)]; out[..., :3] *= (1 - spec['dirt'] * d[..., None])
    return np.clip(out, 0, 1)

def material(img, nrm=None, rough=1):
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    o = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); nt.links.new(d.outputs[0], o.inputs[0])
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'src'
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], d.inputs[0])
    if nrm:
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(nrm, check_existing=True); n.image.colorspace_settings.name = 'Non-Color'; nt.links.new(uv.outputs[0], n.inputs[0])
        k = nt.nodes.new('ShaderNodeNormalMap'); k.uv_map = 'src'; k.inputs[0].default_value = 1.6; nt.links.new(n.outputs[0], k.inputs[1]); nt.links.new(k.outputs[0], d.inputs[2])
    b = nt.nodes.new('ShaderNodeTexImage'); b.name = 'BAKE'; nt.nodes.active = b
    return m

def evaluated(ob):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); return bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
def decimate(ob, tris, keep=None):
    """Quadric decimation to about `tris` triangles, mirrored in X. `keep`(co) -> 0..1 protects detail."""
    me = ob.data; me.calc_loop_triangles(); n = len(me.loop_triangles)
    if n <= tris: return ob
    md = ob.modifiers.new('d', 'DECIMATE'); md.use_symmetry = True; md.symmetry_axis = 'X'; md.use_collapse_triangulate = True
    if keep:
        g = ob.vertex_groups.new(name='_keep')
        for v in me.vertices: g.add([v.index], 1 - keep(v.co), 'REPLACE')
        md.vertex_group = '_keep'; md.vertex_group_factor = 1.0
    lo, hi = 0.0, 1.0
    for _ in range(12):
        md.ratio = (lo + hi) / 2; k = evaluated(ob); k.calc_loop_triangles(); c = len(k.loop_triangles); bpy.data.meshes.remove(k)
        if c > tris: hi = md.ratio
        else: lo = md.ratio
    md.ratio = lo; k = evaluated(ob); ob.modifiers.clear(); ob.data = k; return ob
def bvh(obs):
    vs, fs, src = [], [], []
    for i, o in enumerate(obs):
        b = len(vs); vs += [v.co.copy() for v in o.data.vertices]
        for p in o.data.polygons: fs.append([b + j for j in p.vertices]); src.append((i, p.index))
    return BVHTree.FromPolygons(vs, fs), src
def weights_of(ob):
    names = [g.name for g in ob.vertex_groups]; W = np.zeros((len(ob.data.vertices), len(mh.BONES)))
    for v in ob.data.vertices:
        for g in v.groups:
            if names[g.group] in mh.BONES: W[v.index, mh.BONES.index(names[g.group])] += g.weight
    s = W.sum(1, keepdims=True); s[s < 1e-6] = 1; return W / s

class Surf:
    """The dressed body as something to hang things on."""
    def __init__(s, obs):
        s.obs = obs; s.t, s.src = bvh(obs); s.W = [weights_of(o) for o in obs]
    def ray(s, o, d): r = s.t.ray_cast(Vector(o), Vector(d)); return r if r[0] is not None else None
    def near(s, p): return s.t.find_nearest(Vector(p))
    def weight(s, p):
        r = s.near(p); i, f = s.src[r[2]]; ob = s.obs[i]; ps = list(ob.data.polygons[f].vertices); w = np.array([1 / (1e-4 + (ob.data.vertices[j].co - Vector(p)).length) for j in ps]); return (s.W[i][ps] * (w / w.sum())[:, None]).sum(0)
    def ring(s, z, n, off=0.008, cx=0.0, cy=0.0, tilt=0.0, far=0.5, xmax=None):
        """Points round the body at height z (tilt: rise towards the front)."""
        out = []
        for k in range(n):
            a = 2 * math.pi * k / n; d = Vector((math.sin(a), -math.cos(a), 0)); zz = z - tilt * d.y * -1 * 0.12
            r = s.ray(Vector((cx, cy, zz)) + d * far, -d); p = r[0] + d * off if r else Vector((cx, cy, zz)) + d * 0.15
            if xmax and abs(p.x - cx) > xmax: p = Vector((cx + math.copysign(xmax, p.x), p.y, zz))
            out.append(p)
        return out

class Acc:
    """Hand-made low-poly bits. Faces carry a swatch name; UVs are laid out in metres inside the swatch."""
    def __init__(s, surf): s.surf = surf; s.v = []; s.w = []; s.f = []; s.uv = []; s.sw = []
    def pt(s, p, w=None): s.v.append(Vector(p)); s.w.append(s.surf.weight(p) if w is None else w); return len(s.v) - 1
    def face(s, idx, sw, uv): s.f.append(list(idx)); s.sw.append(sw); s.uv.append([tuple(q) for q in uv])
    def quad(s, a, b, c, d, sw, w=None, uv=None, out=None):
        a, b, c, d = map(Vector, (a, b, c, d))
        if out is not None and (b - a).cross(d - a).dot(out) < 0: a, b, c, d = b, a, d, c # always face outwards
        i = [s.pt(p, w) for p in (a, b, c, d)]; lu = (Vector(b) - Vector(a)).length; lv = (Vector(d) - Vector(a)).length
        s.face(i, sw, uv or [(0, 0), (lu, 0), (lu, lv), (0, lv)])
    def band(s, lo, hi, sw, closed=True, w=None, wfn=None, v=None):
        """Strip between two rows of points (counter-clockwise from above, seen from outside)."""
        n = len(lo); a = [s.pt(p, w if wfn is None else wfn(p)) for p in lo]; b = [s.pt(p, w if wfn is None else wfn(p)) for p in hi]; u = 0
        for k in range(n if closed else n - 1):
            j = (k + 1) % n; L = (Vector(lo[j]) - Vector(lo[k])).length; h = (Vector(hi[k]) - Vector(lo[k])).length
            m = n if closed else n - 1; s.face((a[k], a[j], b[j], b[k]), sw, [(u, 0), (u + L, 0), (u + L, h), (u, h)] if v is None else [(k / m, v[0]), ((k + 1) / m, v[0]), ((k + 1) / m, v[1]), (k / m, v[1])]); u += L
    def box(s, c, x, y, z, size, sw, w=None, back=False, taper=1.0):
        """Box at c with axes x (width), y (outwards), z (up)."""
        x, y, z = Vector(x).normalized(), Vector(y).normalized(), Vector(z).normalized(); a, b, h = size[0] / 2, size[1] / 2, size[2] / 2; w = s.surf.weight(c) if w is None else w; c = Vector(c)
        P = lambda i, j, k: c + x * a * i * (taper if j > 0 else 1) + y * b * j + z * h * k * (taper if j > 0 else 1)
        F = [((-1, 1, -1), (1, 1, -1), (1, 1, 1), (-1, 1, 1)), ((1, 1, -1), (1, -1, -1), (1, -1, 1), (1, 1, 1)), ((-1, -1, -1), (-1, 1, -1), (-1, 1, 1), (-1, -1, 1)), ((-1, 1, 1), (1, 1, 1), (1, -1, 1), (-1, -1, 1)), ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1))]
        if back: F.append(((1, -1, -1), (-1, -1, -1), (-1, -1, 1), (1, -1, 1)))
        for q in F:
            r = [P(*t) for t in q]; m = sum(r, Vector()) / 4 - c; s.quad(*r, sw, w, out=m)
    def ribbon(s, path, width, sw, off=0.007):
        """Strap laid over the clothes along `path` (points near the surface)."""
        L, R = [], []; pts = []
        for p in path: r = s.surf.near(p); pts.append((r[0] + r[1] * off, r[1]))
        for i, (p, n) in enumerate(pts):
            t = (pts[min(i + 1, len(pts) - 1)][0] - pts[max(i - 1, 0)][0]).normalized(); x = t.cross(n).normalized() * width / 2; L.append(p - x); R.append(p + x)
        u = 0
        for i in range(len(pts) - 1):
            d = (pts[i + 1][0] - pts[i][0]).length; s.quad(L[i], R[i], R[i + 1], L[i + 1], sw, out=pts[i][1], uv=[(0, u), (width, u), (width, u + d), (0, u + d)]); u += d
    def dome(s, rows, sw, w, cap=None, caps=None):
        """rows: list of rings bottom to top; optional apex."""
        for i in range(len(rows) - 1): s.band(rows[i], rows[i + 1], sw, w=w)
        if cap is not None:
            r = rows[-1]; c = s.pt(cap, w); a = [s.pt(p, w) for p in r]
            for k in range(len(r)): j = (k + 1) % len(r); s.face((a[k], a[j], c), caps or sw, [(r[k].x * .7 + .1, r[k].y * .7 + .1), (r[j].x * .7 + .1, r[j].y * .7 + .1), (Vector(cap).x * .7 + .1, Vector(cap).y * .7 + .1)])
