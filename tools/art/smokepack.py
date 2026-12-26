"""Packs the billows of smoke.py for the game: python tools/art/smokepack.py <raw prefix> public/tex/smoke.webp [preview.png]
One grey picture, three on top of each other: how thick, sunlight, sky light (the last two as square roots)."""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur
o, out = sys.argv[1:3]; s = np.concatenate([np.load(f'{o}-{j}.npy') for j in range(4)]); a = np.clip(s[..., 3], 0, 1); c = s[..., :2] / np.maximum(a, 1e-3)[..., None]; w = (a > 0.05).astype(np.float32)
W = blur(w, 14) + 1e-4; far = np.stack([blur(c[..., i] * w, 14) / W for i in range(2)], -1); c = np.where(w[..., None] > 0, c, far); e = np.sqrt(np.clip(c, 0, 1))   # colour runs on past the edge of the smoke
Image.fromarray((np.concatenate([a, e[..., 0], e[..., 1]]) * 255 + 0.5).astype(np.uint8)).save(out, quality=86, method=6); print('sun 5/50/95%', np.percentile(c[..., 0][a > 0.2], [5, 50, 95]).round(2), 'sky', np.percentile(c[..., 1][a > 0.2], [5, 50, 95]).round(2), 'touches the edge', max(float(a[::192].max()), float(a[:, ::192].max())))
if len(sys.argv) > 3: v = c[..., :1] * [0.9, 0.72, 0.5] + c[..., 1:2] * [0.21, 0.25, 0.33]; q = a[..., None]; Image.fromarray((np.clip(v * q + np.array([0.25, 0.33, 0.14]) * (1 - q), 0, 1) ** (1 / 2.2) * 255).astype('uint8')).save(sys.argv[3])
