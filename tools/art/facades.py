"""Houses seen from the pavement, for the later streets behind the title: walls with real openings, rooms behind the glass, shops, cornices, balconies, letters.
Everything here is in metres: x along the front, y up, z out of the wall towards the lane; the wall's face is z = 0."""
from epochkit import *
from streetparts import pile, tray, loaf, pot, goods, flowers, leaves, ivy, awn, APPLE, GREEN
FLAT = {'brick', 'concrete', 'pave', 'ashlar', 'render', 'marble', 'white', 'sheet', 'planks', 'road', 'hull', 'rust', 'tiles', 'slate', 'lawn'}
class EKit(Kit):
    """The masons again, with a tape measure in metres."""
    def put(k, t, mat, col, T=(0, 0, 0), R=None, S=None, vary=0.05, **o): super().put(t, mat, col, T, R, S, vary, uvs=o.pop('uvs', W.UVS[mat] / 3.4), **o)
    def box(k, x, y, z, w, h, d, mat, col, b=0.012, R=None, vary=0.03, **o): k.put(rbox(w, h, d, min(b, w * 0.3, h * 0.3, d * 0.3), 99), mat, col, (x, y, z), R, None, vary, **o)
    def boxes(k, P, w, h, d, mat, col, b=0.01, vary=0.04, R=None):
        if len(P): k.put(rbox(w, h, d, min(b, w * 0.3, h * 0.3, d * 0.3), 99), mat, col, P, R, None, vary)
    def slab_(k, x0, x1, y0, y1, z0, z1, mat, col, vary=0.0):
        """A piece of wall whose picture runs on into the next piece."""
        V, F, U = [], [], []; q = W.UVS[mat] / 3.4; P = lambda x, y, z: (x, y, z)
        for c, uv in (([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], 'xy'), ([(x1, y0, z1), (x1, y0, z0), (x1, y1, z0), (x1, y1, z1)], 'zy'), ([(x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0)], 'zy'), ([(x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (x0, y1, z0)], 'xz'), ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], 'xz'), ([(x1, y0, z0), (x0, y0, z0), (x0, y1, z0), (x1, y1, z0)], 'xy')):
            F.append([len(V) + i for i in range(4)]); V += c; U.append([({'x': p[0], 'z': p[2]}[uv[0]] * q, {'y': p[1], 'z': p[2]}[uv[1]] * q) for p in c])
        k.raw(np.array(V), np.array(F), np.array(U), mat, col, vary)
    def raw(k, V, F, U, mat, col, vary=0.0):
        A, o = k.stack[-1]; V = np.asarray(V, float) @ A.T + o; c = np.broadcast_to((rgb(col) if isinstance(col, str) else np.asarray(col, float)) * (1 + W.rnd.uniform(-vary, vary)), (len(V), 3)); k.parts.append((V, F, np.asarray(U, float), c, np.full(len(F), W.MI[mat]), np.zeros(len(V))))
    def quad(k, a, b, c, d, mat, col, q=1.0): k.raw([a, b, c, d], np.array([[0, 1, 2, 3]]), [[(0, 0), (q, 0), (q, q), (0, q)]], mat, col)
    def rod(k, pts, r, mat='iron', col='#26221e', n=6): k.put(swept(pts, r, n), mat, col)
    def bars(k, P, r, h, mat='iron', col='#26221e', n=6): k.put(tube(r, r, h, n, 1), mat, col, P) if len(P) else None

_letters = {}
FONTS = dict(old=os.environ.get('TEMP', '') + '/hm-street/fell.ttf', slab='C:/Windows/Fonts/rockb.ttf', grot='C:/Windows/Fonts/arialbd.ttf', deco='C:/Windows/Fonts/GILB____.TTF', cond='C:/Windows/Fonts/impact.ttf', thin='C:/Windows/Fonts/seguisb.ttf')
def text(k, s, x, y, z, h, mat='gold', col='#d8a850', font='slab', deep=0.03, wide=None, space=1.0):
    """Letters that stand on a wall, their middle at x, their foot at y."""
    f = FONTS.get(font, font); f = f if os.path.exists(f) else FONTS['grot']; key = (s, f, deep, space)
    if key not in _letters:
        cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.font = bpy.data.fonts.load(f, check_existing=True); cu.align_x = 'CENTER'; cu.size = 1; cu.extrude = 0.5; cu.space_character = space; cu.resolution_u = 4; ob = bpy.data.objects.new('t', cu); sc.collection.objects.link(ob); me = ob.to_mesh(); V = np.array([v.co[:] for v in me.vertices]); T_ = []; [T_.append((*p.vertices, p.vertices[-1]) if len(p.vertices) == 3 else tuple(p.vertices)) for p in me.polygons if len(p.vertices) in (3, 4)]; ob.to_mesh_clear(); bpy.data.objects.remove(ob); _letters[key] = (V, np.array(T_))
    V, F = _letters[key]; cap = 0.70; V = V * [h / cap, h / cap, deep]; w = np.ptp(V[:, 0]); V = V * [min(1, wide / w) if wide else 1, 1, 1] + [x, y, z + deep / 2]; k.raw(V, F, np.zeros((len(F), 4, 2)), mat, col)

def wall(k, w, y0, y1, holes, mat, col, t=0.34, x=0.0):
    """A wall with openings: holes = [(middle, foot, width, height)], all of one row high alike or not."""
    X = sorted({-w / 2, w / 2, *[u + s * a / 2 for u, _, a, _ in holes for s in (-1, 1)]}); X = [v for v in X if -w / 2 - 1e-6 <= v <= w / 2 + 1e-6]
    for a, b in zip(X, X[1:]):
        if b - a < 1e-4: continue
        m = (a + b) / 2; Y = y0
        for u, v, p, q in sorted((h for h in holes if abs(m - h[0]) < h[2] / 2), key=lambda h: h[1]):
            if v > Y + 1e-4: k.slab_(x + a, x + b, Y, v, -t, 0, mat, col)
            Y = v + q
        if Y < y1 - 1e-4: k.slab_(x + a, x + b, Y, y1, -t, 0, mat, col)
def room(k, x, y, w, h, z=-0.36, deep=2.2, lit=None, wallc='#8a7a64'):
    """What one sees through a window."""
    a, b = x - w / 2 - 0.25, x + w / 2 + 0.25; c, d = y - 0.35, y + h + 0.25; f = z - deep
    k.quad((a, c, f), (b, c, f), (b, d, f), (a, d, f), 'render', wallc); k.quad((a, c, z), (a, c, f), (a, d, f), (a, d, z), 'render', wallc); k.quad((b, c, f), (b, c, z), (b, d, z), (b, d, f), 'render', wallc); k.quad((a, d, f), (b, d, f), (b, d, z), (a, d, z), 'render', '#b8b0a0'); k.quad((a, c, z), (b, c, z), (b, c, f), (a, c, f), 'wood', '#5a4632')
    if lit is not None: k.quad((a, c, f + 0.02), (b, c, f + 0.02), (b, d, f + 0.02), (a, d, f + 0.02), 'glass', np.array(lit) * 0.34); k.box(x + R(-0.2, 0.2) * w, d - 0.14, z - deep * 0.45, min(0.5, w * 0.5), 0.05, 0.3, 'lit', np.array(lit)); rooms.append((k.out((x, d - 0.55, z - deep * 0.4)), w * h, lit))
rooms = []
WARM = (1.0, 0.62, 0.30); COOL = (0.78, 0.90, 1.0); DAYLIGHT = (1.0, 0.86, 0.66)
def window(k, x, y, w, h, kind='sash', col='#e8e2d2', lit=0.6, tone=WARM, curtain=0.6, t=0.34, deep=0.13, blind=0.2, flat=False):
    """Fits a window into a hole: x its middle, y its foot. flat = far away, no room behind it."""
    z = -deep; m = 0.055; on = R(0, 1) < lit
    k.boxes([(x + s * (w / 2 - m / 2), y, z - 0.03) for s in (-1, 1)], m, h, 0.09, 'paint', col, 0.006, 0.02); k.boxes([(x, v, z - 0.03) for v in (y, y + h - m)], w, m, 0.09, 'paint', col, 0.006, 0.02)
    if kind == 'sash': # two halves, the upper one before the lower one
        k.box(x, y + h / 2 - 0.025, z - 0.03, w - 0.06, 0.05, 0.075, 'paint', col, 0.006); n = 2 if w > 0.8 else 1; [k.boxes([(x + (i / n - 0.5) * w, y + h * j / 2 + 0.03, z - 0.02 - 0.02 * (1 - j)) for i in range(1, n)], 0.022, h / 2 - 0.06, 0.03, 'paint', col, 0.004) for j in (0, 1)]; k.boxes([(x, y + h * 0.75, z - 0.02)], w - 0.08, 0.02, 0.03, 'paint', col, 0.004)
    elif kind == 'steel': # many small panes
        n, r = max(2, round(w / 0.42)), max(2, round(h / 0.45)); k.boxes([(x + (i / n - 0.5) * w, y + 0.03, z - 0.02) for i in range(1, n)], 0.026, h - 0.06, 0.04, 'paint', col, 0.004); k.boxes([(x, y + h * j / r, z - 0.02) for j in range(1, r)], w - 0.06, 0.026, 0.04, 'paint', col, 0.004)
    elif kind == 'french': k.boxes([(x, y, z - 0.02)], 0.08, h, 0.05, 'paint', col, 0.006); k.boxes([(x + s * w / 4, y + h * v, z - 0.02) for s in (-1, 1) for v in (0.28, 0.76)], w / 2 - 0.08, 0.03, 0.035, 'paint', col, 0.004)
    elif kind == 'wide': k.boxes([(x + (0.5 - 0.32) * w, y, z - 0.02)], 0.06, h, 0.05, 'paint', col, 0.006)
    elif kind == 'lattice':
        n = max(3, round(w / 0.16)); r = max(4, round(h / 0.22)); k.boxes([(x + (i / n - 0.5) * w, y + 0.03, z - 0.02) for i in range(1, n)], 0.024, h - 0.06, 0.035, 'wood', col, 0.004); k.boxes([(x, y + h * j / r, z - 0.02) for j in range(1, r)], w - 0.06, 0.024, 0.035, 'wood', col, 0.004)
    if kind != 'lattice': k.quad((x - w / 2, y, z - 0.055), (x + w / 2, y, z - 0.055), (x + w / 2, y + h, z - 0.055), (x - w / 2, y + h, z - 0.055), 'see', '#dfe8e6')
    else: k.quad((x - w / 2, y, z - 0.045), (x + w / 2, y, z - 0.045), (x + w / 2, y + h, z - 0.045), (x - w / 2, y + h, z - 0.045), 'glass' if on else 'cloth', rgb('#ffce88') * R(0.5, 0.9) if on else '#e0d6bc'); return
    if flat: k.quad((x - w / 2, y, -t - 0.2), (x + w / 2, y, -t - 0.2), (x + w / 2, y + h, -t - 0.2), (x - w / 2, y + h, -t - 0.2), 'glass' if on else 'render', np.array(tone) * R(0.25, 0.7) if on else '#2c2a28'); return
    room(k, x, y, w, h, -t - 0.02, R(1.8, 3.2), np.array(tone) * R(0.6, 1.2) if on else None, ['#8a7a64', '#7a6a5c', '#6c7466', '#94806a', '#70665e'][int(R(0, 5))])
    if R(0, 1) < curtain:
        c = ['#c8bca4', '#a8584a', '#d8d2c4', '#7f8a78', '#b89a62'][int(R(0, 5))]; g = R(0.14, 0.34)
        for s in (-1, 1): V, F = grid(np.linspace(0, 1, 26), np.linspace(0, 1, 5), lambda u, v: np.stack([x + s * (w / 2 - u * w * g), y + v * h, -t - 0.05 + 0.028 * np.sin(u * 26 + s)], 1)); k.put(Tpl(V, F if s < 0 else F[:, ::-1]), 'cloth', c)
    if R(0, 1) < blind: g = R(0.2, 0.55); k.quad((x - w / 2, y + h * (1 - g), z - 0.09), (x + w / 2, y + h * (1 - g), z - 0.09), (x + w / 2, y + h, z - 0.09), (x - w / 2, y + h, z - 0.09), 'cloth', '#d8c8a0')

def sill(k, x, y, w, mat='ashlar', col='#cfc6b2', d=0.14, h=0.09): k.box(x, y - h, d / 2 - 0.06, w + 0.22, h, d + 0.12, mat, col, 0.012)
def head(k, x, y, w, kind='stone', col='#cfc6b2', brick='#8a4a36'):
    if kind == 'stone': k.box(x, y, -0.03, w + 0.30, 0.22, 0.14, 'render', col, 0.012); k.box(x, y + 0.22, 0.01, w + 0.38, 0.06, 0.20, 'render', col, 0.012)
    elif kind == 'arch': # bricks on end in a flat arch, a keystone in the middle
        n = max(5, round((w + 0.2) / 0.082)); P = [((i + 0.5) / n * (w + 0.2) - w / 2 - 0.1 + x, y, -0.04) for i in range(n)]; k.put(rbox(0.070, 0.25, 0.10, 0.008, 9), 'clay', brick, P, rots(np.zeros(n), np.zeros(n), np.array([-(p[0] - x) * 0.32 for p in P])), vary=0.16); k.box(x, y - 0.02, -0.01, 0.17, 0.32, 0.12, 'render', col, 0.012)
    elif kind == 'hood': k.box(x, y + 0.02, 0.02, w + 0.34, 0.10, 0.22, 'render', col, 0.012); [k.box(x + s * (w / 2 + 0.10), y - 0.24, 0.02, 0.11, 0.27, 0.16, 'render', col, 0.02) for s in (-1, 1)]
def cornice(k, w, y, mat='render', col='#cfc6b2', s=1.0, dent=True):
    for dy, h, o in ((0, 0.12, 0.06), (0.12, 0.10, 0.14), (0.34, 0.14, 0.34), (0.48, 0.10, 0.42)): k.box(0, y + dy * s, o * s / 2 - 0.10, w + o * s * 1.0, h * s, o * s + 0.2, mat, col, 0.014)
    if dent: n = int(w / (0.26 * s)); k.boxes([((i + 0.5) / n * w - w / 2, y + 0.22 * s, 0.10 * s) for i in range(n)], 0.12 * s, 0.12 * s, 0.22 * s, mat, col, 0.01, 0.02); k.box(0, y + 0.22 * s, 0.0, w, 0.12 * s, 0.06, mat, col)
def band(k, w, y, h=0.18, o=0.05, mat='render', col='#cfc6b2'): k.box(0, y, o / 2 - 0.05, w + o, h, o + 0.1, mat, col, 0.012)
def railing(k, x0, x1, y, z, h=0.95, col='#1d1b1a', fancy=False):
    n = max(2, round((x1 - x0) / 0.12)); k.box((x0 + x1) / 2, y + h - 0.02, z, x1 - x0, 0.035, 0.045, 'iron', col, 0.006); k.box((x0 + x1) / 2, y + 0.06, z, x1 - x0, 0.03, 0.03, 'iron', col, 0.006); k.bars([(x0 + (i + 0.5) / n * (x1 - x0), y + 0.06, z) for i in range(n)], 0.009, h - 0.08, 'iron', col)
    if fancy: [k.rod([(x0 + (i + 0.5) / (n // 3) * (x1 - x0) + math.cos(a) * 0.075, y + h * 0.55 + math.sin(a) * 0.075, z + 0.012) for a in np.linspace(0, 2 * PI, 13)], 0.007, 'iron', col) for i in range(max(1, n // 3))]
def balcony(k, x, y, w, d=0.75, kind='iron', col='#1d1b1a', slab='#cfc6b2', mat='render', green=False):
    k.box(x, y - 0.14, d / 2 - 0.02, w, 0.14, d, mat, slab, 0.014)
    if kind == 'iron':
        railing(k, x - w / 2 + 0.03, x + w / 2 - 0.03, y, d - 0.06, 0.95, col, True)
        for s in (-1, 1):
            with k.at(x + s * (w / 2 - 0.04), y, 0, Q90): railing(k, -d + 0.06, -0.02, 0, 0, 0.95, col)
            k.rod([(x + s * w * 0.36, y - 0.62, 0.02), (x + s * w * 0.36, y - 0.36, 0.10), (x + s * w * 0.36, y - 0.16, d * 0.7)], 0.022, 'iron', col)
    elif kind == 'glass': [k.quad((x - w / 2, y, d - 0.03), (x + w / 2, y, d - 0.03), (x + w / 2, y + 0.98, d - 0.03), (x - w / 2, y + 0.98, d - 0.03), 'see', '#cfe4dc')]; k.box(x, y + 0.98, d - 0.03, w, 0.04, 0.05, 'chrome', '#c8ccd0'); [k.quad((x + s * w / 2, y, d), (x + s * w / 2, y, 0), (x + s * w / 2, y + 0.98, 0), (x + s * w / 2, y + 0.98, d), 'see', '#cfe4dc') for s in (-1, 1)]
    elif kind == 'solid': k.box(x, y - 0.14, d - 0.04, w, 1.10, 0.08, mat, col, 0.012); [k.box(x + s * (w / 2 - 0.04), y - 0.14, d / 2, 0.08, 1.10, d, mat, col, 0.012) for s in (-1, 1)]
    if green: k.box(x, y + 0.72, d + 0.08, w * 0.92, 0.20, 0.20, 'wood', '#8a6a48', 0.01); planter(k, x, y + 0.9, d + 0.08, w * 0.88, 0.12)
def planter(k, x, y, z, w, d=0.12, h=0.34, n=None, cols=GREEN, hang=0.35):
    """Leaves that spill over an edge."""
    n = n or int(900 * w); r = W.rnd; u = r.uniform(-w / 2, w / 2, n); v = r.normal(0, 0.45, n); P = np.stack([x + u, y + np.where(v > 0, v * h * 0.6, v * hang * (0.6 + 0.4 * np.sin(u * 7))), z + np.where(v > 0, r.normal(0, d * 0.5, n), d * 0.8 + np.abs(r.normal(0, 0.03, n)))], 1); leaves(k, P, np.stack([r.normal(0, 0.7, n), r.uniform(0.1, 1, n), r.uniform(0.2, 1, n)], 1), 0.085, cols)
def awning(k, x, y, w, d, cols, drop=0.45, n=None, z=0.0):
    n = n or max(5, round(w / 0.34)) | 1
    for i in range(n):
        a, b = x - w / 2 + i * w / n, x - w / 2 + (i + 1) * w / n; V, F = grid(np.linspace(a, b, 5), np.linspace(0, 1, 12), lambda u, v: np.stack([u, y - v * drop - 0.05 * np.sin(v * PI), z + v * d], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', cols[i % 2], vary=0.02)
        V, F = grid(np.linspace(a, b, 9), np.linspace(0, 1, 5), lambda u, v: np.stack([u, y - drop - v * 0.24 * (0.6 + 0.4 * np.sin((u - a) / (b - a) * PI)), np.full_like(u, z + d + 0.006) + 0.012 * np.sin(u * 9 + v * 3)], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', cols[i % 2], vary=0.02)
    [k.rod([(x + s * (w / 2 - 0.04), y - drop, z + d - 0.02), (x + s * (w / 2 - 0.04), y - drop - 0.15, z + 0.02)], 0.012, 'iron', '#33302c') for s in (-1, 1)]; k.rod([(x - w / 2, y - drop, z + d - 0.01), (x + w / 2, y - drop, z + d - 0.01)], 0.016, 'iron', '#33302c')

WARES = dict(food=['#b3261c', '#d0702a', '#c8b04a', '#8a9a4a'], books=['#6a2f28', '#33506a', '#c8a24a', '#3f5a40', '#7a5a3a'], tins=['#a8322c', '#d8b048', '#e8e0d0', '#2f5574'], light=['#e8e6e0', '#d0d4d6', '#b8bcc0'])
def shop(k, x, w, h=2.9, col='#1f3a30', name='', ware='food', glow=WARM, door=0.0, font='slab', gild='#d8a850', style='old', awncols=None, stall=0.55, letter=0.30, mat='paint', recess=0.12):
    """A shop front: posts, a board with its name, big panes, goods behind them. door = where the door is, in parts of the width."""
    fh = 0.62; H = h - fh; dw = 0.95; dx = x + door * w; z0 = -recess
    k.box(x, H, 0.05, w, fh, 0.24, mat, col, 0.015); k.box(x, h - 0.04, 0.10, w + 0.12, 0.11, 0.40, mat, col, 0.015); k.box(x, H - 0.05, 0.08, w + 0.04, 0.07, 0.32, mat, col, 0.012)
    if name: text(k, name, x, H + (fh - letter) / 2, 0.17, letter, 'gold' if style == 'old' else 'lit' if style == 'neon' else 'white', gild, font, 0.035, w * 0.88)
    for s in (-1, 1):
        k.box(x + s * (w / 2 - 0.12), 0, 0.03, 0.24, H, 0.26, mat, col, 0.012)
        if style == 'old': k.box(x + s * (w / 2 - 0.12), 0, 0.05, 0.30, 0.32, 0.30, mat, col, 0.015); k.box(x + s * (w / 2 - 0.12), H - 0.22, 0.05, 0.30, 0.14, 0.30, mat, col, 0.015); k.box(x + s * (w / 2 - 0.12), H, 0.15, 0.24, fh + 0.05, 0.20, mat, col, 0.02)
    k.slab_(x - w / 2, x + w / 2, H, h, -0.5, -0.05, 'render', '#40382e')
    # the shop inside
    d = 3.0; a, b = x - w / 2, x + w / 2; k.quad((a, 0, -d), (b, 0, -d), (b, H, -d), (a, H, -d), 'render', '#a89878'); k.quad((a, 0, 0), (a, 0, -d), (a, H, -d), (a, H, 0), 'render', '#9a8a6c'); k.quad((b, 0, -d), (b, 0, 0), (b, H, 0), (b, H, -d), 'render', '#9a8a6c'); k.quad((a, 0.02, 0), (b, 0.02, 0), (b, 0.02, -d), (a, 0.02, -d), 'wood', '#7a5a3c'); k.quad((a, H - 0.01, -d), (b, H - 0.01, -d), (b, H - 0.01, 0), (a, H - 0.01, 0), 'render', '#c8c0b0')
    for i in range(max(1, round(w / 1.7))): u = a + (i + 0.5) / max(1, round(w / 1.7)) * w; k.put(ball(0.10, 0.09, 14, 8, True), 'lit', np.array(glow), (u, H - 0.42, -0.95)); k.rod([(u, H, -0.95), (u, H - 0.33, -0.95)], 0.006); lamps.append((*k.out((u, H - 0.60, -0.8)), 1.1, *glow))
    r = W.rnd; c = WARES[ware]
    for y in (0.7, 1.15, 1.6, 2.05): # shelves at the back
        if y > H - 0.3: continue
        k.box(x, y, -d + 0.2, w - 0.3, 0.03, 0.34, 'wood', '#6a4a30', 0.004); m = int((w - 0.4) / 0.13); k.put(rbox(0.095, 0.26, 0.16, 0.008, 9), 'paint', np.array([rgb(c[i]) for i in r.integers(0, len(c), m)]), [((i + 0.5) / m * (w - 0.4) - (w - 0.4) / 2 + x, y + 0.03, -d + 0.2) for i in range(m)], None, np.stack([r.uniform(0.7, 1.1, m), r.uniform(0.6, 1.2, m), np.ones(m)], 1), vary=0.2)
    segs = [(a + 0.24, dx - dw / 2 - 0.05), (dx + dw / 2 + 0.05, b - 0.24)] if door is not None else [(a + 0.24, b - 0.24)]
    for p, q in segs:
        g = q - p
        if g < 0.35: continue
        m = (p + q) / 2; k.box(m, 0, z0, g, stall, 0.16, mat, col, 0.012); k.box(m, stall, z0 + 0.04, g, 0.06, 0.28, mat, col, 0.01); n = max(1, round(g / 1.25)); k.boxes([(p + i / n * g, stall, z0) for i in range(n + 1)], 0.05, H - stall, 0.09, mat, col, 0.008); 
        if style == 'old': k.box(m, H - 0.62, z0, g, 0.05, 0.08, mat, col, 0.008); nn = n * 3; k.boxes([(p + (i + 0.5) / nn * g + g / nn / 2, H - 0.6, z0) for i in range(nn - 1)], 0.022, 0.58, 0.04, mat, col, 0.004)
        k.quad((p, stall, z0 - 0.02), (q, stall, z0 - 0.02), (q, H, z0 - 0.02), (p, H, z0 - 0.02), 'see', '#e0ebe6'); k.box(m, stall - 0.02, z0 - 0.45, g, 0.04, 0.72, 'wood', '#8a6a48', 0.006)
        if ware == 'food':
            for i in range(max(1, int(g / 0.52))): u = p + (i + 0.5) / max(1, int(g / 0.52)) * g; tray(k, u, stall + 0.03, z0 - 0.36, 0.46, 0.44, 0.12, 0.25); pile(k, u, stall + 0.06, z0 - 0.36, 0.40, 0.38, 0.052, [c[i % 4], c[i % 4], '#c8502a'], 60)
        elif ware == 'light': [k.box(p + (i + 0.5) / max(1, int(g / 0.7)) * g, stall + 0.02, z0 - 0.4, 0.30, 0.42, 0.10, 'white', c[i % 3], 0.02) for i in range(max(1, int(g / 0.7)))]
        else: mm = int(g / 0.16); k.put(rbox(0.13, 0.34, 0.06, 0.006, 9), 'paint', np.array([rgb(c[i]) for i in r.integers(0, len(c), mm)]), [(p + (i + 0.5) / mm * g, stall + 0.02, z0 - 0.3 - 0.12 * (i % 2)) for i in range(mm)], rots(r.normal(0, 0.15, mm), np.full(mm, -0.16), np.zeros(mm)), vary=0.2)
    if door is not None:
        zd = z0 - 0.35; k.box(dx, H - 0.42, zd, dw, 0.06, 0.10, mat, col, 0.008); [k.box(dx + s * dw / 2, 0, zd / 2 + 0.02, 0.10, H, abs(zd) + 0.1, mat, col, 0.01) for s in (-1, 1)]; k.quad((dx - dw / 2, H - 0.38, zd), (dx + dw / 2, H - 0.38, zd), (dx + dw / 2, H, zd), (dx - dw / 2, H, zd), 'see', '#e0ebe6'); k.box(dx, 0.02, zd, dw - 0.1, 0.75, 0.05, mat, col, 0.01); [k.box(dx + s * (dw / 2 - 0.10), 0.02, zd, 0.10, H - 0.48, 0.05, mat, col, 0.008) for s in (-1, 1)]; k.box(dx, H - 0.56, zd, dw - 0.1, 0.10, 0.05, mat, col, 0.008); k.quad((dx - dw / 2, 0.7, zd), (dx + dw / 2, 0.7, zd), (dx + dw / 2, H - 0.5, zd), (dx - dw / 2, H - 0.5, zd), 'see', '#e0ebe6'); k.rod([(dx + 0.28, 0.9, zd + 0.07), (dx + 0.28, 1.25, zd + 0.07)], 0.016, 'gold', '#d8a850'); k.box(dx, -0.02, zd / 2 + 0.05, dw, 0.10, 0.75, 'pave', '#a8a49a', 0.012)
    if awncols: awning(k, x, H - 0.03, w - 0.1, 1.15, awncols, 0.42, z=0.16)

def fire_escape(k, x, ys, w=2.4, col='#2a2826'):
    """Iron landings one above the other with steep stairs between them."""
    for i, y in enumerate(ys):
        d = 1.0; k.boxes([(x, y, 0.08 + j * 0.10) for j in range(10)], w, 0.03, 0.055, 'iron', col, 0.004); railing(k, x - w / 2, x + w / 2, y, d, 0.95, col); [k.rod([(x + s * w / 2, y, d), (x + s * w / 2, y - 0.7, 0.02)], 0.018, 'iron', col) for s in (-1, 1)]
        for s in (-1, 1):
            with k.at(x + s * w / 2, y, 0, Q90): railing(k, -d, -0.02, 0, 0, 0.95, col)
        if i + 1 < len(ys):
            u = 1 if i % 2 else -1; H = ys[i + 1] - y; n = 11; [k.rod([(x - u * w * 0.36, y, z), (x + u * w * 0.36, y + H, z)], 0.022, 'iron', col) for z in (0.35, 0.80)]; k.boxes([(x - u * w * 0.36 + u * w * 0.72 * j / n, y + H * j / n, 0.575) for j in range(1, n)], 0.17, 0.02, 0.45, 'iron', col, 0.004); k.rod([(x - u * w * 0.36, y + 0.85, 0.80), (x + u * w * 0.36, y + H + 0.85, 0.80)], 0.012, 'iron', col)
def pipe(k, x, y0, y1, col='#2e2c2a', r=0.05): k.put(tube(r, r, y1 - y0, 10, 1), 'iron', col, (x, y0, r + 0.03)); k.boxes([(x, v, 0.05) for v in np.arange(y0 + 0.4, y1, 1.9)], 0.16, 0.05, 0.14, 'iron', col, 0.006)
def door(k, x, w=1.0, h=2.2, col='#2c4a3e', frame='#d8d0be', fan=True, steps=2, lampc=WARM, mat='paint'):
    for i in range(steps): k.box(x, -0.02, 0.22 + 0.30 * (steps - 1 - i), w + 0.7, 0.16 * (i + 1) + 0.02, 0.36 if i < steps - 1 else 0.6, 'pave', '#b4aea2', 0.015)
    y = 0.16 * steps; k.box(x, y, -0.16, w, h, 0.07, mat, col, 0.01); k.boxes([(x + sx * w * 0.23, y + v, -0.115) for sx in (-1, 1) for v in (0.16, 1.05)], w * 0.32, 0.72, 0.03, mat, col, 0.012); k.put(ball(0.035, 0.035, 10, 6, True), 'gold', '#d8a850', (x + w * 0.36, y + 1.0, -0.08)); [k.box(x + s * (w / 2 + 0.07), y, -0.06, 0.14, h + (0.5 if fan else 0), 0.24, 'render', frame, 0.012) for s in (-1, 1)]; k.box(x, y + h, -0.06, w, 0.08, 0.2, 'render', frame, 0.01)
    if fan: k.quad((x - w / 2, y + h + 0.08, -0.12), (x + w / 2, y + h + 0.08, -0.12), (x + w / 2, y + h + 0.5, -0.12), (x - w / 2, y + h + 0.5, -0.12), 'glass', np.array(lampc) * 0.8); k.box(x, y + h + 0.5, 0.0, w + 0.45, 0.12, 0.36, 'render', frame, 0.012)
def lantern(k, x, y, z=0.0, s=1.0, col='#1f1d1c', tone=WARM, power=1.0):
    k.rod([(x, y + 0.45 * s, 0.0), (x, y + 0.55 * s, 0.16 * s), (x, y + 0.40 * s, 0.34 * s)], 0.014 * s, 'iron', col); k.put(tube(0.075 * s, 0.11 * s, 0.26 * s, 6, 1), 'lit', np.array(tone), (x, y, 0.34 * s + z)); k.put(tube(0.15 * s, 0.03 * s, 0.10 * s, 6, 1), 'iron', col, (x, y + 0.26 * s, 0.34 * s + z)); [k.rod([(x + math.sin(a) * 0.08 * s, y, 0.34 * s + z + math.cos(a) * 0.08 * s), (x + math.sin(a) * 0.115 * s, y + 0.27 * s, 0.34 * s + z + math.cos(a) * 0.115 * s)], 0.007 * s, 'iron', col) for a in np.arange(6) * PI / 3]; lamps.append((*k.out((x, y + 0.1 * s, 0.34 * s + z)), power, *tone))
def mansard(k, w, y, d, h=2.3, col='#5c6066', n=3, trim='#d8d0be', lit=0.7, win=(0.8, 1.15)):
    """A steep slate roof with windows in it."""
    q = W.UVS['slate'] / 3.4; e = 0.75; V = np.array([(-w / 2, y, 0.05), (w / 2, y, 0.05), (w / 2, y + h, -e), (-w / 2, y + h, -e), (-w / 2, y + h, -d), (w / 2, y + h, -d), (-w / 2, y, -d), (w / 2, y, -d)]); k.raw(V, np.array([[0, 1, 2, 3], [3, 2, 5, 4], [1, 7, 5, 2], [6, 0, 3, 4]]), np.array([[(-w / 2 * q, 0), (w / 2 * q, 0), (w / 2 * q, h * q), (-w / 2 * q, h * q)], [(0, 0), (w * q, 0), (w * q, d * q), (0, d * q)], [(0, 0), (d * q, 0), (d * q, h * q), (0, h * q)], [(0, 0), (d * q, 0), (d * q, h * q), (0, h * q)]]), 'slate', col); k.box(0, y + h - 0.02, -e, w + 0.1, 0.12, 0.2, 'render', trim, 0.012)
    for i in range(n):
        u = (i + 0.5) / n * w - w / 2; a, b = win
        with k.at(u, y + 0.35, -0.02): wall(k, a + 0.36, 0, b + 0.32, [(0, 0.10, a, b)], 'render', trim, 0.6); window(k, 0, 0.10, a, b, 'sash', '#f0ece0', lit, t=0.4); k.box(0, b + 0.32, -0.25, a + 0.6, 0.10, 0.9, 'render', trim, 0.012); V, F = grid(np.linspace(0, PI, 13), np.array([-1.0, 0.16]), lambda a_, z: np.stack([-np.cos(a_) * (a / 2 + 0.26), b + 0.42 + np.sin(a_) * 0.26, z], 1)); k.put(Tpl(V, F), 'slate', col); V, F = grid(np.linspace(0, PI, 13), np.array([0.0, 1.0]), lambda a_, r: np.stack([-np.cos(a_) * (a / 2 + 0.24) * r, b + 0.42 + np.sin(a_) * 0.24 * r, np.full_like(r, 0.14)], 1)); k.put(Tpl(V, F), 'render', trim)
def stack_(k, x, y, z, h=1.6, w=0.9, d=0.5, col='#8a4a36', pots=3, smokes=True):
    k.slab_(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, 'brick', col); k.box(x, y + h, z, w + 0.14, 0.12, d + 0.14, 'render', '#a89a84', 0.012); [k.put(tube(0.10, 0.085, 0.42, 12, 1), 'clay', '#b06a48', (x + (i + 0.5) / pots * w - w / 2, y + h + 0.12, z)) for i in range(pots)]
    if smokes: smoke.append([float(v) for v in k.out((x, y + h + 0.6, z))])
def plot(k, s, side, back):
    """The frame of a plot beside the lane, in metres: use it with `with`."""
    p, a = frame(s, side * back); return k.at(*p, R=rot(-side * Q90 - a))

# -- the ground --
def ribbon(k, a, b, mat, col, y=0.0, s0=-5, s1=60, n=130, m=8, crown=0.0, wob=0.0):
    """A strip along the lane from a to b metres beside its middle, its picture laid along it."""
    q = W.UVS[mat] / 3.4; us = np.linspace(a, b, m + 1); vs = np.linspace(s0, s1, n + 1); V = np.array([frame(v, u)[0] + [0, y + crown * (1 - (u / max(abs(a), abs(b))) ** 2) + wob * math.sin(u * 2.1 + v) * math.sin(v * 0.7), 0] for v in vs for u in us]); F, U = [], []
    for j in range(n):
        for i in range(m): p = j * (m + 1) + i; F.append((p, p + 1, p + m + 2, p + m + 1)); U.append([(us[i] * q, vs[j] * q), (us[i + 1] * q, vs[j] * q), (us[i + 1] * q, vs[j + 1] * q), (us[i] * q, vs[j + 1] * q)])
    k.raw(V, np.array(F), np.array(U), mat, col)
def kerbs(k, a, col='#a09c94', mat='ashlar', h=0.13, w=0.22, y=0.0, s1=58):
    P, A = [], []
    for s in np.arange(-3, s1, 0.92): p, t = frame(s + 0.46, a); P.append(p + [0, y - 0.1, 0]); A.append(-t)
    k.put(rbox(w, h + 0.1, 0.90, 0.02, 9), 'render' if mat == 'ashlar' else mat, col, P, rots(np.array(A), np.zeros(len(A)), np.zeros(len(A))), vary=0.10)
def rails(k, a, col='#8c8a86'):
    for u in (a - 0.72, a + 0.72): k.put(swept([frame(s, u)[0] + [0, 0.012, 0] for s in np.arange(-4, 58, 0.8)], 0.035, 4), 'chrome', col); ribbon(k, u - 0.10, u - 0.035, 'iron', '#2a2826', 0.006, m=1)
def setts(k, a, b, cols=('#6e6a66', '#7b766e', '#5f5d5c', '#857c70'), size=(0.17, 0.11), s0=-3.5, s1=46, y=-0.10, mat='cobble', bev=0.16):
    """Squared stones in rows."""
    q = W.rnd; T = [rbox(1, 1, 1, bev, 0.5, 0.04, 2.2) for _ in range(5)]; P, Z, A = [], [], []; s = s0
    while s < s1:
        d = size[1] * q.uniform(0.92, 1.1); x = a + q.uniform(-0.1, 0)
        while x < b: w = size[0] * q.uniform(0.8, 1.25); p, t = frame(s + d / 2, min(b, x + w / 2)); P.append(p + [0, y + q.normal(0, 0.003), 0]); Z.append((w - 0.012, 0.12, d - 0.012)); A.append(-t + q.normal(0, 0.02)); x += w
        s += d
    P, Z, A = np.array(P), np.array(Z), np.array(A); pick = q.integers(0, 5, len(P)); tone = np.array([rgb(c) for c in cols])[q.integers(0, len(cols), len(P))]; n = np.zeros(len(P))
    for i, t in enumerate(T): m = pick == i; k.put(t, mat, tone[m], P[m], rots(A[m], q.normal(0, 0.02, m.sum()), n[m]), Z[m], vary=0.12, uvs=W.UVS[mat])

# -- things of the later ages --
def loft(k, st, mat, col, n=28, power=4.0, caps=True, vary=0.0):
    """A body along z out of sections (z, half width, foot, top[, roundness])."""
    V, F = [], []
    for z, w, y0, y1, *p in st:
        e = 2 / (p[0] if p else power)
        for i in range(n): a = i / n * 2 * PI; c, s = math.cos(a), math.sin(a); V.append((w * math.copysign(abs(c) ** e, c), (y0 + y1) / 2 + (y1 - y0) / 2 * math.copysign(abs(s) ** e, s), z))
    for j in range(len(st) - 1):
        for i in range(n): F.append((j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) if st[1][0] < st[0][0] else (j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i))
    if caps:
        for j in ((0, len(st) - 1) if caps is True else caps): b = j * n; m = n // 2; [F.append((b + i, b + i + 1, b + n - 2 - i, b + n - 1 - i)) for i in range(m - 1)]
    k.put(Tpl(np.array(V), np.array(F)), mat, col, vary=vary)
def wheel(k, x, y, z, r, w=0.18, rim='#b8bcc0', spokes=0, tyre='#1a1918'):
    k.put(tube(r, r, w, 30, 1), 'iron' if False else 'render', tyre, (x - w / 2, y, z), rot(0, 0, -Q90)); [k.put(tube(r * 0.62, r * 0.62, 0.02, 24, 1), 'chrome', rim, (x + s * (w / 2 + 0.004) - 0.01, y, z), rot(0, 0, -Q90)) for s in (-1, 1)]; [k.put(tube(r * 0.18, r * 0.14, 0.05, 14, 1), 'chrome', rim, (x + s * w / 2 - (0.05 if s < 0 else 0), y, z), rot(0, 0, -Q90)) for s in (-1, 1)]
def oldcar(k, col='#1f2f3a', cab=True):
    loft(k, [(2.0, 0.34, 0.50, 1.18), (1.92, 0.38, 0.46, 1.24), (0.75, 0.47, 0.44, 1.30), (0.55, 0.64, 0.40, 1.30), (-1.35, 0.74, 0.38, 1.24), (-1.85, 0.66, 0.42, 1.12), (-2.0, 0.5, 0.5, 0.95)], 'gloss', col); loft(k, [(0.62, 0.60, 1.1, 1.26), (0.40, 0.63, 1.1, 1.78), (0.2, 0.65, 1.1, 1.86), (-1.1, 0.65, 1.1, 1.86), (-1.5, 0.58, 1.1, 1.66), (-1.75, 0.5, 1.0, 1.15)], 'gloss', col, power=5)
    for s in (-1, 1):
        k.boxes([(s * 0.635, 1.30, z) for z in (-0.05, -0.75)], 0.05, 0.40, 0.58, 'gloss', '#0d1012', 0.02); [k.put(swept([(s * 0.78, 0.36 + math.sin(a) * 0.46, z + math.cos(a) * 0.52) for a in np.linspace(-0.25 if z > 0 else 0.1, PI + 0.1, 15)], 0.13, 10), 'gloss', col) for z in (1.30, -1.25)]; k.box(s * 0.80, 0.34, 0.02, 0.28, 0.05, 1.7, 'iron', '#1c1b1a'); [wheel(k, s * 0.76, 0.36, z, 0.36, 0.15) for z in (1.30, -1.25)]; k.put(ball(0.13, 0.13, 16, 10, True), 'chrome', '#d0d4d6', (s * 0.46, 1.05, 1.95)); k.put(tube(0.10, 0.10, 0.03, 16, 1), 'lit', (1.0, 0.85, 0.6), (s * 0.46, 1.05, 2.06), rot(0, Q90))
    k.box(0, 1.34, 0.50, 1.02, 0.36, 0.05, 'gloss', '#0d1012', 0.01, rot(0, -0.35)); k.box(0, 0.52, 2.0, 0.50, 0.66, 0.06, 'chrome', '#c8ccd0', 0.03); k.box(0, 0.42, 2.2, 1.5, 0.10, 0.06, 'chrome', '#c8ccd0', 0.02); k.box(0, 0.42, -2.15, 1.4, 0.10, 0.06, 'chrome', '#c8ccd0', 0.02); k.box(0, 1.38, -1.62, 0.6, 0.22, 0.05, 'gloss', '#0d1012', 0.01, rot(0, 0.5))
def newcar(k, col='#a8adb0', van=False):
    t = 1.42 if not van else 1.95; loft(k, [(2.15, 0.62, 0.34, 0.62), (2.08, 0.80, 0.26, 0.74), (1.3, 0.90, 0.22, 0.92), (0.4, 0.92, 0.22, 0.98), (-1.6, 0.92, 0.22, 1.02), (-2.1, 0.86, 0.28, 0.98), (-2.22, 0.72, 0.40, 0.84)], 'gloss', col, power=5); loft(k, [(1.05, 0.70, 0.86, 0.96), (0.25, 0.74, 0.86, t - 0.04), (0.0, 0.74, 0.86, t), (-1.2, 0.73, 0.86, t - 0.02), (-1.95, 0.66, 0.86, 1.02 if not van else t - 0.1)], 'gloss', '#0b0e11', power=6); k.box(0, t - 0.015, -0.52, 1.18, 0.035, 1.35, 'gloss', col, 0.015)
    for s in (-1, 1): [wheel(k, s * 0.82, 0.33, z, 0.33, 0.21) for z in (1.32, -1.36)]; k.box(s * 0.60, 0.62, 2.03, 0.34, 0.10, 0.16, 'lit', (0.9, 0.95, 1.0), 0.03); k.box(s * 0.62, 0.74, -2.10, 0.34, 0.09, 0.14, 'lit', (1.0, 0.08, 0.05), 0.03); k.box(s * 0.98, 0.94, 0.55, 0.16, 0.12, 0.08, 'gloss', col, 0.03)
    k.box(0, 0.33, 2.12, 0.9, 0.14, 0.08, 'gloss', '#101214', 0.02)
def lorry(k, col='#5a6450', load='#6a5a44'):
    k.box(0, 0.70, 2.30, 0.98, 0.72, 1.30, 'gloss', col, 0.10); k.box(0, 0.66, 2.97, 0.86, 0.80, 0.08, 'iron', '#2c2e2a', 0.02); k.boxes([(u, 0.70, 3.02) for u in np.linspace(-0.36, 0.36, 9)], 0.03, 0.72, 0.03, 'sheet', '#8a8e84', 0.006); k.box(0, 0.62, 1.05, 1.75, 1.05, 1.45, 'gloss', col, 0.06); k.box(0, 2.28, 1.02, 1.72, 0.14, 1.50, 'gloss', col, 0.06); k.boxes([(s * 0.82, 1.6, z) for s in (-1, 1) for z in (0.36, 1.70)], 0.09, 0.72, 0.09, 'gloss', col); k.box(0, 1.64, 1.72, 1.56, 0.62, 0.03, 'gloss', '#0d1012'); k.box(0, 1.60, 1.74, 0.05, 0.70, 0.05, 'gloss', col); [k.box(s * 0.84, 1.64, 1.02, 0.03, 0.62, 1.2, 'gloss', '#0d1012') for s in (-1, 1)]; k.box(0, 1.6, 0.34, 1.7, 0.7, 0.06, 'gloss', col)
    k.box(0, 0.75, -1.35, 2.0, 0.14, 3.3, 'wood', '#6a4c34'); [k.box(s * 1.0, 0.85, -1.35, 0.06, 0.6, 3.3, 'planks', load) for s in (-1, 1)]; k.box(0, 0.85, -3.0, 2.0, 0.6, 0.06, 'planks', load); V, F = grid(np.linspace(0, PI, 15), np.linspace(-3.0, 0.25, 14), lambda a, z: np.stack([-np.cos(a) * 1.0, 1.45 + np.sin(a) ** 0.6 * 0.95 - 0.03 * np.abs(np.sin(z * 3.9)), z], 1)); k.put(Tpl(V, F), 'cloth', '#77745a', vary=0.0); V, F = grid(np.linspace(0, PI, 15), np.array([0.0, 1.0]), lambda a, r: np.stack([-np.cos(a) * r, 1.45 + np.sin(a) ** 0.6 * 0.95 * r, np.full_like(r, -3.0)], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', '#6b6850', vary=0.0); k.box(0, 0.5, 2.98, 1.9, 0.20, 0.12, 'gloss', col, 0.03); [wheel(k, s * 0.86, 0.45, z, 0.45, 0.24) for s in (-1, 1) for z in (2.35, -2.1)]
    for s in (-1, 1): k.put(tube(0.13, 0.13, 0.10, 18, 1), 'chrome', '#b8bcb0', (s * 0.72, 1.18, 2.88), rot(0, Q90)); k.put(tube(0.105, 0.105, 0.02, 16, 1), 'lit', (1.0, 0.85, 0.6), (s * 0.72, 1.18, 2.985), rot(0, Q90)); V, F = grid(np.linspace(-0.05, PI + 0.25, 15), np.array([-0.20, 0.20]), lambda a, u: np.stack([s * 0.82 + u, 0.45 + np.sin(a) * 0.56, 2.35 + np.cos(a) * 0.60], 1)); [k.put(Tpl(V + [0, d, 0], F if d else F[:, ::-1]), 'gloss', col, vary=0.0) for d in (0.0, 0.03)]; k.box(s * 0.82, 0.50, 1.10, 0.34, 0.06, 1.3, 'iron', '#2a2c28')
def stargear(k, x, y, z, r, red='#b0201c', gold='#d8a43a', glow=False):
    """A red star with a golden gear: the sign of the communist line."""
    with k.at(x, y, z):
        n = 14; k.put(swept([(math.cos(a) * r * 0.50, math.sin(a) * r * 0.50, 0.06 * r) for a in np.linspace(0, 2 * PI, 41)], r * 0.075, 8), 'gold', gold); a = np.arange(n) / n * 2 * PI; k.put(rbox(r * 0.13, r * 0.15, r * 0.14, r * 0.02, 9), 'gold', gold, np.stack([np.cos(a) * r * 0.50, np.sin(a) * r * 0.50, np.full(n, 0.0)], 1), rots(np.zeros(n), np.zeros(n), a - Q90))
        P = [(math.sin(i * PI / 5) * (r if i % 2 == 0 else r * 0.40), math.cos(i * PI / 5) * (r if i % 2 == 0 else r * 0.40), 0.0) for i in range(10)]; m = 'lit' if glow else 'gloss'; [k.raw([(0, 0, r * 0.22), P[i], P[(i + 1) % 10], P[(i + 1) % 10]] if False else [(0, 0, r * 0.24), P[(i + 1) % 10], P[i], P[i]], np.array([[0, 1, 2, 3]]), np.zeros((1, 4, 2)), m, red) for i in range(10)]
def barbed(k, x0, x1, y, z, coil=True, posts=True, h=0.55, lean=0.18, col='#8a8c8c', r=0.24):
    """Barbed wire along x: posts that lean outwards, strands with their barbs, a coil on top."""
    q = W.rnd; n = max(1, round((x1 - x0) / 1.5))
    if posts: [k.rod([(x0 + (x1 - x0) * i / n, y, z), (x0 + (x1 - x0) * i / n, y + h * 0.5, z), (x0 + (x1 - x0) * i / n, y + h, z + lean)], 0.022, 'iron', '#4a4a48') for i in range(n + 1)]
    for v in (0.35, 0.68, 1.0): X = np.linspace(x0, x1, n * 4 + 1); k.rod([(a, y + h * v - 0.02 * math.sin((i % 4) / 4 * PI), z + max(0, v - 0.5) * 2 * lean) for i, a in enumerate(X)], 0.006, 'chrome', col, 4); m = int((x1 - x0) / 0.16); P = np.stack([q.uniform(x0, x1, m), np.full(m, y + h * v), np.full(m, z + max(0, v - 0.5) * 2 * lean)], 1); k.put(rbox(0.05, 0.007, 0.007, 0.001, 9), 'chrome', col, P, rots(q.uniform(0, 3, m), np.zeros(m), q.uniform(0, 3, m)))
    if coil: m = int((x1 - x0) / 0.26); A = np.linspace(0, m * 2 * PI, m * 14); k.rod(np.stack([x0 + (x1 - x0) * A / A[-1] + 0.10 * np.sin(A), y + h + r * 0.55 + r * np.cos(A), z + lean * 0.6 + r * np.sin(A)], 1), 0.007, 'chrome', col, 4); b = q.integers(0, len(A), m * 7); k.put(rbox(0.055, 0.008, 0.008, 0.001, 9), 'chrome', col, np.stack([x0 + (x1 - x0) * A[b] / A[-1] + 0.10 * np.sin(A[b]), y + h + r * 0.55 + r * np.cos(A[b]), z + lean * 0.6 + r * np.sin(A[b])], 1), rots(q.uniform(0, 3, len(b)), q.uniform(0, 3, len(b)), q.uniform(0, 3, len(b))))
def hanging(k, x, y, z, w, h, col='#a81c1a', sign=True, wave=0.05, edge='#d8a43a'):
    """A long cloth from a wall, its top at y."""
    V, F = grid(np.linspace(-w / 2, w / 2, 15), np.linspace(0, 1, 25), lambda u, v: np.stack([x + u, y - v * h, z + 0.10 + wave * np.sin(u * 5 / w + v * 4) * v], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', col, vary=0.0); k.rod([(x - w / 2 - 0.1, y, z + 0.10), (x + w / 2 + 0.1, y, z + 0.10)], 0.03, 'gold', '#c89a48')
    if edge: V, F = grid(np.linspace(-w / 2, w / 2, 9), np.array([0.955, 0.985]), lambda u, v: np.stack([x + u, y - v * h, z + 0.115 + wave * np.sin(u * 5 / w + v * 4) * v], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', edge, vary=0.0)
    if sign: stargear(k, x, y - h * 0.32, z + 0.13, w * 0.30, '#e8c25a', '#e8c25a')
def speakers(k, h=4.6, col='#4a4c4a'):
    k.put(tube(0.12, 0.08, h, 12, 2), 'concrete', '#a8a49c'); k.box(0, h - 0.4, 0, 0.9, 0.08, 0.08, 'iron', col)
    for a in (-0.5, 0.5, PI - 0.5, PI + 0.5): 
        with k.at(0, h - 0.25, 0, a, 0.15): k.put(tube(0.05, 0.24, 0.42, 18, 1, False), 'sheet', '#8a8e8a', (0, 0, 0.1), rot(0, Q90)); k.put(tube(0.24, 0.05, 0.42, 18, 1, False), 'iron', '#2a2c2a', (0, 0, 0.52), rot(0, -Q90) @ rot(0, 0, 0)); k.put(ball(0.09, 0.09, 12, 8, True), 'iron', col, (0, 0, 0.12))
def panes(k, w, y0, y1, nx, ny, z=0.02, lit=0.5, tone=WARM, fill=(0.62, 0.66), dark='#20262a', x=0.0, bright=0.5):
    """Many far windows at once."""
    q = W.rnd; u, v = np.meshgrid((np.arange(nx) + 0.5) / nx * w - w / 2 + x, (np.arange(ny) + 0.5) / ny * (y1 - y0) + y0); P = np.stack([u.ravel(), v.ravel(), np.full(nx * ny, z)], 1); a, b = w / nx * fill[0] / 2, (y1 - y0) / ny * fill[1] / 2; T = Tpl(np.array([(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0)]), np.array([[0, 1, 2, 3]])); on = q.random(len(P)) < lit; c = np.where(on[:, None], np.array(tone) * q.uniform(0.35, 1, (len(P), 1)) * bright, rgb(dark) * 0.12); k.put(T, 'glass', c, P, vary=0.05)
def high(k, x, z, turn, steps, mat, col, trim=None, lit=0.5, tone=WARM, crown=None, floor=3.2, bay=2.2, fill=(0.6, 0.62)):
    """A tower that steps back: steps = [(width, depth, top)]."""
    y = 0.0
    with k.at(x, 0, z, turn):
        for w, d, t in steps:
            k.slab_(-w / 2, w / 2, y - 0.2, t, -d / 2, d / 2, mat, col); nx, ny = max(2, round(w / bay)), max(1, round((t - y) / floor))
            for a, W_, D_ in ((0, w, d), (Q90, d, w), (-Q90, d, w)):
                with k.at(0, 0, 0, a): panes(k, W_ * 0.94, y + 0.4, t - 0.6, max(2, round(W_ / bay)), ny, D_ / 2 + 0.03, lit, tone, fill)
            if trim: k.box(0, t - 0.1, 0, w + 0.5, 0.5, d + 0.5, 'render', trim); [k.boxes([((i / nx - 0.5) * w * 0.97, y, s * (d / 2 + 0.10)) for i in range(nx + 1)], 0.35, t - y, 0.3, mat, trim if False else col) for s in (-1, 1)]
            y = t
        if crown: crown(k, y)
def watertank(k, x, y, z, s=1.0):
    [k.rod([(x + a * 0.9 * s, y, z + b * 0.9 * s), (x + a * 0.7 * s, y + 1.8 * s, z + b * 0.7 * s)], 0.06 * s, 'iron', '#3a3634') for a in (-1, 1) for b in (-1, 1)]; k.put(tube(1.05 * s, 0.98 * s, 1.9 * s, 26, 3), 'planks', '#7a5a42', (x, y + 1.8 * s, z)); k.put(tube(1.15 * s, 0.04, 0.8 * s, 26, 1), 'slate', '#5a5654', (x, y + 3.7 * s, z)); [k.put(swept([(x + math.cos(a) * 1.05 * s, y + v * s, z + math.sin(a) * 1.05 * s) for a in np.linspace(0, 2 * PI, 27)], 0.02 * s, 4), 'iron', '#2a2826') for v in (2.0, 2.6, 3.2)]
def bicycle(k, col='#33607a'):
    for z in (-0.52, 0.52): k.put(swept([(0, 0.34 + math.sin(a) * 0.33, z + math.cos(a) * 0.33) for a in np.linspace(0, 2 * PI, 33)], 0.020, 6), 'render', '#1c1b1a'); [k.rod([(0, 0.34, z), (0, 0.34 + math.sin(a) * 0.32, z + math.cos(a) * 0.32)], 0.0035, 'chrome', '#b8bcc0', 3) for a in np.arange(14) * PI / 7]
    for a, b in (((0, 0.34, -0.52), (0, 0.32, -0.05)), ((0, 0.32, -0.05), (0, 0.82, 0.36)), ((0, 0.34, -0.52), (0, 0.80, -0.18)), ((0, 0.32, -0.05), (0, 0.90, -0.22)), ((0, 0.80, -0.18), (0, 0.84, 0.35)), ((0, 0.34, 0.52), (0, 0.98, 0.33))): k.rod([a, b], 0.017, 'gloss', col)
    k.box(0, 0.90, -0.24, 0.16, 0.06, 0.26, 'cloth', '#3a2418', 0.03); k.rod([(-0.24, 1.02, 0.22), (-0.08, 1.00, 0.34), (0.08, 1.00, 0.34), (0.24, 1.02, 0.22)], 0.014, 'chrome', '#c8ccd0'); k.box(0, 0.86, 0.62, 0.34, 0.24, 0.26, 'wood', '#a8844e', 0.02)

# -- glass, light, roofs and what flies --
def oval(k, x, y, z, a, b, h, mat, col, p=2.6, n=56, r=0.06, top=1.0, vary=0.0):
    """A slab with round corners: half width a, half depth b, power p; top = how much narrower it is above."""
    t = np.arange(n) / n * 2 * PI; c, s = np.cos(t), np.sin(t); X, Z = np.sign(c) * np.abs(c) ** (2 / p), np.sign(s) * np.abs(s) ** (2 / p); r = min(r, h * 0.45); L = [(1 - r / a, 0.0), (1.0, r)] + [(1 + (top - 1) * i / 6, r + (h - 2 * r) * i / 6) for i in range(1, 6)] * (top != 1.0) + [(top, h - r), (top * (1 - r / a), h)]; V = np.concatenate([np.stack([x + X * a * f, np.full(n, y + v), z + Z * b * f], 1) for f, v in L]); F = [(j * n + i, (j + 1) * n + i, (j + 1) * n + (i + 1) % n, j * n + (i + 1) % n) for j in range(len(L) - 1) for i in range(n)]; m = n // 2; e = (len(L) - 1) * n
    F += [(e + i, e + (n - i) % n, e + n - i - 1, e + i + 1) for i in range(m)] + [(i, i + 1, n - i - 1, (n - i) % n) for i in range(m)]; k.put(Tpl(V, np.array(F)), mat, col, vary=vary)
def ovalwall(k, x, y, z, a, b, h, mat, col, p=2.6, n=56, a0=0.0, a1=2 * PI):
    V, F = grid(np.linspace(a0, a1, n + 1), np.array([y, y + h]), lambda t, v: np.stack([x + np.sign(np.cos(t)) * np.abs(np.cos(t)) ** (2 / p) * a, v, z + np.sign(np.sin(t)) * np.abs(np.sin(t)) ** (2 / p) * b], 1)); k.put(Tpl(V, F[:, ::-1]), mat, col, vary=0.0)
def ovalpts(x, y, z, a, b, p, T): return [(x + np.sign(np.cos(t)) * abs(np.cos(t)) ** (2 / p) * a, y, z + np.sign(np.sin(t)) * abs(np.sin(t)) ** (2 / p) * b) for t in T]
def dome(k, x, y, z, r, h=None, ribs=10, col='#e8ecea', mat='see', glass='#d8ece4', rows=3, rib=0.035):
    h = h or r; V, F = grid(np.linspace(0, 2 * PI, 49), np.linspace(0, Q90, 13), lambda a, e: np.stack([x + np.sin(a) * np.cos(e) * r, y + np.sin(e) * h, z + np.cos(a) * np.cos(e) * r], 1)); k.put(Tpl(V, F), mat, glass, vary=0.0)
    for a in np.arange(ribs) / ribs * 2 * PI: k.rod([(x + math.sin(a) * math.cos(e) * r * 1.005, y + math.sin(e) * h * 1.005, z + math.cos(a) * math.cos(e) * r * 1.005) for e in np.linspace(0, Q90, 13)], rib, 'white', col)
    for e in np.linspace(0, Q90, rows + 1)[:-1]: k.put(swept([(x + math.sin(a) * math.cos(e) * r * 1.005, y + math.sin(e) * h * 1.005, z + math.cos(a) * math.cos(e) * r * 1.005) for a in np.linspace(0, 2 * PI, 41)], rib, 6), 'white', col)
def glassfront(k, w, y0, y1, bay=1.5, floor=3.5, frame_='#e8ebec', lit=0.6, tone=COOL, deep=4.0, side=True, fin=0.10, mat='white', slab=0.42, z=0.0, desks=True):
    """A front of nothing but glass, floor above floor, with the rooms behind it."""
    n = max(2, round(w / bay)); m = max(1, round((y1 - y0) / floor)); H = (y1 - y0) / m; q = W.rnd
    k.quad((-w / 2, y0, z), (w / 2, y0, z), (w / 2, y1, z), (-w / 2, y1, z), 'see', '#d4e4e6'); k.boxes([(-w / 2 + i / n * w, y0, z + 0.02) for i in range(n + 1)], 0.06, y1 - y0, fin, mat, frame_, 0.006)
    for j in range(m):
        Y = y0 + j * H; k.box(0, Y - 0.02, z - deep / 2, w, slab, deep, 'render', '#c8c8c4'); k.box(0, Y, z + 0.03, w + 0.04, slab, 0.10, mat, frame_, 0.01); on = q.random() < lit; k.quad((-w / 2, Y, z - deep), (w / 2, Y, z - deep), (w / 2, Y + H, z - deep), (-w / 2, Y + H, z - deep), 'glass' if on else 'render', np.array(tone) * 0.16 if on else '#5a5c5e')
        if on: k.boxes([(-w / 2 + (i + 0.5) / n * w, Y + H - 0.06, z - 1.0 - d) for i in range(n) for d in (0, 1.6)], 0.9, 0.04, 0.16, 'lit', np.array(tone) * 0.9, 0.01); lamps.append((*k.out((0, Y + H - 0.6, z - 1.2)), 1.3, *tone))
        if desks: P = [(-w / 2 + (i + q.uniform(0.3, 0.7)) / n * w, Y + slab, z - q.uniform(0.7, 1.6)) for i in range(n) if q.random() < 0.7]; k.boxes(P, 0.9, 0.74, 0.5, 'wood', '#b89a74', 0.02, 0.2); k.boxes([(a, b + 0.74, c) for a, b, c in P], 0.5, 0.34, 0.05, 'gloss', '#1a1c1e', 0.01)
    k.box(0, y1 - 0.02, z - deep / 2 + 0.04, w + 0.06, 0.45, deep + 0.12, mat, frame_, 0.02)
def solar(k, x, y, z, nx=3, nz=2, tilt=0.5, w=1.05, d=1.7):
    for i in range(nx):
        for j in range(nz):
            with k.at(x + (i - (nx - 1) / 2) * (w + 0.05), y + 0.5, z - j * (d + 0.5), 0, tilt): k.box(0, 0, 0, w, 0.05, d, 'gloss', '#0e1c3a', 0.01); k.boxes([(u, 0.052, 0) for u in np.linspace(-w / 2, w / 2, 5)], 0.014, 0.006, d, 'chrome', '#a8b4c0', 0.002); k.boxes([(0, 0.052, v) for v in np.linspace(-d / 2, d / 2, 9)], w, 0.006, 0.010, 'chrome', '#a8b4c0', 0.002)
def windwheel(k, x, y, z, h=9.0, r=3.2, turn=0.0, col='#eef0ee'):
    k.put(tube(0.16, 0.09, h, 16, 3), 'white', col, (x, y, z)); k.box(x, y + h - 0.14, z - 0.1, 0.30, 0.32, 0.9, 'white', col, 0.10); k.put(ball(0.17, 0.17, 14, 10, True), 'white', col, (x, y + h, z + 0.42))
    for i in range(3):
        a = turn + i * 2 * PI / 3; V, F = grid(np.array([-0.5, 0.5]), np.linspace(0, 1, 12), lambda u, v: np.stack([x + math.sin(a) * (0.1 + v * r) + math.cos(a) * u * (0.34 * (1 - v) + 0.06), y + h + math.cos(a) * (0.1 + v * r) - math.sin(a) * u * (0.34 * (1 - v) + 0.06), z + 0.45 + u * 0.10 * (1 - v)], 1)); k.put(Tpl(V, F), 'white', col, vary=0.0); k.put(Tpl(V - [0, 0, 0.02], F[:, ::-1]), 'white', col, vary=0.0)
def meadowroof(k, w, y, d, n=None, z=0.0):
    q = W.rnd; n = n or int(w * d * 60); k.box(0, y, z - d / 2, w, 0.12, d, 'soil', '#5a4a30'); P = np.stack([q.uniform(-w / 2, w / 2, n), np.full(n, y + 0.12) + q.uniform(0, 0.22, n), z - q.uniform(0, d, n)], 1); leaves(k, P, np.stack([q.normal(0, 0.6, n), q.uniform(0.3, 1, n), q.normal(0.3, 0.6, n)], 1), 0.13, GREEN); bouquet_(k, w, y + 0.32, d, z)
def bouquet_(k, w, y, d, z=0.0): q = W.rnd; n = int(w * d * 8); P = np.stack([q.uniform(-w / 2, w / 2, n), y + q.uniform(-0.08, 0.12, n), z - q.uniform(0, d, n)], 1); k.put(ball(0.045, 0.02, 7, 4, True), 'petal', np.array([rgb(['#e8c040', '#f4f0ea', '#d86a8a', '#8a6ac8'][i]) for i in q.integers(0, 4, n)]), P)
def camera_(k, x, y, z, turn=0.0, col='#d8dad8'):
    with k.at(x, y, z, turn, 0.25): k.box(0, 0, 0.16, 0.15, 0.15, 0.40, 'white', col, 0.02); k.box(0, 0.14, 0.20, 0.19, 0.02, 0.46, 'white', col, 0.008); k.put(tube(0.05, 0.05, 0.03, 14, 1), 'gloss', '#0a0c10', (0, 0.075, 0.36), rot(0, Q90)); k.put(ball(0.014, 0.014, 8, 6, True), 'lit', (1.0, 0.05, 0.03), (0.05, 0.12, 0.365)); k.rod([(0, 0.05, 0.05), (0, -0.05, -0.12)], 0.02, 'chrome', '#a8acb0')
def ledpost(k, h=5.0, col='#8e9498', tone=COOL, arm=1.1, power=2.2):
    k.put(tube(0.085, 0.055, h, 12, 2), 'white', col); k.rod([(0, h, 0), (0, h + 0.12, arm * 0.4), (0, h + 0.15, arm)], 0.045, 'white', col, 8); k.box(0, h + 0.10, arm, 0.22, 0.06, 0.6, 'white', col, 0.02); k.box(0, h + 0.085, arm, 0.17, 0.02, 0.5, 'lit', np.array(tone) * 1.4); lamps.append((*k.out((0, h - 0.05, arm)), power, *tone))
def ship(k, s=1.0, col='#d8d4c8', trim='#a8783a', glow=(0.35, 0.65, 1.0)):
    """A small ship in the air, its nose towards +z."""
    with k.at(0, 0, 0, R=np.eye(3) * s):
        loft(k, [(2.6, 0.10, -0.10, 0.10, 2.2), (2.0, 0.55, -0.32, 0.36, 2.6), (0.8, 0.95, -0.55, 0.62, 3), (-1.2, 1.05, -0.60, 0.72, 3.4), (-2.4, 0.70, -0.40, 0.55, 3)], 'gloss', col); loft(k, [(1.9, 0.30, 0.20, 0.42, 2.4), (1.2, 0.52, 0.3, 0.80, 2.6), (0.2, 0.56, 0.4, 0.92, 2.8), (-0.3, 0.4, 0.4, 0.80, 2.8)], 'gloss', '#0c1014')
        for a in (-1, 1): V, F = grid(np.linspace(0, 1, 6), np.array([0.0, 1.0]), lambda u, v: np.stack([a * (0.9 + u * 1.5), 0.05 - u * 0.18 + 0 * v, -0.2 - u * 1.3 - v * (1.6 - u * 0.9)], 1)); [k.put(Tpl(V + [0, d, 0], F if (d > 0) == (a > 0) else F[:, ::-1]), 'gloss', col, vary=0.0) for d in (0.05, -0.05)]; k.put(tube(0.30, 0.36, 1.2, 18, 1), 'chrome', trim, (a * 1.05, -0.05, -2.6), rot(0, Q90)); k.put(tube(0.26, 0.26, 0.05, 18, 1), 'lit', np.array(glow), (a * 1.05, -0.05, -2.63), rot(0, Q90)); k.put(ball(0.05, 0.05, 8, 6, True), 'lit', (1.0, 0.15, 0.1) if a < 0 else (0.2, 1.0, 0.3), (a * 2.4, -0.12, -1.9))
def sign(k, x, y, z, w, h, lines, back='#22262a', ink='#f0f0ec', mat='white', font='grot', glow=False, frame_=None):
    """A flat sign: lines = [(text, height, foot)]."""
    k.box(x, y, z, w, h, 0.05, mat, back, 0.012)
    if frame_: k.box(x, y - 0.03, z - 0.01, w + 0.06, h + 0.06, 0.04, mat, frame_, 0.012)
    for s, a, b in lines: text(k, s, x, y + b, z + 0.025, a, 'lit' if glow else 'paint', ink, font, 0.012, w * 0.9)
def screen(k, x, y, z, w, h, cols=((0.10, 0.25, 0.9), (0.9, 0.2, 0.5)), lines=(), bright=0.55):
    """A shining picture with letters on it."""
    k.box(x, y - 0.08, z - 0.08, w + 0.16, h + 0.16, 0.16, 'gloss', '#101214', 0.02); n = 16; A, B = np.array(cols[0]), np.array(cols[1]); [k.quad((x - w / 2 + w * i / n, y, z + 0.012), (x - w / 2 + w * (i + 1) / n, y, z + 0.012), (x - w / 2 + w * (i + 1) / n, y + h, z + 0.012), (x - w / 2 + w * i / n, y + h, z + 0.012), 'lit', (A + (B - A) * i / (n - 1)) * bright) for i in range(n)]
    for s, a, b, c in lines: text(k, s, x, y + b, z + 0.02, a, 'lit', c, 'grot', 0.03, w * 0.88)
    c = (A + B) / 2 * bright; lamps.append((*k.out((x, y + h / 2, z + 0.8)), 1.6, *[float(v) for v in np.clip(c / max(c.max(), 1e-3), 0.05, 1)]))
def cabin(k, x, y, w, h, z=-0.1, deep=2.4, tone=(1.0, 0.80, 0.55), wallc='#b8ae9c', kind=0):
    """A room of a later age behind glass, with things in it."""
    q = W.rnd; room(k, x, y, w, h, z, deep, np.array(tone) * R(0.7, 1.1), wallc); f = z - deep; g = y - 0.33; lamps.append((*k.out((x, y + h - 0.35, z - 0.7)), 1.5, *tone))
    if kind % 3 == 0: k.boxes([(x + (i - 1) * w * 0.3, g, f + 0.35) for i in range(3)], w * 0.26, 1.7, 0.35, 'wood', '#8a6a48', 0.02); [k.box(x + R(-0.4, 0.4) * w, g + 0.5 + j * 0.42, f + 0.55, 0.3, 0.3, 0.12, 'gloss', ['#a8443a', '#33607a', '#d8a83a'][j % 3], 0.02) for j in range(3)]
    elif kind % 3 == 1: k.box(x - w * 0.1, g, z - deep * 0.5, w * 0.42, 0.72, 0.7, 'wood', '#c8a070', 0.03); k.box(x - w * 0.1, g + 0.72, z - deep * 0.5, 0.55, 0.36, 0.04, 'gloss', '#12161a', 0.01); [k.put(ball(0.22, 0.22, 14, 10, True), 'cloth', '#a8583a', (x + s * w * 0.32, g + 0.5, z - deep * 0.6)) for s in (-1, 1)]
    else: k.box(x + w * 0.15, g, f + 0.6, w * 0.5, 0.42, 0.9, 'cloth', '#6a7a84', 0.12); k.box(x + w * 0.15, g, f + 0.25, w * 0.5, 0.95, 0.25, 'cloth', '#6a7a84', 0.10); planter(k, x - w * 0.32, g + 1.0, z - deep * 0.5, 0.5, 0.25, 0.9, 200)
    k.quad((x - w / 2, y, z + 0.03), (x + w / 2, y, z + 0.03), (x + w / 2, y + h, z + 0.03), (x - w / 2, y + h, z + 0.03), 'see', '#d4e4e6')
def louvres(k, x, y, z, w, h, n=7, mat='hull', col='#6a665c'): k.box(x, y, z - 0.02, w, h, 0.03, 'gloss', '#1a1a1a', 0.004); k.boxes([(x, y + (i + 0.2) / n * h, z) for i in range(n)], w - 0.04, h / n * 0.55, 0.05, mat, col, 0.008)
