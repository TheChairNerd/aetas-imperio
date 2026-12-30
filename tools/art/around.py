# Photographs the grown trees from all round, so that every tree of a match can be seen from its own side (the method of octahedral impostors, kept to the belt
# of heights from which the game's camera and the sun look down): colour, which way the leaves face, how deep they lie, how much sky reaches them.
#   blender -b --factory-startup -P tools/art/around.py -- <raw folder of grow.cjs> <size> <sides> name …        writes <raw>/around/<name>.npz + .json
# Sunlight is not in these pictures: the game works it out from the depths seen from the sun, so a tree may be turned any way.
import bpy, sys, os, json, math, time, numpy as np
from mathutils import Vector, Matrix
raw, SIZE, SIDES, *names = sys.argv[sys.argv.index('--') + 1:]; SIZE = int(SIZE); SIDES = int(SIDES); raw = os.path.abspath(raw); os.makedirs(raw + '/around', exist_ok=True)
HIGH = [18.0, 34.0, math.degrees(math.asin(0.78 / math.sqrt(0.55 ** 2 + 0.78 ** 2 + 0.36 ** 2))), 66.0]   # the third is the height of the sun
sc = bpy.context.scene; [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects)]
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'GPU'; c.use_adaptive_sampling = False; c.max_bounces = 6; c.diffuse_bounces = 3; c.transmission_bounces = 4; c.use_denoising = False; sc.render.use_persistent_data = True; c.pixel_filter_type = 'BLACKMAN_HARRIS'; c.filter_width = 1.2
sc.view_settings.view_transform = 'Raw'; sc.render.film_transparent = True; f = sc.render.image_settings; f.file_format = 'OPEN_EXR'; f.color_depth = '32'; f.color_mode = 'RGBA'
to = lambda x, y, z: Vector((x, -z, y)).normalized(); side = lambda a, h: to(math.sin(a) * math.cos(h), math.sin(h), math.cos(a) * math.cos(h))
def basis(d): r = Vector((0, 0, 1)).cross(d).normalized(); return r, d.cross(r).normalized()
w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; wn = w.node_tree; wn.nodes.clear(); wo = wn.nodes.new('ShaderNodeOutputWorld'); bg = wn.nodes.new('ShaderNodeBackground'); tc = wn.nodes.new('ShaderNodeTexCoord'); sx = wn.nodes.new('ShaderNodeSeparateXYZ'); mr = wn.nodes.new('ShaderNodeMapRange')
for i, v in ((1, -0.25), (2, 0.6), (3, 0.16), (4, 1.0)): mr.inputs[i].default_value = v
for a, b in [(tc.outputs['Generated'], sx.inputs[0]), (sx.outputs[2], mr.inputs[0]), (mr.outputs[0], bg.inputs[0]), (bg.outputs[0], wo.inputs[0])]: wn.links.new(a, b)
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type = 'ORTHO'; sc.collection.objects.link(cam); sc.camera = cam
def stuff(name, kind, through):
    """mode 0: lit, 1: own colour, 2: depth and kind, 3: which way it faces (towards the eye)"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; K = t.links.new; mode = N('ShaderNodeValue'); mode.name = 'mode'; A = N('ShaderNodeAttribute'); A.attribute_name = 'tint'; out = N('ShaderNodeOutputMaterial'); d = N('ShaderNodeBsdfDiffuse'); K(A.outputs[0], d.inputs[0]); real = d
    if through: tr = N('ShaderNodeBsdfTranslucent'); K(A.outputs[0], tr.inputs[0]); mx = N('ShaderNodeMixShader'); mx.inputs[0].default_value = through; K(d.outputs[0], mx.inputs[1]); K(tr.outputs[0], mx.inputs[2]); real = mx
    g = N('ShaderNodeNewGeometry'); mid = N('ShaderNodeVectorMath'); mid.operation = 'SUBTRACT'; mid.name = 'mid'; K(g.outputs['Position'], mid.inputs[0]); dt = N('ShaderNodeVectorMath'); dt.operation = 'DOT_PRODUCT'; dt.name = 'dir'; K(mid.outputs[0], dt.inputs[0]); mr = N('ShaderNodeMapRange'); mr.name = 'deep'; mr.clamp = False; K(dt.outputs['Value'], mr.inputs[0]); mr.inputs[3].default_value = 0; mr.inputs[4].default_value = 1; c = N('ShaderNodeCombineXYZ'); K(mr.outputs[0], c.inputs[0]); c.inputs[1].default_value = kind
    last = real
    for v, src in ((0.5, A.outputs[0]), (1.5, c.outputs[0]), (2.5, g.outputs['Normal'])):
        if v > 2: half = N('ShaderNodeVectorMath'); half.operation = 'MULTIPLY_ADD'; K(src, half.inputs[0]); half.inputs[1].default_value = half.inputs[2].default_value = (0.5, 0.5, 0.5); src = half.outputs[0]
        e = N('ShaderNodeEmission'); K(src, e.inputs[0]); q = N('ShaderNodeMath'); q.operation = 'GREATER_THAN'; K(mode.outputs[0], q.inputs[0]); q.inputs[1].default_value = v; mx = N('ShaderNodeMixShader'); K(q.outputs[0], mx.inputs[0]); K(last.outputs[0], mx.inputs[1]); K(e.outputs[0], mx.inputs[2]); last = mx
    K(last.outputs[0], out.inputs[0]); return m
def body(name, V, I, C, mat):
    me = bpy.data.meshes.new(name); n, f = len(V) // 3, len(I) // 3; me.vertices.add(n); me.vertices.foreach_set('co', V); me.loops.add(f * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32)); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(f, dtype=np.int32) * 3); me.polygons.foreach_set('loop_total', np.full(f, 3, np.int32)); me.update(calc_edges=True); a = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C.reshape(-1, 3), np.ones((n, 1), np.float32)], 1).astype(np.float32).ravel()); me.materials.append(mat); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def mode(v, mid=None, d=None, deep=1):
    for m in mats:
        nn = m.node_tree.nodes; nn['mode'].outputs[0].default_value = v
        if mid is not None: nn['mid'].inputs[1].default_value = mid; nn['dir'].inputs[1].default_value = d; nn['deep'].inputs[1].default_value = -deep; nn['deep'].inputs[2].default_value = deep
def shot(path, samples, sky): c.samples = samples; bg.inputs[1].default_value = sky; sc.render.filepath = path; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); os.remove(path); return a
for name in names:
    t0 = time.time(); H = json.load(open(f'{raw}/{name}.grown.json')); B = open(f'{raw}/{name}.bin', 'rb').read(); arr = lambda s, t: np.frombuffer(B, t, s[1], s[0]); mats = [stuff('leaf', 1.0, 0.0 if H['needle'] else 0.34), stuff('bark', 0.0, 0)]; objs = {}
    for n, q in H['parts'].items(): V = arr(q['pos'], np.float32); C = arr(q['col'], np.float32) if q['col'] else np.tile(np.array(H['colour']['bark'], np.float32) * 0.8, len(V) // 3); objs[n] = body(n, V, arr(q['idx'], np.uint32), C, mats[0 if n == 'leaf' else 1])
    pts = np.concatenate([arr(q['pos'], np.float32).reshape(-1, 3)[::5] for q in H['parts'].values()]); mid = Vector((0, 0, float(pts[:, 2].min() + pts[:, 2].max()) / 2)); R = float(np.linalg.norm(pts - np.array(mid), axis=1).max()) * 1.01; crown = arr(H['parts']['leaf' if 'leaf' in H['parts'] else next(iter(H['parts']))]['pos'], np.float32).reshape(-1, 3); heart = [float(v) for v in np.median(crown, 0)]; tmp = f'{raw}/around/{name}.exr'; out, rects = {k: [] for k in ('own', 'way', 'face', 'sky')}, []
    for h in HIGH:
        for s in range(SIDES):
            d = side(2 * math.pi * s / SIDES, math.radians(h)); r, u = basis(d); x, y = (pts - np.array(mid)) @ np.array(r), (pts - np.array(mid)) @ np.array(u); e = 2.5 / SIZE; hw, hh = float(x.max() - x.min()) / 2 * (1 + 2 * e), float(y.max() - y.min()) / 2 * (1 + 2 * e); cx, cy = float(x.max() + x.min()) / 2, float(y.max() + y.min()) / 2; rects.append([cx, cy, hw, hh])
            sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.pixel_aspect_x = hw / hh if hw >= hh else 1; sc.render.pixel_aspect_y = hh / hw if hh > hw else 1; cam.data.ortho_scale = 2 * max(hw, hh); cam.matrix_world = Matrix.Translation(mid + r * cx + u * cy + d * 20) @ Matrix((r, u, d)).transposed().to_4x4(); cam.data.clip_start = 1; cam.data.clip_end = 60   # each picture is filled by the tree, whatever its shape
            mode(1); out['own'].append(shot(tmp, 40, 0)); mode(2, mid, d, R); out['way'].append(shot(tmp, 40, 0)); mode(3); out['face'].append(shot(tmp, 40, 0)); mode(0); out['sky'].append(shot(tmp, 72, 1.0))
    np.savez(f'{raw}/around/{name}.npz', **{k: np.stack(v).astype(np.float16) for k, v in out.items()}); json.dump({'name': name, 'species': H['species'], 'tall': H['tall'], 'mid': mid.z, 'R': R, 'heart': [heart[0], heart[2], -heart[1]], 'sides': SIDES, 'high': HIGH, 'rects': rects}, open(f'{raw}/around/{name}.json', 'w')); print('AROUND', name, len(rects), 'views', round(time.time() - t0), 's', flush=True)
    for o in objs.values(): me = o.data; bpy.data.objects.remove(o, do_unlink=True); bpy.data.meshes.remove(me)
    for m in mats: bpy.data.materials.remove(m)
