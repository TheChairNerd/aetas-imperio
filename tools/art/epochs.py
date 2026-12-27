"""The street behind the title in the ages after the Middle Ages, and for other peoples: the same lane, valley and camera as street.py, other houses.
  EPOCH=steam blender -b --factory-startup -P tools/art/epochs.py -- <textures> <woods raw> <out folder> <wide|tall> [height] [samples]"""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from epochstage import *

# ═══ the Steam Age: brick, gaslight, a tramway and a railway station ═══
def steam():
    k = far; setts(k, -2.35, 2.35); rails(k, 0.0); [setts(k, a, b, ('#a39e94', '#989288', '#aca79c'), (0.85, 0.62), y=-0.02, mat='pave', bev=0.02) for a, b in ((-5.6, -2.6), (2.6, 5.6))]; [kerbs(k, a, '#b0aaa0', y=0.0) for a in (-2.48, 2.48)]; ribbon(k, -9, 9, 'soil', '#4a4238', -0.05)
    TR = '#d8cdb4'; ST = [dict(wc='#8e4b38', trim=TR), dict(wm='render', wc='#d9c9a4', trim='#efe6d0', heads='hood', winc='#3a4a44', quoin=False), dict(wc='#a0604a', trim='#cfc0a4', heads='stone'), dict(wc='#7a3f34', trim='#e0d4bc'), dict(wm='render', wc='#b8a58a', trim='#e8dcc4', heads='hood', quoin=True), dict(wc='#96584a', trim='#d8cdb4', heads='stone')]
    G = [shops(col='#1d3b30', name='GROCER', ware='food', door=0.26, awncols=('#ece2c8', '#2f5a44')), shops(col='#4a1f22', name='BOOKS & MAPS', ware='books', door=-0.3), doors('#22384e', -0.3), shops(col='#26364a', name='CLOCKMAKER', ware='tins', door=0.0, awncols=('#e6dcc0', '#33506a')), doors('#5a2a24', 0.3, wc='#96584a'), shops(col='#3a2c22', name='TEA', ware='tins', door=0.25), doors('#2c4a3e', -0.3), shops(col='#1d3b30', name='BREAD', ware='food', door=0.0)]
    R_ = [doors('#1f3a30', -0.32), shops(col='#5a1f1c', name='THE LAMPLIGHTER', ware='tins', door=0.0, gild='#e0b860'), shops(col='#22384a', name='TAILOR', ware='books', door=0.28, awncols=('#e6dcc0', '#7a3a34')), None, doors('#4a2a22', 0.3, wc='#a0604a'), shops(col='#2a3f34', name='HATS', ware='books', door=0.0), doors(), shops(col='#4a1f22', name='INN', door=0.0)]
    for i, (s, side, back, w) in enumerate(PLACES):
        st = ST[(i * 5 + (side > 0) * 2) % 6]; g = (G + R_)[i]; hs = [(3.5, 3.1, 2.8), (3.5, 3.3, 3.0, 2.7), (3.4, 3.0, 2.8)][i % 3]; f = i % 8 > 3
        with plot(k, s, side, back): house_(k, w - 0.04, hs, nb=3 if w > 5 else 2, ground=g, balc=(0,) if i in (1, 9, 5) else (), roof='mansard' if i % 3 != 2 else 'gable', flat=f, chims=2 if not f else 1, **st); pipe(k, w / 2 - 0.25, 0.1, sum(hs))
    for s, side in ((7.2, -2.95), (15.5, 2.95), (17.3, -2.95), (26, 2.95), (28, -2.95), (37, 2.95), (39, -2.95)): standing(k, s, side, gaslamp)
    def pillar(k): # posters
        k.put(tube(0.62, 0.62, 0.25, 24, 1), 'render', '#4a5a4c'); k.put(tube(0.55, 0.55, 2.3, 32, 1), 'render', '#c8bca0', (0, 0.25, 0)); k.put(tube(0.72, 0.60, 0.22, 24, 1), 'paint', '#2a4a3e', (0, 2.55, 0)); k.put(ball(0.55, 0.50, 24, 8), 'paint', '#2a4a3e', (0, 2.77, 0)); k.put(ball(0.09), 'gold', '#d8a850', (0, 3.25, 0))
        for a, y, w, h, c in ((-0.6, 0.5, 0.75, 1.05, '#b0462e'), (0.35, 0.6, 0.62, 0.9, '#e8dcb8'), (0.35, 1.6, 0.7, 0.75, '#33607a'), (-0.62, 1.68, 0.7, 0.7, '#e0b050'), (1.35, 0.6, 0.8, 1.2, '#4a6a4a')): V, F = grid(np.linspace(a - w / 1.12, a + w / 1.12, 9) if False else np.linspace(a - w / 1.12, a + w / 1.12, 9), np.array([y, y + h]), lambda t, v: np.stack([np.sin(t) * 0.556, v, np.cos(t) * 0.556], 1)); k.put(Tpl(V, F), 'paint', c, vary=0.02)
    standing(k, 11.8, -3.3, pillar, 0.5)
    # the station at the end of the lane: two towers of brick, between them an arch of iron and glass with the clock
    p, a = frame(44.5, 0)
    with k.at(p[0], p[1], p[2], R=rot(-a)):
        for s in (-1, 1):
            with k.at(s * 5.6, 0, 0): house_(k, 3.4, (4.2, 3.2, 3.2, 2.6), 6, wc='#8e4b38', nb=1, roof='flat', flat=True, size=(1.2, 1.9), chims=0, ground=doors('#22384e', 0.0, n=0)); k.put(tube(2.2, 0.05, 2.6, 4, 1, True, 2 * PI, PI / 4), 'slate', '#5f6a6c', (0, 14.2, -2.5)); k.rod([(0, 16.6, -2.5), (0, 18.2, -2.5)], 0.05)
        rr, yb = 3.9, 5.0; k.slab_(-3.9, 3.9, 9.4, 10.2, -0.5, 0.1, 'brick', '#8e4b38'); cornice(k, 7.8, 10.2, 'render', TR, 0.9); m = 17
        for i in range(m): t = (i + 0.5) / m * PI; k.put(rbox(0.62, 0.40, 0.7, 0.02, 9), 'render', TR, (-math.cos(t) * (rr + 0.1), yb + math.sin(t) * (rr + 0.1), -0.1), rot(0, 0, PI / 2 - t + 0.0))
        for i in range(13): t = (i + 0.5) / 13 * PI; k.rod([(0, yb, -0.3), (-math.cos(t) * rr, yb + math.sin(t) * rr, -0.3)], 0.04, 'iron', '#2a3a36')
        [k.rod([(-math.cos(t) * q, yb + math.sin(t) * q, -0.3) for t in np.linspace(0, PI, 25)], 0.045, 'iron', '#2a3a36') for q in (1.3, 2.6, 3.8)]; V, F = grid(np.linspace(0, PI, 25), np.array([0.0, rr]), lambda t, q: np.stack([-np.cos(t) * q, yb + np.sin(t) * q, np.full_like(q, -0.34)], 1)); k.put(Tpl(V, F), 'glass', np.array((1.0, 0.72, 0.42)) * 0.42, vary=0.0); k.box(0, yb - 0.25, -0.3, 7.8, 0.4, 0.4, 'iron', '#2a3a36'); [k.put(tube(0.14, 0.12, yb - 0.2, 12, 1), 'iron', '#2a3a36', (u, 0, -0.3)) for u in (-3.6, -1.3, 1.3, 3.6)]
        k.put(tube(0.85, 0.85, 0.3, 32, 1), 'gold', '#c89a48', (0, 7.0, 0.05), rot(0, Q90)); k.put(tube(0.74, 0.74, 0.32, 32, 1), 'lit', np.array((1.0, 0.90, 0.72)) * 0.6, (0, 7.0, 0.06), rot(0, Q90)); k.box(0.0, 7.0, 0.40, 0.05, 0.58, 0.03, 'iron', '#1a1816'); k.box(0.18, 6.97, 0.40, 0.42, 0.06, 0.03, 'iron', '#1a1816'); k.quad((-7, -0.1, -9), (7, -0.1, -9), (7, 9, -9), (-7, 9, -9), 'render', '#4a4640')
        for u in (-2.4, 2.4): lamps.append((*k.out((u, 4.2, -2.5)), 6, *WARM))
        with k.at(0, 0, -3.2): locomotive(k)
    lot('st5steel', 62, 1, 12, size=4.6); lot('st5plant', 58, -1, 10, size=4.4); lot('st5steel', 78, -1, 4, size=5.0, spin=0.5); [lot(f'st5c{i % 3}', 52 + i * 6, 1 if i % 2 else -1, 6 + (i % 3) * 5, size=3.6) for i in range(7)]
    castle(); abbey(); valley(); woods(); streettree('ash1', 21.6, 3.1, 6.6)
    p, a = frame(5.4, -2.95)
    with near.at(p[0], p[1] + 0.0, p[2], R=rot(Q90 - 0.22)): barrow(near)
def locomotive(k, col='#1f3f30'):
    """Seen from the front: a round face with a funnel, two buffers and a lamp."""
    k.put(tube(0.82, 0.82, 4.5, 28, 1), 'paint', col, (0, 2.0, -4.5), rot(0, Q90)); k.put(tube(0.74, 0.70, 0.10, 28, 1), 'iron', '#1c1b1a', (0, 2.0, 0.0), rot(0, Q90)); k.put(tube(0.14, 0.12, 0.08, 14, 1), 'gold', '#d8a850', (0, 2.0, 0.1), rot(0, Q90)); k.put(tube(0.20, 0.15, 0.7, 18, 1), 'iron', '#1c1b1a', (0, 2.75, -0.6)); k.put(tube(0.17, 0.27, 0.22, 18, 1), 'gold', '#c89a48', (0, 3.45, -0.6)); k.put(ball(0.30, 0.36, 18, 8), 'gold', '#c89a48', (0, 2.75, -2.0)); k.box(0, 0.85, 0.1, 2.3, 0.35, 0.18, 'paint', '#a8322c'); [k.put(tube(0.20, 0.20, 0.10, 18, 1), 'iron', '#2a2826', (s * 0.85, 1.02, 0.45), rot(0, Q90)) for s in (-1, 1)]; [k.put(tube(0.09, 0.07, 0.35, 12, 1), 'iron', '#2a2826', (s * 0.85, 1.02, 0.15), rot(0, Q90)) for s in (-1, 1)]; [k.put(tube(0.48, 0.48, 0.14, 24, 1), 'paint', '#a8322c', (s * 0.75, 0.55, z), rot(0, 0, Q90)) for s in (-1, 1) for z in (-0.6, -1.8, -3.0)]; [k.put(tube(0.14, 0.14, 0.16, 14, 1), 'lit', np.array(WARM) * 1.5, (s * 0.8, 1.40, 0.18), rot(0, Q90)) for s in (-1, 0, 1)]; k.box(0, 1.2, -5.2, 2.3, 2.3, 1.4, 'paint', col); smoke.append([float(v) for v in k.out((0, 4.0, -0.6))])
def barrow(k):
    """A flower barrow with a striped cloth: what stands before the camera in the Steam Age."""
    col = '#2f5a44'; awning(k, 0, 2.55, 2.9, 1.7, ('#ece2c8', '#2f5a44'), 0.40, 9, z=-0.75); [k.box(s * 1.35, 0.55, z, 0.07, y, 0.07, 'wood', '#5a4430') for s in (-1, 1) for z, y in ((-0.70, 1.95), (0.72, 1.6))]; k.box(0, 0.62, 0, 2.8, 0.10, 1.35, 'wood', '#6a4c34'); k.box(0, 0.38, 0.62, 2.8, 0.34, 0.08, 'paint', col); [k.box(s * 1.36, 0.38, 0, 0.08, 0.34, 1.3, 'paint', col) for s in (-1, 1)]; text(k, 'FRESH FLOWERS', -0.1, 0.45, 0.66, 0.19, 'gold', '#e0b860', 'slab', 0.015, 2.2)
    for s in (-1, 1):
        with k.at(s * 0.95, 0.42, 0.78): k.put(swept([(math.cos(a) * 0.42, math.sin(a) * 0.42, 0) for a in np.linspace(0, 2 * PI, 41)], 0.030, 8), 'paint', '#a8322c'); [k.rod([(0, 0, 0), (math.cos(a) * 0.42, math.sin(a) * 0.42, 0)], 0.014, 'paint', '#a8322c') for a in np.arange(12) * PI / 6]; k.put(tube(0.07, 0.07, 0.12, 14, 1), 'iron', '#26221e', (0, 0, -0.06), rot(0, Q90))
    FL = [('#c8283a', '#e0506a', '#f0b8c0'), ('#e8a23a', '#f0d060', '#d86a30'), ('#f4f0ea', '#e8e0f0', '#f0e8b8'), ('#7a4ab0', '#a878d8', '#c890e0'), ('#d84a78', '#f090b0', '#f8d8e0')]
    for i in range(10):
        x, z = -1.15 + (i % 5) * 0.57 + R(-0.03, 0.03), -0.30 + (i // 5) * 0.62; h = 0.34 if i < 5 else 0.24; k.put(tube(0.13, 0.18, h, 18, 1), 'chrome' if i % 3 else 'clay', '#8a9294' if i % 3 else '#b0704a', (x, 0.72, z)); bouquet(k, x, 0.72 + h - 0.05, z, 0.24, FL[(i * 3) % 5], 46)
    lantern(k, 1.15, 1.75, 0.45, 0.9); k.box(-1.0, 0.0, 1.30, 0.55, 0.35, 0.42, 'wood', '#9a7a54'); [bouquet(k, -1.0 + q, 0.30, 1.30, 0.17, FL[2 if q < 0 else 0], 30) for q in (-0.14, 0.14)]; k.put(tube(0.17, 0.22, 0.38, 18, 1), 'chrome', '#8a9294', (0.1, 0, 1.25)); bouquet(k, 0.1, 0.33, 1.25, 0.26, FL[1], 50)
# ═══ the Industrial Age, three times ═══
def ind_fm():
    """Free market: tenements with iron stairs, a department store, cars, and buildings that try to see over each other."""
    k = far; asphalt(k, 2.75, '#5a5a5e', mark=[(0, s, 1.6, '#d8c890') for s in range(1, 56, 4)]); TR = '#dccfae'
    G = [shops(col='#23262c', name='DINER', ware='tins', door=0.0, font='deco', gild='#ffd9a0', style='neon', awncols=('#ece2c8', '#a8322c')), shops(col='#5a1f1c', name='HARDWARE', ware='tins', door=0.27, font='slab', awncols=('#e8dcb8', '#2f5a44')), shops(col='#1d2f3f', name='LOANS  ·  FURS', ware='books', door=-0.25, font='deco'), shops(col='#3a2c22', name='RADIO', ware='tins', door=0.0, font='deco'), shops(col='#2f4a3a', name='SHOES', ware='books', door=0.2), None, shops(col='#5a1f1c', name='BAR', door=0.0), None]
    H = [shops(col='#2a2422', name='FIRST NATIONAL BANK', ware='books', door=0.0, font='deco', gild='#e0b050'), shops(col='#1f3a30', name='DRUGS & SODA', ware='tins', door=0.25, font='deco', awncols=('#ece2c8', '#33607a')), shops(col='#4a1f22', name='CINEMA', ware='books', door=0.0, font='deco', style='neon', gild='#ffcf80'), None, shops(name='LAUNDRY', col='#33506a', door=0.2), None, None, None]
    ST = [dict(wc='#7e4434', trim=TR, heads='stone', win='sash', winc='#3a3f3c', roof='flat'), dict(wc='#a8785a', trim='#e0d4b8', heads='arch', winc='#efe6d0', roof='flat'), dict(wm='render', wc='#c9b48c', trim='#ece0c0', heads=None, win='steel', winc='#2f3a38', roof='flat', quoin=False, size=(1.25, 1.75)), dict(wc='#6e3a30', trim='#c8b896', heads='stone', winc='#2f3a38', roof='flat')]
    for i, (s, side, back, w) in enumerate(PLACES):
        st = ST[(i * 3 + (side > 0)) % 4]; hs = [(3.8, 3.2, 3.2, 3.2), (3.8, 3.1, 3.1, 3.1, 3.1), (4.0, 3.4, 3.4), (3.8, 3.2, 3.2, 3.2, 3.2)][i % 4]; f = i % 8 > 3
        with plot(k, s, side, back):
            top = house_(k, w - 0.04, hs, nb=3 if w > 5 else 2, ground=(G + H)[i] or doors('#4a2a22', 0.28, wc=st['wc'], wm=st.get('wm', 'brick')), flat=f, chims=0, lit=0.66, corn=1.15 if i % 2 else 0.9, **st)
            if i in (1, 3, 9, 12, 5): fire_escape(k, (0.9 if i % 2 else -0.9) * 0.8, list(np.cumsum(hs)[:-1] + 0.55), 2.3)
            if i % 3 == 0: watertank(k, R(-1, 1), top + 0.1, -2.6, 0.9)
    # a painted wall and a big board over the roofs: the promise is always the same
    with plot(k, 20.2, -1, 4.3): [k.rod([(u, 17.0, -1.2), (u, 21.6, -1.2)], 0.07, 'iron', '#2a2826') for u in (-2.2, 0, 2.2)]; k.box(0, 18.2, -1.0, 5.4, 3.0, 0.12, 'paint', '#c8a24a'); k.box(0, 18.35, -0.93, 5.1, 2.7, 0.06, 'paint', '#7a1f1c'); text(k, 'TOMORROW', 0, 19.9, -0.88, 0.72, 'lit', '#ffdca0', 'deco', 0.05, 4.6); text(k, 'NOW ON CREDIT', 0, 18.95, -0.88, 0.42, 'lit', '#ffcf80', 'deco', 0.05, 4.4)
    with plot(k, 13.4, 1, 4.4):
        k.box(-1.9, 4.9, 0.85, 0.42, 5.4, 1.35, 'paint', '#7a1f1c', 0.04)
        for s in (-1, 1):
            with k.at(-1.9 + s * 0.22, 0, 0.85, s * Q90): [text(k, c, 0, 9.45 - i * 0.86, 0.0, 0.62, 'lit', '#ffd9a0', 'deco', 0.05) for i, c in enumerate('CINEMA')]; [k.put(ball(0.05, 0.05, 8, 6, True), 'lit', (1.0, 0.72, 0.36), [(u, 5.05 + j * 0.27, 0.03) for j in range(20)]) for u in (-0.60, 0.60)]
        lamps.append((*k.out((-1.9, 6.5, 1.9)), 1.6, *WARM))
    for s, side in ((9.2, -3.05), (17.6, 3.05), (22, -3.05), (30, 3.05), (33, -3.05), (41, 3.05)): standing(k, s, side, lampost, Q90, 0.12)
    for i, (s, side, c) in enumerate(((11.4, -2.0, '#1f2f3a'), (17.2, -2.0, '#5a1f1c'), (13.0, 2.0, '#2f3a30'), (22.5, 2.0, '#22201f'), (29, -2.0, '#4a4238'))): standing(k, s, side, lambda k, c=c: oldcar(k, c), 0 if side < 0 else PI, 0.0)
    def hydrant(k): k.put(tube(0.16, 0.13, 0.12, 14, 1), 'gloss', '#a8322c'); k.put(tube(0.11, 0.10, 0.5, 14, 1), 'gloss', '#a8322c', (0, 0.12, 0)); k.put(ball(0.125, 0.12, 14, 6), 'gloss', '#a8322c', (0, 0.62, 0)); k.put(tube(0.05, 0.05, 0.36, 10, 1), 'gloss', '#a8322c', (-0.18, 0.48, 0), rot(0, 0, -Q90))
    standing(k, 8.4, 3.2, hydrant, 0, 0.12); standing(k, 8.0, -3.25, hydrant, 0, 0.12)
    # the elevated railway across the end of the lane, and the towers behind it
    p, a = frame(43, 0)
    with k.at(p[0], p[1], p[2], R=rot(-a)):
        for u in (-4.4, 4.4): [k.box(u + q, 0, 0, 0.10, 5.6, 0.7, 'iron', '#3a4a44') for q in (-0.3, 0.3)]; [k.rod([(u - 0.3, y, 0.2), (u + 0.3, y + 0.6, 0.2)], 0.03, 'iron', '#3a4a44') for y in np.arange(0.2, 5.2, 0.6)]
        k.box(0, 5.5, 0, 26, 0.9, 0.25, 'iron', '#3a4a44'); k.box(0, 5.4, 0, 26, 0.12, 0.6, 'iron', '#3a4a44'); k.box(0, 6.35, 0, 26, 0.12, 0.6, 'iron', '#3a4a44'); k.boxes([(u, 5.5, 0.16) for u in np.arange(-13, 13.1, 0.9)], 0.08, 0.9, 0.08, 'iron', '#3a4a44'); k.box(0, 6.45, -1.6, 26, 0.2, 3.2, 'wood', '#4a3a2c')
        k.box(-1.5, 6.95, -1.6, 16, 2.6, 2.5, 'gloss', '#6a2a22', 0.10); k.box(-1.5, 9.5, -1.6, 16.1, 0.3, 2.2, 'sheet', '#5a5c5a', 0.08); k.quad((-9.4, 8.0, -0.33), (6.4, 8.0, -0.33), (6.4, 8.9, -0.33), (-9.4, 8.9, -0.33), 'glass', np.array(WARM) * 0.7); k.boxes([(u, 7.9, -0.32) for u in np.arange(-9.4, 6.5, 0.95)], 0.16, 1.1, 0.05, 'gloss', '#6a2a22')
    spire = lambda k, y: (k.put(tube(2.4, 0.3, 7, 8, 1), 'chrome', '#a8b0b0', (0, y, 0)), k.rod([(0, y + 7, 0), (0, y + 16, 0)], 0.18, 'chrome', '#b8c0c0'))
    high(k, 22.5, -82, 0.15, [(16, 16, 32), (12, 12, 47), (8, 8, 60), (5, 5, 67)], 'render', '#c2ae88', '#e0d0a8', 0.55, crown=spire); high(k, -7, -92, -0.1, [(18, 16, 34), (12, 11, 48)], 'brick', '#8a5a44', '#cdbb94', 0.5); high(k, 33, -96, 0.2, [(18, 18, 38), (13, 13, 58), (8, 8, 70)], 'render', '#a89a80', '#d8caa8', 0.5, crown=spire); high(k, 38, -64, 0.1, [(12, 12, 24), (9, 9, 33)], 'brick', '#7a4838', '#c8b48c', 0.5); high(k, 50, -110, 0, [(20, 18, 44), (14, 13, 66)], 'render', '#b8a47e', '#d8caa8', 0.5); high(k, -22, -84, 0, [(16, 16, 28), (11, 11, 38)], 'render', '#b09c78', '#d8caa8', 0.5)
    castle(); valley(); woods([('oak1', 44, -108, 10)]); p, a = frame(5.6, -3.0)
    with near.at(p[0], p[1] + 0.12, p[2], R=rot(Q90 - 0.25)): hotdogs(near)
def hotdogs(k):
    """The free market before the camera: a sausage cart under a big umbrella."""
    col = '#a8322c'; k.box(0, 0.55, 0, 1.9, 0.62, 0.95, 'gloss', col, 0.05); k.box(0, 1.17, 0, 2.05, 0.06, 1.10, 'chrome', '#c8ccd0', 0.015); k.box(0, 0.50, 0, 2.0, 0.07, 1.0, 'chrome', '#c8ccd0', 0.015); text(k, 'SAUSAGES', 0, 0.80, 0.475, 0.24, 'gold', '#f0d8a0', 'deco', 0.02, 1.6); text(k, 'ONLY 5 CENTS MORE', 0, 0.62, 0.475, 0.10, 'gold', '#f0d8a0', 'deco', 0.015, 1.5)
    for s in (-1, 1):
        with k.at(s * 0.62, 0.40, 0.55): k.put(swept([(math.cos(a) * 0.38, math.sin(a) * 0.38, 0) for a in np.linspace(0, 2 * PI, 41)], 0.032, 8), 'render', '#1c1b1a'); [k.rod([(0, 0, 0), (math.cos(a) * 0.38, math.sin(a) * 0.38, 0)], 0.008, 'chrome', '#c8ccd0') for a in np.arange(16) * PI / 8]
    k.box(-0.45, 1.23, 0.0, 0.85, 0.12, 0.7, 'chrome', '#b8bcc0', 0.02); loaf(k, [(-0.80 + i * 0.12, 1.37, z) for i in range(7) for z in (-0.16, 0.16)], 0.13, 0.035, '#a8502a'); k.box(0.55, 1.23, 0, 0.7, 0.34, 0.6, 'chrome', '#c8ccd0', 0.04); k.quad((0.22, 1.27, 0.31), (0.88, 1.27, 0.31), (0.88, 1.53, 0.31), (0.22, 1.53, 0.31), 'glass', np.array(WARM) * 0.5); [k.put(tube(0.045, 0.035, 0.2, 12, 1), 'gloss', c, (0.1 + i * 0.12, 1.23, 0.36)) for i, c in enumerate(('#c8281c', '#e0b030'))]
    k.rod([(-0.3, 1.2, -0.3), (-0.3, 3.05, -0.3)], 0.028, 'chrome', '#c8ccd0'); n = 10; cc = ('#ece2c8', '#a8322c')
    for i in range(n): V, F = grid(np.linspace(i, i + 1, 7) * 2 * PI / n, np.linspace(0, 1, 9), lambda a, r: np.stack([-0.3 + np.sin(a) * r * 1.75 * (1 - 0.05 * np.sin((a * n / 2 / PI % 1) * PI)), 3.1 - 0.62 * r ** 1.7, -0.3 + np.cos(a) * r * 1.75 * (1 - 0.05 * np.sin((a * n / 2 / PI % 1) * PI))], 1)); k.put(Tpl(V, F), 'cloth', cc[i % 2], vary=0.0); V, F = grid(np.linspace(i, i + 1, 7) * 2 * PI / n, np.linspace(0, 1, 4), lambda a, r: np.stack([-0.3 + np.sin(a) * 1.75, 2.48 - r * 0.20 * (0.6 + 0.4 * np.sin((a * n / 2 / PI % 1) * PI)), -0.3 + np.cos(a) * 1.75], 1)); k.put(Tpl(V, F), 'cloth', cc[i % 2], vary=0.0)
    k.put(ball(0.05, 0.06), 'gold', '#d8a850', (-0.3, 3.1, -0.3)); k.box(1.35, 0.0, 0.55, 0.5, 0.32, 0.4, 'wood', '#9a7a54'); k.put(tube(0.05, 0.05, 0.24, 10, 1), 'gloss', '#3f6a4a', [(1.2 + (i % 4) * 0.10, 0.14, 0.45 + (i // 4) * 0.12) for i in range(12)]); k.put(ball(0.09, 0.08, 14, 8, True), 'lit', np.array(WARM), (0.2, 2.42, -0.2)); lamps.append((*k.out((0.2, 2.2, 0.1)), 1.2, *WARM))

def ind_ws():
    """Social democracy: council flats of brick with white windows, flower boxes, trees, a tram, bicycles."""
    k = far; setts(k, -2.35, 2.35, ('#7a746c', '#868078', '#6c6862')); rails(k, 0.0); [setts(k, a, b, ('#b49a80', '#a88c74', '#bca48c'), (0.42, 0.28), y=-0.02, mat='pave', bev=0.03) for a, b in ((-5.8, -2.6), (2.6, 5.8))]; [kerbs(k, a, '#b8b2a6') for a in (-2.48, 2.48)]; ribbon(k, -9, 9, 'soil', '#4a4238', -0.05)
    ST = [dict(wc='#9a5038', trim='#ece4d0', heads='arch', winc='#f4f0e4', roof='gable', roofc='#4f6a58'), dict(wm='render', wc='#d8b878', trim='#f0e8d0', heads=None, winc='#f4f0e4', roof='gable', roofc='#8a4a38', quoin=False), dict(wc='#a85a40', trim='#ece4d0', heads='stone', winc='#f4f0e4', roof='mansard', roofc='#4f6a58'), dict(wm='render', wc='#c98a68', trim='#f0e8d0', heads=None, winc='#f4f0e4', roof='gable', roofc='#7a4434', quoin=False)]
    G = [shops(col='#2f5a50', name='CO-OPERATIVE', ware='food', door=0.27, font='grot', gild='#f0e4c0', awncols=('#f0e8d8', '#2f6a5a')), doors('#2f5a70', -0.3, trim='#ece4d0', winc='#f4f0e4', wm='render', wc='#d8b878'), shops(col='#6a3a2c', name='PUBLIC LIBRARY', ware='books', door=0.0, font='grot', gild='#f0e4c0'), None, shops(col='#2f5a50', name='BAKERY', ware='food', door=0.0, font='grot'), None, None, None]
    H = [doors('#2f5a50', 0.0, trim='#ece4d0', winc='#f4f0e4', wc='#9a5038'), shops(col='#33506a', name='REPAIR SHOP', ware='tins', door=0.26, font='grot', gild='#f0e4c0'), shops(col='#6a3a2c', name='PUBLIC BATHS', ware='tins', door=0.0, font='grot', gild='#f0e4c0'), None, None, None, None, None]
    for i, (s, side, back, w) in enumerate(PLACES):
        if i == 11: continue
        st = ST[(i * 3 + (side > 0) * 2) % 4]; hs = [(3.5, 3.0, 3.0), (3.4, 2.9, 2.9, 2.9), (3.5, 3.0, 3.0)][i % 3]; f = i % 8 > 3
        with plot(k, s, side, back + 0.25):
            house_(k, w - 0.04, hs, nb=3 if w > 5 else 2, ground=(G + H)[i] or doors('#2f5a70', 0.28, wc=st['wc'], wm=st.get('wm', 'brick'), trim='#ece4d0', winc='#f4f0e4'), flat=f, chims=1, lit=0.7, corn=0.7, balc=(1,) if i % 2 else (0,), bkind='solid' if i % 4 == 1 else 'iron', bcol=st['wc'] if i % 4 == 1 else '#2f4a42', green=True, dent=False, **st)
            u = [(j + 0.5) / (3 if w > 5 else 2) * w - w / 2 for j in range(3 if w > 5 else 2)]; y = hs[0] + (hs[1] if i % 2 == 0 else 0)
            for x in u: k.box(x, y + 0.42, 0.16, 1.15, 0.20, 0.24, 'wood', '#8a6a48'); planter(k, x, y + 0.62, 0.16, 1.1, 0.13, 0.30); bouquet_row(k, x, y + 0.66, 0.2, 1.05, [('#c8283a', '#e0506a', '#f0b8c0'), ('#e8a23a', '#f0d060', '#f4f0ea')][i % 2])
    for i, (s, side, n, h) in enumerate(((8.6, -3.35, 'birch2', 6.5), (13.6, 3.3, 'birch1', 7.0), (18.0, -3.3, 'maple3', 6.4), (20.5, 4.6, 'oak1', 8.5), (24, 3.3, 'ash1', 6.2), (27.5, -3.3, 'birch3', 7), (34, 3.2, 'ash2', 6.6), (37, -3.2, 'birch1', 7))): streettree(n, s, side, h, i * 1.9); standing(k, s, side, lambda k: k.box(0, 0.0, 0, 1.3, 0.16, 1.3, 'render', '#b8b2a6', 0.03) or k.box(0, 0.02, 0, 1.1, 0.15, 1.1, 'soil', '#4a3a28'))
    for s, side in ((10.9, -3.0), (16.0, 3.0), (21.8, -3.0), (30.5, 3.0), (33, -3.0)): standing(k, s, side, lambda k: lampost(k, 3.7, '#2f4a42', False, globe=0.24), 0, 0.0)
    def bench(k): k.boxes([(0, 0.44, z) for z in (-0.16, -0.04, 0.08, 0.20)], 1.6, 0.04, 0.09, 'wood', '#a87a4a', 0.01); k.boxes([(0, y, -0.26 - (y - 0.5) * 0.2) for y in (0.62, 0.76, 0.90)], 1.6, 0.09, 0.04, 'wood', '#a87a4a', 0.01); [k.rod([(s * 0.7, 0, 0.2), (s * 0.7, 0.42, 0.18), (s * 0.7, 0.44, -0.2), (s * 0.7, 0.96, -0.32)], 0.025, 'iron', '#2f4a42') for s in (-1, 1)]
    standing(k, 15.4, -3.6, bench, Q90); standing(k, 20.6, 3.4, bench, -Q90); [standing(k, s, sd, lambda k, c=c: bicycle(k, c), 0.9, 0.0) for s, sd, c in ((12.4, -3.9, '#33607a'), (12.95, -3.9, '#a8443a'), (13.5, -3.9, '#4a6a4a'), (10.6, 3.7, '#c89a3a'), (11.1, 3.7, '#33607a'))]
    # the tram coming down the hill, the people's house with its clock tower at the end
    standing(k, 27.5, 0.0, tram, 0.0)
    p, a = frame(45, 0)
    with k.at(p[0], p[1], p[2], R=rot(-a)):
        house_(k, 13.5, (4.6, 3.6, 3.6), 9, wc='#9a5038', trim='#ece4d0', winc='#f4f0e4', nb=5, size=(1.3, 2.2), roof='mansard', roofc='#4f6a58', flat=True, chims=0, ground=shops(col='#ece4d0', name="PEOPLE'S HOUSE", ware='books', door=0.0, font='grot', gild='#b08a3a'), lit=0.85)
        with k.at(0, 0, 0.8): k.slab_(-1.9, 1.9, 4.6, 19, -3.4, 0, 'brick', '#9a5038'); cornice(k, 3.8, 18.4, 'render', '#ece4d0', 0.9); [window(k, 0, y, 1.0, 2.0, 'sash', '#f4f0e4', 0.9, t=0.02, deep=-0.02, flat=True) for y in (6.0, 9.4)]; k.put(tube(1.25, 1.25, 0.2, 32, 1), 'render', '#ece4d0', (0, 15.4, 0.0), rot(0, Q90)); k.put(tube(1.08, 1.08, 0.22, 32, 1), 'lit', np.array((1.0, 0.92, 0.76)) * 0.6, (0, 15.4, 0.02), rot(0, Q90)); k.box(0, 15.4, 0.27, 0.07, 0.85, 0.03, 'iron', '#1a1816'); k.box(-0.26, 15.36, 0.27, 0.6, 0.08, 0.03, 'iron', '#1a1816'); k.put(tube(1.7, 1.6, 1.6, 12, 1), 'render', '#ece4d0', (0, 19.2, -1.7)); k.put(ball(1.75, 1.7, 24, 8), 'chrome' if False else 'paint', '#5a8a72', (0, 20.8, -1.7)); k.rod([(0, 22.4, -1.7), (0, 25, -1.7)], 0.06, 'gold', '#d8a850')
    for i in range(9): x, z = -34 + i * 9.5 + (i % 2) * 3, -66 - (i % 3) * 11; k_at(k, x, z, lambda k, i=i: house_(k, 11, (3.2, 3.0, 3.0, 3.0), 9, wc=['#9a5038', '#a85a40'][i % 2], trim='#ece4d0', winc='#f4f0e4', nb=5, size=(1.2, 1.5), roof='gable', roofc='#4f6a58', flat=True, chims=1, lit=0.7, heads=None, quoin=False, dent=False))
    castle(); valley(); woods(); p, a = frame(5.5, -3.0)
    with near.at(p[0], p[1] + 0.0, p[2], R=rot(Q90 - 0.25)): gardenbed(near)
def tram(k, col='#b0402c', top='#efe4c8'):
    k.box(0, 0.55, -3.4, 2.1, 1.05, 7.6, 'gloss', col, 0.12); k.box(0, 1.60, -3.4, 2.1, 0.10, 7.6, 'gloss', top, 0.03); k.box(0, 2.55, -3.4, 2.12, 0.30, 7.6, 'gloss', top, 0.08); k.box(0, 2.85, -3.4, 1.4, 0.22, 6.4, 'gloss', '#b8b4a8', 0.08); k.boxes([(s * 1.02, 1.7, z) for s in (-1, 1) for z in np.arange(-7.1, 0.45, 0.92)], 0.08, 0.86, 0.12, 'gloss', top, 0.01); k.boxes([(u, 1.7, 0.36) for u in (-1.0, -0.36, 0.36, 1.0)], 0.10, 0.86, 0.06, 'gloss', top, 0.01); k.box(0, 1.68, -3.4, 1.9, 0.9, 7.2, 'glass', np.array(WARM) * 0.5); k.box(0, 0.25, -3.4, 1.8, 0.35, 6.8, 'iron', '#2a2826'); k.put(tube(0.14, 0.14, 0.06, 18, 1), 'lit', np.array(WARM) * 1.3, (0, 1.12, 0.40), rot(0, Q90)); text(k, '4', 0, 2.60, 0.41, 0.20, 'paint', '#1c1b1a', 'grot', 0.02); k.rod([(0, 3.05, -3.4), (0, 3.7, -2.6), (0, 4.3, -3.6)], 0.03, 'iron', '#2a2826'); k.rod([(-0.6, 4.3, -3.6), (0.6, 4.3, -3.6)], 0.03, 'iron', '#2a2826'); k.box(0, 0.30, 0.45, 1.7, 0.18, 0.12, 'iron', '#2a2826')
def gardenbed(k):
    """Social democracy before the camera: a raised bed that belongs to everybody, with a bicycle leaning on it."""
    for z in (-0.65, 0.65): k.boxes([(0, y, z) for y in (0.0, 0.21, 0.42)], 2.9, 0.20, 0.08, 'wood', '#a07a50', 0.012)
    for x in (-1.45, 1.45): k.boxes([(x, y, 0) for y in (0.0, 0.21, 0.42)], 0.08, 0.20, 1.38, 'wood', '#a07a50', 0.012); [k.box(x, 0, z, 0.12, 0.72, 0.12, 'wood', '#8a6a44') for z in (-0.65, 0.65)]
    k.box(0, 0.05, 0, 2.8, 0.52, 1.25, 'soil', '#3f2f20'); P = pile(k, -0.75, 0.58, 0.1, 1.0, 0.9, 0.13, ['#8fae5a', '#a4bc6c', '#7a9c4c'], 6, 'leaf'); r = W.rnd
    for c in P: m = 90; a = r.uniform(0, 6.28, m); e = r.uniform(0.0, 1.2, m); N = np.stack([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)], 1); leaves(k, np.array(c) + N * 0.13, N, 0.16, ['#7fa04c', '#94b460', '#a8c078'], lobes=2)
    for i in range(6): x, z = 0.0 + (i % 3) * 0.55, -0.32 + (i // 3) * 0.6; bouquet(k, x, 0.62, z, 0.26, [('#c8283a', '#e0506a', '#f0b8c0'), ('#e8a23a', '#f0d060', '#d86a30'), ('#f4f0ea', '#e8e0f0', '#f0e8b8')][i % 3], 46)
    for x in (-0.2, 0.35, 0.9): k.rod([(x, 0.55, -0.55), (x, 2.15, -0.55)], 0.018, 'wood', '#a8844e'); planter(k, x, 1.35, -0.52, 0.36, 0.14, 0.9, 420, GREEN, 0.75); k.put(ball(0.055, 0.052, 12, 8, True), 'fruit', '#c8341c', [(x + R(-0.14, 0.14), R(0.85, 1.9), -0.40 + R(-0.05, 0.08)) for _ in range(9)])
    k.box(-0.75, 0.62, 0.72, 0.62, 0.34, 0.03, 'wood', '#d8c090', 0.008); text(k, 'TAKE WHAT', -0.75, 0.81, 0.735, 0.085, 'paint', '#3a4a30', 'grot', 0.008, 0.54); text(k, 'YOU PLANT', -0.75, 0.68, 0.735, 0.085, 'paint', '#3a4a30', 'grot', 0.008, 0.54)
    with k.at(0.55, 0.0, 1.02, Q90, 0, 0.16): bicycle(k, '#33607a')
    k.put(tube(0.15, 0.12, 0.30, 18, 1), 'chrome', '#8fa09a', (-1.15, 0, 1.05)); k.rod([(-1.0, 0.12, 1.05), (-0.78, 0.36, 1.05)], 0.022, 'chrome', '#8fa09a')

def ind_co():
    """Communism: stone and pillars, red cloth, a star with a golden gear, barbed wire round everything, a number on every house."""
    k = far; setts(k, -2.9, 2.9, ('#6a6864', '#74716c', '#605e5a')); [setts(k, a, b, ('#a39f98', '#98948c', '#aaa69e'), (0.95, 0.95), y=-0.02, mat='pave', bev=0.015) for a, b in ((-6.2, -3.1), (3.1, 6.2))]; [kerbs(k, a, '#a8a49c') for a in (-3.0, 3.0)]; ribbon(k, -9, 9, 'soil', '#4a4640', -0.05)
    ST = [dict(wm='render', wc='#b3a88c', trim='#d0c6ac', heads='hood', winc='#5a4a3a', roof='flat', quoin=True), dict(wc='#7c5a4a', trim='#b8ae98', heads='stone', winc='#5a4a3a', roof='flat', quoin=False), dict(wm='ashlar', wc='#a8a194', trim='#c4bca8', heads='stone', winc='#4a443c', roof='flat', quoin=False), dict(wm='render', wc='#9a968a', trim='#bcb6a4', heads=None, winc='#5a4a3a', roof='flat', quoin=False)]
    n_ = [14]
    for i, (s, side, back, w) in enumerate(PLACES):
        st = ST[(i * 3 + (side > 0) * 1) % 4]; hs = [(4.2, 3.2, 3.2, 3.2), (4.0, 3.1, 3.1, 3.1, 3.1), (4.2, 3.3, 3.3, 3.3)][i % 3]; f = i % 8 > 3; H = sum(hs); m = 3 if w > 5 else 2
        g = shops(col='#5a4a3c', name='CANTEEN 12' if i == 1 else 'STATE SHOP NO. 4', ware='tins', door=0.27, font='grot', gild='#e8d8b0') if i in (1, 9) else doors('#4a2c24', 0.0 if m == 3 else -0.25, wc=st['wc'], wm=st.get('wm', 'brick'), trim=st['trim'], winc='#5a4a3a', win='steel')
        with plot(k, s, side, back + 0.35):
            top = house_(k, w - 0.04, hs, nb=m, ground=g, flat=f, chims=0, lit=0.42, corn=1.0, win='steel', curtain=0.35, tone=(1.0, 0.72, 0.42), **st); barbed(k, -w / 2 + 0.05, w / 2 - 0.05, top + 0.8, -0.12, h=0.5)
            if i in (0, 3, 10, 13): [k.put(tube(0.36, 0.31, H - hs[0] - 0.3, 24, 3), 'render', st['trim'], (u, hs[0], 0.34)) for u in ((-w / 2 + 0.5, w / 2 - 0.5) if m == 2 else (-w / 2 + 0.45, -w / 6, w / 6, w / 2 - 0.45))]; k.box(0, hs[0] - 0.25, 0.3, w, 0.3, 0.9, 'render', st['trim'])
            if i in (1, 4, 9, 12, 2): hanging(k, w / m * (0.0 if m == 3 else 0.5) + (w / m / 2 if m == 3 else 0) - (w / m if m == 3 else 0), H - 0.3, 0.05, 1.3, H - hs[0] - 1.2)
            n_[0] += 3; i in (1, 9) or text(k, str(n_[0]), -w / 2 + 0.65, hs[0] - 1.35, 0.03, 0.62, 'paint', '#c8b890' if st.get('wm') != 'render' else '#4a3a30', 'cond', 0.03)
    for s, side in ((8.6, -3.35), (18.2, 3.35), (27, -3.35), (36, 3.3)): standing(k, s, side, speakers, 0.4)
    for s, side in ((12.8, 3.3), (15.6, -3.35), (22.5, -3.3), (24.5, 3.3), (31, 3.3), (33.5, -3.3)): standing(k, s, side, lambda k: lampost(k, 4.0, '#3a3c3a', False, (1.0, 0.72, 0.42), 0.22))
    standing(k, 16.4, -2.0, lorry, 0.0); standing(k, 23.0, 2.05, lambda k: lorry(k, '#4f5a48'), PI)
    # the queue: a rail for people to stand along, and cloth across the lane with the good news
    p0, _ = frame(13.5, -4.4); p1, _ = frame(13.0, 4.4); c = (p0 + p1) / 2; L = np.linalg.norm(p1 - p0)
    with k.at(c[0], c[1], c[2], math.atan2(-(p1 - p0)[2], (p1 - p0)[0])): V, F = grid(np.linspace(-L / 2 + 0.3, L / 2 - 0.3, 60), np.linspace(0, 1, 8), lambda u, v: np.stack([u, 7.9 - 0.35 * (1 - (2 * u / L) ** 2) - v * 0.95, 0.05 * np.sin(u * 2.4 + v * 2)], 1)); k.put(Tpl(V, F[:, ::-1]), 'cloth', '#a81c1a', vary=0.0); text(k, 'EVERYTHING IS GOING TO PLAN', 0, 6.95, 0.07, 0.42, 'paint', '#f0dca0', 'grot', 0.02, L * 0.8); [k.rod([(-L / 2, y, 0), (0, y - 0.35, 0), (L / 2, y, 0)], 0.014, 'iron', '#2a2826') for y in (7.95, 7.05)]
    # the workers' hall at the end, factories behind it
    p, a = frame(45, 0)
    with k.at(p[0], p[1], p[2], R=rot(-a)):
        house_(k, 15, (5.2, 3.8, 3.8), 9, wm='render', wc='#b8ad90', trim='#d4caae', winc='#5a4a3a', win='steel', nb=5, size=(1.5, 2.3), roof='flat', flat=True, chims=0, ground=doors('#4a2c24', 0.0, wm='render', wc='#b8ad90', trim='#d4caae', win='steel'), lit=0.5); [k.put(tube(0.62, 0.54, 11.2, 28, 4), 'render', '#d4caae', (u, 1.0, 1.6)) for u in (-6.4, -3.9, -1.5, 1.5, 3.9, 6.4)]; k.box(0, 0, 1.2, 15.6, 1.0, 2.6, 'ashlar', '#a8a194'); k.box(0, 12.2, 1.1, 15.8, 1.2, 2.6, 'render', '#d4caae'); k.box(0, 13.4, -2.0, 6.0, 1.6, 5, 'render', '#b8ad90'); stargear(k, 0, 16.9, -1.0, 2.1); hanging(k, 0, 12.0, 2.45, 2.0, 6.5, sign=True); [hanging(k, u, 11.8, 2.2, 1.4, 7.5, sign=False) for u in (-5.15, 5.15)]; barbed(k, -7.8, 7.8, 13.4, 2.1, h=0.7, r=0.3)
    lot('co6steel', 66, 1, 9, size=5.4); lot('co6steel', 60, -1, 9, size=5.0, spin=0.3); lot('co6plant', 78, 1, 4, size=5.6); lot('co6plant', 72, -1, 14, size=5.4)
    for i in range(8): x, z = -40 + i * 11 + (i % 2) * 3, -82 - (i % 3) * 13; high(k, x, z, 0.05 * (i % 3), [(12, 10, 22 + (i % 3) * 4)], 'render', ['#a49c88', '#988f7c'][i % 2], None, 0.4, (1.0, 0.72, 0.42), bay=2.6)
    for i, (x, z) in enumerate(((6, -100), (13, -104), (20, -108), (-16, -104))): k.put(tube(2.0, 1.4, 52, 24, 6), 'brick', '#8a5a48', (x, 8, z)); [k.put(tube(1.7 - y * 0.008, 1.7 - y * 0.008, 1.4, 24, 1), 'render', '#b0342a', (x, 8 + y, z)) for y in (42, 46)]; smoke.append([x, 62, z])
    castle(); valley(); woods([('fir1', -34, -70, 9), ('fir2', 44, -74, 9)]); p, a = frame(5.5, -3.05)
    with near.at(p[0], p[1] + 0.0, p[2], R=rot(Q90 - 0.25)): checkpoint(near)
def checkpoint(k):
    """Communism before the camera: sandbags, wire, ration crates with a number each."""
    q = W.rnd; P = [(x + (r % 2) * 0.22 - 1.45, r * 0.155, z) for r in range(4) for x in np.arange(0, 2.9 - (r % 2) * 0.4, 0.46) for z in ((0.35, 0.02) if r < 2 else (0.20,))]; n = len(P); k.put(ball(0.25, 0.10, 16, 8, True), 'cloth', '#a89a72', np.array(P) + [0, 0.09, 0], rots(q.normal(0, 0.1, n), np.zeros(n), q.normal(0, 0.05, n)), np.stack([np.full(n, 1.0), q.uniform(0.9, 1.08, n), np.full(n, 0.66)], 1), vary=0.14); barbed(k, -1.5, 1.45, 0.62, 0.16, h=0.45, r=0.22)
    for i, (x, y, z, r) in enumerate(((-0.95, 0, 0.95, 0.10), (-0.25, 0, 1.0, -0.06), (-0.62, 0.42, 0.97, 0.04))):
        with k.at(x, y, z, r): k.box(0, 0, 0, 0.62, 0.40, 0.46, 'wood', '#8a7850'); k.boxes([(s * 0.26, 0, 0.235) for s in (-1, 1)], 0.06, 0.40, 0.02, 'wood', '#6e5e3e'); text(k, ['RATION 7', 'RATION 9', 'RATION 8'][i], 0, 0.15, 0.235, 0.10, 'paint', '#2c2820', 'cond', 0.006, 0.42)
    k.put(tube(0.05, 0.05, 2.7, 12, 1), 'iron', '#4a4c4a', (0.95, 0, 0.55)); k.box(0.95, 1.55, 0.60, 0.86, 1.05, 0.04, 'gloss', '#a81c1a'); stargear(k, 0.95, 2.28, 0.63, 0.20, '#e8c25a', '#e8c25a'); text(k, 'QUEUE', 0.95, 1.83, 0.62, 0.17, 'paint', '#f4e8c8', 'grot', 0.01, 0.7); text(k, 'STARTS HERE', 0.95, 1.66, 0.62, 0.10, 'paint', '#f4e8c8', 'grot', 0.01, 0.74); lantern(k, 0.35, 0.9, 0.2, 0.8, tone=(1.0, 0.72, 0.42)); k.put(tube(0.27, 0.27, 0.86, 22, 1), 'gloss', '#6a3a2c', (1.45, 0, 0.75)); [k.put(tube(0.285, 0.285, 0.03, 22, 1), 'gloss', '#6a3a2c', (1.45, y, 0.75)) for y in (0.28, 0.56, 0.83)]

EPOCHS = dict(steam=steam, ind_fm=ind_fm, ind_ws=ind_ws, ind_co=ind_co)
if __name__ == '__main__':
    import epochs_late, epochs_lands; EPOCHS.update(epochs_late.EPOCHS); EPOCHS.update(epochs_lands.EPOCHS); EPOCHS[NAME](); print(f'built in {time.time() - t00:.0f} s', flush=True); finish(far, near, NAME, ROPES)
