"""The people, horses and engines of Aetas Imperio: every figure is modelled here in full detail, piece by piece. folkbake.py turns
them into the light bodies the game moves. Measures are the game's own: x to the figure's right, y up, z forwards, one unit = one
tile. A piece belongs to a joint (role and pivot), because the game turns the joints itself (src/view/troops.js)."""
import math, contextlib, numpy as np
rad = math.radians; Q = math.pi / 2
def hexa(h): c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
COL = {k: hexa(v) for k, v in dict(skin='#d09c78', tan='#a9744f', dark='#6e4630', pale='#e2b795', hair='#4a2f1e', blond='#b98d4d', grey='#9a948a', black='#231a15', linen='#d8cbaa', cream='#e9dfc4', wool='#7c6748', moss='#5f6440', russet='#7c4a2c', slate='#5a5f66', boot='#3b291c', leather='#7a4c2b', tanleather='#a5733f', oxblood='#5a2a20', wood='#8b6238', ash='#a98556', darkwood='#5a3d27', steel='#a9b0b8', iron='#62666c', bronze='#a87c3e', brass='#c79c48', straw='#d3b163', straw2='#b8934a', bay='#74452a', chestnut='#8a4f28', dapple='#9b978f', coal='#37302c', mane='#2a1d15', rope='#bfa673', hide='#96714b', stone='#8f8b83', glow='#ff7a1a', bone='#ddd0b0', team='#b0b0b0', deepteam='#808080', eye='#c9b8a2', braid='#a8792f', night='#15110f').items()}

# ── solids ─────────────────────────────────────────────────────────────────────────────────
def rot(r):
    a, b, c = r; X = np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); Y = np.array([[math.cos(b), 0, math.sin(b)], [0, 1, 0], [-math.sin(b), 0, math.cos(b)]]); Z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]]); return X @ Y @ Z
def grid(P, close_u=True, caps=True):
    """Rows of points joined into a skin. P: rows, points, 3."""
    n, m, _ = P.shape; V = P.reshape(-1, 3); F = []
    for i in range(n - 1):
        for j in range(m if close_u else m - 1): k = (j + 1) % m; F.append((i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j))
    if caps and close_u: V = np.concatenate([V, P[0].mean(0)[None], P[-1].mean(0)[None]]); a, b = n * m, n * m + 1; F += [(a, (j + 1) % m, j) for j in range(m)] + [(b, (n - 1) * m + j, (n - 1) * m + (j + 1) % m) for j in range(m)]
    return V, F
def frame(d):
    d = d / np.linalg.norm(d); u = np.cross(d, [0, 0, 1.0] if abs(d[2]) < 0.9 else [0, 1.0, 0]); u /= np.linalg.norm(u); return u, np.cross(d, u), d
def limb(a, b, ra, rb, seg=16, flat=1.0, wide=1.0):
    """A round-ended limb from a to b. flat squeezes it along x of the world."""
    a, b = np.array(a, float), np.array(b, float); u, v, d = frame(b - a); th = np.linspace(0, 2 * math.pi, seg, False); rows = []
    for t in np.linspace(-Q, 0, max(2, seg // 4)): rows.append((a + d * math.sin(t) * ra, math.cos(t) * ra))
    for t in np.linspace(0, 1, 6)[1:-1]: rows.append((a + (b - a) * t, ra + (rb - ra) * t))
    for t in np.linspace(0, Q, max(2, seg // 4)): rows.append((b + d * math.sin(t) * rb, math.cos(t) * rb))
    P = np.array([[c + max(r, 1e-4) * (u * math.cos(q) + v * math.sin(q)) for q in th] for c, r in rows]); m = (a + b) / 2; P[..., 0] = m[0] + (P[..., 0] - m[0]) * flat; return grid(P)
def stick(a, b, ra, rb, seg=5):
    """The plain form of a limb: a bar with a few sides."""
    a, b = np.array(a, float), np.array(b, float); u, v, d = frame(b - a); q = np.linspace(0, 2 * math.pi, seg, False); k = 1.08; return grid(np.array([[c + r * k * (u * math.cos(t) + v * math.sin(t)) for t in q] for c, r in ((a, ra), (b, rb))]))
def hoop(prof, c, ro=(0, 0, 0), seg=28):
    """A band with a hole: the outline (radius, height) goes round and closes on itself."""
    q = np.linspace(0, 2 * math.pi, seg, False); m = len(prof); P = np.array([[(r * math.cos(a), h, -r * math.sin(a)) for r, h in prof] for a in q]); V = P.reshape(-1, 3) @ rot(ro).T + np.array(c); return V, [(i * m + j, i * m + (j + 1) % m, ((i + 1) % seg) * m + (j + 1) % m, ((i + 1) % seg) * m + j) for i in range(seg) for j in range(m)]
def ell(c, r, ro=(0, 0, 0), seg=18):
    r = np.array(r if hasattr(r, '__len__') else (r,) * 3); t = np.linspace(-Q + 0.05, Q - 0.05, seg // 2 + 1); q = np.linspace(0, 2 * math.pi, seg, False); P = np.stack([np.cos(t)[:, None] * np.cos(q), np.repeat(np.sin(t)[:, None], seg, 1), -np.cos(t)[:, None] * np.sin(q)], -1) * r; return grid(P @ rot(ro).T + np.array(c))
def lathe(prof, c=(0, 0, 0), ro=(0, 0, 0), seg=28, size=(1, 1, 1), wob=None):
    q = np.linspace(0, 2 * math.pi, seg, False); P = np.array([[(r * math.cos(a), h, -r * math.sin(a)) for a in q] for r, h in prof]); P = wob(P, q) if wob else P; return grid(P * np.array(size) @ rot(ro).T + np.array(c))
def tube(pts, rs, seg=10, flat=1.0):
    pts = np.array(pts, float); rs = np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(rs)), rs) if hasattr(rs, '__len__') else np.full(len(pts), rs); rows = []; u = None
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]; d /= np.linalg.norm(d); u = (frame(d)[0] if u is None else u - d * (u @ d)); u /= np.linalg.norm(u); v = np.cross(d, u); rows.append([p + rs[i] * (u * math.cos(q) * flat + v * math.sin(q)) for q in np.linspace(0, 2 * math.pi, seg, False)])
    return grid(np.array(rows))
def curve(pts, n=24):
    pts = np.array(pts, float); t = np.linspace(0, len(pts) - 1, n); o = []
    for x in t: i = min(int(x), len(pts) - 2); f = x - i; a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]; o.append(0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(o)
def ring(c, R, r, ro=(0, 0, 0), seg=32, size=(1, 1, 1), flat=1.0, side=8):
    q = np.linspace(0, 2 * math.pi, seg, False); w = np.linspace(0, 2 * math.pi, side, False); P = np.array([[((R + r * flat * math.cos(b)) * math.cos(a), r * math.sin(b), -(R + r * flat * math.cos(b)) * math.sin(a)) for b in w] for a in q]) * np.array(size); n, m = seg, side; V = P.reshape(-1, 3) @ rot(ro).T + np.array(c); return V, [(i * m + j, i * m + (j + 1) % m, ((i + 1) % n) * m + (j + 1) % m, ((i + 1) % n) * m + j) for i in range(n) for j in range(m)]
def box(c, s, ro=(0, 0, 0), bev=0.12, cut=5):
    """A block with softened edges; bev as a part of its thinnest side."""
    s = np.array(s, float); b = bev * s.min(); t = np.linspace(-1, 1, cut + 1); V, F = [], []
    for ax in range(3):
        for sg in (-1, 1):
            u, v = np.meshgrid(t, t, indexing='ij'); P = np.zeros((cut + 1, cut + 1, 3)); P[..., ax] = sg; P[..., (ax + 1) % 3] = u; P[..., (ax + 2) % 3] = v; o = len(V) and sum(len(x) for x in V); V.append(P.reshape(-1, 3)); m = cut + 1
            for i in range(cut):
                for j in range(cut): f = (o + i * m + j, o + (i + 1) * m + j, o + (i + 1) * m + j + 1, o + i * m + j + 1); F.append(f if sg > 0 else f[::-1])
    V = np.concatenate(V); half = s / 2; inner = half - b; P = V * half; K = np.clip(P, -inner, inner); d = P - K; n = np.linalg.norm(d, axis=1, keepdims=True); P = np.where(n > 1e-9, K + d / np.maximum(n, 1e-9) * np.minimum(n, b), P); key, inv = np.unique(np.round(V, 5), axis=0, return_inverse=True); W = np.zeros((len(key), 3)); W[inv.ravel()] = P; return W @ rot(ro).T + np.array(c), [tuple(int(inv.ravel()[i]) for i in f) for f in F]
def plate(out, thick, c=(0, 0, 0), ro=(0, 0, 0), bulge=0.0, edge=0.35, rings=7):
    """A flat shape (outline x, y around the origin) with a thinner edge; bulge lifts its middle forwards (z)."""
    o = np.array(out, float); m = o.mean(0); rows = []
    for sd in (1, -1):
        for t in (np.linspace(0.06, 1, rings) if sd > 0 else np.linspace(1, 0.06, rings)): k = thick / 2 * (1 if t < 0.86 else edge); p = m + (o - m) * t; rows.append(np.column_stack([p, np.full(len(p), sd * k + bulge * (1 - t * t))]))
    return grid(np.array(rows) @ rot(ro).T + np.array(c))
def sheet(f, thick=0.014, nu=28, nv=24):
    """Cloth: f(u, v) for u from -1 to 1 and v from 0 to 1 gives points."""
    nu, nv = (nu, nv) if nv < 6 else (max(64, nu), max(60, nv))
    u, v = np.linspace(-1, 1, nu), np.linspace(0, 1, nv); P = np.array([[f(a, b) for a in u] for b in v], float); du = np.gradient(P, axis=1); dv = np.gradient(P, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; A, B = P + N * thick / 2, P - N * thick / 2; L = np.concatenate([A, B[:, ::-1]], 1); return grid(L)

def value(P, s=1.0, seed=0):
    P = np.asarray(P) * s; I = np.floor(P).astype(np.int64); f = P - I; f = f * f * (3 - 2 * f); o = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): h = (I[:, 0] + a) * 374761393 + (I[:, 1] + b) * 668265263 + (I[:, 2] + c) * 1274126177 + seed * 144269504; h = (h ^ (h >> 13)) * 1274126177; h = (h ^ (h >> 16)) & 0xffff; o = o + h / 65535 * np.where(a, f[:, 0], 1 - f[:, 0]) * np.where(b, f[:, 1], 1 - f[:, 1]) * np.where(c, f[:, 2], 1 - f[:, 2])
    return o

# ── a figure ──────────────────────────────────────────────────────────────────────────────
class Fig:
    def __init__(self, name): self.name, self.J, self.cur = name, {}, ('body', (0, 0, 0)); self.budget = {}
    @contextlib.contextmanager
    def on(self, role, pivot=(0, 0, 0), tris=None):
        old = self.cur; self.cur = (role, tuple(round(float(p), 4) for p in pivot)); tris and self.budget.__setitem__(self.cur, tris)
        try: yield self
        finally: self.cur = old
    def add(self, solid, mat, col='team', team=None, fuse=None, thin=None, fold=None, mark=None, soft=6, vox=0.006):
        """mat: surface; col: paint; team: how much of the player's colour; fuse: pieces of one name melt together; thin: a simple solid
        that stands for it in the game; fold: (kind, depth) of the cloth; mark(points) -> (team, colour) paints a sign."""
        t = (1.0 if isinstance(col, str) and col in ('team', 'deepteam') else 0.0) if team is None else team; self.J.setdefault(self.cur, []).append(dict(V=np.asarray(solid[0], float), F=solid[1], mat=mat, col=COL[col] if isinstance(col, str) else np.asarray(col), team=t, fuse=fuse, thin=thin, fold=fold, mark=mark, soft=soft, vox=vox)); return self

def head(f, y, hat=None, skin='skin', hair='hair', beard=0, woman=False, tint='team'):
    """Skull, face, hair and what sits on it."""
    N = (0, y + 0.40, 0); Y = y + 0.49
    with f.on('head', N, 260):
        a = f.add; S = dict(mat='skin', col=skin, fuse='face', soft=3, vox=0.0042)
        a(ell((0, Y + 0.018, -0.006), (0.076, 0.088, 0.088)), **S); a(ell((0, Y - 0.032, 0.026), (0.053 if woman else 0.060, 0.05, 0.054)), **S); a(limb((0, Y + 0.012, 0.084), (0, Y - 0.014, 0.102), 0.008, 0.0145 if not woman else 0.011), **S)
        for s in (-1, 1): a(ell((s * 0.079, Y - 0.004, -0.002), (0.012, 0.026, 0.018)), **S); a(ell((s * 0.038, Y - 0.018, 0.064), 0.021), **S); a(limb((s * 0.012, Y + 0.030, 0.084), (s * 0.052, Y + 0.026, 0.066), 0.010, 0.009), **S)
        a(ell((0, Y - 0.064, 0.055), (0.026, 0.02, 0.022)), **S)
        for s in (-1, 1):
            a(ell((s * 0.030, Y + 0.010, 0.0775), (0.0135, 0.0085, 0.009)), 'gloss', 'eye'); a(ell((s * 0.029, Y + 0.0095, 0.0845), (0.0065, 0.0072, 0.005)), 'gloss', 'night'); a(limb((s * 0.012, Y + 0.030, 0.0935), (s * 0.050, Y + 0.0285, 0.0765), 0.0048, 0.0036), 'hair', hair)
        a(limb((-0.018, Y - 0.041, 0.084), (0.018, Y - 0.041, 0.084), 0.0045, 0.0045), 'skin', (0.30, 0.09, 0.07))
        a(limb((0, y + 0.31, -0.005), (0, y + 0.44, 0.0), 0.046, 0.044), 'skin', skin, fuse='face', soft=3, vox=0.0042)
        H = dict(mat='hair', col=hair, fuse='mop', soft=2, vox=0.0055)
        if beard:
            a(ell((0, Y - 0.060, 0.052), (0.053, 0.040 + 0.02 * beard, 0.040)), **H)
            for s in (-1, 1): a(limb((s * 0.066, Y + 0.0, 0.018), (s * 0.040, Y - 0.052, 0.055), 0.015, 0.022), **H); a(limb((s * 0.004, Y - 0.028, 0.094), (s * 0.044, Y - 0.046, 0.074), 0.010, 0.007), **H)
            if beard > 1: a(limb((0, Y - 0.08, 0.06), (0, Y - 0.16, 0.075), 0.036, 0.012), **H)
        if hat in (None, 'straw', 'fur', 'nasal', 'turban', 'cap'):
            a(ell((0, Y + 0.028, -0.024), (0.087, 0.086, 0.084)), **H); a(ell((0, Y - 0.030, -0.052), (0.070, 0.055, 0.045)), **H)
            for s in (-1, 1): a(limb((s * 0.074, Y + 0.03, 0.026), (s * 0.075, Y - 0.03, 0.0), 0.017, 0.014), **H)
            if woman: a(tube(curve([(0.02, Y - 0.02, -0.085), (0.03, Y - 0.11, -0.10), (0.02, Y - 0.20, -0.105)], 14), [0.036, 0.034, 0.014]), **H)
        if hat == 'straw':
            brim = lambda P, q: P + np.stack([0 * P[..., 0], np.where(np.hypot(P[..., 0], P[..., 2]) > 0.09, 0.012 * np.sin(2 * q + 0.6) + 0.006 * np.sin(5 * q), 0), 0 * P[..., 0]], -1)
            a(lathe([(0.08, 0.062), (0.12, 0.058), (0.165, 0.046), (0.198, 0.032), (0.200, 0.024), (0.165, 0.036), (0.12, 0.046), (0.08, 0.05)], (0, Y + 0.004, 0), (-0.20, 0, 0), 36, wob=brim), 'straw', 'straw'); a(lathe([(0.096, 0.040), (0.099, 0.06), (0.095, 0.10), (0.082, 0.128), (0.05, 0.142), (0.01, 0.145)], (0, Y + 0.004, 0), (-0.20, 0, 0), 30), 'straw', 'straw'); a(ring((0, Y + 0.066, -0.011), 0.098, 0.010, (-0.20, 0, 0), 30, (1, 1.3, 1)), 'cloth', tint)
        if hat == 'kettle':
            a(lathe([(0.099, 0.022), (0.138, 0.010), (0.140, 0.016), (0.101, 0.034), (0.098, 0.06), (0.088, 0.095), (0.066, 0.122), (0.035, 0.137), (0.006, 0.141)], (0, Y + 0.010, 0), (-0.10, 0, 0), 32), 'steel', 'steel'); a(ring((0, Y + 0.030, 0), 0.102, 0.0065, seg=30), 'steel', 'brass'); a(plate([(-0.006, -0.07), (0.006, -0.07), (0.006, 0.07), (-0.006, 0.07)], 0.02, (0, Y + 0.10, 0), (0, Q, 0)), 'steel', 'steel')
            for i in range(10): t = i / 10 * 2 * math.pi; a(ell((0.105 * math.cos(t), Y + 0.030, 0.105 * math.sin(t)), 0.0065, seg=8), 'steel', 'brass')
        if hat == 'nasal':
            a(lathe([(0.097, 0.005), (0.101, 0.012), (0.099, 0.04), (0.088, 0.08), (0.066, 0.118), (0.034, 0.148), (0.008, 0.166)], (0, Y + 0.012, -0.002), (0, 0, 0), 32), 'steel', 'steel'); a(ring((0, Y + 0.028, -0.002), 0.100, 0.0085, seg=30, size=(1, 1.4, 1)), 'steel', 'brass'); a(box((0, Y + 0.004, 0.106), (0.018, 0.075, 0.012)), 'steel', 'steel')
            for t in (0, Q): a(tube([(0.099 * math.cos(b) * math.sin(t), Y + 0.028 + 0.150 * math.sin(b) ** 1.15, 0.099 * math.cos(b) * math.cos(t)) for b in np.linspace(0.05, math.pi - 0.05, 20)], 0.0065, 6), 'steel', 'brass')
        if hat == 'great':
            a(lathe([(0.088, -0.100), (0.094, -0.095), (0.101, -0.03), (0.100, 0.055), (0.094, 0.085), (0.070, 0.098), (0.006, 0.102)], (0, Y + 0.012, 0.004), (0, 0, 0), 34, (1, 1, 1.06)), 'steel', 'steel'); a(box((0, Y + 0.022, 0.110), (0.150, 0.020, 0.012)), 'steel', 'brass'); a(box((0, Y - 0.015, 0.110), (0.020, 0.170, 0.014)), 'steel', 'brass')
            for s in (-1, 1):
                a(box((s * 0.040, Y + 0.0225, 0.1125), (0.046, 0.0095, 0.012), (0, s * 0.38, 0)), 'soot', 'night')
                for i in range(3):
                    for j in range(2): a(ell((s * (0.030 + 0.018 * j), Y - 0.028 - 0.018 * i, 0.1055 - 0.007 * j), 0.0042, seg=8), 'soot', 'night')
            a(ring((0, Y + 0.094, 0.004), 0.080, 0.007, seg=28), 'steel', 'brass')
            for i in range(9): t = i / 8; a(ell((0.012 * math.sin(i * 2.1), Y + 0.135 + 0.055 * math.sin(t * math.pi) + 0.012 * math.cos(i * 1.7), 0.045 - 0.19 * t), (0.030, 0.048, 0.034), (0.5 * t, 0, 0)), 'fur', tint, fuse='plume', soft=1, vox=0.006)
        if hat == 'hood':
            T = dict(mat='cloth', col=tint, fuse='hood', soft=5, fold=('soft', 0.007))
            a(ell((0, Y + 0.020, -0.030), (0.101, 0.108, 0.094)), **T); a(limb((0, Y + 0.05, -0.08), (0.012, Y - 0.05, -0.175), 0.060, 0.020), **T); a(limb((0.012, Y - 0.05, -0.175), (0.02, Y - 0.12, -0.18), 0.020, 0.012), **T); a(ell((0, Y - 0.066, -0.004), (0.092, 0.05, 0.088)), **T); a(tube([(0.082 * math.cos(t), Y - 0.005 + 0.094 * math.sin(t), 0.052 - 0.012 * math.sin(t)) for t in np.linspace(-0.55, math.pi + 0.55, 26)], 0.016, 8), **T)
            for s in (-1, 1): a(limb((s * 0.045, Y + 0.052, 0.068), (s * 0.066, Y + 0.0, 0.050), 0.014, 0.012), 'hair', hair, fuse='mop', soft=2)
        if hat == 'fur':
            for i in range(12): t = i / 12 * 2 * math.pi; a(ell((0.088 * math.cos(t), Y + 0.045 + 0.004 * math.sin(3 * t), 0.088 * math.sin(t) - 0.002), (0.034, 0.036, 0.034)), 'fur', 'black' if hair != 'blond' else 'grey', fuse='rim', soft=1)
            a(lathe([(0.088, 0.05), (0.086, 0.09), (0.066, 0.13), (0.03, 0.165), (0.006, 0.175)], (0, Y, 0), seg=26), 'cloth', tint, fold=('soft', 0.006)); a(ell((0, Y + 0.176, 0), 0.014), 'steel', 'brass')
        if hat == 'turban':
            for i in range(5): a(ring((0, Y + 0.040 + 0.017 * i, -0.004), 0.082 - 0.006 * i * (i > 2), 0.024, (0.12 * (-1) ** i, 0, 0.13 * (-1) ** i), 30), 'cloth', tint if i % 2 == 0 else 'cream', fuse=f'wrap{i % 2}', soft=2)
            a(lathe([(0.07, 0.08), (0.05, 0.125), (0.02, 0.15), (0.004, 0.158)], (0, Y, 0), seg=20), 'steel', 'steel'); a(ell((0, Y + 0.062, 0.105), (0.013, 0.017, 0.009)), 'steel', 'brass')
        if hat == 'cap': a(lathe([(0.093, 0.035), (0.098, 0.05), (0.094, 0.09), (0.07, 0.12), (0.006, 0.132)], (0, Y, -0.004), (-0.10, 0, 0), 26), 'leather', 'leather'); a(ring((0, Y + 0.040, -0.004), 0.096, 0.012, (-0.10, 0, 0), 26), 'fur', 'russet')

def man(f, y, coat='tunic', w=1.0, hat=None, skin='skin', hair='hair', beard=0, woman=False, sleeve='linen', trews='wool', cloak=False, mantle=None, belt='leather', legs=True, tint='team', skirt=1.0, hat_tint='team'):
    """Body, belt, skirt and legs. coat: tunic, quilt, mail, scale, jerkin"""
    a = f.add; W = w
    with f.on('body', tris=420):
        mat, col = dict(tunic=('cloth', tint), quilt=('quilt', tint), mail=('mail', 'steel'), scale=('scale', 'bronze'), jerkin=('leather', 'leather'))[coat]; C = dict(mat=mat, col=col, fuse='coat', fold=('coat', 0.010) if mat == 'cloth' else None, soft=6)
        a(ell((0, y + 0.235, 0.004), (0.138 * W, 0.135, 0.104 * W)), **C); a(ell((0, y + 0.10, 0.006), (0.126 * W, 0.12, 0.099 * W)), **C); a(limb((-0.112 * W, y + 0.318, 0), (0.112 * W, y + 0.318, 0), 0.058 * W, 0.058 * W), **C); a(limb((0, y + 0.33, 0), (0, y + 0.368, 0.002), 0.082, 0.064), **C)
        flare = lambda P, q: P * np.stack([1 + 0.055 * np.sin(q * 9 + 1) * np.clip((0.05 - P[..., 1]) / 0.2, 0, 1)] * 3, -1) * np.array([1, 0, 1]) + P * np.array([0, 1, 0])
        S = dict(mat='mail' if coat in ('mail',) else 'scale' if coat == 'scale' else 'cloth' if coat != 'quilt' else 'quilt', col='steel' if coat == 'mail' else 'bronze' if coat == 'scale' else tint, fuse='skirt', soft=3, fold=('skirt', 0.012) if coat not in ('mail', 'scale') else None)
        a(lathe([(0.118 * W, 0.07), (0.134 * W, 0.02), (0.158 * W, -0.06), (0.188 * W, -0.135 * skirt), (0.184 * W, -0.15 * skirt), (0.09, -0.13 * skirt)], (0, y, 0), seg=44, size=(1.02, 1, 0.84), wob=flare), **S); a(lathe([(0.196 * W, -0.124 * skirt), (0.2035 * W, -0.136 * skirt), (0.203 * W, -0.155 * skirt), (0.180 * W, -0.152 * skirt)], (0, y, 0), seg=44, size=(1.02, 1, 0.84), wob=flare), 'cloth', 'braid' if coat not in ('mail', 'scale') else 'leather')
        if coat in ('mail', 'scale'):      # a coat of cloth over the metal, front and back
            for s in (1, -1): a(sheet(lambda u, v, s=s: (u * (0.098 + 0.03 * v) * W, y + 0.345 - 0.50 * v * skirt ** 0.3, s * ((0.112 + 0.012 * math.sin(3 * v)) * W * math.sqrt(max(0.05, 1 - (0.72 * u) ** 2)) + 0.075 * max(0, v - 0.55) + 0.007 * math.sin(u * 11 + 1) * v)), 0.016), 'cloth', tint, mark=lambda P: (np.where((np.abs(np.abs(P[:, 0]) - 0.0) > 0.105 * W) | (P[:, 1] < y - 0.133), 0.0, 1.0), COL['braid']))
        if coat == 'quilt': a(ring((0, y + 0.372, 0.002), 0.060, 0.026, seg=26, size=(1, 1, 0.95)), 'quilt', tint)
        elif coat == 'tunic': a(ring((0, y + 0.374, 0.004), 0.062, 0.014, seg=26, size=(1.05, 1, 1)), 'cloth', 'braid'); a(box((0, y + 0.315, 0.098 * W), (0.024, 0.085, 0.022), (-0.18, 0, 0)), 'cloth', 'braid')
        elif coat == 'jerkin': a(ring((0, y + 0.376, 0.002), 0.062, 0.020, seg=26), 'cloth', tint); [a(ell((s * 0.016, y + 0.14 + 0.045 * i, 0.107 * W), 0.0065, seg=8), 'steel', 'brass') for i in range(5) for s in (-1, 1)]
        a(lathe([(0.128 * W, 0.022), (0.139 * W, 0.020), (0.141 * W, 0.052), (0.130 * W, 0.054)], (0, y, 0), seg=36, size=(1.02, 1, 0.84)), 'leather', belt); a(ring((0.005, y + 0.037, 0.120 * W), 0.021, 0.0055, (Q, 0, 0), 16, (1, 1, 1)), 'steel', 'brass'); a(limb((0.03, y + 0.035, 0.118 * W), (0.052, y - 0.055, 0.128 * W), 0.012, 0.009), 'leather', belt)
        if coat != 'mail': a(ell((-0.128 * W, y - 0.004, 0.060), (0.040, 0.044, 0.030), (0, -0.7, 0)), 'leather', 'tanleather', fuse='pouch', soft=2); a(ell((-0.140 * W, y + 0.012, 0.068), (0.034, 0.022, 0.028), (0, -0.7, 0.1)), 'leather', 'leather'); a(ell((-0.158 * W, y - 0.004, 0.083), 0.006, seg=8), 'steel', 'brass')
        if cloak:
            a(sheet(lambda u, v: (u * (0.125 + 0.085 * v) * W, y + 0.355 - 0.62 * v + 0.02 * abs(u) * v, -(0.102 + 0.055 * v + 0.028 * (1 - u * u)) * W + 0.050 * abs(u) ** 3 - 0.017 * math.sin(u * 10.5) * v), 0.017), 'cloth', cloak if isinstance(cloak, str) else 'deepteam', mark=lambda P: (np.where(P[:, 1] < y - 0.238, 0.0, 0.9), COL['braid'])); a(limb((-0.085 * W, y + 0.352, 0.052), (0.085 * W, y + 0.352, 0.052), 0.011, 0.011), 'leather', belt); a(ell((-0.072 * W, y + 0.350, 0.066), (0.019, 0.019, 0.010)), 'steel', 'brass')
        if mantle == 'fur':
            for i in range(20): t = i / 20 * 2 * math.pi; a(ell((0.140 * W * math.cos(t), y + 0.335 - 0.020 * abs(math.cos(t)), 0.090 * W * math.sin(t)), (0.050, 0.040, 0.046), (0, 0, 0)), 'fur', 'russet' if hair != 'grey' else 'grey', fuse='mantle', soft=1)
        if mantle == 'cape':
            dag = lambda P, q: P + np.stack([0 * q * P[..., 0], np.where(P[..., 1] < y + 0.23, 0.020 * np.abs(np.sin(q * 7)), 0), 0 * P[..., 0]], -1)
            a(lathe([(0.062, y + 0.395), (0.080, y + 0.382), (0.135, y + 0.352), (0.192, y + 0.285), (0.212, y + 0.205), (0.203, y + 0.200), (0.182, y + 0.275), (0.12, y + 0.33)], seg=56, size=(1, 1, 0.80), wob=dag), 'cloth', tint, fold=('skirt2', 0.009))
    head(f, y, hat, skin, hair, beard, woman, hat_tint)
    if legs:
        for s, r in ((-1, 'legA'), (1, 'legB')):
            with f.on(r, (s * 0.07, y, 0), 110):
                T = dict(mat='cloth' if trews not in ('steel', 'mail') else 'mail', col=trews if trews not in ('mail',) else 'steel', fuse='trews', fold=('soft', 0.006) if trews not in ('steel', 'mail') else None); a(limb((s * 0.070, y, 0), (s * 0.072, y * 0.55, 0.014), 0.071, 0.056), **T); a(limb((s * 0.072, y * 0.55, 0.014), (s * 0.070, 0.13, -0.002), 0.055, 0.046), **T); boot(f, s * 0.070, 0.0, trews in ('steel', 'mail'))
def boot(f, x, z=0.0, plated=False, y=0.0):
    a = f.add; B = dict(mat='steel', col='steel') if plated else dict(mat='leather', col='boot'); B = dict(B, fuse='boot', soft=3); a(limb((x, y + 0.185, z - 0.004), (x, y + 0.065, z - 0.004), 0.057, 0.047), **B); a(limb((x, y + 0.040, z - 0.018), (x + np.sign(x) * 0.006, y + 0.034, z + 0.080), 0.043, 0.034), **B); a(ring((x, y + 0.190, z - 0.004), 0.056, 0.012, seg=22), 'leather', 'leather'); a(box((x + np.sign(x) * 0.003, y + 0.008, z + 0.026), (0.082, 0.018, 0.165)), 'leather', 'night'); a(ring((x, y + 0.092, z + 0.002), 0.049, 0.0065, (0.25, 0, 0), 20), 'leather', 'tanleather')
def arm(f, y, s, role, sleeve='linen', w=1.0, glove=False, skin='skin', cuff=None, bare=False):
    """Hangs from the shoulder; returns the hand and the joint, so that a weapon can follow it."""
    P = (s * 0.165, y + 0.32, 0)
    with f.on(role, P, 170):
        a = f.add; m, c = ('mail', 'steel') if sleeve == 'mail' else ('scale', 'bronze') if sleeve == 'scale' else ('quilt', 'team') if sleeve == 'quilt' else ('cloth', sleeve); X = s * 0.166; e = (s * 0.180 * (1 + 0.04 * (w - 1)), y + 0.165, -0.006); h = (s * 0.168, y - 0.02, 0.065); L = dict(mat=m, col=c, fuse='sleeve', fold=('soft', 0.0055) if m == 'cloth' else None)
        a(ell((s * 0.150, y + 0.305, 0), (0.062 * w, 0.062, 0.064 * w)), **L); a(limb((s * 0.160, y + 0.285, 0), e, 0.055 * w, 0.047 * w), **L)
        if bare: a(limb(e, (X, y + 0.035, 0.052), 0.040 * w, 0.030 * w), 'skin', skin, fuse='hand', soft=3, vox=0.005); a(ring(e, 0.046 * w, 0.011, (0.2, 0, 0), 22), 'cloth', 'cream')
        else: a(limb(e, (X, y + 0.040, 0.050), 0.046 * w, 0.039 * w), **L)
        if cuff: a(limb((s * 0.174, y + 0.115, 0.018), (X, y + 0.038, 0.050), 0.054 * w, 0.047 * w), 'leather' if cuff == 'leather' else 'steel', cuff, soft=1); [a(ring((s * (0.172 - 0.003 * i), y + 0.100 - 0.028 * i, 0.024 + 0.012 * i), 0.0525 * w - 0.002 * i, 0.0045, (-0.42, 0, 0), 20), 'leather', 'boot' if cuff == 'leather' else 'leather') for i in range(3)]
        G = dict(mat='leather' if glove else 'skin', col='leather' if glove else skin, fuse='hand', soft=2, vox=0.0045); a(ell(h, (0.030, 0.036, 0.034)), **G); a(limb((X, y + 0.03, 0.053), h, 0.029, 0.030), **G)
        for i in range(4): a(ell((h[0] + s * 0.022, h[1] - 0.020 + 0.0, h[2] - 0.026 + 0.0165 * i), (0.013, 0.021, 0.0085)), **G); a(ell((h[0] - s * 0.004, h[1] - 0.036, h[2] - 0.026 + 0.0165 * i), (0.021, 0.011, 0.0085)), **G)
        a(limb((h[0] - s * 0.024, h[1] + 0.012, h[2] - 0.006), (h[0] - s * 0.026, h[1] - 0.018, h[2] + 0.020), 0.0115, 0.0095), **G)
    return h, (role, P)

# ── what they carry ─────────────────────────────────────────────────────────────────────────
def spear(f, A, L=1.35, tip='steel', pennon=False, throw=False):
    (x, y, z), J = A; a = f.add; y += 0.0; b, e = z + L * 0.16 - L / 2, z + L * 0.16 + L / 2
    with f.on(*J):
        a(limb((x, y, b), (x, y, e), 0.0125, 0.0125, 12), 'wood', 'ash', thin=stick((x, y, b), (x, y, e), 0.0125, 0.0125, 5)); leaf = [(0, 0.0), (0.010, 0.012), (0.034, 0.055), (0.026, 0.105), (0.0, 0.185), (-0.026, 0.105), (-0.034, 0.055), (-0.010, 0.012)]; H = plate(leaf, 0.017, (x, y, e - 0.01), (Q, 0, 0), edge=0.12); a(H, 'steel', tip, thin=plate(leaf, 0.017, (x, y, e - 0.01), (Q, 0, 0), edge=0.12, rings=2)); a(limb((x, y, e - 0.055), (x, y, e + 0.012), 0.0175, 0.012, 12), 'steel', tip, thin=stick((x, y, e - 0.055), (x, y, e + 0.012), 0.0175, 0.012, 5)); a(limb((x, y, b - 0.03), (x, y, b + 0.03), 0.010, 0.0155, 10), 'steel', 'iron', thin=())
        for d in (0.075, 0.088, 0.101): a(ring((x, y, e - d), 0.0135, 0.0045, (Q, 0, 0), 14), 'rope', 'rope', thin=())
        if pennon: g = lambda u, v: (x + 0.012 * math.sin(v * 7) * v, y + 0.004 - (u + 1) * 0.052 * (1 - v * 0.85) - 0.02 * v, e - 0.085 - 0.27 * v); a(sheet(g, 0.010, 14, 18), 'cloth', 'team', mark=lambda P: (np.where(np.abs(P[:, 1] - (y - 0.055)) < 0.012, 0.0, 1.0), COL['cream']), thin=sheet(g, 0.010, 2, 4))
def round_shield(f, A, r=0.2, tall=1.1, sign='cross', boss='steel', rim='iron'):
    (x, y, z), J = A; a = f.add; c = np.array((x - 0.032, y + 0.09, z + 0.070)); R = (Q, 0, 0)
    def mark(P):
        u, v = (P[:, 0] - c[0]) / r, (P[:, 1] - c[1]) / (r * tall); d = np.hypot(u, v); th = np.arctan2(v, u)
        m = {'cross': (np.abs(u) < 0.13) | (np.abs(v) < 0.13), 'quarter': (u * v > 0), 'sun': (np.cos(th * 8) > 0.55) & (d > 0.42) | (d < 0.42), 'chevron': np.abs(v + 0.05 - (0.45 - np.abs(u) * 0.9)) < 0.16, 'wave': np.abs(v - 0.22 * np.sin(u * 5.0)) < 0.14, 'star': d < 0.34 + 0.30 * np.abs(np.cos(th * 2.5 + Q)) ** 3, 'rings': np.abs(d - 0.62) < 0.10}[sign]; return np.where(m & (d < 0.9), 0.0, 1.0), COL['cream']
    prof = [(0.004, 0.034), (r * 0.3, 0.032), (r * 0.6, 0.025), (r * 0.85, 0.013), (r * 0.99, 0.0), (r * 0.99, -0.016), (r * 0.5, 0.004), (0.004, 0.012)]; fine = [(np.interp(t, np.arange(8), [p[0] for p in prof]), np.interp(t, np.arange(8), [p[1] for p in prof])) for t in np.linspace(0, 7, 110)]
    with f.on(*J):
        low = lathe([(0.02, 0.040), (r * 0.6, 0.027), (r * 1.03, 0.0), (r * 1.0, -0.018), (0.02, 0.004)], c, R, 14, (1, 1, tall)); a(lathe(fine, c, R, 150, (1, 1, tall)), 'board', 'team', mark=mark, thin=low); a(ring(c + (0, 0, -0.004), r * 0.995, 0.0115, R, 44, (1, 1, tall)), 'steel' if rim != 'leather' else 'leather', rim, thin=()); a(lathe([(r * 0.30, 0.0), (r * 0.31, 0.006), (r * 0.24, 0.010), (r * 0.21, 0.034), (r * 0.10, 0.050), (0.002, 0.054)], c + (0, 0, 0.026), R, 24), 'steel', boss, thin=lathe([(r * 0.30, 0.0), (r * 0.20, 0.036), (0.004, 0.052)], c + (0, 0, 0.026), R, 8))
        for i in range(12): t = i / 12 * 2 * math.pi + 0.13; a(ell(c + (r * 0.90 * math.cos(t), r * tall * 0.90 * math.sin(t), 0.012), 0.0075, seg=8), 'steel', 'brass', thin=())
def kite(f, A, w=0.19, h=0.30, sign='chevron'):
    (x, y, z), J = A; a = f.add; c = np.array((x - 0.035, y + 0.055, z + 0.072)); out = [(w * math.sin(t) * (1 if math.cos(t) > 0 else (1 - 0.62 * (-math.cos(t)) ** 1.6)), h * math.cos(t) * (0.62 if math.cos(t) > 0 else 1.0)) for t in np.linspace(0, 2 * math.pi, 132, False)][::-1]
    def mark(P): u, v = (P[:, 0] - c[0]) / w, (P[:, 1] - c[1]) / h; m = {'chevron': np.abs(v - (0.18 - np.abs(u) * 0.7)) < 0.10, 'pale': np.abs(u) < 0.20, 'cross': (np.abs(u) < 0.14) | (np.abs(v - 0.12) < 0.09)}[sign]; return np.where(m, 0.0, 1.0), COL['cream']
    with f.on(*J):
        a(plate(out, 0.018, c, bulge=0.030, edge=0.9, rings=54), 'board', 'team', mark=mark, thin=plate([(p[0] * 1.05, p[1] * 1.04) for p in out[::12]], 0.022, c, bulge=0.034, edge=1, rings=3)); a(tube([(c[0] + p[0], c[1] + p[1], c[2]) for p in out + out[:2]], 0.0105, 8), 'steel', 'iron', thin=()); a(ell(c + (0, h * 0.12, 0.034), (0.036, 0.036, 0.022)), 'steel', 'brass', thin=ell(c + (0, h * 0.12, 0.034), (0.036, 0.036, 0.022), seg=6))
def axe(f, A, L=0.92, kind='beard'):
    (x, y, z), J = A; a = f.add; b, e = z + 0.22 - L / 2, z + 0.22 + L / 2
    with f.on(*J):
        a(limb((x, y, b), (x, y, e), 0.0145, 0.0135, 12), 'wood', 'ash', thin=stick((x, y, b), (x, y, e), 0.0145, 0.0135, 5)); [a(ring((x, y, z - 0.05 + 0.020 * i), 0.0145, 0.0060, (Q, 0, 0), 14), 'leather', 'leather', thin=()) for i in range(6)]
        if kind == 'beard':
            o = [(0.030, 0.012), (0.038, -0.030), (0.052, -0.075), (0.060, -0.112), (0.112, -0.172), (0.055, -0.200), (-0.020, -0.196), (-0.068, -0.160), (-0.036, -0.110), (-0.032, -0.060), (-0.030, 0.012)]; H = lambda r_: plate(o, 0.030, (x, y + 0.004, e - 0.055), (0, Q, 0), edge=0.10, rings=r_); a(H(9), 'steel', 'steel', thin=H(2), mark=lambda P: (np.zeros(len(P)), np.where((P[:, 1] < y - 0.150)[:, None], COL['steel'] * 1.7, COL['iron'])))
            a(limb((x, y + 0.014, e - 0.085), (x, y + 0.014, e - 0.025), 0.021, 0.021, 12), 'steel', 'iron', thin=())
        if kind == 'double':
            for s in (1, -1): o = [(0.018, 0.0), (0.022, -s * 0.045), (0.085, -s * 0.135), (0.030, -s * 0.165), (-0.030, -s * 0.165), (-0.085, -s * 0.135), (-0.022, -s * 0.045), (-0.018, 0.0)]; o = o if s > 0 else o[::-1]; H = lambda r_: plate(o, 0.028, (x, y, e - 0.05), (0, Q, 0), edge=0.10, rings=r_); a(H(9), 'steel', 'steel', thin=H(2))
            a(limb((x, y, e - 0.08), (x, y, e + 0.03), 0.020, 0.010, 12), 'steel', 'brass', thin=())
        if kind == 'maul': a(box((x, y, e - 0.05), (0.125, 0.235, 0.125), bev=0.16), 'stone', 'stone', thin=box((x, y, e - 0.05), (0.125, 0.235, 0.125), bev=0, cut=1)); [a(box((x, y + s * 0.080, e - 0.05), (0.137, 0.026, 0.137), bev=0.2), 'steel', 'iron', thin=box((x, y + s * 0.080, e - 0.05), (0.137, 0.026, 0.137), bev=0, cut=1)) for s in (-1, 1)]; a(ell((x, y, e + 0.022), 0.020), 'steel', 'brass', thin=())
        if kind == 'flail':
            a(limb((x, y, e - 0.05), (x, y, e + 0.015), 0.019, 0.017, 12), 'steel', 'iron', thin=()); a(tube(curve([(x, y, e + 0.01), (x, y - 0.03, e + 0.05), (x, y - 0.10, e + 0.065)], 10), 0.008, 8), 'steel', 'iron', thin=tube([(x, y, e), (x, y - 0.03, e + 0.05), (x, y - 0.10, e + 0.065)], 0.008, 4)); c = np.array((x, y - 0.155, e + 0.068)); a(ell(c, 0.056), 'steel', 'iron', thin=ell(c, 0.066, seg=7)); [a(limb(c + 0.045 * np.array(d) / np.linalg.norm(d), c + 0.086 * np.array(d) / np.linalg.norm(d), 0.014, 0.003, 8), 'steel', 'steel', thin=()) for d in ((1, 0, 0), (-1, 0, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1), (1, -1, 1), (-1, -1, 1), (1, -1, -1), (-1, -1, -1), (1, 1, 0), (-1, 1, 0))]
        if kind == 'glaive': o = [(0.014, 0.0), (0.030, 0.06), (0.040, 0.18), (0.022, 0.30), (-0.022, 0.37), (-0.030, 0.28), (-0.016, 0.16), (-0.036, 0.09), (-0.014, 0.05), (-0.014, 0.0)]; H = lambda r_: plate(o, 0.020, (x, y, e - 0.03), (Q, 0, 0) if False else (Q, Q, 0), edge=0.12, rings=r_); a(H(8), 'steel', 'steel', thin=H(2)); a(limb((x, y, e - 0.06), (x, y, e + 0.01), 0.018, 0.015, 12), 'steel', 'brass', thin=()); a(ell((x, y - 0.02, e - 0.05), (0.022, 0.05, 0.022)), 'fur', 'team', thin=())
def bow(f, A, L=0.48, curl=0.0):
    (x, y, z), J = A; a = f.add; t = np.linspace(-1, 1, 26); P = np.array([(x + L * u * (1 - 0.05 * u * u), y + 0.018 + (0.20 * L * (1 - u * u) * 1.5 - 0.10 * L * 0) - curl * 0.12 * max(0, abs(u) - 0.72) / 0.28 * -1, z + 0.02) for u in t]); r = lambda u: 0.0095 + 0.0065 * (1 - abs(u)); ends = P[0], P[-1]
    with f.on(*J):
        a(tube(P, [r(u) for u in t], 10), 'wood', 'russet', thin=tube(P[[0, 4, 9, 13, 17, 21, 25]], 0.0145, 4)); a(limb(P[11], P[14], 0.0195, 0.0195, 12), 'leather', 'leather', thin=()); a(limb(ends[0], ends[1], 0.0028, 0.0028, 6), 'cloth', 'cream', thin=stick(ends[0], ends[1], 0.0042, 0.0042, 3)); [a(ell(p, 0.0125, seg=8), 'wood', 'bone', thin=()) for p in ends]
def quiver(f, y, at=(0.075, 0.235, -0.150), tilt=0.38, hip=False):
    a = f.add; p = np.array((at[0], y + at[1], at[2])); d = rot((0, 0, tilt)) @ np.array([0, 1.0, 0]); lo, hi = p - d * 0.165, p + d * 0.13
    a(limb(lo, hi, 0.036, 0.046, 18), 'leather', 'tanleather'); [a(ring(p + d * h, 0.0455 + 0.005 * h / 0.12, 0.0062, (0, 0, tilt), 22), 'leather', 'boot') for h in (-0.12, -0.02, 0.115)]
    for i in range(7): t = i / 7 * 2 * math.pi; o = np.array((0.022 * math.cos(t), 0, 0.022 * math.sin(t))) if i else 0; b = hi + o; e = b + d * (0.095 + 0.018 * math.sin(i * 2.3)); a(limb(b, e, 0.0042, 0.0042, 8), 'wood', 'ash'); [a(plate([(-0.013, 0), (0.013, 0), (0.011, 0.052), (-0.011, 0.052)], 0.0055, e - d * 0.052, (0, q, tilt)), 'cloth', 'cream' if i % 3 else 'team') for q in (t, t + Q)]
    a(tube(curve([(0.13, y + 0.30, -0.095), (0.05, y + 0.235, 0.112), (-0.115, y + 0.07, 0.085)] if not hip else [(0.1, y + 0.05, -0.1), (0.13, y + 0.0, 0.0)], 16), 0.011, 8), 'leather', 'boot')
def crossbow(f, A):
    (x, y, z), J = A; a = f.add
    with f.on(*J):
        a(box((x, y - 0.06, z + 0.03), (0.040, 0.44, 0.048)), 'wood', 'wood', thin=box((x, y - 0.06, z + 0.03), (0.040, 0.44, 0.048), bev=0, cut=1)); P = [(x + 0.23 * u, y - 0.250 + 0.085 * u * u, z + 0.03) for u in np.linspace(-1, 1, 17)]; a(tube(P, 0.0145, 8), 'steel', 'iron', thin=tube(P[::4], 0.016, 4)); a(limb(P[0], (x, y - 0.10, z + 0.056), 0.003, 0.003, 6), 'cloth', 'cream', thin=()); a(limb(P[-1], (x, y - 0.10, z + 0.056), 0.003, 0.003, 6), 'cloth', 'cream', thin=()); a(ring((x, y - 0.292, z + 0.03), 0.030, 0.006, (Q, 0, 0), 18), 'steel', 'iron', thin=()); a(box((x, y - 0.02, z + 0.062), (0.022, 0.05, 0.016)), 'steel', 'brass', thin=())

# ── horses ───────────────────────────────────────────────────────────────────────────────────
def horse(f, coat='bay', mane='mane', heavy=False, sock=True, tint='team', fur=False):
    a = f.add; H = dict(mat='horse', col=coat, fuse='horse', soft=8, vox=0.0085); N = ('neck', (0, 0.80, 0.36))
    with f.on('body', tris=760):
        a(limb((0, 0.665, -0.24), (0, 0.675, 0.24), 0.166, 0.160, 24, 0.93), **H); a(ell((0, 0.705, -0.285), (0.158, 0.168, 0.185)), **H); a(ell((0, 0.690, 0.285), (0.142, 0.180, 0.150)), **H); a(ell((0, 0.790, 0.20), (0.080, 0.075, 0.13)), **H)
        for s in (-1, 1): a(ell((s * 0.095, 0.62, -0.285), (0.082, 0.150, 0.115)), **H); a(ell((s * 0.090, 0.62, 0.275), (0.070, 0.135, 0.085)), **H)
    with f.on(*N, 330):
        a(limb((0, 0.735, 0.325), (0, 1.055, 0.555), 0.140, 0.079, 20, 0.70), **H); a(limb((0, 1.095, 0.590), (0, 0.985, 0.775), 0.078, 0.050, 18, 0.80), **H); a(ell((0, 1.030, 0.605), (0.050, 0.072, 0.075)), **H); a(ell((0, 0.970, 0.790), (0.041, 0.043, 0.044)), **H)
        for s in (-1, 1):
            a(limb((s * 0.040, 1.140, 0.560), (s * 0.050, 1.215, 0.560), 0.021, 0.007, 10), **H); a(ell((s * 0.0605, 1.078, 0.655), (0.010, 0.0155, 0.0165)), 'gloss', 'night'); a(ell((s * 0.029, 0.972, 0.823), (0.010, 0.013, 0.010)), 'soot', 'night')
        for i in range(9): t = i / 8; a(ell((0.010 * math.sin(i * 1.9), 1.165 - 0.33 * t, 0.515 - 0.235 * t), (0.024, 0.060, 0.045), (0.6, 0, 0.12 * math.sin(i))), 'fur', mane, fuse='mane', soft=1); a(limb((0.022, 1.150 - 0.33 * t, 0.515 - 0.235 * t), (0.075 + 0.01 * math.sin(i * 3), 1.045 - 0.31 * t, 0.530 - 0.225 * t), 0.024, 0.010, 10), 'fur', mane, fuse='mane', soft=1)
        a(limb((0.0, 1.170, 0.575), (0.008, 1.095, 0.672), 0.024, 0.010, 10), 'fur', mane, fuse='mane', soft=1)
        for c, r, q in (((0, 0.998, 0.752), 0.056, 1.02), ((0, 1.058, 0.655), 0.078, 0.60)): a(ring(c, r, 0.0062, (q, 0, 0), 26, (0.86, 1, 1.05)), 'leather', 'boot')
        for s in (-1, 1): a(limb((s * 0.049, 0.990, 0.765), (s * 0.064, 1.115, 0.600), 0.0056, 0.0056, 8), 'leather', 'boot'); a(ell((s * 0.051, 0.990, 0.765), 0.0125, seg=10), 'steel', 'brass')
        if heavy:
            pl = [(-0.030, -0.145), (0.030, -0.145), (0.044, -0.04), (0.050, 0.06), (0.022, 0.110), (-0.022, 0.110), (-0.050, 0.06), (-0.044, -0.04)]; a(plate(pl, 0.012, (0, 1.105, 0.702), (-0.88, 0, 0), bulge=0.030, rings=8), 'steel', 'steel'); a(limb((0, 1.150, 0.675), (0, 1.220, 0.735), 0.013, 0.004, 10), 'steel', 'brass')
    with f.on('tail', (0, 0.76, -0.42), 90): a(tube(curve([(0, 0.780, -0.435), (0, 0.735, -0.505), (0.008, 0.56, -0.545), (0, 0.36, -0.560)], 16), [0.026, 0.046, 0.054, 0.040, 0.012], 14), 'fur', mane, fuse='tail', soft=1); [a(tube(curve([(0.02 * s, 0.76, -0.47), (0.035 * s, 0.6, -0.54), (0.030 * s, 0.38 + 0.03 * s, -0.565)], 12), [0.02, 0.028, 0.008], 10), 'fur', mane, fuse='tail', soft=1) for s in (-1, 1)]
    for s, d in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
        x, z = s * 0.105, d * 0.27
        with f.on('legA' if s * d > 0 else 'legB', (x, 0.6, z), 120):
            K = dict(mat='horse', col=coat, fuse='leg', soft=4, vox=0.006)
            if d > 0: a(limb((x, 0.60, z), (x, 0.345, z + 0.006), 0.072, 0.040), **K); a(ell((x, 0.330, z + 0.010), (0.037, 0.043, 0.040)), **K); a(limb((x, 0.32, z + 0.004), (x, 0.125, z), 0.030, 0.026), **K)
            else: a(limb((x, 0.60, z), (x, 0.375, z - 0.034), 0.082, 0.043), **K); a(ell((x, 0.355, z - 0.046), (0.036, 0.047, 0.044)), **K); a(limb((x, 0.345, z - 0.036), (x, 0.125, z), 0.032, 0.026), **K)
            a(ell((x, 0.108, z + 0.004), (0.036, 0.035, 0.040)), 'fur' if fur else 'horse', 'cream' if sock else coat, fuse='sock', soft=2); a(limb((x, 0.155, z), (x, 0.095, z + 0.004), 0.030, 0.034), 'fur' if fur else 'horse', 'cream' if sock else coat, fuse='sock', soft=2); a(lathe([(0.052, 0.0), (0.053, 0.012), (0.042, 0.066), (0.03, 0.075)], (x, 0.0, z + 0.014), seg=18, size=(0.95, 1, 1.05)), 'leather', 'night')
    with f.on('body'):
        if heavy:
            for front in (1, 0):
                z0, z1 = (0.10, 0.44) if front else (-0.46, -0.10)
                for s in (-1, 1): g = lambda u, v, s=s, z0=z0, z1=z1, front=front: (s * (0.150 * math.sqrt(max(0.0, 1 - (1 - min(1, v * 2.4)) ** 2)) + 0.045 * v + 0.012 * math.sin(u * 8 + 1) * v) * (1 - (0.35 * max(0, u if front else -u)) ** 2 * 1.6), 0.862 - 0.40 * v + 0.012 * abs(math.sin(u * 7)) * (v > 0.95) - 0.05 * max(0, u if front else -u) ** 2, (z0 + z1) / 2 + u * (z1 - z0) / 2); a(sheet(g, 0.017, 26, 26), 'cloth', tint, mark=lambda P: (np.where((P[:, 1] < 0.505) | (np.abs(P[:, 1] - 0.63) < 0.012), 0.0, 1.0), COL['cream']))
        else:
            for s in (-1, 1): a(sheet(lambda u, v, s=s: (s * (0.158 * math.sin(min(1.0, v * 1.5) * Q) + 0.010 * math.sin(u * 7) * v + 0.006), 0.850 - 0.26 * v ** 1.25, -0.045 + u * (0.185 + 0.012 * v)), 0.016, 24, 20), 'cloth', tint, mark=lambda P: (np.where((P[:, 1] < 0.625) | (np.abs(np.abs(P[:, 2] + 0.045) - 0.155) < 0.010), 0.0, 1.0), COL['cream']))
        S = dict(mat='leather', col='leather', fuse='saddle', soft=4); a(limb((0, 0.852, -0.135), (0, 0.848, 0.100), 0.066, 0.056, 18), **S); a(ell((0, 0.910, -0.165), (0.105, 0.060, 0.028), (-0.30, 0, 0)), **S); a(ell((0, 0.900, 0.115), (0.060, 0.056, 0.026), (0.30, 0, 0)), **S)
        for z, r in ((0.02, 0.172),): a(ring((0, 0.665, z), r, 0.0085, (Q, 0, 0), 40, (0.95, 1, 1.02), 1.4), 'leather', 'boot')
        a(tube(curve([(-0.150, 0.735, 0.17), (-0.115, 0.690, 0.385), (0, 0.670, 0.440), (0.115, 0.690, 0.385), (0.150, 0.735, 0.17)], 26), 0.0105, 8), 'leather', 'boot'); a(ell((0, 0.668, 0.448), (0.022, 0.024, 0.010)), 'steel', 'brass')
        for s in (-1, 1): a(tube(curve([(s * 0.05, 0.985, 0.76), (s * 0.085, 0.985, 0.50), (s * 0.055, 0.965, 0.22), (s * 0.03, 0.955, 0.13)], 20), 0.0056, 6), 'leather', 'boot', thin=())
def rider_legs(f, y, armour=False, trews='wool'):
    a = f.add
    with f.on('body'):
        for s in (-1, 1): T = dict(mat='mail' if armour else 'cloth', col='steel' if armour else trews, fuse=f'thigh{s}', fold=None if armour else ('soft', 0.007)); a(limb((s * 0.080, y - 0.015, -0.01), (s * 0.198, y - 0.175, 0.145), 0.070, 0.056), **T); a(limb((s * 0.198, y - 0.175, 0.145), (s * 0.214, y - 0.32, 0.105), 0.052, 0.046), **T); boot(f, s * 0.215, 0.105, armour, y - 0.475); a(ring((s * 0.215, y - 0.432, 0.150), 0.050, 0.006, (0, 0, Q) if False else (Q, 0, 0), 20), 'steel', 'iron'); a(limb((s * 0.205, y - 0.385, 0.150), (s * 0.165, y - 0.10, 0.02), 0.0062, 0.0062, 8), 'leather', 'boot')

# ── engines ──────────────────────────────────────────────────────────────────────────────────
def wheel(f, x, y, z, r, spokes=8):
    a = f.add; s = np.sign(x); c = np.array((x, y, z)); R = (0, 0, Q)
    with f.on('wheel', (x, y, z), 150):
        a(ring(c, r * 0.86, r * 0.13, R, 44, (1, 1, 1), 1.0), 'wood', 'wood', thin=hoop([(r * 0.71, -0.030), (r * 1.01, -0.030), (r * 1.01, 0.030), (r * 0.71, 0.030)], c, R, 13)); a(hoop([(r * 0.985, -0.026), (r * 1.02, -0.026), (r * 1.02, 0.026), (r * 0.985, 0.026)], c, R, 44), 'steel', 'iron', thin=()); a(limb(c - (0.052, 0, 0), c + (0.052, 0, 0), r * 0.20, r * 0.20, 18), 'wood', 'darkwood', thin=stick(c - (0.05, 0, 0), c + (0.05, 0, 0), r * 0.2, r * 0.2, 6)); [a(ring(c + (d, 0, 0), r * 0.205, 0.008, R, 20), 'steel', 'iron', thin=()) for d in (-0.035, 0.035)]
        for i in range(spokes): t = i / spokes * 2 * math.pi + 0.2; p = c + (0, r * 0.82 * math.cos(t), r * 0.82 * math.sin(t)); a(limb(c, p, r * 0.062, r * 0.052, 10), 'wood', 'ash', thin=stick(c, p, r * 0.062, r * 0.052, 4) if i % 1 == 0 else ()); a(ell(c + (s * 0.028, r * 0.93 * math.cos(t + 0.39), r * 0.93 * math.sin(t + 0.39)), 0.008, seg=8), 'steel', 'iron', thin=())
def beam(f, a_, b, w, h, col='wood', mat='wood', up=(0, 1, 0)):
    """A squared timber between two points."""
    a_, b = np.array(a_, float), np.array(b, float); d = b - a_; L = np.linalg.norm(d); d /= L; s = np.cross(up, d); s = s / np.linalg.norm(s) if np.linalg.norm(s) > 1e-6 else np.array([1.0, 0, 0]); u = np.cross(d, s); M = np.stack([s, u, d], 1); m = (a_ + b) / 2
    V, F = box((0, 0, 0), (w, h, L), bev=0.16, cut=8); v2, f2 = box((0, 0, 0), (w, h, L), bev=0, cut=1); f.add((V @ M.T + m, F), mat, col, thin=(v2 @ M.T + m, f2))
def band(f, p, w, h, ro=(0, 0, 0), t=0.022): f.add(box(p, (w, h, t), ro, bev=0.25), 'steel', 'iron', thin=())
def wagon(f, r, L, axles=1, w=0.44):
    y = r * 0.95; a = f.add
    for s in (-1, 1): beam(f, (s * w / 2, y, -L / 2), (s * w / 2, y, L / 2), 0.062, 0.085)
    for i in range(int(L / 0.13)): z = -L / 2 + 0.065 + i * 0.13; a(box((0.004 * math.sin(i * 9), y + 0.052, z), (w + 0.06, 0.024, 0.118), (0, 0.012 * math.sin(i * 5), 0), bev=0.2), 'wood', 'ash' if i % 3 else 'wood', thin=())
    f.add(box((0, y + 0.052, 0), (w + 0.06, 0.024, L), bev=0.1), 'wood', 'wood', thin=box((0, y + 0.052, 0), (w + 0.06, 0.024, L), bev=0, cut=1))
    for i in range(axles):
        z = (1 if i else -1) * L * 0.34 if axles > 1 else 0; a(limb((-0.36, r * 0.62, z), (0.36, r * 0.62, z), 0.026, 0.026, 12), 'steel', 'iron', thin=stick((-0.36, r * 0.62, z), (0.36, r * 0.62, z), 0.026, 0.026, 5)); beam(f, (-w / 2, r * 0.62 + 0.05, z), (w / 2, r * 0.62 + 0.05, z), 0.085, 0.085, 'darkwood', up=(0, 1, 0)); [wheel(f, s * 0.33, r * 0.62, z, r * 0.62) for s in (-1, 1)]
def cords(f, a_, b, n=5, R=0.032, col='rope'):
    a_, b = np.array(a_, float), np.array(b, float); u, v, d = frame(b - a_); q = rot((0, 0, 0)); L = np.linalg.norm(b - a_); P = [a_ + (b - a_) * t + R * (u * math.cos(t * n * 2 * math.pi) + v * math.sin(t * n * 2 * math.pi)) for t in np.linspace(0, 1, n * 14)]; f.add(tube(P, 0.0085, 7), 'rope', col, thin=stick(a_, b, R + 0.006, R + 0.006, 6))

# ── who is who ────────────────────────────────────────────────────────────────────────────────
def settler(f):
    y = 0.42; man(f, y, 'tunic', hat='straw', beard=0, hair='russet', trews='wool'); arm(f, y, -1, 'off', 'linen', bare=True); h = arm(f, y, 1, 'arm', 'linen', bare=True); (x, q, z), J = h; a = f.add
    with f.on(*J): a(limb((x, q, z - 0.12), (x, q, z + 0.44), 0.0125, 0.0135, 12), 'wood', 'ash', thin=stick((x, q, z - 0.12), (x, q, z + 0.44), 0.0125, 0.0135, 5)); H = lambda r_: plate([(-0.016, 0.035), (0.016, 0.035), (0.024, -0.06), (0.036, -0.125), (-0.036, -0.125), (-0.024, -0.06)], 0.022, (x, q, z + 0.415), (0.12, 0, 0), edge=0.2, rings=r_); a(H(7), 'steel', 'iron', thin=H(2))
    with f.on('body'):
        a(sheet(lambda u, v: (u * (0.082 + 0.022 * v), y + 0.10 - 0.225 * v, 0.108 + 0.052 * v + 0.012 * (1 - u * u) + 0.006 * math.sin(u * 9) * v), 0.014, 20, 20), 'leather', 'tanleather')      # apron
        b = (0, y + 0.185, -0.160); a(lathe([(0.066, -0.115), (0.078, -0.10), (0.094, 0.06), (0.098, 0.082), (0.086, 0.082), (0.075, 0.03)], b, (0.06, 0, 0), 30, (1.05, 1, 0.72)), 'wicker', 'straw2'); a(ring((0, y + 0.262, -0.158), 0.095, 0.0105, (0.06, 0, 0), 30, (1.05, 1, 0.72)), 'rope', 'rope'); a(ell((0, y + 0.262, -0.158), (0.085, 0.030, 0.058)), 'straw', 'straw')
        for s in (-1, 1): a(tube(curve([(s * 0.062, y + 0.30, -0.118), (s * 0.090, y + 0.372, 0.0), (s * 0.078, y + 0.27, 0.100), (s * 0.095, y + 0.12, 0.045)], 18), 0.0105, 8), 'leather', 'leather')
def warden(f, v=None):
    y = 0.45
    if v == 'wall': man(f, y, 'mail', 1.14, 'kettle', beard=1, trews='mail'); s_ = 'mail'
    elif v == 'throw': man(f, y, 'tunic', 1.02, 'turban', skin='dark', hair='black', beard=1, cloak='deepteam'); s_ = 'team'
    else: man(f, y, 'quilt', 1.02, 'kettle', beard=0); s_ = 'quilt'
    R = arm(f, y, 1, 'arm', s_, cuff='leather', skin='dark' if v == 'throw' else 'skin', bare=v == 'throw'); L = arm(f, y, -1, 'off', s_, cuff='leather', skin='dark' if v == 'throw' else 'skin'); spear(f, R, 1.05 if v == 'throw' else 1.45, 'bronze' if v == 'throw' else 'steel'); a = f.add
    if v == 'wall': round_shield(f, L, 0.215, 1.58, 'cross', rim='iron')
    elif v == 'throw':
        round_shield(f, L, 0.175, 1.55, 'sun', 'brass', 'leather')
        with f.on('body'): [a(limb((-0.10 + 0.035 * i, y - 0.02, -0.17), (0.02 + 0.05 * i, y + 0.56, -0.185), 0.009, 0.009, 10), 'wood', 'ash', thin=stick((-0.10 + 0.035 * i, y - 0.02, -0.17), (0.02 + 0.05 * i, y + 0.56, -0.185), 0.010, 0.010, 4)) for i in range(3)]; [a(limb((0.02 + 0.05 * i, y + 0.55, -0.185), (0.042 + 0.053 * i, y + 0.65, -0.187), 0.017, 0.003, 10), 'steel', 'bronze', thin=stick((0.02 + 0.05 * i, y + 0.55, -0.185), (0.042 + 0.053 * i, y + 0.65, -0.187), 0.017, 0.003, 4)) for i in range(3)]
    else: round_shield(f, L, 0.195, 1.0, 'quarter')
def hewer(f, v=None):
    y = 0.45; sk, hr = 'skin', 'hair'
    if v == 'maul': man(f, y, 'scale', 1.20, 'nasal', beard=2, hair='black', trews='mail', cloak='deepteam'); s_, k = 'mail', 'maul'
    elif v == 'ice': man(f, y, 'jerkin', 1.10, 'fur', skin='pale', hair='blond', beard=2, trews='slate', mantle='fur', cloak='deepteam'); s_, k = 'team', 'beard'
    elif v == 'oath': man(f, y, 'mail', 1.14, 'nasal', skin='pale', hair='grey', beard=2, trews='mail', mantle='fur', cloak='team'); s_, k = 'mail', 'double'
    else: man(f, y, 'tunic', 1.09, 'nasal', beard=1, hair='russet', trews='slate', mantle='fur'); s_, k = 'team', 'beard'
    skin = dict(ice='pale', oath='pale').get(v, 'skin'); L = arm(f, y, -1, 'off', s_, 1.06, cuff='leather', skin=skin); R = arm(f, y, 1, 'arm', s_, 1.06, cuff='leather', skin=skin); axe(f, R, 0.92, k)
def fowler(f, v=None):
    y = 0.44; a = f.add
    if v == 'bolt': man(f, y, 'quilt', 1.04, 'kettle', beard=1, skin='tan', hair='black', trews='russet'); s_, sk = 'quilt', 'tan'
    elif v == 'long': man(f, y, 'jerkin', 1.0, 'hood', hair='blond', skin='pale', trews='moss', mantle='cape', beard=1); s_, sk = 'moss', 'pale'
    else: man(f, y, 'jerkin', 0.98, 'hood', hair='russet', trews='moss', mantle='cape', woman=True); s_, sk = 'moss', 'skin'
    arm(f, y, 1, 'arm', s_, cuff='leather', skin=sk); B = arm(f, y, -1, 'bow', s_, cuff='leather', skin=sk)
    if v == 'bolt': crossbow(f, B); quiver(f, y, (0.145, -0.06, -0.06), 0.15, True)
    else: bow(f, B, 0.62 if v == 'long' else 0.50); quiver(f, y)
def outrider(f, v=None):
    y = 0.92
    if v == 'reed': horse(f, 'chestnut', 'black', sock=False, fur=True); man(f, y, 'tunic', 1.0, 'fur', skin='tan', hair='black', beard=1, cloak='deepteam', legs=False, skirt=0.8); rider_legs(f, y, False, 'russet'); s_ = 'team'; arm(f, y, 1, 'arm', s_, cuff='leather', skin='tan'); bow(f, arm(f, y, -1, 'bow', s_, cuff='leather', skin='tan'), 0.36, 1.0); quiver(f, y, (0.10, 0.05, -0.12), 0.5); return
    if v == 'wind': horse(f, 'dapple', 'cream', sock=False); man(f, y, 'tunic', 0.98, 'cap', skin='tan', hair='black', woman=True, cloak='team', legs=False, skirt=0.8); rider_legs(f, y, False, 'linen'); arm(f, y, -1, 'off', 'team', cuff='leather', skin='tan'); spear(f, arm(f, y, 1, 'arm', 'team', cuff='leather', skin='tan'), 1.8, 'bronze', pennon=True); return
    horse(f, 'bay', 'mane'); man(f, y, 'jerkin', 1.0, 'hood', hair='hair', cloak='team', legs=False, skirt=0.8); rider_legs(f, y); arm(f, y, -1, 'off', 'linen', cuff='leather'); spear(f, arm(f, y, 1, 'arm', 'linen', cuff='leather'), 1.5, pennon=True)
def ironrider(f, v=None):
    y = 0.92
    if v == 'boar': horse(f, 'coal', 'black', heavy=True, sock=False, fur=True); man(f, y, 'scale', 1.16, 'great', cloak='team', legs=False, skirt=0.8, mantle='fur', hair='grey')
    else: horse(f, 'dapple', 'grey', heavy=True); man(f, y, 'mail', 1.12, 'great', cloak='team', legs=False, skirt=0.8)
    rider_legs(f, y, True); L = arm(f, y, -1, 'off', 'mail', 1.05, True, cuff='steel'); R = arm(f, y, 1, 'arm', 'mail', 1.05, True, cuff='steel'); kite(f, L, sign='chevron' if v != 'boar' else 'cross'); spear(f, R, 1.7, pennon=True) if v != 'boar' else axe(f, R, 1.0, 'maul')
def boltcart(f, v=None):
    a = f.add; f.budget[('body', (0, 0, 0))] = 520; wagon(f, 0.34, 0.74); beam(f, (0, 0.32, 0.05), (0, 0.50, 0.05), 0.13, 0.13, 'darkwood', up=(0, 0, 1)); [beam(f, (s * 0.16, 0.38, 0.05), (0, 0.47, 0.05), 0.05, 0.05, 'wood', up=(0, 0, 1)) for s in (-1, 1)]; beam(f, (0, 0.455, -0.42), (0, 0.55, 0.52), 0.115, 0.095, 'wood'); [band(f, (0, 0.503 + 0.10 * z, z), 0.128, 0.108, (-0.10, 0, 0)) for z in (-0.30, 0.0, 0.40)]
    for y in ((0.50, 0.63) if v else (0.53,)):
        for s in (-1, 1): P = curve([(s * 0.05, y + 0.05, 0.40), (s * 0.24, y + 0.065, 0.37), (s * 0.42, y + 0.06, 0.27), (s * 0.50, y + 0.055, 0.19)], 16); a(tube(P, [0.034, 0.022], 10), 'wood', 'russet', thin=tube(P[::5], [0.034, 0.022], 5)); a(limb((s * 0.085, y - 0.02, 0.40), (s * 0.085, y + 0.12, 0.40), 0.036, 0.036, 16), 'rope', 'rope', thin=stick((s * 0.085, y - 0.02, 0.40), (s * 0.085, y + 0.12, 0.40), 0.036, 0.036, 6)); a(limb((s * 0.50, y + 0.055, 0.19), (0, y + 0.050, -0.14), 0.0055, 0.0055, 8), 'rope', 'cream', thin=stick((s * 0.50, y + 0.055, 0.19), (0, y + 0.050, -0.14), 0.0075, 0.0075, 3))
        a(box((0, y + 0.05, 0.40), (0.235, 0.030, 0.085)), 'steel', 'iron', thin=box((0, y + 0.05, 0.40), (0.235, 0.030, 0.085), bev=0, cut=1))
    with f.on('ram', (0, 0, 0), 60): t = 0.10; a(limb((0, 0.57, -0.20), (0, 0.655, 0.66), 0.017, 0.017, 12), 'wood', 'ash', thin=stick((0, 0.57, -0.20), (0, 0.655, 0.66), 0.018, 0.018, 5)); a(limb((0, 0.655, 0.65), (0, 0.672, 0.81), 0.036, 0.002, 12), 'steel', 'steel', thin=stick((0, 0.655, 0.65), (0, 0.672, 0.81), 0.036, 0.002, 5)); [a(plate([(-0.03, 0), (0.03, 0), (0.024, 0.12), (-0.024, 0.12)], 0.007, (0, 0.572, -0.19), (Q - 0.1, 0, q)), 'cloth', 'team', thin=()) for q in (0, Q)]
    a(sheet(lambda u, w: (u * 0.205, 0.40 + 0.02 * math.cos(u * 5) * (1 - w) - 0.15 * max(0, w - 0.55) , -0.16 - 0.24 * min(1, w * 1.8)), 0.018, 18, 14), 'cloth', 'team', mark=lambda P: (np.where(P[:, 1] < 0.345, 0.0, 1.0), COL['cream'])); [a(limb((s * 0.13, 0.42, -0.36), (s * 0.13, 0.62, -0.30), 0.013, 0.013, 10), 'wood', 'ash') for s in (-1, 1)]; a(limb((-0.17, 0.60, -0.31), (0.17, 0.60, -0.31), 0.016, 0.016, 10), 'wood', 'darkwood')
def breaker(f, v=None):
    a = f.add; f.budget[('body', (0, 0, 0))] = 620; wagon(f, 0.40, 1.15, 2); [beam(f, (s * 0.30, 0.36, z), (s * 0.30, 0.72, z), 0.062, 0.062, 'darkwood', up=(0, 0, 1)) for s in (-1, 1) for z in (-0.52, 0, 0.52)]
    for s in (-1, 1):
        nx, ny = s * 0.66, 0.75; g = lambda u, w, s=s: (s * (0.012 + 0.425 * w + 0.008 * math.sin(u * 13 + w * 5)), 1.105 - 0.44 * w + 0.030 * math.sin(w * math.pi) + 0.006 * math.sin(u * 21) - 0.022 * abs(math.sin(u * 8.5)) * (w > 0.94), u * 0.72)
        a(sheet(g, 0.040, 44, 26), 'hide', 'hide'); a(sheet(lambda u, w, s=s: (s * (0.045 + 0.36 * w), 1.112 - 0.385 * w + 0.032 * math.sin(w * math.pi) + 0.020, 0.04 + u * 0.21), 0.016, 20, 24), 'cloth', 'team', mark=lambda P: (np.where((np.abs(np.abs(P[:, 2] - 0.04) - 0.165) < 0.014) | (P[:, 1] < 0.785), 0.0, 1.0), COL['cream']))
        for z in (-0.68, 0.68): beam(f, (s * 0.012, 1.125, z), (s * 0.435, 0.685, z), 0.055, 0.060, 'wood')
        [a(ell((s * (0.05 + 0.095 * i), 1.105 - 0.098 * i + 0.024, z), 0.0125, seg=8), 'steel', 'iron', thin=()) for i in range(5) for z in (-0.68, 0.68, -0.36, 0.36)]
    a(limb((0, 1.128, -0.78), (0, 1.128, 0.78), 0.036, 0.036, 14), 'wood', 'darkwood', thin=stick((0, 1.128, -0.78), (0, 1.128, 0.78), 0.036, 0.036, 6)); [a(limb((0, 1.128, s * 0.78), (0, 1.19, s * 0.88), 0.030, 0.010, 10), 'wood', 'darkwood') for s in (-1, 1)]
    with f.on('ram', (0, 0.9, 0), 230):
        a(limb((0, 0.46, -0.60), (0, 0.46, 0.80), 0.098, 0.105, 24), 'bark', 'wood', thin=stick((0, 0.46, -0.60), (0, 0.46, 0.80), 0.098, 0.105, 9)); a(ell((0, 0.475, 0.90), (0.098, 0.108, 0.125)), 'steel', 'iron', fuse='ramhead', soft=2); a(limb((0, 0.445, 0.95), (0, 0.415, 1.07), 0.075, 0.052, 18), 'steel', 'iron', fuse='ramhead', soft=2)
        for s in (-1, 1): a(tube(curve([(s * 0.062, 0.545, 0.90), (s * 0.150, 0.590, 0.86), (s * 0.185, 0.500, 0.83), (s * 0.150, 0.420, 0.89), (s * 0.120, 0.445, 0.95)], 18), [0.036, 0.030, 0.010], 12), 'steel', 'bronze', fuse='horns', soft=1); a(ell((s * 0.066, 0.490, 0.985), (0.012, 0.014, 0.014)), 'soot', 'night')
        for z in (-0.40, 0.05, 0.50): a(ring((0, 0.46, z), 0.104, 0.013, (Q, 0, 0), 28, flat=1.6), 'steel', 'iron', thin=()); [a(limb((s * 0.085, 0.50, z), (s * 0.05, 0.98, z), 0.009, 0.009, 8), 'rope', 'rope', thin=stick((s * 0.085, 0.50, z), (s * 0.05, 0.98, z), 0.011, 0.011, 3)) for s in (-1, 1)]
def stonecaster(f, v=None):
    a = f.add; f.budget[('body', (0, 0, 0))] = 560; wagon(f, 0.44, 1.1, 2); P = (0, 1.12, 0.05)
    for s in (-1, 1):
        for r in (-1, 1): beam(f, (s * 0.30, 0.42, 0.05 + r * 0.42), (s * 0.30, 1.16, 0.05 + r * 0.03), 0.070, 0.070, 'wood'); band(f, (s * 0.30, 0.79, 0.05 + r * 0.22), 0.082, 0.082, (Q - r * 0.48, 0, 0), 0.030)
        beam(f, (s * 0.30, 0.72, -0.21), (s * 0.30, 0.72, 0.31), 0.052, 0.052, 'darkwood'); a(limb((s * 0.24, 1.12, 0.05), (s * 0.37, 1.12, 0.05), 0.062, 0.062, 18), 'steel', 'iron', thin=stick((s * 0.24, 1.12, 0.05), (s * 0.37, 1.12, 0.05), 0.062, 0.062, 7))
    a(limb((-0.38, 1.12, 0.05), (0.38, 1.12, 0.05), 0.030, 0.030, 14), 'steel', 'iron', thin=stick((-0.38, 1.12, 0.05), (0.38, 1.12, 0.05), 0.030, 0.030, 6)); a(limb((-0.30, 0.60, -0.40), (0.30, 0.60, -0.40), 0.045, 0.045, 16), 'wood', 'wood', thin=stick((-0.30, 0.60, -0.40), (0.30, 0.60, -0.40), 0.045, 0.045, 6)); cords(f, (-0.14, 0.60, -0.40), (0.14, 0.60, -0.40), 6, 0.045); [a(limb((s * 0.33, 0.60 - 0.12 * math.cos(t), -0.40 - 0.12 * math.sin(t)), (s * 0.33, 0.60 + 0.12 * math.cos(t), -0.40 + 0.12 * math.sin(t)), 0.012, 0.012, 8), 'wood', 'ash') for s in (-1, 1) for t in (0.3, 1.87)]
    for i in range(4): a(ell((-0.13 + 0.09 * i, 0.545 + 0.02 * (i % 2), 0.34 + 0.05 * (i % 2)), (0.068, 0.062, 0.066), (i, i * 2, 0)), 'stone', 'stone')
    with f.on('beam', P, 420):
        beam(f, (0, 1.125, 0.42), (0, 1.115, -1.28), 0.095, 0.100, 'wood'); [band(f, (0, 1.12, z), 0.110, 0.114, t=0.036) for z in (-1.05, -0.75, -0.42, -0.10, 0.20)]; cords(f, (0, 1.12, -0.62), (0, 1.12, -0.50), 4, 0.066); a(box((0, 0.915, 0.52), (0.42, 0.38, 0.33), bev=0.10, cut=9), 'wood', 'darkwood', thin=box((0, 0.915, 0.52), (0.42, 0.38, 0.33), bev=0, cut=1)); [a(box((s * 0.195, 0.915, 0.52), (0.040, 0.40, 0.345), bev=0.2), 'steel', 'iron', thin=()) for s in (-1, 1)]; [a(ell((-0.12 + 0.12 * i, 1.105, 0.45 + 0.13 * (i % 2)), (0.080, 0.050, 0.075), (0, i, 0)), 'stone', 'stone') for i in range(3)]
        a(sheet(lambda u, w: (u * 0.165, 1.065 - 0.27 * w + 0.004 * math.sin(u * 9), 0.692 + 0.012 * math.sin(w * 6)), 0.014, 18, 18), 'cloth', 'team', mark=lambda q: (np.where((np.abs(q[:, 0]) < 0.022) | (q[:, 1] < 0.835), 0.0, 1.0), COL['cream'])); a(ell((0, 1.075, -1.33), (0.125, 0.045, 0.125)), 'leather', 'leather'); a(ell((0, 1.135, -1.33), (0.105, 0.100, 0.105), (1, 2, 0)), 'stone', 'stone')
def firewagon(f, v=None):
    a = f.add; f.budget[('body', (0, 0, 0))] = 820; wagon(f, 0.36, 0.95, 2, 0.50)
    for s in (-1, 1): [beam(f, (s * 0.285, 0.43 + 0.085 * i, -0.46), (s * 0.285, 0.43 + 0.085 * i, 0.46), 0.030, 0.078, 'wood' if i else 'ash') for i in range(3)]; [beam(f, (s * 0.31, 0.36, z), (s * 0.31, 0.66, z), 0.036, 0.046, 'darkwood', up=(0, 0, 1)) for z in (-0.42, 0.0, 0.42)]
    for z in (-0.47, 0.47): [beam(f, (-0.28, 0.43 + 0.085 * i, z), (0.28, 0.43 + 0.085 * i, z), 0.030, 0.078, 'ash') for i in range(3)]
    a(sheet(lambda u, w: (u * 0.315 * (1 + 0.02 * math.sin(w * 9)), 0.675 + 0.010 * math.sin(u * 8) - 0.0 * w - 0.12 * max(0, abs(u) - 0.90) * 10 * (0.8 + 0.2 * math.sin(w * 20)), -0.48 + 0.96 * w), 0.018, 40, 40), 'cloth', 'team', mark=lambda P: (np.where(P[:, 1] < 0.60, 0.0, 1.0), COL['cream']))
    a(lathe([(0.120, 0.0), (0.150, 0.03), (0.215, 0.13), (0.248, 0.235), (0.262, 0.265), (0.245, 0.270), (0.225, 0.235), (0.10, 0.17), (0.01, 0.16)], (0, 0.665, 0.08), seg=40), 'steel', 'iron', thin=lathe([(0.120, 0.0), (0.220, 0.13), (0.262, 0.268), (0.235, 0.262), (0.02, 0.18)], (0, 0.665, 0.08), seg=12)); [a(limb((0.20 * math.cos(t), 0.665, 0.08 + 0.20 * math.sin(t)), (0.225 * math.cos(t), 0.80, 0.08 + 0.225 * math.sin(t)), 0.016, 0.013, 10), 'steel', 'bronze', thin=()) for t in np.arange(6) / 6 * 2 * math.pi]
    for i in range(16): t = i * 2.4; r = 0.045 * math.sqrt(i); a(ell((r * math.cos(t), 0.878 + 0.022 * math.sin(i * 1.7), 0.08 + r * math.sin(t)), (0.048, 0.036, 0.042), (i, 0, i)), 'ember', 'glow')
    for i in range(5): t = i * 1.26; a(limb((0.17 * math.cos(t), 0.885, 0.08 + 0.17 * math.sin(t)), (-0.05 * math.cos(t), 0.965, 0.08 - 0.05 * math.sin(t)), 0.022, 0.019, 10), 'bark', 'coal')
    for s in (-1, 1): beam(f, (s * 0.27, 0.62, -0.44), (s * 0.27, 1.305, -0.44), 0.042, 0.042, 'darkwood', up=(0, 0, 1)); beam(f, (s * 0.27, 0.62, -0.12), (s * 0.27, 1.245, -0.12), 0.036, 0.036, 'darkwood', up=(0, 0, 1))
    a(sheet(lambda u, w: (u * 0.355, 1.375 - 0.10 * w - 0.045 * u * u * 1.0 + 0.012 * math.sin(u * 9) * w - (0.055 + 0.018 * abs(math.sin(u * 11))) * max(0, w - 0.86) / 0.14, -0.56 + 0.58 * w), 0.018, 40, 28), 'cloth', 'team', mark=lambda P: (np.where((np.abs(np.abs(P[:, 0]) - 0.17) < 0.028) | (P[:, 2] > -0.045), 0.0, 1.0), COL['cream'])); [a(limb((0.06 + 0.055 * i, 0.69, -0.40 + 0.05 * (i % 2)), (0.06 + 0.055 * i, 0.69, -0.10), 0.026, 0.026, 12), 'bark', 'ash') for i in range(-4, 4)]
    if v: a(lathe([(0.0, 0.0), (0.045, 0.01), (0.055, 0.05), (0.028, 0.085), (0.034, 0.10)], (0, 1.36, -0.36), seg=20), 'steel', 'brass'); a(ell((0, 1.53, -0.36), 0.105, seg=26), 'steel', 'brass'); [a(limb((0.10 * math.cos(t), 1.53 + 0.10 * math.sin(t), -0.36), (0.165 * math.cos(t), 1.53 + 0.165 * math.sin(t), -0.36), 0.022, 0.003, 10), 'steel', 'brass') for t in np.arange(12) / 12 * 2 * math.pi]
BASE = dict(settler=settler, warden=warden, hewer=hewer, fowler=fowler, outrider=outrider, ironrider=ironrider, boltcart=boltcart, breaker=breaker, stonecaster=stonecaster, firewagon=firewagon)
OWN = dict(own_aldermark=(warden, 'wall'), own_korrund=(hewer, 'maul'), own_vessany=(fowler, 'bolt'), own_oyuun=(outrider, 'reed'), own_hallin=(hewer, 'ice'), own_tirrash=(boltcart, 'hail'), own_sarevo=(ironrider, 'boar'), own_ombari=(warden, 'throw'), own_quenlow=(fowler, 'long'), own_meshet=(firewagon, 'star'), own_jorvane=(hewer, 'oath'), own_lindrel=(outrider, 'wind'))
import herd      # the later troops, ships and animals; they use everything above
BASE.update(herd.MORE); FLEET = [*herd.FLEET]; ALL = [*BASE, *OWN]
def make(name): f = Fig(name); (BASE[name](f) if name in BASE else OWN[name][0](f, OWN[name][1])); return f
