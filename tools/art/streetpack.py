"""Turns the raw renders of street.py into what the game loads, or into a finished picture to look at.
  python -B tools/art/streetpack.py look <raw npz> <out.jpg> [day|eve|night]
  python -B tools/art/streetpack.py pack <raw folder> <public folder>"""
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
if sys.argv[1] == 'pack':
    RAW, PUB = sys.argv[2:4]; os.makedirs(PUB + '/street', exist_ok=True); meta = dict(enc={k: v[:2] for k, v in ENC.items()}, views={}); total = 0
    for view in ('wide', 'tall'):
        info = json.load(open(f'{RAW}/{view}.json')); meta['views'][view] = {k: info[k] for k in ('fov', 'eye', 'look', 'aspect')}; [meta.__setitem__(k, info[k]) for k in ('smoke', 'ropes', 'lane', 'lamps')]
        for season in ('', '-snow'):
            if not os.path.exists(f'{RAW}/{view}{season}.npz'): continue
            z = np.load(f'{RAW}/{view}{season}.npz'); raw = b''; parts = {}
            for layer in ('back', 'front'):
                a = np.clip(z[f'{layer}-sky'][..., 3].astype(np.float32), 0, 1); H, W = a.shape; y0, y1, x0, x1 = 0, H, 0, W; cell = 8
                if layer == 'front': ys, xs = np.nonzero(a > 0.004); c = lambda v, up: int(math_ceil(v / cell) * cell) if up else int(v // cell * cell); y0, y1, x0, x1 = c(ys.min(), 0), min(H, c(ys.max() + 1, 1)), c(xs.min(), 0), min(W, c(xs.max() + 1, 1))
                box = np.s_[y0:y1, x0:x1]; al = a[box]; d = z[f'{layer}-data'][..., 0][box]; sway = z[f'{layer}-data'][..., 1][box]
                for n in ('sun', 'sky', 'lamp'): total += save(enc(z[f'{layer}-{n}'][..., :3][box].astype(np.float32), n), f'{PUB}/street/{view}{season}-{layer}-{n}.webp', ENC[n][2])
                haze = 1 - np.exp(-np.maximum(d - 25, 0) / 2600); soft = sway.copy()
                for _ in range(3): soft = (soft + np.roll(soft, 1, 0) + np.roll(soft, -1, 0) + np.roll(soft, 1, 1) + np.roll(soft, -1, 1)) / 5
                total += save((np.stack([haze, soft, al], -1) * 255 + 0.5).astype(np.uint8), f'{PUB}/street/{view}{season}-{layer}-data.webp', 92); nx, ny, g = sheet(d, al, cell); parts[layer] = dict(at=len(raw), nx=nx, ny=ny, x0=x0 / W, x1=x1 / W, y0=y0 / H, y1=y1 / H, W=x1 - x0, H=y1 - y0); raw += (65535 * np.sqrt(np.clip(2.0 / g, 0, 1)) + 0.5).astype('<u2').tobytes()
            open(f'{PUB}/street/{view}{season}.bin', 'wb').write(raw); total += len(raw); meta['views'][view]['layers' + season] = parts; print(view + season, {k: (v['W'], v['H'], v['nx'] * v['ny'] * 2) for k, v in parts.items()})
    # the signs on one sheet
    z, info = np.load(f'{RAW}/signs.npz'), json.load(open(f'{RAW}/signs.json')); W = 2048; at, x, y, row = {}, 0, 0, 0
    for k in sorted(info, key=lambda k: -info[k]['px'][1]):
        w, h = info[k]['px']
        if x + w + 4 > W: x, y, row = 0, y + row, 0
        at[k] = (x + 2, y + 2, w, h); x += w + 4; row = max(row, h + 4)
    H = (y + row + 3) // 4 * 4; out = {n: np.zeros((H, W, 4), np.float32) for n in ('sun', 'sky', 'lamp')}
    for k, (x, y, w, h) in at.items(): [out[n].__setitem__(np.s_[y:y + h, x:x + w], z[f'{k}-{n}']) for n in out]
    for n in out: total += save(enc(out[n][..., :3], n), f'{PUB}/street/signs-{n}.webp', 92)
    total += save((np.repeat(np.clip(out['sky'][..., 3:4], 0, 1), 3, 2) * 255 + 0.5).astype(np.uint8), f'{PUB}/street/signs-data.webp', 94); meta['signs'] = {k: dict(w=info[k]['w'], h=info[k]['h'], uv=[x / W, y / H, (x + w) / W, (y + h) / H]) for k, (x, y, w, h) in at.items()}; json.dump(meta, open(f'{PUB}/street/street.json', 'w')); print('signs', W, H, 'all files', round(total / 1e6, 1), 'MB')
