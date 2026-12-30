"""What wardrobe.py lacks for the older ages and for the healers: mail, scales, quilting, fur, cloaks, hoods, beards, plate armour, bare arms. Used by wardrobe_old.py and wardrobe_care.py."""
from wardrobe import *

# ── surfaces with a pattern ────────────────────────────────────────────────────────────────
def pattern(name, col, kind, gu=0.020, gv=0.020, dark=0.28, bump=0.8, other=None, **k):
    """rings (mail), scale, lamella (upright plates laced in rows), check (cloth woven in two colours), stripe. gu, gv: how wide and how high one piece is, in metres.
    Sideways it runs along x or y, whichever way the cloth faces, so that nothing is stretched."""
    if name in MATS: return MATS[name]
    m = stuff(name, col, **k); t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; out = b.inputs['Base Color'].links[0].from_socket; geo = N.new('ShaderNodeNewGeometry')
    def ma(op, a, b_=None, c=None):
        n = N.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b_, c)):
            if v is None: continue
            if hasattr(v, 'links'): L.new(v, n.inputs[i])
            else: n.inputs[i].default_value = v
        return n.outputs[0]
    p, q = N.new('ShaderNodeSeparateXYZ'), N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], p.inputs[0]); L.new(geo.outputs['True Normal'], q.inputs[0])
    sg = ma('SUBTRACT', 1.0, ma('MULTIPLY', 2.0, ma('GREATER_THAN', ma('MULTIPLY', q.outputs[0], q.outputs[1]), 0.0))); s = ma('ADD', p.outputs[0], ma('MULTIPLY', p.outputs[1], sg)); v = ma('DIVIDE', p.outputs[2], gv); u = ma('DIVIDE', s, gu); fr = lambda a: ma('SUBTRACT', a, ma('FLOOR', a)); row = ma('MODULO', ma('ABSOLUTE', ma('FLOOR', v)), 2.0)
    step = lambda a, lo, hi: (lambda r: ([r.inputs[i].__setattr__('default_value', w) for i, w in ((1, lo), (2, hi))], setattr(r, 'interpolation_type', 'SMOOTHSTEP'), L.new(a, r.inputs[0]), r.outputs[0])[-1])(N.new('ShaderNodeMapRange'))
    if kind == 'rings': fu = ma('SUBTRACT', fr(ma('ADD', u, ma('MULTIPLY', row, 0.5))), 0.5); fv = ma('SUBTRACT', fr(v), 0.5); r = ma('SQRT', ma('ADD', ma('MULTIPLY', fu, fu), ma('MULTIPLY', fv, fv))); h = step(ma('ABSOLUTE', ma('SUBTRACT', r, 0.34)), 0.20, 0.06)
    elif kind == 'scale': fu = ma('SUBTRACT', fr(ma('ADD', u, ma('MULTIPLY', row, 0.5))), 0.5); w = ma('ADD', fr(v), ma('MULTIPLY', ma('MULTIPLY', fu, fu), -1.7)); h = ma('MULTIPLY', step(w, -0.42, -0.20), step(w, 1.05, 0.10))
    elif kind == 'lamella': h = ma('MULTIPLY', step(ma('ABSOLUTE', ma('SUBTRACT', fr(u), 0.5)), 0.49, 0.34), step(ma('ABSOLUTE', ma('SUBTRACT', fr(v), 0.5)), 0.49, 0.40))
    elif kind == 'check': h = ma('MULTIPLY', ma('ADD', ma('GREATER_THAN', fr(u), 0.62), ma('GREATER_THAN', fr(v), 0.62)), 0.5)
    else: h = ma('GREATER_THAN', fr(u), 0.5)
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(h, x.inputs[0]); low = np.array(hexa(other)) if other else None
    if other: L.new(out, x.inputs[6]); x.inputs[7].default_value = (*low, 1)
    else:
        d = N.new('ShaderNodeMix'); d.data_type = 'RGBA'; d.inputs[0].default_value = 1 - dark; L.new(out, d.inputs[6]); d.inputs[7].default_value = (0.004, 0.004, 0.005, 1); L.new(d.outputs[2], x.inputs[6]); L.new(out, x.inputs[7])
    L.new(x.outputs[2], b.inputs['Base Color'])
    if bump and not other: bn = N.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = bump; bn.inputs['Distance'].default_value = 0.006; L.new(h, bn.inputs['Height']); L.new(bn.outputs[0], b.inputs['Normal'])
    return m
def mail(name='mail', col='#7d838b', g=0.019, **k): return pattern(name, col, 'rings', g, g * 0.86, dark=0.22, **{**dict(metal=0.75, mottle=0.14, wear=0.35, dirt=0.4, bump=0.8, scale=20.0), **k})
def scaled(name='scales', col='#8f959d', gu=0.040, gv=0.034, **k): return pattern(name, col, 'scale', gu, gv, dark=0.30, **{**dict(metal=0.8, mottle=0.16, wear=0.4, dirt=0.4, bump=0.9, scale=24.0), **k})
def steelplate(name='plate', col='#9aa1a9', **k): return metal(name, col, **{**dict(mottle=0.10, wear=0.75, light='#e6ebf0', dirt=0.7), **k})
def furry(name, col, **k): return stuff(name, col, **{**dict(mottle=0.45, wear=0.7, dirt=0.75, bump=0.5, scale=55.0), **k})

# ── cloth that is more than plain ──────────────────────────────────────────────────────────
ARM = lambda s: (np.array([s * 0.190, 0.0, 1.345]), np.array([s * 0.270, 0.0, 1.120]), np.array([s * 0.360, -0.060, 0.900]))      # shoulder, elbow, wrist
def armtree(man, src, s, name='a0'): return tree(man.cut(lambda C: (man.arm(C) > 0.5) & (C[:, 0] * s > 0), name, src))      # one arm alone: a ring laid round it must not meet the body
SHIN = lambda s, z: (s * float(np.interp(z, [0.12, 0.175, 0.235, 0.30, 0.40], [0.170, 0.170, 0.161, 0.159, 0.149])), float(np.interp(z, [0.12, 0.175, 0.235, 0.30, 0.40], [0.058, 0.060, 0.049, 0.048, 0.034])), z)      # the middle of the shin
def quilt(man, o, gap=0.036, deep=0.006):
    """Upright padded channels; along the sleeves on the arms."""
    V, N = co(o.data), normals(o.data); a = man.arm(V) > 0.5; th = np.arctan2(V[:, 0], -(V[:, 1] + 0.012)); n = round(2 * math.pi * 0.165 / gap); f = np.abs(np.cos(th * n / 2)) ** 0.5
    for s in (-1, 1):
        m = a & (V[:, 0] * s > 0); S_, E, W = ARM(s); ax = unit(W - S_); q = V[m] - S_; q = q - np.outer(q @ ax, ax); u = unit(np.cross(ax, [0, 1.0, 0])); w = np.cross(ax, u); k = max(4, round(2 * math.pi * 0.062 / gap)); f[m] = np.abs(np.cos(np.arctan2(q @ w, q @ u) * k / 2)) ** 0.5
    put(o.data, V + N * (deep * (f - 0.65))[:, None]); return o
def split(o, mats, which):
    """Several paints on one garment: which(middles of the faces) gives the number of the paint."""
    C = np.empty(len(o.data.polygons) * 3, np.float32); o.data.polygons.foreach_get('center', C); o.data.materials.clear(); [o.data.materials.append(m) for m in mats]; o.data.polygons.foreach_set('material_index', np.asarray(which(C.reshape(-1, 3).astype(float)), np.int32)); return o
def skirt(man, mat, others, top=1.065, hem=0.50, flare=0.20, wide=0.012, folds=0, deep=0.010, open_=None):
    """A kilt or a skirt that hangs from the waist: the outline of what is worn there, let down. folds: how many pleats go round; open_: (half angle) left out in front."""
    T = torso(man, man.rough, *others); th = np.linspace(0, 2 * np.pi, 180, endpoint=False); D = np.column_stack([np.sin(th), -np.cos(th), 0 * th]); c = np.array([0, -0.012, 0]); zs = np.linspace(top, hem, max(6, int((top - hem) / 0.012))); R = []; prev = np.zeros(180)
    for z in zs:
        r = np.array([(lambda h: 0.6 - h[3] if h[0] else np.nan)(T.ray_cast(Vector(c + [0, 0, z] + d * 0.6), Vector(-d), 0.6)) for d in D]); ok = ~np.isnan(r); r = np.interp(th, th[ok], r[ok], period=2 * np.pi) if ok.any() else prev; r = np.maximum(r + wide, prev + (top - z > 0.10) * 0.012 * flare)
        for _ in range(8): r = np.maximum(r, (np.roll(r, 3) + np.roll(r, -3)) / 2)
        for _ in range(5): r = (np.roll(r, 1) + 2 * r + np.roll(r, -1)) / 4
        prev = r; k = ss(top - 0.02, top - 0.22, z); R.append(r + (deep * k * np.abs(np.cos(th * folds / 2)) if folds else deep * k * (np.sin(th * 7 + 1) * 0.6 + np.sin(th * 12 + z * 3) * 0.4)))
    V = np.concatenate([c + D * r[:, None] + [0, 0, z] for r, z in zip(R, zs)]); n = 180; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(zs) - 1) for j in range(n) if open_ is None or min(th[j], 2 * np.pi - th[j]) > open_ * (0.35 + 0.65 * i / len(zs))]; o = thing('skirt', V, F, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.reverse_faces(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(o.data); bm.free(); return thicken(o, 0.006, 0)
def cloak(man, mat, others, low=0.26, top=1.435, half=1.32, over_=2.45, flare=0.30, folds=8, deep=0.020, lift=0.016, name='cloak', seed=2):
    """A cloak that lies on the shoulders and hangs down the back, behind the arms. half: how far round it reaches below (from the middle of the back), over_: on the shoulders."""
    T = tree(*[man.cut(lambda C: (C[:, 2] < 1.47) & (np.abs(C[:, 0]) < 0.235) & ((man.arm(C) < 0.5) | (C[:, 2] > 1.20)), 'c0', q) for q in (man.rough, *others)]); g = np.random.default_rng(seed); ph = g.uniform(0, 6, 4); n = 120; t = np.linspace(-1, 1, n); zs = np.concatenate([np.linspace(top, 1.30, 16), np.linspace(1.285, low, int((1.285 - low) / 0.020))]); c = np.array([0, -0.030, 0]); P = []; prev = np.zeros(n)
    for z in zs:
        w = half + (over_ - half) * ss(1.24, 1.40, z); a = t * w; D = np.column_stack([np.sin(a), np.cos(a), 0 * a]); r = np.array([(lambda h: 0.7 - h[3] if h[0] else np.nan)(T.ray_cast(Vector(c + [0, 0, z] + d * 0.7), Vector(-d), 0.7)) for d in D]); ok = ~np.isnan(r); r = np.interp(a, a[ok], r[ok]) if ok.any() else prev; r = np.maximum(r + lift, prev)
        for _ in range(4): r[1:-1] = np.maximum(r[1:-1], (r[:-2] + r[2:]) / 2)
        prev = r + 0.02 * flare * (z < 1.30) * 0.5; k = ss(1.34, 0.95, z); f = np.sin(a * folds + ph[0] + 0.5 * np.sin(z * 5)) * 0.7 + np.sin(a * folds * 1.7 + ph[1] + z * 2) * 0.3; P.append(c + D * (r + deep * k * f)[:, None] + [0, 0, z])
    V = np.concatenate(P); m = len(zs); o = thing(name, V, [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(m - 1) for j in range(n - 1)], mat); V = blur(o.data, co(o.data), 0.35, 2); put(o.data, V); return thicken(o, 0.007, 0)
def hood(man, mat, others=(), up=True, low=1.285, off=0.019, point=0.0, face=(0.058, 1.462, 1.612), wide=0.215):
    """A hood with its mantle over the shoulders; up=False leaves only the mantle and lays the hood in folds on the back. point: length of its tip."""
    src = join([man.cut(lambda C: C[:, 2] > 1.0, 'hs', man.rough)], 'hs'); fw, f0, f1 = face
    front = lambda C: (C[:, 1] < -0.062) & (np.abs(C[:, 0]) < fw + 0.012 * (C[:, 2] < 1.55)) & (C[:, 2] > f0) & (C[:, 2] < f1); keep = (lambda C: (C[:, 2] > low + 0.10 * np.maximum(np.abs(C[:, 0]) - 0.10, 0)) & (np.abs(C[:, 0]) < wide) & ~front(C)) if up else (lambda C: (C[:, 2] > low + 0.10 * np.maximum(np.abs(C[:, 0]) - 0.10, 0)) & (np.abs(C[:, 0]) < wide) & (C[:, 2] < 1.445 + 0.30 * (C[:, 1] + 0.03)))
    o = man.cut(keep, 'hood', src); bpy.data.objects.remove(src); V = blur(o.data, co(o.data), 0.5, 30); put(o.data, V); V = V + normals(o.data) * off; put(o.data, blur(o.data, V, 0.5, 6)); V = co(o.data); T = tree(*others) if others else None
    if T:      # lies on whatever is worn beneath
        for i in np.flatnonzero(V[:, 2] < 1.43):
            p, _, _, d = T.find_nearest(Vector(V[i])); n_ = V[i] - np.array(p); q = np.array([V[i][0], V[i][1] + 0.03, 0.10]); 
            if n_ @ q < 0 or d < 0.008: V[i] = np.array(p) + unit(q) * 0.010
        put(o.data, V); put(o.data, blur(o.data, V, 0.5, 4))
    V = co(o.data)
    if point and up: w = ss(1.60, 1.70, V[:, 2]) * ss(-0.02, 0.05, V[:, 1]); V[:, 1] += w * point; V[:, 2] += w * point * 0.25
    put(o.data, V); solid(o, ('SUBSURF', dict(levels=1))); V, N = co(o.data), normals(o.data); f = np.sin(V[:, 2] * 150 + 5 * np.sin(V[:, 0] * 22) + V[:, 1] * 60) * ss(1.50, 1.43, V[:, 2]) + 0.5 * np.sin(V[:, 1] * 120 + V[:, 2] * 70) * ss(1.50, 1.56, V[:, 2]) * ss(-0.03, 0.03, V[:, 1]); put(o.data, V + N * (0.0032 * f)[:, None]); thicken(o, 0.007, 0); o.data.materials.clear(); o.data.materials.append(mat); L = [o]
    if not up:
        n0 = tree(o); L += wrap(n0, ((1.440, 0.42, 0.020), (1.424, 0.60, 0.020)), mat, seed=9); P = curve([(-0.075, 0.055, 1.410), (-0.040, 0.105, 1.355), (0, 0.120, 1.330), (0.040, 0.105, 1.355), (0.075, 0.055, 1.410)], 30); L.append(pipe(P, 0.030 * np.sin(np.linspace(0.35, math.pi - 0.35, 30)) ** 0.7 * (1 + 0.10 * np.sin(np.arange(30) * 1.9)), mat, 14, flat=0.75))
    return L
def apron(T, mat, z0=0.56, z1=1.30, w=0.30, bib=0.20, waist=1.03, lift=0.004, d=(0, 1, 0), y=-0.6):
    """A bib and a skirt laid on in front (or behind, with d and y the other way)."""
    L = [patch(T, (0, y, (z0 + waist) / 2), d, w, waist - z0, mat, lift=lift, thick=0.006, n=30, round_=0.05, ease=6, name='apron')]
    if bib: L.append(patch(T, (0, y, (waist + z1) / 2 - 0.01), d, bib, z1 - waist + 0.02, mat, lift=lift, thick=0.006, n=24, round_=0.12, ease=4, name='bib'))
    return L
def fur(objs, keep, n, length, r, mat, lie=(0, 0, -1), stand=0.55, seed=4, drop=0.5, curl=0.25):
    """Locks all over a surface, where keep(points) holds."""
    g = np.random.default_rng(seed); P, N = [], []
    for o in objs:
        me = o.data; me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3); V = co(me); A, B, C = V[t[:, 0]], V[t[:, 1]], V[t[:, 2]]; nn = np.cross(B - A, C - A); ar = np.linalg.norm(nn, axis=1); M = (A + B + C) / 3; ar = ar * keep(M) * ((nn * (M - [0, -0.02, M[:, 2].mean()])).sum(1) * [1] > -1e9)
        if ar.sum() <= 0: continue
        i = g.choice(len(t), int(n / len(objs)), p=ar / ar.sum()); a, b = np.sqrt(g.random(len(i))), g.random(len(i)); P.append((1 - a)[:, None] * A[i] + (a * (1 - b))[:, None] * B[i] + (a * b)[:, None] * C[i]); N.append(unit(nn[i]))
    P, N = np.concatenate(P), np.concatenate(N); mid = np.array([0, -0.02, 0]); out = ((P - mid) * [1, 1, 0] * N).sum(1) > -0.2 * np.linalg.norm(P[:, :2] - mid[:2], axis=1); P, N = P[out], N[out]; return tuft(P, N * stand + np.array(lie, float), length, r, mat, 4, 5, curl=curl, drop=drop, spread=0.22, name='fur')

# ── skin, beards, long hair ────────────────────────────────────────────────────────────────
def flesh(man, keep, tone, name='flesh'):
    """More bare skin: arms, chest, legs, feet."""
    o = man.cut(keep, name, man.fine); V = co(o.data); base = np.array(hexa(tone)); C = np.repeat(base[None], len(V), 0); C *= (1 + 0.06 * np.sin(V[:, 0] * 90 + 3 * np.sin(V[:, 2] * 60)) * np.sin(V[:, 1] * 80 + V[:, 2] * 70))[:, None]; red = np.array(hexa('#b0583f')); w = 0.20 * ss(1.12, 1.10, np.abs(V[:, 2] - 0.02)); C += (red - C) * w[:, None] * (base.mean() > 0.15); painted(o, C); return o
def headtree(man): man.headtree = getattr(man, 'headtree', None) or tree(man.cut(lambda C: (C[:, 2] > 1.42) & (np.abs(C[:, 0]) < 0.105), 'h0', man.fine)); return man.headtree
def beard(man, col, long=0.05, tails=0, wide=1.0, n=460):
    """A full beard, grown from chin and jaw; tails: how many plaits hang from it."""
    m = stuff('hair', col, mottle=0.35, wear=0.5, dirt=0.7, bump=0.6, scale=60.0, streak=(1.0, 1.0, 0.18)); T = headtree(man); g = np.random.default_rng(11); R, D, S_ = [], [], []
    while len(R) < n:
        a = g.uniform(-1.35, 1.35); z = g.uniform(1.452, 1.522); d = np.array([math.sin(a), -math.cos(a), 0]); p, nn = onto(T, np.array([0, -0.060, z]) + d * 0.4, -d)
        if p is None or (abs(p[0]) < 0.026 and p[2] > 1.487) or p[2] > 1.482 + 0.030 * min(1, abs(p[0]) / 0.05) + 0.02 * (abs(p[0]) > 0.055): continue
        R.append(p + nn * 0.001); D.append(np.array([p[0] * 1.2 * wide, -0.35, -1.0]) + nn * 0.45)
    L = [tuft(R[i::3], D[i::3], long * k, 0.0030, m, 5, 6, curl=0.32, drop=0.45, spread=0.12, name='beard') for i, k in enumerate((1.0, 0.8, 0.6))]; c = np.array([0, -0.118, 1.452]); L.append(ball((0.042 * wide, 0.030, 0.026 + long * 0.35), m, c + [0, 0, -long * 0.25], seg=18))
    for k in range(tails): x = (k - (tails - 1) / 2) * 0.034; P = curve([c + [x, -0.004, -long * 0.5], c + [x * 1.3, -0.022, -long * 0.5 - 0.055], c + [x * 1.2, -0.016, -long * 0.5 - 0.120]], 26); L.append(pipe(P, 0.0115 * (1 + 0.24 * np.abs(np.sin(np.arange(26) * 0.75))) * np.linspace(1, 0.72, 26), m, 10)); L.append(pipe(P[-6:-3] + [0, 0, 0.006], 0.0125, metal('brass', '#b8893a'), 10)); L.append(tuft([P[-1]] * 7, [(0, -0.1, -1)] * 7, 0.022, 0.003, m, 4, 5, spread=0.2))
    return L
def mane(man, col, long=0.17, n=190, back=True, top=9):
    """Long loose hair, from the crown over ears and neck. top: how high it begins, under a helmet."""
    m = stuff('hair', col, mottle=0.35, wear=0.5, dirt=0.7, bump=0.6, scale=60.0, streak=(1.0, 1.0, 0.18)); T = headtree(man); g = np.random.default_rng(21); L = []
    for z0, z1, k in ((1.655, 1.690, 0.72), (1.60, 1.655, 0.95), (1.53, 1.60, 1.0)):
        if z0 > top - 0.02: continue
        z1 = min(z1, top); R, D = [], []
        while len(R) < n // 3:
            a = g.uniform(-2.15, 2.15); z = g.uniform(z0, z1); d = np.array([math.sin(a), math.cos(a), 0]); p, nn = onto(T, np.array([0, -0.045, z]) + d * 0.4, -d)
            if p is None or (p[1] < -0.075 and p[2] < 1.632): continue
            up = ss(1.62, 1.68, p[2]); R.append(p + nn * 0.005); D.append(np.array([p[0] * 1.6 + 0.5 * np.sign(p[0]) * up, (p[1] + 0.045) * 1.6 + 0.6 * up, -1.0 + 0.9 * up]) + nn * 0.16)
        L.append(tuft(R, D, long * k, 0.0046, m, 5, 8, curl=0.18, drop=0.55, spread=0.09, name='mane'))
    return L

# ── armour ─────────────────────────────────────────────────────────────────────────────────
def breast(man, mat, trim=None, low=1.085, off=0.026, ridge=0.012, back=True):
    notarm = lambda C: man.arm(C) < 0.5; side = [((0.150, 0, 1.30), (1, 0, 0.35)), ((-0.150, 0, 1.30), (-1, 0, 0.35))]; L = []
    q = plate(man, lambda C: notarm(C) & (C[:, 2] > low - 0.05) & (C[:, 2] < 1.46) & (C[:, 1] < 0.05), [((0, 0, low), (0, -0.15, -1)), ((0, -0.05, 1.415), (0, -0.45, 1)), ((0, 0.004, 0), (0, 1, 0)), *side], lambda V: off + ridge * ss(0.09, 0.0, np.abs(V[:, 0])) + 0.010 * ss(1.18, 1.30, V[:, 2]) * ss(0.13, 0.05, np.abs(V[:, 0])), mat, plain=60, thick=0.010, bev=0.004, trim=trim); L += q if isinstance(q, list) else [q]
    if back: q = plate(man, lambda C: notarm(C) & (C[:, 2] > low - 0.05) & (C[:, 2] < 1.46) & (C[:, 1] > -0.05), [((0, 0, low), (0, 0.15, -1)), ((0, 0.03, 1.415), (0, 0.4, 1)), ((0, 0.010, 0), (0, -1, 0)), *side], off, mat, plain=60, thick=0.010, bev=0.004, trim=trim); L += q if isinstance(q, list) else [q]
    return L
def shoulders(mat, trim=None, k=1.0, rows=2, lift=0.026):
    """Rounded shoulder plates with smaller ones below them."""
    L = []
    for s in (-1, 1):
        a = np.array([s * 0.190, 0.0, 1.345]); R = frame((s * 0.80, -0.04, 0.60)); L.append(lathe(smoothed([(0.0, 0.050), (0.034, 0.048), (0.062, 0.038), (0.080, 0.018), (0.087, -0.010), (0.088, -0.030), (0.082, -0.032), (0.077, -0.010), (0.0, 0.034)], 40), mat, 40, a + R @ [0, 0, lift], R, squash=(1.05 * k, 0.95 * k)))
        if trim: t = np.linspace(0, 2 * np.pi, 40, endpoint=False); L.append(pipe(np.column_stack([np.cos(t) * 0.0885 * 1.05 * k, np.sin(t) * 0.0885 * 0.95 * k, np.full(40, -0.030)]) @ R.T + a + R @ [0, 0, lift], 0.0050, trim, 6, closed=True))
        S_, E, W = ARM(s); ax = unit(E - S_)
        for i in range(rows): c = S_ + ax * (0.075 + 0.034 * i); L.append(lathe([(0.066 * k, -0.016), (0.071 * k, 0.018), (0.067 * k, 0.020), (0.061 * k, -0.016), (0.066 * k, -0.016)], mat, 32, c, frame(-ax), squash=(1.0, 1.0)))
    return L
def tubes(man, mat, trim=None, upper=False, elbow=True, off=0.017, only=None):
    """Plates round the forearms (and the upper arms), with cups on the elbows."""
    L = []
    for s in (-1, 1):
        if only and s != only: continue
        side = lambda C, s=s: C[:, 0] * s > 0; S_, E, W = ARM(s); ax = unit(W - E); q = plate(man, lambda C: side(C) & (man.arm(C) > 0.5) & (C[:, 2] < 1.18) & (C[:, 2] > 0.86), [(E + (W - E) * 0.20, -ax), (E + (W - E) * 0.95, ax)], off, mat, plain=20, thick=0.007, bev=0.003, trim=trim); L += q if isinstance(q, list) else [q]
        if upper: bx = unit(E - S_); L.append(plate(man, lambda C: side(C) & (man.arm(C) > 0.5) & (C[:, 2] < 1.32) & (C[:, 2] > 1.10), [(S_ + (E - S_) * 0.42, -bx), (S_ + (E - S_) * 0.84, bx)], off, mat, plain=20, thick=0.007, bev=0.003))
        if elbow: el = tree(man.cut(lambda C: side(C) & (man.arm(C) > 0.5) & (C[:, 2] < 1.20) & (C[:, 2] > 1.02), 'el')); L.append(patch(el, (s * 0.60, 0.10, 1.13), (-s, -0.20, -0.05), 0.085, 0.092, mat, lift=off - 0.002, bulge=0.014, thick=0.007, n=12, round_=0.8, ease=3))
    return L
def legplates(man, mat, trim=None, off=0.024, thigh=True, shin=True, knee=True, hose=None):
    """hose: the trousers, when they are wide: then the knee is a cup laid on them."""
    L = []
    for s in (-1, 1):
        side = lambda C, s=s: (C[:, 0] * s > 0.0) & (man.arm(C) < 0.5); add = lambda q: L.extend(q if isinstance(q, list) else [q])
        if thigh: add(plate(man, lambda C: side(C) & (C[:, 2] > 0.52) & (C[:, 2] < 0.96), [((0, 0, 0.880), (s * -0.35, 0, 1)), ((0, 0, 0.560), (0, 0, -1)), ((s * 0.060, 0, 0), (-s, 0, 0)), ((0, 0.056, 0), (0, 1, 0))], off, mat, plain=40, thick=0.008, bev=0.004, trim=trim))
        if shin: add(plate(man, lambda C: side(C) & (C[:, 2] > 0.09) & (C[:, 2] < 0.48), [((0, 0, 0.415), (0, 0.2, 1)), ((0, 0, 0.115), (0, 0, -1))], lambda V: off - 0.002, mat, plain=26, thick=0.008, bev=0.004, trim=trim))
        if knee and hose:
            leg = tree(man.cut(lambda C, s=s: (C[:, 0] * s > 0) & (np.abs(C[:, 2] - 0.49) < 0.16), 'leg', hose)); L.append(patch(leg, (s * 0.200, -0.5, 0.490), (-s * 0.17, 1, 0), 0.125, 0.150, mat, lift=0.006, bulge=0.018, thick=0.008, n=16, round_=0.75, ease=4))
        elif knee: add(plate(man, lambda C: side(C) & (np.abs(C[:, 2] - 0.485) < 0.11), [((0, 0, 0.555), (0, 0.35, 1)), ((0, 0, 0.425), (0, 0.35, -1)), ((0, 0.005, 0), (0, 1, 0))], lambda V: off + 0.008 + 0.014 * ss(0.05, 0.0, np.abs(V[:, 2] - 0.49)), mat, plain=30, thick=0.008, bev=0.004))
    return L
HELM = ((0, -0.040, 1.612), (0.95, 1.12))
def helm(prof, mat, tilt=2, seg=64, c=HELM[0], sq=HELM[1]): c_, M = tilted(c, tilt); return lathe(smoothed(prof, 80), mat, seg, c_, M, squash=sq), c_, M
def round_band(c, M, r, z, w, mat, h=0.006, sq=HELM[1], kind='strap'):
    a = np.linspace(0, 2 * np.pi, 72, endpoint=False); Q = np.column_stack([np.cos(a) * r * sq[0], np.sin(a) * r * sq[1], np.full(72, z)]) @ M.T + c; return strap(Q, (Q - c) * [1, 1, 0.1], w, h, mat, closed=True) if kind == 'strap' else pipe(Q, w, mat, 8, closed=True)
def studs(T, spots, d, mat, r=0.0065):
    L = []
    for c in spots:
        p, n = onto(T, c, d if not callable(d) else d(c))
        if p is not None: L.append(ball((r, r, r * 0.65), mat, p + n * 0.001, frame(n), 10))
    return L
def cross(T, c, d, size, w, mat, lift=0.003, up=(0, 0, 1)):
    """A plain cross with equal arms: the healers' sign (green; never red)."""
    return [patch(T, c, d, size, w, mat, up=up, lift=lift, thick=0.003, n=12, round_=0.02), patch(T, c, d, w, size, mat, up=up, lift=lift + 0.0005, thick=0.003, n=12, round_=0.02)]
def disc(T, c, d, r, mat, lift=0.004): q = patch(T, c, d, 2 * r, 2 * r, mat, lift=lift, thick=0.003, n=18, round_=1.0); return q
def scabbard(a, e, belt, tip, r=0.019): a, e = np.array(a, float), np.array(e, float); return [pipe(np.linspace(a, e, 10), np.linspace(r, r * 0.65, 10), belt, 10, flat=0.45), pipe(np.linspace(e, e + unit(e - a) * 0.018, 3), [r * 0.72, r * 0.66, r * 0.25], tip, 10, flat=0.5), pipe(np.linspace(a - unit(e - a) * 0.018, a, 3), r * 1.12, tip, 10, flat=0.5)]
def quiver(at, to, mat, trim, feather, shaft, n=9, r=0.038):
    """A quiver from its bottom (at) to its mouth (to), full of arrows."""
    a, e = np.array(at, float), np.array(to, float); d = unit(e - a); F = frame(d); L = [pipe(np.linspace(a, e, 12), np.linspace(r * 0.82, r, 12), mat, 18), pipe(np.linspace(e - d * 0.016, e + d * 0.004, 3), r * 1.10, trim, 18), pipe(np.linspace(a - d * 0.004, a + d * 0.014, 3), r * 0.90, trim, 18)]; g = np.random.default_rng(6)
    for i in range(n):
        t, q = i * 2.4, r * 0.72 * math.sqrt((i + 0.5) / n); p = e + F @ [q * math.cos(t), q * math.sin(t), 0]; l = g.uniform(0.085, 0.120); b = p + (d + g.normal(0, 0.03, 3)) * l; L.append(rod(p, b, 0.0032, shaft, 6)); u = unit(b - p); G_ = frame(u)
        for k in range(3): w = G_ @ [math.cos(k * 2.09 + t), math.sin(k * 2.09 + t), 0]; L.append(thing('fl', [b - u * 0.052, b - u * 0.044 + w * 0.0125, b - u * 0.008 + w * 0.0125, b - u * 0.002, b - u * 0.052 + G_[:, 1] * 0.001], [(0, 1, 2, 3)], feather, False)); thicken(L[-1], 0.0016, 0)
    return L
def bands(man, src, mats, at=1.215, w=0.050, lift=0.004):
    """A band round each upper arm."""
    L = []
    for s, m in zip((-1, 1), mats):
        if m is None: continue
        S_, E, _ = ARM(s); ax = unit(E - S_); t = (S_[2] - at) / (S_[2] - E[2]); T = armtree(man, src, s); L.append(girdle(T, S_ + (E - S_) * t, ax, w, 0.005, m, lift, 60)[0])
    return L
