"""Looks at the figures of folk.py, or bakes them onto light bodies. Run inside Blender; nothing is installed or saved there.
  blender -b --factory-startup -P tools/art/folkbake.py -- look <picture.png> <width> <height> <name> [<name> ...]     a photograph
  blender -b --factory-startup -P tools/art/folkbake.py -- bake <raw folder> <picture size> <name> [<name> ...]         then folkpack.py"""
import bpy, bmesh, sys, os, math, time
import numpy as np
from mathutils import Vector
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import folk
from folkkit import *

if MODE == 'look':
    out, W, H, names = argv[1], int(argv[2]), int(argv[3]), argv[4:]; low = os.environ.get('LOW'); x = z = 0; row = int(os.environ.get('ROW', 11)); big = 0; xs = []
    for i, nm in enumerate(names):
        f = folk.make(nm); wide = 1.25 if any(r[0] in ('neck', 'wheel') for r in f.J) else 0.78
        if i % row == 0: x = 0; z += 1.35 if i else 0
        x += wide / 2; ang = float(os.environ.get('TURN', '0.35')); c, s = math.cos(ang), math.sin(ang)
        for (role, piv), J in f.J.items():
            o, sol, thin = fine(J)
            if low: V, F = light((role, piv), sol, thin, f.budget.get((role, piv), 150)); bpy.data.objects.remove(o); me = mesh(V, F); me.materials.append(MAT[0]); o = bpy.data.objects.new('l', me); sc.collection.objects.link(o)
            o.rotation_euler = (0, 0, ang); o.location = (x, z, 0)
            if not low and role in ('arm', 'bow') and piv: pass
        x += wide / 2; xs.append(x); big = max(big, x)
    show('light'); s = bpy.data.lights.new('sun', 'SUN'); s.energy = 3.4; s.color = (1, 0.93, 0.80); s.angle = 0.03; so = bpy.data.objects.new('sun', s); sc.collection.objects.link(so); so.rotation_euler = Vector((-0.55, -0.5, 0.80)).to_track_quat('Z', 'Y').to_euler(); bg.inputs[0].default_value = (0.62, 0.74, 1.0, 1); mr.inputs[4].default_value = 0.85
    bpy.ops.mesh.primitive_plane_add(size=60); fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.10, 0.13, 0.045, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 1; bpy.context.object.data.materials.append(fm)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = float(os.environ.get('SCALE', big * 1.03)); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); e = float(os.environ.get('PITCH', '0.62')); d = Vector((0, -math.cos(e), math.sin(e))); co.location = Vector((big / 2, z / 2, float(os.environ.get('AT', '0.5')))) + d * 20; co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); sc.camera = co; sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = False; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True); print('PHOTO', out); sys.exit(0)

# ── baking ─────────────────────────────────────────────────────────────────────────────────
RAW, SIZE, NAMES = argv[1], int(argv[2]), argv[3:]; os.makedirs(RAW, exist_ok=True); sc.cycles.use_denoising = False; sc.render.bake.margin = 0
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -0.01)); fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.13, 0.13, 0.07, 1); bpy.context.object.data.materials.append(fm); GROUND = bpy.context.object
def pass_(img, kind, samples, **o): sc.cycles.samples = samples; bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=0.030, max_ray_distance=0.085, margin=0, use_clear=True, target='IMAGE_TEXTURES', **o); a = np.empty(SIZE * SIZE * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)
def own_pixels(P):
    """Which pixels a set of unfolded triangles covers."""
    m = np.zeros((SIZE, SIZE), bool)
    for t in P * SIZE - 0.5:
        lo_, hi_ = np.floor(t.min(0)).astype(int).clip(0, SIZE - 1), np.ceil(t.max(0)).astype(int).clip(0, SIZE - 1); x, y = np.meshgrid(np.arange(lo_[0], hi_[0] + 1), np.arange(lo_[1], hi_[1] + 1)); a, b, c = t; d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        u = ((x - a[0]) * (c[1] - a[1]) - (y - a[1]) * (c[0] - a[0])) / d; v = ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / d; m[lo_[1]:hi_[1] + 1, lo_[0]:hi_[0] + 1] |= (u >= -0.01) & (v >= -0.01) & (u + v <= 1.01)
    return m
for nm in NAMES:
    t0 = time.time(); f = folk.make(nm); keys = list(f.J); fines, shells, twin = [], [], {}
    for k in keys:
        same = next((j for j in keys[:keys.index(k)] if k[0] == j[0] == 'wheel' and np.sign(k[1][0]) == np.sign(j[1][0]) and j not in twin), None)
        o, sol, thin = fine(f.J[k]); fines.append(o)
        if same: twin[k] = same; shells.append(None)
        else: shells.append(light(k, sol, thin, f.budget.get(k, 150)))
    # one flat pattern for the whole figure; heads get more of it because portraits come close
    V, F, own = [], [], []; n = 0
    for i, (k, s) in enumerate(zip(keys, shells)):
        if s is None: continue
        g = 1.55 if k[0] == 'head' else 0.62 if k[0] == 'wheel' else 0.8 if k[0] in ('legA', 'legB') else 1.0; V.append(s[0] * g + [i * 5, 0, 0]); F += [tuple(q + n for q in x) for x in s[1]]; own += [i] * len(s[1]); n += len(s[0])
    me = mesh(np.concatenate(V), F); o = bpy.data.objects.new('flat', me); sc.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(72), island_margin=0.0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=2.4 / SIZE, margin_method='FRACTION', shape_method='CONCAVE', rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    uv = np.empty(len(me.loops) * 2, np.float32); me.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); li = np.array([l.vertex_index for l in me.loops]); loops = [list(p.loop_indices) for p in me.polygons]; bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
    img = bpy.data.images.new('bake', SIZE, SIZE, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'; mt = bpy.data.materials.new('target'); mt.use_nodes = True; tn = mt.node_tree.nodes.new('ShaderNodeTexImage'); tn.image = img; mt.node_tree.nodes.active = tn
    lows, cover = {}, {}
    for i, s in enumerate(shells):
        if s is None: continue
        m = mesh(*s, 'low'); m.uv_layers.new(name='uv'); pf = [j for j, q in enumerate(own) if q == i]; m.uv_layers['uv'].data.foreach_set('uv', np.concatenate([uv[loops[j]] for j in pf]).astype(np.float32).ravel()); m.materials.append(mt); m.polygons.foreach_set('use_smooth', np.ones(len(m.polygons), bool)); m.update(); lo = bpy.data.objects.new('low', m); sc.collection.objects.link(lo); lo.hide_render = True; lows[i] = lo; cover[i] = own_pixels(np.array([[uv[loops[j][0]], uv[loops[j][a]], uv[loops[j][a + 1]]] for j in pf for a in range(1, len(loops[j]) - 1)]))
    P = {k: np.zeros((SIZE, SIZE, 4), np.float32) for k in ('paint', 'mask', 'normal', 'sky')}; t1 = time.time()
    for what in ('paint', 'mask', 'normal', 'sky'):
        show('light' if what in ('sky', 'normal') else what)
        for i, lo in lows.items():
            bpy.ops.object.select_all(action='DESELECT'); fines[i].select_set(True); lo.select_set(True); lo.hide_render = False; bpy.context.view_layer.objects.active = lo
            a = pass_(img, 'EMIT', 12) if what in ('paint', 'mask') else pass_(img, 'NORMAL', 12, normal_space='OBJECT') if what == 'normal' else pass_(img, 'DIFFUSE', 128, pass_filter={'DIRECT', 'INDIRECT'}); on = cover[i] & (a[..., :3].sum(-1) > 1e-5 if what in ('paint', 'normal') else True); P[what][on] = a[on]; P[what][on, 3] = 1; lo.hide_render = True
    # corners for the game: split where the pattern is cut
    out = {q: [] for q in ('V', 'N', 'UV', 'T', 'J')}; n = 0; roles, piv = [k[0] for k in keys], np.array([k[1] for k in keys], np.float32)
    for i, k in enumerate(keys):
        src = keys.index(twin[k]) if k in twin else i; m = lows[src].data; vn = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('normal', vn); vn = b2g(vn.reshape(-1, 3)); co = np.asarray(shells[src][0]) + (np.array(k[1]) - np.array(keys[src][1])); d = np.empty(len(m.loops) * 2, np.float32); m.uv_layers['uv'].data.foreach_get('uv', d); d = d.reshape(-1, 2); seen = {}; idx = []
        for p in m.polygons:
            r = []
            for l in p.loop_indices:
                vi = m.loops[l].vertex_index; key = (vi, round(float(d[l][0]), 5), round(float(d[l][1]), 5))
                if key not in seen: seen[key] = n; n += 1; out['V'].append(co[vi]); out['N'].append(vn[vi]); out['UV'].append(d[l]); out['J'].append(i)
                r.append(seen[key])
            idx += [(r[0], r[j], r[j + 1]) for j in range(1, len(r) - 1)]
        out['T'] += idx
    np.savez(f'{RAW}/{nm}.npz', **{k: v.astype(np.float16) for k, v in P.items()}, V=np.array(out['V'], np.float32), N=np.array(out['N'], np.float32), UV=np.array(out['UV'], np.float32), T=np.array(out['T'], np.int32), J=np.array(out['J'], np.int32), pivot=piv, roles=np.array(roles))
    print(f"DONE {nm}: {sum(len(o.data.polygons) for o in fines)} fine faces, {len(out['T'])} triangles, {len(out['V'])} corners, filled {(P['paint'][..., 3] > 0.5).mean():.2f}, {t1 - t0:.1f} s to build, {time.time() - t1:.1f} s to bake", flush=True)
    for o in [*fines, *lows.values()]: m = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
    bpy.data.images.remove(img); bpy.data.materials.remove(mt)
