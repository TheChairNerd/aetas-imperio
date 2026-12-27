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
def hair(man, col, low=lambda x, y: 1.57, moustache=True, whiskers=True):
    """Short hair as a rough cap of its own, with loose ends; brows, moustache and whiskers as locks."""
    m = stuff('hair', col, mottle=0.35, wear=0.5, dirt=0.7, bump=0.6, scale=60.0, streak=(1.0, 1.0, 0.18)); T = man.headtree = getattr(man, 'headtree', None) or tree(man.cut(lambda C: (C[:, 2] > 1.42) & (np.abs(C[:, 0]) < 0.105), 'h0', man.fine)); L = []
    c = man.cut(lambda C: (C[:, 2] > np.array([low(abs(a), b) for a, b in C[:, :2]])) & (C[:, 2] < 1.608) & (C[:, 1] > np.where(C[:, 2] > 1.612, -0.128, -0.062)) & ((C[:, 2] > 1.59) | (np.abs(C[:, 0]) < 0.082)), 'hair', man.fine); V, N = co(c.data), normals(c.data); w = 0.0035 + 0.0016 * np.sin(V[:, 0] * 330 + 5 * np.sin(V[:, 2] * 60)) * np.sin(V[:, 1] * 310); put(c.data, blur(c.data, V + N * w[:, None], 0.5, 1)); thicken(c, 0.004, 0); c.data.materials.append(m); L.append(c)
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

VIEW = [((0, -3, 1.2), (0, 0, 0.87), 1.95), ((-2.2, -2.2, 1.7), (0, 0, 0.87), 1.95), ((2.0, 2.4, 1.7), (0, 0, 0.87), 1.95), ((-1.2, -2.6, 1.8), (0, -0.02, 1.52), 0.50)]; GUNVIEW = [((0, -3, 0.9), (0.12, 0, 0.8), 1.4), ((0.8, 2, 1.8), (0.12, 0, 0.8), 1.4)]
if __name__ == '__main__':
    import time
    for n in NAMES:
        t = time.time(); L = globals()[n]()
        if n == 'h_longrifle': clean(L)
        o = master(L, n, OUT); n == 'h_longrifle' and o.data.transform(Matrix.Translation((0, 0, 0.8))); photograph(f'{PICS}/{n}', GUNVIEW if n == 'h_longrifle' else VIEW, (1400, 700) if n == 'h_longrifle' else (720, 1040)); bpy.data.objects.remove(o); print('MADE', n, round(time.time() - t, 1), 's', flush=True)
