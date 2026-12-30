"""Turns the raw renders of street.py into what the game loads, or into a finished picture to look at.
  python -B tools/art/streetpack.py look <raw npz> <out.jpg> [day|eve|night]
  python -B tools/art/streetpack.py pack <raw folder> <public folder>
  python -B tools/art/streetpack.py signs <raw folder> <public folder> [es]      only the boards, after a change in signs.py; es: the Spanish ones, beside the others
  python -B tools/art/streetpack.py epochs <raw folder> <public folder> <name ...>      the later streets; adds them to street.json"""
import sys, os, json
from math import ceil as math_ceil
import numpy as np
from PIL import Image
GRADE = dict(day=((1.0, 0.89, 0.70), 4.6, (0.94, 0.98, 1.04), 1.25, 0.0, ((0.30, 0.50, 0.82), (0.86, 0.90, 0.92))), eve=((1.0, 0.55, 0.25), 3.8, (0.66, 0.66, 0.90), 0.75, 0.6, ((0.20, 0.30, 0.55), (1.0, 0.66, 0.40))), night=((0.36, 0.48, 0.80), 0.30, (0.26, 0.36, 0.72), 0.20, 1.2, ((0.010, 0.018, 0.045), (0.05, 0.08, 0.15))))
def film(x): x = np.maximum(x, 0); return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)
if sys.argv[1] == 'look':
    z = np.load(sys.argv[2]); g = GRADE[sys.argv[4] if len(sys.argv) > 4 else 'day']; H, W = z['back-data'].shape[:2]; y = np.linspace(1, 0, H)[:, None, None]; sky = np.array(g[5][1]) * (1 - y) + np.array(g[5][0]) * y; sky = np.broadcast_to(sky, (H, W, 3)) * 1.0
    def lit(t):
        c = 0
        for n, col, s in (('sun', g[0], g[1]), ('sky', g[2], g[3]), ('lamp', (1, 1, 1), g[4])):
            if t + n in z: c = c + z[t + n][..., :3].astype(np.float32) * np.array(col, np.float32) * s
        return c
    d = z['back-data'][..., 0]; a = z['back-' + ('sun' if 'back-sun' in z else 'sky')][..., 3:4].astype(np.float32); T = np.exp(-np.maximum(d - 25, 0) / 2600)[..., None]; hz = np.array(g[5][1]) * 0.9; c = lit('back-'); c = c * T + hz * (1 - T) * a; c = c + sky * (1 - a); f = z['front-' + ('sun' if 'front-sun' in z else 'sky')][..., 3:4].astype(np.float32); c = lit('front-') + c * (1 - f); Image.fromarray((film(c * 0.92) ** (1 / 2.2) * 255).astype(np.uint8)).save(sys.argv[3], quality=93); print(W, H, 'near', d[d > 0].min())

ENC = dict(sun=(1.6, 2.0, 94), sky=(1.3, 2.0, 93), lamp=(8.0, 3.0, 92))
def enc(x, n): m, p, _ = ENC[n]; return (np.clip(x / m, 0, 1) ** (1 / p) * 255 + 0.5).astype(np.uint8)
def save(a, path, q): Image.fromarray(a).save(path, 'WEBP', quality=q, method=6); return os.path.getsize(path)
def sheet(d, a, cell):
    """The distance at every corner of a coarse net, near things first; what holds nothing takes the distance beside it."""
    H, W = d.shape; ny, nx = H // cell, W // cell; big = np.where((a > 0.4) & (d > 0.1), d, np.inf); g = np.full((ny + 1, nx + 1), np.inf)
    for j in range(ny + 1):
        for i in range(nx + 1): y, x = min(H - 1, j * cell), min(W - 1, i * cell); g[j, i] = big[max(0, y - 2):y + 3, max(0, x - 2):x + 3].min()
    for _ in range(400):
        bad = ~np.isfinite(g)
        if not bad.any(): break
        q = np.pad(g, 1, constant_values=np.inf); n = np.stack([q[:-2, 1:-1], q[2:, 1:-1], q[1:-1, :-2], q[1:-1, 2:]]); f = np.where(np.isfinite(n), n, -np.inf).max(0); g = np.where(bad & np.isfinite(f), f, g)
    return nx, ny, np.nan_to_num(g, posinf=3000.0)
def layer_of(z, layer):
    """What of a layer is worth keeping: its box, how solid it is, how far, how much it sways."""
    a = np.clip(z[f'{layer}-sky'][..., 3].astype(np.float32), 0, 1); H, W = a.shape; y0, y1, x0, x1 = 0, H, 0, W; cell = 8
    if layer == 'front': ys, xs = np.nonzero(a > 0.004); c = lambda v, up: int(math_ceil(v / cell) * cell) if up else int(v // cell * cell); y0, y1, x0, x1 = c(ys.min(), 0), min(H, c(ys.max() + 1, 1)), c(xs.min(), 0), min(W, c(xs.max() + 1, 1))
    return np.s_[y0:y1, x0:x1], (y0, y1, x0, x1), a, cell
def soften(s, n=3):
    for _ in range(n): s = (s + np.roll(s, 1, 0) + np.roll(s, -1, 0) + np.roll(s, 1, 1) + np.roll(s, -1, 1)) / 5
    return s
def half(a): h, w = a.shape[0] // 2 * 2, a.shape[1] // 2 * 2; a = a[:h, :w]; return (a[::2, ::2] + a[1::2, ::2] + a[::2, 1::2] + a[1::2, 1::2]) / 4
def seen(info, z):
    """The lamps the camera can see, the strongest first: they get a glow in the air."""
    f = np.array(info['look'], float) - info['eye']; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); H, W = z['back-data'].shape[:2]; tan = np.tan(np.radians(info['fov']) / 2); out = []
    for x, yy, zz, s, *c in info['lamps']:
        q = np.array([x, yy, zz]) - info['eye']; d = q @ f
        if d < 0.5 or d > 80: continue
        px, py = int((q @ r / d / tan / (W / H) + 1) / 2 * W), int((1 - q @ u / d / tan) / 2 * H)
        if not (0 <= px < W and 0 <= py < H): continue
        near = min((v for v in (z['front-data'][py, px, 0], z['back-data'][py, px, 0]) if v > 0.1), default=1e9)
        if near > d - 0.55: out.append((s / d, [round(float(v), 2) for v in (x, yy, zz, min(s, 2.5), *(c or (1.0, 0.62, 0.28)))]))
    return [v for _, v in sorted(out, key=lambda q: -q[0])[:44]]
FINE = dict(sun=86, sky=86, lamp=85)
if sys.argv[1] == 'epochs':
    from concurrent.futures import ThreadPoolExecutor
    RAW, PUB = sys.argv[2:4]; path = f'{PUB}/street/street.json'; meta = json.load(open(path)); E = meta.setdefault('epochs', {}); os.makedirs(PUB + '/street', exist_ok=True)
    for name in sys.argv[4:]:
        first = name.startswith('medieval'); e = E.setdefault(name, dict(views={})); size = 0
        for view in ('wide', 'tall'):
            f = f'{RAW}/{view}{name[8:]}' if first else f'{RAW}/{name}-{view}'
            if not os.path.exists(f + '.npz'): continue
            info = json.load(open(f.replace('-snow', '') + '.json')); z = {k: v for k, v in np.load(f + '.npz').items()}; raw = b''; parts = {}; jobs = []
            for layer in ('back', 'front'):
                box, (y0, y1, x0, x1), a, cell = layer_of(z, layer); H, W = a.shape; al = a[box]; D = z[f'{layer}-data'][box]; d, sway = D[..., 0], D[..., 1]; to = f'{PUB}/street/{name}-{view}-{layer}'
                for n in ('sun', 'sky', 'lamp'): jobs.append((enc(z[f'{layer}-{n}'][..., :3][box].astype(np.float32), n), f'{to}-{n}.webp', FINE[n]))
                haze = 1 - np.exp(-np.maximum(d - 25, 0) / 2600); jobs.append(((np.stack([haze, soften(sway.copy()), al], -1) * 255 + 0.5).astype(np.uint8), f'{to}-data.webp', 88))
                leaf = (sway >= 0.5).astype(np.float32); jobs.append(((np.clip(np.stack([half(soften(np.clip(D[..., 3], 0, 1).copy(), 1)), half(np.sqrt(np.clip(D[..., 2], 0, 1))), half(leaf)], -1), 0, 1) * 255 + 0.5).astype(np.uint8), f'{to}-snow.webp', 84))
                nx, ny, g = sheet(d, al, cell); parts[layer] = dict(at=len(raw), nx=nx, ny=ny, x0=x0 / W, x1=x1 / W, y0=y0 / H, y1=y1 / H, W=x1 - x0, H=y1 - y0); raw += (65535 * np.sqrt(np.clip(2.0 / g, 0, 1)) + 0.5).astype('<u2').tobytes()
            with ThreadPoolExecutor(6) as P: size += sum(P.map(lambda j: save(*j), jobs))
            open(f'{PUB}/street/{name}-{view}.bin', 'wb').write(raw); size += len(raw); e['views'][view] = dict(layers=parts, lamps=seen(info, z)); e['smoke'] = info['smoke']; e['ropes'] = info['ropes']; print(name, view, W, H, len(e['views'][view]['lamps']), 'lamps seen', round(size / 1e6, 2), 'MB', flush=True)
        json.dump(meta, open(path, 'w'), separators=(',', ':'))
def boards(RAW, PUB, meta, mark=''):
    """The signs on one sheet."""
    z, info = np.load(f'{RAW}/signs.npz'), json.load(open(f'{RAW}/signs.json')); W = 2048; at, x, y, row, total = {}, 0, 0, 0, 0
    for k in sorted(info, key=lambda k: -info[k]['px'][1]):
        w, h = info[k]['px']
        if x + w + 4 > W: x, y, row = 0, y + row, 0
        at[k] = (x + 2, y + 2, w, h); x += w + 4; row = max(row, h + 4)
    H = (y + row + 3) // 4 * 4; out = {n: np.zeros((H, W, 4), np.float32) for n in ('sun', 'sky', 'lamp')}
    for k, (x, y, w, h) in at.items(): [out[n].__setitem__(np.s_[y:y + h, x:x + w], z[f'{k}-{n}']) for n in out]
    for n in out: total += save(enc(out[n][..., :3], n), f'{PUB}/street/signs{mark}-{n}.webp', 92)
    total += save((np.repeat(np.clip(out['sky'][..., 3:4], 0, 1), 3, 2) * 255 + 0.5).astype(np.uint8), f'{PUB}/street/signs{mark}-data.webp', 94); plan = {k: dict(w=info[k]['w'], h=info[k]['h'], uv=[x / W, y / H, (x + w) / W, (y + h) / H]) for k, (x, y, w, h) in at.items()}
    if mark: assert plan == meta['signs'], 'every language needs the same places on the sheet'
    else: meta['signs'] = plan; json.dump(meta, open(f'{PUB}/street/street.json', 'w'))
    print('signs', W, H, 'all files', round(total / 1e6, 1), 'MB')
if sys.argv[1] == 'pack':
    RAW, PUB = sys.argv[2:4]; os.makedirs(PUB + '/street', exist_ok=True); path = f'{PUB}/street/street.json'; old = json.load(open(path)) if os.path.exists(path) else {}; meta = dict(enc={k: v[:2] for k, v in ENC.items()}, views={}, epochs=old.get('epochs', {}))
    for view in ('wide', 'tall'): info = json.load(open(f'{RAW}/{view}.json')); meta['views'][view] = {k: info[k] for k in ('fov', 'eye', 'look', 'aspect')}; meta['lane'] = info['lane']
    boards(RAW, PUB, meta)
if sys.argv[1] == 'signs': RAW, PUB = sys.argv[2:4]; boards(RAW, PUB, json.load(open(f'{PUB}/street/street.json')), '-' + sys.argv[4] if len(sys.argv) > 4 else '')
