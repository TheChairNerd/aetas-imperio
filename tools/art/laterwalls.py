"""Walls, gates and fields of the ages after the Middle Ages, from the same kit as designs.py: brick with sandstone, cast concrete with barbed wire, smooth blast walls, armoured bulkheads.
A run goes on past both ends like the old ones, so that stretches side by side read as one wall; whatever repeats, repeats once in a tile."""
import math, numpy as np
import workshop as W
from workshop import rbox, tube, ball, swept, rot, rots, rgb, PI
Q90 = PI / 2; T, H, FAR = 0.70, 0.80, 1.7; SEAM = '#23211f'
ERA = dict(
    steam=dict(face='#8e3f2c', trim='#cdbb95', dark='#5c2a20', mat='stone'), iron=dict(face='#8b877d', trim='#6d6a63', dark='#4b4844', mat='plaster'),
    glass=dict(face='#d5d6d3', trim='#9aa0a6', dark='#5e6368', mat='plaster'), space=dict(face='#6d7178', trim='#b9b8b0', dark='#33363b', mat='iron'))

def brick(k, w, h, col, y=0.0):
    """Courses of brick on a face seen from +z."""
    n = max(1, round(h / 0.056)); c = h / n; P, S = [], []
    for j in range(n):
        m = max(1, round(w / 0.125)); b = w / m; off = 0.5 * (j % 2)
        for i in range(m + (1 if off else 0)): x0 = max(-w / 2, -w / 2 + (i - off) * b); x1 = min(w / 2, -w / 2 + (i - off + 1) * b); P.append(((x0 + x1) / 2, y + j * c, -0.022)); S.append((x1 - x0 - 0.009, c - 0.009, 0.05))
    P, S = np.array(P), np.array(S); tone = rgb(col) * (1 + W.rnd.uniform(-0.17, 0.17, (len(P), 1))) * np.where(W.rnd.random((len(P), 1)) < 0.12, [[0.72, 0.74, 0.8]], [[1, 1, 1]]); k.put(rbox(1, 1, 1, 0.05, 0.6), 'stone', tone, P, None, S, vary=0.05); k.put(rbox(w - 0.004, h, 0.03, 0.002, 0.5), 'plaster', '#8c8172', (0, y, -0.034))
def plates(k, w, h, col, y, a, b, gap=0.012, rivets=True, mat='iron', deep=0.03, vary=0.07):
    """Panels in rows and columns, with rivets at their corners."""
    n, m = max(1, round(w / a)), max(1, round(h / b)); a, b = w / n, h / m; P = [(-w / 2 + (i + 0.5) * a, y + j * b + gap / 2, 0) for i in range(n) for j in range(m)]; k.put(rbox(a - gap, b - gap, deep, 0.008, 0.12, 0.002), mat, col, P, vary=vary); k.put(rbox(w, h, 0.02, 0.002, 0.5), 'dark', SEAM, (0, y, -0.012))
    if rivets: k.put(ball(0.0085, 0.007, 6, 3), 'iron', rgb(col) * 0.8 if isinstance(col, str) else col, [(x + s * (a / 2 - 0.028), z + (b - gap) * q + (0.02 if q < 0.5 else -0.02), deep / 2) for x, z, _ in P for s in (-1, 1) for q in (0, 1)], rot(0, Q90, 0), vary=0.05)
def coil(k, w, y, z, r=0.075):
    """Barbed wire rolled along the top."""
    n = int(w / 0.05); t = np.linspace(0, n * 2 * PI, n * 9); x = np.linspace(-w / 2, w / 2, len(t)); k.put(swept(list(zip(x, y + r + np.sin(t) * r, z + np.cos(t) * r)), 0.0055, 4), 'iron', '#8e8c86', vary=0.02)
    with k.at(-0.5, y + r, z, 0, 0, -Q90): k.ltube(r * 1.02, r * 1.02, 1.0, 6, 0, False)
def lamp(k, x, y, z, col='#ffcf87', r=0.045): k.put(tube(r * 1.2, r * 1.1, 0.02, 10, 1), 'iron', '#35322e', (x, y, z)); k.put(tube(r, r * 0.9, 0.09, 10, 2), 'glow', col, (x, y + 0.02, z)); k.put(tube(r * 1.35, 0.004, 0.05, 10, 2), 'iron', '#35322e', (x, y + 0.11, z)); k.lbox(r * 2, 0.17, r * 2, y, x, z, skip='-y')
def team(k, w, h, d, at, b=0.006): k.put(rbox(w, h, d, b, 0.15, 0.001), 'paint', '#d8d8d8', at, team=1, vary=0.03)

def side(k, e, w, h, y0=0.0):
    """One face of a wall as wide as w, from the ground up to h, seen from +z; everything repeats after half a tile or a tile."""
    E = ERA[e]
    if e == 'steam':
        brick(k, w, h + 0.4, E['face'], -0.4); n = max(1, round(w / 0.5)); g = w / n; xs = [(i - (n - 1) / 2) * g for i in range(n)] if w > 1.2 else []
        k.put(rbox(w, 0.30, 0.05, 0.01, 0.3, 0.003), 'stone', E['trim'], (0, -0.2, 0.01), vary=0.05)
        for x in xs: k.put(rbox(0.13, h - 0.10, 0.05, 0.008, 0.2, 0.002), 'stone', E['face'], (x, 0.10, 0.012), vary=0.05); k.put(rbox(0.16, 0.05, 0.07, 0.008, 0.2, 0.002), 'stone', E['trim'], (x, h - 0.12, 0.015)); k.put(rbox(0.035, 0.18, 0.02, 0.003, 0.2), 'dark', '#15110e', (x + 0.25, h * 0.45, 0.004)); k.put(rbox(0.09, 0.03, 0.03, 0.004, 0.2), 'stone', E['trim'], (x + 0.25, h * 0.45 + 0.18, 0.01))
    elif e == 'iron':
        plates(k, w, h + 0.4, E['face'], -0.4, 0.5, 0.40, 0.014, False, 'plaster', 0.03, 0.06); n = max(1, round(w / 0.5)); g = w / n
        for i in range(n + 1): x = (i - n / 2) * g; k.put(rbox(0.06, h + 0.36, 0.045, 0.006, 0.3), 'iron', '#5d5049', (x, -0.4, 0.014), vary=0.10); k.put(rbox(0.012, h + 0.36, 0.075, 0.003, 0.3), 'iron', '#54473f', (x, -0.4, 0.02), vary=0.10)
        k.put(tube(0.014, 0.014, 0.012, 8, 1), 'dark', '#2c2926', [((i - n / 2 + q) * g, j, 0.013) for i in range(n) for q in (0.28, 0.72) for j in (0.10, 0.30, 0.50, 0.70)], rot(0, Q90, 0))
    elif e == 'glass':
        k.put(rbox(w, h + 0.4, 0.05, 0.004, 0.25, 0.002), 'plaster', E['face'], (0, -0.4, -0.012), vary=0.03); k.put(rbox(w, 0.24, 0.10, 0.02, 0.25, 0.002), 'plaster', '#b9bbb8', (0, -0.1, 0.0), vary=0.03); n = max(1, round(w / 0.5)); g = w / n; k.put(rbox(0.010, h, 0.02, 0.002, 0.3), 'dark', '#6c6e6e', [((i - n / 2) * g, 0.14, 0.006) for i in range(n + 1)]); team(k, w, 0.10, 0.016, (0, h * 0.62, 0.010)); k.put(rbox(w, 0.012, 0.018, 0.002, 0.3), 'iron', '#8c9297', [(0, h * 0.62 - 0.014, 0.011), (0, h * 0.62 + 0.102, 0.011)])
        k.put(tube(0.016, 0.016, 0.01, 8, 1), 'iron', '#7e8488', [((i - n / 2 + q) * g, j, 0.013) for i in range(n) for q in (0.2, 0.8) for j in (0.24, 0.72)], rot(0, Q90, 0))
    else:
        k.put(rbox(w, 0.34, 0.09, 0.03, 0.3, 0.003), 'iron', E['dark'], (0, -0.2, 0.0), vary=0.05); plates(k, w, h - 0.16, E['face'], 0.15, 0.5, 0.32, 0.018, True); n = max(1, round(w / 0.5)); g = w / n
        for i in range(n):
            x = (i - (n - 1) / 2) * g; k.put(rbox(0.30 * g / 0.5, 0.035, 0.03, 0.006, 0.2), 'glow', '#ffa24a', (x, 0.455, 0.012)); k.put(rbox(0.34 * g / 0.5, 0.012, 0.045, 0.003, 0.2), 'iron', E['dark'], [(x, 0.44, 0.014), (x, 0.492, 0.014)])
            if i % 2 == 0: team(k, 0.34 * g / 0.5, 0.16, 0.022, (x, 0.53, 0.014))
            else: k.put(rbox(0.26, 0.014, 0.03, 0.003, 0.2), 'dark', '#17181a', [(x, 0.54 + 0.032 * j, 0.012) for j in range(5)])
            k.put(rbox(0.065, h + 0.1, 0.075, 0.018, 0.2, 0.002), 'iron', E['trim'], (x + g / 2, -0.1, 0.010), vary=0.06)

def cap(k, e, w, d, y, run=True):
    """The top: coping, walk and what stands on it."""
    E = ERA[e]
    if e == 'steam':
        k.put(rbox(w, 0.02, d - 0.1, 0.004, 0.3), 'stone', '#9c9184', (0, y - 0.01, 0))
        for s in (-1, 1): m = max(2, round(w / 0.25)); k.put(rbox(w / m - 0.006, 0.17, 0.10, 0.008, 0.2, 0.002), 'stone', E['face'], [((i - (m - 1) / 2) * w / m, y, s * (d / 2 - 0.05)) for i in range(m)], vary=0.10); k.put(rbox(w / m - 0.004, 0.05, 0.15, 0.012, 0.2, 0.003), 'stone', E['trim'], [((i - (m - 1) / 2) * w / m, y + 0.17, s * (d / 2 - 0.05)) for i in range(m)], vary=0.07)
    elif e == 'iron':
        k.put(rbox(w, 0.06, d + 0.05, 0.010, 0.25, 0.003), 'plaster', E['trim'], (0, y - 0.02, 0), vary=0.05)
    elif e == 'glass':
        k.put(rbox(w, 0.05, d + 0.04, 0.010, 0.25, 0.002), 'iron', E['trim'], (0, y - 0.02, 0), vary=0.03); k.put(rbox(w, 0.006, 0.05, 0.001, 0.3), 'iron', '#c9ced2', [(0, y + 0.03, s * (d / 2 - 0.02)) for s in (-1, 1)])
    else:
        k.put(rbox(w, 0.10, d + 0.06, 0.030, 0.25, 0.003), 'iron', E['trim'], (0, y - 0.05, 0), vary=0.04); k.put(rbox(w, 0.012, 0.13, 0.002, 0.3), 'dark', '#1d1f22', (0, y + 0.045, 0)); m = max(1, round(w / 0.125)); k.put(rbox(0.05, 0.010, 0.11, 0.002, 0.2), 'iron', '#7b7f86', [((i - (m - 1) / 2) * w / m, y + 0.05, 0) for i in range(m)])

def run(k, e, turn=0.0):
    with k.at(0, 0, 0, turn):
        k.put(rbox(FAR, H + 0.36, T - 0.06, 0.01, 0.6), 'plaster', rgb(ERA[e]['dark']), (0, -0.4, 0)); k.lbox(1.0, H + 0.4, T, -0.4, skip='-x+x-y'); k.lbox(1.0, H + 0.4, T, -0.4, skip='+z-z+y-y', dens=0.15)      # plain ends: seen where the ground steps
        for ry in (0, PI):
            with k.at(0, 0, 0, ry):
                with k.at(0, 0, T / 2 - 0.02): side(k, e, 2.0, H)
        cap(k, e, 2.0, T, H)
        if e == 'steam': [k.lbox(1.0, 0.225, 0.13, H, 0, s * (T / 2 - 0.05), skip='-x+x-y') for s in (-1, 1)]; k.lbox(1.0, 0.32, T + 0.05, -0.2, skip='-x+x-y')
        if e == 'iron':
            k.lbox(1.0, 0.07, T + 0.05, H - 0.02, skip='-x+x'); [coil(k, 2.0, H + 0.04, z) for z in (-0.16, 0.16)]; [k.beam((x, H, s * 0.10), (x, H + 0.20, s * 0.34), 0.022, 0.022, '#5d5049', 4, mat='iron') for x in (-0.5, 0.5) for s in (-1, 1)]
        if e == 'glass':
            k.lbox(1.0, 0.05, T + 0.04, H - 0.02, skip='-x+x'); k.lbox(1.0, 0.24, T + 0.06, -0.1, skip='-x+x-y')
            for s in (-1, 1):      # a rail along both edges of the walk
                k.put(rbox(0.03, 0.20, 0.03, 0.004, 0.2), 'iron', '#8c9297', [(x, H + 0.03, s * 0.30) for x in (-0.75, -0.25, 0.25, 0.75)]); k.put(rbox(2.0, 0.03, 0.035, 0.006, 0.3), 'iron', '#c9ced2', (0, H + 0.21, s * 0.30)); k.lbox(1.0, 0.035, 0.04, H + 0.21, 0, s * 0.30, skip='-x+x'); [k.lbox(0.035, 0.19, 0.035, H + 0.03, x, s * 0.30, skip='-y+y') for x in (-0.25, 0.25)]
        if e == 'space': k.lbox(1.0, 0.105, T + 0.06, H - 0.05, skip='-x+x'); k.lbox(1.0, 0.34, T + 0.05, -0.2, skip='-x+x-y'); [k.lbox(0.07, H + 0.1, T + 0.06, -0.1, x, skip='-y') for x in (0.0,)]

def post(k, e):
    """Where a wall turns, ends or branches."""
    E = ERA[e]; w = 0.96; h = 0.94
    k.put(rbox(w - 0.06, h + 0.36, w - 0.06, 0.01, 0.6), 'plaster', rgb(E['dark']), (0, -0.4, 0)); k.lbox(w, h + 0.4, w, -0.4, skip='-y'); k.four(w - 0.04, h, w - 0.04, lambda a, b, r: side(k, e, w, h)); cap(k, e, w + 0.02, w + 0.02, h)
    if e == 'steam':
        with k.at(0, 0, 0, Q90): [k.put(rbox(w - 0.2, 0.17, 0.10, 0.008, 0.2, 0.002), 'stone', E['face'], (0, h, s * (w / 2 - 0.05))) or k.put(rbox(w, 0.05, 0.15, 0.012, 0.2, 0.003), 'stone', E['trim'], (0, h + 0.17, s * (w / 2 - 0.05))) for s in (-1, 1)]
        k.lbox(w + 0.05, 0.06, w + 0.05, h + 0.165, skip=''); k.put(rbox(w + 0.06, 0.055, w + 0.06, 0.014, 0.15, 0.003), 'stone', E['trim'], (0, h + 0.17, 0)); k.put(rbox(0.34, 0.12, 0.34, 0.014, 0.15, 0.003), 'stone', E['trim'], (0, h + 0.22, 0)); k.lbox(0.34, 0.12, 0.34, h + 0.225, skip='-y'); lamp(k, 0, h + 0.34, 0, r=0.075); k.lbox(w + 0.03, 0.32, w + 0.03, -0.2, skip='-y')
        for s in (-1, 1): k.quoins(w + 0.02, h, w + 0.02, E['trim'], 0.11) if s > 0 else None
    if e == 'iron':
        k.lbox(w + 0.07, 0.07, w + 0.07, h - 0.02); k.put(rbox(0.62, 0.20, 0.62, 0.02, 0.2, 0.003), 'plaster', E['face'], (0, h + 0.04, 0)); k.lbox(0.62, 0.20, 0.62, h + 0.04, skip='-y')
        with k.at(0.0, h + 0.24, 0, 0.7): k.put(tube(0.03, 0.03, 0.14, 8, 1), 'iron', '#4b4844'); k.lbox(0.06, 0.14, 0.06, 0, skip='-y+y'); k.put(tube(0.10, 0.12, 0.13, 16, 2), 'iron', '#5d6148', (0, 0.22, -0.05), rot(0, Q90, 0)); k.put(tube(0.10, 0.10, 0.012, 16, 1), 'glow', '#ffe6ad', (0, 0.22, 0.078), rot(0, Q90, 0)); k.lbox(0.22, 0.22, 0.14, 0.11, 0, 0.01)
    if e == 'glass':
        k.lbox(w + 0.06, 0.05, w + 0.06, h - 0.02); k.lbox(w + 0.02, 0.24, w + 0.02, -0.1, skip='-y'); k.put(tube(0.035, 0.022, 0.62, 10, 3), 'iron', '#9aa0a6', (0, h + 0.03, 0)); k.ltube(0.036, 0.024, 0.62, 6, h + 0.03, False)
        for s in (-1, 1): k.put(rbox(0.20, 0.03, 0.08, 0.006, 0.2), 'iron', '#5e6368', (s * 0.12, h + 0.63, 0)); k.put(rbox(0.17, 0.008, 0.06, 0.001, 0.2), 'glow', '#fff3d6', (s * 0.12, h + 0.623, 0))
        k.lbox(0.44, 0.04, 0.09, h + 0.62, 0, 0); k.put(rbox(0.30, 0.16, 0.24, 0.01, 0.2), 'iron', '#b9bec2', (0.22, h + 0.03, 0.24)); k.lbox(0.30, 0.16, 0.24, h + 0.03, 0.22, 0.24, skip='-y')
    if e == 'space':
        k.lbox(w + 0.08, 0.105, w + 0.08, h - 0.05); k.lbox(w + 0.03, 0.34, w + 0.03, -0.2, skip='-y'); k.put(tube(0.36, 0.28, 0.12, 8, 1), 'iron', E['dark'], (0, h + 0.05, 0)); k.ltube(0.36, 0.28, 0.12, 8, h + 0.05); k.put(tube(0.17, 0.15, 0.26, 12, 2), 'glow', '#ff9a3d', (0, h + 0.17, 0)); k.ltube(0.18, 0.16, 0.26, 8, h + 0.17, False)
        for a in range(4): k.put(rbox(0.07, 0.34, 0.09, 0.018, 0.2, 0.002), 'iron', E['trim'], (math.sin(a * Q90 + 0.785) * 0.21, h + 0.13, math.cos(a * Q90 + 0.785) * 0.21), rot(a * Q90 + 0.785, 0, 0)); 
        k.put(tube(0.25, 0.20, 0.08, 12, 1), 'iron', E['trim'], (0, h + 0.43, 0)); k.ltube(0.25, 0.20, 0.08, 8, h + 0.43)

def gate(k, e):
    E = ERA[e]; top = 1.36
    for s in (-1, 1):
        with k.at(s * 0.40, 0, 0): k.put(rbox(0.22, top + 0.36, 0.86, 0.01, 0.6), 'plaster', rgb(E['dark']), (0, -0.4, 0)); k.lbox(0.27, top + 0.4, 0.92, -0.4, skip='-y'); k.four(0.25, top, 0.90, lambda a, b, r: side(k, e, a, top))
    with k.at(0, 0.95, 0): k.put(rbox(1.0, top - 0.97, 0.84, 0.01, 0.6), 'plaster', rgb(E['dark'])); k.lbox(1.07, top - 0.95, 0.90, 0); [k_face(k, e, 1.06, top - 0.95, ry) for ry in (0, PI)]
    cap(k, e, 1.12, 0.94, top); k.lbox(1.12, 0.07 if e != 'steam' else 0.235, 0.96, top - 0.01, skip='-y')
    if e == 'steam': k.put(rbox(1.12, 0.05, 0.96, 0.014, 0.15, 0.003), 'stone', E['trim'], (0, top + 0.17, 0)); k.put(rbox(0.52, 0.012, 0.36, 0.004, 0.15, 0.002), 'stone', '#8f8674', [(s * 0.27, top + 0.216, z) for s in (-1, 1) for z in (-0.2, 0.2)], vary=0.12)
    for ry in (0, PI):
        with k.at(0, 0, 0, ry):
            z = 0.06
            if e == 'steam': k.put(rbox(0.56, 0.94, 0.02, 0.003, 0.3), 'dark', '#14110f', (0, 0, z - 0.03)); k.put(tube(0.011, 0.011, 0.90, 6, 1), 'iron', '#2f2c2a', [(x, 0.02, z) for x in np.linspace(-0.25, 0.25, 11)]); k.put(rbox(0.54, 0.035, 0.03, 0.005, 0.2), 'iron', '#2f2c2a', [(0, y, z) for y in (0.05, 0.42, 0.86)]); k.put(ball(0.05, 0.05, 10, 6, True), 'gold', '#d8a94a', [(s * 0.07, 0.62, z) for s in (-1, 1)])
            if e == 'iron': [k.put(rbox(0.265, 0.92, 0.04, 0.008, 0.2, 0.002), 'iron', '#5b5750', (s * 0.138, 0.01, z - 0.01)) for s in (-1, 1)]; k.put(rbox(0.24, 0.05, 0.02, 0.004, 0.2), 'iron', '#46423d', [(s * 0.138, y, z + 0.015) for s in (-1, 1) for y in (0.10, 0.45, 0.80)]); k.put(ball(0.010, 0.008, 6, 3), 'iron', '#7b756c', [(s * 0.138 + q, y, z + 0.012) for s in (-1, 1) for q in (-0.11, 0.11) for y in np.linspace(0.06, 0.88, 8)], rot(0, Q90, 0))
            if e == 'glass': [k.put(rbox(0.265, 0.92, 0.04, 0.008, 0.2, 0.001), 'iron', '#c4c8cb', (s * 0.138, 0.01, z - 0.01)) for s in (-1, 1)]; team(k, 0.53, 0.12, 0.02, (0, 0.52, z + 0.015)); k.put(rbox(0.012, 0.90, 0.03, 0.002, 0.3), 'dark', '#2b2e30', (0, 0.02, z + 0.006)); k.put(rbox(0.09, 0.16, 0.02, 0.004, 0.2), 'dark', '#223038', [(s * 0.14, 0.70, z + 0.012) for s in (-1, 1)])
            if e == 'space':
                [k.put(rbox(0.265, 0.92, 0.05, 0.02, 0.2, 0.002), 'iron', '#80848b', (s * 0.138, 0.01, z - 0.01)) for s in (-1, 1)]; k.put(rbox(0.05, 0.05, 0.02, 0.003, 0.2), 'paint', ['#d9a520', '#1b1b1b'][0], [(-0.24 + i * 0.12, 0.03, z + 0.02) for i in range(5)]); k.put(rbox(0.05, 0.05, 0.02, 0.003, 0.2), 'dark', '#1b1b1b', [(-0.18 + i * 0.12, 0.03, z + 0.02) for i in range(4)]); team(k, 0.44, 0.20, 0.024, (0, 0.56, z + 0.018)); k.put(rbox(0.05, 0.36, 0.03, 0.01, 0.2), 'glow', '#ffa24a', (0, 0.14, z + 0.012))
            k.island([(-0.28, 0.0, 0.085), (0.28, 0.0, 0.085), (0.28, 0.95, 0.085), (-0.28, 0.95, 0.085)], [(0, 0), (0.56, 0), (0.56, 0.95), (0, 0.95)], [(0, 1, 2, 3)], keep=True)
    if e in ('steam', 'iron'): k.flag(0.40, top + 0.05, 0.0, 0.8, 0.40)
    if e == 'steam': lamp(k, -0.40, top + 0.225, 0, r=0.06)
    if e == 'iron': [coil(k, 1.0, top + 0.03, z) for z in (-0.2, 0.2)]
    if e in ('glass', 'space'): [lamp(k, s * 0.42, top + 0.05, 0, '#ff9a3d' if e == 'space' else '#fff0cf', 0.05) for s in (-1, 1)]
def k_face(k, e, w, h, ry):
    """The beam over the gate."""
    E = ERA[e]
    with k.at(0, 0, 0, ry):
        with k.at(0, 0, 0.43):
            if e == 'steam': brick(k, w, h, E['face']); k.put(rbox(0.60, 0.09, 0.05, 0.01, 0.2, 0.003), 'stone', E['trim'], (0, 0.0, 0.01)); team(k, 0.36, 0.20, 0.02, (0, 0.13, 0.02))
            elif e == 'iron': plates(k, w, h, '#5b5750', 0, 0.27, 0.40, 0.01, True); team(k, 0.62, 0.17, 0.02, (0, 0.12, 0.02))
            elif e == 'glass': k.put(rbox(w, h, 0.05, 0.004, 0.25, 0.002), 'plaster', E['face'], (0, 0, -0.012), vary=0.03); team(k, w, 0.14, 0.016, (0, 0.14, 0.014))
            else: plates(k, w, h, E['face'], 0, 0.36, 0.40, 0.018, True); k.put(rbox(0.7, 0.05, 0.03, 0.006, 0.2), 'glow', '#ffa24a', (0, 0.05, 0.012)); team(k, 0.7, 0.20, 0.022, (0, 0.14, 0.014))

def soil(k, w=1.47, rows=0.294, col='#6f4f30'):
    from workshop import grid, Tpl
    V, F = grid(np.linspace(-w, w, 90), np.linspace(-w, w, 160), lambda u, v: np.stack([u, 0.010 + 0.055 * np.abs(np.sin((v + 1.47) / rows * PI)) ** 0.8 * (np.abs(u) < w - 0.07) + 0.010 * np.sin(u * 23 + v * 9) * np.sin(u * 9), v], 1)); k.put(Tpl(V, F[:, ::-1]), 'soil', col); n = 380
    k.put(k.stones[3], 'soil', '#80603c', np.stack([W.rnd.uniform(-w + 0.05, w - 0.05, n), np.full(n, 0.03), W.rnd.uniform(-w + 0.05, w - 0.05, n)], 1), rots(W.rnd.random(n) * 6, np.zeros(n), np.zeros(n)), W.rnd.uniform(0.025, 0.07, (n, 3)), vary=0.25)
def wheel(k, x, y, z, r, t, col='#26241f', hub='#b03a2a', spokes=0):
    """A wheel that rolls along z."""
    with k.at(x, y, z, Q90):
        R = rot(0, Q90, 0)
        if spokes: k.put(tube(r, r, t, 22, 1, False), 'iron', col, (0, 0, -t / 2), R); k.put(tube(r * 0.86, r * 0.86, t, 22, 1, False), 'iron', col, (0, 0, -t / 2), R); [k.beam((0, 0, 0), (math.sin(a) * r * 0.9, math.cos(a) * r * 0.9, 0), t * 0.45, t * 0.45, hub, mat='paint') for a in np.arange(spokes) * 2 * PI / spokes]
        else: k.put(tube(r, r, t, 24, 1), 'iron', col, (0, 0, -t / 2), R); m = 16; k.put(rbox(r * 0.22, t * 1.08, r * 0.10, 0.004, 0.1), 'iron', col, [(math.sin(a) * r, math.cos(a) * r, -t * 0.54) for a in np.arange(m) * 2 * PI / m], vary=0.04)
        k.put(tube(r * 0.5, r * 0.42, t * 1.25, 16, 1), 'paint', hub, (0, 0, -t * 0.62), R)
        with k.at(0, 0, -t / 2, 0, Q90): k.ltube(r, r, t, 10)
def rail(k, a, b, h, step, post, bars):
    """A fence from a to b: post(x, z) for the posts, bars = (height, thickness, colour, material)."""
    a, b = np.array(a, float), np.array(b, float); D = b - a; l = math.hypot(*D); n = max(1, round(l / step))
    for i in range(n + 1): x, z = a + D * i / n; post(x, z)
    for y, t, c, m in bars: k.beam((a[0], y, a[1]), (b[0], y, b[1]), t, t, c, mat=m)
    with k.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -math.atan2(D[1], D[0])):       # posts and rails one can look through
        for i in range(n + 1): k.lbox(0.055, h, 0.055, 0, (i / n - 0.5) * l, 0, skip='-y')
        for y, t, c, m in bars: k.lbox(l, max(t, 0.016), max(t, 0.016), y - max(t, 0.016) / 2, skip='-x+x', cut=0)
EDGE = (((-1.45, -1.45), (1.45, -1.45)), ((-1.45, -1.45), (-1.45, 1.45)), ((1.45, -1.45), (1.45, 1.45)), ((-1.45, 1.45), (-0.45, 1.45)), ((0.45, 1.45), (1.45, 1.45)))

def field(k, e):
    if e == 'space':
        k.put(rbox(2.94, 0.05, 2.94, 0.01, 0.3, 0.002), 'iron', '#4a4d53', (0, -0.02, 0)); soil(k, 1.24, 0.31, '#4b3a2b'); k.lbox(2.94, 0.05, 2.94, -0.02, skip='-y')
        for ry in range(4):
            with k.at(0, 0, 0, ry * Q90): k.put(rbox(0.47, 0.11, 0.17, 0.014, 0.2, 0.002), 'iron', '#b9b8b0', [((i - 2.5) * 0.482, 0.0, 1.355) for i in range(6)], vary=0.05); k.put(rbox(0.34, 0.012, 0.05, 0.003, 0.2), 'glow', '#8f2fe0', [((i - 2.5) * 0.482, 0.108, 1.345) for i in range(6)]); k.lbox(2.9, 0.115, 0.17, 0, 0, 1.355, skip='-y')
        for x, z in ((-1.34, -1.34), (1.34, -1.34), (-1.34, 1.34), (1.34, 1.34)): k.put(tube(0.115, 0.10, 0.34, 10, 2), 'iron', '#d6d5cd', (x, 0, z)); k.put(tube(0.106, 0.106, 0.07, 10, 1), 'paint', '#d8d8d8', (x, 0.13, z), team=1); k.put(tube(0.07, 0.06, 0.06, 10, 1), 'glow', '#8f2fe0', (x, 0.34, z))
        for x, z in ((-1.34, -1.34), (1.34, -1.34), (-1.34, 1.34), (1.34, 1.34)):
            with k.at(x, 0, z): k.ltube(0.118, 0.10, 0.40, 8)
        with k.at(0, 0, 0):        # a beam with lamps that travels over the beds
            for s in (-1, 1): k.put(rbox(0.07, 0.60, 0.12, 0.014, 0.2, 0.002), 'iron', '#8a8d93', (s * 1.355, 0.1, -0.55)); k.lbox(0.08, 0.60, 0.13, 0.1, s * 1.355, -0.55, skip='-y')
            k.put(rbox(2.80, 0.075, 0.13, 0.016, 0.2, 0.002), 'iron', '#d6d5cd', (0, 0.66, -0.55)); k.put(rbox(2.5, 0.02, 0.06, 0.004, 0.2), 'glow', '#8f2fe0', (0, 0.645, -0.55)); team(k, 0.5, 0.08, 0.135, (0, 0.658, -0.55)); k.lbox(2.80, 0.09, 0.135, 0.645, 0, -0.55)
        k.green.append(['wheat']); return
    soil(k); k.patch(2.90, 2.90, 0.035, 0.16)
    if e == 'steam':
        post = lambda x, z: (k.put(rbox(0.05, 0.36, 0.05, 0.008, 0.2), 'iron', '#23272a', (x, 0, z)), k.put(ball(0.03, 0.034, 8, 5, True), 'iron', '#23272a', (x, 0.385, z)))
        for a, b in EDGE:
            rail(k, a, b, 0.40, 0.48, post, ((0.11, 0.024, '#30363a', 'iron'), (0.30, 0.024, '#30363a', 'iron')))
        with k.at(0.72, 0.05, 0.52, 0.5):      # a seed drill
            for s in (-1, 1): wheel(k, s * 0.33, 0.17, 0, 0.17, 0.035, '#3a3733', '#b8402c', 8)
            k.put(rbox(0.56, 0.16, 0.20, 0.014, 0.2, 0.003), 'paint', '#d8d8d8', (0, 0.20, 0), team=1); k.put(rbox(0.60, 0.025, 0.24, 0.006, 0.2), 'wood', '#7d5a38', (0, 0.36, 0)); k.lbox(0.58, 0.19, 0.22, 0.195); k.put(tube(0.012, 0.010, 0.20, 6, 1), 'iron', '#4a4742', [(x, 0.0, 0.09) for x in np.linspace(-0.22, 0.22, 6)]); k.beam((0, 0.20, -0.1), (0, 0.10, -0.72), 0.04, 0.04, '#8a6540', True)
        scare = (-0.85, -0.55)
    if e == 'iron':
        post = lambda x, z: k.put(rbox(0.055, 0.42, 0.055, 0.008, 0.2), 'plaster', '#a5a29a', (x, 0, z))
        for a, b in EDGE: rail(k, a, b, 0.42, 0.48, post, tuple((y, 0.009, '#77736c', 'iron') for y in (0.12, 0.24, 0.37)))
        with k.at(0.62, 0.05, 0.50, 0.35):      # a tractor
            for s in (-1, 1): wheel(k, s * 0.23, 0.21, -0.20, 0.21, 0.11, hub='#d9b23a'); wheel(k, s * 0.17, 0.12, 0.33, 0.12, 0.07, hub='#d9b23a')
            k.put(rbox(0.21, 0.19, 0.50, 0.03, 0.2, 0.002), 'paint', '#d8d8d8', (0, 0.20, 0.20), team=1); k.lbox(0.21, 0.19, 0.50, 0.20, 0, 0.20); k.put(rbox(0.15, 0.13, 0.012, 0.004, 0.2), 'dark', '#1d1c1a', (0, 0.23, 0.452)); k.put(tube(0.017, 0.017, 0.24, 8, 1), 'iron', '#35322e', (0.05, 0.38, 0.26)); k.lbox(0.04, 0.24, 0.04, 0.38, 0.05, 0.26, skip='-y')
            k.put(rbox(0.30, 0.05, 0.34, 0.012, 0.2), 'iron', '#4a4742', (0, 0.17, -0.18)); k.put(rbox(0.20, 0.05, 0.17, 0.02, 0.2), 'dark', '#2a2724', (0, 0.34, -0.26)); k.put(rbox(0.20, 0.17, 0.04, 0.02, 0.2), 'dark', '#2a2724', (0, 0.36, -0.35)); k.lbox(0.22, 0.34, 0.20, 0.17, 0, -0.27, skip='-y'); k.beam((0, 0.38, -0.05), (0, 0.50, -0.12), 0.018, 0.018, '#35322e', mat='iron'); k.put(tube(0.075, 0.075, 0.014, 16, 1, False), 'iron', '#201f1d', (0, 0.50, -0.12), rot(0, 0.5, 0))
            for s in (-1, 1): k.put(rbox(0.10, 0.03, 0.34, 0.012, 0.2), 'paint', '#d8d8d8', (s * 0.23, 0.425, -0.20), team=1); k.lbox(0.11, 0.035, 0.34, 0.425, s * 0.23, -0.20)
        scare = (-0.85, -0.6)
    if e == 'glass':
        k.put(rbox(2.94, 0.05, 0.09, 0.01, 0.3, 0.002), 'plaster', '#c9cbc8', [(0, 0, s * 1.42) for s in (-1, 1)]); k.put(rbox(0.09, 0.05, 2.75, 0.01, 0.3, 0.002), 'plaster', '#c9cbc8', [(s * 1.42, 0, 0) for s in (-1, 1)]); [k.lbox(2.94, 0.05, 0.09, 0, 0, s * 1.42, skip='-y') or k.lbox(0.09, 0.05, 2.75, 0, s * 1.42, 0, skip='-y') for s in (-1, 1)]
        for x in (-1.30, 0.0, 1.30):       # sprinklers on wheels
            for s in (-1, 1): k.beam((x, 0.56, -0.3), (x, 0.10, -0.3 + s * 0.22), 0.03, 0.03, '#c4c8cb', True, mat='iron'); wheel(k, x, 0.10, -0.3 + s * 0.24, 0.10, 0.05, hub='#c4c8cb')
        k.put(tube(0.032, 0.032, 2.72, 10, 1), 'iron', '#e2e4e4', (-1.36, 0.56, -0.3), rot(0, 0, -Q90)); k.lbox(2.72, 0.064, 0.064, 0.528, 0, -0.3); k.put(tube(0.036, 0.036, 0.42, 10, 1), 'paint', '#d8d8d8', [(x - 0.21, 0.56, -0.3) for x in (-0.65, 0.65)], rot(0, 0, -Q90), team=1); n = 13; k.put(tube(0.007, 0.012, 0.14, 6, 1), 'iron', '#6d7377', [(-1.2 + i * 0.2, 0.40, -0.3) for i in range(n)])
        with k.at(1.12, 0, 1.12, -0.6): k.put(rbox(0.05, 0.40, 0.05, 0.006, 0.2), 'iron', '#9aa0a6'); k.lbox(0.05, 0.40, 0.05, skip='-y')
        with k.at(1.12, 0.42, 1.12, -0.6, -0.6): k.put(rbox(0.46, 0.02, 0.30, 0.004, 0.2), 'iron', '#c4c8cb'); k.put(rbox(0.105, 0.012, 0.135, 0.002, 0.2), 'dark', '#1c3566', [(x, 0.014, z) for x in (-0.165, -0.055, 0.055, 0.165) for z in (-0.07, 0.07)], vary=0.12); k.lbox(0.46, 0.03, 0.30)
        k.green.append(['wheat']); return
    with k.at(scare[0], 0, scare[1], 0.4): k.beam((0, 0, 0), (0, 0.80, 0), 0.045, 0.045, '#7a5a3a', True); k.beam((-0.26, 0.55, 0), (0.26, 0.55, 0), 0.04, 0.04, '#7a5a3a', True); k.put(tube(0.13, 0.09, 0.30, 14, 4), 'cloth', '#d8d8d8', (0, 0.30, 0), None, (1, 1, 0.6), team=1); k.lbox(0.24, 0.30, 0.15, 0.30); k.put(ball(0.075, 0.09, 12, 8, True), 'straw', '#dcc07a', (0, 0.70, 0)); k.put(tube(0.13, 0.13, 0.015, 14, 1), 'dark', '#2a2622', (0, 0.745, 0)); k.put(tube(0.08, 0.075, 0.11, 12, 1), 'dark', '#2a2622', (0, 0.755, 0)); k.ltube(0.08, 0.08, 0.13, 6, 0.62); k.ltube(0.13, 0.08, 0.12, 8, 0.745)
    k.green.append(['wheat'])

LOOKS = {e: dict(era=e, leaves=0) for e in ERA}
DRAW = dict(field=lambda k, L: field(k, L['era']), wall=lambda k, L: post(k, L['era']), wallx=lambda k, L: run(k, L['era']), wallz=lambda k, L: run(k, L['era'], Q90), gate=lambda k, L: gate(k, L['era']))
