"""Gold, stone and crags for the land: puts the solids (town.py drew them, TRELLIS.2 made them solid) onto light bodies that share one picture. Run inside Blender:
  blender -b --factory-startup -P tools/art/orebake.py -- <folder with the solids> <public>
Writes <public>/tex/ore.png (three pictures on top of each other: paint, facing, and r = open sky / g = shining metal; make it a webp afterwards) and <public>/models/ore.json."""
import bpy, bmesh, sys, os, json, math, base64
import numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]; SRC, OUT = argv[:2]; CELL, COLS, ROWS = 512, 4, 2
#          name        wide  corners
PIECES = [('gold1', 1.04, 460), ('gold2', 1.04, 460), ('stone1', 1.04, 420), ('stone2', 1.04, 420), ('crag1', 1.30, 520), ('crag2', 1.40, 520), ('crag3', 1.25, 560)]
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
for d in p.devices: d.use = d.type == 'OPTIX'
sc.render.engine = 'CYCLES'; sc.cycles.device = 'GPU'; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 2; sc.view_settings.view_transform = 'Standard'; B = sc.render.bake; B.use_selected_to_active = True; B.margin = 12; B.cage_extrusion = 0.05; B.max_ray_distance = 0.14
w = bpy.data.worlds.new('w'); sc.world = w; w.light_settings.distance = 0.5
def load(path):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path); new = [o for o in bpy.data.objects if o not in before]; L = [o for o in new if o.type == 'MESH']; bpy.ops.object.select_all(action='DESELECT')
    for o in L: M = o.matrix_world.copy(); o.parent = None; o.data.transform(M); o.matrix_world.identity(); o.select_set(True)
    bpy.context.view_layer.objects.active = L[0]; len(L) > 1 and bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; [bpy.data.objects.remove(x) for x in new if x.name in bpy.data.objects and x is not o]; return o
def co(me): a = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def set_(me, V): me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.update()
def closed(V, F, step, seal=2):
    """A body without cracks or hollows around a solid that may be a mere shell: what air cannot reach from outside is filled (cracks narrower than 2 * seal steps count as shut), and a smooth skin is laid around it."""
    A = V[F]; P = np.concatenate([V, A.mean(1), (A[:, 0] + A[:, 1]) / 2, (A[:, 1] + A[:, 2]) / 2, (A[:, 2] + A[:, 0]) / 2]); lo = V.min(0) - step * (seal + 4); n = np.ceil((V.max(0) - lo) / step).astype(int) + seal + 5; g = np.zeros(n, bool); i = ((P - lo) / step).astype(int); g[i[:, 0], i[:, 1], i[:, 2]] = True; g[:, :, :max(1, int((0.0 - lo[2]) / step))] |= g[:, :, :max(1, int((0.0 - lo[2]) / step))].any(2, keepdims=True)
    def grow(a):
        b = a.copy(); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; b[:, :, 1:] |= a[:, :, :-1]; b[:, :, :-1] |= a[:, :, 1:]; return b
    wall = g
    for _ in range(seal): wall = grow(wall)
    air = np.zeros(n, bool); air[:, :, -1] = True; air[0] = air[-1] = True; air[:, 0] = air[:, -1] = True; air &= ~wall
    while True:
        b = grow(air) & ~wall
        if (b == air).all(): break
        air = b
    for _ in range(seal): air = grow(air)
    f = (~air | g).astype(np.float32)
    for _ in range(2):
        for ax in range(3): f = (np.roll(f, 1, ax) + 2 * f + np.roll(f, -1, ax)) / 4
    # surface nets: one corner in every cell the skin passes through, one quad across every edge it cuts
    s = f > 0.5; c = [s[a:s.shape[0] - 1 + a, b:s.shape[1] - 1 + b, d:s.shape[2] - 1 + d] for a in (0, 1) for b in (0, 1) for d in (0, 1)]; k = sum(x.astype(int) for x in c); cell = (k > 0) & (k < 8); at = -np.ones(cell.shape, int); at[cell] = np.arange(cell.sum()); q = np.argwhere(cell); acc = np.zeros((len(q), 3)); cnt = np.zeros(len(q)); corner = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]; val = [f[q[:, 0] + a, q[:, 1] + b, q[:, 2] + d] for a, b, d in corner]
    for i0, p in enumerate(corner):
        for i1, r in enumerate(corner):
            if i1 > i0 and sum(abs(x - y) for x, y in zip(p, r)) == 1:
                u, w_ = val[i0], val[i1]; cut = (u > 0.5) != (w_ > 0.5); t = np.where(cut, (0.5 - u) / np.where(cut, w_ - u, 1), 0); acc += cut[:, None] * (np.array(p) + t[:, None] * (np.array(r) - np.array(p))); cnt += cut
    W = lo + step * (q + 0.5 + acc / cnt[:, None]); Q = []
    for ax in range(3):
        b, d = [x for x in range(3) if x != ax]; b, d = (b, d) if ax != 1 else (d, b); lead = [slice(None)] * 3; lead[ax] = slice(0, -1); nxt = [slice(None)] * 3; nxt[ax] = slice(1, None); one, two = s[tuple(lead)], s[tuple(nxt)]; e = np.argwhere(one != two); e = e[(e[:, b] > 0) & (e[:, d] > 0) & (e[:, b] < s.shape[b] - 1) & (e[:, d] < s.shape[d] - 1)]; out = one[e[:, 0], e[:, 1], e[:, 2]]; ub, ud = np.eye(3, dtype=int)[b], np.eye(3, dtype=int)[d]; r = [at[tuple((e - x * ub - y * ud).T)] for x, y in ((1, 1), (0, 1), (0, 0), (1, 0))]; r = np.stack(r, 1); r[~out] = r[~out][:, ::-1]; Q.append(r[(r >= 0).all(1)])
    return W, np.concatenate(Q)
def pick(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
sheet = np.zeros((3, ROWS * CELL, COLS * CELL, 4), np.float32); sheet[..., 3] = 1; info = {'cols': COLS, 'rows': ROWS, 'pieces': {}}
for i, (name, wide, tris) in enumerate(PIECES):
    f = f'{SRC}/ore-{name}.glb'
    if not os.path.exists(f): print('MISSING', name); continue
    hi = load(f); V = co(hi.data); lo, up = V.min(0), V.max(0); V = (V - [(lo[0] + up[0]) / 2, (lo[1] + up[1]) / 2, lo[2]]) * (wide / max(up[0] - lo[0], up[1] - lo[1])); set_(hi.data, V)
    # Many stand on a slab, as their pictures did: they are sunk until its top is under the grass.
    F = np.array([q.vertices[:3] for q in hi.data.polygons]); A = V[F]; n = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); ar = np.linalg.norm(n, axis=1) / 2; zc = A[:, :, 2].mean(1); flat = (np.abs(n[:, 2]) > 0.93 * 2 * ar) & (zc < V[:, 2].max() * 0.26) & (zc > 0.012); hs, ed = np.histogram(zc[flat], 40, (0, V[:, 2].max() * 0.26), weights=ar[flat]); h3 = np.convolve(hs, np.ones(3), 'same'); foot = np.ptp(V[:, 0]) * np.ptp(V[:, 1]); top = float(ed[int(np.flatnonzero(h3 > max(0.12 * foot, h3.max() * 0.20)).max())] + (ed[1] - ed[0]) * 1.5) if h3.max() > 0.12 * foot else 0.0; sink = max(0.05, top + 0.015); print('  slab', name, round(top, 3), 'share', round(float(h3.max() / foot), 2)); V[:, 2] -= sink; set_(hi.data, V)
    CV, CQ = closed(V, F, wide / 72); me = bpy.data.meshes.new('lw'); me.from_pydata(CV.tolist(), [], CQ.tolist()); me.update(); lw = bpy.data.objects.new('lw', me); sc.collection.objects.link(lw); pick(lw)
    m = lw.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / max(1, len(lw.data.polygons) * 2)); bpy.ops.object.modifier_apply(modifier='d')
    bm = bmesh.new(); bm.from_mesh(lw.data); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.delete(bm, geom=[q for q in bm.faces if max(v.co.z for v in q.verts) < 0.012 or (q.normal.z < -0.75 and max(v.co.z for v in q.verts) < 0.07)], context='FACES'); bm.to_mesh(lw.data); bm.free(); lw.data.polygons.foreach_set('use_smooth', [True] * len(lw.data.polygons))
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.015); bpy.ops.object.mode_set(mode='OBJECT')
    mat = bpy.data.materials.new('b'); mat.use_nodes = True; img = bpy.data.images.new('b' + name, CELL, CELL, float_buffer=True, is_data=True); n = mat.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; mat.node_tree.nodes.active = n; lw.data.materials.append(mat)
    def bake(kind, samples, **k): sc.cycles.samples = samples; bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lw.select_set(True); bpy.context.view_layer.objects.active = lw; bpy.ops.object.bake(type=kind, **k); a = np.empty(CELL * CELL * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(CELL, CELL, 4).copy()
    nrm = bake('NORMAL', 8, normal_space='OBJECT'); ao = bake('AO', 96)
    for m in hi.data.materials:                                    # its bare paint, as light of its own
        t = m.node_tree; b = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); out = next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'); em = t.nodes.new('ShaderNodeEmission'); c = b.inputs['Base Color']; em.inputs[0].default_value = tuple(c.default_value)
        if c.is_linked: t.links.new(c.links[0].from_socket, em.inputs[0])
        t.links.new(em.outputs[0], out.inputs[0])
    col = bake('EMIT', 8); rgb = np.clip(col[..., :3], 0, 1); mx, mn = rgb.max(-1), rgb.min(-1); sat = (mx - mn) / np.maximum(mx, 1e-4); gold = np.clip((sat - 0.62) / 0.2, 0, 1) * np.clip((mx - 0.16) / 0.12, 0, 1) if name.startswith('gold') else np.zeros_like(mx)
    srgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(np.maximum(rgb, 1e-6), 1 / 2.4) - 0.055); green = np.clip((srgb[..., 1] - np.maximum(srgb[..., 0], srgb[..., 2] * 1.25)) / 0.10, 0, 1)[..., None]; srgb = srgb * (1 - green) + green * (srgb.mean(-1, keepdims=True) * [0.80, 0.92, 0.42] * 0.92); y, x = (ROWS - 1 - i // COLS) * CELL, (i % COLS) * CELL; N = nrm[..., :3] * 2 - 1; N = np.stack([N[..., 0], N[..., 2], -N[..., 1]], -1) * 0.5 + 0.5
    sheet[2, y:y + CELL, x:x + CELL, :3] = srgb; sheet[1, y:y + CELL, x:x + CELL, :3] = N; sheet[0, y:y + CELL, x:x + CELL, 0] = ao[..., 0]; sheet[0, y:y + CELL, x:x + CELL, 1] = gold
    d = lw.data; uv = d.uv_layers.active.data; seen, P, U, F = {}, [], [], []
    for q in d.polygons:
        t = []
        for l in q.loop_indices: v = d.loops[l].vertex_index; u = tuple(round(c, 5) for c in uv[l].uv); k = (v, u); (k in seen) or (seen.__setitem__(k, len(P)), P.append(d.vertices[v].co[:]), U.append(((i % COLS + u[0]) / COLS, (ROWS - 1 - i // COLS + u[1]) / ROWS))); t.append(seen[k])
        F.append(t)
    P = np.array(P); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], -1); info['pieces'][name] = {'pos': base64.b64encode(np.round(P * 8192).astype('<i2').tobytes()).decode(), 'uv': base64.b64encode(np.round(np.array(U) * 65535).astype('<u2').tobytes()).decode(), 'tri': base64.b64encode(np.array(F, '<u2').tobytes()).decode()}; print('ORE', name, len(F), 'triangles', len(P), 'corners', 'tall', round(float(P[:, 1].max()), 2), 'gold', round(float(gold.mean()), 3), flush=True)
    [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
im = bpy.data.images.new('sheet', COLS * CELL, ROWS * CELL * 3, is_data=True); im.pixels.foreach_set(sheet.reshape(-1)); im.filepath_raw = OUT + '/tex/ore.png'; im.file_format = 'PNG'; im.save(); json.dump(info, open(OUT + '/models/ore.json', 'w'), separators=(',', ':')); print('ORE SHEET')
