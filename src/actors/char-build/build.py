"""Builds public/models/people.bin and its textures.
   MH_SRC=<folder with mhsrc/ and packs/> blender -b --python build.py -- [outfit names | heads | all] """
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, math, json, time
import numpy as np
from mathutils import Vector
import mh, kit, heads
from kit import Acc, Surf

OUT = os.environ.get('CHAR_OUT', kit.ROOT + '/public/models/raw'); os.makedirs(OUT, exist_ok=True)
ATLAS = 448; SY = 'sys/clothes/'; SU = 'suits01/clothes/'
# atlas regions, in pixels: x, y, w, h (origin bottom left)
CL = (0, 96, 448, 352); SHEETS = [(384, 0, 64, 48), (384, 48, 64, 48)]; SW = 32
FEET = (0, 0, 96, 96); HAND = (96, 0, 64, 64); SKIN2 = (96, 64, 64, 32); MASKS = [(320, 32, 64, 64), (256, 32, 64, 64)]
SLOTS = [(160 + i * SW, 0) for i in range(7)] + [(160 + i * SW, SW * r) for r in (1, 2) for i in range(3)]; swpos = lambda i: SLOTS[i]

def comps(p):
    par = list(range(len(p.v)))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for q in p.f:
        for a in q[1:]: par[fd(a)] = fd(q[0])
    c = {}
    for i, q in enumerate(p.f): c.setdefault(fd(q[0]), []).append(i)
    return sorted(c.values(), key=lambda x: -len(x))
def sub(p, faces, name=None):
    r = mh.Piece(name or p.name, p.v, [p.f[i] for i in faces], p.vt, [p.ft[i] for i in faces], p.w, p.tex, p.alpha, p.nrm); r.delete = p.delete; return r

class Bld:
    def __init__(s, name, o):
        s.name, s.o = name, o; bpy.ops.wm.read_factory_settings(use_empty=True); kit.forget()
        s.v = mh.body(**o['body']); s.J, _ = mh.joints(s.v); s.v = mh.relax_hands(s.v); s.b = mh.to_bl(s.v); s.obs = []; s.dele = set(); s.sw = []; s.skin = kit.image(heads.find_tex(o['skin']), 2048); s.low = []
        s.z = lambda k: float(s.J[k + '____head'][2]); s.ground = 0
    def add(s, piece, rect, tris, spec=None, keep=None, uvbox=None, edit=None, spec2=None):
        """Dress him in `piece`: recoloured, laid out in `rect` of the atlas, thinned to `tris`."""
        img = kit.image(piece.tex, 1024) if piece.tex else np.ones((8, 8, 4), np.float32) * .7
        ob = mh.make(piece); me = ob.data
        if edit: edit(ob)
        me.calc_loop_triangles(); A = sum(t.area for t in me.loop_triangles); u = me.uv_layers['src'].data; Au = sum(abs((u[t.loops[1]].uv - u[t.loops[0]].uv).cross(u[t.loops[2]].uv - u[t.loops[0]].uv)) / 2 for t in me.loop_triangles); dens = math.sqrt(A / max(Au, 1e-9))
        if spec: img = kit.recolor(img, spec, dens)
        me.materials.append(kit.material(kit.to_image(img, piece.name), piece.nrm))
        lay = me.uv_layers.new(name='atlas'); x, y, w, h = rect; bx = uvbox or (0, 0, 1, 1)
        for i in range(len(u)): q = u[i].uv; lay.data[i].uv = ((x + 1 + (q[0] - bx[0]) / (bx[2] - bx[0]) * (w - 2)) / ATLAS, (y + 1 + (q[1] - bx[1]) / (bx[3] - bx[1]) * (h - 2)) / ATLAS)
        s.obs.append(ob); s.low.append((ob, tris, keep)); s.dele |= piece.delete; return ob
    def skinpart(s, pred, rect, tris, tint=None, off=0.0, keep=None, sexual=None):
        """Bare (or gloved) part of the body: faces whose vertices all satisfy `pred`(xyz, weights)."""
        W = mh.base_weights(); p = mh.body_piece(s.v, None); ok = np.array([pred(s.b[i], W[i]) for i in range(len(s.b))]); p.keep(lambda q: all(ok[i] for i in q))
        uv = p.vt[np.unique(np.concatenate([np.array(q) for q in p.ft]))]; bx = (*uv.min(0), *uv.max(0)); im = s.skin
        ob = mh.make(p)
        if off:
            for x in ob.data.vertices: x.co += x.normal * off
        ob.data.materials.append(kit.material(kit.to_image(kit.recolor(im[::2, ::2], tint, 1.8) if tint else im[::2, ::2], 'skin')))
        u = ob.data.uv_layers['src'].data; lay = ob.data.uv_layers.new(name='atlas'); x, y, w, h = rect
        for i in range(len(u)): q = u[i].uv; lay.data[i].uv = ((x + 1 + (q[0] - bx[0]) / (bx[2] - bx[0]) * (w - 2)) / ATLAS, (y + 1 + (q[1] - bx[1]) / (bx[3] - bx[1]) * (h - 2)) / ATLAS)
        s.obs.append(ob); s.low.append((ob, tris, keep)); return ob
    def hands(s, tint=None, off=0.0):
        """Low hands: four fingers as one bent block with painted gaps, and a thumb."""
        p = mh.body_piece(s.v, None); wr = float(s.J['wrist.L____head'][0]); ok = s.b[:, 0] > wr + .02; uv = np.array([p.vt[t[0]] for q, t in zip(p.f, p.ft) if all(ok[i] for i in q)])
        c = kit.sample(s.skin, uv[:, 0], uv[:, 1])[:, :3]; s.handcol = np.median(c, 0); s.glove = tint
        J, _ = mh.joints(s.v); W = lambda **k: np.array([k.get(n, 0) for n in mh.BONES], float); V3 = lambda q: np.array(q, float); g = 1.0 if s.o['body']['sex'] == 'male' else .86; s.handparts = []
        for sd in 'LR':
            j = lambda n, w='head': V3(J[f'{n}.{sd}____{w}']); ix, pk, mid = j('finger2-1'), j('finger5-1'), (j('finger3-1') + j('finger4-1')) / 2; wst = j('wrist'); fw = mid - wst; fw /= np.linalg.norm(fw); ac = ix - pk; ac -= fw * ac.dot(fw); ac /= np.linalg.norm(ac); pn = np.cross(fw, ac) * (1 if sd == 'L' else -1); fa = wst - j('lowerarm01'); fa /= np.linalg.norm(fa)
            m2 = (j('finger3-2') + j('finger4-2')) / 2; tip = (j('finger3-3', 'tail') + j('finger4-3', 'tail')) / 2; m3 = (j('finger3-3') + j('finger4-3')) / 2; d2 = tip - m3; d2 /= np.linalg.norm(d2); n2 = np.cross(d2, ac) * (1 if sd == 'L' else -1); o = off
            R = [(wst - fa * .055, ac, pn, .026, .0195, 0, 0, 0, W(**{'farm' + sd: 1})), (wst, ac, pn, .0285, .0185, 0, 0, .18, W(**{'farm' + sd: .5, 'hand' + sd: .5})), (mid, ac, pn, .0405, .0135, 0, -.010, .5, W(**{'hand' + sd: .8, 'fing' + sd: .2})), (m2, ac, pn, .0365, .0100, -.002, -.012, .76, W(**{'fing' + sd: 1})), (m3 + d2 * .004, ac, n2, .0335, .0085, -.003, -.014, .89, W(**{'fing' + sd: 1})), (tip, ac, n2, .027, .0045, -.006, -.017, 1.0, W(**{'fing' + sd: 1}))]
            pos, uvs, wt, tri = [], [], [], []
            def add(q, u, v, w): pos.append(q); uvs.append((u, v)); wt.append(w); return len(pos) - 1
            rows = []
            for i, (c0, a_, n_, w, t, di, dp, v, wg) in enumerate(R):
                f = (R[min(i + 1, 5)][0] - R[max(i - 1, 0)][0]); f = f / np.linalg.norm(f); w = (w + o) * g; t = (t + o) * g; E = [c0 + a_ * w + f * di * g, c0, c0 - a_ * w + f * dp * g]; q = []
                for k, (e, th) in enumerate(zip(E, (.62, 1.1, .55))): q.append(add(e - n_ * t * th, (k * 12.5) / 64, v, wg))
                for k, (e, th) in enumerate(zip(E, (.62, 1.0, .55))): q.append(add(e + n_ * t * th, (26.5 + k * 12.5) / 64, v, wg))
                rows.append(q)
            for A, B_ in zip(rows, rows[1:]):
                for x, y in ((0, 1), (1, 2), (2, 5), (5, 4), (4, 3), (3, 0)): tri += [[A[x], A[y], B_[y]], [A[x], B_[y], B_[x]]]
            e = rows[-1]; tri += [[e[0], e[1], e[4]], [e[0], e[4], e[3]], [e[1], e[2], e[5]], [e[1], e[5], e[4]]]; nT = len(tri)
            T = [wst + (j('finger1-1') - wst) * .55 + pn * .004, j('finger1-2'), j('finger1-3'), j('finger1-3', 'tail')]; rad = (.0145, .0125, .0100, .0060); rr = []
            for i, (q, r) in enumerate(zip(T, rad)):
                f = T[min(i + 1, 3)] - T[max(i - 1, 0)]; f /= np.linalg.norm(f); x = np.cross(f, pn); x /= np.linalg.norm(x); y = np.cross(f, x); r = (r + o) * g; rr.append([add(q + d * r, u / 64, i / 3, W(**{'hand' + sd: 1})) for d, u in ((x, 53), (y, 56.5), (-x, 60), (-y, 63))])
            for A, B_ in zip(rr, rr[1:]):
                for k in range(4): y = (k + 1) % 4; tri += [[A[k], A[y], B_[y]], [A[k], B_[y], B_[k]]]
            tri += [[rr[-1][0], rr[-1][1], rr[-1][2]], [rr[-1][0], rr[-1][2], rr[-1][3]]]; P = np.array(pos); T_ = np.array(tri)
            def orient(tr, L): # outwards from the nearest point of the middle line
                a, b, c_ = P[tr[:, 0]], P[tr[:, 1]], P[tr[:, 2]]; n = np.cross(b - a, c_ - a); m = (a + b + c_) / 3; L = np.array(L); LL = np.concatenate([L[:-1] + (L[1:] - L[:-1]) * t for t in np.linspace(0, 1, 9)]); o_ = m - LL[np.argmin(((m[:, None] - LL[None]) ** 2).sum(2), 1)]; fl = (n * o_).sum(1) < 0; tr = tr.copy(); tr[fl] = tr[fl][:, ::-1]; return tr
            T_ = np.concatenate([orient(T_[:nT], [r[0] for r in R]), orient(T_[nT:], T)]); N = np.zeros_like(P); fn = np.cross(P[T_[:, 1]] - P[T_[:, 0]], P[T_[:, 2]] - P[T_[:, 0]])
            for k in range(3): np.add.at(N, T_[:, k], fn)
            N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]; x, y, w, h = HAND; U = np.array(uvs); s.handparts.append(dict(pos=P, nor=N, uv=np.stack([(x + .5 + U[:, 0] * (w - 1)) / ATLAS, (y + .5 + U[:, 1] * (h - 1)) / ATLAS], 1), w=np.array(wt), tri=T_, tint=np.ones(len(P))))
    def painthand(s, out):
        x0, y0, w, h = HAND; yy, xx = np.mgrid[0:h, 0:w].astype(float); v = yy / (h - 1); rng = np.random.default_rng(5); g = s.glove
        if g: t = kit.tex(g['fab']); base = kit.sample(t, xx / w * .5, yy / h * .5)[..., :3] * np.array(g.get('mul', (1, 1, 1)))
        else: base = np.ones((h, w, 3)) * s.handcol * np.array([1.0, .97, .95]) * (1 + (rng.random((h, w, 1)) - .5) * .07)
        k = np.ones((h, w)); red = np.zeros((h, w))
        for lo, back in ((0, True), (26.5, False)):
            u = (xx - lo) / 25; m = (u > -.02) & (u < 1.02); f = u * 4; gap = np.abs(f - np.round(f)) * 6.25; inner = (np.round(f) > 0) & (np.round(f) < 4); on = np.clip((v - (.55 if back else .60)) / .06, 0, 1) * inner
            k = np.where(m, k * (1 - .62 * on * np.exp(-(gap / .75) ** 2)) * (1 - .12 * on * np.exp(-(gap / 2.0) ** 2)), k); c = np.abs(f % 1 - .5) # 0 in the middle of a finger
            for z, a in ((.76, .16), (.89, .12)) if back else ((.62, .2), (.76, .22), (.89, .16)): k = np.where(m, k * (1 - a * np.exp(-((v - z) * 63 / .8) ** 2)), k)
            if back: red += m * (np.exp(-((v - .5) / .045) ** 2) * (c < .3) * .6 + np.exp(-((v - .76) / .03) ** 2) * .4); nail = m & (v > .945) & (c < .27); k = np.where(nail, k * (1.0 if g else 1.16), k)
            else: red += m * (np.exp(-((v - .42) / .10) ** 2) * .5); k = np.where(m & (np.abs(v - .33 - .06 * np.sin(u * 3)) < .012), k * .82, k)
        th = xx >= 52; k = np.where(th & (np.abs(v - .66) < .02), k * .85, k); k = np.where(th & (v > .88) & (xx > 54) & (xx < 59), k * (1 if g else 1.12), k); k *= np.clip(.78 + v * 1.2, 0, 1) # shade of the cuff
        c = base * k[..., None]
        if not g: c *= 1 - red[..., None] * np.array([.02, .16, .17])
        out[y0:y0 + h, x0:x0 + w, :3] = np.clip(c, 0, 1) * .95
    def surface(s):
        zn = s.z('neck01'); p = mh.body_piece(s.v, None); ok = (s.b[:, 2] > zn - .01) & (np.abs(s.b[:, 0]) < .12); p.keep(lambda q: all(ok[i] for i in q)); s.headob = mh.make(p); s.hs = Surf([s.headob]); s.surf = Surf(s.obs); s.acc = Acc(s.surf); s.kits = []; s.masks = []; s.sheets = []; s.crown = float(s.b[:13380, 2].max()); s.EZ = s.z('eye.L'); return s.acc
    def kit(s): s.hat = Acc(s.surf); s.kits.append(s.hat); return s.hat
    def sheet(s, spec):
        """A large piece of cloth with one continuous 64 x 48 px picture; use with absolute uvs."""
        s.sheets.append(spec); assert len(s.sheets) <= 2; return 'sheet%d' % (len(s.sheets) - 1)
    def mask(s, paint):
        """Reserve a 64 px picture; paint(u, v) -> rgba."""
        s.masks.append(paint); assert len(s.masks) <= 2; return 'mask%d' % (len(s.masks) - 1)
    def swatch(s, name, spec):
        """A 32 px patch of cloth, leather or metal."""
        if name not in s.sw: s.sw.append(name); s.swimg = getattr(s, 'swimg', {}); s.swimg[name] = spec
        return name

    # ---- bake and export
    def bake(s):
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 3; sc.cycles.max_bounces = 2; sc.cycles.diffuse_bounces = 1
        w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -1; mr.inputs[3].default_value = .55; mr.inputs[4].default_value = 1.35
        nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], bg.inputs[0])
        R = ATLAS * 2; res = {}
        for kind in ('COLOR', 'LIGHT'):
            im = bpy.data.images.new('b' + kind, R, R, alpha=True, float_buffer=True); im.colorspace_settings.name = 'Non-Color'
            for o in s.obs:
                o.data.uv_layers.active = o.data.uv_layers['atlas']; o.data.uv_layers['atlas'].active_render = True
                for m in o.data.materials: m.node_tree.nodes['BAKE'].image = im; m.node_tree.nodes.active = m.node_tree.nodes['BAKE']
            bpy.ops.object.select_all(action='DESELECT')
            for o in s.obs: o.select_set(True)
            bpy.context.view_layer.objects.active = s.obs[0]
            sc.cycles.samples = 1 if kind == 'COLOR' else 28
            bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'} if kind == 'COLOR' else {'DIRECT', 'INDIRECT'}, margin=8, use_clear=True)
            a = np.empty(R * R * 4, np.float32); im.pixels.foreach_get(a); res[kind] = a.reshape(R, R, 4)
        c, l = res['COLOR'][..., :3], res['LIGHT'][..., :3].mean(2); out = c * (0.30 + 0.78 * np.clip(l, 0, 1.3))[..., None]
        out = out.reshape(ATLAS, 2, ATLAS, 2, 3).mean((1, 3)); up = out - (np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 4; out = np.clip(out + up * .55, 0, 1) # small textures want sharpening
        out = np.concatenate([out, np.ones(out.shape[:2] + (1,), out.dtype)], 2)
        for i, n in enumerate(s.sw):
            x, y = swpos(i); sp = s.swimg[n]; yy, xx = np.mgrid[0:SW, 0:SW]
            t = kit.tex(sp['fab']) if sp.get('fab') else np.ones((4, 4, 4), np.float32) * .8; k = sp.get('zoom', 1.0) * .25 / sp.get('size', .4); g = kit.sample(t, xx / SW * k, yy / SW * k)[..., :3] * np.array(sp.get('mul', (1, 1, 1)), np.float32)
            if sp.get('fn'): g = sp['fn'](g, xx, yy)
            out[y:y + SW, x:x + SW, :3] = np.clip(g, 0, 1)
        for (x, y, w, h), sp in zip(SHEETS, s.sheets):
            yy, xx = np.mgrid[0:h, 0:w]; g = kit.sample(kit.tex(sp['fab']), xx / w * sp.get('rep', 2.0), yy / h * sp.get('rep', 2.0) * .6)[..., :3] * np.array(sp.get('mul', (1, 1, 1)), np.float32); out[y:y + h, x:x + w, :3] = np.clip(sp['fn'](g, xx / w, yy / h) if sp.get('fn') else g, 0, 1)
        for (x, y, w, h), f in zip(MASKS, s.masks): yy, xx = np.mgrid[0:h, 0:w]; out[y:y + h, x:x + w] = np.clip(f((xx + .5) / w, (yy + .5) / h), 0, 1)
        s.painthand(out); kit.save(out, f'{OUT}/{s.name}.png')
    def finish(s):
        s.bake(); zmin = min(v.co.z for o in s.obs for v in o.data.vertices); parts = []; gz = zmin + (.012 if s.o['body']['sex'] == 'male' else .005)
        for o, t, keep in s.low: hi, src = kit.bvh([o]); N = [v.normal.copy() for v in o.data.vertices]; P = [tuple(f.vertices) for f in o.data.polygons]; hv = [v.co.copy() for v in o.data.vertices]; kit.decimate(o, t, keep); parts.append(lowpart(o, hi, N, P, hv))
        parts += s.handparts + [accpart(s.acc, s)]; kits = {f'kit{i}': [accpart(k, s)] for i, k in enumerate(s.kits)}
        crown = s.b[:13380, 2].max(); k = s.o.get('height', 1.80) / (crown - gz + .004)
        write(f'{OUT}/{s.name}.npz', dict(body=parts, **kits), s.J, gz, k, dict(kind='outfit', name=s.name, heads=s.o['heads'], sex=s.o['body']['sex']))
        print('BUILT', s.name, 'tris', sum(len(p['tri']) for p in parts), 'kits', [len(k[0]['tri']) for k in kits.values()], [len(p['tri']) for p in parts])

def lowpart(o, hi, N, P, hv, layer='atlas'):
    me = o.data; me.calc_loop_triangles(); W = kit.weights_of(o); lay = me.uv_layers[layer].data; nn = []
    for v in me.vertices:
        r = hi.find_nearest(v.co); q = P[r[2]]; w = [1 / (1e-5 + (hv[i] - v.co).length) for i in q]; n = sum((N[i] * x for i, x in zip(q, w)), Vector()).normalized(); nn.append(n if n.length > .5 else v.normal.copy())
    key = {}; pos, nor, uv, wt, tri = [], [], [], [], []
    for t in me.loop_triangles:
        if t.area < 1e-8: continue
        idx = []
        for l, i in zip(t.loops, t.vertices):
            u = lay[l].uv; k = (i, round(u[0] * 2048), round(u[1] * 2048))
            if k not in key: key[k] = len(pos); pos.append(tuple(me.vertices[i].co)); n = nn[i]; f = t.normal; n = n if n.dot(f) > -.2 else f; nor.append(tuple(n)); uv.append(tuple(u)); wt.append(W[i])
            idx.append(key[k])
        tri.append(idx)
    return dict(pos=np.array(pos), nor=np.array(nor), uv=np.array(uv), w=np.array(wt), tri=np.array(tri), tint=np.ones(len(pos)))

def accpart(a, b):
    pos, nor, uv, wt, tri, tint = [], [], [], [], [], []
    vn = [Vector() for _ in a.v]
    for f in a.f: n = (a.v[f[1]] - a.v[f[0]]).cross(a.v[f[2]] - a.v[f[0]]); [vn[i].__iadd__(n) for i in f]
    for f, u, sw in zip(a.f, a.uv, a.sw):
        if sw.startswith(('mask', 'sheet')) or b.swimg.get(sw, {}).get('abs'):
            x, y, w_, h_ = MASKS[int(sw[4:])] if sw.startswith('mask') else SHEETS[int(sw[5:])] if sw.startswith('sheet') else (*swpos(b.sw.index(sw)), SW, SW); U = np.array(u, float); n0 = len(pos)
            for j, q in zip(f, U): pos.append(tuple(a.v[j])); n = vn[j]; nor.append(tuple(n.normalized() if n.length > 0 else Vector((0, 0, 1)))); uv.append(((x + .5 + q[0] * (w_ - 1)) / ATLAS, (y + .5 + q[1] * (h_ - 1)) / ATLAS)); wt.append(a.w[j]); tint.append(1.0)
            for k in range(1, len(f) - 1): tri.append([n0, n0 + k, n0 + k + 1])
            continue
        i = b.sw.index(sw); x, y = swpos(i); U = np.array(u, float); U -= U.min(0); full = b.swimg[sw].get('full'); m = U.max(0); S = 1 / np.maximum(m, 1e-6) if full else np.full(2, min(1 / .25, 1 / max(m.max(), 1e-6))); U = U * S * (SW - 2) + 1; n0 = len(pos)
        for j, q in zip(f, U): pos.append(tuple(a.v[j])); n = vn[j]; nor.append(tuple(n.normalized() if n.length > 0 else Vector((0, 0, 1)))); uv.append(((x + q[0]) / ATLAS, (y + q[1]) / ATLAS)); wt.append(a.w[j]); tint.append(1.0)
        for k in range(1, len(f) - 1): tri.append([n0, n0 + k, n0 + k + 1])
    if not pos: return dict(pos=np.zeros((0, 3)), nor=np.zeros((0, 3)), uv=np.zeros((0, 2)), w=np.zeros((0, len(mh.BONES))), tri=np.zeros((0, 3), int), tint=np.zeros(0))
    return dict(pos=np.array(pos), nor=np.array(nor), uv=np.array(uv), w=np.array(wt), tri=np.array(tri), tint=np.array(tint))

JN = dict(hips=None, spine='spine04', chest='spine02', neck='neck01', head='head', clav='clavicle', uarm='upperarm01', farm='lowerarm01', hand='wrist', fing='finger3-1', thigh='upperleg01', shin='lowerleg01', foot='foot', toe='toe2-1')
def write(path, groups, J, gz, k, meta):
    G = lambda p: np.stack([-p[..., 0], p[..., 2] - gz, p[..., 1]], -1) * k  # to the game's axes, on the floor, at full height
    j = []
    for b in mh.BONES:
        s = b[-1] if b[-1] in 'LR' and b[:-1] in JN else ''; n = JN[b[:-1] if s else b]
        p = J['upperleg01.L____head'] * np.array([0, 1, 1]) + np.array([0, .012, .0]) if n is None else J[n + ('.' + s if s else '') + '____head']; j.append(G(np.array(p)).round(4).tolist())
    F = lambda n: G(np.array(J[n]))
    def palm(s): a = F(f'finger2-1.{s}____head') - F(f'finger5-1.{s}____head'); f = F(f'finger3-1.{s}____head') - F(f'wrist.{s}____head'); n = np.cross(a, f) if s == 'R' else np.cross(f, a); return (n / np.linalg.norm(n)).round(4).tolist()
    hz = J['head____head']; meta['rig'] = dict(j=j, crown=G(np.array([0, hz[1], meta.pop('crown', None) or hz[2] + .155])).round(4).tolist(), face=G(np.array([0, hz[1] - .1, hz[2] + .06])).round(4).tolist(), knuckL=F('finger3-1.L____head').round(4).tolist(), knuckR=F('finger3-1.R____head').round(4).tolist(), palmL=palm('L'), palmR=palm('R'))
    d = {}; meta['groups'] = {}
    for g, ps in groups.items():
        ps = [p for p in ps if len(p['tri'])]
        if not ps: continue
        n = 0; T = []
        for p in ps: T.append(p['tri'] + n); n += len(p['pos'])
        P = G(np.concatenate([p['pos'] for p in ps])); Nn = np.concatenate([p['nor'] for p in ps]); Nn = np.stack([-Nn[:, 0], Nn[:, 2], Nn[:, 1]], -1); W = np.concatenate([p['w'] for p in ps]); I = np.argsort(-W, 1)[:, :4]; V = np.take_along_axis(W, I, 1); V /= np.maximum(V.sum(1, keepdims=True), 1e-9)
        d[g + '_pos'] = P.astype(np.float32); d[g + '_nor'] = Nn.astype(np.float32); d[g + '_uv'] = np.concatenate([p['uv'] for p in ps]).astype(np.float32); d[g + '_si'] = I.astype(np.uint8); d[g + '_sw'] = V.astype(np.float32); d[g + '_idx'] = np.concatenate(T).astype(np.uint16); meta['groups'][g] = [len(P), int(sum(len(t) for t in T))]
    np.savez(path, meta=json.dumps(meta), **d)

def build_head(n):
    parts, J, crown = heads.build(n, OUT); gr = {}
    v = J; full = parts[0]
    for i, o in enumerate(parts):
        vs = [x.co.copy() for x in o.data.vertices]; hi, _ = kit.bvh([o]); N = [x.normal.copy() for x in o.data.vertices]; P = [tuple(f.vertices) for f in o.data.polygons]; gr['head' if i == 0 else 'hair'] = [lowpart(o, hi, N, P, vs)]
        if i: gr['hair'][0]['w'][:] = 0; gr['hair'][0]['w'][:, mh.BONES.index('head')] = 1
    sex = heads.HEADS[n]['sex']; foot = -0.818 if sex == 'male' else J['foot.L____head'][2] - .072
    write(f'{OUT}/head_{n}.npz', gr, J, foot, 1.80 / (crown - foot) if sex == 'male' else 1.70 / (crown - foot), dict(kind='head', name=n)); print('BUILT head', n)

if __name__ == '__main__':
    import outfits
    A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['all']
    for n in heads.HEADS:
        if n in A or 'heads' in A or 'all' in A: build_head(n)
    for n, o in outfits.OUTFITS.items():
        if n in A or 'all' in A: t = time.time(); b = Bld(n, o); o['make'](b); b.finish(); print('  ', round(time.time() - t, 1), 's')
