"""Real smoke for the game: billows rendered as volumes under the game's own sun, seen from the game's own eye, packed as one sheet.
blender -b --factory-startup -P tools/art/smoke.py -- <out.npy> [first] [last]      rows = different billows, columns = their life. R = sunlight, G = sky light, A = how thick."""
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; ROWS, COLS, S = 4, 8, 192; first, last = (int(a[1]), int(a[2])) if len(a) > 2 else (0, ROWS)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; P = bpy.context.preferences.addons['cycles'].preferences; P.compute_device_type = 'OPTIX'; P.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in P.devices]
sc.cycles.device = 'GPU'; sc.cycles.samples = 160; sc.cycles.use_denoising = True; sc.cycles.volume_bounces = 5; sc.cycles.max_bounces = 8; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = S; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'
# the game: x right, y up, z towards the south; Blender: z up. (x, y, z) -> (x, -z, y)
B = lambda x, y, z: Vector((x, -z, y)); yaw, pitch = math.pi / 4, 0.72; eye = B(math.sin(yaw) * math.cos(pitch), math.sin(pitch), math.cos(yaw) * math.cos(pitch)); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1.56; cam.location = eye * 6; cam.rotation_euler = (-eye).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.objects.new('s', bpy.data.lights.new('s', 'SUN')); sc.collection.objects.link(sun); sun.data.energy = 6.0; sun.data.color = (1, 0, 0); sun.data.angle = 0.06; d = B(-0.55, 0.78, 0.36).normalized(); sun.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (0, 1, 0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.0
bpy.ops.mesh.primitive_cube_add(size=2.0); box = bpy.context.object; m = bpy.data.materials.new('v'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial'); vol = N.new('ShaderNodeVolumePrincipled'); L.new(vol.outputs[0], out.inputs['Volume']); vol.inputs['Color'].default_value = (0.93, 0.93, 0.93, 1); vol.inputs['Anisotropy'].default_value = 0.25; box.data.materials.append(m)
co = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Detail'].default_value = 9.0; nz.inputs['Roughness'].default_value = 0.62; L.new(co.outputs['Object'], nz.inputs['Vector'])
vo = N.new('ShaderNodeTexVoronoi'); vo.voronoi_dimensions = '4D'; vo.feature = 'SMOOTH_F1'; vo.inputs['Smoothness'].default_value = 0.35; L.new(co.outputs['Object'], vo.inputs['Vector'])
def math_(op, x, y): n = N.new('ShaderNodeMath'); n.operation = op; [L.new(v, n.inputs[i]) if not isinstance(v, float) else setattr(n.inputs[i], 'default_value', v) for i, v in enumerate((x, y)) if v is not None]; return n
ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(co.outputs['Object'], ln.inputs[0]); r = ln.outputs['Value']
# inside where  size - r + billows > 0
fbm = math_('MULTIPLY', math_('SUBTRACT', nz.outputs[0], 0.5).outputs[0], 1.0); bil = math_('MULTIPLY', vo.outputs['Distance'], -0.32); size = math_('SUBTRACT', 0.7, r); e = math_('ADD', math_('ADD', size.outputs[0], fbm.outputs[0]).outputs[0], bil.outputs[0]); k = math_('MULTIPLY', e.outputs[0], 8.0); cl = math_('MINIMUM', math_('MAXIMUM', k.outputs[0], 0.0).outputs[0], 1.0); den = math_('MULTIPLY', cl.outputs[0], 20.0); L.new(den.outputs[0], vol.inputs['Density'])
sheet = np.zeros(((last - first) * S, COLS * S, 4), np.float32); tmp = OUT + f'-{first}.exr'
for j in range(first, last):
    for i in range(COLS):
        t = i / (COLS - 1); nz.inputs['W'].default_value = j * 7.3 + t * 0.55; vo.inputs['W'].default_value = j * 5.1 + t * 0.40; nz.inputs['Scale'].default_value = 2.3 + 0.3 * j; vo.inputs['Scale'].default_value = 2.7 - t * 0.6; fbm.inputs[1].default_value = 0.62 + t * 0.45; size.inputs[0].default_value = 0.64 + 0.16 * t - 0.16 * max(0, t - 0.4); k.inputs[1].default_value = 9.0 - t * 6.2; den.inputs[1].default_value = 34.0 * (1 - t) ** 1.7 + 1.6
        sc.render.filepath = tmp; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(tmp, check_existing=False); px = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); sheet[(j - first) * S:(j - first + 1) * S, i * S:(i + 1) * S] = px.reshape(S, S, 4)[::-1]
    print('DONE billow', j, flush=True)
os.remove(tmp); np.save(OUT + f'-{first}.npy', sheet)
