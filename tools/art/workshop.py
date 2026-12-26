"""The building workshop. Every part exists twice: once in full detail (each stone, tile, straw and plank is its own solid) and once as a plain shell.
The detailed one is lit by a sky and by sunlight bouncing off the ground, and its colour, relief, light and masks are baked onto the shell.
The game loads only the shell and its pictures. Coordinates here are the game's: x right, y up, z towards the viewer, one unit = one tile."""
import math
import numpy as np

PI = math.pi; CHECK = False
rnd = np.random.default_rng(1)
def reseed(s):
    global rnd; rnd = np.random.default_rng(s)
def rgb(h):
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def rot(ry=0, rx=0, rz=0):
    a, b, c = math.cos(ry), math.sin(ry), 0; Y = np.array([[a, 0, b], [0, 1, 0], [-b, 0, a]]); a, b = math.cos(rx), math.sin(rx); X = np.array([[1, 0, 0], [0, a, -b], [0, b, a]]); a, b = math.cos(rz), math.sin(rz); Z = np.array([[a, -b, 0], [b, a, 0], [0, 0, 1]]); return Y @ X @ Z
def rots(ry, rx, rz):
    """Many turns at once."""
    ry, rx, rz = np.broadcast_arrays(np.asarray(ry, float), np.asarray(rx, float), np.asarray(rz, float)); n = ry.shape[0]; o, z = np.ones(n), np.zeros(n); f = lambda *r: np.stack([np.stack(q, -1) for q in r], -2); ca, sa, cb, sb, cc, sc = np.cos(ry), np.sin(ry), np.cos(rx), np.sin(rx), np.cos(rz), np.sin(rz)
    return f([ca, z, sa], [z, o, z], [-sa, z, ca]) @ f([o, z, z], [z, cb, -sb], [z, sb, cb]) @ f([cc, -sc, z], [sc, cc, z], [z, z, o])

# surfaces of the detailed model; the order is the order of the material slots
MATS = ['stone', 'plaster', 'wood', 'clay', 'straw', 'felt', 'cloth', 'iron', 'glow', 'soil', 'dark', 'gold', 'rope', 'paint']; MI = {m: i for i, m in enumerate(MATS)}
UVS = dict(stone=1.1, plaster=0.7, wood=1.5, clay=2.2, straw=3.0, felt=1.6, cloth=2.6, iron=2.0, glow=1, soil=0.6, dark=1, gold=2, rope=6, paint=1.5)

class Tpl:
    """A small mesh of four-sided faces that is put down many times. Texture runs along x."""
    def __init__(t, V, F):
        t.V = np.asarray(V, float); t.F = np.asarray(F, int); p = t.V[t.F]; n = np.cross(p[:, 2] - p[:, 0], p[:, 3] - p[:, 1]); a = np.abs(n).argmax(1); t.u = np.where(a == 0, 2, 0); t.v = np.where(a == 1, 2, 1)
def grid(us, vs, f):
    m, n = len(us), len(vs); U, W = np.meshgrid(us, vs, indexing='ij'); V = f(U.ravel(), W.ravel()); i, j = np.meshgrid(np.arange(m - 1), np.arange(n - 1), indexing='ij'); q = (i * n + j).ravel(); return V, np.stack([q, q + n, q + n + 1, q + 1], 1)
def join(parts):
    V, F, k = [], [], 0
    for v, f in parts: V.append(v); F.append(f + k); k += len(v)
    return np.concatenate(V), np.concatenate(F)
def rbox(w, h, d, b=0.02, mid=0.25, noise=0.0, freq=6.0):
    """A block with rounded edges, standing on y = 0. noise makes it uneven."""
    H = np.array([w, h, d]) / 2; b = min(b, H.min() * 0.8)
    def ts(a): m = max(1, min(14, int(round((2 * (a - b)) / mid)))); return np.concatenate([[-a, -a + b * 0.35], np.linspace(-a + b, a - b, m + 1), [a - b * 0.35, a]])
    parts = []
    for ax in range(3):
        p, q = [(1, 2), (2, 0), (0, 1)][ax]
        for s in (-1, 1):
            def f(U, W, ax=ax, p=p, q=q, s=s): v = np.zeros((len(U), 3)); v[:, ax] = s * H[ax]; v[:, p] = U; v[:, q] = W; return v
            V, F = grid(ts(H[p]), ts(H[q]), f); parts.append((V, F if s > 0 else F[:, ::-1]))
    V, F = join(parts); inner = H - b; c = np.clip(V, -inner, inner); e = V - c; l = np.linalg.norm(e, axis=1, keepdims=True); V = np.where(l > 1e-9, c + e / np.maximum(l, 1e-9) * b, V)
    if noise: V = V + wobble(V + rnd.random(3) * 50, freq) * noise
    V[:, 1] += h / 2; return Tpl(V, F)
_dirs = np.random.default_rng(5).normal(size=(3, 5, 3)); _ph = np.random.default_rng(6).random((3, 5)) * 6.28
def wobble(p, f=6.0):
    out = np.zeros_like(p)
    for a in range(3):
        for o in range(5): out[:, a] += np.sin(p @ (_dirs[a, o] * f * (1 + 0.6 * o)) + _ph[a, o]) / (1 + 0.5 * o)
    return out / 3
def tube(r0, r1, h, n=14, m=3, caps=True, arc=2 * PI, start=0.0):
    """Upright; for a turned one use the transform."""
    A = np.linspace(start, start + arc, n + 1); parts = [grid(A, np.linspace(0, h, m + 1), lambda U, W: np.stack([np.sin(U) * (r0 + (r1 - r0) * W / h), W, np.cos(U) * (r0 + (r1 - r0) * W / h)], 1))]
    if caps:
        for y, r, s in ((h, r1, 1), (0, r0, -1)):
            if r < 1e-4: continue
            V, F = grid(A, np.array([0, r * 0.93, r]), lambda U, W: np.stack([np.sin(U) * W, np.full_like(U, y), np.cos(U) * W], 1)); parts.append((V, F[:, ::-1] if s > 0 else F))
    return Tpl(*join(parts))
def ball(r, h=None, n=14, m=7, full=False):
    h = r if h is None else h; return Tpl(*grid(np.linspace(0, 2 * PI, n + 1), np.linspace(-PI / 2 if full else 0, PI / 2, m + 1), lambda U, W: np.stack([np.sin(U) * np.cos(W) * r, np.sin(W) * h, np.cos(U) * np.cos(W) * r], 1)))
def swept(path, r, n=6):
    """A rope or rod along points."""
    P = np.asarray(path, float); D = np.gradient(P, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True) + 1e-9; up = np.where(np.abs(D[:, 1:2]) > 0.9, [[1, 0, 0]], [[0, 1, 0]]); A = np.cross(D, up); A /= np.linalg.norm(A, axis=1, keepdims=True) + 1e-9; B = np.cross(D, A); t = np.linspace(0, 2 * PI, n + 1); V = (P[:, None] + (A[:, None] * np.cos(t)[None, :, None] + B[:, None] * np.sin(t)[None, :, None]) * r).reshape(-1, 3); m = len(P); i, j = np.meshgrid(np.arange(m - 1), np.arange(n), indexing='ij'); q = (i * (n + 1) + j).ravel(); return Tpl(V, np.stack([q, q + 1, q + n + 2, q + n + 1], 1))

class Kit:
    def __init__(k, seed=1):
        reseed(seed); k.parts = []; k.low = []; k.solids = []; k.stack = [(np.eye(3), np.zeros(3))]; k.smoke, k.fire, k.green = [], [], []
        k.stones = [rbox(1, 1, 1, b, 0.4, nz, 2.4) for b, nz in ((0.16, 0.05), (0.2, 0.07), (0.13, 0.05), (0.24, 0.08), (0.18, 0.06), (0.15, 0.08))]; k.ashlar = [rbox(1, 1, 1, 0.07, 0.4, 0.018, 3) for _ in range(5)]
        c = tube(0.058, 0.048, 0.25, 8, 2, False, PI, -PI / 2); c.V = np.stack([c.V[:, 0], c.V[:, 2], 0.25 - c.V[:, 1]], 1); k.claytile = Tpl(np.concatenate([c.V, c.V * [0.82, 0.78, 1]]), np.concatenate([c.F, c.F[:, ::-1] + len(c.V)]))
        s = []
        for i in range(16): v = tube(0.0055, 0.0045, 1, 3, 1, True).V; f = tube(0.0055, 0.0045, 1, 3, 1, True).F; s.append((np.stack([v[:, 0] + rnd.normal(0, 0.030), v[:, 2] + rnd.normal(0, 0.010) + 0.018 * v[:, 1], (v[:, 1] * rnd.uniform(0.86, 1.0) + rnd.uniform(0, 0.06))], 1) + np.outer(v[:, 1], [rnd.normal(0, 0.02), 0, 0]), f))
        k.bundle = Tpl(*join(s)); k.bundle.F = k.bundle.F[:, ::-1]
    # -- frames
    def at(k, x=0, y=0, z=0, ry=0, rx=0, rz=0, R=None):
        class C:
            def __enter__(c): A, t = k.stack[-1]; k.stack.append((A @ (rot(ry, rx, rz) if R is None else R), A @ np.array([x, y, z], float) + t)); return k
            def __exit__(c, *a): k.stack.pop()
        return C()
    def out(k, p): A, t = k.stack[-1]; return np.asarray(p, float) @ A.T + t
    # -- detail
    def put(k, t, mat, col, T=(0, 0, 0), R=None, S=None, vary=0.10, team=0.0, uvs=None, ends=None):
        """Puts a template down once or many times. col: one colour or one each."""
        T = np.atleast_2d(np.asarray(T, float)); n = len(T); R = np.broadcast_to(np.eye(3) if R is None else R, (n, 3, 3)); S = np.broadcast_to(np.ones(3) if S is None else S, (n, 3)); col = np.broadcast_to(rgb(col) if isinstance(col, str) else col, (n, 3)) * (1 + rnd.uniform(-vary, vary, (n, 1))) * (1 + rnd.uniform(-vary * 0.25, vary * 0.25, (n, 3)))
        if CHECK and np.prod(S[0]) > 0:
            c = t.V - t.V.mean(0); q = c[t.F]; vol = (np.einsum('ij,ij->i', q.mean(1), np.cross(q[:, 2] - q[:, 0], q[:, 3] - q[:, 1])) / 6).sum(); box = np.prod(np.ptp(t.V, 0) + 1e-3)
            if vol / box < -0.04: import traceback; print('INSIDE OUT', mat, round(vol / box, 2), [f'{f.name}:{f.lineno}' for f in traceback.extract_stack()[-4:-1]])
        L = t.V[None] * S[:, None]; A, o = k.stack[-1]; V = (np.einsum('nij,nvj->nvi', R, L) + T[:, None]) @ A.T + o; f = t.F; q = uvs or UVS[mat]; P = L[:, f]; idx = np.arange(len(f)); uv = np.stack([P[:, idx, :, t.u], P[:, idx, :, t.v]], -1).transpose(1, 0, 2, 3) * q + rnd.random((n, 1, 1, 2)) * 7
        k.parts.append((V.reshape(-1, 3), (f[None] + np.arange(n)[:, None, None] * len(t.V)).reshape(-1, 4), uv.reshape(-1, 4, 2), np.repeat(col, len(t.V), 0), np.full(n * len(f), MI[mat]), np.full(n * len(t.V), team)))
    # -- shell
    def solid(k, P): k.solids.append(P)
    def island(k, V, uv, F, dens=1.0, wave=None, own=None, keep=False, fade=None): k.low.append(dict(V=k.out(V), uv=np.asarray(uv, float), F=[tuple(f) for f in F], dens=dens, wave=np.zeros(len(V)) if wave is None else np.asarray(wave, float), own=own, keep=keep, fade=np.ones(len(V)) if fade is None else np.asarray(fade, float)))
    def lbox(k, w, h, d, y=0.0, x=0.0, z=0.0, skip='', dens=1.0, cut=1):
        own = len(k.solids); A, t = k.stack[-1]; c = k.out([x, y + h / 2, z]); k.solids.append([(s * A[:, a], float(s * A[:, a] @ c + H)) for a, H in enumerate((w / 2, h / 2, d / 2)) for s in (-1, 1)]); X, Y, Z = w / 2, h, d / 2
        for name, o, u, v in (('+z', (-X, 0, Z), (w, 0, 0), (0, h, 0)), ('-z', (X, 0, -Z), (-w, 0, 0), (0, h, 0)), ('+x', (X, 0, Z), (0, 0, -d), (0, h, 0)), ('-x', (-X, 0, -Z), (0, 0, d), (0, h, 0)), ('+y', (-X, h, Z), (w, 0, 0), (0, 0, -d)), ('-y', (-X, 0, -Z), (w, 0, 0), (0, 0, d))):
            if name in skip: continue
            o, u, v = (np.array(q, float) for q in (o, u, v)); o = o + [x, y, z]; U, W = np.linalg.norm(u), np.linalg.norm(v); n = max(1, math.ceil(max(U, W) / 0.9)) if cut and max(U, W) > 1.4 else 1
            if U >= W: V = np.array([o + u * i / n + v * j for i in range(n + 1) for j in (0, 1)]); T = [(U * i / n, W * j) for i in range(n + 1) for j in (0, 1)]; F = [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)]
            else: V = np.array([o + v * i / n + u * j for i in range(n + 1) for j in (0, 1)]); T = [(U * j, W * i / n) for i in range(n + 1) for j in (0, 1)]; F = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)]
            k.island(V, T, F, dens, own=own)
    def ltube(k, r0, r1, h, n=10, y=0.0, top=True, dens=1.0, m=1):
        own = len(k.solids); a = np.linspace(0, 2 * PI, n + 1) + PI / n; C, S = np.cos(a), np.sin(a); R = max(r0, r1); A, t = k.stack[-1]; pl = []
        for i in range(n):
            b = (a[i] + a[i + 1]) / 2; N = np.array([math.sin(b) * h, r0 - r1, math.cos(b) * h]); N /= np.linalg.norm(N); p = k.out([math.sin(a[i]) * r0, y, math.cos(a[i]) * r0]); pl.append((A @ N, float((A @ N) @ p)))
        up = A[:, 1]; pl += [(up, float(up @ k.out([0, y + h, 0]))), (-up, float(-up @ k.out([0, y, 0])))]; k.solids.append(pl); half = max(2, n // 2)
        for q in range(0, n, half):
            e = min(n, q + half); V, T, F = [], [], []; w = 2 * R * math.sin(PI / n)
            for i in range(q, e + 1):
                for j in range(m + 1): r = r0 + (r1 - r0) * j / m; V.append((S[i] * r, y + h * j / m, C[i] * r)); T.append(((i - q) * w, math.hypot(h, r0 - r1) * j / m))
            for i in range(e - q):
                for j in range(m): s = i * (m + 1) + j; F.append((s, s + m + 1, s + m + 2, s + 1))
            k.island(V, T, F, dens, own=own)
        if top and r1 > 0.004: k.island([(S[i] * r1, y + h, C[i] * r1) for i in range(n)], [(S[i] * r1, -C[i] * r1) for i in range(n)], [tuple(range(n))], dens, own=own)
    def ldome(k, r, h, n=12, m=4, y=0.0, dens=1.0):
        n += n % 2
        own = len(k.solids); k.solids.append([(np.array([0., 1, 0]), -1e9)]); a = np.linspace(0, 2 * PI, n + 1); half = n // 2
        for q in range(0, n, half):
            V, T, F = [], [], []
            for i in range(q, q + half + 1):
                for j in range(m + 1): e = PI / 2 * j / m; V.append((math.sin(a[i]) * math.cos(e) * r, y + math.sin(e) * h, math.cos(a[i]) * math.cos(e) * r)); T.append(((i - q - half / 2) * 2 * PI * r / n * (0.30 + 0.70 * math.cos(e)), (r + h) / 2 * e))
            for i in range(half):
                for j in range(m): s = i * (m + 1) + j; F.append((s, s + m + 1, s + m + 2, s + 1))
            k.island(V, T, F, dens, own=own)
    def ltri(k, a, b, c, dens=1.0):
        a, b, c = (np.array(q, float) for q in (a, b, c)); u = (b - a) / np.linalg.norm(b - a); n = np.cross(b - a, c - a); v = np.cross(n / np.linalg.norm(n), u); k.island([a, b, c], [(0, 0), ((b - a) @ u, 0), ((c - a) @ u, (c - a) @ v)], [(0, 1, 2)], dens)

    # -- masonry ------------------------------------------------------------------------------------
    def lay(k, w, h, col, style='rubble', y0=0.0, half=None):
        """Lays courses of stones on a wall seen from +z, its face at z = 0. half(y): half the width at that height, for gables."""
        A = style == 'ashlar'; P, S = [], []; y = y0
        while y < y0 + h - 0.02:
            c = min(rnd.uniform(0.15, 0.17) if A else rnd.uniform(0.085, 0.17), y0 + h - y); c = y0 + h - y if y0 + h - y - c < 0.05 else c; W = w / 2 if half is None else half(y + c / 2); x = -W
            while x < W - 0.01:
                s = rnd.uniform(0.22, 0.36) if A else rnd.uniform(0.10, 0.30); s = W - x if W - x - s < 0.07 else s; P.append((x + s / 2, y + 0.004, -0.045 + rnd.uniform(-0.004, 0.006 if A else 0.018))); S.append((s - 0.012, c - 0.011, 0.10)); x += s
            y += c
        if not P: return
        P, S = np.array(P), np.array(S); base = rgb(col); warm = np.where(rnd.random((len(P), 1)) < 0.25, [[1.12, 1.0, 0.80]], np.where(rnd.random((len(P), 1)) < 0.2, [[0.86, 0.93, 1.02]], [[1, 1, 1]])); pick = rnd.integers(0, len(k.ashlar if A else k.stones), len(P))
        for i, t in enumerate(k.ashlar if A else k.stones):
            m = pick == i
            if m.any(): k.put(t, 'stone', base * warm[m], P[m], rots(np.zeros(m.sum()), np.zeros(m.sum()), rnd.normal(0, 0.004 if A else 0.03, m.sum())), S[m], vary=0.10 if A else 0.17)
        if half is None: k.put(rbox(w - 0.01, h, 0.05, 0.003, 0.5), 'plaster', base * 0.55, (0, y0, -0.045))
    def quoins(k, w, h, d, col, s=0.15, y=0.0):
        n = max(1, round(h / 0.17)); c = h / n
        for a in (-1, 1):
            for b in (-1, 1):
                for i in range(n): u, v = (s * 1.5, s) if (i + (a * b > 0)) % 2 else (s, s * 1.5); k.put(rbox(u, c - 0.012, v, 0.016, 0.3, 0.004), 'stone', col, (a * (w / 2 - u / 2 + 0.022), y + i * c + 0.005, b * (d / 2 - v / 2 + 0.022)), vary=0.12)
    def four(k, w, h, d, f, y=0.0):
        for ry, a, b in ((0, w, d), (PI / 2, d, w), (PI, w, d), (-PI / 2, d, w)):
            with k.at(0, y, 0, ry):
                with k.at(0, 0, b / 2): f(a, h, ry)
    def walls(k, x, y, z, w, h, d, style, col, low=True, quoin=None, chips=0):
        with k.at(x, y, z):
            if low: k.lbox(w + 0.01, h, d + 0.01, skip='-y')
            if style in ('rubble', 'ashlar'):
                k.four(w, h, d, lambda a, b, r: k.lay(a, b, col, style)); k.put(rbox(w - 0.02, h, d - 0.02, 0.01, 0.6), 'stone', rgb(col) * 0.7)
                if quoin is not None: k.quoins(w, h, d, quoin)
            elif style == 'plaster':
                k.put(rbox(w, h, d, 0.025, 0.07, 0.007, 3.2), 'plaster', col, vary=0.03)
                for i in range(chips):
                    a, b = [(0, w), (PI / 2, d)][i % 2]
                    with k.at(0, 0, 0, a):
                        cx, cy, r = rnd.uniform(-0.36, 0.36) * b, (rnd.uniform(0.02, 0.35) if rnd.random() < 0.6 else rnd.uniform(0.6, 0.9)) * h, rnd.uniform(0.09, 0.20); n = int(r * 70)
                        for _ in range(n):
                            u, v = rnd.normal(0, r * 0.5, 2) * (1.3, 0.8)
                            if abs(cx + u) < b / 2 - 0.08 and 0.03 < cy + v < h - 0.08: k.put(k.stones[rnd.integers(6)], 'stone', '#b09a7c', (cx + u, cy + v, (d if i % 2 == 0 else w) / 2 - 0.028), None, (rnd.uniform(0.09, 0.15), rnd.uniform(0.05, 0.08), 0.07), vary=0.2)
            elif style in ('planks', 'siding'): k.four(w, h, d, lambda a, b, r: k.boards(a, b, col, style == 'planks')); k.put(rbox(w - 0.03, h, d - 0.03, 0.01, 0.6), 'dark', '#2a1c12')
            elif style == 'logs':
                n = max(2, round(h / 0.15)); c = h / n
                for i in range(n):
                    for s in (-1, 1): k.log((-w / 2 - 0.09, i * c + c / 2, s * (d / 2 - c * 0.42)), (w / 2 + 0.09, i * c + c / 2, s * (d / 2 - c * 0.42)), c * 0.52, col); k.log((s * (w / 2 - c * 0.42), i * c + c / 2 + c * 0.12, -d / 2 - 0.09), (s * (w / 2 - c * 0.42), i * c + c / 2 + c * 0.12, d / 2 + 0.09), c * 0.52, col)
                if low:
                    for a in (-1, 1):
                        for b in (-1, 1): k.lbox(0.20, h, 0.20, 0, a * (w / 2 + 0.005), b * (d / 2 + 0.005), skip='-y')
    def log(k, a, b, r, col, ends=True, low=0):
        a, b = np.array(a, float), np.array(b, float); D = b - a; l = np.linalg.norm(D); D /= l; X = D; Y = np.cross([0, 0, 1.0] if abs(D[2]) < 0.9 else [1.0, 0, 0], X); Y /= np.linalg.norm(Y); Z = np.cross(X, Y); R = np.stack([X, Y, Z], 1)
        t = tube(r, r * rnd.uniform(0.86, 0.97), l, 10, max(2, int(l / 0.25)), False); V = np.stack([t.V[:, 1], t.V[:, 0], t.V[:, 2]], 1); V = V + wobble(V + rnd.random(3) * 40, 5) * r * 0.10; k.put(Tpl(V, t.F[:, ::-1]), 'wood', col, a, R, vary=0.12)
        if ends:
            for e, s in ((0, -1), (l, 1)):
                rr = r * 0.95; c = tube(rr, rr, 0.012, 10, 1, True); V = np.stack([c.V[:, 1] + e - 0.006, c.V[:, 0], c.V[:, 2]], 1); k.put(Tpl(V, c.F[:, ::-1]), 'wood', '#d9b483', a, R, vary=0.08, uvs=4)
                for q in (0.35, 0.65): c = tube(rr * q, rr * q, 0.004, 10, 1, False); V = np.stack([c.V[:, 1] + e + (0.006 if s > 0 else -0.010), c.V[:, 0], c.V[:, 2]], 1); k.put(Tpl(V, c.F[:, ::-1]), 'wood', '#a57c4e', a, R)
        if low:
            A, t0 = k.stack[-1]; k.stack.append((A @ np.stack([-Y, X, Z], 1), A @ a + t0)); k.ltube(r * 1.02, r * 0.96, l, low, top=True); k.stack.pop()
    def boards(k, w, h, col, up=True, bat=False, half=None, step=None):
        """Planks on a wall face at z = 0, standing or lying."""
        s = 0.0; W = w if up else h; P, S = [], []
        while s < W - 0.01:
            c = (step or 0.125) * rnd.uniform(0.75, 1.25); c = W - s if W - s - c < 0.05 else c; m = s + c / 2; L = h if up else w; o = 0.0
            if half is not None: L = half(m) if up else 2 * half(m)
            if L > 0.03: P.append((m - w / 2 if up else 0, (L / 2) if up else m, -0.012 + rnd.uniform(0, 0.010))); S.append((L * (1 if half else rnd.uniform(0.985, 1.0)), c - 0.009, 0.028))
            s += c
        for p, q in zip(P, S): t = rbox(q[0], q[1], q[2], 0.006, 0.12, 0.0035, 5); k.put(Tpl(t.V - [0, q[1] / 2, 0], t.F), 'wood', col, p, rot(0, 0, (PI / 2 if up else 0) + rnd.normal(0, 0.004)) @ rot(0, 0 if up else 0.06, 0), vary=0.16)
    def beam(k, a, b, t=0.07, u=None, col='#4a3322', low=False, mat='wood', out=(0, 0, 1), noise=0.004, bev=0.011):
        """A squared timber from a to b, t thick, u deep towards out."""
        a, b = np.array(a, float), np.array(b, float); D = b - a; l = np.linalg.norm(D); X = D / l; O = np.array(out, float); O = O - X * (O @ X)
        if np.linalg.norm(O) < 1e-3: O = np.cross(X, [0, 1.0, 0.1])
        O /= np.linalg.norm(O); Y = np.cross(O, X); R = np.stack([X, Y, O], 1); u = u or t; q = rbox(l, t, u, bev, 0.10, noise, 6); k.put(Tpl(q.V - [0, t / 2, 0], q.F), mat, col, (a + b) / 2, R, vary=0.12)
        if low:
            A, t0 = k.stack[-1]; k.stack.append((A @ R, A @ ((a + b) / 2) + t0)); k.lbox(l, t * 1.02, u * 1.02, -t / 2 * 1.02); k.stack.pop()
    def pegs(k, pts, r=0.011, z=0.0): k.put(tube(r, r * 0.8, 0.014, 6, 1), 'wood', '#8a6a48', np.asarray(pts, float) + [0, 0, z], rot(0, PI / 2, 0))
    def framing(k, w, h, col, ry=0, bays=None, brace=True, t=0.068):
        """Half-timbering on a face at z = 0."""
        n = bays or max(2, round(w / 0.44)); z = 0.008; put = lambda a, b, q=t: k.beam((a[0], a[1], z), (b[0], b[1], z), q, 0.05, col); xs = [-w / 2 + 0.03 + i * (w - 0.06) / n for i in range(n + 1)]
        for x in xs: put((x, 0.03), (x, h - 0.02))
        put((-w / 2, 0.035), (w / 2, 0.035), 0.08); put((-w / 2, h - 0.035), (w / 2, h - 0.035), 0.08); m = h * 0.50
        for a, b in zip(xs, xs[1:]): put((a + 0.02, m), (b - 0.02, m), 0.05)
        if brace:
            for a, b, s in ((xs[0], xs[1], 1), (xs[-1], xs[-2], -1)): put((a + s * 0.03, m - 0.03), (b - s * 0.03, 0.08), 0.055); put((a + s * 0.03, m + 0.03), (b - s * 0.03, h - 0.08), 0.055)
        k.pegs([(x, y, 0.034) for x in xs for y in (0.035, m, h - 0.035)])

    # -- roofs --------------------------------------------------------------------------------------
    def cover(k, style, W, L, col, half=None, sag=0.0):
        """Covers a slope: x along the ridge, y out of the roof, z down from the ridge."""
        f = half or (lambda z: W); base = rgb(col); lift = lambda x, z: -sag * (1 - (np.asarray(x) / W) ** 2) if sag else np.zeros_like(np.asarray(x, float))
        if style == 'clay':
            P, Q = [], []; step = 0.175; z = L - 0.235; n = round(2 * W / 0.118)
            while z > -0.10:
                for x in (np.arange(n) + 0.5) / n * 2 * W - W:
                    if abs(x) < f(z + 0.12) - 0.02: P.append((x, 0.028, z)); Q.append(x)
                z -= step
            P = np.array(P); P[:, 1] += lift(P[:, 0], P[:, 2]); m = len(P); P += rnd.normal(0, 1, (m, 3)) * [0.003, 0.002, 0.007]; tone = np.ones((m, 3)); r = rnd.random(m); tone[r < 0.18] = [0.72, 0.62, 0.58]; tone[r > 0.84] = [1.24, 1.12, 0.92]; tone[(r > 0.70) & (r < 0.76)] = [0.72, 0.86, 0.60]
            q = rbox(2 * W - 0.02, 0.03, L - 0.03, 0.005, 0.3); half is None and k.put(Tpl(q.V + [0, 0.006 - sag * 0.8, L / 2], q.F), 'clay', base * 0.42); k.put(k.claytile, 'clay', base * tone, P, rots(rnd.normal(0, 0.02, m), np.full(m, 0.055) + rnd.normal(0, 0.012, m), rnd.normal(0, 0.03, m)), vary=0.13)
        elif style in ('shingle', 'slate'):
            z = L - 0.25; P, S = [], []; step = 0.125
            while z > -0.12:
                w = f(z + 0.15); x = -w
                while x < w - 0.01: s = rnd.uniform(0.075, 0.15); s = w - x if w - x - s < 0.05 else s; P.append((x + s / 2, 0.012, z + 0.125 + rnd.normal(0, 0.008))); S.append((s - 0.007, 0.018, 0.255)); x += s
                z -= step
            P, S = np.array(P), np.array(S); P[:, 1] += lift(P[:, 0], P[:, 2]); m = len(P); T = rbox(1, 1, 1, 0.12, 0.4, 0.02, 3); r = rnd.random((m, 1)); tone = np.where(r < 0.15, 0.62, np.where(r > 0.88, 1.35, 1.0)); k.put(T, 'wood' if style == 'shingle' else 'stone', base * tone, P, rots(np.zeros(m) + rnd.normal(0, 0.02, m), np.full(m, 0.085) + rnd.normal(0, 0.02, m), rnd.normal(0, 0.02, m)), S, vary=0.16)
        elif style == 'thatch':
            P = []; z = L - 0.42
            while z > -0.34: w = f(z + 0.3); n = max(2, int(2 * w / 0.034)); xs = np.linspace(-w, w, n) + rnd.normal(0, 0.01, n); P.append(np.stack([xs, 0.045 + 0.035 * rnd.random(n), z + rnd.normal(0, 0.022, n)], 1)); z -= 0.105
            P = np.concatenate(P); P[:, 1] += lift(P[:, 0], P[:, 2]); m = len(P); r = rnd.random((m, 1)); tone = np.where(r < 0.2, 0.80, np.where(r > 0.85, 1.18, 1.0)); k.put(k.bundle, 'straw', base * tone, P, rots(rnd.normal(0, 0.05, m), np.full(m, 0.10) + rnd.normal(0, 0.03, m), rnd.normal(0, 0.2, m)), (1.05, 1.2, 0.44), vary=0.16)
            q = rbox(2 * W - 0.05, 0.085, L - 0.03, 0.03, 0.15, 0.008); k.put(Tpl(q.V + [0, -0.012 - (sag * 0.8), L / 2], q.F), 'straw', base * 0.72)
        elif style == 'felt':
            V, F = grid(np.linspace(-W, W, 60), np.linspace(0, L, 40), lambda x, z: np.stack([x * (np.array([f(q) for q in z]) / W), 0.035 + 0.012 * np.sin(x * 9 + np.sin(z * 5) * 2) * np.sin(z * 7 + 1) + 0.010 * np.sin(x * 23 + z * 4), z], 1)); k.put(Tpl(V, F[:, ::-1]), 'felt', col, vary=0.02)
            for i in range(1, max(2, round(L / 0.42))): z = i * 0.42; w = f(z); k.put(swept([(x, 0.062, z + 0.02 * math.sin(x * 9)) for x in np.linspace(-w, w, 24)], 0.011), 'rope', '#a88a5a')
            for x in np.arange(-W + 0.25, W, 0.5): k.put(swept([(x + 0.012 * math.sin(z * 14), 0.060 + 0.006 * math.sin(z * 9), z) for z in np.linspace(0, L, 16) if abs(x) < f(z)] or [(x, 0, 0), (x, 0, 0.01)], 0.010), 'rope', '#a88a5a')
        elif style == 'planks':
            with k.at(0, 0.03, L / 2, 0, -PI / 2):
                with k.at(0, -L / 2, 0): k.boards(2 * W, L, col, True, step=0.15)
        if style in ('clay', 'shingle', 'slate', 'planks') and half is None: q = rbox(2 * W - 0.01, 0.035, L - 0.02, 0.005, 0.3); k.put(Tpl(q.V + [0, -0.018 - sag * 0.8, L / 2], q.F), 'wood', '#5a4430')
    TH = dict(clay=0.085, shingle=0.06, slate=0.06, thatch=0.15, felt=0.06, planks=0.055)
    def gable(k, x, y, z, w, d, h, style, col, turn=0.0, over=0.14, trim='#4a3322', gend=None, sag=0.0, end=0.12, board=True):
        """A saddle roof. gend(kit, half): dresses the gable end, its face at z = 0, half(y) = half width there."""
        a = math.atan2(h, d / 2); L = math.hypot(h, d / 2) + over; W = w / 2 + end; th = k.TH[style]; ca, sa = math.cos(a), math.sin(a)
        with k.at(x, y, z, turn):
            for s in (1, -1):
                R = np.array([[s, 0, 0], [0, ca, s * sa], [0, -sa, s * ca]], float).T; R = np.stack([[s, 0, 0], [0, ca, s * sa], [0, -sa, s * ca]], 1).astype(float)
                with k.at(0, h, 0, R=R):
                    k.cover(style, W, L, col, sag=sag); k.lbox(W * 2 + 0.05, th + 0.03, L, -0.045, 0, L / 2, skip='-z')
                    if board:
                        for e in (-1, 1): k.beam((e * (W + 0.012), th * 0.45, -0.02), (e * (W + 0.012), th * 0.45, L + 0.01), th + 0.055, 0.035, trim, out=(1, 0, 0))
                    n = max(3, round(w / 0.34))
                    for i in range(n): u = (i + 0.5) / n * w - w / 2; k.beam((u, -0.055, L - 0.34), (u, -0.055, L - 0.02), 0.05, 0.045, trim, out=(0, 1, 0))
            if style == 'clay': m = round(W * 2 / 0.21); k.put(Tpl(np.stack([k.claytile.V[:, 2] - 0.12, k.claytile.V[:, 1] * 1.35, k.claytile.V[:, 0] * 1.35], 1), k.claytile.F[:, ::-1]), 'clay', rgb(col) * 0.92, [((i + 0.5) / m * 2 * W - W, h + 0.062, 0) for i in range(m)], vary=0.18); k.lbox(W * 2, 0.10, 0.15, h + 0.03, skip='-y')
            elif style == 'thatch':
                m = int(W * 2 / 0.03); P = np.stack([np.linspace(-W, W, m), np.full(m, h + 0.155), np.full(m, -0.16)], 1)
                for s in (1, -1): R = rots(np.full(m, 0 if s > 0 else PI) + rnd.normal(0, 0.05, m), np.full(m, 0.50) + rnd.normal(0, 0.05, m), rnd.normal(0, 0.2, m)); k.put(k.bundle, 'straw', rgb(col) * 0.86, P * [1, 1, s * 0.4], R, (1.05, 1.3, 0.36), vary=0.18)
                zz = [(-W + 0.05 + i * 0.13, h + 0.105 - 0.055 * (i % 2), 0.12 + 0.12 * (i % 2)) for i in range(int((2 * W - 0.05) / 0.13) + 1)]
                for s in (1, -1): k.put(swept([p for q, r in zip(zz, zz[1:]) for p in [(q[0], q[1], s * q[2]), ((q[0] + r[0]) / 2, (q[1] + r[1]) / 2, s * (q[2] + r[2]) / 2)]], 0.011), 'wood', '#8a6a3c'); k.put(swept([(u, h + 0.035, s * 0.25) for u in np.linspace(-W, W, 12)], 0.012), 'wood', '#8a6a3c'); k.put(swept([(u, h + 0.115, s * 0.115) for u in np.linspace(-W, W, 12)], 0.012), 'wood', '#8a6a3c')
                k.lbox(W * 2 + 0.02, 0.09, 0.30, h + 0.07, skip='-y')
            else: k.beam((-W - 0.03, h + th + 0.005, 0), (W + 0.03, h + th + 0.005, 0), 0.075, 0.09, trim, out=(0, 0, 1)); k.lbox(W * 2 + 0.06, 0.08, 0.10, h + th - 0.03, skip='-y')
            H = lambda q: max(0.0, (1 - q / h) * d / 2)
            for s in (1, -1):
                with k.at(s * w / 2, 0, 0, s * PI / 2):
                    k.ltri((-d / 2, 0, 0.004), (d / 2, 0, 0.004), (0, h, 0.004))
                    if gend: gend(k, H, d, h)
    def hip(k, x, y, z, w, d, h, style, col, over=0.16, trim='#4a3322', knob=True):
        """A roof that rises to a point."""
        W, D = w / 2 + over, d / 2 + over; drop = 0.05
        with k.at(x, y, z):
            for ry, a, b in ((0, W, D), (PI / 2, D, W), (PI, W, D), (-PI / 2, D, W)):
                q = math.atan2(h, b); L = math.hypot(h, b)
                with k.at(0, h, 0, ry):
                    with k.at(0, 0, 0, 0, q): k.cover(style, a, L, col, half=lambda z, a=a, L=L: max(0.0, a * min(1, z / L)))
                    k.ltri((-a - 0.03, -h - drop + 0.05, b + 0.03), (a + 0.03, -h - drop + 0.05, b + 0.03), (0, 0.09, 0))
            for a in (-1, 1):
                for b in (-1, 1):
                    e = np.array([a * W, 0.0, b * D]); t = np.array([0, h, 0.0]); n = max(3, int(np.linalg.norm(e - t) / 0.17))
                    if style == 'clay':
                        dn = (e - t) / np.linalg.norm(e - t); X = np.cross([0, 1.0, 0], dn); X /= np.linalg.norm(X); R = np.stack([X, np.cross(dn, X), dn], 1); k.put(k.claytile, 'clay', rgb(col) * 0.9, [t + (e - t) * (i / n) + [0, 0.045, 0] for i in range(n)], R, (1.25, 1.25, 1), vary=0.16)
                    else: k.beam(t + [0, 0.05, 0], e + [0, 0.05, 0], 0.06, 0.05, trim, out=(0, 1, 0))
            k.solids.append([]); k.solids.pop(); k.put(rbox(2 * W - 0.05, 0.05, 2 * D - 0.05, 0.01, 0.4), 'wood', trim, (0, -0.045, 0)); k.lbox(2 * W, 0.07, 2 * D, -0.055, skip='+y')
            if knob: k.put(ball(0.05, 0.05, full=True), 'gold', '#d8a94a', (0, h + 0.14, 0)); k.put(tube(0.03, 0.004, 0.24, 8, 1), 'gold', '#d8a94a', (0, h + 0.12, 0)); k.ltube(0.045, 0.004, 0.28, 5, h + 0.05, False)
    def spire(k, x, y, z, r, h, style, col, over=0.14, knob=True):
        """A round pointed roof."""
        R = r + over; L = math.hypot(h, R); q = math.atan2(h, R); n = 14
        with k.at(x, y, z):
            for i in range(n):
                with k.at(0, h, 0, i / n * 2 * PI):
                    with k.at(0, 0, 0, 0, q): k.cover(style, R * math.tan(PI / n), L, col, half=lambda z: max(0.0, R * math.tan(PI / n) * min(1, z / L) + 0.012))
            k.put(tube(R * 0.99, 0.01, h * 0.99, 24, 3), 'wood', '#4a3626'); k.ltube(R + 0.03, 0.02, h + 0.06, 14, -0.02, False, m=2)
            if knob: k.put(ball(0.05, 0.05, full=True), 'gold', '#d8a94a', (0, h + 0.10, 0)); k.put(tube(0.028, 0.004, 0.24, 8, 1), 'gold', '#d8a94a', (0, h + 0.08, 0)); k.ltube(0.045, 0.004, 0.30, 5, h, False)
    def dome(k, x, y, z, r, h, col, tiles=True):
        with k.at(x, y, z):
            k.put(ball(r * 0.97, h * 0.97, 28, 12), 'plaster', '#d8c8a4'); k.ldome(r + 0.03, h + 0.04, 14, 5)
            if tiles:
                m = 11
                for j in range(m):
                    e = PI / 2 * (j + 0.2) / m; c = r * math.cos(e); n = max(5, int(2 * PI * c / 0.095)); a = (np.arange(n) + 0.5 * (j % 2)) / n * 2 * PI; tone = np.ones((n, 3)); q = rnd.random(n); tone[q < 0.2] = [0.72, 0.64, 0.60]; tone[q > 0.85] = [1.22, 1.1, 0.95]
                    tilt = np.full(n, math.atan2(math.cos(e) * h, math.sin(e) * r + 1e-6)); k.put(rbox(0.09, 0.016, PI / 2 * (r + h) / 2 / m * 1.5, 0.007, 0.1), 'clay', rgb(col) * tone, np.stack([np.sin(a) * c, np.full(n, math.sin(e) * h), np.cos(a) * c], 1), rots(a, tilt - 0.08, np.zeros(n)), vary=0.14)
            k.put(ball(0.045, 0.045, full=True), 'gold', '#d8a94a', (0, h + 0.09, 0)); k.put(tube(0.03, 0.004, 0.28, 8, 1), 'gold', '#d8a94a', (0, h + 0.03, 0)); k.ltube(0.045, 0.004, 0.32, 5, h, False)

    # -- openings (all within a hand's breadth of the wall, so they are baked onto it) ----------------
    def window(k, x, y, z, ry=0, w=0.17, h=0.26, trim='#4a3322', shut=None, arch=None, pot=False, lattice=True, box=False):
        with k.at(x, y, z, ry):
            k.put(rbox(w, h, 0.02, 0.002, 0.3), 'glow', '#ffb155', (0, 0, 0.002)); r = w / 2
            if lattice:
                for i in range(1, 3): k.put(rbox(0.008, h, 0.012, 0.002, 0.3), 'iron', '#2a2622', (-r + w * i / 3, 0, 0.014))
                for i in range(1, 4): k.put(rbox(w, 0.008, 0.012, 0.002, 0.3), 'iron', '#2a2622', (0, h * i / 4, 0.014))
            if arch:
                k.put(tube(r, r, 0.02, 16, 1), 'glow', '#ffb155', (0, h, -0.008), rot(0, PI / 2, 0)); n = 7
                for i in range(n): a = (i + 0.5) / n * PI - PI / 2; k.put(rbox(0.075, 0.085, 0.07, 0.008, 0.2, 0.002), 'stone', arch, (math.sin(a) * (r + 0.005), h + math.cos(a) * (r + 0.005), 0.018), rot(0, 0, -a), vary=0.10)
                for s in (-1, 1):
                    for i in range(3): k.put(rbox(0.07 if i % 2 else 0.095, h / 3 - 0.008, 0.07, 0.008, 0.2, 0.002), 'stone', arch, (s * (r + 0.036), h * i / 3, 0.018), vary=0.10)
                k.put(rbox(w + 0.22, 0.045, 0.10, 0.010, 0.2, 0.002), 'stone', arch, (0, -0.045, 0.03))
            else:
                k.beam((-r - 0.05, h + 0.022, 0.02), (r + 0.05, h + 0.022, 0.02), 0.045, 0.06, trim); k.beam((-r - 0.06, -0.02, 0.03), (r + 0.06, -0.02, 0.03), 0.04, 0.09, trim)
                for s in (-1, 1): k.beam((s * (r + 0.014), 0, 0.018), (s * (r + 0.014), h, 0.018), 0.032, 0.05, trim)
            if shut:
                H = h + (r * 0.6 if arch else 0)
                for s in (-1, 1):
                    with k.at(s * (w * 0.80 + 0.045), 0, 0.030, s * 0.10):
                        for i in range(3): k.put(rbox(w * 0.52 / 3 - 0.003, H, 0.018, 0.004, 0.1, 0.001), 'paint', shut, ((i - 1) * w * 0.52 / 3, 0, 0), vary=0.12)
                        for v in (0.2, 0.8): k.put(rbox(w * 0.5, 0.02, 0.012, 0.003, 0.2), 'paint', rgb(shut) * 0.8, (0, H * v - 0.01, 0.014))
            if pot:
                k.put(rbox(w + 0.14, 0.075, 0.075, 0.01, 0.1, 0.002), 'wood', '#8a6440', (0, -0.11, 0.055)); k.lbox(w + 0.14, 0.08, 0.10, -0.115, 0, 0.055, skip='-z'); X = k.out([0, -0.045, 0.06]); A = k.stack[-1][0][:, 0]
                for e in (-0.35, 0, 0.35): p = X + A * e * (w + 0.1); k.green.append(['tuft', *p, 6 if e else 0, 0.17, 0.15, '#ffffff', float(rnd.random() * 3)])
    def door(k, x, y, z, ry=0, w=0.32, h=0.60, arch=None, trim='#4a3322', col='#7a5232', double=False, steps=0, lantern=False):
        with k.at(x, y, z, ry):
            r = w / 2; n = max(3, round(w / 0.075)); H = lambda u: h + (math.sqrt(max(0, r * r - u * u)) if arch else 0)
            for i in range(n): u = (i + 0.5) / n * w - r; L = H(u) - 0.005; k.put(Tpl((lambda t: t.V @ rot(0, 0, PI / 2).T)(rbox(L, w / n - 0.006, 0.024, 0.005, 0.12, 0.002)) + [w / n / 2, L / 2, 0], rbox(L, w / n - 0.006, 0.024, 0.005, 0.12, 0.002).F), 'wood', col, (u, 0, 0.010), vary=0.14)
            for v in (0.16, 0.62):
                k.put(rbox(w * 0.94, 0.03, 0.012, 0.004, 0.2), 'iron', '#35302c', (0, h * v, 0.026)); k.put(ball(0.008, 0.006, 6, 2), 'iron', '#4a443e', [((i - 2.5) / 6 * w, h * v + 0.015, 0.032) for i in range(6)], rot(0, PI / 2, 0))
            if double: k.put(rbox(0.012, h + r * 0.9 if arch else h, 0.02, 0.002, 0.3), 'dark', '#1a120c', (0, 0, 0.018))
            t = tube(0.020, 0.020, 0.006, 10, 1, False); k.put(t, 'gold', '#c99a45', (r * (0.12 if double else 0.62), h * 0.44, 0.034), rot(0, PI / 2, 0))
            if arch:
                m = max(7, round(PI * r / 0.085)) | 1
                for i in range(m): a = (i + 0.5) / m * PI - PI / 2; big = 1.25 if i == m // 2 else 1; k.put(rbox(PI * (r + 0.05) / m - 0.006, 0.115 * big, 0.085 * big, 0.010, 0.2, 0.002), 'stone', arch, (math.sin(a) * (r + 0.002), h + math.cos(a) * (r + 0.002), 0.022), rot(0, 0, -a), vary=0.10)
                q = max(2, round(h / 0.15))
                for s in (-1, 1):
                    for i in range(q): k.put(rbox(0.10 if i % 2 else 0.135, h / q - 0.008, 0.085, 0.010, 0.2, 0.002), 'stone', arch, (s * (r + 0.056), h * i / q, 0.022), vary=0.10)
            else:
                for s in (-1, 1): k.beam((s * (r + 0.03), 0, 0.022), (s * (r + 0.03), h + 0.02, 0.022), 0.065, 0.075, trim)
                k.beam((-r - 0.11, h + 0.045, 0.026), (r + 0.11, h + 0.045, 0.026), 0.085, 0.09, trim)
            for i in range(steps): k.block(0, -0.02 - i * 0.075, 0.13 + i * 0.11, w + 0.22 + i * 0.12, 0.085, 0.22, '#b7ae9e')
            if lantern: k.lantern(r + 0.17, h * 0.86, 0.05)
    def lantern(k, x, y, z):
        with k.at(x, y, z): k.put(rbox(0.012, 0.012, 0.12, 0.002, 0.2), 'iron', '#2a2622', (0, 0.10, -0.02)); k.put(tube(0.028, 0.034, 0.065, 6, 1), 'glow', '#ffb155', (0, 0.0, 0.03)); k.put(tube(0.045, 0.006, 0.04, 6, 1), 'iron', '#2a2622', (0, 0.065, 0.03)); k.put(tube(0.036, 0.036, 0.01, 6, 1), 'iron', '#2a2622', (0, -0.008, 0.03)); k.ltube(0.036, 0.036, 0.11, 5, 0.0, True)
    def banner(k, x, y, z, ry=0, w=0.22, h=0.5, sign=True):
        with k.at(x, y, z, ry):
            V, F = grid(np.linspace(-w / 2, w / 2, 14), np.linspace(0, h, 16), lambda u, v: np.stack([u, v - np.where(v < 0.02, 0.035 * np.abs(np.sin(u / w * PI * 3)), 0), 0.012 + 0.006 * np.sin(u * 40 + v * 3)], 1)); k.put(Tpl(V, F), 'cloth', '#d8d8d8', team=1, vary=0.02)
            for s in (-1, 1): k.put(rbox(0.014, h, 0.012, 0.003, 0.2), 'gold', '#d8b45a', (s * (w / 2 - 0.012), 0, 0.018))
            if sign: k.put(tube(w * 0.20, w * 0.20, 0.008, 18, 1), 'cloth', '#f1e6c8', (0, h * 0.52, 0.018), rot(0, PI / 2, 0)); k.put(rbox(w * 0.17, w * 0.17, 0.008, 0.002, 0.1), 'gold', '#d8a94a', (0, h * 0.52 - w * 0.12, 0.026), rot(0, 0, PI / 4) )
            k.beam((-w * 0.62, h + 0.012, 0.02), (w * 0.62, h + 0.012, 0.02), 0.026, 0.026, '#8a6a48')
    def flag(k, x, y, z, h=1.1, s=0.42):
        with k.at(x, y, z):
            k.put(tube(0.024, 0.016, h, 10, 4), 'wood', '#8a6a48'); k.put(ball(0.036, 0.036, 10, 6, True), 'gold', '#d8a94a', (0, h + 0.03, 0)); k.ltube(0.026, 0.020, h + 0.06, 5, 0, False); H = s * 0.62; y0 = h - s * 0.68; n = 6
            V, F = grid(np.linspace(0, s, 24), np.linspace(0, H, 12), lambda u, v: np.stack([u + 0.02, y0 + v, np.zeros_like(u)], 1))
            for sg in (1, -1):
                k.put(Tpl(V + [0, 0, sg * 0.004], F if sg > 0 else F[:, ::-1]), 'cloth', '#d8d8d8', team=1, vary=0.02); k.put(rbox(s, 0.022, 0.004, 0.001, 0.2), 'gold', '#d8b45a', (s / 2 + 0.02, y0 + 0.02, sg * 0.007)); k.put(rbox(s, 0.022, 0.004, 0.001, 0.2), 'gold', '#d8b45a', (s / 2 + 0.02, y0 + H - 0.042, sg * 0.007)); k.put(tube(H * 0.24, H * 0.24, 0.004, 18, 1), 'cloth', '#f1e6c8', (s * 0.48 + 0.02, y0 + H / 2, sg * 0.004), rot(0, sg * PI / 2, 0))
                xs = [i / n for i in range(n + 1)] if sg > 0 else [1 - i / n for i in range(n + 1)]; k.island([(q * s + 0.02, y0 + j * H, sg * 0.012) for q in xs for j in (0, 1)], [(i * s / n, j * H) for i in range(n + 1) for j in (0, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(n)], 1, [q for q in xs for j in (0, 1)], keep=True)

    # -- things that stand about ----------------------------------------------------------------------
    def block(k, x, y, z, w, h, d, col, ry=0, mat='stone', b=0.014, low=True, skip='-y'):
        with k.at(x, y, z, ry): k.put(rbox(w, h, d, b, 0.12, 0.003), mat, col, vary=0.08); low and k.lbox(w, h, d, skip=skip)
    def slab(k, x, y, z, w, h, d, col, style='flags'):
        """Paved ground or trodden earth under a building."""
        with k.at(x, y, z):
            if style == 'flags':
                q = -w / 2
                while q < w / 2 - 0.01:
                    a = min(rnd.uniform(0.18, 0.34), w / 2 - q); a = w / 2 - q if w / 2 - q - a < 0.1 else a; r = -d / 2
                    while r < d / 2 - 0.01: b = min(rnd.uniform(0.16, 0.36), d / 2 - r); b = d / 2 - r if d / 2 - r - b < 0.1 else b; k.put(k.ashlar[rnd.integers(5)], 'stone', col, (q + a / 2, h - 0.055 + rnd.uniform(-0.006, 0.008), r + b / 2), rot(rnd.normal(0, 0.01)), (a - 0.012, 0.055, b - 0.012), vary=0.14); r += b
                    q += a
                k.put(rbox(w, h - 0.012, d, 0.01, 0.4), 'soil', '#8a7a60');
            else:
                V, F = grid(np.linspace(-w / 2 - 0.15, w / 2 + 0.15, 80), np.linspace(-d / 2 - 0.15, d / 2 + 0.15, 80), lambda u, v: np.stack([u, h - 0.012 + 0.012 * np.sin(u * 11 + np.sin(v * 7)) * np.sin(v * 9) + 0.008 * np.sin(u * 31 + v * 17), v], 1)); k.put(Tpl(V, F[:, ::-1]), 'soil', col); m = int(w * d * 9); k.put(k.stones[0], 'stone', '#9a9284', np.stack([rnd.uniform(-w / 2, w / 2, m), np.full(m, h - 0.025), rnd.uniform(-d / 2, d / 2, m)], 1), rots(rnd.random(m) * 6, np.zeros(m), np.zeros(m)), rnd.uniform(0.02, 0.055, (m, 3)), vary=0.2)
            if style == 'flags': k.lbox(w, h + 0.25, d, -0.25, skip='-y')
            else: k.patch(w, d, h)
    def patch(k, w, d, h, e=0.30):
        """Ground that frays out into the grass."""
        m = 5; us = [-w / 2 - 0.12, -w / 2 + e, 0, w / 2 - e, w / 2 + 0.12]; vs = [-d / 2 - 0.12, -d / 2 + e, 0, d / 2 - e, d / 2 + 0.12]; P = [(u, h, v) for u in us for v in vs]; k.island(P, [(p[0], -p[2]) for p in P], [(i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j) for i in range(m - 1) for j in range(m - 1)], keep=True, fade=[0.0 if i in (0, m - 1) or j in (0, m - 1) else 1.0 for i in range(m) for j in range(m)])
    def barrel(k, x, z, y=0.0, r=0.105, h=0.25, open=False):
        with k.at(x, y, z, rnd.random() * 6):
            n = 12; prof = lambda v: r * (0.80 + 0.20 * math.sin(PI * v))
            for i in range(n):
                a = i / n * 2 * PI; V, F = grid(np.linspace(-PI / n * 0.94, PI / n * 0.94, 4), np.linspace(0, 1, 7), lambda u, v: np.stack([np.sin(u) * np.array([prof(q) for q in v]), v * h, np.cos(u) * np.array([prof(q) for q in v])], 1)); k.put(Tpl(V, F), 'wood', '#9a6f45', (0, 0, 0), rot(a), vary=0.16)
            for v in (0.10, 0.30, 0.70, 0.90): k.put(tube(prof(v) + 0.004, prof(v + 0.05) + 0.004, 0.022, 20, 1, False), 'iron', '#4a4540', (0, v * h - 0.011, 0))
            k.put(tube(r * 0.80, r * 0.80, 0.01, 14, 1), 'dark' if open else 'wood', '#1c2a30' if open else '#a67c50', (0, h - 0.026, 0)); k.ltube(r * 0.86, r * 1.0, h / 2, 8, 0, False); k.ltube(r * 1.0, r * 0.84, h / 2, 8, h / 2)
    def crate(k, x, z, s=0.22, ry=0.4, y=0.0):
        with k.at(x, y, z, ry):
            k.put(rbox(s - 0.03, s - 0.02, s - 0.03, 0.004, 0.3), 'dark', '#3a2a1a', (0, 0.005, 0)); k.four(s - 0.02, s, s - 0.02, lambda a, b, r: k.boards(a, b, '#a8804f', False, step=0.06))
            for a in (-1, 1):
                for b in (-1, 1): k.beam((a * (s / 2 - 0.012), 0, b * (s / 2 - 0.012)), (a * (s / 2 - 0.012), s, b * (s / 2 - 0.012)), 0.032, 0.032, '#7d5834')
            with k.at(0, s - 0.004, 0, 0, -PI / 2):
                with k.at(0, -s / 2, 0): k.boards(s, s, '#b08a58', True, step=0.06)
            k.lbox(s + 0.008, s + 0.008, s + 0.008, skip='-y')
    def sack(k, x, z, r=0.11, y=0.0, col='#cbb283'):
        with k.at(x, y, z, rnd.random() * 6): t = ball(r, r * 1.7, 18, 12); V = t.V.copy(); q = V[:, 1] / (r * 1.7); s = np.where(q > 0.8, 0.55 + (1 - q) * 1.2, 1); V[:, 0] *= s * 1.08; V[:, 2] *= s; V += wobble(V + rnd.random(3) * 20, 16) * 0.012; k.put(Tpl(V, t.F), 'cloth', col, uvs=6); k.put(tube(r * 0.30, r * 0.42, 0.055, 10, 1), 'cloth', col, (0, r * 1.62, 0)); k.put(tube(r * 0.33, r * 0.33, 0.016, 10, 1, False), 'rope', '#8a6f45', (0, r * 1.62, 0)); k.ltube(r * 1.0, r * 0.95, r * 0.9, 7, 0, False); k.ltube(r * 0.95, r * 0.36, r * 1.0, 7, r * 0.9)
    def heap(k, x, z, r=0.3, h=0.4, y=0.0, col='#d2b064'):
        """Hay."""
        with k.at(x, y, z):
            n = int(r * r * 2600); a = rnd.random(n) * 2 * PI; e = np.arcsin(rnd.random(n) ** 0.8); P = np.stack([np.sin(a) * np.cos(e) * r * 0.9, np.sin(e) * h * 0.92, np.cos(a) * np.cos(e) * r * 0.9], 1); k.put(k.bundle, 'straw', col, P, rots(a + rnd.normal(0, 0.5, n), PI / 2 - e * 0.9 + rnd.normal(0, 0.25, n), rnd.normal(0, 0.5, n)), (1.0, 1.0, 0.20), vary=0.24); k.put(ball(r * 0.93, h * 0.93), 'straw', rgb(col) * 0.75); k.ldome(r, h, 10, 3)
    def logs(k, x, z, n=3, ry=0, l=0.8, r=0.075):
        with k.at(x, 0, z, ry):
            for q in range(n):
                for i in range(n - q): o = (i - (n - q - 1) / 2) * r * 2.02; y = r + q * r * 1.76; e = rnd.uniform(-0.05, 0.05); k.log((-l / 2 + e, y, o), (l / 2 + e, y, o), r * rnd.uniform(0.92, 1.02), '#8a6a4a', low=7)
    def chimney(k, x, y, z, h=0.6, col='#a39d92', w=0.22, style='rubble'):
        k.walls(x, y, z, w, h, w, style, col); k.block(x, y + h, z, w + 0.07, 0.055, w + 0.07, '#a9a194')
        with k.at(x, y + h + 0.05, z): k.put(tube(0.055, 0.045, 0.12, 12, 2), 'clay', '#a85c3c'); k.put(tube(0.036, 0.036, 0.01, 10, 1), 'dark', '#0c0a08', (0, 0.113, 0)); k.ltube(0.056, 0.048, 0.12, 7, 0)
        k.smoke.append([float(v) for v in k.out((x, y + h + 0.22, z))])
    def brazier(k, x, y, z, s=1.0):
        with k.at(x, y, z):
            for a in (0.3, 2.4, 4.5): k.beam((math.cos(a) * 0.10 * s, 0, math.sin(a) * 0.10 * s), (math.cos(a) * 0.05 * s, 0.24 * s, math.sin(a) * 0.05 * s), 0.02 * s, 0.02 * s, '#3a3532', mat='iron')
            k.put(tube(0.07 * s, 0.13 * s, 0.10 * s, 14, 2), 'iron', '#3f3a36', (0, 0.19 * s, 0)); k.put(tube(0.135 * s, 0.135 * s, 0.018 * s, 14, 1, False), 'iron', '#5a534c', (0, 0.275 * s, 0)); k.put(k.stones[1], 'glow', '#ff7a2a', [(rnd.uniform(-0.06, 0.06) * s, 0.265 * s, rnd.uniform(-0.06, 0.06) * s) for _ in range(9)], None, (0.05 * s, 0.04 * s, 0.05 * s)); k.ltube(0.09 * s, 0.065 * s, 0.2 * s, 6, 0, False); k.ltube(0.07 * s, 0.138 * s, 0.10 * s, 8, 0.19 * s)
            k.fire.append([*[float(v) for v in k.out((0, 0.32 * s, 0))], 0.5 * s])
    def fence(k, x0, z0, x1, z1, h=0.34, gap=0.42, col='#8a6a48'):
        l = math.hypot(x1 - x0, z1 - z0); n = max(1, round(l / gap)); f = lambda t, y: (x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t)
        for i in range(n + 1): a, b = f(i / n, -0.1), f(i / n, h + rnd.uniform(0, 0.05)); k.beam(a, np.array(b) + rnd.normal(0, 0.008, 3), 0.06, 0.06, col, True)
        for v in (0.40, 0.80): k.beam(f(-0.02, h * v + rnd.normal(0, 0.01)), f(1.02, h * v + rnd.normal(0, 0.01)), 0.045, 0.032, col, True, out=(-(z1 - z0), 0, x1 - x0))
    def rack(k, x, z, ry=0):
        with k.at(x, 0, z, ry):
            for e in (-0.27, 0.27): k.beam((e, 0, 0), (e, 0.40, 0), 0.048, 0.048, '#6b4d33', True)
            k.beam((-0.32, 0.34, 0), (0.32, 0.34, 0), 0.042, 0.05, '#6b4d33', True)
            for i in range(5):
                u = -0.20 + i * 0.10; a, b = np.array((u, 0.0, 0.09)), np.array((u + rnd.normal(0, 0.010), 0.62 + rnd.uniform(-0.03, 0.03), -0.01)); k.beam(a, b, 0.019, 0.019, '#a37c50', True, bev=0.007); R = rot(0, -math.atan2(0.10, 0.62)); k.put(tube(0.028, 0.002, 0.12, 4, 1), 'iron', '#b4bac2', b, R, (1, 1, 0.45))
                with k.at(*b, 0, -0.16): k.ltube(0.026, 0.003, 0.12, 4, 0, False)
    def cart(k, x, z, ry=0, load='hay'):
        with k.at(x, 0, z, ry):
            with k.at(0, 0.20, 0): k.put(rbox(0.68, 0.035, 0.38, 0.006, 0.2), 'wood', '#8a6540'); k.lbox(0.68, 0.18, 0.40)
            for v in (-0.19, 0.19):
                with k.at(0, 0.225, v, 0 if v > 0 else PI): k.boards(0.68, 0.15, '#8a6540', False, step=0.07)
            for v in (-0.245, 0.245):
                with k.at(-0.06, 0.19, v, 0, PI / 2):
                    k.put(tube(0.185, 0.185, 0.04, 22, 1, False), 'wood', '#6a4a2e', (0, -0.02, 0)); k.put(tube(0.150, 0.150, 0.04, 22, 1, False), 'wood', '#5a3e26', (0, -0.02, 0)); k.put(tube(0.187, 0.187, 0.030, 22, 1, False), 'iron', '#4a4540', (0, -0.015, 0)); k.put(tube(0.042, 0.042, 0.085, 12, 1), 'wood', '#5a3e26', (0, -0.042, 0))
                    for i in range(8): a = i * PI / 4; k.beam((math.cos(a) * 0.03, 0, math.sin(a) * 0.03), (math.cos(a) * 0.165, 0, math.sin(a) * 0.165), 0.022, 0.022, '#7d5a38')
                    k.put(tube(0.15, 0.15, 0.012, 16, 1), 'dark', '#241a12', (0, -0.006, 0)); k.ltube(0.188, 0.188, 0.05, 12, -0.025); k.island([(math.sin(i * PI / 6 + PI / 12) * 0.188, -0.025, -math.cos(i * PI / 6 + PI / 12) * 0.188) for i in range(12)], [(math.sin(i * PI / 6 + PI / 12) * 0.188, math.cos(i * PI / 6 + PI / 12) * 0.188) for i in range(12)], [tuple(range(12))])
            for v in (-0.13, 0.13): k.beam((0.30, 0.22, v), (0.90, 0.05, v * 0.9), 0.035, 0.035, '#8a6a45', True)
            if load == 'hay':
                with k.at(0, 0.30, 0): k.heap(0, 0, 0.24, 0.22)
            elif load == 'stone':
                for _ in range(16): k.put(k.stones[rnd.integers(6)], 'stone', '#b4ada0', (rnd.uniform(-0.24, 0.24), 0.28 + rnd.uniform(0, 0.08), rnd.uniform(-0.12, 0.12)), rot(rnd.random() * 6), (0.13, 0.10, 0.12), vary=0.15)
                with k.at(0, 0.36, 0): k.ldome(0.24, 0.10, 8, 2)
    def well(k, x, z, L):
        with k.at(x, 0, z):
            n = 13
            for j in range(3):
                a = (np.arange(n) + 0.5 * (j % 2)) / n * 2 * PI; k.put(k.stones[j], 'stone', L['stone'], np.stack([np.sin(a) * 0.215, np.full(n, j * 0.095), np.cos(a) * 0.215], 1), rots(a, np.zeros(n), np.zeros(n)), (0.105, 0.09, 0.10), vary=0.15)
            k.put(tube(0.20, 0.20, 0.20, 16, 1), 'dark', '#0e1518'); k.put(tube(0.265, 0.265, 0.035, 16, 1, False), 'stone', '#b7ae9e', (0, 0.275, 0)); k.ltube(0.262, 0.258, 0.31, 10, 0)
            for s in (-1, 1): k.beam((s * 0.235, 0.05, 0), (s * 0.235, 0.78, 0), 0.055, 0.055, L['beam'], True)
            k.log((-0.23, 0.58, 0), (0.23, 0.58, 0), 0.032, '#8a6a4a', low=5); k.put(swept([(0.02, 0.58 - i * 0.03, 0.03) for i in range(9)], 0.008), 'rope', '#c2a878'); k.put(tube(0.05, 0.065, 0.09, 12, 1), 'wood', '#9a6f45', (0.02, 0.25, 0.03)); k.gable(0, 0.76, 0, 0.52, 0.42, 0.20, L['poor'], L['poorc'], 0, 0.06, L['trim'], None, 0, 0.05, board=False)
    def awning(k, x, y, z, w, d, team=True, stripes=True, drop=0.16):
        """Cloth on two poles in front of a wall that faces +z."""
        with k.at(x, 0, z):
            for s in (-1, 1): k.beam((s * (w / 2 - 0.03), 0, d - 0.03), (s * (w / 2 - 0.03), y - drop + 0.01, d - 0.03), 0.045, 0.045, '#6a4c32', True)
            n = max(3, round(w / 0.14)) | 1
            for i in range(n): a, b = i / n * w - w / 2, (i + 1) / n * w - w / 2; V, F = grid(np.linspace(a, b, 5), np.linspace(0, 1, 14), lambda u, v: np.stack([u, y - drop * v - 0.035 * np.sin(v * PI) - np.where(v > 0.93, 0.05, 0) + 0.004 * np.sin(u * 45), v * d + np.where(v > 0.93, -0.03, 0)], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', '#d8d8d8' if i % 2 == 0 or not stripes else '#efe4c8', team=1 if team and (i % 2 == 0 or not stripes) else 0, vary=0.02)
            V = []; T = []; m = 3
            for j in range(m + 1): v = j / m; V += [(-w / 2, y - drop * v - 0.035 * math.sin(v * PI) + 0.004, v * d), (w / 2, y - drop * v - 0.035 * math.sin(v * PI) + 0.004, v * d)]; T += [(0, -v * d), (w, -v * d)]
            k.island(V, T, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(m)], keep=True); k.island([(-w / 2, y - drop - 0.05, d), (w / 2, y - drop - 0.05, d), (w / 2, y - drop + 0.005, d), (-w / 2, y - drop + 0.005, d)], [(0, 0), (w, 0), (w, 0.055), (0, 0.055)], [(0, 1, 2, 3)], keep=True); V2 = [(p[0], p[1] - 0.012, p[2]) for p in V]; k.island(V2, T, [(2 * j + 1, 2 * j + 3, 2 * j + 2, 2 * j) for j in range(m)], 0.4, keep=True)
    # -- greenery: the game draws these as leaf cards
    def tufts(k, x, z, w, d, n, wild=0.25):
        for _ in range(int(n)):
            q = rnd.random(); u = rnd.uniform(-0.5, 0.5); o = rnd.uniform(0.04, 0.14); a, b = (u * w, d / 2 + o) if q < 0.42 else (w / 2 + o, u * d) if q < 0.8 else (-w / 2 - o, u * d); c = rnd.random(); k.green.append(['tuft', x + a, -0.03, z + b, 6 if c < wild else 5 if c < wild + 0.14 else 4, rnd.uniform(0.24, 0.36), rnd.uniform(0.18, 0.34), '#e6efbe', rnd.random() * 3])
    def bush(k, x, z, r=0.16, y=-0.02): k.green.append(['bush', x, y, z, r, int(rnd.integers(0, 2)), '#d2e0a0', int(rnd.integers(1, 90))])
    def ivy(k, x, y, z, w, h, ry=0, vine=False): p = k.out((x, y, z)); A = k.stack[-1][0]; k.green.append(['ivy', *p, w, h, ry + math.atan2(A[0, 2], A[2, 2]), float(rnd.random() * 9), 10 if vine else 3])
