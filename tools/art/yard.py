"""The yard where machines, aircraft and ships are built by hand. Every piece is made twice: in detail (round edges, rivets, treads) for the picture, and as the few flat faces the game shows. So
edges stay straight however light the body is. machines.py says what is built. Measures are metres, x sideways, the nose looks along -y, z up. Paints that begin with team- are the player's colour."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tailor import *
TEAM = '#2a5cc8'; HI, LO = [], []; argv = sys.argv[sys.argv.index('--') + 1:]; OUT, PICS, NAMES = argv[1], argv[2], argv[3:]
# ── paint ──────────────────────────────────────────────────────────────────────────────────
def paint(name, col, metal=0.15, mottle=0.07, wear=0.75, light=None, edge=0.030, grime=0.45, streaks=0.35, mud=0.0, scale=3.0, tall=3.0, second=None, share=0.5, patch_=0.9, rust=0.0):
    """Painted steel: chipped along the edges, grime in the corners, streaks where rain ran down, mud from below. second: another colour in hard-edged patches (camouflage)."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; c = np.array(hexa(col)); li = np.array(hexa(light)) if light else np.clip(c * 1.6 + 0.10, 0, 1); geo = N.new('ShaderNodeNewGeometry')
    def put_(i, v): (L.new(v, i) if hasattr(v, 'links') else setattr(i, 'default_value', v))
    def ma(op, a, b_=0.0): n = N.new('ShaderNodeMath'); n.operation = op; put_(n.inputs[0], a); put_(n.inputs[1], b_); return n.outputs[0]
    def ramp(a, x, y): r = N.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs[1].default_value, r.inputs[2].default_value = x, y; L.new(a, r.inputs[0]); return r.outputs[0]
    def noise(s, d=4.0, st=(1, 1, 1)): mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = st; L.new(geo.outputs['Position'], mp.inputs[0]); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value, n.inputs['Detail'].default_value = s, d; L.new(mp.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def mix(f, A, B): x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; put_(x.inputs[0], f); [put_(x.inputs[i], v if hasattr(v, 'links') else (*[float(q) for q in v], 1)) for i, v in ((6, A), (7, B))]; return x.outputs[2]
    base = c
    if second: base = mix(ramp(noise(patch_, 1.5), 0.5 - 0.004 + (0.5 - share) * 0.5, 0.5 + 0.004 + (0.5 - share) * 0.5), hexa(second), c)
    out = mix(ramp(noise(scale, 5.0), 0.3, 0.7), base, mix(1.0, base, base)); v = N.new('ShaderNodeHueSaturation'); L.new(out, v.inputs['Color']); put_(v.inputs['Value'], ma('ADD', 1 - mottle, ma('MULTIPLY', ramp(noise(scale, 5.0), 0.3, 0.7), 2 * mottle))); out = v.outputs[0]
    bev = N.new('ShaderNodeBevel'); bev.samples = 6; bev.inputs['Radius'].default_value = edge; d = N.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L.new(bev.outputs[0], d.inputs[0]); L.new(geo.outputs['Normal'], d.inputs[1]); ed = ramp(d.outputs['Value'], 0.985, 0.90)
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = edge * 9; hol = ramp(ao.outputs['AO'], 0.85, 0.35)
    if streaks: out = mix(ma('MULTIPLY', ramp(noise(2.2, 4.0, (3.2, 3.2, 0.22)), 0.55, 0.78), streaks), out, c * 0.35)
    if rust: out = mix(ma('MULTIPLY', ramp(noise(2.6, 6.0, (1.6, 1.6, 0.5)), 0.56, 0.74), rust), out, hexa('#6b3a20'))
    out = mix(ma('MULTIPLY', hol, grime), out, c * 0.22); out = mix(ma('MULTIPLY', ma('MULTIPLY', ed, ma('SUBTRACT', 1.0, hol)), ma('MULTIPLY', ramp(noise(9.0 / max(0.3, edge * 30), 4.0), 0.32, 0.62), wear)), out, li)
    if mud: z = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], z.inputs[0]); out = mix(ma('MULTIPLY', ma('MULTIPLY', ramp(z.outputs[2], 0.42 * tall, 0.02), ramp(noise(2.4, 6.0), 0.34, 0.62)), mud), out, hexa('#7d6748'))
    L.new(out, b.inputs['Base Color']); val = N.new('ShaderNodeValue'); val.outputs[0].default_value = metal; L.new(val.outputs[0], b.inputs['Metallic']); L.new(bev.outputs[0], b.inputs['Normal']); MATS[name] = m; return m
def lamp(name, col, s=3.0): return glow(name, col, s)

# ── pieces ─────────────────────────────────────────────────────────────────────────────────
def low(V, F, name='low'): LO.append((np.asarray(V, float), [tuple(int(i) for i in f) for f in F]))
def keep(o): HI.append(o); return o
rot = lambda ax, deg: np.array(Matrix.Rotation(math.radians(deg), 3, ax))
CUBE = np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]); CF = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
def block(size, mat, at=(0, 0, 0), R=np.eye(3), light=True, taper=None, bev=None):
    """A box. taper: (how wide, how long) its upper side is compared with the lower one, and how far it is moved along y. light=False: only in the picture."""
    V = CUBE.copy()
    if taper: k = V[:, 2] > 0; V[k, 0] *= taper[0]; V[k, 1] = V[k, 1] * taper[1] + (taper[2] if len(taper) > 2 else 0)
    V = V * size @ np.asarray(R).T + at; light and low(V, CF); o = thing('block', V, CF, mat, False); return keep(o)
def turned(prof, mat, at=(0, 0, 0), axis=(0, 0, 1), seg=40, light=10, squash=(1, 1), smooth=True, lowprof=None):
    """A turned piece: prof (radius, along the axis). light: how many sides it has in the game, 0 for none."""
    F = frame(axis, up=(0, 0, 1) if abs(unit(np.array(axis, float))[2]) < 0.9 else (0, 1, 0)); o = lathe(prof, mat, seg, at, F, squash=squash); o.data.polygons.foreach_set('use_smooth', np.full(len(o.data.polygons), smooth)); keep(o)
    if light:
        p = np.array(lowprof or prof, float); n = len(p); a = (np.arange(light) + 0.5) / light * 2 * np.pi; V = np.concatenate([np.column_stack([r * np.cos(a) * squash[0], r * np.sin(a) * squash[1], np.full(light, h)]) for r, h in p]) @ F.T + at; q = [(i * light + j, i * light + (j + 1) % light, (i + 1) * light + (j + 1) % light, (i + 1) * light + j) for i in range(n - 1) for j in range(light)]
        if p[0, 0] > 1e-4: q.append(tuple(range(light))[::-1])
        if p[-1, 0] > 1e-4: q.append(tuple((n - 1) * light + j for j in range(light)))
        low(V, q)
    return o
def tube(a, b, r, mat, r2=None, light=8, seg=24, lip=0.0):
    """A straight pipe or barrel between two points; lip: a ring at its far end, and a dark mouth."""
    a, b = np.array(a, float), np.array(b, float); L_ = np.linalg.norm(b - a); r2 = r if r2 is None else r2; P = [(0, 0), (r, 0), (r2, L_)] + ([(r2 + lip, L_), (r2 + lip, L_ + lip * 1.6), (r2 * 0.62, L_ + lip * 1.6), (r2 * 0.62, L_ - r2), (0, L_ - r2)] if lip else [(0, L_)]); return turned(P, mat, a, b - a, seg, light, lowprof=[(r, 0), (r2 + lip, L_ + lip * 1.6)])
def hose(P, r, mat, light=5): 
    P = np.asarray(P, float); keep(pipe(P, r, mat, 12))
    if light: k = P[np.linspace(0, len(P) - 1, 6).astype(int)]; o = pipe(k, np.max(r), mat, light); low(co(o.data), [tuple(p.vertices) for p in o.data.polygons]); bpy.data.objects.remove(o)
def shell(St, mat, light=True, caps=True, name='shell', paints=None, sub=0, lowevery=1):
    """A hull: stations along y, each with the same number of points (x, z) going round. paints: (materials, chosen by face middle)."""
    S_ = [(y, np.array(p, float)) for y, p in St]; n = len(S_[0][1]); V = np.concatenate([np.column_stack([p[:, 0], np.full(n, y), p[:, 1]]) for y, p in S_]); k = len(S_); F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)] + ([tuple(range(n))[::-1], tuple((k - 1) * n + j for j in range(n))] if caps else [])
    o = thing(name, V, F, mat, False); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if light: low(co(o.data), [tuple(p.vertices) for p in o.data.polygons])
    if paints: bmesh_split(o, paints)
    return keep(o)
def bmesh_split(o, paints):
    ms, which = paints; o.data.materials.clear(); [o.data.materials.append(m) for m in ms]
    for p in o.data.polygons: p.material_index = int(which(np.array(p.center), np.array(p.normal)))
def both(P): P = np.array(P, float); return np.concatenate([P, (P * [-1, 1])[::-1]])      # half an outline, from the keel up, and its mirror image
def slab(P, z0, z1, mat, light=True, taper=1.0, plane='xy', R=np.eye(3), at=(0, 0, 0)):
    """A flat piece with the outline P (x, y), between two heights. taper: size of the upper side."""
    P = np.array(P, float); m = P.mean(0); n = len(P); V = np.concatenate([np.column_stack([P, np.full(n, z0)]), np.column_stack([m + (P - m) * taper, np.full(n, z1)])]); V = V @ np.asarray(R).T + at; F = [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]; o = thing('slab', V, F, mat, False); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
    if light: low(co(o.data), [tuple(p.vertices) for p in o.data.polygons])
    return keep(o)
def wheel(at, r, w, tyre, rim_, side, hub=None, light=12, lugs=22, bolts=8):
    """A tyre with treads and a rim with bolts; side: which way (x) its outer face looks."""
    at = np.array(at, float); ax = (side, 0, 0); turned([(r * 0.60, -w / 2), (r * 0.90, -w / 2), (r * 0.985, -w * 0.36), (r, 0), (r * 0.985, w * 0.36), (r * 0.90, w / 2), (r * 0.62, w / 2), (r * 0.58, w * 0.36), (0, w * 0.36)], tyre, at, ax, 48, light, lowprof=[(r, -w / 2), (r, w / 2)]); turned([(r * 0.60, w * 0.36), (r * 0.58, w * 0.42), (r * 0.46, w * 0.30), (r * 0.26, w * 0.34), (r * 0.24, w * 0.50), (r * 0.12, w * 0.54), (0, w * 0.54)], rim_, at, ax, 40, 0)
    for i in range(lugs):
        a = i / lugs * 2 * math.pi
        for k in (-1, 1): d = np.array([0, math.cos(a + 0.07 * k), math.sin(a + 0.07 * k)]); block((w * 0.44, 2 * math.pi * r / lugs * 0.52, r * 0.060), tyre, at + d * r * 1.005 + [k * w * 0.235, 0, 0], frame(d, up=(1, 0, 0))[:, [1, 0, 2]], False)
    for i in range(bolts): a = i / bolts * 2 * math.pi; tube(at + np.array([side * w * 0.30, math.cos(a) * r * 0.36, math.sin(a) * r * 0.36]), at + np.array([side * w * 0.38, math.cos(a) * r * 0.36, math.sin(a) * r * 0.36]), r * 0.035, hub or rim_, light=0, seg=8)
def rivets(P, r, mat, n=(0, 0, 1)):
    F = frame(n)
    for p in P: keep(ball((r, r, r * 0.6), mat, p, F, 8))
def row(a, b, n): return np.linspace(a, b, n)
def lines(pts, w, mat, d=(0, 0, 1), h=0.004):
    """Joints between plates: thin dark strips laid on a flat face; pts: list of (start, end)."""
    for a, b in pts: a, b = np.array(a, float), np.array(b, float); l = np.linalg.norm(b - a); u = (b - a) / l; dd = unit(np.array(d, float)); keep(thing('line', (CUBE * [l, w, h]) @ np.stack([u, np.cross(dd, u), dd]) + (a + b) / 2, CF, mat, False))
def hazard(at, size, yellow, black, R=np.eye(3), n=7):
    """Slanting warning stripes on a face that looks along the z of R."""
    w, h = size; R = np.asarray(R); at = np.array(at, float); keep(thing('hz', (CUBE * [w, h, 0.010]) @ R.T + at, CF, yellow, False)); s = w / n
    for i in range(n): x = -w / 2 + s * (i + 0.25); P = np.array([(max(-w / 2, min(w / 2, x + a)), y) for a, y in ((0, -h / 2), (s * 0.5, -h / 2), (s * 0.5 + h * 0.6, h / 2), (h * 0.6, h / 2))]); V = np.concatenate([np.column_stack([P, np.full(4, z)]) for z in (0.004, 0.009)]) @ R.T + at; keep(thing('hz', V, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], black, False))
def vent(at, size, mat, dark, R=np.eye(3), n=6):
    """A grille: slats in a dark opening, on a face that looks along the z of R."""
    w, h = size; R = np.asarray(R); keep(thing('v', (CUBE * [w, h, 0.012]) @ R.T + at, CF, dark, False))
    for i in range(n): y = -h / 2 + h * (i + 0.5) / n; keep(thing('v', (CUBE * [w * 0.94, h / n * 0.50, 0.05]) @ rot('X', 32).T @ R.T + np.array(at) + R @ [0, y, 0.018], CF, mat, False))
def extr(P, x0, x1, mat, light=True, bow=None):
    """An outline seen from the side (y, z), stretched from x0 to x1. bow(y, z): how much of its width is left there."""
    P = np.array(P, float); n = len(P); k = np.array([bow(y, z) for y, z in P]) if bow else np.ones(n); m = (x0 + x1) / 2; V = np.concatenate([np.column_stack([m + (x - m) * k, P]) for x in (x0, x1)]); return keep_closed('extr', V, [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)], mat, light)
def keep_closed(name, V, F, mat, light=True):
    o = thing(name, V, F, mat, False); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); light and low(co(o.data), [tuple(p.vertices) for p in o.data.polygons]); return keep(o)
def side(P, w, mat, light=True, bow=None): return extr(P, -w, w, mat, light, bow)
def panel(at, w, h, mat, n, up=(0, 0, 1), t=0.05, light=False): return block((w, h, t), mat, at, frame(n, up), light)
def octo(w, h, z=0.0, cx=0.2, cz=0.2): a, b = w / 2, h / 2; return np.array([(a - cx, -b), (a, -b + cz), (a, b - cz), (a - cx, b), (cx - a, b), (-a, b - cz), (-a, cz - b), (cx - a, -b)]) + [0, z]
def clutter(box_, z, n, mats, seed=1, h=(0.02, 0.07), size=(0.10, 0.45)):
    """Small hatches, boxes and covers strewn over a deck: only in the picture."""
    g = np.random.default_rng(seed); x0, x1, y0, y1 = box_
    for i in range(n): w, d = g.uniform(*size, 2); t = g.uniform(*h); w, d = min(w, x1 - x0), min(d, y1 - y0); block((w, d, t * 2), mats[g.integers(len(mats))], (g.uniform(x0 + w / 2, x1 - w / 2 + 1e-6), g.uniform(y0 + d / 2, y1 - d / 2 + 1e-6), z), light=False)
def seen(LO_):
    """The light body without the faces that lie inside another piece."""
    from mathutils.bvhtree import BVHTree
    T = []
    for v, f in LO_:
        bm = bmesh.new(); q = [bm.verts.new(p) for p in v]
        for t in f:
            try: bm.faces.new([q[i] for i in t])
            except ValueError: pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.verts.index_update(); bm.normal_update(); V = np.array([p.co[:] for p in bm.verts]); F = [tuple(p.index for p in t.verts) for t in bm.faces]; N = [t.normal[:] for t in bm.faces]; bm.free(); T.append((V, F, np.array(N), BVHTree.FromPolygons(V.tolist(), F), V.min(0) - 0.02, V.max(0) + 0.02))
    ray = Vector((0.31, 0.22, 0.92)).normalized(); out = []; gone = 0
    def within(p, j):
        if (p < T[j][4]).any() or (p > T[j][5]).any(): return False
        c, at = 0, Vector(p)
        while True:
            hit = T[j][3].ray_cast(at, ray)
            if hit[0] is None: return c % 2 == 1
            c += 1; at = hit[0] + ray * 1e-4
    for i, (V, F, N, *_) in enumerate(T):
        G = []
        for f, n in zip(F, N):
            P = V[list(f)]; m = P.mean(0); Q = [m, *(m + (P - m) * 0.86), *(m + (np.roll(P, 1, 0) + P - 2 * m) * 0.44)]
            if all(any(within(q + n * 0.012, j) for j in range(len(T)) if j != i) for q in Q): gone += 1
            else: G.append(f)
        out.append((V, G))
    print('  hidden faces left out:', gone, flush=True); return out
def launch(name, out, pics, size=(1000, 760), high=1.0):
    """All pieces as one master with the light body beside it, and pictures of both."""
    bpy.ops.object.select_all(action='DESELECT'); [o.data.transform(o.matrix_world) for o in HI]; o = join(HI[:], name); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); V, F, n = [], [], 0
    for v, f in seen(LO): V.append(v); F += [tuple(i + n for i in q) for q in f]; n += len(v)
    lo = thing(name + '-light', np.concatenate(V), F, None, False); bm = bmesh.new(); bm.from_mesh(lo.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS'); bm.to_mesh(lo.data); bm.free(); os.makedirs(out, exist_ok=True); bpy.data.libraries.write(f'{out}/{name}.blend', {o, lo}, fake_user=True, compress=True); H = co(o.data); L_ = np.ptp(H, 0); print('MASTER', name, len(o.data.polygons), 'triangles, light', len(lo.data.polygons), 'size', L_.round(2), flush=True)
    m = (H.max(0) + H.min(0)) / 2; o.data.transform(Matrix.Translation((-m[0], -m[1], 0))); lo.data.transform(Matrix.Translation((-m[0], -m[1], 0))); c = (0, 0, m[2] * 0.9); h = max(L_[1], L_[0]) * 0.80 * high; at = lambda x, y, z: tuple(np.array([x, y, z]) * 3 * max(L_) + c); V3 = [(at(-0.62, -0.72, 0.62), c, h), (at(0.70, 0.62, 0.62), c, h), (at(-1, -0.12, 0.30), c, h)]; lo.hide_render = True; photograph(f'{pics}/{name}', V3, size, 32, wide=max(L_) * 1.6)
    lo.hide_render = False; o.hide_render = True; lo.data.materials.append(paint('clay', '#b9b2a4', wear=0, grime=0, streaks=0)); photograph(f'{pics}/{name}-light', V3[:2], size, 12, wide=max(L_) * 1.6); bpy.data.objects.remove(o); bpy.data.objects.remove(lo); HI.clear(); LO.clear()
def run(table):
    import time
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]      # what Blender starts with
    for n in NAMES: t = time.time(); table[n](); launch(n, OUT, PICS); MATS.clear(); print('MADE', n, round(time.time() - t, 1), 's', flush=True)
