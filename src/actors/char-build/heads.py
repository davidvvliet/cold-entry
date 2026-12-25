"""Heads: a photo skin, eyes, brows and hair of a detailed head are cast on to a low one with its own cylindrical layout."""
import bpy, math, os, glob
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import mh, kit

SK = 'packs/sys/skins/'
HEADS = {
    'm0': dict(sex='male', age=0.15, skin=SK + 'young_caucasian_male', hair='short01', col=(1.0, .8, .62), gam=.8),
    'm1': dict(sex='male', age=0.45, skin=SK + 'middleage_caucasian_male', hair='short02', col=(.6, .5, .42), weight=.6),
    'm2': dict(sex='male', age=0.85, skin=SK + 'old_caucasian_male', hair='short01', col=(1.0, 1.0, 1.0), gam=.42, sat=0.12, weight=.6),
    'm3': dict(sex='male', age=0.4, skin=SK + 'middleage_caucasian_male', hair='short04', col=(.7, .6, .5), weight=.55, beard=(.42, .11, .085, .070)),
    'm4': dict(sex='male', age=0.2, skin=SK + 'young_caucasian_male', hair='short04', col=(1.05, .86, .58), gam=.55),
    'm5': dict(sex='male', age=0.35, race='african', skin=SK + 'middleage_african_male', hair='short01', col=(.35, .32, .3)),
    'm6': dict(sex='male', age=0.75, skin=SK + 'old_caucasian_male', hair='short02', col=(1.7, 1.7, 1.7), sat=0.1, weight=.65, beard=(.62, .30, .28, .26)),
    'm7': dict(sex='male', age=0.5, skin=SK + 'middleage_caucasian_male', hair=None, stubble=.8, weight=.7),
    'm8': dict(sex='male', age=0.3, skin=SK + 'young_caucasian_male', hair=None, mask='balaclava'),
    'm9': dict(sex='male', age=0.3, skin=SK + 'middleage_caucasian_male', hair=None, mask='balaclava'),
    'f0': dict(sex='female', age=0.1, skin=SK + 'young_caucasian_female', hair='packs/hair01/hair/toigo_curled_under_bob', col=(.6, .45, .35), fall=True),
    'f1': dict(sex='female', age=0.5, skin=SK + 'middleage_caucasian_female', hair='ponytail01', col=(.62, .50, .42), fall=True),
    'f2': dict(sex='female', age=0.2, skin=SK + 'young_caucasian_female2', hair='packs/hair01/hair/toigo_curled_under_bob', col=(1.12, 1.0, .80), sat=.35, gam=.85, fall=True),
}
SIZE = 160

class Caster:
    """First opaque surface along a ray, with its colour."""
    def __init__(s): s.v = []; s.f = []; s.uv = []; s.im = []; s.imgs = []
    def add(s, piece, img, bias=0.0, tag=0):
        b = mh.to_bl(piece.v); base = len(s.v); s.v += [Vector(p) for p in b]; s.imgs.append((img, tag)); k = len(s.imgs) - 1
        for q, t in zip(piece.f, piece.ft):
            for i in range(1, len(q) - 1): s.f.append((base + q[0], base + q[i], base + q[i + 1])); s.uv.append((piece.vt[t[0]], piece.vt[t[i]], piece.vt[t[i + 1]])); s.im.append(k)
    def done(s): s.t = BVHTree.FromPolygons(s.v, s.f); return s
    def cast(s, o, d, far, only=None):
        o = Vector(o); d = Vector(d); left = far; over = None
        for _ in range(24):
            p, n, i, t = s.t.ray_cast(o, d, left)
            if p is None: return None
            img, tag = s.imgs[s.im[i]]
            if only is None or tag == only:
                a, b, c = (s.v[j] for j in s.f[i]); A, B, C = s.uv[i]; v0, v1, v2 = b - a, c - a, p - a; d00, d01, d11, d20, d21 = v0.dot(v0), v0.dot(v1), v1.dot(v1), v2.dot(v0), v2.dot(v1); q = d00 * d11 - d01 * d01 or 1e-12; y = (d11 * d20 - d01 * d21) / q; z = (d00 * d21 - d01 * d20) / q; x = 1 - y - z
                uv = A * x + B * y + C * z; h, w = img.shape[:2]; px = img[int(uv[1] * h) % h, int(uv[0] * w) % w]
                if tag == 3:
                    if over is None or px[3] > over[1]: over = (px[:3], px[3])
                elif px[3] > 0.45 and not (tag != 1 and n.dot(d) > 0.2): return p, n, (px[:3] if over is None or tag == 1 else px[:3] * (1 - over[1] * .85) + over[0] * over[1] * .85), tag
            o = p + d * 1e-4; left -= t + 1e-4
        return None

def find_tex(folder):
    f = f'{mh.SRC}/{folder}'; p = [x for x in glob.glob(f + '/*') if x.lower().endswith(('.png', '.jpg', '.jpeg')) and not any(k in x.lower() for k in ('normal', 'thumb', '_nrm', '_spec'))]; return max(p, key=os.path.getsize)

def build(name, out, tris=420):
    h = HEADS[name]; bpy.ops.wm.read_factory_settings(use_empty=True); kit.forget()
    v = mh.body(h['sex'], h['age'], h.get('muscle', .5), h.get('weight', .5), h.get('race', 'caucasian')); J, _ = mh.joints(v); b = mh.to_bl(v)
    zn = J['neck01____head'][2]; zh = J['head____head'][2]; crown = b[:13380, 2].max()
    skin = kit.image(find_tex(h['skin']), 2048); C = Caster(); full = mh.body_piece(v, None)
    keepv = (b[:, 2] > zn - 0.11) & (np.abs(b[:, 0]) < 0.13); full.keep(lambda q: all(keepv[i] for i in q)); C.add(full, skin, tag=0)
    eye = mh.cloth('sys/eyes/low-poly', v) if os.path.isdir(f'{mh.SRC}/packs/sys/eyes/low-poly') else None
    if eye:
        et = sorted(glob.glob(f'{mh.SRC}/packs/sys/eyes/materials/*brown*.png') + glob.glob(f'{mh.SRC}/packs/sys/eyes/**/*brown*eye*.png', recursive=True) + ([eye.tex] if eye.tex else [])); C.add(eye, kit.image(et[0], 512), tag=2)
    for br in ('eyebrow001',):
        try: p = mh.cloth(f'sys/eyebrows/{br}', v); t = kit.image(p.tex, 512).copy(); t[..., :3] *= np.array(h.get('col', (.5, .4, .35)), np.float32) * .8; C.add(p, t, tag=3)
        except Exception as e: print('brow', e)
    if h['hair']:
        p = mh.cloth(h['hair'].replace('packs/', '') if '/' in h['hair'] else f'sys/hair/{h["hair"]}', v); t = kit.image(p.tex, 1024).copy(); L = kit.lum(t)[..., None]; s = h.get('sat', 1); t[..., :3] = np.clip(np.clip(L + (t[..., :3] - L) * s, 0, 1) ** h.get('gam', 1) * np.array(h['col'], np.float32), 0, 1); C.add(p, t, tag=1); hp = p; ht = t
    C.done()
    # ---- the low head: skin pushed out to the hair, then thinned
    ob = mh.make(full); me = ob.data; me.update(); n = len(me.vertices); disp = np.zeros(n); mid = Vector((0, J['head____head'][1] - 0.0, zh + 0.055))
    if h['hair']:
        for x in me.vertices:
            if x.co.z < zh - 0.03: continue
            if h.get('fall') and x.co.z < zh + 0.02: continue
            d = (x.co - mid).normalized(); r = C.cast(x.co + d * 0.055, -d, 0.056, None)
            if r and r[3] == 1: disp[x.index] = max(0, min(0.02, (r[0] - x.co).dot(d) * 0.9))
        nb = [[] for _ in range(n)]
        for e in me.edges: a, c = e.vertices; nb[a].append(c); nb[c].append(a)
        for _ in range(3): disp = np.array([disp[i] * .5 + .5 * np.mean(disp[nb[i]]) if nb[i] else disp[i] for i in range(n)])
        for x in me.vertices: x.co += (x.co - mid).normalized() * disp[x.index]
    if h.get('mask'):
        for x in me.vertices:
            x.co += x.normal * 0.0035
            if abs(x.co.x) > 0.077 and x.co.z > zh - .03: x.co.x = math.copysign(0.077 + (abs(x.co.x) - 0.077) * .15, x.co.x)
        # one closed skin: a knitted mask has no ears, nostrils or lips
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bm.to_mesh(me); bm.free(); old = BVHTree.FromPolygons([x.co.copy() for x in me.vertices], [tuple(f.vertices) for f in me.polygons]); oldw = kit.weights_of(ob); oldf = [tuple(f.vertices) for f in me.polygons]
        md = ob.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = .006; nm = kit.evaluated(ob); ob.modifiers.clear(); ob.data = nm; me = nm; ob.vertex_groups.clear(); G = [ob.vertex_groups.new(name=k) for k in mh.BONES]
        for x in me.vertices:
            w = oldw[list(oldf[old.find_nearest(x.co)[2]])].mean(0)
            for k in np.nonzero(w > .01)[0]: G[k].add([x.index], float(w[k]), 'REPLACE')
        co = np.array([x.co for x in me.vertices]); nb = [[] for _ in co]
        for e in me.edges: a, c = e.vertices; nb[a].append(c); nb[c].append(a)
        for _ in range(4): co = np.array([co[i] * .5 + co[nb[i]].mean(0) * .5 for i in range(len(co))])
        for x, c in zip(me.vertices, co): x.co = c
        if not me.uv_layers: me.uv_layers.new(name='src')
    yn = J['neck01____head'][1]
    for x in me.vertices: # the shoulders stay under the collar: only the front of the throat may spread
        if x.co.z < zn + .03 and not (x.co.y < yn - .03 and abs(x.co.x) < .05):
            t = min(1, (zn + .03 - x.co.z) / .03); dx, dy = x.co.x, x.co.y - yn; r = math.hypot(dx, dy); lim = .060 if h['sex'] == 'male' else .051
            if r > lim: k = 1 + (lim / r - 1) * t; x.co.x = dx * k; x.co.y = yn + dy * k
    # drop the mouth cavity and other inward faces: keep what the outside can see
    import bmesh; bm = bmesh.new(); bm.from_mesh(me); t = BVHTree.FromBMesh(bm); bad = []
    for f in bm.faces:
        c = f.calc_center_median(); seen = 0
        for d in ((0, -1, 0), (.7, -.7, 0), (-.7, -.7, 0), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, 0, 1), (0, -.7, .7), (0, -.7, -.7), (.7, .7, 0), (-.7, .7, 0)):
            d = Vector(d).normalized()
            if f.normal.dot(d) > 0.05 and t.ray_cast(c + d * 6e-4 + f.normal * 3e-4, d)[0] is None: seen = 1; break
        if not seen: bad.append(f)
    bmesh.ops.delete(bm, geom=bad, context='FACES')
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary and e.verts[0].co.z > zn + 0.03], sides=80)
    for co, no in (((0, 0, zn - 0.075), (0, 0, -1)), ((0.088, 0, 0), (1, 0, 0)), ((-0.088, 0, 0), (-1, 0, 0))): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    lay0 = None; bm.to_mesh(me); bm.free()
    zc = zh + 0.05
    def keep(co): # face first, then jaw line and ears
        f = max(0, min(1, (-(co.y - mid.y) - 0.035) / 0.05)) * max(0, 1 - abs(co.z - zc + 0.005) / 0.10); e = 0.35 if abs(co.x) > 0.072 and abs(co.z - zc) < 0.045 else 0; return max(f * 0.93, e, 0.3 if co.z > zc + .03 else 0)
    kit.decimate(ob, 280 if h.get('mask') else tris, keep); me = ob.data
    bm = bmesh.new(); bm.from_mesh(me); E = [e for e in bm.edges if e.is_boundary and min(q.co.z for q in e.verts) > zh - .07] # eye sockets and lips
    if E: r = bmesh.ops.holes_fill(bm, edges=E, sides=60); bmesh.ops.triangulate(bm, faces=r['faces'])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.to_mesh(me); bm.free()
    # ---- layout: angle across, height up, the face given most of the width
    def uv(co):
        a = math.atan2(co.x, -(co.y - mid.y)); s = abs(a) / math.pi; u = (s * 1.0 if s < 1 else 1); u = 1 - (1 - s) ** 2.1; z = co.z; r = math.hypot(co.x, co.y - mid.y); t = (z - (zn - 0.09)) / (crown + 0.02 - (zn - 0.09)); t = t * .55 if t < TC else TC * .55 + (t - TC) / (1 - TC) * (1 - TC * .55); top = max(0, (0.075 - r) / 0.075) if z > zh + 0.1 else 0; return (0.5 + math.copysign(u, a) * 0.5, 0.02 + (t * 0.93 + top * 0.05) * 0.96)
    TC = (zh - 0.045 - (zn - 0.09)) / (crown + 0.02 - (zn - 0.09)) # chin
    lay = me.uv_layers.new(name='atlas') if 'atlas' not in me.uv_layers else me.uv_layers['atlas']
    for p in me.polygons:
        q = [uv(me.vertices[i].co) for i in p.vertices]
        if max(x[0] for x in q) - min(x[0] for x in q) > 0.5: # crosses the seam at the back
            cx = sum(1 if me.vertices[i].co.x >= 0 else -1 for i in p.vertices); q = [((1.0 if cx > 0 else 0.0) if (x[0] > 0.5) != (cx > 0) else x[0], x[1]) for x in q]
        cr = [k for k, i in enumerate(p.vertices) if math.hypot(me.vertices[i].co.x, me.vertices[i].co.y - mid.y) < 0.02 and me.vertices[i].co.z > zh + .1]
        for k in cr: o = [q[j][0] for j in range(len(q)) if j not in cr]; q[k] = (sum(o) / len(o) if o else .5, q[k][1])
        for li, x in zip(p.loop_indices, q): lay.data[li].uv = x
    # ---- paint it
    EZ = J['eye.L____head'][2]
    S = SIZE * 2; col = np.zeros((S, S, 3), np.float32); got = np.zeros((S, S), bool); pos = {}; me.calc_loop_triangles(); me.update()
    for tr in me.loop_triangles:
        P = [me.vertices[i].co for i in tr.vertices]; N = [me.vertices[i].normal for i in tr.vertices]; U = np.array([lay.data[i].uv for i in tr.loops]) * S
        x0, y0 = np.floor(U.min(0) - 1).astype(int); x1, y1 = np.ceil(U.max(0) + 1).astype(int); D = (U[1, 1] - U[2, 1]) * (U[0, 0] - U[2, 0]) + (U[2, 0] - U[1, 0]) * (U[0, 1] - U[2, 1])
        if abs(D) < 1e-9: continue
        for y in range(max(0, y0), min(S, y1)):
            for x in range(max(0, x0), min(S, x1)):
                a = ((U[1, 1] - U[2, 1]) * (x + .5 - U[2, 0]) + (U[2, 0] - U[1, 0]) * (y + .5 - U[2, 1])) / D; c = ((U[2, 1] - U[0, 1]) * (x + .5 - U[2, 0]) + (U[0, 0] - U[2, 0]) * (y + .5 - U[2, 1])) / D; e = 1 - a - c
                if min(a, c, e) < -0.02: continue
                p = P[0] * a + P[1] * c + P[2] * e; nn = (N[0] * a + N[1] * c + N[2] * e).normalized(); eyes = abs(p.z - EZ) < .02 and nn.y < -.25 and abs(p.x) < .06; r = C.cast((p.x, p.y - .03, p.z), (0, 1, 0), 0.075) if eyes else C.cast(p + nn * 0.03, -nn, 0.075)
                if r is None: r = C.cast(p + nn * 0.01, -nn, 0.12)
                if r is None: continue
                col[y, x] = r[2] * (1.1 if r[3] == 2 else 1); got[y, x] = True; pos[(x, y)] = (r[0], r[1] if r[1].dot(nn) > 0 else nn, p, r[3])
    # occlusion on a coarse grid, with light from above
    ao = np.ones((S, S), np.float32); rng = np.random.default_rng(1); dirs = rng.normal(size=(40, 3)); dirs /= np.linalg.norm(dirs, axis=1)[:, None]; st = 4; low = np.full((S // st + 1, S // st + 1), np.nan, np.float32)
    for (x, y), (p, nn, q, tg) in pos.items():
        if x % st or y % st: continue
        s = w = 0
        for d in dirs:
            c = nn.x * d[0] + nn.y * d[1] + nn.z * d[2]
            if c < 0.05: continue
            k = c * (0.75 + 0.35 * d[2]); w += c; s += 0 if C.t.ray_cast(p + nn * 0.002, Vector(d), 0.12)[0] else k
        low[y // st, x // st] = s / max(w, 1e-6)
    m = np.isnan(low); low[m] = np.nanmean(low); yy, xx = np.mgrid[0:S, 0:S] / st; y0 = np.clip(yy.astype(int), 0, low.shape[0] - 2); x0 = np.clip(xx.astype(int), 0, low.shape[1] - 2); fy = yy - y0; fx = xx - x0
    ao = (low[y0, x0] * (1 - fy) + low[y0 + 1, x0] * fy) * (1 - fx) + (low[y0, x0 + 1] * (1 - fy) + low[y0 + 1, x0 + 1] * fy) * fx
    if h.get('mask'):
        kn = kit.tex('balaclava')[..., :3]
        for (x, y), (p, nn, q, tg) in pos.items():
            ez = J['eye.L____head'][2]; hole = abs(p.z - ez - 0.002) < 0.017 * (1 - (abs(p.x) / 0.066) ** 4 * .5) and abs(p.x) < 0.062 and p.y < mid.y - 0.03
            if not hole: col[y, x] = kn[int(p.z * 260) % kn.shape[0], int(math.atan2(p.x, p.y) * 60) % kn.shape[1]] * 1.5 + .012
    elif h.get('stubble'):
        for (x, y), (p, nn, q, tg) in pos.items():
            sm = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - e0) / (e1 - e0)))); no = math.sin(p.x * 900) * math.sin(p.z * 830 + p.y * 700) * .006
            horse = sm(mid.y - .05, mid.y - .02, p.y + no) * sm(zh - .02, zh + .005, p.z + no) * (1 - sm(zh + .095, zh + .125, p.z + no)); beard = sm(mid.y - .02, mid.y - .05, p.y) * (1 - sm(zh + .015, zh + .035, p.z)) * sm(zh - .075, zh - .05, p.z)
            col[y, x] = col[y, x] * (1 - .42 * h['stubble'] * horse) * (1 - np.array([.16, .12, .08]) * beard)
    if h.get('beard'): # short, trimmed, in the colour of his hair; the lips stay free
        k, *bc = h['beard']; ez = J['eye.L____head'][2]; sm = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - e0) / (e1 - e0))))
        for (x, y), (p, nn, q, tg) in pos.items():
            no = math.sin(x * 127.1 + y * 311.7) * 43758.5; no = 2 * (no - math.floor(no)) - 1; mouth = max(0, 1 - ((p.x - mid.x) / .026) ** 2 - ((p.z - ez + .071) / .0075) ** 2); d = ez - p.z; ax = abs(p.x - mid.x)
            low = sm(.054 - .22 * max(0, ax - .02), .078 - .22 * max(0, ax - .02), d + no * .004) * (1 - sm(.108, .130, d + no * .003)) * sm(mid.y + .008, mid.y - .035, p.y); w = k * low * (1 - min(1, mouth * 2.2)); col[y, x] = col[y, x] * (1 - w) + np.array(bc) * (1 + .30 * no) * w
    if h.get('stubble'): # a bald crown is paler than a cheek
        for (x, y), (p, nn, q, tg) in pos.items():
            k = max(0, min(1, (p.z - zh - .06) / .05)); L = float(col[y, x] @ np.array([.3, .59, .11])); col[y, x] = col[y, x] * (1 - .45 * k) + L * np.array([1.12, 1.0, .9]) * .45 * k
    col *= (0.42 + 0.72 * np.clip(ao, .3, 1.15))[..., None]
    # bleed outwards so that mip levels stay clean
    for _ in range(12):
        if got.all(): break
        acc = np.zeros_like(col); cnt = np.zeros((S, S), np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): g = np.roll(got, (dy, dx), (0, 1)); acc += np.roll(col, (dy, dx), (0, 1)) * g[..., None]; cnt += g
        new = ~got & (cnt > 0); col[new] = acc[new] / cnt[new][:, None]; got |= new
    col[~got] = col[got].mean(0); col = col.reshape(SIZE, 2, SIZE, 2, 3).mean((1, 3)); L = kit.lum(col)[..., None]
    col = np.clip((col - .02) * 1.05, 0, 1); kit.save(col, out + f'/head_{name}.png')
    parts = [ob]
    if h.get('fall'): # hair that hangs: its own shell, painted from the same photograph
        p = hp; hb = mh.make(p); w = [i for i, x in enumerate(hb.data.vertices)]; kit.decimate(hb, 150)
        lay2 = hb.data.uv_layers.new(name='atlas'); src = hb.data.uv_layers['src']; mean = ht[..., :3][ht[..., 3] > .6].mean(0)
        for l in range(len(hb.data.loops)): lay2.data[l].uv = src.data[l].uv
        parts.append(hb); a = ht[::4, ::4].copy() if ht.shape[0] >= 512 else ht; a[..., :3] *= .85; kit.save(a, out + f'/hair_{name}.png')
    return parts, J, crown
