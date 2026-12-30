"""Who is made of what: recipes for castbake.py. The solids carry the names of cast.py; weapons and shields come from folk.py and herd.py.
A figure's name is what the game looks for: a kind of unit, then a dot and its improvement (hewer.2), its age (settler.6) or f for a woman (settler.f)."""
import math, numpy as np, folk, herd
# pike and ward follow the hand but keep their own slant; aim: both arms and the gun in them turn as one about the shoulders
ROLE = dict(body=0, legA=1, legB=2, arm=3, head=4, off=5, neck=6, tail=7, wheel=8, beam=9, ram=10, bow=11, oar=12, leap=13, aim=14, spin=15, pike=16, ward=17, draw=18, prop=20)      # 19 is an arm with a spear, given by folkpack.py
Q, R = math.pi / 2, {}
rx = lambda a: np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); ry = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); rz = lambda a: np.array([[math.cos(a), -math.sin(a), 0], [math.sin(a), math.cos(a), 0], [0, 0, 1]])
LOW = 0.42      # a gun held ready points down by this much; lifted by as much it is level
def turned(b, fn, A, M, at=(0, 0, 0), size=1.0, **k):
    """Gear of folk.py turned in the hand and moved a little."""
    p, J = A; g = folk.Fig('part'); fn(g, ((0.0, 0.0, 0.0), J), **k); mv = lambda s: ((np.asarray(s[0], float) * size) @ M.T + np.array(p) + at, s[1]) if s else s
    for key, L in g.J.items():
        for q in L: q['V'] = mv((q['V'], q['F']))[0]; q['thin'] = mv(q['thin']); q['mark'] = (lambda P, m=q['mark']: m(((P - np.array(p) - at) @ M) / size)) if q['mark'] else None
        b.f.J.setdefault(key, []).extend(L)
def spear(b, L=1.45, tip='steel', **k): folk.spear(b.f, b.pike(-1), L, tip, **k)
def sword(b, L=0.60, **k): herd.sword(b.f, b.hand(-1), L, **k)
def shield(b, r=0.19, tall=1.0, sign='quarter', **k): folk.round_shield(b.f, b.ward(1), r, tall, sign, **k)
def kite(b, sign='chevron', w=0.17, h=0.28): folk.kite(b.f, b.ward(1), w, h, sign)
def bow(b, L=0.50, curl=0.0): turned(b, folk.bow, b.hand(1), ry(Q) @ rx(math.pi), (0, 0.30 * L + 0.018, 0), L=L, curl=curl)
def crossbow(b): turned(b, folk.crossbow, b.hand(-1), rx(-Q + LOW), (0.010, 0.030, 0.020))
AIM = {-1: ((-0.055, 0.680, 0.125), (-0.9, -0.55, -0.2)), 1: ((-0.028, 0.610, 0.290), (0.75, -0.8, 0.0))}      # both hands on it, stock at the shoulder, muzzle down
ARCH = ('draw', 'bow'); GUN = dict(roles=('aim', 'aim'), pose=AIM)
#            length, where the right hand holds it (parts of its size from its middle), triangles
GUNS = dict(h_longrifle=(0.80, (-0.27, 0.02), 380), h_scoped=(0.71, (-0.272, -0.007), 400), h_sniperrifle=(0.75, (-0.274, -0.061), 460), h_railgun=(0.82, (-0.274, -0.054), 460), g_musket=(0.78, (-0.24, -0.12), 260), g_rifle=(0.68, (-0.22, -0.10), 260), g_machinegun=(0.72, (-0.20, -0.10), 420), g_assault=(0.52, (-0.17, -0.18), 420), g_sniper=(0.72, (-0.24, -0.16), 420), g_launcher=(0.74, (-0.10, -0.40), 300), g_plasma=(0.60, (-0.22, -0.30), 420), g_rail=(0.86, (-0.22, -0.22), 320))
def gun(b, name, size=1.0, up=0.0, out=0.0):
    L, (x, y), n = GUNS[name]; A = b.hand(-1); p = b.thing(name, n, L * size, 0, np.array(A[0]) + [0.004 - out, up, 0.0], rx(LOW) @ ry(-Q), hold=(x, y, 0), joint=A[1], barrel=True); p.plain = name[:2] != 'h_'      # a gun is steel, whoever carries it (made by hand, it has its own paint)

HAND = dict(girth=1.08, crown=1.20)      # for bodies dressed by hand (wardrobe*.py): they are as slim as the man they were cut from
# ── on foot ────────────────────────────────────────────────────────────────────────────────
def foot(solid, *gear, tris=2100, hue=0, **k):
    def go(b): b.shift_hue = hue; b.person(solid, tris, **k); [g(b) for g in gear]
    return go
G = lambda f, *a, **k: (lambda b: f(b, *a, **k))
pole = lambda kind, L: (lambda b: folk.axe(b.f, b.pike(-1), L, kind)); chop = lambda kind, L: (lambda b: folk.axe(b.f, b.hand(-1), L, kind))
def staff(b): (x, q, z), J = b.pike(-1); f = b.f; on = f.on(*J); on.__enter__(); herd.pole(f, (x, q, z - 0.42), (x, q, z + 0.52), 0.0125, col='ash'); herd.pole(f, (x, q, z + 0.52), (x, q, z + 0.74), 0.014, mat='steel', col='brass'); herd.pole(f, (x, q - 0.075, z + 0.655), (x, q + 0.075, z + 0.655), 0.014, mat='steel', col='brass'); on.__exit__(None, None, None)
def torch(b): (x, q, z), J = b.hand(1); f = b.f; on = f.on(*J); on.__enter__(); herd.pole(f, (x, q, z - 0.10), (x, q, z + 0.26), 0.012, col='ash'); f.add(folk.ell((x, q, z + 0.30), (0.030, 0.030, 0.045)), 'cloth', 'coal'); f.add(folk.ell((x, q + 0.012, z + 0.325), (0.026, 0.030, 0.034)), 'ember', 'glow'); on.__exit__(None, None, None)
def keg(b): y, f = b.y + 0.02, b.f; on = f.on('body'); on.__enter__(); herd.cask(f, (0, y + 0.04, -0.270), 0.130, 0.33, (0.06, 0, 0), 'wood', mark=None); f.add(folk.tube(folk.curve([(0, y + 0.36, -0.25), (0.03, y + 0.42, -0.24), (0.06, y + 0.405, -0.22), (0.085, y + 0.44, -0.21)], 14), 0.0065, 6), 'rope', 'cream'); on.__exit__(None, None, None)
def spears(b): herd.javelins(b.f, b.y + 0.02)
for era, stem in (('', 'villager'), ('.5', 'v_worker'), ('.6', 'i_worker'), ('.7', 'm_worker'), ('.8', 's_worker')): R['settler' + era] = foot(stem, tris=1900); R['settler' + (era or '.') + 'f'] = foot(stem + 'f', tris=1900, crown=1.10, hue=44 if era == '.8' else 0)
R.update({
    'hewer': foot('militia', sword, G(shield, 0.17, 1.0, 'cross')), 'hewer.1': foot('manatarms', sword, G(shield, 0.19, 1.0, 'quarter')), 'hewer.2': foot('swordsman', G(sword, 0.66), G(kite, 'chevron')), 'hewer.3': foot('champion', G(sword, 0.78, wide=0.032), G(kite, 'cross'), hue=42),
    'warden': foot('spearman', spear, G(shield, 0.18, 1.0, 'quarter')), 'warden.1': foot('spearman', G(spear, 1.95)), 'warden.2': foot('halberdier', pole('beard', 1.75)),
    'fowler': foot('archer', G(bow, 0.46), roles=ARCH), 'fowler.1': foot('arbalester', crossbow, **GUN), 'skirmisher': foot('skirmisher', G(spear, 0.95), G(shield, 0.15, 1.0, 'rings', boss='brass', rim='leather'), spears),
    'gunner': foot('handgunner', G(gun, 'g_musket', 0.92), **GUN), 'petard': foot('petard', keg, torch), 'friar': foot('monk', staff), 'regent': foot('king', sword, tris=2300),
    'own_aldermark': foot('h_dykeguard', spear, G(shield, 0.205, 1.5, 'cross', rim='iron'), tris=2700, **HAND), 'own_korrund': foot('h_stonebreaker', chop('maul', 0.92), tris=2700, **HAND), 'own_vessany': foot('h_harbourbolt', crossbow, tris=2700, **HAND, **GUN), 'own_hallin': foot('h_icewalker', chop('beard', 0.86), G(shield, 0.17, 1.0, 'star'), tris=2800, **HAND),
    'own_ombari': foot('h_sunspear', G(spear, 1.1, 'bronze'), G(shield, 0.17, 1.5, 'sun', boss='brass', rim='leather'), spears, tris=2600, **HAND), 'own_quenlow': foot('h_longbowman', G(bow, 0.60), tris=2800, roles=ARCH, **HAND), 'own_jorvane': foot('h_axethrower', chop('double', 0.92), tris=2800, **HAND),
})
# later ages: line soldiers, heavy troops, sharpshooters, medics
for t, (a, g) in enumerate((('v_redcoat', 'g_musket'), ('i_rifleman', 'g_rifle'), ('m_soldier', 'g_assault'), ('s_marine', 'g_plasma'))): R['trooper' + ('.%d' % t if t else '')] = foot(a, G(gun, g, 1.12 if t == 3 else 1.0), tris=2200, **GUN)
for t, (a, g) in enumerate((('v_grenadier', 'g_musket'), ('i_gunner', 'g_machinegun'), ('m_rocket', 'g_launcher'), ('s_plasma', 'g_plasma'))): R['grenadier' + ('.%d' % t if t else '')] = foot(a, G(gun, g, 1.2 if t == 3 else 1.0, up=0.08 if t == 2 else 0.0, out=0.075 if t == 2 else 0.0), tris=2200, hue=22 if t == 3 else 0, **GUN)
for t, (a, g, n) in enumerate((('h_rifles', 'h_longrifle', 2700), ('h_marksman', 'h_scoped', 2700), ('h_sniper', 'h_sniperrifle', 2800), ('h_rail', 'h_railgun', 2900))): R['marksman' + ('.%d' % t if t else '')] = foot(a, G(gun, g), tris=n, **HAND, **GUN)
for t, a in ((5, 'h_chaplain'), (6, 'h_bearer'), (7, 'h_corpsman'), (8, 'h_lifeline')): R['friar.%d' % t] = foot(a, tris=2800, **HAND)

# the people of the campaign (src/campaign)
def pistol(b):      # Don Blas fires with the arm that still obeys him
    (x, y, z), J = b.hand(1); f = b.f; on = f.on(*J); on.__enter__(); herd.pole(f, (x, y + 0.035, z), (x, y - 0.215, z + 0.012), 0.0115, mat='steel', col='steel'); f.add(folk.box((x, y - 0.035, z - 0.004), (0.026, 0.150, 0.026), bev=0.3), 'wood', 'wood'); f.add(folk.box((x, y + 0.030, z - 0.034), (0.024, 0.036, 0.075), (0.5, 0, 0), bev=0.3), 'wood', 'wood'); f.add(folk.ell((x, y - 0.212, z + 0.012), (0.017, 0.010, 0.017)), 'steel', 'brass'); on.__exit__(None, None, None)
R.update({'alfred': foot('h_alfred', G(sword, 0.70, wide=0.030), tris=3000, **HAND), 'lezo': foot('h_lezo', pistol, tris=3000, roles=('off', 'bow'), **HAND), 'dunant': foot('h_dunant', tris=2900, **HAND), 'petrov': foot('h_petrov', tris=2900, **HAND)})

# ── in the saddle ──────────────────────────────────────────────────────────────────────────
MOUNT = dict(horse=dict(back=0.86), warhorse=dict(back=0.88, cloth=0.55), camel=dict(back=1.10), elephant=dict(back=1.56, trunk=True), z_bay=dict(back=0.86), z_dapple=dict(back=0.86), z_black=dict(back=0.90), z_draft=dict(back=0.92), z_camel=dict(back=1.12), z_elephant=dict(back=1.52, trunk=True))
def rider(solid, mount, *gear, up=0.0, on=(0, 0), tris=1500, beast=2100, size=1.0, hue=0, **k):
    def go(b):
        b.shift_hue = hue
        m = dict(MOUNT[mount]); b.person(solid, tris, seat=m['back'] + up, size=size, skirt=0.2, **k)
        if on != (0, 0): b.shift((0, 0, on[1]))
        [g(b) for g in gear]; b.beast(mount, beast, **m)
    return go
R.update({
    'outrider': rider('scout', 'horse', G(spear, 1.45, pennon=True)), 'outrider.2': rider('hussar', 'horse', G(sword, 0.70, bend=0.10), hue=24), 'ironrider': rider('knight', 'warhorse', G(spear, 1.75, pennon=True), kite, hue=16), 'ironrider.2': rider('paladin', 'warhorse', G(sword, 0.76), G(kite, 'cross'), tris=1700, hue=16),
    'horsebow': rider('horsearcher', 'horse', G(bow, 0.36, 1.0), roles=ARCH), 'camel': rider('camelrider', 'camel', G(sword, 0.70, bend=0.16), G(shield, 0.16, 1.0, 'star', boss='brass', rim='leather'), hue=10), 'tusker': rider('mahout', 'elephant', G(spear, 1.5), on=(0, 0.42), beast=2600, tris=1400),
    'own_oyuun': rider('horsearcher', 'z_dapple', G(bow, 0.36, 1.0), roles=ARCH), 'own_sarevo': rider('h_boarknight', 'z_black', chop('maul', 0.96), G(kite, 'pale'), tris=2200, **HAND), 'own_lindrel': rider('h_silverknight', 'z_dapple', G(spear, 1.85, 'bronze', pennon=True), tris=2200, **HAND),
    'raider': rider('v_dragoon', 'horse', G(sword, 0.70, bend=0.10)), 'charger': rider('v_cuirassier', 'warhorse', G(sword, 0.78), hue=16),
})

# ── animals ────────────────────────────────────────────────────────────────────────────────
def wild(solid, tris, back, **k):
    def go(b): b.team = None; b.beast(solid, tris, back=back, **k)      # it belongs to nobody
    return go
R.update({'sheep': wild('sheep', 1200, 0.42, tail=False), 'deer': wild('deer', 1700, 0.62), 'boar': wild('boar', 1500, 0.50), 'wolf': wild('wolf', 1500, 0.46), 'horse': wild('z_bay', 1900, 0.86)})

# ── engines, ships and aircraft of the later ages ──────────────────────────────────────────
OLIVE, DUST, SLATE, SHELL, CANVAS = ((0.080, 0.078, 0.036), 0.50, 5.0), ((0.150, 0.125, 0.075), 0.45, 5.5), ((0.060, 0.066, 0.070), 0.50, 4.5), ((0.40, 0.40, 0.37), 0.55, -2.4), ((0.50, 0.42, 0.27), 0.5, 0)      # what lies between the player's colour: how it is painted, how much of it, how fine
def machine(solid, long, tris=2400, axis=2, turn=0.0, up=0.0, rotor=None, prop=0.0, camo=None, legs=None):
    """rotor: (height, place along the length, radius) in parts of its length, blades of our own that turn; prop: how much of the length at the nose is a propeller; legs: (hip, its depth, knee, its depth) in parts of the height, for a machine that walks."""
    def go(b):
        b.drab = 0.74; b.camo = camo; p = b.thing(solid, tris, long, axis, (0, up, 0), ry(turn), hold=(0, -0.5, 0))      # painted all over: a shade deeper than cloth
        if prop: z = p.G[:, 2].max(); m = p.G[:, 2] > z - prop * long; c = p.G[m].mean(0); p.J1[m] = [0, c[1], c[2], ROLE['prop']]
        if legs:
            H = np.ptp(p.G[:, 1]); y = (p.G[:, 1] - up) / H; hip, hz, knee, kz = legs; ss = lambda a, z, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (z - a), 0, 1)); m = (y < hip + 0.03) & (np.abs(p.G[:, 0]) > 0.07 * H)
            for sg, role in ((1, 'legA'), (-1, 'legB')):
                q = m & (p.G[:, 0] * sg > 0); p.J1[q] = [sg * 0.27 * H, up + hip * H, hz * H, ROLE[role]]; p.J2[q] = np.column_stack([ss(hip + 0.03, hip - 0.03, y[q]), -ss(knee + 0.03, knee - 0.03, y[q]), np.full(q.sum(), up + knee * H), np.full(q.sum(), kz * H)])
        if rotor:
            h, z, r = (q * long for q in rotor)
            with b.f.on('spin', (0, up + h, z), 120):
                for i in range(4): a = i * Q + 0.4; b.f.add(folk.box((math.sin(a) * r * 0.52, up + h, z + math.cos(a) * r * 0.52), (0.050 * long / 1.9, 0.011, r * 0.94), (0, a, 0), 0.3, 3), 'steel', np.array([0.045, 0.047, 0.05]))
    return go
def made(solid, long, up=0.0):
    """A machine built by hand (machines.py): it brings its light body and its paints along. up: how high it floats."""
    return lambda b: b.thing(solid, 0, long, 2, (0, up, 0), hold=(0, -0.5, 0))
BARS = {s: ((s * 0.150, 0.625, 0.255), (s * 0.9, -0.35, -0.35)) for s in (-1, 1)}
def hoverbike(b):
    b.person('h_hoverrider', 1700, seat=0.505, size=0.92, skirt=0.2, pose=BARS, **HAND); q = b.parts[-1]; q.J1[:] = 0; q.J2[:] = [1, 0, 0, 0]      # he sits still: only the bike moves
    b.thing('h_hoverbike', 0, 1.60, 2, (0, 0.15, 0.17), hold=(0, -0.5, 0))
R.update({
    'fieldgun': machine('v_fieldgun', 1.35, axis=0, turn=Q), 'fieldgun.1': machine('i_howitzer', 1.5, camo=OLIVE), 'fieldgun.2': made('h_rockettruck', 1.70), 'fieldgun.3': machine('s_pulse', 1.7, 2800, camo=SHELL), 'charger.1': machine('i_tank', 1.48, 2800, camo=OLIVE), 'charger.2': machine('m_tank', 1.62, 2800, camo=SLATE), 'charger.3': machine('s_hovertank', 1.55, 2800, camo=SHELL),
    'raider.1': machine('i_motorcycle', 1.05, camo=OLIVE), 'raider.2': machine('m_jeep', 1.35, camo=DUST), 'raider.3': hoverbike, 'carrier': machine('i_armoredcar', 1.35, 2600, camo=OLIVE), 'carrier.1': machine('m_ifv', 1.50, 2800, axis=0, turn=-Q, camo=SLATE), 'carrier.2': machine('s_walker', 1.08, 2800, camo=SHELL, legs=(0.46, -0.04, 0.26, -0.11)),
    'ironclad': machine('v_ironclad', 2.7, 3000, axis=0, turn=-Q), 'ironclad.1': made('h_dreadnought', 3.7), 'ironclad.2': made('h_frigate', 3.5), 'ironclad.3': made('h_cruiser', 3.8, 0.32), 'cog.5': machine('v_steamer', 2.4, axis=0, turn=-Q), 'cog.7': made('h_lander', 2.7), 'cog.8': made('h_dropship', 2.5, 0.40),
    'submarine': made('h_submarine', 3.1, -0.16), 'submarine.1': made('h_nuclear', 4.1, -0.24),
    'trader.6': machine('i_truck', 1.4, camo=OLIVE), 'trader.7': made('h_containertruck', 1.75), 'trader.8': made('h_orehauler', 1.75), 'flyer': machine('i_biplane', 1.6, 2600, prop=0.05, camo=CANVAS), 'flyer.1': machine('m_helicopter', 1.9, 2800, rotor=(0.455, 0.07, 0.52), camo=SLATE), 'flyer.2': made('h_fighter', 1.75),
    'bomber': made('h_bomber', 2.95), 'bomber.1': made('h_ghostbomber', 2.05),
})
FLEET = {'submarine', 'submarine.1', 'ironclad', 'ironclad.1', 'ironclad.2', 'ironclad.3', 'cog.5', 'cog.7', 'cog.8'}
# tools a villager takes up and what he brings home: drawn over him, on the same joints
def tool(kind):
    def go(b):
        b.person('villager', 300); b.parts.clear(); (x, y, z), J = A = b.hand(-1); f = b.f
        if kind == 'axe': folk.axe(f, A, 0.55, 'beard')
        elif kind in ('pick', 'hoe', 'hammer', 'sickle'):
            on = f.on(*J); on.__enter__(); L = dict(pick=0.50, hoe=0.70, hammer=0.34, sickle=0.12)[kind]; herd.pole(f, (x, y, z - 0.10), (x, y, z + L), 0.0135, col='ash')
            if kind == 'pick': f.add(folk.tube(folk.curve([(x, y + 0.155, z + L - 0.075), (x, y + 0.07, z + L - 0.015), (x, y - 0.07, z + L - 0.015), (x, y - 0.155, z + L - 0.075)], 14), [0.006, 0.017, 0.017, 0.006], 8), 'steel', 'iron', thin=folk.tube([(x, y + 0.155, z + L - 0.075), (x, y, z + L - 0.01), (x, y - 0.155, z + L - 0.075)], [0.007, 0.019, 0.007], 4))
            if kind == 'hoe': f.add(folk.box((x, y - 0.070, z + L - 0.010), (0.105, 0.130, 0.014), (0.30, 0, 0)), 'steel', 'iron', thin=folk.box((x, y - 0.070, z + L - 0.010), (0.105, 0.130, 0.014), (0.30, 0, 0), bev=0, cut=1))
            if kind == 'hammer': f.add(folk.box((x, y, z + L), (0.052, 0.135, 0.052), bev=0.2), 'steel', 'iron', thin=folk.box((x, y, z + L), (0.052, 0.135, 0.052), bev=0, cut=1))
            if kind == 'sickle': f.add(folk.tube(folk.curve([(x, y, z + L), (x, y - 0.03, z + L + 0.10), (x, y - 0.10, z + L + 0.14), (x, y - 0.17, z + L + 0.10)], 14), [0.012, 0.012, 0.004], 8), 'steel', 'steel', thin=folk.tube([(x, y, z + L), (x, y - 0.03, z + L + 0.10), (x, y - 0.10, z + L + 0.14), (x, y - 0.17, z + L + 0.10)], [0.013, 0.013, 0.004], 4))
            on.__exit__(None, None, None)
        else:
            on = f.on('body'); on.__enter__(); Y = b.y + 0.30
            if kind == 'logs': [herd.pole(f, (0.13 + 0.030 * (i % 2), Y + 0.105 + 0.045 * (i // 2), -0.34 + 0.03 * i), (0.13 + 0.030 * (i % 2), Y + 0.105 + 0.045 * (i // 2), 0.32 + 0.02 * i), 0.030, col='wood', mat='bark', seg=6) for i in range(4)]
            if kind == 'sack': herd.sack(f, (0, Y - 0.10, -0.215), 0.135)
            if kind == 'stones': herd.sack(f, (0, Y - 0.12, -0.205), 0.110, 'tanleather'); [f.add(folk.ell((0.05 * math.cos(i * 2.1), Y + 0.015 + 0.01 * (i % 2), -0.205 + 0.045 * math.sin(i * 2.1)), (0.043, 0.036, 0.040), (i, i, 0)), 'stone', 'stone') for i in range(5)]
            if kind == 'gold': herd.sack(f, (0, Y - 0.12, -0.205), 0.110, 'tanleather'); [f.add(folk.ell((0.05 * math.cos(i * 2.1), Y + 0.015 + 0.01 * (i % 2), -0.205 + 0.045 * math.sin(i * 2.1)), (0.040, 0.034, 0.038), (i, i, 0)), 'steel', 'brass') for i in range(5)]
            on.__exit__(None, None, None)
    return go
for k in ('axe', 'pick', 'hoe', 'hammer', 'sickle', 'logs', 'sack', 'stones', 'gold'): R['gear.' + k] = tool(k)
def make(name, b): R[name](b)

# ── how the game treats a figure ───────────────────────────────────────────────────────────
OLD = dict(engine=['boltcart', 'breaker', 'mangonel', 'bombard', 'stonecaster', 'firewagon', 'trader', 'own_tirrash', 'own_meshet'], still=['relic', 'shoal'], boat=['fishboat', 'cog', 'tradecog', 'galley', 'fireboat', 'demoship', 'gunship'])      # made by folkbake.py
FIRST = dict(trooper=5, grenadier=5, marksman=5, raider=5, charger=5, fieldgun=5, ironclad=5, submarine=6, carrier=6, flyer=6, bomber=7, dunant=5, petrov=7)
def about(n):
    """(how it moves, the age it belongs to, whether its picture is twice as large)"""
    k, _, v = n.partition('.'); t = int(v.rstrip('f')) if v.rstrip('f').isdigit() else 0; age = FIRST[k] + t if k in FIRST else t if t > 4 else 1
    for w, L in OLD.items():
        if n in L: return w, 1, w == 'boat'
    if k == 'bomber': return 'air', age, True
    if k == 'flyer': return 'air', age, False
    if n == 'carrier.2': return 'strider', age, False
    if n in FLEET: return 'boat', age, True
    if k in ('sheep', 'deer', 'boar', 'wolf', 'horse'): return 'beast', 1, False
    if k in ('outrider', 'ironrider', 'horsebow', 'camel', 'tusker', 'own_oyuun', 'own_sarevo', 'own_lindrel') or n in ('raider', 'charger'): return 'horse', age, False
    if k in ('raider', 'charger', 'fieldgun', 'carrier', 'trader'): return 'engine', age, False
    return 'foot', age, False
