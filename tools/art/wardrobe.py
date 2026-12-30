"""Who wears what: every recipe dresses the body of tailor.py and leaves a master for castbake.py (h_<name>.blend). Paints whose name begins with team- are the player's colour.
  blender -b --factory-startup -P tools/art/wardrobe.py -- <human_base_meshes_bundle.blend> <folder for the masters> <folder for test pictures> <name> [<name> ...]"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tailor import *
argv = sys.argv[sys.argv.index('--') + 1:]; BUNDLE, OUT, PICS, NAMES = argv[0], argv[1], argv[2], argv[3:]
TEAM = '#2a5cc8'
def cloth(name, col, **k): return stuff(name, col, **{**dict(mottle=0.10, wear=0.28, dirt=0.45, bump=0.18, scale=11.0, grain=(260.0, 2.0), light=None), **k})
def leather(name, col, **k): return stuff(name, col, **{**dict(mottle=0.22, wear=0.55, dirt=0.5, bump=0.30, scale=22.0), **k})
def metal(name, col, **k): return stuff(name, col, **{**dict(metal=0.9, mottle=0.12, wear=0.6, dirt=0.6, bump=0.05, scale=30.0), **k})
def wood(name, col, **k): return stuff(name, col, **{**dict(mottle=0.30, wear=0.40, dirt=0.4, bump=0.15, scale=16.0, streak=(0.10, 1.0, 1.0)), **k})

# ── skin and hair ──────────────────────────────────────────────────────────────────────────
def painted(o, C):
    a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).astype(np.float32).ravel()); o.data.materials.clear(); o.data.materials.append(MATS.setdefault('skin', None) or MATS.update(skin=tinted('skin')) or MATS['skin']); return o
def bare(man, tone='#c78b66', beard=0.35):
    """Head and hands with living colour: red where blood runs close, a shadow of beard, dark lids."""
    head = man.cut(lambda C: (C[:, 2] > 1.405) & (np.abs(C[:, 0]) < 0.105), 'head', man.fine); hands = man.cut(lambda C: (man.arm(C) > 0.5) & (C[:, 2] < 0.945), 'hands', man.fine); base = np.array(hexa(tone))
    V, N = co(head.data), normals(head.data); x, y, z = V.T; ax = np.abs(x); g = lambda cx, cz, rx, rz, front=True: np.exp(-(((ax - cx) / rx) ** 2 + ((z - cz) / rz) ** 2)) * (ss(-0.05, -0.09, y) if front else 1); C = np.repeat(base[None], len(V), 0); mix = lambda C, w, c: C + (np.array(hexa(c)) - C) * np.clip(w, 0, 1)[:, None]
    C = mix(C, 0.50 * g(0.045, 1.530, 0.022, 0.018), '#c0573f'); C = mix(C, 0.45 * g(0.0, 1.530, 0.013, 0.014), '#c25c46'); C = mix(C, 0.55 * ss(0.076, 0.088, ax) * ss(1.60, 1.57, z), '#bd5a45'); C = mix(C, 0.80 * g(0.0, 1.4985, 0.023, 0.0075), '#a34a3d'); C = mix(C, 0.55 * g(0.033, 1.5745, 0.021, 0.010), '#7d4a38')
    C = mix(C, beard * ss(1.515, 1.490, z - 0.32 * np.maximum(ax - 0.03, 0)) * ss(1.44, 1.462, z) * ss(0.02, -0.03, y) * (1 - g(0.0, 1.4985, 0.026, 0.010)), '#5d4a42'); C = mix(C, 0.40 * ss(1.455, 1.43, z), '#a66b4c'); C *= (1 + 0.05 * np.sin(x * 210 + 3 * np.sin(z * 170)) * np.sin(y * 190 + z * 240))[:, None]; painted(head, C)
    V = co(hands.data); C = np.repeat(base[None], len(V), 0); C = mix(C, 0.40 * ss(0.80, 0.75, V[:, 2]), '#b85f48'); painted(hands, C); L = [head, hands]
    white, iris, black = stuff('eyewhite', '#d8d2c6', mottle=0.03, wear=0, dirt=0, bump=0), stuff('iris', '#4a3524', mottle=0.2, wear=0, dirt=0, bump=0), stuff('pupil', '#0b0a0a', mottle=0, wear=0, dirt=0, bump=0)
    for e in man.eyes:
        q = e.copy(); q.data = e.data.copy(); sc.collection.objects.link(q); V = co(q.data); c = (V.max(0) + V.min(0)) / 2; r = np.ptp(V, 0).max() / 2; q.data.materials.clear(); [q.data.materials.append(m) for m in (white, iris, black)]
        for p in q.data.polygons: d = unit(np.array(p.center) - c) @ unit(np.array([0, -1, 0.06])); p.material_index = 2 if d > 0.965 else 1 if d > 0.86 else 0
        L.append(q)
    return L
def hair(man, col, low=lambda x, y: 1.57, moustache=True, whiskers=True, crown=False):
    """Short hair as a rough cap of its own, with loose ends; brows, moustache and whiskers as locks."""
    m = stuff('hair', col, mottle=0.35, wear=0.5, dirt=0.7, bump=0.6, scale=60.0, streak=(1.0, 1.0, 0.18)); T = man.headtree = getattr(man, 'headtree', None) or tree(man.cut(lambda C: (C[:, 2] > 1.42) & (np.abs(C[:, 0]) < 0.105), 'h0', man.fine)); L = []
    c = man.cut(lambda C: (C[:, 2] > np.array([low(abs(a), b) for a, b in C[:, :2]])) & (C[:, 2] < (9 if crown else 1.608)) & (C[:, 1] > np.where(C[:, 2] > 1.612, -0.128, -0.062)) & ((C[:, 2] > 1.59) | (np.abs(C[:, 0]) < 0.082)), 'hair', man.fine); V, N = co(c.data), normals(c.data); w = 0.0035 + 0.0016 * np.sin(V[:, 0] * 330 + 5 * np.sin(V[:, 2] * 60)) * np.sin(V[:, 1] * 310); put(c.data, blur(c.data, V + N * w[:, None], 0.5, 1)); thicken(c, 0.004, 0); c.data.materials.append(m); L.append(c)
    def locks(pts, d, n, length, r, along, drop=0.4, spread=0.16):
        P = curve(pts, n); R, D = [], []
        for q in P:
            p, nn = onto(T, q, d)
            if p is not None: R.append(p + nn * 0.002), D.append(np.array(along(p)) + nn * 0.35)
        L.append(tuft(R, D, length, r, m, drop=drop, spread=spread, curl=0.12))
    for s in (-1, 1):
        locks([(s * 0.012, -0.4, 1.586), (s * 0.034, -0.4, 1.5925), (s * 0.054, -0.4, 1.585)], (0, 1, 0), 16, 0.013, 0.0022, lambda p, s=s: (s, 0, 0.15), 0.2)
        if moustache: [locks([(s * 0.004, -0.4, 1.5135 + k * 0.003), (s * 0.018, -0.4, 1.5125 + k * 0.003), (s * 0.030, -0.4, 1.506 + k * 0.003)], (0, 1, 0), 15, 0.017, 0.0024, lambda p, s=s: (s, 0, -0.5), 0.3, 0.10) for k in range(4)]
        if whiskers: [locks([(s * 0.4, -0.052 - k * 0.0045, 1.595), (s * 0.4, -0.054 - k * 0.0050, 1.560), (s * 0.4, -0.058 - k * 0.0060, 1.527 + k * 0.002)], (-s, 0, 0), 30, 0.011, 0.0012, lambda p: (0, -0.15, -1), 0.0, 0.10) for k in range(4)]
    return L

# ── garments ───────────────────────────────────────────────────────────────────────────────
def creases(o, spots, sub=1):
    """Presses folds into cloth. Each spot: middle, reach (x, y, z), the way the folds run across, how close together, how deep, how much they wander."""
    if sub: solid(o, ('SUBSURF', dict(levels=sub)))
    V, N = co(o.data), normals(o.data); D = np.zeros(len(V))
    for i, (c, reach_, d, gap, deep, wander) in enumerate(spots):
        for s in (-1, 1):
            q = (V - np.array(c) * [s, 1, 1]) / np.array(reach_); w = np.clip(1 - (q ** 2).sum(1), 0, 1) ** 0.8; e = unit(np.array(d, float) * [s, 1, 1]); a = V @ e / gap; b = np.cross(e, [0, 0, 1.0]); u = V @ unit(b + 1e-9); f = a * 2 * np.pi + wander * (np.sin(u * 41 + i * 1.7 + s) + 0.6 * np.sin(u * 83 + V[:, 2] * 37 + i)); D += w * deep * (np.abs(np.cos(f / 2)) ** 0.55 - 0.72) * (0.75 + 0.25 * np.sin(u * 60 + a * 1.9 + s * 2)) * (V[:, 0] * s > (0.0 if abs(c[0]) > 0.01 else -1) if abs(c[0]) > 0.01 or s > 0 else 0)
    put(o.data, V + N * D[:, None]); return o
#         middle                   reach               across              gap    deep   wander
KNEES = [((0.115, 0.050, 0.470), (0.11, 0.09, 0.12), (0.25, 0.15, 1.0), 0.030, 0.017, 1.1), ((0.130, -0.060, 0.445), (0.10, 0.08, 0.10), (0.35, 0.0, 1.0), 0.034, 0.012, 1.3), ((0.060, -0.060, 0.735), (0.12, 0.10, 0.13), (-0.75, 0.1, 1.0), 0.036, 0.013, 1.0), ((0.100, 0.060, 0.740), (0.12, 0.09, 0.12), (-0.25, 0.1, 1.0), 0.036, 0.012, 1.2), ((0.130, 0.0, 0.390), (0.12, 0.12, 0.05), (0.1, 0.05, 1.0), 0.021, 0.013, 1.0)]
ELBOWS = [((0.268, -0.055, 1.120), (0.09, 0.08, 0.13), (0.42, 0.10, 1.0), 0.029, 0.016, 1.2), ((0.262, 0.045, 1.130), (0.09, 0.07, 0.10), (0.40, 0.05, 1.0), 0.032, 0.012, 1.3), ((0.345, -0.050, 0.965), (0.09, 0.10, 0.075), (0.35, 0.0, 1.0), 0.021, 0.012, 1.1), ((0.165, -0.050, 1.300), (0.06, 0.13, 0.12), (1.0, 0.1, 0.55), 0.030, 0.012, 1.0), ((0.125, -0.020, 1.095), (0.13, 0.20, 0.050), (0.0, 0.0, 1.0), 0.023, 0.010, 1.3), ((0.10, 0.0, 0.80), (0.20, 0.25, 0.20), (1.0, 0.55, 0.0), 0.060, 0.012, 0.5)]
def trousers(man, mat, top=1.07, low=0.10, wide=0.016, roomy=0.13):
    o = garment(man, lambda C: (man.arm(C) < 0.5) & (C[:, 2] < top) & (C[:, 2] > low), lambda V: wide + 0.006 * ss(0.55, 0.30, V[:, 2]) - 0.009 * ss(0.78, 0.90, V[:, 2]) - 0.015 * ss(0.40, 0.34, V[:, 2]), 'trousers', plain=16); V = co(o.data); z = V[:, 2]; hard(man.rough); drape(o, np.maximum(ss(0.97, 1.02, z), ss(0.375, 0.345, z)), 40, roomy, bend=0.12); soft(man.rough); creases(o, KNEES); thicken(o, 0.005, 0); o.data.materials.append(mat); return o
def boots(man, mat, sole, high=0.17):
    o = garment(man, lambda C: C[:, 2] < high, lambda V: 0.010 + 0.004 * ss(0.05, 0.0, V[:, 2]), 'boots', plain=12); V = co(o.data); toe = ss(0.0, -0.045, V[:, 1]) * ss(0.07, 0.05, V[:, 2]); V = blur(o.data, V, 0.9 * toe, 160); put(o.data, V); V = V + normals(o.data) * (0.010 * toe)[:, None]; V[:, 2] = np.maximum(V[:, 2], 0.004); put(o.data, blur(o.data, V, 0.5, 4)); L = [o]
    for s in (-1, 1):
        W = co(o.data); W = W[(W[:, 0] * s > 0) & (W[:, 2] < 0.05)][:, :2]; from mathutils.geometry import convex_hull_2d; P = W[convex_hull_2d([Vector(p) for p in W])]; c = P.mean(0); P = c + (P - c) * 1.03; n = len(P); q = thing('sole', [(*p, z) for z in (-0.016, 0.012) for p in P], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], sole, False); solid(q, ('BEVEL', dict(width=0.003, segments=2))); L.append(q)
        W = co(o.data); W = W[(W[:, 0] * s > 0) & (W[:, 2] < 0.05) & (W[:, 1] < -0.005)]; c = W[:, :2].mean(0); u, v = np.linalg.eigh(np.cov((W[:, :2] - c).T))[1].T; e, f = np.abs((W[:, :2] - c) @ v).max(), np.abs((W[:, :2] - c) @ u).max(); L.append(ball((f + 0.003, e * 0.94, 0.041), mat, (*(c + v * np.sign(v[1]) * 0.012), 0.010), np.array([[*u, 0], [*v, 0], [0, 0, 1]]).T, 32))
    thicken(o, 0.004, 0); o.data.materials.append(mat); return L
def gaiters(man, over, mat, stud, low=0.075, high=0.365):
    """Stiff leggings over the ends of the trousers, buttoned on the outside."""
    o = man.cut(lambda C: (C[:, 2] > low) & (C[:, 2] < high) & (man.arm(C) < 0.5), 'gaiters'); V = blur(o.data, co(o.data), 0.5, 14); put(o.data, V); V = V + normals(o.data) * (0.019 + 0.008 * ss(high - 0.03, high, V[:, 2]) + 0.006 * ss(low + 0.03, low, V[:, 2]))[:, None]; put(o.data, V); thicken(o, 0.006, 0); o.data.materials.append(mat); T = tree(o); L = [o]
    for s in (-1, 1):
        for z in np.linspace(low + 0.035, high - 0.030, 7):
            c = V[(V[:, 0] * s > 0) & (abs(V[:, 2] - z) < 0.012)].mean(0); p, n = onto(T, c + [s * 0.4, -0.10, 0], (-s, 0.25, 0))
            if p is not None: L.append(ball((0.0075, 0.0075, 0.005), stud, p + n * 0.002, frame(n), 12))
    return L
def outside(man, V, T, c, d, top=1.02):
    """Pushes the skirts of a coat off whatever is worn beneath, away from the middle of the body."""
    V = V.copy()
    for i in np.flatnonzero((V[:, 2] < top) & (man.arm(V) < 0.5)):
        q = V[i] * [1, 1, 0] - c; r_ = np.linalg.norm(q); h_, _, _, dist = T.ray_cast(Vector(V[i] * [0, 0, 1] + c + q / r_ * 0.6), Vector(-q / r_), 0.6)
        if h_ and r_ < 0.6 - dist + d: V[i, :2] = (c + q / r_ * (0.6 + d - dist))[:2]
    return V
def coat(man, mat, others, neck=1.456, hem=0.70, wide=0.008, roomy=0.05, flare=0.17, cuff=0.890):
    """A coat to the thighs: cut from chest and arms, lengthened below, then dropped over what is worn beneath."""
    keep = lambda C: np.where(man.arm(C) > 0.5, C[:, 2] > cuff, (C[:, 2] > 0.80) & (C[:, 2] < neck + 0.25 * (C[:, 1] + 0.02))); o = garment(man, keep, lambda V: wide + 0.007 * ss(1.02, 0.90, V[:, 2]) * (man.arm(V) < 0.5) + 0.002 * man.arm(V), 'coat', plain=18); ring = rim(o.data, lambda p: p.z < 0.84 and abs(p.x) < 0.235); V = co(o.data); F = [tuple(p.vertices) for p in o.data.polygons]; R = V[ring]; c = np.array([0, -0.012, 0]); d = unit((R - c) * [1, 1, 0]); n = len(ring); prev = list(ring); new = []; steps = max(3, int((R[:, 2].mean() - hem) / 0.009))
    top = R[:, 2].mean()
    for i in range(1, steps + 1): t = i / steps; z = R[:, 2] + (hem - top) * t; P = np.column_stack([(R + d * (0.004 * min(1, i / 3) + (top - hem) * t * flare))[:, :2], z]); idx = list(range(len(V) + len(new) * n, len(V) + (len(new) + 1) * n)); F += [(prev[j], prev[(j + 1) % n], idx[(j + 1) % n], idx[j]) for j in range(n)]; prev = idx; new.append(P)
    T = torso(man, man.rough, *others); V = outside(man, np.concatenate([V, *new]), T, c, 0.013)
    old = o; o = thing('coat', V, F, mat); bpy.data.objects.remove(old); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); V = co(o.data); z = V[:, 2]; a = man.arm(V); [hard(q) for q in (man.rough, *others)]
    pin = np.where(a > 0.5, np.maximum(ss(cuff + 0.045, cuff + 0.02, z), 0), np.maximum(np.maximum(ss(1.40, 1.425, z), ss(0.035, 0.015, np.abs(z - 1.045))), 0.0)); drape(o, pin, 40, roomy, bend=0.12); V1 = co(o.data); k = 0.85 * ss(0.92, 0.80, z) * (a < 0.5); V1[:, 2] += (z - V1[:, 2]) * k; put(o.data, V1); [soft(q) for q in (man.rough, *others)]; creases(o, ELBOWS)
    for d_ in (0.010, 0.008): put(o.data, blur(o.data, outside(man, co(o.data), T, c, d_), 0.5 * (co(o.data)[:, 2] < 1.0), 3))
    put(o.data, outside(man, co(o.data), T, c, 0.007)); thicken(o, 0.005, 0); o.data.materials.clear(); o.data.materials.append(mat); return o
def over(man, src, keep, mat, d=0.004, name='facing', thick=0.004):
    """A second layer on a part of a garment: cuffs, collars, yokes."""
    q = man.cut(keep, name, src); V = co(q.data); put(q.data, V + normals(q.data) * d); q.data.materials.clear(); q.data.materials.append(mat); return q
def cuffs(man, mat, low=0.884, high=0.955, off=0.017):
    o = garment(man, lambda C: (man.arm(C) > 0.5) & (C[:, 2] > low) & (C[:, 2] < high), lambda V: off + 0.004 * ss(low, high, V[:, 2]), 'cuffs', plain=10); thicken(o, 0.007, 0); o.data.materials.append(mat); return o
def collar(man, mat, c=(0, -0.052, 1.444), tilt=0.36, h=0.044, lift=0.006, edge=None):
    T = tree(man.cut(lambda C: (C[:, 2] > 1.36) & (C[:, 2] < 1.52) & (np.abs(C[:, 0]) < 0.14), 'n0')); n = (0, -tilt, 1.0); o, P, N, _ = girdle(T, c, n, h, 0.007, mat, lift, 72); L = [o]
    if edge: L.append(pipe(P + unit(np.array(n)) * h / 2, 0.0035, edge, 6, closed=True))
    return L
def torso(man, *src): return tree(*[man.cut(lambda C: (man.arm(C) < 0.5) & ((C[:, 2] > 1.25) | (np.abs(C[:, 0]) < 0.142 + (1.335 - C[:, 2]) * 0.215)), 't0', q) for q in src])
def buckle(P, N, at, mat, size=(0.062, 0.014, 0.046)): i = int(np.argmin(np.linalg.norm(P - np.array(at), axis=1))); return box(size, mat, P[i] + unit(N[i]) * 0.004, np.stack([[1, 0, 0], unit(-N[i]) * 1.0, [0, 0, 1]], 1), 0.3)
def clean(keep):
    for o in list(bpy.data.objects):
        if o not in keep: bpy.data.objects.remove(o)

def bag(at, n, size, mat, flap, stud=None, cover=0.50):
    """A pouch: at its middle, facing n, (wide, high, deep), with a flap over its upper half."""
    R = frame(n); L = [box(size, mat, at, R, 0.22, 4), box((size[0] * 1.05, size[1] * (cover + 0.12), size[2] * 0.50), flap, np.array(at) + R @ [0, size[1] * (0.465 - cover / 2), size[2] * 0.34], R, 0.35, 3)]
    if stud: L.append(ball((0.009, 0.009, 0.006), stud, np.array(at) + R @ [0, size[1] * (0.45 - cover), size[2] * 0.62], R, 12))
    return L
def pocket(T, x, z, w, h, mat, stud=None, y=-0.5, d=(0, 1, 0)):
    """A pocket sewn on, with its flap and button."""
    L = [patch(T, (x, y, z), d, w, h, mat, lift=0.001, bulge=0.009, thick=0.003), patch(T, (x, y, z + h * 0.36), d, w * 1.06, h * 0.36, mat, lift=0.006, bulge=0.005, thick=0.004)]
    if stud: p, n = onto(T, (x, y, z + h * 0.24), d); L.append(ball((0.0075, 0.0075, 0.005), stud, p + n * 0.017, frame(n), 12))
    return L
def puttees(man, mat, low=0.095, high=0.415):
    """Long strips of cloth wound round the shins."""
    o = man.cut(lambda C: (C[:, 2] > low) & (C[:, 2] < high) & (man.arm(C) < 0.5), 'puttees'); solid(o, ('SUBSURF', dict(levels=2))); V = blur(o.data, co(o.data), 0.5, 20); put(o.data, V); s = np.where(V[:, 0] > 0, 1, -1); c = np.array([[V[(s == k)][:, 0].mean(), V[(s == k)][:, 1].mean()] for k in (-1, 1)]); m = c[(s > 0).astype(int)]; a = np.arctan2(V[:, 1] - m[:, 1], (V[:, 0] - m[:, 0]) * s) / (2 * np.pi); f = ((V[:, 2] - low) / 0.042 + a) % 1.0; put(o.data, V + normals(o.data) * (0.012 + 0.0065 * f)[:, None]); thicken(o, 0.004, 0); o.data.materials.append(mat); return o
def gloves(man, mat, off=0.0045, high=0.955):
    o = man.cut(lambda C: (man.arm(C) > 0.5) & (C[:, 2] < high), 'gloves', man.fine); put(o.data, blur(o.data, co(o.data), 0.5, 3)); put(o.data, co(o.data) + normals(o.data) * off); o.data.materials.clear(); o.data.materials.append(mat); return o
def braces(T, z, front, back, w, mat, lift=0.006, y0=-0.13, y1=0.11, thick=0.007):
    """Two straps from the belt in front over the shoulders to the belt behind; front, back: how far they are from the middle there."""
    L = []
    for s in (-1, 1): k = (front - back) / (y1 - y0); L.append(girdle(T, (s * (front + k * (y0 + 0.01)), -0.01, z), (1, s * k, 0), w, thick, mat, lift, 150, (math.pi * 1.0, math.pi * 2.0))[0])
    return L
def wrap(T, rings, mat, lift=0.003, seed=1):
    """A scarf: rolls round the neck with folds that wander. rings: (height, tilt, thickness)."""
    L, g = [], np.random.default_rng(seed)
    for k, (z, t, r_) in enumerate(rings): o_, P, N, th = girdle(T, (0, -0.050, z), (0.05 * (-1) ** k, -t, 1), 0.02, 0.01, mat, lift=lift, turns=140); bpy.data.objects.remove(o_); f = sum(g.uniform(0.3, 1) * np.sin(th * m + g.uniform(0, 6)) for m in (3, 5, 8, 13, 21)) / 3; P = P + np.array([0, 0, 1.0]) * (0.004 * np.sin(th * 4 + k * 2))[:, None]; L.append(pipe(P + unit(N) * r_ * 0.45, r_ * (1 + 0.17 * f), mat, 14, closed=True, flat=0.8))
    return L
def laces(bootl, mat, z=(0.075, 0.155), n=5):
    """Bootlaces, crossing the instep."""
    T = tree(bootl[0]); V = co(bootl[0].data); L = []
    for s in (-1, 1):
        for i, h in enumerate(np.linspace(*z, n)):
            q = V[(V[:, 0] * s > 0) & (np.abs(V[:, 2] - h) < 0.008)]; m = q[q[:, 1].argmin()]
            for a in (-1, 1): L.append(ribbon(T, [(m[0] - 0.017, -0.5, h - a * 0.006), (m[0] + 0.017, -0.5, h + a * 0.006)], (0, 1, 0), 0.0045, 0.0035, mat, n=8, ease=1))
    return L
def smoothed(prof, n=60): return [tuple(p[:2]) for p in curve([(a, b, 0) for a, b in prof], n)]
def tilted(c, deg): t = math.radians(deg); return np.array(c, float), np.array([[1, 0, 0], [0, math.cos(t), -math.sin(t)], [0, math.sin(t), math.cos(t)]])

# ── the long rifle ─────────────────────────────────────────────────────────────────────────
def loft(St, mat, seg=20, name='loft', power=2.6):
    """A stock: stations (x, middle height, half height, half width) along x."""
    S_ = np.array(St, float); t = np.linspace(0, len(S_) - 1, len(S_) * 6); S_ = np.stack([np.interp(t, range(len(S_)), S_[:, k]) for k in range(4)], 1)
    for _ in range(3): S_[1:-1] = (S_[:-2] + 2 * S_[1:-1] + S_[2:]) / 4
    a = np.arange(seg) / seg * 2 * np.pi; f = lambda v: np.sign(v) * np.abs(v) ** (2 / power); V = np.concatenate([np.column_stack([np.full(seg, x), w * f(np.cos(a)), m + h * f(np.sin(a))]) for x, m, h, w in S_]); n = len(S_); F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)] + [tuple(range(seg)), tuple((n - 1) * seg + j for j in range(seg))[::-1]]; o = thing(name, V, F, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def rod(a, b, r, mat, seg=12): return pipe(np.linspace(a, b, 4), r, mat, seg)
def h_longrifle():
    """A percussion rifle of the 1850s with a long brass telescope at its side; the muzzle points to +x, 1.32 m long."""
    w, st, br, lt = wood('walnut', '#6b3d20'), metal('browned', '#4a4644', wear=0.8), metal('brass', '#b8893a'), leather('sling', '#7a4a28'); L = []
    L.append(loft([(-0.520, -0.052, 0.064, 0.021), (-0.505, -0.052, 0.066, 0.023), (-0.40, -0.040, 0.056, 0.023), (-0.30, -0.022, 0.040, 0.021), (-0.235, -0.010, 0.026, 0.018), (-0.17, -0.006, 0.027, 0.020), (-0.10, -0.006, 0.031, 0.023), (0.02, -0.006, 0.027, 0.022), (0.20, -0.004, 0.022, 0.019), (0.45, -0.003, 0.019, 0.017), (0.63, -0.002, 0.017, 0.016), (0.66, -0.002, 0.015, 0.014)], w)); L.append(loft([(-0.532, -0.052, 0.066, 0.023), (-0.520, -0.052, 0.067, 0.024), (-0.512, -0.052, 0.066, 0.0235)], br))
    L += [pipe(np.linspace((-0.13, 0, 0.022), (0.78, 0, 0.022), 24), np.linspace(0.0165, 0.0115, 24), st, 8), rod((-0.17, 0, 0.020), (-0.12, 0, 0.022), 0.015, st), rod((0.05, 0, -0.022), (0.76, 0, 0.002), 0.0042, st, 8), box((0.012, 0.004, 0.016), st, (0.765, 0, 0.040)), box((0.055, 0.020, 0.006), st, (0.06, 0, 0.041)), box((0.006, 0.022, 0.030), st, (0.035, 0, 0.054))]
    for x, r in ((0.20, 0.026), (0.42, 0.024), (0.62, 0.022)): L.append(solid(pipe(np.linspace((x - 0.009, 0, 0.009), (x + 0.009, 0, 0.009), 3), r, br, 20)))
    for s in (-1, 1): L.append(box((0.130, 0.006, 0.030), st, (-0.115, s * 0.0225, 0.004), bev=0.4))
    L += [pipe(curve([(-0.135, -0.030, 0.010), (-0.140, -0.031, 0.034), (-0.128, -0.026, 0.052), (-0.105, -0.018, 0.048)], 14), np.linspace(0.008, 0.0065, 14), st, 8), pipe(curve([(-0.140, -0.031, 0.045), (-0.158, -0.031, 0.056), (-0.170, -0.031, 0.052)], 8), 0.0045, st, 8), rod((-0.098, -0.012, 0.036), (-0.092, -0.028, 0.036), 0.009, st), pipe(curve([(-0.205, 0, -0.034), (-0.185, 0, -0.060), (-0.140, 0, -0.068), (-0.095, 0, -0.058), (-0.080, 0, -0.034)], 18), 0.0052, br, 8), pipe(curve([(-0.140, 0, -0.032), (-0.136, 0, -0.045), (-0.144, 0, -0.057)], 8), 0.0035, st, 6), box((0.090, 0.004, 0.034), br, (-0.42, -0.0225, -0.040), bev=0.45)]
    L += [rod((-0.26, 0.030, 0.052), (0.20, 0.030, 0.056), 0.0105, br, 16), rod((-0.285, 0.030, 0.052), (-0.255, 0.030, 0.052), 0.0135, br, 16), rod((0.19, 0.030, 0.056), (0.225, 0.030, 0.056), 0.0135, br, 16), rod((-0.287, 0.030, 0.052), (-0.283, 0.030, 0.052), 0.0095, stuff('lens', '#0e1420', bump=0, wear=0), 12), rod((-0.18, 0.010, 0.026), (-0.18, 0.030, 0.050), 0.006, st, 8), rod((0.14, 0.008, 0.026), (0.14, 0.030, 0.052), 0.006, st, 8)]
    s = curve([(-0.40, 0, -0.100), (-0.30, 0.004, -0.125), (-0.10, 0.006, -0.130), (0.20, 0.004, -0.085), (0.41, 0, -0.024)], 40); L.append(strap(s, np.tile([0, 0, -1.0], (40, 1)) + np.gradient(s, axis=0) * 0, 0.022, 0.004, lt)); return L

# ── soldiers ───────────────────────────────────────────────────────────────────────────────
def h_rifles():
    """The sharpshooter of the Steam Age: braided coat in the player's colour, black facings, dark trousers in gaiters, a small cap with a green plume, blanket roll and pouches."""
    man = Man(BUNDLE); team, black, dark, grey = cloth('team-wool', TEAM), cloth('blackcloth', '#26272d', light='#6a6e7a'), cloth('trousercloth', '#5a6450', light='#8b957c', mud=0.5), cloth('blanket', '#8d8573', scale=8.0); belt, boot, gait, tan, canvas = leather('belt', '#2b241b', light='#7a6a52'), leather('boot', '#3a2a1c', light='#7d6040', mud=0.45), leather('gaiter', '#4a3826', light='#8a7048', mud=0.5), leather('tan', '#7d5430'), cloth('canvas', '#b3a582', mud=0.0); brass, steel = metal('brass', '#b8893a'), metal('steel', '#8b8f94')
    tr = trousers(man, dark); co_ = coat(man, team, [tr]); L = [tr, co_, *boots(man, boot, leather('sole', '#120d09')), *gaiters(man, tr, gait, brass), *bare(man), *hair(man, '#3b2616', low=lambda x, y: 1.565 if y > -0.03 else 1.60)]; T = torso(man, co_); TA = tree(co_)
    L += collar(man, black, edge=brass); L.append(cuffs(man, black))
    # braid across the chest, a button at each end and in the middle; the front edge below it
    for i, z in enumerate(np.linspace(1.375, 1.110, 5)):
        w = 0.110 - 0.006 * i; L.append(ribbon(T, [(-w, -0.5, z + 0.010), (-w * 0.5, -0.5, z + 0.002), (0, -0.5, z - 0.004), (w * 0.5, -0.5, z + 0.002), (w, -0.5, z + 0.010)], (0, 1, 0), 0.019, 0.008, black, n=40))
        for x in (-w, 0, w): p, n = onto(T, (x, -0.5, z + (0.010 if x else -0.004)), (0, 1, 0)); L.append(ball((0.0135, 0.0135, 0.008), brass, p + n * 0.008, frame(n), 14))
    L.append(ribbon(T, [(0.006, -0.5, 1.42), (0.006, -0.5, 0.725)], (0, 1, 0), 0.014, 0.006, black, n=70)); hem = [q for q in co(co_.data) if False]
    for s in (-1, 1):      # shoulder rolls, and a braid down the back seams
        W = curve([(s * 0.158, -0.090, 0), (s * 0.186, -0.055, 0), (s * 0.194, -0.008, 0), (s * 0.186, 0.038, 0), (s * 0.158, 0.070, 0)], 26); W = np.array([onto(TA, p + [0, 0, 1.8], (0, 0, -1))[0] for p in W]); W = curve(W[::5], 30); L.append(pipe(W + [s * 0.002, 0, 0.004], 0.015 * np.sin(np.linspace(0.22, math.pi - 0.22, 30)) ** 0.5, black, 12)); L.append(ribbon(T, [(s * 0.075, -0.02, 1.8), (s * 0.165, -0.01, 1.8)], (0, 0, -1), 0.036, 0.006, black, n=20)); L.append(ribbon(T, [(s * 0.105, 0.5, 1.34), (s * 0.055, 0.5, 1.10), (s * 0.050, 0.5, 0.74)], (0, -1, 0), 0.009, 0.006, black, n=50))
    b, P, N, _ = girdle(T, (0, -0.015, 1.045), (0, 0.06, 1), 0.046, 0.008, belt); L += [b, buckle(P, N, (0, -0.2, 1.045), brass)]; T2 = T
    b, P, N, _ = girdle(T2, (0.030, -0.02, 1.225), (0.43, 0.0, 0.26), 0.050, 0.008, belt, lift=0.010); L += [b]; i = np.argmin(np.linalg.norm(P - np.array([-0.012, -0.17, 1.29]), axis=1)); R = frame(N[i]); L += [lathe([(0.0, 0.010), (0.012, 0.010), (0.021, 0.006), (0.024, 0.0)], brass, 24, P[i] + unit(N[i]) * 0.003, R), pipe(curve([P[i] + R @ q for q in ([-0.012, 0.004, 0.012], [0, -0.008, 0.013], [0.012, 0.004, 0.012])], 10), np.linspace(0.002, 0.005, 10), belt, 8)]
    # what he carries: ball pouch, sword bayonet, haversack, water bottle, blanket roll
    def bag(at, n, size, mat, flap, stud=brass):
        R = frame(n); L.append(box(size, mat, at, R, 0.22, 4)); L.append(box((size[0] * 1.05, size[1] * 0.62, size[2] * 0.50), flap, np.array(at) + R @ [0, size[1] * 0.215, size[2] * 0.34], R, 0.35, 3)); L.append(ball((0.009, 0.009, 0.006), stud, np.array(at) + R @ [0, -size[1] * 0.05, size[2] * 0.62], R, 12))
    bag((-0.085, 0.140, 0.990), (-0.35, 1, 0), (0.125, 0.090, 0.055), belt, belt); bag((0.150, 0.110, 0.915), (0.9, 0.75, 0), (0.200, 0.180, 0.060), canvas, canvas); bag((-0.105, -0.165, 1.005), (-0.45, -1, 0), (0.070, 0.060, 0.038), belt, belt)
    R = frame((-0.95, 0.5, 0)); L += [lathe([(0, -0.024), (0.052, -0.022), (0.062, -0.010), (0.062, 0.010), (0.052, 0.022), (0, 0.024)], tan, 28, (-0.200, 0.055, 0.915), R), rod((-0.200, 0.055, 0.970), (-0.200, 0.055, 0.998), 0.010, brass)]
    a, e = np.array([0.205, -0.030, 1.010]), np.array([0.255, 0.135, 0.560]); L += [pipe(np.linspace(a, e, 10), np.linspace(0.017, 0.010, 10), belt, 10, flat=0.55), pipe(np.linspace(e, e + (e - a) * 0.03, 3), [0.011, 0.010, 0.004], brass, 10), pipe(np.linspace(a - (e - a) * 0.03, a, 3), 0.019, brass, 10, flat=0.6), rod(a, a - (e - a) * 0.23, 0.0115, brass), pipe(curve([a - (e - a) * 0.015 + [0, -0.030, -0.008], a - (e - a) * 0.02, a - (e - a) * 0.015 + [0, 0.030, 0.008]], 8), 0.006, brass, 8)]
    y = onto(T, (0, 0.6, 1.33), (0, -1, 0))[0][1] + 0.062; r = 0.062; roll = pipe(np.linspace((-0.185, y, 1.335), (0.185, y, 1.335), 40), r * (1 + 0.025 * np.sin(np.arange(40) * 1.3)), grey, 28); L.append(roll)
    for s in (-1, 1):
        sp = [(math.cos(t) * (r * 1.02 - 0.007 * t), math.sin(t) * (r * 1.02 - 0.007 * t)) for t in np.linspace(0, 6 * math.pi, 90) if r * 1.02 - 0.007 * t * 0.45 > 0]; sp = [((r * 0.98 * (1 - t / 19)) * math.cos(t), (r * 0.98 * (1 - t / 19)) * math.sin(t)) for t in np.linspace(0, 17, 90)]; L.append(pipe([(s * 0.187, y + u, 1.335 + v) for u, v in sp], 0.0055, grey, 6)); a = np.linspace(0, 2 * np.pi, 40, endpoint=False); Q = np.column_stack([np.full(40, s * 0.105), y + np.cos(a) * (r + 0.003), 1.335 + np.sin(a) * (r + 0.003)]); L.append(strap(Q, Q - [s * 0.105, y, 1.335], 0.024, 0.006, belt, closed=True)); L.append(box((0.030, 0.012, 0.030), brass, (s * 0.105, y + r + 0.007, 1.335), np.eye(3), 0.3)); L.append(ribbon(T, [(s * 0.105, 0.02, 1.8), (s * 0.110, -0.03, 1.8), (s * 0.120, -0.085, 1.8)], (0, 0, -1), 0.024, 0.006, belt, lift=0.010, n=20, ease=8)); L.append(ribbon(T, [(s * 0.120, -0.5, 1.398), (s * 0.130, -0.5, 1.33), (s * 0.150, -0.5, 1.26), (s * 0.190, -0.5, 1.20)], (0, 1, 0), 0.024, 0.006, belt, lift=0.010, n=40, ease=40))
    # the cap: band, soft crown that leans forward, peak, horn badge, plume
    c, tl = np.array([0, -0.043, 1.612]), math.radians(9); M = np.array([[1, 0, 0], [0, math.cos(tl), -math.sin(tl)], [0, math.sin(tl), math.cos(tl)]]); sq = (0.90, 1.10); L += [lathe([(0.0885, -0.002), (0.0915, 0.0), (0.0915, 0.036), (0.0885, 0.038), (0.080, 0.036), (0.080, 0.0), (0.0885, -0.002)], black, 64, c, M, squash=sq), lathe([(0.086, 0.030), (0.0905, 0.036), (0.0915, 0.060), (0.0890, 0.090), (0.0835, 0.104), (0.077, 0.1085), (0.060, 0.106), (0.0, 0.104)], team, 64, c, M, squash=sq)]
    for h_, r_ in ((0.0385, 0.0925), (0.1045, 0.0838)): a = np.linspace(0, 2 * np.pi, 72, endpoint=False); L.append(pipe(np.column_stack([np.cos(a) * r_ * sq[0], np.sin(a) * r_ * sq[1], np.full(72, h_)]) @ M.T + c, 0.0036, brass if h_ < 0.05 else black, 6, closed=True))
    a = np.linspace(math.pi * 1.16, math.pi * 1.84, 24); I = np.column_stack([np.cos(a) * 0.0905 * sq[0], np.sin(a) * 0.0905 * sq[1], np.full(24, 0.003)]); O_ = np.column_stack([np.cos(a) * 0.098 * sq[0], np.sin(a) * (0.0905 * sq[1] + 0.046 * np.sin((a - a[0]) / (a[-1] - a[0]) * math.pi) ** 0.6), 0.003 - 0.026 * np.sin((a - a[0]) / (a[-1] - a[0]) * math.pi)]); V = np.concatenate([I, (I + O_) / 2 + [0, 0, 0.003], O_]) @ M.T + c; q = thing('peak', V, [(r_ * 24 + i, r_ * 24 + i + 1, (r_ + 1) * 24 + i + 1, (r_ + 1) * 24 + i) for r_ in range(2) for i in range(23)], leather('peakleather', '#0f0e0e', light='#4a4642')); thicken(q, 0.006, 1); L.append(q)
    f = lambda x, z, d=0.0: (np.array([x, -math.sqrt(max(0, 1 - (x / (0.0915 * sq[0])) ** 2)) * 0.0915 * sq[1] - d, z]) @ M.T + c); L += [pipe([f(0.022 * math.cos(t), 0.070 + 0.017 * math.sin(t), 0.004) for t in np.linspace(-0.3, math.pi + 0.5, 20)], np.linspace(0.0030, 0.0085, 20), brass, 8), ball((0.011, 0.011, 0.008), brass, f(0, 0.103, 0.0), np.eye(3), 14)]
    green = stuff('plume', '#2f5a2c', mottle=0.3, wear=0.6, dirt=0.7, bump=0.5, scale=60.0, light='#7fa35c'); b0 = f(0, 0.106, -0.004); K = np.array([b0 + [0, 0.0035 * k + 0.0006 * k * k, 0.0155 * k] for k in np.linspace(0, 6.2, 60)]); full = np.sin(np.linspace(0.35, math.pi * 0.93, 60)) ** 0.6; L += [tuft([p for p in K[a:a + 10] for _ in range(11)], [(math.cos(t) * 0.55, math.sin(t) * 0.55, 1.15) for p in K[a:a + 10] for t in np.arange(11) * 0.5712 + rng.uniform(0, 6)], 0.034 * full[a:a + 10].mean(), 0.0021, green, 4, 5, curl=0.2, drop=0.15, spread=0.14) for a in range(0, 60, 10)]; L.append(pipe(K, 0.010 * full, green, 8))
    clean(L); return L

def h_scoped():
    """A bolt rifle of the Industrial Age in a full walnut stock, a short telescope over the bolt; 1.18 m long."""
    w, st, dk, lt = wood('walnut', '#74451f'), metal('blued', '#3c4048', wear=0.75), metal('black', '#2a2c30', wear=0.7), leather('sling', '#8a6a42'); L = []
    L += [loft([(-0.480, -0.060, 0.060, 0.021), (-0.465, -0.060, 0.063, 0.023), (-0.38, -0.050, 0.053, 0.023), (-0.29, -0.034, 0.038, 0.021), (-0.235, -0.024, 0.027, 0.019), (-0.19, -0.016, 0.028, 0.021), (-0.12, -0.010, 0.030, 0.024), (0.02, -0.008, 0.027, 0.024), (0.20, -0.005, 0.023, 0.021), (0.42, -0.003, 0.019, 0.018), (0.50, -0.002, 0.016, 0.016)], w), loft([(-0.492, -0.060, 0.061, 0.022), (-0.480, -0.060, 0.062, 0.0235), (-0.474, -0.060, 0.061, 0.023)], dk)]
    L += [pipe(np.linspace((-0.02, 0, 0.018), (0.68, 0, 0.018), 20), np.linspace(0.0135, 0.0088, 20), st, 8), rod((-0.17, 0, 0.018), (0.0, 0, 0.018), 0.0165, st, 14), rod((-0.215, 0, 0.018), (-0.165, 0, 0.018), 0.0115, dk, 12), pipe(curve([(-0.150, -0.012, 0.018), (-0.152, -0.040, 0.010), (-0.156, -0.056, -0.012)], 8), 0.0052, st, 8), ball(0.0105, st, (-0.157, -0.059, -0.020)), box((0.085, 0.024, 0.030), dk, (-0.075, 0, -0.046), bev=0.2), box((0.010, 0.004, 0.018), st, (0.665, 0, 0.036))]
    for x, q in ((0.24, 0.0235), (0.47, 0.0195)): L.append(solid(pipe(np.linspace((x - 0.010, 0, 0.006), (x + 0.010, 0, 0.006), 3), q, dk, 18)))
    L += [rod((-0.235, 0, 0.066), (0.02, 0, 0.066), 0.0125, dk, 16), rod((0.015, 0, 0.066), (0.065, 0, 0.066), 0.0185, dk, 18), rod((-0.275, 0, 0.066), (-0.230, 0, 0.066), 0.0165, dk, 18), rod((-0.279, 0, 0.066), (-0.274, 0, 0.066), 0.0125, stuff('lens', '#0e1420', bump=0, wear=0), 14), rod((0.064, 0, 0.066), (0.068, 0, 0.066), 0.0145, stuff('lens', '#0e1420', bump=0, wear=0), 14), rod((-0.10, 0, 0.066), (-0.10, 0, 0.092), 0.009, dk, 10), box((0.022, 0.018, 0.045), st, (-0.17, 0, 0.044)), box((0.022, 0.018, 0.045), st, (-0.02, 0, 0.044))]
    L += [pipe(curve([(-0.195, 0, -0.044), (-0.175, 0, -0.066), (-0.140, 0, -0.070), (-0.115, 0, -0.056)], 14), 0.0046, st, 8), pipe(curve([(-0.152, 0, -0.040), (-0.147, 0, -0.050), (-0.154, 0, -0.060)], 8), 0.0032, st, 6)]; s = curve([(-0.39, 0, -0.100), (-0.28, 0.004, -0.118), (-0.05, 0.006, -0.125), (0.14, 0.003, -0.075), (0.25, 0, -0.026)], 36); L.append(strap(s, np.tile([0, 0, -1.0], (36, 1)), 0.022, 0.004, lt)); return L
def h_marksman():
    """The Marksman of the Industrial Age: a wool tunic in the player's colour with four pockets, breeches in puttees, webbing with pouches, a steel helmet with a wide brim, a scarf and a haversack."""
    man = Man(BUNDLE); team, dr, pt, web, scarf = cloth('team-wool', TEAM), cloth('breeches', '#7a704c', light='#a89c72', mud=0.45), cloth('puttee', '#8d8158', light='#b8ab7d', mud=0.6), cloth('webbing', '#a08e5e', light='#cbbb8a', scale=18.0), cloth('scarf', '#9b8a6a', scale=9.0); boot, belt, helm, brass, steel, band = leather('boot', '#4a2f1b', light='#8d6a45', mud=0.5), leather('belt', '#5b3a20', light='#94704a'), stuff('helmet', '#5c5f42', metal=0.15, mottle=0.16, wear=0.55, light='#9a9a7c', dirt=0.5, bump=0.12, scale=26.0), metal('brass', '#a88640'), metal('steel', '#80858a'), cloth('team-band', TEAM)
    tr = trousers(man, dr, low=0.30, wide=0.022, roomy=0.17); co_ = coat(man, team, [tr], hem=0.735, flare=0.13, wide=0.010); B = boots(man, boot, leather('sole', '#17100a'), high=0.15); L = [tr, co_, puttees(man, pt), *B, *laces(B, belt, (0.070, 0.125), 4), *bare(man, beard=0.55), *hair(man, '#4a3320', low=lambda x, y: 1.565 if y > -0.03 else 1.60, moustache=False, whiskers=False)]; T = torso(man, co_); TA = tree(co_)
    L += collar(man, team, h=0.040, lift=0.008); L.append(cuffs(man, team, off=0.013))
    L.append(ribbon(T, [(0.008, -0.5, 1.40), (0.008, -0.5, 0.755)], (0, 1, 0), 0.030, 0.004, team, n=60))
    for z in (1.345, 1.262, 1.180, 1.098, 0.965, 0.885): p, n = onto(T, (0.008, -0.5, z), (0, 1, 0)); L.append(ball((0.0095, 0.0095, 0.006), brass, p + n * 0.007, frame(n), 14))
    for s in (-1, 1):
        L += pocket(T, s * 0.078, 1.262, 0.088, 0.105, team, brass); L += pocket(T, s * 0.092, 0.895, 0.105, 0.120, team, brass); L.append(ribbon(T, [(s * 0.070, -0.03, 1.8), (s * 0.165, -0.02, 1.8)], (0, 0, -1), 0.040, 0.005, team, n=20))
        L.append(ribbon(T, [(s * 0.115, 0.5, 1.36), (s * 0.060, 0.5, 1.10), (s * 0.050, 0.5, 0.77)], (0, -1, 0), 0.006, 0.004, team, n=50))
    L += braces(T, 1.045, 0.070, 0.030, 0.036, web, lift=0.011); b, P, N, _ = girdle(T, (0, -0.015, 1.040), (0, 0.06, 1), 0.050, 0.008, web, lift=0.006); L += [b, buckle(P, N, (0, -0.2, 1.040), brass)]
    for s in (-1, 1):
        for a in (0.42, 0.83):      # ammunition pouches side by side on the belt
            i = int(np.argmin(np.abs(np.arctan2(P[:, 0], -P[:, 1] - 0.015) - s * a))); L += bag(P[i] + unit(N[i]) * 0.020 + [0, 0, 0.004], N[i] * [1, 1, 0], (0.062, 0.078, 0.036), web, web, brass)
    L += bag((-0.115, 0.135, 0.965), (-0.55, 1, 0), (0.105, 0.120, 0.050), belt, belt, brass); L += bag((0.0, 0.165, 1.215), (0, 1, 0.03), (0.235, 0.215, 0.085), web, web, brass, cover=0.62)
    y = 0.170; roll = pipe(np.linspace((-0.150, y, 1.362), (0.150, y, 1.362), 30), 0.044 * (1 + 0.03 * np.sin(np.arange(30) * 1.5)), scarf, 24); L.append(roll)
    for s in (-1, 1): a = np.linspace(0, 2 * np.pi, 32, endpoint=False); Q = np.column_stack([np.full(32, s * 0.085), y + np.cos(a) * 0.047, 1.362 + np.sin(a) * 0.047]); L.append(strap(Q, Q - [s * 0.085, y, 1.362], 0.020, 0.005, belt, closed=True))
    R = frame((0.8, 0.75, 0)); L += [lathe([(0, -0.060), (0.036, -0.058), (0.044, -0.045), (0.045, 0.040), (0.036, 0.056), (0.016, 0.062), (0.014, 0.078), (0, 0.080)], cloth('felt', '#6d6a48'), 24, (0.175, 0.100, 0.945), squash=(1.0, 0.72))]
    n0 = tree(man.cut(lambda C: (C[:, 2] > 1.30) & (C[:, 2] < 1.52) & (np.abs(C[:, 0]) < 0.17), 'n0'), co_)      # a scarf tucked into the collar
    L += wrap(n0, ((1.462, 0.30, 0.018), (1.446, 0.46, 0.019), (1.436, 0.62, 0.014)), scarf)
    c, M = tilted((0, -0.040, 1.612), 1); sq = (0.95, 1.12); L += [lathe(smoothed([(0.0, 0.116), (0.030, 0.113), (0.060, 0.101), (0.082, 0.078), (0.095, 0.046), (0.1005, 0.016), (0.106, 0.003), (0.128, -0.004), (0.150, -0.014), (0.1525, -0.0175), (0.149, -0.019), (0.126, -0.010), (0.100, -0.004), (0.094, 0.012), (0.088, 0.045), (0.060, 0.092), (0.0, 0.106)], 90), helm, 72, c, M, squash=sq)]
    chin = tree(man.fine); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); Q = np.column_stack([np.cos(a) * 0.1015 * sq[0], np.sin(a) * 0.1015 * sq[1], np.full(72, 0.024)]) @ M.T + c; L.append(strap(Q, (Q - c) * [1, 1, 0.15], 0.030, 0.005, band, closed=True))
    for s in (-1, 1): L.append(ribbon(chin, [(s * 0.6, -0.070, 1.600), (s * 0.6, -0.082, 1.545), (s * 0.6, -0.100, 1.490)], (-s, 0, 0), 0.013, 0.004, belt, n=30))
    clean(L); return L
def h_sniperrifle():
    """A long modern rifle in a folding frame, with a silencer, legs in front and a big telescope; 1.28 m long."""
    dk, tan, st, lens = metal('black', '#2b2d31', wear=0.65), stuff('polymer', '#8b7d5c', mottle=0.10, wear=0.5, light='#c2b48e', dirt=0.5, bump=0.12, scale=30.0), metal('gunsteel', '#4c5056'), stuff('lens', '#122036', bump=0, wear=0); L = []
    L += [loft([(-0.20, -0.004, 0.030, 0.019), (-0.17, -0.004, 0.034, 0.022), (0.02, -0.004, 0.034, 0.023), (0.10, 0.0, 0.028, 0.022), (0.34, 0.003, 0.023, 0.020), (0.36, 0.003, 0.021, 0.018)], tan, power=5), box((0.260, 0.036, 0.040), dk, (-0.075, 0, 0.030), bev=0.2), pipe(np.linspace((0.04, 0, 0.022), (0.56, 0, 0.022), 14), np.linspace(0.0145, 0.0105, 14), st, 8), rod((0.545, 0, 0.022), (0.770, 0, 0.022), 0.0205, dk, 18), rod((0.765, 0, 0.022), (0.772, 0, 0.022), 0.009, lens, 10)]
    for x in np.linspace(0.13, 0.32, 6): L.append(box((0.018, 0.046, 0.007), dk, (x, 0, 0.012), bev=0.2))
    L += [box((0.250, 0.020, 0.026), tan, (-0.325, 0, 0.012), bev=0.25), box((0.200, 0.016, 0.018), dk, (-0.330, 0, -0.050), bev=0.25), box((0.026, 0.030, 0.128), dk, (-0.452, 0, -0.028), bev=0.3), box((0.110, 0.030, 0.026), tan, (-0.335, 0, 0.036), bev=0.35), pipe(np.linspace((-0.165, 0, -0.030), (-0.205, 0, -0.118), 8), [0.018, 0.019, 0.019, 0.0185, 0.019, 0.0195, 0.0195, 0.016], dk, 12, flat=0.75), box((0.062, 0.026, 0.092), dk, (-0.055, 0, -0.072), np.array(Matrix.Rotation(0.12, 3, 'Y')), 0.18), pipe(curve([(-0.150, 0, -0.038), (-0.128, 0, -0.060), (-0.098, 0, -0.058), (-0.088, 0, -0.036)], 12), 0.0042, dk, 8)]
    L += [rod((-0.215, 0, 0.088), (0.03, 0, 0.088), 0.0165, dk, 18), pipe(np.linspace((0.025, 0, 0.088), (0.135, 0, 0.088), 5), [0.0165, 0.024, 0.0275, 0.0275, 0.0275], dk, 20), pipe(np.linspace((-0.285, 0, 0.088), (-0.210, 0, 0.088), 5), [0.0215, 0.0215, 0.0215, 0.020, 0.0165], dk, 18), rod((0.133, 0, 0.088), (0.138, 0, 0.088), 0.0235, lens, 18), rod((-0.289, 0, 0.088), (-0.284, 0, 0.088), 0.0175, lens, 16), rod((-0.085, 0, 0.088), (-0.085, 0, 0.122), 0.0125, dk, 14), rod((-0.085, 0, 0.088), (-0.085, -0.034, 0.088), 0.0115, dk, 14)] + [box((0.026, 0.026, 0.050), dk, (x, 0, 0.066)) for x in (-0.165, -0.01)]
    for s in (-1, 1): L += [rod((0.335, s * 0.016, -0.010), (0.130, s * 0.030, -0.040), 0.0068, dk, 10), ball((0.012, 0.008, 0.010), dk, (0.125, s * 0.031, -0.041))]
    return L
def h_sniper():
    """The Sniper of the Modern Age: a wide smock in patches of the player's colour, strips of torn cloth over shoulders, back and hat, knee pads, a rig with magazines, and a painted face."""
    man = Man(BUNDLE); team, brim = camo('team-smock', [TEAM, '#1d3f8f', '#5c86df'], 10.0), camo('team-hat', [TEAM, '#1d3f8f', '#5c86df'], 14.0); dr = camo('trousers', ['#6f6a4a', '#4b4c33', '#94895f'], 10.0, mud=0.4); olive, dark, boot, pad, strapm = cloth('olive', '#5d5f3f', light='#8b8c66', scale=20.0), cloth('dark', '#33352c', light='#686a58', scale=20.0), leather('boot', '#5a4a34', light='#9a8562', mud=0.5), stuff('pad', '#2e302c', mottle=0.12, wear=0.7, light='#7d7d70', dirt=0.4, bump=0.1), cloth('strap', '#4c4d38', light='#7a7b5e'); steel = metal('steel', '#6e7276')
    tr = trousers(man, dr, wide=0.024, roomy=0.17); co_ = coat(man, team, [tr], hem=0.700, flare=0.20, wide=0.015, roomy=0.08); B = boots(man, boot, leather('sole', '#17130e'), high=0.20); L = [tr, co_, *B, *laces(B, dark, (0.075, 0.185), 7), *bare(man, tone='#a77f58', beard=0.6), gloves(man, dark)]; T = torso(man, co_); TA = tree(co_)
    for s in (-1, 1):
        leg = tree(man.cut(lambda C, s=s: (C[:, 0] * s > 0) & (np.abs(C[:, 2] - 0.49) < 0.16), 'leg', tr)); x = s * 0.128; L.append(patch(leg, (s * 0.226, -0.5, 0.480), (-s * 0.22, 1, 0), 0.118, 0.165, pad, lift=0.004, bulge=0.016, thick=0.010, n=16, round_=0.7, ease=4)); L += [girdle(leg, (x, 0.0, z), (0, 0, 1), 0.020, 0.005, strapm, 0.002, 60)[0] for z in (0.445, 0.530)]
        L += pocket(T, s * 0.095, 0.840, 0.115, 0.125, team); L += pocket(tree(tr), s * 0.62, 0.690, 0.110, 0.130, dr, y=-0.02, d=(-s, 0, 0))
    L.append(ribbon(T, [(0.010, -0.5, 1.40), (0.010, -0.5, 0.715)], (0, 1, 0), 0.034, 0.004, team, n=60))
    # what he wears over the smock: a rig with magazines, a belt, a small pack with a radio
    L += braces(T, 1.150, 0.088, 0.070, 0.046, strapm, lift=0.007, thick=0.009)
    b, P, N, _ = girdle(T, (0, -0.015, 1.150), (0, 0.04, 1), 0.105, 0.009, olive, lift=0.004); L.append(b)
    for a in (-0.72, -0.24, 0.24, 0.72): i = int(np.argmin(np.abs(np.arctan2(P[:, 0], -P[:, 1] - 0.015) - a))); L += bag(P[i] + unit(N[i]) * 0.020, N[i] * [1, 1, 0], (0.060, 0.108, 0.036), olive, strapm, None, cover=0.42)
    b, P, N, _ = girdle(T, (0, -0.015, 1.020), (0, 0.06, 1), 0.044, 0.009, dark, lift=0.005); L += [b, buckle(P, N, (0, -0.2, 1.020), pad, (0.056, 0.014, 0.040))]; L += bag((0.150, 0.095, 0.985), (0.9, 0.8, 0), (0.105, 0.120, 0.060), olive, olive, None); L += bag((-0.150, 0.085, 0.990), (-0.9, 0.8, 0), (0.090, 0.100, 0.055), olive, olive, None)
    L += [box((0.250, 0.310, 0.110), olive, (0, 0.175, 1.215), frame((0, 1, 0.03)), 0.30, 4), box((0.190, 0.140, 0.055), olive, (0, 0.238, 1.150), frame((0, 1, 0.03)), 0.35, 3), box((0.256, 0.070, 0.116), strapm, (0, 0.176, 1.350), frame((0, 1, 0.03)), 0.35, 3), rod((0.105, 0.190, 1.34), (0.122, 0.205, 1.62), 0.0042, dark, 8), pipe(np.linspace((-0.150, 0.180, 1.040), (0.150, 0.180, 1.040), 20), 0.045, dr, 20)]
    # the scarf, the hat, and strips of cloth that blur his outline
    n0 = tree(man.cut(lambda C: (C[:, 2] > 1.30) & (C[:, 2] < 1.52) & (np.abs(C[:, 0]) < 0.17), 'n0'), co_)
    L += wrap(n0, ((1.468, 0.28, 0.019), (1.450, 0.44, 0.022), (1.438, 0.60, 0.016)), olive, seed=5)
    c, M = tilted((0, -0.040, 1.613), 2); sq = (0.95, 1.10); hat = lathe(smoothed([(0.0, 0.096), (0.050, 0.0955), (0.078, 0.091), (0.088, 0.080), (0.0925, 0.050), (0.0955, 0.014), (0.104, 0.006), (0.130, -0.002), (0.152, -0.012), (0.1535, -0.015), (0.150, -0.016), (0.128, -0.008), (0.100, 0.000), (0.091, 0.010), (0.087, 0.048), (0.080, 0.076), (0.0, 0.088)], 80), brim, 72, squash=sq); V = co(hat.data); a = np.arctan2(V[:, 1], V[:, 0]); q = np.hypot(V[:, 0], V[:, 1]); V[:, 2] += ss(0.10, 0.155, q) * (0.014 * np.cos(2 * a + 0.4) + 0.008 * np.sin(3 * a + 1.1) - 0.004); V[:, 2] += (q < 0.08) * 0.004 * np.sin(V[:, 0] * 70) * np.cos(V[:, 1] * 55); put(hat.data, V @ M.T + c); L.append(hat); a = np.linspace(0, 2 * np.pi, 72, endpoint=False); Q = np.column_stack([np.cos(a) * 0.0962 * sq[0], np.sin(a) * 0.0962 * sq[1], np.full(72, 0.024)]) @ M.T + c; L.append(strap(Q, (Q - c) * [1, 1, 0.15], 0.018, 0.005, strapm, closed=True))
    straw, leaf, blue = stuff('straw', '#9a8c58', mottle=0.3, wear=0.4, dirt=0.5, bump=0.3, scale=50.0), stuff('leaf', '#4e5a2e', mottle=0.3, wear=0.4, dirt=0.5, bump=0.3, scale=50.0), cloth('team-strip', TEAM); g = np.random.default_rng(3); H = tree(hat)
    for m, n_, r_ in ((leaf, 95, 0.0042), (straw, 60, 0.0036), (blue, 70, 0.0052)):
        Rt, Dr = [], []
        while len(Rt) < n_:
            x, y = g.uniform(-0.21, 0.21), g.uniform(-0.10, 0.12); p, nn = onto(TA, (x, y, 1.8), (0, 0, -1))
            if p is None or p[2] < 1.24 or abs(x) < 0.075: continue
            Rt.append(p + nn * 0.004); Dr.append(np.array([np.sign(x) * 0.5, 0.3 * np.sign(y), 0]) + nn * 0.5)
        L.append(tuft(Rt, Dr, 0.085, r_, m, 5, 6, curl=0.5, drop=0.85, spread=0.35)); t = g.uniform(0, 2 * np.pi, n_ // 3); L.append(tuft([c + M @ [math.cos(u) * 0.099, math.sin(u) * 0.112, 0.024] for u in t], [(math.cos(u), math.sin(u), 0.35) for u in t], 0.058, r_ * 0.9, m, 5, 6, curl=0.5, drop=0.9, spread=0.35))
    clean(L); return L
def h_railgun():
    """The rifle of the Space Age: two long rails with rings that glow between them; 1.40 m long."""
    wh, dk, st, gl = stuff('shell', '#b9bfc6', metal=0.2, mottle=0.06, wear=0.55, light='#eef1f4', dirt=0.55, bump=0.05), metal('black', '#25282e', wear=0.6), metal('rail', '#7a828c'), glow('coil', '#5fd0ff'); L = []
    L += [loft([(-0.30, 0.004, 0.030, 0.020), (-0.26, 0.006, 0.050, 0.030), (-0.06, 0.008, 0.056, 0.034), (0.06, 0.010, 0.050, 0.032), (0.12, 0.012, 0.034, 0.026)], wh, power=5), box((0.20, 0.072, 0.030), dk, (-0.10, 0, 0.012), bev=0.25), box((0.130, 0.076, 0.012), gl, (-0.10, 0, 0.012), bev=0.3)]
    for z in (0.034, -0.012): L += [box((0.700, 0.020, 0.018), st, (0.42, 0, z), bev=0.2), box((0.050, 0.026, 0.024), dk, (0.765, 0, z), bev=0.25)]
    for i, x in enumerate(np.linspace(0.16, 0.70, 7)): L += [box((0.030, 0.034, 0.080), dk, (x, 0, 0.011), bev=0.22), box((0.012, 0.037, 0.040), gl, (x, 0, 0.011), bev=0.3)]
    L += [box((0.560, 0.008, 0.010), gl, (0.43, 0, 0.011), bev=0.3), box((0.190, 0.026, 0.036), dk, (-0.375, 0, 0.004), bev=0.3), box((0.036, 0.036, 0.130), wh, (-0.478, 0, -0.022), bev=0.3), box((0.120, 0.020, 0.018), dk, (-0.400, 0, -0.062), np.array(Matrix.Rotation(0.16, 3, 'Y')), 0.3), pipe(np.linspace((-0.185, 0, -0.030), (-0.225, 0, -0.122), 6), [0.019, 0.020, 0.019, 0.020, 0.020, 0.016], dk, 12, flat=0.75), box((0.090, 0.034, 0.060), dk, (0.000, 0, -0.062), bev=0.25), pipe(curve([(-0.170, 0, -0.040), (-0.148, 0, -0.064), (-0.112, 0, -0.062), (-0.100, 0, -0.040)], 12), 0.0045, dk, 8)]
    L += [box((0.190, 0.034, 0.040), dk, (-0.110, 0, 0.096), bev=0.3), box((0.040, 0.026, 0.040), dk, (-0.110, 0, 0.070)), rod((-0.017, 0, 0.096), (-0.008, 0, 0.096), 0.0145, gl, 16), rod((-0.212, 0, 0.096), (-0.203, 0, 0.096), 0.0135, gl, 16), rod((0.14, 0, -0.030), (0.30, 0, -0.030), 0.012, wh, 12)]
    return L
def h_rail():
    """The Rail Gunner of the Space Age: hard plates in the player's colour with pale rims over a dark ribbed suit, a closed helmet with one bright slit and a sensor over the shooting eye, a large shield on the shoulder that leads, a pack with cells that glow and a hose to the weapon hand."""
    man = Man(BUNDLE); team, suit, dk, grey, gl, stripe = stuff('team-plate', TEAM, metal=0.10, mottle=0.06, wear=0.60, light='#a9c2f2', dirt=0.7, bump=0.04), cloth('suit', '#2b2f37', light='#555b67', scale=30.0, grain=(420.0, 1.0)), metal('black', '#1f2227', wear=0.5), stuff('greyplate', '#8f979f', metal=0.25, mottle=0.08, wear=0.7, light='#e3e8ee', dirt=0.7, bump=0.05), glow('cell', '#5fd0ff'), stuff('pale', '#d9dde0', metal=0.05, mottle=0.06, wear=0.4, dirt=0.6, bump=0.04)
    body = garment(man, lambda C: C[:, 2] < 1.47, lambda V: 0.007 + 0.0 * V[:, 2], 'suit', plain=5, sub=1); V = co(body.data); put(body.data, V + normals(body.data) * (0.0032 * np.sin(V[:, 2] * 420) * ((np.abs(V[:, 2] - 1.12) < 0.07) | (np.abs(V[:, 2] - 0.50) < 0.09) | ((man.arm(V) > 0.5) & (np.abs(V[:, 2] - 1.12) < 0.06))))[:, None]); body.data.materials.append(suit); L = [body]; notarm = lambda C: man.arm(C) < 0.5
    def P_(*a, **k): q = plate(man, *a, **k); L.extend(q if isinstance(q, list) else [q]); return q
    def lines(T, runs, d, w=0.005, mat=dk, lift=0.0):      # joints between the plates
        for r_ in runs: L.append(ribbon(T, r_, d, w, 0.003, mat, lift=lift, n=24, ease=2))
    def bolts(T, spots, d, r_=0.0055, mat=grey):
        for c in spots:
            p, n = onto(T, c, d)
            if p is not None: L.append(ball((r_, r_, r_ * 0.6), mat, p, frame(n), 10))
    # chest, back and belly
    front = P_(lambda C: notarm(C) & (C[:, 2] > 1.10) & (C[:, 2] < 1.46) & (C[:, 1] < 0.05), [((0, 0, 1.175), (0, -0.25, -1)), ((0, -0.05, 1.428), (0, -0.45, 1)), ((0, 0.002, 0), (0, 1, 0)), ((0.147, 0, 1.30), (1, 0, 0.45)), ((-0.147, 0, 1.30), (-1, 0, 0.45))], lambda V: 0.030 + 0.016 * ss(1.2, 1.32, V[:, 2]) * ss(0.12, 0.03, np.abs(V[:, 0])), team, plain=60, thick=0.016, bev=0.006, trim=stripe)
    P_(lambda C: notarm(C) & (C[:, 2] > 1.10) & (C[:, 2] < 1.46) & (C[:, 1] > -0.05), [((0, 0, 1.175), (0, 0.2, -1)), ((0, 0.03, 1.425), (0, 0.4, 1)), ((0, 0.012, 0), (0, -1, 0)), ((0.147, 0, 1.30), (1, 0, 0.45)), ((-0.147, 0, 1.30), (-1, 0, 0.45))], 0.030, team, plain=60, thick=0.016, bev=0.006, trim=stripe)
    for z0, z1 in ((1.128, 1.162), (1.088, 1.120), (1.048, 1.080)): P_(lambda C: notarm(C) & (C[:, 2] > 1.02) & (C[:, 2] < 1.19), [((0, 0, z0), (0, 0, -1)), ((0, 0, z1), (0, 0, 1))], 0.021, grey, plain=50, thick=0.010, bev=0.004)
    P_(lambda C: notarm(C) & (C[:, 2] > 0.93) & (C[:, 2] < 1.09), [((0, 0, 0.985), (0, 0, -1)), ((0, 0, 1.038), (0, 0, 1))], 0.026, dk, plain=50, thick=0.014, bev=0.005); L.append(box((0.062, 0.022, 0.048), stripe, (0, -0.172, 1.010), bev=0.3))
    Tc = tree(*front); lines(Tc, [[(0, -0.6, 1.41), (0, -0.6, 1.30)], [(-0.10, -0.6, 1.215), (-0.045, -0.6, 1.285), (0.045, -0.6, 1.285), (0.10, -0.6, 1.215)]], (0, 1, 0)); bolts(Tc, [(x, -0.6, z) for x in (-0.115, 0.115) for z in (1.37, 1.27)] + [(x, -0.6, 1.20) for x in (-0.055, 0.055)], (0, 1, 0))
    L += [patch(Tc, (0.075, -0.6, 1.335), (0, 1, 0), 0.044, 0.012, gl, lift=0.001, thick=0.004, n=6, round_=0.1), patch(Tc, (0, -0.6, 1.240), (0, 1, 0), 0.070, 0.040, dk, lift=0.001, bulge=0.004, thick=0.008, n=10, round_=0.3), patch(Tc, (0, -0.6, 1.240), (0, 1, 0), 0.044, 0.016, gl, lift=0.012, thick=0.003, n=8, round_=0.3)]
    for s in (-1, 1):
        side = lambda C, s=s: C[:, 0] * s > 0.0
        th = P_(lambda C: side(C) & notarm(C) & (C[:, 2] > 0.56) & (C[:, 2] < 1.0), [((0, 0, 0.925), (s * -0.35, 0, 1)), ((0, 0, 0.625), (0, 0.25, -1)), ((s * 0.070, 0, 0), (-s, 0, 0)), ((0, 0.052, 0), (0, 1, 0))], 0.026, team, plain=40, thick=0.013, bev=0.006, trim=stripe); Tt = tree(*th); lines(Tt, [[(s * 0.09, -0.6, 0.72), (s * 0.20, -0.6, 0.76)]], (0, 1, 0)); L.append(pod((0.022, 0.050, 0.060), dk, (s * 0.214, 0.010, 0.800), square=0.5, seg=20))
        sh = P_(lambda C: side(C) & notarm(C) & (C[:, 2] > 0.10) & (C[:, 2] < 0.50), [((0, 0, 0.418), (0, 0.3, 1)), ((0, 0, 0.135), (0, 0, -1)), ((0, 0.058, 0), (0, 1, 0))], lambda V: 0.024 + 0.012 * ss(0.30, 0.16, V[:, 2]), team, plain=30, thick=0.012, bev=0.006, trim=stripe); q = co(sh[0].data); m = q[:, 0].mean(); lines(tree(*sh), [[(m, -0.6, 0.39), (m, -0.6, 0.16)]], (0, 1, 0), 0.010, stripe)
        P_(lambda C: side(C) & notarm(C) & (np.abs(C[:, 2] - 0.485) < 0.11), [((0, 0, 0.560), (0, 0.35, 1)), ((0, 0, 0.436), (0, 0.35, -1)), ((0, -0.010, 0), (0, 1, 0))], lambda V: 0.034 + 0.012 * ss(0.05, 0.0, np.abs(V[:, 2] - 0.49)), grey, plain=30, thick=0.012, bev=0.005)
        e, w = np.array([s * 0.270, 0.0, 1.120]), np.array([s * 0.360, -0.060, 0.900]); ax = unit(w - e); fa = P_(lambda C: side(C) & (man.arm(C) > 0.5) & (C[:, 2] < 1.18) & (C[:, 2] > 0.86), [(e + (w - e) * 0.18, -ax), (e + (w - e) * 0.93, ax)], 0.019, team, plain=20, thick=0.011, bev=0.005, trim=stripe); el = tree(man.cut(lambda C: side(C) & (man.arm(C) > 0.5) & (C[:, 2] < 1.20) & (C[:, 2] > 1.02), 'el')); L.append(patch(el, (s * 0.60, 0.12, 1.13), (-s, -0.25, -0.05), 0.075, 0.085, grey, lift=0.012, bulge=0.012, thick=0.010, n=12, round_=0.8, ease=3))
        a = np.array([s * 0.190, 0.0, 1.345]); R = frame((s * 0.80, -0.04, 0.60)); lead = s > 0; k = 1.22 if lead else 1.0      # the shoulder that leads carries the larger shield
        for grow, down, m_ in ((1.0, 0.0, team), (1.055, -0.010, stripe)): L.append(lathe(smoothed([(0.0, 0.052), (0.034, 0.050), (0.062, 0.040), (0.080, 0.020), (0.088, -0.008), (0.090, -0.036), (0.084, -0.038), (0.078, -0.010), (0.0, 0.034)], 40), m_, 44, a + R @ [0, 0.004 if lead else 0, 0.026 + down], R @ np.diag([1.0, 1.0, 1.0]), squash=(1.14 * k * grow, 0.95 * k * grow)))
        Ts = tree(L[-2]); lines(Ts, [[a + R @ [-0.06 * k, 0.018, 0.3], a + R @ [0.06 * k, 0.018, 0.3]]], tuple(-R[:, 2]), 0.013, stripe, 0.0015); bolts(Ts, [a + R @ [x * k, -0.030, 0.3] for x in (-0.045, 0.045)], tuple(-R[:, 2]), 0.007)
    B = boots(man, dk, stuff('sole', '#111317', bump=0), high=0.17); L += B; L.append(gloves(man, dk, 0.006)); Tb = tree(B[0], *[o for o in B[1:] if o.name.startswith('ball')]); Vb = co(B[0].data)
    for s in (-1, 1): q = Vb[(Vb[:, 0] * s > 0) & (Vb[:, 2] < 0.05)]; tip, heel = q[q[:, 1].argmin()], q[q[:, 1].argmax()]; d = unit((tip - heel) * [1, 1, 0]); L.append(patch(Tb, tip - d * 0.062 + [0, 0, 0.5], (0, 0, -1), 0.076, 0.105, grey, up=tuple(d), lift=0.003, bulge=0.010, thick=0.010, n=16, round_=0.6, ease=4))
    # helmet: a shell flattened at the sides, a jaw with two filters, one slit, the sensor
    c = np.array([0, -0.036, 1.578]); shell = pod((0.098, 0.128, 0.122), team, c, square=0.80, seg=56); jaw = pod((0.070, 0.074, 0.058), grey, (0, -0.092, 1.502), square=0.62, seg=40); L += [shell, jaw]; Th = tree(shell, jaw); L += [patch(Th, (0, -0.6, 1.580), (0, 1, 0), 0.172, 0.080, dk, lift=0.001, bulge=0.002, thick=0.007, n=26, round_=0.30, ease=2), patch(Th, (0, -0.6, 1.582), (0, 1, 0), 0.146, 0.026, gl, lift=0.010, bulge=0.001, thick=0.003, n=22, round_=0.25)]
    L += [ribbon(Th, [(0, -0.128, 1.9), (0, -0.03, 1.9), (0, 0.075, 1.9)], (0, 0, -1), 0.044, 0.012, stripe, n=30), rod((-0.066, -0.190, 1.606), (-0.066, -0.110, 1.606), 0.023, dk, 20), rod((-0.066, -0.194, 1.606), (-0.066, -0.189, 1.606), 0.0155, gl, 18), box((0.024, 0.100, 0.036), dk, (-0.098, -0.075, 1.606), bev=0.3)]
    for s in (-1, 1): L += [rod((s * 0.050, -0.150, 1.488), (s * 0.066, -0.176, 1.480), 0.019, dk, 18), rod((s * 0.066, -0.176, 1.480), (s * 0.068, -0.179, 1.479), 0.013, grey, 14), lathe([(0.0, 0.016), (0.026, 0.014), (0.032, 0.004), (0.032, -0.010), (0.0, -0.010)], grey, 24, (s * 0.098, -0.026, 1.570), frame((s, 0, 0)))]
    lines(Th, [[(s * 0.055, -0.115, 1.9), (s * 0.055, 0.06, 1.9)] for s in (-1, 1)], (0, 0, -1), 0.004); L.append(rod((0.108, 0.0, 1.585), (0.112, 0.022, 1.735), 0.0042, dk, 8))
    n0 = tree(man.cut(lambda C: (C[:, 2] > 1.36) & (C[:, 2] < 1.52) & (np.abs(C[:, 0]) < 0.14), 'n0')); L += [girdle(n0, (0, -0.045, z), (0, -0.30, 1), 0.024, 0.018, m_, lift=l_)[0] for z, m_, l_ in ((1.452, dk, 0.006), (1.430, grey, 0.012))]
    # the pack with its cells, and the hose to the hand that shoots
    F = frame((0, 1, 0.05)); L += [box((0.240, 0.310, 0.095), grey, (0, 0.160, 1.250), F, 0.28, 4), box((0.250, 0.060, 0.105), dk, (0, 0.160, 1.255), F, 0.25, 3), box((0.150, 0.070, 0.110), stripe, (0, 0.166, 1.385), F, 0.3, 3), box((0.200, 0.060, 0.070), dk, (0, 0.165, 1.080), F, 0.3, 3)]
    for s in (-1, 1): L += [rod((s * 0.066, 0.212, 1.135), (s * 0.066, 0.217, 1.345), 0.031, dk, 20), rod((s * 0.066, 0.214, 1.180), (s * 0.066, 0.216, 1.300), 0.0335, gl, 20)] + [rod((s * 0.066, 0.214, z), (s * 0.066, 0.2145, z + 0.007), 0.036, dk, 20) for z in (1.216, 1.256)]
    L.append(pipe(curve([(-0.110, 0.170, 1.110), (-0.215, 0.135, 1.080), (-0.300, 0.060, 1.085), (-0.330, 0.012, 1.010), (-0.352, -0.020, 0.950)], 40), 0.0105 + 0.0016 * np.sin(np.arange(40) * 1.9), dk, 10)); L += bag((0.150, 0.110, 0.965), (0.8, 0.8, 0), (0.090, 0.100, 0.050), dk, grey, None, cover=0.40)
    clean(L); return L

VIEW = [((0, -3, 1.2), (0, 0, 0.87), 1.95), ((-2.2, -2.2, 1.7), (0, 0, 0.87), 1.95), ((2.0, 2.4, 1.7), (0, 0, 0.87), 1.95), ((-1.2, -2.6, 1.8), (0, -0.02, 1.52), 0.50)]; GUNVIEW = [((0, -3, 0.9), (0.12, 0, 0.8), 1.4), ((0.8, 2, 1.8), (0.12, 0, 0.8), 1.4)]
ARMS = {'h_longrifle', 'h_scoped', 'h_sniperrifle', 'h_railgun'}
def core(man, L):
    """A closed body just under the skin, for those who show much of it: castbake.py makes its light body from what has an inside, and bare skin is only a sheet."""
    from mathutils.kdtree import KDTree
    bpy.context.view_layer.update(); P = np.concatenate([co(o.data) for o in L if o and 'Col' in o.data.color_attributes]); k = KDTree(len(P)); [k.insert(p, i) for i, p in enumerate(P.tolist())]; k.balance(); o = bpy.data.objects.new('core', man.body); sc.collection.objects.link(o); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free(); V, N = co(o.data), normals(o.data); far = np.array([k.find(p)[2] for p in V.tolist()]); put(o.data, V - N * np.where(far < 0.012, 0.0016, 0.0080)[:, None]); o.data.materials.append(stuff('core', '#9a6a4c')); return o
def run(table):
    import time
    for n in NAMES:
        t = time.time(); L = table[n](); gun_ = n in ARMS or table.get('LOOSE') and n in table['LOOSE']
        if gun_: clean(L)
        elif Man.last and table.get('CORE') and n in table['CORE']: L.append(core(Man.last, L))
        o = master(L, n, OUT); gun_ and o.data.transform(Matrix.Translation((0, 0, 0.8))); photograph(f'{PICS}/{n}', GUNVIEW if gun_ else VIEW, (1400, 700) if gun_ else (720, 1040)); bpy.data.objects.remove(o); MATS.clear(); print('MADE', n, round(time.time() - t, 1), 's', flush=True)
if __name__ == '__main__': run(globals())
