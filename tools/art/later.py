"""Houses of the ages after the Middle Ages, from the same kit as designs.py: every brick, slate and pane is its own solid, and what stands about (barrels, awnings, banners, paving) is the same as in the
older streets, so that a town can change its age and stay one town. First the parts, then the buildings. Walls, gates and fields: laterwalls.py."""
import math, numpy as np
import workshop as W
from workshop import rbox, tube, ball, swept, rot, rots, rgb, grid, Tpl, PI
import designs as D, laterwalls as LW
Q90 = PI / 2; R = lambda *a: W.rnd.uniform(*a)

# ── Victorian: red brick, sandstone, slate, cast iron ───────────────────────────────────────────
E = dict(brick='#bb6040', stone='#d6c7a3', slate='#5d6670', iron='#24292c', white='#e9e2d2', pave='#a9a294', wood='#5a3b26')

GLASS = ('#33454f', '#3f5661', '#2a3942')
def bricks(k, w, h, col, y=0.0, half=None):
    """Courses of brick on a face seen from +z; half(y): half the width there, for gables."""
    n = max(1, round(h / 0.058)); c = h / n; P, S = [], []
    for j in range(n):
        v = w / 2 if half is None else half((j + 0.5) * c)
        if v < 0.03: continue
        b = 0.13; off = 0.5 * (j % 2); i0 = math.floor(-v / b - off); i1 = math.ceil(v / b)
        for i in range(i0, i1 + 1):
            x0, x1 = max(-v, (i + off) * b), min(v, (i + off + 1) * b)
            if x1 - x0 > 0.02: P.append(((x0 + x1) / 2, y + j * c, -0.022)); S.append((x1 - x0 - 0.009, c - 0.009, 0.05))
    P, S = np.array(P), np.array(S); m = len(P); r = W.rnd.random((m, 1)); tone = rgb(col) * (1 + W.rnd.uniform(-0.16, 0.16, (m, 1))) * np.where(r < 0.10, [[0.62, 0.62, 0.68]], np.where(r > 0.90, [[1.22, 1.12, 0.98]], [[1, 1, 1]])); k.put(rbox(1, 1, 1, 0.05, 0.6), 'stone', tone, P, None, S, vary=0.05)
    if half is None: k.put(rbox(w - 0.004, h, 0.03, 0.002, 0.5), 'plaster', '#b9ab98', (0, y, -0.034))
    else: k.put(Tpl(*grid(np.linspace(-1, 1, 3), np.linspace(0, 0.99, 3), lambda u, v: np.stack([u * np.array([half(q * h) for q in v]), v * h, np.full_like(u, -0.02)], 1))), 'plaster', '#b9ab98')

def block(k, x, z, w, d, h, y=0.06, plinth=True, bands=(), corner=0.095, cornice=True, col=None):
    """A brick building with stone corners, bands and a cornice; h is the height of its eaves."""
    if plinth and y < 0.2: k.walls(x, -0.28, z, w + 0.11, 0.46, d + 0.11, 'ashlar', E['stone']); k.put(rbox(w + 0.13, 0.03, d + 0.13, 0.010, 0.2, 0.002), 'stone', E['stone'], (x, 0.17, z))
    with k.at(x, y, z):
        H = h - y; k.lbox(w + 0.01, H, d + 0.01, skip='-y'); k.put(rbox(w - 0.05, H, d - 0.05, 0.01, 0.6), 'stone', rgb(E['brick']) * 0.6); k.four(w, H, d, lambda a, b, r: bricks(k, a, b, col or E['brick']))
        if corner: k.quoins(w, H, d, E['stone'], corner)
        for v in bands: k.put(rbox(w + 0.055, 0.045, d + 0.055, 0.010, 0.2, 0.002), 'stone', E['stone'], (0, v - y, 0), vary=0.05)
    if cornice: top(k, x, h, z, w, d)
def top(k, x, y, z, w, d, e=0.075):
    """The cornice: a moulding on little brackets."""
    k.put(rbox(w + e, 0.05, d + e, 0.012, 0.2, 0.002), 'stone', E['stone'], (x, y - 0.085, z), vary=0.04); k.put(rbox(w + e * 2.2, 0.045, d + e * 2.2, 0.012, 0.2, 0.002), 'stone', E['stone'], (x, y - 0.005, z), vary=0.04); k.lbox(w + e * 2.2, 0.05, d + e * 2.2, y - 0.008, x, z, skip='')
    with k.at(x, y - 0.045, z): k.four(w, 0.05, d, lambda a, b, r: k.put(rbox(0.045, 0.042, 0.05, 0.006, 0.2), 'stone', E['stone'], [((i + 0.5) / max(2, round(a / 0.115)) * a - a / 2, 0, 0.03) for i in range(max(2, round(a / 0.115)))], vary=0.06))

def sash(k, x, y, z, ry=0, w=0.16, h=0.29, arch=False, box=False, dark=False):
    """A sash window: white bars, a stone sill and head. Some rooms are lit, in the others the sky lies on the glass."""
    dark = W.rnd.random() < 0.62
    with k.at(x, y, z, ry):
        r = w / 2; s = E['stone']; gl = '#ffb760'; k.put(rbox(w, h, 0.02, 0.002, 0.3), 'paint' if dark else 'glow', GLASS[int(W.rnd.integers(3))] if dark else gl, (0, 0, 0.002)); b = lambda a, c, X, Y, q=0.016: k.put(rbox(a, c, q, 0.003, 0.2), 'plaster', E['white'], (X, Y, 0.016), vary=0.02)
        for u in (-1, 1): b(0.018, h, u * (r - 0.009), 0)
        b(0.011, h, 0, 0); b(w, 0.020, 0, 0); b(w, 0.022, 0, h * 0.5, 0.024); b(w, 0.018, 0, h - 0.018); b(w, 0.009, 0, h * 0.25); b(w, 0.009, 0, h * 0.75)
        if arch:
            k.put(tube(r, r, 0.02, 16, 1, start=-Q90, arc=PI) if False else tube(r, r, 0.02, 18, 1), 'paint' if dark else 'glow', GLASS[int(W.rnd.integers(3))] if dark else gl, (0, h, -0.008), rot(0, Q90, 0)); n = 7; b(0.011, r * 0.9, 0, h)
            for i in range(n): a = (i + 0.5) / n * PI - Q90; q = 1.35 if i == n // 2 else 1; k.put(rbox(0.066, 0.075 * q, 0.055 * q, 0.007, 0.2, 0.002), 'stone', s, (math.sin(a) * (r + 0.002), h + math.cos(a) * (r + 0.002), 0.012), rot(0, 0, -a), vary=0.07)
        else:
            k.put(rbox(w + 0.10, 0.060, 0.05, 0.008, 0.2, 0.002), 'stone', s, (0, h, 0.012), vary=0.05); k.put(rbox(0.050, 0.085, 0.065, 0.008, 0.2, 0.002), 'stone', s, (0, h - 0.006, 0.016), vary=0.05)
        k.put(rbox(w + 0.09, 0.038, 0.085, 0.009, 0.2, 0.002), 'stone', s, (0, -0.040, 0.028), vary=0.05)
        if box:
            k.put(rbox(w + 0.04, 0.055, 0.07, 0.008, 0.2, 0.002), 'paint', '#d8d8d8', (0, 0.0, 0.065), team=1); k.lbox(w + 0.04, 0.055, 0.07, 0.0, 0, 0.065, skip='-z'); X = k.out([0, 0.05, 0.065]); A = k.stack[-1][0][:, 0]
            for e in (-0.3, 0.3): p = X + A * e * w; k.green.append(['tuft', *p, 6, 0.13, 0.12, '#ffffff', float(W.rnd.random() * 3)])
def windows(k, x, z, wide, deep, y, n, ry=0, skip=(), **o):
    """n windows in a row on one side: ry 0 the front, Q90 the right, PI the back, -Q90 the left."""
    a, b = (wide, deep) if ry in (0, PI) else (deep, wide)
    with k.at(x, 0, z, ry): [sash(k, (i + 0.5) / n * a - a / 2, y, b / 2 + 0.006, 0, **o) for i in range(n) if i not in skip]
def entry(k, x, y, z, ry=0, w=0.28, h=0.44, double=False, steps=1, team=True):
    """A panelled front door in the player's colour under a fanlight, between two half columns."""
    with k.at(x, y, z, ry):
        r = w / 2; k.put(rbox(w, h, 0.024, 0.003, 0.3), 'paint' if team else 'wood', '#d8d8d8' if team else E['wood'], (0, 0, 0.006), team=1 if team else 0, vary=0.03); m = 2 if double else 1
        for q in range(m):
            u = (q - (m - 1) / 2) * r; a = w / m
            for s in (-1, 1): [k.put(rbox(a * 0.30, hh, 0.012, 0.004, 0.2), 'paint' if team else 'wood', '#aeaeae' if team else '#6d4a30', (u + s * a * 0.21, yy, 0.020), team=1 if team else 0, vary=0.02) for yy, hh in ((h * 0.09, h * 0.33), (h * 0.52, h * 0.38))]
        if double: k.put(rbox(0.010, h, 0.02, 0.002, 0.3), 'dark', '#15100c', (0, 0, 0.014))
        k.put(ball(0.012, 0.012, 8, 5, True), 'gold', '#d8a94a', (r * 0.18 if double else r * 0.70, h * 0.46, 0.034)); k.put(rbox(w, 0.020, 0.03, 0.003, 0.2), 'plaster', E['white'], (0, h, 0.014))
        k.put(tube(r, r, 0.02, 18, 1), 'glow', '#ffb760', (0, h + 0.02, -0.006), rot(0, Q90, 0)); [k.beam((0, h + 0.02, 0.018), (math.sin(a) * r, h + 0.02 + math.cos(a) * r, 0.018), 0.010, 0.012, E['white'], mat='plaster') for a in (-1.0, -0.5, 0, 0.5, 1.0)]; n = 9
        for i in range(n): a = (i + 0.5) / n * PI - Q90; q = 1.3 if i == n // 2 else 1; k.put(rbox(0.070, 0.080 * q, 0.07 * q, 0.008, 0.2, 0.002), 'stone', E['stone'], (math.sin(a) * (r + 0.004), h + 0.02 + math.cos(a) * (r + 0.004), 0.016), rot(0, 0, -a), vary=0.06)
        for s in (-1, 1): k.put(rbox(0.066, h + 0.02, 0.07, 0.008, 0.2, 0.002), 'stone', E['stone'], (s * (r + 0.034), 0, 0.016), vary=0.05); k.put(rbox(0.09, 0.05, 0.085, 0.008, 0.2, 0.002), 'stone', E['stone'], [(s * (r + 0.034), 0, 0.018), (s * (r + 0.034), h - 0.03, 0.018)], vary=0.05)
        for i in range(steps): k.block(0, -0.04 - i * 0.07, 0.11 + i * 0.10, w + 0.20 + i * 0.12, 0.075, 0.20, E['stone'])

def pitched(k, x, y, z, w, d, h, turn=0.0, cope=0.13, win=True, over=0.09):
    """A slate roof between two brick gables with stone copings; w along the ridge."""
    def gend(q, H, dd, hh):
        bricks(q, dd, hh, E['brick'], half=H)
        if win and hh > 0.34: q.put(tube(0.075, 0.075, 0.02, 18, 1), 'glow', '#ffb760', (0, hh * 0.40, -0.004), rot(0, Q90, 0)); m = 10; q.put(rbox(0.052, 0.045, 0.05, 0.006, 0.2), 'stone', E['stone'], [(math.sin(a) * 0.080, hh * 0.40 + math.cos(a) * 0.080 - 0.0, 0.010) for a in np.arange(m) * 2 * PI / m], np.stack([rot(0, 0, -a) for a in np.arange(m) * 2 * PI / m]), vary=0.06); [q.put(rbox(*s, 0.014, 0.002, 0.2), 'plaster', E['white'], (0, hh * 0.40 - s[1] / 2, 0.018)) for s in ((0.012, 0.15), (0.15, 0.012))]
    k.gable(x, y, z, w, d, h, 'slate', E['slate'], turn, over, E['iron'], gend, end=-0.02, board=False)
    with k.at(x, y, z, turn):
        n = max(3, round(w / 0.16)); k.put(rbox(0.14, 0.05, 0.085, 0.012, 0.2, 0.002), 'clay', '#8c4a36', [((i + 0.5) / n * w - w / 2, h + 0.045, 0) for i in range(n)], vary=0.12)
        if cope:
            for s in (-1, 1):
                for q in (-1, 1):
                    a = np.array([s * (w / 2 - 0.02), h + 0.075, 0]); b = np.array([s * (w / 2 - 0.02), -0.03, q * (d / 2 + 0.06)]); m = max(3, round(np.linalg.norm(b - a) / 0.17)); k.beam(a, b, 0.055, cope, E['stone'], True, 'stone', out=(1, 0, 0)); [k.beam(a + (b - a) * (i / m), a + (b - a) * (i / m + 0.012), 0.060, cope + 0.004, rgb(E['stone']) * 0.55, mat='stone', out=(1, 0, 0)) for i in range(1, m)]
                    k.block(s * (w / 2 - 0.02), -0.05, q * (d / 2 + 0.035), cope + 0.02, 0.09, 0.10, E['stone'])
                k.block(s * (w / 2 - 0.02), h + 0.04, 0, cope + 0.01, 0.08, cope + 0.01, E['stone']); k.put(ball(0.045, 0.05, 12, 8, True), 'stone', E['stone'], (s * (w / 2 - 0.02), h + 0.175, 0)); k.ltube(0.04, 0.03, 0.10, 6, h + 0.13) if False else None
def stack(k, x, y, z, h=0.55, n=2, ry=0):
    """A chimney stack with its row of pots."""
    w = 0.12 + n * 0.10
    with k.at(x, y, z, ry):
        k.lbox(w + 0.01, h, 0.21, skip='-y'); k.put(rbox(w - 0.04, h, 0.16, 0.004, 0.4), 'stone', rgb(E['brick']) * 0.6); k.four(w, h, 0.20, lambda a, b, r: bricks(k, a, b, E['brick'])); k.put(rbox(w + 0.05, 0.035, 0.25, 0.008, 0.2, 0.002), 'stone', E['stone'], (0, h - 0.13, 0)); k.block(0, h - 0.01, 0, w + 0.09, 0.05, 0.29, E['stone'])
        for i in range(n): u = (i - (n - 1) / 2) * 0.105; k.put(tube(0.042, 0.034, 0.13, 12, 2), 'clay', '#b0603c', (u, h + 0.035, 0)); k.put(tube(0.044, 0.044, 0.02, 12, 1), 'clay', '#9a4f32', (u, h + 0.14, 0)); k.put(tube(0.026, 0.026, 0.006, 10, 1), 'dark', '#0c0a08', (u, h + 0.158, 0))
        for i in range(n):
            with k.at((i - (n - 1) / 2) * 0.105, 0, 0): k.ltube(0.044, 0.038, 0.13, 6, h + 0.035)
        k.smoke.append([float(v) for v in k.out((0, h + 0.26, 0))])
def clock(k, y, z, r=0.17):
    """A clock face on a wall seen from +z."""
    F = rot(0, Q90, 0); k.put(tube(r * 1.16, r * 1.10, 0.05, 28, 1), 'stone', E['stone'], (0, y, z - 0.02), F); k.put(tube(r, r, 0.012, 28, 1), 'glow', '#ffe3ae', (0, y, z + 0.024), F); a = np.arange(12) * PI / 6; k.put(rbox(0.012, 0.032, 0.008, 0.002, 0.2), 'dark', '#17130f', [(math.sin(q) * r * 0.80, y + math.cos(q) * r * 0.80, z + 0.036) for q in a], np.stack([rot(0, 0, -q) @ np.eye(3) for q in a]))
    for q, l, t in ((0.62, 0.52, 0.020), (-1.15, 0.72, 0.014)): k.beam((0, y, z + 0.044), (math.sin(q) * r * l, y + math.cos(q) * r * l, z + 0.044), t, 0.008, '#17130f', mat='dark')
    k.put(ball(0.016, 0.012, 8, 4), 'gold', '#d8a94a', (0, y, z + 0.046), F)
def column(k, x, y, z, h, r=0.055):
    with k.at(x, y, z): k.put(tube(r, r * 0.84, h - 0.10, 16, 4), 'stone', E['stone'], (0, 0.05, 0), vary=0.03); k.put(rbox(r * 2.9, 0.05, r * 2.9, 0.010, 0.2, 0.002), 'stone', E['stone'], [(0, 0, 0), (0, h - 0.055, 0)], vary=0.04); k.put(tube(r * 1.0, r * 1.3, 0.04, 16, 1), 'stone', E['stone'], (0, h - 0.095, 0)); k.ltube(r * 1.02, r * 0.88, h, 8, 0, False); k.lbox(r * 2.9, 0.055, r * 2.9, h - 0.055); k.lbox(r * 2.9, 0.05, r * 2.9, 0, skip='-y')
def gaslamp(k, x, z, h=0.80, y=0.0):
    """A cast-iron lamp post."""
    c = E['iron']
    with k.at(x, y, z):
        k.put(tube(0.060, 0.030, 0.13, 10, 2), 'iron', c); k.put(tube(0.017, 0.013, h - 0.10, 8, 3), 'iron', c, (0, 0.10, 0)); k.put(tube(0.026, 0.026, 0.02, 8, 1), 'iron', c, [(0, h * 0.35, 0), (0, h * 0.78, 0)]); k.beam((-0.09, h * 0.84, 0), (0.09, h * 0.84, 0), 0.012, 0.012, c, mat='iron'); k.ltube(0.055, 0.020, h * 0.3, 5, 0, False); k.ltube(0.018, 0.015, h * 0.72, 5, h * 0.28, False)
        k.put(tube(0.036, 0.058, 0.12, 6, 1), 'glow', '#ffd38a', (0, h, 0)); [k.beam((math.sin(a) * 0.037, h, math.cos(a) * 0.037), (math.sin(a) * 0.060, h + 0.12, math.cos(a) * 0.060), 0.008, 0.008, c, mat='iron') for a in np.arange(6) * PI / 3]; k.put(tube(0.072, 0.012, 0.055, 6, 1), 'iron', c, (0, h + 0.12, 0)); k.put(ball(0.014, 0.018, 6, 4, True), 'iron', c, (0, h + 0.19, 0)); k.ltube(0.040, 0.064, 0.12, 6, h, False); k.ltube(0.074, 0.010, 0.07, 6, h + 0.12, False)
def railing(k, pts, h=0.26, gap=0.062):
    """Cast-iron railings on a stone kerb."""
    c = E['iron']
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        l = math.hypot(x1 - x0, z1 - z0); a = -math.atan2(z1 - z0, x1 - x0)
        with k.at((x0 + x1) / 2, 0, (z0 + z1) / 2, a):
            n = max(2, round(l / gap)); k.put(rbox(l + 0.05, 0.06, 0.07, 0.010, 0.2, 0.002), 'stone', E['stone'], (0, -0.01, 0)); X = [(i / n - 0.5) * l for i in range(n + 1)]; k.put(tube(0.0085, 0.0085, h, 5, 1), 'iron', c, [(x, 0.04, 0) for x in X]); k.put(tube(0.015, 0.001, 0.035, 4, 1), 'iron', '#c79a3e', [(x, h + 0.035, 0) for x in X]); k.put(rbox(l, 0.014, 0.014, 0.003, 0.3), 'iron', c, [(0, 0.09, 0), (0, h, 0)]); k.lbox(l + 0.05, 0.06, 0.07, -0.01, skip='-y')
            for s in (-1, 1): k.put(rbox(0.035, h + 0.07, 0.035, 0.005, 0.2), 'iron', c, (s * l / 2, 0.02, 0)); k.put(ball(0.026, 0.030, 8, 5, True), 'iron', c, (s * l / 2, h + 0.115, 0)); k.lbox(0.036, h + 0.10, 0.036, 0.02, s * l / 2, 0, skip='-y')
            m = max(2, round(l / 0.125)); [k.lbox(0.017, h, 0.017, 0.04, (i / m - 0.5) * l, 0, skip='-y+y') for i in range(1, m)]; k.lbox(l, 0.018, 0.018, h - 0.004, skip='-x+x', cut=0); k.lbox(l, 0.018, 0.018, 0.088, skip='-x+x', cut=0)
def bay(k, x, y, z, h, w=0.40, d=0.17, floors=1):
    """A bay window that stands out from the front."""
    with k.at(x, y, z):
        k.block(0, 0, d / 2, w, h, d, E['brick'], low=False); k.lbox(w, h, d, 0, 0, d / 2, skip='-y-z'); k.put(rbox(w + 0.04, 0.05, d + 0.03, 0.010, 0.2, 0.002), 'stone', E['stone'], (0, h * 0.22, d / 2)); sash(k, 0, h * 0.34, d + 0.006, 0, w * 0.56, h * 0.48)
        for s in (-1, 1): sash(k, s * (w / 2 + 0.004), h * 0.34, d * 0.5, s * Q90, d * 0.62, h * 0.48); k.put(rbox(0.045, h, 0.045, 0.006, 0.2, 0.002), 'stone', E['stone'], (s * (w / 2 - 0.012), 0, d - 0.012))
        k.block(0, h - 0.01, d / 2 + 0.01, w + 0.09, 0.055, d + 0.08, E['stone'])
def fountain(k, x, z, r=0.30):
    s = E['stone']
    with k.at(x, 0, z):
        n = 16; a = np.arange(n) * 2 * PI / n; k.put(rbox(2 * PI * r / n - 0.006, 0.15, 0.075, 0.012, 0.15, 0.003), 'stone', s, np.stack([np.sin(a) * r, np.zeros(n), np.cos(a) * r], 1), rots(a, np.zeros(n), np.zeros(n)), vary=0.08); k.put(rbox(2 * PI * r / n + 0.004, 0.035, 0.11, 0.010, 0.15, 0.002), 'stone', s, np.stack([np.sin(a) * r, np.full(n, 0.145), np.cos(a) * r], 1), rots(a, np.zeros(n), np.zeros(n)), vary=0.06); k.ltube(r + 0.055, r + 0.05, 0.18, 14, 0)
        k.put(tube(r - 0.04, r - 0.04, 0.012, 24, 1), 'paint', '#3e7f92', (0, 0.115, 0)); k.put(tube(0.06, 0.035, 0.30, 12, 2), 'stone', s, (0, 0.11, 0)); k.put(tube(0.05, 0.155, 0.055, 18, 2), 'stone', s, (0, 0.38, 0)); k.put(tube(0.135, 0.135, 0.01, 18, 1), 'paint', '#5fa3b2', (0, 0.432, 0)); k.put(tube(0.030, 0.014, 0.12, 10, 2), 'stone', s, (0, 0.43, 0)); k.put(ball(0.030, 0.032, 10, 6, True), 'gold', '#d8a94a', (0, 0.57, 0)); k.ltube(0.062, 0.05, 0.24, 6, 0.17, False); k.ltube(0.06, 0.16, 0.06, 10, 0.38); k.ltube(0.034, 0.012, 0.17, 5, 0.43, False)
def bench(k, x, z, ry=0):
    with k.at(x, 0, z, ry): [k.put(rbox(0.40, 0.016, 0.034, 0.004, 0.2), 'wood', '#8a5f3a', (0, 0.12, u)) for u in (-0.04, 0.0, 0.04)]; [k.put(rbox(0.40, 0.034, 0.014, 0.004, 0.2), 'wood', '#8a5f3a', (0, v, -0.066)) for v in (0.17, 0.215)]; [k.beam((s * 0.17, 0, u), (s * 0.17, 0.12, u), 0.018, 0.018, E['iron'], mat='iron') for s in (-1, 1) for u in (-0.05, 0.05)]; [k.beam((s * 0.17, 0.12, -0.06), (s * 0.17, 0.26, -0.075), 0.018, 0.018, E['iron'], mat='iron') for s in (-1, 1)]; k.lbox(0.40, 0.13, 0.12, 0.01, skip='-y'); k.lbox(0.40, 0.12, 0.02, 0.14, 0, -0.068, skip='-y')

def hall(k, L):
    """The town hall: a long brick front with a columned porch, a wing, and the clock tower."""
    k.slab(0, 0, 0.1, 3.72, 0.022, 3.46, E['pave'], 'flags'); st = E['stone']
    H = 1.30; w, d, z0 = 2.96, 1.36, -0.72; block(k, 0.10, z0, w, d, H, bands=(0.70,)); zf = z0 + d / 2
    windows(k, 0.10, z0, w, d, 0.30, 7, 0, (3,), arch=True, h=0.22); windows(k, 0.10, z0, w, d, 0.84, 7, 0, (), h=0.28); windows(k, 0.10, z0, w, d, 0.30, 3, Q90, arch=True, h=0.22); windows(k, 0.10, z0, w, d, 0.84, 3, Q90, h=0.28); windows(k, 0.10, z0, w, d, 0.84, 3, -Q90, h=0.28); windows(k, 0.10, z0, w, d, 0.30, 7, PI, h=0.26); windows(k, 0.10, z0, w, d, 0.84, 7, PI, h=0.28)
    pitched(k, 0.10, H + 0.035, z0, w, d + 0.10, 0.66)
    for u in (-0.80, 0.98):      # dormers in the slate
        with k.at(u, H + 0.20, z0 + 0.42): k.walls(0, 0, 0, 0.30, 0.32, 0.36, 'plaster', E['white']); sash(k, 0, 0.07, 0.186, 0, 0.13, 0.17); k.gable(0, 0.31, -0.05, 0.42, 0.32, 0.17, 'slate', E['slate'], Q90, 0.05, E['white'], lambda q, h_, dd, hh: q.put(Tpl(*grid(np.linspace(-1, 1, 3), np.linspace(0, 1, 3), lambda a, b: np.stack([a * dd / 2 * (1 - b), b * hh, np.zeros_like(a)], 1))), 'plaster', E['white']), end=0.03)
    stack(k, -0.92, H + 0.30, z0 - 0.30, 0.62, 3); stack(k, 1.18, H + 0.30, z0 - 0.30, 0.62, 3)
    # the porch: steps, four columns, a pediment
    px, pz = 0.10, zf + 0.20; k.block(px, -0.05, pz, 0.98, 0.15, 0.46, st); [k.block(px, -0.05, pz + 0.27 + i * 0.09, 0.98 + 0.0 * i, 0.105 - i * 0.045, 0.12, st) for i in range(2)]; entry(k, px, 0.10, zf + 0.008, 0, 0.32, 0.36, True, 0)
    for u in (-0.40, -0.135, 0.135, 0.40): column(k, px + u, 0.10, pz + 0.15, 0.58, 0.046)
    k.block(px, 0.67, pz + 0.03, 1.02, 0.085, 0.42, st); k.gable(px, 0.75, pz + 0.03, 0.42, 0.98, 0.23, 'slate', E['slate'], Q90, 0.07, st, lambda q, h_, dd, hh: (q.put(Tpl(*grid(np.linspace(-1, 1, 5), np.linspace(0, 1, 5), lambda a, b: np.stack([a * dd / 2 * (1 - b), b * hh, np.zeros_like(a)], 1))), 'plaster', st), q.put(tube(0.062, 0.062, 0.02, 18, 1), 'paint', '#d8d8d8', (0, hh * 0.36, 0.0), rot(0, Q90, 0), team=1), q.put(tube(0.074, 0.074, 0.014, 18, 1, False), 'gold', '#d8a94a', (0, hh * 0.36, 0.004), rot(0, Q90, 0))), end=0.03)
    # the left wing with its shop front
    block(k, -1.12, 0.62, 0.98, 1.34, 0.98, bands=(0.60,)); windows(k, -1.12, 0.62, 0.98, 1.34, 0.68, 2, 0, h=0.20); windows(k, -1.12, 0.62, 0.98, 1.34, 0.68, 3, -Q90, h=0.20); windows(k, -1.12, 0.62, 0.98, 1.34, 0.26, 3, -Q90, h=0.24); windows(k, -1.12, 0.62, 0.98, 1.34, 0.68, 3, Q90, h=0.20); windows(k, -1.12, 0.62, 0.98, 1.34, 0.26, 3, Q90, h=0.24)
    entry(k, -1.12, 0.09, 0.62 + 0.678, 0, 0.24, 0.32, False, 1); [sash(k, -1.12 + s * 0.31, 0.24, 0.62 + 0.676, 0, 0.17, 0.24) for s in (-1, 1)]; pitched(k, -1.12, 1.015, 0.62, 1.34, 1.06, 0.48, Q90); stack(k, -1.38, 1.18, 0.20, 0.52, 2, Q90)
    # the clock tower
    tx, tz, r = 0.10, z0 + 0.36, 0.36; block(k, tx, tz, 2 * r, 2 * r, 2.05, bands=(1.36,)); sash(k, tx, 0.98, tz + r + 0.006, 0, 0.20, 0.24, arch=True)
    with k.at(tx, 0, tz):
        for q in (0, Q90, PI, -Q90):
            with k.at(0, 0, 0, q): clock(k, 1.71, r + 0.012, 0.185)
        k.walls(0, 2.08, 0, 0.60, 0.40, 0.60, 'ashlar', st)
        for q in (0, Q90, PI, -Q90):
            with k.at(0, 2.12, 0, q): [k.put(rbox(0.13, 0.22, 0.02, 0.002, 0.2), 'dark', '#15100c', (s * 0.13, 0, 0.302)) for s in (-1, 1)]; [k.put(tube(0.065, 0.065, 0.02, 14, 1), 'dark', '#15100c', (s * 0.13, 0.22, 0.292), rot(0, Q90, 0)) for s in (-1, 1)]; [k.put(rbox(0.13, 0.012, 0.03, 0.003, 0.2), 'wood', '#6c553c', (s * 0.13, 0.04 + 0.05 * i, 0.306)) for s in (-1, 1) for i in range(4)]
        k.block(0, 2.47, 0, 0.74, 0.06, 0.74, st)
        for a in (-1, 1):
            for b in (-1, 1): k.block(a * 0.31, 2.52, b * 0.31, 0.10, 0.12, 0.10, st); k.put(tube(0.05, 0.004, 0.15, 6, 1), 'stone', st, (a * 0.31, 2.64, b * 0.31)); 
        for a in (-1, 1):
            for b in (-1, 1):
                with k.at(a * 0.31, 0, b * 0.31): k.ltube(0.052, 0.004, 0.15, 4, 2.64, False)
    k.hip(tx, 2.53, tz, 0.56, 0.56, 0.80, 'slate', E['slate'], 0.06, E['iron']); k.flag(1.30, H + 0.62, z0, 0.80, 0.50); [k.banner(tx + s * 0.27, 0.80, tz + r + 0.03, 0, 0.12, 0.42) for s in (-1, 1)]
    k.banner(tx, 0.98, tz + r + 0.03, 0, 0.0001, 0.0001, False) if False else None; None
    # the square in front
    fountain(k, 0.92, 1.00, 0.36); [gaslamp(k, x, z) for x, z in ((-0.42, 1.60), (0.36, 1.66), (1.66, 0.36), (1.66, 1.62))]; bench(k, 1.50, 1.00, -Q90); bench(k, 0.92, 1.60, PI); [k.block(x, 0.0, z, 0.30, 0.12, 0.30, st) or k.bush(x, z, 0.13, 0.08) for x, z in ((-0.30, 0.62), (0.52, 0.42) if False else (1.44, 0.24))]; k.barrel(-1.74, -0.35); k.crate(-1.72, -0.66, 0.20, 0.2); k.cart(1.32, 1.48, 0.12, 'hay') if False else None
    railing(k, [(1.74, -1.40), (1.74, 0.20)]); k.bush(-1.74, 1.60, 0.12); k.tufts(0, 0.1, 3.7, 3.4, 10)

def cottage(k, L):
    """A brick house with a bay window and a small front garden."""
    k.slab(0, 0, 0.05, 1.80, 0.014, 1.74, '#97835f', 'soil'); k.slab(-0.34, 0, 0.62, 0.34, 0.032, 0.52, E['pave'], 'flags'); w, d, H = 1.28, 0.98, 1.02; z = -0.22; f = z + d / 2
    block(k, 0, z, w, d, H, bands=(0.56,), corner=0.065); entry(k, -0.34, 0.09, f + 0.008, 0, 0.20, 0.32, False, 1); bay(k, 0.24, 0.0, f - 0.01, 0.56); [sash(k, u, 0.66, f + 0.006, 0, 0.15, 0.24, box=u > 0) for u in (-0.34, 0.06, 0.42)]
    for q in (Q90, -Q90): windows(k, 0, z, w, d, 0.66, 2, q, h=0.24); windows(k, 0, z, w, d, 0.24, 2, q, h=0.25)
    windows(k, 0, z, w, d, 0.66, 3, PI, h=0.24); windows(k, 0, z, w, d, 0.24, 3, PI, h=0.25); pitched(k, 0, H + 0.035, z, w, d + 0.10, 0.50, cope=0.085); stack(k, -0.46, H + 0.24, z - 0.12, 0.52, 2, Q90); stack(k, 0.46, H + 0.24, z - 0.12, 0.52, 2, Q90)
    railing(k, [(-0.86, 0.10), (-0.86, 0.86), (-0.54, 0.86)]); railing(k, [(-0.14, 0.86), (0.86, 0.86), (0.86, 0.10)]); gaslamp(k, -0.70, 0.70, 0.62); k.barrel(0.76, -0.30, r=0.085, h=0.21); k.bush(0.62, 0.66, 0.13); k.bush(-0.70, 0.36, 0.11); k.tufts(0, 0, 1.7, 1.6, 14)
    for i in range(6): k.green.append(['tuft', 0.02 + i * 0.13, 0.02, 0.72, [6, 5, 4][i % 3], 0.17, 0.17, '#ffffff', float(i)])

def cottage2(k, L):
    """Two narrow houses side by side, each with its own front gable."""
    k.slab(0, 0, 0.05, 1.80, 0.014, 1.74, '#97835f', 'soil'); k.slab(0, 0, 0.66, 1.64, 0.03, 0.46, E['pave'], 'flags'); z = -0.24; d = 1.06; f = z + d / 2
    for x, h, s in ((-0.40, 1.10, 1), (0.42, 1.10, -1)):
        block(k, x, z, 0.78, d, h, bands=(0.60,), cornice=False, corner=0.06); entry(k, x - s * 0.17, 0.09, f + 0.008, 0, 0.19, 0.31, False, 1, team=True); sash(k, x + s * 0.18, 0.24, f + 0.006, 0, 0.18, 0.27, box=True); [sash(k, x + u, 0.70, f + 0.006, 0, 0.14, 0.24, arch=True) for u in (-0.17, 0.17)]; windows(k, x, z, 0.78, d, 0.70, 2, PI, h=0.24); q = -Q90 if s > 0 else Q90; windows(k, x, z, 0.78, d, 0.70, 2, q, h=0.24); windows(k, x, z, 0.78, d, 0.24, 2, q, h=0.26); pitched(k, x, h, z, d, 0.80, 0.46, Q90, cope=0.075)
    stack(k, 0.01, 1.12, z + 0.10, 0.66, 3, Q90); stack(k, 0.01, 1.12, z - 0.34, 0.60, 2, Q90); railing(k, [(-0.86, 0.90), (-0.70, 0.90)]); railing(k, [(-0.40, 0.90), (0.42, 0.90)]); gaslamp(k, 0.01, 0.62, 0.62); k.barrel(-0.84, 0.10, r=0.085, h=0.21); k.crate(0.86, 0.42, 0.15, 0.3); k.bush(-0.84, 0.44, 0.11); k.bush(0.84, 0.72, 0.12); k.tufts(0, 0, 1.7, 1.6, 12)

def stall(k, x, z, ry, L, cols, w=0.62):
    """A market stall under a striped cloth."""
    with k.at(x, 0, z, ry):
        for s in (-1, 1): k.beam((s * w / 2, 0, -0.19), (s * w / 2, 0.70, -0.19), 0.035, 0.035, '#7a5636', True)
        k.block(0, 0.0, 0.02, w - 0.02, 0.24, 0.30, '#8b6239', mat='wood'); [k.put(rbox(w - 0.02, 0.020, 0.02, 0.004, 0.2), 'wood', '#6c4a2b', (0, 0.05 + 0.08 * i, 0.172)) for i in range(3)]; m = len(cols)
        for i, c in enumerate(cols):
            u = (i + 0.5) / m * (w - 0.06) - (w - 0.06) / 2; b = (w - 0.06) / m - 0.02; k.put(rbox(b, 0.05, 0.24, 0.006, 0.2), 'wood', '#b08a58', (u, 0.24, 0.03)); n = 16; k.put(ball(0.032, 0.030, 8, 5, True), 'paint', c, np.stack([u + W.rnd.uniform(-b * 0.38, b * 0.38, n), np.full(n, 0.295) + W.rnd.uniform(0, 0.02, n), 0.03 + W.rnd.uniform(-0.09, 0.09, n)], 1), vary=0.14)
        k.lbox(w - 0.04, 0.07, 0.25, 0.24, 0, 0.03, skip='-y')
    if ry == 0: k.awning(x, 0.74, z - 0.20, w + 0.10, 0.52)
    else:
        with k.at(x, 0, z, ry): k.awning(0, 0.74, -0.20, w + 0.10, 0.52)

def market(k, L):
    """A market hall with a clock turret and arched gates, and stalls on the square in front."""
    k.slab(0, 0, 0, 3.74, 0.024, 3.62, E['pave'], 'flags'); st = E['stone']; w, d, H = 3.30, 1.36, 0.96; z = -0.98; f = z + d / 2
    block(k, 0, z, w, d, H, bands=()); 
    for i in range(5):      # great arches along the front
        u = (i - 2) * 0.62; mid = i == 2
        with k.at(u, 0, f + 0.004): r = 0.20; k.put(rbox(2 * r, 0.44, 0.02, 0.002, 0.3), 'glow' if not mid else 'dark', '#ffb760' if not mid else '#1a130e', (0, 0.10, 0.002)); k.put(tube(r, r, 0.02, 20, 1), 'glow' if not mid else 'dark', '#ffb760' if not mid else '#1a130e', (0, 0.54, -0.008), rot(0, Q90, 0)); n = 11; [k.put(rbox(0.066, 0.085 * (1.4 if j == n // 2 else 1), 0.06, 0.008, 0.2, 0.002), 'stone', st, (math.sin(a) * (r + 0.01), 0.54 + math.cos(a) * (r + 0.01), 0.014), rot(0, 0, -a), vary=0.07) for j in range(n) for a in [(j + 0.5) / n * PI - Q90]]; [k.put(rbox(0.07, 0.44, 0.06, 0.008, 0.2, 0.002), 'stone', st, (s * (r + 0.04), 0.10, 0.014), vary=0.06) for s in (-1, 1)]
        with k.at(u, 0, f + 0.004):
            if not mid: [k.put(rbox(0.014, 0.44 + math.sqrt(max(0, 0.04 - q * q)), 0.02, 0.003, 0.3), 'iron', E['iron'], (q, 0.10, 0.014)) for q in (-0.10, 0, 0.10)]; [k.put(rbox(0.40, 0.016, 0.024, 0.003, 0.3), 'iron', E['iron'], (0, y, 0.016)) for y in (0.26, 0.53)]
            else: [k.put(rbox(0.19, 0.44, 0.03, 0.006, 0.2), 'paint', '#d8d8d8', (s * 0.30, 0.10, 0.045), rot(s * 0.35), team=1) for s in (-1, 1)]; k.put(rbox(0.44, 0.012, 0.05, 0.002, 0.2), 'stone', st, (0, 0.10, 0.02))
    for q in (Q90, -Q90): windows(k, 0, z, w, d, 0.34, 2, q, arch=True, h=0.26, w=0.22)
    windows(k, 0, z, w, d, 0.34, 6, PI, arch=True, h=0.26, w=0.22); pitched(k, 0, H + 0.035, z, w, d + 0.10, 0.60)
    with k.at(0, H + 0.10, z):       # a lantern of glass and iron along the ridge
        for s in (-1, 1):
            with k.at(s * 0.94, 0.44, 0): k.put(rbox(1.02, 0.22, 0.34, 0.006, 0.3), 'glow', '#d6e4df'); [k.put(rbox(0.016, 0.23, 0.36, 0.003, 0.3), 'iron', E['white'], (u, 0, 0)) for u in np.linspace(-0.50, 0.50, 9)]; k.put(rbox(1.05, 0.02, 0.37, 0.004, 0.3), 'iron', E['white'], [(0, 0, 0), (0, 0.205, 0)]); k.lbox(1.05, 0.23, 0.37, skip='-y'); k.gable(0, 0.22, 0, 1.04, 0.38, 0.12, 'slate', E['slate'], 0, 0.05, E['white'], None, end=0.02, board=False)
        k.walls(0, 0.34, 0, 0.44, 0.52, 0.44, 'plaster', E['white']); [clock(k, 0.0, 0.0, 0.0001) for _ in ()]
        for q in (0, Q90, PI, -Q90):
            with k.at(0, 0, 0, q): clock(k, 0.64, 0.222, 0.12)
        k.block(0, 0.85, 0, 0.54, 0.05, 0.54, st); k.hip(0, 0.90, 0, 0.42, 0.42, 0.44, 'slate', E['slate'], 0.06, E['iron'])
    stack(k, -1.46, H + 0.22, z - 0.24, 0.50, 2, Q90); [k.banner(s * 0.31, 0.62 - 0.30, f + 0.03, 0, 0.13, 0.34, False) for s in ()]; [k.banner(s * 1.55, 0.42, f + 0.03, 0, 0.14, 0.40) for s in (-1, 1)]
    fruit = (('#c8402c', '#d98b2b', '#7da33a'), ('#e0b63c', '#8f3b2f', '#c9cf6a'), ('#b9572e', '#6f9a3c', '#d9a441'), ('#cf5a3a', '#e2c04a', '#7a9c45'))
    for i, (x, zz) in enumerate(((-1.20, 0.42), (-0.28, 0.42), (1.18, 0.42), (-1.20, 1.36), (0.34, 1.36), (1.22, 1.36))): stall(k, x, zz, 0, L, fruit[i % 4])
    gaslamp(k, 0.46, 0.50); gaslamp(k, -0.46, 1.50); k.cart(-0.42, 1.02, 0.1); [k.barrel(x, zz, r=0.09, h=0.22) for x, zz in ((1.70, 0.10), (1.72, 0.32), (-1.72, 0.98))]; [k.crate(x, zz, s, a) for x, zz, s, a in ((1.68, 0.92, 0.20, 0.2), (-1.70, 0.02, 0.2, 0.4), (0.62, 0.98, 0.17, 0.5))]; [k.sack(0.70 + i * 0.17, 1.02 + 0.08 * (i % 2)) for i in range(3)]; k.tufts(0, 0, 3.7, 3.6, 8)

LOOKS = dict(steam=dict(era='steam', leaves=0.6)); DRAW = dict(steam=dict(hall=hall, cottage=cottage, cottage2=cottage2, market=market))
