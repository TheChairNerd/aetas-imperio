"""Puts the dressed 3D figures (cast.py drew them, TRELLIS.2 made them solid) and the public-domain animals onto light bodies with joints. Run inside Blender:
  KIT=bake blender -b --factory-startup -P tools/art/castbake.py -- bake <raw folder> <picture size> <folder with the solids> <name> [<name> ...]
Every figure is a list of parts: a solid with its picture (Solid), or gear built by folk.py. All parts share one picture. host.py says who is made of what."""
import os, sys
os.environ['KIT'] = 'bake'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from folkkit import *
import rig, host
from mathutils.bvhtree import BVHTree
RAW, SIZE, SRC, NAMES = argv[1], int(argv[2]), argv[3], argv[4:]; os.makedirs(RAW, exist_ok=True); sc.cycles.use_denoising = False; sc.render.bake.margin = 0

# ── a solid from a file ────────────────────────────────────────────────────────────────────
def load(path):      # masters made by hand (wardrobe.py) are .blend files, with their paints and with the player's colour marked
    before = set(bpy.data.objects); own = path[:-4] + '.blend'
    if os.path.exists(own):
        with bpy.data.libraries.load(own) as (a, b_): b_.objects = a.objects
        [sc.collection.objects.link(o) for o in b_.objects]; bpy.context.view_layer.update()
    else: bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]; load.light = None
    for o in new:      # a machine from yard.py brings its light body along
        if o.name.split('.')[0].endswith('-light'): load.light = o.data.copy(); bpy.data.objects.remove(o)
    new = [o for o in bpy.data.objects if o not in before]; L = [o for o in new if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in L: M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world.identity(); o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    for q in new:
        if q.name in bpy.data.objects and q is not o: bpy.data.objects.remove(q)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def dress(o):
    """The three ways to photograph a solid: its paint, its metal, and plain white for light and shape."""
    R = []
    for m in o.data.materials:
        t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); src = lambda k: (b.inputs[k].links[0].from_socket if b.inputs[k].is_linked else None)
        em = t.nodes.new('ShaderNodeEmission'); cc = t.nodes.new('ShaderNodeCombineColor'); c, me = src('Base Color'), src('Metallic'); flat = tuple(b.inputs['Base Color'].default_value); white = t.nodes.new('ShaderNodeBsdfDiffuse'); white.inputs[0].default_value = (0.75, 0.75, 0.75, 1); nrm = src('Normal')
        if me: t.links.new(me, cc.inputs[1])
        else: cc.inputs[1].default_value = b.inputs['Metallic'].default_value * (0 if c else 1)
        cc.inputs[0].default_value = float(m.name.startswith('team-')); cc.inputs[2].default_value = float(m.name.startswith('glow-'))
        if nrm: t.links.new(nrm, white.inputs['Normal'])
        if c and c.node.type == 'TEX_IMAGE': c.node.interpolation = 'Linear'
        R.append((t, em, cc, white, out, c, flat))
    def show_(what):
        for t, em, cc, white, out, c, flat in R:
            if what == 'light': t.links.new(white.outputs[0], out.inputs[0]); continue
            for l in list(em.inputs[0].links): t.links.remove(l)
            if what == 'paint':
                if c: t.links.new(c, em.inputs[0])
                else: em.inputs[0].default_value = flat
            else: t.links.new(cc.outputs[0], em.inputs[0])
            t.links.new(em.outputs[0], out.inputs[0])
    return show_
def remesh(me, voxel):
    """The outer skin of a solid, a hair thicker so that brims and hems survive, without crumbs that hang loose."""
    me = through(me, ('DISPLACE', dict(strength=voxel * 0.85, mid_level=0.0, direction='NORMAL')), ('REMESH', dict(mode='VOXEL', voxel_size=voxel, adaptivity=0)), ('SMOOTH', dict(factor=0.5, iterations=2)), ('TRIANGULATE', {})); return crumbs(me, 0.02)
def crumbs(me, least):
    """Takes away what hangs loose and is much smaller than the main piece."""
    bm = bmesh.new(); bm.from_mesh(me); seen, best = set(), []
    for v in bm.verts:
        if v.index in seen: continue
        st, isle = [v], []; seen.add(v.index)
        while st: q = st.pop(); isle.append(q); [(seen.add(e.other_vert(q).index), st.append(e.other_vert(q))) for e in q.link_edges if e.other_vert(q).index not in seen]
        best.append(isle)
    big = max((len(i) for i in best), default=0); bmesh.ops.delete(bm, geom=[v for i in best if len(i) < big * least for v in i], context='VERTS'); bm.to_mesh(me); bm.free(); return me
def thin_out(me, tris, vox): V = co(me); m2 = me.copy(); m2.materials.clear(); m2 = remesh(m2, np.ptp(V, 0).max() * vox); return through(m2, ('DECIMATE', dict(ratio=min(1.0, tris / max(1, len(m2.polygons))))))
def apart(me, V, S, B):
    """Takes away what ties one foot to another, or to the trunk: ground that was modelled along with the animal."""
    low = V[:, 1] < B['belly'] - 0.04 * B['back']; whose = np.where(S.w1 > 0.5, S.j1, 0); bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bad = [f for f in bm.faces if all(low[v.index] for v in f.verts) and len({int(whose[v.index]) for v in f.verts}) > 1]; bmesh.ops.delete(bm, geom=bad, context='FACES_ONLY'); bm.to_mesh(me); bm.free(); bad and print('  took', len(bad), 'ties away')
def stopped(me):
    """Closes the openings that cutting leaves, so that nobody looks into a sleeve."""
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return me
AX = np.array([[0, 0, 1.], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]); SIDE = [(0, 1), (0, 1), (2, 1), (2, 1), (0, 2), (0, 2)]; FLIP = [1, -1, -1, 1, 1, 1]
def charts(V, F, own, region, finer):
    """Cuts a light body into few large pieces that are seen from the front, the back, the sides, above and below, and lays them flat, upright and in proportion:
    straight lines stay straight, and the face gets more of the picture than the soles. Gives a flat place for every corner of every polygon."""
    V, T = np.asarray(V, float), np.array(F); a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]; n = np.cross(b - a, c - a); A = np.linalg.norm(n, axis=1) / 2; n /= 2 * A[:, None] + 1e-12; E = {}
    for i, t in enumerate(F):
        for j in range(3): E.setdefault((min(t[j], t[j - 1]), max(t[j], t[j - 1])), []).append(i)
    P = [(f[0], f[1], np.linalg.norm(V[e[0]] - V[e[1]])) for e, f in E.items() if len(f) == 2]; I = np.array([(p, q) for p, q, _ in P]); W = np.array([w for *_, w in P]); same = region[I[:, 0]] == region[I[:, 1]]; I, W = I[same], W[same]; fit_ = 1 - n @ AX.T; lab = fit_.argmin(1); tot = np.bincount(I.ravel(), np.repeat(W, 2), len(F)) + 1e-9
    for k in range(40):
        pull = np.zeros((len(F), 6)); np.add.at(pull, (I[:, 0], lab[I[:, 1]]), W); np.add.at(pull, (I[:, 1], lab[I[:, 0]]), W); new = (fit_ + 2.0 * (1 - pull / tot[:, None]) + (fit_ > 0.95) * 4).argmin(1); lab = np.where((np.arange(len(F)) + k) % 2 == 0, new, lab)
    def isles():
        r = np.arange(len(F)); ok = lab[I[:, 0]] == lab[I[:, 1]]; J = I[ok]
        while True:
            q = r.copy(); np.minimum.at(q, J[:, 0], r[J[:, 1]]); np.minimum.at(q, J[:, 1], r[J[:, 0]]); q = q[q]
            if (q == r).all(): return r
            r = q
    for _ in range(6):      # crumbs join the neighbour they share most border with
        r = isles(); size = np.bincount(r, A, len(F)); small = (size[r] < 0.0022 * A.sum()) & (size[r] > 0); m = small[I[:, 0]] != small[I[:, 1]]
        if not small.any(): break
        vote = np.zeros((len(F), 6)); s0 = np.where(small[I[:, 0]], I[:, 0], I[:, 1]); s1 = np.where(small[I[:, 0]], I[:, 1], I[:, 0]); np.add.at(vote, (r[s0[m]], lab[s1[m]]), W[m]); best = np.where(vote.sum(1) > 0, vote.argmax(1), -1); lab = np.where(small & (best[r] >= 0), best[r], lab)
    r = isles(); me = mesh(V, F, 'charts'); me.uv_layers.new(name='uv'); key = lab + 6 * region; bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges: f = [q.index for q in e.link_faces]; e.seam = bool(len(f) != 2 or r[f[0]] != r[f[1]])
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('charts', me); sc.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0.0); bpy.ops.object.mode_set(mode='OBJECT'); uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2).astype(float); vi = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', vi); vi = vi.reshape(-1, 3)
    for q in np.unique(r):
        m = r == q; l = lab[m][0]; U = uv[m].reshape(-1, 2); G = V[vi[m].ravel()]; T2 = G[:, SIDE[l]] * [FLIP[l], 1]; u, t = U - U.mean(0), T2 - T2.mean(0); H = u.T @ t; X, _, Y = np.linalg.svd(H); d = np.sign(np.linalg.det(X @ Y)); Q = X @ np.diag([1, d]) @ Y; w = u @ Q; p = w.reshape(-1, 3, 2); flat = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])).sum() / 2; uv[m] = p * math.sqrt(A[m].sum() / max(flat, 1e-12)) * np.average(finer[m], weights=A[m] + 1e-12) + q % 97
    me.uv_layers[0].data.foreach_set('uv', uv.astype(np.float32).ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=2.2 / SIZE, margin_method='FRACTION', shape_method='CONCAVE', rotate=True, rotate_method='CARDINAL'); bpy.ops.object.mode_set(mode='OBJECT'); out = np.empty(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', out); out = out.reshape(-1, 2); print('  charts', len(np.unique(r)), flush=True); loops = [list(p.loop_indices) for p in me.polygons]; assert all(tuple(me.polygons[i].vertices) == tuple(F[i]) for i in range(0, len(F), 97)); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return out, loops
def piece(V, F): k = np.unique(F); at = np.zeros(len(V), int); at[k] = np.arange(len(k)); return mesh(V[k], at[F], 'piece')
unit_ = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def nearest(P, Q):
    """For every point of Q the index of the nearest one in P."""
    from mathutils.kdtree import KDTree
    k = KDTree(len(P)); [k.insert(p, i) for i, p in enumerate(P.tolist())]; k.balance(); return np.array([k.find(q)[1] for q in Q.tolist()], int)
co = lambda me: (lambda a: (me.vertices.foreach_get('co', a), b2g(a.reshape(-1, 3)).astype(float))[1])(np.empty(len(me.vertices) * 3, np.float32))

def aligned(V):
    """The turn that lays a gun along x with its muzzle towards +x: the muzzle is the slender end, the stock the tall one."""
    e = np.ptp(V, 0); T = np.array([[0, 0, 1.0], [0, 1, 0], [-1, 0, 0]]) if e[2] > e[0] else np.eye(3); W = V @ T.T; x = W[:, 0]; a, b = np.percentile(x, 0), np.percentile(x, 100); high = lambda m: np.ptp(W[m, 1]) + np.std(W[m, 1]) if m.sum() > 3 else 0
    n = [high((x >= a + (b - a) * i / 8) & (x <= a + (b - a) * (i + 1) / 8)) for i in range(8)]; back = sum(n[:3]) < sum(n[5:]); return (np.diag([-1.0, 1, -1]) @ T) if back else T

class Part:
    """hi: the solid as it stands in its picture; lo: its light body there; then where every corner of lo goes in the game, how directions turn on the way, and its joints."""
    def __init__(s, hi, lo, show_, gain, cage): s.hi, s.lo, s.show, s.gain, s.cage = hi, lo, show_, gain, cage; s.V = co(lo); s.G = s.V.copy(); s.R = np.repeat(np.eye(3)[None], len(s.V), 0); s.J1 = np.zeros((len(s.V), 4)); s.J2 = np.zeros((len(s.V), 4))
    def joints(s, S, bend=True):
        J = np.array([p for _, p in S.J], float); role = np.array([host.ROLE[r] if r in host.ROLE else 0 for r, _ in S.J]); s.J1 = np.column_stack([J[S.j1], role[S.j1]]); w2 = np.where(S.w1 > 0, S.w2 / np.maximum(S.w1, 1e-6), 0) if bend else 0 * S.w1; sign = np.array([-1.0 if r == 'hock' else 1.0 for r, _ in S.J]); s.J2 = np.column_stack([np.where(S.j1 > 0, S.w1, 1.0), np.clip(w2, 0, 1) * sign[S.j2], J[S.j2][:, 1], J[S.j2][:, 2]])

class Build:
    """What a recipe of host.py works with."""
    def __init__(b, name): b.name, b.parts, b.f = name, [], folk.Fig(name); b.f.budget = {}; b.M = b.S = None; b.team = 'blue'; b.shift_hue = 0; b.drab = 1.0; b.camo = None; b.after = {}
    def solid(b, file, tris, gain=1.0, vox=0.0042, size=1.0, light=None):
        o = load(f'{SRC}/{file}.glb'); own_light = load.light; V = co(o.data); lo_ = np.array([(V[:, 0].min() + V[:, 0].max()) / 2, V[:, 1].min(), 0.0]); q = g2b(((V - lo_) * size).astype(np.float32)); o.data.vertices.foreach_set('co', q.ravel()); o.data.update(); sh = dress(o); own_light or o.data.polygons.foreach_set('use_smooth', np.ones(len(o.data.polygons), bool)); own_light and (own_light.vertices.foreach_set('co', g2b(((co(own_light) - lo_) * size).astype(np.float32)).ravel()), own_light.update()); L = light(o.data) if light else own_light or thin_out(o.data, tris, vox); ext = np.ptp(co(o.data), 0).max(); p = Part(o, L, sh, gain, 0.018 * ext); p.exact, p.made = os.path.exists(f'{SRC}/{file}.blend'), bool(own_light); b.parts.append(p); return p
    def person(b, file, tris=2100, size=1.0, weapon=-1, roles=('arm', 'off'), pose=None, seat=None, girth=1.10, crown=1.13, skirt=0.5, gain=1.0, look=None, tight=True):
        """A dressed figure. pose: {side: (hand goal in body heights from the feet, pole)}; seat: height of the hips when he sits astride."""
        box = {}
        def light(me):      # arms and body are cut apart first, so that no skin spans from a hand to the coat it touches
            V0 = co(me); M = rig.person(V0); m2 = me.copy(); m2.materials.clear(); m2 = remesh(m2, np.ptp(V0, 0).max() * 0.0042); V = co(m2); F = np.empty(len(m2.polygons) * 3, np.int32); m2.polygons.foreach_get('vertices', F); F = F.reshape(-1, 3); bpy.data.meshes.remove(m2)
            R = rig.split(V0, M); S = rig.skin_person(V0, M, R, weapon, roles, skirt, rig.arms(V, F, M, R)[nearest(V, V0)], tight); arms = [i for i, (r, _) in enumerate(S.J) if r in ('arm', 'off', 'bow', 'aim', 'draw')]; L, src = [], []
            near = nearest(V0, V); j1, w1 = S.j1[near], S.w1[near]; A = [(j1 == i) & (w1 > 0.35) for i in arms]; B = ~np.any([(j1 == i) & (w1 > 0.8) for i in arms], 0); n = sum(k[F].all(1).sum() for k in (B, *A))
            own = os.path.exists(f'{SRC}/{file}.blend')
            for k in (B, *A): m = through((stopped if own else lambda q: q)(crumbs(piece(V, F[k[F].all(1)]), 0.05)), ('DECIMATE', dict(ratio=min(1.0, tris / n)))); Q = co(m); src.append(near[np.flatnonzero(k)[nearest(V[k], Q)]]); L.append((Q, [tuple(q.vertices) for q in m.polygons])); bpy.data.meshes.remove(m)
            box.update(M=M, S=S, src=np.concatenate(src)); return mesh(*join(L), 'light')
        p = b.solid(file, tris, gain, light=light); M, S, src = box['M'], box['S'], box['src']; S.j1, S.w1, S.j2, S.w2, S.zone = (a[src] for a in (S.j1, S.w1, S.j2, S.w2, S.zone)); P = rig.Pose(p.V, S); H = M['H']; HANG = {s: ((s * 0.150, 0.415, 0.050), (s * 0.35, 0, -1.0)) for s in (-1, 1)}; pose = {**HANG, **(pose or {})}; hands = {}
        for i, (r, q) in enumerate(list(S.J)):
            if r not in ('arm', 'off', 'bow', 'aim', 'draw'): continue
            s = int(np.sign(q[0])); goal, pole = pose[s]; before = P.V.copy(); _, hands[s], Rf = rig.reach(P, i, M['hand'][s], np.array(goal) * H + [0, 0, M['mid']], pole)
        M['hand'] = {s: tuple(h) for s, h in hands.items()}; [rig.fist(P, S, M, s, np.array(h)) for s, h in M['hand'].items()]
        if seat is not None:
            for r, s in (('legA', -1), ('legB', 1)):
                i = rig.limb(S, r); foot = (s * 0.095 * H, rig.AN * H, M['mid']); rig.reach(P, i, foot, (s * 0.205 * H, (rig.HIP[1] - 0.375) * H, M['mid'] + 0.10 * H), (s * 0.55, 0.25, 1.0))
        rig.stout(P, S, M, girth, crown, size); k = M['k']
        if seat is not None:
            up = seat - rig.HIP[1] * H * k; P.V[:, 1] += up; S.J = [(r, (q[0], q[1] + up, q[2])) if r != 'body' else (r, q) for r, q in S.J]; M['hand'] = {s: (h[0], h[1] + up, h[2]) for s, h in M['hand'].items()}
            for r in ('legA', 'legB'): S.w1[S.j1 == rig.limb(S, r)] = 0; S.w2[S.j1 == rig.limb(S, r)] = 0; S.j1[S.j1 == rig.limb(S, r)] = 0
        P.V[:, 2] -= M['mid'] * k; S.J = [(r, (q[0], q[1], q[2] - M['mid'] * k)) if r != 'body' else (r, q) for r, q in S.J]; M['hand'] = {s: (h[0], h[1], h[2] - M['mid'] * k) for s, h in M['hand'].items()}
        p.H = H; p.G, p.R = P.V, P.R; p.joints(S, bend=True); b.M, b.S, b.H, b.k = M, S, H, k; b.y = (seat if seat is not None else rig.HIP[1] * H * k) - 0.02; return p
    def hand(b, side):
        """Where a weapon is held: its place, and the joint it follows (the forearm)."""
        i = next(i for i, (r, q) in enumerate(b.S.J) if r in ('arm', 'off', 'bow', 'aim', 'draw') and np.sign(q[0]) == side); r, q = b.S.J[i]; e = b.S.J[i + 1][1]; key = (r, tuple(round(float(v), 4) for v in q)); b.after[key] = (1.0, 1.0, e[1], e[2]); return tuple(b.M['hand'][side]), (r, q)
    def pike(b, side):
        """The same, for what keeps its own slant whatever the arm does: spears, staffs (and shields, see ward)."""
        h, (r, q) = b.hand(side); e = b.after[(r, tuple(round(float(v), 4) for v in q))]; r = 'pike' if side < 0 else 'ward'; b.after[(r, tuple(round(float(v), 4) for v in q))] = (h[1], h[2], e[2], e[3]); return h, (r, q)
    ward = pike
    def shift(b, d):
        """Moves the person who has just been made."""
        d = np.array(d, float); p = b.parts[-1]; p.G += d; p.J1[:, :3] += d * (p.J1[:, 3:] > 0); p.J2[:, 2:] += d[1:]; b.S.J = [(r, tuple(np.array(q) + d)) if r != 'body' else (r, q) for r, q in b.S.J]; b.M['hand'] = {s: tuple(np.array(h) + d) for s, h in b.M['hand'].items()}
    def beast(b, file, tris=2200, back=0.92, at=(0, 0, 0), tail=True, neck=None, cloth=0.0, gain=1.0, turn=0.0, legs=True, wide=1.0, trunk=False):
        p = b.solid(file, tris, gain); V = p.V; p.coat = file.startswith('z_')      # an animal of its own colour: a bluish coat is no player's colour
        if turn: c, s = math.cos(turn), math.sin(turn); Q = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); V = V @ Q.T; p.R = np.repeat(Q[None], len(V), 0)
        B = rig.beast(V, neck, trunk=trunk); k = back / B['back']; S = rig.skin_beast(V, B, tail, cloth, trunk); apart(p.lo, V, S, B); mz = (B['zF'] + B['zB']) / 2; mv = lambda q: (np.asarray(q, float) - [0, 0, mz]) * k * [wide, 1, 1] + at; p.G = mv(V); S.J = [(r, tuple(mv(q))) if r != 'body' else (r, q) for r, q in S.J]; p.joints(S, bend=True); b.B, b.bk = B, k; return p
    def thing(b, file, tris=900, long=1.0, axis=2, at=(0, 0, 0), ro=(0, 0, 0), hold=None, joint=None, gain=1.0, vox=0.005, barrel=False):
        """A tool, gun or engine: so long along its axis, turned, put at a place; it follows the given joint (as hand() returns it)."""
        p = b.solid(file, tris, gain, vox); V = p.V; T = aligned(V) if barrel else np.eye(3); V = V @ T.T; mid = (V.max(0) + V.min(0)) / 2; k = long / np.ptp(V, 0)[axis]; Q = ro if np.ndim(ro) == 2 else folk.rot(ro); c = np.array(hold, float) * np.ptp(V, 0) if hold is not None else np.array([0, -np.ptp(V, 0)[1] / 2, 0]); p.G = ((V - mid - c) * k) @ Q.T + np.array(at, float); p.R = np.repeat((Q @ T)[None], len(V), 0)
        if joint: (r, q) = joint; key = (r, tuple(round(float(v), 4) for v in q)); p.J1[:] = [*q, host.ROLE[r]]; p.J2[:] = b.after.get(key, (1, 0, 0, 0))
        else: p.J2[:, 0] = 1
        return p

# ── baking ─────────────────────────────────────────────────────────────────────────────────
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.01)); fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.13, 0.13, 0.07, 1); bpy.context.object.data.materials.append(fm); GROUND = bpy.context.object
def shoot(img, kind, samples, cage, **o): sc.cycles.samples = samples; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.6, margin=0, use_clear=True, target='IMAGE_TEXTURES', **o); a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)
def raster(P, A):
    """Which pixels a set of unfolded triangles covers, and a value of their corners there."""
    m = np.zeros((SIZE, SIZE), bool); out = np.zeros((SIZE, SIZE, A.shape[-1]), np.float32)
    for t, q in zip(P * SIZE - 0.5, A):
        lo_, hi_ = np.floor(t.min(0)).astype(int).clip(0, SIZE - 1), np.ceil(t.max(0)).astype(int).clip(0, SIZE - 1); x, y = np.meshgrid(np.arange(lo_[0], hi_[0] + 1), np.arange(lo_[1], hi_[1] + 1)); a, b, c = t; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d; v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; on = (u >= -0.01) & (v >= -0.01) & (u + v <= 1.01); s = np.s_[lo_[1]:hi_[1] + 1, lo_[0]:hi_[0] + 1]; m[s] |= on; out[s][on] = (q[0] * (1 - u - v)[..., None] + q[1] * u[..., None] + q[2] * v[..., None])[on]
    return m, out
def patches(P, f):
    """Camouflage: a soft random field in space, ranked so that a share of the surface can be asked for."""
    def field(X, seed):
        I = np.floor(X).astype(np.int64); u = X - I; u = u * u * (3 - 2 * u); out = 0
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1): h = ((I[..., 0] + dx) * 73856093 ^ (I[..., 1] + dy) * 19349663 ^ (I[..., 2] + dz) * 83492791 ^ seed * 2654435) & 0xffff; h = (h * 40503 + 12345) & 0xffff; out = out + h / 65535 * np.where(dx, u[..., 0], 1 - u[..., 0]) * np.where(dy, u[..., 1], 1 - u[..., 1]) * np.where(dz, u[..., 2], 1 - u[..., 2])
        return out
    if f == 0:      # wings of bare canvas: the player's colour on the wing tips, the nose and the tail
        x, z = np.abs(P[..., 0]), P[..., 2]; m = np.abs(P).sum(-1) > 1e-6; far = np.percentile(x[m], 99); lo, hi = np.percentile(z[m], [1, 99]); q = (z - lo) / (hi - lo); y = P[..., 1]; a, b_ = np.percentile(y[m], [1, 99]); return ((((x > far * 0.60) & (x < far * 0.86)) | (q < 0.17) | (q > 0.90)) & (y > a + 0.2 * (b_ - a))).astype(np.float32)
    if f < 0: z = P[..., 2]; m = np.abs(P).sum(-1) > 1e-6; lo, hi = np.percentile(z[m], [2, 98]); q = (z + 0.45 * P[..., 1] - lo) / (hi - lo) * -f; return np.abs((q % 1) - 0.5) * 2      # broad slanting bands instead
    n = field(P * f + 31, 1) + 0.35 * field(P * f * 2.3 + 57, 2); m = np.abs(P).sum(-1) > 1e-6; o = np.zeros(n.shape); o[m] = np.argsort(np.argsort(n[m])) / max(1, m.sum()); return o
def hue_mask(c, more=0):
    """How much a painted spot is the plain blue that stands for the player's colour, and that spot in grey."""
    s = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055).clip(0, 1); r, g, b = s[..., 0], s[..., 1], s[..., 2]; hi, lo_ = s.max(-1), s.min(-1); d = hi - lo_; sat = d / np.maximum(hi, 1e-4); h = np.where(hi == b, 4 + (r - g) / np.maximum(d, 1e-5), np.where(hi == r, 6 + (g - b) / np.maximum(d, 1e-5), 2 + (b - r) / np.maximum(d, 1e-5))) * 60 % 360
    w = rig.ss(200 - more, 212 - more, h) * rig.ss(292, 275, h) * rig.ss(0.165, 0.29, sat) * rig.ss(0.022, 0.065, d)
    if c.ndim < 3: return w
    # patchy cloth: where most of the neighbourhood is the player's colour, what lies between and is bluish at all belongs to it
    def blur(x, n=5):
        for ax in (0, 1): k = np.cumsum(np.pad(x, [(n + 1, n) if i == ax else (0, 0) for i in range(2)]), axis=ax); x = (np.take(k, np.arange(2 * n + 1, k.shape[ax]), ax) - np.take(k, np.arange(0, k.shape[ax] - 2 * n - 1), ax)) / (2 * n + 1)
        return x
    met = (s.max(-1) > 0.004).astype(np.float32); near = blur(w.astype(np.float32)) / np.maximum(blur(met), 0.05); return np.maximum(w, rig.ss(0.28, 0.52, near) * np.maximum(rig.ss(188 - more, 202 - more, h) * rig.ss(345, 325, h), rig.ss(0.10, 0.04, sat)) * rig.ss(0.93, 0.80, hi))

for nm in NAMES:
    t0 = time.time(); b = Build(nm); host.make(nm, b); f = b.f
    for key, J in f.J.items():      # gear: built by folk.py straight in its place
        o, sol, thin = fine(J); s = light(key, sol, thin, f.budget.get(key, 260)); lo_ = mesh(*s, 'low'); p = Part(o, lo_, None, 1.0, 0.030); p.J1[:] = [*key[1], host.ROLE[key[0]]]; p.J2[:] = b.after.get(key, (1, 0, 0, 0)); b.parts.append(p)
    # one flat pattern for all
    V, F, own, n = [], [], [], 0; hand = any(getattr(p, 'exact', False) for p in b.parts)
    if hand:
        for p in b.parts:
            if any(len(q.vertices) > 3 for q in p.lo.polygons): bm = bmesh.new(); bm.from_mesh(p.lo); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(p.lo); bm.free()
    for i, p in enumerate(b.parts):
        polys = [tuple(q.vertices) for q in p.lo.polygons]; k = np.linalg.norm(np.ptp(p.G, 0)) / max(1e-6, np.linalg.norm(np.ptp(p.V, 0))) * p.gain; W = p.V.copy()
        if i == 0 and b.S is not None: hd = b.S.J1 if hasattr(b.S, 'J1') else None
        V.append(W * k + [i * 9, 0, 0]); F += [tuple(q + n for q in x) for x in polys]; own += [i] * len(polys); n += len(p.V)
    if hand:
        VV, own_ = np.concatenate(V), np.array(own); C = VV[np.array(F)].mean(1); region, finer = np.zeros(len(F), int), np.ones(len(F))
        for i, p in enumerate(b.parts):
            m = own_ == i; k = np.linalg.norm(np.ptp(p.G, 0)) / np.linalg.norm(np.ptp(p.V, 0)) * p.gain; y = C[m, 1] / k / getattr(p, 'H', 1e9)
            if hasattr(p, 'H'): a = np.abs(C[m, 0] - i * 9) / k / p.H; g = np.where((y > 0.842) & (a < 0.09), 1, 0); g = np.where((y > 0.955) & (a < 0.09), 2, g); region[m] = g; finer[m] = np.choose(g, [1.0, 1.75, 1.25]) * np.where(y < 0.012, 0.45, 1.0)
            elif getattr(p, 'made', False): W3 = VV[np.array(F)[m]]; up_ = unit_(np.cross(W3[:, 1] - W3[:, 0], W3[:, 2] - W3[:, 0]))[:, 1]; region[m] = 3; finer[m] = np.where(up_ < -0.6, 0.35, np.where(up_ > 0.6, 1.15, 1.0))      # nobody sees the underside
            else: region[m] = 3; finer[m] = 1.1
        uv, loops = charts(VV, F, own, region, finer)
    me = mesh(np.concatenate(V), F); o = bpy.data.objects.new('flat', me); sc.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70), island_margin=0.0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=2.2 / SIZE, margin_method='FRACTION', shape_method='CONCAVE', rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    flat = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', flat); uv, loops = (uv, loops) if hand else (flat.reshape(-1, 2), [list(p.loop_indices) for p in me.polygons]); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    img = bpy.data.images.new('bake', SIZE, SIZE, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; mt = bpy.data.materials.new('target'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mt.node_tree.nodes.active = tn
    P = {k: np.zeros((SIZE, SIZE, 4), np.float32) for k in ('paint', 'mask', 'normal', 'sky')}; t1 = time.time(); GROUND.hide_render = False
    for i, p in enumerate(b.parts):
        m = p.lo; m.materials.clear(); m.uv_layers.new(name='uv') if not m.uv_layers else None; pf = [j for j, q in enumerate(own) if q == i]; m.uv_layers[0].data.foreach_set('uv', np.concatenate([uv[loops[j]] for j in pf]).astype(np.float32).ravel()); m.materials.append(mt); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.update(); p.o = bpy.data.objects.new('low', m); sc.collection.objects.link(p.o); p.o.hide_render = True; p.hi.hide_render = True
        T = [(loops[j][0], loops[j][a], loops[j][a + 1]) for j in pf for a in range(1, len(loops[j]) - 1)]; TV = [(q.vertices[0], q.vertices[a], q.vertices[a + 1]) for q in m.polygons for a in range(1, len(q.vertices) - 1)]; p.cover, p.turned = raster(uv[np.array(T)], p.R[np.array(TV)].reshape(len(TV), 3, 9)); p.spot = raster(uv[np.array(T)], p.G[np.array(TV)])[1] if b.camo else None
    for i, p in enumerate(b.parts):
        p.hi.hide_render = False
        for what in ('paint', 'mask', 'normal', 'sky'):
            (p.show or show)('light' if what in ('sky', 'normal') else what); bpy.ops.object.select_all(action='DESELECT'); p.hi.select_set(True); p.o.select_set(True); p.o.hide_render = False; bpy.context.view_layer.objects.active = p.o
            a = shoot(img, 'EMIT', 10, p.cage) if what in ('paint', 'mask') else shoot(img, 'NORMAL', 10, p.cage, normal_space='OBJECT') if what == 'normal' else shoot(img, 'DIFFUSE', 96, p.cage, pass_filter={'DIRECT', 'INDIRECT'})
            if what == 'normal':      # turned along with the limb
                g = a[..., :3] * 2 - 1; g = np.stack([g[..., 0], g[..., 2], -g[..., 1]], -1); g = np.einsum('yxij,yxj->yxi', p.turned.reshape(SIZE, SIZE, 3, 3), g); g /= np.linalg.norm(g, axis=-1, keepdims=True) + 1e-6; a[..., :3] = np.stack([g[..., 0], -g[..., 2], g[..., 1]], -1) * 0.5 + 0.5
            if what == 'mask' and p.show:
                q = P['paint'][..., :3]; w = hue_mask(q, b.shift_hue or (22 if b.camo else 0)); w = hue_mask(q, 44) if w[p.cover].mean() < (0.05 if b.drab < 1 or b.camo else 0.004) else w; w = a[..., 0].copy() if getattr(p, 'exact', False) else w; w = w * (b.team is not None and not getattr(p, 'coat', False)); a[..., 0] = w; top = q.max(-1); ref = np.median(top[p.cover & (w > 0.6)]) if (p.cover & (w > 0.6)).sum() > 60 else 0.25; light_ = np.clip(top / ref, 0.25, 2.0)[..., None]; grey = light_ * 0.434 * b.drab
                if b.camo and p.spot is not None and b.camo[2] == 0:      # canvas: wings go by their shape, the rest by any trace of blue, and the shade the picture model invented is flattened
                    x = np.abs(p.spot[..., 0]); far = np.percentile(x[p.cover], 99); wood = q[..., 0] > q[..., 2] * 1.35 + 0.004; w = np.where(~wood & ((x > far * 0.16) | (q[..., 2] > q[..., 0] * 1.06)), 1.0, w); foot = p.spot[..., 1]; w = np.where(foot < np.percentile(foot[p.cover], 1) + 0.20 * np.ptp(np.percentile(foot[p.cover], [1, 99])), q[..., 2] > np.maximum(q[..., 0], 0.01) * 1.5, w); light_ = 0.72 + 0.28 * np.clip(light_, 0.25, 1.4) ** 0.6; grey = light_ * 0.434 * b.drab
                if b.camo and p.spot is not None: c, much, fine_ = b.camo; k = (patches(p.spot, fine_) < much)[..., None].astype(np.float32); grey = grey * (1 - k) + light_ * np.array(c) * k; a[..., 0] = w * (1 - k[..., 0])
                if getattr(p, 'plain', False): grey = light_ * np.array([0.15, 0.155, 0.16]); a[..., 0] = 0
                P['paint'][..., :3] = np.where(p.cover[..., None], q * (1 - w[..., None]) + grey * w[..., None], q)
            on = p.cover & (a[..., :3].sum(-1) > 1e-5 if what in ('paint', 'normal') else True); P[what][on] = a[on]; P[what][on, 3] = 1; p.o.hide_render = True
        p.hi.hide_render = True
    # corners for the game
    out = {q: [] for q in ('V', 'N', 'UV', 'T', 'J1', 'J2')}; n = 0
    for p in b.parts:
        m = p.lo; vn = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('normal', vn); vn = np.einsum('nij,nj->ni', p.R, b2g(vn.reshape(-1, 3))); d = np.empty(len(m.loops) * 2, np.float32); m.uv_layers[0].data.foreach_get('uv', d); d = d.reshape(-1, 2); seen = {}
        for q in m.polygons:
            r = []
            for l in q.loop_indices:
                vi = m.loops[l].vertex_index; key = (vi, round(float(d[l][0]), 5), round(float(d[l][1]), 5))
                if key not in seen: seen[key] = n; n += 1; out['V'].append(p.G[vi]); out['N'].append(vn[vi]); out['UV'].append(d[l]); out['J1'].append(p.J1[vi]); out['J2'].append(p.J2[vi])
                r.append(seen[key])
            out['T'] += [(r[0], r[j], r[j + 1]) for j in range(1, len(r) - 1)]
    np.savez(f'{RAW}/{nm}.npz', **{k: v.astype(np.float16) for k, v in P.items()}, **{k: np.array(out[k], np.float32) for k in ('V', 'N', 'UV', 'J1', 'J2')}, T=np.array(out['T'], np.int32))
    print(f"DONE {nm}: {len(out['T'])} triangles, {len(out['V'])} corners, filled {(P['paint'][..., 3] > 0.5).mean():.2f}, team {P['mask'][..., 0].mean():.2f}, {t1 - t0:.1f} s to build, {time.time() - t1:.1f} s to bake", flush=True)
    for p in b.parts:
        for o in (p.hi, p.o): m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    bpy.data.images.remove(img); bpy.data.materials.remove(mt)
    for x in list(bpy.data.images): bpy.data.images.remove(x)
