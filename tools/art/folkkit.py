"""What folkbake.py and castbake.py share, inside Blender: the light, the painted surfaces, and how solids become meshes."""
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Vector
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import folk
argv = sys.argv[sys.argv.index('--') + 1:]; MODE = os.environ.get('KIT') or argv[0]; g2b = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); b2g = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 2; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -0.6; mr.inputs[2].default_value = 0.8; mr.inputs[3].default_value = 0.30; mr.inputs[4].default_value = 1.12; nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], bg.inputs['Strength'])

# ── surfaces ──────────────────────────────────────────────────────────────────────────────
#            metal bump  edge  dirt  mottle pattern
SURF = dict(skin=(0, 0.15, 0.10, 0.75, 0.10, None), gloss=(0, 0, 0, 0, 0, None), hair=(0, 0.9, 0.25, 0.9, 0.35, 'strand'), fur=(0, 1.0, 0.45, 1.0, 0.45, 'strand'), cloth=(0, 0.35, 0.16, 0.75, 0.16, 'weave'), quilt=(0, 1.0, 0.12, 0.6, 0.12, 'quilt'), mail=(0.75, 1.0, 0.1, 0.8, 0.12, 'mail'), scale=(0.8, 1.0, 0.25, 0.8, 0.22, 'scale'), leather=(0, 0.45, 0.45, 0.9, 0.28, 'weave'), steel=(1, 0.22, 0.75, 0.9, 0.22, 'scratch'), soot=(0, 0, 0, 0, 0, None), wood=(0, 0.6, 0.45, 0.8, 0.34, 'grain'), board=(0, 0.5, 0.25, 0.6, 0.16, 'planks'), bark=(0, 1.0, 0.4, 0.9, 0.5, 'grain'), straw=(0, 0.9, 0.25, 0.8, 0.40, 'strand'), wicker=(0, 1.0, 0.3, 0.9, 0.30, 'wicker'), rope=(0, 1.0, 0.3, 0.8, 0.25, 'twist'), horse=(0, 0.20, 0.10, 0.75, 0.16, 'coat'), hide=(0, 0.8, 0.3, 0.9, 0.42, 'coat'), stone=(0, 1.0, 0.5, 0.9, 0.35, 'rock'), ember=(0, 0.8, 0, 0, 0.6, 'rock'))
MATS, OUT = {}, []
def surface(name):
    metal, bump, edge, dirt, mottle, pat = SURF[name]; m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes.new; K = t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Roughness'].default_value = 1
    def put(v, s):
        if isinstance(v, tuple): s.default_value = (*v, 1) if len(v) == 3 and len(s.default_value) == 4 else v
        elif isinstance(v, (int, float)): s.default_value = v
        else: K(v, s)
    def M(op, a, b_=0.0, clamp=False): n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp; put(a, n.inputs[0]); put(b_, n.inputs[1]); return n.outputs[0]
    def X(op, f, a, b_):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = op; n.clamp_result = False; put(f, n.inputs[0]); put(a, n.inputs[6]); put(b_, n.inputs[7]); return n.outputs[2]
    def A(n_, o=0): n = N('ShaderNodeAttribute'); n.attribute_name = n_; return n.outputs[o]
    def noise(vec, s, det=3.0, r=0.55): n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = s; n.inputs['Detail'].default_value = det; n.inputs['Roughness'].default_value = r; K(vec, n.inputs['Vector']); return n.outputs[0]
    def rng(v, a, b_, c, d): n = N('ShaderNodeMapRange'); put(v, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b_; n.inputs[3].default_value = c; n.inputs[4].default_value = d; return n.outputs[0]
    geo = N('ShaderNodeNewGeometry'); pos = geo.outputs['Position']; col = A('paint'); grain = A('grain', 1); pt = N('ShaderNodeSeparateXYZ'); K(A('pat', 1), pt.inputs[0]); u, v = pt.outputs[0], pt.outputs[1]; h, shade, dist = None, None, 0.004; tau = 2 * math.pi
    wave = lambda q, s: M('SINE', M('MULTIPLY', q, tau / s))
    if pat == 'mail': r_ = M('MULTIPLY', wave(u, 0.0165), wave(v, 0.0165)); h = r_; shade = rng(r_, -0.7, 0.6, 0.42, 1.25)
    elif pat == 'scale': row = M('DIVIDE', v, 0.030); fl = M('FLOOR', row); fr = M('FRACT', row); c = M('ABSOLUTE', M('SINE', M('ADD', M('MULTIPLY', u, math.pi / 0.032), M('MULTIPLY', fl, Q_)))); h = M('MULTIPLY', M('POWER', c, 0.4), M('SUBTRACT', 1.0, fr)); shade = rng(h, 0.05, 0.75, 0.45, 1.3)
    elif pat == 'quilt': a_ = M('ABSOLUTE', M('SINE', M('MULTIPLY', M('ADD', u, v), math.pi / 0.062))); b2 = M('ABSOLUTE', M('SINE', M('MULTIPLY', M('SUBTRACT', u, v), math.pi / 0.062))); h = M('POWER', M('MINIMUM', a_, b2), 0.45); shade = rng(h, 0.15, 0.7, 0.55, 1.08); dist = 0.012
    elif pat == 'weave': h = noise(pos, 170, 2); shade = rng(h, 0.3, 0.7, 0.90, 1.08); dist = 0.002
    elif pat in ('strand', 'grain', 'scratch'): s = dict(strand=95, grain=62, scratch=120)[pat]; h = noise(grain, s, 4, 0.62); k = dict(strand=(0.62, 1.32), grain=(0.62, 1.22), scratch=(0.86, 1.10))[pat]; shade = rng(h, 0.32, 0.68, *k); dist = 0.006 if pat != 'scratch' else 0.0015
    elif pat == 'planks': gp = M('ABSOLUTE', M('SINE', M('MULTIPLY', u, math.pi / 0.058))); h = M('ADD', M('MULTIPLY', M('MINIMUM', gp, 0.16), 5.0), M('MULTIPLY', noise(grain, 70, 3), 0.5)); shade = M('MULTIPLY', rng(gp, 0.0, 0.14, 0.55, 1.0), rng(noise(grain, 70, 3), 0.3, 0.7, 0.84, 1.10)); dist = 0.004
    elif pat == 'wicker': fl = M('FLOOR', M('DIVIDE', v, 0.016)); h = M('MULTIPLY', M('ABSOLUTE', M('SINE', M('ADD', M('MULTIPLY', u, math.pi / 0.030), M('MULTIPLY', fl, Q_)))), M('ABSOLUTE', M('SINE', M('MULTIPLY', v, math.pi / 0.016)))); shade = rng(h, 0.05, 0.7, 0.40, 1.25); dist = 0.008
    elif pat == 'twist': h = M('ABSOLUTE', M('SINE', M('MULTIPLY', M('ADD', M('MULTIPLY', u, 1.4), v), math.pi / 0.014))); shade = rng(h, 0.0, 0.7, 0.55, 1.12)
    elif pat == 'coat': h = noise(grain, 60, 4); shade = rng(h, 0.3, 0.7, 0.84, 1.14); dist = 0.003
    elif pat == 'rock': h = noise(pos, 34, 6, 0.66); shade = rng(h, 0.3, 0.7, 0.62, 1.28); dist = 0.010
    c = col
    def scale_by(c, f): cb = N('ShaderNodeCombineColor'); [K(f, cb.inputs[i]) for i in range(3)]; return X('MULTIPLY', 1.0, c, cb.outputs[0])
    if shade is not None: c = scale_by(c, shade)
    if mottle: c = scale_by(c, rng(noise(pos, 13, 5, 0.6), 0.30, 0.70, 1 - mottle * 0.75, 1 + mottle * 0.75)); c = X('MULTIPLY', mottle * 0.9, c, X('MIX', noise(pos, 22, 3), (0.86, 0.96, 1.10), (1.14, 1.04, 0.86)))
    pn = geo.outputs['Pointiness']
    if edge: c = X('MIX', M('MULTIPLY', rng(pn, 0.515, 0.60, 0.0, 1.0), edge), c, X('ADD', 1.0, X('MULTIPLY', 1.0, c, (1.5, 1.45, 1.35)), (0.05, 0.045, 0.035)))
    if dirt: c = scale_by(c, rng(pn, 0.40, 0.497, 1 - 0.62 * dirt, 1.0))
    if name not in ('gloss', 'ember', 'soot'): xyz = N('ShaderNodeSeparateXYZ'); K(pos, xyz.inputs[0]); mud = M('MULTIPLY', rng(M('ADD', xyz.outputs[2], M('MULTIPLY', noise(pos, 26, 3), 0.10)), 0.05, 0.24, 1.0, 0.0), 0.62); c = X('MIX', mud, c, X('MULTIPLY', 1.0, c, (0.58, 0.46, 0.33)))
    if name == 'ember': c = X('MIX', rng(h, 0.36, 0.60, 0, 1), (0.03, 0.02, 0.02), (1.0, 0.30, 0.04))
    if h is not None and bump: bn = N('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = dist; K(h, bn.inputs['Height']); K(bn.outputs[0], b.inputs['Normal'])
    mk = N('ShaderNodeCombineColor'); K(A('team', 2), mk.inputs[0]); mk.inputs[1].default_value = metal; mk.inputs[2].default_value = 1.0 if name == 'ember' else 0.0; em = N('ShaderNodeEmission'); out = t.nodes['Material Output'].inputs[0]
    if MODE == 'look': blue = X('MULTIPLY', 1.0, c, (0.20, 0.52, 1.75)); c2 = X('MIX', A('team', 2), c, blue); K(c2, b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal * 0.55; b.inputs['Roughness'].default_value = 0.38 if metal else 0.8; b.inputs['Specular IOR Level'].default_value = 0.4; name == 'ember' and (K(c, b.inputs['Emission Color']), setattr(b.inputs['Emission Strength'], 'default_value', 3.0))
    else: K(c, b.inputs['Base Color'])
    OUT.append((t, b.outputs[0], em, c, mk.outputs[0], out)); return m
Q_ = math.pi / 2
ORDER = list(SURF); MAT = [surface(n) for n in ORDER]
def show(what):
    for t, bs, em, c, mk, out in OUT:
        if what == 'light': t.links.new(bs, out)
        else: t.links.new(c if what == 'paint' else mk, em.inputs[0]); t.links.new(em.outputs[0], out)

# ── solids to meshes ────────────────────────────────────────────────────────────────────────
def mesh(V, F, name='m'):
    me = bpy.data.meshes.new(name); me.from_pydata(g2b(np.asarray(V, float)).tolist(), [], [tuple(int(i) for i in f) for f in F]); me.update(); return me
def tidy(me): bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return me
def arrays(me): n = len(me.vertices); V = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', V); N = np.empty(n * 3, np.float32); me.vertices.foreach_get('normal', N); return b2g(V.reshape(-1, 3)).astype(float), [tuple(p.vertices) for p in me.polygons], b2g(N.reshape(-1, 3)).astype(float)
def through(me, *mods):
    o = bpy.data.objects.new('x', me); sc.collection.objects.link(o)
    for kind, kw in mods:
        m = o.modifiers.new(kind, kind)
        for k, v in kw.items(): setattr(m, k, v)
    r = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return r
def join(L): V, F, n = [], [], 0; [(V.append(v), F.extend([tuple(i + k for i in f) for f in fs])) for (v, fs), k in zip(L, np.cumsum([0] + [len(v) for v, _ in L[:-1]]))]; return np.concatenate(V), F
def fold(kind, d, V, N):
    th = np.arctan2(V[:, 0], V[:, 2]); n = folk.value(V, 11, 3) - 0.5; y0, y1 = V[:, 1].min(), V[:, 1].max(); t = 1 - (V[:, 1] - y0) / max(1e-6, y1 - y0)
    if kind in ('skirt', 'skirt2'): h = (np.sin(th * (13 if kind == 'skirt' else 15) + 5 * n) * 0.5 + np.sin(th * 7 + 1 + 4 * n) * 0.4) * np.clip(t * 1.5, 0, 1)
    elif kind == 'coat': r = 1 - np.abs(folk.value(V * [1, 2.4, 1], 15, 5) * 2 - 1) * 2; h = r * 0.55 + np.sin(th * 9 + 6 * n + V[:, 1] * 16) * 0.28 * np.clip(1.5 - t * 1.2, 0, 1)
    else: r = 1 - np.abs(folk.value(V * [1, 1.9, 1], 21, 7) * 2 - 1) * 2; h = r * 0.8
    return V + N * (h * d)[:, None]

def fine(J):
    """All pieces of one joint in full detail → (mesh with its paint, solids for the shell, ready low solids)."""
    G, parts = {}, []
    for i, q in enumerate(J): G.setdefault(q['fuse'] or f'#{i}', []).append(q)
    for k, L in G.items():
        q = L[0]; V, F = join([(x['V'], x['F']) for x in L]); me = mesh(V, F)
        if not k.startswith('#'): me = through(me, ('REMESH', dict(mode='VOXEL', voxel_size=q['vox'])), ('SMOOTH', dict(factor=0.5, iterations=q['soft'])))
        else: me = tidy(me)
        V, F, N = arrays(me); bpy.data.meshes.remove(me)
        if q['fold']: V = fold(*q['fold'], V, N)
        parts.append((q, V, F))
    M = mesh(*join([(V, F) for _, V, F in parts]), 'fine'); n = len(M.vertices); paint, team, grain, pat, mi = [], [], [], [], []
    for q, V, F in parts:
        t = np.full(len(V), q['team']); c = np.repeat(q['col'][None], len(V), 0)
        if q['mark']: m, c2 = q['mark'](V); t = t * m if q['team'] else m; c = c2 if np.ndim(c2) == 2 else np.where(m[:, None] < 0.5, c2, c)
        ext = np.ptp(V, 0); ax = int(np.argmax(ext)); g = V - V.mean(0); g = g.copy(); g[:, ax] *= 0.10
        mid = (V.max(0) + V.min(0)) / 2; pt = np.column_stack([np.arctan2(V[:, 0] - mid[0], V[:, 2] - mid[2]) * max(0.03, (ext[0] + ext[2]) / 4), V[:, 1], 0 * V[:, 0]]) if q['mat'] != 'board' else V - [mid[0], 0, 0]; paint.append(np.column_stack([c, np.ones(len(c))])); team.append(t); grain.append(g); pat.append(pt); mi += [ORDER.index(q['mat'])] * len(F)
    for nme, ty, k, v in (('paint', 'FLOAT_COLOR', 'color', paint), ('team', 'FLOAT', 'value', team), ('grain', 'FLOAT_VECTOR', 'vector', grain), ('pat', 'FLOAT_VECTOR', 'vector', pat)): M.attributes.new(nme, ty, 'POINT').data.foreach_set(k, np.concatenate(v).astype(np.float32).ravel())
    for m in MAT: M.materials.append(m)
    M.polygons.foreach_set('material_index', np.array(mi, np.int32)); M.polygons.foreach_set('use_smooth', np.ones(len(M.polygons), bool)); M.update(); o = bpy.data.objects.new('fine', M); sc.collection.objects.link(o); return o, [(V, F) for q, V, F in parts if q['thin'] is None], [q['thin'] for q, _, _ in parts if q['thin'] is not None and len(q['thin'])]
def light(joint, solids, thin, budget):
    """The shell: everything thick melted into one skin and thinned out, plus the ready simple solids."""
    L = [(V, F) for V, F in thin]; used = sum(len(f) - 2 for _, F in thin for f in F)
    if solids:
        me = through(mesh(*join(solids)), ('REMESH', dict(mode='VOXEL', voxel_size=0.0085 if joint[0] != 'body' or budget < 700 else 0.011)), ('SMOOTH', dict(factor=0.5, iterations=1)), ('TRIANGULATE', {})); n = len(me.polygons); me = through(me, ('DECIMATE', dict(ratio=min(1.0, max(60, budget - used * 0.5) / n)))); V, F, _ = arrays(me); bpy.data.meshes.remove(me); L.append((V, F))
    return join(L)
