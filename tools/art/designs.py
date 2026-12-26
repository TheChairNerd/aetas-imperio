"""What each building of each family looks like: our own designs, put together from the parts of workshop.py. Footprints and heights match the rules of the game."""
import math
import numpy as np
from workshop import *
import workshop as W

LOOKS = dict(
    timber=dict(wall='#8a6644', wallS='planks', poorS='logs', base='#9a948a', baseS='rubble', trim='#5d432c', beam='#6f5136', roof='#7a6a58', roofS='shingle', poor='slate', poorS2='thatch', poorc='#c4a25c', stone='#a39d92', stoneS='rubble', quoin='#b8b2a4', shut='#5d6b4a', arch=None, pitch=1.15, leaves=0.7, door='#7a5232'),
    river=dict(wall='#dcc9a3', wallS='plaster', poorS='plaster', base='#b7a183', baseS='rubble', trim='#5e432d', beam='#6a4b32', roof='#b4664a', roofS='clay', poorS2='thatch', poorc='#d0ac62', stone='#bba98c', stoneS='rubble', quoin='#c4b495', shut='#4c6a6e', arch=None, pitch=0.98, frame=True, leaves=1.0, door='#7a5232'),
    coast=dict(wall='#efe7d6', wallS='plaster', poorS='plaster', base='#cdbb98', baseS='ashlar', trim='#7a5a3a', beam='#7c5d3d', roof='#b9683f', roofS='clay', poorS2='clay', poorc='#b8704a', stone='#ddcfb0', stoneS='ashlar', quoin='#e6dabd', shut='#3f7488', arch='#d8c8a4', pitch=0.50, dome=True, leaves=1.3, vine=True, door='#4a7284'),
    felt=dict(wall='#a5663c', wallS='planks', poorS='planks', base='#93836c', baseS='rubble', trim='#7b3425', beam='#8a4a2c', roof='#d2bf98', roofS='felt', poorS2='felt', poorc='#d6c49e', stone='#ab9d88', stoneS='rubble', quoin='#c2b49c', shut='#b98a34', arch=None, pitch=0.70, round=True, leaves=0.5, door='#8c4a2a'),
)
for _l in LOOKS.values(): _l['poor'] = _l['poorS2']
R = lambda *a: W.rnd.uniform(*a)
Q90 = PI / 2

def face_fill(k, H, d, h, L, poor=False):
    """The triangle under a roof, dressed like the family's walls."""
    st = L['wallS']
    if st == 'planks':
        k.boards(d, h, L['wall'], True, half=lambda u: max(0, (1 - abs(u - d / 2) / (d / 2)) * h) if u <= d else 0, step=0.11); k.put(Tpl(*grid(np.linspace(-1, 1, 3), np.linspace(0, 1, 3), lambda u, v: np.stack([u * d / 2 * (1 - v), v * h, np.full_like(u, -0.03)], 1))), 'dark', '#2a1c12')
    else:
        k.put(Tpl(*grid(np.linspace(-1, 1, 26), np.linspace(0, 0.985, 18), lambda u, v: np.stack([u * d / 2 * (1 - v), v * h, 0.004 * np.sin(u * 9 + v * 7) * np.sin(v * 13 + 1) + 0.002], 1))), 'plaster', L['wall'], vary=0.03)
    if L.get('frame'):
        k.beam((-d / 2, 0.035, 0.01), (d / 2, 0.035, 0.01), 0.075, 0.05, L['beam']); k.beam((0, 0.05, 0.01), (0, h * 0.86, 0.01), 0.065, 0.05, L['beam'])
        for s in (-1, 1): k.beam((s * d * 0.02, h * 0.30, 0.01), (s * d * 0.30, 0.06, 0.01), 0.05, 0.045, L['beam']); k.beam((0, h * 0.42, 0.01), (s * d / 2 * 0.56, h * 0.42, 0.01), 0.05, 0.045, L['beam'])
    if not poor and h > 0.42 and st == 'planks': k.beam((-d / 2, 0.03, 0.012), (d / 2, 0.03, 0.012), 0.07, 0.05, L['trim'])
    if h > 0.5: k.window(0, h * 0.24 if not L.get('frame') else h * 0.45, 0.012, 0, 0.11, 0.15 if not L.get('frame') else 0.13, L['trim'], None, lattice=False)

def round_house(k, L, x, z, w, d, h, y=0.0):
    r = min(w, d) / 2; H = h * 0.74
    with k.at(x, y, z):
        k.walls(0, -0.3, 0, 0.01, 0.01, 0.01, 'none', L['base'], low=False)
        n = 18; a = np.arange(n) / n * 2 * PI
        k.put(k.ashlar[0], 'stone', L['base'], np.stack([np.sin(a) * (r + 0.02), np.full(n, -0.04), np.cos(a) * (r + 0.02)], 1), rots(a, np.zeros(n), np.zeros(n)), (2 * PI * r / n - 0.012, 0.13, 0.16), vary=0.14); k.ltube(r + 0.10, r + 0.095, 0.34, 14, -0.25)
        t = tube(r, r * 0.97, H, 72, 12, False); V = t.V.copy(); an = np.arctan2(V[:, 0], V[:, 2]); q = 1 + 0.010 * np.sin(an * 24 + np.sin(V[:, 1] * 6)) + 0.008 * np.sin(V[:, 1] * 21 + an * 3); V[:, 0] *= q; V[:, 2] *= q; k.put(Tpl(V + [0, 0.06, 0], t.F), 'felt', '#dccaa2', vary=0.02); k.ltube(r + 0.012, r * 0.985, H, 18, 0.06, False)
        for v, hh in ((0.10, 0.075), (0.80, 0.085)):
            t = tube(r * 1.006 + 0.008, r * 1.0 + 0.008, hh, 48, 1, False); k.put(Tpl(t.V + [0, 0.06 + H * v, 0], t.F), 'cloth', '#d8d8d8', team=1, vary=0.02); m = 30; b = np.arange(m) / m * 2 * PI; k.put(rbox(0.045, 0.045, 0.012, 0.003, 0.1), 'gold', '#e0c07a', np.stack([np.sin(b) * (r + 0.016), np.full(m, 0.06 + H * v + 0.006), np.cos(b) * (r + 0.016)], 1), rots(b, np.zeros(m), np.full(m, PI / 4)))
        for v in (0.34, 0.50, 0.66): k.put(swept([(math.sin(b) * (r + 0.012), 0.06 + H * v + 0.008 * math.sin(b * 9), math.cos(b) * (r + 0.012)) for b in np.linspace(0, 2 * PI, 60)], 0.009), 'rope', '#a88a5a')
        for i in range(10):
            b = i / 10 * 2 * PI + 0.31; e = (math.sin(b) * (r + 0.015), 0.05, math.cos(b) * (r + 0.015)); k.beam(e, (e[0] * 0.985, 0.06 + H, e[2] * 0.985), 0.045, 0.035, L['beam'], out=(math.sin(b), 0, math.cos(b)))
        q = r * 0.88; k.spire(0, 0.04 + H, 0, r, q, 'felt', L['roof'], 0.13, False)
        for i in range(8):
            b = i / 8 * 2 * PI + 0.2; S = math.hypot(r + 0.13, q); tl = math.atan2(q, r + 0.13)
            with k.at(0, 0.04 + H + q, 0, b, 0):
                with k.at(0, 0, 0, 0, tl): k.put(Tpl(*(lambda V, F: (V, F[:, ::-1]))(*grid(np.linspace(-0.022, 0.022, 3), np.linspace(0.12, S, 14), lambda u, v: np.stack([u * (1 + v), 0.062 + 0.012 * np.sin(v * 9) * np.sin(v * 7 + 1), v], 1)))), 'cloth', '#d8d8d8', team=1, vary=0.02)
        k.put(tube(r * 0.25, r * 0.21, 0.15, 16, 1), 'wood', L['trim'], (0, H + q * 0.80, 0)); k.put(tube(r * 0.16, r * 0.16, 0.012, 12, 1), 'dark', '#120c08', (0, H + q * 0.80 + 0.148, 0)); k.ltube(r * 0.25, r * 0.21, 0.16, 9, H + q * 0.80)
        for i in range(6): k.beam((math.sin(i * PI / 3) * r * 0.21, H + q * 0.80 + 0.15, math.cos(i * PI / 3) * r * 0.21), (0, H + q * 0.80 + 0.21, 0), 0.022, 0.022, '#c99a45')
        k.door(0, 0.10, r * 0.985 + 0.012, 0, 0.30, 0.46, None, L['trim'], L['door']); k.put(rbox(0.42, 0.10, 0.03, 0.006, 0.1), 'gold', '#d8a94a', (0, 0.63, r + 0.045)); k.lbox(0.44, 0.60, 0.10, 0.08, 0, r + 0.01, skip='-z-y')
    return y + H + q + 0.05

def body(k, L, x, z, w, d, h, y=0.0, square=False, flat=False, poor=False, gap=None, gw=0.27, wins=None, dormer=0, ivy=True, garden=0.5, base=True, side=True, floors=None):
    """The standard house of a family; most buildings start from it. Returns the height of the ridge."""
    if base and not y: k.walls(x, -0.28, z, w + 0.13, 0.42, d + 0.13, L['baseS'], L['base']); k.tufts(x, z, w + 0.1, d + 0.1, (w + d) * 5 * garden * L['leaves'])
    if L.get('round') and not square: return round_house(k, L, x, z, w, d, h, y)
    turn = Q90 if d > w else 0; two = (h > 0.95 if floors is None else floors > 1) and not L.get('dome'); lo = h * 0.46 if two else 0.0; j = 0.10 if two else 0.0; st = L['poorS'] if poor else L['wallS']; y0 = y + 0.06; Wd, Dd = w + j, d + j; fy, fh = y0 + lo, h - lo
    if two:
        k.walls(x, y0, z, w, lo + 0.04, d, L['stoneS'], L['stone'], quoin=L['quoin']); n = max(3, round(w / 0.32))
        for i in range(n): u = (i + 0.5) / n * w - w / 2; k.beam((x + u, fy - 0.045, z + d / 2 - 0.04), (x + u, fy - 0.045, z + Dd / 2 + 0.045), 0.065, 0.075, L['trim'], out=(0, 1, 0))
        m = max(2, round(d / 0.32))
        for i in range(m): u = (i + 0.5) / m * d - d / 2; k.beam((x + w / 2 - 0.04, fy - 0.045, z + u), (x + Wd / 2 + 0.045, fy - 0.045, z + u), 0.065, 0.075, L['trim'], out=(0, 1, 0))
    k.walls(x, fy, z, Wd, fh, Dd, st, L['wall'], chips=3 if st == 'plaster' and not L.get('frame') else 1 if st == 'plaster' else 0)
    with k.at(x, fy, z):
        if L.get('frame'): k.four(Wd, fh, Dd, lambda a, b, r: k.framing(a, b, L['beam']))
        elif L.get('dome'):
            k.four(Wd, fh, Dd, lambda a, b, r: (k.put(rbox(a + 0.05, 0.05, 0.05, 0.012, 0.2, 0.002), 'stone', L['quoin'], (0, b - 0.05, 0.005)), k.put(rbox(a + 0.03, 0.10, 0.03, 0.008, 0.2, 0.003), 'stone', L['base'], (0, 0.03, 0.0)))); k.quoins(Wd, fh, Dd, L['quoin'], 0.10)
        elif st == 'planks':
            for a in (-1, 1):
                for b in (-1, 1): k.beam((a * (Wd / 2 - 0.01), 0, b * (Dd / 2 - 0.01)), (a * (Wd / 2 - 0.01), fh + 0.02, b * (Dd / 2 - 0.01)), 0.115, 0.115, L['trim'], out=(0, 0, b))
            k.four(Wd, fh, Dd, lambda a, b, r: (k.beam((-a / 2, b - 0.045, 0.015), (a / 2, b - 0.045, 0.015), 0.085, 0.06, L['trim']), k.beam((-a / 2, 0.04, 0.015), (a / 2, 0.04, 0.015), 0.075, 0.06, L['trim'])))
            if L.get('round'): k.four(Wd, fh, Dd, lambda a, b, r: k.put(rbox(0.055, 0.055, 0.02, 0.004, 0.2), 'gold', '#d8a94a', [(-a / 2 + (i + 0.5) / max(2, round(a / 0.16)) * a, b - 0.083, 0.045) for i in range(max(2, round(a / 0.16)))], rot(0, 0, PI / 4)))
    arch = L['arch']; ww, wh = (0.13, 0.17) if arch else (0.155, 0.225); wy = fy + fh * (0.34 if not two else 0.32)
    if wins != 0:
        n = wins or max(1, round(w / 0.62))
        for i in range(n):
            u = (i + 0.5) / n * w - w / 2
            if gap is not None and abs(u - (gap - x)) < gw:
                if not two: continue
            k.window(x + u, wy, z + Dd / 2 + 0.012, 0, ww, wh, L['trim'], L['shut'], arch, pot=L['leaves'] > 0.8 and i % 2 == 0)
            if two and (gap is None or abs(u - (gap - x)) > gw): k.window(x + u, y0 + lo * 0.36, z + d / 2 + 0.012, 0, 0.10, 0.17, L['trim'], None, L['quoin'], lattice=False)
        if side:
            m = max(1, round(d / 0.75))
            for i in range(m): u = (i + 0.5) / m * d - d / 2; k.window(x + Wd / 2 + 0.012, wy, z - u, Q90, ww, wh, L['trim'], L['shut'], arch, pot=L['leaves'] > 0.8 and i == 0); k.window(x - Wd / 2 - 0.012, wy, z + u, -Q90, ww, wh, L['trim'], L['shut'], arch)
    if ivy and L['leaves'] > 0.6:
        s = 1 if R(0, 1) < 0.5 else -1; k.ivy(x + s * Wd * 0.40, y, z + Dd / 2 + 0.03, 0.36, h * R(0.55, 0.85), 0, L.get('vine')); R(0, 1) < 0.6 and k.ivy(x + Wd / 2 + 0.03, y, z - d * 0.32, d * 0.28, h * R(0.5, 0.8), Q90)
    top = y + 0.06 + h; rise = L['pitch'] * min(Wd, Dd) * 0.5 * 1.35; rs, rc = (L['poorS2'], L['poorc']) if poor else (L['roofS'], L['roof'])
    if L.get('dome') and flat:
        k.block(x, top, z, Wd + 0.10, 0.07, Dd + 0.10, '#d9caa8')
        for ry, a, b in ((0, Wd, Dd), (Q90, Dd, Wd), (PI, Wd, Dd), (-Q90, Dd, Wd)):
            with k.at(x, top + 0.06, z, ry): k.put(rbox(a + 0.10, 0.17, 0.09, 0.02, 0.1, 0.004), 'plaster', L['wall'], (0, 0, b / 2)); k.lbox(a + 0.11, 0.175, 0.10, 0, 0, b / 2, skip='-y'); k.put(rbox(a + 0.14, 0.035, 0.13, 0.01, 0.2, 0.002), 'stone', L['quoin'], (0, 0.165, b / 2)); k.lbox(a + 0.14, 0.04, 0.13, 0.165, 0, b / 2, skip='-y')
        k.crate(x + Wd * 0.3, z - Dd * 0.12, 0.17, 0.5, top + 0.07); k.barrel(x + Wd * 0.12, z - Dd * 0.15, top + 0.07); k.sack(x + Wd * 0.38, z + Dd * 0.12, 0.08, top + 0.07); return top + 0.1
    k.gable(x, top, z, Dd if turn else Wd, Wd if turn else Dd, rise, rs, rc, turn, 0.15, L['trim'], lambda q, H, dd, hh: face_fill(q, H, dd, hh, L, poor), sag=0.03 if rs == 'thatch' else 0.012)
    with k.at(x, top, z, turn):
        wl = (Dd if turn else Wd) / 2 + 0.13
        if st in ('planks', 'logs') or L['wallS'] == 'planks':
            for s in (-1, 1):
                for q in (-1, 1): k.beam((s * wl, rise - 0.05, -q * 0.05), (s * wl, rise + 0.30, q * 0.24), 0.055, 0.04, L['trim'], True, out=(1, 0, 0))
    if dormer:
        for i in range(dormer):
            u = (i + 0.5) / dormer * Wd - Wd / 2; q = Dd * 0.27; dy = top + rise * 0.30
            with k.at(x + u, dy, z + q):
                k.walls(0, 0, 0, 0.34, 0.37, 0.40, 'planks' if L['wallS'] == 'planks' else 'plaster', L['wall']); k.window(0, 0.10, 0.212, 0, 0.13, 0.17, L['trim'], None, None)
                for s in (-1, 1): k.beam((s * 0.16, 0, 0.205), (s * 0.16, 0.37, 0.205), 0.045, 0.03, L['trim'])
                k.gable(0, 0.36, -0.06, 0.44, 0.36, 0.20, rs, rc, Q90, 0.06, L['trim'], lambda g, H, dd, hh: face_fill(g, H, dd, hh, dict(L, frame=False), True), end=0.05)
    return top + rise

def merlons(k, x, y, z, w, d, s, c):
    for ry, a, b in ((0, w, d), (Q90, d, w), (PI, w, d), (-Q90, d, w)):
        n = max(2, round(a / (s * 1.9)))
        with k.at(x, y, z, ry):
            for i in range(n): t = (i + 0.5) / n * a - a / 2; k.put(rbox(s, s * 1.15, 0.12, 0.014, 0.10, 0.004), 'stone', c, (t, 0, b / 2), vary=0.12); k.put(rbox(s + 0.04, 0.045, 0.165, 0.012, 0.15, 0.003), 'stone', rgb(c) * 1.08, (t, s * 1.15, b / 2), vary=0.08); k.lbox(s + 0.03, s * 1.15 + 0.045, 0.15, 0, t, b / 2, skip='-y')

def tower(k, L, x, z, r, h, roof=True, ivy=True, slits=(0.42, 0.70)):
    c = L['stone']; k.walls(x, -0.3, z, r * 2.3, 0.62, r * 2.3, L['baseS'], L['base'])
    k.put(rbox(r * 2.36, 0.055, r * 2.36, 0.018, 0.15, 0.003), 'stone', L['quoin'], (x, 0.32, z)); k.lbox(r * 2.36, 0.06, r * 2.36, 0.32, x, z, skip='-y'); k.walls(x, 0.36, z, r * 2, h - 0.34, r * 2, L['stoneS'], c, quoin=L['quoin'])
    with k.at(x, h - 0.20, z):
        def corb(a, b, ry):
            n = max(3, round(a / 0.21))
            for i in range(n):
                u = (i + 0.5) / n * a - a / 2
                for q in range(2): k.put(rbox(0.085, 0.095, 0.06 + q * 0.06, 0.012, 0.15, 0.002), 'stone', L['quoin'], (u, q * 0.10, 0.02 + q * 0.02), vary=0.1)
        k.four(r * 2, 0.2, r * 2, corb)
    k.block(x, h - 0.01, z, r * 2.44, 0.12, r * 2.44, L['quoin'])
    for v in slits:
        if h * v > 0.55:
            for ry in (0, Q90, -Q90):
                with k.at(x, h * v, z, ry): k.put(rbox(0.05, 0.24, 0.02, 0.003, 0.2), 'dark', '#0e0b09', (0, 0, r + 0.012)); [k.put(rbox(0.06, 0.26, 0.04, 0.008, 0.2, 0.002), 'stone', L['quoin'], (s * 0.056, -0.01, r + 0.006), vary=0.08) for s in (-1, 1)]; k.put(rbox(0.20, 0.05, 0.06, 0.008, 0.2, 0.002), 'stone', L['quoin'], (0, -0.055, r + 0.01)); k.put(rbox(0.20, 0.055, 0.05, 0.008, 0.2, 0.002), 'stone', L['quoin'], (0, 0.245, r + 0.01))
    if ivy and L['leaves'] > 0.6: k.ivy(x - r * 0.45, 0, z + r + 0.03, r * 0.9, h * R(0.35, 0.5))
    if not roof: merlons(k, x, h + 0.11, z, r * 2.3, r * 2.3, 0.16, L['quoin']); return h + 0.3
    q = r * 2.3; y = h + 0.11
    k.walls(x, y, z, q, 0.20, q, 'planks' if L['wallS'] == 'planks' else 'plaster', L['wall']); k.put(rbox(q + 0.07, 0.05, q + 0.07, 0.012, 0.15, 0.002), 'wood', L['trim'], (x, y + 0.19, z)); k.lbox(q + 0.07, 0.05, q + 0.07, y + 0.19, x, z)
    if L.get('frame'):
        with k.at(x, y, z): k.four(q, 0.2, q, lambda a, b, ry: [k.beam((u, 0.0, 0.01), (u, 0.2, 0.01), 0.05, 0.045, L['beam']) for u in np.linspace(-a / 2 + 0.03, a / 2 - 0.03, 4)])
    for a in (-1, 1):
        for b in (-1, 1): k.beam((x + a * r * 1.05, y + 0.22, z + b * r * 1.05), (x + a * r * 1.05, y + 0.52, z + b * r * 1.05), 0.085, 0.085, L['trim'], True)
        for b in (0, 1): p = (x + a * r * 0.40, z + r * 1.07) if b else (x + r * 1.07, z + a * r * 0.40); k.beam((p[0], y + 0.23, p[1]), (p[0], y + 0.52, p[1]), 0.05, 0.05, L['trim'], True)
    k.put(rbox(r * 1.5, 0.30, r * 1.5, 0.01, 0.3), 'dark', '#1c130c', (x, y + 0.22, z)); k.lbox(r * 1.5, 0.30, r * 1.5, y + 0.22, x, z, skip='-y+y', dens=0.6)
    if L.get('dome'): k.put(tube(r * 1.24, r * 1.20, 0.10, 28, 1), 'stone', L['quoin'], (x, y + 0.50, z)); k.put(tube(r * 1.16, r * 1.16, 0.10, 28, 1), 'plaster', L['wall'], (x, y + 0.59, z));
    if L.get('dome'):
        with k.at(x, y + 0.50, z): k.ltube(r * 1.25, r * 1.20, 0.11, 12)
        k.dome(x, y + 0.60, z, r * 1.17, r * 1.22, L['roof']); return y + 0.9 + r * 1.22
    k.hip(x, y + 0.50, z, r * 2.1, r * 2.1, r * 2.15, L['roofS'], L['roof'], 0.17, L['trim']); return y + 0.8 + r * 2.15

def steps(k, x, z, w, n=3, h=0.075, t=0.12, col='#b9b1a2', top=0.09, ry=0):
    with k.at(x, 0, z, ry):
        for i in range(n): y = top - (i + 1) * h; k.block(0, y - 0.02, i * t + t / 2, w + i * 0.09, h + 0.02, t + 0.06, col)

# ----------------------------------------------------------------------------------------------------
def hall(k, L):
    k.slab(0, 0, 0.1, 3.72, 0.02, 3.42, '#9c8361', 'soil'); k.slab(0.32, 0, 1.12, 1.3, 0.035, 0.95, '#b5ab98', 'flags')
    h = body(k, L, 0.05, -0.35, 3.0, 1.55, 1.25, square=True, gap=0.32, gw=0.34, wins=5, dormer=2, garden=0.6); body(k, L, -0.95, 0.62, 1.0, 1.30, 0.95, square=True, wins=1, floors=1); th = tower(k, L, 1.3, 0.72, 0.4, 2.05, slits=(0.36,))
    # the porch
    k.walls(0.32, 0.0, 0.62, 0.92, 0.82, 0.36, L['stoneS'], L['stone'], quoin=L['quoin']); k.door(0.32, 0.08, 0.805, 0, 0.44, 0.44, L['quoin'], L['trim'], L['door'], True, lantern=True); k.gable(0.32, 0.80, 0.60, 0.44, 0.98, 0.40 if not L.get('dome') else 0.30, L['roofS'], L['roof'], Q90, 0.09, L['trim'], lambda q, H, d, hh: face_fill(q, H, d, hh, dict(L, frame=L.get('frame')), True)); steps(k, 0.32, 0.80, 0.84)
    k.chimney(-0.35, h - 0.70, -0.62, 0.86, L['stone']); k.chimney(1.12, h - 0.60, -0.68, 0.62, L['stone'])
    for x in (-0.04, 0.68): k.banner(x, 0.24, 0.812, 0, 0.17, 0.46)
    k.banner(1.3, 1.10, 1.135, 0, 0.30, 0.66); k.banner(1.715, 1.10, 0.72, Q90, 0.30, 0.66); k.flag(1.3, th - 0.22, 0.72, 0.85, 0.54); k.flag(-0.95, 1.55 if L.get('dome') else 1.75, 0.62, 0.65, 0.36)
    k.brazier(-0.24, 0.02, 1.16); k.brazier(0.90, 0.02, 1.20); k.well(-0.22, 1.56, L); k.barrel(-1.62, 0.98); k.barrel(-1.66, 1.24); k.barrel(-1.62, 1.10, 0.25); k.crate(-1.63, 0.62, 0.22, 0.2); k.cart(0.92, 1.56, 0.22); k.logs(1.72, -0.55, 3, Q90, 0.7)
    for i in range(3): k.sack(-0.72 + i * 0.18, 1.50 + (i % 2) * 0.12)
    k.bush(-1.74, -0.9); k.bush(1.74, 1.3, 0.13); k.tufts(0, 0.1, 3.6, 3.3, 22 * L['leaves'])

def cottage(k, L):
    k.slab(0, 0, 0.1, 1.78, 0.012, 1.6, '#97835f', 'soil'); h = body(k, L, -0.05, -0.12, 1.32, 0.98, 0.68, poor=True, gap=-0.30, wins=3, garden=0.9)
    if not L.get('round'):
        k.door(-0.30, 0.09, 0.385, 0, 0.24, 0.43, L['arch'], L['trim'], L['door'], steps=1); k.chimney(0.40, h - 0.56, -0.28, 0.62, L['stone'], 0.20)
        k.walls(0.76, 0.0, -0.1, 0.32, 0.42, 0.62, L['wallS'], L['wall'])
        with k.at(0.60, 0.585, -0.1, Q90):
            with k.at(0, 0, 0, 0, 0.36): k.cover(L['poorS2'], 0.40, 0.48, L['poorc']); k.lbox(0.84, k.TH[L['poorS2']] + 0.03, 0.48, -0.045, 0, 0.24)
        k.beam((-0.60, 0.70 if not L.get('dome') else 0.62, 0.42), (-0.0, 0.70 if not L.get('dome') else 0.62, 0.42), 0.04, 0.05, L['trim']); k.banner(0.62, 0.22, 0.23, 0, 0.13, 0.26, sign=False)
    else: k.smoke.append([-0.05, h + 0.1, -0.12]); k.fire = k.fire
    k.barrel(0.66, 0.50); k.logs(-0.84, -0.18, 3, Q90, 0.55, 0.055); k.fence(-0.86, 0.86, -0.46, 0.86, 0.28, 0.2); k.fence(0.02, 0.86, 0.88, 0.86, 0.28, 0.29); k.fence(0.88, 0.86, 0.88, 0.30, 0.28, 0.28); k.sack(-0.72, 0.52, 0.075); k.crate(0.45, 0.50, 0.15, 0.3)
    # the vegetable bed
    k.block(0.46, -0.04, 0.72, 0.62, 0.075, 0.20, '#5f452c', mat='soil', b=0.03)
    for i in range(7): k.green.append(['tuft', 0.20 + i * 0.087, 0.03, 0.72 + 0.03 * (i % 2 * 2 - 1), [6, 1, 9][i % 3], 0.16, 0.15, '#e8f0c0', float(i)])
    k.bush(-0.85, 0.40, 0.13)

def line(k, x0, z0, x1, z1, h=0.52, cols=('#e8e0cc', '#8fa3b5', '#d8c090', '#efe9da')):
    """Washing on a line."""
    for x, z in ((x0, z0), (x1, z1)): k.beam((x, 0, z), (x, h, z), 0.035, 0.035, '#7a5a3a', True)
    l = math.hypot(x1 - x0, z1 - z0); a = math.atan2(-(z1 - z0), x1 - x0); k.put(swept([(x0 + (x1 - x0) * t, h - 0.03 - 0.045 * math.sin(PI * t), z0 + (z1 - z0) * t) for t in np.linspace(0, 1, 12)], 0.006), 'rope', '#b89a6a')
    with k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, a):
        n = len(cols)
        for i, c in enumerate(cols):
            u = (i + 0.5) / n * l - l / 2; w = l / n * R(0.62, 0.86); e = R(0.20, 0.30); top = h - 0.035 - 0.045 * math.cos(PI * u / l)
            f = lambda s, v, w=w, e=e, i=i: np.stack([s * w / 2, -v * e, 0.012 * np.sin(s * 5 + i) * (0.3 + v)], 1); V, F = grid(np.linspace(-1, 1, 10), np.linspace(0, 1, 7), f); k.put(Tpl(V, F[:, ::-1]), 'cloth', c, (u, top, 0), vary=0.02); k.put(Tpl(V - [0, 0, 0.006], F), 'cloth', c, (u, top, 0), vary=0.02)
            P = [(u - w / 2, top - e, 0.0), (u + w / 2, top - e, 0.0), (u + w / 2, top, 0.0), (u - w / 2, top, 0.0)]; q = [(0, 0), (w, 0), (w, e), (0, e)]; k.island([(p[0], p[1], 0.008) for p in P], q, [(0, 1, 2, 3)], wave=[0.6, 0.6, 0, 0], keep=True); k.island([(p[0], p[1], -0.008) for p in P], q, [(3, 2, 1, 0)], wave=[0.6, 0.6, 0, 0])

def cottage2(k, L):
    """A gable to the road, a low wing beside it, and the washing out."""
    k.slab(0, 0, 0.1, 1.78, 0.012, 1.66, '#97835f', 'soil')
    if L.get('round'): body(k, L, -0.28, -0.22, 1.12, 1.12, 0.66, poor=True, garden=0.9); h = body(k, L, 0.56, 0.30, 0.66, 0.66, 0.50, poor=True, garden=0.5); k.smoke.append([-0.28, 1.3, -0.22])
    else:
        h = body(k, L, -0.36, -0.05, 0.84, 1.30, 0.70, poor=True, gap=-0.36, wins=1, garden=0.9, floors=1); body(k, L, 0.42, -0.34, 0.78, 0.72, 0.54, poor=True, gap=0.62, wins=2, garden=0.8, floors=1, ivy=False)
        k.door(-0.36, 0.09, 0.615, 0, 0.23, 0.42, L['arch'], L['trim'], L['door'], steps=1, lantern=True); k.chimney(0.62, 0.72 if not L.get('dome') else 0.62, -0.55, 0.52, L['stone'], 0.20)
    line(k, 0.20, 0.62, 0.84, 0.26) if not L.get('round') else line(k, -0.62, 0.72, 0.10, 0.72)
    k.barrel(0.10, 0.28); k.sack(0.05, 0.50, 0.075); k.fence(-0.88, 0.88, 0.0, 0.88, 0.28, 0.29); k.fence(0.42, 0.88, 0.88, 0.88, 0.28, 0.24); k.fence(0.88, 0.88, 0.88, -0.10, 0.28, 0.32); k.crate(0.70, 0.02, 0.15, 0.5)
    k.heap(-0.72, 0.78, 0.11, 0.13) if L['leaves'] > 0.8 else k.logs(-0.72, 0.76, 3, 0, 0.3, 0.05); k.bush(0.80, -0.78, 0.15); k.bush(-0.86, 0.34, 0.12)
    for i in range(5): k.green.append(['tuft', 0.46 + i * 0.085, 0.0, 0.76, [1, 9, 6][i % 3], 0.16, 0.15, '#e8f0c0', float(i)])

def cottage3(k, L):
    """The town house that comes with a Town charter: two floors, a good roof, a paved yard."""
    k.slab(0, 0, 0.1, 1.80, 0.012, 1.70, '#97835f', 'soil'); k.slab(-0.05, 0, 0.66, 1.30, 0.03, 0.44, '#b5ab98', 'flags')
    if L.get('round'):
        h = body(k, L, -0.10, -0.12, 1.42, 1.42, 0.84, garden=0.8); k.smoke.append([-0.10, h, -0.12]); k.flag(0.70, 0.0, 0.62, 1.0, 0.30)
        for x in (-0.62, 0.42): k.brazier(x, 0.02, 0.70, 0.8)
    else:
        coast = L.get('dome'); H = 1.22; h = body(k, L, -0.12, -0.18, 1.22, 1.02, H, gap=-0.36, wins=3, garden=0.6, floors=2, dormer=0 if coast else 1, flat=False, square=True)
        k.door(-0.36, 0.08, 0.345, 0, 0.25, 0.42, L['quoin'], L['trim'], L['door'], steps=1, lantern=True); k.chimney(0.36, h - 0.62, -0.40, 0.70, L['stone'], 0.20)
        k.walls(0.72, 0.0, -0.18, 0.40, 0.50, 0.74, L['wallS'], L['wall'])
        with k.at(0.53, 0.70, -0.18, Q90):
            with k.at(0, 0, 0, 0, 0.36): k.cover(L['roofS'], 0.46, 0.52, L['roof']); k.lbox(0.96, k.TH[L['roofS']] + 0.03, 0.52, -0.045, 0, 0.26)
        k.window(0.72, 0.18, 0.204, 0, 0.13, 0.17, L['trim'], None, L['arch'], lattice=False); [k.window(u, 0.84, 0.342, 0, 0.13, 0.17, L['trim'], L['shut'], L['arch'], pot=u > 0) for u in (-0.42, 0.0, 0.34)] if coast else None; k.banner(0.02, 0.62, 0.40, 0, 0.15, 0.40) if not coast else k.banner(-0.02, 0.24, 0.352, 0, 0.13, 0.30)
    k.barrel(0.60, 0.42); k.barrel(0.76, 0.48); k.crate(0.62, 0.70, 0.17, 0.3); k.fence(0.86, 0.90, 0.88, 0.36, 0.28, 0.28); k.fence(-0.88, 0.90, -0.86, 0.10, 0.28, 0.28)
    k.beam((-0.02, 0.13, 0.50), (0.34, 0.13, 0.50), 0.03, 0.10, '#8a6540', True, out=(0, 1, 0)); [k.beam((u, 0.0, 0.50), (u, 0.13, 0.50), 0.03, 0.08, '#6f5136') for u in (0.03, 0.29)]; k.bush(-0.80, 0.62, 0.13); k.bush(0.82, -0.78, 0.14)
    for x in (-0.62, -0.10): k.green.append(['tuft', x, 0.02, 0.50, 9, 0.16, 0.16, '#e8f0c0', x * 9])

def granary(k, L):
    k.slab(0, 0, 0.1, 1.78, 0.012, 1.7, '#9d8a62', 'soil')
    for x in (-0.52, 0, 0.52):
        for z in (-0.46, 0.36):
            with k.at(x, 0, z): k.put(tube(0.10, 0.065, 0.22, 12, 2), 'stone', L['base']); k.ltube(0.10, 0.065, 0.22, 6, 0, False); k.put(tube(0.145, 0.10, 0.05, 14, 1), 'stone', L['quoin'], (0, 0.20, 0)); k.ltube(0.145, 0.13, 0.05, 8, 0.20)
    with k.at(0, 0.25, -0.05): k.put(rbox(1.42, 0.05, 1.12, 0.008, 0.2), 'wood', L['beam']); k.lbox(1.46, 0.10, 1.16); [k.beam((-0.73, 0.03, z), (0.73, 0.03, z), 0.085, 0.085, L['beam']) for z in (-0.53, 0.53)]; [k.beam((x, 0.03, -0.58), (x, 0.03, 0.58), 0.085, 0.085, L['beam']) for x in (-0.69, 0.69)]
    body(k, L, 0, -0.05, 1.22, 0.92, 0.72, y=0.29, square=True, poor=True, wins=0, ivy=False, side=False); k.door(0, 0.36, 0.422, 0, 0.34, 0.40, L['arch'], L['trim'], L['door'], True)
    for s in (-1, 1):
        for i in range(5): k.beam((s * 0.42 - 0.09, 0.50 + i * 0.075, 0.425), (s * 0.42 + 0.09, 0.50 + i * 0.075, 0.425), 0.022, 0.03, L['trim'])
    with k.at(0, 0.27, 0.50, 0, 0.42): k.put(rbox(0.38, 0.035, 0.62, 0.006, 0.15), 'wood', '#8f6a42', (0, -0.03, 0.31)); [k.put(rbox(0.38, 0.02, 0.03, 0.005, 0.2), 'wood', '#6b4a2f', (0, 0.0, 0.08 + i * 0.10)) for i in range(6)]; k.lbox(0.39, 0.05, 0.64, -0.03, 0, 0.31)
    for x, z, s in ((0.72, 0.55, 0.11), (0.86, 0.74, 0.10), (0.62, 0.78, 0.12), (0.78, 0.94, 0.09), (0.70, 0.70, 0.10)): k.sack(x, z, s, 0.0 if s != 0.10 or z > 0.72 else 0.0)
    k.cart(-0.62, 0.80, 0.35); k.banner(0.44, 0.92 if L.get('dome') else 0.90, 0.425, 0, 0.0001, 0.0001, sign=False) if False else None; k.banner(-0.61 - 0.012, 0.50, 0.05, -Q90, 0.18, 0.36); k.banner(0.622, 0.50, 0.05, Q90, 0.20, 0.38); k.basket = None; k.tufts(0, -0.05, 1.5, 1.2, 12 * L['leaves'])
    for i in range(4): k.green.append(['tuft', -0.85, 0, -0.5 + i * 0.2, 5, 0.3, 0.42, '#ffffff', float(i)])

def sawpit(k, L):
    k.slab(0, 0, 0, 1.82, 0.015, 1.74, '#a5834f', 'soil')
    for x in (-0.72, 0, 0.72):
        for z in (-0.72, 0.22): k.beam((x, -0.1, z), (x, 0.97, z), 0.10, 0.10, L['trim'], True); k.put(k.ashlar[0], 'stone', L['base'], (x, -0.03, z), None, (0.19, 0.10, 0.19))
    for z in (-0.72, 0.22):
        k.beam((-0.80, 0.93, z), (0.80, 0.93, z), 0.09, 0.09, L['trim'], True)
        for x in (-0.72, 0, 0.72):
            for s in (-1, 1):
                if abs(x + s * 0.2) < 0.75: k.beam((x, 0.68, z), (x + s * 0.22, 0.91, z), 0.05, 0.05, L['trim'], True)
    k.gable(0, 0.95, -0.25, 1.6, 1.08, 0.42 if not L.get('dome') else 0.30, L['poorS2'], L['poorc'], 0, 0.12, L['trim'], lambda q, H, d, h: q.boards(d, h, L['beam'], True, half=lambda u: max(0, (1 - abs(u - d / 2) / (d / 2)) * h)), sag=0.02)
    with k.at(0, 0, -0.72): k.boards(1.42, 0.62, '#7d5b3c'); k.lbox(1.44, 0.63, 0.05, skip='-y')
    k.logs(-0.30, -0.42, 3, 0, 0.78); k.logs(0.45, 0.70, 2, 0.3, 0.72)
    with k.at(0.36, 0, -0.18, 0.12):
        k.log((-0.55, 0.38, 0), (0.55, 0.38, 0), 0.085, '#b08a5a', low=8); k.put(rbox(0.9, 0.012, 0.12, 0.004, 0.2), 'wood', '#e0bd84', (0, 0.462, 0))
        for u in (-0.33, 0.33):
            for s in (-1, 1): k.beam((u, 0, s * 0.14), (u, 0.36, -s * 0.05), 0.05, 0.05, '#6b4a2f', True)
        k.put(rbox(0.012, 0.10, 0.62, 0.003, 0.2), 'iron', '#a8adb2', (0.10, 0.40, 0.05), rot(0, 0.5)); k.beam((0.10, 0.74, 0.27), (0.10, 0.56, 0.37), 0.03, 0.03, '#9a744a')
    with k.at(-0.62, 0, 0.62, 0.42):
        for i in range(5):
            for q in range(3): k.put(rbox(0.80 + R(-0.03, 0.03), 0.030, 0.075, 0.004, 0.2, 0.001), 'wood', '#d0a76c', (R(-0.02, 0.02), 0.015 + i * 0.047, (q - 1) * 0.082), vary=0.12)
            if i < 4: [k.put(rbox(0.03, 0.016, 0.25, 0.003, 0.2), 'wood', '#9a744a', (u, 0.045 + i * 0.047, 0)) for u in (-0.3, 0.3)]
        k.lbox(0.82, 0.25, 0.26, skip='-y')
    with k.at(0.10, 0, 0.46): k.log((0, 0, 0), (0, 0.18, 0), 0.13, '#8a6845', low=9); k.beam((0.02, 0.17, 0), (0.24, 0.42, 0.03), 0.024, 0.030, '#b58a56', True); k.put(rbox(0.02, 0.085, 0.13, 0.004, 0.1), 'iron', '#b4bac2', (0.02, 0.14, 0), rot(0, 0, -0.7))
    rng = W.rnd; n = 260; a, r = rng.random(n) * 6.28, np.sqrt(rng.random(n)) * 0.42; k.put(rbox(0.035, 0.006, 0.015, 0.002, 0.3), 'wood', '#e6c58e', np.stack([0.30 + np.cos(a) * r * 1.4, np.full(n, 0.014), 0.12 + np.sin(a) * r], 1), rots(rng.random(n) * 6, np.zeros(n), np.zeros(n)), vary=0.2)
    k.barrel(-0.80, 0.42); k.banner(0.775, 0.36, 0.22, Q90, 0.18, 0.40); k.banner(0.72, 0.36, 0.275, 0, 0.18, 0.40); k.tufts(0, 0, 1.8, 1.7, 12 * L['leaves'])

def delving(k, L):
    k.slab(0, 0, 0, 1.82, 0.015, 1.74, '#94836e', 'soil'); body(k, L, -0.38, -0.36, 0.92, 0.84, 0.62, square=True, poor=True, wins=0, garden=0.4, side=False); k.door(-0.38, 0.08, 0.075, 0, 0.26, 0.42, L['arch'], L['trim'], L['door'], steps=1); k.window(0.092, 0.26, -0.36, Q90, 0.12, 0.17, L['trim'], L['shut'], L['arch'])
    # the shaft with its hoist
    with k.at(0.52, 0, 0.35):
        for i in range(4): k.log((-0.30, 0.05 + 0 * i, [-0.27, 0.27][i % 2]), (0.30, 0.05, [-0.27, 0.27][i % 2]), 0.055, '#7a5a3c', low=6) if i < 2 else k.log(([-0.27, 0.27][i % 2], 0.08, -0.32), ([-0.27, 0.27][i % 2], 0.08, 0.32), 0.055, '#7a5a3c', low=6)
        k.put(rbox(0.48, 0.02, 0.48, 0.002, 0.4), 'dark', '#0a0807', (0, 0.0, 0)); k.lbox(0.46, 0.035, 0.46, skip='-y')
        for s in (-1, 1):
            for z in (-0.20, 0.20): k.beam((s * 0.33, 0, z), (s * 0.05, 1.08, z), 0.065, 0.065, L['trim'], True)
            k.beam((s * 0.23, 0.38, -0.20), (s * 0.23, 0.38, 0.20), 0.04, 0.04, L['trim'], True)
        k.log((0, 1.02, -0.32), (0, 1.02, 0.32), 0.05, '#6a4a30', low=7); k.put(swept([(0.05 * math.cos(t), 1.02 + 0.062 * math.sin(t), -0.08 + t * 0.006) for t in np.linspace(0, 25, 90)], 0.012), 'rope', '#d8c698'); k.put(tube(0.013, 0.013, 0.62, 6, 1), 'rope', '#d8c698', (0.05, 0.38, 0)); k.ltube(0.018, 0.018, 1.0, 4, 0.1, False)
        k.put(tube(0.105, 0.13, 0.17, 14, 2), 'wood', '#8a6540', (0.05, 0.24, 0)); [k.put(tube(0.115 + v * 0.1, 0.118 + v * 0.1, 0.02, 14, 1, False), 'iron', '#4a4540', (0.05, 0.26 + v, 0)) for v in (0, 0.10)]
        with k.at(0.05, 0.24, 0): k.ltube(0.108, 0.135, 0.18, 8, 0, False); k.ldome(0.12, 0.07, 8, 2, 0.17)
        [k.put(k.stones[W.rnd.integers(6)], 'stone', '#c4bdb0', (0.05 + R(-0.07, 0.07), 0.36 + R(0, 0.04), R(-0.07, 0.07)), rot(R(0, 6)), (0.09, 0.07, 0.08)) for _ in range(7)]
        k.beam((0.0, 1.02, 0.36), (0.16, 0.90, 0.36), 0.03, 0.03, '#6a4a30', True); k.beam((0.16, 0.90, 0.34), (0.16, 0.90, 0.46), 0.03, 0.03, '#a37c50', True)
    # the quarried stone and the ore
    for i in range(3):
        for j in range(2 if i < 2 else 1):
            q = (0.30 + i * 0.22 - j * 0.0 + R(-0.02, 0.02), j * 0.135, -0.66 + R(-0.02, 0.02)); k.block(*q, 0.20, 0.13, 0.24, '#c6beae', R(-0.12, 0.12))
    for i in range(46): a = R(0, 6.28); r = math.sqrt(R(0, 1)) * 0.27; k.put(k.stones[i % 6], 'stone', '#8d8f97' if i % 3 else '#a88a5a', (0.62 + math.cos(a) * r, (0.27 - r) * 0.72, -0.22 + math.sin(a) * r * 0.8), rot(R(0, 6), R(-0.5, 0.5)), (R(0.07, 0.15), R(0.06, 0.11), R(0.07, 0.14)), vary=0.2)
    with k.at(0.62, -0.02, -0.22): k.ldome(0.29, 0.27, 9, 3)
    k.cart(-0.42, 0.66, 0.15, 'stone'); k.beam((-0.80, 0, 0.12), (-0.72, 0.48, 0.09), 0.026, 0.026, '#a37c50', True); k.put(swept([(-0.86, 0.42, 0.10), (-0.79, 0.47, 0.10), (-0.72, 0.485, 0.09), (-0.64, 0.46, 0.09), (-0.58, 0.40, 0.085)], 0.014), 'iron', '#7a7f86'); k.banner(-0.72, 0.30, 0.078, 0, 0.13, 0.28); k.barrel(0.86, 0.80); k.brazier(0.14, 0, 0.72, 0.8); k.tufts(0, 0, 1.75, 1.6, 10 * L['leaves'])

def field(k, L):
    V, F = grid(np.linspace(-1.47, 1.47, 90), np.linspace(-1.47, 1.47, 160), lambda u, v: np.stack([u, 0.010 + 0.055 * np.abs(np.sin((v + 1.47) / 0.294 * PI)) ** 0.8 * (np.abs(u) < 1.40) + 0.010 * np.sin(u * 23 + v * 9) * np.sin(u * 9), v], 1)); k.put(Tpl(V, F[:, ::-1]), 'soil', '#7a5836'); n = 420; k.put(k.stones[3], 'soil', '#8a6642', np.stack([W.rnd.uniform(-1.42, 1.42, n), np.full(n, 0.03), W.rnd.uniform(-1.42, 1.42, n)], 1), rots(W.rnd.random(n) * 6, np.zeros(n), np.zeros(n)), W.rnd.uniform(0.025, 0.07, (n, 3)), vary=0.25); k.patch(2.90, 2.90, 0.035, 0.16)
    k.fence(-1.46, -1.44, 1.46, -1.44, 0.3, 0.49); k.fence(-1.46, 1.46, -0.3, 1.46, 0.3, 0.39); k.fence(0.35, 1.46, 1.46, 1.46, 0.3, 0.37); k.fence(-1.46, -1.44, -1.46, 1.46, 0.3, 0.49); k.fence(1.46, -1.44, 1.46, 1.46, 0.3, 0.49)
    with k.at(0.9, 0, 0.3, 0.5): k.beam((0, 0, 0), (0, 0.86, 0), 0.05, 0.05, '#7a5a3a', True); k.beam((-0.29, 0.58, 0), (0.29, 0.58, 0), 0.045, 0.045, '#7a5a3a', True); t = tube(0.15, 0.10, 0.32, 14, 5, False); k.put(Tpl(t.V * [1, 1, 0.55] + [0, 0.32, 0] + wobble(t.V, 12) * 0.012, t.F), 'cloth', '#d8d8d8', team=1); k.lbox(0.26, 0.32, 0.15, 0.32); k.put(ball(0.085, 0.10, 14, 8, True), 'straw', '#dcc07a', (0, 0.76, 0)); k.put(tube(0.17, 0.16, 0.015, 16, 1), 'straw', '#b8954e', (0, 0.80, 0)); k.put(tube(0.09, 0.05, 0.12, 12, 1), 'straw', '#b8954e', (0, 0.81, 0)); k.ltube(0.085, 0.085, 0.14, 6, 0.67); k.ltube(0.17, 0.05, 0.13, 8, 0.80)
    with k.at(-1.18, 0.02, 1.16): k.heap(0, 0, 0.17, 0.24)
    k.green.append(['wheat'])

def dummy(k, x, z, L):
    with k.at(x, 0, z, R(-0.2, 0.2)):
        k.beam((0, 0, 0), (0, 0.72, 0), 0.05, 0.05, L['trim'], True); k.beam((-0.21, 0.47, 0), (0.21, 0.47, 0), 0.045, 0.045, L['trim'], True); k.beam((-0.15, 0.015, 0), (0.15, 0.015, 0), 0.05, 0.05, L['trim'], True); t = tube(0.09, 0.11, 0.30, 14, 5); k.put(Tpl(t.V + wobble(t.V, 14) * 0.012, t.F), 'straw', '#c9a85c', (0, 0.21, 0)); n = 46; a = W.rnd.random(n) * 6.28; k.put(k.bundle, 'straw', '#d8b566', np.stack([np.sin(a) * 0.098, np.full(n, 0.20) + W.rnd.uniform(-0.02, 0.03, n), np.cos(a) * 0.098], 1), rots(a, np.full(n, -Q90 - 0.02) + W.rnd.normal(0, 0.04, n), W.rnd.normal(0, 0.2, n)), (0.6, 0.8, 0.33), vary=0.2); [k.put(tube(0.118, 0.12, 0.018, 14, 1, False), 'rope', '#7a5a38', (0, v, 0)) for v in (0.26, 0.42)]; k.ltube(0.105, 0.125, 0.30, 8, 0.21); k.put(ball(0.078, 0.085, 14, 8, True), 'cloth', '#cbb283', (0, 0.62, 0)); k.ltube(0.07, 0.06, 0.15, 7, 0.54)
        k.put(tube(0.115, 0.115, 0.02, 16, 1), 'wood', '#8a6540', (-0.19, 0.42, 0.05), rot(0, Q90)); k.put(tube(0.10, 0.10, 0.012, 16, 1), 'cloth', '#d8d8d8', (-0.19, 0.42, 0.066), rot(0, Q90), team=1); k.put(ball(0.03, 0.03, 10, 5), 'iron', '#a8adb2', (-0.19, 0.42, 0.078), rot(0, Q90))
        with k.at(-0.19, 0.42, 0.045, 0, Q90): k.ltube(0.115, 0.112, 0.035, 9)

def yard(k, L):
    k.slab(0, 0, 0.1, 2.88, 0.015, 2.78, '#a08966', 'soil'); body(k, L, 0.05, -0.80, 2.5, 0.95, 1.05, square=True, gap=0.35, wins=4); body(k, L, -0.98, 0.32, 0.72, 1.1, 0.72, square=True, wins=1, floors=1); two = not L.get('dome'); z = -0.80 + 0.475 + 0.012
    k.door(0.35, 0.08, z, 0, 0.40, 0.34 if two else 0.46, L['quoin'], L['trim'], L['door'], True, steps=1, lantern=True); k.slab(0.35, 0, 0.35, 0.8, 0.028, 1.1, '#b0a692', 'flags'); k.rack(1.06, -0.10); k.rack(-0.22, 0.05, 0.1); dummy(k, 0.0, 0.92, L); dummy(k, 0.62, 1.02, L)
    k.flag(1.25, 0, 1.22, 1.75, 0.58); s = 0.05 if two else 0
    for x in (-0.12, 0.82): k.banner(x, 0.60, z + s, 0, 0.19, 0.44)
    k.fence(-0.5, 1.42, 1.42, 1.42); k.fence(1.42, 1.42, 1.42, 0.3); k.barrel(-0.46, 0.98); k.crate(-0.46, 1.22, 0.2, 0.2); k.brazier(1.12, 0, 0.55); k.bush(-1.40, 1.05, 0.14); k.crate(1.28, -0.22, 0.2, 0.1); k.tufts(0, 0.1, 2.8, 2.6, 12 * L['leaves'])

def butts(k, L):
    k.slab(0, 0, 0.1, 2.88, 0.015, 2.78, '#93895c', 'soil'); body(k, L, -0.55, -0.72, 1.55, 0.95, 0.82, square=True, gap=-0.55, wins=3, dormer=1); k.door(-0.55, 0.08, -0.232, 0, 0.28, 0.46, L['arch'], L['trim'], L['door'], steps=1, lantern=True); k.awning(-0.55, 0.72, -0.24, 0.80, 0.42)
    for x, z in ((0.92, -0.95), (0.92, -0.25), (0.32, -1.02)):
        with k.at(x, 0, z, 0.35):
            for s in (-1, 1): k.beam((s * 0.24, 0, 0.10), (s * 0.13, 0.82, -0.08), 0.045, 0.045, L['trim'], True)
            k.beam((0, 0, -0.38), (0, 0.72, -0.10), 0.045, 0.045, L['trim'], True)
            with k.at(0, 0.42, 0.045, 0, Q90 - 0.22):
                t = tube(0.255, 0.255, 0.11, 30, 2); k.put(t, 'straw', '#d9bd74', (0, -0.055, 0)); [k.put(swept([(math.sin(a) * q, 0.057, math.cos(a) * q) for a in np.linspace(0, 2 * PI, 40)], 0.012), 'straw', '#c9a85c') for q in (0.245, 0.215)]
                for r, c, y in ((0.20, '#f1e9d6', 0.060), (0.135, '#b23a2e', 0.064), (0.07, '#f3d36a', 0.068)): k.put(tube(r, r, 0.006, 26, 1), 'cloth', c, (0, y, 0))
                k.ltube(0.262, 0.262, 0.125, 14, -0.058)
                for i in range(3): p = (R(-0.12, 0.12), 0.05, R(-0.12, 0.12)); e = (p[0] + 0.02, 0.30, p[2] - 0.03); k.beam(p, e, 0.011, 0.011, '#caa66c', bev=0.003); [k.put(rbox(0.035, 0.06, 0.003, 0.001, 0.1), 'cloth', '#e6e0d0', (e[0], e[1] - 0.06, e[2]), rot(q)) for q in (0, Q90)]; k.island([(p[0] - 0.012, p[1], p[2]), (p[0] + 0.012, p[1], p[2]), (e[0] + 0.012, e[1], e[2]), (e[0] - 0.012, e[1], e[2])], [(0, 0), (0.024, 0), (0.024, 0.25), (0, 0.25)], [(0, 1, 2, 3)], keep=True)
    k.rack(-1.12, 0.38, 0.2); k.fence(-1.42, 1.38, 0.9, 1.38); k.flag(-1.25, 0, 0.88, 1.55, 0.52); k.banner(-1.20, 0.34, -0.232, 0, 0.15, 0.36); k.barrel(0.38, -0.38); k.barrel(0.36, -0.12, open=True); k.crate(-0.05, 0.28, 0.2, 0.5); k.heap(1.12, 0.62, 0.24, 0.30); k.bush(-1.38, -0.2, 0.15)
    with k.at(0.05, 0, 0.72): [k.log((-0.42, 0.10, 0.02), (0.42, 0.10, 0.02), 0.075, '#8a6a4a', low=7)]
    k.tufts(0, 0.1, 2.8, 2.6, 18 * L['leaves'])

def stable(k, L):
    k.slab(0, 0, 0.1, 2.88, 0.015, 2.78, '#a08966', 'soil'); body(k, L, -0.05, -0.70, 2.55, 1.05, 0.92, square=True, wins=0, poor=True, ivy=False, side=True); z = -0.175
    for x in (-0.95, -0.10, 0.75):
        k.put(rbox(0.46, 0.64, 0.02, 0.002, 0.4), 'dark', '#120c08', (x, 0.08, z + 0.006))
        for s in (-1, 1): k.beam((x + s * 0.265, 0.06, z + 0.03), (x + s * 0.265, 0.76, z + 0.03), 0.07, 0.08, L['trim'])
        k.beam((x - 0.36, 0.76, z + 0.03), (x + 0.36, 0.76, z + 0.03), 0.085, 0.09, L['trim'])
        with k.at(x, 0.08, z + 0.035): k.boards(0.47, 0.30, L['door'], True, step=0.09); [k.put(rbox(0.46, 0.025, 0.012, 0.003, 0.2), 'iron', '#35302c', (0, v, 0.012)) for v in (0.06, 0.22)]; k.beam((-0.20, 0.03, 0.012), (0.20, 0.27, 0.012), 0.035, 0.012, L['trim'])
        n = 26; k.put(k.bundle, 'straw', '#d9bd74', np.stack([x + W.rnd.uniform(-0.20, 0.20, n), np.full(n, 0.40), np.full(n, z + 0.0)], 1), rots(W.rnd.uniform(-0.6, 0.6, n), W.rnd.uniform(0.3, 1.2, n), W.rnd.normal(0, 0.4, n)), (1, 1, 0.16), vary=0.2)
        for s in (-0.18, 0.18): k.beam((x + s, 0.72, z + 0.02), (x + s, 0.40, z + 0.02), 0.012, 0.012, '#4a4540', mat='iron')
    for x in (-0.525, 0.325): k.banner(x, 0.34, z + 0.012, 0, 0.17, 0.40)
    k.fence(-1.42, 1.40, 1.42, 1.40, 0.42, 0.47); k.fence(-1.42, 1.40, -1.42, 0.05, 0.42, 0.44); k.fence(1.42, 1.40, 1.42, 0.05, 0.42, 0.44)
    with k.at(0.80, 0, 0.52): k.log((-0.32, 0.12, 0), (0.32, 0.12, 0), 0.12, '#7a5838', low=0); k.lbox(0.66, 0.24, 0.26); k.put(rbox(0.52, 0.02, 0.15, 0.004, 0.2), 'dark', '#2f5866', (0, 0.225, 0)); [k.put(rbox(0.56, 0.03, 0.025, 0.006, 0.2), 'wood', '#9a744a', (0, 0.225, s * 0.085)) for s in (-1, 1)]; [k.beam((s * 0.24, 0, -0.15), (s * 0.24, 0.09, 0.15), 0.05, 0.05, '#6b4a2f') for s in (-1, 1)]
    k.heap(-0.88, 0.62, 0.34, 0.44); k.heap(-0.42, 0.84, 0.19, 0.22); k.beam((-0.62, 0.02, 0.30), (-0.95, 0.72, 0.52), 0.024, 0.024, '#a37c50', True); k.flag(1.25, 0, 0.22, 1.75, 0.56); k.barrel(1.24, -0.22); k.sack(1.02, -0.06, 0.1); k.sack(0.86, 0.02, 0.09); k.cart(0.52, 1.02, 0.12, 'none'); k.tufts(0, 0, 2.8, 2.7, 12 * L['leaves'])

def forge(k, L):
    k.slab(0, 0, 0.1, 2.88, 0.015, 2.78, '#7d7264', 'soil'); body(k, L, -0.42, -0.55, 1.65, 1.25, 0.9, square=True, gap=-0.42, wins=3); z = -0.55 + 0.625 + 0.012; k.door(-0.42, 0.08, z, 0, 0.34, 0.46, L['quoin'], L['trim'], L['door'], steps=1, lantern=True)
    # the furnace and its chimney
    k.walls(0.84, -0.1, -0.55, 0.74, 0.95, 0.82, 'rubble', '#a39d92', quoin=L['quoin']); k.walls(0.84, 0.84, -0.60, 0.50, 0.30, 0.56, 'rubble', '#958f85'); k.walls(0.84, 1.12, -0.60, 0.34, 0.92, 0.34, 'rubble', '#8d877c'); k.block(0.84, 2.02, -0.60, 0.44, 0.075, 0.44, '#8a8276'); k.block(0.84, 0.845, -0.55, 0.80, 0.05, 0.88, L['quoin']); k.put(rbox(0.22, 0.02, 0.22, 0.002, 0.3), 'dark', '#080605', (0.84, 2.085, -0.60)); k.smoke.append([0.84, 2.18, -0.6])
    with k.at(0.84, 0.10, -0.128):
        r = 0.17; k.put(rbox(r * 2, 0.24, 0.02, 0.002, 0.3), 'glow', '#ff6a1c'); k.put(tube(r, r, 0.02, 16, 1), 'glow', '#ff6a1c', (0, 0.24, -0.008), rot(0, Q90)); m = 9; [k.put(rbox(0.09, 0.11, 0.10, 0.012, 0.2, 0.003), 'stone', L['quoin'], (math.sin(a) * (r + 0.01), 0.24 + math.cos(a) * (r + 0.01), 0.02), rot(0, 0, -a), vary=0.1) for a in ((i + 0.5) / m * PI - Q90 for i in range(m))]; [k.put(rbox(0.11 if i % 2 else 0.14, 0.075, 0.10, 0.012, 0.2, 0.003), 'stone', L['quoin'], (s * (r + 0.06), i * 0.08, 0.02), vary=0.1) for s in (-1, 1) for i in range(3)]; [k.put(k.stones[i % 6], 'dark' if i % 3 else 'glow', '#1a1210' if i % 3 else '#ff9a3a', (R(-0.13, 0.13), R(0, 0.05), 0.03), None, (0.06, 0.05, 0.05)) for i in range(12)]; k.put(rbox(0.50, 0.06, 0.14, 0.012, 0.15, 0.003), 'stone', L['quoin'], (0, -0.06, 0.04)); k.lbox(0.52, 0.07, 0.14, -0.065, 0, 0.04, skip='-z-y')
    k.fire.append([0.84, 0.28, -0.06, 0.45])
    # the open workshop roof on posts
    for x in (0.18, 1.28): k.beam((x, 0, 0.66), (x, 0.86, 0.66), 0.075, 0.075, L['trim'], True); k.beam((x, 0.62, 0.66), (x, 0.86, 0.44), 0.045, 0.045, L['trim'], True)
    k.beam((0.10, 0.88, 0.66), (1.36, 0.88, 0.66), 0.075, 0.075, L['trim'], True)
    with k.at(0.73, 1.06, -0.12, 0):
        rs = 'shingle' if L['roofS'] == 'felt' else L['roofS']
        with k.at(0, 0, 0, 0, 0.21): k.cover(rs, 0.68, 0.92, L['roof'] if rs != 'shingle' else '#7a5a40'); k.lbox(1.40, k.TH[rs] + 0.03, 0.92, -0.04, 0, 0.46); [k.beam((u, -0.05, 0.02), (u, -0.05, 0.92), 0.05, 0.045, L['trim'], out=(0, 1, 0)) for u in (-0.55, 0, 0.55)]
    with k.at(0.46, 0, 0.42):
        k.log((0, 0, 0), (0, 0.24, 0), 0.12, '#7a5a3a', low=8); k.put(tube(0.123, 0.123, 0.025, 16, 1, False), 'iron', '#4a4540', (0, 0.18, 0)); P = [(0.10, 0.0), (0.075, 0.03), (0.055, 0.06), (0.14, 0.095), (0.15, 0.13)]
        [k.put(rbox(a[0] * 2, b[1] - a[1] + 0.004, 0.10, 0.008, 0.1), 'iron', '#565a62', (0, 0.24 + a[1], 0)) for a, b in zip(P, P[1:])]; c = tube(0.045, 0.004, 0.16, 10, 1); k.put(c, 'iron', '#565a62', (0.14, 0.345, 0), rot(0, 0, -Q90 - 0.05), (1, 1, 0.9)); k.lbox(0.29, 0.135, 0.11, 0.235); k.lbox(0.16, 0.05, 0.07, 0.32, 0.20); k.beam((-0.06, 0.385, 0.03), (0.12, 0.40, -0.05), 0.02, 0.02, '#a37c50'); k.put(rbox(0.05, 0.05, 0.09, 0.006, 0.1), 'iron', '#8a8f98', (0.12, 0.375, -0.05))
    with k.at(1.0, 0, 0.30): k.barrel(0, 0, 0, 0.13, 0.22, True)
    k.barrel(-1.10, 0.40); k.barrel(-1.12, 0.66); k.crate(-0.78, 0.86, 0.22, 0.2); k.rack(-0.12, 1.08); k.logs(-1.1, 1.08, 2, 0.4, 0.6); k.banner(-1.02, 0.36, z, 0, 0.15, 0.38); k.banner(0.12, 0.36, z, 0, 0.15, 0.38); k.flag(1.28, 0, 1.15, 1.65, 0.52); k.sack(0.90, 0.95, 0.11, col='#5a5048'); k.sack(1.06, 0.86, 0.10, col='#5a5048')
    n = 60; k.put(k.stones[1], 'dark', '#1c1816', np.stack([1.12 + W.rnd.normal(0, 0.08, n), np.full(n, 0.01) + W.rnd.random(n) * 0.07, 0.02 + W.rnd.normal(0, 0.05, n)], 1), None, W.rnd.uniform(0.03, 0.07, (n, 3)), vary=0.3); k.tufts(0, 0, 2.8, 2.7, 8 * L['leaves'])

FRUIT = ['#c94e30', '#e2a93e', '#8aa83e', '#d9803a', '#7c3a62', '#e6d49a']
def stall(k, L, x, z, r, i):
    with k.at(x, 0, z, r):
        for a in (-0.38, 0.38): k.beam((a, 0, -0.26), (a, 0.86, -0.26), 0.045, 0.045, L['beam'], True); k.beam((a, 0, 0.27), (a, 0.70, 0.27), 0.045, 0.045, L['beam'], True); k.beam((a, 0.85, -0.28), (a, 0.68, 0.30), 0.035, 0.035, L['beam'])
        with k.at(0, 0.04, 0.22): k.boards(0.74, 0.27, '#9a744a', False, step=0.09)
        with k.at(0.37, 0.04, 0.02, Q90): k.boards(0.40, 0.27, '#9a744a', False, step=0.09)
        k.lbox(0.75, 0.30, 0.42, 0.02, 0, 0.02, skip='-y'); k.put(rbox(0.82, 0.035, 0.50, 0.008, 0.2), 'wood', '#b98d58', (0, 0.31, 0.02)); k.lbox(0.82, 0.04, 0.50, 0.31, 0, 0.02, skip='-y')
        for q in range(4):
            u = -0.29 + q * 0.195; k.put(rbox(0.17, 0.05, 0.36, 0.006, 0.1), 'wood', '#8a6540', (u, 0.345, 0.03)); k.lbox(0.17, 0.10, 0.36, 0.345, u, 0.03, skip='-y'); c = FRUIT[(i * 2 + q) % 6]; n = 26; k.put(ball(0.030, 0.030, 8, 6, True), 'paint', c, np.stack([u + W.rnd.uniform(-0.06, 0.06, n), 0.40 + W.rnd.uniform(0, 0.035, n), 0.03 + W.rnd.uniform(-0.15, 0.15, n)], 1), vary=0.2)
        with k.at(0, 0, -0.30): m = 7; [k.put(Tpl(*(lambda V, F: (V, F[:, ::-1]))(*grid(np.linspace((j / m - 0.5) * 0.96, ((j + 1) / m - 0.5) * 0.96, 4), np.linspace(0, 1, 12), lambda u, v: np.stack([u, 0.90 - 0.18 * v - 0.030 * np.sin(v * PI) - np.where(v > 0.92, 0.05, 0), v * 0.68 - np.where(v > 0.92, 0.03, 0)], 1)))), 'cloth', '#d8d8d8' if j % 2 == 0 else '#efe4c8', team=1 if j % 2 == 0 else 0, vary=0.02) for j in range(m)]
        Y = lambda v: 0.905 - 0.18 * v - 0.030 * math.sin(v * PI); Vt = [p for j in range(4) for p in ((-0.48, Y(j / 3), -0.30 + j / 3 * 0.68), (0.48, Y(j / 3), -0.30 + j / 3 * 0.68))]; T = [p for j in range(4) for p in ((0, -j / 3 * 0.68), (0.96, -j / 3 * 0.68))]; k.island(Vt, T, [(2 * j, 2 * j + 2, 2 * j + 3, 2 * j + 1) for j in range(3)], keep=True); k.island([(-0.48, 0.67, 0.38), (0.48, 0.67, 0.38), (0.48, 0.725, 0.38), (-0.48, 0.725, 0.38)], [(0, 0), (0.96, 0), (0.96, 0.055), (0, 0.055)], [(0, 1, 2, 3)], keep=True); k.island([(p[0], p[1] - 0.014, p[2]) for p in Vt], T, [(2 * j + 1, 2 * j + 3, 2 * j + 2, 2 * j) for j in range(3)], 0.4, keep=True)

def market(k, L):
    k.slab(0, 0, 0, 2.88, 0.03, 2.88, '#c0b6a2', 'flags'); body(k, L, -0.1, -0.92, 1.9, 0.78, 0.95, square=True, flat=True, gap=-0.1, wins=3, garden=0, floors=1); z = -0.92 + 0.39 + 0.012; k.door(-0.1, 0.08, z, 0, 0.38, 0.42, L['quoin'], L['trim'], L['door'], True, steps=1, lantern=True); k.awning(-0.80, 0.70, z, 0.46, 0.34); k.awning(0.58, 0.70, z, 0.46, 0.34)
    k.well(-0.02, 0.28, L)
    for i, (x, zz, r) in enumerate(((-0.90, 0.22, 0.3), (0.86, 0.08, -0.2), (0.55, 1.02, 0.06), (-0.62, 1.06, -0.1))): stall(k, L, x, zz, r, i)
    k.barrel(1.27, 0.62); k.barrel(1.30, 0.87); k.crate(-1.25, 0.70, 0.22); k.crate(-1.27, -0.32, 0.26); k.crate(-1.25, -0.32, 0.18, 0.1, 0.262); [k.sack(1.24 - i * 0.17, -0.52 + (i % 2) * 0.12, 0.1) for i in range(3)]
    k.put(rbox(0.52, 0.012, 0.80, 0.004, 0.2), 'cloth', '#a8483a', (0.06, 0.032, 0.92), rot(0.25)); [k.put(rbox(0.44, 0.014, 0.03, 0.003, 0.2), 'cloth', '#e6c98a', (0.06 + math.sin(0.25) * v, 0.032, 0.92 + math.cos(0.25) * v), rot(0.25)) for v in (-0.34, -0.2, 0, 0.2, 0.34)]
    for i in range(5): a = i * 1.3; k.put(tube(0.045 - 0.005 * (i % 2), 0.025, 0.10 + 0.03 * (i % 3), 12, 3), 'clay', '#b8683c', (0.06 + math.cos(a) * 0.13, 0.04, 0.92 + math.sin(a) * 0.22));
    with k.at(0.06, 0.03, 0.92, 0.25): k.lbox(0.30, 0.10, 0.50, 0, 0, 0, dens=0.8, skip='-y')
    k.flag(1.22, 0, -1.18, 1.95, 0.56); k.bush(1.34, -0.9, 0.12); k.tufts(0, 0, 2.85, 2.85, 8 * L['leaves'])

def workyard(k, L):
    k.slab(0, 0, 0, 2.88, 0.015, 2.88, '#a08966', 'soil'); body(k, L, 0, -0.88, 2.5, 0.9, 1.05, square=True, wins=0, dormer=1, poor=True, floors=1, side=True); z = -0.418
    k.put(rbox(0.98, 0.82, 0.02, 0.002, 0.4), 'dark', '#120c08', (0, 0.08, z + 0.004))
    for s in (-1, 1):
        k.beam((s * 0.53, 0.06, z + 0.03), (s * 0.53, 0.96, z + 0.03), 0.09, 0.09, L['trim'])
        with k.at(s * 0.55, 0.08, z + 0.05, s * -0.55):
            with k.at(s * 0.25, 0, 0): k.boards(0.48, 0.80, L['door'], True, step=0.10); [k.put(rbox(0.47, 0.035, 0.014, 0.003, 0.2), 'iron', '#35302c', (0, v, 0.012)) for v in (0.12, 0.62)]; k.beam((-0.20, 0.14, 0.010), (0.20, 0.62, 0.010), 0.045, 0.014, L['trim']); k.lbox(0.49, 0.81, 0.045, skip='-y')
        k.window(s * 1.02, 0.46, z, 0, 0.13, 0.18, L['trim'], None, L['arch'])
    k.beam((-0.68, 0.99, z + 0.035), (0.68, 0.99, z + 0.035), 0.10, 0.10, L['trim'])
    # the half-built stone thrower
    with k.at(-0.62, 0, 0.55, 0.08):
        for zz in (-0.24, 0.24):
            k.beam((-0.52, 0.10, zz), (0.52, 0.10, zz), 0.09, 0.09, L['beam'], True); [k.beam((s * 0.34, 0.12, zz), (0, 1.18, zz), 0.075, 0.075, L['beam'], True) for s in (-1, 1)]; k.beam((-0.2, 0.55, zz), (0.2, 0.55, zz), 0.05, 0.05, L['beam'], True)
            for x in (-0.36, 0.36):
                with k.at(x, 0.12, zz * 1.36, 0, Q90): k.put(tube(0.12, 0.12, 0.045, 20, 1), 'wood', '#7d5b3c', (0, -0.022, 0)); k.put(tube(0.123, 0.123, 0.034, 20, 1, False), 'iron', '#4a4540', (0, -0.017, 0)); k.put(tube(0.03, 0.03, 0.07, 10, 1), 'iron', '#4a4540', (0, -0.035, 0)); k.ltube(0.122, 0.122, 0.05, 10, -0.025); k.island([(math.sin(i * PI / 5 + PI / 10) * 0.122, -0.025, -math.cos(i * PI / 5 + PI / 10) * 0.122) for i in range(10)], [(math.sin(i * PI / 5 + PI / 10) * 0.122, math.cos(i * PI / 5 + PI / 10) * 0.122) for i in range(10)], [tuple(range(10))])
        k.log((0, 1.14, -0.34), (0, 1.14, 0.34), 0.05, L['beam'], low=7); k.beam((0.62, 0.78, 0), (-0.72, 1.36, 0), 0.085, 0.085, '#a37a4c', True); [k.put(tube(0.056, 0.056, 0.03, 4, 1, False), 'rope', '#c2a878', (0.62 - 1.34 * q, 0.78 + 0.58 * q, 0), rot(0, 0, 1.16)) for q in (0.2, 0.5, 0.75)]
        k.put(rbox(0.26, 0.24, 0.26, 0.01, 0.1, 0.002), 'wood', '#8a6540', (0.58, 0.48, 0)); [k.put(rbox(0.27, 0.03, 0.27, 0.004, 0.1), 'iron', '#4a4540', (0.58, 0.48 + v, 0)) for v in (0.02, 0.19)]; k.lbox(0.28, 0.25, 0.28, 0.475, 0.58); k.put(swept([(-0.70, 1.33, 0.0), (-0.68, 0.95, 0.03), (-0.62, 0.55, 0.0), (-0.52, 0.24, 0.02), (-0.36, 0.16, 0)], 0.012), 'rope', '#c2a878'); k.beam((-0.70, 1.33, 0), (-0.60, 0.5, 0), 0.02, 0.02, '#c2a878', True, mat='rope')
    for x, zz, y in ((0.74, 0.44, 0), (0.80, 0.50, 0.075), (0.76, 0.46, 0.15)):
        with k.at(x, y, zz, R(0, 3)): k.put(tube(0.26, 0.26, 0.065, 26, 1, False), 'wood', '#7d5b3c'); k.put(tube(0.215, 0.215, 0.066, 26, 1, False), 'wood', '#6a4a2e'); k.put(tube(0.262, 0.262, 0.05, 26, 1, False), 'iron', '#4a4540', (0, 0.008, 0)); [k.put(tube(q, q, 0.001, 26, 1), 'wood' if q > 0.22 else 'dark', '#7d5b3c' if q > 0.22 else '#1c140e', (0, 0.064 if q > 0.22 else 0.02, 0)) for q in (0.26, 0.215)]; k.put(tube(0.055, 0.055, 0.085, 12, 1), 'wood', '#5a3e26'); [k.beam((math.cos(a) * 0.04, 0.045, math.sin(a) * 0.04), (math.cos(a) * 0.235, 0.045, math.sin(a) * 0.235), 0.03, 0.03, '#8a6540') for a in np.arange(8) * PI / 4]; k.ltube(0.262, 0.262, 0.068, 13)
    k.logs(0.75, 1.12, 3, 0.1); k.crate(-1.2, 1.18, 0.26); k.crate(-1.22, -0.16, 0.22, 0.1); k.barrel(0.24, 0.18); k.rack(0.10, 1.22); k.flag(1.28, 0, 0, 1.85, 0.56); k.banner(-1.02, 0.86, z, 0, 0.0001, 0.0001) if False else None; k.banner(-0.78, 0.30, z, 0, 0.18, 0.44) if False else None; k.banner(1.262, 0.30, -0.88, Q90, 0.22, 0.48); k.tufts(0, 0, 2.8, 2.8, 12 * L['leaves'])

def tower_(k, L):
    t = tower(k, L, 0, 0, 0.36, 1.95, slits=()); k.door(0, 0.38, 0.372, 0, 0.18, 0.26, L['quoin'], L['trim'], L['door']); [k.block(0, i * 0.12 - 0.05, 0.66 - i * 0.085, 0.30, 0.17, 0.17, '#aaa294') for i in range(3)]; k.banner(0, 1.08, 0.378, 0, 0.22, 0.56); k.banner(0.378, 1.08, 0, Q90, 0.22, 0.56); k.brazier(0.42, 0, 0.44); k.tufts(0, 0, 0.85, 0.85, 9 * L['leaves']); k.flag(0, t - 0.2, 0, 0.55, 0.34)

def wall(k, L):
    """Where a wall turns, ends or branches: a stout square block."""
    st, c = L['stoneS'], L['stone']
    k.walls(0, -0.4, 0, 0.98, 1.30, 0.98, st, c, quoin=L['quoin']); k.walls(0, -0.4, 0, 1.06, 0.56, 1.06, L['baseS'], L['base'])
    k.put(rbox(1.08, 0.07, 1.08, 0.014, 0.12, 0.003), 'stone', L['quoin'], (0, 0.87, 0)); k.lbox(1.08, 0.075, 1.08, 0.87); paving(k, 0, 0.945, 0, 1.0, 1.0, L['base']); merlons(k, 0, 0.94, 0, 0.94, 0.94, 0.18, L['quoin'])
    if L['leaves'] > 0.6: k.ivy(0.1, 0, 0.55, 0.7, 0.62)
    k.green.append(['tuft', -0.3, -0.02, 0.58, 4, 0.3, 0.24, '#e0eab8', 0.3]); k.green.append(['tuft', 0.32, -0.02, 0.57, 4, 0.26, 0.2, '#e0eab8', 1.3])

def paving(k, x, y, z, w, d, col):
    with k.at(x, y - 0.004, z + d / 2, 0, -Q90): k.lay(w, d, col, 'ashlar')

def wallx(k, L, turn=0.0):
    """A straight stretch. The stones run on past both ends, so that stretches side by side read as one wall."""
    st, c = L['stoneS'], L['stone']; T, H, far = 0.70, 0.80, 1.7
    with k.at(0, 0, 0, turn):
        k.lbox(1.0, H + 0.4, T, -0.4, skip='-x+x-y'); k.lbox(1.0, H + 0.4, T, -0.4, skip='+z-z+y-y', dens=0.15); k.lbox(1.0, 0.56, T + 0.13, -0.4, skip='-x+x-y'); k.put(rbox(far, H + 0.36, T - 0.03, 0.01, 0.6), 'stone', rgb(c) * 0.7, (0, -0.4, 0)); k.put(rbox(far, 0.53, T + 0.10, 0.01, 0.6), 'stone', rgb(L['base']) * 0.7, (0, -0.4, 0))
        for ry in (0, PI):
            with k.at(0, 0, 0, ry):
                with k.at(0, -0.4, T / 2): k.lay(far, H + 0.4, c, st)
                with k.at(0, -0.4, T / 2 + 0.065): k.lay(far, 0.55, L['base'], L['baseS'])
                k.put(rbox(far / 6 - 0.006, 0.06, 0.09, 0.012, 0.12, 0.003), 'stone', L['quoin'], [((i - 2.5) * far / 6, H - 0.055, T / 2 + 0.01) for i in range(6)], vary=0.09); k.lbox(1.0, 0.065, 0.10, H - 0.055, 0, T / 2 + 0.005, skip='-x+x')
                for u in (-0.75, -0.25, 0.25, 0.75):
                    k.put(rbox(0.25, 0.19, 0.13, 0.014, 0.10, 0.004), 'stone', L['quoin'], (u, H, T / 2 - 0.035), vary=0.12); k.put(rbox(0.29, 0.045, 0.175, 0.012, 0.15, 0.003), 'stone', rgb(L['quoin']) * 1.08, (u, H + 0.19, T / 2 - 0.035), vary=0.08)
                    if abs(u) < 0.5: k.lbox(0.28, 0.235, 0.155, H, u, T / 2 - 0.035, skip='-y')
        paving(k, 0, H, 0, far, T, L['base'])
        if L['leaves'] > 0.9 and not turn: k.ivy(-0.15, 0, T / 2 + 0.075, 0.55, 0.5)
        k.green.append(['tuft', *k.out((-0.28, -0.02, T / 2 + 0.12)), 4, 0.28, 0.22, '#e0eab8', 0.3]); k.green.append(['tuft', *k.out((0.3, -0.02, T / 2 + 0.11)), 4, 0.24, 0.19, '#e0eab8', 1.3])

def wallz(k, L): wallx(k, L, Q90)

def gate(k, L):
    st, c = L['stoneS'], L['stone']
    for s in (-1, 1): k.walls(s * 0.40, -0.4, 0, 0.26, 1.80, 0.92, st, c); k.walls(s * 0.40, -0.4, 0, 0.32, 0.62, 1.0, L['baseS'], L['base'])
    k.walls(0, 0.92, 0, 1.06, 0.46, 0.90, st, c); k.put(rbox(1.16, 0.07, 0.98, 0.014, 0.12, 0.003), 'stone', L['quoin'], (0, 1.36, 0)); k.lbox(1.16, 0.075, 0.98, 1.36); merlons(k, 0, 1.43, 0, 1.0, 0.82, 0.17, L['quoin'])
    for ry in (0, PI):
        with k.at(0, 0, 0, ry):
            r = 0.27; m = 9
            for i in range(m): a = (i + 0.5) / m * PI - Q90; k.put(rbox(0.105, 0.13 * (1.2 if i == 4 else 1), 0.09, 0.012, 0.15, 0.003), 'stone', L['quoin'], (math.sin(a) * r, 0.66 + math.cos(a) * r, 0.44), rot(0, 0, -a), vary=0.1)
            k.put(Tpl(*grid(np.linspace(-1, 1, 21), np.linspace(0, 1, 5), lambda u, v: np.stack([u * r, 0.66 + np.sqrt(np.maximum(0, 1 - u * u)) * r + v * (0.96 - 0.66 - np.sqrt(np.maximum(0, 1 - u * u)) * r), np.full_like(u, 0.437)], 1))), 'stone', c)
            k.door(0, 0.02, 0.05, 0, 0.52, 0.64, None, L['trim'], L['door'], True); [k.put(tube(0.009, 0.009, 0.94, 6, 1), 'iron', '#3a3532', (u, 0.02, 0.10)) for u in ()]
            k.island([(-0.28, 0.0, 0.075), (0.28, 0.0, 0.075), (0.28, 0.94, 0.075), (-0.28, 0.94, 0.075)], [(0, 0), (0.56, 0), (0.56, 0.94), (0, 0.94)], [(0, 1, 2, 3)], keep=True); k.banner(0, 0.99, 0.455, 0, 0.26, 0.34)
    k.brazier(-0.38, 1.43, 0.30); k.flag(0.40, 1.42, 0.0, 0.8, 0.40)
    if L['leaves'] > 0.6: k.ivy(0.42, 0, 0.52, 0.25, 1.1)

def keep(k, L):
    st, c = L['stoneS'], L['stone']; k.walls(0, -0.35, 0, 3.62, 0.72, 3.62, L['baseS'], L['base'], quoin=L['quoin']); k.block(0, 0.355, 0, 3.52, 0.07, 3.52, '#aaa294'); k.walls(0, 0.40, 0, 2.5, 2.28, 2.5, st, c); k.put(rbox(2.60, 0.085, 2.60, 0.018, 0.12, 0.003), 'stone', L['quoin'], (0, 1.44, 0)); k.lbox(2.60, 0.09, 2.60, 1.44, skip='')
    with k.at(0, 2.44, 0): k.four(2.5, 0.22, 2.5, lambda a, b, ry: [k.put(rbox(0.12, 0.11, 0.07 + q * 0.07, 0.014, 0.15, 0.002), 'stone', L['quoin'], (-1.0 + i * 0.333, q * 0.11, 0.03 + q * 0.03), vary=0.1) for i in range(7) for q in range(2)])
    k.block(0, 2.66, 0, 2.78, 0.13, 2.78, L['quoin']); merlons(k, 0, 2.79, 0, 2.64, 2.64, 0.22, L['quoin']); body(k, L, 0, -0.05, 1.35, 1.1, 0.8, y=2.66, square=True, ivy=False, dormer=1, floors=1)
    for a in (-1, 1):
        for b in (-1, 1): tower(k, L, a * 1.32, b * 1.32, 0.42, 3.25 if a * b > 0 else 2.9, True, ivy=b > 0)
    # the gatehouse
    k.walls(0, 0.40, 1.32, 1.06, 1.18, 0.24, 'ashlar', L['quoin']); k.door(0, 0.44, 1.452, 0, 0.60, 0.52, L['quoin'], L['trim'], L['door'], True); k.block(0, 1.56, 1.33, 1.14, 0.07, 0.32, L['quoin']); merl = [(-0.45), (-0.15), (0.15), (0.45)]; [k.block(u, 1.63, 1.40, 0.17, 0.17, 0.12, L['quoin']) for u in merl]
    with k.at(0, 0.42, 1.52, 0, 0.42): k.boards_ = None; [k.put(rbox(0.9, 0.05, 0.10, 0.006, 0.15, 0.002), 'wood', '#8a6540', (0, -0.05, 0.06 + i * 0.106), vary=0.14) for i in range(9)]; k.lbox(0.92, 0.07, 0.98, -0.06, 0, 0.48); [k.beam((s * 0.42, 0.02, 0.0), (s * 0.42, 0.02, 0.96), 0.05, 0.05, L['trim'], out=(0, 1, 0)) for s in (-1, 1)]
    for s in (-1, 1): k.window(s * 0.72, 1.74, 1.262, 0, 0.16, 0.24, L['trim'], None, L['quoin']); k.banner(s * 0.72, 0.62, 1.262, 0, 0.30, 0.76); k.window(1.262, 1.74, s * 0.40, Q90, 0.16, 0.24, L['trim'], None, L['quoin']); k.brazier(s * 0.66, 0.42, 1.62)
    k.window(0, 1.86, 1.262, 0, 0.22, 0.28, L['trim'], None, L['quoin']); k.banner(1.262, 0.58, 0, Q90, 0.36, 0.80); k.flag(0, 4.05 if L.get('dome') else 4.35, -0.05, 0.95, 0.66); [k.window(1.262, 0.80, s * 0.62, Q90, 0.10, 0.18, L['trim'], None, L['quoin'], lattice=False) for s in (-1, 1)]
    k.tufts(0, 0, 3.62, 3.62, 34 * L['leaves']); k.bush(1.9, 0.5, 0.16); k.bush(-0.9, 1.86, 0.15); k.barrel(1.05, 1.70); k.crate(1.30, 1.76, 0.2, 0.3)
    if L['leaves'] > 0.6: k.ivy(1.27, 0.4, -0.2, 1.0, 1.9, Q90)

def ring(k, n, r, y, t, mat, col, S, vary=0.1, off=0.0): a = (np.arange(n) + off) / n * 2 * PI; k.put(t, mat, col, np.stack([np.sin(a) * r, np.full(n, y), np.cos(a) * r], 1), rots(a, np.zeros(n), np.zeros(n)), S, vary=vary)
def drum(k, r0, r1, h, y, col, ash=False, n=16):
    """A round tower wall of stones."""
    q = 0.0; j = 0
    while q < h - 0.02:
        c = min(R(0.13, 0.17), h - q); c = h - q if h - q - c < 0.05 else c; r = r0 + (r1 - r0) * (q + c / 2) / h; m = int(2 * PI * r / R(0.24, 0.30)); T = k.ashlar if ash else k.stones; a = (np.arange(m) + R(0, 1)) / m * 2 * PI; w = 2 * PI * r / m; base = rgb(col) * (1 + W.rnd.uniform(-0.12, 0.12, (m, 1))); pick = W.rnd.integers(0, len(T), m)
        for i, t in enumerate(T):
            s = pick == i
            if s.any(): k.put(t, 'stone', base[s], np.stack([np.sin(a[s]) * (r - 0.045), np.full(s.sum(), y + q), np.cos(a[s]) * (r - 0.045)], 1), rots(a[s], np.zeros(s.sum()), np.zeros(s.sum())), (w - 0.012, c - 0.011, 0.11))
        q += c; j += 1
    k.put(tube(r0 - 0.03, r1 - 0.03, h, 40, 2, False), 'plaster', rgb(col) * 0.55, (0, y, 0)); k.ltube(r0 + 0.012, r1 + 0.012, h, n, y, False, m=3)

def beacon(k, L):
    k.walls(0, -0.4, 0, 3.72, 0.62, 3.72, 'ashlar', '#b9b1a2', quoin=L['quoin']); k.slab(0, 0, 0, 3.66, 0.235, 3.66, '#b7ad9a', 'flags'); k.walls(0, 0.22, 0, 2.9, 0.24, 2.9, 'ashlar', '#c8c0b0'); k.put(rbox(2.98, 0.05, 2.98, 0.014, 0.15, 0.003), 'stone', L['quoin'], (0, 0.44, 0)); k.lbox(2.98, 0.05, 2.98, 0.44, skip='-y'); k.walls(0, 0.48, 0, 2.4, 0.18, 2.4, L['stoneS'], L['stone']); k.put(rbox(2.46, 0.05, 2.46, 0.014, 0.15, 0.003), 'stone', L['quoin'], (0, 0.64, 0)); k.lbox(2.46, 0.05, 2.46, 0.64, skip='-y')
    for i in range(6): k.block(0, -0.10 + i * 0.13, 1.86 - i * 0.115, 1.12 - i * 0.05, 0.14, 0.20, '#cfc7b7')
    for s in (-1, 1): k.block(s * 0.66, 0.0, 1.62, 0.16, 0.42, 0.60, L['quoin']); k.put(ball(0.075, 0.075, 14, 8, True), 'stone', L['quoin'], (s * 0.66, 0.50, 1.80));
    drum(k, 1.02, 0.74, 2.55, 0.68, L['stone'], L['stoneS'] == 'ashlar');
    for y, r in ((1.40, 0.955), (2.30, 0.86)): ring(k, 26, r, y, k.ashlar[1], 'stone', L['quoin'], (2 * PI * r / 26 - 0.008, 0.095, 0.10)); k.ltube(r + 0.052, r + 0.050, 0.095, 16, y)
    ring(k, 14, 0.78, 3.00, rbox(1, 1, 1, 0.1, 0.4), 'stone', L['quoin'], (0.11, 0.11, 0.16)); ring(k, 14, 0.84, 3.11, rbox(1, 1, 1, 0.1, 0.4), 'stone', L['quoin'], (0.11, 0.12, 0.24)); k.ltube(0.80, 0.97, 0.24, 14, 2.99, False)
    k.put(tube(1.0, 1.04, 0.14, 40, 1), 'stone', L['quoin'], (0, 3.22, 0)); k.ltube(1.0, 1.045, 0.145, 16, 3.22)
    for i in range(12):
        a = i / 12 * 2 * PI
        with k.at(0, 0, 0, a): k.put(rbox(0.23, 0.22, 0.12, 0.014, 0.1, 0.004), 'stone', L['quoin'], (0, 3.36, 0.95), vary=0.1); k.put(rbox(0.27, 0.045, 0.16, 0.012, 0.15, 0.002), 'stone', L['quoin'], (0, 3.58, 0.95)); k.lbox(0.26, 0.265, 0.15, 3.36, 0, 0.95, skip='-y')
    # the fire bowl
    k.put(tube(0.38, 0.80, 0.42, 40, 5), 'gold', '#a37c3e', (0, 3.38, 0)); k.put(tube(0.80, 0.83, 0.06, 40, 1), 'gold', '#d8a94a', (0, 3.78, 0)); k.ltube(0.40, 0.82, 0.42, 16, 3.37, False); k.ltube(0.82, 0.835, 0.075, 16, 3.77, True); [k.put(ball(0.035, 0.03, 10, 5, True), 'gold', '#e8c06a', (math.sin(a) * 0.80, 3.74, math.cos(a) * 0.80)) for a in np.arange(20) / 20 * 2 * PI]
    n = 130; a, r = W.rnd.random(n) * 6.28, np.sqrt(W.rnd.random(n)) * 0.70; gl = W.rnd.random(n) < 0.5
    for m, cc, sel in (('glow', '#ff6a18', gl), ('dark', '#1c1210', ~gl)): k.put(k.stones[2], m, cc, np.stack([np.cos(a[sel]) * r[sel], np.full(sel.sum(), 3.81), np.sin(a[sel]) * r[sel]], 1), None, W.rnd.uniform(0.07, 0.14, (sel.sum(), 3)), vary=0.3)
    for i in range(10): b = i * 0.628; k.log((math.sin(b) * 0.56, 3.84, math.cos(b) * 0.56), (math.sin(b) * 0.06, 4.46, math.cos(b) * 0.06), 0.045, '#5a3b26' if i % 3 else '#2c1c14', low=6)
    k.fire.append([0, 3.98, 0, 2.2])
    for i in range(4):
        b = i * Q90 + PI / 4; x, z = math.sin(b) * 1.75 * 1.0, math.cos(b) * 1.75
        with k.at(x, 0, z): k.walls(0, 0.22, 0, 0.40, 0.26, 0.40, 'ashlar', '#aaa294'); k.walls(0, 0.47, 0, 0.27, 1.10, 0.27, L['stoneS'], L['stone'], quoin=L['quoin']); k.block(0, 1.56, 0, 0.40, 0.085, 0.40, L['quoin']); k.brazier(0, 1.64, 0, 1.15); k.banner(0, 0.62, 0.145, 0, 0.17, 0.72); k.banner(0.145, 0.62, 0, Q90, 0.17, 0.72)
    lean = math.atan2(0.28, 2.55)
    for i in range(4):
        with k.at(0, 0, 0, i * Q90):
            with k.at(0, 1.52, 0.955, 0, -lean): k.banner(0, 0, 0, 0, 0.44, 0.76) if i else k.banner(0, 0.28, -0.008, 0, 0.40, 0.48)
        with k.at(0, 0, 0, i * Q90 + PI / 4):
            with k.at(0, 2.44, 0.852, 0, -lean): k.window(0, 0, 0, 0, 0.12, 0.22, L['trim'], None, L['quoin'], lattice=False)
    k.walls(0, 0.64, 0.92, 0.74, 0.80, 0.30, 'ashlar', L['quoin']); k.door(0, 0.69, 1.082, 0, 0.42, 0.46, L['quoin'], L['trim'], L['door'], True); k.block(0, 1.42, 0.93, 0.82, 0.07, 0.36, L['quoin'])
    k.tufts(0, 0, 3.7, 3.7, 38 * L['leaves'])
    if L['leaves'] > 0.6: k.ivy(0.55, 0.68, 0.80, 0.55, 1.6, 0.6)

def ruin(k, L):
    """What is left when a building comes down, drawn three tiles wide: a corner of wall still up, stones, roof and broken beams."""
    k.slab(0, 0, 0, 2.7, 0.012, 2.7, '#6f6048', 'soil'); st, c = L['stoneS'], L['stone']
    for x, z, w, h, d in ((-0.95, -0.95, 0.95, 0.62, 0.20), (-1.32, -0.62, 0.20, 0.95, 0.85), (-1.32, -0.05, 0.20, 0.42, 0.40), (-0.22, -0.95, 0.55, 0.28, 0.20), (0.95, 0.90, 0.50, 0.30, 0.20), (1.10, 0.62, 0.20, 0.46, 0.42)): k.walls(x, -0.1, z, w, h + 0.1, d, st, c)
    def mound(x, z, r, h, n, stone=True):
        P = [];
        for i in range(n): a, q = R(0, 6.283), math.sqrt(R(0, 1)) * 0.97; P.append((x + math.sin(a) * q * r, max(0.0, h * (1 - q * q)) * R(0.78, 0.90) - 0.065, z + math.cos(a) * q * r))
        P = np.array(P); m = len(P); T = rots(W.rnd.uniform(0, 6.28, m), W.rnd.normal(0, 0.5, m), W.rnd.normal(0, 0.5, m))
        for j in range(6): w = np.arange(m) % 6 == j; k.put(k.stones[j], 'stone', c if j % 2 else L['base'], P[w], T[w], W.rnd.uniform(0.085, 0.165, (w.sum(), 3)) * [1.3, 0.85, 1.0], vary=0.22)
        V, F = grid(np.linspace(0, 1, 9), np.linspace(0, 2 * PI, 25), lambda u, v: np.stack([x + np.sin(v) * u * r * 1.0, h * (1 - u * u) * 0.86 - 0.01, z + np.cos(v) * u * r * 1.0], 1)); k.put(Tpl(V, F[:, ::-1]), 'soil', '#8a745a'); n = 10; ring = lambda q, y: [(x + math.sin(i / n * 2 * PI) * r * q, y, z + math.cos(i / n * 2 * PI) * r * q) for i in range(n + 1)]
        Q = (1.13, 0.88, 0.58, 0.28); V = sum([ring(q, 0.05 + 0.90 * h * max(0, 1 - q * q)) for q in Q], []) + [(x, h * 0.90 + 0.05, z)]; U = [(p[0], -p[2]) for p in V]; e = n + 1; k.island(V, U, [(j * e + i, j * e + i + 1, (j + 1) * e + i + 1, (j + 1) * e + i) for j in range(3) for i in range(n)] + [(3 * e + i, 3 * e + i + 1, 4 * e) for i in range(n)], keep=True)
    mound(-0.25, -0.15, 1.00, 0.50, 560); mound(0.72, 0.30, 0.62, 0.30, 170); mound(-0.72, 0.85, 0.46, 0.20, 50); mound(0.62, -0.80, 0.50, 0.22, 60)
    rs, rc = L['roofS'], L['roof']
    for x, y, z, ry, rx, w, l in ((0.10, 0.40, 0.30, 0.5, 0.42, 0.48, 0.62), (-0.62, 0.26, 0.20, -0.8, 0.50, 0.36, 0.50), (0.86, 0.16, -0.38, 1.9, 0.30, 0.32, 0.46)):
        with k.at(x, y, z, ry, rx): k.cover(rs, w, l, rc); k.lbox(2 * w, k.TH[rs] + 0.03, l, -0.045, 0, l / 2)
    for i in range(15):
        a = R(0, 6.283); q = R(0.1, 0.95); x, z = math.sin(a) * q - 0.1, math.cos(a) * q; b = R(0, 6.283); l = R(0.35, 0.8); t = R(0.05, 0.6); k.beam((x, 0.28 * (1 - q) + 0.10, z), (x + math.sin(b) * l * math.cos(t), 0.28 * (1 - q) + 0.10 + l * math.sin(t), z + math.cos(b) * l * math.cos(t)), 0.065, 0.075, '#33281e' if i % 3 else L['beam'], i % 2 == 0)
    k.barrel(1.18, -0.30); k.crate(-1.05, 1.15, 0.18, 0.7); k.tufts(0, 0, 2.6, 2.6, 16 * L['leaves'])

# -- the wooden defences ------------------------------------------------------------------------------
def stake(k, x, z, h, r=0.074, low=True):
    """A pointed log standing in the ground."""
    c = ['#8a6a48', '#7d5d3e', '#94744f', '#86674a'][W.rnd.integers(4)]; t = (x + R(-0.008, 0.008), h, z + R(-0.008, 0.008)); k.log((x, -0.35, z), t, r, c, ends=False, low=0)
    with k.at(*t): k.put(tube(r * 0.98, 0.012, 0.17, 12, 3), 'wood', '#c39c6a', vary=0.12)
    if low:
        with k.at(x, 0, z): k.ltube(r * 1.02, r * 1.02, h + 0.2, 6, -0.2, False); k.ltube(r * 1.02, 0.008, 0.17, 6, h, False)

def palisade(k, L):
    """Where a palisade turns, ends or branches: a ring of stakes around a heap of earth."""
    s = 0.40
    for i in range(6):
        u = -s + i * s / 2.5
        for a, b in ((u, s), (s, -u), (-u, -s), (-s, u)):
            if i < 5: stake(k, a, b, 0.86 + R(-0.05, 0.05), 0.078)
    k.put(Tpl(*(lambda V, F: (V, F[:, ::-1]))(*grid(np.linspace(-0.36, 0.36, 30), np.linspace(-0.36, 0.36, 30), lambda u, v: np.stack([u, 0.60 + 0.03 * np.sin(u * 17) * np.sin(v * 15), v], 1)))), 'soil', '#8a6e4c'); k.lbox(0.74, 0.62, 0.74, 0.0, skip='-x+x-z+z-y')
    for y in (0.26, 0.60):
        for ry in range(4):
            with k.at(0, y, 0, ry * Q90): k.beam((-0.50, 0, s + 0.085), (0.50, 0, s + 0.085), 0.055, 0.04, '#6b4d33', True); [k.put(tube(0.05, 0.05, 0.05, 10, 1, False), 'rope', '#c2a878', (u, -0.025, s + 0.08), rot(0, 0, Q90)) for u in (-0.24, 0.24)]
    k.barrel(-0.05, 0.06, 0.60, 0.085, 0.2); k.tufts(0, 0, 0.95, 0.95, 7 * L['leaves'])

def palisadex(k, L, turn=0.0):
    """A straight stretch of stakes; it runs on a little past both ends so that the light at the seams is right."""
    with k.at(0, 0, 0, turn):
        n = 7
        for i in range(-2, n + 2): u = -0.5 + (i + 0.5) / n; stake(k, u, R(-0.012, 0.012), 0.84 + R(-0.06, 0.06), 0.077, 0 <= i < n)
        k.put(rbox(1.5, 1.05, 0.05, 0.004, 0.5), 'dark', '#2a1c12', (0, -0.3, 0))
        for ry in (0, PI):
            with k.at(0, 0, 0, ry):
                for y in (0.24, 0.60): k.beam((-0.75, y, 0.088), (0.75, y, 0.088), 0.06, 0.045, '#6b4d33'); k.lbox(1.0, 0.06, 0.045, y - 0.03, 0, 0.088, skip='-x+x')
                for u in (-0.36, 0.07, 0.36): k.put(tube(0.045, 0.045, 0.055, 10, 1, False), 'rope', '#c2a878', (u, 0.60, 0.085), rot(0, 0, Q90))
                k.put(Tpl(*(lambda V, F: (V, F[:, ::-1]))(*grid(np.linspace(-0.75, 0.75, 50), np.linspace(0, 1, 10), lambda u, v: np.stack([u, 0.10 * (1 - v) ** 1.4 + 0.012 * np.sin(u * 19 + v * 5) - 0.012, 0.06 + v * 0.20], 1)))), 'soil', '#8a7350')
                k.island([(-0.5, 0.10, 0.06), (0.5, 0.10, 0.06), (0.5, 0.025, 0.15), (-0.5, 0.025, 0.15), (0.5, 0.0, 0.27), (-0.5, 0.0, 0.27)], [(0, 0), (1, 0), (1, 0.12), (0, 0.12), (1, 0.24), (0, 0.24)], [(3, 2, 1, 0), (5, 4, 2, 3)], keep=True, fade=[1, 1, 1, 1, 0, 0])
                k.green.append(['tuft', *k.out((R(-0.35, -0.1), -0.02, 0.17)), 4, 0.24, 0.2, '#e0eab8', 0.3]); k.green.append(['tuft', *k.out((R(0.1, 0.36), -0.02, 0.16)), 5, 0.24, 0.24, '#e0eab8', 1.3])

def palisadez(k, L): palisadex(k, L, Q90)

def picket(k, L):
    """The gate in a palisade: two tall posts, a beam across, a door of pointed planks."""
    for s in (-1, 1):
        stake(k, s * 0.455, 0, 0.84, 0.077)
        k.log((s * 0.335, -0.4, 0), (s * 0.335, 1.34, 0), 0.085, '#7a5a3c', low=7)
        with k.at(s * 0.335, 1.33, 0): k.put(tube(0.10, 0.02, 0.13, 12, 2), 'wood', L['roof'] if L['roofS'] != 'felt' else '#8a4a2c'); k.ltube(0.10, 0.02, 0.13, 7, 0)
        for y in (0.30, 0.95): k.put(tube(0.092, 0.092, 0.05, 14, 1, False), 'iron', '#4a4540', (s * 0.335, y, 0))
        for z in (-1, 1): k.beam((s * 0.335, 0.0, z * 0.34), (s * 0.335, 0.62, z * 0.06), 0.065, 0.065, '#6b4d33', True)
    k.log((-0.47, 1.16, 0), (0.47, 1.16, 0), 0.068, '#7a5a3c', low=7); k.log((-0.40, 1.00, 0), (0.40, 1.00, 0), 0.045, '#6b4d33', low=6)
    with k.at(0, 0.03, 0): k.put(rbox(0.50, 0.80, 0.02, 0.003, 0.4), 'dark', '#21160e'); k.lbox(0.52, 0.82, 0.10, skip='-y')
    for ry in (0, PI):
        with k.at(0, 0.03, 0, ry):
            for i in range(6): u = -0.21 + i * 0.084; h = 0.80 + 0.07 * (1 - abs(u) / 0.21); k.put(rbox(0.078, h - 0.05, 0.035, 0.006, 0.12, 0.002), 'wood', L['door'], (u, 0, 0.03), vary=0.16); k.put(tube(0.05, 0.006, 0.07, 4, 1), 'wood', L['door'], (u, h - 0.05, 0.03), rot(PI / 4), (1.08, 1, 0.5))
            for y in (0.16, 0.60): k.beam((-0.24, y, 0.055), (0.24, y, 0.055), 0.065, 0.025, '#5f452e'); k.put(ball(0.010, 0.008, 6, 3), 'iron', '#4a443e', [((i - 2.5) * 0.084, y, 0.070) for i in range(6)], rot(0, Q90))
            k.beam((-0.21, 0.18, 0.052), (0.21, 0.58, 0.052), 0.05, 0.02, '#5f452e'); k.put(tube(0.032, 0.032, 0.008, 12, 1, False), 'iron', '#3a3532', (0.04, 0.42, 0.075), rot(0, Q90))
    for ry in (0, PI):
        with k.at(0, 0, 0, ry): k.banner(0, 0.88, 0.075, 0, 0.18, 0.25)
    k.green.append(['tuft', -0.45, -0.02, 0.2, 4, 0.24, 0.2, '#e0eab8', 0.3]); k.green.append(['tuft', 0.46, -0.02, 0.2, 5, 0.24, 0.24, '#e0eab8', 1.3]); k.green.append(['tuft', 0.46, -0.02, -0.2, 4, 0.24, 0.24, '#e0eab8', 2.3])

# -- the abbey, the college and the harbour -----------------------------------------------------------
def flame(k, x, y, z, s=1.0):
    """The sign of the hearth-keepers: a golden flame in a ring."""
    with k.at(x, y, z):
        k.put(tube(0.016 * s, 0.012 * s, 0.13 * s, 8, 1), 'gold', '#d8a94a'); k.put(swept([(0.075 * s * math.sin(t), (0.20 + 0.075 * math.cos(t)) * s, 0) for t in np.linspace(0, 2 * PI, 30)], 0.013 * s), 'gold', '#e8c06a')
        t = tube(0.036 * s, 0.002, 0.115 * s, 12, 6); V = t.V.copy(); V[:, 0] += 0.012 * s * np.sin(V[:, 1] / s * 40); k.put(Tpl(V, t.F), 'gold', '#f0cf7a', (0, 0.145 * s, 0), None, (1, 1, 0.5)); k.lbox(0.024 * s, 0.14 * s, 0.024 * s, skip='-y'); k.lbox(0.17 * s, 0.17 * s, 0.026 * s, 0.115 * s)

def rose(k, L, x, y, z, ry, r):
    """A round window of many panes."""
    with k.at(x, y, z, ry):
        k.put(tube(r, r, 0.02, 32, 1), 'glow', '#ffb155', (0, 0, -0.012), rot(0, Q90)); m = 16; q = r + 0.035
        [k.put(rbox(2 * PI * q / m - 0.006, 0.085, 0.075, 0.010, 0.2, 0.002), 'stone', L['quoin'], (math.sin(a) * (r - 0.005), math.cos(a) * (r - 0.005), 0.015), rot(0, 0, -a), vary=0.1) for a in np.arange(m) / m * 2 * PI]
        for i in range(8): a = i * PI / 4; k.beam((math.sin(a) * r * 0.24, math.cos(a) * r * 0.24, 0.014), (math.sin(a) * r, math.cos(a) * r, 0.014), 0.018, 0.022, rgb(L['quoin']) * 0.8, mat='stone', bev=0.004)
        k.put(swept([(math.sin(a) * r * 0.27, math.cos(a) * r * 0.27, 0.014) for a in np.linspace(0, 2 * PI, 24)], 0.013), 'stone', rgb(L['quoin']) * 0.8); [k.put(swept([(math.sin(b) * r * 0.68 + math.sin(a) * r * 0.21, math.cos(b) * r * 0.68 + math.cos(a) * r * 0.21, 0.012) for a in np.linspace(0, 2 * PI, 14)], 0.009), 'stone', rgb(L['quoin']) * 0.8) for b in (np.arange(8) + 0.5) * PI / 4]
        with k.at(0, 0, 0, 0, Q90): k.ltube(r + 0.082, r + 0.080, 0.055, 18, 0.0)

def arcade(k, L, x, z, w, d, h=0.44, ry=0):
    """A covered walk: arches on slender columns under a lean-to roof, its open side towards +z."""
    n = max(2, round(w / 0.36)); g = w / n; c = L['quoin']
    with k.at(x, 0, z, ry):
        k.walls(0, -0.1, d, w + 0.12, 0.20, 0.13, L['baseS'], L['base']); k.slab(0, 0, d / 2, w, 0.07, d, '#b9b0a0', 'flags')
        for i in range(n + 1):
            u = -w / 2 + i * g; k.put(rbox(0.105, 0.045, 0.105, 0.01, 0.2, 0.002), 'stone', c, (u, 0.10, d)); k.put(tube(0.036, 0.031, h - 0.19, 12, 2), 'stone', rgb(c) * 1.05, (u, 0.14, d)); k.put(rbox(0.115, 0.05, 0.115, 0.012, 0.2, 0.002), 'stone', c, (u, h - 0.06, d))
            with k.at(u, 0, d): k.ltube(0.040, 0.036, h - 0.12, 6, 0.10, False); k.lbox(0.12, 0.055, 0.12, h - 0.062)
        r = g / 2 - 0.03; H = 0.20
        for i in range(n):
            u = -w / 2 + (i + 0.5) * g; f = lambda a, v, r=r: np.stack([a * g / 2, np.where(v < 0.5, np.sqrt(np.maximum(0, 1 - np.minimum(1, np.abs(a) * g / 2 / r) ** 2)) * r * 0.85, H), np.zeros_like(a)], 1)
            for s in (-1, 1): V, F = grid(np.linspace(-1, 1, 31), np.array([0.0, 1.0]), f); k.put(Tpl(V, F if s > 0 else F[:, ::-1]), 'stone', L['stone'], (u, h - 0.01, d + s * 0.045))
            k.put(swept([(math.cos(a) * r, math.sin(a) * r * 0.85, 0) for a in np.linspace(0, PI, 16)], 0.022), 'stone', rgb(c) * 1.05, (u, h - 0.01, d + 0.045)); m = 6; P = [(math.cos(a) * r, math.sin(a) * r * 0.85) for a in np.linspace(PI, 0, m + 1)]
            for s in (1, -1): V = [(u + p[0], h - 0.01 + p[1], d + s * 0.055) for p in P] + [(u - g / 2 + (j / m) * g, h - 0.01 + H, d + s * 0.055) for j in range(m + 1)]; T = [(v[0], v[1]) for v in V]; Q = [(j, j + 1, m + 2 + j, m + 1 + j) for j in range(m)]; k.island(V, T, Q if s > 0 else [q[::-1] for q in Q], keep=True)
        k.beam((-w / 2 - 0.08, h + H, d), (w / 2 + 0.08, h + H, d), 0.05, 0.10, L['trim'], True); a = 0.40; q = (d + 0.13) / math.cos(a)
        with k.at(0, h + H + 0.03 + d * math.tan(a), 0, 0, a): k.cover(L['roofS'], w / 2 + 0.08, q, L['roof']); k.lbox(w + 0.17, k.TH[L['roofS']] + 0.03, q, -0.045, 0, q / 2)

def belfry(k, L, x, z, r, h):
    """A bell tower: closed below, open on all sides above, and the roof of its family."""
    wood = L['wallS'] == 'planks'; c = L['quoin']; k.walls(x, -0.3, z, r * 2.26, 0.66, r * 2.26, L['baseS'], L['base']); k.put(rbox(r * 2.32, 0.055, r * 2.32, 0.018, 0.15, 0.003), 'stone', c, (x, 0.36, z)); k.lbox(r * 2.32, 0.06, r * 2.32, 0.36, x, z, skip='-y')
    k.walls(x, 0.38, z, r * 2, h - 0.38, r * 2, 'planks' if wood else L['stoneS'], L['wall'] if wood else L['stone'], quoin=None if wood else c)
    if wood: [k.beam((x + a * r, 0.38, z + b * r), (x + a * r, h, z + b * r), 0.10, 0.10, L['trim'], out=(0, 0, b)) for a in (-1, 1) for b in (-1, 1)]
    for v in (0.60,): k.put(rbox(r * 2.12, 0.05, r * 2.12, 0.014, 0.15, 0.003), 'wood' if wood else 'stone', L['trim'] if wood else c, (x, h * v, z)); k.lbox(r * 2.12, 0.055, r * 2.12, h * v, x, z)
    for v in (0.38, 0.74): k.window(x, h * v, z + r + 0.012, 0, 0.11, 0.17, L['trim'], None, c, lattice=False); k.window(x + r + 0.012, h * v, z, Q90, 0.11, 0.17, L['trim'], None, c, lattice=False)
    k.block(x, h - 0.02, z, r * 2.28, 0.08, r * 2.28, c, skip=''); y = h + 0.06; q = 0.50
    for a in (-1, 1):
        for b in (-1, 1): (k.beam((x + a * r * 0.86, y, z + b * r * 0.86), (x + a * r * 0.86, y + q, z + b * r * 0.86), 0.11, 0.11, L['trim'], True) if wood else k.block(x + a * r * 0.84, y, z + b * r * 0.84, 0.15, q, 0.15, c))
    for i in range(4):
        with k.at(x, y, z, i * Q90): k.beam((-r * 0.8, 0.20, r * 0.86), (r * 0.8, 0.20, r * 0.86), 0.035, 0.045, L['trim'], True); [k.beam((u * r * 0.42, 0.0, r * 0.86), (u * r * 0.42, 0.20, r * 0.86), 0.03, 0.03, L['trim'], True) for u in (-1, 0, 1)]
    k.beam((x - r * 0.8, y + q - 0.05, z), (x + r * 0.8, y + q - 0.05, z), 0.07, 0.07, '#5a3e28', True)
    with k.at(x, y + 0.13, z): P = [(0.150, 0.0), (0.143, 0.02), (0.108, 0.09), (0.090, 0.18), (0.070, 0.235), (0.02, 0.255)]; [k.put(tube(a[0], b[0], b[1] - a[1], 24, 1, i == len(P) - 2), 'gold', '#c08f3e', (0, a[1], 0)) for i, (a, b) in enumerate(zip(P, P[1:]))]; k.put(ball(0.03, 0.03, 10, 6, True), 'iron', '#4a4540', (0, -0.01, 0)); k.ltube(0.15, 0.082, 0.20, 10, 0, False); k.ltube(0.082, 0.02, 0.055, 10, 0.20)
    k.block(x, y + q, z, r * 2.34, 0.09, r * 2.34, c if not wood else L['trim'], mat='stone' if not wood else 'wood', skip=''); y += q + 0.08
    if L.get('dome'): k.put(tube(r * 1.0, r * 0.98, 0.12, 28, 1), 'plaster', L['wall'], (x, y, z)); k.dome(x, y + 0.10, z, r * 1.06, r * 1.25, L['roof']); top = y + 0.12 + r * 1.25
    elif wood and not L.get('round'): k.hip(x, y, z, r * 2.0, r * 2.0, r * 1.5, L['roofS'], L['roof'], 0.17, L['trim'], knob=False); k.walls(x, y + r * 0.72, z, r * 0.92, r * 0.72, r * 0.92, 'planks', L['wall']); k.hip(x, y + r * 1.40, z, r * 0.95, r * 0.95, r * 1.9, L['roofS'], L['roof'], 0.12, L['trim'], knob=False); top = y + r * 3.28
    else: k.hip(x, y, z, r * 2.05, r * 2.05, r * (3.2 if not L.get('round') else 2.3), L['roofS'], L['roof'], 0.14, L['trim'], knob=False); top = y + r * (3.2 if not L.get('round') else 2.3)
    flame(k, x, top - 0.03, z, 1.5); return top

def abbey(k, L):
    """A tall nave with a round window, a bell tower, a covered walk and a garden of herbs around the fire that is never let out."""
    k.slab(0, 0, 0.1, 2.88, 0.015, 2.78, '#8d8558', 'soil'); wood = L['wallS'] == 'planks'; c = L['quoin']; S = dict(L, frame=False, shut=None, arch=None if wood else c, pitch=L['pitch'] * (1.30 if not L.get('dome') else 1.15)); wood or S.update(wallS=L['stoneS'], wall=L['stone'])
    x, z, w, d, h = 0.28, -0.74, 1.90, 1.00, 1.16; top = body(k, S, x, z, w, d, h, square=True, wins=0, side=False, floors=1, garden=0.5, ivy=False)
    if not wood:
        with k.at(x, 0.06, z): k.quoins(w, h, d, c, 0.13)
    f = z + d / 2 + 0.012
    for i in range(4):
        u = x - 0.70 + i * 0.44; k.window(u, 0.80, f, 0, 0.14, 0.26, L['trim'], None, c)
        if i < 3: k.block(u + 0.22, 0.0, f + 0.05, 0.11, 1.06, 0.13, c if not wood else L['trim'], mat='stone' if not wood else 'wood')
    e = x + w / 2 + 0.012; rose(k, L, e, h + 0.08 if not L.get('dome') else h - 0.06, z, Q90, 0.20 if not L.get('dome') else 0.17); k.door(e, 0.08, z, Q90, 0.34, 0.40, c, L['trim'], L['door'], True, steps=1, lantern=True); [k.window(e, 0.42, z + s * 0.35, Q90, 0.10, 0.24, L['trim'], None, c, lattice=False) for s in (-1, 1)]; flame(k, e + 0.02 - 0.16, top + 0.02, z, 1.15)
    belfry(k, L, -1.02, -0.80, 0.33, 2.02); arcade(k, L, x - 0.02, z + d / 2, 1.72, 0.36)
    body(k, L, -1.02, 0.50, 0.72, 1.18, 0.62, square=True, wins=1, floors=1, garden=0.6); k.door(-1.02 + 0.372, 0.08, 0.72, Q90, 0.24, 0.38, L['arch'], L['trim'], L['door'], steps=1); k.chimney(-1.06, 0.95 if not L.get('dome') else 0.80, 0.22, 0.44, L['stone'], 0.18)
    # the garden: four beds, paths, and the fire in the middle
    gx, gz = 0.42, 0.68; k.slab(gx, 0, gz, 0.26, 0.032, 1.36, '#c0b6a2', 'flags'); k.slab(gx - 0.52, 0, gz, 0.78, 0.032, 0.24, '#c0b6a2', 'flags'); k.slab(gx + 0.54, 0, gz, 0.82, 0.032, 0.24, '#c0b6a2', 'flags'); k.walls(gx, 0, gz, 0.34, 0.16, 0.34, 'ashlar', c); k.block(gx, 0.15, gz, 0.40, 0.045, 0.40, c); k.brazier(gx, 0.19, gz, 1.25)
    for i, (a, b) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        bx, bz = gx + a * 0.50, gz + b * 0.40; k.block(bx, -0.04, bz, 0.62, 0.085, 0.40, '#5f452c', mat='soil', b=0.03); [k.beam((bx - 0.31, 0.03, bz + s * 0.20), (bx + 0.31, 0.03, bz + s * 0.20), 0.05, 0.03, '#7a5a3a') for s in (-1, 1)]
        for j in range(8): k.green.append(['tuft', bx - 0.24 + (j % 4) * 0.16, 0.035, bz - 0.09 + (j // 4) * 0.18, [[1, 9], [6, 6], [9, 1], [6, 1]][i][j % 2], 0.17, 0.17, '#e8f0c0', float(j + i)])
    k.walls(-0.10, -0.1, 1.40, 0.60, 0.36, 0.11, L['baseS'], L['base']); k.walls(0.98, -0.1, 1.40, 0.82, 0.36, 0.11, L['baseS'], L['base']); k.walls(1.39, -0.1, 0.70, 0.11, 0.36, 1.35, L['baseS'], L['base']); [k.block(u, 0.25, v, a, 0.05, b, c) for u, v, a, b in ((-0.10, 1.40, 0.66, 0.16), (0.98, 1.40, 0.92, 0.16), (1.39, 0.68, 0.16, 1.32))]; [k.block(u, -0.05, 1.40, 0.15, 0.56, 0.15, c) for u in (0.22, 0.56)]
    # beehives on a bench, and what a kitchen needs
    k.beam((-0.44, 0.15, 1.16), (-0.02, 0.15, 1.16), 0.035, 0.15, '#8a6540', True, out=(0, 1, 0)); [k.beam((u, 0, 1.16), (u, 0.14, 1.16), 0.04, 0.12, '#6f5136') for u in (-0.38, -0.08)]
    for u in (-0.34, -0.10):
        with k.at(u, 0.165, 1.16): k.put(ball(0.095, 0.17, 18, 10), 'straw', '#c9a055'); [k.put(swept([(math.sin(a) * 0.097 * math.cos(q), 0.17 * math.sin(q), math.cos(a) * 0.097 * math.cos(q)) for a in np.linspace(0, 2 * PI, 22)], 0.009), 'straw', '#dcb768') for q in np.linspace(0.08, 1.3, 8)]; k.put(rbox(0.05, 0.03, 0.02, 0.004, 0.2), 'dark', '#1a120c', (0, 0.012, 0.09)); k.ldome(0.105, 0.18, 9, 3)
    k.barrel(-0.52, 0.10); k.sack(-0.52, 0.32, 0.09); k.banner(-1.02, 0.86, -0.80 + 0.33 + 0.012, 0, 0.20, 0.40); k.banner(-1.02, 0.30, 1.105, 0, 0.18, 0.36); k.bush(1.28, 0.18, 0.12); k.bush(-1.36, 1.24, 0.14); k.tufts(0, 0, 2.85, 2.8, 26 * L['leaves'])
    if L['leaves'] > 0.6: k.ivy(-1.02 + 0.36, 0.0, -0.80, 0.5, 1.3, Q90)

def armilla(k, x, y, z, r):
    """Rings of brass that show how the sky turns."""
    with k.at(x, y, z):
        [k.beam((math.cos(a) * r * 0.62, 0, math.sin(a) * r * 0.62), (math.cos(a) * 0.03, r * 0.5, math.sin(a) * 0.03), 0.035, 0.035, '#8a6540', True) for a in (0.4, 2.5, 4.6)]; Y = r * 1.45
        for e, (tx, tz, q) in enumerate(((0, 0, 1.0), (Q90, 0, 0.97), (Q90, Q90, 0.94), (0.45, 0.2, 0.86))):
            with k.at(0, Y, 0, tz, tx): k.put(tube(r * q, r * q, 0.036, 48, 1, False), 'gold', '#d8a94a', (0, -0.018, 0)); k.put(tube(r * q - 0.018, r * q - 0.018, 0.036, 48, 1, False), 'gold', '#b98a38', (0, -0.018, 0)); [k.put(tube(r * q + 0.004, r * q + 0.004, 0.008, 48, 1, False), 'gold', '#f0cf7a', (0, v, 0)) for v in (-0.018, 0.010)]; k.ltube(r * q + 0.006, r * q + 0.006, 0.040, 16, -0.02, False); k.island([(math.sin(-i * PI / 8) * (r * q - 0.02), s, math.cos(-i * PI / 8) * (r * q - 0.02)) for i in range(17) for s in (-0.02, 0.02)], [(i * 0.1, s * 0.04) for i in range(17) for s in (0, 1)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(16)], keep=True)
        k.beam((-r * 0.62, Y - r * 0.92, 0), (r * 0.62, Y + r * 0.92, 0), 0.022, 0.022, '#c99a45', True, mat='gold'); k.put(ball(r * 0.22, r * 0.22, 18, 12, True), 'paint', '#3f6f8c', (0, Y, 0))
        with k.at(0, Y, 0): k.ldome(r * 0.22, r * 0.22, 8, 3)

def college(k, L):
    """Two floors of lecture rooms, a porch on columns and a round tower where the sky is watched."""
    c = L['quoin']; k.slab(0, 0, 0, 2.88, 0.03, 2.88, '#c0b6a2', 'flags'); h = body(k, L, -0.05, -0.86, 2.62, 0.96, 1.30, square=True, gap=-0.05, gw=0.40, wins=5, dormer=0 if L.get('dome') else 2, garden=0.3, floors=2, ivy=False); body(k, L, -1.00, 0.36, 0.80, 1.36, 1.02, square=True, wins=1, floors=2, garden=0.4)
    k.chimney(0.78, h - 0.55, -1.08, 0.60, L['stone']); f = -0.86 + 0.48
    # the porch
    for i in range(3): k.block(-0.05, -0.05 + i * 0.05, 0.12 - i * 0.07 - 0.10, 1.06 - i * 0.06, 0.06, 0.62 - i * 0.12, '#cfc7b7')
    for u in (-0.44, -0.18, 0.08, 0.34):
        k.put(rbox(0.12, 0.05, 0.12, 0.012, 0.2, 0.002), 'stone', c, (u, 0.11, 0.06)); k.put(tube(0.045, 0.037, 0.56, 14, 5), 'stone', rgb(c) * 1.06, (u, 0.16, 0.06)); k.put(rbox(0.125, 0.06, 0.125, 0.014, 0.2, 0.002), 'stone', c, (u, 0.71, 0.06))
        with k.at(u, 0, 0.06): k.ltube(0.048, 0.040, 0.57, 7, 0.15, False); k.lbox(0.13, 0.05, 0.13, 0.11, skip='-y'); k.lbox(0.13, 0.065, 0.13, 0.71)
    k.block(-0.05, 0.77, -0.13, 1.02, 0.12, 0.52, c, skip=''); k.gable(-0.05, 0.88, -0.14, 0.52, 0.98, 0.30, L['roofS'], L['roof'], Q90, 0.06, L['trim'], lambda q, H, dd, hh: face_fill(q, H, dd, hh, dict(L, frame=False), True), end=0.06); flame(k, -0.05, 1.14, 0.18, 1.0)
    k.door(-0.05, 0.10, f, 0, 0.36, 0.44, c, L['trim'], L['door'], True, lantern=False); k.lantern(-0.31, 0.60, 0.12); k.lantern(0.21, 0.60, 0.12)
    # the round tower and its terrace
    with k.at(0.93, 0, 0.52):
        drum(k, 0.47, 0.43, 1.56, -0.1, L['stone'] if L['wallS'] != 'planks' else L['base'], L['stoneS'] == 'ashlar', 14); ring(k, 18, 0.45, 0.72, k.ashlar[1], 'stone', c, (2 * PI * 0.45 / 18 - 0.008, 0.075, 0.10)); k.ltube(0.500, 0.500, 0.075, 14, 0.72)
        ring(k, 12, 0.46, 1.36, rbox(1, 1, 1, 0.1, 0.4), 'stone', c, (0.075, 0.10, 0.16)); k.ltube(0.46, 0.57, 0.10, 14, 1.36, False); k.put(tube(0.57, 0.59, 0.075, 36, 1), 'stone', c, (0, 1.455, 0)); k.ltube(0.575, 0.592, 0.08, 14, 1.455)
        for i in range(14):
            a = (i + 0.5) / 14 * 2 * PI
            with k.at(math.sin(a) * 0.54, 1.53, math.cos(a) * 0.54, a): k.put(tube(0.026, 0.020, 0.16, 10, 2), 'stone', rgb(c) * 1.05); k.ltube(0.026, 0.022, 0.16, 4, 0, False)
        k.put(tube(0.575, 0.575, 0.04, 36, 1, False), 'stone', c, (0, 1.685, 0)); k.put(tube(0.505, 0.505, 0.04, 36, 1, False), 'stone', c, (0, 1.685, 0)); ring(k, 22, 0.54, 1.685, rbox(1, 1, 1, 0.12, 0.3), 'stone', rgb(c) * 1.05, (0.152, 0.042, 0.082)); k.ltube(0.582, 0.582, 0.045, 16, 1.685, False); V = [(math.sin(i / 16 * 2 * PI) * q, y, math.cos(i / 16 * 2 * PI) * q) for q, y in ((0.582, 1.73), (0.50, 1.73), (0.50, 1.685)) for i in range(17)]; k.island(V[:34], [(p[0], -p[2]) for p in V[:34]], [(i, i + 1, 18 + i, 17 + i) for i in range(16)], keep=True); k.island(V[17:], [(i * 0.2, y) for y in (0.05, 0) for i in range(17)], [(i, 17 + i, 18 + i, i + 1)[::-1] for i in range(16)], keep=True)
        armilla(k, 0, 1.53, 0, 0.33); k.window(0, 0.96, 0.462, 0, 0.13, 0.20, L['trim'], None, c); k.door(0, 0.08, 0.482, 0, 0.22, 0.34, c, L['trim'], L['door'], steps=1)
        with k.at(0, 0, 0, Q90): k.window(0, 0.96, 0.462, 0, 0.13, 0.20, L['trim'], None, c); k.window(0, 0.32, 0.476, 0, 0.12, 0.18, L['trim'], None, c)
        with k.at(0, 0, 0, Q90 / 2): k.banner(0, 0.74, 0.468, 0, 0.18, 0.52)
    # in the yard: a sundial, a trial arch, a table of drawings
    with k.at(-0.28, 0.02, 0.78):
        k.put(tube(0.20, 0.20, 0.05, 8, 1), 'stone', c); k.put(tube(0.075, 0.06, 0.26, 12, 3), 'stone', c, (0, 0.05, 0)); k.put(tube(0.155, 0.165, 0.045, 24, 1), 'stone', '#d6cebd', (0, 0.31, 0)); k.put(tube(0.13, 0.13, 0.004, 24, 1), 'gold', '#c99a45', (0, 0.354, 0)); [k.put(rbox(0.008, 0.003, 0.035, 0.001, 0.2), 'dark', '#3a2a1a', (math.sin(a) * 0.105, 0.358, math.cos(a) * 0.105), rot(a)) for a in np.arange(12) * PI / 6]; k.beam((0, 0.355, -0.03), (0, 0.45, 0.09), 0.010, 0.022, '#e0b85a', True, mat='gold')
        k.ltube(0.20, 0.20, 0.05, 8, 0); k.ltube(0.075, 0.062, 0.26, 7, 0.05, False); k.ltube(0.158, 0.168, 0.05, 10, 0.31)
    with k.at(0.10, 0.02, 1.22):
        m = 9; [k.put(rbox(0.105, 0.13, 0.16, 0.012, 0.15, 0.003), 'stone', c, (math.sin(a) * 0.24, 0.16 + math.cos(a) * 0.24 - 0.0, 0), rot(0, 0, -a), vary=0.12) for a in ((i + 0.5) / m * PI - Q90 for i in range(m))]; [k.block(s * 0.305, 0, 0, 0.15, 0.165, 0.19, '#aaa294') for s in (-1, 1)]; V = [(math.cos(a) * q, 0.16 + math.sin(a) * q, s * 0.085) for s in (1, -1) for q in (0.24, 0.375) for a in np.linspace(PI, 0, 9)]; T = [(p[0], p[1]) for p in V]
        k.island(V[:18], T[:18], [(i, i + 1, 10 + i, 9 + i) for i in range(8)], keep=True); k.island(V[18:], T[18:], [(9 + i, 10 + i, i + 1, i) for i in range(8)], keep=True); O = [(math.cos(a) * 0.375, 0.16 + math.sin(a) * 0.375, s * 0.085) for a in np.linspace(PI, 0, 9) for s in (1, -1)]; k.island(O, [(i // 2 * 0.147, i % 2 * 0.17) for i in range(18)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(8)], keep=True); O = [(math.cos(a) * 0.24, 0.16 + math.sin(a) * 0.24, s * 0.085) for a in np.linspace(PI, 0, 9) for s in (1, -1)]; k.island(O, [(i // 2 * 0.094, i % 2 * 0.17) for i in range(18)], [(2 * i + 1, 2 * i + 3, 2 * i + 2, 2 * i) for i in range(8)], keep=True)
        [k.beam((s * 0.18, 0, 0), (s * 0.18, 0.18, 0), 0.03, 0.10, '#8a6540', True) for s in (-1, 1)]; k.beam((-0.20, 0.18, 0), (0.20, 0.18, 0), 0.03, 0.11, '#a37c50', True)
    with k.at(-0.42, 0.02, 0.24, 0.35):
        k.put(rbox(0.46, 0.03, 0.26, 0.006, 0.15), 'wood', '#a37c50', (0, 0.24, 0)); k.lbox(0.46, 0.035, 0.26, 0.238); [k.beam((a * 0.20, 0, b * 0.10), (a * 0.20, 0.24, b * 0.10), 0.03, 0.03, '#6f5136', True) for a in (-1, 1) for b in (-1, 1)]; k.put(rbox(0.26, 0.004, 0.18, 0.001, 0.2), 'cloth', '#efe6cc', (-0.06, 0.272, 0.01), rot(0.1)); [k.put(rbox(0.18, 0.002, 0.005, 0.001, 0.2), 'dark', '#4a3a2a', (-0.06, 0.277, -0.05 + i * 0.03), rot(0.1)) for i in range(5)]; [k.put(rbox(0.09, 0.028, 0.12, 0.004, 0.1), 'paint', q, (0.15, 0.271 + i * 0.029, 0.0), rot(i * 0.25)) for i, q in enumerate(('#7c3a2c', '#33506a', '#5b6a3c'))]; k.lbox(0.11, 0.09, 0.13, 0.27, 0.15, 0, skip='-y')
    k.flag(1.30, 0, 1.22, 1.75, 0.54); k.banner(-1.00, 0.52, 1.105 if L.get('dome') else 1.105, 0, 0.20, 0.42); k.crate(-0.36, 1.26, 0.18, 0.2); k.crate(0.52, 1.24, 0.16, 0.5); k.bush(-1.36, 1.30, 0.13); k.bush(1.36, -0.20, 0.14); k.tufts(0, 0, 2.85, 2.85, 12 * L['leaves'])

def boathull(k, l, w, h, col, over=False):
    """A small rowing boat of overlapping planks, keel up when over is true."""
    f = lambda u, v: np.stack([u * l / 2, (h * np.abs(np.sin(v * Q90)) ** 1.7 + 0.05 * np.abs(u) ** 3), np.sin(v * Q90) * w / 2 * np.maximum(0.02, 1 - np.abs(u) ** 2.6)], 1)
    with k.at(0, h + 0.03 if over else 0, 0, 0, PI if over else 0):
        for j in range(8): a, b = -1 + j * 0.25, -1 + (j + 1) * 0.25 + (0.03 if j < 4 else 0); V, F = grid(np.linspace(-1, 1, 30), np.linspace(a - (0.03 if j >= 4 else 0), b, 4), f); k.put(Tpl(V, F), 'wood', col, vary=0.12); k.put(Tpl(V + [0, 0.012, 0], F[:, ::-1]), 'wood', col, vary=0.12)
        k.beam((-l / 2, 0.02, 0), (l / 2, 0.02, 0), 0.03, 0.03, '#5a3e26'); [k.put(swept([tuple(f(np.array([u]), np.array([s]))[0]) for u in np.linspace(-1, 1, 24)], 0.013), 'wood', '#6b4a2f') for s in (-1.0, 1.0)]
        us, vs = np.linspace(-1, 1, 9), np.linspace(-1, 1, 7); U, Vv = np.meshgrid(us, vs, indexing='ij'); P = f(U.ravel(), Vv.ravel()); Q = [(i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1) for i in range(8) for j in range(6)]; T = [(u * l / 2, v * w * 0.7) for u in us for v in vs]; k.island([tuple(p) for p in P], T, Q, keep=True); over or k.island([(p[0], p[1] + 0.014, p[2]) for p in P], T, [q[::-1] for q in Q], keep=True)

def harbour(k, L):
    """A wharf on piles: boathouse, crane, nets and the catch of the day. It looks right from any shore."""
    y = 0.16; c = '#8f7350'
    for i in range(5):
        for j in range(5):
            if i in (0, 4) or j in (0, 4): u, v = -1.36 + i * 0.68, -1.36 + j * 0.68; t = y + (0.30 if (i + j) % 2 == 0 and not (i < 3 and j < 2) else -0.05); k.log((u, -1.3, v), (u, t, v), 0.075, '#6a5138', low=6); t > y and k.put(tube(0.086, 0.086, 0.05, 12, 1, False), 'rope', '#c2a878', (u, y + 0.14, v))
    with k.at(0, y, 0, 0, -Q90):
        with k.at(0, -1.44, 0): k.boards(2.88, 2.88, c, True, step=0.125)
    k.lbox(2.90, 0.12, 2.90, y - 0.115, skip='-y'); [k.beam((-1.45, y - 0.09, s * 1.40), (1.45, y - 0.09, s * 1.40), 0.11, 0.09, '#6b4f35') for s in (-1, 1)]; [k.beam((s * 1.40, y - 0.09, -1.45), (s * 1.40, y - 0.09, 1.45), 0.11, 0.09, '#6b4f35') for s in (-1, 1)]
    [k.beam((-1.36 + i * 0.68, -0.55, 1.37), (-0.68 + i * 0.68, y - 0.1, 1.37), 0.06, 0.05, '#5f4630', True) for i in range(4)]; [k.beam((1.37, -0.55, -1.36 + i * 0.68), (1.37, y - 0.1, -0.68 + i * 0.68), 0.06, 0.05, '#5f4630', True, out=(1, 0, 0)) for i in range(4)]
    h = body(k, L, -0.52, -0.70, 1.62, 1.16, 0.84, y=y, square=True, base=False, gap=-0.52, gw=0.34, wins=3, floors=1, dormer=0 if L.get('dome') else 1, garden=0, ivy=False); f = -0.70 + 0.58 + 0.012; k.door(-0.52, y + 0.08, f, 0, 0.44, 0.48, L['quoin'] if L['wallS'] != 'planks' else None, L['trim'], L['door'], True, lantern=True); k.awning(-1.06, y + 0.78, f, 0.46, 0.34); k.awning(0.04, y + 0.78, f, 0.46, 0.34)
    with k.at(0.300, y + 0.52, -0.70, Q90):      # a fish of gold over the side door
        t = tube(0.02, 0.015, 0.34, 14, 10); V = t.V.copy(); q = V[:, 1] / 0.34; V[:, 0] *= 1 + 4.2 * np.sin(q * PI) ** 0.8; k.put(Tpl(V, t.F), 'gold', '#d8a94a', (0.17, 0.08, 0.03), rot(0, 0, Q90), (1, 1, 0.6)); k.put(tube(0.075, 0.01, 0.09, 4, 1), 'gold', '#d8a94a', (-0.235, 0.08, 0.03), rot(0, 0, -Q90), (1, 1, 0.2)); k.lbox(0.42, 0.15, 0.04, 0.005, -0.03, 0.02, skip='-z')
    k.door(0.302, y + 0.08, -0.98, Q90, 0.22, 0.38, None, L['trim'], L['door'])
    # the crane
    with k.at(0.92, y, 0.62, -0.55):
        k.put(tube(0.17, 0.17, 0.07, 18, 1), 'wood', '#6b4d33'); k.ltube(0.17, 0.17, 0.07, 9, 0); k.log((0, 0, 0), (0, 1.55, 0), 0.075, '#7a5a3c', low=7); k.beam((-0.26, 1.02, 0), (0.88, 1.72, 0), 0.085, 0.085, L['trim'], True); k.beam((0, 0.55, 0), (0.42, 1.28, 0), 0.06, 0.06, L['trim'], True); [k.beam((a * 0.34, 0.02, b * 0.34), (0, 0.50, 0), 0.055, 0.055, '#6b4d33', True) for a, b in ((-1, 0), (0, 1), (0, -1))]
        k.put(tube(0.07, 0.07, 0.05, 16, 1), 'iron', '#4a4540', (0.86, 1.66, -0.025), rot(0, Q90)); k.beam((0.90, 1.68, 0), (0.90, 0.62, 0), 0.018, 0.018, '#c2a878', True, mat='rope'); k.beam((0.84, 1.72, 0), (-0.05, 0.34, 0.10), 0.014, 0.014, '#c2a878', True, mat='rope')
        with k.at(0.90, 0.36, 0): k.crate(0, 0, 0.24, 0.2); [k.beam((a * 0.11, 0.24, b * 0.11), (0, 0.42, 0), 0.012, 0.012, '#c2a878', mat='rope') for a in (-1, 1) for b in (-1, 1)]
        k.log((-0.05, 0.34, -0.20), (-0.05, 0.34, 0.22), 0.07, '#8a6a4a', low=7); [k.beam((-0.05 + math.cos(a) * 0.17, 0.34 + math.sin(a) * 0.17, 0.25), (-0.05 - math.cos(a) * 0.17, 0.34 - math.sin(a) * 0.17, 0.25), 0.022, 0.022, '#a37c50', True) for a in (0.4, 1.97)]
    # nets, the catch, a boat with its keel up
    with k.at(-0.62, y, 0.92, 0.12): [k.beam((a, 0, -0.18), (a, 0.13, -0.18), 0.05, 0.36, '#6b4d33', out=(0, 0, 1)) for a in (-0.26, 0.26)]; [k.lbox(0.05, 0.13, 0.36, 0, a) for a in (-0.26, 0.26)]
    with k.at(-0.62, y + 0.11, 0.92, 0.12): boathull(k, 1.10, 0.44, 0.20, '#7f9a94' if L.get('dome') else '#9a744a', True)
    with k.at(0.10, y, 0.78): k.put(ball(0.21, 0.17, 24, 12), 'rope', '#8d8466'); n = 60; a = W.rnd.random(n) * 6.28; e = np.arcsin(W.rnd.random(n)); [k.put(swept([(math.sin(a[i] + t) * math.cos(e[i]) * 0.215, math.sin(e[i]) * 0.175 + 0.01 * math.sin(t * 9), math.cos(a[i] + t) * math.cos(e[i]) * 0.215) for t in np.linspace(0, 1.4, 8)], 0.006), 'rope', '#c2b48a' if i % 3 else '#6f6a55') for i in range(n)]; [k.put(ball(0.035, 0.035, 12, 8, True), 'paint', '#b8482e', (math.sin(q) * 0.21, 0.05 + 0.05 * math.sin(q * 3), math.cos(q) * 0.21)) for q in (0.3, 1.5, 2.4, 4.0, 5.2)]; k.ldome(0.225, 0.185, 10, 3)
    for x, z in ((0.62, -0.05), (0.62, -0.32)):
        k.barrel(x, z, y, 0.115, 0.24, True); [k.put(ball(0.05, 0.018, 12, 6, True), 'iron', '#c6d0d6', (x + R(-0.05, 0.05), y + 0.225 + i * 0.006, z + R(-0.05, 0.05)), rot(R(0, 6), 0.2), (1.3, 1, 0.5)) for i in range(7)]
    k.crate(0.98, -0.62, 0.24, 0.1, y); k.crate(1.02, -0.90, 0.20, 0.5, y); k.crate(0.98, -0.64, 0.17, 0.4, y + 0.24); k.sack(0.72, -0.72, 0.10, y); k.sack(0.70, -0.92, 0.09, y); k.barrel(1.18, -0.24, y); k.barrel(0.34, 1.20, y); k.crate(-0.02, 1.20, 0.18, 0.3, y); k.flag(1.36, y + 0.28, 1.36, 1.05, 0.50); k.banner(-1.342, y + 0.34, -0.70, -Q90, 0.20, 0.40)
    for u, v in ((-1.36, 1.36), (1.36, -1.36)):
        with k.at(u, y + 0.30, v): k.beam((0, 0, 0), (0, 0.42, 0), 0.04, 0.04, '#5f4630', True); k.lantern(0, 0.40, 0.05)
    k.put(swept([(math.sin(t) * (0.05 + t * 0.004), y + 0.012 + 0.0 * t, math.cos(t) * (0.05 + t * 0.004)) for t in np.linspace(0, 25, 120)], 0.012), 'rope', '#c2a878', (-1.12, 0, 0.30))

# -- the outpost, the bombard tower and the fish trap -------------------------------------------------
def outpost(k, L):
    """A lookout on four leaning poles, with a ladder and a small roof."""
    w = L['beam'] if L.get('beam') else L['trim']; y = 1.30
    for a in (-1, 1):
        for b in (-1, 1): k.log((a * 0.37, -0.35, b * 0.37), (a * 0.25, y + 0.60, b * 0.25), 0.050, '#7a5a3c', low=7); k.put(ball(0.10, 0.06, 12, 6), 'stone', '#a39c90', (a * 0.36, -0.01, b * 0.36), vary=0.1)
    for ry in range(4):
        with k.at(0, 0, 0, ry * Q90):
            k.beam((-0.35, 0.16, 0.352), (0.29, 0.98, 0.292), 0.045, 0.04, '#6b4d33', True); k.beam((0.35, 0.16, 0.345), (-0.29, 0.98, 0.285), 0.045, 0.04, '#6b4d33', True); k.beam((-0.31, 0.60, 0.325), (0.31, 0.60, 0.325), 0.045, 0.04, '#6b4d33', True)
            k.beam((-0.40, y - 0.05, 0.31), (0.40, y - 0.05, 0.31), 0.07, 0.06, L['trim'], True); [k.put(tube(0.058, 0.058, 0.05, 12, 1, False), 'rope', '#c2a878', (s * 0.268, y - 0.13, 0.268)) for s in (-1, 1)]
            for h in (0.17, 0.32): k.beam((-0.30, y + h, 0.29), (0.30, y + h, 0.29), 0.035, 0.03, L['trim'], True)
            [k.beam((u, y, 0.29), (u, y + 0.32, 0.29), 0.028, 0.022, L['trim'], True) for u in (-0.14, 0, 0.14)]
    with k.at(0, y, 0, 0, -Q90):
        with k.at(0, -0.36, 0): k.boards(0.72, 0.72, '#8f7350', True, step=0.10)
    k.lbox(0.74, 0.05, 0.74, y - 0.03, skip='')
    if L.get('dome'): k.dome(0, y + 0.60, 0, 0.40, 0.34, L['roof']); k.put(tube(0.41, 0.41, 0.04, 24, 1), 'wood', L['trim'], (0, y + 0.57, 0))
    else: k.hip(0, y + 0.58, 0, 0.62, 0.62, 0.46, L['roofS'], L['roof'], 0.13, L['trim'])
    for s in (-1, 1): k.beam((s * 0.10, -0.05, 0.62), (s * 0.10, y + 0.14, 0.33), 0.034, 0.034, '#8a6a48', True)
    for i in range(9): q = (i + 0.7) / 9.6; k.beam((-0.12, -0.05 + q * (y + 0.19), 0.62 - q * 0.29), (0.12, -0.05 + q * (y + 0.19), 0.62 - q * 0.29), 0.024, 0.024, '#9a7a52', True)
    with k.at(0.262, y + 0.44, 0.262): k.lantern(0, 0, 0.05)
    k.put(tube(0.045, 0.028, 0.02, 12, 1), 'gold', '#d8a94a', (-0.10, y + 0.36, 0.30), rot(0, Q90)); k.banner(0.322, y + 0.30, 0, Q90, 0.24, 0.40); k.tufts(0, 0, 0.9, 0.9, 6 * L['leaves']); k.barrel(-0.42, 0.10, 0, 0.09, 0.2)

def guntower(k, L):
    """A squat tower built around one great cannon."""
    r = 0.43; h = 1.62; t = tower(k, L, 0, 0, r, h, roof=False, slits=()); k.door(0, 0.38, r + 0.012, 0, 0.18, 0.26, L['quoin'], L['trim'], L['door']); [k.block(0, i * 0.12 - 0.05, r + 0.30 - i * 0.085, 0.30, 0.17, 0.17, '#aaa294') for i in range(3)]
    k.put(rbox(r * 1.9, 0.06, r * 1.9, 0.01, 0.2), 'wood', '#6b4d33', (0, h + 0.10, 0)); k.lbox(r * 1.9, 0.06, r * 1.9, h + 0.10, skip='-y')
    for x in (0,):
        with k.at(0, h + 0.16, 0, PI / 4):      # the piece itself looks over the corner
            for s in (-1, 1): k.beam((s * 0.13, 0.02, -0.30), (s * 0.13, 0.20, 0.10), 0.09, 0.06, L['trim'], True); k.beam((s * 0.13, 0.05, 0.28), (s * 0.13, 0.20, 0.0), 0.08, 0.06, L['trim'], True); k.put(tube(0.10, 0.10, 0.05, 16, 1), 'wood', '#7a5a3c', (s * 0.21 - 0.025, 0.09, -0.18), rot(0, 0, -Q90))
            with k.at(0, 0.27, -0.34, 0, Q90 - 0.05):
                k.put(tube(0.135, 0.105, 0.95, 22, 6), 'iron', '#6d5a3a'); k.ltube(0.140, 0.112, 0.95, 10, 0); k.put(tube(0.128, 0.128, 0.07, 22, 1), 'iron', '#7d683f', (0, 0.90, 0)); k.put(tube(0.070, 0.070, 0.02, 16, 1), 'dark', '#0c0a08', (0, 0.955, 0)); [k.put(tube(0.150 - i * 0.008, 0.150 - i * 0.008, 0.045, 22, 1), 'iron', '#8a7446', (0, 0.05 + i * 0.27, 0)) for i in range(4)]; k.put(ball(0.09, 0.09, 14, 8, True), 'iron', '#6d5a3a', (0, -0.05, 0))
    for ry in (0, Q90): k.banner(math.sin(ry) * (r + 0.014), 1.10, math.cos(ry) * (r + 0.014), ry, 0.26, 0.50)
    for i, (x, z) in enumerate(((0.36, 0.66), (0.47, 0.60), (0.44, 0.71), (0.42, 0.655))): k.put(ball(0.062, 0.062, 14, 8, True), 'iron', '#4b4a4c', (x, 0.055 if i < 3 else 0.15, z))
    k.lbox(0.20, 0.16, 0.18, 0, 0.42, 0.655); k.barrel(-0.44, 0.62, 0, 0.085, 0.19); k.brazier(0.62, 0, 0.30); k.tufts(0, 0, 0.95, 0.95, 8 * L['leaves']); k.flag(-r * 0.8, h + 0.2, -r * 0.8, 0.95, 0.42)

def fishtrap(k, L):
    """Wattle fences standing in the water that lead the fish into a ring they do not find out of. Its origin lies a little above the water."""
    def fence(pts, h=0.10):
        for i, (x, z) in enumerate(pts): t = h + R(0.02, 0.12); k.log((x, -1.15, z), (x + R(-0.02, 0.02), t, z + R(-0.02, 0.02)), 0.030, ['#8a6a48', '#7d5d3e', '#94744f'][i % 3], low=5)
        for j in range(8):
            y = -0.52 + j * 0.075; path = []
            for i in range(len(pts) - 1):
                (x, z), (u, v) = pts[i], pts[i + 1]; dx, dz = u - x, v - z; l = math.hypot(dx, dz) or 1; s = 0.034 * (1 if (i + j) % 2 else -1)
                path.append((x - dz / l * s, y + R(-0.006, 0.006), z + dx / l * s)); path.append(((x + u) / 2, y + R(-0.006, 0.006), (z + v) / 2))
            path.append((pts[-1][0], y, pts[-1][1])); k.put(swept(path, 0.021), 'wood', ['#a5835a', '#94744f', '#b08f63'][j % 3], vary=0.2)
        for (x, z), (u, v) in zip(pts[:-1], pts[1:]):
            l = math.hypot(u - x, v - z)
            with k.at((x + u) / 2, 0, (z + v) / 2, math.atan2(-(v - z), u - x)): k.lbox(l + 0.03, 0.62, 0.055, -0.55)
    ring_ = lambda r, a0, a1, n, x=0.0, z=0.0: [(x + math.sin(a) * r, z + math.cos(a) * r) for a in np.linspace(a0, a1, n)]
    fence(ring_(0.92, 0.95, 5.75, 21, -0.25, -0.25)); a, b = ring_(0.92, 0.95, 5.75, 2, -0.25, -0.25)
    mix = lambda p, q, n: [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t) for t in np.linspace(0, 1, n)]
    fence(mix(a, (0.02, 0.02), 5)); fence(mix(b, (-0.05, 0.10), 6)); fence(mix((0.30, 0.30), (1.32, 1.32), 9), 0.14)
    for x, z, h in ((-1.10, -1.10, 0.95), (0.55, -0.95, 0.80), (-0.95, 0.55, 0.80)): k.log((x, -1.2, z), (x, h, z), 0.045, '#7a5a3c', low=6)
    k.banner(-1.10, 0.86, -1.05, PI / 4, 0.24, 0.34)
    for p, q in (((-1.10, 0.90, -1.10), (0.55, 0.74, -0.95)), ((-1.10, 0.90, -1.10), (-0.95, 0.74, 0.55))):      # nets hung up to dry
        n = 13; low = []
        for i in range(n):
            t = i / (n - 1); sag = 0.16 * math.sin(t * PI); top = tuple(p[j] + (q[j] - p[j]) * t - (sag if j == 1 else 0) for j in range(3)); low.append(top)
            k.beam(top, (top[0], top[1] - 0.34 - 0.06 * math.sin(i * 1.9), top[2]), 0.010, 0.010, '#b9ab7d', mat='rope')
        for d in (0.0, 0.11, 0.22, 0.33): k.put(swept([(x, y - d, z) for x, y, z in low], 0.009 if d else 0.013), 'rope', '#c2b48a')
        k.beam(p, (q[0], q[1], q[2]), 0.018, 0.018, '#c2a878', True, mat='rope')
    for i, (x, z) in enumerate(((0.75, -0.35), (-0.35, 0.80), (0.62, 0.05), (0.02, 0.66), (1.05, 0.55), (0.55, 1.05))): k.put(ball(0.085, 0.085, 14, 9, True), 'paint', ('#b8482e', '#e6d9b8')[i % 2], (x, -0.29, z)); k.lbox(0.14, 0.14, 0.14, -0.36, x, z)
    with k.at(-0.62, -0.02, -0.62, PI / 4): k.barrel(0, 0, -0.42, 0.12, 0.30, True)

DRAW = dict(outpost=outpost, guntower=guntower, fishtrap=fishtrap, palisade=palisade, palisadex=palisadex, palisadez=palisadez, picket=picket, abbey=abbey, college=college, harbour=harbour, hall=hall, cottage=cottage, cottage2=cottage2, cottage3=cottage3, granary=granary, sawpit=sawpit, delving=delving, field=field, yard=yard, butts=butts, stable=stable, forge=forge, market=market, workyard=workyard, tower=tower_, wall=wall, wallx=wallx, wallz=wallz, gate=gate, keep=keep, beacon=beacon, ruin=ruin)
SIDES = ('gate', 'wall', 'wallx', 'wallz', 'picket', 'palisade', 'palisadex', 'palisadez')  # turned or seen from every side: no face may be coarser than another
