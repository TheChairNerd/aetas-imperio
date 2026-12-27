"""What every street behind the title shares, whatever its age: the lane, the two cameras, the valley with its mountains, the trees, the lights and the order of the pictures.
One valley, one lane, one eye: only so can one age turn into the next while somebody watches. Metres here; x right, y up, z towards the viewer; s is the way walked up the lane."""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from streetkit import *
VIEWS = dict(wide=dict(fov=46, aspect=2.2, eye=(0.35, 1.95, 0.0), look=(1.25, 4.1, -20)), tall=dict(fov=66, aspect=0.86, eye=(0.25, 2.0, 0.6), look=(1.6, 5.6, -20))); V0 = VIEWS[VIEW]
SUN = np.array([0.40, 0.66, -0.66]); SUN /= np.linalg.norm(SUN)

# -- the lane --------------------------------------------------------------------------------------
cx = lambda s: 0.0062 * max(0.0, s - 9) ** 2
cy = lambda s: 0.052 * max(0.0, s - 4)
def frame(s, side=0.0):
    """A point beside the lane: side in metres to the right, turned along the lane."""
    a = math.atan(0.0124 * max(0.0, s - 9)); return np.array([cx(s) + side * math.cos(a), cy(s), -s + side * math.sin(a)]), a
# hills and mountains
def fbm(x, y, o=6, ridge=False, seed=0):
    r = np.random.default_rng(seed); v = np.zeros_like(x); a, f = 1.0, 1.0
    for i in range(o):
        n = np.zeros_like(x)
        for _ in range(5): t = r.uniform(0, 2 * PI); n += np.sin((x * math.cos(t) + y * math.sin(t)) * f * r.uniform(0.7, 1.4) + r.uniform(0, 6.28) + 1.3 * v)
        n /= 3.2; v += a * ((1 - 2 * np.abs(n)) if ridge else n); a *= 0.5; f *= 2.05
    return v
def ground(name, x0, x1, z0, z1, nx, nz, f, col, seed):
    X, Z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); Y = f(X, Z); V = np.stack([X, Y, Z], -1).reshape(-1, 3); I = np.arange(nx * nz).reshape(nz, nx); F = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); me = bpy.data.meshes.new(name); me.from_pydata(g2b(V).tolist(), [], F.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); me.update(); no = np.empty(len(V) * 3, np.float32); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3); up = np.abs(no[:, 2]); C = col(X.ravel(), Y.ravel(), Z.ravel(), up); a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(C), 1))], 1).astype(np.float32).ravel()); me.materials.append(MAT[W.MI['land']]); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
hill = lambda x, z: 4 + 78 * np.exp(-(((x - 62) / 105) ** 2 + ((z + 430) / 95) ** 2) ** 1.4) + np.clip((-z - 60) / 240, 0, 1) * (10 + 6 * fbm(x / 60, z / 60, 4, seed=3)) - np.clip((z + 60) / 25, 0, 1) * 8
def meadow(x, y, z, up): n = fbm(x / 9, z / 9, 5, seed=8); f = np.stack([0.10 + 0.03 * n, 0.15 + 0.03 * n, 0.045 + 0 * n], 1); wood_ = (fbm(x / 34, z / 34, 4, seed=5) > 0.25)[:, None]; f = np.where(wood_, f * [0.45, 0.55, 0.5], f); return np.clip(f, 0.01, 1) if not SNOW else np.where(wood_, [[0.16, 0.18, 0.17]], [[0.80, 0.84, 0.90]])
def peaks(x, z): d = np.clip((-z - 700) / 1500, 0, 1); return 20 + d * (300 + 380 * np.clip(fbm(x / 620 + 3, z / 620, 7, True, 21) * 0.55 + 0.35, -0.2, 1.4)) + (0.75 + 0.25 * fbm(x / 300, z / 300, 6, True, 9)) * (720 * np.exp(-np.hypot((x + 20) / 520, (z + 2100) / 620) * 1.7) + 560 * np.exp(-np.hypot((x - 520) / 460, (z + 2300) / 620) * 1.8))
def rock(x, y, z, up): sn = np.clip((y - (250 if not SNOW else 60)) / 150 + (up - 0.62) * 2.4 + 0.25 * fbm(x / 60, z / 60, 4, seed=4), 0, 1)[:, None]; r = np.array([[0.13, 0.135, 0.14]]) * (1 + 0.25 * fbm(x / 40, z / 40, 4, seed=6))[:, None]; g = np.array([[0.055, 0.08, 0.04]]); lo = np.clip((210 - y) / 120, 0, 1)[:, None]; return (r * (1 - lo) + g * lo) * (1 - sn) + np.array([[0.82, 0.86, 0.92]]) * sn
def valley(meadow=meadow, rock=rock, hill=hill, peaks=peaks): ground('hills', -520, 640, -680, -52, 360, 220, hill, meadow, 1); ground('peaks', -2600, 2800, -3000, -600, 900, 420, peaks, rock, 2)
def tree(name, x, y, z, tall, turn=0.0):
    H = json.load(open(f'{WOODS}/{name}.grown.json')); B = open(f'{WOODS}/{name}.bin', 'rb').read(); arr = lambda s, t: np.frombuffer(B, t, s[1], s[0]); objs = []
    for n, q in H['parts'].items():
        if SNOW and n == 'leaf' and not H['needle']: continue
        V = arr(q['pos'], np.float32).reshape(-1, 3); V = V * tall / max(V[:, 2].max(), 1e-3); I = arr(q['idx'], np.uint32).astype(np.int32); C = arr(q['col'], np.float32).reshape(-1, 3) if q['col'] else np.tile(np.array(H['colour']['bark'], np.float32) * 0.8, (len(V), 1)); f = len(I) // 3; me = bpy.data.meshes.new(name + n); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(f * 3); me.loops.foreach_set('vertex_index', I); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(f, dtype=np.int32) * 3); me.update(calc_edges=True); a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(V), 1), np.float32)], 1).astype(np.float32).ravel()); me.materials.append(MAT[W.MI['leaf' if n == 'leaf' else 'bark']]); o = bpy.data.objects.new(name + n, me); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (0, 0, turn); objs.append(o)
    return objs

# -- light and camera ---------------------------------------------------------------------------------
def finish(far, near, name='', ropes=(), sun=PI, more=None):
    """Photographs both layers in every light and writes them down. far, near = kits with everything in it; name = '' for the first street."""
    far_o = detailed(far, 'far'); near_o = detailed(near, 'near') if near.parts else None
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = math.radians(1.0); so = bpy.data.objects.new('sun', l); sc.collection.objects.link(so); so.rotation_euler = Vector(g2b(SUN)).to_track_quat('Z', 'Y').to_euler(); LAMPS = []
    for x, y, z, s, *c in lamps: L_ = bpy.data.lights.new('lamp', 'POINT'); L_.energy = 85 * s; L_.color = c or (1.0, 0.62, 0.28); L_.shadow_soft_size = 0.05; o = bpy.data.objects.new('lamp', L_); o.location = (x, -z, y); sc.collection.objects.link(o); LAMPS.append(o)
    look_from(V0['fov'], np.array(V0['eye']), np.array(V0['look']), int(round(TALL * V0['aspect'] / 8) * 8), TALL); out = {}; which = os.environ.get('ONLY', 'sun,sky,lamp').split(','); quick = os.environ.get('QUICK')
    def light(which):
        so.hide_render = which != 'sun'; bg.inputs[1].default_value = 1.0 if which == 'sky' else 0.0; [setattr(o, 'hide_render', which != 'lamp') for o in LAMPS]
        for em, s in GLOW: em.inputs[1].default_value = s if which == 'lamp' else 0.0
    def layer(tag):
        for q in which: light(q); out[tag + q] = shot(tag + q)
        if quick and tag == 'front-': return
        light('none'); out[tag + 'data'] = data(tag)
    front = [o for o in bpy.data.objects if o is near_o or o.name.startswith('near')]
    for o in front: o.visible_camera = False
    layer('back-')
    for o in front: o.visible_camera = True
    for o in bpy.data.objects:
        if o.type == 'MESH' and o not in front: o.is_holdout = True
    layer('front-'); tag = f'{name}-{VIEW}' if name else VIEW
    np.savez(f'{OUTDIR}/{tag}{"-snow" if SNOW else ""}.npz', **{k_: v.astype(np.float16 if 'data' not in k_ else np.float32) for k_, v in out.items()}); r3 = lambda A: [[round(float(v), 3) for v in q] for q in A]
    json.dump(dict(view=VIEW, **{k_: v for k_, v in V0.items()}, sun=SUN.tolist(), lamps=r3(lamps), smoke=r3(smoke), ropes=r3(ropes), lane=r3(frame(s_, 0)[0] for s_ in np.arange(-3, 47, 1.0)), **(more or {})), open(f'{OUTDIR}/{tag}.json', 'w')); print(f'STREET {name} done in {time.time() - t00:.0f} s', flush=True)
