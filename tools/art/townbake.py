"""Puts the solid buildings of the ages (town.py drew them, TRELLIS.2 made them solid) onto light shells, with their paint and the light of the game's sun. Run inside Blender:
  blender -b --factory-startup -P tools/art/townbake.py -- <raw folder> <folder with the solids> <folder with the pictures> <age-type> [<age-type> ...]
Then tools/art/finish.py turns the raw folder into what the game loads, exactly as for the buildings of designs.py."""
import bpy, bmesh, sys, os, json, math, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
argv = sys.argv[sys.argv.index('--') + 1:]; RAW, SRC, PICS, JOBS = argv[0], argv[1], argv[2], argv[3:]; os.makedirs(RAW, exist_ok=True); q = 1 if os.environ.get('QUICK') else 0
SUN = np.array([-0.55, 0.78, 0.36]); SUN /= np.linalg.norm(SUN); g2b = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1); b2g = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
#        tiles  corners  picture  highest
SIZE = dict(hall=(4, 3600, 2048, 4.7), keep=(4, 3600, 2048, 5.2), beacon=(5, 4200, 2048, 7.0), market=(4, 3000, 1536, 2.6), workyard=(4, 3000, 1536, 3.0), college=(4, 3000, 1536, 3.4), airfield=(4, 3000, 1536, 2.6), cottage=(2, 1500, 1024, 2.3), cottage2=(2, 1500, 1024, 2.3),
            granary=(2, 1500, 1024, 2.3), sawpit=(2, 1500, 1024, 1.9), delving=(2, 1500, 1024, 2.2), outpost=(1, 900, 1024, 3.6), tower=(1, 1100, 1024, 3.4), guntower=(1, 1100, 1024, 3.6), abbey=(3, 2600, 1536, 4.0)); OTHER = (3, 2600, 1536, 3.0); WIDE = dict(outpost=1.15, tower=1.45, guntower=1.45)
SMOKY = dict(steam=('hall', 'cottage', 'cottage2', 'granary', 'sawpit', 'forge', 'plant', 'delving', 'workyard'), iron=('cottage', 'cottage2', 'forge', 'plant', 'workyard', 'granary'), glass=('forge', 'plant'), space=('forge',), dark=())

# ── the scene: the same sun and sky as bake.py ─────────────────────────────────────────────
sc = bpy.context.scene
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; sc.cycles.use_adaptive_sampling = False; sc.cycles.diffuse_bounces = 3; sc.cycles.max_bounces = 4; sc.view_settings.view_transform = 'Standard'; sc.cycles.sample_clamp_indirect = 4
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); cc = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); mr.inputs[1].default_value = -0.05; mr.inputs[2].default_value = 0.8; mr.inputs[3].default_value = 0.72; mr.inputs[4].default_value = 1.18; nt.links.new(mr.outputs[0], cc.inputs[1]); nt.links.new(cc.outputs[0], bg.inputs[0])
l = bpy.data.lights.new('sun', 'SUN'); l.energy = math.pi; l.color = (1, 0, 0); l.angle = math.radians(1.6); lamp = bpy.data.objects.new('sun', l); sc.collection.objects.link(lamp); lamp.rotation_euler = Vector(g2b(SUN)).to_track_quat('Z', 'Y').to_euler()
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.12)); floor = bpy.context.object; fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.15, 0.08, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0; floor.data.materials.append(fm)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam

def corners(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return b2g(a.reshape(-1, 3)).astype(float)
def faces(me): a = np.empty(len(me.polygons) * 3, np.int32); me.polygons.foreach_get('vertices', a); return a.reshape(-1, 3)
def place(me, V): me.vertices.foreach_set('co', g2b(V).astype(np.float32).ravel()); me.update()
def mesh(V, F, name='m'): me = bpy.data.meshes.new(name); me.from_pydata(g2b(np.asarray(V, float)).tolist(), [], np.asarray(F).tolist()); me.update(); return me
def load(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in before]; L = [o for o in new if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in L: M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world.identity(); o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active
    for x in new:
        if x.name in bpy.data.objects and x is not o: bpy.data.objects.remove(x)
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def dress(o):
    """Its paint, plain white (what was met at all), and the surface under the light."""
    R = []
    for m in o.data.materials:
        t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); c = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].is_linked else None; em = t.nodes.new('ShaderNodeEmission'); flat = tuple(b.inputs['Base Color'].default_value)
        for k, v in (('Metallic', 0), ('Roughness', 1), ('Specular IOR Level', 0), ('Alpha', 1)):
            for x in list(b.inputs[k].links): t.links.remove(x)
            b.inputs[k].default_value = v
        R.append((t, b, em, out, c, flat))
    def show(what):
        for t, b, em, out, c, flat in R:
            if what == 'light': t.links.new(b.outputs[0], out.inputs[0]); continue
            for x in list(em.inputs[0].links): t.links.remove(x)
            if what == 'paint' and c: t.links.new(c, em.inputs[0])
            else: em.inputs[0].default_value = flat if what == 'paint' else (1, 1, 1, 1)
            t.links.new(em.outputs[0], out.inputs[0])
    return show

def upright(V):
    """How far the plate is turned away from the grid: the narrowest box around its outline."""
    low = V[V[:, 1] < V[:, 1].min() + np.ptp(V[:, 1]) * 0.05][:, [0, 2]]; best = (9e9, 0)
    for a in np.radians(np.arange(-45, 45, 0.5)):
        c, s = math.cos(a), math.sin(a); r = low @ np.array([[c, -s], [s, c]]); e = np.ptp(np.percentile(r, [0.5, 99.5], axis=0), 0); best = min(best, (float(e.prod()), a))
    return best[1]
def turned(V, a): c, s = math.cos(a), math.sin(a); return np.stack([V[:, 0] * c + V[:, 2] * s, V[:, 1], V[:, 2] * c - V[:, 0] * s], 1)
def picture_of(o, half, mid):
    """What the building looks like from the corner the picture was drawn from."""
    N = 160; sc.render.resolution_x = sc.render.resolution_y = N; sc.render.resolution_percentage = 100; sc.render.film_transparent = True; sc.cycles.samples = 4; d = np.array([1, 0.82, 1.0]); d /= np.linalg.norm(d); cam.data.ortho_scale = half * 2; cam.location = Vector(g2b(mid + d * 30)); cam.rotation_euler = Vector(g2b(d)).to_track_quat('Z', 'Y').to_euler(); f = f'{RAW}/_look.png'; sc.render.filepath = f; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(f, check_existing=False); a = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(N, N, 4)[::-1]
def cropped(rgb, m, N=96):
    y, x = np.nonzero(m); y0, y1, x0, x1 = y.min(), y.max() + 1, x.min(), x.max() + 1; s = max(y1 - y0, x1 - x0); cy, cx = (y0 + y1) / 2, (x0 + x1) / 2; iy = np.clip((cy + (np.arange(N) + 0.5 - N / 2) / N * s).astype(int), 0, m.shape[0] - 1); ix = np.clip((cx + (np.arange(N) + 0.5 - N / 2) / N * s).astype(int), 0, m.shape[1] - 1); return np.where(m[iy][:, ix][..., None], rgb[iy][:, ix], 0.85)
def soft(a, k=3):
    """A little blurred, so that small shifts do not matter."""
    for _ in range(k): p = np.pad(a, 1, mode='edge'); a = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 2 * p[1:-1, 1:-1]) / 6
    return a
def alike(a, b):
    """How far two pictures agree: in colour, in where the fine work is, and in where the player's blue hangs."""
    def agree(x, y): x, y = x - x.mean((0, 1)), y - y.mean((0, 1)); return float((x * y).sum() / math.sqrt((x * x).sum() * (y * y).sum() + 1e-9))
    fine = lambda i: (lambda g: soft(np.hypot(np.diff(g, axis=0, append=g[-1:]), np.diff(g, axis=1, append=g[:, -1:])), 5))(i.mean(-1)); blue = lambda i: soft(np.clip(i[..., 2] - i[..., 0] - 0.18, 0, 0.5) * 2, 4); u, v = blue(a), blue(b); c = agree(a, b), agree(fine(a), fine(b)); return c[0] * 0.4 + c[1] * 0.35 + (agree(u, v) * 0.25 if u.max() > 0.12 else 0)
def front(o, name):
    """Which of its four sides stood towards the painter."""
    f = f'{PICS}/{name}.png'
    if not os.path.exists(f): return 0, []
    im = bpy.data.images.load(f, check_existing=False); W_, H = im.size; a = np.empty(W_ * H * im.channels, np.float32); im.pixels.foreach_get(a); a = a.reshape(H, W_, -1)[::-1, :, :3]; bpy.data.images.remove(im); step = W_ // 256; a = a[::step, ::step]; back = np.median(np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3)]), 0); m = np.abs(a - back).max(-1) > 0.13; want = cropped(a, m); V = corners(o.data); R, E = [], []
    lamp.hide_render = True; floor.hide_render = True
    for k in range(4):
        W = turned(V, k * math.pi / 2); place(o.data, W); mid = (W.max(0) + W.min(0)) / 2; r = picture_of(o, np.ptp(W, 0).max() * 0.95, mid); g = cropped(r[..., :3], r[..., 3] > 0.5); R.append(alike(want, g)); q_ = r[..., :3] * (r[..., 3:4] > 0.5); E.append(float(np.abs(np.diff(q_, axis=0)).mean() + np.abs(np.diff(q_, axis=1)).mean()))
    place(o.data, V); lamp.hide_render = False; floor.hide_render = False; E = np.array(E); R = np.array(R) + 0.14 * (E - E.min()) / max(1e-6, float(np.ptp(E)))      # what the painter saw is full of detail, what the model maker had to guess is plain
    return int(np.argmax(R)), [round(float(r), 2) for r in R]

def outside(V, F):
    """Only the faces somebody could see from above or from the side, turned the right way round."""
    tree = BVHTree.FromPolygons(V.tolist(), F.tolist()); A = V[F]; c = A.mean(1); n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); ln = np.linalg.norm(n, axis=1); n /= np.maximum(ln, 1e-12)[:, None]; eps = np.ptp(V, 0).max() * 4e-4
    D = [(math.cos(a) * math.cos(e), math.sin(e), math.sin(a) * math.cos(e)) for e, k in ((0.95, 6), (0.45, 9), (0.12, 9)) for a in np.arange(k) / k * 2 * math.pi + e] + [(0.01, 1, 0.01)]; D = np.array(D); D /= np.linalg.norm(D, axis=1, keepdims=True); DV = [Vector(d) for d in D]; keep, flip = np.zeros(len(F), bool), np.zeros(len(F), bool); dots = n @ D.T; order = np.argsort(-np.abs(dots), axis=1)
    for i in np.flatnonzero(ln > 1e-12):
        for j in order[i]:
            s = 1.0 if dots[i, j] > 0 else -1.0
            if abs(dots[i, j]) < 0.04: break
            if tree.ray_cast(Vector(c[i] + n[i] * s * eps), DV[j])[0] is None: keep[i] = True; flip[i] = s < 0; break
    G = F.copy(); G[flip] = G[flip][:, ::-1]; return G[keep], keep
def through(me, *mods):
    o = bpy.data.objects.new('t', me); sc.collection.objects.link(o)
    for t, a in mods:
        m = o.modifiers.new(t, t)
        for k, v in a.items(): setattr(m, k, v)
    r = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return r
def isles(V, F):
    """Which faces hang together: one number for each face, and the area of every isle."""
    up = np.arange(len(V))
    def root(i):
        while up[i] != i: up[i] = up[up[i]]; i = up[i]
        return i
    for a, b, c in F.tolist():
        ra = root(a); rb = root(b); up[rb] = ra; rc = root(c); up[rc] = ra
    r = np.array([root(i) for i in F[:, 0].tolist()], int); return r, np.bincount(r, areas(V, F), len(V))
def areas(V, F): return np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1) / 2
def closed(me, d, v):
    """Shaggy thatch is a heap of loose bundles: swollen until they touch, fused, and shrunk back. Gaps narrower than twice d are shut. Swelling comes first, because walls thinner than the grid would vanish."""
    r = through(me, ('DISPLACE', dict(strength=d, mid_level=0)), ('REMESH', dict(mode='VOXEL', voxel_size=v)), ('DISPLACE', dict(strength=-d, mid_level=0)), ('TRIANGULATE', {})); V, F = corners(r), faces(r); bpy.data.meshes.remove(r); return V, F
def crumbs(V, F, least):
    """Isles of faces that are too small to matter are left out."""
    r, s = isles(V, F); return F[s[r] > least]
def thinned(V, G, tris):
    """Fewer triangles. The house is thinned by itself; fences, racks and other loose slender things get a richer share, and what still falls to scraps is left out: its mark on the ground stays."""
    r, s = isles(V, G); big = s[r] > s.sum() * 0.12; out = [np.zeros((0, 3))], [np.zeros((0, 3), int)]; n = 0; lost = 0
    def add(v, f): nonlocal n; out[0].append(v); out[1].append(f + n); n += len(v)
    def fewer(F, k): ids = np.unique(F); at = np.zeros(len(V), int); at[ids] = np.arange(len(ids)); me = mesh(V[ids], at[F]); a = through(me, ('DECIMATE', dict(ratio=min(1.0, k / max(1, len(F))), use_collapse_triangulate=True))); v, f = corners(a), faces(a); bpy.data.meshes.remove(me); bpy.data.meshes.remove(a); return v, f
    loose = [G[r == i] for i in np.unique(r[~big])]; share = np.array([areas(V, F).sum() for F in loose]); part = min(0.42, 2.2 * share.sum() / s.sum()) if len(loose) else 0; add(*fewer(G[big], tris * (1 - part)))
    for F, a in zip(loose, share):
        k = tris * part * a / share.sum(); v, f = fewer(F, max(k, 12)); kept = areas(v, f).sum() / a if len(f) else 0
        if kept > 0.62: add(v, f)
        else: lost += 1
    return np.concatenate(out[0]), np.concatenate(out[1]), f'{len(loose)} loose things, {lost} left out'

def team_glow(c, age):
    """Where a spot is the plain blue of the player, and where it shines by itself."""
    s = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055).clip(0, 1); r, g, b = s[..., 0], s[..., 1], s[..., 2]; hi, lo = s.max(-1), s.min(-1); d = hi - lo; sat = d / np.maximum(hi, 1e-4); h = np.where(hi == b, 4 + (r - g) / np.maximum(d, 1e-5), np.where(hi == r, 6 + (g - b) / np.maximum(d, 1e-5), 2 + (b - r) / np.maximum(d, 1e-5))) * 60 % 360
    team = ss(199, 208, h) * ss(250, 240, h) * ss(0.44, 0.56, sat) * ss(0.30, 0.42, hi); warm = ss(14, 20, h) * ss(56, 50, h) * ss(0.55, 0.72, sat) * ss(0.84, 0.95, hi); cold = ss(0.86, 0.97, hi) * ss(0.30, 0.45, sat) * ss(155, 165, h) * ss(300, 290, h) * (1 - team) + ss(80, 95, h) * ss(160, 150, h) * ss(0.55, 0.7, sat) * ss(0.72, 0.85, hi)
    return team, np.clip(warm * (0.0 if age == 'dark' else 1.0) + (cold if age == 'space' else 0), 0, 1)

def true_blue(c, on):
    """The painter's blue is sometimes nearer to cyan: the player's paint is turned back to plain blue, or it would not take his colour."""
    s = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055).clip(0, 1); r, g, b = s[..., 0], s[..., 1], s[..., 2]; hi, lo = s.max(-1), s.min(-1); d = hi - lo; sat = d / np.maximum(hi, 1e-4); h = np.where(hi == b, 4 + (r - g) / np.maximum(d, 1e-5), 0) * 60; m = on & (hi == b) & (sat > 0.5) & (hi > 0.3) & (h > 186) & (h < 252)
    if m.sum() < on.sum() * 0.002: return c, 0
    mid = float(np.median(h[m])); turn = 219 - mid
    if mid > 209: return c, 0
    k = ss(mid - 22, mid - 14, h) * ss(mid + 26, mid + 14, h) * ss(0.36, 0.5, sat) * (hi == b); f = (h + turn * k) / 60; i = np.floor(f); u = f - i; p_, q_, t_ = lo, hi - d * u, lo + d * u; new = np.where((i == 3)[..., None], np.stack([p_, q_, hi], -1), np.stack([t_, p_, hi], -1)); s = np.where((k > 0.01)[..., None], new, s); return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4), round(turn)

def calm(c, but):
    """Loud paint gets quieter, as weathered brick and tile are; the player's colour and what shines stay."""
    s = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055).clip(0, 1); hi, lo = s.max(-1), s.min(-1); sat = (hi - lo) / np.maximum(hi, 1e-4); k = ss(0.38, 0.95, sat) * (1 - but); L = (s * [0.33, 0.52, 0.15]).sum(-1); s = L[..., None] + (s - L[..., None]) * (1 - 0.46 * k)[..., None]; s = (s * (1 - 0.10 * k)[..., None]).clip(0, 1); return np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)

BRICK = dict(iron=(0.205, 0.088, 0.055))      # the brick of an age, so that houses drawn on different days still belong together
def bricks(c, but, on, age):
    if age not in BRICK: return c
    s = np.where(c <= 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055).clip(0, 1); r, g, b = s[..., 0], s[..., 1], s[..., 2]; hi, lo = s.max(-1), s.min(-1); d = hi - lo; sat = d / np.maximum(hi, 1e-4)
    k = ss(0.20, 0.34, sat) * (r >= g) * (g >= b * 0.82) * ss(0.62, 0.40, (g - b) / np.maximum(d, 1e-5)) * ss(0.86, 0.72, hi) * ss(0.05, 0.10, hi) * (1 - but); m = on & (k > 0.6)
    if m.sum() < 400: return c
    med = np.median(c[m], axis=0).clip(0.004); new = np.array(BRICK[age]) * np.clip(c / med, 0.02, 6) ** 0.78; return c * (1 - k[..., None]) + new * k[..., None]

def covered(shell, first, PX):
    """The spots of the sheet that belong to the faces from the given one on (the plate)."""
    uv = np.empty(len(shell.loops) * 2, np.float32); shell.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * PX; M = np.zeros((PX, PX), bool)
    for p in list(shell.polygons)[first:]:
        a, b, c = (uv[i] for i in list(p.loop_indices)[:3]); lo = np.floor(np.minimum(np.minimum(a, b), c)).astype(int).clip(0, PX - 1); hi = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int).clip(0, PX); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or (hi <= lo).any(): continue
        y, x = np.mgrid[lo[1]:hi[1], lo[0]:hi[0]] + 0.5; u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; M[lo[1]:hi[1], lo[0]:hi[0]] |= (u >= 0) & (v >= 0) & (u + v <= 1)
    return M[::-1]
def grounded(paint, on, keep, age):
    """A yard far darker or lighter than the paving of its age comes back to that tone, and its blotches grow faint. Its lines and its dirt stay."""
    w = np.array([0.3, 0.55, 0.15]); L = (paint * w).sum(-1); s = on & (keep < 0.3)
    if s.sum() < 500: return paint
    med = max(float(np.median(L[s])), 1e-3); want = float((np.array(GROUND[ERA(age)][0]) * w).sum()) * 0.62
    if 0.7 < med / want < 1.2: return paint
    new = want * np.clip(L / med, 0.05, 12) ** 0.42; k = (new / np.maximum(L, 1e-4))[..., None]; lift = paint * k; g = (lift * w).sum(-1, keepdims=True); lift = g + (lift - g) * 0.6; m = (s & (L < 0.75))[..., None]; return np.where(m, lift, paint)

GROUND = dict(steam=((0.52, 0.47, 0.41), 0.5), iron=((0.42, 0.41, 0.39), 0.75), glass=((0.60, 0.61, 0.62), 0.8), space=((0.34, 0.35, 0.38), 0.8), dark=((0.20, 0.13, 0.08), 0), timber=((0.42, 0.38, 0.32), 0.42), river=((0.44, 0.34, 0.27), 0.36), coast=((0.58, 0.50, 0.38), 0.5), felt=((0.36, 0.28, 0.19), 0.6)); ERA = lambda a: a.rstrip('234')
def paving(want, age):
    """A square of paving (or trodden earth) a little below the plate: it is met wherever the solid itself has no ground."""
    rng = np.random.default_rng(3); col, slab = GROUND[ERA(age)]; N = 512; y, x = np.mgrid[0:N, 0:N] / N * want; tone = np.ones((N, N))
    for k in (4, 9, 21, 60): c = rng.random((k + 1, k + 1)); u, v = np.mgrid[0:N, 0:N] / N * k; i, j = u.astype(int), v.astype(int); a, b = u - i, v - j; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); tone += ((c[i, j] * (1 - a) + c[i + 1, j] * a) * (1 - b) + (c[i, j + 1] * (1 - a) + c[i + 1, j + 1] * a) * b - 0.5) * (0.30 if not slab else 0.13)
    if slab: i, j = (y / slab).astype(int), (x / slab + (0.5 if age == 'steam' else 0) * ((y / slab).astype(int) % 2)).astype(int); t = rng.random((64, 64)); tone *= 0.93 + 0.14 * t[i % 64, j % 64]; u, v = (y / slab) % 1, (x / slab + (0.5 if age == 'steam' else 0) * (i % 2)) % 1; gap = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) * slab; tone *= 0.62 + 0.38 * np.clip(gap / 0.022, 0, 1)
    px = np.ones((N, N, 4), np.float32); px[..., :3] = np.clip(tone[..., None] * np.array(col), 0, 1); im = bpy.data.images.new('paving', N, N, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(px.ravel()); h = want / 2; me = mesh([(-h, 0.012, -h), (-h, 0.012, h), (h, 0.012, h), (h, 0.012, -h)], [(0, 1, 2, 3)], 'paving'); uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.array([[0, 0], [0, 1], [1, 1], [1, 0]], np.float32).ravel())
    m = bpy.data.materials.new('paving'); m.use_nodes = True; t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); me.materials.append(m); o = bpy.data.objects.new('paving', me); sc.collection.objects.link(o); return o

def chimneys(V, F, tall, most):
    """The tops of what stands up thin and high."""
    N = 72; lo, hi = V[:, [0, 2]].min(0), V[:, [0, 2]].max(0); H = np.zeros((N, N)); A = V[F]; P = np.concatenate([A.reshape(-1, 3), A.mean(1), (A[:, 0] + A[:, 1]) / 2, (A[:, 1] + A[:, 2]) / 2, (A[:, 2] + A[:, 0]) / 2]); ij = ((P[:, [0, 2]] - lo) / (hi - lo) * (N - 1)).round().astype(int); np.maximum.at(H, (ij[:, 0], ij[:, 1]), P[:, 1]); out, cell = [], (hi - lo).mean() / N; r = max(2, round(0.30 / cell))
    for i, j in sorted(np.argwhere(H > tall * 0.45).tolist(), key=lambda q: -H[q[0], q[1]]):
        x, z = lo[0] + i * cell, lo[1] + j * cell
        if any(math.hypot(x - a, z - c) < 0.34 for a, _, c in out): continue
        W = H[max(0, i - r):i + r + 1, max(0, j - r):j + r + 1]; top = (W > H[i, j] - 0.12).mean(); ring = np.concatenate([H[max(0, i - r), max(0, j - r):j + r + 1], H[min(N - 1, i + r), max(0, j - r):j + r + 1]])
        if 0.02 < top < 0.34 and np.median(ring) < H[i, j] - 0.28: out.append((x, float(H[i, j]) + 0.03, z))
        if len(out) >= most: break
    return [[round(float(c), 3) for c in p] for p in out]

for job in JOBS:
    t0 = time.time(); age, kind = job.split('-'); tiles, tris, PX, most = SIZE.get(kind, OTHER); o = load(f'{SRC}/{job}.glb'); show = dress(o); V = corners(o.data); V = turned(V, -upright(V)); V -= (V.max(0) + V.min(0)) / 2; place(o.data, V); show('paint'); k, how = front(o, job); V = turned(V, k * math.pi / 2)
    # the plate: as wide as the plot, its top just above the grass
    F = faces(o.data); A = V[F]; c = A.mean(1); n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); ar = np.linalg.norm(n, axis=1) / 2; ny = np.abs(n[:, 1]) / np.maximum(ar * 2, 1e-12); y0, tall = V[:, 1].min(), np.ptp(V[:, 1]); low = V[V[:, 1] < y0 + tall * 0.08]; e0, e1 = np.percentile(low[:, [0, 2]], 0.3, axis=0), np.percentile(low[:, [0, 2]], 99.7, axis=0); wide = e1 - e0
    rim = (ny > 0.9) & (c[:, 1] < y0 + tall * 0.2) & ((np.minimum(c[:, [0, 2]] - e0, e1 - c[:, [0, 2]]) / wide).min(1) < 0.16); hs, ed = np.histogram(c[rim, 1], 60, (y0, y0 + tall * 0.2), weights=ar[rim]); hs[0] = 0; h2 = np.convolve(hs, np.ones(3), 'same'); peak = int(np.flatnonzero(h2 > h2.max() * 0.34).max()) if hs.max() > 0 else 0      # a thin flap may lie around the slab: the slab is the highest of the wide steps
    top = float(np.average(c[rim, 1], weights=ar[rim] * (np.abs(c[rim, 1] - ed[peak]) < tall * 0.012 + 1e-6) + 1e-12)) if rim.any() and hs.max() > 0 else y0
    slab = V[(V[:, 1] > top - tall * 0.008) & (V[:, 1] < top + tall * 0.07)][:, [0, 2]]
    if len(slab) > 200: b0, b1 = np.percentile(slab, 0.3, axis=0), np.percentile(slab, 99.7, axis=0); e0, e1 = (b0, b1) if ((b1 - b0) > wide * 0.72).all() else (e0, e1); wide = e1 - e0
    want = WIDE.get(kind, tiles - 0.08); sxz = want / wide; sy = min(float(sxz.mean()), most / max(1e-6, tall - (top - y0))); mid = (e0 + e1) / 2; V = np.stack([(V[:, 0] - mid[0]) * sxz[0], (V[:, 1] - top) * sy + 0.035, (V[:, 2] - mid[1]) * sxz[1]], 1); place(o.data, V); tall = float(V[:, 1].max())
    # the shell: what can be seen, without the plate, thinned out; and a clean plate of its own
    for shut in ((0.011, 0.008),) if age == 'dark' else ((0.007, 0.0055), (0.020, 0.008), (0.034, 0.010)):      # open windows with rooms behind them can keep the shell from getting thin: then they are shut, and stay as a picture
        V, F = closed(o.data, shut[0] * tiles, shut[1] * tiles); G, _ = outside(V, F); on = V[G][:, :, 1].mean(1) > 0.075; G = G[on | (V[G][:, :, 1].max(1) > 0.13)]; G = crumbs(V, G, 0.0012 * tiles); LV, LF, note = thinned(V, G, tris)
        if len(LF) < tris * 1.35: break
    LV[:, 1] = np.where(LV[:, 1] < 0.10, np.minimum(LV[:, 1], 0.0), LV[:, 1]); half = np.array([want / 2, want / 2]); m = 5 if age == 'dark' else 2; g = np.linspace(-1, 1, m + 1); PV = np.array([(x * half[0], 0.035, z * half[1]) for x in g for z in g]); PF = np.array([t for i in range(m) for j in range(m) for a in [i * (m + 1) + j] for t in ((a, a + 1, a + m + 2), (a, a + m + 2, a + m + 1))]); edge = np.maximum(np.abs(np.repeat(g, m + 1)), np.abs(np.tile(g, m + 1))) > 0.99
    SV = np.concatenate([LV, PV]); SF = np.concatenate([LF, PF + len(LV)]); fade = np.concatenate([np.ones(len(LV)), np.where(edge, 0.0 if age == 'dark' else 1.0, 1.0)]); shell = mesh(SV, SF, 'shell'); so = bpy.data.objects.new('shell', shell); sc.collection.objects.link(so)
    bpy.ops.object.select_all(action='DESELECT'); so.select_set(True); bpy.context.view_layer.objects.active = so; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=3 / PX, margin_method='FRACTION', shape_method='CONCAVE', rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    shell.polygons.foreach_set('use_smooth', np.zeros(len(shell.polygons), bool)); img = bpy.data.images.new('bake', PX, PX, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; mt = bpy.data.materials.new('shell'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mt.node_tree.nodes.active = tn; shell.materials.append(mt); t1 = time.time()
    def bake(kind, samples, **a): sc.cycles.samples = samples; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.06, max_ray_distance=0.20, margin=0, use_clear=True, target='IMAGE_TEXTURES', **a); x = np.empty(PX * PX * 4, np.float32); img.pixels.foreach_get(x); return x.reshape(PX, PX, 4)[::-1].copy()
    pave = paving(want, age); show2 = dress(pave); show2('paint'); show('paint'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); pave.select_set(True); so.select_set(True); bpy.context.view_layer.objects.active = so; lamp.hide_render = True; paint = bake('EMIT', 8 if q else 16)[..., :3]; show('white'); show2('white'); hit = bake('EMIT', 4)[..., 0]; show('light'); show2('light'); lamp.hide_render = False; direct = bake('DIFFUSE', 24 if q else 64, pass_filter={'DIRECT'}); bounce = bake('DIFFUSE', 32 if q else 128, pass_filter={'INDIRECT'})
    paint, turn = true_blue(paint, hit > 0.6); team, glow = team_glow(paint, age); paint = calm(paint, np.maximum(team, glow)); paint = bricks(paint, np.maximum(team, glow), hit > 0.6, age); paint = grounded(paint, covered(shell, len(LF), PX), np.maximum(team, glow), age); bright = paint.max(-1); spot = (team > 0.6) & (hit > 0.6); ref = np.median(bright[spot]) if spot.sum() > 60 else 0.5; grey = np.clip(bright / ref, 0.3, 1.7)[..., None] * 0.42; paint = paint * (1 - team[..., None]) + grey * team[..., None]
    # corners for the game
    uv = np.empty(len(shell.loops) * 2, np.float32); shell.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); PV_, NO, UV, FD, T, seen = [], [], [], [], [], {}
    for p in shell.polygons:
        no = b2g(np.array(p.normal[:])); t = []
        for li in p.loop_indices:
            vi = shell.loops[li].vertex_index; key = (vi, round(float(uv[li][0]), 5), round(float(uv[li][1]), 5))
            if key not in seen: seen[key] = len(PV_); PV_.append(SV[vi]); NO.append(np.zeros(3)); UV.append(uv[li]); FD.append(fade[vi])
            NO[seen[key]] = NO[seen[key]] + no * p.area; t.append(seen[key])
        T += [(t[0], t[j], t[j + 1]) for j in range(1, len(t) - 1)]
    NO = np.array(NO); NO /= np.linalg.norm(NO, axis=1, keepdims=True) + 1e-9; smoke = chimneys(V, G, tall, 1 if tiles < 3 else 3 if kind in ('forge', 'plant') else 2) if kind in SMOKY.get(age, ()) else []
    np.savez(f'{RAW}/{job}.npz', paint=paint.astype(np.float16), mask=np.stack([team, glow, hit], -1).astype(np.float16), sun=direct[..., 0].astype(np.float16), sky=(direct[..., 1] + bounce[..., 1]).astype(np.float16), bounce=bounce[..., 0].astype(np.float16), V=np.array(PV_), NO=NO, UV=np.array(UV), WV=np.zeros(len(PV_)), FD=np.array(FD), T=np.array(T, np.int32), scale=1.0); json.dump(dict(green=[], smoke=smoke, fire=[], tall=tall, scale=1.0), open(f'{RAW}/{job}.json', 'w'))
    print(f'DONE {job}: side {k} {how}, plate top {(top - y0) / np.ptp(corners(o.data)[:, 1] / sy + 1e-9):.2f}, {tall:.2f} tall, stretched {sxz[0] / sxz[1]:.2f}, {len(T)} triangles ({note}), {len(PV_)} corners, team {(team * hit).mean():.3f}, glow {(glow * hit).mean():.3f}, blue turned by {turn}, {len(smoke)} chimneys, {t1 - t0:.1f} s to build, {time.time() - t1:.1f} s to bake', flush=True)
    for x in (o, so, pave): d = x.data; bpy.data.objects.remove(x); bpy.data.meshes.remove(d)
    bpy.data.materials.remove(mt)
    for x in list(bpy.data.images): bpy.data.images.remove(x)
