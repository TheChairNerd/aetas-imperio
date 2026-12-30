"""The painted boards that hang in the title's street and the cloth with the name of the game.
  blender -b --factory-startup -P tools/art/signs.py -- <textures> <lettering.ttf> <out folder> signs [pixels for one unit] [samples]
TONGUE=es before it paints the Spanish boards; they have the same sizes and places as the English ones.
Each is photographed straight from the front, once in sunlight, once under the sky and once by lamplight."""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from streetkit import *
FONT = WOODS; UNIT = TALL; font = bpy.data.fonts.load(FONT)
def letters(text, x, y, z, size, mat, col, deep=0.010, bevel=0.0035, align='LEFT', space=1.0):
    """Raised lettering in the game's own typeface; answers with its width."""
    c = bpy.data.curves.new('t', 'FONT'); c.body = text; c.font = font; c.size = size; c.extrude = deep; c.bevel_depth = bevel; c.bevel_resolution = 2; c.resolution_u = 8; c.align_x = align; c.space_character = space; o = bpy.data.objects.new('t', c); sc.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); w_ = o.dimensions[0]; bpy.data.objects.remove(o); n = len(me.vertices); a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.tile([*rgb(col), 1.0], n).astype(np.float32)); a = me.attributes.new('team', 'FLOAT', 'POINT'); a.data.foreach_set('value', np.zeros(n, np.float32)); co = np.empty(n * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    while me.uv_layers: me.uv_layers.remove(me.uv_layers[0])
    uv = me.uv_layers.new(name='uv'); li = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li); uv.data.foreach_set('uv', (co[li][:, :2] * 2.2).ravel()); me.materials.clear(); me.materials.append(MAT[W.MI[mat]]); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (Q90, 0, 0); return w_
def outline(w, h, kind):
    """Half the height of a board along its length: scooped corners, or a rising middle."""
    def f(u):
        e = w / 2 - np.abs(u); r = h * 0.20; c = np.where(e < r, h / 2 - np.sqrt(np.clip(r * r - e * e, 0, None)), h / 2); return np.maximum(c, h * 0.27)
    return f
def board(k, x, y, w, h, col, dark, kind):
    f = outline(w, h, kind); us = np.unique(np.concatenate([np.linspace(-w / 2, w / 2, 90), w / 2 - np.linspace(0, h * 0.24, 22), -w / 2 + np.linspace(0, h * 0.24, 22)])); T = 0.036
    with k.at(x, y, 0):
        # oak behind, a painted field on it, a gilded moulding round the field
        V, F = grid(us, np.linspace(-1, 1, 24), lambda u, v: np.stack([u, v * f(u), T / 2 + 0.0035 * np.cos(v * PI * 3.0) ** 8 * -1 - np.clip((np.abs(v) - 0.955) / 0.045, 0, 1) ** 2 * 0.007 - np.clip((np.abs(u) - w / 2 + 0.008) / 0.008, 0, 1) ** 2 * 0.007], 1)); k.put(Tpl(V, F), 'wood', '#6a4526', vary=0.0, uvs=1.6)
        for s in (1, -1): V, F = grid(us, np.linspace(0, 1, 3), lambda u, v, s=s: np.stack([u, s * f(u), T / 2 - 0.007 - v * T], 1)); k.put(Tpl(V, F if s < 0 else F[:, ::-1]), 'wood', '#5a3a20', uvs=1.6)
        for s in (1, -1): V, F = grid(np.linspace(-h * 0.27, h * 0.27, 6), np.linspace(0, 1, 3), lambda u, v, s=s: np.stack([np.full_like(u, s * w / 2), u, T / 2 - 0.007 - v * T], 1)); k.put(Tpl(V, F if s < 0 else F[:, ::-1]), 'wood', '#5a3a20', uvs=1.6)
        g = 0.030; w2, h2 = w - 2 * g, h - 2 * g; f2 = outline(w2, h2, kind); u2 = np.unique(np.concatenate([np.linspace(-w2 / 2, w2 / 2, 90), w2 / 2 - np.linspace(0, h2 * 0.24, 22), -w2 / 2 + np.linspace(0, h2 * 0.24, 22)])); V, F = grid(u2, np.linspace(-1, 1, 16), lambda u, v: np.stack([u, v * f2(u), np.full_like(u, T / 2 + 0.0025)], 1)); k.put(Tpl(V, F), 'paint', col, vary=0.0, uvs=1.3)
        rim = [(u, f2(np.array([u]))[0], T / 2 + 0.004) for u in u2] + [(u, -f2(np.array([u]))[0], T / 2 + 0.004) for u in u2[::-1]]; rim.append(rim[0]); k.put(swept(rim, 0.0052, 8), 'gold', '#e2b04c')
        w3, h3 = w2 - 0.030, h2 - 0.030; f3 = outline(w3, h3, kind); u3 = np.linspace(-w3 / 2, w3 / 2, 160); rim = [(u, f3(np.array([u]))[0], T / 2 + 0.003) for u in u3] + [(u, -f3(np.array([u]))[0], T / 2 + 0.003) for u in u3[::-1]]; rim.append(rim[0]); k.put(swept(rim, 0.0016, 6), 'gold', '#c89a48')
        for s in (-1, 1): # iron straps that carry the board
            k.put(rbox(0.024, h + 0.012, 0.008, 0.002, 0.05, 0.001), 'iron', '#3a3632', (s * w * 0.385, -h / 2 - 0.006, T / 2 - 0.0035)); k.put(ball(0.0065, 0.004, 8, 3), 'iron', '#5a544c', [(s * w * 0.385, v, T / 2 + 0.0005) for v in (-h * 0.45, h * 0.45)], rot(0, Q90))
            k.put(swept([(s * w * 0.385 + math.sin(a) * 0.013, h / 2 + 0.013 + math.cos(a) * 0.013, 0) for a in np.linspace(0, 2 * PI, 18)], 0.0042), 'iron', '#4a443e'); k.put(swept([(s * w * 0.385 + math.sin(a) * 0.013, -h / 2 - 0.013 + math.cos(a) * 0.013, 0) for a in np.linspace(0, 2 * PI, 18)], 0.0042), 'iron', '#4a443e')
    return T / 2
G = '#f0c25a'
def badge(k, x, y, r, z, kind):
    """A gilded picture in a ring."""
    with k.at(x, y, z):
        k.put(tube(r, r, 0.006, 48, 1), 'paint', '#2a1a12', (0, 0, 0), rot(0, Q90)); k.put(swept([(math.sin(a) * r, math.cos(a) * r, 0.012) for a in np.linspace(0, 2 * PI, 49)], 0.0066, 10), 'gold', G); s = r / 0.075; L = lambda P, t=0.0062, col=G: k.put(swept([(p_[0] * s, p_[1] * s, 0.012) for p_ in P], t * s, 8), 'gold', col)
        circ = lambda X, Y, q, n=22, a0=0.0, a1=2 * PI: [(X + q * math.sin(a), Y + q * math.cos(a)) for a in np.linspace(a0, a1, n)]
        if kind == 'sword':
            with k.at(0, 0, 0.010, 0, 0, -PI / 4): V, F = grid(np.linspace(-1, 1, 5), np.linspace(0, 1, 14), lambda u, v: np.stack([u * 0.0095 * s * np.clip((1 - v) * 7, 0, 1), (v * 0.082 - 0.022) * s, (1 - np.abs(u)) * 0.006 * s], 1)); k.put(Tpl(V, F), 'steel', '#d8dcde'); k.put(rbox(0.046 * s, 0.009 * s, 0.010 * s, 0.002, 0.05), 'gold', G, (0, -0.030 * s, 0.002)); k.put(tube(0.0048 * s, 0.0048 * s, 0.024 * s, 10, 1), 'wood', '#5a2a1a', (0, -0.053 * s, 0.004)); k.put(ball(0.0080 * s, 0.0080 * s, 12, 8, True), 'gold', G, (0, -0.058 * s, 0.004))
        elif kind == 'friends':
            for q in (-1, 1):
                w_, h_ = 0.024 * s, 0.056 * s; edge = lambda v: np.where(v < 0.4, 1.0, np.sqrt(np.clip(1 - ((v - 0.4) / 0.6) ** 1.9, 0, 1))); V, F = grid(np.linspace(-1, 1, 9), np.linspace(0, 1, 16), lambda u, v: np.stack([u * w_ * edge(v), h_ * 0.5 - v * h_, 0.010 * (1 - u * u) + (0.006 if q > 0 else 0)], 1))
                with k.at(q * 0.024 * s, 0.002, 0.008, 0, 0, -q * 0.16): k.put(Tpl(V, F[:, ::-1]), 'paint', '#c23a30' if q < 0 else '#e8dcb8', vary=0.0); E = [(u * w_, h_ * 0.5) for u in np.linspace(-1, 1, 7)] + [(w_ * float(edge(np.array([v]))[0]), h_ * 0.5 - v * h_) for v in np.linspace(0.05, 1, 14)] + [(-w_ * float(edge(np.array([v]))[0]), h_ * 0.5 - v * h_) for v in np.linspace(1, 0, 14)]; k.put(swept([(a, b, 0.004 + (0.006 if q > 0 else 0)) for a, b in E], 0.0028 * s, 8), 'gold', G); k.put(swept([(0, h_ * 0.42, 0.013 + (0.006 if q > 0 else 0)), (0, -h_ * 0.42, 0.012 + (0.006 if q > 0 else 0))], 0.0026 * s, 6), 'gold', G); k.put(swept([(-w_ * 0.9, h_ * 0.12, 0.006 + (0.006 if q > 0 else 0)), (0, h_ * 0.12, 0.013 + (0.006 if q > 0 else 0)), (w_ * 0.9, h_ * 0.12, 0.006 + (0.006 if q > 0 else 0))], 0.0026 * s, 6), 'gold', G)
        elif kind == 'land': L([(-0.050, -0.030), (-0.022, 0.030), (-0.004, -0.004), (0.014, 0.040), (0.050, -0.030)], 0.0050); L([(-0.052, -0.030), (0.052, -0.030)], 0.0050); L([(-0.040, -0.044), (-0.020, -0.039), (0.0, -0.044), (0.020, -0.039), (0.040, -0.044)], 0.0034); L(circ(-0.034, 0.040, 0.010), 0.0034)
        elif kind == 'crown':
            L([(-0.046, -0.026), (-0.054, 0.026), (-0.027, 0.000), (0.0, 0.042), (0.027, 0.000), (0.054, 0.026), (0.046, -0.026), (-0.046, -0.026)], 0.0056); L([(-0.044, -0.040), (0.044, -0.040)], 0.0056)
            k.put(ball(0.0085 * s, 0.0085 * s, 12, 6), 'gold', G, [(q * s, v * s, 0.010) for q, v in ((-0.054, 0.034), (0.0, 0.051), (0.054, 0.034))], rot(0, Q90)); k.put(ball(0.0070 * s, 0.0060 * s, 12, 6), 'paint', '#3f8f6a', [(q * s, -0.012 * s, 0.010) for q in (-0.022, 0.0, 0.022)], rot(0, Q90))
        elif kind == 'book':
            for q in (-1, 1): V, F = grid(np.linspace(0, 1, 14), np.linspace(-1, 1, 5), lambda u, v: np.stack([q * u * 0.052 * s, (v * 0.032 + 0.012 * np.sin(u * PI * 0.9) - 0.004) * s, (0.004 + 0.012 * np.sin(u * PI * 0.85)) * s], 1)); k.put(Tpl(V, F if q > 0 else F[:, ::-1]), 'paint', '#efe3c4', vary=0.0); L([(q * 0.052, -0.036 + 0.004), (q * 0.052, 0.034)], 0.0032); [k.put(swept([(q * a * s, (b + 0.012 * math.sin(a / 0.052 * PI * 0.9)) * s, (0.007 + 0.012 * math.sin(a / 0.052 * PI * 0.85)) * s) for a in np.linspace(0.008, 0.044, 8)], 0.0013 * s, 5), 'wood', '#4a3222') for b in (-0.022, -0.010, 0.002, 0.014)]
            L([(0, -0.036), (0, 0.030)], 0.0040)
        elif kind == 'key': L(circ(-0.030, 0, 0.018), 0.0058); L([(-0.012, 0), (0.052, 0)], 0.0056); L([(0.046, 0), (0.046, -0.022)], 0.0056); L([(0.030, 0), (0.030, -0.017)], 0.0056)
SIGNS = dict(tale=('Campaign', 1.0, 0.225, '#4b2a5e', 'crown'), solo=('Play alone', 1.0, 0.225, '#7a1f1a', 'sword'), friends=('Play with friends', 1.0, 0.225, '#1f4668', 'friends'), editor=('Make a land', 1.0, 0.180, '#31532c', 'land'), help=('How to play', 1.0, 0.180, '#5c3a1c', 'book'), settings=('Settings', 1.0, 0.180, '#3c3a44', 'key'))
SPANISH = dict(tale='Campaña', solo='Jugar solo', friends='Jugar con amigos', editor='Crear un terreno', help='Cómo se juega', settings='Ajustes')
if os.environ.get('TONGUE') == 'es': SIGNS = {k: (SPANISH[k], *v[1:]) for k, v in SIGNS.items()}
near, spots, y = Kit(3), {}, 0.0
for key, (text, w, h, col, pic) in SIGNS.items():
    t = board(near, 0, y, w, h, col, '#2a1a12', 0); r = h * 0.335; badge(near, -w / 2 + 0.030 + r + 0.052, y, r, t + 0.003, pic); x0 = -w / 2 + 0.030 + 2 * r + 0.052; size = h * 0.56; width = letters(text, 0, -9, 0, size, 'gold', G); room = w / 2 - 0.066 - x0 - 0.034
    if width > room: size *= room / width; width = room
    letters(text, x0 + 0.034 + (room - width) / 2, y - size * 0.235, t + 0.004, size, 'gold', G, 0.006, 0.0030); m = 0.040; spots[key] = (0, y, w + 0.06, h + 2 * m); y -= h + 0.22
# the arm they hang from: an oak beam with an iron scroll, and a lantern at its end
with near.at(0, y - 0.10, 0):
    near.beam((-0.56, 0, 0), (1.30, 0, 0), 0.062, 0.062, '#5f4026'); near.put(tube(0.036, 0.036, 0.02, 4, 1), 'iron', '#3a3632', (-0.572, 0, 0), rot(0, 0, Q90)); [near.put(rbox(0.030, 0.076, 0.076, 0.003, 0.1), 'iron', '#3a3632', (u, -0.038, 0)) for u in (-0.50, -0.385, 0.385, 1.0)]
    for u in (-0.385, 0.385): near.put(swept([(u + math.sin(a) * 0.016, -0.050 + math.cos(a) * 0.016, 0) for a in np.linspace(0, 2 * PI, 18)], 0.0050), 'iron', '#4a443e')
    spots['arm'] = (0.37, y - 0.10, 1.90, 0.17); y -= 0.55
with near.at(0, y, 0):
    n0 = len(lamps); post_lamp(near, 0, 0.0, -0.45, 0.45, 2.1); spots['lantern'] = (0, y + 0.055, 0.24, 0.36); y -= 0.75
# the cloth: crimson with a woven border, the name in gold thread, a scalloped foot
CW, CH = 3.2, 0.80
def cloth(u, v): return np.stack([u, y - v * CH, 0.012 * np.sin(u * 5.0) * v + 0.006 * np.sin(u * 13 + v * 3)], 1)
n = 9
for i in range(n):
    a, b = -CW / 2 + i * CW / n, -CW / 2 + (i + 1) * CW / n; V, F = grid(np.linspace(a, b, 24), np.linspace(0, 1, 40), lambda u, v: cloth(u, v) - np.stack([0 * u, v ** 24 * 0.11 * (0.25 + 0.75 * np.abs(np.sin((u - a) / (b - a) * PI))) * 1.0, 0 * u], 1)); near.put(Tpl(V, F[:, ::-1]), 'cloth', '#8e201c', vary=0.0, uvs=2.4)
for v, r, c in ((0.055, 0.010, '#e2b04c'), (0.10, 0.0045, '#e2b04c'), (0.90, 0.0045, '#e2b04c'), (0.945, 0.010, '#e2b04c')): U = np.linspace(-CW / 2 + 0.05, CW / 2 - 0.05, 200); near.put(swept((cloth(U, np.full(200, v)) + [0, 0, 0.006]).tolist(), r, 6), 'rope', c)
for s in (-1, 1): VV = np.linspace(0.055, 0.945, 40); near.put(swept((cloth(np.full(40, s * (CW / 2 - 0.05)), VV) + [0, 0, 0.006]).tolist(), 0.010, 6), 'rope', '#e2b04c')
for u in np.arange(-CW / 2 + 0.12, CW / 2 - 0.05, 0.118):
    for v in (0.0775, 0.9225): near.put(ball(0.011, 0.007, 10, 4), 'gold', '#d8a850', (cloth(np.array([u]), np.array([v]))[0] + [0, 0, 0.004]).tolist(), rot(0, Q90))
size = 0.62; width = letters('Aetas Imperio', 0, -9, 0, size, 'gold', G); size *= min(1.0, (CW - 0.42) / width); letters('Aetas Imperio', 0, y - CH * 0.5 - size * 0.225, 0.016, size, 'gold', '#f2c65e', 0.010, 0.0060, 'CENTER'); spots['cloth'] = (0, y - CH / 2 - 0.05, CW + 0.04, CH + 0.16)
detailed(near, 'signs')

L1 = bpy.data.lights.new('sun', 'SUN'); L1.energy = PI * 0.62; L1.angle = math.radians(3); sun = bpy.data.objects.new('sun', L1); sc.collection.objects.link(sun); sun.rotation_euler = Vector(g2b(np.array([-0.50, 0.62, 0.62]))).to_track_quat('Z', 'Y').to_euler()
LAMPS = []
for key, (x, y0, w, h) in spots.items():
    for dx, dy, dz, e in ((0.8, 0.62, 0.95, 26.0), (-0.75, 0.50, 0.85, 14.0)) if key != 'cloth' else ((1.2, 0.2, 1.7, 60.0), (-1.2, 0.2, 1.7, 60.0)): L_ = bpy.data.lights.new('lamp', 'POINT'); L_.energy = e; L_.color = (1.0, 0.62, 0.28); L_.shadow_soft_size = 0.06; o = bpy.data.objects.new('lamp', L_); o.location = (x + dx, -dz, y0 + dy); sc.collection.objects.link(o); LAMPS.append((o, key))
cam = look_from(40, np.array([0.0, 0, 5]), np.array([0.0, 0, 0]), 64, 64); cam.data.type = 'ORTHO'; sc.cycles.samples = SAMPLES; out, info = {}, {}
for key, (x, y0, w, h) in spots.items():
    px = lambda v: int(math.ceil(v * UNIT * (0.62 if key == 'cloth' else 0.8 if key in ('arm',) else 1.0) / 4) * 4); sc.render.resolution_x, sc.render.resolution_y = px(w), px(h); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = w; cam.location = (x, -5, y0); info[key] = dict(w=w, h=h * 1.0, px=[px(w), px(h)])
    for q in ('sun', 'sky', 'lamp'):
        sun.hide_render = q != 'sun'; bg.inputs[1].default_value = 1.0 if q == 'sky' else 0.0; [setattr(o, 'hide_render', q != 'lamp' or k_ != key) for o, k_ in LAMPS]; [setattr(em.inputs[1], 'default_value', s if q == 'lamp' else 0.0) for em, s in GLOW]; out[f'{key}-{q}'] = shot(f'{key}-{q}').astype(np.float16)
np.savez(f'{OUTDIR}/signs.npz', **out); json.dump(info, open(f'{OUTDIR}/signs.json', 'w')); print(f'SIGNS done in {time.time() - t00:.0f} s', flush=True)
