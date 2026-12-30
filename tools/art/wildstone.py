"""Stones and cliffs for the land, carved by hand of the computer: a body is hewn along flat breaks, split by cracks, worn along its layers and rounded by weather; a photograph of
real rock (Rock051, ambientCG, CC0) gives it its grain. All that detail is then laid onto a light body. Run inside Blender, one or more pieces at a time, and pack them afterwards:
  blender -b --factory-startup -P tools/art/wildstone.py -- <folder with rock_color.jpg> <work folder> <names ... | all> [look]
  python tools/art/wildpack.py <work folder> public"""
import bpy, bmesh, sys, os, math, time
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT, NAMES = argv[0], argv[1], argv[2:]; LOOK = 'look' in NAMES; NAMES = [n for n in NAMES if n != 'look']; os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices()
for d in pr.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'
# ── noise ──
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); G = np.random.default_rng(5).random((64, 64, 64)).astype(np.float32)
def noise(P, s=0):
    """Soft noise from -1 to 1."""
    P = P + np.array([s * 7.31, s * 3.77, s * 5.13]); i = np.floor(P).astype(np.int64); f = (P - i).astype(np.float32); f = f * f * f * (f * (f * 6 - 15) + 10); i &= 63; j = (i + 1) & 63; x, y, z = f.T; g = lambda a, b, c: G[a[:, 0], b[:, 1], c[:, 2]]
    return 2 * (((g(i, i, i) * (1 - x) + g(j, i, i) * x) * (1 - y) + (g(i, j, i) * (1 - x) + g(j, j, i) * x) * y) * (1 - z) + ((g(i, i, j) * (1 - x) + g(j, i, j) * x) * (1 - y) + (g(i, j, j) * (1 - x) + g(j, j, j) * x) * y) * z) - 1
def fbm(P, o=4, s=0, ridge=False):
    a, t, r = 1.0, 0.0, 0.0
    for k in range(o): v = noise(P * 2.03 ** k, s + k * 3); r = r + a * ((1 - 2 * np.abs(v)) if ridge else v); t += a; a *= 0.5
    return r / t
def cells(P, s=0):
    """Broken into cells: how far to the nearest crack, and a number for every cell."""
    P = P + s * 11.7; i = np.floor(P).astype(np.int64); a = np.full(len(P), 9.0, np.float32); b = a.copy(); who = np.zeros(len(P), np.float32)
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            for z in (-1, 0, 1): c = i + (x, y, z); m = c & 63; h = np.stack([G[m[:, 0], m[:, 1], m[:, 2]], G[m[:, 1], m[:, 2], m[:, 0]], G[m[:, 2], m[:, 0], m[:, 1]]], 1); d = np.linalg.norm(c + h - P, axis=1).astype(np.float32); n = d < a; b = np.where(n, a, np.minimum(b, d)); who = np.where(n, h[:, 0], who); a = np.where(n, d, a)
    return b - a, who
def chips(P, grain, s=0, flat=1.0):
    """Broken faces: every cell of the stone gets a plane of its own, so what shows are flat faces with sharp edges between them."""
    Q = P * grain * [1, 1, flat] + s * 5.31; i = np.floor(Q).astype(np.int64); a = np.full(len(Q), 9.0, np.float32); out = np.zeros(len(Q), np.float32)
    for x in (-1, 0, 1):
        for y in (-1, 0, 1):
            for z in (-1, 0, 1): c = i + (x, y, z); m = c & 63; h = np.stack([G[m[:, 0], m[:, 1], m[:, 2]], G[m[:, 1], m[:, 2], m[:, 0]], G[m[:, 2], m[:, 0], m[:, 1]]], 1); v = Q - c - h; d = (v * v).sum(1).astype(np.float32); n = d < a; k = np.stack([h[:, 1], h[:, 2], h[:, 0]], 1) - 0.5; out = np.where(n, (v * k).sum(1) * 2 + (h[:, 2] - 0.5) * 0.35, out); a = np.where(n, d, a)
    return out / grain
def rot(ax, deg): from mathutils import Matrix; return np.array(Matrix.Rotation(math.radians(deg), 3, ax))
# ── bodies: how far inside the stone a point lies ──
def hewn(P, size, n=12, seed=1, sharp=26, soft=0.0):
    """A stone broken along n flat faces. soft: how much weather has rounded it."""
    r = np.random.default_rng(seed); Q = P / size; N = r.normal(size=(n, 3)); N /= np.linalg.norm(N, axis=1, keepdims=True); N = np.concatenate([N, [[0, 0, 1], [0, 0, -1]]]); H = np.concatenate([r.uniform(0.70, 1.0, n), [0.92, 1]]); d = np.stack([Q @ a - h for a, h in zip(N, H)]); m = d.max(0); m = m + np.log(np.exp((d - m) * sharp).sum(0)) / sharp; ball = np.linalg.norm(Q, axis=1) - 1.0; return -(m * (1 - soft) + ball * soft) * min(size)
def worn(P, d, lay=0.0, every=0.16, tilt=(0.10, 0.06), crack=0.0, grain=2.2, rough=0.05, seed=0, chip=0.0):
    """Layers that stand out more or less, cracks, and the uneven face of broken stone."""
    if lay: h = P[:, 2] + P[:, 0] * tilt[0] + P[:, 1] * tilt[1] + 0.05 * fbm(P * 0.9, 2, seed + 9); k = h / every; i = np.floor(k); f = k - i; a = G[(i.astype(int) + seed * 5) & 63, 3, 7] - 0.5; b = G[(i.astype(int) + 1 + seed * 5) & 63, 3, 7] - 0.5; d = d + lay * (a + (b - a) * ss(0.80, 1.0, f)) - lay * 0.55 * np.exp(-((f - 0.92) / 0.07) ** 2)
    if crack: e, w = cells(P * grain * 0.8 * [1, 1, 0.62] + 0.25 * fbm(P * 1.7, 2, seed)[:, None], seed); d = d - crack * (1 - ss(0.0, 0.11, e)) + crack * 0.75 * (w - 0.5)
    if chip: W = P + 0.05 * fbm(P * 1.5, 2, seed + 4)[:, None]; d = d + chip * chips(W, grain * 0.95, seed, 1.25) + chip * 0.7 * chips(W, grain * 2.3, seed + 3, 1.4)
    return d + rough * fbm(P * grain, 4, seed + 2)
M = lambda *a: np.array(a)
def pile(P, stones, soft=0.10): return np.max(np.stack([hewn((P - at) @ rot('Z', t) @ rot('X', u), np.array(s), 11, i + 40, 30, soft) for i, (at, s, t, u) in enumerate(stones)]), 0)
def heap(n, wide, deep, tall, seed, lo=0.10, hi=0.30):
    r = np.random.default_rng(seed); L = []
    for i in range(n): a, q = r.uniform(0, 6.283), math.sqrt(r.uniform(0, 1)); s = r.uniform(lo, hi) * (1.15 - 0.6 * q); L.append(((math.cos(a) * q * wide, math.sin(a) * q * deep, tall * (1 - q) ** 1.2 * r.uniform(0.3, 1) + s * 0.25), (s, s * r.uniform(0.7, 1), s * r.uniform(0.55, 0.85)), r.uniform(0, 360), r.uniform(-25, 25)))
    return L
def cliff(P, wide, deep, tall, seed=3, notch=None, foot=0.30):
    """A wall of rock: upright ribs that stand out more or less, each broken off at its own height, wider at its foot."""
    x, y, z = P.T; Q = np.column_stack([x, y, np.zeros(len(x))]); Q = Q + 0.16 * np.column_stack([noise(P * 1.3, seed), noise(P * 1.3, seed + 1), 0 * x]); e, w = cells(Q * [0.86, 1.05, 1] + [0, 0, 0.5], seed); e2, w2 = cells(Q * 2.7 + [0, 0, 0.5], seed + 4); t = np.clip(z / tall, -0.2, 1.3)
    r = np.linalg.norm(np.column_stack([np.maximum(np.abs(x) - wide / 2 + deep / 2, 0), y]), axis=1); side = deep / 2 - r + 0.14 * noise(P * [0.9, 0.9, 0.35], seed + 5) + (w - 0.5) * 0.30 + (w2 - 0.5) * 0.12 - 0.14 * (1 - ss(0, 0.16, e)) - 0.06 * (1 - ss(0, 0.14, e2)) + foot * (1 - ss(-0.05, 0.42, t)) - 0.12 * t; hz = t * 3.4 + w * 7; b = np.floor(hz); side = side - 0.34 * ss(0.1, 1.0, t) * (0.25 + G[(b.astype(int) + seed * 3) & 63, (w * 60).astype(int) & 63, 11]) + 0.10 * ss(0.86, 1.0, hz - b)
    top = tall * (0.80 + 0.30 * (w - 0.35)) + 0.12 * (w2 - 0.5) + 0.05 * noise(P * 3, seed) - 0.55 * tall * ss(wide * 0.30, wide * 0.52, np.abs(x) + 0.2 * noise(P * 0.8, seed + 8)) * 0.8
    if notch: top = np.where(np.abs(x) < 9, top - notch(x, y), top)
    return np.minimum(side, (top - z) * 0.92)
def falls(P):
    """The rock a brook falls from: the brook has cut its way through the rim and hollowed out the wall; stones lie round a basin."""
    x, y, z = P.T; Q = P - [0, 0.62, 0]; d = cliff(Q, 3.3, 1.75, 2.62, 11, lambda x, y: 0, 0.16); bed = 2.06 + 0.10 * noise(P * 2.2, 3); way = np.abs(x + 0.10 * np.sin(y * 3)) - 0.42; d = np.minimum(d, np.maximum((bed - z) * 0.9, way * 0.8)); d = d - 0.30 * np.exp(-(x / 0.55) ** 4) * ss(0.35, -0.55, y) * ss(2.2, 1.3, z)
    r = np.random.default_rng(8); ring = [((math.cos(a) * 1.02 * q, -0.62 + math.sin(a) * 0.74 * q, 0.02), (s, s * 0.85, s * 0.66), a * 70, 9) for a, q, s in [(-math.pi + i / 13 * math.pi * 1.06 - 0.06 + r.uniform(-.06, .06), r.uniform(0.94, 1.08), r.uniform(0.15, 0.29)) for i in range(14)]] + [((-0.24, -0.02, 0.05), (0.26, 0.22, 0.22), 30, 5), ((0.30, -0.10, 0.02), (0.22, 0.20, 0.17), 80, 5)]
    return np.maximum(d, pile(P, ring))
def arch(P):
    x, y, z = P.T; d = np.maximum(cliff(P, 3.8, 1.5, 2.75, 21, None, 0.24), hewn(P - M(0.1, 0, 2.02), M(1.5, 0.62, 0.56), 14, 5, 30, 0.1)); hole = 1 - np.sqrt(((x - 0.12 + 0.10 * noise(P * 1.6, 4)) / 0.84) ** 2 + (np.maximum(z, 0) / 1.46) ** 2 + 0 * y); return np.minimum(d, -hole * 0.8 + 0.05 * noise(P * 2.4, 6))
def needle(P):
    x, y, z = P.T; t = np.clip(z / 3.3, 0, 1.2); cx, cy = 0.10 * np.sin(z * 1.3), 0.07 * np.cos(z * 1.7); Q = np.column_stack([x - cx, y - cy, z * 0]); e, w = cells(Q * 2.0 + [0, 0, 0.5], 31); r = 0.80 - 0.42 * t ** 0.75 + 0.10 * noise(P * [1, 1, 1.4], 3); return np.minimum(r - np.linalg.norm(Q, axis=1) + (w - 0.5) * 0.28 - 0.12 * (1 - ss(0, 0.16, e)) + 0.20 * (1 - ss(0, 0.16, t)), (3.3 - 0.7 * w - z) * 0.9)
#          field                                                                                                                                        half the room it takes      cell   faces  step
PIECES = {
 'round': (lambda P: worn(P, hewn((P - M(0, 0, 0.26)) @ rot('X', 8), M(0.60, 0.47, 0.42), 9, 3, 9, 0.62), rough=0.035, grain=1.5, chip=0.10), (0.8, 0.7, 0.85), 512, 260, 0.016),
 'hewn': (lambda P: worn(P, hewn(P - M(0, 0, 0.30), M(0.56, 0.48, 0.56), 13, 12, 34, 0.10), 0.022, 0.19, crack=0.012, grain=2.2, rough=0.016, seed=3, chip=0.11), (0.8, 0.75, 1.0), 512, 300, 0.016),
 'slab': (lambda P: worn(P, hewn((P - M(0, 0, 0.13)) @ rot('X', 9) @ rot('Y', -6), M(0.86, 0.58, 0.24), 12, 21, 30, 0.10), 0.035, 0.10, crack=0.012, grain=2.0, rough=0.012, seed=5, chip=0.09), (1.1, 0.85, 0.6), 512, 260, 0.018),
 'split': (lambda P: worn(P, np.maximum(hewn((P - M(-0.25, 0, 0.52)) @ rot('Y', 7), M(0.31, 0.40, 0.92), 11, 31, 30, 0.08), hewn((P - M(0.30, 0.05, 0.36)) @ rot('Y', -13), M(0.27, 0.36, 0.72), 11, 33, 30, 0.08)), 0.03, 0.24, crack=0.014, grain=2.0, rough=0.018, seed=7, chip=0.11), (0.8, 0.7, 1.65), 512, 380, 0.018),
 'heap': (lambda P: worn(P, pile(P, heap(34, 0.86, 0.66, 0.50, 5, 0.16, 0.34)), rough=0.010, grain=3.4, chip=0.08), (1.35, 1.1, 0.9), 512, 620, 0.019),
 'shelf': (lambda P: worn(P, np.max(np.stack([hewn((P - M(a, b, h)) @ rot('Z', t) @ rot('X', 4), M(*s), 12, 50 + i, 30, 0.06) for i, (a, b, h, s, t) in enumerate([(0, 0, 0.10, (1.12, 0.74, 0.24), 5), (-0.14, 0.12, 0.33, (0.92, 0.58, 0.20), -9), (-0.28, 0.20, 0.55, (0.66, 0.44, 0.19), 14), (0.72, -0.36, 0.06, (0.34, 0.26, 0.20), 40)])]), 0), 0.035, 0.12, crack=0.014, grain=2.0, rough=0.014, seed=9, chip=0.09), (1.45, 1.1, 0.95), 512, 460, 0.020),
 'pebble': (lambda P: worn(P, hewn(P - M(0, 0, 0.16), M(0.50, 0.40, 0.31), 9, 44, 14, 0.38), rough=0.02, grain=1.8, chip=0.16), (0.7, 0.6, 0.6), 512, 26, 0.014),
 'river': (lambda P: worn(P, pile(P, [((-0.42, 0.10, 0.12), (0.44, 0.34, 0.27), 20, 4), ((0.36, -0.16, 0.08), (0.36, 0.30, 0.22), 70, -6), ((0.10, 0.42, 0.05), (0.27, 0.22, 0.17), 10, 0), ((-0.10, -0.42, 0.03), (0.22, 0.17, 0.13), 50, 0), ((0.74, 0.30, 0.03), (0.17, 0.15, 0.11), 0, 0), ((-0.86, -0.28, 0.02), (0.16, 0.13, 0.10), 30, 0)], 0.42), rough=0.02, grain=1.8, chip=0.10), (1.15, 0.9, 0.6), 512, 420, 0.018),
 'wall': (lambda P: worn(P, cliff(P, 3.7, 1.75, 2.55, 3), 0.05, 0.30, crack=0.018, grain=1.35, rough=0.025, seed=4, chip=0.13), (2.4, 1.45, 3.1), 1024, 1150, 0.036),
 'falls': (lambda P: worn(P, falls(P), 0.05, 0.28, crack=0.018, grain=1.35, rough=0.025, seed=6, chip=0.13), (2.3, 2.0, 3.1), 1024, 1500, 0.036),
 'arch': (lambda P: worn(P, arch(P), 0.055, 0.28, crack=0.018, grain=1.35, rough=0.025, seed=8, chip=0.13), (2.4, 1.3, 3.2), 1024, 1300, 0.036),
 'needle': (lambda P: worn(P, needle(P), 0.055, 0.28, crack=0.018, grain=1.4, rough=0.025, seed=10, chip=0.12), (1.25, 1.25, 3.7), 1024, 700, 0.032),
}
# ── from the field to a skin (surface nets) ──
def skin(f, lo, step):
    s = f > 0; n = s.shape; c = [s[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d] for a in (0, 1) for b in (0, 1) for d in (0, 1)]; k = sum(x.astype(np.int8) for x in c); cell = (k > 0) & (k < 8); at = -np.ones(cell.shape, np.int64); at[cell] = np.arange(cell.sum()); q = np.argwhere(cell); acc = np.zeros((len(q), 3)); cnt = np.zeros(len(q)); corner = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]; val = [f[q[:, 0] + a, q[:, 1] + b, q[:, 2] + d] for a, b, d in corner]
    for i0, p in enumerate(corner):
        for i1, r in enumerate(corner):
            if i1 > i0 and sum(abs(x - y) for x, y in zip(p, r)) == 1: u, w = val[i0], val[i1]; cut = (u > 0) != (w > 0); t = np.where(cut, -u / np.where(cut, w - u, 1), 0); acc += cut[:, None] * (np.array(p) + t[:, None] * (np.array(r) - np.array(p))); cnt += cut
    W = lo + step * (q + acc / cnt[:, None]); Q = []
    for ax in range(3):
        b, d = [x for x in range(3) if x != ax]; b, d = (b, d) if ax != 1 else (d, b); lead = [slice(None)] * 3; lead[ax] = slice(0, -1); nxt = [slice(None)] * 3; nxt[ax] = slice(1, None); one, two = s[tuple(lead)], s[tuple(nxt)]; e = np.argwhere(one != two); e = e[(e[:, b] > 0) & (e[:, d] > 0) & (e[:, b] < n[b] - 1) & (e[:, d] < n[d] - 1)]; out = one[e[:, 0], e[:, 1], e[:, 2]]; ub, ud = np.eye(3, dtype=int)[b], np.eye(3, dtype=int)[d]; r = np.stack([at[tuple((e - x * ub - y * ud).T)] for x, y in ((1, 1), (0, 1), (0, 0), (1, 0))], 1); r[~out] = r[~out][:, ::-1]; Q.append(r[(r >= 0).all(1)])
    return W, np.concatenate(Q)
co = lambda me: (lambda a: (me.vertices.foreach_get('co', a), a.reshape(-1, 3))[1])(np.empty(len(me.vertices) * 3, np.float32))
def normals(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertex_normals.foreach_get('vector', a); return a.reshape(-1, 3)
def solo(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def mesh(name, V, F): me = bpy.data.meshes.new(name); me.from_pydata(V.tolist(), [], F.tolist()); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def largest(V, F):
    """Only the biggest body, and nothing that floats."""
    p = np.arange(len(V))
    while True:
        m = p[F].min(1); q = p.copy(); np.minimum.at(q, F.ravel(), np.repeat(m, 4)); q = q[q]
        if (q == p).all(): break
        p = q
    r = p[F[:, 0]]; ids, c = np.unique(r, return_counts=True); lows = {i for i in ids if V[p == i][:, 2].min() < 0.05}; keep = np.array([i in lows for i in ids]) & (c > 60); return F[np.isin(r, ids[keep])]
def paint():
    m = bpy.data.materials.new('stone'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; geo = N.new('ShaderNodeNewGeometry'); mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (0.62,) * 3; mp.inputs['Rotation'].default_value = (0.35, 0.2, 0.5); L.new(geo.outputs['Position'], mp.inputs[0]); im = N.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(SRC + '/rock_color.jpg'); im.projection = 'BOX'; im.projection_blend = 0.35; L.new(mp.outputs[0], im.inputs[0]); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'tone'; mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1; mul.clamp_result = False; L.new(im.outputs[0], mul.inputs[6]); L.new(at.outputs['Color'], mul.inputs[7]); bw = N.new('ShaderNodeRGBToBW'); L.new(im.outputs[0], bw.inputs[0]); bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.55; bump.inputs['Distance'].default_value = 0.035; L.new(bw.outputs[0], bump.inputs['Height']); L.new(bump.outputs[0], b.inputs['Normal']); L.new(mul.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = 0.9
    return m, mul.outputs[2]
for name in NAMES if NAMES != ['all'] else list(PIECES):
    t0 = time.time(); field, room, CELL, tris, step = PIECES[name]; rx, ry, rz = room; lo = M(-rx, -ry, -0.16); n = np.ceil(M(2 * rx, 2 * ry, rz + 0.16) / step).astype(int); ax = [lo[i] + step * np.arange(n[i]) for i in range(3)]; P = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); f = np.concatenate([field(P[i:i + 400000]) for i in range(0, len(P), 400000)]).reshape(n).astype(np.float32)
    for pick in (np.minimum, np.maximum):  # no splinters: what is thinner than a few steps goes, flat faces and edges stay
        for _ in range(3 if CELL > 600 else 2):
            for k in range(3): f = pick(f, pick(np.roll(f, 1, k), np.roll(f, -1, k)))
    for k in range(3): f = 0.12 * np.roll(f, 1, k) + 0.76 * f + 0.12 * np.roll(f, -1, k)
    f[0] = f[-1] = f[:, 0] = f[:, -1] = f[:, :, 0] = f[:, :, -1] = -0.05; V, F = skin(f, lo, step); F = largest(V, F)
    hi = mesh('hi', V, F); bm = bmesh.new(); bm.from_mesh(hi.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(hi.data); bm.free(); lw = hi.copy(); lw.data = hi.data.copy(); sc.collection.objects.link(lw)
    # fine relief: twice as many corners, moved along their facing
    solo(hi); m = hi.modifiers.new('s', 'SUBSURF'); m.levels = 2 if len(F) < 90000 else 1; m.subdivision_type = 'CATMULL_CLARK'; bpy.ops.object.modifier_apply(modifier='s'); V = co(hi.data); N_ = normals(hi.data); big = CELL > 600; k = 1.0 if big else 1.7; r1 = fbm(V * 7 * k, 4, 21, True); r2 = fbm(V * 19 * k, 3, 25); e, w = cells(V * 5.5 * k, 3); ch = chips(V, 6.5 * k, 9, 1.2); d = (0.007 * r1 + 0.005 * r2 + 0.045 * ch * k - 0.011 * (1 - ss(0, 0.05, e)) * ss(0.12, 0.40, fbm(V * 1.6, 2, 77))) / k * (0.45 if name in ('round', 'river', 'pebble') else 1); V2 = V + N_ * d[:, None]; hi.data.vertices.foreach_set('co', V2.astype(np.float32).ravel()); hi.data.update(); hi.data.polygons.foreach_set('use_smooth', np.ones(len(hi.data.polygons), bool)); N_ = normals(hi.data)
    # paint: old brown in the hollows, pale where it broke, layers of their own tone, dark streaks where water ran, lichen on top
    tall = V[:, 2].max(); up = N_[:, 2]; hollow = ss(0.1, -0.9, d / 0.016 * k); lay = G[(np.floor((V[:, 2] + V[:, 0] * 0.1 + V[:, 1] * 0.06) / 0.13 + 0.4 * noise(V * 1.1, 2)).astype(int)) & 63, 9, 9] - 0.5; big_ = fbm(V * 0.9, 3, 41); streak = ss(0.10, 0.55, fbm(V * [3.2, 3.2, 0.32], 3, 51)) * ss(0.55, 0.05, up); lichen = ss(0.30, 0.42, fbm(V * 4.2, 4, 61)) * ss(0.0, 0.6, up + 0.25 * noise(V * 2, 5)); moss = ss(0.36, 0.46, fbm(V * 9, 3, 71)) * ss(-0.1, 0.5, up)
    tone = np.ones((len(V), 3)) * (1 + 0.16 * lay + 0.18 * big_)[:, None]; tone *= 1 + big_[:, None] * M(0.07, 0.0, -0.09); tone *= 1 - 0.50 * hollow[:, None] * M(0.80, 0.95, 1.10); tone *= 1 - 0.38 * streak[:, None]; tone = tone * (1 - 0.42 * lichen[:, None]) + 0.42 * lichen[:, None] * M(1.55, 1.52, 1.30); tone = tone * (1 - 0.35 * moss[:, None]) + 0.35 * moss[:, None] * M(1.45, 1.15, 0.52); tone *= 0.72 + 0.40 * ss(-0.05, 0.5, V[:, 2] / max(0.5, tall * 0.5))[:, None]
    a = hi.data.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([tone, np.ones(len(V))]).astype(np.float32).ravel()); mat, colour = paint(); hi.data.materials.append(mat)
    # the light body
    solo(lw); m = lw.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = step * 1.3; bpy.ops.object.modifier_apply(modifier='r'); m = lw.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris * 1.2 / (len(lw.data.polygons) * 2)); bpy.ops.object.modifier_apply(modifier='d'); bm = bmesh.new(); bm.from_mesh(lw.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[q for q in bm.faces if max(v.co.z for v in q.verts) < -0.02 or (q.normal.z < -0.7 and max(v.co.z for v in q.verts) < 0.05)], context='FACES'); bm.to_mesh(lw.data); bm.free(); lw.data.polygons.foreach_set('use_smooth', [True] * len(lw.data.polygons))
    solo(lw); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(58), island_margin=0.012); bpy.ops.object.mode_set(mode='OBJECT')
    mt = bpy.data.materials.new('b'); mt.use_nodes = True; img = bpy.data.images.new('b' + name, CELL, CELL, float_buffer=True, is_data=True); nd = mt.node_tree.nodes.new('ShaderNodeTexImage'); nd.image = img; mt.node_tree.nodes.active = nd; lw.data.materials.clear(); lw.data.materials.append(mt); size = max(rx, ry, rz / 2)
    def bake(kind, samples, reach=1.0, **k): sc.cycles.samples = samples; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lw.select_set(True); bpy.context.view_layer.objects.active = lw; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.09 * size, max_ray_distance=0.26 * size, margin=16, **k); a = np.empty(CELL * CELL * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(CELL, CELL, 4).copy()
    w_ = bpy.data.worlds.new('w'); sc.world = w_; w_.light_settings.distance = 0.55 * size; bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0)); floor = bpy.context.object
    nrm = bake('NORMAL', 8, normal_space='OBJECT'); ao = bake('AO', 128); bpy.data.objects.remove(floor); t = mat.node_tree; em = t.nodes.new('ShaderNodeEmission'); t.links.new(colour, em.inputs[0]); out = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); t.links.new(em.outputs[0], out.inputs[0]); col = bake('EMIT', 8)
    d_ = lw.data; uv = d_.uv_layers.active.data; seen, PP, U, FF = {}, [], [], []
    for q in d_.polygons:
        r = []
        for l in q.loop_indices: v = d_.loops[l].vertex_index; u = tuple(round(c, 5) for c in uv[l].uv); key = (v, u); (key in seen) or (seen.__setitem__(key, len(PP)), PP.append(d_.vertices[v].co[:]), U.append(u)); r.append(seen[key])
        FF.append(r)
    nn = normals(d_); own = {}; [own.setdefault(i, v) for (v, _), i in seen.items()]; PN = np.array([nn[own[i]] for i in range(len(PP))]); np.savez(f'{OUT}/{name}.npz', pos=np.array(PP, np.float32), uv=np.array(U, np.float32), tri=np.array(FF, np.int32), nrm=nrm[..., :3].astype(np.float16), ao=ao[..., 0].astype(np.float16), col=col[..., :3].astype(np.float16), vn=PN.astype(np.float32)); print('STONE', name, 'carved', len(hi.data.polygons), 'light', len(FF), 'corners', len(PP), 'size', np.ptp(np.array(PP), 0).round(2), round(time.time() - t0, 1), 's', flush=True)
    if LOOK:
        t.links.new(t.nodes['Principled BSDF'].outputs[0], out.inputs[0]); lw.hide_render = True; bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0.0)); g = bpy.context.object; gm = bpy.data.materials.new('g'); gm.use_nodes = True; gm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.09, 0.10, 0.045, 1); g.data.materials.append(gm); su = bpy.data.lights.new('s', 'SUN'); su.energy = 4.2; su.angle = 0.02; so = bpy.data.objects.new('s', su); sc.collection.objects.link(so); so.rotation_euler = (math.radians(42), 0, math.radians(-58)); w_.use_nodes = True; w_.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.68, 0.9, 1); w_.node_tree.nodes['Background'].inputs[1].default_value = 0.55
        cam = bpy.data.cameras.new('c'); cam.lens = 60; oc = bpy.data.objects.new('c', cam); sc.collection.objects.link(oc); from mathutils import Vector; D = size * 4.1; oc.location = Vector((D * 0.42, -D * 0.62, D * 0.72)); oc.rotation_euler = (Vector((0, 0, tall * 0.42)) - oc.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = oc; sc.render.resolution_x = 640; sc.render.resolution_y = 560; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.filepath = f'{OUT}/look-{name}.png'; bpy.ops.render.render(write_still=True); sc.cycles.use_denoising = False
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; bpy.data.orphans_purge(do_recursive=True)
