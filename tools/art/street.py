"""The street behind the title: a rising cobbled lane between timbered houses, every stone, tile and leaf its own solid, lit in Cycles.
  blender -b --factory-startup -P tools/art/street.py -- <textures> <woods raw> <out folder> <wide|tall> [height in pixels] [samples]
SNOW=1 lays snow. ONLY=sun,sky,lamp picks the lights. PNG=1 also writes a finished picture to look at.
Each light is rendered on its own (sun, sky, lamps), so evening can fall in the game. What stands near the camera is a layer of its own.
Metres here; x right, y up, z towards the viewer; the street runs away along -z and s is the way walked up it."""
import sys, os
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from streetparts import *
near, far = Kit(5), Kit(9)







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

cobbles(far)
if SNOW: # deep along the houses, trodden away in the middle
    f = lambda u, v: np.array([frame(b, a)[0] + [0, 0.05 * min(1.0, abs(a) / 1.6) - 0.062 + 0.115 * float(np.clip((abs(a) - 1.2) / 2.6, 0, 1)) + 0.050 * (math.sin(a * 1.7 + math.sin(b * 0.9) * 2) * 0.5 + math.sin(b * 1.3 + a * 0.8) * 0.4 + math.sin(b * 4.1 + a * 3.3) * 0.22 + math.sin(a * 7.0 - b * 5.0) * 0.12), 0] for a, b in zip(u, v)]); V, F = grid(np.linspace(-5.6, 5.6, 130), np.linspace(-4, 46, 520), f); far.put(Tpl(V, F), 'snow', '#e4e9f2', vary=0.0)

# the yard wall with a tree behind it, between two houses on the right
p, a = frame(19.1, 4.4)
with far.at(*p, R=rot(-Q90 - a) * S): far.walls(0, -0.4, -0.06, 1.75, 0.98, 0.14, 'rubble', '#a89c86', low=False); far.put(rbox(1.80, 0.05, 0.20, 0.012, 0.1, 0.004), 'stone', '#b8ac94', (0, 0.58, -0.06)); ivy(far, 0.35, 0.05, 0.03, 0.9, 0.62, 2600); ivy(far, -0.55, 0.05, 0.03, 0.5, 0.60, 1200); flowers(far, -0.1, 0.63, -0.06, 0.9, 0.05, 0.10)
p, a = frame(44.5, 0)
with far.at(p[0], p[1], p[2], R=rot(-a) * S * 0.86): gate(far)
p, a = frame(7.9, 4.68)
with far.at(p[0], p[1], p[2], R=rot(-Q90 - a) * S): post_lamp(far, 0.16, 0.60, 0.02)

spot(far, 7.0, 4.0, lambda k: (barrel(k, 0, 0), barrel(k, 0.24, 0.05), barrel(k, 0.12, -0.02, 0.10, 0.26, 0.27), k.sack(-0.22, 0.03)))
spot(far, 11.4, 3.6, lambda k: (k.crate(0, 0, 0.22, 0.3), k.crate(0.05, -0.26, 0.20, 0.1), tray(k, 0, 0.24, 0, 0.20, 0.16), pile(k, 0, 0.25, 0, 0.18, 0.14, 0.022, APPLE, 40)))
spot(far, 12.9, -3.75, lambda k: (k.sack(0, 0), k.sack(0.2, 0.06), barrel(k, -0.26, -0.04), k.sack(0.08, 0.02, 0.09, 0.18)))
spot(far, 17.2, -3.4, lambda k: (pot(k, 0, 0, 0, 0.09, 0.17), flowers(k, 0, 0.16, 0, 0.12, 0.06, 0.16), pot(k, 0.2, 0, 0.1, 0.07, 0.13, '#8a5a3a'), flowers(k, 0.2, 0.12, 0.1, 0.10, 0.05, 0.14)))
spot(far, 20.4, 3.2, lambda k: k.cart(0, 0, 0.3), 0.5)
spot(far, 9.0, -4.1, lambda k: (pot(k, 0, 0, 0, 0.10, 0.20), flowers(k, 0, 0.19, 0, 0.16, 0.08, 0.20), barrel(k, 0.28, 0)))
for s_, b_ in ((15.6, -3.3), (17.4, 3.6), (27.5, 3.4), (30.0, -3.2)): spot(far, s_, b_, standard, -Q90 * np.sign(b_))
spot(far, 8.9, 4.0, bench, -Q90)
spot(far, 26.8, -3.7, ladder, Q90)
p, a = frame(2.6, 5.2 - 0.04)
with far.at(p[0], p[1] + 0.03, p[2], R=rot(-Q90 - a) * S): armour(far)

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

valley()
p, a = frame(19.4, 6.6); tree('maple3', p[0], p[1] - 0.1, p[2], 7.2, 1.0)
for i, (n, x, z, t) in enumerate((('fir1', -14, -58, 9), ('fir2', -19, -64, 11), ('poplar1', 36, -60, 12), ('oak2', 9, -72, 9), ('oak1', 26, -84, 10), ('fir1', 44, -78, 11), ('poplar1', -6, -78, 13), ('birch1', 18, -70, 8))): tree(n, x, float(hill(np.array(x * 1.0), np.array(z * 1.0))) - 0.5, z, t, i * 1.7)
finish(far, near, ropes=ROPES)
