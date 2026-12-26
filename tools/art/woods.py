# Photographs the grown trees from where the match looks and from where the sun stands: colour, how much sun and sky every leaf gets, depth, which way is up.
# blender -b --factory-startup -P tools/art/woods.py -- <raw folder> <size> name …        TURNS=1,2,3 photographs from further round (steps of 45 degrees, into shot1, shot2 …; 0 is the first view)        LOOKS=1 also writes a lit PNG of each to look at
import bpy, sys, os, json, math, numpy as np
from mathutils import Vector, Matrix
raw, SIZE, *names = sys.argv[sys.argv.index('--') + 1:]; SIZE = int(SIZE); raw = os.path.abspath(raw); os.makedirs(raw + '/shot', exist_ok=True)
sc = bpy.context.scene; [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects)]
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_adaptive_sampling = False; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.transmission_bounces = 4; sc.cycles.use_denoising = False; sc.render.use_persistent_data = True
sc.view_settings.view_transform = 'Raw'; sc.render.film_transparent = True; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
P = 0.78; to = lambda x, y, z: Vector((x, -z, y)).normalized(); looks = lambda k: to(math.sin(math.pi / 4 * (1 + k)) * math.cos(P), math.sin(P), math.cos(math.pi / 4 * (1 + k)) * math.cos(P)); TURNS = [int(k) for k in os.environ.get('TURNS', '0').split(',')]; SUN = to(-0.55, 0.78, 0.36)
def basis(d): r = Vector((0, 0, 1)).cross(d).normalized(); return r, d.cross(r).normalized()
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = math.pi; sun.data.angle = math.radians(2.2); sun.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler(); sc.collection.objects.link(sun)
w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; wn = w.node_tree; wn.nodes.clear(); wo = wn.nodes.new('ShaderNodeOutputWorld'); bg = wn.nodes.new('ShaderNodeBackground'); tc = wn.nodes.new('ShaderNodeTexCoord'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); mr = wn.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value = -0.25; mr.inputs[2].default_value = 0.6; mr.inputs[3].default_value = 0.16; mr.inputs[4].default_value = 1.0
for a, b in [(tc.outputs['Generated'], sx.inputs[0]), (sx.outputs[2], mr.inputs[0]), (mr.outputs[0], bg.inputs[0]), (bg.outputs[0], wo.inputs[0])]: wn.links.new(a, b)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
def stuff(name, kind, translucent):
    """mode 0: real, mode 1: own colour, mode 2: depth, up, kind"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; K = t.links.new; mode = N('ShaderNodeValue'); mode.name = 'mode'; A = N('ShaderNodeAttribute'); A.attribute_name = 'tint'; out = N('ShaderNodeOutputMaterial'); d = N('ShaderNodeBsdfDiffuse'); K(A.outputs[0], d.inputs[0]); real = d
    if translucent: tr = N('ShaderNodeBsdfTranslucent'); K(A.outputs[0], tr.inputs[0]); mx = N('ShaderNodeMixShader'); mx.inputs[0].default_value = translucent; K(d.outputs[0], mx.inputs[1]); K(tr.outputs[0], mx.inputs[2]); real = mx
    e1 = N('ShaderNodeEmission'); K(A.outputs[0], e1.inputs[0]); g = N('ShaderNodeNewGeometry'); mid = N('ShaderNodeVectorMath'); mid.operation = 'SUBTRACT'; K(g.outputs['Position'], mid.inputs[0]); mid.name = 'mid'; dt = N('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.name = 'dir'; K(mid.outputs[0], dt.inputs[0]); mr = N('ShaderNodeMapRange'); mr.name = 'deep'; mr.clamp = False; K(dt.outputs['Value'], mr.inputs[0]); mr.inputs[3].default_value = 0; mr.inputs[4].default_value = 1
    s = N('ShaderNodeSeparateXYZ'); K(g.outputs['Normal'], s.inputs[0]); up = N('ShaderNodeMath'); up.operation = 'ABSOLUTE' if translucent else 'MAXIMUM'; K(s.outputs[2], up.inputs[0]); up.inputs[1].default_value = 0; c = N('ShaderNodeCombineXYZ'); K(mr.outputs[0], c.inputs[0]); K(up.outputs[0], c.inputs[1]); c.inputs[2].default_value = kind; e2 = N('ShaderNodeEmission'); K(c.outputs[0], e2.inputs[0])
    a = N('ShaderNodeMath'); a.operation = 'GREATER_THAN'; K(mode.outputs[0], a.inputs[0]); a.inputs[1].default_value = 0.5; b = N('ShaderNodeMath'); b.operation = 'GREATER_THAN'; K(mode.outputs[0], b.inputs[0]); b.inputs[1].default_value = 1.5; m1 = N('ShaderNodeMixShader'); K(a.outputs[0], m1.inputs[0]); K(real.outputs[0], m1.inputs[1]); K(e1.outputs[0], m1.inputs[2]); m2 = N('ShaderNodeMixShader'); K(b.outputs[0], m2.inputs[0]); K(m1.outputs[0], m2.inputs[1]); K(e2.outputs[0], m2.inputs[2]); K(m2.outputs[0], out.inputs[0]); return m
def body(name, V, I, C, mat):
    me = bpy.data.meshes.new(name); n, f = len(V) // 3, len(I) // 3; me.vertices.add(n); me.vertices.foreach_set('co', V); me.loops.add(f * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32)); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(f, dtype=np.int32) * 3); me.polygons.foreach_set('loop_total', np.full(f, 3, np.int32)); me.update(calc_edges=True); a = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C.reshape(-1, 3), np.ones((n, 1), np.float32)], 1).astype(np.float32).ravel()); me.materials.append(mat); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def setmode(v, mid=None, d=None, deep=1):
    for m in mats:
        nn = m.node_tree.nodes; nn['mode'].outputs[0].default_value = v
        if mid is not None: nn['mid'].inputs[1].default_value = mid; nn['dir'].inputs[1].default_value = d; nn['deep'].inputs[1].default_value = -deep; nn['deep'].inputs[2].default_value = deep
def shot(path, samples, sunny, sky): sc.cycles.samples = samples; sun.hide_render = not sunny; bg.inputs[1].default_value = sky; sc.render.filepath = path; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); os.remove(path); return a
for name in names:
    H = json.load(open(f'{raw}/{name}.grown.json')); B = open(f'{raw}/{name}.bin', 'rb').read(); arr = lambda s, t: np.frombuffer(B, t, s[1], s[0]); mats = [stuff('leaf', 1.0, 0.0 if H['needle'] else 0.34), stuff('bark', 0.0, 0)]; objs = {}
    for n, q in H['parts'].items(): V = arr(q['pos'], np.float32); C = arr(q['col'], np.float32) if q['col'] else np.tile(np.array(H['colour']['bark'], np.float32) * 0.8, len(V) // 3); objs[n] = body(n, V, arr(q['idx'], np.uint32), C, mats[0 if n == 'leaf' else 1])
    whats = ['full'] + ([] if H['needle'] and H['species'] != 'larch' or H['species'] in ('umbrella', 'coastal', 'datepalm', 'laurel', 'boxwood', 'reed', 'cattail') else ['wood'])
    for turn in TURNS:
      SHOT = f"{raw}/shot{turn or ''}"; os.makedirs(SHOT, exist_ok=True); out, info = {}, {}; tmp = f'{SHOT}/{name}.exr'
      for what in whats:
        for n, o in objs.items(): o.hide_render = what == 'wood' and n != 'bark'
        pts = np.concatenate([arr(q['pos'], np.float32).reshape(-1, 3)[::7] for n, q in H['parts'].items() if what == 'full' or n == 'bark'])
        for view, d in (('look', looks(turn)),) + ((('sun', SUN),) if not turn else ()):
            r, u = basis(d); lo, hi = zip(*[((pts @ np.array(v)).min(), (pts @ np.array(v)).max()) for v in (r, u, d)]); mid = r * float(lo[0] + hi[0]) / 2 + u * float(lo[1] + hi[1]) / 2 + d * float(lo[2] + hi[2]) / 2; hw, hh, deep = [float(b - a) / 2 for a, b in zip(lo, hi)]; hw *= 1.02; hh *= 1.02; S = SIZE if view == 'look' else SIZE // 2
            sc.render.resolution_x = sc.render.resolution_y = S; cam.data.ortho_scale = 2 * max(hw, hh); sc.render.pixel_aspect_x = 1; sc.render.pixel_aspect_y = 1
            # The picture fills its square whatever the shape of the tree: stretched here, set right again by the game.
            if hw >= hh: sc.render.pixel_aspect_x = hw / hh; cam.data.ortho_scale = 2 * hw
            else: sc.render.pixel_aspect_y = hh / hw; cam.data.ortho_scale = 2 * hh
            cam.matrix_world = Matrix.Translation(mid + d * 20) @ Matrix((r, u, d)).transposed().to_4x4(); cam.data.clip_start = 1; cam.data.clip_end = 60; key = what + '-' + view; g = lambda v: [v[0], v[2], -v[1]]; info[key] = {'at': g(mid), 'w': hw, 'h': hh, 'deep': deep}
            setmode(2, mid, d, deep); out[key + '-way'] = shot(tmp, 48, False, 0)
            if view == 'look': setmode(1); out[key + '-own'] = shot(tmp, 48, False, 0); setmode(0); out[key + '-sun'] = shot(tmp, 160, True, 0); out[key + '-sky'] = shot(tmp, 160, False, 1.0)
      np.savez(f'{SHOT}/{name}.npz', **{k: v.astype(np.float16) for k, v in out.items()}); json.dump({'name': name, 'species': H['species'], 'needle': H['needle'], 'tall': H['tall'], 'views': info}, open(f'{SHOT}/{name}.json', 'w')); print('WOODS', turn, name, list(info), flush=True)
    if os.environ.get('LOOKS') and turn == 0:
        a = out['full-look-sun'][..., :3] * np.array([1.0, .93, .78]) * 1.25 + out['full-look-sky'][..., :3] * np.array([.42, .47, .55]); al = out['full-look-sun'][..., 3:4]; v = info['full-look']; a = np.clip(a, 0, 1) ** (1 / 2.2); np.save(f'{raw}/shot/{name}.look.npy', np.concatenate([a, al], 2).astype(np.float32))
    for o in objs.values(): me = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.meshes.remove(me)
    for m in mats: bpy.data.materials.remove(m)
