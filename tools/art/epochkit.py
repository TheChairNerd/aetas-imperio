"""What the later streets behind the title are made with: brick, concrete, steel, glass and light, and the game's own buildings from src/blocks at the height of the pavement."""
from streetscene import *
LAYERS = os.environ.get('LAYERS', OUTDIR + '/layers'); BLK = os.environ.get('BLK', OUTDIR + '/blk')
# name = (picture, size, contrast, own colour, relief, stains, roughness); UVS = how often the picture fits into one unit (3.4 m)
NEW = dict(brick=('brick-capuccino/color.jpg', 1.0, 2.2, 0.0, 0.5, 0.30, 0.86), concrete=('concrete-formwork/color.jpg', 1.0, 1.5, 0.0, 0.35, 0.34, 0.86), road=('asphalt-road/color.jpg', 1.0, 1.2, 0.0, 0.3, 0.20, 0.80), pave=('paving-stones/color.jpg', 1.0, 0.8, 0.0, 0.4, 0.30, 0.80), white=('steel-white-paint/color.jpg', 1.0, 1.0, 0.0, 0.03, 0.10, 0.34), sheet=('corrugated-weathered/color.jpg', 1.0, 1.0, 0.0, 0.6, 0.35, 0.50), ashlar=('stone-block-wall/color.jpg', 1.0, 0.7, 0.25, 0.5, 0.20, 0.88), slate=(LAYERS + '/slate.png', 1.0, 0.9, 0.1, 0.6, 0.25, 0.70), tiles=(LAYERS + '/barrel.png', 1.0, 0.9, 0.2, 0.7, 0.25, 0.80), render=('plaster-white/color.jpg', 1.0, 0.35, 0.0, 0.10, 0.22, 0.90), marble=('marble-bianco-lassa/color.jpg', 1.0, 1.0, 0.6, 0.0, 0.06, 0.22), lawn=(LAYERS + '/thatch.png', 1.0, 0.9, 0.0, 0.6, 0.4, 0.95), rust=('corten/color.jpg', 1.0, 1.0, 1.0, 0.15, 0.30, 0.85), planks=('clapboard-weathered/color.jpg', 1.0, 0.9, 0.0, 0.5, 0.25, 0.80), hull=('steel-white-paint/color.jpg', 1.0, 1.0, 0.0, 0.03, 0.14, 0.42), chrome=('steel-brushed/color.jpg', 1.0, 1.0, 0.0, 0.02, 0.05, 0.16), gloss=('steel-white-paint/color.jpg', 1.0, 1.0, 0.0, 0.0, 0.04, 0.10))
UVS_ = dict(brick=1.9, concrete=1.15, road=1.6, pave=1.5, white=1.0, sheet=2.4, ashlar=1.7, slate=1.9, tiles=2.0, render=1.3, marble=0.8, lawn=2.5, rust=1.0, planks=1.9, hull=1.0, chrome=1.0, gloss=1.0, pane=1, lit=1, see=1)
PIC.update(NEW); W.UVS.update(UVS_); EDGE.update(brick=(0.012, 0.45), concrete=(0.02, 0.55), pave=(0.012, 0.4), white=(0.018, 0.35), sheet=(0.01, 0.5), ashlar=(0.02, 0.45), slate=(0.01, 0.4), tiles=(0.01, 0.4), render=(0.016, 0.4), marble=(0.012, 0.2), rust=(0.012, 0.3), planks=(0.010, 0.4), hull=(0.030, 0.42), chrome=(0.012, 0.1)); METAL.update(chrome=0.95, sheet=0.35, hull=0.15)

def nodes(m):
    t = m.node_tree; N = t.nodes.new; K = t.links.new; geo = N('ShaderNodeNewGeometry')
    def ma(op, a, b_=None, clamp=False):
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
    def noise(scale, detail=4): n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; K(geo.outputs['Position'], n.inputs['Vector']); return n.outputs[0]
    def attr(name, what='Vector'): n = N('ShaderNodeAttribute'); n.attribute_name = name; return n.outputs[what]
    nz = N('ShaderNodeSeparateXYZ'); K(geo.outputs['Normal'], nz.inputs[0]); return t, N, K, ma, mix, noise, attr, nz.outputs[2]
PANE_LIT = [0.55]
def pane(m, name):
    """A window: bars, a room behind them, the sky in the glass, and some that are lit at night. 'at' = where on the pane, 'bars' = across, up, thickness; 'barc' = their paint."""
    t, N, K, ma, mix, noise, attr, up = nodes(m); b = t.nodes['Principled BSDF']; out = t.nodes['Material Output']; at = N('ShaderNodeSeparateXYZ'); K(attr('at'), at.inputs[0]); u, v, seed = at.outputs[0], at.outputs[1], at.outputs[2]; q = N('ShaderNodeSeparateXYZ'); K(attr('bars'), q.inputs[0]); nx, ny, th = q.outputs
    def near(x, n): f = ma('FRACT', ma('MULTIPLY', x, n)); return ma('DIVIDE', ma('MINIMUM', f, ma('SUBTRACT', 1.0, f)), n)
    d = ma('MINIMUM', near(u, nx), near(v, ny)); rim = ma('MINIMUM', ma('MINIMUM', u, ma('SUBTRACT', 1.0, u)), ma('MINIMUM', v, ma('SUBTRACT', 1.0, v))); bar = ma('MAXIMUM', ma('LESS_THAN', d, ma('MULTIPLY', th, 0.6)), ma('LESS_THAN', rim, ma('MULTIPLY', th, 1.5)))
    wn = N('ShaderNodeTexWhiteNoise'); wn.noise_dimensions = '1D'; K(ma('MULTIPLY', seed, 97.3), wn.inputs['W']); r1 = wn.outputs['Value']; sp = N('ShaderNodeSeparateColor'); K(wn.outputs['Color'], sp.inputs[0]); r2, r3 = sp.outputs[1], sp.outputs[2]
    curtain = ma('MULTIPLY', ma('GREATER_THAN', r2, 0.45), ma('LESS_THAN', ma('MINIMUM', u, ma('SUBTRACT', 1.0, u)), 0.24)); blind = ma('MULTIPLY', ma('LESS_THAN', r2, 0.18), ma('GREATER_THAN', v, ma('ADD', 0.45, ma('MULTIPLY', r3, 0.4)))); room = mix('MIX', ma('MAXIMUM', curtain, blind), (0.018, 0.020, 0.024), (0.30, 0.27, 0.22)); K(room, b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.06; b.inputs['Specular IOR Level'].default_value = 0.9
    wob = N('ShaderNodeBump'); wob.inputs['Strength'].default_value = 0.05; wob.inputs['Distance'].default_value = 0.05; K(noise(1.2, 2), wob.inputs['Height']); K(wob.outputs[0], b.inputs['Normal'])
    b2 = N('ShaderNodeBsdfPrincipled'); K(attr('barc', 'Color'), b2.inputs['Base Color']); b2.inputs['Roughness'].default_value = 0.5; em = N('ShaderNodeEmission'); em.inputs[1].default_value = 0; lit = ma('LESS_THAN', r1, PANE_LIT[0]); warm = mix('MIX', ma('MULTIPLY', r3, 0.8), (1.0, 0.60, 0.26), (1.0, 0.80, 0.55)); shade_ = ma('MULTIPLY', ma('ADD', ma('MULTIPLY', v, 0.5), 0.5), ma('ADD', ma('MULTIPLY', noise(2.4, 3), 0.9), 0.35)); g = N('ShaderNodeCombineColor'); [K(ma('MULTIPLY', ma('MULTIPLY', lit, shade_), ma('SUBTRACT', 1.0, ma('MULTIPLY', ma('MAXIMUM', curtain, blind), 0.55))), g.inputs[i]) for i in range(3)]; K(mix('MULTIPLY', 1.0, warm, g.outputs[0]), em.inputs[0]); GLOW.append((em, 1.7))
    ad = N('ShaderNodeAddShader'); K(b.outputs[0], ad.inputs[0]); K(em.outputs[0], ad.inputs[1]); mx = N('ShaderNodeMixShader'); K(bar, mx.inputs[0]); K(ad.outputs[0], mx.inputs[1]); K(b2.outputs[0], mx.inputs[2]); told(t, name, mx.outputs[0], out, attr('barc', 'Color'), up, noise, ma)
def lit(m, name):
    """Something that shines in its own colour."""
    t, N, K, ma, mix, noise, attr, up = nodes(m); b = t.nodes['Principled BSDF']; out = t.nodes['Material Output']; c = attr('paint', 'Color'); K(mix('MULTIPLY', 1.0, c, (0.35, 0.35, 0.35)), b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.4; em = N('ShaderNodeEmission'); K(c, em.inputs[0]); em.inputs[1].default_value = 0; GLOW.append((em, 4.0)); ad = N('ShaderNodeAddShader'); K(b.outputs[0], ad.inputs[0]); K(em.outputs[0], ad.inputs[1]); told(t, name, ad.outputs[0], out, c, up, noise, ma)
def see(m, name):
    """Clear glass: mostly not there, with the sky in it."""
    t, N, K, ma, mix, noise, attr, up = nodes(m); b = t.nodes['Principled BSDF']; out = t.nodes['Material Output']; c = attr('paint', 'Color'); g = N('ShaderNodeBsdfGlossy'); g.inputs['Roughness'].default_value = 0.04; tr = N('ShaderNodeBsdfTransparent'); K(mix('MIX', 0.80, c, (1.0, 1.0, 1.0)), tr.inputs[0]); fr = N('ShaderNodeFresnel'); fr.inputs[0].default_value = 1.5; mx = N('ShaderNodeMixShader'); K(ma('ADD', ma('MULTIPLY', fr.outputs[0], 0.8), 0.07, True), mx.inputs[0]); K(tr.outputs[0], mx.inputs[1]); K(g.outputs[0], mx.inputs[2]); told(t, name, mx.outputs[0], out, c, up, noise, ma)
for n_ in (*NEW, 'pane', 'lit', 'see'):
    W.MI[n_] = len(W.MATS); W.MATS.append(n_)
    if n_ in NEW: MAT.append(surface(n_))
    else: m_ = bpy.data.materials.new(n_); m_.use_nodes = True; globals()[n_](m_, n_); m_.cycles.emission_sampling = 'AUTO' if n_ == 'lit' else 'NONE'; MAT.append(m_)

# -- buildings made of code ---------------------------------------------------------------------------
KIND0 = ['render', 'wood', 'pave', 'sheet', 'white', 'planks', 'pave', 'render', 'pave', 'cloth', 'soil', 'brick', 'slate', 'tiles', 'concrete', 'hull']; KIND1 = ['slate', 'wood', 'slate', 'slate', 'white', 'planks', 'straw', 'slate', 'slate', 'cloth', 'sheet', 'brick', 'slate', 'tiles', 'concrete', 'hull']; REST = ['render', 'wood', 'ashlar', 'slate', 'ashlar', 'planks', 'straw', 'render', 'planks', 'cloth', 'soil', 'brick', 'slate', 'tiles', 'concrete', 'hull']
PANES = [[1, 1, 0.02, '#6b6f72'], [1, 2, 0.11, '#5a4028'], [4, 5, 0.035, '#2b2a28'], [4, 5, 0.05, '#5b3a22'], [5, 6, 0.09, '#6b4a2e'], [2, 4, 0.045, '#e9e2d0'], [3, 4, 0.035, '#3d4549'], [2, 1, 0.03, '#c9ced0'], [1, 1, 0.025, '#22272b'], [3, 2, 0.03, '#eef2ea'], [2, 3, 0.05, '#6e675c']]
_made = {}
def blk(name, x, y, z, turn=0.0, size=S, into='far', swap=None, skip=(), tint=None, soft=0.0):
    """One of them, standing with its middle at x, y, z. swap = other stuff for some kinds, e.g. {'render': 'concrete'}; into = 'near' for the layer before the camera."""
    key = (name, json.dumps(swap), str(tint))
    if key not in _made:
        B = open(f'{BLK}/{name}.blk', 'rb').read(); i = B.index(b'\n') + 1; H = json.loads(B[:i]); Vs, Ns, Cs, As, Ms = [], [], [], [], []
        for n, clear in zip(H['tris'], (False, True)):
            take = lambda t, k: np.frombuffer(B, t, k, i); V = take(np.float32, n * 9); i += n * 36; Nn = take(np.int8, n * 12); i += n * 12; C = take(np.uint8, n * 12); i += n * 12; Pn = take(np.uint8, n * 12); i += n * 12
            V = V.reshape(-1, 3, 3); C = C.reshape(-1, 3, 4); Pn = Pn.reshape(-1, 3, 4) / 255; code = C[:, 0, 3]; kind = code >> 5; no = (code & 31) >> 1; mat = np.array([W.MI[(KIND0, KIND1, REST, REST, REST)[k][n_]] if k < 5 else W.MI['pane'] if k == 5 else W.MI['lit'] if k == 6 else W.MI['see'] for k, n_ in zip(kind, no)])
            if clear: mat[:] = W.MI['see']
            for a, b_ in (swap or {}).items(): mat[mat == W.MI[a]] = W.MI[b_]
            Vs.append(V); Ns.append(Nn.reshape(-1, 3, 4)[..., :3] / 127); Cs.append(np.where(C[..., :3] / 255 <= 0.04045, C[..., :3] / 255 / 12.92, ((C[..., :3] / 255 + 0.055) / 1.055) ** 2.4)); As.append((Pn, no, kind)); Ms.append(mat)
        V = np.concatenate(Vs); Nn = np.concatenate(Ns); C = np.concatenate(Cs); mat = np.concatenate(Ms); Pn = np.concatenate([a[0] for a in As]); no = np.concatenate([a[1] for a in As]); C = C * (np.array(rgb(tint)) if tint else 1.0)
        fn = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); ax = np.abs(fn).argmax(1); uu = np.where(ax == 0, 2, 0); vv = np.where(ax == 1, 2, 1); ix = np.arange(len(V)); uv = np.stack([V[ix, :, uu], V[ix, :, vv]], -1) * np.array([W.UVS[W.MATS[m]] for m in mat])[:, None, None]
        n = len(V) * 3; me = bpy.data.meshes.new(name); G = V.reshape(-1, 3); me.vertices.add(n); me.vertices.foreach_set('co', g2b(G).astype(np.float32).ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index', np.arange(n, dtype=np.int32)); me.polygons.add(len(V)); me.polygons.foreach_set('loop_start', np.arange(0, n, 3, dtype=np.int32)); me.polygons.foreach_set('material_index', mat.astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(V), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', uv.astype(np.float32).ravel())
        def add(nm, t, a): q = me.attributes.new(nm, t, 'POINT'); q.data.foreach_set({'FLOAT_COLOR': 'color', 'FLOAT_VECTOR': 'vector', 'FLOAT': 'value'}[t], a.astype(np.float32).ravel())
        add('paint', 'FLOAT_COLOR', np.concatenate([C.reshape(-1, 3), np.ones((n, 1))], 1)); framed = Pn[:, :1, 3:4] > 0.9; free = np.stack([(V[ix, :, uu] / 0.27) % 1000, V[..., 1] / 0.33, np.floor(V[..., :1].mean(1) * 2) * 0.13 + np.floor(V[..., 1:2].mean(1) * 3) * 0.037 * np.ones((len(V), 3))], -1); at = np.where(framed, Pn[..., :3], free); add('at', 'FLOAT_VECTOR', at.reshape(-1, 3)); bars = np.array([PANES[min(k, 10)][:3] for k in no]); bars = np.where(framed[:, 0], bars, [[1, 1, 0.05]]); add('bars', 'FLOAT_VECTOR', np.repeat(bars, 3, 0)); add('barc', 'FLOAT_COLOR', np.repeat(np.array([[*rgb(PANES[min(k, 10)][3]), 1] for k in no]), 3, 0)); [me.materials.append(m) for m in MAT]; me.update(calc_edges=True); me.normals_split_custom_set(g2b(Nn.reshape(-1, 3)).tolist()); _made[key] = (me, H)
    me, H = _made[key]; o = bpy.data.objects.new(('near-' if into == 'near' else 'far-') + name, me); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (0, 0, turn); o.scale = (size, size, size); q = rot(turn) * size
    for f in H['fumes']: smoke.append([float(v) for v in np.array(f[:3]) @ q.T + [x, y, z]])
    return H, q, np.array([x, y, z])
def lot(name, s, side, back, deep=1.0, size=S, spin=0.0, dy=0.0, **k):
    """On a plot beside the lane, its front to the lane: back = from the middle of the lane to the front, deep = half its depth in units."""
    p, a = frame(s, side * (back + deep * size)); return blk(name, p[0], p[1] + dy, p[2], -side * Q90 - a + spin, size, **k)
def thing(name, s, side, turn=0.0, size=S, into='far', dy=0.0, **k): p, a = frame(s, side); return blk(name, p[0], p[1] + 0.05 * min(1.0, abs(side) / 1.6) + dy, p[2], turn - a, size, into, **k)
