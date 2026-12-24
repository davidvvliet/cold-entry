"""MakeHuman (CC0 assets) loader for headless Blender: morphs the base body and fits clothes to it.
Blender space: character faces -Y, Z up, character's left is +X. Metres."""
import json, os, re, glob
try: import bpy
except ImportError: bpy = None  # only build() needs it
import numpy as np

SRC = os.environ.get('MH_SRC', '')          # folder with mhsrc/ and packs/

def _obj(path):
    v, vt, f, ft, g, cur = [], [], [], [], [], ''
    for l in open(path, encoding='utf-8', errors='replace'):
        if l.startswith('v '): v.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): vt.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): cur = l.split()[1] if len(l.split()) > 1 else ''
        elif l.startswith('f '):
            p = [q.split('/') for q in l.split()[1:]]
            f.append([int(q[0]) - 1 for q in p]); g.append(cur)
            ft.append([int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in p])
    return np.array(v), np.array(vt if vt else [[0, 0]]), f, ft, g

_base = None
def base():
    global _base
    if _base is None: _base = _obj(f'{SRC}/mhsrc/base.obj')
    return _base

def target(name, v, w):
    if not w: return
    for l in open(f'{SRC}/mhsrc/t/{name}.target'):
        if l[0] == '#' or not l.strip(): continue
        p = l.split(); v[int(p[0])] += [w * float(p[1]), w * float(p[2]), w * float(p[3])]

def body(sex='male', age=0.0, muscle=0.5, weight=0.5, race='caucasian', ideal=0.6, tall=0.0, extra=()):
    """age 0 young .. 1 old; muscle/weight 0..1, 0.5 average. Returns MH-space verts (decimetres)."""
    v = base()[0].copy()
    for a, wa in (('young', 1 - age), ('old', age)):
        r = race if os.path.exists(f'{SRC}/mhsrc/t/{race}-{sex}-{a}.target') else 'caucasian'
        target(f'{r}-{sex}-{a}', v, wa)
        mu = {'min': max(0, 1 - 2 * muscle), 'average': 1 - abs(2 * muscle - 1), 'max': max(0, 2 * muscle - 1)}
        we = {'min': max(0, 1 - 2 * weight), 'average': 1 - abs(2 * weight - 1), 'max': max(0, 2 * weight - 1)}
        for m, x in mu.items():
            for k, y in we.items(): target(f'universal-{sex}-{a}-{m}muscle-{k}weight', v, wa * x * y)
    target(f'{sex}-ideal', v, ideal * (1 - age)); target(f'{sex}-maxheight', v, tall)
    for n, w in extra: target(n, v, w)
    return v

def to_bl(v):
    v = np.asarray(v); return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1) * 0.1

_skel = None
def joints(v):
    """Joint positions (Blender space) by name, e.g. 'upperarm01.L____head'."""
    global _skel
    if _skel is None: _skel = json.load(open(f'{SRC}/mhsrc/default.mhskel'))
    return {k: to_bl(v[i].mean(0)) for k, i in _skel['joints'].items()}, _skel['bones']

BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'uarmL', 'farmL', 'handL', 'fingL', 'clavR', 'uarmR', 'farmR', 'handR', 'fingR',
         'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
def bone_of(n):
    s = 'L' if n.endswith('.L') else 'R' if n.endswith('.R') else ''
    b = n[:-2] if s else n
    if b in ('root', 'pelvis', 'spine05'): return 'hips'
    if b in ('spine04', 'spine03'): return 'spine'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b in ('neck01', 'neck02'): return 'neck'
    if b in ('clavicle', 'shoulder01'): return 'clav' + s
    if b.startswith('upperarm'): return 'uarm' + s
    if b.startswith('lowerarm'): return 'farm' + s
    if b == 'wrist' or b.startswith('metacarpal') or b == 'finger1-1': return 'hand' + s
    if b.startswith('finger'): return 'fing' + s
    if b.startswith('upperleg'): return 'thigh' + s
    if b.startswith('lowerleg'): return 'shin' + s
    if b == 'foot': return 'foot' + s
    if b.startswith('toe'): return 'toe' + s
    return 'head'

_w = None
def base_weights():
    global _w
    if _w is None:
        d = json.load(open(f'{SRC}/mhsrc/default_weights.mhw'))['weights']
        _w = np.zeros((len(base()[0]), len(BONES)))
        for k, l in d.items():
            j = BONES.index(bone_of(k))
            for i, x in l: _w[i, j] += x
        s = _w.sum(1); _w[s < 1e-6, 0] = 1; _w /= _w.sum(1, keepdims=True)
        v, _, f, _, g = base()  # helper geometry has no weights of its own: take the nearest body vertex
        bodyv = np.unique(np.concatenate([x for x, y in zip(f, g) if y == 'body']))
        for i in np.setdiff1d(np.nonzero(s < 1e-6)[0], bodyv):
            _w[i] = _w[bodyv[np.argmin(((v[bodyv] - v[i]) ** 2).sum(1))]]
    return _w

class Piece:
    """verts (MH space), faces, uv faces, weights, texture paths"""
    def __init__(s, name, v, f, vt, ft, w, tex=None, alpha=False, nrm=None):
        s.name, s.v, s.f, s.vt, s.ft, s.w, s.tex, s.alpha, s.nrm = name, v, f, vt, ft, w, tex, alpha, nrm
        s.delete = set()
    def keep(s, fn):
        k = [i for i, q in enumerate(s.f) if fn(q)]
        s.f = [s.f[i] for i in k]; s.ft = [s.ft[i] for i in k]; return s

def body_piece(v, tex, group='body'):
    _, vt, f, ft, g = base()
    k = [i for i, x in enumerate(g) if x == group]
    return Piece(group, v, [f[i] for i in k], vt, [ft[i] for i in k], base_weights(), tex)

def cloth(folder, v, mat=None):
    """Fit a .mhclo asset to body verts `v`."""
    folder = folder if os.path.isabs(folder) else f'{SRC}/packs/{folder}'
    path = sorted(glob.glob(folder + '/*.mhclo'))[0]
    sc = np.ones(3); vm = []; dele = set(); mode = ''; objf = None; matf = None
    for l in open(path, encoding='utf-8', errors='replace'):
        p = l.split()
        if not p or p[0].startswith('#'): continue
        if p[0] in ('x_scale', 'y_scale', 'z_scale'):
            ax = 'xyz'.index(p[0][0]); a, b = int(p[1]), int(p[2]); sc[ax] = abs(v[a][ax] - v[b][ax]) / float(p[3]); continue
        if p[0] == 'obj_file': objf = p[1]; continue
        if p[0] == 'material': matf = p[1]; continue
        if p[0] == 'verts': mode = 'v'; continue
        if p[0] == 'delete_verts': mode = 'd'; continue
        if mode != 'd' and re.match(r'^-?\d', p[0]):
            vm.append(([int(p[0])] * 3 + [1, 0, 0, 0, 0, 0]) if len(p) == 1 else [int(x) for x in p[:3]] + [float(x) for x in p[3:9]]); continue
        if mode == 'd':
            i = 0
            while i < len(p):
                if i + 2 < len(p) and p[i + 1] == '-': dele.update(range(int(p[i]), int(p[i + 2]) + 1)); i += 3
                else:
                    if p[i].isdigit(): dele.add(int(p[i]))
                    i += 1
            continue
        if mode == 'd': mode = ''
    m = np.array(vm, float); idx = m[:, :3].astype(int); bw = m[:, 3:6]; off = m[:, 6:9] * sc
    pos = (v[idx] * bw[..., None]).sum(1) + off
    W = (base_weights()[idx] * np.clip(bw, 0, None)[..., None]).sum(1); W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
    ov, vt, f, ft, _ = _obj(os.path.join(folder, objf))
    tex = nrm = None; alpha = False
    mf = mat or os.path.join(folder, matf or '')
    if os.path.isfile(mf):
        for l in open(mf, encoding='utf-8', errors='replace'):
            p = l.split(None, 1)
            if len(p) == 2 and p[0] == 'diffuseTexture': tex = os.path.join(os.path.dirname(mf), p[1].strip())
            if len(p) == 2 and p[0] == 'normalmapTexture': nrm = os.path.join(os.path.dirname(mf), p[1].strip())
            if len(p) == 2 and p[0] == 'transparent' and p[1].strip() == 'True': alpha = True
    if tex and not os.path.isfile(tex): print('no tex', tex); tex = None
    if nrm and not os.path.isfile(nrm): nrm = None
    n = min(len(pos), len(ov))
    r = Piece(os.path.basename(folder), pos[:n], f, vt, ft, W[:n], tex, alpha, nrm); r.delete = dele
    return r

def make(piece, mat=None):
    """Blender object with UVs and bone vertex groups."""
    used = np.unique(np.concatenate([np.array(q) for q in piece.f])); re_i = -np.ones(len(piece.v), int); re_i[used] = np.arange(len(used))
    me = bpy.data.meshes.new(piece.name)
    me.from_pydata([tuple(x) for x in to_bl(piece.v[used])], [], [[int(re_i[i]) for i in q] for q in piece.f])
    uv = me.uv_layers.new(name='src')
    uv.data.foreach_set('uv', np.concatenate([piece.vt[np.array(q)] for q in piece.ft]).ravel().astype(np.float32))
    ob = bpy.data.objects.new(piece.name, me); bpy.context.scene.collection.objects.link(ob)
    for j, b in enumerate(BONES):
        g = ob.vertex_groups.new(name=b); w = piece.w[used, j]
        for i in np.nonzero(w > 0.004)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
    me.shade_smooth()
    if mat: me.materials.append(mat)
    return ob

_fw = None
def relax_hands(v, close=0.8, curl=(0.30, 0.38, 0.30)):
    """The base hand is spread like a glove on a stretcher: bring the fingers together and let them curl."""
    global _fw
    if _fw is None:
        d = json.load(open(f'{SRC}/mhsrc/default_weights.mhw'))['weights']; _fw = {k: l for k, l in d.items() if k.startswith(('finger', 'metacarpal'))}
    V = v.copy(); jt = _skel['joints'] if _skel else (joints(v) and _skel['joints']); P = lambda n, w='head': V[jt[f'{n}____{w}']].mean(0)
    def rot(ax, a):
        ax = ax / np.linalg.norm(ax); x, y, z = ax; c, s = np.cos(a), np.sin(a); C = 1 - c
        return np.array([[c + x * x * C, x * y * C - z * s, x * z * C + y * s], [y * x * C + z * s, c + y * y * C, y * z * C - x * s], [z * x * C - y * s, z * y * C + x * s, c + z * z * C]])
    acc = {}
    for s in 'LR':
        across = P(f'finger2-1.{s}') - P(f'finger5-1.{s}'); mid = P(f'finger3-3.{s}') - P(f'finger3-1.{s}'); fw = P(f'finger3-1.{s}') - P(f'wrist.{s}'); pn = np.cross(fw, across); pn /= np.linalg.norm(pn)
        if s == 'R': pn = -pn # out of the palm
        crossax = np.cross(mid, pn); crossax /= np.linalg.norm(crossax)
        for f in range(1, 6):
            M = np.eye(4); d = P(f'finger{f}-3.{s}') - P(f'finger{f}-1.{s}'); flat = d - pn * d.dot(pn); m = mid - pn * mid.dot(pn); a = np.arctan2(np.dot(np.cross(flat, m), pn), np.dot(flat, m)) * (close if f > 1 else .35)
            for j in range(1, 4):
                piv = P(f'finger{f}-{j}.{s}'); R = np.eye(3)
                if j == 1: R = rot(pn, a)
                R = rot(crossax, curl[j - 1] * ((.75 + .12 * f) if f > 1 else .5)) @ R if f > 1 or j > 1 else rot(pn, a) @ rot(crossax, .25)
                T = np.eye(4); T[:3, :3] = R; T[:3, 3] = piv - R @ piv; M = M @ T
                for i, w in _fw.get(f'finger{f}-{j}.{s}', []): acc.setdefault(i, []).append((w, M.copy()))
    for i, l in acc.items():
        W = sum(w for w, _ in l); p = np.append(V[i], 1); q = sum(w * (M @ p)[:3] for w, M in l); v[i] = q + V[i] * max(0, 1 - W) if W < 1 else q / W
    return v
