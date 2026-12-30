"""The interface of each age, built as little objects and photographed from straight above: a panel, a button and a button that is pressed.
Corners keep their size, sides and middle are stretched (CSS border-image), so everything that must not be stretched sits in the corners.
  blender -b -P tools/art/frames.py -- <out folder> [ages, e.g. 135]      then: python tools/art/frames.py <out folder> public/ui"""
import sys, os, math
try: import bpy
except ImportError:
    from PIL import Image
    import numpy as np
    src, out = sys.argv[1:3]
    def tone(im, k, a):
        """Deeper and richer, so that light writing is easy to read on it; pressed ones glow without going white."""
        v = np.asarray(im, np.float32) / 255; c = v[..., :3]; g = c @ np.array([0.3, 0.59, 0.11], np.float32); c = g[..., None] + (c - g[..., None]) * (1.22 if a < 6 else 1.05); w = im.size[0]; d = np.minimum(*np.meshgrid(*[np.minimum(np.arange(w), w - 1 - np.arange(w))] * 2)) / w * 4; edge = {1: 0.52, 2: 0.42, 3: 0.30, 4: 0.46, 5: 0.42, 6: 0.33, 7: 0.36}[a]; m = np.clip((d - edge) / 0.06, 0, 1)[..., None]; g = (1.75 if a < 4 else 1.35 if a < 6 else 1.2) if k != 'on' else 1.5; c = np.clip(c, 0, 1); c = c ** g * m + np.clip(c * (1.0 if a < 3 else 1.18), 0, 1) ** (1.25 if a < 3 else 1.0) * (1 - m); return Image.fromarray((np.dstack([np.clip(c, 0, 1), v[..., 3]]) * 255 + 0.5).astype(np.uint8))
    for a in range(1, 8):
        for k in ('panel', 'btn', 'on'):
            f = f'{src}/{a}-{k}.png'
            if os.path.exists(f): im = tone(Image.open(f).convert('RGBA'), k, a); im.save(f'{out}/{k}{a}.webp', quality=84, method=6, alpha_quality=90)
    print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB'); sys.exit()
import random
from mathutils import Vector
args = sys.argv[sys.argv.index('--') + 1:]; out = args[0]; ages = [int(c) for c in (args[1] if len(args) > 1 else '1234567')]
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = True; s.render.film_transparent = True; s.view_settings.view_transform = 'Standard'; s.render.image_settings.color_mode = 'RGBA'
    try: p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in p.devices]; s.cycles.device = 'GPU'
    except Exception as e: print('cpu', e)
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(c); c.data.type = 'ORTHO'; c.data.ortho_scale = 4; c.location = (0, 0, 10); s.camera = c
    l = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.collection.objects.link(l); l.data.energy = 3.2; l.data.angle = 0.25; l.rotation_euler = (math.radians(38), math.radians(-34), 0); l.data.color = (1, 0.94, 0.85)
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; t = w.node_tree; bg = t.nodes['Background']; g = t.nodes.new('ShaderNodeTexGradient'); m = t.nodes.new('ShaderNodeMapping'); co = t.nodes.new('ShaderNodeTexCoord'); r = t.nodes.new('ShaderNodeValToRGB'); m.inputs['Rotation'].default_value = (0, 0, math.radians(-62)); t.links.new(co.outputs['Generated'], m.inputs[0]); t.links.new(m.outputs[0], g.inputs[0]); t.links.new(g.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], bg.inputs[0]); e = r.color_ramp.elements; e[0].color = (0.10, 0.11, 0.14, 1); e[1].color = (1, 0.97, 0.9, 1); e.new(0.45).color = (0.35, 0.36, 0.40, 1); bg.inputs[1].default_value = 0.75
    random.seed(5)
def mat(name, a, b, rough=0.6, metal=0.0, grain=(1.2, 14, 1), bump=0.25, glow=0, spots=0.0, coat=0.0):
    """Two colours mixed by grain; grain: how fine along x, y, z. bump: how rough to the touch."""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = grain; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = 0.66; r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.34; r.color_ramp.elements[1].position = 0.68; r.color_ramp.elements[0].color = (*a, 1); r.color_ramp.elements[1].color = (*b, 1)
    t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs['Vector']); t.links.new(n.outputs['Fac'], r.inputs[0]); col = r.outputs[0]
    if spots: n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 1.7; n2.inputs['Detail'].default_value = 6; r2 = t.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = 0.40; r2.color_ramp.elements[1].position = 0.62; r2.color_ramp.elements[0].color = (1 - spots,) * 3 + (1,); t.links.new(co.outputs['Object'], n2.inputs['Vector']); t.links.new(n2.outputs['Fac'], r2.inputs[0]); x = t.nodes.new('ShaderNodeMixRGB'); x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1; t.links.new(col, x.inputs[1]); t.links.new(r2.outputs[0], x.inputs[2]); col = x.outputs[0]
    t.links.new(col, p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat
    if bump: b_ = t.nodes.new('ShaderNodeBump'); b_.inputs['Strength'].default_value = bump; b_.inputs['Distance'].default_value = 0.05; t.links.new(n.outputs['Fac'], b_.inputs['Height']); t.links.new(b_.outputs[0], p.inputs['Normal'])
    if glow: t.links.new(col, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = glow
    return m
def put(o, m, bevel=0.0, seg=3):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'
    for f in o.data.polygons: f.use_smooth = True
    if bevel: o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def box(x, y, z, w, d, h, m, bevel=0.03, turn=0, seg=3): bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, 0, turn)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return put(o, m, bevel, seg)
def plate(points, z, h, m, bevel=0.03, seg=3):
    """A plate cut along points."""
    n = len(points); me = bpy.data.meshes.new('p'); me.from_pydata([(x, y, z) for x, y in points] + [(x, y, z + h) for x, y in points], [], [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); return put(o, m, bevel, seg)
def ring(outer, inner, z, h, m, bevel=0.03, seg=3):
    """A frame between two outlines with the same number of points."""
    n = len(outer); v = [(x, y, z + k) for k in (0, h) for l in (outer, inner) for x, y in l]; f = []
    for i in range(n): j = (i + 1) % n; f += [(2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i), (i, j, 2 * n + j, 2 * n + i), (n + j, n + i, 3 * n + i, 3 * n + j)]
    me = bpy.data.meshes.new('r'); me.from_pydata(v, [], f); o = bpy.data.objects.new('r', me); bpy.context.collection.objects.link(o); return put(o, m, bevel, seg)
def shape(r, cut=0.0, kind='round', n=8):
    """The outline of a square: half its width, and what its corners are like."""
    if kind == 'cut': return [(r - cut, r), (-(r - cut), r), (-r, r - cut), (-r, -(r - cut)), (-(r - cut), -r), (r - cut, -r), (r, -(r - cut)), (r, r - cut)]
    if kind == 'step': c, q = cut, []; [q.extend([(x * a - y * b, x * b + y * a) for x, y in ((r - 2 * c, r), (r - 2 * c, r - c), (r - c, r - c), (r - c, r - 2 * c), (r, r - 2 * c))][::-1]) for a, b in ((1, 0), (0, 1), (-1, 0), (0, -1))]; return q
    if kind == 'notch': return [(sx * (r - cut) + sx * cut * math.cos(t) * -1 + sx * cut, sy * (r - cut) + sy * cut * math.sin(t) * -1 + sy * cut) for sx, sy, ts in ((1, 1, 1), (-1, 1, -1), (-1, -1, 1), (1, -1, -1)) for t in ([i / n * math.pi / 2 for i in range(n + 1)][::ts])]
    return [((r - cut) * sx + cut * math.cos(t0 + i / n * math.pi / 2), (r - cut) * sy + cut * math.sin(t0 + i / n * math.pi / 2)) for sx, sy, t0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 1.5 * math.pi)) for i in range(n + 1)]
def ball(x, y, z, r, m, flat=0.6): bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=24, ring_count=12); o = bpy.context.object; o.scale.z = flat; return put(o, m)
def stick(a, b, r, m, rough=0.0, r2=None):
    a, b = Vector(a), Vector(b); d = b - a; bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r2 or r, depth=d.length, vertices=28, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object
    if rough: bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.loopcut_slide; bpy.ops.mesh.subdivide(number_cuts=14); bpy.ops.object.mode_set(mode='OBJECT'); t = bpy.data.textures.new('t', 'CLOUDS'); t.noise_scale = 0.35; k = o.modifiers.new('d', 'DISPLACE'); k.texture = t; k.strength = rough; k.texture_coords = 'GLOBAL'
    return put(o, m)
def rope(c, along, r, thick, turns, m):
    """A few turns of rope round a pole."""
    for i in range(turns): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=thick, major_segments=36, minor_segments=10, location=Vector(c) + Vector(along) * (i - (turns - 1) / 2) * thick * 1.9, rotation=Vector(along).to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object; o.rotation_euler.rotate_axis('X', 0.16); put(o, m)
FOUR = ((1, 1), (-1, 1), (-1, -1), (1, -1))
def build(a, k):
    P = k == 'panel'; on = k == 'on'; R = 1.93
    if a == 1:   # poles tied with rope, a hide stretched between them
        hide = mat('hide', *((0.30, 0.165, 0.070), (0.48, 0.29, 0.14)) if P else ((0.40, 0.23, 0.10), (0.60, 0.38, 0.19)) if not on else ((0.80, 0.52, 0.20), (0.98, 0.74, 0.36)), rough=0.85, grain=(2, 2.4, 2), bump=0.35, spots=0.45, glow=0.25 if on else 0); wood = mat('wood', (0.20, 0.115, 0.055), (0.40, 0.26, 0.14), rough=0.8, grain=(1.5, 9, 9), bump=0.6); wood2 = mat('wood2', (0.20, 0.115, 0.055), (0.40, 0.26, 0.14), rough=0.8, grain=(9, 1.5, 9), bump=0.6); cord = mat('cord', (0.50, 0.38, 0.20), (0.72, 0.58, 0.34), rough=0.9, grain=(9, 9, 9), bump=0.8)
        q, r = (1.62, 0.17) if P else (1.60, 0.21); plate(shape(1.66, 0.25), 0, 0.10, hide, 0.05)
        for s in (1, -1): stick((-1.96, s * q, 0.20), (1.96, s * q, 0.20), r, wood, 0.05); stick((s * q, -1.96, 0.42), (s * q, 1.96, 0.42), r * 0.94, wood2, 0.05)
        for x, y in FOUR: rope((x * q, y * q, 0.34), (0.707, 0.707 * x * y, 0), r * 1.62, 0.052, 3, cord); rope((x * q, y * q, 0.36), (0.707, -0.707 * x * y, 0), r * 1.62, 0.052, 3, cord)
    elif a == 2:   # oak planks held by wooden rails and iron nails
        c = ((0.115, 0.062, 0.026), (0.25, 0.145, 0.066)) if P else ((0.20, 0.115, 0.050), (0.38, 0.23, 0.11)) if not on else ((0.72, 0.42, 0.13), (0.95, 0.66, 0.27)); oak = mat('oak', *c, rough=0.62, grain=(0.8, 13, 3), bump=0.5, glow=0.22 if on else 0); rail = mat('rail', (0.19, 0.105, 0.045), (0.37, 0.22, 0.105), rough=0.6, grain=(0.9, 13, 3), bump=0.5); rail2 = mat('rail2', (0.17, 0.095, 0.04), (0.34, 0.20, 0.095), rough=0.6, grain=(13, 0.9, 3), bump=0.5); iron = mat('iron', (0.10, 0.10, 0.105), (0.24, 0.235, 0.23), rough=0.42, metal=0.9, grain=(4, 4, 4), bump=0.4)
        n = 5 if P else 3; box(0, 0, -0.05, 3.7, 3.7, 0.08, mat('gap', (0.02, 0.012, 0.006), (0.03, 0.018, 0.01), bump=0), 0)
        for i in range(n): d = 3.5 / n; box(0, -1.75 + d * (i + 0.5), 0.05, 3.6, d * 0.975, 0.12, oak, 0.03)
        w = 0.34 if P else 0.38
        for s in (1, -1): box(0, s * (R - w / 2), 0.20, 2 * R, w, 0.26, rail, 0.07); box(s * (R - w / 2), 0, 0.17, w * 0.98, 2 * R - 2 * w + 0.05, 0.22, rail2, 0.06)
        for x, y in FOUR: ball(x * (R - w / 2), y * (R - w / 2), 0.33, 0.105 if P else 0.12, iron)
    elif a == 3:   # oak bound with forged iron
        c = ((0.095, 0.050, 0.022), (0.20, 0.112, 0.050)) if P else ((0.17, 0.095, 0.042), (0.31, 0.185, 0.088)) if not on else ((0.74, 0.45, 0.13), (0.96, 0.68, 0.27)); oak = mat('oak', *c, rough=0.5, grain=(0.8, 12, 3), bump=0.4, glow=0.22 if on else 0); iron = mat('iron', (0.075, 0.077, 0.084), (0.21, 0.21, 0.212), rough=0.36, metal=0.85, grain=(2, 2, 2), bump=0.35); stud = mat('stud', (0.16, 0.155, 0.15), (0.42, 0.40, 0.38), rough=0.30, metal=1, grain=(5, 5, 5), bump=0.2)
        plate(shape(1.80, 0.10), 0, 0.12, oak, 0.03); ring(shape(R, 0.16), shape(R - 0.21, 0.10), 0.02, 0.24, iron, 0.055)
        for x, y in FOUR:
            z = 0.12; L = 0.92 if P else 0.98; pts = [(R, R), (R - L, R), (R - L - 0.12, R - 0.17), (R - L, R - 0.34), (R - 0.52, R - 0.36), (R - 0.60, R - 0.60), (R - 0.36, R - 0.52), (R - 0.34, R - L), (R - 0.17, R - L - 0.12), (R, R - L)]; pts = [(x * p, y * q) for p, q in pts]; plate(pts if x * y > 0 else pts[::-1], z, 0.17, iron, 0.045)
            for p, q in ((R - 0.20, R - 0.20), (R - L + 0.10, R - 0.17), (R - 0.17, R - L + 0.10)): ball(x * p, y * q, z + 0.17, 0.10 if p == q else 0.066, stud)
    elif a == 4:   # polished walnut with gilded mouldings
        c = ((0.060, 0.022, 0.012), (0.135, 0.055, 0.026)) if P else ((0.125, 0.030, 0.026), (0.21, 0.062, 0.045)) if not on else ((0.80, 0.48, 0.10), (1.0, 0.72, 0.25)); wal = mat('walnut', *c, rough=0.28, grain=(0.7, 7, 3), bump=0.10, coat=0.6, glow=0.25 if on else 0); gold = mat('gold', (0.78, 0.46, 0.13), (1.0, 0.72, 0.29), rough=0.24, metal=1, grain=(3, 3, 3), bump=0.12); dark = mat('dark', (0.045, 0.017, 0.010), (0.09, 0.036, 0.018), rough=0.3, grain=(1, 6, 3), bump=0.1, coat=0.6)
        plate(shape(1.8, 0.16), 0, 0.10, wal, 0.03); ring(shape(R, 0.22), shape(R - 0.17, 0.16), 0.03, 0.30, gold, 0.07, 4); ring(shape(R - 0.17, 0.16), shape(R - 0.29, 0.12), 0.02, 0.20, dark, 0.05, 4); ring(shape(R - 0.29, 0.12), shape(R - 0.36, 0.10), 0.03, 0.17, gold, 0.03, 4)
        for x, y in FOUR:
            c0 = R - 0.36; e = 0.17 if P else 0.19
            for i in range(4): t = math.pi / 4 + i * math.pi / 2; ball(x * c0 + math.cos(t) * e, y * c0 + math.sin(t) * e, 0.24, e * 0.82, gold, 0.42)
            ball(x * c0, y * c0, 0.30, e * 0.62, mat('gem', (0.45, 0.02, 0.03), (0.62, 0.05, 0.05), rough=0.08, grain=(1, 1, 1), bump=0, coat=1) if P else gold, 0.7)
    elif a == 5:   # steam: brass, rivets, leather in dark green
        c = ((0.020, 0.040, 0.030), (0.042, 0.075, 0.055)) if P else ((0.045, 0.032, 0.022), (0.095, 0.066, 0.042)) if not on else ((0.95, 0.50, 0.10), (1.0, 0.70, 0.26)); skin = mat('skin', *c, rough=0.42, grain=(5, 5, 5), bump=0.22, glow=0.35 if on else 0); brass = mat('brass', (0.66, 0.40, 0.12), (0.98, 0.70, 0.30), rough=0.24, metal=1, grain=(1.6, 1.6, 2), bump=0.08, spots=0.12); copper = mat('copper', (0.50, 0.20, 0.09), (0.86, 0.42, 0.22), rough=0.30, metal=1, grain=(3, 3, 3), bump=0.1)
        plate(shape(1.8, 0.2), 0, 0.10, skin, 0.03); ring(shape(R, 0.30), shape(R - 0.27, 0.22), 0.02, 0.22, brass, 0.06, 4); ring(shape(R - 0.27, 0.22), shape(R - 0.35, 0.18), 0.02, 0.13, copper, 0.03)
        for x, y in FOUR:
            pts = [(R - 0.02, R - 0.98), (R - 0.02, R - 0.30), (R - 0.10, R - 0.10), (R - 0.30, R - 0.02), (R - 0.98, R - 0.02), (R - 0.92, R - 0.36), (R - 0.60, R - 0.42), (R - 0.42, R - 0.60), (R - 0.36, R - 0.92)]; pts = [(x * p, y * q) for p, q in pts]; plate(pts if x * y > 0 else pts[::-1], 0.16, 0.13, brass, 0.04)
            for p, q in ((R - 0.27, R - 0.27), (R - 0.78, R - 0.18), (R - 0.18, R - 0.78)): ball(x * p, y * q, 0.29, 0.115 if p == q else 0.075, copper if p == q else brass)
            box(x * (R - 0.27), y * (R - 0.27), 0.355, 0.17, 0.028, 0.03, mat('slot', (0.05, 0.02, 0.01), (0.07, 0.03, 0.02), bump=0), 0, 0.6)
    elif a == 6:   # electric: black enamel, stepped nickel, cream glass
        c = ((0.013, 0.015, 0.020), (0.021, 0.024, 0.031)) if P else ((0.030, 0.035, 0.045), (0.050, 0.057, 0.070)) if not on else ((1.0, 0.80, 0.42), (1.0, 0.88, 0.58)); enamel = mat('enamel', *c, rough=0.16, grain=(1, 1, 1), bump=0.02, coat=1, glow=0.55 if on else 0); nickel = mat('nickel', (0.62, 0.60, 0.56), (0.86, 0.84, 0.79), rough=0.20, metal=1, grain=(0.6, 9, 3), bump=0.03); black = mat('black', (0.010, 0.010, 0.012), (0.018, 0.018, 0.02), rough=0.15, grain=(1, 1, 1), bump=0, coat=1); red = mat('red', (0.42, 0.030, 0.022), (0.52, 0.045, 0.030), rough=0.15, grain=(1, 1, 1), bump=0, coat=1)
        plate(shape(1.82, 0.13, 'step'), 0, 0.10, enamel, 0.02); ring(shape(R, 0.17, 'step'), shape(R - 0.12, 0.15, 'step'), 0.02, 0.25, nickel, 0.035); ring(shape(R - 0.12, 0.15, 'step'), shape(R - 0.20, 0.14, 'step'), 0.02, 0.16, black, 0.02); ring(shape(R - 0.20, 0.14, 'step'), shape(R - 0.245, 0.135, 'step'), 0.02, 0.20, nickel, 0.016)
        if P:
            for x, y in FOUR:
                for i, l in enumerate((0.52, 0.36, 0.20)): box(x * (R - 0.62 - l / 2 + 0.26), y * (R - 0.345 - i * 0.085), 0.12, l, 0.036, 0.05, red if i == 1 else nickel, 0.01)
    elif a == 7:   # modern: painted alloy with cut corners, screws, a rubber seal
        c = ((0.030, 0.034, 0.036), (0.042, 0.047, 0.050)) if P else ((0.060, 0.067, 0.070), (0.080, 0.088, 0.092)) if not on else ((0.95, 0.56, 0.08), (1.0, 0.66, 0.16)); face = mat('face', *c, rough=0.55, grain=(14, 14, 14), bump=0.06, glow=0.45 if on else 0); alloy = mat('alloy', (0.20, 0.215, 0.205), (0.28, 0.295, 0.28), rough=0.44, metal=0.35, grain=(12, 12, 12), bump=0.10, spots=0.18); seal = mat('seal', (0.010, 0.010, 0.011), (0.016, 0.016, 0.017), rough=0.7, grain=(1, 1, 1), bump=0); steel = mat('steel', (0.42, 0.43, 0.44), (0.62, 0.63, 0.64), rough=0.3, metal=1, grain=(6, 6, 6), bump=0.05)
        plate(shape(1.82, 0.42, 'cut'), 0, 0.10, face, 0.02); ring(shape(R, 0.50, 'cut'), shape(R - 0.20, 0.43, 'cut'), 0.02, 0.24, alloy, 0.045); ring(shape(R - 0.20, 0.43, 'cut'), shape(R - 0.27, 0.41, 'cut'), 0.02, 0.13, seal, 0.01)
        for x, y in FOUR:
            L = 0.98; pts = [(R, R - L), (R, R - 0.50), (R - 0.50, R), (R - L, R), (R - L + 0.12, R - 0.27), (R - 0.60, R - 0.27), (R - 0.27, R - 0.60), (R - 0.27, R - L + 0.12)]; pts = [(x * p, y * q) for p, q in pts]; plate(pts if x * y > 0 else pts[::-1], 0.14, 0.17, alloy, 0.03)
            ball(x * (R - 0.345), y * (R - 0.345), 0.29, 0.088, steel, 0.35)
for a in ages:
    for k in ('panel', 'btn', 'on'): clean(); build(a, k); s = bpy.context.scene; s.render.resolution_x = s.render.resolution_y = 320 if k == 'panel' else 224; s.render.filepath = f'{out}/{a}-{k}.png'; bpy.ops.render.render(write_still=True)
