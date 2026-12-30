"""The workshop where people are dressed by hand: a real body (Blender Studio's Human Base Meshes, CC0) gets clothes that are cut from its own shape and fall as
simulated cloth, and leather, metal and hair built piece by piece. wardrobe.py says who wears what. Nothing here is guessed from a picture.
  blender -b --factory-startup -P tools/art/wardrobe.py -- <human_base_meshes_bundle.blend> <folder for the masters> <name> [<name> ...]
Measures are metres, x sideways (the weapon is at -x), y backwards, z up; the man looks along -y with his arms away from his body, as rig.py wants him."""
import bpy, bmesh, sys, os, math, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
sys.dont_write_bytecode = True
sc = bpy.context.scene; rng = np.random.default_rng(7); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)); unit = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def hexa(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))
def co(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(float)
def put(me, V): me.vertices.foreach_set('co', np.asarray(V, np.float32).ravel()); me.update()
def normals(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('normal', a); return a.reshape(-1, 3).astype(float)
def thing(name, V, F, mat=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(V, float).tolist(), [], [tuple(int(i) for i in f) for f in F]); me.validate(); me.update(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    me.polygons.foreach_set('use_smooth', np.full(len(me.polygons), smooth)); return o
def solid(o, *mods):
    """Lays modifiers on an object and keeps the result."""
    for t, kw in mods:
        m = o.modifiers.new(t, t)
        for k, v in kw.items(): setattr(m, k, v)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o
def join(L, name):
    L = [o for o in L if o]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); L[0].name = name; return L[0]
def tree(*L):
    V, F, n = [], [], 0
    for o in L: v = co(o.data); V += v.tolist(); F += [tuple(i + n for i in p.vertices) for p in o.data.polygons]; n += len(v)
    return BVHTree.FromPolygons(V, F)
def blur(me, V, w, times):
    """Evens a skin out: every corner moves by w towards the middle of its neighbours."""
    E = np.empty(len(me.edges) * 2, np.int64); me.edges.foreach_get('vertices', E); a, b = E.reshape(-1, 2).T; n = np.bincount(np.concatenate([a, b]), minlength=len(V)).astype(float)[:, None]; w = np.broadcast_to(w, len(V))[:, None]
    for _ in range(times): s = np.zeros_like(V); np.add.at(s, a, V[b]); np.add.at(s, b, V[a]); V = V + w * (s / np.maximum(n, 1) - V)
    return V

# ── what things are made of ────────────────────────────────────────────────────────────────
MATS = {}
def stuff(name, col, metal=0.0, mottle=0.16, wear=0.35, light=None, dirt=0.35, mud=0.0, bump=0.25, grain=None, scale=14.0, streak=None):
    """Paint with the marks of use: clouds of lighter and darker, pale edges, dark hollows, mud from below. Everything is read off the shape itself, so nothing has to be unfolded."""
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; c = np.array(hexa(col) if isinstance(col, str) else col); li = np.array(hexa(light)) if light else np.clip(c * 1.75 + 0.03, 0, 1); geo = N.new('ShaderNodeNewGeometry')
    def node(kind, **k):
        n = N.new(kind)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def noise(sc_, det=4.0, stretch=None):
        n = node('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc_; n.inputs['Detail'].default_value = det
        if stretch: mp = node('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector'])
        else: L.new(geo.outputs['Position'], n.inputs['Vector'])
        return n.outputs[0]
    def ramp(src, a, b_, lo=0.0, hi=1.0): r = node('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); [r.inputs[i].__setattr__('default_value', v) for i, v in ((1, a), (2, b_), (3, lo), (4, hi))]; L.new(src, r.inputs[0]); return r.outputs[0]
    def mixed(f, A, B): x = node('ShaderNodeMix', data_type='RGBA'); (L.new(f, x.inputs[0]) if hasattr(f, 'links') else x.inputs[0].__setattr__('default_value', f)); [(L.new(v, x.inputs[i]) if hasattr(v, 'links') else x.inputs[i].__setattr__('default_value', (*[float(q) for q in v], 1))) for i, v in ((6, A), (7, B))]; return x.outputs[2]
    def mul(a, b_): x = node('ShaderNodeMath', operation='MULTIPLY'); L.new(a, x.inputs[0]); (L.new(b_, x.inputs[1]) if hasattr(b_, 'links') else x.inputs[1].__setattr__('default_value', b_)); return x.outputs[0]
    cloud = noise(scale, 5.0, streak); out = mixed(ramp(cloud, 0.28, 0.72), c * (1 - mottle), np.clip(c * (1 + mottle), 0, 1))
    if grain: out = mixed(mul(ramp(noise(*grain), 0.42, 0.66), 0.55), out, c * 0.45)
    P = geo.outputs['Pointiness']; out = mixed(mul(ramp(P, 0.515, 0.60), wear), out, li); out = mixed(mul(ramp(P, 0.485, 0.42), dirt), out, c * 0.30)
    if mud: z = node('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], z.inputs[0]); out = mixed(mul(mul(ramp(z.outputs[2], 0.55, 0.05), ramp(noise(9.0, 6.0), 0.36, 0.60)), mud), out, hexa('#7d6748'))
    L.new(out, b.inputs['Base Color']); b.inputs['Metallic'].default_value = metal
    if metal: v = node('ShaderNodeValue'); v.outputs[0].default_value = metal; L.new(v.outputs[0], b.inputs['Metallic'])
    if bump: q = node('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = 0.004; L.new(noise(scale * 5, 5.0, streak), q.inputs['Height']); L.new(q.outputs[0], b.inputs['Normal'])
    MATS[name] = m; return m
def camo(name, cols, scale=9.0, stretch=(1, 1, 1.6), **k):
    """Cloth in patches of several colours."""
    if name in MATS: return MATS[name]
    m = stuff(name, cols[0], **{**dict(mottle=0.08, wear=0.22, dirt=0.4, bump=0.18), **k}); t = m.node_tree; N, L = t.nodes, t.links; b = N['Principled BSDF']; out = b.inputs['Base Color'].links[0].from_socket; geo = N.new('ShaderNodeNewGeometry')
    for i, c in enumerate(cols[1:]):
        n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale * (1 + 0.25 * i); n.inputs['Detail'].default_value = 2.5; mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; mp.inputs['Location'].default_value = (i * 7.3 + 1, i * 3.1, i * 5.7); L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector']); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value = 0.535, 0.555; L.new(n.outputs[0], r.inputs[0]); w = N.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = 0.88; L.new(r.outputs[0], w.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; L.new(w.outputs[0], x.inputs[0]); L.new(out, x.inputs[6]); x.inputs[7].default_value = (*hexa(c), 1); out = x.outputs[2]
    L.new(out, b.inputs['Base Color']); return m
def glow(name, col, strength=3.0):
    """Light of its own; castbake.py knows it by the name (glow-)."""
    if 'glow-' + name in MATS: return MATS['glow-' + name]
    m = stuff('glow-' + name, col, mottle=0.05, wear=0, dirt=0, bump=0); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (*hexa(col), 1); b.inputs['Emission Strength'].default_value = strength; return m
def tinted(name, attr='Col'):
    """Skin: its colours are painted on the corners (see Man)."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; a = t.nodes.new('ShaderNodeVertexColor'); a.layer_name = attr; t.links.new(a.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); return m

# ── the body ───────────────────────────────────────────────────────────────────────────────
class Man:
    """The bare body: .rough (ten thousand corners, to cut clothes from and to drape them on) and .fine (for the head and the hands that stay bare)."""
    last = None
    def __init__(s, bundle):
        Man.last = s
        for o in list(bpy.data.objects): bpy.data.objects.remove(o)
        with bpy.data.libraries.load(bundle) as (a, b): b.objects = [o for o in a.objects if o.startswith('GEO-body_male_realistic')]
        for o in b.objects: sc.collection.objects.link(o)
        bpy.context.view_layer.update(); body = next(o for o in b.objects if o.name == 'GEO-body_male_realistic'); at = body.location.copy(); eyes = [o for o in b.objects if o is not body]; m = body.modifiers[0]; dg = bpy.context.evaluated_depsgraph_get(); s.total = m.total_levels
        def shot(level, name): m.levels = level; me = bpy.data.meshes.new_from_object(body.evaluated_get(bpy.context.evaluated_depsgraph_get())); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.clear(); return o
        s.rough = shot(min(1, s.total), 'rough'); s.fine = shot(min(3, s.total), 'fine'); s.eyes = []
        for e in eyes: M = e.matrix_world.copy(); M.translation -= at; e.parent = None; e.data.transform(M); e.matrix_world.identity(); s.eyes.append(e)
        bpy.data.objects.remove(body); s.body = s.rough.data.copy(); s.body.use_fake_user = True; s.V = co(s.rough.data); s.tree = tree(s.rough); s.H = s.V[:, 2].max()
    def arm(s, V):
        """How much a spot belongs to an arm (its side is the sign of x)."""
        return ss(-0.012, 0.012, np.abs(V[:, 0]) - (0.172 + np.maximum(1.335 - V[:, 2], 0) * 0.215)) * (V[:, 2] < 1.45)
    def cut(s, keep, name, src=None):
        """A piece of the skin as an object of its own: keep(middles of the faces) says what stays."""
        o = src or s.rough; q = o.copy(); q.data = o.data.copy(); q.name = name; sc.collection.objects.link(q); C = np.empty(len(q.data.polygons) * 3, np.float32); q.data.polygons.foreach_get('center', C); C = C.reshape(-1, 3).astype(float); k = keep(C); bm = bmesh.new(); bm.from_mesh(q.data); bm.faces.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f, ok in zip(bm.faces, k) if not ok], context='FACES'); bm.to_mesh(q.data); bm.free(); q.data.polygons.foreach_set('use_smooth', np.ones(len(q.data.polygons), bool)); return q

# ── cloth ──────────────────────────────────────────────────────────────────────────────────
def hard(o, thick=0.004):
    """Cloth lies on this from now on."""
    if not any(m.type == 'COLLISION' for m in o.modifiers): o.modifiers.new('hit', 'COLLISION'); o.collision.thickness_outer = thick; o.collision.thickness_inner = 0.02; o.collision.cloth_friction = 12
    return o
def soft(o): [o.modifiers.remove(m) for m in list(o.modifiers) if m.type == 'COLLISION']
def drape(o, pin, frames=36, roomy=0.05, stiff=14.0, bend=0.6, mass=0.25, gravity=1.0, gap=0.004, own=False, press=0.0):
    """Lets a garment fall. pin: how firmly every corner is held (0 to 1); roomy: how much wider the cloth is than its cut, which is what makes the folds."""
    g = o.vertex_groups.new(name='pin'); [g.add([i], float(w), 'REPLACE') for i, w in enumerate(pin) if w > 0]; m = o.modifiers.new('cloth', 'CLOTH'); c, k = m.settings, m.collision_settings
    c.quality = 7; c.mass = mass; c.tension_stiffness = c.compression_stiffness = stiff; c.shear_stiffness = stiff * 0.5; c.bending_stiffness = bend; c.tension_damping = c.compression_damping = 5; c.air_damping = 1.5; c.vertex_group_mass = 'pin'; c.pin_stiffness = 1.0; c.shrink_min = -roomy; c.effector_weights.gravity = gravity
    if press: c.use_pressure = True; c.uniform_pressure_force = press
    k.collision_quality = 3; k.distance_min = gap; k.use_self_collision = own; k.self_distance_min = gap; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); old = o.data; o.modifiers.clear(); o.vertex_groups.clear(); o.data = me; bpy.data.meshes.remove(old); sc.frame_set(1); return o
def garment(man, keep, away, name, plain=6, sub=0):
    """Clothes cut from the body: away(V) is how far they stand off; plain: how much of the muscles underneath is smoothed away."""
    o = man.cut(keep, name); V, N = co(o.data), normals(o.data); V = blur(o.data, V, 0.5, plain); put(o.data, V); V = V + normals(o.data) * np.broadcast_to(away(V), len(V))[:, None]; put(o.data, blur(o.data, V, 0.5, 2))
    if sub: solid(o, ('SUBSURF', dict(levels=sub, subdivision_type='SIMPLE')))
    return o
def rim(me, test):
    """The open edges of a skin where test(point) holds, as one ring of corners in order."""
    bm = bmesh.new(); bm.from_mesh(me); bm.edges.ensure_lookup_table(); nxt = {}
    for e in bm.edges:
        if e.is_boundary and all(test(v.co) for v in e.verts): a, b = (v.index for v in e.verts); nxt.setdefault(a, []).append(b); nxt.setdefault(b, []).append(a)
    a = next(iter(nxt)); ring, seen = [a], {a}
    while True:
        n = [q for q in nxt[ring[-1]] if q not in seen]
        if not n: break
        ring.append(n[0]); seen.add(n[0])
    bm.free(); return ring
def thicken(o, d=0.006, levels=1): return solid(o, ('SOLIDIFY', dict(thickness=d, offset=0.0, use_rim=True)), ('SUBSURF', dict(levels=levels)))

# ── straps, seams, plates ──────────────────────────────────────────────────────────────────
def round_box(w, h, n=3, r=0.42):
    """The outline of a strap, seen from its end."""
    r = min(w, h) * r; P = []
    for cx, cy, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)): P += [(cx + r * math.cos(math.radians(a + 90 * i / (n - 1))), cy + r * math.sin(math.radians(a + 90 * i / (n - 1)))) for i in range(n)]
    return np.array(P)
def strap(P, N, w, h, mat, closed=False, name='strap', taper=None):
    """A band along points P whose face looks along N."""
    P, N = np.asarray(P, float), unit(np.asarray(N, float)); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else unit(np.gradient(P, axis=0)); S = unit(np.cross(T, N)); N = np.cross(S, T); O = round_box(w, h); n, m = len(P), len(O); k = np.ones(n) if taper is None else np.asarray(taper); V = (P[:, None] + S[:, None] * O[None, :, :1] * k[:, None, None] + N[:, None] * O[None, :, 1:]).reshape(-1, 3); F = [(i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j) for i in range(n if closed else n - 1) for j in range(m)]
    if not closed: F += [tuple(range(m))[::-1], tuple((n - 1) * m + j for j in range(m))]
    o = thing(name, V, F, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def girdle(T, c, normal, w, h, mat, lift=0.003, turns=96, arc=None, hull=True, name='belt'):
    """A belt: where the plane through c cuts the outside of T, seen from c; hull: it bridges the hollows, as leather does."""
    n = unit(np.array(normal, float)); a = unit(np.cross(n, [0, 0, 1] if abs(n[2]) < 0.9 else [0, 1, 0])); b = np.cross(n, a); th = np.linspace(0, 2 * np.pi, turns, endpoint=False); D = np.cos(th)[:, None] * a + np.sin(th)[:, None] * b; c = np.array(c, float); R, M = np.zeros(turns), np.zeros((turns, 3))
    for i, d in enumerate(D): h_, nn, _, dist = T.ray_cast(Vector(c + d * 0.8), Vector(-d), 0.8); R[i] = 0.8 - dist if h_ else np.nan; M[i] = nn if h_ else d
    ok = ~np.isnan(R); R = np.interp(th, th[ok], R[ok], period=2 * np.pi); M[~ok] = D[~ok]
    if hull:
        X = np.stack([R * np.cos(th), R * np.sin(th)], 1); from mathutils.geometry import convex_hull_2d; ix = convex_hull_2d([Vector(p) for p in X]); Q = X[ix]; q2 = np.roll(Q, -1, 0)
        for i, t in enumerate(th): d = np.array([math.cos(t), math.sin(t)]); e = q2 - Q; den = d[0] * e[:, 1] - d[1] * e[:, 0]; k = (Q[:, 0] * e[:, 1] - Q[:, 1] * e[:, 0]) / np.where(np.abs(den) < 1e-9, np.nan, den); u = (Q[:, 0] * d[1] - Q[:, 1] * d[0]) / np.where(np.abs(den) < 1e-9, np.nan, den); g = k[(u > -1e-3) & (u < 1.001) & (k > 0)]; R[i] = max(R[i], np.nanmax(g) if len(g) else R[i])
    for _ in range(3): R = np.maximum(R, (np.roll(R, 1) + np.roll(R, -1)) / 2)
    for _ in range(6): M = (np.roll(M, 1, 0) + 2 * M + np.roll(M, -1, 0)) / 4
    M = unit(M); P = c + D * (R + lift + h / 2)[:, None]; pick = slice(None) if arc is None else (th >= arc[0]) & (th <= arc[1]); return strap(P[pick], M[pick], w, h, mat, closed=arc is None, name=name), P, M, th
def onto(T, p, d, reach=0.8):
    """Where a ray first meets the clothes, and which way they face there."""
    h, n, _, _ = T.ray_cast(Vector(p), Vector(unit(np.array(d, float))), reach); return (np.array(h), np.array(n)) if h else (None, None)
def ribbon(T, pts, d, w, h, mat, lift=0.002, n=60, ease=3, name='ribbon', taper=None):
    """A strip laid on the clothes: the line through pts, looked at along d."""
    pts = np.array(pts, float); t = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; L = np.stack([np.interp(np.linspace(0, t[-1], n), t, pts[:, i]) for i in range(3)], 1); P, N = [], []
    for q in L:
        a, m = onto(T, q, d)
        if a is not None: P.append(a), N.append(m)
    P, N = np.array(P), np.array(N)
    for _ in range(ease): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; N[1:-1] = (N[:-2] + 2 * N[1:-1] + N[2:]) / 4
    return strap(P + unit(N) * (lift + h / 2), N, w, h, mat, name=name, taper=None if taper is None else np.interp(np.linspace(0, 1, len(P)), *taper))
def pipe(P, r, mat, seg=8, name='pipe', closed=False, flat=1.0):
    P = np.asarray(P, float); n = len(P); r = np.broadcast_to(r, n).astype(float); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else unit(np.gradient(P, axis=0)); u = unit(np.cross(T[0], [0.3, 0.2, 1.0] if abs(T[0][2]) < 0.9 else [1.0, 0.1, 0])); U = []
    for t in T: u = unit(u - t * (u @ t)); U.append(u)
    U = np.array(U); W = np.cross(T, U); a = np.arange(seg) / seg * 2 * np.pi; V = (P[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * U[:, None] + flat * np.sin(a)[None, :, None] * W[:, None])).reshape(-1, 3); F = [(i * seg + j, i * seg + (j + 1) % seg, ((i + 1) % n) * seg + (j + 1) % seg, ((i + 1) % n) * seg + j) for i in range(n if closed else n - 1) for j in range(seg)]
    if not closed: F += [tuple(range(seg))[::-1], tuple((n - 1) * seg + j for j in range(seg))]
    return thing(name, V, F, mat)
def curve(pts, n=24):
    """A smooth line through a few points."""
    P = np.array(pts, float); P = np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]]); out = []
    for t in np.linspace(0, len(pts) - 1 - 1e-9, n): i = int(t); f = t - i; a, b, c, d = P[i:i + 4]; out.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)
def frame(n, up=(0, 0, 1)): n = unit(np.array(n, float)); r = unit(np.cross(up, n)); return np.stack([r, np.cross(n, r), n], 1)
def box(size, mat, at=(0, 0, 0), M=np.eye(3), bev=0.25, seg=3, name='box'):
    """A box with rounded edges; bev in parts of its smallest side."""
    o = thing(name, np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * size, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat); solid(o, ('BEVEL', dict(width=min(size) * bev, segments=seg, limit_method='NONE'))); put(o.data, co(o.data) @ np.asarray(M).T + at); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); return o
def ball(r, mat, at=(0, 0, 0), M=np.eye(3), seg=20, name='ball'):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=1); np.linalg.det(np.asarray(M, float)) < 0 and bmesh.ops.reverse_faces(bm, faces=bm.faces); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(mat); put(me, co(me) * np.broadcast_to(r, 3) @ np.asarray(M).T + at); me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); return o
def lathe(prof, mat, seg=48, at=(0, 0, 0), M=np.eye(3), name='lathe', squash=(1, 1)):
    """A turned shape: prof is a list of (radius, height)."""
    p = np.array(prof, float); a = np.arange(seg) / seg * 2 * np.pi; V = np.stack([np.outer(p[:, 0], np.cos(a)) * squash[0], np.outer(p[:, 0], np.sin(a)) * squash[1], np.repeat(p[:, 1:], seg, 1)], -1).reshape(-1, 3); n = len(p); F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]; o = thing(name, V @ np.asarray(M).T + at, F, mat); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); max(p[0, 0], p[-1, 0]) < 1e-6 and bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def pod(r, mat, at=(0, 0, 0), M=np.eye(3), square=0.7, seg=32, name='pod'):
    """Something between a ball and a box: helmets, tanks, casings. square: 1 is a ball, 0.3 nearly a box."""
    o = ball(1, mat, seg=seg, name=name); V = co(o.data); V = np.sign(V) * np.abs(V) ** square; put(o.data, V * np.broadcast_to(r, 3) @ np.asarray(M).T + at); return o
def tuft(roots, dirs, length, r, mat, seg=5, n=7, curl=0.3, drop=0.5, spread=0.25, name='tuft'):
    """Locks of hair or feathers: each starts at a root, leaves along its direction and bends down."""
    L = []
    for p, d in zip(roots, dirs):
        d = unit(np.array(d, float) + rng.normal(0, spread, 3)); l = length * rng.uniform(0.75, 1.2); s = np.linspace(0, 1, n)[:, None]; side = rng.normal(0, curl, 3); P = np.array(p) + d * l * s + np.array([0, 0, -drop]) * l * s ** 2 + side * l * 0.35 * s ** 2; L.append(pipe(P, r * np.sin(np.clip(s[:, 0] * 0.86 + 0.14, 0, 1) * math.pi) ** 0.6 + r * 0.05, mat, seg, flat=0.6))
    return join(L, name)

def patch(T, c, d, w, h, mat, up=(0, 0, 1), lift=0.002, bulge=0.0, thick=0.004, n=12, round_=0.25, ease=1, name='patch'):
    """A piece of cloth or plate laid on what is worn: seen from c along d, w wide and h high. Pockets, flaps, badges, visors."""
    d = unit(np.array(d, float)); r_ = unit(np.cross(d, np.array(up, float))); u = np.cross(r_, d); g = np.linspace(-1, 1, n); A, B = np.meshgrid(g, g, indexing='ij'); X, Y = A * np.sqrt(1 - round_ * B ** 2 / 2) * w / 2, B * np.sqrt(1 - round_ * A ** 2 / 2) * h / 2; P, N = np.zeros((n, n, 3)), np.zeros((n, n, 3)); ok = np.zeros((n, n), bool); c = np.array(c, float)
    for i in range(n):
        for j in range(n):
            p, m = onto(T, c + r_ * X[i, j] + u * Y[i, j], d)
            if p is not None: P[i, j], N[i, j], ok[i, j] = p, m, True
    deep = np.median((P[ok] - c) @ d) if ok.any() else 0
    for i, j in zip(*np.nonzero(~ok)): P[i, j] = c + r_ * X[i, j] + u * Y[i, j] + d * deep; N[i, j] = -d
    for _ in range(ease): P[1:-1, 1:-1] = (P[1:-1, 1:-1] * 2 + P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 6; N[1:-1, 1:-1] = (N[1:-1, 1:-1] * 2 + N[:-2, 1:-1] + N[2:, 1:-1] + N[1:-1, :-2] + N[1:-1, 2:]) / 6
    N = unit(N * 0.7 - d * 0.3); V = P + N * (lift + bulge * ((1 - A ** 4) * (1 - B ** 4)))[..., None]; o = thing(name, V.reshape(-1, 3), [(i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j) for i in range(n - 1) for j in range(n - 1)], mat); bm = bmesh.new(); bm.from_mesh(o.data); sum((f.normal for f in bm.faces), Vector()).dot(Vector(d)) > 0 and bmesh.ops.reverse_faces(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return solid(o, ('SOLIDIFY', dict(thickness=thick, offset=1.0, use_rim=True)))
def plate(man, keep, planes, away, mat, plain=24, thick=0.010, bev=0.004, src=None, name='plate', trim=None):
    """Armour that follows the body: cut with clean straight edges. planes: (a point, the way that is cut off); trim: paint of a rim that looks out from below."""
    if trim: return [plate(man, keep, planes, away, mat, plain, thick, bev, src, name), plate(man, keep, [(np.array(a, float) + unit(np.array(n, float)) * 0.0075, n) for a, n in planes], (lambda V: away(V) - 0.004) if callable(away) else away - 0.004, trim, plain, thick, bev * 0.7, src, name)]
    q = man.cut(keep, name, src); put(q.data, blur(q.data, co(q.data), 0.5, plain)); V = co(q.data); put(q.data, V + normals(q.data) * np.broadcast_to(away(V) if callable(away) else away, len(V))[:, None]); bm = bmesh.new(); bm.from_mesh(q.data)
    for a, n in planes: bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=Vector(a), plane_no=Vector(n), clear_outer=True)
    seen, isles = set(), []      # only the piece itself: no crumbs where a cut grazed the skin
    for v in bm.verts:
        if v in seen: continue
        st, isle = [v], [v]; seen.add(v)
        while st: isle += [w for e in st.pop().link_edges for w in e.verts if w not in seen and not seen.add(w) and not st.append(w)]
        isles.append(isle)
    big = max(map(len, isles), default=0); bmesh.ops.delete(bm, geom=[v for i in isles if len(i) < 0.12 * big for v in i], context='VERTS')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0008); bm.to_mesh(q.data); bm.free(); q.data.materials.clear(); q.data.materials.append(mat); solid(q, ('SOLIDIFY', dict(thickness=thick, offset=1.0, use_rim=True)), ('BEVEL', dict(width=bev, segments=2, limit_method='ANGLE', angle_limit=0.9))); q.data.polygons.foreach_set('use_smooth', np.ones(len(q.data.polygons), bool)); return q

# ── keep and look ──────────────────────────────────────────────────────────────────────────
def master(L, name, folder):
    """All pieces as one solid with its paints, for castbake.py."""
    for o in L: soft(o)
    o = join(L, name); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); os.makedirs(folder, exist_ok=True); bpy.data.libraries.write(f'{folder}/{name}.blend', {o}, fake_user=True, compress=True); print('MASTER', name, len(o.data.vertices), 'corners,', len(o.data.polygons), 'triangles', flush=True); return o
def photograph(file, views, size=(620, 900), samples=64, wide=4):
    """views: (camera place, what it looks at, height of the picture in metres)."""
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]; sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0.62, 0.70, 0.82, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
    s = bpy.data.lights.new('sun', 'SUN'); s.energy = 3.4; s.angle = 0.05; s.color = (1, 0.93, 0.80); so = bpy.data.objects.new('sun', s); sc.collection.objects.link(so); so.rotation_euler = (math.radians(48), 0, math.radians(-38)); fl = thing('ground', [(-wide, -wide, 0), (wide, -wide, 0), (wide, wide, 0), (-wide, wide, 0)], [(0, 1, 2, 3)], stuff('ground', '#6f7a48', bump=0)); cd = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', cd); sc.collection.objects.link(c); sc.camera = c; sc.render.resolution_x, sc.render.resolution_y = size; out = []
    for i, (a, b, h) in enumerate(views): a, b = Vector(a), Vector(b); c.location = a; c.rotation_euler = (b - a).to_track_quat('-Z', 'Y').to_euler(); cd.type = 'ORTHO'; cd.ortho_scale = h if size[1] >= size[0] else h * size[0] / size[1]; sc.render.filepath = f'{file}-{i}.png'; bpy.ops.render.render(write_still=True); out.append(sc.render.filepath)
    im = [bpy.data.images.load(f) for f in out]; A = [np.array(q.pixels[:], np.float32).reshape(size[1], size[0], 4) for q in im]; W = np.concatenate(A, 1); q = bpy.data.images.new('sheet', W.shape[1], W.shape[0]); q.pixels.foreach_set(W.ravel()); q.filepath_raw = f'{file}.png'; q.file_format = 'PNG'; q.save(); [os.remove(f) for f in out]; [bpy.data.objects.remove(o) for o in (so, c, fl)]
