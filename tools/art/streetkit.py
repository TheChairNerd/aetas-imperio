"""What the title's street and its signs are made with: smaller stones, leaves, flowers, lanterns, surfaces that shine and a camera that takes the picture.
In a picture of the 'data' light every surface tells how far it is and how much the wind moves it."""
import bpy, sys, os, json, math, time
import numpy as np
from mathutils import Vector, Matrix
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import workshop as W, designs as D
argv = sys.argv[sys.argv.index('--') + 1:]; SRC, WOODS, OUTDIR, VIEW = argv[:4]; TALL = int(argv[4]) if len(argv) > 4 else 720; SAMPLES = int(argv[5]) if len(argv) > 5 else 96; os.makedirs(OUTDIR, exist_ok=True)
SNOW = os.environ.get('SNOW') == '1'; PI = math.pi; Q90 = PI / 2; t00 = time.time()
W.MATS += ['leaf', 'petal', 'glass', 'steel', 'cobble', 'fruit', 'land', 'snow', 'bark']; W.MI.update({m: i for i, m in enumerate(W.MATS)}); W.UVS.update(leaf=1, petal=1, glass=1, steel=1, cobble=3.0, fruit=3, land=0.05, snow=1, bark=1)
rot, rots, rbox, tube, ball, swept, grid, rgb, Tpl = W.rot, W.rots, W.rbox, W.tube, W.ball, W.swept, W.grid, W.rgb, W.Tpl; R = lambda *a: W.rnd.uniform(*a); S = 3.4
class Kit(W.Kit):
    """The same masons with smaller stones: here a wall is seen from the pavement."""
    def lay(k, w, h, col, style='rubble', y0=0.0, half=None):
        A = style == 'ashlar'; P, Z = [], []; y = y0; r = W.rnd
        while y < y0 + h - 0.012:
            c = min(r.uniform(0.095, 0.11) if A else r.uniform(0.045, 0.095), y0 + h - y); c = y0 + h - y if y0 + h - y - c < 0.03 else c; w2 = w / 2 if half is None else half(y + c / 2); x = -w2
            while x < w2 - 0.008: s = r.uniform(0.15, 0.25) if A else r.uniform(0.055, 0.18); s = w2 - x if w2 - x - s < 0.045 else s; P.append((x + s / 2, y + 0.003, -0.030 + r.uniform(-0.003, 0.004 if A else 0.012))); Z.append((s - 0.007, c - 0.0065, 0.064)); x += s
            y += c
        if not P: return
        P, Z = np.array(P), np.array(Z); base = rgb(col); n = len(P); warm = np.where(r.random((n, 1)) < 0.25, [[1.16, 1.0, 0.76]], np.where(r.random((n, 1)) < 0.2, [[0.82, 0.90, 1.0]], [[1, 1, 1]])); T = k.ashlar if A else k.stones; pick = r.integers(0, len(T), n)
        for i, t in enumerate(T):
            m = pick == i
            if m.any(): k.put(t, 'stone', base * warm[m], P[m], rots(np.zeros(m.sum()), np.zeros(m.sum()), r.normal(0, 0.004 if A else 0.03, m.sum())), Z[m], vary=0.10 if A else 0.18)
        if half is None: k.put(rbox(w - 0.01, h, 0.04, 0.003, 0.5), 'plaster', base * 0.62, (0, y0, -0.034))
    def quoins(k, w, h, d, col, s=0.10, y=0.0):
        n = max(1, round(h / 0.115)); c = h / n
        for a in (-1, 1):
            for b in (-1, 1):
                for i in range(n): u, v = (s * 1.6, s) if (i + (a * b > 0)) % 2 else (s, s * 1.6); k.put(rbox(u, c - 0.008, v, 0.012, 0.2, 0.003), 'stone', col, (a * (w / 2 - u / 2 + 0.014), y + i * c + 0.003, b * (d / 2 - v / 2 + 0.014)), vary=0.12)
    def sack(k, x, z, r=0.11, y=0.0, col='#cbb283'):
        """Sagging, creased, tied with cord."""
        a = np.linspace(0, 2 * PI, 49); pr = [(0.0, 0.0), (0.80, 0.0), (1.02, 0.12), (1.06, 0.34), (0.98, 0.62), (0.80, 0.92), (0.50, 1.18), (0.24, 1.34), (0.19, 1.40), (0.30, 1.52), (0.40, 1.60), (0.30, 1.59), (0.0, 1.50)]; q = np.interp(np.linspace(0, len(pr) - 1, 49), range(len(pr)), [p_[0] for p_ in pr]); v = np.interp(np.linspace(0, len(pr) - 1, 49), range(len(pr)), [p_[1] for p_ in pr]); s0 = R(0, 9); A, B = np.meshgrid(a, np.arange(49)); Q, Y = q[B], v[B]; crease = 1 + 0.030 * np.sin(A * 3 + s0 + Y * 2) + 0.022 * np.sin(A * 7 + s0 * 2 + Y * 5) + np.clip((Y - 0.75) / 0.6, 0, 1) * 0.11 * np.sin(A * 11 + s0) + 0.018 * np.sin(Y * 16 + np.sin(A * 4 + s0) * 1.6); V = np.stack([np.sin(A) * Q * crease * r * 1.02 + 0.05 * r * Y * math.sin(s0), Y * r * (1 + 0.04 * np.sin(A * 2 + s0)), np.cos(A) * Q * crease * r * 0.92], -1).reshape(-1, 3); F = np.array([(j * 49 + i, j * 49 + i + 1, j * 49 + i + 50, j * 49 + i + 49) for j in range(48) for i in range(48)]); k.put(Tpl(V, F), 'cloth', col, (x, y, z), rot(R(0, 6)), vary=0.12); k.put(swept([(math.sin(t) * r * 0.225 + 0.05 * r * 1.4 * math.sin(s0) * 0, r * 1.38, math.cos(t) * r * 0.21) for t in np.linspace(0, 2 * PI, 14)], 0.006), 'rope', '#8a6a3a', (x, y, z))
    def cover(k, style, w, L, col, half=None, sag=0.0):
        W.Kit.cover(k, style, w, L, col, half, sag)
        if SNOW: # a blanket with soft edges, thin where the wind takes it
            f = half or (lambda z: w); a, b, c = R(0, 9, 3); hum = lambda x, z: np.sin(x * 5 + a + np.sin(z * 4 + b) * 1.3) * 0.5 + np.sin(z * 7 + c + np.sin(x * 9 + a)) * 0.3 + np.sin(x * 17 + z * 13 + b) * 0.2
            def sheet(u, v):
                z = v * (L + 0.05) - 0.03; x = u * np.array([f(max(0.0, q)) for q in z]) * 1.02; e = np.clip(np.minimum((1 - np.abs(u)) * w / 0.09, (L + 0.02 - z) / 0.10), 0, 1); n = hum(x, z); return np.stack([x, k.TH[style] - 0.055 + (0.078 + 0.020 * n) * np.sqrt(e) * np.clip(1.15 + n * 0.9, 0.0, 1) - (sag * (1 - (x / w) ** 2) if sag else 0), z], 1)
            V, F = grid(np.linspace(-1, 1, max(8, int(w * 2 / 0.026))), np.linspace(0, 1, max(8, int(L / 0.026))), sheet); k.put(Tpl(V, F[:, ::-1]), 'snow', '#e6ebf4', vary=0.0)
GREEN = ['#4d6b26', '#5f7d2f', '#3f5c22', '#728b3a', '#567a34']; AUTUMN = ['#8a3a20', '#a85a28', '#6f7d2f', '#7a4a22']
def leaves(k, P, N, size, cols, mat='leaf', lobes=5):
    """Leaves with real outlines, each turned a little from the wall behind it."""
    n = len(P); u, v = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 5)); w = np.sin(np.clip(v * 1.06, 0, 1) * PI) ** 0.62 * (0.62 + 0.22 * np.cos(v * PI * lobes)); V = np.stack([(u * w * 0.56).ravel(), v.ravel(), (0.10 * np.abs(u) * w - 0.16 * v * v).ravel()], 1); F = np.array([(j * 5 + i, j * 5 + i + 1, j * 5 + i + 6, j * 5 + i + 5) for j in range(4) for i in range(4)]); N = np.asarray(N, float); N = N / np.linalg.norm(N, axis=1, keepdims=True); ry = np.arctan2(N[:, 0], N[:, 2]); r = W.rnd; k.put(Tpl(V, F), mat, np.array([rgb(cols[i]) for i in r.integers(0, len(cols), n)]), P, rots(ry + r.normal(0, 0.45, n), -np.arcsin(np.clip(N[:, 1], -1, 1)) + r.normal(0.25, 0.35, n), PI + r.normal(0, 0.8, n)), np.repeat(size * r.uniform(0.6, 1.25, (n, 1)), 3, 1), vary=0.22)
def ivy(k, x, y, z, w, h, n=900, cols=GREEN, size=0.030):
    """Climbs from the ground: thick below, thin arms above."""
    r = W.rnd; m = max(3, int(w / 0.10)); arms = r.uniform(-w / 2, w / 2, m); top = h * r.uniform(0.45, 1.0, m) * (1 - 0.5 * np.abs(arms) / (w / 2 + 1e-6)); P = []
    for a, t in zip(arms, top):
        c = max(6, int(n / m * t / h * 1.4)); v = t * r.random(c) ** 0.85; P.append(np.stack([a + 0.06 * np.sin(v * 9 + a * 30) + r.normal(0, 0.035, c) * (1.3 - v / t), v, r.uniform(0.004, 0.035, c)], 1)); k.put(swept([(a + 0.06 * math.sin(q * 9 + a * 30), q, 0.004) for q in np.linspace(0, t, 14)], 0.004), 'wood', '#5a4430', (x, y, z))
    P = np.concatenate(P) + [x, y, z]; N = np.stack([r.normal(0, 0.35, len(P)), r.uniform(0.05, 0.75, len(P)), np.ones(len(P))], 1); leaves(k, P, N, size, cols)
def flowers(k, x, y, z, w, d=0.05, h=0.09, cols=('#c8283a', '#e0506a', '#f0e8e0'), n=46):
    r = W.rnd; P = np.stack([r.uniform(-w / 2, w / 2, n * 3), r.uniform(0, h * 0.8, n * 3), r.uniform(-d, d, n * 3)], 1) + [x, y, z]; leaves(k, P, np.stack([r.normal(0, 0.8, n * 3), r.uniform(0.2, 1, n * 3), r.uniform(0.1, 1, n * 3)], 1), 0.034 if not SNOW else 0.026, GREEN if not SNOW else ['#1f3a22', '#28472a', '#2f5030'], lobes=5 if not SNOW else 0)
    P = np.stack([r.uniform(-w / 2, w / 2, n), r.uniform(h * 0.35, h * 1.1, n), r.uniform(-d, d * 1.3, n)], 1) + [x, y, z]
    for i in range(5): a = i / 5 * 2 * PI; k.put(ball(0.0085, 0.004 if not SNOW else 0.008, 6, 3, True), 'petal', np.array([rgb((cols if not SNOW else ('#a81c1c', '#c02a20'))[q % (len(cols) if not SNOW else 2)]) for q in r.integers(0, 6, n)]), P + [math.cos(a) * 0.008, math.sin(a) * 0.008, 0.004], vary=0.15)

lamps, smoke = [], []
def post_lamp(k, x, y, z, out=0.16, s=1.0):
    """An iron arm with a lantern."""
    with k.at(x, y, z):
        k.put(swept([(0, 0.05, 0), (0, 0.10, out * 0.35), (0, 0.10, out)], 0.006), 'iron', '#26221e'); k.put(swept([(0, -0.03, 0), (0, 0.03, out * 0.45), (0, 0.095, out * 0.85)], 0.0045), 'iron', '#26221e'); k.put(rbox(0.03, 0.15, 0.008, 0.002, 0.2), 'iron', '#26221e', (0, -0.04, 0.002)); k.put(swept([(0, 0.10, out), (0, 0.06, out)], 0.003), 'iron', '#26221e')
        with k.at(0, -0.055, out, R=np.eye(3) * s):
            k.put(tube(0.022, 0.030, 0.075, 6, 1), 'glow', '#ffc070', (0, 0.008, 0)); k.put(tube(0.046, 0.008, 0.035, 6, 1), 'iron', '#26221e', (0, 0.085, 0)); k.put(tube(0.033, 0.033, 0.008, 6, 1), 'iron', '#26221e')
            for i in range(6): a = i * PI / 3 + PI / 6; k.put(swept([(math.sin(a) * 0.026, 0.004, math.cos(a) * 0.026), (math.sin(a) * 0.036, 0.088, math.cos(a) * 0.036)], 0.0028), 'iron', '#26221e')
            lamps.append((*k.out((0, 0.045, 0)), 1.0))


# -- Blender ----------------------------------------------------------------------------------------
sc = bpy.context.scene; [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects)]; g2b = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = 0.012; sc.cycles.samples = SAMPLES; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 4; sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_denoising = True; sc.cycles.denoiser = 'OPENIMAGEDENOISE'; sc.cycles.denoising_use_gpu = True; sc.render.use_persistent_data = True; sc.view_settings.view_transform = 'Raw'; sc.render.film_transparent = True
vl = bpy.context.view_layer; vl.use_pass_z = True; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.color_mode = 'RGBA'

PIC = dict(stone=('ground/rock_color.jpg', 1.0, 0.75, 0.10, 0.5, 0.30, 0.78), plaster=('whitewash-wall/color.jpg', 1.0, 1.7, 0.0, 0.25, 0.34, 0.92), wood=('dock/wood-weathered/color.jpg', 1.0, 0.9, 0.25, 0.45, 0.26, 0.66), clay=('corten/color.jpg', 0.6, 0.75, 0.10, 0.2, 0.40, 0.74), straw=('dock/cedar-grain/color.jpg', 1.0, 0.6, 0.0, 0.0, 0.30, 0.9), felt=('wool-grey/color.jpg', 1.0, 0.7, 0.0, 0.1, 0.3, 0.95), cloth=('linen-grey/color.jpg', 1.6, 0.9, 0.0, 0.15, 0.10, 0.95), iron=('bronze-dark/color.jpg', 1.0, 0.5, 0.0, 0.05, 0.30, 0.50), soil=('gravel-white/color.jpg', 1.0, 0.8, 0.0, 0.5, 0.60, 0.9), gold=('bronze-dark/color.jpg', 1.0, 0.35, 0.0, 0.05, 0.25, 0.34), rope=('dock/rope-manila/color.jpg', 0.5, 0.8, 0.0, 0.1, 0.2, 0.9), paint=('dock/cedar-grain/color.jpg', 1.0, 0.9, 0.0, 0.2, 0.26, 0.58), cobble=('ground/rock_color.jpg', 1.0, 0.95, 0.10, 0.6, 0.35, 0.55), steel=('bronze-dark/color.jpg', 1.0, 0.3, 0.0, 0.05, 0.2, 0.30))
images = {}
def picture(f):
    if f not in images: im = bpy.data.images.load(f if ':' in f else f'{SRC}/{f}'); im.colorspace_settings.name = 'sRGB'; a = np.empty(im.size[0] * im.size[1] * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, im.channels)[::37, :3]; m = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4).mean(0); images[f] = (im, m)
    return images[f]
EDGE = {}; METAL = dict(iron=0.7, gold=0.9, steel=0.9); GLOW, MAT, MODE = [], [], []; SWAY = dict(leaf=1.0, petal=1.0, cloth=0.35, rope=0.3)
def surface(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; skin(m, name); m.cycles.emission_sampling = 'AUTO' if name in ('glow', 'glass') else 'NONE'; return m  # only lamps are searched for light
def skin(m, name):
    t = m.node_tree; N = t.nodes.new; K = t.links.new; b = t.nodes['Principled BSDF']; out = t.nodes['Material Output']; at = N('ShaderNodeAttribute'); at.attribute_name = 'paint'; c = at.outputs['Color']; geo = N('ShaderNodeNewGeometry'); P = geo.outputs['Position']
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
    def grey(v): n = N('ShaderNodeCombineColor'); [K(v, n.inputs[i]) for i in range(3)]; return n.outputs[0]
    def noise(scale, detail=4): n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; K(P, n.inputs['Vector']); return n.outputs[0]
    rough = 0.8; b.inputs['Specular IOR Level'].default_value = 0.35; nz = N('ShaderNodeSeparateXYZ'); K(geo.outputs['Normal'], nz.inputs[0]); up = nz.outputs[2]
    if name in PIC:
        f, size, con, hue, bump, stain, rough = PIC[name]; im, mean = picture(f); tx = N('ShaderNodeTexImage'); tx.image = im; uvn = N('ShaderNodeUVMap'); uvn.uv_map = 'uv'; mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (size, size, 1); K(uvn.outputs[0], mp.inputs[0]); K(mp.outputs[0], tx.inputs[0]); bw = N('ShaderNodeRGBToBW'); K(tx.outputs[0], bw.inputs[0]); g = ma('MINIMUM', ma('POWER', ma('DIVIDE', bw.outputs[0], float(mean @ [0.2126, 0.7152, 0.0722])), con), 2.2); c = mix('MULTIPLY', 1.0, c, grey(g))
        if hue: c = mix('MULTIPLY', hue, c, mix('DIVIDE', 1.0, tx.outputs[0], tuple(float(v) for v in mean)))
        s = ma('MAXIMUM', ma('ADD', ma('MULTIPLY', ma('SUBTRACT', noise(0.9, 6), 0.5), stain * 3.6), 1.0), 0.45); c = mix('MULTIPLY', 1.0, c, grey(s)); fine = noise(9, 5)
        if name in ('stone', 'clay', 'cobble'): mo = ma('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', noise(2.3, 5), 0.54), 6.0, True), ma('ADD', ma('MULTIPLY', up, 0.5), 0.35, True), True); c = mix('MIX', ma('MULTIPLY', mo, 0.42 if name != 'cobble' else 0.24), c, mix('MULTIPLY', 1.0, (0.15, 0.18, 0.05), grey(s)))
        bn = N('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = 0.012; K(ma('ADD', bw.outputs[0], ma('MULTIPLY', fine, 0.5)), bn.inputs['Height']); K(bn.outputs[0], b.inputs['Normal'])
        if name in EDGE:
            bv = N('ShaderNodeBevel'); bv.samples = 6; bv.inputs[0].default_value = EDGE[name][0]; K(bv.outputs[0], bn.inputs['Normal']); ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 6; ao.inputs['Distance'].default_value = 0.55; dirt = EDGE[name][1]; c = mix('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', 1.0, ao.outputs['AO']), ma('ADD', ma('MULTIPLY', noise(3.0, 5), 1.2), 0.3), True), c, (1 - dirt, 1 - dirt * 1.06, 1 - dirt * 1.12))
            run = N('ShaderNodeMapping'); run.inputs['Scale'].default_value = (2.6, 2.6, 0.16); K(P, run.inputs[0]); rn = N('ShaderNodeTexNoise'); rn.inputs['Scale'].default_value = 1.7; rn.inputs['Detail'].default_value = 5; K(run.outputs[0], rn.inputs['Vector']); c = mix('MULTIPLY', ma('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', rn.outputs[0], 0.55), 5.0, True), dirt * (0.0 if name in ('road', 'pave', 'lawn') else 0.9)), c, (0.55, 0.50, 0.44))
        if name == 'cobble': wet = ma('MULTIPLY', ma('SUBTRACT', noise(0.55, 3), 0.42), 5.0, True); K(ma('SUBTRACT', 0.72, ma('MULTIPLY', wet, 0.42)), b.inputs['Roughness']); c = mix('MULTIPLY', ma('MULTIPLY', wet, 0.45), c, (0.55, 0.55, 0.58)); b.inputs['Specular IOR Level'].default_value = 0.5
        if name in METAL: b.inputs['Metallic'].default_value = METAL[name]
        if name == 'plaster': low = ma('MULTIPLY', ma('SUBTRACT', noise(3.1, 6), 0.5), 0.7); c = mix('MULTIPLY', ma('ADD', low, 0.10, True), c, (0.62, 0.52, 0.40))
    if name == 'cloth': te = N('ShaderNodeAttribute'); te.attribute_name = 'team'; c = mix('MULTIPLY', te.outputs['Fac'], c, (0.50, 0.045, 0.04))
    if name == 'dark': c = mix('MULTIPLY', 1.0, c, (0.7, 0.7, 0.7))
    if name == 'fruit': rough = 0.48; c = mix('MULTIPLY', 0.7, c, grey(ma('ADD', ma('MULTIPLY', noise(30, 3), 0.8), 0.6)))
    if name == 'land': rough = 1.0; b.inputs['Specular IOR Level'].default_value = 0
    if name in ('snow', 'bark'): rough = 0.55 if name == 'snow' else 0.95; bn = N('ShaderNodeBump'); bn.inputs['Strength'].default_value = 0.35; bn.inputs['Distance'].default_value = 0.02; K(noise(14, 5), bn.inputs['Height']); K(bn.outputs[0], b.inputs['Normal'])
    if name != 'cobble': b.inputs['Roughness'].default_value = rough
    if SNOW and name not in ('glass', 'glow', 'land', 'fruit', 'petal', 'snow'):
        sn = ma('MULTIPLY', ma('SUBTRACT', ma('ADD', up, ma('MULTIPLY', noise(5, 5), 0.35)), 0.62 if name not in ('cobble', 'soil') else 0.90), 5.0, True)
        if name in ('cobble', 'soil'): sn = ma('MULTIPLY', sn, ma('MULTIPLY', ma('SUBTRACT', noise(0.8, 5), 0.52), 4.0, True), True)
        c = mix('MIX', ma('MULTIPLY', sn, 0.93), c, (0.86, 0.89, 0.94)); b.inputs['Specular IOR Level'].default_value = 0.3
    K(c, b.inputs['Base Color']); last = b.outputs[0]
    if name in ('leaf', 'petal', 'cloth'): tr = N('ShaderNodeBsdfTranslucent'); K(c, tr.inputs[0]); mx = N('ShaderNodeMixShader'); mx.inputs[0].default_value = {'leaf': 0.38, 'petal': 0.4, 'cloth': 0.32}[name]; K(last, mx.inputs[1]); K(tr.outputs[0], mx.inputs[2]); last = mx.outputs[0]; b.inputs['Roughness'].default_value = 0.55 if name == 'leaf' else rough
    if name in ('glow', 'glass'):
        em = N('ShaderNodeEmission'); K(at.outputs['Color'], em.inputs[0]); em.inputs[1].default_value = 0; ad = N('ShaderNodeAddShader'); b.inputs['Base Color'].default_value = (0.02, 0.024, 0.028, 1); [t.links.remove(l) for l in list(b.inputs['Base Color'].links)]; b.inputs['Roughness'].default_value = 0.08; b.inputs['Specular IOR Level'].default_value = 0.8; K(last, ad.inputs[0]); K(em.outputs[0], ad.inputs[1]); last = ad.outputs[0]; GLOW.append((em, 9.0 if name == 'glow' else 1.5))
    return told(t, name, last, out, c, up, noise, ma)
def told(t, name, last, out, c, up, noise, ma):
    """In the 'data' light a surface tells how far it is, how much the wind moves it and how bright its paint is; in the 'snow' light how soon snow stays on it."""
    N = t.nodes.new; K = t.links.new; mode = N('ShaderNodeValue'); mode.outputs[0].default_value = 0; dead = name in ('glow', 'glass', 'pane', 'lit', 'see'); cd = N('ShaderNodeCameraData'); cv = N('ShaderNodeCombineXYZ'); K(cd.outputs['View Z Depth'], cv.inputs[0]); cv.inputs[1].default_value = SWAY.get(name, 0.0); lum = N('ShaderNodeRGBToBW'); K(c, lum.inputs[0]); cv.inputs[2].default_value = 0.5
    if not dead: K(lum.outputs[0], cv.inputs[2])
    lie = ma('DIVIDE', ma('SUBTRACT', ma('ADD', up if name != 'land' else ma('POWER', ma('MAXIMUM', up, 0.0), 0.5), ma('MULTIPLY', ma('SUBTRACT', noise(5, 5), 0.5), 0.7)), 0.35), 0.9, True)
    if name in ('cobble', 'soil', 'road', 'pave'): lie = ma('MULTIPLY', lie, ma('ADD', ma('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', noise(0.8, 5), 0.46), 5.0, True), 0.62), 0.38))
    cw = N('ShaderNodeCombineXYZ'); cw.inputs[0].default_value = 0.0
    if not dead: K(lie, cw.inputs[0])
    two = N('ShaderNodeMix'); two.data_type = 'RGBA'; K(ma('GREATER_THAN', mode.outputs[0], 1.5), two.inputs[0]); K(cv.outputs[0], two.inputs[6]); K(cw.outputs[0], two.inputs[7]); two.clamp_result = False; ed = N('ShaderNodeEmission'); K(two.outputs[2], ed.inputs[0]); mz = N('ShaderNodeMixShader'); K(ma('MINIMUM', mode.outputs[0], 1.0), mz.inputs[0]); K(last, mz.inputs[1]); K(ed.outputs[0], mz.inputs[2]); K(mz.outputs[0], out.inputs[0]); MODE.append(mode); return t
MAT = [surface(n) for n in W.MATS]
def detailed(k, name):
    n = 0; Vs, Fs = [], []
    for V, F, *_ in k.parts: Vs.append(V); Fs.append(F + n); n += len(V)
    V = g2b(np.concatenate(Vs)).astype(np.float32); F = np.concatenate(Fs).astype(np.int32); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.polygons.foreach_set('material_index', np.concatenate([q[4] for q in k.parts]).astype(np.int32)); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.uv_layers.new(name='uv').data.foreach_set('uv', np.concatenate([q[2] for q in k.parts]).astype(np.float32).ravel())
    a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([np.concatenate([q[3], np.ones((len(q[3]), 1))], 1) for q in k.parts]).astype(np.float32).ravel()); a = me.attributes.new('team', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.concatenate([q[5] for q in k.parts]).astype(np.float32)); [me.materials.append(m) for m in MAT]; me.update(calc_edges=True); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); print(name, len(F), 'faces', flush=True); return o


# -- light --
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], bg.inputs[0]); e = mr.color_ramp.elements; e[0].position = 0.0; e[0].color = (1.05, 1.02, 0.98, 1); e[1].position = 0.75; e[1].color = (0.42, 0.62, 1.0, 1); q = e.new(0.22); q.color = (0.74, 0.86, 1.0, 1)
TAG = VIEW + ('-snow' if SNOW else '') + '-' + os.environ.get('EPOCH', '') + f'{os.getpid()}-'
def look_from(fov, eye, at, wide, tall):
    c = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', c); sc.collection.objects.link(cam); sc.camera = cam; c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); cam.location = g2b(eye); cam.rotation_euler = Vector(g2b(eye - at)).to_track_quat('Z', 'Y').to_euler(); c.clip_start = 0.05; c.clip_end = 9000; sc.render.resolution_y = tall; sc.render.resolution_x = wide; return cam
def data(tag):
    """Distance, sway, brightness of the paint, and how soon snow lies: one clean sample a pixel."""
    s0, w0 = sc.cycles.samples, sc.cycles.filter_width; sc.cycles.samples = 1; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01; got = []
    for mode, n in ((1, 'data'), (2, 'snow')): [m.outputs[0].__setattr__('default_value', mode) for m in MODE]; got.append(shot(tag + n))
    sc.cycles.samples = s0; sc.cycles.use_denoising = True; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = w0
    for m in MODE: m.outputs[0].default_value = 0
    return np.concatenate([got[0][..., :3], got[1][..., :1]], -1)
def shot(name): f = f'{OUTDIR}/{TAG}{name}.exr'; sc.render.filepath = f; t = time.time(); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); os.remove(f); print(f'{name} {time.time() - t:.0f} s', flush=True); return a
