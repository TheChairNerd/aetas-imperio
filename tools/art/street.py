"""The street behind the title: a rising cobbled lane between timbered houses, every stone, tile and leaf its own solid, lit in Cycles.
  blender -b --factory-startup -P tools/art/street.py -- <textures> <woods raw> <out folder> <wide|tall> [height in pixels] [samples]
SNOW=1 lays snow. ONLY=sun,sky,lamp picks the lights. PNG=1 also writes a finished picture to look at.
Each light is rendered on its own (sun, sky, lamps), so evening can fall in the game. What stands near the camera is a layer of its own.
Metres here; x right, y up, z towards the viewer; the street runs away along -z and s is the way walked up it."""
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
near, far = Kit(5), Kit(9)
def frames(k, w, h, col, cuts, t=0.050):
    """Timbers round the windows: posts beside them, a rail under and over them, long braces in the corners; the plaster stays in sight."""
    z = 0.006; b = lambda a, c, q=t: k.beam((a[0], a[1], z), (c[0], c[1], z), q, 0.045, col); X = sorted({round(v, 3) for v in (-w / 2 + 0.028, w / 2 - 0.028, *cuts)}); [b((x, 0.02), (x, h - 0.02)) for x in X]; b((-w / 2, 0.032), (w / 2, 0.032), 0.066); b((-w / 2, h - 0.032), (w / 2, h - 0.032), 0.066)
    for x0, x1, s in ((X[0], X[1], 1), (X[-1], X[-2], -1)):
        if abs(x1 - x0) > 0.16: k.put(swept([(x0 + (x1 - x0) * v, 0.05 + (h * 0.62) * (1 - v) ** 1.6, z + 0.004) for v in np.linspace(0, 1, 9)], 0.022, 8), 'wood', col)
    k.pegs([(x, y, 0.030) for x in X for y in (0.032, h - 0.032)])

# -- houses, in the units of the workshop (one = 3.4 m), the front at z = 0 looking to +z ----------
def casement(k, x, y, z, n=2, w=0.125, h=0.27, trim='#4a3322', shut=None, box=False, lit=1.0):
    """A row of leaded lights."""
    t = 0.028; T = n * w + (n + 1) * t
    k.put(rbox(T, h + 0.02, 0.012, 0.002, 0.3), 'dark', '#1a130d', (x, y - 0.01, z - 0.004))
    for i in range(n):
        u = x - T / 2 + t + w / 2 + i * (w + t); m = 5; q = h / m * 0.98
        for a in range(3):
            for b in range(m): k.put(rbox(w / 3 - 0.006, h / m - 0.006, 0.004, 0.001, 0.4), 'glass', rgb('#ffb860') * lit * R(0.55, 1.25), (u + (a - 1) * w / 3, y + b * h / m + 0.003, z + 0.004), rot(R(-0.05, 0.05), R(-0.05, 0.05)), vary=0.05)
        for a in range(4): k.put(rbox(0.005, h, 0.009, 0.001, 0.3), 'iron', '#3a3834', (u - w / 2 + a * w / 3, y, z + 0.008))
        for b in range(m + 1): k.put(rbox(w, 0.005, 0.009, 0.001, 0.3), 'iron', '#3a3834', (u, y + b * h / m - 0.0025, z + 0.008))
    for i in range(n + 1): u = x - T / 2 + t / 2 + i * (w + t); k.beam((u, y - 0.01, z + 0.014), (u, y + h + 0.01, z + 0.014), t, 0.042, trim)
    k.beam((x - T / 2 - 0.02, y + h + 0.022, z + 0.02), (x + T / 2 + 0.02, y + h + 0.022, z + 0.02), 0.036, 0.055, trim); k.beam((x - T / 2 - 0.03, y - 0.022, z + 0.030), (x + T / 2 + 0.03, y - 0.022, z + 0.030), 0.032, 0.085, trim)
    if shut:
        for s in (-1, 1):
            with k.at(x + s * (T / 2 + 0.082), y - 0.005, z + 0.022, s * 0.16):
                for i in range(3): k.put(rbox(0.046, h + 0.02, 0.014, 0.004, 0.08, 0.001), 'paint', shut, ((i - 1) * 0.048, 0, 0), vary=0.14)
                for v in (0.16, 0.78): k.put(rbox(0.142, 0.022, 0.012, 0.003, 0.1), 'paint', rgb(shut) * 0.8, (0, (h + 0.02) * v, 0.012)); k.put(rbox(0.09, 0.010, 0.006, 0.001, 0.2), 'iron', '#2a2622', (-s * 0.03, (h + 0.02) * v + 0.006, 0.020))
    if box: k.put(rbox(T + 0.06, 0.06, 0.075, 0.008, 0.08, 0.002), 'wood', '#7a5636', (x, y - 0.115, z + 0.062)); flowers(k, x, y - 0.055, z + 0.062, T + 0.03, 0.034, cols=[('#c8283a', '#e0506a', '#f0e8e0'), ('#e8a23a', '#f0d060', '#d86a30'), ('#7a4ab0', '#c890e0', '#f0f0ff')][int(R(0, 3))])

def shop_sign(k, x, y, z, kind, ry=0.0):
    """A painted board on an iron arm, seen from both ends of the lane."""
    with k.at(x, y, z, ry):
        k.put(swept([(0, 0, 0), (0, 0.0, 0.34)], 0.007), 'iron', '#26221e'); k.put(swept([(0, -0.12, 0), (0, -0.07, 0.10), (0, -0.015, 0.17), (0, 0, 0.20)], 0.005), 'iron', '#26221e'); k.put(swept([(0, math.sin(a) * 0.022 + 0.022, 0.335 + math.cos(a) * 0.022) for a in np.linspace(-1.5, 3.2, 12)], 0.004), 'iron', '#26221e')
        for q in (0.11, 0.29): k.put(swept([(0, 0, q), (0, -0.045, q)], 0.0035), 'iron', '#26221e')
        with k.at(0, -0.045, 0.20):
            round_ = kind in ('bread', 'cup'); board = '#6a4a2c' if kind != 'key' else '#33506a'
            if round_: k.put(tube(0.115, 0.115, 0.026, 28, 1), 'wood', board, (0.013, -0.115, 0), rot(0, 0, Q90)); k.put(tube(0.124, 0.124, 0.034, 28, 1, False), 'iron', '#2c2824', (0.017, -0.115, 0), rot(0, 0, Q90))
            else: k.put(rbox(0.026, 0.23, 0.24, 0.008, 0.06, 0.002), 'paint', board, (0, -0.23, 0)); [k.put(rbox(0.036, 0.018, 0.25, 0.003, 0.2), 'iron', '#2c2824', (0, v, 0)) for v in (-0.225, -0.024)]
            for s in (-1, 1):
                X = lambda pts: [(s * 0.020, p[1], p[0]) for p in pts]; c = -0.115
                if kind == 'bread':
                    for q in range(3): k.put(ball(0.030, 0.024, 12, 6, True), 'gold', '#d8a850', (s * 0.016, c + (-0.03, 0.022, -0.03)[q], (-0.036, 0, 0.036)[q]), None, (0.5, 1, 1.15))
                elif kind == 'cup': k.put(swept(X([(-0.035, c + 0.045), (-0.030, c - 0.045), (0.030, c - 0.045), (0.035, c + 0.045), (-0.035, c + 0.045)]), 0.007), 'gold', '#d8a850'); k.put(swept(X([(0.034, c + 0.025), (0.062, c + 0.02), (0.060, c - 0.02), (0.031, c - 0.022)]), 0.006), 'gold', '#d8a850')
                elif kind == 'key': k.put(swept(X([(0.052 + 0.026 * math.cos(a), c + 0.026 * math.sin(a)) for a in np.linspace(0, 2 * PI, 18)]), 0.006), 'gold', '#d8a850'); k.put(swept(X([(0.026, c), (-0.078, c)]), 0.006), 'gold', '#d8a850'); [k.put(swept(X([(u, c), (u, c - 0.028)]), 0.006), 'gold', '#d8a850') for u in (-0.072, -0.048)]
                elif kind == 'boot': k.put(swept(X([(0.020, c + 0.075), (0.022, c - 0.035), (0.030, c - 0.062), (-0.066, c - 0.062), (-0.060, c - 0.036), (-0.020, c - 0.020), (-0.020, c + 0.075), (0.020, c + 0.075)]), 0.006), 'gold', '#d8a850')
                elif kind == 'fish': k.put(swept(X([(0.075 * math.cos(a), c + 0.036 * math.sin(a)) for a in np.linspace(0.35, 2 * PI - 0.35, 22)] + [(0.105, c - 0.04), (0.105, c + 0.04), (0.071, c + 0.012)]), 0.006), 'gold', '#d8a850'); k.put(ball(0.007, full=True), 'gold', '#d8a850', (s * 0.022, c + 0.010, -0.040))

def house(k, w, d, hs, wall='#e6d8b8', trim='#4a3322', stone='#a89c86', roof='#a4553a', roofS='clay', front='gable', ground='stone', jet=0.10, shut=None, pitch=1.15, door=None, wins=(2, 3), arch=True, shop=None, chim=1, vine=0.0, boxes=0.6, brick=False, sag=0.05, side=0, lit=0.75, dormers=0):
    """A town house: hs are the heights of its floors, each floor leans out a little over the one below."""
    L = dict(wallS='plaster', wall=wall, frame=True, beam=trim, trim=trim); h0 = hs[0]; y = h0; z = 0.0
    k.walls(0, -0.5, -d / 2, w, h0 + 0.5, d, 'rubble' if ground == 'stone' else 'ashlar' if ground == 'ashlar' else 'plaster', stone if ground != 'plaster' else wall, low=False, quoin='#c4b89e' if ground == 'stone' else None)
    if ground == 'plaster':
        with k.at(0, 0, 0.004): k.framing(w, h0, trim, brace=False)
    for i, h in enumerate(hs[1:]):
        j = jet * (i + 1); z = j; D_ = d + j; mid = (z - d) / 2; n = max(3, round(w / 0.20))
        for q in range(n): u = (q + 0.5) / n * w - w / 2; k.beam((u, y - 0.030, z - jet - 0.10), (u, y - 0.030, z + 0.035), 0.055, 0.060, trim, out=(0, 1, 0));
        k.beam((-w / 2, y + 0.012, z + 0.012), (w / 2, y + 0.012, z + 0.012), 0.062, 0.050, trim)
        for u in (-w / 2 + 0.04, w / 2 - 0.04): k.put(swept([(u, y - 0.26, z - jet + 0.004), (u, y - 0.17, z - jet + 0.022), (u, y - 0.06, z - 0.01)], 0.022, 8), 'wood', trim)
        if brick:
            k.walls(0, y, mid, w - 0.01, h, D_ - 0.03, 'none', wall, low=False); k.put(rbox(w - 0.02, h, D_ - 0.03, 0.01, 0.3), 'plaster', '#b5a488', (0, y, mid)); c = 0.030; m = int(h / c)
            with k.at(0, y, z - 0.006):
                P = [((a + 0.5 * (b % 2)) * 0.082 - w / 2 + 0.04, b * c, 0) for b in range(m) for a in range(int(w / 0.082))]; k.put(rbox(0.076, c - 0.006, 0.02, 0.004, 0.2, 0.001), 'clay', '#b06a4e', P, vary=0.2)
        else: k.walls(0, y, mid, w, h, D_, 'plaster', wall, low=False, chips=2 if R(0, 1) < 0.4 else 0)
        c = max(1, round(w / 0.72)); g = [(q + 0.5) / c * w - w / 2 for q in range(c)]; nw = wins[0] if w / c < 0.80 else wins[1]; half = (nw * 0.125 + (nw + 1) * 0.028) / 2 + 0.028
        with k.at(0, y, z): frames(k, w, h, trim, [u + s * half for u in g for s in (-1, 1)])
        for s in (-1, 1):
            if side in (s, 2):
                with k.at(s * w / 2, y, mid, s * Q90): k.framing(D_, h, trim, t=0.060)
        for u in g: bx = R(0, 1) < boxes; casement(k, u, y + h * 0.30, z + 0.016, nw, h=min(0.30, h * 0.46), trim=trim, shut=shut, box=bx, lit=lit if R(0, 1) < 0.8 else 0.02)
        y += h
    ro = dict(style=roofS, col=roof, trim=trim, sag=sag)
    if front == 'gable':
        rh = w / 2 * pitch * 1.12; k.gable(0, y, (z - d) / 2, d + z, w, rh, turn=Q90, gend=lambda k_, H, dd, hh: gend(k_, H, dd, hh, L, lit), over=0.13, end=0.13, **ro)
        for c in range(chim): u = (-1) ** c * w * 0.24; k.chimney(u, y + rh * 0.38, -d * (0.45 + 0.3 * c), 0.62 + rh * 0.35, '#a2705a' if brick else '#a89c8c', 0.20); smoke.append(tuple(k.out((u, y + rh * 0.73 + 0.70, -d * (0.45 + 0.3 * c)))))
    else:
        rh = (d + z) / 2 * pitch * 0.92; k.gable(0, y, (z - d) / 2, w, d + z, rh, gend=lambda k_, H, dd, hh: gend(k_, H, dd, hh, L, lit), over=0.14, end=0.05, **ro)
        for c in range(dormers):
            u = (c + 0.5) / dormers * w - w / 2; a = 0.36; zz = z - (d + z) / 2 * 0.36; yy = y + rh * 0.20
            k.walls(u, yy - 0.10, zz - 0.18, a, 0.40, 0.46, 'plaster', wall, low=False)
            with k.at(u, yy - 0.02, zz + 0.05): k.framing(a, 0.32, trim, bays=1, brace=False, t=0.045)
            casement(k, u, yy + 0.05, zz + 0.062, 1, 0.13, 0.17, trim, lit=lit); k.gable(u, yy + 0.29, zz - 0.18, 0.46, a, 0.24, turn=Q90, gend=None, over=0.07, end=0.06, **{**ro, 'sag': 0})
        for c in range(chim): u = w * (0.30 - 0.6 * c); k.chimney(u, y + rh * 0.55, -d * 0.62, 0.55 + rh * 0.3, '#a2705a' if brick else '#a89c8c', 0.20); smoke.append(tuple(k.out((u, y + rh * 0.85 + 0.62, -d * 0.62))))
    # ground floor
    du = door if door is not None else -w * 0.28; k.door(du, 0.03, 0.016, 0, 0.27, 0.52, '#c9bda4' if arch and ground != 'plaster' else None, trim, ['#6a4a2c', '#5a2f24', '#2f4a44', '#44392c'][int(R(0, 4))], steps=1); post_lamp(k, du + 0.27, 0.62, 0.02) if R(0, 1) < 0.9 else None
    x0 = -w / 2 if du > 0 else du + 0.36; x1 = du - 0.36 if du > 0 else w / 2; mid = (x0 + x1) / 2; ww = x1 - x0
    if shop:
        o = min(ww - 0.08, 0.95); k.put(rbox(o, 0.40, 0.03, 0.004, 0.3), 'dark', '#1c1510', (mid, 0.28, 0.0)); [k.beam((mid + s * o / 2, 0.24, 0.02), (mid + s * o / 2, 0.70, 0.02), 0.045, 0.06, trim) for s in (-1, 1)]; k.beam((mid - o / 2 - 0.05, 0.705, 0.024), (mid + o / 2 + 0.05, 0.705, 0.024), 0.055, 0.07, trim); k.put(rbox(o + 0.04, 0.025, 0.24, 0.005, 0.1, 0.002), 'wood', '#8a6440', (mid, 0.255, 0.12)); [k.beam((mid + s * o * 0.42, 0.05, 0.05), (mid + s * o * 0.42, 0.25, 0.20), 0.03, 0.03, trim, out=(1, 0, 0)) for s in (-1, 1)]
        k.put(ball(0.05, 0.05, full=True), 'glow', '#ff9a4a', (mid + o * 0.2, 0.50, 0.004), None, (0.5, 0.5, 0.1)); lamps.append((*k.out((mid, 0.52, 0.06)), 0.8)); goods(k, mid, 0.28, 0.13, o * 0.9, shop)
        if shop != 'none': awn(k, mid, 0.80, 0.02, o + 0.16, 0.42, {'bread': ('#d8c89a', '#a4553a'), 'cloth': ('#e6dcc0', '#33607a'), 'pots': ('#e6dcc0', '#5a7040'), 'fish': ('#e0dcd0', '#3a5a72')}.get(shop, ('#e6dcc0', '#8a3a30')))
    elif ww > 0.4: casement(k, mid, 0.30, 0.012, 3 if ww > 0.62 else 2, trim=trim, box=R(0, 1) < boxes, lit=lit)
    if vine: ivy(k, (w / 2 - vine * 0.32) * (1 if du < 0 else -1), -0.05, 0.035, vine * 0.7, sum(hs) * 0.92, int(2600 * vine), AUTUMN if R(0, 1) < 0.25 else GREEN)
    return y

def gend(k, H, d, h, L, lit):
    D.face_fill(k, H, d, h, {**L, 'round': False}, True); casement(k, 0, h * 0.20, 0.020, 2, 0.11, min(0.24, h * 0.30), L['trim'], lit=lit)

def awn(k, x, y, z, w, d, cols, drop=0.15):
    if SNOW: V, F = grid(np.linspace(-1, 1, 70), np.linspace(0, 1, 30), lambda u, v: np.stack([x + u * w / 2 * 1.01, y - v * drop - 0.030 * np.sin(v * PI) - 0.012 + (0.045 + 0.012 * np.sin(u * 9 + v * 5)) * np.sqrt(np.clip(np.minimum((1 - np.abs(u)) * 14, (1 - v) * 9 + 0.15), 0, 1)) * np.clip(0.9 + 0.9 * np.sin(u * 5 + np.sin(v * 6) + w * 7), 0, 1), z + v * d * 1.01], 1)); k.put(Tpl(V, F[:, ::-1]), 'snow', '#e6ebf4', vary=0.0)
    """A striped cloth on two poles, sagging between its ribs."""
    n = max(5, round(w / 0.115)) | 1
    for i in range(n):
        a, b = -w / 2 + i * w / n, -w / 2 + (i + 1) * w / n; f = lambda u, v: np.stack([u, -v * drop - 0.030 * np.sin(v * PI) - 0.010 * np.sin((u + w / 2) / w * PI * 3) * v, v * d], 1); V, F = grid(np.linspace(a, b, 5), np.linspace(0, 1, 12), f); k.put(Tpl(V, F[:, ::-1]), 'cloth', cols[i % 2], (x, y, z), vary=0.03)
        V, F = grid(np.linspace(a, b, 7), np.linspace(0, 1, 5), lambda u, v: np.stack([u, -drop - v * 0.075 * (0.55 + 0.45 * np.sin((u - a) / (b - a) * PI)) - 0.010 * np.sin((u + w / 2) / w * PI * 3), np.full_like(u, d + 0.003) + 0.006 * np.sin(u * 30 + v * 3)], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', cols[i % 2], (x, y, z), vary=0.03)
    for s in (-1, 1): k.beam((x + s * (w / 2 - 0.02), y - 0.01, z), (x + s * (w / 2 - 0.02), y - drop - 0.01, z + d), 0.020, 0.020, '#6a4c30', out=(0, 1, 0))
    k.beam((x - w / 2, y - drop - 0.012, z + d - 0.004), (x + w / 2, y - drop - 0.012, z + d - 0.004), 0.022, 0.022, '#6a4c30')

APPLE = ['#b02a1e', '#c8452a', '#a83020', '#c8a032', '#8aa03a']
def pile(k, x, y, z, w, d, r, cols, n, mat='fruit', squash=0.92):
    q = W.rnd; m = 0; lay = 0; P = []
    while m < n and lay < 4:
        f = 1 - lay * 0.26; a = max(1, int(w * f / (r * 1.9))); b = max(1, int(d * f / (r * 1.9)))
        for i in range(a):
            for j in range(b):
                if m < n: P.append((x + (i + 0.5 - a / 2) * r * 1.92 + q.normal(0, r * 0.12), y + r * 0.95 + lay * r * 1.42 + q.normal(0, r * 0.08), z + (j + 0.5 - b / 2) * r * 1.92 + q.normal(0, r * 0.12))); m += 1
        lay += 1
    m = len(P); k.put(ball(r, r * squash, 14, 10, True), mat, np.array([rgb(cols[i]) for i in q.integers(0, len(cols), m)]), P, rots(q.uniform(0, 6, m), q.normal(0, 0.4, m), q.normal(0, 0.4, m)), np.repeat(q.uniform(0.86, 1.08, (m, 1)), 3, 1), vary=0.12); return P
def tray(k, x, y, z, w, d, h=0.055, tilt=0.0, col='#9a7248'):
    with k.at(x, y, z, 0, tilt):
        k.put(rbox(w, 0.010, d, 0.002, 0.2), 'wood', col); [k.put(rbox(w, h, 0.010, 0.002, 0.1, 0.001), 'wood', col, (0, 0, s * d / 2)) for s in (-1, 1)]; [k.put(rbox(0.010, h, d, 0.002, 0.1, 0.001), 'wood', col, (s * w / 2, 0, 0)) for s in (-1, 1)]
def loaf(k, P, l=0.075, r=0.030, col='#c08a48'): P = np.atleast_2d(P); m = len(P); k.put(ball(r, r * 0.85, 14, 8, True), 'fruit', col, P, rots(W.rnd.uniform(-0.5, 0.5, m), np.zeros(m), np.zeros(m)), (1, 1, l / r), vary=0.18)
def pot(k, x, y, z, r=0.05, h=0.10, col='#b0704a'):
    pr = [(0.55, 0), (0.86, 0.22), (1.0, 0.48), (0.86, 0.74), (0.55, 0.90), (0.66, 1.0)]; a = np.linspace(0, 2 * PI, 19); V, F = [], []
    for i, (q, v) in enumerate(pr): V += [(math.sin(t) * q * r, v * h, math.cos(t) * q * r) for t in a]
    for i in range(len(pr) - 1):
        for j in range(18): s = i * 19 + j; F.append((s, s + 1, s + 20, s + 19))
    k.put(Tpl(np.array(V), np.array(F)), 'clay', col, (x, y, z), vary=0.1)
def goods(k, x, y, z, w, kind):
    n = max(2, round(w / 0.24))
    for i in range(n):
        u = x + (i + 0.5) / n * w - w / 2
        if kind == 'bread': tray(k, u, y, z, w / n - 0.02, 0.17); loaf(k, [(u + (a - 1) * 0.062, y + 0.030 + 0.03 * (b % 2), z + (b - 0.5) * 0.05) for a in range(3) for b in range(2)])
        elif kind == 'cloth': [k.put(rbox(w / n - 0.03, 0.035, 0.16, 0.014, 0.05, 0.002), 'cloth', ['#8a2f34', '#33607a', '#c8a24a', '#5a7040', '#7a4a6a'][int(R(0, 5))], (u, y + 0.036 * j, z + R(-0.01, 0.01)), rot(R(-0.06, 0.06))) for j in range(3)]
        elif kind == 'pots': [pot(k, u + (a - 0.5) * 0.10, y, z + R(-0.04, 0.04), R(0.034, 0.048), R(0.08, 0.13), ['#b0704a', '#8a5a3a', '#6a7a6a'][int(R(0, 3))]) for a in range(2)]
        elif kind == 'fish': tray(k, u, y, z, w / n - 0.02, 0.17); k.put(ball(0.016, 0.022, 10, 8, True), 'steel', '#a8b4ba', [(u + (a - 1.5) * 0.045, y + 0.03, z) for a in range(4)], rots(np.zeros(4) + W.rnd.normal(0, 0.15, 4), np.zeros(4), np.zeros(4)), (1, 0.8, 4.2))
        else: tray(k, u, y, z, w / n - 0.02, 0.17); pile(k, u, y + 0.01, z, w / n - 0.04, 0.15, 0.021, APPLE, 40)

SILL = dict(cream='#e8dabb', ochre='#d6ab62', rose='#cf9a80', sage='#b8bf9c', white='#efe8d8', blue='#a9b8ba', sand='#d9c39a')
def put(k, s, hand, back, **o):
    """Sets a house on the lane: s its middle, side -1 left or 1 right, back how far its front stands from the middle of the lane."""
    p, a = frame(s, hand * back)
    with k.at(*p, R=rot(-hand * Q90 - a) * S): house(k, **o)
if True:
    put(far, 4.2, -1, 5.3, w=1.75, d=1.7, hs=(0.84, 0.70), wall=SILL['cream'], shut='#6a2f28', shop='cloth', door=0.62, front='gable', vine=0.0, boxes=0.9)
    put(far, 10.0, -1, 4.7, w=1.56, d=1.7, hs=(0.82, 0.70), wall=SILL['ochre'], trim='#4a3422', roof='#a8543a', shut='#3f5c62', front='gable', vine=0.5, boxes=0.8, door=-0.46, shop='bread')
    put(far, 15.2, -1, 4.3, w=1.40, d=1.7, hs=(0.80, 0.70, 0.60), wall=SILL['white'], trim='#4a3626', stone='#b8ac94', roof='#7d7468', roofS='slate', front='gable', boxes=0.7, door=0.42, vine=0.35)
    put(far, 20.2, -1, 4.4, w=1.46, d=1.7, hs=(0.80, 0.66), wall=SILL['rose'], trim='#46301f', front='eaves', dormers=2, roof='#b05c3e', vine=0.45, door=-0.38, shop='pots', shut='#4a5a3a')
    put(far, 25.2, -1, 4.1, w=1.36, d=1.7, hs=(0.80, 0.68, 0.58), wall=SILL['sage'], brick=True, roof='#94503a', front='gable', door=0.36)
    put(far, 30.0, -1, 4.0, w=1.42, d=1.7, hs=(0.80, 0.68), wall=SILL['cream'], roofS='slate', roof='#746c62', front='eaves', dormers=1, vine=0.4)
    put(far, 34.8, -1, 3.8, w=1.34, d=1.6, hs=(0.78, 0.68), wall=SILL['ochre'], front='gable'); put(far, 39.4, -1, 3.8, w=1.3, d=1.6, hs=(0.78, 0.66), wall=SILL['white'], front='gable', roof='#a8543a')
    put(far, 1.6, 1, 5.2, w=1.9, d=1.7, hs=(0.90, 0.68), wall=SILL['sand'], ground='ashlar', stone='#c2b59a', front='gable', door=-0.62, boxes=0.6, shop=None)
    put(far, 7.9, 1, 4.7, w=1.62, d=1.7, hs=(0.82, 0.70, 0.60), wall=SILL['white'], trim='#44301f', roofS='slate', roof='#6d675e', front='gable', shut='#7a3028', door=0.50, vine=0.55, boxes=0.9)
    put(far, 13.4, 1, 4.4, w=1.44, d=1.5, hs=(0.80,), wall=SILL['blue'], trim='#4a3422', ground='plaster', front='eaves', dormers=1, door=-0.42, shop='fish', roof='#a8583c')
    put(far, 24.6, 1, 4.3, w=1.4, d=1.7, hs=(0.82, 0.68), wall=SILL['cream'], front='gable', roof='#9c5038', vine=0.4)
    put(far, 29.6, 1, 4.1, w=1.36, d=1.7, hs=(0.80, 0.66), wall=SILL['rose'], front='gable', roofS='slate', roof='#746c62'); put(far, 34.4, 1, 3.9, w=1.36, d=1.7, hs=(0.80, 0.66), wall=SILL['ochre'], front='gable')
    # signs over the shops
    for s, side, b, kind, y in ((12.5, -1, 4.25, 'bread', 3.0), (17.6, -1, 3.85, 'boot', 2.9), (10.0, 1, 4.25, 'cup', 3.0), (15.6, 1, 4.35, 'fish', 2.5), (22.4, -1, 3.95, 'key', 2.8)):
        p, a = frame(s, side * b)
        with far.at(p[0], p[1] + y, p[2], R=rot(-side * Q90 - a) * S): shop_sign(far, 0, 0, 0, kind)

def cobbles(k):
    """Rows of rounded stones across the lane, sinking to a gutter in the middle, moss and grit between them."""
    q = W.rnd; T = [rbox(1, 1, 1, 0.30, 0.34, 0.07, 2.2) for _ in range(7)]; P, Z, A, Q = [], [], [], []; s = -3.5
    while s < 46:
        dz = q.uniform(0.115, 0.16); half = 5.6; x = -half; arc = lambda u: 0.10 * math.cos(u * 1.15)
        while x < half:
            g = abs(x) < 0.20; w = q.uniform(0.11, 0.21) if not g else 0.20; u = x + w / 2; pt, a = frame(s + dz / 2 + arc(u), u); y = pt[1] + 0.050 * min(1.0, abs(u) / 1.6) - 0.055 * (1 if g else 0) + q.normal(0, 0.006); P.append((pt[0], y - 0.10, pt[2])); Z.append((w - 0.014, 0.12, dz - 0.013)); A.append(-a + 0.115 * math.sin(u * 1.15)); Q.append(q.normal(0, 0.045, 2)); x += w
        s += dz
    P, Z, A, Q = np.array(P), np.array(Z), np.array(A), np.array(Q); pick = q.integers(0, 7, len(P)); tone = np.array([rgb(c) for c in ('#8d8578', '#7b766e', '#9a8d78', '#6e6c68', '#a39a8a', '#857464', '#5f625f')])[q.integers(0, 7, len(P))]
    for i, t in enumerate(T): m = pick == i; k.put(t, 'cobble', tone[m], P[m], rots(A[m], Q[m, 0], Q[m, 1]), Z[m], vary=0.14)
    n = 60; V, F = grid(np.linspace(-9, 9, 40), np.linspace(-5, 47, n * 2), lambda u, v: np.array([frame(b, a)[0] + [0, -0.040 + 0.050 * min(1.0, abs(a) / 1.6), 0] for a, b in zip(u, v)])); k.put(Tpl(V, F), 'soil', '#5c5140', vary=0.0)
    r = 5200; u = np.where(q.random(r) < 0.62, q.choice([-1, 1], r) * q.uniform(3.5, 5.2, r), q.uniform(-3.4, 3.4, r)); v = q.uniform(1.5, 34, r); B = np.array([frame(b, a)[0] + [0, 0.004 + 0.05 * min(1, abs(a) / 1.6), 0] for a, b in zip(u, v)]); G = np.stack([q.normal(0, 1, r), np.full(r, 0.9), q.normal(0, 1, r)], 1); leaves(k, B, G, 0.055, ['#5f7a30', '#6f8a3a', '#7d8a42', '#4f6a2a'], lobes=0)
cobbles(far)
if SNOW: # deep along the houses, trodden away in the middle
    f = lambda u, v: np.array([frame(b, a)[0] + [0, 0.05 * min(1.0, abs(a) / 1.6) - 0.062 + 0.115 * float(np.clip((abs(a) - 1.2) / 2.6, 0, 1)) + 0.050 * (math.sin(a * 1.7 + math.sin(b * 0.9) * 2) * 0.5 + math.sin(b * 1.3 + a * 0.8) * 0.4 + math.sin(b * 4.1 + a * 3.3) * 0.22 + math.sin(a * 7.0 - b * 5.0) * 0.12), 0] for a, b in zip(u, v)]); V, F = grid(np.linspace(-5.6, 5.6, 130), np.linspace(-4, 46, 520), f); far.put(Tpl(V, F), 'snow', '#e4e9f2', vary=0.0)

# the yard wall with a tree behind it, between two houses on the right
p, a = frame(19.1, 4.4)
with far.at(*p, R=rot(-Q90 - a) * S): far.walls(0, -0.4, -0.06, 1.75, 0.98, 0.14, 'rubble', '#a89c86', low=False); far.put(rbox(1.80, 0.05, 0.20, 0.012, 0.1, 0.004), 'stone', '#b8ac94', (0, 0.58, -0.06)); ivy(far, 0.35, 0.05, 0.03, 0.9, 0.62, 2600); ivy(far, -0.55, 0.05, 0.03, 0.5, 0.60, 1200); flowers(far, -0.1, 0.63, -0.06, 0.9, 0.05, 0.10)
# the town gate at the end
def gate(k):
    st = '#ab9f8a'; w, h, d = 1.7, 2.3, 1.0
    for s in (-1, 1):
        k.walls(s * 0.66, -0.4, 0, 0.62, 1.6, d, 'ashlar', st, low=False)
        with k.at(s * 1.12, -0.4, 0.05): k.put(tube(0.42, 0.40, 3.0, 40, 10), 'stone', rgb(st) * 0.8); n = 18; [k.put(k.ashlar[i % 5], 'stone', st, [(math.sin(a) * 0.42, i * 0.155, math.cos(a) * 0.42) for a in (np.arange(n) + 0.5 * (i % 2)) / n * 2 * PI], rots((np.arange(n) + 0.5 * (i % 2)) / n * 2 * PI, np.zeros(n), np.zeros(n)), (0.142, 0.147, 0.05), vary=0.14) for i in range(19)]; k.spire(0, 2.95, 0, 0.42, 0.95, 'clay', '#9a4c34', 0.12)
    k.walls(0, 1.2, 0, 1.5, 0.98, d, 'ashlar', st, low=False); m = 13
    for i in range(m): a = (i + 0.5) / m * PI - Q90; k.put(rbox(PI * 0.42 / m - 0.006, 0.17, 0.20, 0.010, 0.2, 0.002), 'stone', '#c9bda4', (math.sin(a) * 0.385, 0.78 + math.cos(a) * 0.385, d / 2 - 0.03), rot(0, 0, -a), vary=0.10)
    for u in np.arange(-0.6, 0.61, 0.24): k.put(rbox(0.13, 0.17, 0.16, 0.012, 0.1, 0.003), 'stone', st, (u, 2.18, d / 2 - 0.06), vary=0.12)
    for u in (-0.36, 0.36): casement(k, u, 1.62, d / 2 + 0.012, 1, 0.13, 0.27)
    k.banner(0, 1.32, d / 2 + 0.03, 0, 0.30, 0.62); [post_lamp(k, s * 0.52, 0.86, d / 2 + 0.02) for s in (-1, 1)]
p, a = frame(44.5, 0)
with far.at(p[0], p[1], p[2], R=rot(-a) * S * 0.86): gate(far)
p, a = frame(7.9, 4.68)
with far.at(p[0], p[1], p[2], R=rot(-Q90 - a) * S): post_lamp(far, 0.16, 0.60, 0.02)

def standard(k): k.put(tube(0.030, 0.020, 0.86, 10, 3), 'wood', '#5a432c'); k.put(tube(0.07, 0.05, 0.06, 12, 1), 'stone', '#a89c86'); post_lamp(k, 0, 0.80, 0.0, 0.14, 1.15)
# what stands about in the lane
def barrel(k, x, z, r=0.105, h=0.27, y=0.0): k.barrel(x, z, y, r, h)
def spot(k, s, side, f, ry=0.0):
    p, a = frame(s, side)
    with k.at(p[0], p[1] + 0.05 * min(1.0, abs(side) / 1.6), p[2], R=rot(ry - a) * S): f(k)
spot(far, 7.0, 4.0, lambda k: (barrel(k, 0, 0), barrel(k, 0.24, 0.05), barrel(k, 0.12, -0.02, 0.10, 0.26, 0.27), k.sack(-0.22, 0.03)))
spot(far, 11.4, 3.6, lambda k: (k.crate(0, 0, 0.22, 0.3), k.crate(0.05, -0.26, 0.20, 0.1), tray(k, 0, 0.24, 0, 0.20, 0.16), pile(k, 0, 0.25, 0, 0.18, 0.14, 0.022, APPLE, 40)))
spot(far, 12.9, -3.75, lambda k: (k.sack(0, 0), k.sack(0.2, 0.06), barrel(k, -0.26, -0.04), k.sack(0.08, 0.02, 0.09, 0.18)))
spot(far, 17.2, -3.4, lambda k: (pot(k, 0, 0, 0, 0.09, 0.17), flowers(k, 0, 0.16, 0, 0.12, 0.06, 0.16), pot(k, 0.2, 0, 0.1, 0.07, 0.13, '#8a5a3a'), flowers(k, 0.2, 0.12, 0.1, 0.10, 0.05, 0.14)))
spot(far, 20.4, 3.2, lambda k: k.cart(0, 0, 0.3), 0.5)
spot(far, 9.0, -4.1, lambda k: (pot(k, 0, 0, 0, 0.10, 0.20), flowers(k, 0, 0.19, 0, 0.16, 0.08, 0.20), barrel(k, 0.28, 0)))
for s_, b_ in ((15.6, -3.3), (17.4, 3.6), (27.5, 3.4), (30.0, -3.2)): spot(far, s_, b_, standard, -Q90 * np.sign(b_))
def bench(k): k.put(rbox(0.62, 0.03, 0.15, 0.006, 0.1, 0.003), 'wood', '#8a6440', (0, 0.13, 0)); [k.beam((s * 0.24, 0, 0), (s * 0.24, 0.13, 0), 0.03, 0.12, '#6f5136') for s in (-1, 1)]; k.put(tube(0.024, 0.026, 0.055, 12, 2), 'wood', '#8a6a48', [(0.1, 0.16, 0.02), (-0.14, 0.16, -0.01)])
spot(far, 8.9, 4.0, bench, -Q90)
def ladder(k): [k.beam((x, 0, 0.30), (x * 0.9, 1.02, 0.02), 0.028, 0.034, '#8a6a48') for x in (-0.09, 0.09)]; [k.beam((-0.09, v, 0.30 - v * 0.275), (0.09, v, 0.30 - v * 0.275), 0.02, 0.02, '#8a6a48') for v in np.arange(0.12, 1.0, 0.13)]
spot(far, 26.8, -3.7, ladder, Q90)
def shield(k, x, y, z, a, b, n, ry=0.0, tilt=0.0):
    """A knight's shield: bowed, painted in two colours, rimmed with iron."""
    w, h = 0.115, 0.27; edge = lambda v: np.where(v < 0.35, 1.0, np.sqrt(np.clip(1 - ((v - 0.35) / 0.65) ** 1.9, 0, 1))); f = lambda u, v: np.stack([u * w * edge(v), -v * h, 0.035 * (1 - u * u) + 0.006], 1)
    with k.at(x, y, z, ry, tilt):
        for i in range(4):
            u0, u1 = -1 + i * 0.5, -0.5 + i * 0.5
            for j in range(4): V, F = grid(np.linspace(u0, u1, 5), np.linspace(j / 4, (j + 1) / 4 - (0.004 if j == 3 else 0), 6), f); c = {0: i // 2, 1: int(i >= 2) ^ int(j >= 2), 2: j % 2, 3: int(i in (1, 2))}[n]; k.put(Tpl(V, F[:, ::-1]), 'paint', (a, b)[c], vary=0.02)
        E = [tuple(f(np.array([u]), np.array([0.0]))[0]) for u in np.linspace(-1, 1, 9)] + [tuple(f(np.array([1.0]), np.array([v]))[0]) for v in np.linspace(0.05, 0.99, 16)] + [tuple(f(np.array([-1.0]), np.array([v]))[0]) for v in np.linspace(0.99, 0.0, 16)]; k.put(swept(E, 0.006), 'steel', '#a8a8a4'); k.put(ball(0.020, 0.018, 12, 6, True), 'steel', '#b8b8b4', (0, -0.11, 0.040))
def armour(k):
    """The armourer's wall: shields, swords, a rack of spears."""
    for i, (a, b, n) in enumerate((('#a8322c', '#e8dcb8', 0), ('#2f5574', '#d8b048', 1), ('#e8dcb8', '#3f6040', 2), ('#30302e', '#d8b048', 3))): shield(k, -0.06 + i * 0.30, 0.74, 0.02, a, b, n)
    k.beam((-0.2, 0.36, 0.03), (0.98, 0.36, 0.03), 0.03, 0.05, '#5d432c')
    for i in range(6): x = -0.12 + i * 0.2; k.put(rbox(0.020, 0.30, 0.005, 0.002, 0.1), 'steel', '#b4b8ba', (x, 0.02, 0.07), rot(0, -0.12)); k.put(rbox(0.085, 0.014, 0.014, 0.004, 0.1), 'gold', '#c89a48', (x, 0.32, 0.034), rot(0, -0.12)); k.put(tube(0.008, 0.008, 0.07, 8, 1), 'wood', '#3a2418', (x, 0.33, 0.032), rot(0, -0.12)); k.put(ball(0.013, 0.013, 8, 5, True), 'gold', '#c89a48', (x, 0.405, 0.024))
p, a = frame(2.6, 5.2 - 0.04)
with far.at(p[0], p[1] + 0.03, p[2], R=rot(-Q90 - a) * S): armour(far)

def pumpkin(k, x, y, z, r):
    a = np.linspace(0, 2 * PI, 61); b = np.linspace(-1, 1, 15); A, B = np.meshgrid(a, b); q = np.cos(B * Q90) ** 0.8 * (1 - 0.13 * np.abs(np.sin(A * 5)) ** 0.5 ) * r; V = np.stack([(np.sin(A) * q).ravel(), (np.sin(B * Q90) * r * 0.70 * (1 - 0.18 * np.cos(B * Q90) ** 0)).ravel() + r * 0.62, (np.cos(A) * q).ravel()], 1); F = np.array([(j * 61 + i, j * 61 + i + 1, j * 61 + i + 62, j * 61 + i + 61) for j in range(14) for i in range(60)]); k.put(Tpl(V, F), 'fruit', ['#cc6a20', '#c8782c', '#b85a1c'][int(R(0, 3))], (x, y, z), rot(R(0, 6), 0.08)); k.put(swept([(0, r * 1.1, 0), (0.006, r * 1.35, 0), (0.02, r * 1.5, 0.008)], r * 0.10), 'wood', '#6a6a3a', (x, y, z))
# the market stall in the sun, near the camera on the left: a layer of its own
def stall(k):
    w, d = 1.36, 0.58; pole = '#6a4c30'
    for u in (-w / 2, w / 2):
        for z in (-d / 2, d / 2): k.beam((u, 0, z), (u, 0.86 if z < 0 else 0.70, z), 0.036, 0.036, pole)
    awn(k, 0, 0.90, -d / 2 - 0.05, w + 0.18, d + 0.20, ('#ece2c8', '#a8322c'), 0.20)
    for i in range(5): k.put(rbox(w + 0.04, 0.020, d / 5 - 0.004, 0.004, 0.1, 0.002), 'wood', '#8f6b45', (0, 0.262, (i - 2) * d / 5), vary=0.14)
    V, F = grid(np.linspace(-w / 2 - 0.01, w / 2 + 0.01, 60), np.linspace(0, 1, 14), lambda u, v: np.stack([u, 0.262 - v * 0.235, d / 2 + 0.012 + 0.012 * np.sin(u * 34 + np.sin(u * 9)) * v], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', '#c2ab78', vary=0.02)
    x = -0.50
    for kind in ('apple', 'pear', 'cab', 'carrot', 'bread'):
        with k.at(x, 0.285, 0.03):
            with k.at(0, 0.02, 0.06, 0, 0.30):
                tray(k, 0, 0, 0, 0.235, 0.34, 0.06)
                if kind == 'apple': pile(k, 0, 0.012, 0, 0.21, 0.31, 0.022, ['#b3261c', '#c63a24', '#9c2018', '#c8602e'], 110)
                elif kind == 'pear': pile(k, 0, 0.012, 0, 0.21, 0.31, 0.022, ['#c8b04a', '#b8a840', '#d0b858', '#a8a03c'], 110, squash=1.2)
                elif kind == 'cab':
                    P = pile(k, 0, 0.012, 0, 0.22, 0.32, 0.048, ['#8fae5a', '#a4bc6c', '#7a9c4c'], 14, 'leaf'); r = W.rnd
                    for c in P: m = 60; a = r.uniform(0, 6.28, m); e = r.uniform(0.0, 1.2, m); N = np.stack([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)], 1); leaves(k, np.array(c) + N * 0.040 + [0, 0.010, 0], N, 0.046, ['#7fa04c', '#94b460', '#a8c078'], lobes=2)
                elif kind == 'carrot':
                    m = 46; r = W.rnd; P = np.stack([r.uniform(-0.09, 0.09, m), r.uniform(0.02, 0.075, m), r.uniform(-0.12, 0.10, m)], 1); k.put(tube(0.013, 0.003, 0.12, 9, 3), 'fruit', '#d0702a', P, rots(r.normal(0, 0.2, m), Q90 + r.normal(0, 0.12, m), np.zeros(m)), vary=0.14); P2 = np.repeat(P, 6, 0) + r.normal(0, 0.012, (m * 6, 3)); leaves(k, P2 + [0, 0.004, -0.015], np.stack([r.normal(0, 0.5, m * 6), r.uniform(0.2, 1, m * 6), -np.ones(m * 6)], 1), 0.034, GREEN, lobes=7)
                else: loaf(k, [(a * 0.075 - 0.075, 0.040 + 0.045 * (c % 2), b * 0.095 - 0.10) for c in range(2) for a in range(3) for b in range(3)], 0.05, 0.036, '#c48c48')
        x += 0.25
    for i, c in enumerate(('#8a6a48', '#b0704a', '#6a7a6a')): pot(k, 0.40 + i * 0.13, 0.285, -0.20, 0.05, 0.13, c)
    for u in (-0.42, -0.12, 0.22): # onions and herbs on strings
        m = 11; P = np.array([(u + R(-0.018, 0.018), 0.66 - i * 0.022, d / 2 - 0.02 + R(-0.016, 0.016)) for i in range(m)])
        if u != -0.12: k.put(ball(0.020, 0.018, 12, 8, True), 'fruit', '#c08a48' if u < 0 else '#8a3a4a', P, vary=0.15)
        else: leaves(k, np.repeat(P, 34, 0) + W.rnd.normal(0, 0.014, (m * 34, 3)), W.rnd.normal(0, 1, (m * 34, 3)), 0.024, ['#7a8a4a', '#8a9a5a', '#8a7aa0'])
        k.put(swept([(u, 0.80, d / 2 - 0.02), (u, 0.44, d / 2 - 0.02)], 0.003), 'rope', '#b89a6a')
    k.crate(-0.42, 0.44, 0.24, 0.15); [pumpkin(k, *q) for q in ((-0.46, 0.235, 0.40, 0.052), (-0.36, 0.235, 0.47, 0.046), (-0.42, 0.300, 0.44, 0.042), (-0.62, 0.0, 0.50, 0.085), (-0.24, 0.0, 0.56, 0.070))]; k.crate(0.0, 0.42, 0.22, -0.1); pile(k, 0.0, 0.19, 0.42, 0.17, 0.17, 0.030, ['#8a9a4a', '#7a8a40'], 20); k.sack(0.34, 0.40, 0.11); k.sack(0.54, 0.44, 0.10); barrel(k, 0.80, 0.10); pile(k, 0.80, 0.25, 0.10, 0.15, 0.15, 0.022, APPLE, 30)
    post_lamp(k, w / 2 + 0.02, 0.60, d / 2 - 0.02, 0.10);
p, a = frame(5.5, -3.0)
with near.at(p[0], p[1] + 0.04, p[2], R=rot(Q90 - 0.20) * S): stall(near)

# bunting over the lane
ROPES = [[*(frame(s0, a0)[0] + [0, y0, 0]), *(frame(s1, a1)[0] + [0, y1, 0])] for s0, a0, y0, s1, a1, y1 in ((14.0, -3.9, 5.6, 10.6, 4.0, 5.9), (22.5, -3.9, 5.2, 25.0, 3.9, 5.4), (31.0, -3.6, 5.6, 33.0, 3.6, 5.8))]  # the game hangs the pennants, so that the wind can have them

# castle on its hill, church in the town
LK = {**D.LOOKS['river'], 'stone': '#b8ac96', 'roof': '#8a4a38'}
with far.at(62, 84, -430, R=rot(0.5) * 17): D.DRAW['keep'](far, LK)
for x, z, y, r in ((30, -418, 76, 9), (94, -424, 77, 10), (80, -400, 70, 7), (44, -402, 71, 7)):
    with far.at(x, y, z, R=rot(0.4) * r): D.DRAW['tower'](far, LK)
with far.at(-3.5, 3.6, -72, R=rot(0.35) * 5.6): D.DRAW['abbey'](far, LK)
for i, (x, z, r) in enumerate(((13, -58, 0.3), (21, -64, -0.3), (17, -80, 0.2), (31, -74, 0.4), (5, -84, 0.1), (28, -92, 0.2), (-10, -92, 0.0), (40, -96, 0.4))):
    with far.at(x, 3.0 + 0.03 * (-z - 50), z, R=rot(r) * S * 1.25): house(far, w=1.5, d=1.7, hs=(0.8, 0.7), wall=list(SILL.values())[i % 7], front='gable' if i % 2 else 'eaves', boxes=0, dormers=0, lit=0.9)
print(f'built in {time.time() - t00:.0f} s', flush=True)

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
ground('hills', -520, 640, -680, -52, 360, 220, hill, meadow, 1)
def peaks(x, z): d = np.clip((-z - 700) / 1500, 0, 1); return 20 + d * (300 + 380 * np.clip(fbm(x / 620 + 3, z / 620, 7, True, 21) * 0.55 + 0.35, -0.2, 1.4)) + (0.75 + 0.25 * fbm(x / 300, z / 300, 6, True, 9)) * (720 * np.exp(-np.hypot((x + 20) / 520, (z + 2100) / 620) * 1.7) + 560 * np.exp(-np.hypot((x - 520) / 460, (z + 2300) / 620) * 1.8))
def rock(x, y, z, up): sn = np.clip((y - (250 if not SNOW else 60)) / 150 + (up - 0.62) * 2.4 + 0.25 * fbm(x / 60, z / 60, 4, seed=4), 0, 1)[:, None]; r = np.array([[0.13, 0.135, 0.14]]) * (1 + 0.25 * fbm(x / 40, z / 40, 4, seed=6))[:, None]; g = np.array([[0.055, 0.08, 0.04]]); lo = np.clip((210 - y) / 120, 0, 1)[:, None]; return (r * (1 - lo) + g * lo) * (1 - sn) + np.array([[0.82, 0.86, 0.92]]) * sn
ground('peaks', -2600, 2800, -3000, -600, 900, 420, peaks, rock, 2)

def tree(name, x, y, z, tall, turn=0.0):
    H = json.load(open(f'{WOODS}/{name}.grown.json')); B = open(f'{WOODS}/{name}.bin', 'rb').read(); arr = lambda s, t: np.frombuffer(B, t, s[1], s[0]); objs = []
    for n, q in H['parts'].items():
        if SNOW and n == 'leaf' and not H['needle']: continue
        V = arr(q['pos'], np.float32).reshape(-1, 3); V = V * tall / max(V[:, 2].max(), 1e-3); I = arr(q['idx'], np.uint32).astype(np.int32); C = arr(q['col'], np.float32).reshape(-1, 3) if q['col'] else np.tile(np.array(H['colour']['bark'], np.float32) * 0.8, (len(V), 1)); f = len(I) // 3; me = bpy.data.meshes.new(name + n); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.ravel()); me.loops.add(f * 3); me.loops.foreach_set('vertex_index', I); me.polygons.add(f); me.polygons.foreach_set('loop_start', np.arange(f, dtype=np.int32) * 3); me.update(calc_edges=True); a = me.attributes.new('paint', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([C, np.ones((len(V), 1), np.float32)], 1).astype(np.float32).ravel()); me.materials.append(MAT[W.MI['leaf' if n == 'leaf' else 'bark']]); o = bpy.data.objects.new(name + n, me); sc.collection.objects.link(o); o.location = (x, -z, y); o.rotation_euler = (0, 0, turn); objs.append(o)
    return objs
p, a = frame(19.4, 6.6); tree('maple3', p[0], p[1] - 0.1, p[2], 7.2, 1.0)
for i, (n, x, z, t) in enumerate((('fir1', -14, -58, 9), ('fir2', -19, -64, 11), ('poplar1', 36, -60, 12), ('oak2', 9, -72, 9), ('oak1', 26, -84, 10), ('fir1', 44, -78, 11), ('poplar1', -6, -78, 13), ('birch1', 18, -70, 8))): tree(n, x, float(hill(np.array(x * 1.0), np.array(z * 1.0))) - 0.5, z, t, i * 1.7)
far_o = detailed(far, 'far'); near_o = detailed(near, 'near')

# -- light and camera ---------------------------------------------------------------------------------
l = bpy.data.lights.new('sun', 'SUN'); l.energy = PI; l.angle = math.radians(1.0); sun = bpy.data.objects.new('sun', l); sc.collection.objects.link(sun); sun.rotation_euler = Vector(g2b(SUN)).to_track_quat('Z', 'Y').to_euler()
LAMPS = []
for x, y, z, s in lamps: L_ = bpy.data.lights.new('lamp', 'POINT'); L_.energy = 85 * s; L_.color = (1.0, 0.62, 0.28); L_.shadow_soft_size = 0.05; o = bpy.data.objects.new('lamp', L_); o.location = (x, -z, y); sc.collection.objects.link(o); LAMPS.append(o)
look_from(V0['fov'], np.array(V0['eye']), np.array(V0['look']), int(round(TALL * V0['aspect'] / 8) * 8), TALL)
def light(which):
    sun.hide_render = which != 'sun'; bg.inputs[1].default_value = 1.0 if which == 'sky' else 0.0; [setattr(o, 'hide_render', which != 'lamp') for o in LAMPS]
    for em, s in GLOW: em.inputs[1].default_value = s if which == 'lamp' else 0.0
out = {}; which = os.environ.get('ONLY', 'sun,sky,lamp').split(',')
def layer(tag):
    for q in which: light(q); out[tag + q] = shot(tag + q)
    if QUICK and tag == 'front-': return
    light('none'); out[tag + 'data'] = data(tag)
QUICK = os.environ.get('QUICK'); near_o.visible_camera = False; layer('back-')
near_o.visible_camera = True
for o in bpy.data.objects:
    if o.type == 'MESH' and o is not near_o: o.is_holdout = True
layer('front-')
np.savez(f'{OUTDIR}/{VIEW}{"-snow" if SNOW else ""}.npz', **{k_: v.astype(np.float16 if 'data' not in k_ else np.float32) for k_, v in out.items()})
json.dump(dict(view=VIEW, **{k_: v for k_, v in V0.items()}, sun=SUN.tolist(), lamps=[[round(float(v), 3) for v in q] for q in lamps], smoke=[[round(float(v), 3) for v in q] for q in smoke], ropes=[[round(float(v), 3) for v in q] for q in ROPES], lane=[[round(float(v), 3) for v in frame(s_, 0)[0]] for s_ in np.arange(-3, 47, 1.0)]), open(f'{OUTDIR}/{VIEW}.json', 'w'))
print(f'STREET done in {time.time() - t00:.0f} s', flush=True)
