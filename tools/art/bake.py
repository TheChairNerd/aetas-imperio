"""Lights the detailed buildings of designs.py and bakes them onto their plain shells. Run inside Blender, with nothing installed or saved there:
  blender -b --factory-startup -P tools/art/bake.py -- <textures folder> <raw folder> <picture size> <look-type> [<look-type> ...]
Then tools/art/finish.py turns the raw folder into what the game loads. The sun of the game stands still, so its light can be baked too:
  R sunlight that falls straight on, G light of the sky with everything it bounces off, plus sunlight that has bounced once or more."""
import bpy, sys, os, json, math, time
import numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workshop as W, designs as D, laterwalls as LW, later as LH
argv = sys.argv[sys.argv.index('--') + 1:]; SRC, RAW, SIZE = argv[0], argv[1], int(argv[2]); JOBS = argv[3:]; os.makedirs(RAW, exist_ok=True)
SUN = np.array([-0.55, 0.78, 0.36]); SUN /= np.linalg.norm(SUN); EYE = np.array([0.5, 0.70, 0.5]); EYE /= np.linalg.norm(EYE); EXT, FAR, PAD = 0.075, 0.22, 3
g2b = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
q = 1 if os.environ.get('QUICK') else 0

# -- the scene -------------------------------------------------------------------------------------
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 3; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'Standard'; sc.cycles.sample_clamp_indirect = 4; sc.render.use_persistent_data = False
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); cc = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -0.05; mr.inputs[2].default_value = 0.8; mr.inputs[3].default_value = 0.72; mr.inputs[4].default_value = 1.18; nt.links.new(mr.outputs[0], cc.inputs[1]); nt.links.new(cc.outputs[0], bg.inputs[0])
l = bpy.data.lights.new('sun', 'SUN'); l.energy = math.pi; l.color = (1, 0, 0); l.angle = math.radians(1.6); lo = bpy.data.objects.new('sun', l); sc.collection.objects.link(lo)
from mathutils import Vector
lo.rotation_euler = Vector(g2b(SUN)).to_track_quat('Z', 'Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.12)); floor = bpy.context.object; fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.15, 0.08, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; floor.data.materials.append(fm)

# -- surfaces: a photograph gives the grain, the corner colour gives the paint, noise the weather ------
#            picture                       size  contrast hue  bump  stains
PIC = dict(stone=('ground/rock_color.jpg', 1.0, 0.75, 0.10, 0.30, 0.30), plaster=('whitewash-wall/color.jpg', 1.0, 1.5, 0.0, 0.10, 0.42), wood=('dock/wood-weathered/color.jpg', 1.0, 0.8, 0.25, 0.22, 0.30), clay=('corten/color.jpg', 0.6, 0.75, 0.10, 0.12, 0.42), straw=('dock/cedar-grain/color.jpg', 1.0, 0.6, 0.0, 0.0, 0.36), felt=('wool-grey/color.jpg', 1.0, 0.7, 0.0, 0.08, 0.40), cloth=('linen-grey/color.jpg', 1.0, 0.8, 0.0, 0.08, 0.10), iron=('bronze-dark/color.jpg', 1.0, 0.5, 0.0, 0.05, 0.30), glow=None, soil=('gravel-white/color.jpg', 1.0, 0.8, 0.0, 0.3, 0.60), dark=None, gold=('bronze-dark/color.jpg', 1.0, 0.35, 0.0, 0.05, 0.25), rope=('dock/rope-manila/color.jpg', 0.5, 0.8, 0.0, 0.1, 0.2), paint=('dock/cedar-grain/color.jpg', 1.0, 0.9, 0.0, 0.1, 0.30))
images = {}
def picture(f):
    if f not in images: im = bpy.data.images.load(f'{SRC}/{f}'); im.colorspace_settings.name = 'sRGB'; a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, im.channels)[::37, :3]; m = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).mean(0); images[f] = (im, m)
    return images[f]
MAT, OUT = [], []
for name in W.MATS:
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes.new; K = t.links.new; b = t.nodes['Principled BSDF']; b.inputs['Specular IOR Level'].default_value = 0; b.inputs['Roughness'].default_value = 1; col = N('ShaderNodeAttribute'); col.attribute_name = 'paint'; c = col.outputs['Color']
    def math_(op, a, b_=None, clamp=False):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = clamp
        for i, v in enumerate((a, b_)):
            if v is None: continue
            if isinstance(v, (int, float)): n.inputs[i].default_value = v
            else: K(v, n.inputs[i])
        return n.outputs[0]
    def mix(op, f, a, b_):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = op; n.clamp_result = False
        for s, v in ((0, f), (6, a), (7, b_)):
            if isinstance(v, (int, float)): n.inputs[s].default_value = v
            elif isinstance(v, tuple): n.inputs[s].default_value = (*v, 1)
            else: K(v, n.inputs[s])
        return n.outputs[2]
    if PIC[name]:
        f, size, con, hue, bump, stain = PIC[name]; im, mean = picture(f); tx = N('ShaderNodeTexImage'); tx.image = im; uvn = N('ShaderNodeUVMap'); uvn.uv_map = 'uv'; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (size, size, 1); K(uvn.outputs[0], mp.inputs[0]); K(mp.outputs[0], tx.inputs[0]); bw = N('ShaderNodeRGBToBW'); K(tx.outputs[0], bw.inputs[0]); g = math_('POWER', math_('DIVIDE', bw.outputs[0], float(mean @ [0.2126, 0.7152, 0.0722])), con); g = math_('MINIMUM', g, 2.2)
        cb = N('ShaderNodeCombineColor'); [K(g, cb.inputs[i]) for i in range(3)]; c = mix('MULTIPLY', 1.0, c, cb.outputs[0])
        if hue: c = mix('MULTIPLY', hue, c, mix('DIVIDE', 1.0, tx.outputs[0], tuple(float(v) for v in mean)))
        geo = N('ShaderNodeNewGeometry'); ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 2.6; ns.inputs['Detail'].default_value = 5; ns.inputs['Roughness'].default_value = 0.62; K(geo.outputs['Position'], ns.inputs['Vector']); s = math_('MULTIPLY', math_('SUBTRACT', ns.outputs[0], 0.5), stain * 4.2); s = math_('ADD', s, 1.0); s = math_('MAXIMUM', s, 0.45); cb = N('ShaderNodeCombineColor'); [K(s, cb.inputs[i]) for i in range(3)]; c = mix('MULTIPLY', 1.0, c, cb.outputs[0])
        xyz = N('ShaderNodeSeparateXYZ'); K(geo.outputs['Position'], xyz.inputs[0]); z = xyz.outputs[2]; n2 = N('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 7; n2.inputs['Detail'].default_value = 4; K(geo.outputs['Position'], n2.inputs['Vector'])
        if name in ('stone', 'plaster', 'wood', 'felt'): mud = math_('MULTIPLY', math_('SUBTRACT', 1.0, math_('DIVIDE', math_('ADD', z, math_('MULTIPLY', n2.outputs[0], 0.18)), 0.42), True), 0.55); c = mix('MIX', mud, c, mix('MULTIPLY', 1.0, c, (0.42, 0.33, 0.22)))
        if name in ('stone', 'clay'): nz = N('ShaderNodeSeparateXYZ'); K(geo.outputs['Normal'], nz.inputs[0]); mo = math_('MULTIPLY', math_('MULTIPLY', math_('SUBTRACT', n2.outputs[0], 0.56), 5.0, True), math_('ADD', math_('MULTIPLY', nz.outputs[2], 0.5), 0.35, True), True); c = mix('MIX', math_('MULTIPLY', mo, 0.55), c, mix('MULTIPLY', 1.0, (0.16, 0.19, 0.055), cb.outputs[0]))
        if bump: bn = N('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = 0.02; K(bw.outputs[0], bn.inputs['Height']); K(bn.outputs[0], b.inputs['Normal'])
    if name == 'soil': c = mix('MULTIPLY', 1.0, c, (0.62, 0.56, 0.50))
    K(c, b.inputs['Base Color']); em = N('ShaderNodeEmission'); team = N('ShaderNodeAttribute'); team.attribute_name = 'team'; mk = N('ShaderNodeCombineColor'); K(team.outputs['Fac'], mk.inputs[0]); mk.inputs[1].default_value = 1.0 if name == 'glow' else 0.0; mk.inputs[2].default_value = 1.0; MAT.append(m); OUT.append((t, b.outputs[0], em, c, mk.outputs[0], t.nodes['Material Output'].inputs[0]))
def show(what):
    for t, bs, em, c, mk, out in OUT:
        if what == 'light': t.links.new(bs, out)
        else: t.links.new(c if what == 'paint' else mk, em.inputs[0]); t.links.new(em.outputs[0], out)

# -- meshes ----------------------------------------------------------------------------------------
def detailed(k):
    n = 0; Vs, Fs = [], []
    for V, F, *_ in k.parts: Vs.append(V); Fs.append(F + n); n += len(V)
    V = g2b(np.concatenate(Vs)).astype(np.float32); F = np.concatenate(Fs).astype(np.int32); me = bpy.data.meshes.new('fine'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set('material_index', np.concatenate([q[4] for q in k.parts]).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', np.concatenate([q[2] for q in k.parts]).astype(np.float32).ravel())
    a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.concatenate([q[3], np.ones((len(q[3]), 1))], 1) for q in k.parts]).astype(np.float32).ravel()); a = me.attributes.new('team', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.concatenate([q[5] for q in k.parts]).astype(np.float32))
    for m in MAT: me.materials.append(m)
    me.update(calc_edges=True); o = bpy.data.objects.new('fine', me); sc.collection.objects.link(o); return o, len(F)

def shell(k, even):
    """Drops what is hidden inside other solids, unfolds the rest and packs it into one square."""
    I = []; S = k.solids
    def inside(P, own):
        r = np.zeros(len(P), bool)
        for i, s in enumerate(S):
            if i == own or not s: continue
            m = np.ones(len(P), bool)
            for n, d in s: m &= P @ n < d - 1e-4
            r |= m
        return r
    for L in k.low:
        V, F = L['V'], []
        for f in L['F']:
            P = V[list(f)]; n = np.cross(P[1] - P[0], P[2] - P[0]) if len(f) < 4 else np.cross(P[2] - P[0], P[3] - P[1]); a = np.linalg.norm(n)
            if a < 1e-9: continue
            n /= a
            if not L['keep']:
                if P[:, 1].max() < -0.05: continue
                if n[1] < -0.95 and P[:, 1].max() < 0.3: continue
                c = P.mean(0); T = np.concatenate([c[None], *[P * (1 - u) + c * u for u in (0.04, 0.35, 0.7)]]) + n * 0.004
                if len(f) == 4: u, v = np.meshgrid(np.linspace(0.03, 0.97, 6), np.linspace(0.03, 0.97, 6)); u, v = u.ravel()[:, None], v.ravel()[:, None]; T = np.concatenate([T, (P[0] * (1 - u) + P[1] * u) * (1 - v) + (P[3] * (1 - u) + P[2] * u) * v + n * 0.004])
                if inside(T, L['own']).all(): continue
            F.append((f, n))
        L['seen'] = F
    # what no eye outside could ever see is dropped: from every side and at several heights a line is drawn to each face
    from mathutils.bvhtree import BVHTree
    pts, tri = [], []
    for L in k.low:
        o = len(pts); pts += [tuple(p) for p in L['V']]
        for f, _ in L['seen']: tri += [(o + f[0], o + f[j], o + f[j + 1]) for j in range(1, len(f) - 1)]
    tree = BVHTree.FromPolygons(pts, tri); views = [Vector((math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e))) for e in (0.25, 0.62, 1.1) for a in np.arange(12) / 12 * 2 * math.pi + e]
    def visible(P, n):
        c = P.mean(0); T = [c, *(P * 0.94 + c * 0.06), *(P * 0.5 + c * 0.5)]
        if len(P) == 4: T += [(P[0] * (1 - u) + P[1] * u) * (1 - v) + (P[3] * (1 - u) + P[2] * u) * v for u in (0.06, 0.28, 0.5, 0.72, 0.94) for v in (0.06, 0.35, 0.65, 0.94)]
        N = Vector(n); return any(tree.ray_cast(Vector(p + n * 0.006), d)[0] is None for p in T for d in views if d @ N > 0.05)
    for L in k.low:
        V = L['V']; F = [(f, n) for f, n in L['seen'] if L["keep"] or visible(V[list(f)], n)]
        # faces of one island that no longer touch are packed on their own
        left = list(range(len(F))); groups = []
        while left:
            g = [left.pop(0)]; seen = set(F[g[0]][0]); more = True
            while more:
                more = False
                for i in list(left):
                    if len(seen & set(F[i][0])) >= 2: g.append(i); seen |= set(F[i][0]); left.remove(i); more = True
            groups.append([F[i] for i in g])
        for g in groups:
            face = max(float(n @ EYE) for _, n in g); dens = L['dens'] * (1.0 if even or face > -0.12 else 0.42); ids = sorted({i for f, _ in g for i in f}); at = {v: i for i, v in enumerate(ids)}; uv = L['uv'][ids]; uv = uv - uv.min(0); c, s = 1.0, 0.0
            I.append(dict(V=V[ids], uv=uv * dens, wave=L['wave'][ids], fade=L['fade'][ids], F=[tuple(at[i] for i in f) for f, _ in g], N=[n for _, n in g], own=L['own']))
    # packing: highest first onto a skyline
    def pack(scale):
        B = []
        for i, s in enumerate(I): a, b = s['uv'].max(0) * scale; B.append((math.ceil(a) + 2 * PAD, math.ceil(b) + 2 * PAD, i))
        sky = [(0, 0, SIZE)]; spot = {}
        for a, b, i in sorted(((max(a, b), min(a, b), i) if False else (a, b, i) for a, b, i in B), key=lambda q: (-min(max(q[0], q[1]), 1e9), -min(q[0], q[1]))):
            best = None
            for turned, (bw, bh) in enumerate(((a, b), (b, a))):
                for j in range(len(sky)):
                    x, y, _ = sky[j]
                    if x + bw > SIZE: break
                    m, r, q = y, bw, j
                    while r > 0 and q < len(sky): m = max(m, sky[q][1]); r -= sky[q][2]; q += 1
                    if r > 0 or m + bh > SIZE: continue
                    waste = 0; r, q = bw, j
                    while r > 0: t = min(r, sky[q][2]); waste += (m - sky[q][1]) * t; r -= sky[q][2]; q += 1
                    score = (m + bh + waste / bw * 0.6, x)
                    if best is None or score < best[0]: best = (score, x, m, bw, bh, turned)
            if best is None: return None
            _, x, y, bw, bh, turned = best; spot[i] = (x + PAD, y + PAD, turned); new = []
            for sx_, sy, sw in sky:
                if sx_ + sw <= x or sx_ >= x + bw: new.append((sx_, sy, sw)); continue
                if sx_ < x: new.append((sx_, sy, x - sx_))
                if sx_ + sw > x + bw: new.append((x + bw, sy, sx_ + sw - x - bw))
            new.append((x, y + bh, bw)); new.sort(); sky = []
            for s in new:
                if sky and sky[-1][1] == s[1]: sky[-1] = (sky[-1][0], s[1], sky[-1][2] + s[2])
                else: sky.append(s)
        return spot
    area = sum(float(np.prod(s['uv'].max(0) + 0.001)) for s in I); lo_, hi_ = 0.35 * SIZE / math.sqrt(area), 1.0 * SIZE / math.sqrt(area); spot = None
    for _ in range(9):
        m = (lo_ + hi_) / 2; r = pack(m)
        if r: spot, scale, lo_ = r, m, m
        else: hi_ = m
    while spot is None: lo_ *= 0.8; scale = lo_; spot = pack(lo_)
    V, UV, NO, WV, FD, T, n = [], [], [], [], [], [], 0; key = lambda p: tuple(np.round(p, 3))
    soft = {}
    for s in I:
        s['bent'] = len(s['N']) > 1 and min(float(s['N'][0] @ q) for q in s['N']) < 0.995
        if s['bent']:
            for f, nn in zip(s['F'], s['N']):
                for i in f: kk = (s['own'], key(s['V'][i])); soft[kk] = soft.get(kk, 0) + nn
    for i, s in enumerate(I):
        x, y, turned = spot[i]; uv = s['uv'] * scale; uv = uv[:, ::-1] if turned else uv; uv = (uv + [x, y]) / SIZE; m = len(s['V']); no = np.array([soft[(s['own'], key(p))] for p in s['V']]) if s['bent'] else np.repeat(s['N'][0][None], m, 0); no = no / np.linalg.norm(no, axis=1, keepdims=True); V.append(s['V']); UV.append(uv); NO.append(no); WV.append(s['wave']); FD.append(s['fade'])
        for f in s['F']: T += [(n + f[0], n + f[j], n + f[j + 1]) for j in range(1, len(f) - 1)]
        n += m
    return np.concatenate(V), np.concatenate(NO), np.concatenate(UV), np.concatenate(WV), np.concatenate(FD), np.array(T, np.int32), scale

def plain(V, NO, UV, T, img):
    me = bpy.data.meshes.new('shell'); me.from_pydata(g2b(V).tolist(), [], T.tolist()); me.uv_layers.new(name='uv').data.foreach_set('uv', UV[T.ravel()].astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', np.ones(len(T), bool)); me.normals_split_custom_set(g2b(NO)[T.ravel()].tolist()); m = bpy.data.materials.new('shell'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img; m.node_tree.nodes.active = t; me.materials.append(m); o = bpy.data.objects.new('shell', me); sc.collection.objects.link(o); return o

def bake(kind, samples, **o):
    sc.cycles.samples = samples; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=EXT, max_ray_distance=FAR, margin=0, use_clear=True, target='IMAGE_TEXTURES', **o); a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[::-1].copy()

for job in JOBS:
    t0 = time.time(); look, kind = job.split('-'); turned = kind in ('gateturn', 'picketturn'); late = look in LW.LOOKS; L = (LW if late else D).LOOKS[look]; k = W.Kit(sum(ord(c) * (i + 3) for i, c in enumerate(job.replace('turn', '')))); DR = LH.DRAW.get(look, {}).get(kind) or (LW if late else D).DRAW[kind.replace('turn', '')]
    with k.at(0, 0, 0, math.pi / 2 if turned else 0): DR(k, L)
    fine, nf = detailed(k); V, NO, UV, WV, FD, T, scale = shell(k, kind.replace('turn', '') in D.SIDES); t1 = time.time(); img = bpy.data.images.new('bake', SIZE, SIZE, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; low = plain(V, NO, UV, T, img); low.hide_render = False
    bpy.ops.object.select_all(action='DESELECT'); fine.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low; lo.hide_render = True
    show('paint'); paint = bake('EMIT', 8 if q else 24); show('mask'); mask = bake('EMIT', 4 if q else 12); show('light'); lo.hide_render = False
    direct = bake('DIFFUSE', 24 if q else 96, pass_filter={'DIRECT'}); bounce = bake('DIFFUSE', 32 if q else 192, pass_filter={'INDIRECT'})
    np.savez(f'{RAW}/{job}.npz', paint=paint[..., :3].astype(np.float16), mask=mask[..., :3].astype(np.float16), sun=direct[..., 0].astype(np.float16), sky=(direct[..., 1] + bounce[..., 1]).astype(np.float16), bounce=bounce[..., 0].astype(np.float16), V=V, NO=NO, UV=UV, WV=WV, FD=FD, T=T, scale=scale); json.dump(dict(green=k.green, smoke=k.smoke, fire=k.fire, tall=float(V[:, 1].max()), scale=scale), open(f'{RAW}/{job}.json', 'w'))
    print(f'DONE {job}: {nf} fine faces, {len(T)} triangles, {scale:.0f} px a tile, {t1 - t0:.1f} s to build, {time.time() - t1:.1f} s to bake', flush=True)
    for o in (fine, low): me = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    bpy.data.images.remove(img)
