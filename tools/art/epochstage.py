"""What all the streets behind the title share after the first one: where the houses stand, a town house in metres, shops, doors, the castle and the woods behind them."""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from facades import *
NAME = os.environ['EPOCH']; W.reseed(sum(map(ord, NAME))); far, near = EKit(5), EKit(9); ROPES = []; PLACES = [(4.2, -1, 5.3, 5.95), (10.0, -1, 4.7, 5.35), (15.2, -1, 4.35, 4.9), (20.2, -1, 4.3, 5.0), (25.2, -1, 4.15, 4.8), (30.0, -1, 4.05, 4.8), (34.8, -1, 3.95, 4.7), (39.4, -1, 3.9, 4.6), (1.6, 1, 5.2, 6.4), (7.9, 1, 4.7, 5.6), (13.4, 1, 4.4, 5.2), (19.0, 1, 4.4, 5.6), (24.6, 1, 4.3, 5.2), (29.6, 1, 4.15, 4.8), (34.4, 1, 4.0, 4.8), (39.2, 1, 3.95, 4.7)]
def house_(k, w, hs, d=8.0, wm='brick', wc='#8a4a38', trim='#d8d0bc', win='sash', winc='#efe9da', nb=3, size=(1.0, 1.75), foot=0.75, heads='arch', ground=None, roof='mansard', roofc='#5a5e64', balc=(), bkind='iron', bcol='#1d1b1a', quoin=True, bands=True, lit=0.6, flat=False, green=False, curtain=0.6, tone=WARM, chims=1, corn=1.0, roofkw={}, sills=True, bd=0.75, parapet=0.7, dent=True):
    """A town house in metres: hs = heights of its floors; ground = a function that builds the lowest one, or None for windows there too."""
    H = sum(hs); y = hs[0]; k.slab_(-w / 2, w / 2, 0, H, -d, -d + 0.3, wm, wc); [k.slab_(s * w / 2 - (0.3 if s > 0 else 0), s * w / 2 + (0.3 if s < 0 else 0), -0.6, H, -d, -0.34, wm, wc) for s in (-1, 1)]
    a, b = size; g = [(i + 0.5) / nb * w - w / 2 for i in range(nb)]
    if ground: ground(k, w, hs[0])
    else: wall(k, w, 0, hs[0], [(u, 0.9, a, b) for u in g], wm, wc); [window(k, u, 0.9, a, b, win, winc, lit, tone, curtain, flat=flat) for u in g]
    for f, h in enumerate(hs[1:]):
        q = min(b, h - foot - 0.45); fr = f in balc; wall(k, w, y, y + h, [(u, y + (0.06 if fr else foot), a, q + (foot - 0.06 if fr else 0)) for u in g], wm, wc)
        for i, u in enumerate(g):
            Y = y + (0.06 if fr else foot); hh = q + (foot - 0.06 if fr else 0); window(k, u, Y, a, hh, 'french' if fr else win, winc, lit, tone, curtain, flat=flat)
            if heads: head(k, u, Y + hh, a, heads if not flat else 'stone', trim)
            if not fr and sills: sill(k, u, Y, a, 'render', trim)
            if fr: balcony(k, u, Y, w / nb - 0.12, bd, bkind, bcol, trim, 'render', green and R(0, 1) < 0.7)
        if bands: band(k, w, y - 0.09, 0.18, 0.06, 'render', trim)
        y += h
    if quoin:
        n = int((H - hs[0]) / 0.36); [k.boxes([(s * (w / 2 - (0.17 if i % 2 else 0.12) + 0.02), hs[0] + i * 0.36, -0.12) for i in range(n) if i % 2 == z], 0.34 if z else 0.24, 0.345, 0.30, 'render', trim, 0.02) for s in (-1, 1) for z in (0, 1)]
    if corn: cornice(k, w, y, 'render', trim, corn, dent)
    top = y + 0.56 * corn; k.slab_(-w / 2, w / 2, y, top, -d, 0, wm, wc)
    if roof == 'mansard': mansard(k, w, top, d, 2.3, roofc, max(1, nb - 1) if w < 5 else nb, trim, lit, **roofkw); top += 2.3
    elif roof == 'flat': [k.slab_(*q_, wm, wc) for q_ in ((-w / 2, w / 2, top, top + parapet, -0.3, 0), (-w / 2, -w / 2 + 0.3, top, top + parapet, -d, 0), (w / 2 - 0.3, w / 2, top, top + parapet, -d, 0))]; k.box(0, top + parapet, -0.15, w + 0.12, 0.10, 0.46, 'render', trim)
    elif roof == 'gable':
        h = w * 0.42; V = np.array([(-w / 2, top, 0), (w / 2, top, 0), (0, top + h, 0)]); q_ = W.UVS[wm] / 3.4; k.raw(np.array([V[0], V[1], V[2], V[2]]), np.array([[0, 1, 2, 3]]), [[(p[0] * q_, p[1] * q_) for p in (V[0], V[1], V[2], V[2])]], wm, wc)
        for s in (-1, 1): q_ = W.UVS['slate'] / 3.4; L = math.hypot(w / 2, h); o = 0.25; e = s * (w / 2 + o); yy = top - o * h / (w / 2); k.quad((e, yy, 0.25), (0, top + h, 0.25), (0, top + h, -d), (e, yy, -d), 'slate', roofc, L * q_) if s > 0 else k.quad((0, top + h, 0.25), (e, yy, 0.25), (e, yy, -d), (0, top + h, -d), 'slate', roofc, L * q_)
        [k.rod([(s * (w / 2 + 0.25), top - 0.1, 0.22), (0, top + h + 0.03, 0.22)], 0.07, 'paint', trim, 4) for s in (-1, 1)]; top += h * 0.6
    for c in range(chims): stack_(k, (-1) ** c * w * 0.34, top - 0.6, -d * 0.35, 1.7, 0.95, 0.55, wc if wm == 'brick' else '#8a4a38', 3)
    return top
def shops(**q):
    def f(k, w, h): shop(k, 0, w - 0.1, h - 0.12, **q); k.slab_(-w / 2, w / 2, h - 0.14, h, -0.4, 0, 'render', '#8a8070')
    return f
def doors(col='#2c4a3e', at=-0.3, wm='brick', wc='#8a4a38', trim='#d8d0bc', n=2, win='sash', winc='#efe9da', lampc=WARM, size=(1.0, 1.7), rust=True, lit=0.6):
    def f(k, w, h):
        dx = at * w; a, b = size; side = [u for u in ((i + 0.5) / 3 * w - w / 2 for i in range(3)) if abs(u - dx) > 1.0][:n]; wall(k, w, 0, h, [(dx, 0, 1.05, 2.95), *[(u, 0.95, a, b) for u in side]], wm, wc); door(k, dx, 1.0, 2.1, col, trim, lampc=lampc)
        for u in side: window(k, u, 0.95, a, b, win, winc, lit); sill(k, u, 0.95, a, 'render', trim); head(k, u, 0.95 + b, a, 'stone', trim)
        lantern(k, dx + 0.85, 2.2, 0.0, 1.0, tone=lampc)
        k.box(0, 0, 0.03, w + 0.04, 0.55, 0.12, 'render', trim, 0.012) if False else None
    return f
def standing(k, s, side, f, turn=0.0, lift=0.0):
    """Something on the ground beside the lane, in metres."""
    p, a = frame(s, side)
    with k.at(p[0], p[1] + lift, p[2], R=rot(turn - a)): f(k)
def gaslamp(k, h=3.3, arms=1, col='#1b2320'):
    k.put(tube(0.17, 0.13, 0.25, 8, 1), 'iron', col); k.put(tube(0.10, 0.07, 0.55, 8, 2), 'iron', col, (0, 0.25, 0)); k.put(tube(0.045, 0.035, h - 0.8, 10, 2), 'iron', col, (0, 0.8, 0)); [k.put(tube(r, r, 0.05, 12, 1), 'iron', col, (0, y, 0)) for r, y in ((0.09, 0.8), (0.065, 1.7), (0.07, h - 0.05))]; k.rod([(-0.30, h - 0.35, 0), (0.30, h - 0.35, 0)], 0.014, 'iron', col); k.put(tube(0.10, 0.17, 0.42, 6, 1), 'lit', np.array(WARM), (0, h, 0)); k.put(tube(0.22, 0.05, 0.18, 6, 1), 'iron', col, (0, h + 0.42, 0)); k.put(ball(0.045), 'iron', col, (0, h + 0.60, 0)); [k.rod([(math.sin(a) * 0.105, h, math.cos(a) * 0.105), (math.sin(a) * 0.18, h + 0.43, math.cos(a) * 0.18)], 0.010, 'iron', col) for a in np.arange(6) * PI / 3]; lamps.append((*k.out((0, h + 0.15, 0)), 1.6, *WARM))
def castle():
    LK = {**D.LOOKS['river'], 'stone': '#b8ac96', 'roof': '#8a4a38'}; k = Kit(5); k.parts = far.parts
    with k.at(62, 84, -430, R=rot(0.5) * 17): D.DRAW['keep'](k, LK)
    for x, z, y, r in ((30, -418, 76, 9), (94, -424, 77, 10), (80, -400, 70, 7), (44, -402, 71, 7)):
        with k.at(x, y, z, R=rot(0.4) * r): D.DRAW['tower'](k, LK)
def abbey():
    k = Kit(5); k.parts = far.parts
    with k.at(-3.5, 3.6, -72, R=rot(0.35) * 5.6): D.DRAW['abbey'](k, {**D.LOOKS['river'], 'stone': '#b8ac96', 'roof': '#8a4a38'})
def woods(L=(('fir1', -14, -58, 9), ('fir2', -19, -64, 11), ('poplar1', 36, -60, 12), ('oak2', 9, -72, 9), ('oak1', 26, -84, 10), ('fir1', 44, -78, 11), ('poplar1', -6, -78, 13), ('birch1', 18, -70, 8))):
    for i, (n, x, z, t) in enumerate(L): tree(n, x, float(hill(np.array(x * 1.0), np.array(z * 1.0))) - 0.5, z, t, i * 1.7)
def streettree(n, s, side, tall, turn=0.0): p, a = frame(s, side); tree(n, p[0], p[1] - 0.05, p[2], tall, turn)

def blossom(n, s, side, tall, turn=0.0, cols=('#f6c4d4', '#eba0bc', '#fbe2ea')):
    """A tree in blossom."""
    p, a = frame(s, side)
    for o in tree(n, p[0], p[1] - 0.05, p[2], tall, turn):
        if o.data.materials[0] is not MAT[W.MI['leaf']]: continue
        d = o.data.attributes['paint'].data; m = len(d) // 4 + 1; c = np.array([[*rgb(cols[i]), 1] for i in W.rnd.integers(0, len(cols), m)], np.float32); d.foreach_set('color', np.repeat(c, 4, 0)[:len(d)].ravel())
def lampost(k, h=4.2, col='#22302c', two=True, tone=WARM, globe=0.20):
    k.put(tube(0.17, 0.11, 0.7, 12, 2), 'iron', col); k.put(tube(0.075, 0.05, h - 0.7, 12, 2), 'iron', col, (0, 0.7, 0)); k.put(ball(0.09, 0.06, 12, 6, True), 'iron', col, (0, 0.75, 0))
    for s in ((-1, 1) if two else (0,)): k.rod([(0, h - 0.4, 0), (s * 0.25, h - 0.25, 0), (s * 0.45, h - 0.05, 0)], 0.026, 'iron', col) if s else None; k.put(ball(globe, globe, 20, 12, True), 'lit', np.array(tone) * 0.8, (s * 0.45, h + globe * 0.85, 0)); k.put(tube(0.08, 0.10, 0.05, 12, 1), 'iron', col, (s * 0.45, h - 0.04, 0)); lamps.append((*k.out((s * 0.45, h + 0.1, 0)), 1.1 if two else 1.8, *tone))
def asphalt(k, w=2.6, col='#55555a', pavec='#b0aca4', mark=None): ribbon(k, -w, w, 'road', col, 0.0, crown=0.03); [ribbon(k, a, b, 'pave', pavec, 0.12) for a, b in ((-6.2, -w - 0.12), (w + 0.12, 6.2))]; [kerbs(k, a, '#b8b4ac', y=0.0) for a in (-w - 0.02, w + 0.02)]; [ribbon(k, u - 0.06, u + 0.06, 'render', c, 0.036, s0=s, s1=s + l, n=6, m=1) for u, s, l, c in (mark or [])]
def k_at(k, x, z, f, turn=0.0, dy=0.0):
    with k.at(x, float(hill(np.array(x * 1.0), np.array(min(-52.0, z)))) - 0.6 + dy, z, turn): f(k)
def bouquet(k, x, y, z, r, cols, n=40):
    q = W.rnd; m = n * 5; a, e = q.uniform(0, 2 * PI, m), q.uniform(0.1, 1.45, m); N = np.stack([np.cos(a) * np.cos(e), np.sin(e), np.sin(a) * np.cos(e)], 1); leaves(k, N * r * q.uniform(0.55, 0.95, (m, 1)) + [x, y, z], N, 0.10, GREEN); a, e = q.uniform(0, 2 * PI, n), q.uniform(0.15, 1.5, n); N = np.stack([np.cos(a) * np.cos(e), np.sin(e) * 1.1, np.sin(a) * np.cos(e)], 1); P = N * r + [x, y, z]; c = np.array([rgb(cols[i]) for i in q.integers(0, len(cols), n)])
    for j in range(6): b = j / 6 * 2 * PI; k.put(ball(0.022, 0.012, 8, 4, True), 'petal', c, P + np.array([math.cos(b) * 0.024, 0.006, math.sin(b) * 0.024]), vary=0.08)
    k.put(ball(0.014, 0.012, 8, 4, True), 'petal', '#e8c040', P + [0, 0.014, 0])
def bouquet_row(k, x, y, z, w, cols): q = W.rnd; n = int(w * 26); P = np.stack([q.uniform(-w / 2, w / 2, n) + x, y + q.uniform(-0.05, 0.16, n), z + q.normal(0, 0.06, n)], 1); c = np.array([rgb(cols[i]) for i in q.integers(0, len(cols), n)]); [k.put(ball(0.024, 0.014, 6, 3, True), 'petal', c, P + np.array([math.cos(b) * 0.024, 0, math.sin(b) * 0.024]), vary=0.08) for b in np.arange(5) * 2 * PI / 5]
