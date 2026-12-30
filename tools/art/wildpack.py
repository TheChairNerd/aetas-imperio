"""Lays the carved stones (tools/art/wildstone.py) into one picture of paint, one of facings and one of open sky, and their light bodies into one file.
  python tools/art/wildpack.py <work folder> public"""
import sys, json, base64
import numpy as np
from PIL import Image
SRC, OUT = sys.argv[1], sys.argv[2]; W, H = 2048, 3072
CELLS = {'wall': (0, 0, 1024), 'falls': (1024, 0, 1024), 'arch': (0, 1024, 1024), 'needle': (1024, 1024, 1024), **{n: (512 * (i % 4), 2048 + 512 * (i // 4), 512) for i, n in enumerate(['round', 'hewn', 'slab', 'split', 'heap', 'shelf', 'pebble', 'river'])}}
b64 = lambda a: base64.b64encode(a.tobytes()).decode(); srgb = lambda c: np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
paint, facing, sky, pieces = np.zeros((H, W, 3), np.float32), np.zeros((H, W, 3), np.float32), np.ones((H, W), np.float32), {}
for name, (x, y, s) in CELLS.items():
    d = np.load(f'{SRC}/{name}.npz'); col, n, ao = d['col'].astype(np.float32)[::-1], d['nrm'].astype(np.float32)[::-1], d['ao'].astype(np.float32)[::-1]; there = col.sum(2) > 0.004
    # around middle grey, so that every land can give it the colour of its own rock
    mean = col[there].mean(0); grey = mean.mean() * 0.65 + mean * 0.35; c = col / (mean * 0.55 + grey * 0.45) * 0.20; c[~there] = 0.20; paint[y:y + s, x:x + s] = np.clip(srgb(np.clip(c, 0, 1)), 0, 1)
    v = n * 2 - 1; v = np.stack([v[..., 0], v[..., 2], -v[..., 1]], 2); v /= np.maximum(np.linalg.norm(v, axis=2, keepdims=True), 1e-4); v[~there] = (0, 1, 0); facing[y:y + s, x:x + s] = v * 0.5 + 0.5; ao[~there] = 1; sky[y:y + s, x:x + s] = np.clip(ao, 0, 1)
    p, uv = d['pos'], d['uv']; pos = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1); u = (x + uv[:, 0] * s) / W; w = (y + (1 - uv[:, 1]) * s) / H
    pieces[name] = {'pos': b64(np.round(pos * 8192).clip(-32767, 32767).astype('<i2')), 'uv': b64(np.round(np.stack([u, 1 - w], 1) * 65535).clip(0, 65535).astype('<u2')), 'tri': b64(d['tri'].astype('<u2')), 'wide': round(float(np.ptp(pos[:, 0])), 3), 'deep': round(float(np.ptp(pos[:, 2])), 3), 'tall': round(float(pos[:, 1].max()), 3)}
    print(name, len(d['tri']), 'faces', pieces[name]['wide'], pieces[name]['deep'], pieces[name]['tall'])
im = lambda a: Image.fromarray((a * 255 + 0.5).astype(np.uint8)); im(paint).save(f'{OUT}/tex/nature.webp', quality=86, method=6); im(facing).save(f'{OUT}/tex/nature-n.webp', quality=90, method=6, exact=True); im(sky).resize((W // 2, H // 2), Image.LANCZOS).convert('RGB').save(f'{OUT}/tex/nature-s.webp', quality=80, method=6)
json.dump({'cols': 4, 'pieces': pieces}, open(f'{OUT}/models/nature.json', 'w'), separators=(',', ':'))
